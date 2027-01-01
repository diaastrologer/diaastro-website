import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import run  # noqa: E402


class Reply:
    def __init__(self, code, data=None):
        self.status_code, self.data = code, data or {}

    def json(self):
        return self.data


class Session:
    def put(self, url, **kw):
        return Reply(204)

    def post(self, url, json=None, **kw):
        ok = json["inspectionUrl"].endswith("/")
        return Reply(200, {"inspectionResult": {"indexStatusResult": {
            "verdict": "PASS" if ok else "NEUTRAL", "coverageState": "Discovered - currently not indexed"}}})


class Tests(unittest.TestCase):
    def test_google_counts_indexed_pages(self):
        text = "\n".join(run.google_report(Session(), ["https://diaastro.in/", "https://diaastro.in/about"]))
        self.assertIn("1 of 2", text)
        self.assertIn("/about: Discovered", text)

    def test_repeating_the_question_is_not_a_mention(self):
        self.assertFalse(run.judge("What is DiaAstro?", "I know nothing about DiaAstro.", ["x.com"])["found"])
        self.assertTrue(run.judge("What is DiaAstro?", "It is a practice.", ["diaastro.in"])["found"])
        self.assertTrue(run.judge("Astrologer in Kharadi?", "Try Ruchi Bhardwaj.", [])["found"])

    def test_profile_kit_uses_newest_article(self):
        root = Path(tempfile.mkdtemp())
        folder = root / "content/blog/published"
        folder.mkdir(parents=True)
        (folder / "old.md").write_text("title: Old\ndescription: O\ndate: 2027-01-01\n---\nx", encoding="utf-8")
        (folder / "new.md").write_text("title: New\ndescription: N\ndate: 2027-01-04\n---\nx", encoding="utf-8")
        text = "\n".join(run.profile_kit(root, "https://g.page/r/abc/review"))
        self.assertIn("/blog/new", text)
        self.assertIn("g.page/r/abc", text)

    def test_report_and_history(self):
        root = Path(tempfile.mkdtemp())
        lines = run.ai_report(root, ["Astrologer?"], lambda q: ("Someone else", ["justdial.com"]), "2027-01-04")
        self.assertIn("0 of 1", lines[0])
        self.assertIn("justdial.com", "\n".join(lines))
        self.assertEqual(len(json.loads((root / "content/visibility/ai-history.json").read_text())), 1)

    def test_failure_is_reported_not_raised(self):
        def broken(q):
            raise RuntimeError("HTTP 429")
        self.assertIn("HTTP 429", run.ai_report(Path(tempfile.mkdtemp()), ["q"], broken, "2027-01-04")[0])

    def test_old_ai_section_is_kept_between_weekly_checks(self):
        self.assertEqual(run.section("## AI answers\n\nkept line\n", "AI answers"), ["kept line"])


if __name__ == "__main__":
    unittest.main()
