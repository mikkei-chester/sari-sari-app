# Exports the Sarry logo as files you can edit or share, into design/logo/.
# Run it from the project folder:   python scripts/make-logo-files.py
#
#   *.svg = vector (edit in Figma, Canva, Inkscape, Illustrator; sharp at any size)
#   *.png = pictures (high resolution)
#
# Same measurements as scripts/make-icons.py and src/components/Logo.tsx.
# The "S" and "arry" are TEXT in the SVGs (font: Segoe UI Black). In a design
# tool you may need "Convert text to outlines/paths" before sending it on.

import os

from PIL import Image, ImageDraw, ImageFont

OUT = "design/logo"
GREEN = "#1b7f4b"
YELLOW = "#f6b93b"
WHITE = "#ffffff"
FONT_FILE = "C:/Windows/Fonts/seguibl.ttf"
FONT_CSS = "'Segoe UI Black', 'Arial Black', Arial, sans-serif"


def tag_parts(cx, cy, h):
    """All the measurements of a tag centered at (cx, cy), h tall."""
    body_w = h * 0.80
    point_w = h * 0.42
    left = cx - (point_w + body_w) / 2
    return {
        "left": left,
        "top": cy - h / 2,
        "bottom": cy + h / 2,
        "cy": cy,
        "body_left": left + point_w,
        "body_right": left + point_w + body_w,
        "radius": h * 0.16,
        "hole_x": left + point_w * 0.62,
        "hole_r": h * 0.075,
        "string_end": (left + point_w * 0.62 - h * 0.42, cy - h * 0.42),
        "string_w": h * 0.06,
        "s_x": left + point_w + body_w * 0.47,
        "s_size": h * 0.78,
    }


def svg_tag(p, tag, letter, hole, string=True):
    """The tag as SVG shapes (a list of text lines)."""
    r = p["radius"]
    # The body: straight on the left, rounded on the right (A = an arc)
    body = (
        f'M{p["body_left"]:.1f},{p["top"]:.1f} '
        f'H{p["body_right"] - r:.1f} '
        f'A{r:.1f},{r:.1f} 0 0 1 {p["body_right"]:.1f},{p["top"] + r:.1f} '
        f'V{p["bottom"] - r:.1f} '
        f'A{r:.1f},{r:.1f} 0 0 1 {p["body_right"] - r:.1f},{p["bottom"]:.1f} '
        f'H{p["body_left"]:.1f} Z'
    )
    point = (
        f'{p["body_left"]:.1f},{p["top"]:.1f} {p["left"]:.1f},{p["cy"]:.1f} '
        f'{p["body_left"]:.1f},{p["bottom"]:.1f}'
    )
    lines = [
        f'  <path id="tag-body" d="{body}" fill="{tag}"/>',
        f'  <polygon id="tag-point" points="{point}" fill="{tag}"/>',
    ]
    if string:
        ex, ey = p["string_end"]
        lines.append(
            f'  <line id="string" x1="{p["hole_x"]:.1f}" y1="{p["cy"]:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" '
            f'stroke="{YELLOW}" stroke-width="{p["string_w"]:.1f}"/>'
        )
    lines.append(
        f'  <circle id="hole" cx="{p["hole_x"]:.1f}" cy="{p["cy"]:.1f}" r="{p["hole_r"]:.1f}" fill="{hole}"/>'
    )
    lines.append(
        f'  <text id="S" x="{p["s_x"]:.1f}" y="{p["cy"]:.1f}" font-family="{FONT_CSS}" font-weight="900" '
        f'font-size="{p["s_size"]:.1f}" fill="{letter}" text-anchor="middle" dominant-baseline="central">S</text>'
    )
    return lines


def write_svg(name, width, height, lines, background=None):
    path = f"{OUT}/{name}.svg"
    with open(path, "w", encoding="utf-8") as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">\n')
        if background is not None:
            f.write(f'  <rect id="background" width="{width}" height="{height}" fill="{background}"/>\n')
        f.write("\n".join(lines) + "\n</svg>\n")
    print("wrote", path)


def png_tag(draw, p, s, tag, letter, hole, string=True):
    """The same tag drawn into a Pillow image (s = how much bigger we draw)."""
    def k(v):
        return v * s
    draw.rounded_rectangle(
        [k(p["body_left"]), k(p["top"]), k(p["body_right"]), k(p["bottom"])],
        radius=k(p["radius"]), fill=tag, corners=(False, True, True, False),
    )
    draw.polygon(
        [(k(p["body_left"]), k(p["top"])), (k(p["left"]), k(p["cy"])), (k(p["body_left"]), k(p["bottom"]))],
        fill=tag,
    )
    if string:
        ex, ey = p["string_end"]
        draw.line([(k(p["hole_x"]), k(p["cy"])), (k(ex), k(ey))], fill=YELLOW, width=int(k(p["string_w"])))
    hr = p["hole_r"]
    draw.ellipse([k(p["hole_x"] - hr), k(p["cy"] - hr), k(p["hole_x"] + hr), k(p["cy"] + hr)], fill=hole)
    font = ImageFont.truetype(FONT_FILE, int(k(p["s_size"])))
    draw.text((k(p["s_x"]), k(p["cy"])), "S", font=font, fill=letter, anchor="mm")


def write_png(name, width, height, background, paint):
    s = 4  # draw 4× bigger, then shrink = smooth edges
    image = Image.new("RGBA", (width * s, height * s), background)
    paint(ImageDraw.Draw(image), s)
    image.resize((width, height), Image.LANCZOS).save(f"{OUT}/{name}.png")
    print("wrote", f"{OUT}/{name}.png")


os.makedirs(OUT, exist_ok=True)
CLEAR = (0, 0, 0, 0)

# 1. The app icon: white tag on a green square
icon = tag_parts(512, 512, 512)
write_svg("sarry-icon", 1024, 1024, svg_tag(icon, WHITE, GREEN, GREEN), background=GREEN)
write_png("sarry-icon", 1024, 1024, GREEN, lambda d, s: png_tag(d, icon, s, WHITE, GREEN, GREEN))

# 2. Just the tag, green (for white/light backgrounds), see-through around it
tag = tag_parts(512, 512, 600)
write_svg("sarry-tag-green", 1024, 1024, svg_tag(tag, GREEN, WHITE, WHITE))
write_png("sarry-tag-green", 1024, 1024, CLEAR, lambda d, s: png_tag(d, tag, s, GREEN, WHITE, CLEAR))

# 3. Just the tag, white (for green/dark backgrounds)
write_svg("sarry-tag-white", 1024, 1024, svg_tag(tag, WHITE, GREEN, GREEN))
write_png("sarry-tag-white", 1024, 1024, CLEAR, lambda d, s: png_tag(d, tag, s, WHITE, GREEN, CLEAR))

# 4. The full word "Sarry": green tag S + "arry", like the Home header.
# The canvas is made exactly as wide as the word (+ a small margin):
# getlength() measures how many pixels "arry" takes in this font.
H = 480
word_tag = tag_parts(0, 240, 300)
shift = 40 - (word_tag["string_end"][0])  # move everything right so the string starts at x = 40
word_tag = tag_parts(shift, 240, 300)
arry_x = word_tag["body_right"] + 18
arry_width = ImageFont.truetype(FONT_FILE, 300).getlength("arry")
W = int(arry_x + arry_width + 40)
word_lines = svg_tag(word_tag, GREEN, WHITE, WHITE) + [
    f'  <text id="arry" x="{arry_x:.1f}" y="240" font-family="{FONT_CSS}" font-weight="900" '
    f'font-size="300" fill="{GREEN}" dominant-baseline="central">arry</text>'
]
write_svg("sarry-wordmark", W, H, word_lines)


def paint_word(d, s):
    png_tag(d, word_tag, s, GREEN, WHITE, CLEAR)
    font = ImageFont.truetype(FONT_FILE, 300 * s)
    d.text((arry_x * s, 240 * s), "arry", font=font, fill=GREEN, anchor="lm")


write_png("sarry-wordmark", W, H, CLEAR, paint_word)
