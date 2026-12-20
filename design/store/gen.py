# Needs the fonts and screens/*.webp (as .png) from the website folder, side by side with this file.
import io
# Two looks for the Google Play pictures. Each picture is 1080 x 1920; all six
# sit side by side on one wide page, so the background can flow across them.
K = 720 / 540          # how big the screen is drawn inside the phone
#        screen,  small line,   big line,      pop-out crop (x, y, w, h), pen note
P = [
 ("home",         "Your listahan,", "on your phone",   (20,388,500,360), "no more flipping pages"),
 ("scan-to-sell", "Scan it.",       "It's sold.",      (24,760,492,213), "one tap, one sold"),
 ("utang",        "Know who",       "still owes you",  (24,487,492,128), "no more “sino nga ba?”"),
 ("welcome",      "No internet,",   "no account",      None,             "kahit walang signal"),
 ("sold",         "Sukli,",         "counted for you", (58,776,426,136), "no more mental math"),
 ("sales-report", "See today's",    "tubo",            (26,377,492,331), "alam mo ang kita"),
]
FONT = "".join(f"@font-face{{font-family:{n};src:url({f}.woff2){r}}}" for n,f,r in
  [("J","jakarta-latin",""),("J","jakarta-peso",";unicode-range:U+20B1"),("Pen","pen-latin","")])
base = FONT + """*{box-sizing:border-box}body{margin:0;width:6480px;height:1920px;position:relative;overflow:hidden;font-family:J}
.p{position:absolute;top:0;width:1080px;height:1920px}.p h1{position:absolute;left:0;right:0;text-align:center;margin:0;white-space:nowrap}
.s{font-weight:600;font-size:76px;top:110px}.b{font-weight:700;font-size:124px;top:205px;letter-spacing:-2px}
.ph{position:absolute;left:164px;width:752px;padding:16px;border-radius:96px;background:#121512}.ph img{display:block;width:720px;height:1600px;border-radius:80px}
.pop{position:absolute;background-repeat:no-repeat;border-radius:44px}"""

def pop(screen, crop, top, k, rot, extra=""):
    x,y,w,h = crop
    W = w*k; H = h*k
    cy = top + 16 + (y + h/2)*K          # the middle of that card on the phone
    return (f'<div class=pop style="left:{540-W/2:.0f}px;top:{cy-H/2:.0f}px;width:{W:.0f}px;height:{H:.0f}px;'
            f'background-image:url({screen}.png);background-size:{540*k:.0f}px {1200*k:.0f}px;background-position:{-x*k:.0f}px {-y*k:.0f}px;'
            f'transform:rotate({rot}deg);{extra}"></div>')

# A: one green ribbon flowing through all six
a = [f"<meta charset=utf8><style>{base} .s{{color:#d8f0e2}} .b{{color:#fff}} .ph{{box-shadow:0 60px 110px #0007}} .pop{{box-shadow:0 40px 90px #0008}}</style>",
 '<svg width=6480 height=1920 style="position:absolute;left:0;top:0">'
 '<defs><linearGradient id=g x1=0 y1=0 x2=0 y2=1><stop offset=0 stop-color="#1f8c53"/><stop offset=1 stop-color="#0c4a2b"/></linearGradient></defs>'
 '<rect width=6480 height=1920 fill="url(#g)"/>'
 '<path d="M-50 1180 C 700 760, 1250 1620, 2160 1220 S 3600 760, 4320 1240 S 5800 1560, 6530 880" fill="none" stroke="#f2efe7" stroke-opacity=".14" stroke-width="330" stroke-linecap="round"/>'
 '<path d="M-50 1330 C 700 910, 1250 1770, 2160 1370 S 3600 910, 4320 1390 S 5800 1710, 6530 1030" fill="none" stroke="#f6b93b" stroke-width="34"/></svg>']
tilt = [-5, 4, -3, 4, -4, 3]
for i,(screen,small,big,crop,_) in enumerate(P):
    top = 560 if i % 2 == 0 else 500
    a.append(f'<div class=p style="left:{i*1080}px;{"z-index:1"}"><h1 class=s>{small}</h1><h1 class=b>{big}</h1>'
             f'<div class=ph style="top:{top}px;transform:rotate({tilt[i]}deg)"><img src={screen}.png></div>'
             + (pop(screen,crop,top,1.86,-tilt[i]*0.6) if crop else "") + "</div>")

# B: the notebook, like the new website
b = [f"<meta charset=utf8><style>{base} body{{background:#faf7f0}} .s{{color:#2b1f1a}} .b{{color:#1b7f4b}}"
 ".ph{box-shadow:0 30px 60px #2b1f1a40} .pop{box-shadow:0 26px 60px #2b1f1a59;border:8px solid #fff}"
 ".pen{position:absolute;left:0;right:0;text-align:center;font:78px Pen;color:#1e4fa8;top:390px;white-space:nowrap;transform:rotate(-2.5deg)}"
 ".rule{position:absolute;left:0;top:0;width:6480px;height:1920px;background:repeating-linear-gradient(180deg,transparent 0 94px,#cfe0f0 94px 97px)}"
 ".margin{position:absolute;left:0;top:500px;width:6480px;height:6px;background:#e58c86}</style><div class=rule></div><div class=margin></div>"]
for i,(screen,small,big,crop,note) in enumerate(P):
    b.append(f'<div class=p style="left:{i*1080}px"><h1 class=s>{small}</h1><h1 class=b>{big}</h1><div class=pen>{note}</div>'
             f'<div class=ph style="top:560px"><img src={screen}.png></div>'
             + (pop(screen,crop,560,1.72,[-2,2,-2,0,2,-2][i]) if crop else "") + "</div>")
for name,parts in (("a",a),("b",b)):
    io.open(name+".html","w",encoding="utf8").write("".join(parts))
