# Draws the six still frames of the 3D story video (no movement yet):
#   python design/video/story/stills.py <folder with three.js 0.188 unpacked>
# Get three.js (MIT license, not part of the app) with: npm pack three@0.188.0
# Writes frame-1.png ... frame-6.png and storyboard.png next to this file.
import shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parent.parent
FONTS = Path("D:/Projects/sari-sari-website/website/fonts")
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
ICONS = ["low-stock", "restock", "expired", "qr", "expenses", "backup"]


def shoot(work, n):
    shot = work / f"frame-{n + 1}.png"
    subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", "--no-first-run",
                    f"--user-data-dir={work / f'chrome-{n}'}", "--use-angle=d3d11", "--window-size=1080,1920",
                    "--virtual-time-budget=15000", f"--screenshot={shot}", (work / "scene.html").as_uri() + f"?n={n}"],
                   check=True, capture_output=True, timeout=100)
    shutil.copy(shot, HERE)


def main():
    wanted = [int(a) - 1 for a in sys.argv[2:]] or range(6)
    with tempfile.TemporaryDirectory(prefix="sarry-story-", ignore_cleanup_errors=True) as folder:
        work = Path(folder)
        three = Path(sys.argv[1])
        shutil.copytree(three / "build", work / "three" / "build")
        shutil.copytree(three / "examples/jsm/geometries", work / "three/examples/jsm/geometries")
        shutil.copytree(three / "examples/jsm/environments", work / "three/examples/jsm/environments")
        for f in [HERE / "scene.html", HERE / "scene.js", DESIGN / "stickers/sarry-hello.png",
                  *(DESIGN / "store/screens").glob("*.png"), *FONTS.glob("jakarta-*.woff2")]:
            shutil.copy(f, work)
        subprocess.run(["node", str(HERE / "icons.mjs"), str(work), *ICONS], check=True)
        with ThreadPoolExecutor(3) as pool:
            list(pool.map(lambda n: shoot(work, n), wanted))
    board = Image.new("RGB", (3 * 560 + 20, 2 * 980 + 20), "#2b302d")
    for i in range(6):
        frame = Image.open(HERE / f"frame-{i + 1}.png").convert("RGB").resize((540, 960), Image.LANCZOS)
        board.paste(frame, (20 + i % 3 * 560, 20 + i // 3 * 980))
    board.save(HERE / "storyboard.png")


if __name__ == "__main__":
    main()
