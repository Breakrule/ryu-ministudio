#!/usr/bin/env python3
"""Mini Studio Upgrade — 16-Bit FM Chiptune Groove Engine (`Tools/upgrades/fm_chiptune_groove.py`).

Reusable, zero-dependency (stdlib + numpy) 48 kHz stereo procedural chiptune composer
built for viral Shorts/Reels/pixel & retro-3D animations (100% ORIGINAL_PROCEDURAL,
zero copyrighted samples or game OST transcriptions).

Design pillars:
  - 2-op FM metallic bass with syncopated octave-jump grooves (early-90s console punch)
  - Optional tight modern sine sub-bass layer (phone-speaker friendly fusion mode)
  - Rapid 16th-note shimmering chord arpeggios panned across stereo
  - Bouncy 25%/12.5% pulse lead with subtle vibrato and seeded call-and-response motif
  - Swung retro drum machine (kick, snappy snare, alternating hats, crash)
  - Built-in musical arc: Establish -> Build -> 4-step drum fill -> Silence Drop -> Hero Lift -> Resolve

Presets:
  - `arcade_fm`  (138 BPM feel): bright platformer energy, 16th arps, bouncy bass
  - `funk_16bit` (120 BPM feel): syncopated slap-FM bass, swing, tight hats
  - `chip_fusion`(132 BPM feel): 8-bit lead + modern sub-bass + rolling trap-style hats
  - `cozy_chip`  (98 BPM feel): warm triangle/FM bell chords, soft marimba-pulse motif

Standalone usage:
  python "Tools/upgrades/fm_chiptune_groove.py" --preset funk_16bit --key G --scale major ^
      --duration 36 --seed 2026 --out "Project/6_project/assets/bgm/bgm.wav" ^
      --beats-out "Project/6_project/src/beats.json"
"""

from __future__ import annotations

import argparse
import json
import math
import random
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000

NOTE_INDEX = {
    "C": 0, "C#": 1, "DB": 1, "D": 2, "D#": 3, "EB": 3, "E": 4, "F": 5,
    "F#": 6, "GB": 6, "G": 7, "G#": 8, "AB": 8, "A": 9, "A#": 10, "BB": 10, "B": 11,
}

SCALES = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "phrygian": [0, 1, 3, 5, 7, 8, 10],
}

PROGRESSIONS = [
    [0, 4, 5, 3],  # I - V - vi - IV (classic upbeat hook)
    [0, 3, 4, 4],  # I - IV - V - V
    [0, 5, 3, 4],  # I - vi - IV - V
    [0, 2, 3, 4],  # I - iii - IV - V
    [0, 6, 3, 4],  # i - VII - IV - V
    [0, 3, 5, 4],  # I - IV - vi - V
]

PRESETS = {
    "arcade_fm": {
        "default_bpm": 138.0,
        "swing": 0.04,
        "lead_duty": 0.25,
        "fm_index": 2.4,
        "fm_ratio": 2.0,
        "arp_speed": 4,          # 16th-note arps (4 steps per beat)
        "sub_layer": False,
        "trap_hats": False,
        "drum_level": 0.68,
        "bass_pattern": [(0.0, 0), (0.5, 12), (1.0, 0), (1.5, 7), (2.0, 0), (2.5, 12), (3.0, 0), (3.5, 10)],
        "kick_steps": (0, 4, 8, 12, 14),
        "snare_steps": (4, 12),
    },
    "funk_16bit": {
        "default_bpm": 120.0,
        "swing": 0.14,
        "lead_duty": 0.125,
        "fm_index": 3.4,
        "fm_ratio": 1.0,
        "arp_speed": 2,          # bouncy 8th-note chord stabs
        "sub_layer": True,
        "trap_hats": False,
        "drum_level": 0.72,
        "bass_pattern": [(0.0, 0), (0.75, 12), (1.5, 0), (2.25, 7), (2.75, 10), (3.25, 12), (3.75, 0)],
        "kick_steps": (0, 3, 6, 10, 12),
        "snare_steps": (4, 12),
    },
    "chip_fusion": {
        "default_bpm": 132.0,
        "swing": 0.05,
        "lead_duty": 0.25,
        "fm_index": 2.8,
        "fm_ratio": 2.0,
        "arp_speed": 4,
        "sub_layer": True,
        "trap_hats": True,
        "drum_level": 0.75,
        "bass_pattern": [(0.0, 0), (0.75, 0), (1.5, 12), (2.0, 0), (2.75, 7), (3.5, 12)],
        "kick_steps": (0, 6, 8, 14),
        "snare_steps": (4, 12),
    },
    "cozy_chip": {
        "default_bpm": 98.0,
        "swing": 0.10,
        "lead_duty": 0.5,
        "fm_index": 1.1,
        "fm_ratio": 2.0,
        "arp_speed": 2,
        "sub_layer": False,
        "trap_hats": False,
        "drum_level": 0.42,
        "bass_pattern": [(0.0, 0), (1.5, 7), (2.0, 0), (3.5, 12)],
        "kick_steps": (0, 8, 10),
        "snare_steps": (4, 12),
    },
}


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def scale_midi(root_midi: int, scale: list[int], degree: int) -> int:
    oct_shift, idx = divmod(degree, len(scale))
    return root_midi + oct_shift * 12 + scale[idx]


def add_stereo(buf: np.ndarray, start_s: float, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0) -> None:
    idx0 = int(round(start_s * SR))
    if idx0 >= buf.shape[0] or idx0 + len(sig) <= 0:
        return
    src_start = max(0, -idx0)
    dst_start = max(0, idx0)
    length = min(len(sig) - src_start, buf.shape[0] - dst_start)
    if length <= 0:
        return
    chunk = sig[src_start : src_start + length] * gain
    angle = (max(-1.0, min(1.0, pan)) + 1.0) * 0.25 * math.pi
    buf[dst_start : dst_start + length, 0] += chunk * math.cos(angle)
    buf[dst_start : dst_start + length, 1] += chunk * math.sin(angle)


def _fade_edges(sig: np.ndarray, att_s: float = 0.003, rel_s: float = 0.008) -> np.ndarray:
    n = len(sig)
    att_n = min(n // 2, max(1, int(att_s * SR)))
    rel_n = min(n // 2, max(1, int(rel_s * SR)))
    out = sig.copy()
    out[:att_n] *= np.linspace(0.0, 1.0, att_n)
    out[-rel_n:] *= np.linspace(1.0, 0.0, rel_n)
    return out


def synth_fm_bass(hz: float, dur: float, fm_index: float = 2.8, fm_ratio: float = 1.0, sub_layer: bool = False) -> np.ndarray:
    """2-op FM metallic slap bass inspired by 16-bit console FM chips."""
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR
    mod_env = np.exp(-t * 14.0) + 0.18
    amp_env = np.minimum(1.0, t / 0.003) * np.exp(-t * 5.2)
    mod = np.sin(2.0 * np.pi * (hz * fm_ratio) * t) * fm_index * mod_env
    carrier = np.sin(2.0 * np.pi * hz * t + mod)
    sig = np.tanh(carrier * 1.35) * amp_env
    if sub_layer:
        sub = np.sin(2.0 * np.pi * hz * 0.5 * t) * np.exp(-t * 3.8) * 0.45
        sig = sig * 0.78 + sub
    return _fade_edges(sig, 0.002, 0.009)


def synth_pulse_lead(hz: float, dur: float, duty: float = 0.25, vibrato_hz: float = 5.8, vibrato_depth: float = 0.006) -> np.ndarray:
    """Detuned retro pulse/square lead with subtle pitch vibrato."""
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR
    vib_env = np.minimum(1.0, np.maximum(0.0, (t - 0.08) / 0.12))
    freq = hz * (1.0 + np.sin(2.0 * np.pi * vibrato_hz * t) * vibrato_depth * vib_env)
    ph = np.cumsum(freq) / SR
    p1 = np.where((ph % 1.0) < duty, 0.72, -0.72)
    p2 = np.where(((ph * 1.004) % 1.0) < 0.5, 0.28, -0.28)
    env = np.minimum(1.0, t / 0.004) * (0.45 + 0.55 * np.exp(-t * 6.5))
    return _fade_edges((p1 + p2) * env, 0.002, 0.012)


def synth_arp_blip(hz: float, dur: float, duty: float = 0.25) -> np.ndarray:
    """Fast shimmering chiptune arpeggio note."""
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR
    frac = (hz * t) % 1.0
    wave_sig = np.where(frac < duty, 0.65, -0.65)
    # Blend a light triangle harmonic for warmth
    tri = 2.0 * np.abs(2.0 * frac - 1.0) - 1.0
    env = np.minimum(1.0, t / 0.002) * np.exp(-t * 16.0)
    return _fade_edges((wave_sig * 0.55 + tri * 0.45) * env, 0.001, 0.006)


def synth_fm_bell(hz: float, dur: float) -> np.ndarray:
    """Warm 2-op FM triangle/bell chord voice (used in cozy_chip & resolve)."""
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR
    mod = np.sin(2.0 * np.pi * hz * 3.0 * t) * 0.85 * np.exp(-t * 7.5)
    sig = np.sin(2.0 * np.pi * hz * t + mod) * np.exp(-t * 2.8)
    return _fade_edges(sig, 0.006, 0.025)


def synth_kick(dur: float = 0.20) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = 48.0 + 145.0 * np.exp(-t * 32.0)
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    click = np.sin(2.0 * np.pi * 1200.0 * t) * np.exp(-t * 180.0) * 0.22
    return _fade_edges(np.tanh((np.sin(ph) * np.exp(-t * 14.5) + click) * 1.25), 0.001, 0.008)


def synth_snare(dur: float = 0.14, seed: int = 2) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    body = np.sin(2.0 * np.pi * (210.0 - 55.0 * np.minimum(1.0, t / 0.06)) * t) * np.exp(-t * 26.0) * 0.55
    # Crisp 8-bit stepped noise snap
    raw = rng.uniform(-1.0, 1.0, n)
    crushed = np.repeat(raw[::3], 3)[:n]
    snap = crushed * np.exp(-t * 28.0) * 0.50
    return _fade_edges(body + snap, 0.001, 0.008)


def synth_hat(open_hat: bool = False, seed: int = 1) -> np.ndarray:
    dur = 0.14 if open_hat else 0.045
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    noise = rng.uniform(-1.0, 1.0, n)
    hp = np.diff(noise, prepend=0.0)
    decay = 24.0 if open_hat else 78.0
    return _fade_edges(hp * np.exp(-t * decay) * (0.34 if open_hat else 0.42), 0.001, 0.004)


def synth_tom(hz: float = 160.0, dur: float = 0.16) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = hz * 0.55 + hz * 0.75 * np.exp(-t * 22.0)
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    return _fade_edges(np.sin(ph) * np.exp(-t * 15.0) * 0.72, 0.001, 0.008)


def synth_crash(dur: float = 0.75, seed: int = 99) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    noise = rng.uniform(-1.0, 1.0, n)
    hp = np.diff(noise, prepend=0.0)
    return _fade_edges(hp * np.exp(-t * 4.5) * 0.28, 0.001, 0.04)


def compose_fm_chiptune(
    preset: str = "arcade_fm",
    key: str = "G",
    scale_name: str = "major",
    bpm: float | None = None,
    duration: float = 36.0,
    seed: int = 2026,
    hero_ratio: float = 0.72,
    silence_sec: float = 0.5,
) -> tuple[np.ndarray, dict]:
    if preset not in PRESETS:
        raise ValueError(f"Unknown preset '{preset}'. Choose one of: {', '.join(PRESETS.keys())}")
    cfg = PRESETS[preset]
    actual_bpm = float(bpm if bpm is not None else cfg["default_bpm"])
    rng = random.Random(seed)
    scale = SCALES[scale_name]
    root_midi = 48 + NOTE_INDEX[key.upper()]

    prog = list(rng.choice(PROGRESSIONS))
    beat_s = 60.0 / actual_bpm
    step16_s = beat_s * 0.25
    bar_s = beat_s * 4.0
    n_bars = max(4, int(round(duration / bar_s)))
    actual_dur = round(n_bars * bar_s, 4)
    buf = np.zeros((int(round(actual_dur * SR)), 2), dtype=np.float64)

    hero_bar = max(2, min(n_bars - 2, int(round(n_bars * hero_ratio))))
    hero_t = round(hero_bar * bar_s, 4)
    sil_end = hero_t
    sil_start = round(max(0.0, hero_t - min(silence_sec, beat_s * 1.4)), 4)

    swing = float(cfg["swing"])
    duty = float(cfg["lead_duty"])
    drum_level = float(cfg["drum_level"])

    def step_time(bar_idx: int, step16: int) -> float:
        base = bar_idx * bar_s + step16 * step16_s
        # Classic console groove swing on odd 16th/8th off-beats
        if step16 % 2 == 1:
            base += step16_s * swing
        return base

    # Seeded catchy call-and-response melody (16-step grid, 2-bar phrase)
    call_steps = sorted(rng.sample([0, 2, 3, 4, 6, 7, 8, 10, 12, 14], k=rng.choice([5, 6])))
    call_degs = [rng.choice([0, 2, 4, 5, 7]) for _ in call_steps]
    resp_steps = sorted(rng.sample([0, 2, 4, 6, 8, 10, 11, 12, 14], k=rng.choice([5, 6])))
    resp_degs = [rng.choice([0, 1, 2, 4, 5, 7, 9]) for _ in resp_steps]

    kick = synth_kick()
    snare = synth_snare(seed=seed + 11)
    hat_c = synth_hat(open_hat=False, seed=seed + 22)
    hat_o = synth_hat(open_hat=True, seed=seed + 33)
    crash = synth_crash(seed=seed + 44)
    toms = [synth_tom(240.0), synth_tom(185.0), synth_tom(145.0), synth_tom(112.0)]

    beats_list = []
    for b_idx in range(n_bars * 4):
        beats_list.append({
            "index": b_idx,
            "bar": b_idx // 4,
            "beat_in_bar": (b_idx % 4) + 1,
            "is_downbeat": (b_idx % 4) == 0,
            "time": round(b_idx * beat_s, 4),
        })

    for bar in range(n_bars):
        bar_t = bar * bar_s
        deg = prog[bar % len(prog)]
        is_fill_bar = (bar == hero_bar - 1)

        if bar == 0:
            energy = 0.72
        elif bar < hero_bar:
            energy = 0.80 + 0.22 * (bar / max(1, hero_bar))
        elif bar == hero_bar:
            energy = 1.15
        elif bar == n_bars - 1:
            energy = 0.82
        else:
            energy = 1.02

        # 1. Crash on opening & hero drop
        if bar in (0, hero_bar):
            add_stereo(buf, bar_t, crash, pan=0.0, gain=0.45 * energy)

        # 2. Warm chord bed on bar 0, hero drop, & cozy preset
        if preset == "cozy_chip" or bar == 0 or bar >= hero_bar:
            for vi, cstep in enumerate((0, 2, 4)):
                chz = midi_to_hz(scale_midi(root_midi, scale, deg + cstep))
                add_stereo(buf, bar_t, synth_fm_bell(chz, bar_s * 0.92), pan=(-0.38, 0.0, 0.38)[vi], gain=0.14 * energy)

        # 3. Syncopated 2-op FM octave bassline
        bass_root = scale_midi(root_midi - 12, scale, deg)
        for b_beat, semi in cfg["bass_pattern"]:
            t_note = bar_t + b_beat * beat_s
            if sil_start <= t_note < sil_end:
                continue
            bhz = midi_to_hz(bass_root + semi)
            dur_note = beat_s * (0.48 if semi >= 12 else 0.72)
            add_stereo(
                buf,
                t_note,
                synth_fm_bass(bhz, dur_note, fm_index=cfg["fm_index"], fm_ratio=cfg["fm_ratio"], sub_layer=cfg["sub_layer"]),
                pan=0.0,
                gain=0.34 * energy,
            )

        # 4. Shimmering stereo chord arpeggio (16th-note or 8th-note depending on preset)
        arp_notes = [
            scale_midi(root_midi + 12, scale, deg),
            scale_midi(root_midi + 12, scale, deg + 2),
            scale_midi(root_midi + 12, scale, deg + 4),
            scale_midi(root_midi + 12, scale, deg + 7),
        ]
        arp_step_div = 1 if cfg["arp_speed"] == 4 else 2
        for st in range(0, 16, arp_step_div):
            t_arp = step_time(bar, st)
            if sil_start <= t_arp < sil_end:
                continue
            ahz = midi_to_hz(arp_notes[(st // arp_step_div) % len(arp_notes)])
            pan = -0.36 if (st // arp_step_div) % 2 == 0 else 0.36
            arp_gain = (0.14 if bar < hero_bar else 0.18) * energy
            add_stereo(buf, t_arp, synth_arp_blip(ahz, step16_s * arp_step_div * 0.92, duty=duty), pan=pan, gain=arp_gain)

        # 5. Catchy seeded call-and-response pulse lead
        if bar >= 1 or preset == "arcade_fm":
            steps, degs = (call_steps, call_degs) if (bar % 2 == 0) else (resp_steps, resp_degs)
            oct_lift = 12 if bar >= hero_bar else 0
            for st, mdeg in zip(steps, degs):
                t_lead = step_time(bar, st)
                if sil_start <= t_lead < sil_end:
                    continue
                lhz = midi_to_hz(scale_midi(root_midi + 12 + oct_lift, scale, deg + mdeg))
                lead_gain = 0.22 * energy
                add_stereo(buf, t_lead, synth_pulse_lead(lhz, beat_s * 0.42, duty=duty), pan=0.08 * math.sin(st), gain=lead_gain)

        # 6. Swung retro drum groove + pre-drop 4-step tom/snare fill
        if is_fill_bar:
            # Play beats 1-2 normally, then punch a rising/descending 4-step tom fill into silence!
            for st in range(8):
                t_hit = step_time(bar, st)
                if sil_start <= t_hit < sil_end:
                    continue
                if st in cfg["kick_steps"]:
                    add_stereo(buf, t_hit, kick, pan=0.0, gain=0.52 * drum_level * energy)
                if st in cfg["snare_steps"]:
                    add_stereo(buf, t_hit, snare, pan=0.04, gain=0.42 * drum_level * energy)
                if st % 2 == 0:
                    add_stereo(buf, t_hit, hat_c, pan=-0.16, gain=0.26 * drum_level * energy)
            for ti in range(4):
                t_fill = bar_t + (2.0 + ti * 0.32) * beat_s
                if t_fill < sil_start:
                    add_stereo(buf, t_fill, toms[ti], pan=-0.35 + ti * 0.23, gain=0.58 * drum_level)
        else:
            for st in range(16):
                t_hit = step_time(bar, st)
                if sil_start <= t_hit < sil_end:
                    continue
                if st in cfg["kick_steps"]:
                    add_stereo(buf, t_hit, kick, pan=0.0, gain=0.55 * drum_level * energy)
                if st in cfg["snare_steps"] and bar >= 0:
                    add_stereo(buf, t_hit, snare, pan=0.04, gain=0.44 * drum_level * energy)
                # Hats: crisp off-beat opens + optional trap-style 16th rolls
                if cfg["trap_hats"] and (st % 2 == 0 or (bar >= hero_bar and st in (11, 13, 15))):
                    add_stereo(buf, t_hit, hat_c, pan=-0.2 if st % 2 else 0.2, gain=0.24 * drum_level * energy)
                elif st in (2, 6, 10, 14):
                    is_open = (st == 14 and bar % 2 == 1)
                    add_stereo(buf, t_hit, hat_o if is_open else hat_c, pan=0.18 if is_open else -0.18, gain=0.28 * drum_level * energy)

    # Carve clean pre-hero dramatic silence drop (smooth 14ms fades)
    s0 = int(round(sil_start * SR))
    s1 = int(round(sil_end * SR))
    if s1 > s0 + 100:
        fade_n = min(int(0.014 * SR), (s1 - s0) // 4)
        buf[s0 : s0 + fade_n] *= np.linspace(1.0, 0.0, fade_n)[:, None]
        buf[s0 + fade_n : s1 - fade_n] = 0.0
        buf[s1 - fade_n : s1] *= np.linspace(0.0, 1.0, fade_n)[:, None]

    # Clean loop-safe fade-in / fade-out + soft warm saturation limiter
    fin = int(0.025 * SR)
    fout = int(0.18 * SR)
    buf[:fin] *= np.linspace(0.0, 1.0, fin)[:, None]
    buf[-fout:] *= np.linspace(1.0, 0.0, fout)[:, None]
    peak = float(np.max(np.abs(buf))) or 1.0
    buf = np.tanh((buf / peak) * 1.28) * 0.88

    meta = {
        "generator": "MiniStudio Tools/upgrades/fm_chiptune_groove.py (ORIGINAL_PROCEDURAL)",
        "license": "ORIGINAL_PROCEDURAL",
        "genre": "fm_chiptune_groove",
        "preset": preset,
        "key": f"{key.upper()} {scale_name}",
        "bpm": actual_bpm,
        "seed": seed,
        "bars": n_bars,
        "duration_s": actual_dur,
        "progression_degrees": prog,
        "silence_window": {"from": sil_start, "to": sil_end},
        "hero_drop_s": hero_t,
        "downbeats": [b["time"] for b in beats_list if b["is_downbeat"]],
        "beats": beats_list,
    }
    return buf, meta


def write_stereo_wav(path: Path, stereo: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    pcm = np.clip(stereo * 32767.0, -32768, 32767).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio 16-Bit FM Chiptune Groove Composer.")
    ap.add_argument("--preset", default="arcade_fm", choices=sorted(PRESETS.keys()))
    ap.add_argument("--key", default="G", choices=sorted(NOTE_INDEX.keys()))
    ap.add_argument("--scale", default="major", choices=sorted(SCALES.keys()))
    ap.add_argument("--bpm", type=float, default=None, help="Override preset BPM")
    ap.add_argument("--duration", type=float, default=36.0, help="Target duration in seconds (snapped to whole bars)")
    ap.add_argument("--seed", type=int, default=2026)
    ap.add_argument("--hero-ratio", type=float, default=0.72)
    ap.add_argument("--silence", type=float, default=0.5)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--beats-out", type=Path, default=None)
    args = ap.parse_args()

    stereo, meta = compose_fm_chiptune(
        preset=args.preset,
        key=args.key,
        scale_name=args.scale,
        bpm=args.bpm,
        duration=args.duration,
        seed=args.seed,
        hero_ratio=args.hero_ratio,
        silence_sec=args.silence,
    )
    write_stereo_wav(args.out, stereo)
    if args.beats_out:
        args.beats_out.parent.mkdir(parents=True, exist_ok=True)
        args.beats_out.write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")

    print(
        f"OK: {args.out} ({meta['duration_s']}s, {meta['bars']} bars, {meta['preset']}, "
        f"{meta['key']} @ {meta['bpm']} BPM, drop={meta['hero_drop_s']}s, seed={meta['seed']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
