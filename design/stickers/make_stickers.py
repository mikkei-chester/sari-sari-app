# Sarry stickers: every pose in assets/mascot with a white die-cut border.
#   python design/stickers/make_stickers.py
# Writes design/stickers/sarry-<pose>.png (transparent, 640 x 640).
from pathlib import Path
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
POSES = HERE.parent.parent / "assets" / "mascot"
BORDER = 22  # white border width in pixels

for src in sorted(POSES.glob("sarry-*.png")):
    pose = Image.open(src).convert("RGBA")
    pad = BORDER * 3
    canvas = Image.new("RGBA", (pose.width + pad * 2, pose.height + pad * 2), (0, 0, 0, 0))
    canvas.alpha_composite(pose, (pad, pad))
    alpha = canvas.getchannel("A").point(lambda a: 255 if a > 40 else 0)
    # Grow the shape outwards = the border, then smooth its edge a little
    grown = alpha.filter(ImageFilter.MaxFilter(BORDER * 2 + 1)).filter(ImageFilter.GaussianBlur(2))
    grown = grown.point(lambda a: 255 if a > 128 else 0).filter(ImageFilter.GaussianBlur(1))
    sticker = Image.new("RGBA", canvas.size, (255, 255, 255, 0))
    sticker.putalpha(grown)
    sticker.alpha_composite(canvas)
    sticker = sticker.crop(sticker.getbbox())
    sticker.thumbnail((640, 640), Image.LANCZOS)
    sticker.save(HERE / src.name)
    print(src.name, sticker.size)
