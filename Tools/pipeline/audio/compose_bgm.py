#!/usr/bin/env python3
"""Mini Studio — Multi-Genre Procedural Copyright-Free BGM Composer (Unique Every Episode).

Generates original 48 kHz stereo PCM WAV soundtracks + matching `beats.json` grid (BPM, bars,
downbeats, dramatic silence window, hero drop timestamp) with zero copyrighted samples.

Solves identical hardcoded BGM across episodes by combining:
  - 6 distinct genres: lofi_felt | tension_pulse | editorial_pizzicato | synth_funk | chiptune_groove | cinematic_ambient
  - 12 keys (C..B) x 4 scales (major, minor, dorian, phrygian)
  - Custom BPM & deterministic episode seed (unique chord progressions, basslines, motifs, percussion)
  - Built-in dramatic arc: Establish -> Develop -> Pre-Hero Silence Drop (0.5s) -> Hero Climax -> Resolve

Usage:
  python "Tools/pipeline/audio/compose_bgm.py" --genre editorial_pizzicato --key D --scale dorian ^
      --bpm 112 --duration 40 --seed 1042 --out "Project/10_project/assets/bgm.wav" ^
      --beats-out "Project/10_project/src/beats.json"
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
NOTE_INDEX = {"C": 0, "C#": 1, "DB": 1, "D": 2, "D#": 3, "EB": 3, "E": 4, "F": 5,
              "F#": 6, "GB": 6, "G": 7, "G#": 8, "AB": 8, "A": 9, "A#": 10, "BB": 10, "B": 11}
SCALES = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
    "phrygian": [0, 1, 3, 5, 7, 8, 10],
}
PROGRESSIONS = [
    [0, 5, 3, 4],
    [0, 3, 4, 0],
    [0, 2, 5, 4],
    [0, 6, 5, 4],
    [0, 4, 5, 3],
    [0, 3, 6, 4],
]
GENRES = (
    "lofi_felt",
    "tension_pulse",
    "editorial_pizzicato",
    "synth_funk",
    "chiptune_groove",
    "fm_chiptune_groove",
    "arcade_fm",
    "funk_16bit",
    "chip_fusion",
    "cozy_chip",
    "cinematic_ambient",
)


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


def synth_tone(hz: float, dur: float, timbre: str, rng: random.Random) -> np.ndarray:
    n = max(1, int(dur * SR))
    t = np.arange(n, dtype=np.float64) / SR
    phase = 2.0 * np.pi * hz * t

    if timbre == "felt_piano":
        sig = 0.65 * np.sin(phase) + 0.24 * np.sin(2 * phase) + 0.08 * np.sin(3 * phase)
        env = np.minimum(1.0, t / 0.012) * np.exp(-t * 2.8)
    elif timbre == "pizzicato":
        sig = 0.60 * np.sin(phase) + 0.30 * np.sin(2 * phase) + 0.14 * np.sin(3 * phase) + 0.06 * np.sin(4 * phase)
        env = np.minimum(1.0, t / 0.004) * np.exp(-t * 9.5)
    elif timbre == "pulse_bass":
        sig = np.tanh(1.8 * (np.sin(phase) + 0.5 * np.sin(2 * phase) + 0.25 * np.sin(3 * phase)))
        env = np.minimum(1.0, t / 0.008) * np.exp(-t * 5.2)
    elif timbre == "funk_clav":
        sig = np.sign(np.sin(phase)) * 0.35 + 0.55 * np.sin(2 * phase) + 0.25 * np.sin(3 * phase)
        env = np.minimum(1.0, t / 0.003) * np.exp(-t * 11.0)
    elif timbre == "chip_lead":
        duty = 0.25 if rng.random() < 0.5 else 0.5
        frac = (hz * t) % 1.0
        sig = np.where(frac < duty, 0.7, -0.7)
        env = np.minimum(1.0, t / 0.004) * np.exp(-t * 4.5)
    elif timbre == "chip_bass":
        frac = (hz * t) % 1.0
        sig = 2.0 * np.abs(2.0 * frac - 1.0) - 1.0  # NES triangle bass
        env = np.minimum(1.0, t / 0.005) * np.exp(-t * 3.2)
    else:  # warm_pad
        det = 1.003
        sig = 0.45 * np.sin(phase) + 0.35 * np.sin(phase * det) + 0.20 * np.sin(2 * phase)
        att = min(0.35, dur * 0.3)
        rel = min(0.4, dur * 0.35)
        env = np.minimum(1.0, t / max(0.01, att)) * np.minimum(1.0, (dur - t) / max(0.01, rel))

    fade_out = np.minimum(1.0, (n - np.arange(n)) / max(1.0, SR * 0.008))
    return sig * env * fade_out


def synth_kick(dur: float = 0.22) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    f = 46.0 + 115.0 * np.exp(-t * 28.0)
    ph = 2.0 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 14.0) * np.minimum(1.0, t / 0.002)


def synth_hat(dur: float = 0.06, seed: int = 1) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    noise = rng.uniform(-1.0, 1.0, n)
    # Simple high-pass differentiation
    hp = np.diff(noise, prepend=0.0)
    return hp * np.exp(-t * 55.0) * 0.4


def synth_snare(dur: float = 0.14, seed: int = 2) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float64) / SR
    body = np.sin(2.0 * np.pi * 190.0 * t) * np.exp(-t * 24.0) * 0.55
    snap = rng.uniform(-1.0, 1.0, n) * np.exp(-t * 30.0) * 0.45
    return body + snap


def compose(
    genre: str,
    key: str,
    scale_name: str,
    bpm: float,
    duration: float,
    seed: int,
    hero_ratio: float = 0.72,
    silence_sec: float = 0.5,
) -> tuple[np.ndarray, dict]:
    if genre in ("fm_chiptune_groove", "arcade_fm", "funk_16bit", "chip_fusion", "cozy_chip"):
        upgrades_dir = str(Path(__file__).resolve().parents[2] / "upgrades")
        if upgrades_dir not in sys.path:
            sys.path.insert(0, upgrades_dir)
        from fm_chiptune_groove import compose_fm_chiptune

        preset = "arcade_fm" if genre == "fm_chiptune_groove" else genre
        return compose_fm_chiptune(
            preset=preset,
            key=key,
            scale_name=scale_name,
            bpm=bpm,
            duration=duration,
            seed=seed,
            hero_ratio=hero_ratio,
            silence_sec=silence_sec,
        )

    rng = random.Random(seed)
    scale = SCALES[scale_name]
    root_midi = 48 + NOTE_INDEX[key.upper()]  # C3..B3 base
    prog = list(rng.choice(PROGRESSIONS))
    if rng.random() < 0.45:
        prog[2], prog[3] = prog[3], prog[2]

    beat_s = 60.0 / bpm
    bar_s = beat_s * 4.0
    n_bars = max(4, int(round(duration / bar_s)))
    actual_dur = round(n_bars * bar_s, 4)
    buf = np.zeros((int(round(actual_dur * SR)), 2), dtype=np.float64)

    hero_bar = max(2, min(n_bars - 2, int(round(n_bars * hero_ratio))))
    hero_t = round(hero_bar * bar_s, 4)
    sil_end = hero_t
    sil_start = round(max(0.0, hero_t - min(silence_sec, beat_s * 1.5)), 4)

    # Genre instrument map
    genre_cfg = {
        "lofi_felt": ("felt_piano", "warm_pad", "pulse_bass", True, 0.42),
        "tension_pulse": ("pulse_bass", "warm_pad", "pizzicato", True, 0.55),
        "editorial_pizzicato": ("pizzicato", "felt_piano", "pulse_bass", True, 0.48),
        "synth_funk": ("funk_clav", "warm_pad", "pulse_bass", True, 0.62),
        "chiptune_groove": ("chip_lead", "chip_bass", "chip_bass", True, 0.58),
        "cinematic_ambient": ("warm_pad", "felt_piano", "warm_pad", False, 0.35),
    }[genre]
    lead_timbre, pad_timbre, bass_timbre, use_drums, drum_level = genre_cfg

    # Build a unique 8-step rhythmic motif seeded per episode
    motif_steps = sorted(rng.sample(range(8), k=rng.choice([3, 4, 5])))
    motif_offsets = [rng.choice([0, 2, 4, 5, 7]) for _ in motif_steps]

    kick = synth_kick()
    snare = synth_snare(seed=seed + 10)
    hat = synth_hat(seed=seed + 20)

    beats_list = []
    for b_idx in range(n_bars * 4):
        bt = round(b_idx * beat_s, 4)
        beats_list.append({
            "index": b_idx,
            "bar": b_idx // 4,
            "beat_in_bar": (b_idx % 4) + 1,
            "is_downbeat": (b_idx % 4) == 0,
            "time": bt,
        })

    for bar in range(n_bars):
        bar_t = bar * bar_s
        deg = prog[bar % len(prog)]
        # Dramatic energy shaping across arc
        if bar == 0:
            energy = 0.62
        elif bar < hero_bar:
            energy = 0.72 + 0.25 * (bar / max(1, hero_bar))
        elif bar == hero_bar:
            energy = 1.12  # hero drop!
        elif bar == n_bars - 1:
            energy = 0.75  # resolve
        else:
            energy = 0.96

        # Chord pad (triad)
        for voice_i, chord_step in enumerate((0, 2, 4)):
            hz = midi_to_hz(scale_midi(root_midi, scale, deg + chord_step))
            pan = (-0.35, 0.0, 0.35)[voice_i]
            add_stereo(buf, bar_t, synth_tone(hz, bar_s * 0.96, pad_timbre, rng), pan=pan, gain=0.17 * energy)

        # Bassline
        bass_hz = midi_to_hz(scale_midi(root_midi - 12, scale, deg))
        bass_pattern = [0.0, 2.0] if genre != "synth_funk" else [0.0, 0.75, 1.5, 2.5, 3.25]
        for b_off in bass_pattern:
            t_note = bar_t + b_off * beat_s
            if sil_start <= t_note < sil_end:
                continue
            add_stereo(buf, t_note, synth_tone(bass_hz, beat_s * 0.9, bass_timbre, rng), pan=0.0, gain=0.28 * energy)

        # Seeded melodic motif (develops & brightens at hero bar)
        if bar >= 1:
            oct_lift = 12 if bar >= hero_bar else 0
            for st, m_deg in zip(motif_steps, motif_offsets):
                t_note = bar_t + st * (beat_s * 0.5)
                if sil_start <= t_note < sil_end:
                    continue
                hz = midi_to_hz(scale_midi(root_midi + 12 + oct_lift, scale, deg + m_deg))
                pan = rng.uniform(-0.35, 0.35)
                add_stereo(buf, t_note, synth_tone(hz, beat_s * 0.55, lead_timbre, rng), pan=pan, gain=0.22 * energy)

        # Percussion (enters bar 1+, drops out in silence, punches on hero drop)
        if use_drums and bar >= 1 and bar < n_bars - 1:
            for step in range(8):
                t_hit = bar_t + step * (beat_s * 0.5)
                if sil_start <= t_hit < sil_end:
                    continue
                if step in (0, 4) or (genre == "synth_funk" and step == 5):
                    add_stereo(buf, t_hit, kick, pan=0.0, gain=0.45 * drum_level * energy)
                if step in (2, 6):
                    add_stereo(buf, t_hit, snare, pan=0.05, gain=0.35 * drum_level * energy)
                if step % 2 == 1 or bar >= hero_bar:
                    add_stereo(buf, t_hit, hat, pan=-0.18 if step % 2 else 0.18, gain=0.25 * drum_level * energy)

    # Carve clean pre-hero dramatic silence window (with smooth 15ms fades)
    s0 = int(round(sil_start * SR))
    s1 = int(round(sil_end * SR))
    if s1 > s0 + 100:
        fade_n = min(int(0.018 * SR), (s1 - s0) // 4)
        buf[s0 : s0 + fade_n] *= np.linspace(1.0, 0.0, fade_n)[:, None]
        buf[s0 + fade_n : s1 - fade_n] = 0.0
        buf[s1 - fade_n : s1] *= np.linspace(0.0, 1.0, fade_n)[:, None]

    # Gentle stereo fade-in / fade-out + soft saturation limiter
    fin = int(0.04 * SR)
    fout = int(0.35 * SR)
    buf[:fin] *= np.linspace(0.0, 1.0, fin)[:, None]
    buf[-fout:] *= np.linspace(1.0, 0.0, fout)[:, None]
    peak = float(np.max(np.abs(buf))) or 1.0
    buf = np.tanh((buf / peak) * 1.15) * 0.86

    meta = {
        "generator": "MiniStudio compose_bgm.py (ORIGINAL_PROCEDURAL)",
        "license": "ORIGINAL_PROCEDURAL",
        "genre": genre,
        "key": f"{key.upper()} {scale_name}",
        "bpm": bpm,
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
    ap = argparse.ArgumentParser(description="Mini Studio Procedural Multi-Genre BGM Composer.")
    ap.add_argument("--genre", default="editorial_pizzicato", choices=GENRES)
    ap.add_argument("--key", default="D", choices=sorted(NOTE_INDEX.keys()))
    ap.add_argument("--scale", default="dorian", choices=sorted(SCALES.keys()))
    ap.add_argument("--bpm", type=float, default=112.0)
    ap.add_argument("--duration", type=float, default=40.0, help="Target duration in seconds (snapped to whole bars)")
    ap.add_argument("--seed", type=int, default=101, help="Unique episode seed (changes chords/motif/rhythm)")
    ap.add_argument("--hero-ratio", type=float, default=0.72, help="Position of dramatic silence + hero drop (0.5..0.9)")
    ap.add_argument("--silence", type=float, default=0.5, help="Pre-hero silence duration in seconds (default: 0.5)")
    ap.add_argument("--out", type=Path, required=True, help="Output 48kHz stereo WAV path")
    ap.add_argument("--beats-out", type=Path, default=None, help="Optional beats.json export for beat-sync-editing")
    args = ap.parse_args()

    stereo, meta = compose(
        genre=args.genre,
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
        f"OK: {args.out} ({meta['duration_s']}s, {meta['bars']} bars, {meta['genre']}, "
        f"{meta['key']} @ {meta['bpm']} BPM, drop={meta['hero_drop_s']}s, seed={meta['seed']})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
