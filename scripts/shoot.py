#!/usr/bin/env python3
"""Screenshot DineLoop pages through Cloudflare Browser Rendering.

Usage: python3 scripts/shoot.py OUT_DIR [BASE_URL]
Needs CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Staff pages sign in with the demo OTP.
ONLY=home,pricing limits it to those pages; every name is in `pages` below.
SESSION_FILE=path adds the pages of a real business (`biz-*`), signed in with the cookies that scripts/e2e.mjs saved.
"""
import json
import os
import re
import socket
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/dl-shots"
BASE = (sys.argv[2] if len(sys.argv) > 2 else "https://dineloop.craftlayer.store").rstrip("/")
TOKEN = os.environ["CLOUDFLARE_API_TOKEN"]
ACCOUNT = os.environ["CLOUDFLARE_ACCOUNT_ID"]
UA = "Mozilla/5.0 (DineLoop screenshot)"
HOST = BASE.split("://", 1)[1].split("/", 1)[0]

_getaddrinfo = socket.getaddrinfo
socket.getaddrinfo = lambda host, port, family=0, *a, **k: _getaddrinfo(host, port, socket.AF_INET, *a, **k)


def retry(fn, tries=4):
    for attempt in range(tries):
        try:
            return fn()
        except urllib.error.HTTPError:
            raise
        except Exception:
            if attempt == tries - 1:
                raise
            time.sleep(2 + attempt * 2)

VIEWPORTS = {"m": {"width": 390, "height": 844}, "d": {"width": 1440, "height": 900}}

STAFF = {
    "owner": "+919800000001",
    "waiter": "+919800000003",
    "kitchen": "+919800000004",
}


def http_json(method, url, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method, headers={"User-Agent": UA, "Content-Type": "application/json", **(headers or {})})
    def go():
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.read(), r.headers
    return retry(go)


def staff_cookie(phone):
    raw, _ = http_json("POST", f"{BASE}/api/auth/otp", {"phone": phone})
    code = json.loads(raw)["demoCode"]
    _, headers = http_json("POST", f"{BASE}/api/auth/verify", {"phone": phone, "code": code})
    for value in headers.get_all("Set-Cookie") or []:
        m = re.match(r"tt_staff=([^;]+)", value)
        if m:
            return m.group(1)
    raise RuntimeError("no tt_staff cookie")


def demo_table_path():
    """/demo/T1 redirects to the table's current token, whatever it is."""
    req = urllib.request.Request(BASE + "/demo/T1", headers={"User-Agent": UA})
    def go():
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.geturl()
    m = re.search(r"/t/[A-Za-z0-9_-]{10,}", retry(go))
    return m.group(0) if m else None


def shoot(name, path, viewport, cookies=None, full=True):
    body = {
        "url": BASE + path,
        "viewport": VIEWPORTS[viewport],
        "screenshotOptions": {"fullPage": full},
        # Pages that poll never go quiet, so wait for load plus a moment for the first data.
        "gotoOptions": {"waitUntil": "load", "timeout": 20000},
        "waitForTimeout": 2500,
        "userAgent": UA,
    }
    if cookies:
        shared = {"domain": HOST, "path": "/", "secure": BASE.startswith("https"), "httpOnly": True}
        body["cookies"] = [{"name": k, "value": v, **shared} for k, v in cookies.items()]
    url = f"https://api.cloudflare.com/client/v4/accounts/{ACCOUNT}/browser-rendering/screenshot"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Authorization": f"Bearer {TOKEN}", "Content-Type": "application/json"})
    dest = os.path.join(OUT, f"{name}-{viewport}.png")
    try:
        data = retry(lambda: urllib.request.urlopen(req, timeout=35).read(), tries=2)
        open(dest, "wb").write(data)
        return f"ok {dest}"
    except urllib.error.HTTPError as e:
        return f"fail {name}-{viewport} {e.code} {e.read()[:200]!r}"
    except Exception as e:
        return f"fail {name}-{viewport} {e}"


def main():
    os.makedirs(OUT, exist_ok=True)
    only = set(os.environ.get("ONLY", "").split(",")) - {""}
    public = ["features", "solutions", "pricing", "demo", "security", "contact", "privacy", "terms", "refunds"]
    pages = [
        ("home", "/", None),
        *[(name, f"/{name}", None) for name in public],
        ("table", demo_table_path() if not only or "table" in only else None, None),
        ("cafeteria", "/cafeteria", None),
        ("login", "/login", None),
        ("signin", "/auth/sign-in", None),
        ("staff", "/staff", "waiter"),
        ("kitchen", "/kitchen", "kitchen"),
        ("owner", "/owner", "owner"),
        ("menu", "/owner/menu", "owner"),
        ("customers", "/owner/customers", "owner"),
        ("settings", "/owner/settings", "owner"),
        ("institution", "/institution", "owner"),
        ("cafqueue", "/cafeteria/queue", "kitchen"),
        *[(name, f"/owner/{name}", "owner") for name in ["setup", "team", "outlets", "plan", "activity", "reports", "qr", "loyalty", "campaigns"]],
    ]
    if os.environ.get("SESSION_FILE"):
        business = ["/app", "/app/new", "/account", "/owner", "/owner/setup", "/owner/team", "/owner/plan", "/owner/activity", "/owner/reports", "/owner/outlets", "/owner/qr", "/staff"]
        pages += [("biz-" + path.strip("/").replace("/", "-"), path, "business") for path in business]
    # Sign in only as the roles the chosen pages need.
    roles = {role for name, _, role in pages if role and (not only or name in only)}
    cookies = {role: {"tt_staff": staff_cookie(STAFF[role])} for role in roles if role in STAFF}
    if "business" in roles:
        with open(os.environ["SESSION_FILE"]) as f:
            cookies["business"] = json.load(f)
    jobs = []
    for name, path, role in pages:
        if not path or (only and name not in only):
            continue
        for vp in VIEWPORTS:
            jobs.append((name, path, vp, cookies.get(role) if role else None))
    with ThreadPoolExecutor(max_workers=4) as pool:
        for line in pool.map(lambda j: shoot(*j), jobs):
            print(line, flush=True)


if __name__ == "__main__":
    main()
