# Builds the Facebook post pictures for "New in Sarry 1.10" (same look as the Google Play ones):
#   python design/store/build_posts.py
# Writes design/facebook/1.10/*.png (1080 x 1350, the 4:5 size Facebook shows biggest in the feed).
# screens/: Sarry Dev screenshots with a made-up "Rosa's Store", 1080 x 2400, taken 2026-12-21.
# Fonts and the icon come from the website folder. Needs Pillow and Chrome.
import shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
SITE = Path("D:/Projects/sari-sari-website/website")
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
OUT = HERE.parent / "facebook" / "1.10"
OUT.mkdir(parents=True, exist_ok=True)
work = Path(tempfile.mkdtemp(prefix="sarry-posts-"))

for f in (SITE / "fonts").glob("*.woff2"):
    shutil.copy(f, work)
for f in (HERE / "screens").glob("*.png"):
    shutil.copy(f, work)
for f in (HERE.parent / "stickers").glob("sarry-*.png"):
    shutil.copy(f, work)  # made by design/stickers/make_stickers.py

W, H = 1080, 1350
K = 720 / 540  # how big the screen is drawn inside the phone
S = 0.82  # the phone is drawn a bit smaller so more of the screen shows
#  file name, screen, small line, big line, pop-out crop (x, y, w, h) on a 540-wide screen
P = [
    ("1-train-snap", "train-snap", "Show it 3 sides,", "Snap remembers it", (24, 486, 492, 204)),
    ("2-name-online", "online-name", "Scan a new item,", "the name is there", (21, 209, 498, 356)),
    ("3-price-changes", "price-changes", "Puhunan went up?", "Sarry remembers", (0, 790, 540, 380)),
]
# Sarry sticker on each: pose, left, top, height, tilt
STICKERS = [
    ("sarry-scanning", 18, 455, 400, -8),
    ("sarry-investigating", 24, 1010, 330, -7),
    ("sarry-listahan", 860, 1020, 320, 8),
]

fonts = "".join(f"@font-face{{font-family:J;src:url({f}.woff2){r}}}" for f, r in
                [("jakarta-latin", ""), ("jakarta-peso", ";unicode-range:U+20B1")])
css = fonts + """*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;position:relative;overflow:hidden;font-family:J}
svg.bg{position:absolute;left:0;top:0}
.tag{position:absolute;left:0;right:0;top:70px;text-align:center;z-index:2}
.tag span{display:inline-block;padding:12px 30px;border-radius:40px;background:#f6b93b;color:#17201b;font-weight:700;font-size:34px;letter-spacing:2px}
h1{position:absolute;left:0;right:0;text-align:center;margin:0;white-space:nowrap;z-index:2}
.s{font-weight:600;font-size:64px;top:170px;color:#d8f0e2}.b{font-weight:700;font-size:96px;top:248px;letter-spacing:-2px;color:#fff}
.ph{position:absolute;left:229px;transform-origin:top left;width:752px;padding:16px;border-radius:96px;background:#121512;box-shadow:0 60px 110px #0007;z-index:1}
.screen{position:relative;width:720px;height:1600px;border-radius:80px;overflow:hidden}
.screen img{display:block;width:720px;height:1600px}.bar{position:absolute;left:0;top:0}
.st{position:absolute;z-index:3;filter:drop-shadow(0 18px 28px #0006)}
.pop{position:absolute;background-repeat:no-repeat;box-shadow:0 40px 90px #0008;z-index:2}"""

def statusbar(color):
    # time on the left, camera hole in the middle, wifi + signal + battery on the right
    return (f'<svg class=bar width=720 height=66 viewBox="0 0 720 66" fill="{color}">'
            f'<text x=44 y=44 font-family="J" font-weight=600 font-size=28>9:41</text>'
            '<circle cx=360 cy=34 r=15 fill="#121512"/>'
            '<path d="M574 29q17-15 34 0l-17 18z"/>'
            '<path d="M620 46h28V20z"/>'
            '<rect x=662 y=23 width=16 height=24 rx=3 /><rect x=666 y=19 width=8 height=5 rx=1 /></svg>')

def background():
    waves = ('<path d="M-50 980 C 300 760, 700 1240, 1130 900" fill="none" stroke="#f2efe7" stroke-opacity=".14" stroke-width="300" stroke-linecap="round"/>'
             '<path d="M-50 1120 C 300 900, 700 1380, 1130 1040" fill="none" stroke="#f6b93b" stroke-width="30" stroke-linecap="round"/>')
    return (f'<svg class=bg width={W} height={H}><defs><linearGradient id=g x1=0 y1=0 x2=0 y2=1>'
            '<stop offset=0 stop-color="#1f8c53"/><stop offset=1 stop-color="#0c4a2b"/></linearGradient></defs>'
            f'<rect width={W} height={H} fill="url(#g)"/>{waves}</svg>')

def pop(screen, crop, top, k, rot):
    x, y, w, h = crop
    pw, ph = w * k, h * k
    cy = top + (16 + (y + h / 2) * K) * S  # the middle of that card on the (smaller) phone
    cy = min(cy, H - ph / 2 - 40)  # keep the whole card on the picture
    return (f'<div class=pop style="left:{540 - pw / 2:.0f}px;top:{cy - ph / 2:.0f}px;width:{pw:.0f}px;height:{ph:.0f}px;'
            f'background-image:url({screen}.png);background-size:{540 * k:.0f}px {1200 * k:.0f}px;'
            f'background-position:{-x * k:.0f}px {-y * k:.0f}px;transform:rotate({rot}deg);border-radius:44px"></div>')

def shoot(name, html):
    (work / (name + ".html")).write_text("<meta charset=utf8>" + html, encoding="utf8")
    png = work / (name + "-shot.png")
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    f"--window-size={W},{H}", "--virtual-time-budget=4000", f"--screenshot={png}",
                    (work / (name + ".html")).as_uri()], check=True, capture_output=True)
    return Image.open(png).convert("RGB")

tilt = [-4, 3, -3]
for i, (name, screen, small, big, crop) in enumerate(P):
    top = 410
    html = (f"<style>{css}</style>" + background()
            + '<div class=tag><span>NEW IN SARRY 1.10</span></div>'
            + f"<h1 class=s>{small}</h1><h1 class=b>{big}</h1>"
            + f'<div class=ph style="top:{top}px;transform:rotate({tilt[i]}deg) scale({S})"><div class=screen>'
            + f'<img src={screen}.png>{statusbar("#17201b")}</div></div>'
            + pop(screen, crop, top, 1.7, -tilt[i] * 0.6))
    pose, left, stop, height, rot = STICKERS[i]
    html += f'<img class=st src={pose}.png style="left:{left}px;top:{stop}px;height:{height}px;transform:rotate({rot}deg)">'
    picture = shoot(name, html)
    assert picture.size == (W, H), picture.size
    picture.save(OUT / (name + ".png"))

for f in sorted(OUT.glob("*.png")):
    print(f.name, Image.open(f).size, f.stat().st_size // 1024, "KB")
shutil.rmtree(work)
