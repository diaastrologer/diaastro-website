"""Google Search Console and GA4, read-only. Needs a service account key that stays on this machine."""
import os
from datetime import date, timedelta
from urllib.parse import quote

from ..core import Result

NAME = "Analytics Agent"
SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly", "https://www.googleapis.com/auth/analytics.readonly"]


def google_session(key_file):
    from google.oauth2 import service_account
    from google.auth.transport.requests import AuthorizedSession
    return AuthorizedSession(service_account.Credentials.from_service_account_file(key_file, scopes=SCOPES))


def fetch_gsc(session, site, start, end):
    url = f"https://www.googleapis.com/webmasters/v3/sites/{quote(site, safe='')}/searchAnalytics/query"
    body = {"startDate": str(start), "endDate": str(end), "dimensions": ["query", "page"], "rowLimit": 1000,
            "dimensionFilterGroups": [{"filters": [{"dimension": "country", "expression": "ind"}]}]}
    r = session.post(url, json=body, timeout=60)
    r.raise_for_status()
    return r.json().get("rows", [])


def fetch_ga4(session, prop, start, end):
    body = {"dateRanges": [{"startDate": str(start), "endDate": str(end)}], "metrics": [{"name": "sessions"}, {"name": "keyEvents"}],
            "dimensionFilter": {"filter": {"fieldName": "sessionDefaultChannelGroup", "stringFilter": {"value": "Organic Search"}}}}
    r = session.post(f"https://analyticsdata.googleapis.com/v1beta/properties/{prop}:runReport", json=body, timeout=60)
    r.raise_for_status()
    rows = r.json().get("rows", [])
    return [float(v["value"]) for v in rows[0]["metricValues"]] if rows else [0, 0]


def reason(error):
    """Google's status code and explanation, so a failed connection can be fixed."""
    response = getattr(error, "response", None)
    if response is None:
        return type(error).__name__
    try:
        message = response.json()["error"]["message"]
    except Exception:
        message = ""
    return f"HTTP {response.status_code} {message[:220]}".strip()


def run(ctx, make_session=google_session):
    key, prop = os.getenv("GOOGLE_APPLICATION_CREDENTIALS"), os.getenv("GA4_PROPERTY_ID")
    if ctx["offline"] or not key:
        return Result(status="not connected", note="Search Console and GA4 are not authorized yet. No traffic or ranking numbers are shown.")
    end = date.today() - timedelta(days=3)
    start = end - timedelta(days=27)
    out, problems = Result(metrics={"period": f"{start} to {end}", "country": "India"}), []
    session = make_session(key)
    try:
        rows = fetch_gsc(session, ctx["config"]["gsc_site"], start, end)
        ctx["shared"]["gsc_rows"] = rows
        clicks, shown = sum(r["clicks"] for r in rows), sum(r["impressions"] for r in rows)
        out.metrics["search_console"] = {"clicks": clicks, "impressions": shown, "ctr": round(clicks / shown, 4) if shown else 0,
                                         "note": "Top query and page rows only; not a complete total."}
    except Exception as e:
        problems.append(f"Search Console: {reason(e)}")
    if prop:
        try:
            sessions, events = fetch_ga4(session, prop, start, end)
            out.metrics["ga4_organic"] = {"sessions": sessions, "key_events": events}
        except Exception as e:
            problems.append(f"GA4: {type(e).__name__}")
    else:
        problems.append("GA4_PROPERTY_ID is not set")
    if problems:
        out.status, out.note = "partial", "; ".join(problems)
    return out
