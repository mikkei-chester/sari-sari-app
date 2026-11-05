"""Make the three sounds of the "Day closed" metal shutter (2026-11-05).

    python scripts/make-shutter-sounds.py

Writes into assets/sounds/:
    shutter-roll.wav   the slats rattling while it rolls down (0.52 s, speeding up)
    shutter-clang.wav  the bottom rail hitting the ground: a metal clang
    padlock-click.wav  the padlock's shackle snapping shut

Everything is made from plain math (no recordings), so we own the sounds and
can tune them here: change a number, run it again. Small files: 22,050
samples a second, one channel (mono), 16-bit.
"""

import wave
from pathlib import Path

import numpy as np

RATE = 22050  # samples per second
OUT = Path(__file__).resolve().parent.parent / "assets" / "sounds"
rng = np.random.default_rng(7)  # the same "random" noise every run


def seconds(length):
    """The time of every sample in a sound this long: 0, 1/RATE, 2/RATE..."""
    return np.arange(int(length * RATE)) / RATE


def bandpass_noise(length, low, high):
    """Noise with only the frequencies between low and high Hz (a "hiss band")."""
    noise = rng.standard_normal(int(length * RATE))
    spectrum = np.fft.rfft(noise)
    freqs = np.fft.rfftfreq(len(noise), 1 / RATE)
    spectrum[(freqs < low) | (freqs > high)] = 0
    return np.fft.irfft(spectrum, len(noise))


def save(name, samples, peak=0.7):
    """Scale so the loudest point is `peak` (out of 1), fade the edges, save."""
    samples = samples / (np.max(np.abs(samples)) + 1e-9) * peak
    fade = min(len(samples) // 10, int(0.004 * RATE))  # 4 ms, so there's no pop
    samples[:fade] *= np.linspace(0, 1, fade)
    samples[-fade:] *= np.linspace(1, 0, fade)
    data = (samples * 32767).astype("<i2").tobytes()
    with wave.open(str(OUT / name), "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)  # 16-bit
        file.setframerate(RATE)
        file.writeframes(data)
    print("wrote", name, f"{len(samples) / RATE:.2f} s")


def roll():
    """Each slat passing the guide makes a tiny metal tick. The shutter falls
    faster and faster, so the ticks come closer together and get louder,
    over a low rumble."""
    length = 0.52
    sound = np.zeros(int(length * RATE))
    time = 0.0
    gap = 0.045  # first gap between ticks (s)
    while time < length - 0.02:
        start = int(time * RATE)
        tick_length = 0.012
        t = seconds(tick_length)
        tick = bandpass_noise(tick_length, 1500, 5000) * np.exp(-t / 0.003)
        tick += 0.4 * np.sin(2 * np.pi * 2300 * t) * np.exp(-t / 0.004)
        loudness = 0.35 + 0.65 * (time / length)  # louder as it speeds up
        end = min(start + len(tick), len(sound))
        sound[start:end] += loudness * tick[: end - start]
        time += gap
        gap = max(0.016, gap * 0.9)  # speeding up
    t = seconds(length)
    rumble = bandpass_noise(length, 60, 400) * (0.15 + 0.35 * t / length)
    return sound + rumble


def clang():
    """A metal bar hitting the ground: a dull thump, then a few metal tones
    that don't fit a musical chord (that's what makes it sound like metal),
    the high ones dying away faster."""
    length = 0.6
    t = seconds(length)
    thump = bandpass_noise(length, 40, 220) * np.exp(-t / 0.035)
    ring = np.zeros_like(t)
    for freq, decay, level in [(196, 0.22, 1.0), (467, 0.16, 0.7), (853, 0.11, 0.5), (1371, 0.07, 0.35), (2093, 0.045, 0.25)]:
        ring += level * np.sin(2 * np.pi * freq * t) * np.exp(-t / decay)
    hit = bandpass_noise(length, 2000, 7000) * np.exp(-t / 0.008)
    return 1.6 * thump + 0.55 * ring + 0.35 * hit


def click():
    """A padlock: two quick metal snaps 18 ms apart (the shackle, then the catch)."""
    length = 0.07
    sound = np.zeros(int(length * RATE))
    for at, level in [(0.0, 1.0), (0.018, 0.65)]:
        snap_length = 0.02
        t = seconds(snap_length)
        snap = bandpass_noise(snap_length, 2500, 8000) * np.exp(-t / 0.0025)
        snap += 0.5 * np.sin(2 * np.pi * 3100 * t) * np.exp(-t / 0.004)
        start = int(at * RATE)
        sound[start : start + len(snap)] += level * snap
    return sound


if __name__ == "__main__":
    save("shutter-roll.wav", roll(), peak=0.55)
    save("shutter-clang.wav", clang(), peak=0.8)
    save("padlock-click.wav", click(), peak=0.6)
