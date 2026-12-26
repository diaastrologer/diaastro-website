"""Autopilot: fix in a private clone, test, publish, check the live site, and undo if the check fails."""
import functools
import hashlib
import os
import subprocess
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from . import fixes
from .core import log, read_json, write_json


class PublishError(Exception):
    pass


def sh(args, cwd, **env):
    r = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=900, env={**os.environ, "GIT_TERMINAL_PROMPT": "0", **env})
    if r.returncode:
        raise PublishError(f"{' '.join(args[:3])} failed: {(r.stderr or r.stdout)[-600:]}")
    return r.stdout.strip()


class PrettyHandler(SimpleHTTPRequestHandler):
    """Serves a build the way Netlify does: /kundli -> kundli.html."""
    def translate_path(self, path):
        real = super().translate_path(path)
        return real + ".html" if not os.path.exists(real) and os.path.exists(real + ".html") else real

    def log_message(self, *args):
        pass


def browser_problems(base):
    """Open the two pages in a real browser. An empty list means they work."""
    from playwright.sync_api import sync_playwright
    problems = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        checks = [("/", "Find Clarity", ".faq-question", ".faq-answer"),
                  ("/kundli", "Download Your Free Janam Kundli", ".k-primary", ".k-error")]
        checks += [(f"/{x['slug']}", x["h1"], None, None) for x in fixes.PAGES]
        for path, expect, click, result in checks:
            page, errors = browser.new_page(), []
            page.on("pageerror", lambda e: errors.append(str(e)[:120]))
            try:
                page.goto(base + path, wait_until="networkidle", timeout=60000)
                page.get_by_text(expect).first.wait_for(timeout=30000)
                if click:   # the text is there without JavaScript, so also prove the page reacts
                    page.locator(click).first.click()
                    page.locator(result).first.wait_for(timeout=15000)
            except Exception as e:
                problems.append(f"{path}: {type(e).__name__}")
            problems += [f"{path}: {x}" for x in errors]
            page.close()
        browser.close()
    return problems


def test_build(repo):
    sh(["npm", "ci", "--no-audit", "--no-fund"], repo)
    sh(["npx", "react-scripts", "test", "--watchAll=false", "--passWithNoTests"], repo, CI="true")
    sh(["npm", "run", "build"], repo, CI="true")
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(PrettyHandler, directory=str(Path(repo) / "build")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        problems = browser_problems(f"http://127.0.0.1:{server.server_port}")
    finally:
        server.shutdown()
    if problems:
        raise PublishError("Built site failed the browser check: " + "; ".join(problems))


def live_problems(site, commit, wait=900, pause=20):
    import requests
    end = time.time() + wait
    while True:
        try:
            if requests.get(f"{site}/seo-version.txt", timeout=20, headers={"Cache-Control": "no-cache"}).text.strip() == commit:
                break
        except requests.RequestException:
            pass
        if time.time() > end:
            return ["the new version never appeared (the host's build probably failed)"]
        time.sleep(pause)
    problems = []
    for path, expect in [("/", "DiaAstro"), ("/kundli", "Free Janam Kundli"), ("/sitemap.xml", "<urlset"), ("/career-astrology", "Career Astrology Consultation")]:
        r = requests.get(site + path, timeout=30)
        if r.status_code != 200 or expect not in r.text:
            problems.append(f"{path} returned {r.status_code} or unexpected content")
    return problems + browser_problems(site)


def publish(config, data_dir, build=test_build, check=live_problems):
    data_dir = Path(data_dir)
    repo = data_dir / "website"
    if not (repo / ".git").exists():
        sh(["git", "clone", config["repo"], str(repo)], data_dir)
    sh(["git", "fetch", "origin"], repo)
    sh(["git", "checkout", "-B", "main", "origin/main"], repo)
    sh(["git", "reset", "--hard", "origin/main"], repo)
    sh(["git", "clean", "-fd", "-e", "node_modules"], repo)   # this clone belongs to the agent alone

    changes = fixes.apply_all(repo)
    if not changes:
        return {"status": "nothing to change", "changes": []}
    sh(["git", "add", "-A", "src", "public", "scripts", "package.json", "netlify.toml"], repo)
    fingerprint = hashlib.sha1(sh(["git", "diff", "--cached", "-I", "<lastmod>"], repo).encode()).hexdigest()
    failed = read_json(data_dir / "failed.json", [])
    if fingerprint in failed:
        return {"status": "held: this exact change failed before", "changes": changes}

    def give_up(status, reason):
        write_json(data_dir / "failed.json", failed + [fingerprint])
        log(data_dir, status, reason=reason, changes=changes)
        return {"status": status, "reason": reason, "changes": changes}

    try:
        build(repo)
    except (PublishError, subprocess.TimeoutExpired) as e:
        return give_up("not published: tests failed", str(e))
    identity = ["-c", "user.name=DiaAstro SEO Agent", "-c", "user.email=seo-agent@diaastro.in"]
    sh(["git", *identity, "commit", "-m", "SEO agent: " + "; ".join(changes)], repo)
    commit = sh(["git", "rev-parse", "HEAD"], repo)
    sh(["git", "push", "origin", "main"], repo)   # a failed push raises: nothing went live
    log(data_dir, "published", commit=commit, changes=changes)

    try:
        problems = check(config["site"], commit)
    except Exception as e:   # if the site cannot be checked, do not leave an unverified change live
        problems = [f"live check crashed: {type(e).__name__}"]
    if problems:
        sh(["git", *identity, "revert", "--no-edit", commit], repo)
        sh(["git", "push", "origin", "main"], repo)
        return give_up("rolled back", "; ".join(problems))
    log(data_dir, "verified live", commit=commit)
    return {"status": "published and verified", "commit": commit, "changes": changes}
