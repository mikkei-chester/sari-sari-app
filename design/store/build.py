# Builds the Google Play pictures (look A, "one green ribbon"):
#   python design/store/build.py
# Writes google-play/1..6 (1080 x 1920) and feature-graphic.png (1024 x 500).
# screens/: Sarry Dev screenshots with made-up store data, 1080 x 2400, taken
# 2026-12-20. Fonts and the icon come from the website folder. Needs Pillow and Chrome.
import shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
SITE = Path("D:/Projects/sari-sari-website/website")
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
OUT = HERE / "google-play"
OUT.mkdir(exist_ok=True)
work = Path(tempfile.mkdtemp(prefix="sarry-store-"))

for f in (SITE / "fonts").glob("*.woff2"):
    shutil.copy(f, work)
shutil.copy(SITE / "icons/logo/sarry-app-icon.png", work / "icon.png")
for f in (HERE / "screens").glob("*.png"):
    shutil.copy(f, work)
for f in (HERE.parent / "stickers").glob("sarry-*.png"):
    shutil.copy(f, work)  # made by design/stickers/make_stickers.py

K = 720 / 540  # how big the screen is drawn inside the phone
#  file name, screen, small line, big line, pop-out crop (x, y, w, h) on a 540-wide screen
P = [
    ("1-listahan", "home", "Your listahan,", "on your phone", (23, 364, 494, 348)),
    ("2-scan", "scan-to-sell", "Scan it.", "It's sold.", (24, 759, 492, 213)),
    ("3-utang", "utang", "Know who", "still owes you", (21, 511, 498, 121)),
    ("4-offline", "welcome", "No internet,", "no account", None),
    ("5-sukli", "sold", "Sukli,", "counted for you", (57, 776, 426, 135)),
    ("6-tubo", "sales-report", "See today's", "tubo", (20, 418, 500, 319)),
]
# Sarry sticker on each picture: pose, left, top (inside its 1080-wide picture), height, tilt
STICKERS = [
    ("sarry-pointing", 40, 1530, 380, -7),
    ("sarry-scanning", 770, 660, 380, 7),
    ("sarry-listahan", 40, 1530, 380, -7),
    ("sarry-locking", 760, 1530, 380, 7),
    ("sarry-cash", 10, 1170, 350, -7),
    ("sarry-celebrate", 780, 1590, 330, 7),
]

def statusbar(color):
    # time on the left, camera hole in the middle, wifi + signal + battery on the right
    return (f'<svg class=bar width=720 height=66 viewBox="0 0 720 66" fill="{color}">'
            f'<text x=44 y=44 font-family="J" font-weight=600 font-size=28>9:41</text>'
            '<circle cx=360 cy=34 r=15 fill="#121512"/>'
            '<path d="M574 29q17-15 34 0l-17 18z"/>'
            '<path d="M620 46h28V20z"/>'
            '<rect x=662 y=23 width=16 height=24 rx=3 /><rect x=666 y=19 width=8 height=5 rx=1 /></svg>')

def phone(screen, style):
    color = "#ffffff" if screen == "sold" else "#17201b"
    return f'<div class=ph style="{style}"><div class=screen><img src={screen}.png>{statusbar(color)}</div></div>'

def pop(screen, crop, top, k, rot):
    x, y, w, h = crop
    W, H = w * k, h * k
    cy = top + 16 + (y + h / 2) * K  # the middle of that card on the phone
    return (f'<div class=pop style="left:{540 - W / 2:.0f}px;top:{cy - H / 2:.0f}px;width:{W:.0f}px;height:{H:.0f}px;'
            f'background-image:url({screen}.png);background-size:{540 * k:.0f}px {1200 * k:.0f}px;'
            f'background-position:{-x * k:.0f}px {-y * k:.0f}px;transform:rotate({rot}deg);border-radius:{58 if screen in ("home", "sales-report") else 44}px"></div>')

fonts = "".join(f"@font-face{{font-family:J;src:url({f}.woff2){r}}}" for f, r in
                [("jakarta-latin", ""), ("jakarta-peso", ";unicode-range:U+20B1")])
css = fonts + """*{box-sizing:border-box}body{margin:0;position:relative;overflow:hidden;font-family:J}
svg.bg{position:absolute;left:0;top:0}
.p{position:absolute;top:0;width:1080px;height:1920px;z-index:1}
h1{position:absolute;left:0;right:0;text-align:center;margin:0;white-space:nowrap}
.s{font-weight:600;font-size:76px;top:110px;color:#d8f0e2}.b{font-weight:700;font-size:124px;top:205px;letter-spacing:-2px;color:#fff}
.ph{position:absolute;left:164px;width:752px;padding:16px;border-radius:96px;background:#121512;box-shadow:0 60px 110px #0007}
.screen{position:relative;width:720px;height:1600px;border-radius:80px;overflow:hidden}
.screen img{display:block;width:720px;height:1600px}.bar{position:absolute;left:0;top:0}
.st{position:absolute;z-index:3;filter:drop-shadow(0 18px 28px #0006)}
.pop{position:absolute;background-repeat:no-repeat;box-shadow:0 40px 90px #0008}"""

def background(width, height, waves):
    return (f'<svg class=bg width={width} height={height}><defs><linearGradient id=g x1=0 y1=0 x2=0 y2=1>'
            '<stop offset=0 stop-color="#1f8c53"/><stop offset=1 stop-color="#0c4a2b"/></linearGradient></defs>'
            f'<rect width={width} height={height} fill="url(#g)"/>{waves}</svg>')

def wave(path, color, opacity, size):
    return f'<path d="{path}" fill="none" stroke="{color}" stroke-opacity="{opacity}" stroke-width="{size}" stroke-linecap="round"/>'

def shoot(name, html, width, height):
    (work / (name + ".html")).write_text("<meta charset=utf8>" + html, encoding="utf8")
    png = work / (name + "-shot.png")
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    f"--window-size={width},{height}", "--virtual-time-budget=4000", f"--screenshot={png}",
                    (work / (name + ".html")).as_uri()], check=True, capture_output=True)
    return Image.open(png).convert("RGB")  # RGB: Google Play refuses see-through pictures

# The six, side by side on one wide page so the ribbon flows across them
parts = [f"<style>{css} body{{width:6480px;height:1920px}}</style>",
         background(6480, 1920,
                    wave("M-50 1180 C 700 760, 1250 1620, 2160 1220 S 3600 760, 4320 1240 S 5800 1560, 6530 880", "#f2efe7", .14, 330)
                    + wave("M-50 1330 C 700 910, 1250 1770, 2160 1370 S 3600 910, 4320 1390 S 5800 1710, 6530 1030", "#f6b93b", 1, 34))]
tilt = [-5, 4, -3, 4, -4, 3]
for i, (_, screen, small, big, crop) in enumerate(P):
    top = 560 if i % 2 == 0 else 500
    parts.append(f'<div class=p style="left:{i * 1080}px"><h1 class=s>{small}</h1><h1 class=b>{big}</h1>'
                 + phone(screen, f"top:{top}px;transform:rotate({tilt[i]}deg)")
                 + (pop(screen, crop, top, 1.86, -tilt[i] * 0.6) if crop else "")
                 + '<img class=st src={0}.png style="left:{1}px;top:{2}px;height:{3}px;transform:rotate({4}deg)">'.format(*STICKERS[i])
                 + "</div>")
wide = shoot("six", "".join(parts), 6480, 1920)
assert wide.size == (6480, 1920), wide.size
for i, row in enumerate(P):
    wide.crop((i * 1080, 0, (i + 1) * 1080, 1920)).save(OUT / (row[0] + ".png"))

# The banner at the top of the store page
banner = (f"<style>{css} body{{width:1024px;height:500px}}.ph{{left:640px;top:62px;transform:rotate(7deg) scale(.46);transform-origin:top left}}"
          ".name{position:absolute;left:64px;top:92px;display:flex;align-items:center;gap:18px;color:#fff;font-weight:700;font-size:54px}"
          ".name img{width:92px;height:92px;border-radius:22px}"
          ".line{position:absolute;left:64px;top:232px;color:#fff;font-weight:700;font-size:56px;line-height:68px}"
          ".line span{display:block;color:#d8f0e2;font-weight:600;font-size:38px}</style>"
          + background(1024, 500, wave("M-30 400 C 260 250, 520 520, 1060 250", "#f2efe7", .14, 120)
                       + wave("M-30 462 C 260 312, 520 582, 1060 312", "#f6b93b", 1, 12))
          + '<div class=name><img src=icon.png>Sarry</div><div class=line><span>Your listahan,</span>on your phone</div>'
          + phone("home", ""))
shoot("banner", banner, 1024, 500).save(OUT / "feature-graphic.png")

for f in sorted(OUT.glob("*.png")):
    print(f.name, Image.open(f).size, Image.open(f).mode, f.stat().st_size // 1024, "KB")
shutil.rmtree(work)
