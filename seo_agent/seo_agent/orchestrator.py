"""Decides which agents run, shares data between them, applies Quality Control, records everything."""
from datetime import date
from pathlib import Path

from . import indexnow, publisher, report, site
from .agents import analytics, competitor, content, keyword, quality, technical
from .core import Result, log, now, read_json, write_json

# Order matters: Analytics fills the data the Keyword Agent reads.
PLAN = [(analytics, "daily"), (technical, "daily"), (content, "weekly"), (keyword, "daily"), (competitor, "weekly")]


def due(frequency, today, previous):
    if previous is None or frequency == "daily":
        return True
    if frequency == "weekly":
        return (today - date.fromisoformat(previous)).days >= 7
    return (today - date.fromisoformat(previous)).days >= 28


def run(config, data_dir, snapshot=None, full=False, today=None, publish=publisher.publish):
    data_dir = Path(data_dir)
    data_dir.mkdir(parents=True, exist_ok=True)
    today = today or date.today()
    old = read_json(data_dir / "state.json", {})
    log(data_dir, "run started", full=full)
    offline = snapshot is not None
    if snapshot is None:
        try:
            snapshot = site.crawl(config["site"], config["max_pages"])
        except Exception as e:
            snapshot = {"pages": {}, "errors": [type(e).__name__], "source": "live crawl", "rendered": False}
    ctx = {"config": config, "data_dir": data_dir, "snapshot": snapshot, "offline": offline, "shared": {}}

    agents, findings = {}, []
    previous = {f["id"]: f for f in old.get("findings", [])}
    for module, frequency in PLAN:
        name = module.NAME
        last = old.get("agents", {}).get(name, {}).get("last_success")
        if not (full or due(frequency, today, last)):
            agents[name] = old["agents"][name]
            findings += [f for f in previous.values() if f["agent"] == name]
            continue
        try:
            result = module.run(ctx)
        except Exception as e:   # one agent failing must not stop the others
            result = Result(status="failed", note=type(e).__name__)
        agents[name] = {"status": result.status, "note": result.note, "metrics": result.metrics,
                        "last_success": today.isoformat() if result.status in ("ok", "partial") else last}
        if result.status in ("ok", "partial"):
            kept, blocked = quality.review(result.findings)
            findings += kept
            for f in blocked:
                log(data_dir, "blocked by quality control", title=f["title"])
        else:   # keep the last known findings rather than pretending they were fixed
            findings += [f for f in previous.values() if f["agent"] == name]
        log(data_dir, "agent finished", agent=name, status=result.status, findings=len(result.findings))

    for f in findings:
        f["first_seen"] = previous.get(f["id"], {}).get("first_seen", today.isoformat())
    findings.sort(key=lambda x: (x["severity"], x["agent"], x["title"]))
    for gone in set(previous) - {f["id"] for f in findings}:
        log(data_dir, "no longer detected", id=gone, title=previous[gone]["title"])
    agents[quality.NAME] = {"status": "ok", "note": f"{len(findings)} findings passed policy checks.", "metrics": {}, "last_success": today.isoformat()}

    autopilot = {"status": "off", "changes": []}
    if config.get("autopilot") and not offline:
        try:
            autopilot = publish(config, data_dir)
        except Exception as e:   # for example no network or no permission to push
            autopilot = {"status": "failed", "reason": str(e)[-600:], "changes": []}
            log(data_dir, "autopilot failed", reason=autopilot["reason"])

    # Runs after publishing, so it sends what is live now, including changes pushed by hand.
    notify = old.get("indexnow", {"hashes": {}})
    if config.get("autopilot") and not offline:
        try:
            status, sent, hashes = indexnow.submit(config["site"], notify.get("hashes", {}))
        except Exception as e:   # never fail the run over a notification
            status, sent, hashes = f"failed: {type(e).__name__}", [], notify.get("hashes", {})
        notify = {"status": status, "sent": sent, "hashes": hashes}
        log(data_dir, "indexnow", status=status, pages=len(sent))

    state = {"run_at": now(), "source": snapshot.get("source", "snapshot"), "agents": agents, "findings": findings,
             "autopilot": autopilot, "indexnow": notify}
    write_json(data_dir / "state.json", state)
    (data_dir / "dashboard.html").write_text(report.dashboard(state), encoding="utf-8")
    (data_dir / "report.md").write_text(report.markdown(state) + f"\n\nIndexNow: {notify.get('status', 'off')}, {len(notify.get('sent', []))} pages sent.\n", encoding="utf-8")
    log(data_dir, "run finished", findings=len(findings), autopilot=autopilot["status"])
    return state
