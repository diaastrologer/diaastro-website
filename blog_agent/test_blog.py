import json
import shutil
import tempfile
import unittest
from datetime import date
from pathlib import Path

import run

NOTE = "In my readings I always look at the whole chart first and I ask clients not to worry early."
BODY = " ".join(f"word{i}" for i in range(300))


def site():
    root = Path(tempfile.mkdtemp())
    for folder in ("content/blog/drafts", "content/blog/published", "public", "src/blog", "blog_agent"):
        (root / folder).mkdir(parents=True)
    (root / "blog_agent" / "topics.json").write_text(json.dumps([{"slug": "one", "question": "What?"}]))
    return root


def draft(root, slug, hold="no", note="", body=BODY):
    (root / "content/blog/drafts" / f"{slug}.md").write_text(
        run.dump({"title": slug, "description": "About " + slug, "hold": hold, "ruchi_note": note, "body": body}))


class BlogTests(unittest.TestCase):
    def test_first_ever_publish_in_a_fresh_checkout(self):
        root = site()
        (root / "content/blog/published").rmdir()   # git does not keep empty folders
        draft(root, "a")
        self.assertEqual(run.publish(root, date(2027, 1, 5))[0], "a")

    def test_held_draft_stays_back(self):
        root = site()
        draft(root, "a", hold="yes")
        self.assertIsNone(run.publish(root, date(2027, 1, 5))[0])
        self.assertFalse((root / "public/blog").exists())

    def test_her_name_only_with_her_note(self):
        root = site()
        draft(root, "a")
        draft(root, "b", note=NOTE, body=" ".join(f"other{i}" for i in range(300)))
        run.publish(root, date(2027, 1, 5))
        run.publish(root, date(2027, 1, 8))
        self.assertIn("written with AI assistance", (root / "public/blog/a.html").read_text())
        self.assertIn("Ruchi ji", (root / "public/blog/b.html").read_text())

    def test_promises_are_refused_but_disclaimers_are_fine(self):
        root = site()
        draft(root, "a", body=BODY + " guaranteed results")
        self.assertIsNone(run.publish(root, date(2027, 1, 5))[0])
        draft(root, "b", body=BODY + " astrology does not guarantee anything")
        self.assertEqual(run.publish(root, date(2027, 1, 5))[0], "b")

    def test_one_every_three_days_and_listed_for_search(self):
        root = site()
        draft(root, "a")
        draft(root, "b", body=" ".join(f"other{i}" for i in range(300)))
        self.assertEqual(run.publish(root, date(2027, 1, 5))[0], "a")
        self.assertIsNone(run.publish(root, date(2027, 1, 7))[0])
        self.assertEqual(run.publish(root, date(2027, 1, 8))[0], "b")
        self.assertIn("https://diaastro.in/blog/b<", (root / "public/sitemap.xml").read_text())
        self.assertIn("/blog/a", (root / "public/llms.txt").read_text())
        self.assertEqual(json.loads((root / "src/blog/posts.json").read_text())["count"], 2)

    def test_copied_article_is_refused(self):
        root = site()
        draft(root, "a")
        run.publish(root, date(2027, 1, 5))
        draft(root, "b")
        self.assertIsNone(run.publish(root, date(2027, 1, 20))[0])

    def test_article_is_kept_only_if_the_review_passes(self):
        text = "TITLE: T\nDESCRIPTION: D\n## H\n" + BODY
        root = site()
        with self.assertRaises(RuntimeError):
            run.write_draft(root, lambda p: "FAIL it predicts" if p.startswith("Check") else text)
        self.assertEqual(run.posts(root, "drafts"), [])
        self.assertEqual(run.write_draft(root, lambda p: "PASS" if p.startswith("Check") else text), "one")


if __name__ == "__main__":
    unittest.main()
