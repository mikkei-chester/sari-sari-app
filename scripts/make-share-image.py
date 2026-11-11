"""Draw the website's share preview (deep green, like the hero; palette A): the picture Messenger / Facebook show when someone
shares the Sarry link. 1200 x 630 px, made only from Sarry's own pieces.

Usage: python scripts/make-share-image.py <folder with PlusJakartaSans.ttf and Inter.ttf>
(both fonts are free, from github.com/google/fonts, Open Font License)
Writes website/images/share.jpg
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

fonts = sys.argv[1]
site = os.path.join(os.path.dirname(__file__), "..", "website")
W, H = 1200, 630

GREEN = (15, 77, 46)  # deep green, like the hero
TEXT = (238, 243, 240)
SOFT = (255, 255, 255)
WORD = (242, 179, 61)
YELLOW = (242, 179, 61)


def font(name, size, weight):
    f = ImageFont.truetype(os.path.join(fonts, name), size)
    f.set_variation_by_name(weight)
    return f


# Background: flat deep green, like the hero (no glow, no lines)
card = Image.new("RGB", (W, H), GREEN)
draw = ImageDraw.Draw(card)

# The scalloped edge along the bottom, in the green mist of the next section
mint = (234, 243, 236)
for x in range(-18, W + 36, 36):
    draw.ellipse((x, H - 18, x + 36, H + 18), fill=mint)

# Logo
logo = Image.open(os.path.join(site, "icons/logo/sarry-logo-white.png")).convert("RGBA")
logo = logo.resize((150, round(150 * logo.height / logo.width)), Image.LANCZOS)
card.paste(logo, (64, 56), logo)

# Headline, three lines like the hero
title = font("PlusJakartaSans.ttf", 74, b"SemiBold")
draw.text((64, 178), "Your sari-sari", font=title, fill=TEXT)
draw.text((64, 258), "store, ", font=title, fill=TEXT)
word_x = 64 + draw.textlength("store, ", font=title)
draw.text((word_x, 258), "counted", font=title, fill=WORD)
word_w = draw.textlength("counted", font=title)
draw.line([(word_x, 338), (word_x + word_w, 338)], fill=WORD, width=6)
draw.text((64, 348), "for you.", font=title, fill=TEXT)

# One line about the app, and the "Android" pill
body = font("Inter.ttf", 26, b"Regular")
draw.text((64, 452), "Sell in one tap, keep your utang list, see what's low.", font=body, fill=SOFT)
pill_font = font("PlusJakartaSans.ttf", 24, b"Bold")
label = "Android app  ·  works offline"
box = draw.textbbox((0, 0), label, font=pill_font)
pw, ph = box[2] - box[0] + 44, 50
draw.rounded_rectangle((64, 530, 64 + pw, 530 + ph), radius=25, fill=YELLOW)
draw.text((64 + 22, 530 + 11), label, font=pill_font, fill=(28, 36, 32))

# The real Home screen in a phone, nearly straight
shot = Image.open(os.path.join(site, "screens/home.webp")).convert("RGB")
pw_, ph_ = 250, round(250 * shot.height / shot.width)
shot = shot.resize((pw_, ph_), Image.LANCZOS)
pad = 12
phone = Image.new("RGBA", (pw_ + pad * 2, ph_ + pad * 2), (0, 0, 0, 0))
pd = ImageDraw.Draw(phone)
pd.rounded_rectangle((0, 0, phone.width - 1, phone.height - 1), radius=44, fill=(13, 18, 16, 255), outline=(44, 58, 51, 255), width=2)
mask = Image.new("L", shot.size, 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, pw_ - 1, ph_ - 1), radius=34, fill=255)
phone.paste(shot, (pad, pad), mask)
phone = phone.rotate(3, expand=True, resample=Image.BICUBIC)
shadow = Image.new("RGBA", phone.size, (0, 0, 0, 0))
shadow.paste((0, 0, 0, 110), (0, 0), phone.getchannel("A"))
shadow = shadow.filter(ImageFilter.GaussianBlur(24))
card.paste(shadow, (842, 92), shadow)
card.paste(phone, (826, 64), phone)

# Sarry waving, from Mikkei's video (the end still of the wave)
sarry = Image.open(os.path.join(site, "images/sarry/hello-end.webp")).convert("RGBA")
sarry = sarry.resize((230, 230), Image.LANCZOS)
card.paste(sarry, (650, 390), sarry)

out = os.path.join(site, "images/share.jpg")
card.save(out, quality=86, optimize=True)
print(out, os.path.getsize(out) // 1024, "KB")
