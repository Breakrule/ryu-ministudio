"""Extract BPM, beat grid, bar boundaries, and strong onset peaks using librosa.

Run with Mini Studio's earshot Python venv (which includes librosa + soundfile):
    "Tools/standalone/earshot/.venv/Scripts/python.exe" ^
        "Tools/standalone/beat-sync-editing/scripts/detect_beats.py" ^
        "input.wav" --output "Project/N_project/build/beats.json"
"""

from __future__ import annotations

import argparse
import json
import subprocess
import tempfile
from pathlib import Path

import librosa
import numpy as np


def extract_wav_if_needed(src: Path, tmp_dir: Path) -> Path:
    if src.suffix.lower() in {".wav", ".flac", ".ogg"}:
        return src
    wav = tmp_dir / "extracted.wav"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(src),
            "-vn",
            "-ac",
            "1",
            "-ar",
            "22050",
            str(wav),
        ],
        check=True,
    )
    return wav


def analyze(audio_path: Path, beats_per_bar: int = 4, fps: float = 30.0) -> dict:
    with tempfile.TemporaryDirectory() as td:
        wav_path = extract_wav_if_needed(audio_path, Path(td))
        y, sr = librosa.load(str(wav_path), sr=22050, mono=True)

    duration = float(librosa.get_duration(y=y, sr=sr))
    onset_env = librosa.onset.onset_strength(y=y, sr=sr)
    tempo, beat_frames = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr)
    bpm = float(np.atleast_1d(tempo)[0])
    beat_times = librosa.frames_to_time(beat_frames, sr=sr).tolist()

    onset_frames = librosa.onset.onset_detect(
        onset_envelope=onset_env, sr=sr, backtrack=False, delta=0.25
    )
    onset_times = librosa.frames_to_time(onset_frames, sr=sr).tolist()
    onset_strengths = onset_env[onset_frames].tolist() if len(onset_frames) else []

    # Top strong transients (useful for impact cuts / SFX hits)
    ranked_onsets = sorted(
        [
            {"time": round(float(t), 4), "frame": int(round(t * fps)), "strength": round(float(s), 3)}
            for t, s in zip(onset_times, onset_strengths)
        ],
        key=lambda x: x["strength"],
        reverse=True,
    )

    beats = [
        {
            "index": i,
            "bar": i // beats_per_bar,
            "beat_in_bar": (i % beats_per_bar) + 1,
            "is_downbeat": (i % beats_per_bar) == 0,
            "time": round(float(t), 4),
            "frame": int(round(t * fps)),
        }
        for i, t in enumerate(beat_times)
    ]

    return {
        "source": str(audio_path),
        "duration_s": round(duration, 4),
        "fps": fps,
        "bpm": round(bpm, 2),
        "beats_per_bar": beats_per_bar,
        "beat_count": len(beats),
        "beats": beats,
        "downbeats": [b["time"] for b in beats if b["is_downbeat"]],
        "top_onsets": sorted(ranked_onsets[:40], key=lambda x: x["time"]),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="Detect BPM, beats, downbeats, and strong onsets.")
    ap.add_argument("input", type=Path, help="Input audio or video file")
    ap.add_argument("--output", "-o", type=Path, help="Optional JSON output path")
    ap.add_argument("--beats-per-bar", type=int, default=4)
    ap.add_argument("--fps", type=float, default=30.0)
    args = ap.parse_args()

    result = analyze(args.input, beats_per_bar=args.beats_per_bar, fps=args.fps)
    text = json.dumps(result, indent=2)
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(text + "\n", encoding="utf-8")
        print(
            f"OK: {result['bpm']} BPM | {result['beat_count']} beats | "
            f"{result['duration_s']}s -> {args.output}"
        )
    else:
        print(text)


if __name__ == "__main__":
    main()
