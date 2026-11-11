"""Turn Mikkei's SVGator Sarry moves into small animations for the website.

The SVGator exports have PNG frames per move (png-frames/<move>/<move>_00.png ...), already
see-through, but their ready-made WebP files are too heavy for phones (280-570 KB each).
The frames can be read from the zip or from an unpacked folder.

What it does, step by step:
  1. Reads each move's frames (every move found in png-frames/).
  2. Drops the frames at the end where nothing moves any more.
  3. Keeps every 2nd frame (12 per second is smooth enough and half the size).
  4. Saves the move as an animated WebP, plus a still of its first and last frame.
  5. Prints the length in ms, which goes in data-ms in index.html and moveLengths in site.js.

Usage:
  python scripts/make-sarry-moves.py assets/sarry-animations/sarry-svgator.zip website/images/sarry
  python scripts/make-sarry-moves.py assets/sarry-animations/sarry-batch2 website/images/sarry
"""
import io
import os
import sys
import zipfile

from PIL import Image, ImageChops

source, out_dir = sys.argv[1], sys.argv[2]
os.makedirs(out_dir, exist_ok=True)
FPS = 24
STEP = 2
SIZE = 320  # output is SIZE x SIZE pixels: sharp at Sarry's biggest size on the page

# Every frame's name, grouped by move, from the zip or the folder
frame_files = {}
if source.endswith(".zip"):
    archive = zipfile.ZipFile(source)
    names = archive.namelist()
else:
    archive = None
    names = []
    for folder, _, files in os.walk(os.path.join(source, "png-frames")):
        for name in files:
            names.append(os.path.relpath(os.path.join(folder, name), source).replace("\\", "/"))
for name in sorted(names):
    parts = name.split("/")
    if len(parts) == 3 and parts[0] == "png-frames" and parts[2].endswith(".png"):
        frame_files.setdefault(parts[1], []).append(name)


def read_frame(name):
    if archive:
        return Image.open(io.BytesIO(archive.read(name))).convert("RGBA")
    return Image.open(os.path.join(source, name)).convert("RGBA")


for move, files in frame_files.items():
    frames = [read_frame(name) for name in files]

    # Drop the end of the move where the picture no longer changes
    last = len(frames) - 1
    while last > 0 and ImageChops.difference(frames[last], frames[last - 1]).getbbox() is None:
        last -= 1
    kept = frames[: last + 1][::STEP]
    # Always end on the true last frame, so the end still matches the move
    if kept[-1] is not frames[last]:
        kept.append(frames[last])

    small = [frame.resize((SIZE, SIZE), Image.LANCZOS) for frame in kept]
    small[0].save(os.path.join(out_dir, f"{move}-start.webp"), quality=86)
    small[-1].save(os.path.join(out_dir, f"{move}-end.webp"), quality=86)
    frame_ms = round(1000 * STEP / FPS)
    small[0].save(
        os.path.join(out_dir, f"{move}.webp"),
        save_all=True,
        append_images=small[1:],
        duration=frame_ms,
        loop=1,
        quality=70,
        method=6,
    )
    size_kb = os.path.getsize(os.path.join(out_dir, f"{move}.webp")) // 1024
    print(move, len(small), "frames,", size_kb, "KB,", len(small) * frame_ms, "ms")
