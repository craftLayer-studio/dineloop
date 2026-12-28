#!/usr/bin/env python3
"""Make the landing page film: paper cut-outs, tape and the real demo screens.

CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID must be set (a token with Browser Rendering). Needs ffmpeg and ImageMagick.

Usage: python3 scripts/film.py WORK_DIR [BASE_URL]
       KEEP=1 keeps the pictures already in WORK_DIR and takes only the missing ones (one may hang now and then).
       SCENE=s2,s5 renders only those scenes, then joins the film again.

Writes public/demo/dineloop-intro.mp4 and its poster public/demo/dineloop-intro.jpg. Run scripts/screens.py with the same
WORK_DIR first: the laptop screens and the order bar come from there.
"""
import base64
import json
import math
import os
import re
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

WORK = sys.argv[1]
sys.path.insert(0, os.path.dirname(__file__))
import shoot  # noqa: E402  (reads its arguments and the Cloudflare settings when imported)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public/demo")
FPS = 30
INK, PAPER, KRAFT, TEAR, SKY, MINT, BUTTER, SAFFRON = "#17120E", "#F8F3EA", "#8F6138", "#E2C08F", "#CFE1F4", "#CDE7D5", "#F9E3A0", "#B5470F"
# The phone's screen in the film. The status bar is drawn; the rest is the page.
PHONE_W, STATUS, PAGE_H, RIM = 440, 50, 860, 13
PHONE_X, PHONE_Y = 1215, 72

MARK = (
    '<svg viewBox="0 0 24 24" fill="none" style="width:170px;height:170px"><path d="M20.5 12a8.5 8.5 0 1 1-3.1-6.57" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>'
    '<path d="M17.6 2.6 18 5.9l-3.3.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/></svg>'
)


def path(name):
    return os.path.join(WORK, name)


def data_uri(file):
    kind = "webp" if file.endswith("webp") else "jpeg" if file.endswith("jpg") else "png"
    with open(file, "rb") as f:
        return f"data:image/{kind};base64,{base64.b64encode(f.read()).decode()}"


# Paper goods, drawn like the ones on the site -----------------------------------------------------------------------
def token(name):
    with open(os.path.join(ROOT, "src/app/globals.css")) as f:
        return re.search(rf"{name}: (.+);\n", f.read()).group(1)


def doodles():
    with open(os.path.join(ROOT, "src/components/ui/Paper.tsx")) as f:
        found = re.findall(r'(\w+): \{\s*size: \[(\d+), (\d+)\],\s*outline: "([^"]+)",\s*lines: "([^"]+)"', f.read())
    return {name: (int(w), int(h), outline, lines) for name, w, h, outline, lines in found}


def cut_circle():
    points = []
    for i in range(44):
        angle, radius = i / 44 * math.pi * 2, 48.2 + math.sin(i * 12.9898) * 1.5
        points.append(f"{50 + math.cos(angle) * radius:.1f} {50 + math.sin(angle) * radius:.1f}")
    return "M" + "L".join(points) + "Z"


def torn(width, low, high, seed):
    """Lower edge of a strip torn by hand, as polygon points in px."""
    steps = 60
    return ", ".join(f"{width * (steps - i) / steps:.0f}px {low + (high - low) * (0.5 + 0.5 * math.sin(i * seed + math.sin(i * 2.3))):.0f}px" for i in range(steps + 1))


CSS = f"""*{{margin:0;box-sizing:border-box}}body{{background:transparent;font-family:"Schibsted Grotesk",sans-serif;overflow:hidden}}
h1{{font-size:158px;line-height:.92;letter-spacing:-.052em;font-weight:700}}h2{{font-size:124px;line-height:.95;letter-spacing:-.048em;font-weight:700}}
p{{font-size:42px;line-height:1.35;letter-spacing:-.012em}}
.tape{{position:absolute;left:50%;top:-24px;width:190px;height:50px;margin-left:-95px;background:linear-gradient(90deg,rgb(255 255 255/.18),transparent 22% 74%,rgb(255 255 255/.16)),{token('--dl-tape')};
clip-path:polygon(3.3% 0,1.3% 14%,.8% 29%,.8% 43%,.7% 57%,.7% 71%,2.2% 86%,3.2% 100%,97.1% 100%,98.3% 86%,97.7% 71%,97.2% 57%,99.7% 43%,97.7% 29%,96.8% 14%,97.3% 0)}}
.photo{{position:absolute;inset:80px;box-shadow:0 36px 60px -20px rgb(0 0 0/.6);border-radius:34px}}.photo img{{width:100%;height:100%;object-fit:cover;border-radius:34px;display:block}}
.sticker{{position:absolute;inset:40px;filter:drop-shadow(0 14px 18px rgb(0 0 0/.32))}}.sticker svg{{position:absolute;inset:0;width:100%;height:100%}}.sticker img{{position:absolute;inset:7%;width:86%;height:86%;object-fit:cover;border-radius:50%}}
.kraft{{position:absolute;inset:0;background:{token('--dl-grain')} 0 0/224px,{KRAFT}}}"""


def page(name, inner, width=1920, height=1080, color=INK, background=None):
    """One picture made from HTML; transparent unless it has a background."""
    html = f"""<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&display=block"><style>{CSS}
body{{width:{width}px;height:{height}px;color:{color};{f'background:{background}' if background else ''}}}</style>{inner}"""
    return name, {
        "html": html,
        "viewport": {"width": width, "height": height},
        "screenshotOptions": {"omitBackground": background is None},
        "gotoOptions": {"waitUntil": "networkidle0", "timeout": 20000},
        "waitForTimeout": 1500,  # the type is invisible until the font is there
    }


def field(name, color):
    return page(name, "", background=f"{token('--dl-grain')} 0 0/224px,{color}")


def photo(name, dish, lean, width=760, height=640):
    src = data_uri(os.path.join(OUT, f"dishes/{dish}.jpg"))
    return page(name, f'<div class="photo" style="rotate:{lean}deg"><img src="{src}"><i class="tape" style="rotate:{-lean * 1.6 - 3}deg"></i></div>', width, height)


def sticker(name, dish, size):
    src = data_uri(os.path.join(OUT, f"dishes/{dish}.jpg"))
    return page(name, f'<div class="sticker"><svg viewBox="0 0 100 100"><path d="{cut_circle()}" fill="#fff"/></svg><img src="{src}"></div>', size, size)


def doodle(name, kind, size, lean):
    w, h, outline, lines = doodles()[kind]
    pen = 'stroke-linecap="round" stroke-linejoin="round"'
    return page(
        name,
        f'<svg viewBox="-6 -6 {w + 12} {h + 12}" fill="none" style="position:absolute;inset:40px;width:{size - 80}px;height:{size - 80}px;rotate:{lean}deg;filter:drop-shadow(0 8px 10px rgb(0 0 0/.3))">'
        f'<path d="{outline}{lines}" stroke="#fff" stroke-width="13" {pen}/><path d="{outline}" fill="#fff" stroke="{INK}" stroke-width="2.6" {pen}/><path d="{lines}" stroke="{INK}" stroke-width="2.2" {pen}/></svg>',
        size, size,
    )


def phone_body():
    w, h = PHONE_W + 2 * RIM, STATUS + PAGE_H + 2 * RIM
    icons = '<svg viewBox="0 0 60 16" width="66" height="18" fill="currentColor"><rect x="0" y="9" width="3" height="6" rx="1"/><rect x="5" y="6" width="3" height="9" rx="1"/><rect x="10" y="3" width="3" height="12" rx="1"/><rect x="15" y="0" width="3" height="15" rx="1"/><rect x="32" y="2" width="23" height="12" rx="4" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="34.5" y="4.5" width="15" height="7" rx="2"/><rect x="57" y="6" width="2" height="4" rx="1"/></svg>'
    return page(
        "phone",
        f'<div style="position:absolute;left:80px;top:60px;width:{w}px;height:{h}px;border-radius:74px;background:#0b0907;box-shadow:inset 0 0 0 3px #3a332d,0 60px 80px -30px rgb(0 0 0/.6)">'
        f'<div style="position:absolute;inset:{RIM}px;border-radius:61px;background:{PAPER};overflow:hidden;font-weight:600;font-size:20px"><span style="position:absolute;left:44px;top:15px">9:41</span><span style="position:absolute;right:34px;top:17px">{icons}</span>'
        f'<i style="position:absolute;left:50%;top:11px;width:122px;height:33px;margin-left:-61px;border-radius:20px;background:#0b0907"></i></div></div>',
        w + 160, h + 160,
    )


def laptop(name, screen):
    src = data_uri(os.path.join(OUT, f"screens/{screen}.webp"))
    return page(
        name,
        f'<div style="position:absolute;left:80px;top:60px;width:1560px;padding:14px;border-radius:38px;background:#0b0907;box-shadow:inset 0 0 0 3px #3a332d,0 50px 80px -20px rgb(0 0 0/.5)"><img src="{src}" style="display:block;width:100%;border-radius:25px"></div>',
        1720, 1140,
    )


def receipt():
    row = "display:flex;justify-content:space-between;font-size:38px;padding:16px 0"
    edge = torn(700, 648, 664, 1.9)
    return page(
        "receipt",
        f'<div style="position:absolute;left:60px;top:60px;filter:drop-shadow(0 30px 34px rgb(0 0 0/.35));rotate:3deg"><div style="width:700px;height:664px;padding:54px 56px;background:#fffdf8;clip-path:polygon(0 0,700px 0,{edge})">'
        f'<div style="font-size:54px;font-weight:700;letter-spacing:-.04em;margin-bottom:22px">Table T4</div><div style="{row}"><span>Bill, tax included</span><span>₹920</span></div><div style="{row}"><span>DineLoop commission</span><span>₹0</span></div>'
        f'<div style="{row};border-top:4px dashed #cdbfae;margin-top:22px;padding-top:34px;font-weight:700;font-size:50px;letter-spacing:-.03em"><span>To your UPI ID</span><span>₹920</span></div>'
        f'<div style="margin-top:34px;display:inline-block;padding:14px 30px;border-radius:60px;background:{MINT};font-size:34px;font-weight:600">Confirmed by your staff</div></div></div>',
        860, 820,
    )


def torn_edge():
    face, fibre = torn(1920, 92, 120, 1.7), torn(1920, 60, 84, 2.9)
    # Drawn upside down, so the straight side lies under the scene that comes up.
    return page("edge", f'<div style="position:absolute;inset:0;rotate:180deg"><div style="position:absolute;inset:0;background:{TEAR};clip-path:polygon(0 0,1920px 0,{face})"></div><div class="kraft" style="clip-path:polygon(0 0,1920px 0,{fibre})"></div></div>', 1920, 124)


def side(html):
    return f'<div style="position:absolute;left:120px;top:0;height:1080px;width:1000px;display:grid;align-content:center">{html}</div>'


def pair(name, title, line, color=INK):
    """A headline and the line under it as two pictures, so they can arrive one after the other."""
    both = lambda hidden: side(f'<h2 style="{hidden[0]}">{title}</h2><p style="width:820px;margin-top:38px;{hidden[1]}">{line}</p>')
    return [page(name, both(("", "visibility:hidden")), color=color), page(name + "b", both(("visibility:hidden", "")), color=color)]


def top(html):
    return f'<div style="position:absolute;left:180px;top:76px;width:1560px">{html}</div>'


def pictures():
    return [
        field("f-ink", INK), field("f-kraft", KRAFT), field("f-mint", MINT), field("f-sky", SKY), field("f-butter", BUTTER), field("f-saffron", SAFFRON),
        page("t1", side('<h1 style="width:800px">One slip runs the whole table.</h1>'), color=PAPER),
        *pair("t2", "Guests scan and order.", "In the phone's browser. No app, no account.", PAPER),
        page("t3", top("<h2>The kitchen cooks from it.</h2>")),
        *pair("t4", "The floor sees who needs help.", "Orders, calls and bills on one screen."),
        *pair("t5", "They pay you,<br>not us.", "UPI, cash or card. No commission.", PAPER),
        page("t6", top('<h2 style="font-size:112px">You know how the night went.</h2>')),
        page("t7", f'<div style="position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:34px;text-align:center">{MARK}<h1>DineLoop</h1><p>dineloop.craftlayer.store</p></div>', color=PAPER),
        photo("p-biryani", "veg-biryani", -7), photo("p-chicken", "chicken-65", 5), photo("p-tikka", "paneer-tikka", -3), photo("p-naan", "butter-naan", 6, 640, 560),
        sticker("s-butter", "butter-chicken", 520), sticker("s-tikka", "paneer-tikka", 420), sticker("s-chicken", "chicken-65", 400),
        doodle("d-chai", "chai", 280, 9), doodle("d-samosa", "samosa", 300, -8), doodle("d-chilli", "chilli", 300, -10),
        phone_body(), laptop("l-kitchen", "kitchen"), laptop("l-desk", "desk"), receipt(), torn_edge(),
    ]


def screen(name, url_path, cookie=None):
    """A whole page at phone width, for scrolling inside the phone."""
    body = {
        "url": shoot.BASE + url_path,
        "viewport": {"width": 390, "height": 844, "deviceScaleFactor": 2},
        "screenshotOptions": {"fullPage": True},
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
    data = shoot.retry(lambda: urllib.request.urlopen(req, timeout=35).read(), tries=3)
    with open(path(name + ".png"), "wb") as f:
        f.write(data)
    print("shot", name, flush=True)


def missing(name):
    return not (os.environ.get("KEEP") and os.path.exists(path(name + ".png")))


def take_pictures():
    jobs = pictures()
    if missing("guest"):
        jobs.append(screen("guest", shoot.demo_table_path()))
    if missing("floor"):
        jobs.append(screen("floor", "/staff", shoot.staff_cookie(shoot.STAFF["waiter"])))
    jobs = [job for job in jobs if missing(job[0])]
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(fetch, jobs))


def run(*args):
    subprocess.run(args, check=True)


def cut_shapes():
    """Mask for the lower corners of the phone's screen, and the order bar cut out of the menu screen."""
    run("convert", "-size", f"{PHONE_W}x{PAGE_H}", "xc:black", "-fill", "white", "-draw", f"roundrectangle 0,-200 {PHONE_W - 1},{PAGE_H - 1} 61,61", path("page-mask.png"))
    # The bar is 358 x 68 px, 16 px from the sides and 12 px from the lower edge of a 390 x 780 screen taken at 2x.
    run("convert", path("screen-menu.png"), "-crop", "716x136+32+1400", "+repage", "(", "-size", "716x136", "xc:black", "-fill", "white", "-draw", "roundrectangle 0,0 715,135 48,48", ")",
        "-alpha", "off", "-compose", "CopyOpacity", "-composite", "-resize", f"{round(PHONE_W * 358 / 390)}x", path("bar.png"))


# Movement ------------------------------------------------------------------------------------------------------------
def ease(start, length):
    return f"(1-pow(1-clip((t-{start})/{length},0,1),3))"


def glide(start, length):
    """Slow at both ends."""
    p = f"clip((t-{start})/{length},0,1)"
    return f"({p}*{p}*(3-2*{p}))"


class Scene:
    """Layers on a paper field, each one laid down, popped or raised into its place."""

    def __init__(self, name, seconds, ground):
        self.name, self.seconds = name, seconds
        self.images, self.graph, self.last = [f"f-{ground}.png"], [f"[0:v]loop=-1:1,setpts=N/{FPS}/TB,format=rgba[g]"], "g"

    def _input(self, image, chain):
        self.images.append(image + ".png")
        i = len(self.images) - 1
        self.graph.append(f"[{i}:v]format=rgba,loop=-1:1,setpts=N/{FPS}/TB{chain}[i{i}]")
        return i

    def _over(self, label, x, y, extra=""):
        out = f"o{len(self.graph)}"
        self.graph.append(f"[{self.last}][{label}]overlay=x='{x}':y='{y}':shortest=1{extra}[{out}]")
        self.last = out
        return self

    def rise(self, image, start, x=0, y=0, by=70, length=0.9):
        i = self._input(image, f",fade=t=in:st={start}:d=0.35:alpha=1")
        return self._over(f"i{i}", x, f"{y}+{by}*(1-{ease(start, length)})")

    def lay(self, image, start, cx, cy, grow=0.45, wobble=0.0):
        """Put down from above: large and faint first, then flat on the paper. A wobble redraws it four times a second."""
        turn = f",rotate=a='{wobble}*(mod(floor(t*4),2)-0.5)':c=none:ow=iw:oh=ih" if wobble else ""
        size = f"(1+{grow}*pow(1-clip((t-{start})/0.32,0,1),2))"
        i = self._input(image, f"{turn},scale=w='2*trunc(iw*{size}/2)':h='2*trunc(ih*{size}/2)':eval=frame,fade=t=in:st={start}:d=0.16:alpha=1")
        return self._over(f"i{i}", f"{cx}-overlay_w/2", f"{cy}-overlay_h/2", f":enable='gte(t,{start})'")

    def phone(self, image, travel, start=0.15, bar_at=None):
        up = f"1000*(1-{ease(start, 1.0)})"
        x, y = PHONE_X, PHONE_Y
        i = self._input("phone", "")
        self._over(f"i{i}", x - RIM - 80, f"{y - RIM - 60}+{up}")
        self.images += [image + ".png", "page-mask.png"]
        p, m = len(self.images) - 2, len(self.images) - 1
        self.graph += [
            f"[{p}:v]scale={PHONE_W}:-1:flags=lanczos,format=rgba,loop=-1:1,setpts=N/{FPS}/TB,crop={PHONE_W}:{PAGE_H}:0:'{travel}*{glide(start + 1.1, self.seconds - start - 2)}'[p{p}]",
            f"[{m}:v]format=gray,loop=-1:1,setpts=N/{FPS}/TB[m{m}]",
            f"[p{p}][m{m}]alphamerge[s{p}]",
        ]
        self._over(f"s{p}", x, f"{y + STATUS}+{up}")
        if bar_at:
            i = self._input("bar", f",fade=t=in:st={bar_at}:d=0.2:alpha=1")
            self._over(f"i{i}", x + round(PHONE_W * 16 / 390), f"{y + STATUS + PAGE_H - 92}+90*(1-{ease(bar_at, 0.5)})")
        return self

    def laptop(self, image, start=0.2):
        i = self._input(image, "")
        return self._over(f"i{i}", 100, f"212+820*(1-{ease(start, 1.1)})-50*{glide(start + 1.2, self.seconds - start - 1.4)}")

    def render(self):
        inputs = [arg for image in self.images for arg in ("-i", path(image))]
        run("ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join([*self.graph, f"[{self.last}]format=yuv420p[v]"]), "-map", "[v]", "-t", str(self.seconds), "-r", str(FPS),
            "-threads", "3", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", path(self.name + ".mp4"))
        print("scene", self.name, flush=True)


def scenes():
    return [
        Scene("s1", 3.6, "ink").rise("t1", 0.15).lay("p-chicken", 0.35, 1640, 300).lay("p-biryani", 0.65, 1290, 560).lay("p-tikka", 0.95, 1660, 800).lay("d-chilli", 1.3, 1180, 210, wobble=0.07).lay("d-chai", 1.55, 1420, 960, wobble=0.07),
        Scene("s2", 5.2, "kraft").phone("guest", 560, bar_at=2.9).rise("t2", 0.35).rise("t2b", 0.6).lay("s-butter", 1.2, 900, 960, wobble=0.03).lay("s-tikka", 1.5, 1800, 240, wobble=0.03).lay("d-samosa", 1.8, 1795, 800, wobble=0.07),
        Scene("s3", 4.2, "mint").laptop("l-kitchen").rise("t3", 0.3).lay("d-chilli", 1.2, 1760, 190, wobble=0.07),
        Scene("s4", 4.4, "sky").phone("floor", 420).rise("t4", 0.35).rise("t4b", 0.6).lay("s-chicken", 1.3, 1775, 830, wobble=0.03).lay("d-chai", 1.6, 1120, 180, wobble=0.07),
        Scene("s5", 4.0, "ink").rise("t5", 0.3).rise("t5b", 0.55).rise("receipt", 0.45, 1010, 130, by=900, length=0.8).lay("p-naan", 1.3, 1800, 960).lay("d-samosa", 1.6, 990, 170, wobble=0.07),
        Scene("s6", 4.6, "butter").laptop("l-desk").rise("t6", 0.3),
        Scene("s7", 3.4, "saffron").rise("t7", 0.3).lay("s-butter", 0.7, 330, 760, wobble=0.03).lay("s-tikka", 0.9, 1610, 300, wobble=0.03).lay("d-chai", 1.1, 1560, 830, wobble=0.07).lay("d-samosa", 1.3, 370, 280, wobble=0.07),
    ]


SLIDE, EDGE = 0.7, 104


def join(parts):
    """Each scene comes up over the one before it, behind a torn edge of kraft."""
    total = sum(s.seconds for s in parts) - SLIDE * (len(parts) - 1)
    edge = len(parts)
    graph = [f"[0:v]tpad=stop_mode=clone:stop_duration={total}[j0]", f"[{edge}:v]format=rgba,loop=-1:1,setpts=N/{FPS}/TB,split={edge - 1}" + "".join(f"[e{i}]" for i in range(1, edge))]
    start = 0.0
    for i, part in enumerate(parts[1:], 1):
        start = round(start + parts[i - 1].seconds - SLIDE, 2)
        y = f"(1080+{EDGE + 20})*(1-{glide(start, SLIDE)})"
        during = f"enable='between(t,{start},{start + SLIDE})'"
        graph += [
            f"[{i}:v]setpts=PTS+{start}/TB[c{i}]",
            f"[j{i - 1}][c{i}]overlay=x=0:y='{y}':eof_action=pass:enable='gte(t,{start})'[k{i}]",
            f"[k{i}][e{i}]overlay=x=0:y='{y}-{EDGE}':shortest=1:{during}[j{i}]",
        ]
    inputs = [arg for part in parts for arg in ("-i", path(part.name + ".mp4"))]
    film = os.path.join(OUT, "dineloop-intro.mp4")
    run("ffmpeg", "-v", "error", "-y", *inputs, "-i", path("edge.png"), "-filter_complex", ";".join(graph), "-map", f"[j{edge - 1}]", "-t", f"{total:.2f}", "-an", "-threads", "8",
        "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", film)
    run("ffmpeg", "-v", "error", "-y", "-ss", "2.6", "-i", film, "-frames:v", "1", "-q:v", "3", os.path.join(OUT, "dineloop-intro.jpg"))


def main():
    os.makedirs(WORK, exist_ok=True)
    take_pictures()
    cut_shapes()
    parts = scenes()
    wanted = {s for s in os.environ.get("SCENE", "").split(",") if s}
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(lambda s: s.render(), [s for s in parts if not wanted or s.name in wanted]))
    join(parts)


if __name__ == "__main__":
    main()
