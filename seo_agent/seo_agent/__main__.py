import argparse
import subprocess
import sys
from pathlib import Path

from . import orchestrator
from .core import read_json

ROOT = Path(__file__).resolve().parent.parent


def main():
    p = argparse.ArgumentParser(prog="seo_agent")
    p.add_argument("command", choices=["run"])
    p.add_argument("--full", action="store_true", help="run every agent now")
    p.add_argument("--snapshot", help="use a saved copy of the site instead of fetching it (never publishes)")
    a = p.parse_args()
    data = ROOT / "data"
    config = read_json(ROOT / "config.json", None)
    snap = read_json(a.snapshot, None) if a.snapshot else None
    state = orchestrator.run(config, data, snap, a.full)
    for name, agent in state["agents"].items():
        print(f"{name}: {agent['status']} {agent['note']}")
    auto = state["autopilot"]
    print(f"Autopilot: {auto['status']} {auto.get('reason', '')}")
    print(f"{len(state['findings'])} findings. Open {data / 'dashboard.html'}")
    if sys.platform == "darwin" and auto["status"] != "nothing to change":
        subprocess.run(["osascript", "-e", f'display notification "Autopilot: {auto["status"][:60]}" with title "DiaAstro SEO"'])
    if auto["status"].startswith(("failed", "rolled back", "not published")):
        sys.exit(1)   # a failed run on GitHub sends an email


main()
