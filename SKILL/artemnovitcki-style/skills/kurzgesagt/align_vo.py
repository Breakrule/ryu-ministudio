#!/usr/bin/env python3
"""Voiceover (VO) alignment & optional edge-tts generation for /kurzgesagt.

Supports:
1. Uploaded ElevenLabs / human VO (.mp3, .wav, .m4a) -> word & segment timestamps via faster-whisper.
2. Optional edge-tts generation (e.g. id-ID-ArdiNeural / id-ID-GadisNeural) -> MP3 + faster-whisper alignment.

Usage:
    python align_vo.py <audio_path> [--lang id] [--model small] [--out words.json]
    python align_vo.py --tts "Teks narasi..." --voice id-ID-ArdiNeural --out-audio vo.mp3
"""
import argparse
import asyncio
import importlib.util
import json
import shutil
import subprocess
import sys
from pathlib import Path


def probe_duration(audio_path: Path) -> float:
    r = subprocess.run(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "csv=p=0",
            str(audio_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(r.stdout.strip())


def load_16k_mono(audio_path: Path):
    """Decode any audio file via ffmpeg to 16 kHz mono float32 numpy array (avoids PyAV version issues)."""
    import numpy as np
    raw = subprocess.run(
        [
            "ffmpeg", "-v", "error",
            "-i", str(audio_path),
            "-f", "f32le", "-ac", "1", "-ar", "16000", "-",
        ],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def align_with_faster_whisper(
    audio_path: Path,
    model_size: str = "small",
    language: str | None = None,
    out_json: Path | None = None,
) -> dict:
    """Run faster-whisper with word_timestamps=True and save <audio>.words.json."""
    from faster_whisper import WhisperModel

    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    audio_16k = load_16k_mono(audio_path)
    segments, info = model.transcribe(
        audio_16k,
        language=language,
        word_timestamps=True,
        vad_filter=True,
    )

    words = []
    segs = []
    for seg in segments:
        segs.append({
            "text": seg.text.strip(),
            "s": round(float(seg.start), 3),
            "e": round(float(seg.end), 3),
        })
        if seg.words:
            for w in seg.words:
                txt = w.word.strip()
                if txt:
                    words.append({
                        "w": txt,
                        "s": round(float(w.start), 3),
                        "e": round(float(w.end), 3),
                    })

    dur = probe_duration(audio_path)
    payload = {
        "audio": str(audio_path),
        "language": info.language,
        "duration": round(dur, 3),
        "segments": segs,
        "words": words,
    }
    target = out_json or audio_path.with_suffix(".words.json")
    target.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    return payload


def ensure_aligned(
    audio_path: Path,
    model_size: str = "small",
    language: str | None = None,
) -> dict:
    """Align VO with faster-whisper (auto-uses uv --with faster-whisper if not installed globally)."""
    out_json = audio_path.with_suffix(".words.json")
    if out_json.exists() and out_json.stat().st_mtime >= audio_path.stat().st_mtime:
        return json.loads(out_json.read_text(encoding="utf-8"))

    if importlib.util.find_spec("faster_whisper") is not None:
        return align_with_faster_whisper(audio_path, model_size=model_size, language=language, out_json=out_json)

    uv_bin = shutil.which("uv")
    if not uv_bin:
        sys.exit(
            "faster-whisper is not installed. Install with: pip install faster-whisper "
            "or install uv (https://docs.astral.sh/uv/)."
        )
    cmd = [
        uv_bin, "run", "--with", "faster-whisper", "--with", "numpy",
        "python", str(Path(__file__).resolve()),
        str(audio_path),
        "--model", model_size,
        "--out", str(out_json),
    ]
    if language:
        cmd.extend(["--lang", language])
    subprocess.run(cmd, check=True)
    return json.loads(out_json.read_text(encoding="utf-8"))


async def _gen_edge_tts_async(text: str, voice: str, out_audio: Path) -> None:
    import edge_tts
    comm = edge_tts.Communicate(text, voice)
    await comm.save(str(out_audio))


def generate_edge_tts(text: str, voice: str = "id-ID-ArdiNeural", out_audio: Path | None = None) -> Path:
    """Generate VO audio using edge-tts (auto-uses uv --with edge-tts if not installed globally)."""
    if out_audio is None:
        out_audio = Path("vo_edge.mp3")
    out_audio.parent.mkdir(parents=True, exist_ok=True)

    if importlib.util.find_spec("edge_tts") is not None:
        asyncio.run(_gen_edge_tts_async(text, voice, out_audio))
        return out_audio

    uv_bin = shutil.which("uv")
    if not uv_bin:
        sys.exit("edge-tts is not installed. Install with: pip install edge-tts")
    cmd = [
        uv_bin, "run", "--with", "edge-tts",
        "python", str(Path(__file__).resolve()),
        "--tts", text,
        "--voice", voice,
        "--out-audio", str(out_audio),
    ]
    subprocess.run(cmd, check=True)
    return out_audio


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("audio", nargs="?", help="Path to VO audio (.mp3, .wav, .m4a)")
    ap.add_argument("--lang", default=None, help="Language code (e.g. id, en)")
    ap.add_argument("--model", default="small", help="faster-whisper model size (tiny, base, small, medium)")
    ap.add_argument("--out", default=None, help="Output words.json path")
    ap.add_argument("--tts", default=None, help="Generate edge-tts audio from text")
    ap.add_argument("--voice", default="id-ID-ArdiNeural", help="edge-tts voice name")
    ap.add_argument("--out-audio", default="vo_edge.mp3", help="Output audio path for --tts")
    args = ap.parse_args()

    if args.tts:
        out_a = generate_edge_tts(args.tts, voice=args.voice, out_audio=Path(args.out_audio))
        print(f"generated edge-tts -> {out_a}")
        if not args.audio:
            return

    if not args.audio:
        ap.error("Provide an audio path or --tts text")

    audio_path = Path(args.audio).resolve()
    out_json = Path(args.out).resolve() if args.out else None
    payload = align_with_faster_whisper(audio_path, model_size=args.model, language=args.lang, out_json=out_json)
    print(f"aligned {len(payload['words'])} words ({payload['duration']}s, lang={payload['language']})")


if __name__ == "__main__":
    main()
