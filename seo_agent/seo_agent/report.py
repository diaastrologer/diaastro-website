from html import escape

CSS = """body{margin:0;background:#0B0F2F;color:#F6F1E4;font:19px/1.55 system-ui,sans-serif}main{max-width:980px;margin:auto;padding:24px 16px}
h1,h2{color:#E2C36B;line-height:1.3}.card{background:#141a45;border:1px solid #D4AF3766;border-radius:14px;padding:16px 20px;margin:14px 0}
.P0{border-left:10px solid #ff6b5e}.P1{border-left:10px solid #ffb02e}.P2{border-left:10px solid #E2C36B}.P3{border-left:10px solid #8b93c9}
table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:8px;border-bottom:1px solid #D4AF3733;vertical-align:top}
code{background:#0B0F2F;padding:2px 7px;border-radius:6px;overflow-wrap:anywhere}a{color:#E2C36B;overflow-wrap:anywhere}"""


def dashboard(state):
    e = lambda x: escape(str(x))
    items = state["findings"]
    auto = state.get("autopilot", {"status": "off", "changes": []})
    pilot = e(auto["status"]) + ("".join(f"<br>• {e(c)}" for c in auto["changes"])) + (f"<br>{e(auto['reason'])}" if auto.get("reason") else "")
    counts = " · ".join(f"{s}: {sum(f['severity'] == s for f in items)}" for s in ("P0", "P1", "P2", "P3"))
    agents = "".join(f"<tr><td>{e(n)}</td><td>{e(a['status'])}</td><td>{e(a['note'])}</td></tr>" for n, a in state["agents"].items())
    cards = "".join(
        f"<div class='card {e(f['severity'])}'><h2>{e(f['severity'])} · {e(f['title'])}</h2><p>{e(f['evidence'])}</p>"
        f"<p><b>Do:</b> {e(f['action'])}<br><b>Why:</b> {e(f['benefit'])}</p>"
        f"<p>{e(f['agent'])} · {e(f['level'])} · since {e(f['first_seen'])}</p></div>"
        for f in items)
    a = state["agents"].get("Analytics Agent", {}).get("metrics", {})
    sc, ga = a.get("search_console"), a.get("ga4_organic")
    traffic = (f"Clicks {sc['clicks']}, impressions {sc['impressions']}, CTR {sc['ctr']:.1%} ({e(a['period'])}, India). {e(sc['note'])}" if sc
               else "Not connected. No numbers are estimated.")
    if ga:
        traffic += f" GA4 organic sessions {ga['sessions']:.0f}, key events {ga['key_events']:.0f}."
    return (f"<!doctype html><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><meta name='robots' content='noindex'>"
            f"<title>DiaAstro SEO Dashboard</title><style>{CSS}</style><main><h1>DiaAstro SEO Dashboard</h1>"
            f"<p>Last run {e(state['run_at'])} · {e(state['source'])}</p><div class='card'><b>Organic search:</b> {traffic}<br>"
            f"<b>Findings:</b> {counts}<br><b>Autopilot:</b> {pilot}</div>"
            f"<h2>Agents</h2><div class='card'><table><tr><th>Agent</th><th>Status</th><th>Note</th></tr>{agents}</table></div>"
            f"<h2>Findings</h2>{cards}</main>")


def markdown(state):
    lines = [f"# DiaAstro SEO report", "", f"Run: {state['run_at']} · Source: {state['source']}", "", "## Agents", ""]
    lines += [f"- {n}: {a['status']}. {a['note']}" for n, a in state["agents"].items()]
    auto = state.get("autopilot", {"status": "off", "changes": []})
    sc = state["agents"].get("Analytics Agent", {}).get("metrics", {}).get("search_console")
    if sc:
        lines += ["", "## Google searches (India, last 28 days)", "",
                  f"Clicks {sc['clicks']}, impressions {sc['impressions']}, click rate {sc['ctr']:.1%}. {sc['note']}"]
    lines += ["", "## Autopilot", "", auto["status"], *[f"- {c}" for c in auto["changes"]], "", "## Findings", ""]
    for f in state["findings"]:
        lines += [f"### {f['severity']} {f['title']} (`{f['id']}`)", "", f"- Evidence: {f['evidence']}", f"- Action: {f['action']}",
                  f"- Benefit: {f['benefit']}", f"- {f['level']}", ""]
    return "\n".join(lines)
