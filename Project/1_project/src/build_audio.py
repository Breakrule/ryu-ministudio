#!/usr/bin/env python3
"""Generate mood-adaptive Sumba-inspired documentary BGM, subtle editorial transition SFX,
and broadcast-mastered (-14.5 LUFS, 48kHz stereo, 154.000s exact) master_audio.wav
with sidechain ducking under Project/1_project/assets/voiceover.mp3.
"""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path(r"d:\animation\Mini Studio")
PROJ = ROOT / "Project" / "1_project"
ASSETS = PROJ / "assets"
VO_MP3 = ASSETS / "voiceover.mp3"
BGM_WAV = ASSETS / "bgm_sumba_editorial.wav"
SFX_MIX_WAV = ASSETS / "sfx_track.wav"
MASTER_WAV = ASSETS / "master_audio.wav"

SR = 48000
DUR = 154.0  # 150.98775s VO + 1.0s intro + 2.01225s outro -> exact 154s (4620 frames @ 30fps)


def write_wav_stereo(path: Path, left: list[float], right: list[float]):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        buf = bytearray(len(left) * 4)
        idx = 0
        for l_val, r_val in zip(left, right):
            li = int(max(-1.0, min(1.0, l_val)) * 32767)
            ri = int(max(-1.0, min(1.0, r_val)) * 32767)
            struct.pack_into("<hh", buf, idx, li, ri)
            idx += 4
        wf.writeframes(buf)


def build_bgm_and_sfx():
    """Synthesize warm pentatonic/ethno-editorial documentary BGM + exact scene transition SFX."""
    import numpy as np

    n = int(SR * DUR)
    t = np.arange(n, dtype=np.float64) / SR

    # --- 1. Mood-Adaptive Documentary Pad + Gentle Plucked Pentatonic Motif ---
    # 3 musical acts matching visual palette shifts:
    #   Act 1 (0..50.2s)   : Warm D-major pentatonic (D, E, F#, A, B) — sunlit Sumba heritage
    #   Act 2 (50.2..126.8s): Deep D-minor/Dorian indigo tension (D, F, G, A, C) — conflict & law
    #   Act 3 (126.8..154s) : Warm D-major / add9 sunrise resolution — humanity & future
    act1_w = np.clip(1.0 - (t - 48.5) / 3.5, 0.0, 1.0)
    act3_w = np.clip((t - 119.5) / 4.0, 0.0, 1.0)
    act2_w = np.clip(1.0 - act1_w - act3_w, 0.0, 1.0)

    # Warm cello/pad foundation (D2=73.42, A2=110.0, D3=146.83, F#3=185.0 / F3=174.61, A3=220.0)
    lfo1 = 0.78 + 0.22 * np.sin(2 * np.pi * 0.14 * t)
    lfo2 = 0.82 + 0.18 * np.sin(2 * np.pi * 0.21 * t + 1.1)

    pad_warm = (
        0.24 * np.sin(2 * np.pi * 73.42 * t)
        + 0.18 * np.sin(2 * np.pi * 110.0 * t + 0.4)
        + 0.16 * np.sin(2 * np.pi * 146.83 * t + 0.9) * lfo1
        + 0.12 * np.sin(2 * np.pi * 185.00 * t + 1.5) * lfo2
        + 0.08 * np.sin(2 * np.pi * 220.00 * t + 2.1)
    )
    pad_tense = (
        0.26 * np.sin(2 * np.pi * 65.41 * t)          # C2/D2 low anchor
        + 0.20 * np.sin(2 * np.pi * 73.42 * t + 0.3)
        + 0.15 * np.sin(2 * np.pi * 174.61 * t + 0.7) * lfo1  # F3 minor third
        + 0.12 * np.sin(2 * np.pi * 196.00 * t + 1.2) * lfo2  # G3 suspended
        + 0.07 * np.sin(2 * np.pi * 261.63 * t + 1.9)         # C4
    )
    pad_resolve = (
        0.22 * np.sin(2 * np.pi * 73.42 * t)
        + 0.17 * np.sin(2 * np.pi * 110.00 * t + 0.2)
        + 0.16 * np.sin(2 * np.pi * 185.00 * t + 0.8) * lfo1
        + 0.13 * np.sin(2 * np.pi * 220.00 * t + 1.4) * lfo2
        + 0.10 * np.sin(2 * np.pi * 293.66 * t + 2.0)         # D4 warm upper glow
        + 0.07 * np.sin(2 * np.pi * 329.63 * t + 2.5)         # E4 add9 hopeful shine
    )

    pad_l = act1_w * pad_warm + act2_w * pad_tense + act3_w * pad_resolve
    pad_r = (
        act1_w * (pad_warm * 0.94 + 0.06 * np.sin(2 * np.pi * 293.66 * t))
        + act2_w * (pad_tense * 0.94 + 0.06 * np.sin(2 * np.pi * 130.81 * t))
        + act3_w * (pad_resolve * 0.95 + 0.05 * np.sin(2 * np.pi * 369.99 * t))
    )

    # Gentle acoustic plucked motif (Sumba jungga / harp-like warm plucked notes on 80 BPM grid -> 0.75s/beat)
    pluck_l = np.zeros(n, dtype=np.float64)
    pluck_r = np.zeros(n, dtype=np.float64)
    beat_sec = 0.75
    warm_notes = [293.66, 329.63, 369.99, 440.00, 493.88, 440.00, 369.99, 329.63]
    tense_notes = [293.66, 261.63, 220.00, 261.63, 349.23, 329.63, 293.66, 220.00]
    hope_notes = [293.66, 369.99, 440.00, 587.33, 493.88, 440.00, 369.99, 440.00]

    step_idx = 0
    cur_t = 0.6
    while cur_t < DUR - 3.5:
        if cur_t < 50.0:
            freq = warm_notes[step_idx % len(warm_notes)]
            amp = 0.14 if step_idx % 2 == 0 else 0.08
        elif cur_t < 120.5:
            # Sparser, lower contemplative pulse in conflict/law acts
            if step_idx % 2 != 0:
                cur_t += beat_sec
                step_idx += 1
                continue
            freq = tense_notes[(step_idx // 2) % len(tense_notes)] * 0.75
            amp = 0.11
        else:
            freq = hope_notes[step_idx % len(hope_notes)]
            amp = 0.15 if step_idx % 2 == 0 else 0.09

        start_i = int(cur_t * SR)
        plen = int(1.6 * SR)
        end_i = min(n, start_i + plen)
        lt = np.arange(end_i - start_i, dtype=np.float64) / SR
        env = np.minimum(1.0, lt / 0.012) * np.exp(-lt * 3.1)
        tone = (
            np.sin(2 * np.pi * freq * lt)
            + 0.35 * np.sin(2 * np.pi * freq * 2.0 * lt) * np.exp(-lt * 5.0)
            + 0.12 * np.sin(2 * np.pi * freq * 3.0 * lt) * np.exp(-lt * 8.0)
        ) * env * amp
        pan = 0.38 if step_idx % 2 == 0 else 0.62
        pluck_l[start_i:end_i] += tone * (1.0 - pan * 0.45)
        pluck_r[start_i:end_i] += tone * (0.55 + pan * 0.45)
        cur_t += beat_sec
        step_idx += 1

    # Soft muted frame-drum pulse on bar starts during Act 1 & Act 2 (subtle documentary heartbeat)
    drum = np.zeros(n, dtype=np.float64)
    bar_t = 1.5
    while bar_t < DUR - 5.0:
        si = int(bar_t * SR)
        dlen = int(0.35 * SR)
        ei = min(n, si + dlen)
        lt = np.arange(ei - si, dtype=np.float64) / SR
        pitch = 92.0 * np.exp(-lt * 11.0) + 54.0
        phase = 2 * np.pi * np.cumsum(pitch) / SR
        hit = np.sin(phase) * np.exp(-lt * 12.0) * 0.12
        drum[si:ei] += hit
        bar_t += 3.0

    # Fade in (1.2s) & graceful outro fade (3.2s)
    fade_in = np.clip(t / 1.2, 0.0, 1.0)
    fade_out = np.clip((DUR - t) / 3.2, 0.0, 1.0)
    env_all = fade_in * fade_out

    bgm_l = (pad_l * 0.46 + pluck_l * 0.72 + drum * 0.55) * env_all
    bgm_r = (pad_r * 0.46 + pluck_r * 0.72 + drum * 0.55) * env_all
    write_wav_stereo(BGM_WAV, bgm_l.tolist(), bgm_r.tolist())

    # --- 2. Subtle Organic Editorial SFX Track (Zero harsh beeps!) ---
    rng = np.random.default_rng(14001)
    sfx_l = np.zeros(n, dtype=np.float64)
    sfx_r = np.zeros(n, dtype=np.float64)

    def add_whoosh(t0: float, dur_s: float = 0.45, gain: float = 0.24, pan: float = 0.5):
        si = int(t0 * SR)
        cnt = int(dur_s * SR)
        ei = min(n, si + cnt)
        if ei <= si:
            return
        lt = np.arange(ei - si, dtype=np.float64) / SR
        wn = rng.uniform(-1.0, 1.0, ei - si)
        # Smooth bandpass-like air sweep via moving average difference
        k1 = np.ones(48) / 48.0
        k2 = np.ones(160) / 160.0
        sw = np.convolve(wn, k1, mode="same") - np.convolve(wn, k2, mode="same")
        env = np.sin(np.pi * lt / dur_s) ** 1.6
        sig = sw * env * gain * 2.4
        sfx_l[si:ei] += sig * (1.2 - pan * 0.4)
        sfx_r[si:ei] += sig * (0.8 + pan * 0.4)

    def add_soft_thump(t0: float, freq0: float = 118.0, gain: float = 0.28):
        si = int(t0 * SR)
        cnt = int(0.32 * SR)
        ei = min(n, si + cnt)
        if ei <= si:
            return
        lt = np.arange(ei - si, dtype=np.float64) / SR
        f = freq0 * np.exp(-lt * 10.0) + 48.0
        sig = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-lt * 11.0) * gain
        sfx_l[si:ei] += sig
        sfx_r[si:ei] += sig

    # Soft warm paper-hinge flaps & transitions locked to exact 11-shot 2.5D pop-up choreography (+0.50s VO offset)
    scene_cuts = [0.20, 7.25, 13.55, 16.75, 21.30, 24.85, 42.90, 50.05, 65.80, 76.60, 82.65, 109.90, 112.40, 121.30, 125.80, 145.40]
    for i, ct in enumerate(scene_cuts):
        add_whoosh(ct, dur_s=0.34 + (i % 3) * 0.06, gain=0.18, pan=0.35 if i % 2 == 0 else 0.65)

    # Warm low paper-settle thumps on key dramatic hinge beats
    key_stamps = [7.40, 43.10, 54.30, 56.10, 57.70, 78.60, 87.40, 91.80, 97.25, 102.05, 112.55, 125.95]
    for st in key_stamps:
        add_soft_thump(st, freq0=106.0, gain=0.20)

    write_wav_stereo(SFX_MIX_WAV, sfx_l.tolist(), sfx_r.tolist())
    print("Synthesized BGM + SFX tracks ->", BGM_WAV.name, SFX_MIX_WAV.name)


def mix_master():
    """Sidechain-duck BGM under voiceover (+1.0s delay), layer SFX, and normalize to -14.5 LUFS."""
    fade_st = DUR - 2.5
    fc = (
        f"[0:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
        f"highpass=f=75,acompressor=threshold=-18dB:ratio=2.8:attack=10:release=120,"
        f"adelay=500|500,apad=whole_dur={DUR:.3f},atrim=0:{DUR:.3f},asetpts=PTS-STARTPTS,"
        f"asplit=2[vo_sc][vo_main];"
        f"[1:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
        f"atrim=0:{DUR:.3f},asetpts=PTS-STARTPTS,volume=-14.5dB,"
        f"afade=t=out:st={fade_st:.3f}:d=2.5[bgm_raw];"
        f"[bgm_raw][vo_sc]sidechaincompress=threshold=0.025:ratio=5.5:attack=25:release=360[bgm_duck];"
        f"[2:a]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo,"
        f"atrim=0:{DUR:.3f},asetpts=PTS-STARTPTS,volume=-6.0dB[sfx];"
        f"[vo_main][bgm_duck][sfx]amix=inputs=3:duration=first:dropout_transition=0:normalize=0,"
        f"atrim=0:{DUR:.3f},loudnorm=I=-14.5:TP=-1.5:LRA=7[out]"
    )
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", str(VO_MP3),
        "-i", str(BGM_WAV),
        "-i", str(SFX_MIX_WAV),
        "-filter_complex", fc,
        "-map", "[out]",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(MASTER_WAV),
    ]
    subprocess.run(cmd, check=True)
    # Verify exact duration & loudness
    dur_out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(MASTER_WAV),
    ], text=True).strip()
    qc = subprocess.run([
        "ffmpeg", "-i", str(MASTER_WAV),
        "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=7:print_format=summary",
        "-f", "null", "-",
    ], capture_output=True, text=True)
    print(f"MASTER_WAV: {MASTER_WAV} | dur={dur_out}s")
    for ln in qc.stderr.splitlines():
        if any(k in ln for k in ("Input Integrated", "Input True Peak", "Input LRA")):
            print("  AUDIO QC:", ln.strip())


if __name__ == "__main__":
    build_bgm_and_sfx()
    mix_master()
