"""Daily: re-sends the sitemap to Google and records which pages Google has indexed.
Mondays and manual runs: asks Gemini (with Google Search) client questions and records whether DiaAstro appears.

Google has no way for a program to press "Request indexing" for ordinary pages, so this does not try.
"""
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://diaastro.in"
GSC_SITE = "sc-domain:diaastro.in"
MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"]
BRAND = re.compile(r"(?i)\bdia\s?astro\b|\bruchi\s+bhardwaj\b")


def now_in_india():
    return datetime.now(timezone(timedelta(hours=5, minutes=30)))


def site_urls(root):
    return re.findall(r"<loc>\s*(.*?)\s*</loc>", (root / "public" / "sitemap.xml").read_text(encoding="utf-8"))


# ---------- Google Search Console ----------

def google_session(key_file):
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    scopes = ["https://www.googleapis.com/auth/webmasters"]
    return AuthorizedSession(service_account.Credentials.from_service_account_file(key_file, scopes=scopes))


def why(reply):
    try:
        message = reply.json()["error"]["message"]
    except Exception:
        message = ""
    return f"HTTP {reply.status_code} {message[:200]}".strip()


def google_report(session, urls):
    lines = []
    sitemap = quote(f"{SITE}/sitemap.xml", safe="")
    sent = session.put(f"https://www.googleapis.com/webmasters/v3/sites/{quote(GSC_SITE, safe='')}/sitemaps/{sitemap}", timeout=60)
    account = getattr(getattr(session, "credentials", None), "service_account_email", "unknown").split("@")[0]
    lines.append("Sitemap re-sent to Google." if sent.status_code in (200, 204) else f"Sitemap NOT sent (account used: {account}): {why(sent)}")
    indexed, missing = 0, []
    for url in urls[:100]:
        reply = session.post("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect",
                             json={"inspectionUrl": url, "siteUrl": GSC_SITE}, timeout=60)
        if reply.status_code != 200:
            lines.append(f"Index check stopped: {why(reply)}")
            return lines
        status = reply.json()["inspectionResult"]["indexStatusResult"]
        if status.get("verdict") == "PASS":
            indexed += 1
        else:
            missing.append(f"- {url}: {status.get('coverageState', 'unknown')}")
    lines.append(f"Indexed by Google: {indexed} of {len(urls[:100])} pages.")
    if missing:
        lines += ["", "Not indexed yet (you can press Request indexing for these in Search Console):"] + missing
    return lines


# ---------- AI answers ----------

def ask_gemini(question, key):
    """Returns (answer text, list of source site names)."""
    errors = []
    for model in MODELS:
        request = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            data=json.dumps({"contents": [{"parts": [{"text": question}]}], "tools": [{"google_search": {}}]}).encode(),
            headers={"Content-Type": "application/json", "x-goog-api-key": key})
        try:
            with urllib.request.urlopen(request, timeout=120) as reply:
                found = json.load(reply)["candidates"][0]
            text = "".join(p.get("text", "") for p in found["content"]["parts"])
            chunks = found.get("groundingMetadata", {}).get("groundingChunks", [])
            return text, [c["web"].get("title", "") for c in chunks if "web" in c]
        except urllib.error.HTTPError as e:
            try:
                message = json.load(e)["error"]["message"][:200]
            except Exception:
                message = ""
            errors.append(f"{model}: HTTP {e.code} {message}".strip())
        except Exception as e:
            errors.append(f"{model}: {type(e).__name__}")
    raise RuntimeError("; ".join(errors))


def judge(question, text, sources):
    cited = any("diaastro" in s.lower() for s in sources)
    named = bool(BRAND.search(text)) and not BRAND.search(question)   # repeating the question's own words does not count
    return {"question": question, "found": cited or named, "cited": cited, "searched": bool(sources),
            "others": [s for s in dict.fromkeys(sources) if s and "diaastro" not in s.lower()][:6]}


def ai_report(root, questions, ask, today):
    results = []
    for question in questions:
        try:
            results.append(judge(question, *ask(question)))
        except Exception as e:
            return [f"AI check could not run: {e}"]
    history_file = root / "content" / "visibility" / "ai-history.json"
    history = json.loads(history_file.read_text(encoding="utf-8")) if history_file.exists() else []
    history = [h for h in history if h["date"] != today] + [{"date": today, "results": results}]
    history_file.parent.mkdir(parents=True, exist_ok=True)
    history_file.write_text(json.dumps(history[-52:], indent=1) + "\n", encoding="utf-8")
    lines = [f"DiaAstro appeared in {sum(r['found'] for r in results)} of {len(results)} answers (checked {today}, Gemini with Google Search).", ""]
    for r in results:
        state = "cites diaastro.in" if r["cited"] else "named" if r["found"] else "not there"
        lines.append(f"- {r['question']}: {state}" + ("" if r["searched"] else " (no web sources returned)"))
        if not r["found"] and r["others"]:
            lines.append(f"  - sources used instead: {', '.join(r['others'])}")
    return lines


def section(text, title):
    match = re.search(rf"## {title}\n\n(.*?)(?=\n## |\Z)", text, re.S)
    return match[1].strip().splitlines() if match else ["Not checked yet."]


def profile_kit(root, review_link):
    """Things Ruchi ji pastes herself: Google gives no open access to manage a profile by program."""
    lines = ["**Review request** (send only to people who have consulted or studied with you, happy or not; no rewards):", "",
             "> Namaste! Thank you for consulting DiaAstro. If you have a minute, please share your honest experience on Google. "
             f"It helps others find us: {review_link or '[add the REVIEW_LINK variable, see visibility_agent/README.md]'}", "",
             "**This week's Google profile post** (Google Business Profile > Add update):", ""]
    articles = []
    for path in (root / "content" / "blog" / "published").glob("*.md"):
        head = path.read_text(encoding="utf-8").partition("\n---\n")[0]
        fields = dict((k.strip(), v.strip()) for k, _, v in (line.partition(":") for line in head.splitlines()))
        articles.append((fields.get("date", ""), path.stem, fields.get("title", ""), fields.get("description", "")))
    if not articles:
        return lines + ["> No article published yet."]
    _, slug, title, description = max(articles)
    return lines + [f"> {title}. {description} Read more: {SITE}/blog/{slug}"]


def main(root=ROOT):
    out = root / "content" / "visibility"
    out.mkdir(parents=True, exist_ok=True)
    report_file = out / "REPORT.md"
    old = report_file.read_text(encoding="utf-8") if report_file.exists() else ""
    today = now_in_india()

    key_file = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
    if not key_file:
        google = ["Not connected: add the GSC_KEY secret (see visibility_agent/README.md)."]
    else:
        try:
            google = [f"Checked {today.date()}."] + google_report(google_session(key_file), site_urls(root))
        except Exception as e:
            google = [f"Google check failed: {type(e).__name__}"]

    ai = section(old, "AI answers")
    if today.weekday() == 0 or os.environ.get("RUN_AI_CHECK") == "yes":
        key = os.environ.get("GEMINI_API_KEY")
        questions = json.loads((root / "visibility_agent" / "questions.json").read_text(encoding="utf-8"))
        ai = (ai_report(root, questions, lambda q: ask_gemini(q, key), str(today.date())) if key
              else ["AI check could not run: GEMINI_API_KEY is not set."])

    report = "# Visibility report\n\n## Google\n\n" + "\n".join(google) + "\n\n## AI answers\n\n" + "\n".join(ai)
    report += "\n\n## Google profile and reviews\n\n" + "\n".join(profile_kit(root, os.environ.get("REVIEW_LINK"))) + "\n"
    report_file.write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    sys.exit(main())
