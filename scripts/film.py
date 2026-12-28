#!/usr/bin/env python3
"""Make the landing page film from the real demo screens.

CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set (a token with Browser Rendering). Needs ffmpeg and ImageMagick.

Usage: python3 scripts/film.py WORK_DIR [BASE_URL]
       KEEP=1 keeps the pictures already in WORK_DIR and takes only the missing ones (one may hang now and then).

Writes public/demo/dineloop-intro.mp4 and its poster public/demo/dineloop-intro.jpg. Reset the demo first, so the
screens show today's sample figures and nothing other visitors typed.
"""
import base64
import json
import os
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

WORK = sys.argv[1]
sys.argv = [sys.argv[0], WORK, *sys.argv[2:]]
sys.path.insert(0, os.path.dirname(__file__))
import shoot  # noqa: E402  (reads its arguments and the Cloudflare settings when imported)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public/demo")
FPS = 30
INK, PAPER, BLUSH, SKY, MINT, BUTTER, SAFFRON = "#17120E", "#F8F3EA", "#F9D6C6", "#CFE1F4", "#CDE7D5", "#F9E3A0", "#B5470F"
MARK = (
    '<svg viewBox="0 0 24 24" fill="none" style="width:150px;height:150px"><path d="M20.5 12a8.5 8.5 0 1 1-3.1-6.57" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    '<path d="M17.6 2.6 18 5.9l-3.3.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/></svg>'
)
# Phone screen: 520 px wide in the film, running off the lower edge. Laptop screen: 1560 px wide.
PHONE = (520, 1000)
LAPTOP = (1560, 880)


def path(name):
    return os.path.join(WORK, name)


def card(name, inner, color):
    """One transparent 1920 x 1080 layer of type."""
    html = f"""<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700&display=block">
<style>*{{margin:0;box-sizing:border-box}}body{{width:1920px;height:1080px;background:transparent;color:{color};font-family:"Schibsted Grotesk",sans-serif}}
h1{{font-size:150px;line-height:.94;letter-spacing:-.05em;font-weight:700}}h2{{font-size:112px;line-height:.98;letter-spacing:-.045em;font-weight:700}}
p{{font-size:40px;line-height:1.35;letter-spacing:-.01em}}div{{position:absolute}}</style>{inner}"""
    return name, {"html": html, "viewport": {"width": 1920, "height": 1080}, "screenshotOptions": {"omitBackground": True}, "gotoOptions": {"waitUntil": "networkidle0", "timeout": 20000}, "waitForTimeout": 1500}  # the type is invisible until the font is there


def screen(name, url_path, width, height, scale, full, cookie=None):
    body = {
        "url": shoot.BASE + url_path,
        "viewport": {"width": width, "height": height, "deviceScaleFactor": scale},
        "screenshotOptions": {"fullPage": full},
        "gotoOptions": {"waitUntil": "load", "timeout": 20000},
        "waitForTimeout": 3000,
        "userAgent": shoot.UA,
        # The order bar sticks to the lower edge of a phone; in a full-page picture it would float over the menu.
        "addStyleTag": [{"content": '[class*="dock"]{display:none!important}'}],
    }
    if cookie:
        body["cookies"] = [{"name": "tt_staff", "value": cookie, "domain": shoot.HOST, "path": "/", "secure": True, "httpOnly": True}]
    return name, body


def fetch(job):
    name, body = job
    url = f"https://api.cloudflare.com/client/v4/accounts/{shoot.ACCOUNT}/browser-rendering/screenshot"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Authorization": f"Bearer {shoot.TOKEN}", "Content-Type": "application/json"})
    data = shoot.retry(lambda: urllib.request.urlopen(req, timeout=35).read(), tries=2)
    with open(path(name + ".png"), "wb") as f:
        f.write(data)
    print("shot", name, flush=True)


def dish_card():
    with open(os.path.join(ROOT, "public/demo/dishes/butter-chicken.jpg"), "rb") as f:
        photo = base64.b64encode(f.read()).decode()
    fade = "radial-gradient(circle closest-side, #000 74%, transparent 99%)"
    inner = f'<img src="data:image/jpeg;base64,{photo}" style="width:1080px;height:1080px;object-fit:cover;-webkit-mask-image:{fade};mask-image:{fade}">'
    name, body = card("dish", inner, PAPER)
    return name, {**body, "viewport": {"width": 1080, "height": 1080}}


def missing(name):
    return not (os.environ.get("KEEP") and os.path.exists(path(name + ".png")))


def take_pictures():
    side = "left:130px;top:0;height:1080px;width:960px;display:grid;align-content:center"
    top = "left:180px;top:90px;width:1560px"
    jobs = [
        dish_card(),
        card("t1", f'<div style="left:110px;top:0;height:1080px;width:960px;display:grid;align-content:center"><h1>One slip runs the whole table.</h1></div>', PAPER),
        card("t2", f'<div style="{side}"><h2>Guests scan and order.</h2><p style="margin-top:36px;width:820px">In the phone\'s browser. No app, no account.</p></div>', INK),
        card("t3", f'<div style="{top}"><h2>The kitchen cooks from it.</h2></div>', INK),
        card("t4", f'<div style="{side}"><h2>The floor sees who needs help.</h2><p style="margin-top:36px;width:820px">Orders, calls and bills on one screen.</p></div>', INK),
        card("t5", f'<div style="{top}"><h2>You know how the night went.</h2></div>', INK),
        card("t6", f'<div style="inset:0;display:grid;place-content:center;justify-items:center;gap:36px;text-align:center">{MARK}<h1>DineLoop</h1><p>dineloop.craftlayer.store</p></div>', PAPER),
    ]
    if missing("guest"):
        jobs.append(screen("guest", shoot.demo_table_path(), 390, 844, 2, True))
    for name, url_path, role, view in (("floor", "/staff", "waiter", (390, 844, 2, True)), ("kitchen", "/kitchen", "kitchen", (1440, 900, 1.5, False)), ("today", "/owner", "owner", (1440, 1100, 1.5, False))):
        if missing(name):
            jobs.append(screen(name, url_path, *view, shoot.staff_cookie(shoot.STAFF[role])))
    jobs = [job for job in jobs if missing(job[0])]
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, jobs))


def run(*args):
    subprocess.run(args, check=True)


def shapes():
    """Rounded masks for the screens and the bodies they sit in, with a soft shadow."""
    for name, (w, h), radius, rim in (("phone", PHONE, 56, 16), ("laptop", LAPTOP, 28, 0)):
        tall = h + 200  # the lower corners are below the picture
        run("convert", "-size", f"{w}x{h}", "xc:black", "-fill", "white", "-draw", f"roundrectangle 0,0 {w - 1},{tall} {radius},{radius}", path(f"{name}-mask.png"))
        body = f"roundrectangle 60,60 {59 + w + 2 * rim},{60 + tall} {radius + rim},{radius + rim}"
        size = f"{w + 2 * rim + 120}x{h + rim + 60}"
        run("convert", "-size", size, "xc:none", "-fill", "rgba(23,18,14,0.30)", "-draw", body, "-blur", "0x26", "-fill", INK, "-draw", body, path(f"{name}-body.png"))


def ease(start, length):
    return f"(1-pow(1-clip((t-{start})/{length},0,1),3))"


def glide(start, length):
    """Slow at both ends."""
    p = f"clip((t-{start})/{length},0,1)"
    return f"({p}*{p}*(3-2*{p}))"


def still(i, label, extra=""):
    return f"[{i}:v]format=rgba,loop=-1:1,setpts=N/{FPS}/TB{extra}[{label}]"


def encode(name, seconds, color, images, graph):
    inputs = [arg for image in images for arg in ("-i", path(image))]
    run(
        "ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"color=c={color.replace('#', '0x')}:s=1920x1080:r={FPS}:d={seconds}", *inputs,
        "-filter_complex", ";".join(graph), "-map", "[v]", "-t", str(seconds), "-r", str(FPS), "-threads", "3",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", path(name + ".mp4"),
    )


def text_layer(i, base, out, start=0.35):
    return [
        still(i, f"txt{i}", f",fade=t=in:st={start}:d=0.5:alpha=1"),
        f"[{base}][txt{i}]overlay=x=0:y='70*(1-{ease(start, 0.9)})':shortest=1[{out}]",
    ]


def opening(name, seconds):
    encode(name, seconds, INK, ["dish.png", "t1.png"], [
        still(1, "d0", f",rotate=a='-0.12+0.16*{ease(0, 3.4)}':c=none:ow=iw:oh=ih"),
        f"[0:v][d0]overlay=x='950+260*(1-{ease(0, 1.4)})':y=0:shortest=1[a]",
        *text_layer(2, "a", "v", 0.2),
    ])


def phone_scene(name, seconds, color, shot, text, travel):
    w, h = PHONE
    x, y = 1180, 110
    rise = f"760*(1-{ease(0.15, 1.1)})"
    encode(name, seconds, color, [f"{shot}.png", "phone-mask.png", "phone-body.png", f"{text}.png"], [
        f"[1:v]scale={w}:-1:flags=lanczos,format=rgba,loop=-1:1,setpts=N/{FPS}/TB,crop={w}:{h}:0:'{travel}*{glide(1.3, seconds - 1.9)}'[s0]",
        f"[2:v]format=gray,loop=-1:1,setpts=N/{FPS}/TB[m0]",
        "[s0][m0]alphamerge[s]",
        still(3, "b"),
        f"[0:v][b]overlay=x={x - 76}:y='{y - 76}+{rise}':shortest=1[a]",
        f"[a][s]overlay=x={x}:y='{y}+{rise}':shortest=1[c]",
        *text_layer(4, "c", "v"),
    ])


def laptop_scene(name, seconds, color, shot, text):
    w, h = LAPTOP
    x, y = 180, 290
    rise = f"800*(1-{ease(0.2, 1.2)})-60*{glide(1.4, seconds - 1.6)}"
    encode(name, seconds, color, [f"{shot}.png", "laptop-mask.png", "laptop-body.png", f"{text}.png"], [
        f"[1:v]scale={w}:-1:flags=lanczos,crop={w}:{h}:0:0,format=rgba,loop=-1:1,setpts=N/{FPS}/TB[s0]",
        f"[2:v]format=gray,loop=-1:1,setpts=N/{FPS}/TB[m0]",
        "[s0][m0]alphamerge[s]",
        still(3, "b"),
        f"[0:v][b]overlay=x={x - 60}:y='{y - 60}+{rise}':shortest=1[a]",
        f"[a][s]overlay=x={x}:y='{y}+{rise}':shortest=1[c]",
        *text_layer(4, "c", "v", 0.25),
    ])


def closing(name, seconds):
    encode(name, seconds, SAFFRON, ["t6.png"], text_layer(1, "0:v", "v", 0.3))


SCENES = [
    ("s1", 3.0, lambda n, d: opening(n, d)),
    ("s2", 4.8, lambda n, d: phone_scene(n, d, BLUSH, "guest", "t2", 620)),
    ("s3", 4.0, lambda n, d: laptop_scene(n, d, MINT, "kitchen", "t3")),
    ("s4", 4.2, lambda n, d: phone_scene(n, d, SKY, "floor", "t4", 480)),
    ("s5", 4.2, lambda n, d: laptop_scene(n, d, BUTTER, "today", "t5")),
    ("s6", 3.0, lambda n, d: closing(n, d)),
]
SLIDE = 0.6


def join():
    """Each scene slides up over the one before it."""
    graph, start, last = [], 0.0, "0:v"
    for i, (_, seconds, _) in enumerate(SCENES):
        if i:
            graph.append(f"[{i}:v]setpts=PTS+{start:.2f}/TB[c{i}]")
            graph.append(f"[{last}][c{i}]overlay=x=0:y='1080*(1-{ease(round(start, 2), SLIDE)})':eof_action=pass:enable='gte(t,{start:.2f})'[j{i}]")
            last = f"j{i}"
        else:
            total = sum(s for _, s, _ in SCENES) - SLIDE * (len(SCENES) - 1)
            graph.append(f"[0:v]tpad=stop_mode=clone:stop_duration={total}[c0]")
            last = "c0"
        start += seconds - SLIDE
    total = start + SLIDE
    inputs = [arg for name, _, _ in SCENES for arg in ("-i", path(name + ".mp4"))]
    film = os.path.join(OUT, "dineloop-intro.mp4")
    run(
        "ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(graph), "-map", f"[{last}]", "-t", f"{total:.2f}", "-an", "-threads", "8",
        "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p", "-movflags", "+faststart", film,
    )
    run("ffmpeg", "-v", "error", "-y", "-ss", "2.2", "-i", film, "-frames:v", "1", "-q:v", "3", os.path.join(OUT, "dineloop-intro.jpg"))


def main():
    os.makedirs(WORK, exist_ok=True)
    take_pictures()
    shapes()
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(lambda s: s[2](s[0], s[1]), SCENES))
    join()


if __name__ == "__main__":
    main()
