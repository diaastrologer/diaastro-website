"""Policy gate. Every finding passes through here before it is stored or shown."""
import re

NAME = "Quality Control Agent"
FORBIDDEN = re.compile(r"(buy|purchase)\w* (back)?links|fake (review|testimonial|credential)|doorway|cloak|hidden (seo )?text to|guaranteed (cure|profit|return|result)", re.I)
# The autopilot can make these changes itself (see fixes.py). Everything else is reported only.
AUTOFIX = {"Hidden keyword text is on the site", "There is no XML sitemap", "Missing pages return 200 (soft 404)",
           "robots.txt does not point to a sitemap", "Canonical URL missing", "Structured data missing",
           "Social sharing tags missing", "Pages share the same meta descriptions", "Pages share the same titles"}


def classify(finding):
    if FORBIDDEN.search(finding.action):
        return "never"
    return "auto-fix" if finding.title in AUTOFIX else "report only"


def review(findings):
    kept, blocked, ids = [], [], set()
    for f in findings:
        if f.id in ids or not f.evidence.strip():
            continue
        ids.add(f.id)
        item = {**f.to_dict(), "level": classify(f)}
        (blocked if item["level"] == "never" else kept).append(item)
    kept.sort(key=lambda x: (x["severity"], x["agent"], x["title"]))
    return kept, blocked
