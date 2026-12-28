# Two ideas for the first-time setup, drawn with Sarry's real pictures, fonts
# and icons (2026-12-28). Run from the project folder. Needs Chrome.
import re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
C = {"G": "#1b7f4b", "GD": "#125c36", "GS": "#bfe3cf", "Y": "#f6b93b", "YD": "#e09f1f", "W": "#fff", "R": "#d93636",
     "P": "#7c4bc0", "PD": "#5b3494", "B": "#2f6fd0", "BD": "#1f4f9c", "BS": "#cfe0f8", "O": "#ee8a2c"}
source = (ROOT / "src/icons/cartoonIcons.ts").read_text(encoding="utf8")

def icon(name, size):
    body = re.search(r'\n  "?' + name + r'"?:\s*((?:\s*`[^`]*`\s*\+?)+)', source)[1]
    body = "".join(re.findall(r"`([^`]*)`", body))
    body = re.sub(r"\{(\w+)\}", lambda m: C.get(m[1], "#1b7f4b"), body)
    return f'<svg viewBox="0 0 24 24" width={size} height={size} style="flex:none">{body}</svg>'

def sarry(pose, height, extra=""):
    return f'<img src="{(ROOT / f"assets/mascot/sarry-{pose}.png").as_uri()}" style="height:{height}px;{extra}">'

font = lambda path: (ROOT / "node_modules/@expo-google-fonts" / path).as_uri()
css = f"""
@font-face{{font-family:I;src:url({font('inter/400Regular/Inter_400Regular.ttf')})}}
@font-face{{font-family:L;src:url({font('plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf')})}}
@font-face{{font-family:T;src:url({font('plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf')})}}
*{{box-sizing:border-box;margin:0}} body{{background:#e4e0d6;padding:28px;font:15px/22px I;color:#17201b;width:1240px}}
h2{{font:26px/34px T;margin:0 0 14px}} .row{{display:flex;gap:28px;margin-bottom:34px}}
.ph{{width:376px;height:800px;border-radius:34px;background:#f8f5ef;overflow:hidden;position:relative;display:flex;flex-direction:column}}
.in{{padding:24px 20px 20px;flex:1;display:flex;flex-direction:column}} .sp{{flex:1}}
.top{{display:flex;justify-content:space-between;font:15px L;color:#5e6360;align-items:center}}
.top b{{font:20px T;color:#125c36}}
h1{{font:24px/31px T}} .soft{{color:#5e6360}} .small{{font-size:13px;line-height:18px;color:#5e6360}}
.lab{{font:15px L;margin:18px 0 8px}} .field{{background:#fff;border:1.5px solid #e8e5dd;border-radius:12px;padding:14px;color:#8b908c}}
.ch{{background:#fff;border:1.5px solid #fff;border-radius:14px;padding:12px 14px;display:flex;gap:12px;align-items:center;margin-bottom:8px}}
.ch b,.tip b{{font:16px L;display:block}} .on{{border-color:#1b7f4b}}
.dot{{margin-left:auto;flex:none;width:22px;height:22px;border-radius:50%;border:2px solid #cfcbc0}} .on .dot{{border:7px solid #1b7f4b}}
.btn{{border-radius:14px;min-height:52px;display:flex;align-items:center;justify-content:center;gap:10px;font:16px L}}
.g{{background:#1b7f4b;color:#fff}} .o{{border:1.5px solid #1b7f4b;color:#1b7f4b;background:#fff}} .t{{color:#5e6360;min-height:44px}}
.disc{{width:32px;height:32px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}}
.info{{background:#ebf3fd;border-radius:12px;padding:12px;display:flex;gap:10px;align-items:center;font-size:13px;line-height:18px}}
.tips{{background:#fff;border-radius:18px;padding:6px 14px}} .tip{{display:flex;gap:12px;align-items:center;padding:11px 0}}
.tip+.tip{{border-top:1px solid #efece4}}
.dots{{display:flex;gap:8px;justify-content:center;margin:14px 0}} .dots i{{width:8px;height:8px;border-radius:4px;background:#d9d5ca}} .dots .x{{width:22px;background:#1b7f4b}}
.hero{{background:#d3ebde;height:290px;position:relative;padding:24px 20px;flex:none}}
.hero img{{position:absolute;left:50%;transform:translateX(-50%);bottom:-6px}}
.sheet{{background:#f8f5ef;border-radius:26px 26px 0 0;margin-top:-26px;position:relative;flex:1;padding:24px 20px 20px;display:flex;flex-direction:column}}
.tiles{{display:flex;gap:12px;margin-top:18px}} .tile{{flex:1;border-radius:18px;padding:20px 12px;text-align:center;font:16px/21px L;background:#fff;border:1.5px solid #1b7f4b;color:#1b7f4b}}
.tile .disc{{width:64px;height:64px;margin:0 auto 12px;background:#e8f5ee}} .tile.main{{background:#1b7f4b;color:#fff}} .tile.main .disc{{background:#fff}}
"""
dots = lambda n, on: '<div class=dots>' + "".join(f'<i class="{"x" if i == on else ""}"></i>' for i in range(n)) + "</div>"
top = '<div class=top><b>Sarry</b><span>Skip</span></div>'
choices = lambda big: (f'<div class="ch on">{icon("sell", big)}<div><b>Just selling</b><span class=small>Selling, stock and utang.</span></div><i class=dot></i></div>'
           f'<div class=ch>{icon("report", big)}<div><b>Everything</b><span class=small>Also reports, puhunan, tubo and expenses.</span></div><i class=dot></i></div>')
data = f'<div class=info>{icon("backup", 28)}<span>No account or internet needed. Your data stays on this phone: if it is lost, your store is too. Back it up once a week.</span></div>'
bir = '<p class=small style="margin-top:10px">Sarry keeps your store\'s list. It\'s not a BIR receipt machine.</p>'
tip = lambda i, a, b: f'<div class=tip>{icon(i, 28)}<div><b>{a}</b><span class=small>{b}</span></div></div>'
tips = '<div class=tips>' + tip("scan", "Scan it", "Green button, then the barcode. Beep = sold.") + tip("sell", "Or tap it", "Tap a product to sell 1. Hold it for more.") + tip("utang", "Utang", "Pick the person, then + Utang.") + "</div>"

a1 = f'<div class=ph><div class=in>{top}<div style="display:flex;align-items:center;gap:12px;margin-top:14px">{sarry("hello", 96)}<h1>Welcome to Sarry!</h1></div><p class=lab>Store name</p><div class=field>Example: Aling Nena Store</div><p class=lab>What do you need?</p>{choices(28)}<p class=small style="margin-bottom:14px">Change it anytime in Settings.</p>{data}{bir}<div class=sp></div>{dots(2, 0)}<div class="btn g">Next</div><div class="btn t">I have a backup file</div></div></div>'
a2 = f'<div class=ph><div class=in>{top}<div style="display:flex;align-items:center;gap:12px;margin:14px 0 18px">{sarry("happy", 96)}<div><h1>Add what you sell</h1><p class=soft>Start with your best sellers.</p></div></div><div class="btn g"><span class=disc>{icon("scan", 22)}</span>Scan your first item</div><div class="btn o" style="margin-top:10px">{icon("essentials", 24)}Pick from common items</div><p class=lab style="margin-top:26px">How selling works</p>{tips}<div class=sp></div>{dots(2, 1)}<div style="display:flex;justify-content:space-between;padding:0 14px"><span class="btn t">Back</span><span class="btn t">Later</span></div></div></div>'
hero = lambda pose, h: f'<div class=hero>{top}{sarry(pose, h)}</div>'
b1 = f'<div class=ph>{hero("hello", 210)}<div class=sheet><h1>Welcome to Sarry!</h1><p class=soft style="margin-top:4px">What is your store called?</p><div class=field style="margin-top:16px">Example: Aling Nena Store</div>{bir}<div class=sp></div>{dots(3, 0)}<div class="btn g">Next</div><div class="btn t">I have a backup file</div></div></div>'
b2 = f'<div class=ph>{hero("thinking", 210)}<div class=sheet><h1>What do you need?</h1><p class=soft style="margin:4px 0 16px">Change it anytime in Settings.</p>{choices(34)}<div style="height:8px"></div>{data}<div class=sp></div>{dots(3, 1)}<div class="btn g">Next</div><div class="btn t">Back</div></div></div>'
b3 = f'<div class=ph>{hero("scanning", 210)}<div class=sheet><h1>Add your first item</h1><p class=soft style="margin-top:4px">Start with a best seller.</p><div class=tiles><div class="tile main"><div class=disc>{icon("scan", 38)}</div>Scan a barcode</div><div class=tile><div class=disc>{icon("essentials", 38)}</div>Pick from common items</div></div><div class="btn t" style="margin-top:12px;color:#1b7f4b">How selling works</div><div class=sp></div>{dots(3, 2)}<div style="display:flex;justify-content:space-between;padding:0 14px"><span class="btn t">Back</span><span class="btn t">Later</span></div></div></div>'

page = f'<meta charset=utf8><style>{css}</style><h2>A: same 2 pages, tidied</h2><div class=row>{a1}{a2}</div><h2>B: one question per page</h2><div class=row>{b1}{b2}{b3}</div>'
html = OUT / "ideas.html"
html.write_text(page, encoding="utf8")
subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1240,1820",
                "--virtual-time-budget=4000", f"--screenshot={OUT / 'ideas.png'}", html.as_uri()], check=True, capture_output=True, timeout=60)
html.unlink()
