"""Synthesise the pool sound effects into public/sfx/*.wav (mono 44.1 kHz). Deterministic: rerun freely."""
import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "public/sfx")
rng = np.random.default_rng(7)


def t(sec):
    return np.arange(int(SR * sec)) / SR


def env(x, tau):
    return np.exp(-x / tau)


def partials(x, freqs, tau, amps=None):
    amps = amps or [1.0] * len(freqs)
    return sum(a * np.sin(2 * np.pi * f * x + rng.uniform(0, 6.28)) for f, a in zip(freqs, amps)) * env(x, tau)


def click(x, tau):
    return rng.standard_normal(len(x)) * env(x, tau)


def lowpass(y, k):
    return np.convolve(y, np.ones(k) / k, mode="same")


def save(name, y, gain=0.9):
    y = y / (np.max(np.abs(y)) + 1e-9) * gain
    pad = np.zeros(int(SR * 0.01))
    y = np.concatenate([y, pad])
    with wave.open(str(OUT / f"{name}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())


OUT.mkdir(parents=True, exist_ok=True)

# Leather tip on a phenolic ball: woody, mid-heavy "tock".
x = t(0.14)
save("cue", 0.8 * partials(x, [820, 1340, 2150], 0.018, [1, 0.6, 0.3]) + 0.35 * lowpass(click(x, 0.004), 3), 0.75)

# Ball on ball: bright, glassy "clack".
x = t(0.18)
save("clack", partials(x, [2950, 3810, 5120, 6900], 0.011, [1, 0.8, 0.5, 0.25]) + 0.5 * click(x, 0.0015), 0.95)

# Into the pocket: drop thud, then a short rattle down the liner.
x = t(0.55)
y = 0.9 * partials(x, [95, 160], 0.09) + 0.25 * lowpass(click(x, 0.02), 25)
for d, a in [(0.07, 0.35), (0.13, 0.22), (0.2, 0.12)]:
    i = int(SR * d)
    s = partials(t(0.08), [1700, 2600], 0.008) * a
    y[i : i + len(s)] += s
save("pocket", y, 0.8)

# Cushion: soft rubber thump.
x = t(0.2)
save("rail", partials(x, [180, 260], 0.035) + 0.2 * lowpass(click(x, 0.01), 12), 0.6)
print("wrote", sorted(p.name for p in OUT.glob("*.wav")))
