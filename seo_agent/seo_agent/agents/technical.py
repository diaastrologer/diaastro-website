from ..core import Finding, Result

NAME = "Technical SEO Agent"


def run(ctx):
    snap, out = ctx["snapshot"], Result()
    if not snap["pages"]:
        return Result(status="failed", note="The site could not be fetched: " + "; ".join(snap["errors"][:3]))

    def add(sev, title, evidence, action, benefit, change="code", urls=()):
        out.findings.append(Finding(NAME, sev, title, evidence, action, benefit, change, list(urls)))

    pages = snap["pages"]
    views = {u: p.get("dom") or p["raw"] for u, p in pages.items()}
    thin = [u for u, p in pages.items() if p["raw"]["words"] < 50]
    if thin:
        add("P0", "Page content is missing from the server's HTML",
            f"{len(thin)} of {len(pages)} pages send under 50 words before JavaScript runs.",
            "Prerender each public page to static HTML at build time.",
            "Search and AI crawlers can read the page without running JavaScript.", urls=thin)
    sm = snap["sitemap"]
    if not sm["valid"]:
        add("P0", "There is no XML sitemap", f"/sitemap.xml returns status {sm['status']} but is not a sitemap.",
            "Add public/sitemap.xml listing every page, then submit it in Search Console.", "Google can discover all pages.")
    if snap["missing_page_status"] == 200:
        add("P1", "Missing pages return 200 (soft 404)", "A made-up address returned status 200.",
            "Serve a real 404 page for unknown addresses (Netlify redirect rules).",
            "Google does not index junk or broken addresses.", "redirects")
    if snap["robots"]["status"] == 200 and "sitemap:" not in snap["robots"]["text"].lower():
        add("P2", "robots.txt does not point to a sitemap", "No Sitemap: line.",
            "Add 'Sitemap: https://diaastro.in/sitemap.xml'.", "Faster discovery.")
    for label, key, sev, action in [
            ("Canonical URL missing", "canonical", "P1", "Add a self-referencing canonical tag to each page."),
            ("Structured data missing", "jsonld", "P1", "Add truthful Organization, Person, WebSite and Service JSON-LD."),
            ("Social sharing tags missing", "og", "P2", "Add Open Graph title, description and image.")]:
        bad = [u for u, v in views.items() if not v.get(key)]
        if bad:
            add(sev, label, f"{len(bad)} of {len(views)} pages.", action, "Clearer signals to search and social platforms.", urls=bad)
    for key, label in [("title", "titles"), ("description", "meta descriptions")]:
        groups = {}
        for u, p in pages.items():
            groups.setdefault((p.get("dom") or p["raw"])[key].strip(), []).append(u)
        dup = [u for g in groups.values() if len(g) > 1 for u in g]
        if dup:
            add("P1", f"Pages share the same {label}", f"{len(dup)} pages have duplicates.",
                f"Give every page its own {key}.", "Each page can rank for its own topic.", urls=dup)
    bad_h1 = [u for u, v in views.items() if len(v["h1"]) != 1]
    if snap["rendered"] and bad_h1:
        add("P2", "Pages without exactly one visible H1", f"{len(bad_h1)} pages.",
            "Keep one clear H1 per page.", "Clearer page topic.", urls=bad_h1)
    broken = [u for u, p in pages.items() if p["status"] >= 400]
    if broken:
        add("P1", "Broken internal links", f"{len(broken)} addresses return errors.", "Fix or remove the links.", "No dead ends.", urls=broken)
    slow = [u for u, p in pages.items() if p.get("ms", 0) > 1500]
    if slow:
        add("P2", "Slow server response", f"{len(slow)} pages took over 1.5 s.", "Check hosting and caching.", "Better experience.", urls=slow)
    if not any(v.get("analytics") for v in views.values()):
        add("P1", "No visitor analytics on the site", "No Google Analytics tag found on any page.",
            "Add a GA4 tag and record WhatsApp, call and booking clicks, with a consent notice.", "Organic enquiries become measurable.")
    out.metrics = {"pages_crawled": len(pages), "sitemap_urls": len(sm["urls"]), "rendered_checks": snap["rendered"],
                   "core_web_vitals": "not measured (needs field data from Search Console)"}
    return out
