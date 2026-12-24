#!/usr/bin/env python3
r"""
Mini Studio — Procedural Stereo 48 kHz SFX Synthesizer for `ui-native-motion`.

Generates 10 original, zero-copyright, studio-clean 48 kHz 16-bit stereo WAV
files into `SKILL/ui-native-motion/assets/sfx/`:
  1. glass_tap.wav    - Crystalline refractive glass tap
  2. notif_chime.wav  - Silky two-note liquid-glass notification interval
  3. toggle_on.wav    - Tactile damped upward toggle switch snap
  4. toggle_off.wav   - Tactile damped downward toggle switch release
  5. card_whoosh.wav  - Silky stereo bandpass glass card whoosh
  6. cursor_click.wav - Crisp mechanical dual-impulse pointer click
  7. retro_chord.wav  - Warm 90s FM electric-synth major-9th chord
  8. retro_error.wav  - Classic playful 90s double-bong dialog alert
  9. pop_in.wav       - Bouncy spring-physics bubble pop
 10. payoff_bell.wav  - Shimmering crystalline resolution triad bell

Run (zero __pycache__):
  $env:PYTHONDONTWRITEBYTECODE="1"
  python "d:\animation\Mini Studio\SKILL\ui-native-motion\engine\sfx_synth.py"
"""
from __future__ import annotations

import argparse
import math
import random
import struct
import wave
from pathlib import Path

SR = 48000
TWO_PI = 2.0 * math.pi


def _write_stereo_wav(path: Path, left: list[float], right: list[float], target_peak: float = 0.78) -> None:
    n = min(len(left), len(right))
    peak = max((max(abs(left[i]), abs(right[i])) for i in range(n)), default=1.0)
    scale = (target_peak / peak) if peak > 1e-6 else 1.0

    # Gentle 2 ms fade-in / 4 ms fade-out to guarantee zero clicks
    fade_in = min(int(0.002 * SR), n // 4)
    fade_out = min(int(0.004 * SR), n // 4)

    frames = bytearray(n * 4)
    for i in range(n):
        env = 1.0
        if fade_in > 0 and i < fade_in:
            env *= i / fade_in
        if fade_out > 0 and i >= n - fade_out:
            env *= (n - 1 - i) / fade_out
        l_val = max(-1.0, min(1.0, left[i] * scale * env))
        r_val = max(-1.0, min(1.0, right[i] * scale * env))
        struct.pack_into("<hh", frames, i * 4, int(l_val * 32767.0), int(r_val * 32767.0))

    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(frames)


def synth_glass_tap() -> tuple[list[float], list[float]]:
    dur = 0.24
    n = int(dur * SR)
    rng = random.Random(101)
    l, r = [0.0] * n, [0.0] * n
    partials = [
        (1480.0, 0.55, 22.0, -0.10),
        (2810.0, 0.34, 30.0, 0.14),
        (4340.0, 0.18, 42.0, -0.18),
        (6120.0, 0.08, 65.0, 0.12),
    ]
    for i in range(n):
        t = i / SR
        click = (rng.uniform(-1.0, 1.0) * math.exp(-t * 420.0)) * 0.28
        lv = click
        rv = click * 0.96
        for freq, amp, decay, pan in partials:
            val = amp * math.sin(TWO_PI * freq * t) * math.exp(-t * decay)
            lv += val * (1.0 - max(0.0, pan))
            rv += val * (1.0 + min(0.0, pan))
        l[i] = lv
        r[i] = rv
    return l, r


def synth_notif_chime() -> tuple[list[float], list[float]]:
    dur = 0.68
    n = int(dur * SR)
    l, r = [0.0] * n, [0.0] * n
    # F5 (698.46 Hz) -> C6 (1046.50 Hz) silky glassy bell interval
    notes = [
        (0.00, 698.46, 0.62, 6.2, -0.18),
        (0.11, 1046.50, 0.78, 4.8, 0.20),
    ]
    for i in range(n):
        t = i / SR
        lv = 0.0
        rv = 0.0
        for onset, f0, amp, decay, pan in notes:
            dt = t - onset
            if dt < 0.0:
                continue
            att = min(1.0, dt / 0.006)
            env = att * math.exp(-dt * decay)
            fm = 0.32 * math.sin(TWO_PI * f0 * 2.0 * dt) * math.exp(-dt * 16.0)
            body = math.sin(TWO_PI * f0 * dt + fm)
            shimmer = 0.22 * math.sin(TWO_PI * f0 * 3.0 * dt) * math.exp(-dt * 11.0)
            sig = amp * env * (body + shimmer)
            lv += sig * (0.55 - 0.35 * pan)
            rv += sig * (0.55 + 0.35 * pan)
        l[i] = lv
        r[i] = rv
    return l, r


def synth_toggle(up: bool) -> tuple[list[float], list[float]]:
    dur = 0.16
    n = int(dur * SR)
    rng = random.Random(202 if up else 203)
    l, r = [0.0] * n, [0.0] * n
    f_start = 360.0 if up else 760.0
    f_end = 960.0 if up else 300.0
    phase = 0.0
    for i in range(n):
        t = i / SR
        frac = min(1.0, t / 0.055)
        freq = f_start + (f_end - f_start) * (1.0 - (1.0 - frac) ** 2)
        phase += TWO_PI * freq / SR
        body = math.sin(phase) * math.exp(-t * 28.0) * 0.72
        snap = math.sin(TWO_PI * (2400.0 if up else 1650.0) * t) * math.exp(-t * 140.0) * 0.32
        tick = rng.uniform(-1.0, 1.0) * math.exp(-t * 320.0) * 0.18
        sig = body + snap + tick
        pan = 0.10 if up else -0.10
        l[i] = sig * (1.0 - max(0.0, pan))
        r[i] = sig * (1.0 + min(0.0, pan))
    return l, r


def synth_card_whoosh() -> tuple[list[float], list[float]]:
    dur = 0.42
    n = int(dur * SR)
    rng = random.Random(305)
    l, r = [0.0] * n, [0.0] * n
    # Simple 2-pole state-variable resonant bandpass swept across frequency
    lp_l = bp_l = 0.0
    lp_r = bp_r = 0.0
    q = 2.6
    for i in range(n):
        t = i / SR
        u = t / dur
        env = math.sin(math.pi * u) ** 1.6
        # Bell-shaped frequency sweep 260 -> 2400 -> 520 Hz
        fc = 260.0 + 2140.0 * (math.sin(math.pi * (u ** 0.78)) ** 2)
        f = min(0.45, 2.0 * math.sin(math.pi * fc / SR))
        noise_l = rng.uniform(-1.0, 1.0)
        noise_r = rng.uniform(-1.0, 1.0) * 0.65 + noise_l * 0.35

        hp_l = noise_l - lp_l - (bp_l / q)
        bp_l += f * hp_l
        lp_l += f * bp_l

        hp_r = noise_r - lp_r - (bp_r / q)
        bp_r += f * hp_r
        lp_r += f * bp_r

        # Subtle tonal glassy air undertone
        air = 0.10 * math.sin(TWO_PI * (340.0 + 360.0 * u) * t) * env
        pan = -0.35 + 0.70 * u
        l[i] = (bp_l * 0.85 * env + air) * (0.75 - 0.35 * pan)
        r[i] = (bp_r * 0.85 * env + air) * (0.75 + 0.35 * pan)
    return l, r


def synth_cursor_click() -> tuple[list[float], list[float]]:
    dur = 0.09
    n = int(dur * SR)
    rng = random.Random(409)
    l, r = [0.0] * n, [0.0] * n
    for i in range(n):
        t = i / SR
        # Primary press micro-switch click
        p1 = math.exp(-t * 360.0) * (0.65 * math.sin(TWO_PI * 2950.0 * t) + 0.45 * rng.uniform(-1.0, 1.0))
        # Subtle secondary release click 20 ms later
        dt2 = t - 0.020
        p2 = 0.0
        if dt2 >= 0.0:
            p2 = math.exp(-dt2 * 440.0) * (0.35 * math.sin(TWO_PI * 3600.0 * dt2) + 0.25 * rng.uniform(-1.0, 1.0))
        sig = p1 + p2
        l[i] = sig
        r[i] = sig * 0.98
    return l, r


def synth_retro_chord() -> tuple[list[float], list[float]]:
    dur = 1.05
    n = int(dur * SR)
    l, r = [0.0] * n, [0.0] * n
    # Warm 90s FM electric-piano / desktop chord (C4-E4-G4-B4-D5 arpeggiated subtly)
    voices = [
        (0.000, 261.63, 0.34, 2.8, -0.35),
        (0.025, 329.63, 0.30, 3.0, -0.15),
        (0.050, 392.00, 0.30, 3.1, 0.05),
        (0.075, 493.88, 0.28, 3.3, 0.22),
        (0.100, 587.33, 0.26, 3.6, 0.38),
    ]
    for i in range(n):
        t = i / SR
        lv = 0.0
        rv = 0.0
        for onset, f0, amp, decay, pan in voices:
            dt = t - onset
            if dt < 0.0:
                continue
            att = min(1.0, dt / 0.014)
            env = att * math.exp(-dt * decay)
            mod = 1.15 * math.sin(TWO_PI * f0 * 2.0 * dt) * math.exp(-dt * 9.0)
            sig = amp * env * (0.78 * math.sin(TWO_PI * f0 * dt + mod) + 0.22 * math.sin(TWO_PI * f0 * 3.0 * dt) * math.exp(-dt * 7.0))
            lv += sig * (0.60 - 0.35 * pan)
            rv += sig * (0.60 + 0.35 * pan)
        l[i] = lv
        r[i] = rv
    return l, r


def synth_retro_error() -> tuple[list[float], list[float]]:
    dur = 0.42
    n = int(dur * SR)
    l, r = [0.0] * n, [0.0] * n
    # Playful warm classic dialog double-bong (Eb4 + Bb4)
    hits = [(0.0, 311.13, 466.16, 1.0), (0.115, 293.66, 440.00, 0.72)]
    for i in range(n):
        t = i / SR
        lv = 0.0
        rv = 0.0
        for onset, f1, f2, gain in hits:
            dt = t - onset
            if dt < 0.0:
                continue
            env = min(1.0, dt / 0.004) * math.exp(-dt * 12.5)
            # Soft triangle-ish FM tone (classic 90s soundcard vibe)
            t1 = math.sin(TWO_PI * f1 * dt + 0.7 * math.sin(TWO_PI * f1 * 2.0 * dt) * math.exp(-dt * 18.0))
            t2 = math.sin(TWO_PI * f2 * dt) * 0.55
            sig = gain * env * (t1 + t2)
            lv += sig * 0.95
            rv += sig * 1.00
        l[i] = lv
        r[i] = rv
    return l, r


def synth_pop_in() -> tuple[list[float], list[float]]:
    dur = 0.18
    n = int(dur * SR)
    l, r = [0.0] * n, [0.0] * n
    phase = 0.0
    for i in range(n):
        t = i / SR
        freq = 220.0 + 520.0 * (1.0 - math.exp(-t * 48.0))
        phase += TWO_PI * freq / SR
        env = min(1.0, t / 0.004) * math.exp(-t * 24.0)
        sig = env * (0.82 * math.sin(phase) + 0.24 * math.sin(phase * 2.0) * math.exp(-t * 36.0))
        l[i] = sig
        r[i] = sig * 0.96
    return l, r


def synth_payoff_bell() -> tuple[list[float], list[float]]:
    dur = 1.25
    n = int(dur * SR)
    l, r = [0.0] * n, [0.0] * n
    # Shimmering crystalline C-add9 triad bell
    notes = [
        (0.00, 523.25, 0.45, 3.0, -0.25),
        (0.06, 783.99, 0.42, 2.8, 0.18),
        (0.12, 1174.66, 0.36, 2.6, -0.15),
        (0.16, 1318.51, 0.34, 2.4, 0.28),
    ]
    for i in range(n):
        t = i / SR
        lv = 0.0
        rv = 0.0
        for onset, f0, amp, decay, pan in notes:
            dt = t - onset
            if dt < 0.0:
                continue
            att = min(1.0, dt / 0.005)
            env = att * math.exp(-dt * decay)
            fm = 0.28 * math.sin(TWO_PI * f0 * 2.0 * dt) * math.exp(-dt * 14.0)
            sig = amp * env * (
                math.sin(TWO_PI * f0 * dt + fm)
                + 0.25 * math.sin(TWO_PI * f0 * 3.0 * dt) * math.exp(-dt * 8.0)
                + 0.10 * math.sin(TWO_PI * f0 * 4.01 * dt) * math.exp(-dt * 10.0)
            )
            lv += sig * (0.60 - 0.32 * pan)
            rv += sig * (0.60 + 0.32 * pan)
        l[i] = lv
        r[i] = rv
    return l, r


def generate_all(out_dir: Path) -> list[Path]:
    generators = {
        "glass_tap.wav": synth_glass_tap,
        "notif_chime.wav": synth_notif_chime,
        "toggle_on.wav": lambda: synth_toggle(True),
        "toggle_off.wav": lambda: synth_toggle(False),
        "card_whoosh.wav": synth_card_whoosh,
        "cursor_click.wav": synth_cursor_click,
        "retro_chord.wav": synth_retro_chord,
        "retro_error.wav": synth_retro_error,
        "pop_in.wav": synth_pop_in,
        "payoff_bell.wav": synth_payoff_bell,
    }
    written: list[Path] = []
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, fn in generators.items():
        l, r = fn()
        dest = out_dir / name
        _write_stereo_wav(dest, l, r)
        written.append(dest)
    return written


def main() -> int:
    default_out = Path(__file__).resolve().parent.parent / "assets" / "sfx"
    ap = argparse.ArgumentParser(description="Generate 10 original 48 kHz stereo UI Motion WAV SFX.")
    ap.add_argument("--out-dir", type=Path, default=default_out, help="Output folder for WAV files")
    args = ap.parse_args()

    files = generate_all(args.out_dir)
    print(f"OK: Generated {len(files)} procedural 48kHz stereo WAV SFX -> {args.out_dir}")
    for f in files:
        print(f"  - {f.name} ({f.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
