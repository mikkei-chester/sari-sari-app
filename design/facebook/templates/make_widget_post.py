# The widget post picture: a phone home screen holding Sarry's widgets (1080 x 1350).
# The widgets are the picker preview pictures (sample data, not phone screenshots).
# Run from the project folder: python design/facebook/templates/make_widget_post.py
import shutil, subprocess, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SITE = Path("D:/Projects/sari-sari-website/website")  # the fonts live here
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
OUT = ROOT / "design/facebook/posts/widgets.png"

# name, left, top, width on the 720 wide phone screen (height follows the picture)
WIDGETS = [
    ("today", 30, 96, 660),
    ("utang", 30, 448, 660),
    ("low-stock", 30, 635, 405),
    ("today-small", 455, 635, 235),
    ("quick-scan", 455, 892, 235),
    ("close-day", 30, 1030, 660),
]

images = "".join(
    f'<img class=w src=sarry-{name}.png style="left:{x}px;top:{y}px;width:{w}px">'
    for name, x, y, w in WIDGETS)

HTML = """<meta charset=utf8><style>
@font-face{font-family:J;src:url(jakarta-latin.woff2)}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;position:relative;overflow:hidden;font-family:J}
svg.bg{position:absolute;left:0;top:0}
.tag{position:absolute;left:0;right:0;top:62px;text-align:center}
.tag span{display:inline-block;padding:12px 30px;border-radius:40px;background:#f6b93b;color:#17201b;font-weight:700;font-size:34px;letter-spacing:2px}
h1{position:absolute;left:0;right:0;text-align:center;margin:0;white-space:nowrap}
.s{font-weight:600;font-size:60px;top:156px;color:#d8f0e2}.b{font-weight:700;font-size:90px;top:232px;letter-spacing:-2px;color:#fff}
.ph{position:absolute;left:229px;top:380px;width:752px;padding:16px;border-radius:96px;background:#121512;box-shadow:0 60px 110px #0007;transform-origin:top left;transform:rotate(-2.5deg) scale(.82)}
.screen{position:relative;width:720px;height:1600px;border-radius:80px;overflow:hidden;background:linear-gradient(170deg,#cfe6da,#8fbfa8)}
.w{position:absolute;display:block;filter:drop-shadow(0 10px 18px #0003)}
.note{position:absolute;left:24px;bottom:16px;color:#fff;font-weight:600;font-size:21px;background:#0c4a2bcc;padding:6px 16px;border-radius:20px}
</style>
<svg class=bg width=1080 height=1350><defs><linearGradient id=g x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color="#1f8c53"/><stop offset=1 stop-color="#0c4a2b"/></linearGradient></defs>
<rect width=1080 height=1350 fill="url(#g)"/>
<path d="M-50 980 C 300 760, 700 1240, 1130 900" fill="none" stroke="#f2efe7" stroke-opacity=".14" stroke-width="300" stroke-linecap="round"/>
<path d="M-50 1120 C 300 900, 700 1380, 1130 1040" fill="none" stroke="#f6b93b" stroke-width="30" stroke-linecap="round"/></svg>
<div class=tag><span>COMING TO SARRY</span></div>
<h1 class=s>Your store at a glance,</h1><h1 class=b>on your home screen</h1>
<div class=ph><div class=screen>
<svg style="position:absolute;left:0;top:0" width=720 height=66 viewBox="0 0 720 66" fill="#17201b"><text x=44 y=44 font-family="J" font-weight=600 font-size=28>9:41</text><circle cx=360 cy=34 r=15 fill="#121512"/><path d="M574 29q17-15 34 0l-17 18z"/><path d="M620 46h28V20z"/><rect x=662 y=23 width=16 height=24 rx=3 /><rect x=666 y=19 width=8 height=5 rx=1 /></svg>
""" + images + """</div></div>
<div class=note>Preview with sample data</div>
"""

with tempfile.TemporaryDirectory(prefix="sarry-post-") as folder:
    work = Path(folder)
    shutil.copy(SITE / "fonts/jakarta-latin.woff2", work)
    for f in (ROOT / "assets/widget-previews").glob("*.png"):
        shutil.copy(f, work)
    (work / "post.html").write_text(HTML, encoding="utf8")
    shot = work / "shot.png"
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    "--window-size=1080,1350", "--virtual-time-budget=4000", f"--screenshot={shot}",
                    (work / "post.html").as_uri()], check=True, capture_output=True)
    OUT.parent.mkdir(exist_ok=True)
    Image.open(shot).convert("RGB").save(OUT)
    print("made", OUT)
