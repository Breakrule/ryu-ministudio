#!/usr/bin/env python3
"""
Mini Studio — Risograph Notebook Procedural SFX Synthesizer (`sfx_synth.py`)

Generates 8 original, 100% copyright-free 48 kHz 16-bit stereo WAV foley
and editorial accent sounds into `SKILL/riso-notebook-loop/assets/sfx/`:

  1. pen_scratch_short.wav  — crisp felt-tip / nib stroke on cream paper
  2. pen_scratch_long.wav   — sustained multi-stroke sketching & cross-hatching
  3. highlighter_sweep.wav  — broad chisel-tip marker sweep with subtle L->R pan
  4. paper_flip.wav         — tactile thick notebook page turn & soft settle
  5. stamp_thump.wav        — rubber zine stamp / Risograph drum punch
  6. chalk_tap.wav          — dry chalk tap & slate scrape
  7. bell_insight.wav       — warm celesta/desk-bell chime for "aha!" reveals
  8. loop_click.wav         — crisp notebook-snap click for seamless loop reset

Usage:
  PYTHONDONTWRITEBYTECODE=1 pw_python.cmd SKILL/riso-notebook-loop/engine/sfx_synth.py
"""
from __future__ import annotations

import argparse
import math
import wave
from pathlib import Path

import numpy as np

SR = 48000
TARGET_PEAK = 0.7079  # -3.0 dBFS


def _fade(sig: np.ndarray, fade_in_s: float = 0.004, fade_out_s: float = 0.012) -> np.ndarray:
    n = sig.shape[0]
    fi = min(n // 2, max(1, int(fade_in_s * SR)))
    fo = min(n // 2, max(1, int(fade_out_s * SR)))
    env = np.ones(n, dtype=np.float64)
    env[:fi] = np.linspace(0.0, 1.0, fi) ** 1.5
    env[-fo:] = np.linspace(1.0, 0.0, fo) ** 1.8
    if sig.ndim == 2:
        return sig * env[:, None]
    return sig * env


def _bandpass_fft(x: np.ndarray, lo_hz: float, hi_hz: float, order: float = 2.0) -> np.ndarray:
    n = x.shape[0]
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    # Smooth Butterworth-like frequency response
    lo_resp = 1.0 / (1.0 + (lo_hz / np.maximum(freqs, 1e-6)) ** (2.0 * order)) if lo_hz > 0 else 1.0
    hi_resp = 1.0 / (1.0 + (freqs / max(hi_hz, 1.0)) ** (2.0 * order))
    mask = lo_resp * hi_resp
    mask[0] = 0.0  # kill DC
    return np.fft.irfft(spec * mask, n=n)


def _pan_stereo(mono: np.ndarray, pan_curve: np.ndarray | float = 0.0) -> np.ndarray:
    # Constant-power pan: -1 (left) .. +1 (right)
    p = np.clip(pan_curve, -1.0, 1.0)
    ang = (p + 1.0) * (math.pi / 4.0)
    left = mono * np.cos(ang)
    right = mono * np.sin(ang)
    return np.stack([left, right], axis=1)


def _normalize_stereo(st: np.ndarray, peak: float = TARGET_PEAK) -> np.ndarray:
    st = st - np.mean(st, axis=0, keepdims=True)
    mx = float(np.max(np.abs(st)))
    if mx > 1e-9:
        st = st * (peak / mx)
    return np.clip(st, -0.99, 0.99)


def _write_wav(path: Path, stereo: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.round(_normalize_stereo(stereo) * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_pen_scratch_short(rng: np.random.Generator) -> np.ndarray:
    dur = 0.24
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Nib friction grain + soft paper resonance
    raw = rng.standard_normal(n)
    grain = _bandpass_fft(raw, 1800.0, 6800.0, order=2.5)
    body = _bandpass_fft(raw, 420.0, 1300.0, order=2.0)

    # Micro-tooth modulation (simulates pen dragging over paper fiber ridges)
    tooth = 0.55 + 0.45 * np.sin(2.0 * math.pi * 135.0 * t + 0.6 * np.sin(2.0 * math.pi * 24.0 * t))
    env = np.sin(math.pi * np.clip(t / dur, 0.0, 1.0)) ** 0.75 * np.exp(-t * 3.8)
    # Initial pen touch click
    touch = np.exp(-((t - 0.012) / 0.0035) ** 2) * np.sin(2.0 * math.pi * 1950.0 * t) * 0.22

    mono = (grain * 0.78 + body * 0.35) * tooth * env + touch
    pan = np.linspace(-0.22, 0.24, n)
    return _fade(_pan_stereo(mono, pan), 0.003, 0.015)


def synth_pen_scratch_long(rng: np.random.Generator) -> np.ndarray:
    dur = 0.74
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    mono = np.zeros(n, dtype=np.float64)

    # Three organic connected sketch/cross-hatch strokes
    strokes = [
        (0.02, 0.22, 1650.0, 6200.0, 128.0, 1.0),
        (0.24, 0.48, 1900.0, 7000.0, 152.0, 0.92),
        (0.49, 0.70, 1500.0, 5600.0, 112.0, 0.85),
    ]
    for s0, s1, flo, fhi, tooth_hz, gain in strokes:
        raw = rng.standard_normal(n)
        band = _bandpass_fft(raw, flo, fhi, order=2.2) + 0.32 * _bandpass_fft(raw, 380.0, 1150.0, order=2.0)
        u = np.clip((t - s0) / max(1e-4, s1 - s0), 0.0, 1.0)
        active = ((t >= s0) & (t <= s1)).astype(np.float64)
        env = active * (np.sin(math.pi * u) ** 0.65)
        mod = 0.58 + 0.42 * np.sin(2.0 * math.pi * tooth_hz * t + 0.8 * np.sin(2.0 * math.pi * 19.0 * t))
        mono += band * env * mod * gain

    pan = np.sin(2.0 * math.pi * 2.2 * t) * 0.32
    return _fade(_pan_stereo(mono, pan), 0.005, 0.025)


def synth_highlighter_sweep(rng: np.random.Generator) -> np.ndarray:
    dur = 0.48
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)
    u = t / dur

    raw = rng.standard_normal(n)
    # Broad felt tip = smoother, warmer mid-band hiss than sharp nib
    felt_low = _bandpass_fft(raw, 480.0, 1750.0, order=2.2)
    felt_air = _bandpass_fft(raw, 2200.0, 5200.0, order=2.0)

    # Subtle authentic wet-marker squeak harmonic sweeping gently upward
    squeak_freq = 1120.0 + 360.0 * u + 45.0 * np.sin(2.0 * math.pi * 11.0 * t)
    squeak_phase = np.cumsum(2.0 * math.pi * squeak_freq / SR)
    squeak = np.sin(squeak_phase) * 0.085 * (0.6 + 0.4 * _bandpass_fft(rng.standard_normal(n), 20.0, 160.0))

    # Crisp start press -> smooth glide -> crisp chisel lift
    env = (1.0 - np.exp(-t / 0.024)) * np.exp(-np.maximum(0.0, t - 0.38) / 0.032)
    mono = (felt_low * 0.85 + felt_air * 0.42 + squeak) * env
    # Left-to-right stereo sweep matching visual highlight stroke!
    pan = np.linspace(-0.55, 0.55, n)
    return _fade(_pan_stereo(mono, pan), 0.004, 0.022)


def synth_paper_flip(rng: np.random.Generator) -> np.ndarray:
    dur = 0.44
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    raw1 = rng.standard_normal(n)
    raw2 = rng.standard_normal(n)

    # 1. Air-push low whoosh as page arcs through air
    whoosh = _bandpass_fft(raw1, 120.0, 680.0, order=2.0)
    whoosh_env = np.exp(-((t - 0.16) / 0.095) ** 2)

    # 2. Crisp cellulose bend & flutter crackle
    flutter = _bandpass_fft(raw2, 1600.0, 7400.0, order=2.0)
    flutter_mod = 0.45 + 0.55 * (np.sin(2.0 * math.pi * 38.0 * t) ** 2)
    flutter_env = np.exp(-((t - 0.12) / 0.085) ** 2) + 0.65 * np.exp(-((t - 0.28) / 0.055) ** 2)

    # 3. Soft settling pat onto notebook stack at t = 0.31s
    settle_t = np.maximum(0.0, t - 0.295)
    settle = (t >= 0.295) * np.exp(-settle_t * 36.0) * (
        0.55 * np.sin(2.0 * math.pi * 135.0 * settle_t)
        + 0.35 * _bandpass_fft(rng.standard_normal(n), 320.0, 1400.0)
    )

    mono = whoosh * whoosh_env * 0.95 + flutter * flutter_mod * flutter_env * 0.46 + settle * 0.52
    pan = np.linspace(0.45, -0.45, n)  # right-to-left page turn!
    return _fade(_pan_stereo(mono, pan), 0.005, 0.025)


def synth_stamp_thump(rng: np.random.Generator) -> np.ndarray:
    dur = 0.28
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Tight pitch-dropping wooden desk / rubber stamp body thump
    freq = 128.0 * np.exp(-t * 24.0) + 54.0
    phase = np.cumsum(2.0 * math.pi * freq / SR)
    thump = np.sin(phase) * np.exp(-t * 17.0)

    # Crisp inked rubber slap transient at t=0.005s
    slap_noise = _bandpass_fft(rng.standard_normal(n), 750.0, 3800.0, order=2.0)
    slap = slap_noise * np.exp(-t * 68.0) * 0.55

    # Subtle hollow wood-block knock partial
    knock = np.sin(2.0 * math.pi * 310.0 * t) * np.exp(-t * 42.0) * 0.26

    mono = thump * 0.92 + slap + knock
    # Tiny stereo width via 0.6ms Haas shift on slap layer
    left = mono
    right = np.roll(mono, int(0.0005 * SR)) * 0.96
    return _fade(np.stack([left, right], axis=1), 0.0015, 0.020)


def synth_chalk_tap(rng: np.random.Generator) -> np.ndarray:
    dur = 0.19
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # High-Q brittle chalk-on-slate transient partials
    tap = (
        0.55 * np.sin(2.0 * math.pi * 2380.0 * t) * np.exp(-t * 58.0)
        + 0.40 * np.sin(2.0 * math.pi * 3920.0 * t) * np.exp(-t * 72.0)
        + 0.25 * np.sin(2.0 * math.pi * 1120.0 * t) * np.exp(-t * 44.0)
    )
    # Short dry powdery micro-scrape immediately following impact
    powder = _bandpass_fft(rng.standard_normal(n), 2600.0, 8800.0, order=2.0)
    powder_env = np.exp(-((t - 0.032) / 0.028) ** 2) * 0.34

    mono = tap + powder * powder_env
    return _fade(_pan_stereo(mono, 0.10), 0.001, 0.018)


def synth_bell_insight(rng: np.random.Generator) -> np.ndarray:
    dur = 0.96
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Warm organic celesta / brass desk-bell partials (A5 = 880 Hz root)
    root = 880.0
    partials = [
        (1.000, 1.00, 3.2),
        (2.002, 0.42, 5.2),
        (2.756, 0.22, 7.8),
        (4.010, 0.14, 11.5),
        (5.404, 0.07, 16.0),
    ]
    left = np.zeros(n, dtype=np.float64)
    right = np.zeros(n, dtype=np.float64)
    for ratio, amp, decay in partials:
        f = root * ratio
        # Gentle stereo detune shimmer (+/- 0.7 Hz)
        left += amp * np.sin(2.0 * math.pi * (f - 0.35) * t) * np.exp(-t * decay)
        right += amp * np.sin(2.0 * math.pi * (f + 0.35) * t) * np.exp(-t * decay)

    # Soft felt-mallet strike transient
    mallet = _bandpass_fft(rng.standard_normal(n), 1800.0, 5400.0, order=2.0) * np.exp(-t * 95.0) * 0.18
    left += mallet
    right += mallet
    return _fade(np.stack([left, right], axis=1), 0.002, 0.060)


def synth_loop_click(rng: np.random.Generator) -> np.ndarray:
    dur = 0.16
    n = int(dur * SR)
    t = np.linspace(0.0, dur, n, endpoint=False)

    # Tactile two-stage mechanical binder-ring / pen-click reset
    c1 = (
        0.72 * np.sin(2.0 * math.pi * 1420.0 * t) * np.exp(-t * 88.0)
        + 0.42 * np.sin(2.0 * math.pi * 3150.0 * t) * np.exp(-t * 115.0)
    )
    t2 = np.maximum(0.0, t - 0.032)
    c2 = (t >= 0.032) * (
        0.52 * np.sin(2.0 * math.pi * 1860.0 * t2) * np.exp(-t2 * 96.0)
        + 0.28 * _bandpass_fft(rng.standard_normal(n), 2200.0, 6400.0) * np.exp(-t2 * 110.0)
    )
    mono = c1 + c2
    return _fade(_pan_stereo(mono, -0.05), 0.001, 0.015)


GENERATORS = {
    "pen_scratch_short.wav": (101, synth_pen_scratch_short),
    "pen_scratch_long.wav": (102, synth_pen_scratch_long),
    "highlighter_sweep.wav": (103, synth_highlighter_sweep),
    "paper_flip.wav": (104, synth_paper_flip),
    "stamp_thump.wav": (105, synth_stamp_thump),
    "chalk_tap.wav": (106, synth_chalk_tap),
    "bell_insight.wav": (107, synth_bell_insight),
    "loop_click.wav": (108, synth_loop_click),
}


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Risograph notebook procedural SFX pack.")
    default_out = Path(__file__).resolve().parents[1] / "assets" / "sfx"
    parser.add_argument("--out-dir", type=Path, default=default_out, help="Target directory for WAV files")
    args = parser.parse_args()

    out_dir: Path = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    for fname, (seed, fn) in GENERATORS.items():
        rng = np.random.default_rng(seed)
        stereo = fn(rng)
        target = out_dir / fname
        _write_wav(target, stereo)
        dur = stereo.shape[0] / SR
        print(f"OK  {fname:24s}  48000 Hz stereo  {dur:.2f}s  -> {target}")


if __name__ == "__main__":
    main()
