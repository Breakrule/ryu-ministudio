#!/usr/bin/env python3
"""
Mini Studio — 5th-Gen Retro Low-Poly 3D Lo-Fi SFX Synthesizer (`sfx_synth.py`)

Generates 8 original, copyright-free 48 kHz 16-bit stereo WAV sound effects
inspired by late-1990s 32-bit console ADPCM / bitcrushed atmospheric mystery audio:
  1. ambient_hum.wav        — Nocturnal transformer hum + misty wind wash + tape floor
  2. text_blip.wav          — Retro 1998 RPG typewriter dialogue character blip
  3. footstep_concrete.wav  — Gritty lo-fi boot step on damp asphalt/concrete
  4. fluorescent_buzz.wav   — Unstable 60/120 Hz sodium/fluorescent ballast stutter
  5. cam_static_cut.wav     — Sharp CRT security-feed relay switch + static burst
  6. door_latch.wav         — Heavy steel corridor door latch click + hollow thud
  7. low_drone_hit.wav      — Suspenseful dark fifth bass swell + metallic mist shimmer
  8. choice_chime.wav       — Classic retro RPG menu prompt confirm two-tone bell chime

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/ps1-retro-3d/engine/sfx_synth.py"
"""
from __future__ import annotations

import sys

sys.dont_write_bytecode = True

import argparse
import math
import wave
from pathlib import Path

import numpy as np

SR = 48000
PKG_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = PKG_ROOT / "assets" / "sfx"


def one_pole_lp(x: np.ndarray, cutoff_hz: float, sr: int = SR) -> np.ndarray:
    rc = 1.0 / (2.0 * math.pi * max(20.0, cutoff_hz))
    dt = 1.0 / sr
    alpha = dt / (rc + dt)
    out = np.empty_like(x, dtype=np.float64)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (float(x[i]) - acc)
        out[i] = acc
    return out


def one_pole_hp(x: np.ndarray, cutoff_hz: float, sr: int = SR) -> np.ndarray:
    return x - one_pole_lp(x, cutoff_hz, sr)


def bitcrush(x: np.ndarray, bits: float = 10.5, hold: int = 2) -> np.ndarray:
    y = x.copy()
    if hold > 1:
        trimmed = (len(y) // hold) * hold
        if trimmed > 0:
            y[:trimmed] = np.repeat(y[:trimmed:hold], hold)
    levels = 2.0 ** bits
    return np.round(y * levels) / levels


def fade_edges(x: np.ndarray, fade_in_ms: float = 6.0, fade_out_ms: float = 18.0, sr: int = SR) -> np.ndarray:
    y = x.copy()
    n_in = min(len(y) // 2, int(sr * fade_in_ms / 1000.0))
    n_out = min(len(y) // 2, int(sr * fade_out_ms / 1000.0))
    if n_in > 1:
        y[:n_in] *= np.linspace(0.0, 1.0, n_in)
    if n_out > 1:
        y[-n_out:] *= np.linspace(1.0, 0.0, n_out)
    return y


def stereo_slap(mono: np.ndarray, delay_ms: float = 11.0, diff_gain: float = 0.28, sr: int = SR) -> tuple[np.ndarray, np.ndarray]:
    d = max(1, int(sr * delay_ms / 1000.0))
    shifted = np.zeros_like(mono)
    if d < len(mono):
        shifted[d:] = mono[:-d]
    left = mono + diff_gain * shifted
    right = mono - diff_gain * shifted * 0.85
    return left, right


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray, peak_db: float = -2.0, sr: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    l = np.asarray(left, dtype=np.float64)
    r = np.asarray(right, dtype=np.float64)
    peak = max(float(np.max(np.abs(l))), float(np.max(np.abs(r))), 1e-9)
    target = 10.0 ** (peak_db / 20.0)
    scale = target / peak
    l_i16 = np.clip(np.round(l * scale * 32767.0), -32768, 32767).astype(np.int16)
    r_i16 = np.clip(np.round(r * scale * 32767.0), -32768, 32767).astype(np.int16)
    interleaved = np.empty(len(l_i16) * 2, dtype=np.int16)
    interleaved[0::2] = l_i16
    interleaved[1::2] = r_i16
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(interleaved.tobytes())


def synth_ambient_hum(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 6.0
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Deep electrical transformer drone (55 Hz + 110 Hz + subtle beating 110.4 Hz)
    hum = (
        0.48 * np.sin(2 * math.pi * 55.0 * t)
        + 0.24 * np.sin(2 * math.pi * 110.0 * t)
        + 0.14 * np.sin(2 * math.pi * 110.38 * t + 0.6)
        + 0.08 * np.sin(2 * math.pi * 165.0 * t)
    )
    # Cold night fog wind bed (filtered noise slowly breathing)
    noise_l = one_pole_lp(rng.standard_normal(n), 360.0)
    noise_r = one_pole_lp(rng.standard_normal(n), 340.0)
    swell = 0.65 + 0.35 * np.sin(2 * math.pi * 0.22 * t)
    hiss = one_pole_hp(one_pole_lp(rng.standard_normal(n), 3200.0), 900.0) * 0.045
    left = bitcrush(hum * 0.48 + noise_l * 0.55 * swell + hiss, bits=11.0, hold=2)
    right = bitcrush(hum * 0.46 + noise_r * 0.55 * swell + hiss * 0.9, bits=11.0, hold=2)
    return fade_edges(left, 60.0, 90.0), fade_edges(right, 60.0, 90.0)


def synth_text_blip(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.085
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Classic 1998 RPG dialogue typewriter tick (warm stepped triangle/pulse)
    freq = 640.0 * np.exp(-t * 3.8)
    phase = 2 * math.pi * np.cumsum(freq) / SR
    tri = 2.0 / math.pi * np.arcsin(np.sin(phase))
    sq = np.sign(np.sin(phase)) * 0.32
    env = np.exp(-t * 36.0) * np.minimum(1.0, t / 0.004)
    click = rng.standard_normal(n) * np.exp(-t * 220.0) * 0.22
    mono = bitcrush((tri * 0.65 + sq + click) * env, bits=9.5, hold=3)
    mono = one_pole_lp(mono, 3400.0)
    return stereo_slap(fade_edges(mono, 1.5, 10.0), delay_ms=4.5, diff_gain=0.16)


def synth_footstep_concrete(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.34
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Heel strike thump + gritty gravel crunch on wet asphalt
    thump_f = 135.0 * np.exp(-t * 26.0) + 48.0
    thump = np.sin(2 * math.pi * np.cumsum(thump_f) / SR) * np.exp(-t * 24.0)
    grit = one_pole_hp(one_pole_lp(rng.standard_normal(n), 2800.0), 420.0)
    grit_env = np.exp(-((t - 0.028) ** 2) / (2 * 0.022 ** 2)) + 0.45 * np.exp(-((t - 0.082) ** 2) / (2 * 0.028 ** 2))
    raw = thump * 0.72 + grit * grit_env * 0.62
    # Subtle outdoor concrete slapback echo
    echo = np.zeros_like(raw)
    d = int(SR * 0.095)
    echo[d:] = one_pole_lp(raw[:-d], 1400.0) * 0.24
    mono = bitcrush(raw + echo, bits=10.0, hold=2)
    return stereo_slap(fade_edges(mono, 2.0, 28.0), delay_ms=8.0, diff_gain=0.26)


def synth_fluorescent_buzz(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 2.4
    n = int(SR * dur)
    t = np.arange(n) / SR
    # 60 Hz mains + 120 Hz/240 Hz/360 Hz ballast harmonics
    buzz = (
        0.34 * np.sin(2 * math.pi * 60.0 * t)
        + 0.44 * np.sin(2 * math.pi * 120.0 * t)
        + 0.26 * np.sin(2 * math.pi * 240.0 * t)
        + 0.14 * np.sin(2 * math.pi * 360.0 * t)
        + 0.09 * np.sin(2 * math.pi * 600.0 * t)
    )
    # Authentic unstable ballast stutter gaps
    gate = np.ones(n)
    for g0, g1, depth in [(0.42, 0.49, 0.15), (0.53, 0.56, 0.22), (1.38, 1.46, 0.12), (1.50, 1.54, 0.28), (1.58, 1.61, 0.18)]:
        mask = (t >= g0) & (t <= g1)
        gate[mask] = depth
    spark = one_pole_hp(one_pole_lp(rng.standard_normal(n), 4800.0), 1400.0) * (1.0 - gate) * 0.7
    mono = bitcrush(buzz * gate * 0.62 + spark, bits=10.5, hold=2)
    return stereo_slap(fade_edges(mono, 25.0, 45.0), delay_ms=6.0, diff_gain=0.22)


def synth_cam_static_cut(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.42
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Mechanical relay switch click + CRT static snow + subtle sync chirp
    relay = np.sin(2 * math.pi * 920.0 * t) * np.exp(-t * 140.0) * 0.65
    snow_l = one_pole_hp(one_pole_lp(rng.standard_normal(n), 6400.0), 380.0)
    snow_r = one_pole_hp(one_pole_lp(rng.standard_normal(n), 6100.0), 420.0)
    env = np.exp(-t * 10.5) * np.minimum(1.0, t / 0.006)
    chirp = np.sin(2 * math.pi * (4200.0 * np.exp(-t * 9.0)) * t) * np.exp(-t * 18.0) * 0.18
    left = bitcrush((snow_l * 0.78 + chirp) * env + relay, bits=9.0, hold=3)
    right = bitcrush((snow_r * 0.78 - chirp * 0.7) * env + relay * 0.9, bits=9.0, hold=3)
    return fade_edges(left, 2.0, 30.0), fade_edges(right, 2.0, 30.0)


def synth_door_latch(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.56
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Steel handle click (0.01s) + heavy metal bolt clunk (0.11s) + hollow resonant ring
    click = one_pole_hp(rng.standard_normal(n), 1200.0) * np.exp(-((t - 0.015) ** 2) / (2 * 0.006 ** 2))
    bolt_t = np.maximum(0.0, t - 0.105)
    bolt_on = (t >= 0.105).astype(np.float64)
    thud = np.sin(2 * math.pi * (115.0 * np.exp(-bolt_t * 14.0) + 46.0) * bolt_t) * np.exp(-bolt_t * 16.0) * bolt_on
    ring = (
        0.35 * np.sin(2 * math.pi * 412.0 * bolt_t)
        + 0.22 * np.sin(2 * math.pi * 689.0 * bolt_t)
        + 0.14 * np.sin(2 * math.pi * 1046.0 * bolt_t)
    ) * np.exp(-bolt_t * 11.5) * bolt_on
    mono = bitcrush(click * 0.52 + thud * 0.85 + ring * 0.36, bits=10.5, hold=2)
    return stereo_slap(fade_edges(mono, 2.0, 40.0), delay_ms=14.0, diff_gain=0.32)


def synth_low_drone_hit(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 2.2
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Suspenseful 5th-gen minor atmospheric bass swell (D1 = 36.7Hz, A1 = 55Hz, F2 = 87.3Hz)
    env = (1.0 - np.exp(-t * 9.5)) * np.exp(-np.maximum(0.0, t - 0.25) * 1.35)
    sub = np.sin(2 * math.pi * 41.2 * t) * 0.62
    fifth = np.sin(2 * math.pi * 61.74 * t + 0.3 * np.sin(2 * math.pi * 1.4 * t)) * 0.36
    minor = np.sin(2 * math.pi * 98.0 * t) * 0.18 + np.sin(2 * math.pi * 146.83 * t) * 0.12
    air = one_pole_lp(rng.standard_normal(n), 920.0) * 0.22 * np.exp(-t * 1.8)
    left = bitcrush((sub + fifth + minor + air) * env, bits=11.0, hold=2)
    right = bitcrush((sub + fifth * 0.94 + np.sin(2 * math.pi * 98.6 * t) * 0.18 + minor * 0.88 - air * 0.7) * env, bits=11.0, hold=2)
    return fade_edges(left, 12.0, 120.0), fade_edges(right, 12.0, 120.0)


def synth_choice_chime(rng: np.random.Generator) -> tuple[np.ndarray, np.ndarray]:
    dur = 0.78
    n = int(SR * dur)
    t = np.arange(n) / SR
    # Retro RPG two-tone FM chime (D5 -> A5) with warm 1998 console lo-fi tail
    tone1_env = np.exp(-t * 9.5) * np.minimum(1.0, t / 0.005)
    fm1 = np.sin(2 * math.pi * 587.33 * t + 1.1 * np.exp(-t * 14.0) * np.sin(2 * math.pi * 1174.66 * t)) * tone1_env

    t2 = np.maximum(0.0, t - 0.13)
    on2 = (t >= 0.13).astype(np.float64)
    tone2_env = np.exp(-t2 * 5.6) * np.minimum(1.0, t2 / 0.005) * on2
    fm2 = np.sin(2 * math.pi * 880.0 * t2 + 0.9 * np.exp(-t2 * 10.0) * np.sin(2 * math.pi * 1760.0 * t2)) * tone2_env

    shimmer = one_pole_lp(rng.standard_normal(n), 2400.0) * 0.03 * (tone1_env + tone2_env)
    mono = bitcrush(fm1 * 0.55 + fm2 * 0.65 + shimmer, bits=11.0, hold=2)
    return stereo_slap(fade_edges(mono, 2.0, 45.0), delay_ms=13.0, diff_gain=0.30)


SFX_CATALOG = [
    ("ambient_hum.wav", synth_ambient_hum, -6.0, 199801),
    ("text_blip.wav", synth_text_blip, -4.0, 199802),
    ("footstep_concrete.wav", synth_footstep_concrete, -3.0, 199803),
    ("fluorescent_buzz.wav", synth_fluorescent_buzz, -5.0, 199804),
    ("cam_static_cut.wav", synth_cam_static_cut, -3.5, 199805),
    ("door_latch.wav", synth_door_latch, -2.5, 199806),
    ("low_drone_hit.wav", synth_low_drone_hit, -2.0, 199807),
    ("choice_chime.wav", synth_choice_chime, -3.0, 199808),
]


def main() -> int:
    ap = argparse.ArgumentParser(description="Synthesize 8 original 48 kHz stereo lo-fi PS1-era SFX WAVs.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT, help="Destination directory (default: assets/sfx/)")
    args = ap.parse_args()

    out_dir = args.out_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    for fname, fn, peak_db, seed in SFX_CATALOG:
        rng = np.random.default_rng(seed)
        left, right = fn(rng)
        out_path = out_dir / fname
        write_stereo_wav(out_path, left, right, peak_db=peak_db, sr=SR)
        dur = len(left) / SR
        print(f"OK: {fname:24s} ({dur:.2f}s, 48kHz stereo, peak {peak_db:.1f} dBFS)")
    print(f"Generated {len(SFX_CATALOG)} WAVs -> {out_dir}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
