"""Fetches the site once per run and shares the pages with every agent."""
import re
import time
from html.parser import HTMLParser
from urllib.parse import urljoin, urldefrag, urlparse
from urllib.robotparser import RobotFileParser

UA = "DiaAstroSEOAgent/1.0 (+https://diaastro.in)"
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
HIDDEN_STYLE = re.compile(r"display\s*:\s*none|visibility\s*:\s*hidden", re.I)


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.d = {"title": "", "description": "", "canonical": "", "h1": [], "h2": [], "links": [], "imgs_no_alt": 0,
                  "jsonld": 0, "og": 0, "robots": "", "text": [], "analytics": False}
        self._tag = None
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag in ("script", "style", "noscript"):
            self._skip += 1
            if a.get("type") == "application/ld+json":
                self.d["jsonld"] += 1
            if re.search(r"googletagmanager|gtag|google-analytics", a.get("src", "")):
                self.d["analytics"] = True
        elif tag == "meta":
            if a.get("name") == "description":
                self.d["description"] = a.get("content", "")
            if a.get("name") == "robots":
                self.d["robots"] = a.get("content", "")
            if a.get("property", "").startswith("og:"):
                self.d["og"] += 1
        elif tag == "link" and a.get("rel") == "canonical":
            self.d["canonical"] = a.get("href", "")
        elif tag == "a" and a.get("href"):
            self.d["links"].append(a["href"])
        elif tag == "img" and "alt" not in a:
            self.d["imgs_no_alt"] += 1
        if tag in ("title", "h1", "h2"):
            self._tag = tag
            if tag != "title":
                self.d[tag].append("")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript"):
            self._skip = max(0, self._skip - 1)
        if tag == self._tag:
            self._tag = None

    def handle_data(self, data):
        if self._skip:
            return
        if self._tag == "title":
            self.d["title"] += data
            return
        if self._tag in ("h1", "h2"):
            self.d[self._tag][-1] += data
        if data.strip():
            self.d["text"].append(data.strip())


def parse(html):
    p = PageParser()
    p.feed(html)
    d = p.d
    d["words"] = len(" ".join(d.pop("text")).split())
    return d


# Runs in a real browser: the page as Google would see it after JavaScript.
RENDERED_JS = """() => {
 const q = s => [...document.querySelectorAll(s)];
 const hidden = e => { for (let n = e; n && n !== document.body; n = n.parentElement) {
   const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden') return true; } return false; };
 return {title: document.title,
   description: q('meta[name=description]')[0]?.content || '',
   canonical: q('link[rel=canonical]')[0]?.href || '',
   h1: q('h1').filter(e => !hidden(e)).map(e => e.innerText),
   h2: q('h2').filter(e => !hidden(e)).map(e => e.innerText),
   hidden_headings: q('h1,h2,h3').filter(hidden).filter(e => e.closest('[class*=seo]')).map(e => e.textContent),
   links: q('a[href]').map(a => a.getAttribute('href')),
   imgs_no_alt: q('img').filter(i => !i.hasAttribute('alt')).length,
   jsonld: q('script[type="application/ld+json"]').length,
   og: q('meta[property^="og:"]').length,
   analytics: q('script[src]').some(s => /googletagmanager|gtag|google-analytics/.test(s.src)),
   words: document.body.innerText.split(/\\s+/).filter(Boolean).length};
}"""


def crawl(site, max_pages=100, session=None, render=True):
    import requests
    s = session or requests.Session()
    s.headers["User-Agent"] = UA
    site = site.rstrip("/")
    snap = {"site": site, "source": "live crawl", "pages": {}, "rendered": False, "errors": []}

    def get(url):
        started = time.time()
        r = s.get(url, timeout=30)
        return r, round((time.time() - started) * 1000)

    robots, _ = get(site + "/robots.txt")
    snap["robots"] = {"status": robots.status_code, "text": robots.text[:2000]}
    rules = RobotFileParser()
    rules.parse(robots.text.splitlines() if robots.status_code == 200 else [])
    sm, _ = get(site + "/sitemap.xml")
    urls = re.findall(r"<loc>\s*(.*?)\s*</loc>", sm.text)
    snap["sitemap"] = {"status": sm.status_code, "valid": "<urlset" in sm.text or "<sitemapindex" in sm.text, "urls": urls}
    missing, _ = get(site + "/seo-agent-check-missing-page")
    snap["missing_page_status"] = missing.status_code

    browser = page = pw = None
    if render:
        try:
            from playwright.sync_api import sync_playwright
            pw = sync_playwright().start()
            browser = pw.chromium.launch()
            page = browser.new_page(user_agent=UA)
            snap["rendered"] = True
        except Exception as e:  # optional dependency
            snap["errors"].append(f"Rendered checks skipped: {type(e).__name__}")

    queue, seen = [site + "/"] + urls, set()
    while queue and len(snap["pages"]) < max_pages:
        url = urldefrag(queue.pop(0))[0]
        if url in seen or urlparse(url).netloc != urlparse(site).netloc or not rules.can_fetch(UA, url):
            continue
        seen.add(url)
        try:
            r, ms = get(url)
            entry = {"status": r.status_code, "redirects": len(r.history), "ms": ms, "raw": parse(r.text)}
            if page and r.status_code == 200:
                page.goto(url, wait_until="networkidle", timeout=60000)
                entry["dom"] = page.evaluate(RENDERED_JS)
        except Exception as e:
            snap["errors"].append(f"{url}: {type(e).__name__}")
            continue
        snap["pages"][url] = entry
        for href in (entry.get("dom") or entry["raw"])["links"]:
            if not href.startswith(("#", "mailto:", "tel:", "javascript:")):
                queue.append(urljoin(url, href))
    if browser:
        browser.close()
        pw.stop()
    return snap
