#!/usr/bin/env python3
"""
Mini Studio — Procedural 48 kHz Stereo Documentary SFX Pack (`fern-terrain-doc/engine/sfx_synth.py`)

Synthesizes 8 original royalty-free 48 kHz 16-bit stereo WAV sound effects into `assets/sfx/`:
  1. radar_ping.wav       — Metallic sonar/radar lock ping with stereo echo tail
  2. dossier_click.wav    — Tactile telemetry UI micro-relay click
  3. route_trace_hum.wav  — Rising electromagnetic fiber/route trace shimmer
  4. drone_whoosh.wav     — Low-altitude aerial camera flyby air displacement whoosh
  5. stat_tick.wav        — High-precision odometer/counter mechanical tick
  6. sub_impact.wav       — Deep cinema documentary sub-bass drop
  7. alert_beacon.wav     — Dual-pulse tactical chokepoint warning beacon
  8. reveal_chord.wav     — Brooding dark-documentary D-minor-9th reveal swell

Run with:
  $env:PYTHONDONTWRITEBYTECODE="1"
  & "Tools/runtimes/playwright/pw_python.cmd" "SKILL/fern-terrain-doc/engine/sfx_synth.py"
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


def _t(dur: float) -> np.ndarray:
    n = max(1, int(round(dur * SR)))
    return np.arange(n, dtype=np.float64) / SR


def _fade_edges(stereo: np.ndarray, fade_in_ms: float = 4.0, fade_out_ms: float = 18.0) -> np.ndarray:
    out = stereo.copy()
    n = out.shape[0]
    fi = min(n // 2, max(1, int(SR * fade_in_ms / 1000.0)))
    fo = min(n // 2, max(1, int(SR * fade_out_ms / 1000.0)))
    out[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    out[-fo:] *= np.linspace(1.0, 0.0, fo)[:, None]
    return out


def _stereo_delay(mono: np.ndarray, delay_l_ms: float, delay_r_ms: float, fb: float = 0.28, mix: float = 0.35) -> np.ndarray:
    n = len(mono)
    dl = max(1, int(SR * delay_l_ms / 1000.0))
    dr = max(1, int(SR * delay_r_ms / 1000.0))
    left = mono.copy()
    right = mono.copy()
    for tap in range(1, 5):
        gain = (fb ** tap) * mix
        off_l = dl * tap
        off_r = dr * tap
        if off_l < n:
            left[off_l:] += mono[: n - off_l] * gain
        if off_r < n:
            right[off_r:] += mono[: n - off_r] * gain
    return np.stack([left, right], axis=1)


def _onepole_lowpass(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    rc = 1.0 / (2.0 * math.pi * max(20.0, cutoff_hz))
    dt = 1.0 / SR
    alpha = dt / (rc + dt)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def _bandpass_fft(x: np.ndarray, low_hz: float, high_hz: float) -> np.ndarray:
    freqs = np.fft.rfftfreq(len(x), d=1.0 / SR)
    spec = np.fft.rfft(x)
    lo = 1.0 / (1.0 + (low_hz / np.maximum(freqs, 1.0)) ** 4)
    hi = 1.0 / (1.0 + (freqs / max(high_hz, low_hz + 10.0)) ** 4)
    return np.fft.irfft(spec * lo * hi, n=len(x))


def _save_wav(path: Path, stereo: np.ndarray, peak_db: float = -1.5) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # Gentle soft saturation then exact peak normalization
    x = np.tanh(stereo * 1.15)
    peak = float(np.max(np.abs(x))) + 1e-12
    target = 10.0 ** (peak_db / 20.0)
    x = np.clip(x * (target / peak), -1.0, 1.0)
    pcm = (x * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_radar_ping() -> np.ndarray:
    t = _t(1.45)
    env = np.exp(-t * 4.4) * (1.0 - np.exp(-t * 420.0))
    # Crisp metallic harmonic lock + slight upward chirp at attack
    freq = 1760.0 + 90.0 * np.exp(-t * 45.0)
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    body = (
        0.65 * np.sin(phase)
        + 0.24 * np.sin(phase * 2.003) * np.exp(-t * 7.5)
        + 0.14 * np.sin(phase * 0.5) * np.exp(-t * 3.0)
    )
    click = np.sin(2.0 * math.pi * 4100.0 * t) * np.exp(-t * 140.0) * 0.25
    mono = (body + click) * env
    stereo = _stereo_delay(mono, 115.0, 168.0, fb=0.42, mix=0.45)
    return _fade_edges(stereo, 2.0, 40.0)


def synth_dossier_click() -> np.ndarray:
    rng = np.random.default_rng(101)
    t = _t(0.18)
    # Crisp double-transient mechanical UI relay
    env1 = np.exp(-t * 85.0)
    t2 = np.maximum(0.0, t - 0.022)
    env2 = np.where(t >= 0.022, np.exp(-t2 * 110.0), 0.0)
    tone1 = np.sin(2.0 * math.pi * 2450.0 * t) * env1 * 0.55
    tone2 = np.sin(2.0 * math.pi * 780.0 * t) * np.exp(-t * 42.0) * 0.45
    tone3 = np.sin(2.0 * math.pi * 3150.0 * t2) * env2 * 0.35
    noise = _bandpass_fft(rng.standard_normal(len(t)), 1400.0, 6200.0) * np.exp(-t * 120.0) * 0.32
    mono = tone1 + tone2 + tone3 + noise
    stereo = _stereo_delay(mono, 14.0, 21.0, fb=0.18, mix=0.22)
    return _fade_edges(stereo, 1.0, 15.0)


def synth_route_trace_hum() -> np.ndarray:
    rng = np.random.default_rng(202)
    t = _t(2.2)
    env = np.sin(math.pi * np.clip(t / 2.2, 0.0, 1.0)) ** 0.75
    # Rising optical fiber telemetry shimmer
    f_sweep = 165.0 * (2.0 ** (0.85 * (t / 2.2)))
    ph_l = 2.0 * math.pi * np.cumsum(f_sweep * 0.996) / SR
    ph_r = 2.0 * math.pi * np.cumsum(f_sweep * 1.004) / SR
    shimmer = 0.5 + 0.5 * np.sin(2.0 * math.pi * 7.5 * t)
    sig_l = (0.55 * np.sin(ph_l) + 0.28 * np.sin(ph_l * 2.0) + 0.16 * np.sin(ph_l * 3.0) * shimmer)
    sig_r = (0.55 * np.sin(ph_r) + 0.28 * np.sin(ph_r * 2.0) + 0.16 * np.sin(ph_r * 3.0) * (1.0 - shimmer * 0.4))
    air = _bandpass_fft(rng.standard_normal(len(t)), 900.0, 3800.0) * 0.12
    stereo = np.stack([(sig_l + air) * env, (sig_r - air * 0.8) * env], axis=1)
    return _fade_edges(stereo, 25.0, 90.0)


def synth_drone_whoosh() -> np.ndarray:
    rng = np.random.default_rng(303)
    t = _t(1.35)
    # Asymmetric aerial camera flyby envelope peaking at 0.48s
    center = 0.48
    env = np.exp(-((t - center) / np.where(t < center, 0.24, 0.42)) ** 2)
    raw_l = rng.standard_normal(len(t))
    raw_r = rng.standard_normal(len(t))
    # Layered low-air rumble + mid-band Doppler breeze
    low_l = _bandpass_fft(raw_l, 55.0, 260.0) * 0.95
    low_r = _bandpass_fft(raw_r, 55.0, 260.0) * 0.95
    mid_l = _bandpass_fft(raw_l, 280.0, 1450.0) * 0.55
    mid_r = _bandpass_fft(raw_r, 280.0, 1450.0) * 0.55
    # Subtle sub-bass pitch dip passing overhead
    sub_f = 92.0 - 44.0 * (1.0 / (1.0 + np.exp(-(t - center) * 8.0)))
    sub = np.sin(2.0 * math.pi * np.cumsum(sub_f) / SR) * 0.55
    # Slight stereo left-to-right flyby pan
    pan = np.clip(t / 1.35, 0.0, 1.0)
    gl = np.cos(pan * math.pi * 0.35)
    gr = np.sin((pan + 0.2) * math.pi * 0.35)
    stereo = np.stack([(low_l + mid_l + sub) * env * gl, (low_r + mid_r + sub) * env * gr], axis=1)
    return _fade_edges(stereo, 18.0, 65.0)


def synth_stat_tick() -> np.ndarray:
    rng = np.random.default_rng(404)
    t = _t(0.085)
    env = np.exp(-t * 145.0)
    click = np.sin(2.0 * math.pi * 3450.0 * t) * 0.55 + np.sin(2.0 * math.pi * 1120.0 * t) * 0.35
    burst = _bandpass_fft(rng.standard_normal(len(t)), 2200.0, 7500.0) * np.exp(-t * 190.0) * 0.35
    mono = (click + burst) * env
    stereo = np.stack([mono, mono * 0.96], axis=1)
    return _fade_edges(stereo, 0.6, 8.0)


def synth_sub_impact() -> np.ndarray:
    rng = np.random.default_rng(505)
    t = _t(2.1)
    # Cinema documentary deep sub pitch drop 102 Hz -> 33 Hz
    f_drop = 33.0 + 69.0 * np.exp(-t * 7.5)
    phase = 2.0 * math.pi * np.cumsum(f_drop) / SR
    sub_env = (1.0 - np.exp(-t * 180.0)) * np.exp(-t * 1.65)
    sub = np.sin(phase) * sub_env * 0.92
    # Warm second harmonic punch + dark low-mid air impact
    punch = np.sin(phase * 2.0) * np.exp(-t * 5.2) * 0.30
    thud = _bandpass_fft(rng.standard_normal(len(t)), 45.0, 320.0) * np.exp(-t * 7.0) * 0.42
    air_l = _bandpass_fft(rng.standard_normal(len(t)), 400.0, 2200.0) * np.exp(-t * 9.5) * 0.14
    air_r = _bandpass_fft(rng.standard_normal(len(t)), 400.0, 2200.0) * np.exp(-t * 9.5) * 0.14
    stereo = np.stack([sub + punch + thud + air_l, sub + punch + thud + air_r], axis=1)
    return _fade_edges(stereo, 2.0, 80.0)


def synth_alert_beacon() -> np.ndarray:
    t = _t(1.30)
    # Crisp dual-pulse tactical chokepoint alert (t=0.0s and t=0.34s)
    p1 = (1.0 - np.exp(-t * 240.0)) * np.exp(-t * 8.5)
    t2 = np.maximum(0.0, t - 0.34)
    p2 = np.where(t >= 0.34, (1.0 - np.exp(-t2 * 240.0)) * np.exp(-t2 * 5.2), 0.0)
    env = p1 * 0.85 + p2
    sig = (
        0.62 * np.sin(2.0 * math.pi * 880.0 * t)
        + 0.28 * np.sin(2.0 * math.pi * 1318.5 * t)
        + 0.12 * np.sin(2.0 * math.pi * 440.0 * t)
    )
    mono = sig * env
    stereo = _stereo_delay(mono, 95.0, 142.0, fb=0.36, mix=0.38)
    return _fade_edges(stereo, 3.0, 45.0)


def synth_reveal_chord() -> np.ndarray:
    t = _t(2.8)
    # Brooding dark documentary D minor 9th swell (D2, A2, F3, A3, C4, E4)
    env = (1.0 - np.exp(-t * 2.8)) * np.exp(-np.maximum(0.0, t - 0.85) * 1.15)
    freqs = [73.42, 110.0, 174.61, 220.0, 261.63, 329.63]
    weights = [0.65, 0.45, 0.38, 0.30, 0.26, 0.22]
    left = np.zeros_like(t)
    right = np.zeros_like(t)
    for idx, (f, w) in enumerate(zip(freqs, weights)):
        detune = 1.0 + (idx - 2.5) * 0.0018
        vib = 1.0 + 0.0015 * np.sin(2.0 * math.pi * (0.45 + idx * 0.11) * t)
        ph_l = 2.0 * math.pi * np.cumsum(f * detune * vib) / SR
        ph_r = 2.0 * math.pi * np.cumsum(f / detune * vib) / SR
        # Warm analog filtered saw-like harmonic pair
        tone_l = np.sin(ph_l) + 0.22 * np.sin(ph_l * 2.0)
        tone_r = np.sin(ph_r) + 0.22 * np.sin(ph_r * 2.0)
        left += tone_l * w
        right += tone_r * w
    # Gentle lowpass warmth
    left = _onepole_lowpass(left, 1850.0) * env
    right = _onepole_lowpass(right, 1850.0) * env
    stereo = np.stack([left, right], axis=1)
    return _fade_edges(stereo, 35.0, 160.0)


CATALOG = {
    "radar_ping.wav": synth_radar_ping,
    "dossier_click.wav": synth_dossier_click,
    "route_trace_hum.wav": synth_route_trace_hum,
    "drone_whoosh.wav": synth_drone_whoosh,
    "stat_tick.wav": synth_stat_tick,
    "sub_impact.wav": synth_sub_impact,
    "alert_beacon.wav": synth_alert_beacon,
    "reveal_chord.wav": synth_reveal_chord,
}


def main() -> int:
    ap = argparse.ArgumentParser(description="Generate procedural 48 kHz stereo documentary SFX WAVs.")
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT, help="Destination directory for WAV files")
    args = ap.parse_args()

    args.out_dir.mkdir(parents=True, exist_ok=True)
    for filename, fn in CATALOG.items():
        data = fn()
        out_path = args.out_dir / filename
        _save_wav(out_path, data)
        dur = len(data) / SR
        print(f"OK: {out_path.name:20s} ({dur:.2f}s, 48kHz stereo)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
