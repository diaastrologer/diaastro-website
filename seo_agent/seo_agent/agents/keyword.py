from ..core import Finding, Result

NAME = "Keyword Agent"
STOP = {"in", "by", "of", "to", "for", "the", "online", "free", "best", "india"}


def covering_page(keyword, pages):
    """A page covers a keyword when its title or H1 holds all the meaningful words."""
    words = [w for w in keyword.split() if w not in STOP]
    for url, p in pages.items():
        v = p.get("dom") or p["raw"]
        head = " ".join([v["title"], *v["h1"]]).lower()
        if words and all(w in head for w in words):
            return url
    return None


def run(ctx):
    pages, out = ctx["snapshot"]["pages"], Result()
    if not pages:
        return Result(status="skipped", note="No pages to compare.")
    coverage = {cluster: {k: covering_page(k, pages) for k in kws} for cluster, kws in ctx["config"]["keywords"].items()}
    for cluster, kws in coverage.items():
        missing = [k for k, u in kws.items() if not u]
        if missing:
            out.findings.append(Finding(NAME, "P2", f"No page targets {cluster} searches", "Not in any title or H1: " + ", ".join(missing),
                                        "Check real demand in Search Console or Keyword Planner, then plan a page.",
                                        "A matching page is needed before these can rank.", "new_page"))
    rows = ctx["shared"].get("gsc_rows") or []
    for r in rows:
        query, page = r["keys"][0], r["keys"][1]
        if r["impressions"] >= 50 and 3 < r["position"] <= 20:
            out.findings.append(Finding(NAME, "P1", f"Close to the top: \"{query}\"",
                f"Average position {r['position']:.1f}, {r['impressions']} impressions, {r['clicks']} clicks (28 days).",
                "Improve this page's answer to the query and link to it internally.", "Most likely quick gain.", "content", [page]))
        elif r["impressions"] >= 100 and r["ctr"] < 0.01 and r["position"] <= 10:
            out.findings.append(Finding(NAME, "P2", f"Seen but not clicked: \"{query}\"", f"CTR {r['ctr']:.1%} on {r['impressions']} impressions.",
                "Rewrite the title and description for this intent.", "More clicks at the same position.", "content", [page]))
    by_query = {}
    for r in rows:
        if r["impressions"] >= 20:
            by_query.setdefault(r["keys"][0], set()).add(r["keys"][1])
    for q, urls in by_query.items():
        if len(urls) > 1:
            out.findings.append(Finding(NAME, "P2", f"Pages compete for \"{q}\"", f"{len(urls)} pages appear.",
                "Decide which page should own this query.", "Stronger single page.", "content", sorted(urls)))
    out.metrics = {"coverage": coverage, "search_volume": "not measured (no keyword data source connected)"}
    return out
