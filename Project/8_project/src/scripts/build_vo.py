#!/usr/bin/env python3
"""Generate bar-locked English VO segments via edge-tts, assemble vo-master.wav,
and extract real word timestamps using faster-whisper (NumPy 16kHz input)."""

from __future__ import annotations

import array
import asyncio
import json
import subprocess
import wave
from pathlib import Path

import edge_tts
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
BUILD_VO = ROOT.parent / "build" / "vo_clips"
AUDIO_OUT = ROOT / "assets" / "audio"
ASSETS_MIRROR = ROOT.parent / "assets"
VOICE = "en-US-ChristopherNeural"
RATE = "+10%"
PITCH = "-1Hz"
TOTAL_DUR = 55.000
SR = 48000

# Exact bar-locked layout @ 96 BPM (1 beat = 0.625s, 1 bar = 2.500s, 22 bars = 55.000s)
SEGMENTS = [
    {
        "id": "vo-01-hook",
        "start": 0.156,  # bar 0 + 1/16
        "max_end": 5.850,
        "text": "Beneath Turkey lies Derinkuyu—18 levels carved 280 feet underground for 20,000 people.",
        "tts": "Beneath Turkey lies Derinkuyu, eighteen levels carved two hundred eighty feet underground for twenty thousand people.",
    },
    {
        "id": "vo-02-co2",
        "start": 5.938,  # bar 2.375
        "max_end": 11.150,
        "text": "Seal the air shafts, and carbon dioxide turns the lower levels unbreathable in four hours.",
        "tts": "Seal the air shafts, and carbon dioxide turns the lower levels unbreathable in four hours.",
    },
    {
        "id": "vo-03-siege",
        "start": 11.406,  # bar 4.5 + 1/16 (Scene 2 starts at 11.250)
        "max_end": 14.800,
        "text": "An invading army surrounds them. You're the general.",
        "tts": "An invading army surrounds them. You're the general.",
    },
    {
        "id": "vo-04-targets",
        "start": 14.844,  # bar 5.9375
        "max_end": 22.450,
        "text": "Three weak points appear: A, the entrances. B, the air vents. C, the water well. Which one do you hit?",
        "tts": "Three weak points appear: A, the entrances; B, the air vents; C, the water well. Which one do you hit?",
    },
    # 22.500 -> 25.625 (5 exact beats @ 96 BPM = 3.125s): pure rhythmic tactical countdown ticks 5-4-3-2-1!
    {
        "id": "vo-05-testA",
        "start": 25.781,  # bar 10.25 + 1/16 (Scene 3 starts at 25.625)
        "max_end": 32.400,
        "text": "Target A fails. 500-kilogram stone doors roll shut from inside narrow single-file tunnels.",
        "tts": "Target A fails. Five hundred kilogram stone doors roll shut from inside narrow single-file tunnels.",
    },
    {
        "id": "vo-06-testB",
        "start": 32.500,  # bar 13.0
        "max_end": 38.000,
        "text": "Target B fails. Over 50 hidden shafts under boulders reroute fresh air automatically.",
        "tts": "Target B fails. Over fifty hidden shafts under boulders reroute fresh air automatically.",
    },
    {
        "id": "vo-07-leadC",
        "start": 38.125,  # bar 15.25
        "max_end": 39.250,
        "text": "And Target C?",
        "tts": "And Target C?",
    },
    # 39.375 -> 40.000 (0.625s): TOTAL PRE-PAYOFF SILENCE DROP (zero VO, zero BGM)!
    {
        "id": "vo-08-payoffC",
        "start": 40.156,  # bar 16.0 + 1/16 (immediately after 40.000 hero impact hit!)
        "max_end": 47.400,
        "text": "The deepest water wells never even opened to the surface—tapping groundwater 200 feet down inside volcanic rock.",
        "tts": "The deepest water wells never even opened to the surface, tapping groundwater two hundred feet down inside volcanic rock.",
    },
    {
        "id": "vo-09-cta",
        "start": 47.656,  # bar 19.0 + 1/16 (Scene 4 starts at 47.500)
        "max_end": 53.700,
        "text": "Comment A, B, or C—which one did you pick? Watch the full forensic breakdown below.",
        "tts": "Comment A, B, or C... which one did you pick? Watch the full forensic breakdown below.",
    },
]


def run(cmd: list[str]) -> str:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"Command failed: {' '.join(cmd)}\n{r.stderr[-800:]}")
    return r.stdout


def probe_dur(wav_path: Path) -> float:
    out = run([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(wav_path),
    ]).strip()
    return float(out)


async def synth_all() -> None:
    BUILD_VO.mkdir(parents=True, exist_ok=True)
    AUDIO_OUT.mkdir(parents=True, exist_ok=True)
    ASSETS_MIRROR.mkdir(parents=True, exist_ok=True)

    any_over = False
    for seg in SEGMENTS:
        raw_mp3 = BUILD_VO / f"{seg['id']}_raw.mp3"
        clean_wav = BUILD_VO / f"{seg['id']}.wav"
        comm = edge_tts.Communicate(seg["tts"], voice=VOICE, rate=RATE, pitch=PITCH)
        await comm.save(str(raw_mp3))
        run([
            "ffmpeg", "-y", "-hide_banner", "-i", str(raw_mp3),
            "-af", "silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,silenceremove=start_periods=1:start_threshold=-45dB:detection=peak,areverse,highpass=f=75,acompressor=threshold=-18dB:ratio=3:attack=8:release=80,alimiter=limit=0.92",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(clean_wav),
        ])
        dur = probe_dur(clean_wav)
        seg["dur"] = round(dur, 4)
        seg["end"] = round(seg["start"] + dur, 4)
        budget = round(seg["max_end"] - seg["start"], 4)
        over = seg["end"] > seg["max_end"]
        if over:
            any_over = True
        flag = "OVER!" if over else "OK"
        print(f"{seg['id']:16s} start={seg['start']:6.3f}s  dur={dur:5.3f}s  end={seg['end']:6.3f}s  budget={budget:5.3f}s  [{flag}]")
    if any_over:
        raise SystemExit("One or more VO segments exceeded slot budget; adjust slot or copy.")


def mix_master_vo() -> Path:
    total_samples = int(round(TOTAL_DUR * SR))
    out_arr = array.array("h", [0] * (total_samples * 2))

    for seg in SEGMENTS:
        wav_path = BUILD_VO / f"{seg['id']}.wav"
        with wave.open(str(wav_path), "rb") as wf:
            assert wf.getframerate() == SR and wf.getnchannels() == 2 and wf.getsampwidth() == 2
            raw = array.array("h")
            raw.frombytes(wf.readframes(wf.getnframes()))
        offset_frames = int(round(seg["start"] * SR))
        fade_frames = int(0.008 * SR)
        n_frames = len(raw) // 2
        for i in range(n_frames):
            dst = offset_frames + i
            if dst >= total_samples:
                break
            g = 1.0
            if i < fade_frames:
                g = i / fade_frames
            elif i > n_frames - fade_frames:
                g = max(0.0, (n_frames - i) / fade_frames)
            for ch in (0, 1):
                val = int(out_arr[dst * 2 + ch] + raw[i * 2 + ch] * g)
                out_arr[dst * 2 + ch] = max(-32768, min(32767, val))

    master_path = AUDIO_OUT / "vo-master.wav"
    with wave.open(str(master_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(out_arr.tobytes())

    (ASSETS_MIRROR / "vo-master.wav").write_bytes(master_path.read_bytes())
    print(f"Wrote {master_path} ({TOTAL_DUR:.3f}s, {SR}Hz stereo)")
    return master_path


def load_16k_mono_float32(wav_path: Path) -> np.ndarray:
    """Decode WAV to 16 kHz mono float32 via ffmpeg (avoids PyAV metadata_errors incompatibility)."""
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-i", str(wav_path),
         "-ar", "16000", "-ac", "1", "-f", "f32le", "pipe:1"],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE,
    )
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg decode failed: {r.stderr.decode(errors='replace')}")
    return np.frombuffer(r.stdout, dtype=np.float32).copy()


def align_words() -> list[dict]:
    from faster_whisper import WhisperModel
    model = WhisperModel("base.en", device="cpu", compute_type="int8")
    vo_entries = []
    for seg in SEGMENTS:
        wav_path = BUILD_VO / f"{seg['id']}.wav"
        audio = load_16k_mono_float32(wav_path)
        segments_iter, _ = model.transcribe(audio, word_timestamps=True, language="en")
        words = []
        for s in segments_iter:
            for w in (s.words or []):
                tok = w.word.strip()
                if not tok:
                    continue
                t_abs = round(seg["start"] + float(w.start), 3)
                t_end = round(seg["start"] + float(w.end), 3)
                if words and t_abs < words[-1]["t"]:
                    t_abs = words[-1]["t"]
                words.append({"w": tok, "t": t_abs, "e": max(t_abs + 0.05, t_end)})
        vo_entries.append({
            "id": seg["id"],
            "status": "ALIGNED",
            "from": seg["start"],
            "to": seg["end"],
            "text": seg["text"],
            "words": words,
        })
        print(f"  aligned {seg['id']:16s}: {len(words)} words ({words[0]['t'] if words else 0:.2f}s -> {words[-1]['e'] if words else 0:.2f}s)")
    out_json = BUILD_VO / "vo_aligned.json"
    out_json.write_text(json.dumps(vo_entries, indent=2), encoding="utf-8")
    print(f"Wrote {out_json} ({len(vo_entries)} aligned segments)")
    return vo_entries


if __name__ == "__main__":
    asyncio.run(synth_all())
    mix_master_vo()
    align_words()
