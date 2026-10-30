"""Turn Mikkei's Manus drawings into small pictures for the website.

The originals in assets/imgs/ are big PNGs. Sarry is the only character on the website, so the
products, coin and star come from the clean set in sarry-new-items, drawn with generic labels
and no faces. The older set, sarry-cartoon-assets, still gives the candy jar, the eggs, the sky,
the flags, the sachets and the tricycle. (It also has products with real brands,
which are not used and must not be published.)

What it does, step by step:
  1. Products: lines each product up on the same canvas, and saves it small.
  2. Stickers, sky, flags and sachets: trims the empty space and saves them small.
  3. Tricycle: cuts out its body.

Usage:
  python scripts/make-website-art.py assets/imgs website/images/art
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

source, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)

INK = (43, 31, 26, 255)  # Sarry's outline color


def load(path):
    """Open a picture. Paths start with its folder: the clean set or the older one."""
    picture = Image.open(os.path.join(source, path)).convert("RGBA")
    # Clear the faint specks far from the drawing, so trimming finds the real edges
    pixels = np.asarray(picture).copy()
    pixels[pixels[..., 3] < 12] = 0
    return Image.fromarray(pixels, "RGBA")


def save(picture, name, quality=82):
    picture.save(os.path.join(out_dir, name + ".webp"), quality=quality, method=6)
    print(name, picture.size, os.path.getsize(os.path.join(out_dir, name + ".webp")) // 1024, "KB")


def trim(picture):
    return picture.crop(picture.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox())


def fit(picture, width, height, bottom=False):
    """Scale to fit a box without changing its shape; centered, or standing on the bottom."""
    picture = trim(picture)
    scale = min(width / picture.width, height / picture.height)
    picture = picture.resize((round(picture.width * scale), round(picture.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    x = (width - picture.width) // 2
    y = height - picture.height if bottom else (height - picture.height) // 2
    canvas.paste(picture, (x, y))
    return canvas


# ---------- 1. Products ----------

CLEAN = "sarry-new-items/"
OLDER = "sarry-cartoon-assets/"

products = {
    "product-sardinas": CLEAN + "product-sardinas.png",
    "product-sabon": CLEAN + "product-sabon.png",
    "product-kendi": OLDER + "products/product-candy-jar.png",
    "product-toyo": CLEAN + "product-toyo.png",
    "product-pancit": CLEAN + "product-pancit.png",
    "product-kape": CLEAN + "product-kape.png",
    "product-itlog": OLDER + "products/product-eggs.png",
    "product-chichirya": CLEAN + "product-chichirya.png",
}
for name, path in products.items():
    save(fit(load(path), 400, 480, bottom=True), name)

# ---------- 2. Stickers, sky, flags, sachets ----------

save(fit(load(CLEAN + "sticker-coin.png"), 200, 200), "sticker-coin")
for name, size in [("sticker-egg", 180), ("sticker-sachet", 240), ("sticker-sparkle", 140)]:
    save(fit(load(OLDER + "stickers/" + name + ".png"), size, size), name)

# The rays turn around the sun, so their picture must be centered on the ring exactly
rays = load(OLDER + "sky/sun-rays.png")
box = rays.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
middle_x, middle_y = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
half = max(box[2] - box[0], box[3] - box[1]) / 2 + 3
square = (round(middle_x - half), round(middle_y - half), round(middle_x + half), round(middle_y + half))
save(rays.crop(square).resize((320, 320), Image.LANCZOS), "sun-rays")
save(fit(load(OLDER + "sky/sun-face.png"), 240, 240), "sun-face")
save(fit(load(OLDER + "sky/moon.png"), 240, 240), "moon")
save(fit(load(OLDER + "sky/cloud-plain.png"), 320, 180), "cloud-plain")
save(fit(load(CLEAN + "star.png"), 72, 72), "star")

# The strip came back squeezed to fit its canvas. This number stretches it back to its natural shape.
FLAGS_TALLER = 1.7

# One flag strip that repeats sideways: cut exactly at the ends of the string
flags = trim(load(OLDER + "store/banderitas-strip.png"))
flags = flags.resize((flags.width, round(flags.height * FLAGS_TALLER)), Image.LANCZOS)
flags = flags.filter(ImageFilter.UnsharpMask(radius=2, percent=70, threshold=2))
flags = flags.resize((round(flags.width * 112 / flags.height), 112), Image.LANCZOS)
save(flags, "banderitas", quality=88)

# Hanging sachet strips, the way sari-sari stores show them: three groups of the same product,
# joined side by side, hanging from one string. Each label gets a small picture, so they read
# as coffee, milk and shampoo.
def draw_cup(draw):
    draw.rounded_rectangle((50, 90, 160, 190), radius=22, fill=(255, 255, 255, 255), outline=INK, width=14)
    draw.arc((140, 105, 205, 165), -90, 90, fill=INK, width=14)
    draw.rectangle((66, 106, 144, 128), fill=(122, 74, 40, 255))
    for x in (78, 124):
        draw.arc((x - 12, 30, x + 12, 80), 100, 260, fill=INK, width=10)


def draw_milk_can(draw):
    draw.rounded_rectangle((62, 50, 178, 200), radius=14, fill=(255, 255, 255, 255), outline=INK, width=14)
    draw.rectangle((70, 95, 170, 160), fill=(30, 111, 217, 255))
    draw.line((62, 80, 178, 80), fill=INK, width=10)


def draw_bottle(draw):
    draw.rounded_rectangle((98, 28, 142, 70), radius=8, fill=(229, 83, 75, 255), outline=INK, width=12)
    draw.rounded_rectangle((62, 66, 178, 208), radius=30, fill=(255, 255, 255, 255), outline=INK, width=14)
    draw.ellipse((96, 110, 144, 170), fill=(30, 111, 217, 255))


def label_picture(draw_picture, size):
    # Drawn big, then made small, so the edges stay smooth
    big = Image.new("RGBA", (240, 240), (0, 0, 0, 0))
    draw_picture(ImageDraw.Draw(big))
    return big.resize((size, size), Image.LANCZOS)


SACHET_WIDTH = 78
SACHET_HEIGHT = 172
PER_GROUP = 3
GROUP_GAP = 36
GROUP_WIDTH = SACHET_WIDTH * PER_GROUP - (PER_GROUP - 1) * 2  # neighbors share an outline
groups = [("red", draw_cup), ("yellow", draw_milk_can), ("blue", draw_bottle)]
tile = Image.new("RGBA", ((GROUP_WIDTH + GROUP_GAP) * len(groups), SACHET_HEIGHT + 4), (0, 0, 0, 0))
ImageDraw.Draw(tile).line((0, 4, tile.width, 4), fill=INK, width=6)
for group_index, (color, draw_picture) in enumerate(groups):
    sachet = trim(load(OLDER + "store/sachet-" + color + ".png")).resize((SACHET_WIDTH, SACHET_HEIGHT), Image.LANCZOS)
    # A bigger label over the blank one, with the picture on it
    middle_x, middle_y = SACHET_WIDTH // 2, SACHET_HEIGHT // 2 + 4
    ImageDraw.Draw(sachet).ellipse(
        (middle_x - 30, middle_y - 34, middle_x + 30, middle_y + 34), fill=(255, 248, 220, 255), outline=INK, width=3
    )
    picture = label_picture(draw_picture, 46)
    sachet.alpha_composite(picture, (middle_x - 23, middle_y - 23))
    start = group_index * (GROUP_WIDTH + GROUP_GAP) + GROUP_GAP // 2
    for number in range(PER_GROUP):
        tile.alpha_composite(sachet, (start + number * (SACHET_WIDTH - 2), 4))
print("sachet tile", tile.size)
save(tile, "sachets", quality=90)

# ---------- 3. Tricycle ----------

# The tricycle's body only: Manus's wheel is drawn at an angle, so it would wobble when it spins.
# images/art/wheel.svg (drawn by hand, perfectly round) takes its place.
body = load(OLDER + "street/tricycle-body.png").crop((110, 40, 1075, 700))
save(body.resize((320, round(body.height * 320 / body.width)), Image.LANCZOS), "tricycle-body")
