# Two new looks for the first-time setup, built around Mikkei's product
# pictures (2026-12-28). Run from the project folder. Needs Chrome.
import re, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parent
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
source = (ROOT / "src/icons/cartoonIcons.ts").read_text(encoding="utf8")
C = dict(re.findall(r'(\w+): "(#\w+)"', source.split("on: {")[1].split("}")[0]))

def icon(name, size):
    body = re.search(r'\n  "?' + name + r'"?:\s*((?:\s*`[^`]*`\s*\+?)+)', source)[1]
    body = re.sub(r"\{(\w+)\}", lambda m: C.get(m[1], "#1b7f4b"), "".join(re.findall(r"`([^`]*)`", body)))
    return f'<svg viewBox="0 0 24 24" width={size} height={size} style="flex:none">{body}</svg>'

def img(path, style): return f'<img src="{(ROOT / path).as_uri()}" style="position:absolute;{style}">'
def sarry(pose, style): return img(f"assets/mascot/sarry-{pose}.png", style)
def product(name, style): return img(f"assets/products/{name}.png", style)
font = lambda path: (ROOT / "node_modules/@expo-google-fonts" / path).as_uri()
logo = lambda kind: f'<img src="{(ROOT / f"assets/images/sarry-logo-{kind}.png").as_uri()}" style="height:32px">'

css = f"""
@font-face{{font-family:I;src:url({font('inter/400Regular/Inter_400Regular.ttf')})}}
@font-face{{font-family:L;src:url({font('plus-jakarta-sans/600SemiBold/PlusJakartaSans_600SemiBold.ttf')})}}
@font-face{{font-family:T;src:url({font('plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf')})}}
*{{box-sizing:border-box;margin:0}} body{{background:#dedad0;padding:34px;width:1236px;font:15px/21px I;color:#191c1b}}
h2{{font:30px/38px T}} h2+p{{font-size:17px;color:#5e6360;margin-bottom:20px}} .row{{display:flex;gap:44px;margin-bottom:44px}}
.ph{{width:360px;height:800px;border-radius:30px;overflow:hidden;position:relative;background:#f8f5ef;box-shadow:0 14px 34px rgba(60,50,30,.2)}}
.body{{position:absolute;left:20px;right:20px;bottom:14px;display:flex;flex-direction:column}} .sp{{flex:1}}
.nav{{position:absolute;left:20px;right:20px;top:30px;display:flex;align-items:center;justify-content:space-between;gap:14px;font:15px L;z-index:9;height:36px}}
.seg{{flex:1;display:flex;gap:6px}} .seg i{{flex:1;height:6px;border-radius:3px;background:rgba(0,0,0,.14)}} .seg .x{{background:currentColor}}
h1{{font:28px/34px T}} .soft{{color:#5e6360}} .s14{{font-size:14px;line-height:20px;color:#5e6360}}
.field{{background:#fff;border:1.5px solid #cfcbc0;border-radius:14px;padding:15px;color:#6b706d;font-size:16px}}
.btn{{border-radius:16px;min-height:54px;display:flex;align-items:center;justify-content:center;font:17px L}} .g{{background:#1b7f4b;color:#fff}} .t{{color:#434845;min-height:46px;font-size:15px}}
b{{font:18px/23px L;display:block}}
.how{{display:flex;align-items:center;gap:12px;font:15px L;padding:12px 14px;border-radius:14px}} .how span{{flex:1}}
"""
arrow = '<svg width=24 height=24 viewBox="0 0 24 24" style="flex:none"><path d="M11 5l-7 7 7 7M4.500 12H20" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'
go = '<svg width=22 height=22 viewBox="0 0 24 24" style="flex:none"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'
seg = lambda n: '<div class=seg>' + "".join(f'<i class="{"x" if i < n else ""}"></i>' for i in range(3)) + "</div>"
nav = lambda n, color, first="": f'<div class=nav style="color:{color}">{first or arrow}{seg(n)}<span>Skip</span></div>'
phone = lambda inside, style="": f'<div class=ph style="{style}">{inside}</div>'
tick = lambda on: (f'<svg width=26 height=26 viewBox="0 0 26 26" style="flex:none"><circle cx=13 cy=13 r=13 fill="#1b7f4b"/><path d="M7.500 13.500l3.800 3.800 7.200-8" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'
                   if on else '<svg width=26 height=26 viewBox="0 0 26 26" style="flex:none"><circle cx=13 cy=13 r=11.500 fill="#fff" stroke="#8b8f8a" stroke-width="2"/></svg>')
BIR = "Sarry keeps your store's list: stock, sales and utang. It's not a BIR receipt machine."
DATA = "No account and no internet needed. Your store's data stays on this phone, so a lost phone loses the store too: back it up to Google Drive once a week."
SELL, ALL = "Selling, stock and utang. Hides reports, puhunan and tubo.", "Also reports, puhunan, tubo and expenses."

# ---- C: inside the store. Awning, shelf and wooden counter; Sarry behind it.
def awning():
    parts = "".join(f'<path d="M{i*45} 0h45v84a22.500 20 0 0 1-45 0z" fill="{"#1b7f4b" if i % 2 == 0 else "#fffaf0"}"/>' for i in range(8))
    return f'<svg width=360 height=106 style="position:absolute;top:0;left:0;z-index:5;filter:drop-shadow(0 3px 3px rgba(90,60,20,.18))">{parts}</svg>'

def store(height, pose, tall, sarry_left, shelf_top, items, bubble=""):
    counter = f'<div style="position:absolute;left:0;right:0;top:{height-34}px;height:34px;background:#b9783f;z-index:4;border-top:9px solid #d79a5c"></div>'
    board = f'<div style="position:absolute;left:0;right:0;top:{shelf_top}px;height:9px;background:#c98a4d;box-shadow:0 5px 0 #eccf98"></div>'
    goods = "".join(product(n, f"left:{x}px;height:{h}px;top:{shelf_top-h+1}px") for n, x, h in items)
    return (f'<div style="position:absolute;left:0;right:0;top:0;height:{height}px;background:#fbe6b8;overflow:hidden">{board}{goods}'
            f'{sarry(pose, f"height:{tall}px;left:{sarry_left}px;top:{height-34-int(tall*.70)}px;z-index:3")}{counter}{awning()}{bubble}</div>')

pill = lambda n: (f'<div class=nav style="top:26px;color:#125c36"><span style="background:#fff;border-radius:20px;width:40px;height:40px;display:flex;align-items:center;justify-content:center">{arrow}</span>'
                  f'<span style="background:#fff;border-radius:20px;padding:9px 16px">Skip</span></div>')
steps = lambda n: f'<div style="color:#1b7f4b;width:96px;margin:0 auto 14px;display:flex">{seg(n)}</div>'
says = lambda title, text: (f'<div style="position:absolute;right:14px;top:120px;width:186px;background:#fff;border-radius:18px;padding:14px 16px;z-index:6;box-shadow:0 3px 10px rgba(90,60,20,.14)"><div style="font:20px/25px T">{title}</div>'
                            f'<div class=s14 style="margin-top:4px">{text}</div><i style="position:absolute;left:-7px;top:44px;width:16px;height:16px;background:#fff;transform:rotate(45deg);border-radius:3px"></i></div>')
c1 = phone(store(410, "hello", 330, 15, 236, [("chichirya", 14, 82), ("kape", 280, 82)])
    + product("sardinas", "left:18px;top:308px;height:84px;z-index:7") + product("pancit", "right:8px;top:332px;width:80px;z-index:7")
    + f'<div class=nav style="top:26px;color:#125c36"><span style="background:#fff;border-radius:22px;padding:4px 14px;display:flex">{logo("light")}</span><span style="background:#fff;border-radius:20px;padding:9px 16px">Skip</span></div>'
    + f'<div class=body style="top:428px;text-align:center">{steps(1)}<h1>Welcome to Sarry!</h1><p class=soft style="font-size:16px;margin:4px 0 14px">What is your store called?</p><div class=field style="text-align:left">e.g. Nanay Tessie\'s Store</div><p class=s14 style="margin-top:10px">{BIR}</p><div class=sp></div><div class="btn g">Get started</div><div class="btn t">I have a backup file</div></div>')
def tag(on, art, title, text, back):
    return (f'<div style="flex:1;background:#fff;border-radius:18px;border:2.500px solid {"#1b7f4b" if on else "#e6e0d2"};overflow:hidden;position:relative"><div style="height:96px;background:{back};position:relative;overflow:hidden">{art}</div>'
            f'<div style="position:absolute;right:8px;top:8px">{tick(on)}</div><div style="padding:10px 12px 12px"><b>{title}</b><p class=s14 style="margin-top:3px">{text}</p></div></div>')
basket = product("sardinas", "height:74px;left:16px;top:16px;transform:rotate(-5deg)") + product("chichirya", "height:76px;left:64px;top:16px;transform:rotate(6deg)")
chart = f'<div style="position:absolute;left:38px;top:14px">{icon("report", 72)}</div>'
c2 = phone(store(302, "thinking", 232, -26, 0, [], says("What do you need?", "Change it anytime in Settings → Simple mode.")) + pill(2)
    + f'<div class=body style="top:318px">{steps(2)}<div style="display:flex;gap:12px">{tag(1, basket, "Just selling", SELL, "#e3f3ea")}{tag(0, chart, "Everything", ALL, "#fdf0cf")}</div>'
      f'<div style="display:flex;gap:10px;margin-top:14px">{icon("backup", 30)}<p class=s14 style="flex:1">{DATA}</p></div><div class=sp></div><div class="btn g">Continue</div></div>')
def half(art, title, text, back):
    return (f'<div style="flex:1;background:#fff;border-radius:18px;border:1.500px solid #e6e0d2;overflow:hidden"><div style="height:78px;background:{back};position:relative;overflow:hidden">{art}</div><div style="padding:10px 12px 12px"><b style="font-size:16px">{title}</b><p class=s14>{text}</p></div></div>')
corners = lambda s, col="#fff": f'<svg width={s} height={s} viewBox="0 0 100 100" style="position:absolute;left:0;top:0"><path d="M4 26V12a8 8 0 0 1 8-8h14M74 4h14a8 8 0 0 1 8 8v14M96 74v14a8 8 0 0 1-8 8H74M26 96H12a8 8 0 0 1-8-8V74" fill="none" stroke="{col}" stroke-width="6" stroke-linecap="round"/></svg>'
scanpic = lambda s: f'<div style="position:relative;width:{s}px;height:{s}px;flex:none">{product("kape", f"height:{int(s*.8)}px;left:{int(s*.215)}px;top:{int(s*.1)}px")}{corners(s)}<i style="position:absolute;left:8%;right:8%;top:49%;height:3px;border-radius:2px;background:#ff5a4d"></i></div>'
c3 = phone(store(302, "pointing", 232, -26, 0, [], says("Add your first item!", "Start with a best seller.")) + pill(3)
    + f'<div class=body style="top:318px">{steps(3)}<div style="background:#1b7f4b;color:#fff;border-radius:18px;padding:14px;display:flex;align-items:center;gap:16px">{scanpic(88)}<div style="flex:1"><b style="font-size:20px">Scan a barcode</b><p style="font-size:14px;line-height:20px">Point the camera at the item</p></div>{go}</div>'
      f'<div style="display:flex;gap:12px;margin-top:12px">{half(product("pancit", "width:84px;left:36px;top:9px"), "Add an item", "Type its name and price", "#fdf0cf")}{half(product("chichirya", "height:56px;left:10px;top:13px") + product("sardinas", "height:56px;left:59px;top:13px") + product("kape", "height:56px;left:100px;top:13px"), "Pick common items", "Choose from a ready list", "#e3f3ea")}</div>'
      f'<div class=how style="background:#efe9db;margin-top:12px">{icon("sell", 24)}<span>How selling works</span>{go}</div><div class=sp></div><div class="btn t">Do this later</div></div>')

# ---- D: big colour blocks. One strong colour per page, big left text, pictures run off the edge.
d1 = phone(f'<div class=nav style="color:#fff"><span>{logo("dark")}</span><span>Skip</span></div><h1 style="position:absolute;left:20px;top:84px;font-size:38px;line-height:42px;color:#fff;width:300px;z-index:4">Welcome to Sarry!</h1>'
    + '<div style="position:absolute;left:40px;top:186px;width:280px;height:280px;border-radius:50%;background:#c6e7d3"></div>'
    + product("chichirya", "height:128px;left:-22px;top:206px;transform:rotate(-12deg)") + product("sardinas", "height:112px;left:14px;top:330px;transform:rotate(7deg)")
    + product("kape", "height:124px;right:-16px;top:186px;transform:rotate(12deg)") + product("pancit", "width:128px;right:-24px;top:340px;transform:rotate(-9deg)")
    + sarry("hello", "height:352px;left:4px;top:172px;z-index:3")
    + f'<div style="position:absolute;left:0;right:0;top:452px;bottom:0;background:#f8f5ef;border-radius:28px 28px 0 0;z-index:5"></div>'
    + f'<div class=body style="top:474px;z-index:6"><div style="font:21px/27px T;margin-bottom:12px">What is your store called?</div><div class=field>e.g. Nanay Tessie\'s Store</div><p class=s14 style="margin-top:10px">{BIR}</p><div class=sp></div><div class="btn g">Get started</div><div class="btn t">I have a backup file</div></div>', "background:#1b7f4b")
def block(on, back, art, title, text, ring):
    return (f'<div style="height:174px;border-radius:24px;background:{back};position:relative;overflow:hidden;margin-bottom:12px;{"box-shadow:inset 0 0 0 3.500px " + ring if on else ""}">{art}<div style="position:absolute;left:18px;top:16px;bottom:16px;width:168px;display:flex;flex-direction:column">'
            f'<div style="font:22px/28px T">{title}</div><p style="font-size:14px;line-height:20px;margin-top:4px;color:#33403a">{text}</p><div class=sp></div>{tick(on)}</div></div>')
d2 = phone(nav(2, "#125c36") + f'<div class=body style="top:84px"><h1 style="font-size:32px;line-height:38px">What do you need?</h1><p class=soft style="margin:4px 0 16px">Change it anytime in Settings → Simple mode.</p>'
    + block(1, "#c6e7d3", product("chichirya", "height:92px;right:42px;top:12px;transform:rotate(-8deg)") + product("sardinas", "height:104px;right:-16px;top:60px;transform:rotate(8deg)"), "Just selling", SELL, "#1b7f4b")
    + block(0, "#fbdc93", sarry("counting", "height:232px;right:-62px;top:10px"), "Everything", ALL, "")
    + f'<div style="display:flex;gap:10px;margin-top:4px">{icon("backup", 30)}<p class=s14 style="flex:1">{DATA}</p></div><div class=sp></div><div class="btn g">Continue</div></div>')
wide = lambda back, art, title, text: f'<div style="height:92px;border-radius:22px;background:{back};position:relative;overflow:hidden;margin-top:12px;display:flex;align-items:center;padding:0 14px 0 18px"><div style="flex:1"><b style="font-size:19px">{title}</b><p style="font-size:14px;color:#33403a">{text}</p></div>{art}</div>'
d3 = phone(nav(3, "#125c36") + f'<div class=body style="top:84px"><h1 style="font-size:32px;line-height:38px">Add your first item!</h1><p class=soft style="margin:4px 0 16px">Start with a best seller.</p>'
    + f'<div style="height:220px;border-radius:24px;background:#1b7f4b;color:#fff;position:relative;overflow:hidden">{sarry("scanning", "height:300px;right:-78px;top:14px")}<div style="position:absolute;left:18px;top:18px;width:176px"><div style="font:26px/31px T">Scan a barcode</div><p style="font-size:14px;line-height:20px;margin-top:4px">Point the camera at the item</p></div><div style="position:absolute;left:18px;bottom:16px;width:48px;height:48px;border-radius:24px;background:#fff;color:#125c36;display:flex;align-items:center;justify-content:center">{go}</div></div>'
    + wide("#fbdc93", product("pancit", "width:98px;right:-8px;top:16px;transform:rotate(-7deg)"), "Add an item", "Type its name and price")
    + wide("#c6e7d3", product("kape", "height:84px;right:46px;top:14px;transform:rotate(-8deg)") + product("chichirya", "height:88px;right:-12px;top:18px;transform:rotate(8deg)"), "Pick common items", "Choose from a ready list")
    + f'<div class=how style="background:#ebe6da;margin-top:12px">{icon("sell", 24)}<span>How selling works</span>{go}</div><div class=sp></div><div class="btn t">Do this later</div></div>')

page = (f'<!DOCTYPE html><meta charset=utf8><style>{css}</style><h2>C. Inside the store</h2><p>Sarry stands behind her counter, under the awning. Cards are picture tiles.</p><div class=row>{c1}{c2}{c3}</div>'
        f'<h2>D. Big color blocks</h2><p>Bigger words, strong colors, and pictures that run off the edge. No small icon boxes.</p><div class=row>{d1}{d2}{d3}</div>')
html = OUT / "new-look.html"
html.write_text(page, encoding="utf8")
subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", "--window-size=1236,1870",
                "--force-device-scale-factor=2", "--virtual-time-budget=4000", f"--screenshot={OUT / 'new-look.png'}", html.as_uri()], check=True, capture_output=True, timeout=60)
html.unlink()
