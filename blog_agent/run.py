"""DiaAstro blog: articles are written and published automatically, at most one every 3 days.

No one has to approve them. A draft with "hold: yes" is not published. An article carries Ruchi ji's
name only if she adds her own note to it; otherwise it is signed by DiaAstro and marked as AI assisted.
"""
import json
import os
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "seo_agent"))
from seo_agent import fixes  # noqa: E402  (keeps one place that writes sitemap.xml and llms.txt)

SITE = "https://diaastro.in"
EVERY_DAYS = 3        # also keeps Netlify's free deploy credits from running out
MIN_BODY_WORDS = 250
WAITING_DRAFTS = 2    # keep this many written ahead, so they can be looked at first
MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]
BANNED = re.compile(r"(?i)\bguarantee(s|d)?\b|100\s?%|\bcures?\b|sure[- ]shot|\bwill (definitely|certainly)\b|\b(definitely|certainly) will\b|lottery|\bwear (a|an) \w*\s?(stone|gemstone)|https?://|www\.|\d{10}")
ALLOWED = re.compile(r"(?i)\b(not|no|never|cannot|can't|nor)\s+(a\s+)?guarantee(s|d)?\b")


def today_in_india():
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date()


def parse(path):
    head, _, body = path.read_text(encoding="utf-8").partition("\n---\n")
    post = {"slug": path.stem, "path": path, "body": body.strip()}
    for line in head.splitlines():
        key, sep, value = line.partition(":")
        if sep:
            post[key.strip().lower()] = value.strip()
    return post


def dump(post):
    keys = ["title", "description", "hold", "date", "ruchi_note"]
    return "".join(f"{k}: {post.get(k, '')}\n" for k in keys) + "---\n" + post["body"] + "\n"


def posts(root, folder):
    return [parse(p) for p in sorted((root / "content" / "blog" / folder).glob("*.md"))]


def shingles(text):
    words = re.findall(r"\w+", text.lower())
    return {tuple(words[i:i + 5]) for i in range(len(words) - 4)}


def problems(post, published):
    found = []
    if not re.fullmatch(r"[a-z0-9-]+", post["slug"]):
        found.append("file name must use only small letters, numbers and hyphens")
    if not post.get("title") or not post.get("description"):
        found.append("title or description is empty")
    if len(post["body"].split()) < MIN_BODY_WORDS:
        found.append(f"article is shorter than {MIN_BODY_WORDS} words")
    text = " ".join([post.get("title", ""), post.get("description", ""), post.get("ruchi_note", ""), post["body"]])
    if BANNED.search(ALLOWED.sub("", text)):
        found.append("contains a promise, a remedy to buy, a link or a phone number")
    mine = shingles(post["body"])
    for other in published:
        theirs = shingles(other["body"])
        if other["slug"] == post["slug"] or (mine and len(mine & theirs) / len(mine | theirs) > 0.3):
            found.append(f"too close to the published article '{other['slug']}'")
            break
    return found


def markdown(text):
    out = []
    for block in re.split(r"\n\s*\n", text.strip()):
        lines = [l.strip() for l in block.splitlines() if l.strip()]
        if not lines:
            continue
        if lines[0].startswith("#"):
            out.append(f"<h2>{escape(lines[0].lstrip('# '))}</h2>")
            lines = lines[1:]
        if lines and all(l.startswith(("- ", "* ")) for l in lines):
            out.append("<ul>" + "".join(f"<li>{escape(l[2:])}</li>" for l in lines) + "</ul>")
        elif lines:
            out.append(f"<p>{escape(' '.join(lines))}</p>")
    return "".join(out).replace("**", "")


def page(url, title, description, main, schema):
    return (f'<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{escape(title)}</title><meta name="description" content="{escape(description)}"><link rel="canonical" href="{url}">'
            f'<meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(description)}">'
            f'<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/Ruchi_Bhardwaj.jpg"><link rel="icon" href="/favicon.ico">'
            f'<script type="application/ld+json">{json.dumps(schema).replace("<", chr(92) + "u003c")}</script><style>{fixes.CSS}</style></head>'
            f'<body><header><a href="/">DiaAstro home</a> &middot; <a href="/blog/">Blog</a></header><main>{main}'
            f'<p><a class="cta" href="{fixes.WHATSAPP}">Book on WhatsApp</a><a class="cta" href="/kundli">Free Kundli</a></p>'
            f'<p>Kharadi office: {fixes.OFFICE}. We serve clients across India and worldwide.</p>'
            f'<p><small>Vedic astrology is a traditional interpretive practice. It does not guarantee outcomes and is not medical, legal or financial advice.</small></p>'
            f'</main></body></html>\n')


def render(root, published):
    out = root / "public" / "blog"
    out.mkdir(parents=True, exist_ok=True)
    author = {"@type": "Person", "name": "Ruchi Bhardwaj", "url": SITE + "/about-ruchi-bhardwaj"}
    newest = sorted(published, key=lambda p: p["date"], reverse=True)
    for p in newest:
        url = f"{SITE}/blog/{p['slug']}"
        shown = date.fromisoformat(p["date"]).strftime("%d %B %Y")
        note = p.get("ruchi_note", "")
        by = '<a href="/about-ruchi-bhardwaj">Ruchi Bhardwaj</a>' if note else "DiaAstro (written with AI assistance)"
        main = (f'<h1>{escape(p["title"])}</h1><p><small>By {by}, {shown}</small></p>{markdown(p["body"])}'
                + (f'<h2>Ruchi ji\'s view</h2><p>{escape(note)}</p>' if note else ""))
        schema = {"@context": "https://schema.org", "@type": "BlogPosting", "headline": p["title"], "description": p["description"],
                  "datePublished": p["date"], "url": url,
                  "author": author if note else {"@type": "Organization", "name": "DiaAstro", "url": SITE + "/"}}
        (out / f"{p['slug']}.html").write_text(page(url, f"{p['title']} | DiaAstro", p["description"], main, schema), encoding="utf-8")
    items = "".join(f'<h2><a href="/blog/{p["slug"]}">{escape(p["title"])}</a></h2><p>{escape(p["description"])}</p>' for p in newest)
    about = "Articles on Vedic astrology from DiaAstro, Kharadi, Pune."
    (out / "index.html").write_text(page(f"{SITE}/blog/", "Vedic Astrology Blog | DiaAstro", about,
                                         f"<h1>Vedic Astrology Blog</h1><p>{about}</p>{items}",
                                         {"@context": "https://schema.org", "@type": "Blog", "name": "DiaAstro Blog", "url": f"{SITE}/blog/"}), encoding="utf-8")


def publish(root, today):
    """Publishes at most one approved draft. Returns (published slug or None, notes for the status file)."""
    published, notes, ready = posts(root, "published"), [], []
    for draft in posts(root, "drafts"):
        if draft.get("hold", "").lower() == "yes":
            notes.append(f"- {draft['slug']}: on hold")
            continue
        why = problems(draft, published)
        if why:
            notes.append(f"- {draft['slug']}: not published: {'; '.join(why)}")
        else:
            ready.append(draft)
    if not ready:
        return None, notes
    last = max((date.fromisoformat(p["date"]) for p in published), default=None)
    if last and today < last + timedelta(days=EVERY_DAYS):
        notes += [f"- {d['slug']}: due on or after {last + timedelta(days=EVERY_DAYS)}" for d in ready]
        return None, notes
    post = ready[0]
    post["date"] = today.isoformat()
    (root / "content" / "blog" / "published").mkdir(parents=True, exist_ok=True)   # git does not keep empty folders
    (root / "content" / "blog" / "published" / post["path"].name).write_text(dump(post), encoding="utf-8")
    post["path"].unlink()
    published.append(post)
    render(root, published)
    (root / "src" / "blog" / "posts.json").write_text(json.dumps({"count": len(published)}) + "\n", encoding="utf-8")
    fixes.sitemap(root)
    fixes.llms(root)
    notes += [f"- {d['slug']}: queued" for d in ready[1:]]
    return post["slug"], notes


def ask_gemini(prompt, key):
    errors = []
    for model in MODELS:
        request = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            data=json.dumps({"contents": [{"parts": [{"text": prompt}]}]}).encode(),
            headers={"Content-Type": "application/json", "x-goog-api-key": key})
        try:
            with urllib.request.urlopen(request, timeout=120) as reply:
                parts = json.load(reply)["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts)
        except Exception as e:  # try the next model
            errors.append(f"{model}: {type(e).__name__} {getattr(e, 'code', '')}")
    raise RuntimeError("; ".join(errors))


def write_draft(root, ask):
    drafts, published = posts(root, "drafts"), posts(root, "published")
    if sum(d.get("hold", "").lower() != "yes" for d in drafts) >= WAITING_DRAFTS:
        return None
    used = {p["slug"] for p in drafts + published}
    topics = json.loads((root / "blog_agent" / "topics.json").read_text(encoding="utf-8"))
    topic = next((t for t in topics if t["slug"] not in used), None)
    if not topic:
        return None
    text = ask(
        "Write a plain-English article of 450 to 600 words for an Indian Vedic astrologer's website, answering this question "
        f"a client might ask: {topic['question']}\n"
        "Rules: explain what the tradition says and what it does not settle. No promises, no fear, no statistics, no dates of "
        "planetary transits, no gemstone or ritual recommendations, no medical, legal or money advice, no invented client stories. "
        "Use '## ' subheadings and '- ' lists only.\n"
        "Reply exactly as: first line 'TITLE: ...', second line 'DESCRIPTION: ...' (under 150 characters), then the article.")
    match = re.match(r"\s*TITLE:\s*(.+)\n\s*DESCRIPTION:\s*(.+)\n(.+)", text, re.S)
    if not match:
        raise RuntimeError("the model reply did not have a title and description")
    post = {"slug": topic["slug"], "title": match[1].strip(), "description": match[2].strip(), "body": match[3].strip()}
    why = problems(post, published)
    if why:
        raise RuntimeError(f"{topic['slug']} failed the checks: {'; '.join(why)}")
    # A second, separate reading, because no person has to look at it.
    verdict = ask("Check this article before it is published on an astrologer's website. Fail it if it promises or predicts an outcome, "
                  "frightens the reader, gives medical, legal or money advice, recommends buying a remedy, states statistics or dated "
                  "planetary movements, tells invented client stories, or contains a factual mistake about Vedic astrology. "
                  "Reply with PASS, or FAIL and the reason.\n\n" + post["title"] + "\n" + post["body"])
    if not verdict.strip().upper().startswith("PASS"):
        raise RuntimeError(f"{topic['slug']} failed the review: {verdict.strip()[:200]}")
    (root / "content" / "blog" / "drafts").mkdir(parents=True, exist_ok=True)
    (root / "content" / "blog" / "drafts" / f"{topic['slug']}.md").write_text(dump(post), encoding="utf-8")
    return topic["slug"]


def main(root=ROOT):
    summary, key = [], os.environ.get("GEMINI_API_KEY")
    if not key:
        summary.append("No new article written: GEMINI_API_KEY is not set in the repository secrets.")
    else:
        try:
            new = write_draft(root, lambda prompt: ask_gemini(prompt, key))
            if new:
                summary.append(f"New article written: {new}")
        except Exception as e:  # a failed draft must not block publishing
            summary.append(f"Article not written: {e}")
    sent, notes = publish(root, today_in_india())
    summary.insert(0, f"Published: {sent}" if sent else "Nothing published today.")
    (root / "content" / "blog" / "STATUS.md").write_text("# Blog status\n\n" + "\n".join(notes) + "\n", encoding="utf-8")
    print("\n".join(summary + notes))


if __name__ == "__main__":
    main()
