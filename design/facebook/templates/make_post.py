# Makes Sarry's Facebook post pictures (1080 x 1350) from a small settings file.
# To make a post you only edit a .json file (see README.md). Run from the project folder:
#   python design/facebook/templates/make_post.py design/facebook/templates/example.json
# Pictures are written to design/facebook/posts/. Needs Pillow and Chrome.
import json, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parent.parent
SITE = Path("D:/Projects/sari-sari-website/website")  # the fonts live here
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
SCREENS = DESIGN / "store" / "screens"
STICKERS = DESIGN / "stickers"
OUT = HERE.parent / "posts"

W, H = 1080, 1350
K = 720 / 540  # how big the screen is drawn inside the phone
S = 0.82       # the phone is drawn a bit smaller so more of the screen shows
TOP = 410      # where the phone starts

CSS = """*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;position:relative;overflow:hidden;font-family:J}
svg.bg{position:absolute;left:0;top:0}
.tag{position:absolute;left:0;right:0;top:70px;text-align:center;z-index:2}
.tag span{display:inline-block;padding:12px 30px;border-radius:40px;background:#f6b93b;color:#17201b;font-weight:700;font-size:34px;letter-spacing:2px}
h1{position:absolute;left:0;right:0;text-align:center;margin:0;white-space:nowrap;z-index:2}
.s{font-weight:600;font-size:64px;top:170px;color:#d8f0e2}.b{font-weight:700;font-size:96px;top:248px;letter-spacing:-2px;color:#fff}
.ph{position:absolute;left:229px;transform-origin:top left;width:752px;padding:16px;border-radius:96px;background:#121512;box-shadow:0 60px 110px #0007;z-index:1}
.screen{position:relative;width:720px;height:1600px;border-radius:80px;overflow:hidden}
.screen img{display:block;width:720px;height:1600px}.bar{position:absolute;left:0;top:0}
.st{position:absolute;z-index:3;filter:drop-shadow(0 18px 28px #0006)}
.pop{position:absolute;background-repeat:no-repeat;box-shadow:0 40px 90px #0008;z-index:2;border-radius:44px}"""

# A headline too long for the picture gets smaller until it fits
FIT = """<script>document.fonts.ready.then(() => {
  for (const h of document.querySelectorAll('h1')) {
    const text = document.createRange();
    text.selectNodeContents(h);  // measure the words, not the full-width heading
    let size = parseFloat(getComputedStyle(h).fontSize);
    while (text.getBoundingClientRect().width > 1010 && size > 30) { size -= 2; h.style.fontSize = size + 'px'; }
  }
});</script>"""

BACKGROUND = (
    '<svg class=bg width=1080 height=1350><defs><linearGradient id=g x1=0 y1=0 x2=0 y2=1>'
    '<stop offset=0 stop-color="#1f8c53"/><stop offset=1 stop-color="#0c4a2b"/></linearGradient></defs>'
    '<rect width=1080 height=1350 fill="url(#g)"/>'
    '<path d="M-50 980 C 300 760, 700 1240, 1130 900" fill="none" stroke="#f2efe7" stroke-opacity=".14" stroke-width="300" stroke-linecap="round"/>'
    '<path d="M-50 1120 C 300 900, 700 1380, 1130 1040" fill="none" stroke="#f6b93b" stroke-width="30" stroke-linecap="round"/></svg>')

# A painted phone status bar: time, camera hole, wifi + signal + battery
STATUS_BAR = (
    '<svg class=bar width=720 height=66 viewBox="0 0 720 66" fill="{color}">'
    '<text x=44 y=44 font-family="J" font-weight=600 font-size=28>9:41</text>'
    '<circle cx=360 cy=34 r=15 fill="#121512"/><path d="M574 29q17-15 34 0l-17 18z"/>'
    '<path d="M620 46h28V20z"/><rect x=662 y=23 width=16 height=24 rx=3 /><rect x=666 y=19 width=8 height=5 rx=1 /></svg>')

# Where the sticker can sit: left, top, height, tilt
STICKER_SPOTS = {
    "top-left": (18, 455, 400, -8),
    "bottom-left": (24, 1010, 330, -7),
    "bottom-right": (860, 1020, 320, 8),
}


def pop_card(screen, crop, tilt):
    """The enlarged card that sticks out of the phone. crop = x, y, width, height."""
    x, y, w, h = crop
    k = min(1.7, 1000 / w)  # never wider than the picture
    pw, ph = w * k, h * k
    cy = TOP + (16 + (y + h / 2) * K) * S  # the middle of that card on the phone
    cy = min(cy, H - ph / 2 - 40)          # keep the whole card on the picture
    return (f'<div class=pop style="left:{540 - pw / 2:.0f}px;top:{cy - ph / 2:.0f}px;width:{pw:.0f}px;height:{ph:.0f}px;'
            f'background-image:url({screen}.png);background-size:{540 * k:.0f}px {1200 * k:.0f}px;'
            f'background-position:{-x * k:.0f}px {-y * k:.0f}px;transform:rotate({-tilt * 0.6}deg)"></div>')


def build(post, work, number):
    screen = post["screen"]
    if not (SCREENS / f"{screen}.png").exists():
        names = ", ".join(sorted(f.stem for f in SCREENS.glob("*.png")))
        sys.exit(f"No screen called '{screen}'. Use one of: {names}")
    tilt = [-4, 3, -3][number % 3]
    fonts = "".join(f"@font-face{{font-family:J;src:url({f}.woff2){r}}}" for f, r in
                    [("jakarta-latin", ""), ("jakarta-peso", ";unicode-range:U+20B1")])
    html = f"<meta charset=utf8><style>{fonts}{CSS}</style>{BACKGROUND}"
    if post.get("tag"):
        html += f'<div class=tag><span>{post["tag"]}</span></div>'
    html += f'<h1 class=s>{post["small_line"]}</h1><h1 class=b>{post["big_line"]}</h1>'
    bar_color = "#ffffff" if screen == "sold" else "#17201b"
    html += (f'<div class=ph style="top:{TOP}px;transform:rotate({tilt}deg) scale({S})"><div class=screen>'
             f'<img src={screen}.png>{STATUS_BAR.format(color=bar_color)}</div></div>')
    if post.get("pop"):
        html += pop_card(screen, post["pop"], tilt)
    if post.get("sticker"):
        left, top, height, rot = STICKER_SPOTS[post.get("sticker_spot", "bottom-left")]
        html += (f'<img class=st src={post["sticker"]}.png '
                 f'style="left:{left}px;top:{top}px;height:{height}px;transform:rotate({rot}deg)">')
    page = work / "post.html"
    page.write_text(html + FIT, encoding="utf8")
    shot = work / "shot.png"
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    f"--window-size={W},{H}", "--virtual-time-budget=4000", f"--screenshot={shot}",
                    page.as_uri()], check=True, capture_output=True)
    OUT.mkdir(exist_ok=True)
    target = OUT / (post["file"] + ".png")
    Image.open(shot).convert("RGB").save(target)
    print("made", target)


if len(sys.argv) != 2:
    sys.exit("Give the settings file, e.g. design/facebook/templates/example.json")
posts = json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))
with tempfile.TemporaryDirectory(prefix="sarry-post-") as folder:
    work = Path(folder)
    for source in [SITE / "fonts", SCREENS, STICKERS]:
        for f in list(source.glob("*.woff2")) + list(source.glob("*.png")):
            shutil.copy(f, work)
    for number, post in enumerate(posts):
        build(post, work, number)
