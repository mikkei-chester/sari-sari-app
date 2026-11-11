"""Turn Mikkei's green-screen Sarry video into small transparent animations for the website.

What it does, step by step:
  1. Reads the frames that ffmpeg pulled out of the video (PNG files in a folder).
  2. Removes the bright green background (keeps the darker green apron).
  3. Cuts the video into six moves (wave, thumbs, scan, write, count, celebrate).
  4. Saves each move as an animated WebP, plus a still of its first and last frame.

Usage (frames first, with the ffmpeg from `pip install imageio-ffmpeg`):
  ffmpeg -i assets/sarry-animations/sarry-animation.mp4 <frames-folder>/%03d.png
  python scripts/key-sarry-video.py <frames-folder> website/images/sarry
"""
import os
import sys

import numpy as np
from PIL import Image

frames_dir, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)

# Frame numbers (1 = first frame) where each move starts and ends
MOVES = {
    "wave": (1, 25),
    "thumbs": (29, 40),
    "scan": (33, 52),
    "write": (57, 80),
    "count": (81, 94),
    "celebrate": (97, 124),
}
FPS = 24
STEP = 2  # keep every 2nd frame (12 per second is smooth enough and half the size)
SIZE = 260  # output is SIZE x SIZE pixels


def key_green(frame):
    """Return an RGBA picture where the green screen is see-through."""
    rgb = np.asarray(frame.convert("RGB")).astype(np.float32)
    h, w, _ = rgb.shape
    # Cut off the bottom strip with the "Made with Manus" label
    rgb = rgb[: int(h * 0.95)]
    # The screen's color, taken from the top corners of this frame
    corners = np.concatenate([rgb[:30, :30].reshape(-1, 3), rgb[:30, -30:].reshape(-1, 3)])
    screen = np.median(corners, axis=0)
    distance = np.sqrt(((rgb - screen) ** 2).sum(axis=2))
    # Close to the screen color = see-through, far = solid, in between = soft edge.
    # The window is narrow so the apron pocket (a mid green) stays solid.
    alpha = np.clip((distance - 18) / (40 - 18), 0, 1)
    # "Despill": edges keep a green tint from the screen, so pull green down to the other colors
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    limit = np.maximum(r, b) + 30
    edge = alpha < 0.98
    g = np.where(edge, np.minimum(g, limit), g)
    # The floor shadow is a middle green (between the screen and the apron):
    # make it a soft see-through grey, so it works on any background
    shadow_color = np.array([40, 138, 70], dtype=np.float32)
    is_shadow = np.sqrt(((rgb - shadow_color) ** 2).sum(axis=2)) < 26
    # Only under her shoes: the apron pocket is a similar green, higher up
    rows = np.arange(rgb.shape[0])[:, None]
    is_shadow = is_shadow & (rows > h * 0.89)
    r = np.where(is_shadow, 20, r)
    g = np.where(is_shadow, 32, g)
    b = np.where(is_shadow, 26, b)
    alpha = np.where(is_shadow, 0.22, alpha)
    out = np.dstack([r, g, b, alpha * 255]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


names = sorted(f for f in os.listdir(frames_dir) if f.endswith(".png"))

for move, (first, last) in MOVES.items():
    frames = [key_green(Image.open(os.path.join(frames_dir, names[i - 1]))) for i in range(first, last + 1, STEP)]
    # One crop box that fits Sarry in every frame of this move, made square
    boxes = [f.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox() for f in frames]
    left = min(b[0] for b in boxes)
    top = min(b[1] for b in boxes)
    right = max(b[2] for b in boxes)
    bottom = max(b[3] for b in boxes)
    side = max(right - left, bottom - top) + 16
    cx, cy = (left + right) // 2, (top + bottom) // 2
    square = (cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side)
    small = [f.crop(square).resize((SIZE, SIZE), Image.LANCZOS) for f in frames]

    small[0].save(os.path.join(out_dir, f"{move}-start.webp"), quality=88)
    small[-1].save(os.path.join(out_dir, f"{move}-end.webp"), quality=88)
    small[0].save(
        os.path.join(out_dir, f"{move}.webp"),
        save_all=True,
        append_images=small[1:],
        duration=round(1000 * STEP / FPS),
        loop=1,
        quality=72,
        method=4,
    )
    size_kb = os.path.getsize(os.path.join(out_dir, f"{move}.webp")) // 1024
    print(move, len(small), "frames,", size_kb, "KB,", round(len(small) * 1000 * STEP / FPS), "ms")
