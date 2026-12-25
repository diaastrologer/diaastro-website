from ..core import Finding, Result

NAME = "Content Agent"


def run(ctx):
    snap, out = ctx["snapshot"], Result()
    pages = snap["pages"]
    if not pages:
        return Result(status="skipped", note="No pages to read.")

    def add(sev, title, evidence, action, benefit, change="content", urls=()):
        out.findings.append(Finding(NAME, sev, title, evidence, action, benefit, change, list(urls)))

    hidden = {u: p["dom"]["hidden_headings"] for u, p in pages.items() if p.get("dom", {}).get("hidden_headings")}
    if hidden:
        sample = next(iter(hidden.values()))[0]
        add("P0", "Hidden keyword text is on the site", f"Invisible to visitors, e.g. \"{sample}\".",
            "Delete the hidden block. Say what matters in visible, honest text.",
            "Removes a breach of Google's spam policies that can get a site demoted.", urls=hidden)
    service_words = ("career", "marriage", "love", "business", "financial", "kundli-matching", "mangal", "muhurat", "services/")
    if not any(w in u for u in pages for w in service_words):
        add("P1", "No separate service pages", f"Only {len(pages)} page addresses exist.",
            "Create one substantial page per real service (career, marriage, business, Kundli analysis), reviewed by Ruchi ji.",
            "Each service gets a page that can rank for its own searches.", "new_page")
    if not any("about" in u or "ruchi" in u for u in pages):
        add("P1", "No astrologer profile page", "No about or author address.",
            "Add a page with Ruchi ji's real experience and approach.", "Builds trust and author signals.", "new_page")
    thin = [u for u, p in pages.items() if p.get("dom") and p["dom"]["words"] < 250]
    if thin:
        add("P2", "Very short pages", f"{len(thin)} pages under 250 words.", "Add useful explanation where it helps the reader.",
            "Better answers for visitors.", urls=thin)
    out.metrics = {"words_per_page": {u: (p.get("dom") or p["raw"])["words"] for u, p in pages.items()}}
    return out
