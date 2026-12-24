#!/usr/bin/env python3
"""
Mini Studio — Procedural 48 kHz Stereo SFX Synthesizer for `scale-and-data-race` (`sfx_synth.py`)

Generates 8 original, 100% copyright-free 48 kHz 16-bit stereo WAV sound effects tailored for
dynamic Bar-Chart Races and 3D Logarithmic Scale Parades:
  1. rank_tick.wav       — Crisp precision counter tick (bar rank nudge / axis step)
  2. overtake_chime.wav  — Crystalline major-9th harmonic chime (rank overtake glow)
  3. milestone_drop.wav  — Editorial sub-thump + warm transient (milestone banner drop)
  4. scale_whoosh.wav    — Lush stereo logarithmic bandpass sweep (3D zoom pull-back)
  5. caliper_ping.wav    — Precision laser rangefinder harmonic ping (height lock)
  6. countdown_pip.wav   — Clean broadcast studio sync pip (era tick / countdown beat)
  7. crown_fanfare.wav   — Uplifting 4-note marimba-bell flourish (new #1 crown / peak)
  8. data_pulse.wav      — Tight rhythmic low-mid telemetry pulse (data momentum beat)

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/engine/sfx_synth.py"
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/engine/sfx_synth.py" --out-dir "Project/1_project/assets/sfx"
"""
from __future__ import annotations

import argparse
import math
import wave
from pathlib import Path

import numpy as np

SR = 48000
PKG_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_OUT = PKG_ROOT / "assets" / "sfx"


def _normalize_stereo(left: np.ndarray, right: np.ndarray, peak_db: float = -2.0) -> np.ndarray:
    """Soft-limit and normalize stereo float64 channels to target peak dBFS."""
    stereo = np.stack([left, right], axis=1)
    # Gentle saturation safety before peak normalization
    stereo = np.tanh(stereo * 1.15) / math.tanh(1.15)
    peak = float(np.max(np.abs(stereo))) if stereo.size else 0.0
    if peak > 1e-9:
        target = 10.0 ** (peak_db / 20.0)
        stereo = stereo * (target / peak)
    return np.clip(stereo, -0.99, 0.99)


def _apply_fade(sig: np.ndarray, fade_in_ms: float = 2.0, fade_out_ms: float = 12.0) -> np.ndarray:
    n = sig.shape[0]
    fi = min(n // 2, max(1, int(SR * fade_in_ms / 1000.0)))
    fo = min(n // 2, max(1, int(SR * fade_out_ms / 1000.0)))
    out = sig.copy()
    out[:fi] *= np.linspace(0.0, 1.0, fi)
    out[-fo:] *= np.linspace(1.0, 0.0, fo)
    return out


def _write_wav(path: Path, left: np.ndarray, right: np.ndarray, peak_db: float = -2.0) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    stereo = _normalize_stereo(left, right, peak_db=peak_db)
    pcm = (stereo * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def _biquad_bandpass(x: np.ndarray, freqs: np.ndarray, q: float = 2.5) -> np.ndarray:
    """Simple time-varying 1-pole resonant approximation via FFT chunks for smooth sweeps."""
    n = len(x)
    out = np.zeros(n, dtype=np.float64)
    hop = 512
    win_len = 2048
    win = np.hanning(win_len)
    bin_freqs = np.fft.rfftfreq(win_len, d=1.0 / SR)
    acc_w = np.zeros(n, dtype=np.float64)

    for start in range(0, n, hop):
        end = min(n, start + win_len)
        seg = np.zeros(win_len, dtype=np.float64)
        seg[: end - start] = x[start:end]
        seg *= win
        fc = float(freqs[min(n - 1, start + (end - start) // 2)])
        bw = max(40.0, fc / q)
        # Smooth Gaussian bandpass response in frequency domain
        resp = np.exp(-0.5 * ((bin_freqs - fc) / (bw * 0.55)) ** 2)
        spec = np.fft.rfft(seg) * resp
        y = np.fft.irfft(spec, n=win_len) * win
        out[start:end] += y[: end - start]
        acc_w[start:end] += (win[: end - start] ** 2)

    return out / np.maximum(acc_w, 1e-6)


def synth_rank_tick() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.085
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    rng = np.random.default_rng(101)
    # Tight wooden-glass mechanical click + crisp damped body
    click_env = np.exp(-t / 0.0045)
    body_env = np.exp(-t / 0.016)
    noise = rng.standard_normal(len(t))
    # High transient snap
    snap = np.sin(2.0 * math.pi * (1450.0 * np.exp(-t * 45.0) + 620.0) * t) * click_env
    wood = (
        0.75 * np.sin(2.0 * math.pi * 920.0 * t)
        + 0.35 * np.sin(2.0 * math.pi * 1840.0 * t + 0.4)
        + 0.20 * noise * click_env
    ) * body_env
    base = 0.65 * snap + 0.55 * wood
    # Subtle micro stereo offset (0.3ms)
    shift = int(0.0003 * SR)
    left = _apply_fade(base, 0.5, 10.0)
    right = _apply_fade(np.roll(base, shift) * 0.96, 0.5, 10.0)
    return left, right


def synth_overtake_chime() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.72
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Bright major-9th editorial bell shimmer (D5 -> A5 -> E6 quick arpeggio sparkle)
    notes = [
        (0.000, 587.33, 0.24, -0.25),
        (0.032, 880.00, 0.28, 0.18),
        (0.068, 1318.51, 0.34, 0.32),
        (0.105, 1760.00, 0.38, -0.15),
    ]
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for onset, freq, decay, pan in notes:
        mask = t >= onset
        dt = t[mask] - onset
        env = (1.0 - np.exp(-dt / 0.004)) * np.exp(-dt / decay)
        # Glassy FM partial blend
        mod = 0.22 * np.exp(-dt / 0.045) * np.sin(2.0 * math.pi * (freq * 2.0) * dt)
        tone = (
            0.70 * np.sin(2.0 * math.pi * freq * dt + mod)
            + 0.28 * np.sin(2.0 * math.pi * (freq * 2.002) * dt) * np.exp(-dt / (decay * 0.55))
            + 0.12 * np.sin(2.0 * math.pi * (freq * 3.0) * dt) * np.exp(-dt / (decay * 0.35))
        ) * env
        lg = math.sqrt(0.5 * (1.0 - pan))
        rg = math.sqrt(0.5 * (1.0 + pan))
        left[mask] += tone * lg
        right[mask] += tone * rg
    return _apply_fade(left, 1.0, 45.0), _apply_fade(right, 1.0, 45.0)


def synth_milestone_drop() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.65
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Broadcast sub punch (125Hz -> 46Hz pitch drop) + crisp editorial glass strike
    inst_freq = 46.0 + 82.0 * np.exp(-t / 0.038)
    phase = 2.0 * math.pi * np.cumsum(inst_freq) / SR
    sub_env = (1.0 - np.exp(-t / 0.003)) * np.exp(-t / 0.19)
    sub = np.sin(phase) * sub_env

    # Warm fifth chord shimmer (G3 + D4 + A4)
    chord_env = (1.0 - np.exp(-t / 0.006)) * np.exp(-t / 0.24)
    c_l = (
        0.35 * np.sin(2.0 * math.pi * 196.0 * t)
        + 0.26 * np.sin(2.0 * math.pi * 293.66 * t)
        + 0.16 * np.sin(2.0 * math.pi * 440.0 * t)
    ) * chord_env
    c_r = (
        0.35 * np.sin(2.0 * math.pi * 196.6 * t + 0.2)
        + 0.26 * np.sin(2.0 * math.pi * 294.2 * t + 0.5)
        + 0.16 * np.sin(2.0 * math.pi * 439.2 * t + 0.1)
    ) * chord_env

    # Crisp transient click at t=0
    rng = np.random.default_rng(303)
    click = rng.standard_normal(len(t)) * np.exp(-t / 0.006) * 0.22
    left = _apply_fade(0.85 * sub + 0.55 * c_l + click, 1.0, 50.0)
    right = _apply_fade(0.85 * sub + 0.55 * c_r + click * 0.9, 1.0, 50.0)
    return left, right


def synth_scale_whoosh() -> tuple[np.ndarray, np.ndarray]:
    dur = 1.25
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    u = t / dur
    rng_l = np.random.default_rng(404)
    rng_r = np.random.default_rng(405)

    # Decorrelated stereo pink-ish noise (filtered white noise)
    n_l = rng_l.standard_normal(len(t))
    n_r = rng_r.standard_normal(len(t))

    # Logarithmic bandpass sweep: 180Hz -> 2400Hz -> 340Hz
    bell = np.sin(math.pi * (u ** 0.78))
    fc_l = 170.0 * ((2300.0 / 170.0) ** (bell ** 1.15))
    fc_r = 185.0 * ((2450.0 / 185.0) ** (bell ** 1.10))

    swept_l = _biquad_bandpass(n_l, fc_l, q=1.7)
    swept_r = _biquad_bandpass(n_r, fc_r, q=1.7)

    # Subtle harmonic tonal glide underneath to feel cosmic & architectural
    tone_f = 92.0 * ((220.0 / 92.0) ** u)
    tone_phase = 2.0 * math.pi * np.cumsum(tone_f) / SR
    tone = (0.28 * np.sin(tone_phase) + 0.12 * np.sin(2.0 * tone_phase)) * (bell ** 1.4)

    env = (np.sin(math.pi * u) ** 1.35)
    left = _apply_fade(swept_l * env * 1.4 + tone, 25.0, 90.0)
    right = _apply_fade(swept_r * env * 1.4 + tone * 0.98, 25.0, 90.0)
    return left, right


def synth_caliper_ping() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.42
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Precision optical laser caliper lock: short sharp dual-tone + high harmonic tail
    env1 = (1.0 - np.exp(-t / 0.0018)) * np.exp(-t / 0.085)
    env2 = (1.0 - np.exp(-t / 0.0025)) * np.exp(-t / 0.16)
    p1 = np.sin(2.0 * math.pi * 1760.0 * t) * env1
    p2 = np.sin(2.0 * math.pi * 2637.02 * t) * env2 * 0.55
    # Second crisp lock-confirm micro-chirp at +55ms
    mask = t >= 0.055
    dt = t[mask] - 0.055
    p3 = np.zeros_like(t)
    p3[mask] = np.sin(2.0 * math.pi * 3520.0 * dt) * (1.0 - np.exp(-dt / 0.0015)) * np.exp(-dt / 0.065) * 0.45

    left = _apply_fade(p1 * 0.95 + p2 * 0.85 + p3 * 0.75, 0.8, 35.0)
    right = _apply_fade(p1 * 0.88 + p2 * 1.00 + p3 * 0.95, 0.8, 35.0)
    return left, right


def synth_countdown_pip() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.16
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Crisp studio clock pip (880Hz fundamental + subtle 1760Hz sheen)
    env = (1.0 - np.exp(-t / 0.0025)) * np.exp(-t / 0.042)
    sig = (0.85 * np.sin(2.0 * math.pi * 880.0 * t) + 0.18 * np.sin(2.0 * math.pi * 1760.0 * t)) * env
    left = _apply_fade(sig, 1.0, 18.0)
    right = _apply_fade(sig, 1.0, 18.0)
    return left, right


def synth_crown_fanfare() -> tuple[np.ndarray, np.ndarray]:
    dur = 1.45
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Uplifting 4-note editorial crest (C5 -> E5 -> G5 -> C6) + warm sub pad
    notes = [
        (0.00, 523.25, 0.36, -0.28),
        (0.11, 659.25, 0.38, -0.10),
        (0.22, 783.99, 0.44, 0.14),
        (0.34, 1046.50, 0.72, 0.00),
    ]
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for onset, freq, decay, pan in notes:
        mask = t >= onset
        dt = t[mask] - onset
        env = (1.0 - np.exp(-dt / 0.004)) * np.exp(-dt / decay)
        tone = (
            0.68 * np.sin(2.0 * math.pi * freq * dt)
            + 0.24 * np.sin(2.0 * math.pi * (freq * 2.0) * dt) * np.exp(-dt / (decay * 0.45))
            + 0.14 * np.sin(2.0 * math.pi * (freq * 3.0) * dt) * np.exp(-dt / (decay * 0.28))
            + 0.08 * np.sin(2.0 * math.pi * (freq * 4.0) * dt) * np.exp(-dt / (decay * 0.20))
        ) * env
        lg = math.sqrt(0.5 * (1.0 - pan))
        rg = math.sqrt(0.5 * (1.0 + pan))
        left[mask] += tone * lg
        right[mask] += tone * rg

    # Warm C3+G3 orchestral bed swell on final crest
    pad_mask = t >= 0.32
    pdt = t[pad_mask] - 0.32
    penv = (1.0 - np.exp(-pdt / 0.05)) * np.exp(-pdt / 0.65)
    pad_l = (0.34 * np.sin(2.0 * math.pi * 130.81 * pdt) + 0.22 * np.sin(2.0 * math.pi * 196.0 * pdt)) * penv
    pad_r = (0.34 * np.sin(2.0 * math.pi * 131.15 * pdt + 0.3) + 0.22 * np.sin(2.0 * math.pi * 195.5 * pdt + 0.4)) * penv
    left[pad_mask] += pad_l
    right[pad_mask] += pad_r
    return _apply_fade(left, 1.5, 95.0), _apply_fade(right, 1.5, 95.0)


def synth_data_pulse() -> tuple[np.ndarray, np.ndarray]:
    dur = 0.24
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Tactile low-mid editorial pulse (165Hz -> 110Hz + soft pluck harmonics)
    freq = 110.0 + 55.0 * np.exp(-t / 0.025)
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    env = (1.0 - np.exp(-t / 0.004)) * np.exp(-t / 0.068)
    body = (0.82 * np.sin(phase) + 0.24 * np.sin(2.0 * phase) * np.exp(-t / 0.03)) * env
    air = 0.14 * np.sin(2.0 * math.pi * 660.0 * t) * np.exp(-t / 0.022)
    left = _apply_fade(body + air * 0.9, 1.0, 22.0)
    right = _apply_fade(body + air * 1.05, 1.0, 22.0)
    return left, right


SYNTHS = {
    "rank_tick.wav": (synth_rank_tick, -3.5),
    "overtake_chime.wav": (synth_overtake_chime, -2.0),
    "milestone_drop.wav": (synth_milestone_drop, -1.5),
    "scale_whoosh.wav": (synth_scale_whoosh, -2.5),
    "caliper_ping.wav": (synth_caliper_ping, -3.0),
    "countdown_pip.wav": (synth_countdown_pip, -3.5),
    "crown_fanfare.wav": (synth_crown_fanfare, -1.5),
    "data_pulse.wav": (synth_data_pulse, -3.0),
}


def main() -> int:
    ap = argparse.ArgumentParser(description="Synthesize 8 original 48 kHz stereo WAV SFX for scale-and-data-race.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT, help="Destination directory for generated WAVs")
    args = ap.parse_args()

    out_dir = args.out_dir.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    for filename, (fn, peak_db) in SYNTHS.items():
        left, right = fn()
        dest = out_dir / filename
        _write_wav(dest, left, right, peak_db=peak_db)
        print(f"OK: {dest.name:20s} ({len(left) / SR:.2f}s, 48kHz stereo)")
    print(f"Generated {len(SYNTHS)} procedural SFX WAVs -> {out_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
