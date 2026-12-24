#!/usr/bin/env python3
"""Sample-accurate 48 kHz stereo polyphonic synthesizer for physics-sim-arcade.

Converts deterministic (t_sec, event_type, intensity, note_idx) collision logs
from engine/sim_core.py into original musical pentatonic/Dorian/Lydian WAV
tracks (zero copyrighted songs). Also generates the standalone starter SFX pack
into assets/sfx/ when executed directly.
"""

from __future__ import annotations

import argparse
import math
import os
import wave
from pathlib import Path
from typing import Iterable, Sequence, Tuple

import numpy as np

SAMPLE_RATE = 48000

# Original scale MIDI note pools (3 octaves, zero copyrighted melodies)
SCALES = {
    "pentatonic_bright": [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86, 88],
    "dorian_arcade": [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 84],
    "lydian_dream": [65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84, 86],
    "pentatonic_minor": [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86],
}


def midi_to_hz(midi_note: float) -> float:
    return 440.0 * (2.0 ** ((midi_note - 69.0) / 12.0))


def _stereo_pan(mono: np.ndarray, pan: float) -> np.ndarray:
    """Equal-power stereo panning. pan in [-1.0, 1.0]."""
    p = float(np.clip(pan, -1.0, 1.0))
    angle = (p + 1.0) * (math.pi * 0.25)
    left = mono * math.cos(angle)
    right = mono * math.sin(angle)
    return np.stack([left, right], axis=1)


def synth_marimba(freq: float, duration: float = 0.34, intensity: float = 0.85,
                  pan: float = 0.0, seed: int = 0) -> np.ndarray:
    """Warm wooden marimba/mallet voice with subtle 4th-harmonic ring & strike transient."""
    n = max(1, int(SAMPLE_RATE * duration))
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE

    # Smooth 2ms attack to prevent digital click
    attack = np.minimum(1.0, t / 0.0022)
    env_fund = attack * np.exp(-t * 10.5)
    env_h2 = attack * np.exp(-t * 24.0)
    env_h4 = attack * np.exp(-t * 42.0)

    # Slight pitch settle on initial mallet impact
    pitch_env = 1.0 + 0.008 * np.exp(-t * 140.0)
    phase = 2.0 * math.pi * freq * np.cumsum(pitch_env) / SAMPLE_RATE

    body = (
        0.78 * np.sin(phase) * env_fund
        + 0.16 * np.sin(phase * 2.0) * env_h2
        + 0.18 * np.sin(phase * 3.98) * env_h4
    )

    # Tactile wooden mallet knock (band-limited burst ~8ms)
    rng = np.random.default_rng(seed + int(freq * 10))
    noise = rng.standard_normal(n)
    knock_env = np.exp(-t * 280.0) * np.sin(2.0 * math.pi * min(freq * 3.2, 4200.0) * t)
    knock = 0.14 * (0.5 * noise * np.exp(-t * 360.0) + 0.5 * knock_env)

    mono = (body + knock) * float(np.clip(intensity, 0.1, 1.2)) * 0.55
    return _stereo_pan(mono, pan)


def synth_fm_bell(freq: float, duration: float = 0.52, intensity: float = 0.9,
                  pan: float = 0.0) -> np.ndarray:
    """Crystalline 2-operator FM glass bell voice."""
    n = max(1, int(SAMPLE_RATE * duration))
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE

    attack = np.minimum(1.0, t / 0.0018)
    carrier_env = attack * np.exp(-t * 6.8)
    mod_env = np.exp(-t * 19.0)

    mod_ratio = 2.0
    mod_index = 2.4 * mod_env
    mod_wave = mod_index * np.sin(2.0 * math.pi * (freq * mod_ratio) * t)
    carrier = np.sin(2.0 * math.pi * freq * t + mod_wave)
    shimmer = 0.22 * np.sin(2.0 * math.pi * (freq * 3.0) * t) * np.exp(-t * 16.0)

    mono = (carrier * carrier_env + shimmer) * float(np.clip(intensity, 0.1, 1.2)) * 0.44
    return _stereo_pan(mono, pan)


def synth_ring_break(root_freq: float, intensity: float = 1.0, seed: int = 11) -> np.ndarray:
    """Luminous shatter burst: warm sub-thump + staggered glass triad + crystalline sparkle."""
    duration = 0.72
    n = int(SAMPLE_RATE * duration)
    buf = np.zeros((n, 2), dtype=np.float64)
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE

    # Punchy sub-bass drop (115Hz -> 48Hz)
    sub_f = 48.0 + 72.0 * np.exp(-t * 28.0)
    sub_phase = 2.0 * math.pi * np.cumsum(sub_f) / SAMPLE_RATE
    sub = np.sin(sub_phase) * np.minimum(1.0, t / 0.003) * np.exp(-t * 14.0) * 0.34
    buf[:, 0] += sub
    buf[:, 1] += sub

    # Staggered triad FM glass chord (root, fifth, octave)
    ratios = [(1.0, -0.35, 0.0), (1.498, 0.35, 0.018), (2.0, 0.0, 0.036)]
    for mult, pan, delay in ratios:
        voice = synth_fm_bell(root_freq * mult, duration=0.62, intensity=0.72 * intensity, pan=pan)
        start = int(delay * SAMPLE_RATE)
        end = min(n, start + len(voice))
        if end > start:
            buf[start:end] += voice[: end - start]

    # High crystalline sparkle dust (filtered stereo ping cluster)
    rng = np.random.default_rng(seed + int(root_freq))
    for k in range(6):
        spark_f = root_freq * (2.5 + 0.65 * k)
        spark_t0 = int((0.008 + 0.022 * k) * SAMPLE_RATE)
        spark_len = min(n - spark_t0, int(0.16 * SAMPLE_RATE))
        if spark_len > 16:
            st = np.arange(spark_len, dtype=np.float64) / SAMPLE_RATE
            sp = np.sin(2.0 * math.pi * spark_f * st) * np.exp(-st * 34.0) * 0.09 * intensity
            pan = float(rng.uniform(-0.7, 0.7))
            buf[spark_t0 : spark_t0 + spark_len] += _stereo_pan(sp, pan)

    return buf * float(np.clip(intensity, 0.2, 1.2))


def synth_peg_tick(freq: float, intensity: float = 0.75, pan: float = 0.0,
                   seed: int = 3) -> np.ndarray:
    """Crisp tactile kalimba/wood-peg click pitched to the active scale."""
    duration = 0.16
    n = int(SAMPLE_RATE * duration)
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    attack = np.minimum(1.0, t / 0.0012)
    tone = (
        0.72 * np.sin(2.0 * math.pi * freq * t) * np.exp(-t * 28.0)
        + 0.28 * np.sin(2.0 * math.pi * (freq * 2.75) * t) * np.exp(-t * 58.0)
    ) * attack
    rng = np.random.default_rng(seed + int(freq))
    click = rng.standard_normal(n) * np.exp(-t * 480.0) * 0.12
    mono = (tone + click) * float(np.clip(intensity, 0.1, 1.1)) * 0.42
    return _stereo_pan(mono, pan)


def synth_swap_blip(freq: float, intensity: float = 0.65, pan: float = 0.0) -> np.ndarray:
    """Clean glassy sorting-bar pluck (soft triangle-sine blend, zero harsh buzz)."""
    duration = 0.095
    n = int(SAMPLE_RATE * duration)
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    env = np.minimum(1.0, t / 0.0015) * np.exp(-t * 36.0)
    # Soft triangle approximation (fundamental + gentle odd overtone)
    s1 = np.sin(2.0 * math.pi * freq * t)
    s3 = (1.0 / 9.0) * np.sin(2.0 * math.pi * (freq * 3.0) * t) * np.exp(-t * 55.0)
    mono = (s1 - s3) * env * float(np.clip(intensity, 0.1, 1.0)) * 0.32
    return _stereo_pan(mono, pan)


def synth_crowd_whoosh(freq: float = 520.0, intensity: float = 0.75,
                       pan: float = 0.0, seed: int = 19) -> np.ndarray:
    """Smooth aerodynamic flow-surge whoosh + subtle harmonic lift."""
    duration = 0.42
    n = int(SAMPLE_RATE * duration)
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    rng = np.random.default_rng(seed)

    # Low-pass filtered smooth pink-ish noise via simple moving average cascade
    raw = rng.standard_normal(n)
    k = 18
    kernel = np.ones(k, dtype=np.float64) / k
    smooth = np.convolve(raw, kernel, mode="same")
    smooth = np.convolve(smooth, kernel, mode="same")

    env = np.sin(math.pi * np.clip(t / duration, 0.0, 1.0)) ** 1.6
    # Modulate with rising resonant sine breath
    sweep_f = freq * (0.65 + 0.75 * (t / duration))
    phase = 2.0 * math.pi * np.cumsum(sweep_f) / SAMPLE_RATE
    air = smooth * env * 0.42 + np.sin(phase) * env * 0.14

    return _stereo_pan(air * float(np.clip(intensity, 0.15, 1.1)), pan)


def synth_win_fanfare(root_midi: int = 60, intensity: float = 1.0) -> np.ndarray:
    """Original bright major-9th arpeggio victory chime (4 notes + warm stereo shimmer)."""
    duration = 1.35
    n = int(SAMPLE_RATE * duration)
    buf = np.zeros((n, 2), dtype=np.float64)
    offsets = [0, 4, 7, 12, 14]  # Major 9th uplifting arpeggio
    delays = [0.0, 0.065, 0.130, 0.205, 0.275]
    pans = [-0.45, -0.2, 0.15, 0.4, 0.0]

    for semis, delay, pan in zip(offsets, delays, pans):
        f = midi_to_hz(root_midi + semis)
        bell = synth_fm_bell(f, duration=0.95, intensity=0.68 * intensity, pan=pan)
        mallet = synth_marimba(f, duration=0.45, intensity=0.52 * intensity, pan=-pan * 0.5)
        start = int(delay * SAMPLE_RATE)
        end_b = min(n, start + len(bell))
        end_m = min(n, start + len(mallet))
        buf[start:end_b] += bell[: end_b - start]
        buf[start:end_m] += mallet[: end_m - start]

    return buf


def _apply_micro_reverb(stereo: np.ndarray) -> np.ndarray:
    """Subtle clean stereo studio air using cross-fed short tap delays."""
    out = stereo.copy()
    taps = [
        (int(0.023 * SAMPLE_RATE), 0.14, True),
        (int(0.041 * SAMPLE_RATE), 0.09, False),
        (int(0.067 * SAMPLE_RATE), 0.05, True),
    ]
    n = len(stereo)
    for d, gain, swap in taps:
        if d < n:
            src = stereo[:-d, ::-1] if swap else stereo[:-d]
            out[d:] += src * gain
    return out


def _master_and_save_wav(stereo: np.ndarray, out_path: Path, peak_dbfs: float = -1.5) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    # Soft saturation safety limiter
    driven = np.tanh(stereo * 1.05) / math.tanh(1.05)
    peak = float(np.max(np.abs(driven))) if driven.size else 0.0
    target = 10.0 ** (peak_dbfs / 20.0)
    if peak > 1e-6:
        scale = min(target / peak, 1.35) if peak < target else (target / peak)
        driven = driven * scale

    pcm = np.clip(driven * 32767.0, -32768.0, 32767.0).astype(np.int16)
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(pcm.tobytes())
    return out_path


def render_events_to_wav(
    events: Sequence[Tuple[float, str, float, int]],
    duration_sec: float,
    out_path: str | Path,
    scale_name: str = "pentatonic_bright",
    seed: int = 42,
) -> Path:
    """Render exact collision event stream to a 48 kHz stereo WAV track."""
    pool = SCALES.get(scale_name, SCALES["pentatonic_bright"])
    total_samples = max(SAMPLE_RATE, int(math.ceil((duration_sec + 0.15) * SAMPLE_RATE)))
    mix = np.zeros((total_samples, 2), dtype=np.float64)

    # Gentle anti-mud density limiter for ultra-fast swap/tick bursts
    last_time_by_type: dict[str, float] = {}
    min_gap = {
        "swap_blip": 0.022,
        "peg_tick": 0.018,
        "marble_clack": 0.025,
        "crowd_exit": 0.024,
        "bounce": 0.020,
    }

    for idx, ev in enumerate(events):
        t_sec, ev_type, intensity, note_idx = float(ev[0]), str(ev[1]), float(ev[2]), int(ev[3])
        if t_sec < 0.0 or t_sec > duration_sec + 0.05:
            continue

        gap = min_gap.get(ev_type, 0.0)
        if gap > 0.0:
            prev_t = last_time_by_type.get(ev_type, -999.0)
            if t_sec - prev_t < gap:
                continue
            last_time_by_type[ev_type] = t_sec

        midi = pool[note_idx % len(pool)]
        freq = midi_to_hz(midi)
        # Deterministic pleasant stereo spread
        pan = math.sin(note_idx * 0.72 + idx * 0.19) * 0.48

        if ev_type == "bounce":
            voice = synth_marimba(freq, duration=0.32, intensity=intensity, pan=pan, seed=seed + idx)
        elif ev_type == "ring_break":
            voice = synth_ring_break(freq, intensity=intensity, seed=seed + idx)
        elif ev_type == "peg_tick":
            voice = synth_peg_tick(freq, intensity=intensity, pan=pan, seed=seed + idx)
        elif ev_type == "marble_clack":
            voice = synth_peg_tick(freq * 1.25, intensity=intensity * 0.7, pan=pan, seed=seed + idx)
        elif ev_type == "swap_blip":
            voice = synth_swap_blip(freq, intensity=intensity, pan=pan)
        elif ev_type == "crowd_exit":
            voice = synth_peg_tick(freq, intensity=intensity * 0.65, pan=pan, seed=seed + idx)
        elif ev_type == "crowd_whoosh":
            voice = synth_crowd_whoosh(freq=freq, intensity=intensity, pan=pan * 0.6, seed=seed + idx)
        elif ev_type == "win_fanfare":
            voice = synth_win_fanfare(root_midi=pool[0], intensity=intensity)
        else:
            voice = synth_marimba(freq, duration=0.25, intensity=intensity, pan=pan, seed=seed + idx)

        start = int(round(t_sec * SAMPLE_RATE))
        end = min(total_samples, start + len(voice))
        if end > start:
            mix[start:end] += voice[: end - start]

    # Trim strictly to target duration with 20ms smooth tail fade-out
    exact_n = int(round(duration_sec * SAMPLE_RATE))
    mix = _apply_micro_reverb(mix)[:exact_n]
    fade_n = min(int(0.025 * SAMPLE_RATE), len(mix))
    if fade_n > 0:
        fade = np.linspace(1.0, 0.0, fade_n, dtype=np.float64)[:, None]
        mix[-fade_n:] *= fade

    return _master_and_save_wav(mix, Path(out_path), peak_dbfs=-1.5)


def generate_starter_sfx_pack(sfx_dir: str | Path) -> list[Path]:
    """Generate the 8 original standalone 48 kHz stereo SFX WAV files."""
    out_dir = Path(sfx_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    generated: list[Path] = []

    specs = [
        ("marimba_c5.wav", synth_marimba(midi_to_hz(72), duration=0.38, intensity=0.95, pan=0.0, seed=101)),
        ("marimba_e5.wav", synth_marimba(midi_to_hz(76), duration=0.38, intensity=0.95, pan=0.0, seed=102)),
        ("marimba_g5.wav", synth_marimba(midi_to_hz(79), duration=0.38, intensity=0.95, pan=0.0, seed=103)),
        ("ring_break.wav", synth_ring_break(midi_to_hz(72), intensity=1.0, seed=201)),
        ("peg_tick.wav", synth_peg_tick(midi_to_hz(76), intensity=0.9, pan=0.0, seed=301)),
        ("swap_blip.wav", synth_swap_blip(midi_to_hz(79), intensity=0.9, pan=0.0)),
        ("crowd_whoosh.wav", synth_crowd_whoosh(freq=540.0, intensity=0.95, pan=0.0, seed=401)),
        ("win_fanfare.wav", synth_win_fanfare(root_midi=60, intensity=1.0)),
    ]

    for fname, audio in specs:
        reverbed = _apply_micro_reverb(audio)
        p = _master_and_save_wav(reverbed, out_dir / fname, peak_dbfs=-1.5)
        generated.append(p)
    return generated


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate physics-sim-arcade starter SFX WAV pack.")
    default_sfx = Path(__file__).resolve().parent.parent / "assets" / "sfx"
    parser.add_argument("--out-dir", default=str(default_sfx), help="Directory to write standalone WAV SFX.")
    args = parser.parse_args()

    paths = generate_starter_sfx_pack(args.out_dir)
    print(f"Generated {len(paths)} original 48 kHz stereo WAV SFX in {args.out_dir}:")
    for p in paths:
        size_kb = os.path.getsize(p) / 1024.0
        print(f"  - {p.name} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
