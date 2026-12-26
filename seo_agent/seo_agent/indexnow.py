"""Tells IndexNow search engines (Bing and others) which live pages changed. Google does not use IndexNow."""
import hashlib
import re
from urllib.parse import urlsplit

import requests

KEY = "7c1f9a4e2b8d4c06a53e1d9f0b6a2c48"   # public by design: the same value is served at /<KEY>.txt
ENDPOINT = "https://api.indexnow.org/indexnow"


def fingerprint(html):
    """Visible text only, so a rebuild that just renames script files is not a change."""
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", html)
    text = " ".join(re.sub(r"(?s)<[^>]+>", " ", text).split())
    return hashlib.sha1(text.encode("utf-8")).hexdigest()


def submit(site, before, http=requests):
    """Returns (status, urls_sent, hashes). Hashes are only updated for pages that were accepted."""
    host = urlsplit(site).netloc
    key_file = http.get(f"{site}/{KEY}.txt", timeout=30)
    if key_file.status_code != 200 or key_file.text.strip() != KEY:
        return "key file is not live yet", [], before
    sitemap = http.get(f"{site}/sitemap.xml", timeout=30)
    sitemap.raise_for_status()
    now = {}
    for url in re.findall(r"<loc>\s*(.*?)\s*</loc>", sitemap.text):
        if urlsplit(url).netloc != host:
            continue
        page = http.get(url, timeout=30)
        if page.status_code == 200:
            now[url] = fingerprint(page.text)
    changed = [u for u, h in now.items() if before.get(u) != h]
    if not changed:
        return "no page changed", [], before
    reply = http.post(ENDPOINT, json={"host": host, "key": KEY, "keyLocation": f"{site}/{KEY}.txt",
                                      "urlList": changed}, timeout=30)
    if reply.status_code not in (200, 202):
        return f"rejected with status {reply.status_code}", [], before
    return "submitted", changed, {**before, **{u: now[u] for u in changed}}
