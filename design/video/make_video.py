# Renders Sarry's promo video "Counter rush" (20 s, 1080 x 1920, for Facebook Reels):
#   python design/video/make_video.py
# Writes design/video/sarry-counter-rush.mp4. Needs Pillow, numpy, imageio-ffmpeg and Chrome.
#
# How it works: Chrome draws every piece (a word, a phone, a card, Sarry) once, as a
# transparent picture. Then Python moves those pictures a little for each of the 600 frames.
# The phone screens and cards are real Sarry screenshots of the made-up "Rosa's Store".
# The music is made by this file (see music()), so there are no rights to clear.
import shutil, subprocess, sys, tempfile, wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
DESIGN = HERE.parent
SITE = Path("D:/Projects/sari-sari-website/website")  # the fonts live here
CHROME = "C:/Program Files/Google/Chrome/Application/chrome.exe"
OUT = HERE / "sarry-counter-rush.mp4"

W, H, FPS = 1080, 1920, 30
LENGTH = 20.0
CANVAS_H = 2600  # pieces are drawn on a taller page so the whole phone fits

GREEN, DEEP, INK, PAPER, YELLOW = "#1f8c53", "#0c4a2b", "#17201b", "#f7f4ec", "#f6b93b"

CSS = """@font-face{font-family:J;src:url(jakarta-latin.woff2)}
@font-face{font-family:J;src:url(jakarta-peso.woff2);unicode-range:U+20B1}
*{box-sizing:border-box}body{margin:0;width:1080px;height:2600px;position:relative;overflow:hidden;font-family:J}
.t{position:absolute;left:0;right:0;text-align:center;line-height:1.08;white-space:nowrap}
.t span{display:inline-block}
.ph{position:absolute;left:164px;width:752px;padding:16px;border-radius:96px;background:#121512;box-shadow:0 50px 90px #0005;transform-origin:top center}
.screen{position:relative;width:720px;height:1600px;border-radius:80px;overflow:hidden}
.screen img{display:block;width:720px;height:1600px}.bar{position:absolute;left:0;top:0}
.card{position:absolute;background-repeat:no-repeat;box-shadow:0 40px 80px #0006}
img.a{position:absolute;filter:drop-shadow(0 16px 24px #0004)}"""


# ---------------------------------------------------------------- the pieces (HTML)

def text(words, top, size, color, weight=700, spacing=0):
    return (f'<div class=t style="top:{top}px;font-size:{size}px;color:{color};font-weight:{weight};'
            f'letter-spacing:{spacing}px"><span>{words}</span></div>')


def phone(screen, top, scale=0.95, tilt=0):
    color = "#ffffff" if screen == "sold" else INK
    status = (f'<svg class=bar width=720 height=66 viewBox="0 0 720 66" fill="{color}">'
              '<text x=44 y=44 font-family="J" font-weight=600 font-size=28>9:41</text>'
              '<circle cx=360 cy=34 r=15 fill="#121512"/><path d="M574 29q17-15 34 0l-17 18z"/>'
              '<path d="M620 46h28V20z"/><rect x=662 y=23 width=16 height=24 rx=3 />'
              '<rect x=666 y=19 width=8 height=5 rx=1 /></svg>')
    return (f'<div class=ph style="top:{top}px;transform:scale({scale}) rotate({tilt}deg)">'
            f'<div class=screen><img src={screen}.png>{status}</div></div>')


def card(screen, crop, top, width, tilt=0, radius=44):
    """A piece cut out of a real screenshot (crop is measured on a 540-wide screen)."""
    x, y, w, h = crop
    k = width / w
    return (f'<div class=card style="left:{(W - width) / 2:.0f}px;top:{top}px;width:{width}px;height:{h * k:.0f}px;'
            f'background-image:url({screen}.png);background-size:{540 * k:.0f}px {1200 * k:.0f}px;'
            f'background-position:{-x * k:.1f}px {-y * k:.1f}px;transform:rotate({tilt}deg);border-radius:{radius}px"></div>')


def sticker(name, left, top, height, tilt=0):
    return f'<img class=a src={name}.png style="left:{left}px;top:{top}px;height:{height}px;transform:rotate({tilt}deg)">'


SCAN = (24, 759, 492, 213)
SUKLI = (57, 776, 426, 135)
UTANG = (22, 178, 496, 172)
UTANG_ROW = (21, 511, 498, 121)
TUBO = (22, 420, 496, 315)
MONEY = (23, 364, 494, 348)


def waves(line):
    """The soft band and the yellow ribbon from the Facebook posts."""
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">'
            '<path d="M-50 1500 C 300 1280, 700 1760, 1130 1420" fill="none" stroke="#f2efe7" stroke-opacity=".12" stroke-width="360" stroke-linecap="round"/>'
            f'<path d="M-50 1660 C 300 1440, 700 1920, 1130 1580" fill="none" stroke="{line}" stroke-width="34" stroke-linecap="round"/></svg>')


def scenes():
    """Each scene: start second, background, and its pieces as (html, effect, delay).

    Effects: "slam" lands from a bit bigger, "rise" slides up, "pop" grows in,
    "stay" is there from the first frame. "rise" and "stay" pieces also drift slowly.
    """
    head = lambda words, color=("#fff"), size=250: text(words, 250, size, color, 700, -8)
    sub = lambda words, color, size=58: text(words, 560, size, color, 600)
    return [
        (0.0, (GREEN, DEEP), [
            (waves(YELLOW), "stay-still", 0),
            (text("Busy", 600, 210, "#fff", 700, -7), "hook", 0),
            (text("tindahan?", 830, 190, "#fff", 700, -7), "hook", 0),
            (sticker("sarry-busy", 370, 1150, 640), "rise", 0.5),
        ]),
        (2.0, (GREEN, DEEP), [
            (head("SCAN."), "slam", 0.05),
            (sub("Scan it, it's sold", "#d8f0e2"), "rise-still", 0.3),
            (phone("scan-to-sell", 690, 0.95, -4), "rise", 0.1),
            (card("scan-to-sell", SCAN, 1050, 1000, 2), "pop", 1.0),
        ]),
        (5.0, (PAPER, PAPER), [
            (head("SUKLI.", DEEP, 240), "slam", 0.05),
            (sub("Gave ₱50 for ₱49? Counted.", GREEN), "rise-still", 0.3),
            (phone("sold", 690, 0.95, 4), "rise", 0.1),
            (card("sold", SUKLI, 1130, 960, -2), "pop", 1.0),
        ]),
        (8.0, ("#8b4fd0", "#6b34b0"), [
            (head("UTANG.", "#fff", 230), "slam", 0.05),
            (sub("Who owes, and how much", "#efe2fb", 54), "rise-still", 0.3),
            (card("utang", UTANG, 730, 980, -3, 68), "pop", 0.15),
            (card("utang", UTANG_ROW, 1150, 940, 2), "pop", 0.6),
            (sticker("sarry-listahan", 380, 1430, 470), "rise", 1.1),
        ]),
        (11.0, (DEEP, "#06301b"), [
            (head("TUBO."), "slam", 0.05),
            (sub("What you earned today", "#d8f0e2"), "rise-still", 0.3),
            (phone("sales-report", 690, 0.95, -3), "rise", 0.1),
            (card("sales-report", TUBO, 996, 1000, 2, 66), "pop", 1.0),
        ]),
        (14.0, (GREEN, DEEP), [
            (head("OFFLINE.", "#fff", 215), "slam", 0.05),
            (sub("Works without internet. No account.", "#d8f0e2", 50), "rise-still", 0.3),
            (phone("home", 690, 0.95, 3), "rise", 0.1),
            (card("home", MONEY, 1000, 900, -2, 60), "pop", 1.0),
        ]),
        (17.0, (YELLOW, YELLOW), [
            (text("Sarry", 430, 280, DEEP, 700, -9), "slam", 0.05),
            (text("Sell. Sukli. Utang. Tubo.", 810, 68, INK, 700), "rise-still", 0.4),
            (text("Free to try, for Android", 940, 56, DEEP, 600), "rise-still", 0.7),
            (sticker("sarry-celebrate", 230, 1100, 720), "pop", 0.2),
        ]),
    ]


# ---------------------------------------------------------------- drawing with Chrome

def draw_piece(work, number, html):
    source = work / f"piece-{number}.html"
    source.write_text(f"<meta charset=utf8><style>{CSS}</style>{html}", encoding="utf8")
    shot = work / f"piece-{number}.png"
    subprocess.run([CHROME, "--headless", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
                    "--default-background-color=00000000", f"--window-size={W},{CANVAS_H}",
                    "--virtual-time-budget=4000", f"--screenshot={shot}", source.as_uri()],
                   check=True, capture_output=True)
    picture = Image.open(shot).convert("RGBA")
    box = picture.getbbox()
    assert box, f"piece {number} came out empty: {html[:80]}"
    centre = ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
    return picture.crop(box), centre, box


def gradient(top, bottom):
    a = np.array([int(top[i:i + 2], 16) for i in (1, 3, 5)], float)
    b = np.array([int(bottom[i:i + 2], 16) for i in (1, 3, 5)], float)
    t = np.linspace(0, 1, H)[:, None]
    column = (a + (b - a) * t).round().astype(np.uint8)
    return Image.fromarray(np.repeat(column[:, None, :], W, axis=1)).convert("RGBA")


# ---------------------------------------------------------------- animation

def ease(p):
    """Fast start, soft stop. No bounce."""
    p = min(max(p, 0.0), 1.0)
    return 1 - (1 - p) ** 3


def state(effect, t):
    """(scale, move down, opacity) of a piece, t seconds after its own start."""
    if effect == "stay-still":
        return 1, 0, 1
    if effect == "hook":  # visible on frame 0, so the video's cover picture has the words
        return 1.10 - 0.10 * ease(t / 0.35) + 0.008 * t, 0, 1
    if t < 0:
        return 1, 0, 0
    if effect == "slam":
        return 1.25 - 0.25 * ease(t / 0.22), 0, ease(t / 0.12)
    if effect == "pop":
        return 0.86 + 0.14 * ease(t / 0.22), 0, ease(t / 0.16)
    move = (1 - ease(t / 0.35)) * 140
    if effect == "rise-still":
        return 1, move * 0.4, ease(t / 0.25)
    return 1, move - 14 * t, ease(t / 0.2)  # "rise": slides in, then drifts up slowly


def paste(frame, piece, centre, scale, down, opacity):
    if opacity <= 0.004:
        return
    w, h = piece.size
    left = centre[0] - w * scale / 2
    top = centre[1] + down - h * scale / 2
    x0, y0 = int(np.floor(left)), int(np.floor(top))
    out = (int(np.ceil(w * scale)) + 2, int(np.ceil(h * scale)) + 2)
    # affine = where each output pixel is read from; fractions keep slow movement smooth
    moved = piece.transform(out, Image.AFFINE,
                            (1 / scale, 0, (x0 - left) / scale, 0, 1 / scale, (y0 - top) / scale),
                            resample=Image.BICUBIC)
    if opacity < 1:
        moved.putalpha(moved.getchannel("A").point(lambda v: int(v * opacity)))
    frame.alpha_composite(moved, (max(x0, 0), max(y0, 0)), (max(-x0, 0), max(-y0, 0)))


def scene_frame(scene, t):
    start, background, pieces = scene
    frame = background.copy()
    for piece, centre, effect, delay in pieces:
        paste(frame, piece, centre, *state(effect, t - start - delay))
    return frame


WIPE = 0.2  # seconds for the next scene to slide up over the last one


def video_frame(built, t):
    now = max(i for i, scene in enumerate(built) if scene[0] <= t + 1e-9)
    frame = scene_frame(built[now], t)
    since = t - built[now][0]
    if now > 0 and since < WIPE:
        under = scene_frame(built[now - 1], t)
        edge = int(round(H * (1 - ease((since + 1 / FPS) / WIPE))))
        under.paste(frame.crop((0, 0, W, H - edge)), (0, edge))
        frame = under
    return frame.convert("RGB")


# ---------------------------------------------------------------- music (made here)

RATE = 44100
BEAT = 0.5  # 120 beats a minute, so every scene change lands on a beat


def music(path):
    total = int(RATE * LENGTH)
    mix = np.zeros(total)
    noise = np.random.default_rng(7)

    def add(sound, at, gain):
        i = int(at * RATE)
        sound = sound[: max(total - i, 0)]
        mix[i:i + len(sound)] += sound * gain

    def time(seconds):
        return np.arange(int(RATE * seconds)) / RATE

    def note(midi):
        return 440 * 2 ** ((midi - 69) / 12)

    t = time(0.22)
    kick = np.sin(2 * np.pi * (48 * t + 90 / 28 * (1 - np.exp(-28 * t)))) * np.exp(-14 * t)
    t = time(0.16)
    clap = np.diff(noise.standard_normal(len(t) + 1)) * np.exp(-28 * t)
    t = time(0.05)
    hat = np.diff(noise.standard_normal(len(t) + 2), 2) * np.exp(-90 * t)

    def pluck(midi, seconds=0.35):
        t = time(seconds)
        f = note(midi)
        tone = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t) + 0.12 * np.sin(6 * np.pi * f * t)
        return tone * np.exp(-11 * t) * np.minimum(t / 0.004, 1)

    def bass(midi, seconds=0.4):
        t = time(seconds)
        f = note(midi)
        return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)) * np.exp(-5 * t) * np.minimum(t / 0.008, 1)

    # one chord every 2 seconds: C, G, A minor, F
    chords = [(36, [60, 64, 67, 72]), (43, [59, 62, 67, 71]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72])]
    pattern = [0, None, 2, 1, None, 3, 2, None]  # which chord note on each half beat
    beats = int(LENGTH / BEAT)
    for b in range(beats):
        at = b * BEAT
        root, chord = chords[int(at // 2) % 4]
        last = at >= 17.0  # the end card: drums step back
        add(kick, at, 0.55 if last else 0.8)
        if b % 2 == 1 and at >= 2.0 and not last:
            add(clap, at, 0.16)
        if at >= 2.0 and not last:
            add(hat, at + BEAT / 2, 0.05)
        add(bass(root), at + (BEAT / 2 if b % 4 == 3 else 0), 0.30)
        for half in range(2):
            step = pattern[(b * 2 + half) % 8]
            if step is not None and at < 18.0:
                add(pluck(chord[step]), at + half * BEAT / 2, 0.14)

    # a short swish into each scene change
    t = time(0.18)
    swish = np.diff(noise.standard_normal(len(t) + 1)) * (t / t[-1]) ** 2 * np.clip((t[-1] - t) / 0.02, 0, 1)
    for start in [scene[0] for scene in scenes()][1:]:
        add(swish, start - 0.16, 0.10)

    # last chord rings out
    for midi in (48, 60, 64, 67, 72):
        t = time(1.9)
        add(np.sin(2 * np.pi * note(midi) * t) * np.exp(-1.8 * t) * np.minimum(t / 0.01, 1), 18.0, 0.11)

    fade = int(RATE * 0.4)
    mix[-fade:] *= np.linspace(1, 0, fade)
    mix *= 0.89 / np.abs(mix).max()
    with wave.open(str(path), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes((mix * 32767).astype(np.int16).tobytes())


# ---------------------------------------------------------------- put it together

def build(work):
    for folder in [SITE / "fonts", DESIGN / "store" / "screens", DESIGN / "stickers"]:
        for f in list(folder.glob("*.woff2")) + list(folder.glob("*.png")):
            shutil.copy(f, work)
    built, number = [], 0
    for start, (top, bottom), pieces in scenes():
        drawn = []
        for html, effect, delay in pieces:
            if html.startswith("<svg"):
                html = f'<div style="position:absolute;left:0;top:0">{html}</div>'
            piece, centre, box = draw_piece(work, number, html)
            drawn.append((piece, centre, effect, delay))
            number += 1
        built.append((start, gradient(top, bottom), drawn))
    return built


def main():
    with tempfile.TemporaryDirectory(prefix="sarry-video-") as folder:
        work = Path(folder)
        built = build(work)
        sound = work / "music.wav"
        music(sound)
        ffmpeg = subprocess.Popen(
            [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error",
             "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
             "-i", str(sound),
             "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
             "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high",
             "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
             "-movflags", "+faststart", "-shortest", str(OUT)],
            stdin=subprocess.PIPE)
        for n in range(int(LENGTH * FPS)):
            ffmpeg.stdin.write(video_frame(built, n / FPS).tobytes())
        ffmpeg.stdin.close()
        if ffmpeg.wait() != 0:
            sys.exit("ffmpeg failed")
    print("made", OUT, OUT.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
