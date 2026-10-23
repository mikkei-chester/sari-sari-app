# Cuts a Manus/ChatGPT pose sheet (poses in a grid on WHITE) into separate
# 512 x 512 transparent PNGs for assets/mascot/, ~20 KB each like the others.
# Usage (from the project folder):
#   python design/scripts/cut-pose-sheet.py <sheet.png> <columns> <rows> <name1> <name2> ...
#   e.g. python design/scripts/cut-pose-sheet.py design/mascot/sarry-poses-2-sheet.png 3 2 investigating searching counting pointing worried busy
# Names go left to right, top to bottom. Saves assets/mascot/sarry-<name>.png
# and design/mascot/poses-check.png (all of them on a dark background, to spot
# leftover white edges). Then add each pose to src/components/Mascot.tsx.
import sys
from PIL import Image, ImageDraw, ImageFilter

SRC = sys.argv[1]
COLS, ROWS = int(sys.argv[2]), int(sys.argv[3])
NAMES = sys.argv[4:]
OUT = "assets/mascot/"
PREVIEW = "design/mascot/poses-check.png"
KEY = (255, 0, 255)

sheet = Image.open(SRC).convert("RGB")
cell_w, cell_h = sheet.width // COLS, sheet.height // ROWS
check = Image.new("RGB", (len(NAMES) * 256, 256), (40, 60, 50))

for n, name in enumerate(NAMES):
    col, row = n % COLS, n // COLS
    cell = sheet.crop((col * cell_w, row * cell_h, (col + 1) * cell_w, (row + 1) * cell_h))
    # Flood the white background from every border pixel (stops at the drawing)
    keyed = cell.copy()
    w, h = keyed.size
    seeds = [(x, 0) for x in range(0, w, 8)] + [(x, h - 1) for x in range(0, w, 8)]
    seeds += [(0, y) for y in range(0, h, 8)] + [(w - 1, y) for y in range(0, h, 8)]
    for s in seeds:
        if keyed.getpixel(s) != KEY and min(keyed.getpixel(s)) >= 248:
            ImageDraw.floodfill(keyed, s, KEY, thresh=12)
    mask = Image.new("L", (w, h), 0)
    mp, kp = mask.load(), keyed.load()
    for y in range(h):
        for x in range(w):
            if kp[x, y] != KEY:
                mp[x, y] = 255
    # Soften the edge a little (no white fringe, no jaggies)
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    rgba = cell.convert("RGBA")
    rgba.putalpha(mask)
    box = mask.point(lambda v: 255 if v > 20 else 0).getbbox()
    fig = rgba.crop(box)
    # Into a 512 square like the other poses: figure 92% of the height, centered
    scale = min(470 / fig.height, 470 / fig.width)
    fig = fig.resize((round(fig.width * scale), round(fig.height * scale)), Image.LANCZOS)
    out = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    out.paste(fig, ((512 - fig.width) // 2, (512 - fig.height) // 2), fig)
    # 128 colors: as small as the other poses, no visible difference
    out.quantize(colors=128, method=Image.FASTOCTREE, dither=Image.NONE).save(OUT + f"sarry-{name}.png", optimize=True)
    small = out.resize((256, 256), Image.LANCZOS)
    check.paste(small, (n * 256, 0), small)
    print(name, box, fig.size)

check.save(PREVIEW)
