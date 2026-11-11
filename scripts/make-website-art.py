"""Turn Mikkei's Manus drawings into small pictures for the website.

Since palette A (2026-11-02) the website draws its shelf jars, sky, clouds and flags in code,
so only one Manus picture is still used: the tricycle. The originals are in
assets/imgs/sarry-cartoon-assets/ (the products with real brands there must not be published).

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


OLDER = "sarry-cartoon-assets/"

# ---------- Tricycle ----------

# The tricycle's body only: Manus's wheel is drawn at an angle, so it would wobble when it spins.
# images/art/wheel.svg (drawn by hand, perfectly round) takes its place.
body = load(OLDER + "street/tricycle-body.png").crop((110, 40, 1075, 700))
save(body.resize((320, round(body.height * 320 / body.width)), Image.LANCZOS), "tricycle-body")
