# The story video's own music and sounds (made here, so there are no rights to clear).
import wave
import numpy as np

RATE = 44100


def make(path, length):
    total = int(RATE * length)
    mix = np.zeros(total)
    rng = np.random.default_rng(3)
    clock = lambda s: np.arange(int(RATE * s)) / RATE
    hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)

    def add(sound, at, gain):
        i = int(at * RATE)
        sound = sound[: max(total - i, 0)]
        mix[i:i + len(sound)] += sound * gain

    def wood(midi, s=0.5):  # a soft marimba note
        t = clock(s)
        return (np.sin(2 * np.pi * hz(midi) * t) * np.exp(-8 * t) + 0.3 * np.sin(8 * np.pi * hz(midi) * t) * np.exp(-28 * t)) * np.minimum(t / 0.003, 1)

    def low(midi, s=0.5):
        t = clock(s)
        return (np.sin(2 * np.pi * hz(midi) * t) + 0.2 * np.sin(4 * np.pi * hz(midi) * t)) * np.exp(-4.5 * t) * np.minimum(t / 0.008, 1)

    def hiss(s, fall):
        t = clock(s)
        return np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-fall * t)

    t = clock(0.2)
    kick = np.sin(2 * np.pi * (48 * t + 3 * (1 - np.exp(-28 * t)))) * np.exp(-15 * t)
    chords = [(36, [60, 64, 67, 72]), (45, [60, 64, 69, 72]), (41, [60, 65, 69, 72]), (43, [59, 62, 67, 71])]
    pattern = [0, 2, None, 1, 3, None, 2, 1]
    for b in range(int((length - 2.3) / 0.5)):
        at, (root, chord) = b * 0.5, chords[b // 4 % 4]
        calm = at < 4 or 18.8 <= at < 23.2  # the opening and closing time are quieter
        if not calm:
            add(kick, at, 0.45)
            if b % 2:
                add(hiss(0.09, 55), at, 0.05)
            add(hiss(0.04, 110), at + 0.25, 0.03)
        if b % 2 == 0:
            add(low(root), at, 0.26)
        for half in range(2):
            step = pattern[(b * 2 + half) % 8]
            if step is not None:
                add(wood(chord[step]), at + half * 0.25, 0.10 if calm else 0.14)
    for midi in (48, 60, 64, 67, 72):
        add(wood(midi, 2) + 0.4 * low(midi, 2), length - 2.0, 0.13)

    # sounds that match the picture (times are in film.js)
    t = clock(0.13)
    for at in (5.5, 6.7, 8.1):
        add(np.sin(2 * np.pi * 1900 * t) * np.minimum(t / 0.003, 1) * np.minimum((0.13 - t) / 0.02, 1), at, 0.14)
    for at, heavy in ((1.22, .5), (1.47, .5), (1.82, .8), (2.07, .8), (2.52, 1)):  # things land on the counter
        s = clock(0.12)
        add(np.sin(2 * np.pi * 150 * s) * np.exp(-40 * s), at, 0.35 * heavy)
    add(hiss(0.03, 160), 11.5, 0.22)
    for at in (12.42, 20.22, 20.42, 20.62):  # coins
        s = clock(0.4)
        add((np.sin(2 * np.pi * 3150 * s) + 0.7 * np.sin(2 * np.pi * 4720 * s)) * np.exp(-14 * s), at, 0.05)
    s = clock(0.3)
    swish = np.convolve(rng.standard_normal(len(s)), np.ones(6) / 6, "same") * np.sin(np.pi * s / 0.3) ** 2
    for at in (4.0, 9.7, 14.45, 19.0, 23.2, 25.3, 28.45, 30.55):
        add(swish, at, 0.09)
    for i in range(6):
        add(wood([72, 74, 76, 79, 81, 84][i], 0.3), 29.5 + i * 0.14, 0.09)

    mix[-int(RATE * 0.4):] *= np.linspace(1, 0, int(RATE * 0.4))
    mix *= 0.85 / np.abs(mix).max()
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(RATE)
        f.writeframes((mix * 32767).astype(np.int16).tobytes())
