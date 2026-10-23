# SUPERSEDED (2026-10-23): the logo is now the ChatGPT version in design/logo/
# (see design/logo/README.md). This script makes the earlier DRAWN version
# into design/logo/drawn-v2/ only.
#
# Makes every Sarry logo file (Direction 2, 2026-10-23: a small tilted price
# tag with a ₱ on it + the word "Sarry"). Run it from the project folder:
#   python scripts/make-logo-files.py
#
# It writes:
#   design/logo/   *.svg (vector: edit in Figma, Canva, Inkscape; sharp at any
#                  size) and *.png (pictures) to share or print
#   assets/images/sarry-tag.png   the small tag the app shows (Logo.tsx)
#   assets/images/splash-icon.png the splash screen (white tag + "Sarry" on green)
#
# The app icon is Sarry's face now (design/app-icon/, [[Sarry as the app icon]]).
# Font: Plus Jakarta Sans Bold (the app's title font). The words are TEXT in
# the SVGs; in a design tool you may need "Convert text to outlines" before
# sending a file to someone without the font.

import math
import os

from PIL import Image, ImageDraw, ImageFont

OUT = "design/logo/drawn-v2"
GREEN = "#1b7f4b"
DARK_GREEN = "#0f5c35"
YELLOW = "#f6b93b"
WHITE = "#ffffff"
FONT_FILE = "node_modules/@expo-google-fonts/plus-jakarta-sans/700Bold/PlusJakartaSans_700Bold.ttf"
FONT_CSS = "'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"
TILT = -12  # degrees: the tag leans a little, like it's hanging


def tag_path(x, y, h):
    """The tag's outline as points + where the hole and the ₱ go.
    The tag points LEFT; (x, y) = its top-left corner, h = its height."""
    w = h * 1.45  # the whole tag (point + body)
    point = h * 0.45  # how far the point sticks out
    r = h * 0.22  # rounded right corners
    return {
        "tip": (x, y + h / 2),
        "body_left": x + point,
        "right": x + w,
        "top": y,
        "bottom": y + h,
        "r": r,
        "hole": (x + point * 0.62, y + h / 2),
        "hole_r": h * 0.1,
        "peso": (x + point + (w - point) * 0.46, y + h / 2),
        "peso_size": h * 0.62,
        "string_end": (x + point * 0.62 - h * 0.55, y + h / 2 - h * 0.62),
        "string_w": h * 0.07,
        "center": (x + w / 2, y + h / 2),
    }


def svg_tag(p, tag_color, peso_color, string=True):
    """SVG lines for one tag. The hole is a real hole (fill-rule evenodd)."""
    tx, ty = p["tip"]
    bl, rt, top, bot, r = p["body_left"], p["right"], p["top"], p["bottom"], p["r"]
    hx, hy = p["hole"]
    hr = p["hole_r"]
    d = (
        f"M{tx:.1f},{ty:.1f} L{bl:.1f},{top:.1f} H{rt - r:.1f} "
        f"A{r:.1f},{r:.1f} 0 0 1 {rt:.1f},{top + r:.1f} V{bot - r:.1f} "
        f"A{r:.1f},{r:.1f} 0 0 1 {rt - r:.1f},{bot:.1f} H{bl:.1f} Z "
        # the hole: a circle drawn as two half-circles
        f"M{hx - hr:.1f},{hy:.1f} A{hr:.1f},{hr:.1f} 0 1 0 {hx + hr:.1f},{hy:.1f} "
        f"A{hr:.1f},{hr:.1f} 0 1 0 {hx - hr:.1f},{hy:.1f} Z"
    )
    cx, cy = p["center"]
    px, py = p["peso"]
    lines = [f'  <g id="tag" transform="rotate({TILT} {cx:.1f} {cy:.1f})">']
    if string:
        ex, ey = p["string_end"]
        lines.append(
            f'    <line id="string" x1="{hx:.1f}" y1="{hy:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" '
            f'stroke="{YELLOW}" stroke-width="{p["string_w"]:.1f}" stroke-linecap="round"/>'
        )
    lines.append(f'    <path id="tag-shape" d="{d}" fill="{tag_color}" fill-rule="evenodd"/>')
    lines.append(
        f'    <text id="peso" x="{px:.1f}" y="{py:.1f}" font-family="{FONT_CSS}" font-weight="700" '
        f'font-size="{p["peso_size"]:.1f}" fill="{peso_color}" text-anchor="middle" dominant-baseline="central">₱</text>'
    )
    lines.append("  </g>")
    return lines


def write_svg(name, width, height, lines, background=None):
    path = f"{OUT}/{name}.svg"
    with open(path, "w", encoding="utf-8") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">\n')
        if background is not None:
            f.write(f'  <rect id="background" width="{width}" height="{height}" fill="{background}"/>\n')
        f.write("\n".join(lines) + "\n</svg>\n")
    print("wrote", path)


def png_tag(size, p, tag_color, peso_color, s, string=True):
    """The same tag as a see-through picture (drawn s× bigger, then turned)."""
    layer = Image.new("RGBA", (size[0] * s, size[1] * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    def k(pt):
        return (pt[0] * s, pt[1] * s)

    if string:
        d.line([k(p["hole"]), k(p["string_end"])], fill=YELLOW, width=int(p["string_w"] * s))
        ex, ey = k(p["string_end"])
        w2 = p["string_w"] * s / 2
        d.ellipse([ex - w2, ey - w2, ex + w2, ey + w2], fill=YELLOW)  # a round end
    # The shape goes on a mask first, so the hole can be cut OUT of it
    mask = Image.new("L", layer.size, 0)
    m = ImageDraw.Draw(mask)
    r = p["r"] * s
    m.rounded_rectangle([p["body_left"] * s - r, p["top"] * s, p["right"] * s, p["bottom"] * s], radius=r, fill=255)
    m.polygon([k(p["tip"]), (p["body_left"] * s, p["top"] * s), (p["body_left"] * s, p["bottom"] * s)], fill=255)
    hx, hy = k(p["hole"])
    hr = p["hole_r"] * s
    m.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=0)  # the hole: see-through
    colored = Image.new("RGBA", layer.size, tag_color)
    layer.paste(colored, (0, 0), mask)
    font = ImageFont.truetype(FONT_FILE, int(p["peso_size"] * s))
    d.text(k(p["peso"]), "₱", font=font, fill=peso_color, anchor="mm")
    cx, cy = k(p["center"])
    return layer.rotate(-TILT, resample=Image.BICUBIC, center=(cx, cy))


def write_png(name, width, height, background, layers, folder=OUT):
    s = 4
    image = Image.new("RGBA", (width * s, height * s), background)
    for layer in layers:
        image.alpha_composite(layer(s))
    path = f"{folder}/{name}.png"
    image.resize((width, height), Image.LANCZOS).save(path, optimize=True)
    print("wrote", path)


def text_layer(width, height, x, y, text, size, color, anchor="lm"):
    def paint(s):
        layer = Image.new("RGBA", (width * s, height * s), (0, 0, 0, 0))
        font = ImageFont.truetype(FONT_FILE, int(size * s))
        ImageDraw.Draw(layer).text((x * s, y * s), text, font=font, fill=color, anchor=anchor)
        return layer
    return paint


os.makedirs(OUT, exist_ok=True)
CLEAR = (0, 0, 0, 0)
for old in ["sarry-icon.svg", "sarry-icon.png"]:  # the tag icon is retired (Sarry's face now)
    if os.path.exists(f"{OUT}/{old}"):
        os.remove(f"{OUT}/{old}")

# 1. The tag alone: green (light backgrounds) and white (green / dark backgrounds)
T = tag_path(330, 380, 300)
write_svg("sarry-tag-green", 1024, 1024, svg_tag(T, GREEN, YELLOW))
write_png("sarry-tag-green", 1024, 1024, CLEAR, [lambda s: png_tag((1024, 1024), T, GREEN, YELLOW, s)])
write_svg("sarry-tag-white", 1024, 1024, svg_tag(T, WHITE, GREEN))
write_png("sarry-tag-white", 1024, 1024, CLEAR, [lambda s: png_tag((1024, 1024), T, WHITE, GREEN, s)])

# 2. The wordmark: tag + "Sarry", green and white
H = 420
WT = tag_path(170, 120, 190)
word_x = WT["right"] + 40
word_size = 250
word_w = ImageFont.truetype(FONT_FILE, word_size).getlength("Sarry")
W = int(word_x + word_w + 50)
for name, tag_c, peso_c, word_c in [
    ("sarry-wordmark", GREEN, YELLOW, DARK_GREEN),
    ("sarry-wordmark-white", WHITE, GREEN, WHITE),
]:
    lines = svg_tag(WT, tag_c, peso_c) + [
        f'  <text id="word" x="{word_x:.1f}" y="{H / 2:.1f}" font-family="{FONT_CSS}" font-weight="700" '
        f'font-size="{word_size}" fill="{word_c}" dominant-baseline="central">Sarry</text>'
    ]
    write_svg(name, W, H, lines)
    write_png(name, W, H, CLEAR, [
        lambda s, tc=tag_c, pc=peso_c: png_tag((W, H), WT, tc, pc, s),
        text_layer(W, H, word_x, H / 2, "Sarry", word_size, word_c),
    ])

# 3. For the app: the small green tag next to the word in Logo.tsx
#    (a tight square picture, so it sits nicely next to the text)
AT = tag_path(70, 64, 120)
write_png("sarry-tag", 320, 256, CLEAR, [lambda s: png_tag((320, 256), AT, GREEN, YELLOW, s)], folder=OUT)

# 4. The splash screen: white tag + "Sarry" on the green background (app.json)
ST = tag_path(332, 300, 250)
write_png("splash-icon", 1024, 1024, CLEAR, [
    lambda s: png_tag((1024, 1024), ST, WHITE, GREEN, s),
    text_layer(1024, 1024, 512, 760, "Sarry", 200, WHITE, anchor="mm"),
], folder=OUT)
