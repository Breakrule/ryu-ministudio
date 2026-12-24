#!/usr/bin/env python3
"""
Procedural Copyright-Free Cozy Isometric Diorama SFX Synthesizer (48 kHz 16-bit Stereo WAV).

Generates 8 original tactile foley & cozy atmosphere WAVs:
  1. wood_snap_1.wav   — warm resonant oak furniture snap-in thump
  2. wood_snap_2.wav   — crisper hardwood dovetail shelf/wall snap
  3. ceramic_clink.wav — stoneware coffee mug set-down clink
  4. lamp_click.wav    — tactile brass desk-lamp toggle switch double-click
  5. rain_bed.wav      — 12.0s seamless stereo gentle midnight rain on glass
  6. steam_hiss.wav    — delicate rising tea/ramen steam shimmer
  7. soft_pop.wav      — organic miniature pop-in bloop (rug/plant/chair)
  8. cozy_chime.wav    — warm electric-piano/kalimba major-9th completion chime

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/iso-cozy-diorama/engine/sfx_synth.py"
"""
from __future__ import annotations

import argparse
import wave
from pathlib import Path

import numpy as np

SR = 48000
DEFAULT_OUT = Path(__file__).resolve().parents[1] / "assets" / "sfx"


def write_wav(path: Path, stereo: np.ndarray) -> None:
    stereo = np.asarray(stereo, dtype=np.float64)
    # Remove DC offset and soft-limit safely below 0 dBFS
    stereo = stereo - np.mean(stereo, axis=0, keepdims=True)
    peak = float(np.max(np.abs(stereo))) if stereo.size else 1.0
    if peak > 0.94:
        stereo = stereo * (0.94 / peak)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def pan_stereo(mono: np.ndarray, pan: float = 0.0, width_delay_ms: float = 0.0) -> np.ndarray:
    angle = (np.clip(pan, -1.0, 1.0) + 1.0) * (np.pi / 4.0)
    left = mono * np.cos(angle)
    right = mono * np.sin(angle)
    if width_delay_ms > 0:
        shift = int(SR * width_delay_ms / 1000.0)
        if 0 < shift < len(right):
            right = np.concatenate([np.zeros(shift), right[:-shift]])
    return np.stack([left, right], axis=1)


def fft_bandpass(x: np.ndarray, lo_hz: float, hi_hz: float, rolloff: float = 2.0) -> np.ndarray:
    n = len(x)
    freqs = np.fft.rfftfreq(n, d=1.0 / SR)
    spec = np.fft.rfft(x)
    # Smooth Butterworth-like magnitude response in frequency domain
    hp = 1.0 / np.sqrt(1.0 + (lo_hz / np.maximum(freqs, 1e-6)) ** (2.0 * rolloff)) if lo_hz > 0 else 1.0
    lp = 1.0 / np.sqrt(1.0 + (freqs / max(hi_hz, 1.0)) ** (2.0 * rolloff)) if hi_hz < SR * 0.49 else 1.0
    mask = hp * lp
    mask[0] = 0.0
    return np.fft.irfft(spec * mask, n=n)


def apply_fade(x: np.ndarray, fade_in_s: float = 0.004, fade_out_s: float = 0.025) -> np.ndarray:
    out = x.copy()
    n_in = min(len(out), int(SR * fade_in_s))
    n_out = min(len(out), int(SR * fade_out_s))
    if n_in > 1:
        out[:n_in] *= np.linspace(0.0, 1.0, n_in)
    if n_out > 1:
        out[-n_out:] *= np.linspace(1.0, 0.0, n_out)
    return out


def synth_wood_snap(rng: np.random.Generator, base_hz: float, hi_hz: float, pan: float) -> np.ndarray:
    dur = 0.42
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Hollow oak body pitch-drop modal resonance
    f_body = base_hz * (1.0 + 0.35 * np.exp(-t * 55.0))
    body = np.sin(2.0 * np.pi * f_body * t) * np.exp(-t * 24.0)
    mode2 = 0.52 * np.sin(2.0 * np.pi * (base_hz * 2.18) * t + 0.4) * np.exp(-t * 34.0)
    mode3 = 0.28 * np.sin(2.0 * np.pi * hi_hz * t) * np.exp(-t * 48.0)
    # Crisp woody knock transient
    noise = rng.standard_normal(len(t))
    knock = fft_bandpass(noise, 450.0, 2600.0, 2.0) * np.exp(-t * 95.0) * 1.15
    sig = apply_fade((body * 0.72 + mode2 * 0.45 + mode3 * 0.30 + knock * 0.55) * 0.85, 0.002, 0.04)
    return pan_stereo(sig, pan=pan, width_delay_ms=1.1)


def synth_ceramic_clink(rng: np.random.Generator) -> np.ndarray:
    dur = 0.55
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Glazed stoneware cup partials (slightly inharmonic bright ring + cork coaster thud)
    partials = [(1485.0, 1.0, 18.0), (2792.0, 0.58, 26.0), (4310.0, 0.34, 38.0), (6180.0, 0.16, 52.0)]
    ring = np.zeros_like(t)
    for freq, amp, decay in partials:
        ring += amp * np.sin(2.0 * np.pi * freq * t) * np.exp(-t * decay)
    coaster_thud = np.sin(2.0 * np.pi * 240.0 * t) * np.exp(-t * 42.0) * 0.38
    tap = fft_bandpass(rng.standard_normal(len(t)), 1600.0, 6200.0) * np.exp(-t * 140.0) * 0.45
    sig = apply_fade((ring * 0.46 + coaster_thud + tap) * 0.82, 0.001, 0.05)
    return pan_stereo(sig, pan=-0.12, width_delay_ms=0.8)


def synth_lamp_click(rng: np.random.Generator) -> np.ndarray:
    dur = 0.48
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    n = len(t)
    # Tactile two-stage brass toggle switch (initial depress + spring snap latch 26ms later)
    raw = rng.standard_normal(n)
    click1 = fft_bandpass(raw, 1200.0, 7500.0) * np.exp(-t * 210.0) * 0.95
    brass1 = np.sin(2.0 * np.pi * 2380.0 * t) * np.exp(-t * 95.0) * 0.32

    delay = int(SR * 0.026)
    t2 = np.maximum(0.0, t - 0.026)
    m2 = (t >= 0.026).astype(np.float64)
    click2 = fft_bandpass(rng.standard_normal(n), 1500.0, 8800.0) * np.exp(-t2 * 240.0) * m2 * 1.15
    brass2 = np.sin(2.0 * np.pi * 3120.0 * t2) * np.exp(-t2 * 110.0) * m2 * 0.38

    # Tiny warm filament/transformer settle hum (120 Hz fading smoothly)
    warm_glow = np.sin(2.0 * np.pi * 120.0 * t2) * np.exp(-t2 * 9.5) * m2 * 0.08
    sig = apply_fade((click1 + brass1 + click2 + brass2 + warm_glow) * 0.85, 0.001, 0.04)
    return pan_stereo(sig, pan=0.14, width_delay_ms=0.6)


def synth_rain_bed(rng: np.random.Generator, dur: float = 12.0) -> np.ndarray:
    # Generate slightly longer buffer and overlap-crossfade for seamless 12.0s loop
    xfade_s = 1.2
    n_out = int(SR * dur)
    n_xf = int(SR * xfade_s)
    n_tot = n_out + n_xf

    channels = []
    for ch in range(2):
        white = rng.standard_normal(n_tot)
        # Soft steady exterior rain wash (warm-tilted pink/brown noise)
        wash_lo = fft_bandpass(white, 140.0, 1450.0, 1.6) * 0.24
        wash_hi = fft_bandpass(rng.standard_normal(n_tot), 1600.0, 6200.0, 1.8) * 0.11

        # Slow natural rain-gust swell (periodic over dur for seamless looping)
        t_tot = np.linspace(0.0, n_tot / SR, n_tot, endpoint=False)
        swell = 0.86 + 0.14 * np.sin(2.0 * np.pi * (t_tot / dur) + ch * 0.7)
        bed = (wash_lo + wash_hi) * swell

        # Gentle sparse raindrops tapping softly on window glass
        drop_count = 68
        for _ in range(drop_count):
            pos = int(rng.integers(0, n_tot - int(SR * 0.04)))
            d_len = int(SR * 0.025)
            dt = np.linspace(0.0, 0.025, d_len, endpoint=False)
            f0 = rng.uniform(950.0, 2900.0)
            drop = (
                np.sin(2.0 * np.pi * f0 * dt) * np.exp(-dt * 240.0)
                + rng.standard_normal(d_len) * 0.22 * np.exp(-dt * 320.0)
            )
            bed[pos : pos + d_len] += drop * rng.uniform(0.025, 0.075)

        # Seamless loop crossfade tail into head
        w_out = np.linspace(0.0, 1.0, n_xf)
        loop_ch = bed[:n_out].copy()
        loop_ch[:n_xf] = loop_ch[:n_xf] * w_out + bed[n_out : n_out + n_xf] * (1.0 - w_out)
        channels.append(loop_ch * 0.62)

    return np.stack(channels, axis=1)


def synth_steam_hiss(rng: np.random.Generator) -> np.ndarray:
    dur = 1.6
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    env = np.sin(np.pi * (t / dur)) ** 1.35 * (0.85 + 0.15 * np.sin(2.0 * np.pi * 2.4 * t))
    l_air = fft_bandpass(rng.standard_normal(len(t)), 2400.0, 7400.0, 2.0) * env * 0.24
    r_air = fft_bandpass(rng.standard_normal(len(t)), 2550.0, 7100.0, 2.0) * env * 0.24
    return np.stack([apply_fade(l_air, 0.06, 0.12), apply_fade(r_air, 0.06, 0.12)], axis=1)


def synth_soft_pop(rng: np.random.Generator) -> np.ndarray:
    dur = 0.28
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Cozy upward bubble/cork miniature pop (185 Hz -> 460 Hz)
    phase = 2.0 * np.pi * (185.0 * t + 275.0 * (1.0 - np.exp(-t * 28.0)) / 28.0)
    tone = np.sin(phase) * np.exp(-t * 24.0)
    over = 0.22 * np.sin(phase * 2.0) * np.exp(-t * 38.0)
    puff = fft_bandpass(rng.standard_normal(len(t)), 350.0, 1600.0) * np.exp(-t * 65.0) * 0.24
    sig = apply_fade((tone * 0.82 + over + puff) * 0.84, 0.002, 0.035)
    return pan_stereo(sig, pan=0.05, width_delay_ms=1.4)


def synth_cozy_chime() -> np.ndarray:
    dur = 2.6
    t = np.linspace(0.0, dur, int(SR * dur), endpoint=False)
    # Warm Rhodes / kalimba Cmaj9 arpeggio: C5, E5, G5, B5, D6
    notes = [
        (523.25, 0.00, -0.25),
        (659.25, 0.10, -0.10),
        (783.99, 0.20, 0.08),
        (987.77, 0.31, 0.18),
        (1174.66, 0.43, 0.28),
    ]
    stereo = np.zeros((len(t), 2), dtype=np.float64)
    for freq, start, pan in notes:
        dt = np.maximum(0.0, t - start)
        mask = (t >= start).astype(np.float64)
        # Bell-tine fundamental + soft 2nd & 3rd warm overtones
        attack = 1.0 - np.exp(-dt * 180.0)
        voice = (
            np.sin(2.0 * np.pi * freq * dt) * np.exp(-dt * 2.2)
            + 0.26 * np.sin(2.0 * np.pi * freq * 2.0 * dt) * np.exp(-dt * 5.2)
            + 0.09 * np.sin(2.0 * np.pi * freq * 3.0 * dt) * np.exp(-dt * 9.0)
        ) * attack * mask * 0.34
        stereo += pan_stereo(voice, pan=pan, width_delay_ms=1.8)

    stereo[:, 0] = apply_fade(stereo[:, 0], 0.003, 0.18)
    stereo[:, 1] = apply_fade(stereo[:, 1], 0.003, 0.18)
    return stereo


def generate_all(out_dir: Path) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(202612)

    files: list[tuple[str, np.ndarray]] = [
        ("wood_snap_1.wav", synth_wood_snap(rng, base_hz=178.0, hi_hz=680.0, pan=-0.10)),
        ("wood_snap_2.wav", synth_wood_snap(rng, base_hz=232.0, hi_hz=890.0, pan=0.12)),
        ("ceramic_clink.wav", synth_ceramic_clink(rng)),
        ("lamp_click.wav", synth_lamp_click(rng)),
        ("rain_bed.wav", synth_rain_bed(rng, dur=12.0)),
        ("steam_hiss.wav", synth_steam_hiss(rng)),
        ("soft_pop.wav", synth_soft_pop(rng)),
        ("cozy_chime.wav", synth_cozy_chime()),
    ]

    written: list[Path] = []
    for name, audio in files:
        dest = out_dir / name
        write_wav(dest, audio)
        written.append(dest)
        dur_s = len(audio) / SR
        print(f"[sfx_synth] wrote {dest.name} ({dur_s:.2f}s, {SR}Hz stereo)")
    return written


def main() -> int:
    ap = argparse.ArgumentParser(description="Synthesize 8 procedural 48 kHz stereo cozy diorama WAV SFX.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT, help="Destination directory for WAVs")
    args = ap.parse_args()
    written = generate_all(args.out_dir.resolve())
    print(f"OK: Generated {len(written)} procedural WAVs -> {args.out_dir.resolve()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
