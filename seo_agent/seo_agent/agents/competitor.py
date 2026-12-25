import re
from urllib.robotparser import RobotFileParser

from ..core import Finding, Result, read_json, write_json
from ..site import UA

NAME = "Competitor Agent"


def sitemap_urls(session, site, limit_files=5):
    """Public sitemap addresses only, and only where robots.txt allows."""
    r = session.get(site + "/robots.txt", timeout=20)
    rules = RobotFileParser()
    rules.parse(r.text.splitlines() if r.status_code == 200 else [])
    queue = re.findall(r"(?im)^sitemap:\s*(\S+)", r.text) if r.status_code == 200 else []
    queue = queue or [site + "/sitemap.xml"]
    urls, read = set(), 0
    while queue and read < limit_files:
        sm = queue.pop(0)
        if not rules.can_fetch(UA, sm):
            continue
        res = session.get(sm, timeout=30)
        read += 1
        if res.status_code != 200:
            continue
        locs = re.findall(r"<loc>\s*(.*?)\s*</loc>", res.text)
        if "<sitemapindex" in res.text:
            queue += locs
        else:
            urls.update(locs[:5000])
    return urls


def run(ctx):
    if ctx["offline"]:
        return Result(status="skipped", note="Offline run: competitor sites were not visited.")
    import requests
    session = requests.Session()
    session.headers["User-Agent"] = UA
    store = ctx["data_dir"] / "competitors.json"
    seen, out, failed = read_json(store, {}), Result(), []
    for site in ctx["config"]["competitors"]:
        try:
            urls = sitemap_urls(session, site)
        except Exception:
            failed.append(site)
            continue
        if not urls:
            failed.append(site)
            continue
        new = sorted(urls - set(seen.get(site, []))) if site in seen else []
        seen[site] = sorted(urls)
        if new:
            out.findings.append(Finding(NAME, "P3", f"New pages on {site.split('//')[1]}", f"{len(new)} new in its sitemap.",
                                        "Review the topics; write only what DiaAstro can answer better.", "Topic ideas.", "report", new[:10]))
    write_json(store, seen)
    out.metrics = {"sites_read": len(ctx["config"]["competitors"]) - len(failed), "sites_not_readable": failed,
                   "rankings": "not measured (needs a search-results tracking service)"}
    if not any(seen.values()):
        out.status, out.note = "failed", "No competitor sitemap could be read."
    return out
