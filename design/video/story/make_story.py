# Makes Sarry's 3D story video (33.5 s, 1080 x 1920, for Facebook Reels):
#   python design/video/story/make_story.py <folder with three.js>            the video
#   python design/video/story/make_story.py <folder with three.js> stills     storyboard.png only (quick check)
# Get three.js (MIT license, only for this video, not in the app): npm pack three@0.188.0, then unpack it.
# Needs Chrome, Node, Pillow, numpy and imageio-ffmpeg, and the website project next to this one (fonts, two screens).
#
# How it works: a small local server gives Chrome the page (scene.html). film.js draws each frame
# and sends it back as a picture. Then ffmpeg joins the pictures and the sound.
import json, shutil, subprocess, sys, tempfile, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import imageio_ffmpeg
from PIL import Image

import sound

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parent.parent
SITE = Path("D:/Projects/sari-sari-website")
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
ICONS = ["price-check", "restock", "expired", "qr", "expenses", "backup", "cat-loose"]
FPS, LENGTH, HELPERS = 30, 33.5, 3
STILLS = [3.0, 5.4, 6.1, 9.0, 11.45, 13.0, 14.6, 16.0, 21.5, 24.8, 27.2, 33.0]


def app_screen(work, name):
    """The website's own sample screen (made-up store), three times sharper than on the website."""
    page = (SITE / "scripts/render-website-screens/screens.html").as_uri() + f"?screen={name}"
    subprocess.run([CHROME, "--headless", "--hide-scrollbars", "--allow-file-access-from-files", f"--user-data-dir={work / name}",
                    "--force-device-scale-factor=3", "--window-size=360,800", "--virtual-time-budget=6000",
                    f"--screenshot={work / (name + '.png')}", page], check=True, capture_output=True, timeout=60)
    size = Image.open(work / f"{name}.png").size
    assert size == (1080, 2400), f"{name} came out {size}"


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # three browsers ask for many files at once

    def handle_error(self, request, address):  # Chrome closing at the end isn't a problem
        if not isinstance(sys.exception(), ConnectionError):
            super().handle_error(request, address)


class Desk(SimpleHTTPRequestHandler):
    """Gives Chrome the files and collects the finished frames."""
    protocol_version = "HTTP/1.1"  # keeps one connection open instead of a new one per frame
    jobs, frames, problems, finished = [], None, [], threading.Semaphore(0)

    def do_GET(self):
        if not self.path.startswith("/list"):
            return super().do_GET()
        body = json.dumps(Desk.jobs[int(self.path.split("=")[1])]).encode()
        self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)

    def do_POST(self):
        data = self.rfile.read(int(self.headers.get("Content-Length") or 0))
        if self.path.startswith("/frame/"):
            (Desk.frames / f"{int(self.path[7:]):05d}.jpg").write_bytes(data)
        else:
            if self.path == "/error":
                Desk.problems.append(data.decode())
            Desk.finished.release()
        self.send_response(200); self.send_header("Content-Length", "0"); self.end_headers()

    def log_message(self, *_):
        pass


def draw(work, numbers):
    Desk.frames = work / "frames"; Desk.frames.mkdir()
    Desk.jobs = [numbers[i::HELPERS] for i in range(HELPERS)]
    server = Server(("127.0.0.1", 0), partial(Desk, directory=str(work)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browsers = [subprocess.Popen([CHROME, "--headless=new", "--use-angle=d3d11", "--no-first-run", f"--user-data-dir={work / f'chrome-{i}'}",
                                  f"http://127.0.0.1:{server.server_port}/scene.html?n={i}"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                for i in range(HELPERS)]
    try:
        for _ in range(HELPERS):
            assert Desk.finished.acquire(timeout=480), "Chrome took too long"
            assert not Desk.problems, Desk.problems[0]
    finally:
        for b in browsers:
            b.terminate()
        server.shutdown()
    missing = [n for n in numbers if not (Desk.frames / f"{n:05d}.jpg").exists()]
    assert not missing, f"missing frames: {missing[:5]}"


def main():
    three, only_stills = Path(sys.argv[1]), sys.argv[2:] == ["stills"]
    with tempfile.TemporaryDirectory(prefix="sarry-story-", ignore_cleanup_errors=True) as folder:
        work = Path(folder)
        for part in ["build", "examples/jsm/geometries", "examples/jsm/environments"]:
            shutil.copytree(three / part, work / "three" / part)
        for f in [HERE / "scene.html", HERE / "scene.js", HERE / "film.js", DESIGN / "stickers/sarry-hello.png",
                  *(DESIGN / "store/screens").glob("*.png"), *(SITE / "website/fonts").glob("*.woff2")]:
            shutil.copy(f, work)
        subprocess.run(["node", "--no-warnings", str(HERE / "icons.mjs"), str(work), *ICONS], check=True)
        for name in ["low-stock", "shopping-list"]:
            app_screen(work, name)
        numbers = [round(t * FPS) for t in STILLS] if only_stills else list(range(round(LENGTH * FPS)))
        draw(work, numbers)
        if only_stills:
            board = Image.new("RGB", (6 * 380 + 20, 2 * 660 + 20), "#2b302d")
            for i, n in enumerate(numbers):
                board.paste(Image.open(Desk.frames / f"{n:05d}.jpg").resize((360, 640), Image.LANCZOS), (20 + i % 6 * 380, 20 + i // 6 * 660))
            board.save(HERE / "storyboard.png"); print("made storyboard.png"); return
        sound.make(work / "sound.wav", LENGTH)
        out = HERE.parent / "sarry-story.mp4"
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", str(Desk.frames / "%05d.jpg"),
                        "-i", str(work / "sound.wav"), "-vf", "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p",
                        "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-profile:v", "high", "-colorspace", "bt709", "-color_primaries", "bt709",
                        "-color_trc", "bt709", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", "-shortest", str(out)], check=True)
        print("made", out, out.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
