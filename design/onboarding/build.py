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
*{{box-sizing:border-box;margin:0}} body{{background:#e4e0d6;padding:36px 40px;font:15px/22px I;color:#17201b;width:920px}}
h2{{font:26px/34px T;margin:0 0 14px}} .row{{display:flex;gap:28px;margin-bottom:34px}}
.ph{{width:376px;height:800px;border-radius:34px;background:#f8f5ef;overflow:hidden;position:relative;display:flex;flex-direction:column}}
.in{{padding:24px 20px 20px;flex:1;display:flex;flex-direction:column}} .sp{{flex:1}}
.top{{display:flex;justify-content:space-between;font:15px L;color:#5e6360;align-items:center}}
.top b{{font:20px T;color:#125c36}}
h1{{font:24px/31px T}} .soft{{color:#5e6360}} .small{{font-size:13px;line-height:18px;color:#5e6360}}
.lab{{font:15px L;margin:14px 0 8px}} .field{{background:#fff;border:1.5px solid #e8e5dd;border-radius:12px;padding:14px;color:#8b908c}}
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

.sheet{{background:#f8f5ef;border-radius:26px 26px 0 0;margin-top:-26px;position:relative;flex:1;padding:24px 20px 20px;display:flex;flex-direction:column}}
.tiles{{display:flex;gap:12px;margin-top:18px}} .tile{{flex:1;border-radius:18px;padding:20px 12px;text-align:center;font:16px/21px L;background:#fff;border:1.5px solid #1b7f4b;color:#1b7f4b}}
.tile .disc{{width:64px;height:64px;margin:0 auto 12px;background:#e8f5ee}} .tile.main{{background:#1b7f4b;color:#fff}} .tile.main .disc{{background:#fff}}
.cols{{display:flex;gap:60px;align-items:flex-start}} .col{{width:390px;display:flex;flex-direction:column;gap:30px}}
.name{{text-align:center}} .name b{{font:30px/36px T;display:block}} .name span{{color:#5e6360;font-size:16px}}
.ph{{width:390px;height:844px;border-radius:46px;border:7px solid #17201b;box-shadow:0 18px 40px rgba(60,50,30,.18)}}
.bar{{height:36px;flex:none;display:flex;justify-content:space-between;padding:12px 24px 0;font:13px L;color:#17201b}} .bar i{{width:22px;height:11px;border-radius:3px;background:#17201b;margin-top:5px}}
.in{{padding:14px 20px 12px}} .top img{{height:34px}}
.ch,.tips,.field,.tile{{box-shadow:0 2px 8px rgba(70,60,40,.07)}} .ch{{padding:14px;border-radius:16px;margin-bottom:10px}} .on{{background:#f1f9f4}}
.g,.tile.main{{background:linear-gradient(100deg,#23995c,#125c36)}} .btn{{min-height:54px;border-radius:16px}}
.ic{{width:46px;height:46px;border-radius:14px;background:#e8f5ee;display:flex;align-items:center;justify-content:center;flex:none}} .ic.v{{background:#f1eafa}} .ic.y{{background:#fef3d9}}
.hero{{background:#d3ebde;height:auto;padding:0;overflow:hidden}} .hero .in{{padding:14px 20px 0;display:block}}
.hero>img{{position:absolute;left:50%;transform:translateX(-50%);bottom:31px;z-index:2}} .ring{{position:absolute;left:50%;transform:translateX(-50%);border-radius:50%;background:#e9f6ef}}
.fl{{position:absolute;z-index:3;width:56px;height:56px;border-radius:18px;background:#fff;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 16px rgba(18,92,54,.14)}}
.sheet{{border-radius:30px 30px 0 0;margin-top:-30px;padding:26px 20px 12px;z-index:4}} .sheet h1{{font-size:27px;line-height:34px}}
.ban{{background:#d3ebde;border-radius:22px;height:116px;margin-top:10px;padding:0 18px;display:flex;align-items:center;position:relative;overflow:hidden;flex:none}}
.ban img{{position:absolute;right:14px;bottom:-34px}} .ban div{{width:190px}}
.tile{{padding:20px 10px 18px;border:0;color:#125c36}} .tile span{{display:block;font:13px/18px I;margin-top:4px;color:#5e6360}} .tile.main span{{color:#e3f3ea}} .tile .disc{{width:72px;height:72px}}
.link{{background:#fff;border-radius:16px;padding:12px 14px;display:flex;align-items:center;gap:12px;margin-top:12px;font:15px L;box-shadow:0 2px 8px rgba(70,60,40,.07)}} .link i{{margin-left:auto;font:22px I;color:#8b908c}}
.nav{{display:flex;justify-content:space-between;padding:0 14px}} .dots{{margin:12px 0}} .home{{width:120px;height:4px;border-radius:2px;background:#a9a99f;margin:6px auto 0}}
"""
bar = '<div class=bar><span>9:41</span><i></i></div>'
home = '<div class=home></div>'
logo = (ROOT / "assets/images/sarry-logo-light.png").as_uri()
top = f'<div class=top><img src="{logo}"><span>Skip</span></div>'
dots = lambda n, on: '<div class=dots>' + "".join(f'<i class="{"x" if i == on else ""}"></i>' for i in range(n)) + "</div>"
box = lambda name, kind="": f'<div class="ic {kind}">{icon(name, 27)}</div>'
choices = (f'<div class="ch on">{box("sell")}<div><b>Just selling</b><span class=small>Selling, stock and utang</span></div><i class=dot></i></div>'
           f'<div class=ch>{box("report", "y")}<div><b>Everything</b><span class=small>Also reports, puhunan, tubo and expenses</span></div><i class=dot></i></div>')
data = f'<div class=info>{icon("backup", 30)}<span>No account or internet needed. Your data stays on this phone: if it is lost, your store is too. Back it up once a week.</span></div>'
bir = '<p class=small style="margin-top:10px">Sarry keeps your store\'s list. It\'s not a BIR receipt machine.</p>'
tip = lambda i, k, a, b: f'<div class=tip>{box(i, k)}<div><b>{a}</b><span class=small>{b}</span></div></div>'
tips = '<div class=tips>' + tip("scan", "", "Scan it", "Point at the barcode. Beep = sold.") + tip("sell", "", "Or tap it", "Tap a product to sell 1.") + tip("utang", "v", "Utang", "Pick the person, then + Utang.") + "</div>"
nav = '<div class=nav><span class="btn t">Back</span><span class="btn t">Later</span></div>'
phone = lambda inside: f'<div class=ph>{inside}</div>'

def banner(title, text, pose):
    return f'<div class=ban><div><h1>{title}</h1><p class=small style="margin-top:4px">{text}</p></div>{sarry(pose, 150)}</div>'

def hero(height, pose, size, floats):
    tiles = "".join(f'<div class=fl style="{place}">{icon(name, 32)}</div>' for name, place in floats)
    return (f'<div class=hero style="height:{height}px">{bar}<div class=in>{top}</div>'
            f'<div class=ring style="width:{size + 50}px;height:{size + 50}px;bottom:-40px"></div>{tiles}{sarry(pose, size)}</div>')

a1 = phone(f'{bar}<div class=in>{top}{banner("Welcome to Sarry!", "Set up your store in a minute.", "hello")}<p class=lab>Store name</p><div class=field>Example: Aling Nena Store</div><p class=lab>What do you need?</p>{choices}{data}{bir}<div class=sp></div>{dots(2, 0)}<div class="btn g">Next</div><div class="btn t">I have a backup file</div>{home}</div>')
a2 = phone(f'{bar}<div class=in>{top}{banner("Add what<br>you sell", "Start with your best sellers.", "scanning")}<div class="btn g" style="margin-top:18px"><span class=disc>{icon("scan", 22)}</span>Scan your first item</div><div class="btn o" style="margin-top:10px">{icon("essentials", 24)}Pick from common items</div><p class=lab style="margin-top:26px">How selling works</p>{tips}<div class=sp></div>{dots(2, 1)}{nav}{home}</div>')
b1 = phone(hero(440, "hello", 285, [("sell", "left:34px;top:120px"), ("utang", "right:34px;top:150px"), ("scan", "right:46px;top:300px")])
    + f'<div class=sheet><h1>Welcome to Sarry!</h1><p class=soft style="margin-top:4px">What is your store called?</p><div class=field style="margin-top:16px">Example: Aling Nena Store</div>{bir}<div class=sp></div>{dots(3, 0)}<div class="btn g">Next</div><div class="btn t">I have a backup file</div>{home}</div>')
b2 = phone(hero(310, "thinking", 180, [("sell", "left:44px;top:150px"), ("report", "right:44px;top:150px")])
    + f'<div class=sheet><h1>What do you need?</h1><p class=soft style="margin:4px 0 16px">Change it anytime in Settings.</p>{choices}<div style="height:4px"></div>{data}<div class=sp></div>{dots(3, 1)}<div class="btn g">Next</div><div class="btn t">Back</div>{home}</div>')
b3 = phone(hero(355, "scanning", 215, [("scan", "left:44px;top:150px"), ("essentials", "right:44px;top:170px")])
    + f'<div class=sheet><h1>Add your first item</h1><p class=soft style="margin-top:4px">Start with a best seller.</p><div class=tiles><div class="tile main"><div class=disc>{icon("scan", 42)}</div>Scan a barcode<span>Use the camera</span></div><div class=tile><div class=disc>{icon("essentials", 42)}</div>Common items<span>Pick from a list</span></div></div><div class=link>{icon("sell", 26)}How selling works<i>›</i></div><div class=sp></div>{dots(3, 2)}{nav}{home}</div>')

page = (f'<meta charset=utf8><style>{css}</style><div class=cols>'
        f'<div class=col><div class=name><b>A</b><span>2 pages, everything in view</span></div>{a1}{a2}</div>'
        f'<div class=col><div class=name><b>B</b><span>3 pages, one question each</span></div>{b1}{b2}{b3}</div></div>')

def shoot(name, page, height):
    html = OUT / (name + ".html")
    html.write_text(page, encoding="utf8")
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", f"--window-size=920,{height}",
                    "--force-device-scale-factor=2", "--virtual-time-budget=4000", f"--screenshot={OUT / (name + '.png')}", html.as_uri()],
                   check=True, capture_output=True, timeout=60)
    html.unlink()

shoot("side-by-side", page, 2760)

# B again, after looking at Duolingo, Headspace, Planty and Card Budget
# (ideas only: a progress bar with a back arrow, Sarry asking in a bubble,
# pictures on the answers, a soft hill instead of a straight panel)
css2 = """
.wash{background:linear-gradient(#d3ebde,#f8f5ef 62%)} .wash .in{padding:10px 20px 12px;position:relative;z-index:3}
.prog{display:flex;align-items:center;gap:14px;font:15px L;color:#5e6360} .prog .track{flex:1;height:10px;border-radius:5px;background:#fff;overflow:hidden} .prog .track i{display:block;height:100%;border-radius:5px;background:#1b7f4b}
.prog svg{flex:none}
.hill{position:absolute;left:50%;transform:translateX(-50%);width:760px;height:760px;border-radius:50%;background:#f8f5ef;z-index:1}
.scene{position:relative;height:372px;flex:none} .scene>img{position:absolute;left:50%;transform:translateX(-50%);z-index:2}
.say{display:flex;align-items:center;gap:6px;margin:18px 0 20px} .say p{position:relative;background:#fff;border-radius:20px;padding:16px 18px;font:21px/27px T;flex:1;box-shadow:0 4px 14px rgba(18,92,54,.10)}
.say p span{display:block;font:14px/20px I;color:#5e6360;margin-top:4px} .say p:before{content:"";position:absolute;left:-9px;top:50%;margin-top:-9px;width:18px;height:18px;background:#fff;transform:rotate(45deg);border-radius:4px}
.pick{display:flex;align-items:center;gap:14px;background:#fff;border:2px solid #fff;border-radius:22px;padding:10px 16px 10px 10px;margin-bottom:12px;box-shadow:0 3px 12px rgba(70,60,40,.07)}
.pick .pic{width:92px;height:92px;border-radius:16px;background:#e8f5ee;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none} .pick .pic.y{background:#fef3d9}
.pick b{font:18px/24px L;display:block} .pick.yes{border-color:#1b7f4b;background:#f1f9f4} .pick .dot{border:2px solid #cfcbc0} .pick.yes .dot{border:7px solid #1b7f4b}
.pick.go{background:linear-gradient(100deg,#23995c,#125c36);border:0;color:#fff} .pick.go .small{color:#e3f3ea} .pick.go i{color:#fff!important}
"""
arrow = '<svg width=22 height=22 viewBox="0 0 24 24"><path d="M11 5l-7 7 7 7M4.500 12H20" fill="none" stroke="#125c36" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'
progress = lambda part: f'<div class=prog>{arrow}<div class=track><i style="width:{part}%"></i></div><span>Skip</span></div>'
say = lambda pose, title, text, tall=168: f'<div class=say>{sarry(pose, tall)}<p>{title}<span>{text}</span></p></div>'
pick = lambda on, kind, pose, title, text: f'<div class="pick {on}"><div class="pic {kind}">{icon(pose, 54)}</div><div><b>{title}</b><span class=small>{text}</span></div><i class=dot></i></div>'
wash = lambda inside: f'<div class="ph wash">{bar}{inside}</div>'
big = lambda name, color, title, text: f'<div class="pick {color}" style="padding:12px 16px 12px 12px"><div class="ic" style="width:68px;height:68px;border-radius:18px;background:{"#fff" if color else "#e8f5ee"}">{icon(name, 42)}</div><div><b>{title}</b><span class=small>{text}</span></div><i style="margin-left:auto;font:26px I;color:#1b7f4b">›</i></div>'
floats = "".join(f'<div class=fl style="{place}">{icon(name, 32)}</div>' for name, place in
                 [("sell", "left:26px;top:70px"), ("utang", "right:26px;top:96px"), ("expenses", "left:34px;top:214px"), ("scan", "right:30px;top:236px")])

c1 = wash(f'<div class=in style="flex:none">{top}</div><div class=scene>{floats}{sarry("hello", 330, "top:20px")}</div><div class=hill style="top:392px"></div>'
          f'<div class=in style="text-align:center"><h1 style="font-size:28px;line-height:36px;margin-top:6px">Welcome to Sarry!</h1><p class=soft style="margin-top:4px">What is your store called?</p>'
          f'<div class=field style="margin-top:16px;text-align:left">Example: Aling Nena Store</div>{bir}<div class=sp></div><div class="btn g">Get started</div><div class="btn t" style="margin-top:6px">I have a backup file</div>{home}</div>')
c2 = wash(f'<div class=in>{progress(50)}{say("thinking", "What do you need?", "You can change it in Settings.")}'
          f'{pick("yes", "", "sell", "Just selling", "Selling, stock and utang")}{pick("", "y", "report", "Everything", "Also reports, puhunan, tubo and expenses")}'
          f'<div style="height:6px"></div>{data}<div class=sp></div><div class="btn g">Continue</div><div style="height:12px"></div>{home}</div>')
c3 = wash(f'<div class=in>{progress(90)}{say("pointing", "Add your first item!", "Start with a best seller.", 136)}'
          f'{big("scan", "go", "Scan a barcode", "Point the camera at the item")}{big("essentials", "", "Pick common items", "Choose from a ready list")}'
          f'<p class=lab style="margin-top:20px">How selling works</p>{tips}<div class=sp></div><div class="btn t">Do this later</div>{home}</div>')
page = (f'<meta charset=utf8><style>{css}{css2}</style><div class=cols>'
        f'<div class=col><div class=name><b>B</b><span>before</span></div>{b1}{b2}{b3}</div>'
        f'<div class=col><div class=name><b>B, improved</b><span>with ideas from the references</span></div>{c1}{c2}{c3}</div></div>')
shoot("b-improved", page, 2760)
