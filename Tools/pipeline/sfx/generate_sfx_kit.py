"""
Mini Studio — Procedural Shared SFX & Sting Kit Generator
Generates copyright-free (Original Procedural) 48 kHz 16-bit PCM WAV files
for layered sound design across all Mini Studio styles (YPP Pillar 4).

Usage:
    python "Tools/pipeline/sfx/generate_sfx_kit.py"
"""

import argparse
import math
import os
import random
import struct
import wave
from pathlib import Path

SR = 48000
OUT_ROOT = Path(__file__).resolve().parent


def write_wav(path: Path, samples: list[float], sample_rate: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    peak = max((abs(s) for s in samples), default=1.0)
    scale = 0.89 / peak if peak > 0.89 else 1.0
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        frames = bytearray()
        for s in samples:
            val = max(-1.0, min(1.0, s * scale))
            frames.extend(struct.pack("<h", int(val * 32767)))
        wf.writeframes(bytes(frames))


def lowpass(samples: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * max(20.0, cutoff_hz))
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    out = []
    prev = 0.0
    for x in samples:
        prev = prev + alpha * (x - prev)
        out.append(prev)
    return out


def highpass(samples: list[float], cutoff_hz: float) -> list[float]:
    rc = 1.0 / (2.0 * math.pi * max(20.0, cutoff_hz))
    dt = 1.0 / SR
    alpha = rc / (rc + dt)
    out = []
    prev_y = 0.0
    prev_x = 0.0
    for x in samples:
        y = alpha * (prev_y + x - prev_x)
        out.append(y)
        prev_y = y
        prev_x = x
    return out


def gen_whoosh(duration: float, f_start: float, f_peak: float, f_end: float, seed: int) -> list[float]:
    rng = random.Random(seed)
    n = int(SR * duration)
    raw = [rng.uniform(-1.0, 1.0) for _ in range(n)]
    out = []
    prev = 0.0
    dt = 1.0 / SR
    for i, x in enumerate(raw):
        t = i / n
        env = math.sin(math.pi * t) ** 1.6
        cutoff = f_start + (f_peak - f_start) * (math.sin(math.pi * t) ** 1.2)
        if t > 0.55:
            cutoff = max(f_end, cutoff * (1.0 - (t - 0.55) * 1.1))
        rc = 1.0 / (2.0 * math.pi * max(60.0, cutoff))
        alpha = dt / (rc + dt)
        prev = prev + alpha * (x - prev)
        out.append(prev * env * 0.9)
    return highpass(out, 90.0)


def gen_pop(duration: float, f0: float, f1: float) -> list[float]:
    n = int(SR * duration)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / n
        freq = f0 * ((f1 / f0) ** (t ** 0.7))
        env = math.exp(-t * 9.0) * min(1.0, i / (SR * 0.004))
        phase += 2.0 * math.pi * freq / SR
        out.append(math.sin(phase) * env * 0.85)
    return out


def gen_ui_click(duration: float, freq: float, decay: float, noise_mix: float = 0.25) -> list[float]:
    rng = random.Random(int(freq))
    n = int(SR * duration)
    out = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t * decay)
        tone = math.sin(2.0 * math.pi * freq * t) + 0.35 * math.sin(2.0 * math.pi * freq * 2.1 * t)
        noise = rng.uniform(-1.0, 1.0) * math.exp(-t * decay * 2.2)
        out.append(((1.0 - noise_mix) * tone + noise_mix * noise) * env * 0.8)
    return out


def gen_chime(freqs: list[float], duration: float) -> list[float]:
    n = int(SR * duration)
    out = [0.0] * n
    for idx, f in enumerate(freqs):
        offset = int(idx * 0.045 * SR)
        for i in range(offset, n):
            t = (i - offset) / SR
            env = math.exp(-t * 4.2) * min(1.0, t / 0.006)
            out[i] += (math.sin(2.0 * math.pi * f * t) + 0.25 * math.sin(4.0 * math.pi * f * t)) * env * 0.35
    return out


def gen_impact(duration: float, f_start: float, f_end: float, noise_amt: float, seed: int) -> list[float]:
    rng = random.Random(seed)
    n = int(SR * duration)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / n
        freq = f_end + (f_start - f_end) * math.exp(-t * 10.0)
        phase += 2.0 * math.pi * freq / SR
        sub = math.sin(phase) * math.exp(-t * 5.0)
        punch = rng.uniform(-1.0, 1.0) * math.exp(-t * 24.0) * noise_amt
        out.append((sub * 0.85 + punch) * min(1.0, i / (SR * 0.003)))
    return lowpass(out, 2400.0)


def gen_glitch(duration: float, seed: int) -> list[float]:
    rng = random.Random(seed)
    n = int(SR * duration)
    out = []
    step = int(SR * 0.018)
    freq = 440.0
    for i in range(n):
        if i % step == 0:
            freq = rng.choice([180.0, 320.0, 640.0, 1280.0, 2100.0])
        t = i / SR
        env = math.exp(-t * 9.0)
        sq = 1.0 if math.sin(2.0 * math.pi * freq * t) >= 0 else -1.0
        out.append((0.5 * sq + 0.5 * rng.uniform(-1.0, 1.0)) * env * 0.55)
    return lowpass(out, 4500.0)


def gen_riser(duration: float, f0: float, f1: float, seed: int) -> list[float]:
    rng = random.Random(seed)
    n = int(SR * duration)
    out = []
    phase = 0.0
    for i in range(n):
        t = i / n
        freq = f0 * ((f1 / f0) ** (t ** 1.5))
        phase += 2.0 * math.pi * freq / SR
        env = (t ** 1.8) * (1.0 - max(0.0, (t - 0.94) / 0.06))
        tone = math.sin(phase) + 0.4 * math.sin(phase * 1.5)
        air = rng.uniform(-1.0, 1.0) * 0.35
        out.append((tone * 0.5 + air) * env * 0.7)
    return lowpass(out, 5500.0)


def gen_sting(chord: list[float], duration: float, swell: float = 0.08) -> list[float]:
    n = int(SR * duration)
    out = [0.0] * n
    for f in chord:
        for i in range(n):
            t = i / SR
            attack = min(1.0, t / swell)
            decay = math.exp(-max(0.0, t - swell) * 2.1)
            env = attack * decay
            sig = (
                math.sin(2.0 * math.pi * f * t)
                + 0.3 * math.sin(2.0 * math.pi * (f * 2.0) * t)
                + 0.12 * math.sin(2.0 * math.pi * (f * 3.0) * t)
            )
            out[i] += sig * env * (0.65 / len(chord))
    return lowpass(out, 3600.0)


def gen_room_tone(duration: float, seed: int = 99) -> list[float]:
    rng = random.Random(seed)
    n = int(SR * duration)
    # Pink-ish warm low-level ambience
    b0 = b1 = b2 = 0.0
    out = []
    for i in range(n):
        white = rng.uniform(-1.0, 1.0)
        b0 = 0.997 * b0 + white * 0.029
        b1 = 0.985 * b1 + white * 0.032
        b2 = 0.950 * b2 + white * 0.048
        sample = (b0 + b1 + b2 + white * 0.01) * 0.08
        # Smooth loop fade in/out
        fade = min(1.0, i / (SR * 0.15), (n - 1 - i) / (SR * 0.15))
        out.append(sample * fade)
    return lowpass(out, 700.0)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Regenerate Mini Studio's 19 procedural copyright-free SFX/sting WAV files."
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=OUT_ROOT,
        help=f"Output root directory (default: {OUT_ROOT})",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="List target WAV files without writing or overwriting anything.",
    )
    args = parser.parse_args()

    catalog = [
        ("whoosh/whoosh_fast.wav", gen_whoosh(0.32, 300, 2600, 250, seed=11)),
        ("whoosh/whoosh_deep.wav", gen_whoosh(0.65, 140, 1200, 120, seed=12)),
        ("whoosh/whoosh_whip.wav", gen_whoosh(0.22, 500, 4200, 400, seed=13)),
        ("pop/pop_soft.wav", gen_pop(0.11, 240, 560)),
        ("pop/pop_bubble.wav", gen_pop(0.14, 320, 880)),
        ("pop/pop_snap.wav", gen_pop(0.08, 620, 180)),
        ("ui/ui_click.wav", gen_ui_click(0.06, 1800, 75.0, 0.3)),
        ("ui/ui_tick.wav", gen_ui_click(0.045, 2600, 95.0, 0.2)),
        ("ui/ui_typewriter.wav", gen_ui_click(0.055, 1150, 85.0, 0.5)),
        ("ui/ui_chime.wav", gen_chime([523.25, 659.25, 783.99], 0.75)),
        ("impact/impact_thud.wav", gen_impact(0.42, 160, 48, 0.35, seed=21)),
        ("impact/impact_boom.wav", gen_impact(0.85, 120, 34, 0.55, seed=22)),
        ("impact/impact_glitch.wav", gen_glitch(0.24, seed=23)),
        ("riser/riser_sweep_1s.wav", gen_riser(1.0, 140, 1400, seed=31)),
        ("riser/riser_tension_2s.wav", gen_riser(2.0, 90, 1800, seed=32)),
        ("sting/sting_reveal.wav", gen_sting([261.63, 329.63, 392.00, 523.25], 1.4, swell=0.04)),
        ("sting/sting_mystery.wav", gen_sting([220.00, 261.63, 311.13, 415.30], 1.8, swell=0.14)),
        ("sting/sting_resolve.wav", gen_sting([293.66, 369.99, 440.00, 587.33], 1.5, swell=0.06)),
        ("ambience/room_tone_warm_5s.wav", gen_room_tone(5.0, seed=99)),
    ]
    if args.dry_run:
        for rel, _ in catalog:
            print(args.out_dir / rel)
        print(f"Dry-run: {len(catalog)} WAV files would be written to {args.out_dir}")
        return

    for rel, samples in catalog:
        dest = args.out_dir / rel
        write_wav(dest, samples)
    print(f"Generated {len(catalog)} procedural SFX/sting WAV files in {args.out_dir}")


if __name__ == "__main__":
    main()
