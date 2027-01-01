"""Safe, repeatable changes to the website repository. Each returns a description if it changed something."""
import base64
import json
import re
import shutil
from datetime import date
from html import escape
from pathlib import Path

ASSET = Path(__file__).parent / "assets" / "seo-postbuild.js"
SITE = "https://diaastro.in"
PAGES = json.loads((Path(__file__).parent / "assets" / "pages.json").read_text(encoding="utf-8"))
MARK = "<!-- page managed by the DiaAstro SEO agent -->"
WHATSAPP = "https://wa.me/918625815099?text=Hi%2C%20I%20would%20like%20to%20book%20a%20consultation"
CSS = ("body{margin:0;background:#0B0F2F;color:#F6F1E4;font:18px/1.7 system-ui,sans-serif}header,main,footer{max-width:760px;margin:auto;padding:16px 20px}"
       "h1,h2{font-family:Georgia,serif;color:#E2C36B;line-height:1.3}h1{font-size:2.1rem}a{color:#FFD700}nav a{display:inline-block;margin:4px 14px 4px 0}"
       ".cta{display:inline-block;background:#D4AF37;color:#0B0F2F;font-weight:700;padding:13px 24px;border-radius:40px;text-decoration:none;margin:6px 10px 6px 0}"
       "footer{border-top:1px solid #D4AF3755;font-size:.95rem}")


OFFICE = "Office 308, Zen Square, Kharadi, Pune 411014"
PLACE = {"@type": "Place", "address": {"@type": "PostalAddress", "streetAddress": "Office 308, Zen Square, Vitthal Nagar, Kharadi",
         "addressLocality": "Pune", "addressRegion": "Maharashtra", "postalCode": "411014", "addressCountry": "IN"}}


def page_html(page):
    url = f"{SITE}/{page['slug']}"
    e = escape
    graph = [{"@type": "WebPage", "url": url, "name": page["title"], "description": page["description"]},
             {"@type": "BreadcrumbList", "itemListElement": [
                 {"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"},
                 {"@type": "ListItem", "position": 2, "name": page["nav"], "item": url}]}]
    org = {"@type": "Organization", "name": "DiaAstro", "url": SITE + "/"}
    if page["slug"] == "about-ruchi-bhardwaj":
        graph.append({"@type": "Person", "name": "Ruchi Bhardwaj", "jobTitle": "Vedic Astrologer", "url": url,
                      "image": SITE + "/Ruchi_Bhardwaj.jpg", "knowsLanguage": ["en", "hi", "pa"], "worksFor": org, "workLocation": PLACE})
    elif page["slug"] == "astrology-course":
        graph.append({"@type": "Course", "name": page["h1"], "description": page["description"], "url": url, "provider": org})
    else:
        graph.append({"@type": "Service", "name": page["h1"], "url": url, "areaServed": "IN",
                      "provider": {"@type": "Organization", "name": "DiaAstro", "url": SITE + "/"}})
    body = "".join(f"<h2>{e(h)}</h2>" + "".join(f"<p>{e(t)}</p>" for t in paras) for h, paras in page["sections"])
    links = "".join(f'<a href="/{p["slug"]}">{e(p["nav"])}</a>' for p in PAGES if p["slug"] != page["slug"])
    photo = '<p><img src="/Ruchi_Bhardwaj.jpg" alt="Astrologer Ruchi Bhardwaj" width="260" height="260"></p>' if page["slug"] == "about-ruchi-bhardwaj" else ""
    return (f'<!doctype html>\n{MARK}\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{e(page["title"])}</title><meta name="description" content="{e(page["description"])}"><link rel="canonical" href="{url}">'
            f'<meta property="og:title" content="{e(page["title"])}"><meta property="og:description" content="{e(page["description"])}">'
            f'<meta property="og:url" content="{url}"><meta property="og:image" content="{SITE}/Ruchi_Bhardwaj.jpg"><link rel="icon" href="/favicon.ico">'
            f'<script type="application/ld+json">{json.dumps({"@context": "https://schema.org", "@graph": graph})}</script>'
            f'<style>{CSS}</style></head><body><header><a href="/">DiaAstro home</a></header><main><h1>{e(page["h1"])}</h1>{photo}'
            f'<p>{e(page["intro"])}</p>{body}<p>Kharadi office: {OFFICE}. We serve clients across India and worldwide.</p><p>Fees are shared on call: <a href="tel:+918625815099">+91 8625815099</a></p><p><a class="cta" href="{WHATSAPP}">Book on WhatsApp</a><a class="cta" href="/kundli">Free Kundli</a></p>'
            f'<p><small>Vedic astrology is a traditional interpretive practice. It does not guarantee outcomes and is not medical, legal or financial advice.</small></p>'
            f'</main><footer><nav>{links}<a href="/kundli">Free Janam Kundli</a></nav></footer></body></html>\n')


def service_pages(repo):
    changed = 0
    for page in PAGES:
        target, html = repo / "public" / f"{page['slug']}.html", page_html(page)
        if target.exists() and (read(target) == html or MARK not in read(target)):
            continue   # up to date, or a person has taken the page over
        target.write_text(html, encoding="utf-8")
        changed += 1
    return f"Added or updated {changed} service and profile pages" if changed else None


def internal_links(repo):
    app = repo / "src" / "App.js"
    s = before = read(app)
    targets = {"Career Astrology": "career-astrology", "Share Market Guidance": "business-astrology",
               "Marriage Compatibility": "marriage-astrology", "Birth Chart Analysis": "birth-chart-analysis"}
    for label, slug in targets.items():
        s = s.replace(f'<span className="footer-text">{label}</span>', f'<a className="footer-link" href="/{slug}">{label}</a>')
    about = '<button className="footer-link" onClick={() => scrollToSection(\'about\')}>About Us</button>'
    s = s.replace(about, '<a className="footer-link" href="/about-ruchi-bhardwaj">About Ruchi Bhardwaj</a>')
    if s == before:
        return None
    app.write_text(s, encoding="utf-8")
    return "Linked the new pages from the home page"


def lighter_photo(repo):
    app, photo = repo / "src" / "App.js", repo / "public" / "Ruchi_Bhardwaj.jpg"
    s = read(app)
    for m in re.finditer(r'"data:image/(?:png|jpe?g);base64,([A-Za-z0-9+/=]+)"', s):
        if photo.exists() and base64.b64decode(m.group(1)) == photo.read_bytes():   # only if the file is identical
            s = s[:m.start()] + '"/Ruchi_Bhardwaj.jpg" loading="lazy" width="400" height="400"' + s[m.end():]
            s = s.replace('alt="Astrologer Ruchi Bhardwaj - Best Astrologer in India"', 'alt="Astrologer Ruchi Bhardwaj"')
            app.write_text(s, encoding="utf-8")
            return "Moved the photo out of the code, so pages load faster"
    return None


def keep_prerendered_kundli(repo):
    """Load the Kundli code first, then replace the ready-made page, so it never flashes blank."""
    idx = repo / "src" / "index.js"
    if not idx.exists():
        return None
    s = read(idx)
    old = "root.render(\n  <React.StrictMode>\n    {isKundli ? <React.Suspense fallback={null}><KundliPage /></React.Suspense> : <App />}\n  </React.StrictMode>\n);"
    if old not in s:
        return None
    s = s.replace("const KundliPage = React.lazy(() => import('./kundli/KundliPage'));\n", "")
    s = s.replace(old, "const show = (Page) => root.render(\n  <React.StrictMode>\n    <Page />\n  </React.StrictMode>\n);\n"
                       "if (isKundli) import('./kundli/KundliPage').then((m) => show(m.default));\nelse show(App);")
    idx.write_text(s, encoding="utf-8")
    return "Kept the Kundli page visible while it loads"


def read(p):
    return p.read_text(encoding="utf-8")


def remove_hidden_text(repo):
    app = repo / "src" / "App.js"
    s = read(app)
    m = re.search(r'(?m)^([ \t]*)(?:\{/\* SEO Meta Information \*/\}\r?\n\1)?<div className="seo-hidden">\r?\n(?:.*\r?\n)*?\1</div>\r?\n', s)
    if not m or m.group(0).count("<div") != 1:   # never remove anything with nested blocks
        return None
    app.write_text(s[:m.start()] + s[m.end():], encoding="utf-8")
    return "Removed hidden keyword text"


def blog_posts(repo):
    """Titles and addresses of published blog articles (see blog_agent/run.py)."""
    out = []
    for path in sorted((Path(repo) / "content" / "blog" / "published").glob("*.md")):
        title = next((l[6:].strip() for l in path.read_text(encoding="utf-8").splitlines() if l.startswith("title:")), path.stem)
        out.append((title, f"{SITE}/blog/{path.stem}"))
    return out


def sitemap(repo):
    p = repo / "public" / "sitemap.xml"
    wanted = [SITE + "/", SITE + "/kundli", SITE + "/panchang"] + [f"{SITE}/{x['slug']}" for x in PAGES]
    posts = blog_posts(repo)
    if posts:
        wanted += [SITE + "/blog/"] + [url for _, url in posts]
    if p.exists() and re.findall(r"<loc>(.*?)</loc>", read(p)) == wanted:
        return None
    today = date.today().isoformat()
    old = dict(re.findall(r"<loc>(.*?)</loc><lastmod>(.*?)</lastmod>", read(p))) if p.exists() else {}
    if posts:
        old.pop(SITE + "/blog/", None)   # the blog list changes with every new article
    urls = "".join(f"  <url><loc>{u}</loc><lastmod>{old.get(u, today)}</lastmod></url>\n" for u in wanted)
    p.write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                 + urls + "</urlset>\n", encoding="utf-8")
    return "Updated sitemap.xml"


def llms(repo):
    p = repo / "public" / "llms.txt"
    listed = "".join(f"- [{x['nav']}]({SITE}/{x['slug']}): {x['description']}\n" for x in PAGES)
    text = ("# DiaAstro\n\n"
            "> Vedic astrology consultations and online astrology classes by Ruchi Bhardwaj. "
            "Languages for consultations: English, Hindi, Punjabi. We serve clients across India and worldwide.\n\n"
            "Astrology is a traditional interpretive practice. It does not guarantee outcomes and is not medical, legal or financial advice.\n\n"
            f"## Pages\n\n- [Home]({SITE}/): services, FAQ and contact\n{listed}"
            f"- [Free Janam Kundli]({SITE}/kundli): birth chart calculator\n"
            f"- [Panchang]({SITE}/panchang): daily Tithi, Nakshatra, Rahu Kaal and Muhurat by city\n"
            + "".join(f"- [{t}]({u}): article by Ruchi Bhardwaj\n" for t, u in blog_posts(repo)) + "\n"
            f"## Policies\n\n- [Privacy Policy]({SITE}/privacy)\n- [Terms of Use]({SITE}/terms)\n\n"
            "## Contact\n\nPhone and WhatsApp: +91 8625815099 (also for fees). Email: ruchi.bhardwaj@diaastro.in\n\n"
            f"Kharadi office: {OFFICE}. We serve clients across India and worldwide.\n")
    if p.exists() and read(p) == text:
        return None
    p.write_text(text, encoding="utf-8")
    return "Updated llms.txt"


def robots(repo):
    p = repo / "public" / "robots.txt"
    s = read(p) if p.exists() else "User-agent: *\nDisallow:\n"
    if "sitemap:" in s.lower():
        return None
    p.write_text(s.rstrip() + f"\n\nSitemap: {SITE}/sitemap.xml\n", encoding="utf-8")
    return "Linked the sitemap in robots.txt"


def page_heads(repo):
    pkg_file, script = repo / "package.json", repo / "scripts" / "seo-postbuild.js"
    pkg = json.loads(read(pkg_file))
    wanted = "react-scripts build && node scripts/seo-postbuild.js"
    if script.exists() and read(script) == read(ASSET) and pkg["scripts"]["build"] == wanted:
        return None
    if pkg["scripts"]["build"] not in ("react-scripts build", wanted):
        return None   # someone changed the build; leave it alone
    script.parent.mkdir(exist_ok=True)
    shutil.copyfile(ASSET, script)
    pkg["scripts"]["build"] = wanted
    pkg_file.write_text(json.dumps(pkg, indent=2) + "\n", encoding="utf-8")
    toml = repo / "netlify.toml"
    s = read(toml)
    s2 = re.sub(r'(?ms)^(?:# This fixes the blank page[^\n]*\n)?\[\[redirects\]\]\s*\n\s*from\s*=\s*"/\*"\s*\n\s*to\s*=\s*"/index\.html"\s*\n\s*status\s*=\s*200\s*\n?', "", s)
    toml.write_text(s2.rstrip() + "\n", encoding="utf-8")
    return "Page text readable without JavaScript, canonical and social tags, structured data, real 404 page"


FIXES = [remove_hidden_text, lighter_photo, internal_links, keep_prerendered_kundli, service_pages, sitemap, llms, robots, page_heads]


def apply_all(repo):
    repo = Path(repo)
    return [done for fix in FIXES if (done := fix(repo))]
