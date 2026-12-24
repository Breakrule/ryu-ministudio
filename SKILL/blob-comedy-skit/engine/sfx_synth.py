#!/usr/bin/env python3
"""
Mini Studio — Blob Comedy Skit Procedural SFX Pack Generator (`sfx_synth.py`)

Synthesizes 10 original, 100% copyright-free 48 kHz 16-bit stereo comedy WAVs
tailored to squishy bean/blob acting, speech bubbles, snap-zoom punchlines,
and tactile pastel skits.

Usage:
  PYTHONDONTWRITEBYTECODE=1 pw_python.cmd SKILL/blob-comedy-skit/engine/sfx_synth.py
  PYTHONDONTWRITEBYTECODE=1 pw_python.cmd SKILL/blob-comedy-skit/engine/sfx_synth.py --out-dir <dir>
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


def _time(dur: float) -> np.ndarray:
    n = max(1, int(round(dur * SR)))
    return np.arange(n, dtype=np.float64) / SR


def _adsr(t: np.ndarray, a: float, d: float, s: float, r: float) -> np.ndarray:
    dur = float(t[-1]) if len(t) else 0.0
    env = np.zeros_like(t)
    t_rel = max(a + d, dur - r)
    for i, x in enumerate(t):
        if x < a:
            env[i] = x / max(a, 1e-6)
        elif x < a + d:
            env[i] = 1.0 - (1.0 - s) * ((x - a) / max(d, 1e-6))
        elif x < t_rel:
            env[i] = s
        else:
            env[i] = s * max(0.0, 1.0 - (x - t_rel) / max(r, 1e-6))
    return env


def _one_pole_lp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    rc = 1.0 / (2.0 * math.pi * max(cutoff_hz, 10.0))
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def _one_pole_hp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    return x - _one_pole_lp(x, cutoff_hz)


def _soft_clip(x: np.ndarray, drive: float = 1.15) -> np.ndarray:
    return np.tanh(x * drive) / math.tanh(drive)


def _to_stereo(mono: np.ndarray, width_ms: float = 0.45, pan: float = 0.0) -> np.ndarray:
    # Subtle micro-Haas + gentle decorrelation for crisp non-monophonic polish
    delay = max(1, int(round(abs(width_ms) * 1e-3 * SR)))
    left = mono.copy()
    right = np.concatenate([np.zeros(delay, dtype=np.float64), mono[:-delay]]) if delay < len(mono) else mono.copy()
    # Blend only 18% delayed copy so mono fold-down stays punchy with zero phase comb hollowness
    l_sig = 0.86 * left + 0.14 * right
    r_sig = 0.86 * right + 0.14 * left
    pan_l = math.cos((pan + 1.0) * math.pi * 0.25)
    pan_r = math.sin((pan + 1.0) * math.pi * 0.25)
    stereo = np.stack([l_sig * pan_l * 1.414, r_sig * pan_r * 1.414], axis=1)
    # Remove any DC bias & fade endpoints cleanly
    stereo -= np.mean(stereo, axis=0, keepdims=True)
    fade = min(int(0.004 * SR), len(stereo) // 4)
    if fade > 1:
        ramp = np.linspace(0.0, 1.0, fade)
        stereo[:fade] *= ramp[:, None]
        stereo[-fade:] *= ramp[::-1, None]
    peak = float(np.max(np.abs(stereo))) if len(stereo) else 0.0
    if peak > 1e-9:
        stereo = stereo * (0.88 / peak)
    return stereo


def _write_wav(path: Path, stereo: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(stereo * 32767.0, -32768.0, 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_squish_boing() -> np.ndarray:
    """Rubbery squash-and-stretch spring bounce with organic pitch wobble."""
    t = _time(0.38)
    # Fast upward squish into damped spring wobble
    f_base = 210.0 + 290.0 * (1.0 - np.exp(-t * 24.0))
    f_wobble = 72.0 * np.exp(-t * 8.5) * np.sin(2.0 * math.pi * 15.5 * t)
    freq = np.clip(f_base + f_wobble, 90.0, 900.0)
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    body = np.sin(phase) + 0.32 * np.sin(2.0 * phase + 0.4) + 0.12 * np.sin(3.0 * phase)
    # Soft tactile belly thump at t=0
    thump = np.sin(2.0 * math.pi * np.cumsum(160.0 * np.exp(-t * 26.0) + 55.0) / SR) * np.exp(-t * 32.0)
    env = (1.0 - np.exp(-t * 140.0)) * np.exp(-t * 8.2)
    sig = _soft_clip(body * env * 0.85 + thump * 0.45)
    return _to_stereo(sig, width_ms=0.55)


def synth_blink_pip() -> np.ndarray:
    """Adorable tiny crisp eye-blink double pip."""
    t = _time(0.11)
    # Two rapid soft tonal pips (lid down + lid up)
    f1 = 980.0 + 420.0 * (1.0 - np.exp(-t * 70.0))
    p1 = 2.0 * math.pi * np.cumsum(f1) / SR
    e1 = np.exp(-((t - 0.018) / 0.012) ** 2)
    f2 = 1320.0 + 480.0 * (1.0 - np.exp(-np.maximum(0.0, t - 0.042) * 80.0))
    p2 = 2.0 * math.pi * np.cumsum(f2) / SR
    e2 = np.exp(-((t - 0.058) / 0.014) ** 2)
    sig = 0.62 * np.sin(p1) * e1 + 0.85 * np.sin(p2) * e2 + 0.16 * np.sin(2.0 * p2) * e2
    return _to_stereo(sig, width_ms=0.35, pan=0.06)


def synth_bubble_pop() -> np.ndarray:
    """Crisp speech-bubble pop with upward liquid chirp + tiny air click."""
    rng = np.random.default_rng(101)
    t = _time(0.16)
    freq = 260.0 * np.exp(np.minimum(t, 0.055) * 29.0) + 180.0 * np.exp(-t * 45.0)
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    env = np.exp(-((t - 0.022) / 0.016) ** 2) + 0.25 * np.exp(-t * 38.0)
    pop = (np.sin(phase) + 0.25 * np.sin(2.0 * phase)) * env
    snap = _one_pole_hp(rng.standard_normal(len(t)), 1800.0) * np.exp(-((t - 0.030) / 0.004) ** 2) * 0.42
    sig = _soft_clip(pop * 0.9 + snap)
    return _to_stereo(sig, width_ms=0.40)


def synth_zoom_punch() -> np.ndarray:
    """Comedic snap-zoom impact: punchy low drop + tight air whoosh + slap transient."""
    rng = np.random.default_rng(202)
    t = _time(0.36)
    # Rapid pre-whoosh into punch peak at 0.045s
    sub_f = 155.0 * np.exp(-np.maximum(0.0, t - 0.025) * 19.0) + 42.0
    sub_p = 2.0 * math.pi * np.cumsum(sub_f) / SR
    sub_env = (1.0 - np.exp(-t * 95.0)) * np.exp(-np.maximum(0.0, t - 0.025) * 9.5)
    sub = np.sin(sub_p) * sub_env

    noise = rng.standard_normal(len(t))
    whoosh = _one_pole_lp(_one_pole_hp(noise, 320.0), 2600.0) * np.exp(-((t - 0.032) / 0.024) ** 2)
    slap = _one_pole_hp(noise, 1400.0) * np.exp(-((t - 0.040) / 0.006) ** 2)
    click = np.sin(2.0 * math.pi * 620.0 * t) * np.exp(-((t - 0.040) / 0.008) ** 2)
    sig = _soft_clip(sub * 1.15 + whoosh * 0.55 + slap * 0.72 + click * 0.45, drive=1.45)
    return _to_stereo(sig, width_ms=0.70)


def synth_phone_ping() -> np.ndarray:
    """Original bright pastel two-note chime (C6 -> G6), zero copyrighted motifs."""
    t = _time(0.52)
    notes = [(0.0, 1046.50, 0.24), (0.095, 1567.98, 0.38)]
    sig = np.zeros_like(t)
    for start, f0, dec in notes:
        u = np.maximum(0.0, t - start)
        mask = (t >= start).astype(np.float64)
        env = mask * (1.0 - np.exp(-u * 260.0)) * np.exp(-u / (dec * 0.42))
        tone = (
            1.00 * np.sin(2.0 * math.pi * f0 * u)
            + 0.28 * np.sin(2.0 * math.pi * (2.0 * f0) * u) * np.exp(-u * 14.0)
            + 0.12 * np.sin(2.0 * math.pi * (3.01 * f0) * u) * np.exp(-u * 22.0)
        )
        sig += tone * env * 0.6
    return _to_stereo(_soft_clip(sig), width_ms=0.65, pan=-0.05)


def synth_sweat_drop() -> np.ndarray:
    """Anime comedic sweat-drop plink (slide down -> bouncy liquid bloop)."""
    t = _time(0.28)
    # Initial subtle slide then liquid upward plop
    slide_mask = (t < 0.10).astype(np.float64)
    f_slide = 780.0 - 340.0 * (t / 0.10)
    p_slide = 2.0 * math.pi * np.cumsum(f_slide) / SR
    s1 = np.sin(p_slide) * slide_mask * np.exp(-((t - 0.045) / 0.032) ** 2) * 0.45

    u = np.maximum(0.0, t - 0.085)
    bloop_mask = (t >= 0.085).astype(np.float64)
    f_bloop = 440.0 + 980.0 * (1.0 - np.exp(-u * 38.0))
    p_bloop = 2.0 * math.pi * np.cumsum(f_bloop) / SR
    e_bloop = bloop_mask * (1.0 - np.exp(-u * 180.0)) * np.exp(-u * 22.0)
    s2 = (np.sin(p_bloop) + 0.2 * np.sin(2.0 * p_bloop)) * e_bloop * 0.95
    return _to_stereo(_soft_clip(s1 + s2), width_ms=0.45, pan=0.08)


def synth_alarm_beep() -> np.ndarray:
    """Retro bedside alarm double-chirp with tiny metallic bell shimmer."""
    t = _time(0.56)
    sig = np.zeros_like(t)
    pulses = [0.02, 0.14, 0.28, 0.40]
    for p0 in pulses:
        u = np.maximum(0.0, t - p0)
        gate = ((t >= p0) & (t < p0 + 0.085)).astype(np.float64)
        env = gate * np.minimum(1.0, u / 0.005) * np.minimum(1.0, np.maximum(0.0, (p0 + 0.085 - t) / 0.008))
        # Crisp clock chirp (fundamental + odd harmonics softly filtered)
        f = 1960.0
        tone = (
            0.75 * np.sin(2.0 * math.pi * f * u)
            + 0.24 * np.sin(2.0 * math.pi * (3.0 * f) * u)
            + 0.14 * np.sin(2.0 * math.pi * 2840.0 * u) * np.exp(-u * 24.0)
        )
        sig += tone * env * 0.72
    sig = _one_pole_lp(sig, 5800.0)
    return _to_stereo(_soft_clip(sig), width_ms=0.35)


def synth_sad_trombone_blip() -> np.ndarray:
    """Cute mini comedic 4-step brassy sigh ('wah-wah-wah-waaaah')."""
    t = _time(1.15)
    steps = [
        (0.00, 0.20, 293.66, 293.66, 0.0),   # D4
        (0.22, 0.42, 277.18, 277.18, 0.0),   # Db4
        (0.44, 0.64, 261.63, 261.63, 0.0),   # C4
        (0.66, 1.12, 246.94, 218.00, 1.0),   # B3 drooping with vibrato
    ]
    sig = np.zeros_like(t)
    for s0, s1, f_start, f_end, has_vib in steps:
        mask = (t >= s0) & (t <= s1)
        idx = np.where(mask)[0]
        if len(idx) == 0:
            continue
        u = t[idx] - s0
        dur = max(s1 - s0, 1e-4)
        frac = u / dur
        f = f_start + (f_end - f_start) * (frac ** 1.4)
        if has_vib:
            f = f * (1.0 + 0.018 * np.sin(2.0 * math.pi * 5.8 * u) * np.minimum(1.0, u * 4.0))
        phase = 2.0 * math.pi * np.cumsum(f) / SR
        # Warm muted-brass harmonic stack
        wah = 0.55 + 0.45 * np.sin(math.pi * np.minimum(1.0, frac * 1.15))
        tone = (
            1.00 * np.sin(phase)
            + 0.55 * wah * np.sin(2.0 * phase)
            + 0.30 * wah * np.sin(3.0 * phase)
            + 0.14 * wah * np.sin(4.0 * phase)
        )
        env = _adsr(u, 0.018, 0.04, 0.80, 0.06 if not has_vib else 0.16)
        sig[idx] += tone * env * 0.55
    sig = _one_pole_lp(sig, 2400.0)
    return _to_stereo(_soft_clip(sig), width_ms=0.60)


def synth_rimshot_snap() -> np.ndarray:
    """Punchy comedy rimshot ('ba-dum-tss!')."""
    rng = np.random.default_rng(303)
    t = _time(0.72)
    noise = rng.standard_normal(len(t))

    # Hit 1 (t=0.00): crisp snare + wood rim
    u1 = t
    snare_body = np.sin(2.0 * math.pi * np.cumsum(210.0 * np.exp(-u1 * 32.0) + 115.0) / SR) * np.exp(-u1 * 28.0)
    snare_wire = _one_pole_hp(noise, 1900.0) * np.exp(-u1 * 24.0) * 0.65
    hit1 = snare_body * 0.75 + snare_wire

    # Hit 2 (t=0.14): bouncy floor tom
    u2 = np.maximum(0.0, t - 0.14)
    m2 = (t >= 0.14).astype(np.float64)
    tom = np.sin(2.0 * math.pi * np.cumsum(145.0 * np.exp(-u2 * 18.0) + 74.0) / SR) * np.exp(-u2 * 14.0) * m2 * 0.95

    # Hit 3 (t=0.29): bright sparkling hi-hat / crash sizzle
    u3 = np.maximum(0.0, t - 0.29)
    m3 = (t >= 0.29).astype(np.float64)
    metallic = (
        np.sin(2.0 * math.pi * 4120.0 * u3)
        + np.sin(2.0 * math.pi * 5890.0 * u3)
        + np.sin(2.0 * math.pi * 7430.0 * u3)
    ) * 0.14
    hat = (_one_pole_hp(noise, 4600.0) * 0.78 + metallic) * np.exp(-u3 * 7.8) * m3

    sig = _soft_clip(hit1 + tom + hat, drive=1.25)
    return _to_stereo(sig, width_ms=0.50)


def synth_sigh_whoosh() -> np.ndarray:
    """Comedic gentle deflate/exhale whoosh for melting or tired deadpan beats."""
    rng = np.random.default_rng(404)
    t = _time(0.58)
    raw = rng.standard_normal(len(t))
    # Blend two filtered noise bands across time to imitate a warm descending exhale
    hi_band = _one_pole_lp(_one_pole_hp(raw, 700.0), 2200.0)
    lo_band = _one_pole_lp(_one_pole_hp(raw, 180.0), 680.0)
    morph = np.clip(t / 0.52, 0.0, 1.0)
    breath = (1.0 - morph) * hi_band * 0.85 + morph * lo_band * 1.15
    # Very gentle descending breathy vocal formant hum
    f_hum = 340.0 - 150.0 * morph
    hum = np.sin(2.0 * math.pi * np.cumsum(f_hum) / SR) * 0.16
    env = (1.0 - np.exp(-t * 22.0)) * np.exp(-np.maximum(0.0, t - 0.08) * 5.2)
    sig = _soft_clip((breath + hum) * env * 1.4)
    return _to_stereo(sig, width_ms=0.80)


PACK = {
    "squish_boing.wav": synth_squish_boing,
    "blink_pip.wav": synth_blink_pip,
    "bubble_pop.wav": synth_bubble_pop,
    "zoom_punch.wav": synth_zoom_punch,
    "phone_ping.wav": synth_phone_ping,
    "sweat_drop.wav": synth_sweat_drop,
    "alarm_beep.wav": synth_alarm_beep,
    "sad_trombone_blip.wav": synth_sad_trombone_blip,
    "rimshot_snap.wav": synth_rimshot_snap,
    "sigh_whoosh.wav": synth_sigh_whoosh,
}


def generate_all(out_dir: Path = DEFAULT_OUT) -> list[Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for fname, fn in PACK.items():
        wav_path = out_dir / fname
        _write_wav(wav_path, fn())
        written.append(wav_path)
    return written


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate Blob Comedy Skit 48kHz stereo procedural SFX pack.")
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT, help="Destination directory for WAV files.")
    args = parser.parse_args()
    written = generate_all(args.out_dir)
    print(f"Generated {len(written)} 48kHz stereo comedy SFX WAVs in {args.out_dir}:")
    for p in written:
        print(f"  - {p.name} ({p.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
