"""Turn Mikkei's phone screenshots into clean screens for the website.

The screenshots in sarry_pics/ (git-ignored) are the real app, but they show private things, so
only some are used, and each one is cleaned first:
  - The phone's floating gear button is painted out.
  - Real product photos and packaging become free stock photos (website/images/products/,
    credits in website/screens/CREDITS.md).
  - The store's real name becomes the sample name "Rosa's Store".
  - The phone's status bar (time, Messenger and other app icons, battery) becomes a plain one:
    9:41, full signal, full battery.
Never use the screens with the GCash QR, the camera view (it shows the room and Mikkei's face)
or Essentials (real brand names).

Usage:
  python scripts/make-website-screens.py sarry_pics/pics assets/fonts website/images/products website/screens
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

shots, fonts, photos, out_dir = sys.argv[1:5]

SARRY_GREEN = (27, 127, 75)
INK = (43, 31, 26)
GRAY = (92, 104, 98)
BLUE = (30, 111, 217)

# The gear sits here on every screenshot (720 x 1600). Everything is measured on that size.
GEAR = (578, 205, 700, 320)


def font(name, size, weight):
    f = ImageFont.truetype(os.path.join(fonts, name), size)
    # Variable fonts: set the weight and leave the other settings as they are
    values = []
    for axis in f.get_variation_axes():
        is_weight = axis["name"] in (b"Weight", "Weight")
        values.append(weight if is_weight else axis["default"])
    f.set_variation_by_axes(values)
    return f


def title_font(size, weight=700):
    return font("PlusJakartaSans.ttf", size, weight)


def body_font(size, weight=400):
    return font("Inter.ttf", size, weight)


def rounded_mask(size, box, radius):
    """A smooth-edged rounded rectangle: drawn 4 times bigger, then made small."""
    big = Image.new("L", (size[0] * 4, size[1] * 4), 0)
    ImageDraw.Draw(big).rounded_rectangle([v * 4 for v in box], radius=radius * 4, fill=255)
    return big.resize(size, Image.LANCZOS)


def clear_gear(picture, card=None, radius=0, outline=None, width=4, inside=None, measure=True):
    """Paint out the gear. Each row is rebuilt from the colors just left and right of it.
    card: the box of the bubble or card the gear sits on, so its corner can be drawn back.
    measure=False: the card ends above the gear's bottom, so its box is used as given."""
    pixels = np.asarray(picture).copy()
    x0, y0, x1, y1 = GEAR
    if card is not None and measure:
        # Line the redrawn corner up with the real edges, measured just outside the gear
        whole = pixels.astype(int)
        page = whole[y1 + 3, 712]
        right = 712
        while right > x0 and abs(whole[y1 + 3, right] - page).sum() < 120:
            right -= 1
        top_page = whole[196, x0 - 12]
        top = 197
        while top < y1 and abs(whole[top, x0 - 12] - top_page).sum() < 120:
            top += 1
        card = (card[0], top, right + 1, card[3])
    for y in range(y0, y1):
        right = pixels[y, 712].copy()
        left = pixels[y, x0 - 2].copy()
        pixels[y, x0:x1] = right
        if card is None:
            pixels[y, x0:x1] = left
    fixed = Image.fromarray(pixels, "RGB")
    if card is not None:
        # Rows inside the card take the card's own color, from just left of the gear
        original = np.asarray(picture)
        fill = np.asarray(fixed).copy()
        for y in range(y0, y1):
            fill[y, x0:x1] = inside if inside else original[y, x0 - 2]
        fill_image = Image.fromarray(fill, "RGB")
        mask = rounded_mask(picture.size, card, radius)
        fixed = Image.composite(fill_image, fixed, mask)
        if outline:
            ring = rounded_mask(picture.size, card, radius)
            inner = (card[0] + width, card[1] + width, card[2] - width, card[3] - width)
            hole = rounded_mask(picture.size, inner, max(radius - width, 1))
            ring = Image.fromarray(np.minimum(np.asarray(ring), 255 - np.asarray(hole)))
            fixed.paste(Image.new("RGB", picture.size, outline), (0, 0), ring)
    # Only the gear's patch changes
    picture.paste(fixed.crop(GEAR), GEAR[:2])


def rename_store(picture):
    """The store name under the logo on Home becomes the sample name."""
    box = (24, 186, 200, 218)
    pixels = np.asarray(picture).copy()
    for y in range(box[1], box[3]):
        pixels[y, box[0]:box[2]] = pixels[y, box[2] + 2]
    picture.paste(Image.fromarray(pixels, "RGB").crop(box), box[:2])
    ImageDraw.Draw(picture).text((31, 201), "Rosa's Store", font=body_font(22), fill=(96, 112, 104), anchor="lm")


def put_photo(picture, name, box, radius):
    """A stock photo, cut to fill the box, with rounded corners."""
    photo = Image.open(os.path.join(photos, name + ".webp")).convert("RGB")
    width, height = box[2] - box[0], box[3] - box[1]
    scale = max(width / photo.width, height / photo.height)
    photo = photo.resize((round(photo.width * scale) + 1, round(photo.height * scale) + 1), Image.LANCZOS)
    left, top = (photo.width - width) // 2, (photo.height - height) // 2
    photo = photo.crop((left, top, left + width, top + height))
    picture.paste(photo, box[:2], rounded_mask((width, height), (0, 0, width, height), radius))


def smooth_shape(picture, box, draw_it):
    """Draw something small 4 times bigger first, so its edges stay smooth."""
    width, height = box[2] - box[0], box[3] - box[1]
    big = Image.new("RGBA", (width * 4, height * 4), (0, 0, 0, 0))
    draw_it(ImageDraw.Draw(big), 4)
    small = big.resize((width, height), Image.LANCZOS)
    picture.paste(small, box[:2], small)


def more_button(picture, cx, cy):
    """The white round "..." button on a product photo."""

    def draw_it(draw, s):
        draw.ellipse((2 * s, 2 * s, 46 * s, 46 * s), fill=(255, 255, 255, 240))
        for x in (14, 24, 34):
            draw.ellipse(((x - 3) * s, 21 * s, (x + 3) * s, 27 * s), fill=(70, 70, 70, 255))

    smooth_shape(picture, (cx - 24, cy - 24, cx + 24, cy + 24), draw_it)


def check_badge(picture, cx, cy):
    """The green check on a product that was just sold."""

    def draw_it(draw, s):
        draw.ellipse((2 * s, 2 * s, 54 * s, 54 * s), fill=(255, 255, 255, 255))
        draw.ellipse((6 * s, 6 * s, 50 * s, 50 * s), fill=SARRY_GREEN + (255,))
        draw.line([(18 * s, 28 * s), (25 * s, 36 * s), (38 * s, 21 * s)], fill=(255, 255, 255, 255), width=4 * s, joint="curve")

    smooth_shape(picture, (cx - 28, cy - 28, cx + 28, cy + 28), draw_it)


STATUS_BAR = 70  # rows at the top of the screenshot that hold the status bar


def plain_status_bar(picture):
    """Paint over the real status bar and draw a plain one in its place."""
    pixels = np.asarray(picture).astype(np.float32).copy()
    # Each row is rebuilt as a blend from its left edge color to its right edge color,
    # so screens with a sideways color change still look right
    steps = np.linspace(0, 1, pixels.shape[1])[:, None]
    for y in range(STATUS_BAR):
        left, right = pixels[y, 4], pixels[y, -5]
        pixels[y] = left * (1 - steps) + right * steps
    picture.paste(Image.fromarray(pixels.clip(0, 255).astype(np.uint8), "RGB"))

    # Dark marks on a light screen, white marks on a dark one
    background = pixels[28, 360]
    is_dark = (0.299 * background[0] + 0.587 * background[1] + 0.114 * background[2]) < 140
    color = (255, 255, 255, 255) if is_dark else (28, 36, 32, 255)

    # Drawn 4 times bigger first, so the small shapes stay smooth
    s = 4
    marks = Image.new("RGBA", (720 * s, STATUS_BAR * s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(marks)
    draw.text((40 * s, 29 * s), "9:41", font=title_font(26 * s, 700), fill=color, anchor="lm")
    # Signal: four bars
    for index in range(4):
        height = (6 + index * 4) * s
        left = (566 + index * 8) * s
        draw.rounded_rectangle((left, 37 * s - height, left + 5 * s, 37 * s), radius=s, fill=color)
    # Wi-Fi: a dot and two arcs
    middle_x, base_y = 616 * s, 37 * s
    draw.ellipse((middle_x - 3 * s, base_y - 6 * s, middle_x + 3 * s, base_y), fill=color)
    for radius in (11, 18):
        draw.arc((middle_x - radius * s, base_y - radius * s - 2 * s, middle_x + radius * s, base_y + radius * s - 2 * s), 225, 315, fill=color, width=3 * s)
    # Battery: full
    draw.rounded_rectangle((642 * s, 20 * s, 676 * s, 38 * s), radius=4 * s, outline=color, width=2 * s)
    draw.rounded_rectangle((645 * s, 23 * s, 673 * s, 35 * s), radius=2 * s, fill=color)
    draw.rounded_rectangle((678 * s, 25 * s, 681 * s, 33 * s), radius=s, fill=color)
    marks = marks.resize((720, STATUS_BAR), Image.LANCZOS)
    picture.paste(marks, (0, 0), marks)


def shot(stamp):
    return Image.open(os.path.join(shots, "Screenshot_20261031-" + stamp + ".png")).convert("RGB")


def save(picture, name):
    plain_status_bar(picture)
    path = os.path.join(out_dir, name + ".webp")
    picture.resize((540, 1200), Image.LANCZOS).save(path, quality=84, method=6)
    print(name, os.path.getsize(path) // 1024, "KB")


BUBBLE_RADIUS = 34

# Home, top of the screen
home = shot("112804")
clear_gear(home, (200, 255, 678, 374), BUBBLE_RADIUS, INK, 4, (255, 255, 255))
draw = ImageDraw.Draw(home)
draw.rectangle((485, 276, 640, 316), fill=(255, 255, 255))
draw.text((489, 299), "I counted 1", font=body_font(25), fill=(70, 74, 72), anchor="lm")
rename_store(home)
save(home, "home")

# Home, scrolled to the products: stock photos in place of the real ones
grid = shot("113218")
pixels = np.asarray(grid).copy()
for y in range(204, 309):
    pixels[y, :] = pixels[y, 6]
for y in range(309, 311):
    pixels[y, 560:] = pixels[y, 6]
grid.paste(Image.fromarray(pixels, "RGB"))
rename_store(grid)
columns = [(42, 222), (269, 449), (495, 676)]
rows = [(454, 591), (758, 893)]
products = [["egg", "flour", "crackers"], ["salt", "sugar", "tissue"]]
for row_index, (top, bottom) in enumerate(rows):
    for column_index, (left, right) in enumerate(columns):
        put_photo(grid, products[row_index][column_index], (left, top, right, bottom), 18)
        more_button(grid, right - 30, top + 31)
save(grid, "home-products")

# Scan to sell, just after a sale: no camera in view
sold_item = shot("112731")
clear_gear(sold_item, (32, 226, 685, 319), 46, None, 0, tuple(int(v) for v in np.asarray(sold_item)[240, 450]), measure=False)
track = tuple(int(v) for v in np.asarray(sold_item)[240, 450])
draw = ImageDraw.Draw(sold_item)
draw.rectangle((466, 252, 578, 298), fill=track)
draw.text((472, 275), "Price check", font=title_font(25, 500), fill=(84, 92, 88), anchor="lm")
put_photo(sold_item, "tissue", (300, 501, 420, 621), 18)
check_badge(sold_item, 408, 608)
save(sold_item, "scan-to-sell")

# Sold, with the sukli (the gear is hidden behind the receipt on this one)
save(shot("112755"), "sold")

# Utang list
utang = shot("113545")
clear_gear(utang, (200, 251, 688, 512), BUBBLE_RADIUS, INK, 4, (255, 255, 255))
save(utang, "utang")

# One person's utang
person = shot("113648")
clear_gear(person, (40, 224, 687, 655), 40)
save(person, "utang-person")

# Bayad received
bayad = shot("113641")
clear_gear(bayad, (32, 224, 687, 655), 40)
save(bayad, "bayad")

# Sales report
report = shot("113840")
clear_gear(report, (235, 247, 680, 440), BUBBLE_RADIUS, INK, 4, (255, 255, 255))
save(report, "sales-report")

# Low stock: the Share button is under the gear
low = shot("114749")
clear_gear(low, (505, 224, 686, 306), 22, BLUE, 3, (255, 255, 255), measure=False)
ImageDraw.Draw(low).text((584, 267), "Share", font=title_font(26, 600), fill=BLUE, anchor="lm")
save(low, "low-stock")

# Shopping list: stock photos in place of the real ones
shopping = shot("114814")
clear_gear(shopping, (237, 235, 678, 497), BUBBLE_RADIUS, INK, 4, (255, 255, 255))
put_photo(shopping, "egg", (118, 1013, 198, 1094), 14)
put_photo(shopping, "sugar", (118, 1179, 198, 1260), 14)
save(shopping, "shopping-list")

# Welcome: where you type your store's name
welcome = shot("114855")
clear_gear(welcome)
draw = ImageDraw.Draw(welcome)
draw.rectangle((70, 860, 500, 910), fill=(255, 255, 255))
draw.text((76, 886), "Rosa's Store", font=body_font(30), fill=(40, 46, 43), anchor="lm")
save(welcome, "welcome")
