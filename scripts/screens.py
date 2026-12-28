#!/usr/bin/env python3
"""Take the product screens shown on the public pages: public/demo/screens/*.webp.

CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set (a token with Browser Rendering). Needs ffmpeg with WebP.

Usage: python3 scripts/screens.py WORK_DIR [BASE_URL]
       ONLY=menu,floor limits it to those screens.

Reset the demo first, so the screens show today's sample figures and nothing other visitors typed. Run it again whenever
one of these screens changes, then make the film (scripts/film.py), which uses the same pictures from WORK_DIR.
"""
import json
import os
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

WORK = sys.argv[1]
sys.path.insert(0, os.path.dirname(__file__))
import shoot  # noqa: E402  (reads its arguments and the Cloudflare settings when imported)

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public/demo/screens")
PHONE = {"width": 390, "height": 780, "deviceScaleFactor": 2}
DESK = {"width": 1600, "height": 1000, "deviceScaleFactor": 1.125}
# Two dishes in the order, so the order bar shows. Only the browser that takes the picture sees this order.
ADD_TWO = """
const timer = setInterval(() => {
  const buttons = [...document.querySelectorAll('button[aria-label^="Add "]')].slice(0, 2);
  if (buttons.length < 2) return;
  clearInterval(timer);
  buttons.forEach((b, i) => setTimeout(() => b.click(), 300 + i * 200));
}, 200);
"""

SCREENS = {
    # name: path, who is signed in, size, script, and what is there once the data has arrived
    "menu": (None, None, PHONE, ADD_TWO, '[class*="barFigure"]'),
    "floor": ("/staff", "waiter", PHONE, None, "ul"),
    "today": ("/owner", "owner", PHONE, None, "#top-dish"),
    "desk": ("/owner", "owner", DESK, None, "#top-dish"),
    "kitchen": ("/kitchen", "kitchen", DESK, None, "article"),
}


def take(name):
    path, role, viewport, script, ready = SCREENS[name]
    body = {
        "url": shoot.BASE + (path or shoot.demo_table_path()),
        "viewport": viewport,
        "screenshotOptions": {"fullPage": False},
        "gotoOptions": {"waitUntil": "load", "timeout": 20000},
        "waitForSelector": {"selector": ready, "timeout": 20000},
        "waitForTimeout": 2000,
        "userAgent": shoot.UA,
    }
    if script:
        body["addScriptTag"] = [{"content": script}]
    if role:
        cookie = shoot.staff_cookie(shoot.STAFF[role])
        body["cookies"] = [{"name": "tt_staff", "value": cookie, "domain": shoot.HOST, "path": "/", "secure": True, "httpOnly": True}]
    url = f"https://api.cloudflare.com/client/v4/accounts/{shoot.ACCOUNT}/browser-rendering/screenshot"
    request = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Authorization": f"Bearer {shoot.TOKEN}", "Content-Type": "application/json"})
    data = shoot.retry(lambda: urllib.request.urlopen(request, timeout=35).read(), tries=3)
    picture = os.path.join(WORK, f"screen-{name}.png")
    with open(picture, "wb") as f:
        f.write(data)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", picture, "-c:v", "libwebp", "-quality", "82", os.path.join(OUT, f"{name}.webp")], check=True)
    print("took", name, flush=True)


def main():
    os.makedirs(WORK, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    wanted = [n for n in os.environ.get("ONLY", "").split(",") if n] or list(SCREENS)
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(take, wanted))


if __name__ == "__main__":
    main()
