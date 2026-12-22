# Still key frames for the two promo video directions (to pick one before rendering):
#   python design/video/storyboard.py
# Writes design/video/storyboard-a.png and storyboard-b.png. Needs Pillow and Chrome.
import shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parent
SITE = Path("D:/Projects/sari-sari-website/website")  # the fonts live here
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
W, H = 1080, 1920

PAPER, INK, GREEN, DEEP, MINT, YELLOW, PURPLE = (
    "#f7f4ec", "#17201b", "#1f8c53", "#0c4a2b", "#d8f0e2", "#f6b93b", "#6b34b0")

CSS = """@font-face{font-family:J;src:url(jakarta-latin.woff2)}
@font-face{font-family:J;src:url(jakarta-peso.woff2);unicode-range:U+20B1}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;font-family:J}
.t{position:absolute;left:60px;right:60px;text-align:center;line-height:1.08;z-index:3}
.ph{position:absolute;width:752px;padding:16px;border-radius:96px;background:#121512;box-shadow:0 50px 90px #0005;transform-origin:top center}
.screen{position:relative;width:720px;height:1600px;border-radius:80px;overflow:hidden}
.screen img{display:block;width:720px;height:1600px}
.card{position:absolute;background-repeat:no-repeat;border-radius:44px;box-shadow:0 40px 80px #0006;z-index:2}
img.a{position:absolute;z-index:4;filter:drop-shadow(0 16px 24px #0004)}"""


def text(words, top, size, color, weight=700, extra=""):
    return (f'<div class=t style="top:{top}px;font-size:{size}px;color:{color};'
            f'font-weight:{weight};{extra}">{words}</div>')


def phone(screen, top, scale=1.0, tilt=0):
    return (f'<div class=ph style="left:164px;top:{top}px;transform:scale({scale}) rotate({tilt}deg)">'
            f'<div class=screen><img src={screen}.png></div></div>')


def card(screen, crop, top, width, tilt=0, radius=44):
    """A piece cut out of a real screenshot (crop is measured on a 540-wide screen)."""
    x, y, w, h = crop
    k = width / w
    return (f'<div class=card style="left:{(W - width) / 2:.0f}px;top:{top}px;width:{width}px;height:{h * k:.0f}px;'
            f'background-image:url({screen}.png);background-size:{540 * k:.0f}px {1200 * k:.0f}px;'
            f'background-position:{-x * k:.0f}px {-y * k:.0f}px;transform:rotate({tilt}deg);border-radius:{radius}px"></div>')


def img(name, left, top, height, tilt=0):
    return f'<img class=a src={name}.png style="left:{left}px;top:{top}px;height:{height}px;transform:rotate({tilt}deg)">'


def page(background, body):
    return f"<meta charset=utf8><style>{CSS}body{{background:{background}}}</style>{body}"


SCAN = (24, 759, 492, 213)
MONEY = (23, 364, 494, 348)
SUKLI = (57, 776, 426, 135)
UTANG = (22, 178, 496, 172)
TUBO = (20, 418, 500, 319)

# A: "A day at the tindahan". Warm paper, the whole phone, Sarry beside it.
A = [
    ("0-3 s  hook", page(PAPER,
        text("Still listing it all<br>in a notebook?", 420, 96, DEEP)
        + img("sarry-thinking", 300, 760, 760))),
    ("3-9 s  scan", page(PAPER,
        text("Scan it.<br>It's sold.", 210, 110, DEEP)
        + phone("scan-to-sell", 540, 0.86) + img("sarry-scanning", 30, 1240, 430, -5))),
    ("15-21 s  utang", page(PAPER,
        text("Know who<br>still owes you", 210, 100, DEEP)
        + phone("utang", 540, 0.86) + card("utang", UTANG, 960, 940, -2, 66)
        + img("sarry-listahan", 20, 1330, 420, -6))),
    ("26-30 s  end", page(PAPER,
        img("logo", 190, 520, 230)
        + text("Your tindahan,<br>on your phone", 840, 90, DEEP)
        + text("Free to try, for Android", 1130, 50, GREEN, 600)
        + img("sarry-hello", 380, 1240, 540))),
]

# B: "Counter rush". Deep green, one huge word per beat, real app pieces up close.
BG = f"linear-gradient({GREEN},{DEEP})"
B = [
    ("0-2 s  hook", page(BG,
        text("Busy<br>tindahan?", 640, 190, "#fff", 700, "letter-spacing:-6px"))),
    ("2-5 s  scan", page(BG,
        text("SCAN.", 260, 250, "#fff", 700, "letter-spacing:-8px")
        + phone("scan-to-sell", 640, 0.95, -5) + card("scan-to-sell", SCAN, 1000, 1000, 2))),
    ("8-11 s  utang", page(f"linear-gradient(#8b4fd0,{PURPLE})",
        text("UTANG.", 260, 230, "#fff", 700, "letter-spacing:-8px")
        + text("Who owes, and how much", 540, 52, "#efe2fb", 600)
        + card("utang", UTANG, 720, 980, -3, 68) + card("utang", (21, 511, 498, 121), 1140, 940, 2)
        + img("sarry-listahan", 380, 1380, 480))),
    ("17-20 s  end", page(YELLOW,
        text("Sarry", 480, 260, DEEP, 700, "letter-spacing:-8px")
        + text("Sell. Sukli. Utang. Tubo.", 830, 62, INK)
        + text("Free to try, for Android", 940, 50, DEEP, 600)
        + img("sarry-celebrate", 250, 1090, 700))),
]


def main():
    work = Path(tempfile.mkdtemp(prefix="sarry-board-"))
    for folder in [SITE / "fonts", DESIGN / "store" / "screens", DESIGN / "stickers"]:
        for f in list(folder.glob("*.woff2")) + list(folder.glob("*.png")):
            shutil.copy(f, work)
    shutil.copy(DESIGN / "logo" / "sarry-logo-light.png", work / "logo.png")
    label = ImageFont.truetype("arialbd.ttf", 26)
    for name, frames in [("storyboard-a", A), ("storyboard-b", B)]:
        sheet = Image.new("RGB", (len(frames) * 500 + 20, 940), "#2b2f2c")
        draw = ImageDraw.Draw(sheet)
        for i, (when, html) in enumerate(frames):
            source = work / f"{name}-{i}.html"
            source.write_text(html, encoding="utf8")
            shot = work / f"{name}-{i}.png"
            subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars",
                            "--allow-file-access-from-files", f"--window-size={W},{H}",
                            "--virtual-time-budget=4000", f"--screenshot={shot}", source.as_uri()],
                           check=True, capture_output=True)
            sheet.paste(Image.open(shot).convert("RGB").resize((480, 853)), (20 + i * 500, 20))
            draw.text((20 + i * 500, 890), when, fill="white", font=label)
        sheet.save(HERE / f"{name}.png")
        print("made", HERE / f"{name}.png")
    shutil.rmtree(work)


main()
