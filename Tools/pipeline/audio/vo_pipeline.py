#!/usr/bin/env python3
"""Mini Studio — Unified Voiceover (TTS) + Word-Level Aligner Pipeline.

Supports 3 voice synthesis engines + existing audio alignment:
  1. `gemini` — Expressive director-acted TTS via Gemini `gemini-3.8-flash-tts` Interactions API
                (uses `--style` acting direction & `--gemini-voice`, reads `GEMINI_API_KEY` from `.env`)
  2. `edge`   — Free neural TTS via `edge-tts` (ID & EN voices, `boundary="WordBoundary"`)
  3. `sapi`   — 100% offline Windows `System.Speech` fallback (zero network, zero extra deps)
  4. `auto`   — Tries `edge` -> falls back to `gemini` (if key configured) -> `sapi` (offline)
  5. `--audio` — Conforms existing recorded VO audio & runs word-level alignment via `faster-whisper`

Outputs inside `--out-dir` (e.g. `Project/<N>_project/assets/vo/`):
  - `vo.wav`          (48 kHz mono PCM, ready for master_audio.py)
  - `words.json`      (standard schema: {duration, language, voice_engine, align_source, text, words: [{w, start, end}]})
  - `words_flat.json` (flat list [{s, e, w}] compatible with stikman-cerita timing.py)
  - `captions.srt`    (clean 2-4 word non-overlapping kinetic subtitle blocks)

Usage:
  "Tools/runtimes/playwright/pw_python.cmd" "Tools/pipeline/audio/vo_pipeline.py" ^
      --script "Project/10_project/src/vo_script.txt" --lang en --engine gemini ^
      --gemini-voice Kore --style "warm curious documentary narrator" --out-dir "Project/10_project/assets/vo"

  "Tools/runtimes/playwright/pw_python.cmd" "Tools/pipeline/audio/vo_pipeline.py" ^
      --script "Project/10_project/src/vo_script.txt" --lang id --engine auto --out-dir "Project/10_project/assets/vo"
"""

from __future__ import annotations

import argparse
import asyncio
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parents[3]

VOICE_PRESETS = {
    "id-male": "id-ID-ArdiNeural",
    "id-female": "id-ID-GadisNeural",
    "en-male": "en-US-AndrewNeural",
    "en-female": "en-US-AvaNeural",
    "en-uk-male": "en-GB-RyanNeural",
    "en-uk-female": "en-GB-SoniaNeural",
}


def load_gemini_api_key() -> str:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"].strip()
    env_file = STUDIO_ROOT / ".env"
    if env_file.is_file():
        for raw in env_file.read_text(encoding="utf-8", errors="replace").splitlines():
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "GEMINI_API_KEY":
                return v.strip().strip('"').strip("'")
    return ""


def run_ffmpeg(cmd: list[str]) -> None:
    if not shutil.which(cmd[0]):
        raise RuntimeError(f"Required binary not found on PATH: {cmd[0]}")
    proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg failed: {proc.stderr[-600:]}")


def probe_duration(path: Path) -> float:
    if not shutil.which("ffprobe"):
        return 0.0
    proc = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if proc.returncode != 0:
        return 0.0
    try:
        return max(0.0, float((proc.stdout or "").strip()))
    except ValueError:
        return 0.0


async def synth_edge_tts(text: str, voice: str, rate: str, pitch: str, mp3_out: Path) -> list[dict]:
    import edge_tts

    comm = edge_tts.Communicate(
        text=text, voice=voice, rate=rate, pitch=pitch, boundary="WordBoundary"
    )
    word_events: list[dict] = []
    with open(mp3_out, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                d = chunk["duration"] / 1e7
                word_events.append({"w": chunk["text"], "start": round(s, 3), "end": round(max(s, s + d), 3)})
    if not mp3_out.is_file() or mp3_out.stat().st_size == 0:
        raise RuntimeError(f"edge-tts produced empty audio for voice={voice!r}")
    return word_events


def _extract_audio_from_interaction(resp: dict) -> tuple[bytes, str]:
    """Extract base64 audio payload & mime type from a Gemini Interactions API JSON response."""
    containers = []
    for key in ("outputs", "steps"):
        val = resp.get(key)
        if isinstance(val, list):
            containers.extend(val)
    if isinstance(resp.get("output_audio"), dict):
        oa = resp["output_audio"]
        if oa.get("data"):
            return base64.b64decode(oa["data"]), str(oa.get("mime_type") or oa.get("mimeType") or "audio/wav")

    for block in containers:
        if not isinstance(block, dict):
            continue
        if block.get("type") == "audio" and block.get("data"):
            return base64.b64decode(block["data"]), str(block.get("mime_type") or block.get("mimeType") or "audio/wav")
        for sub in (block.get("content") or []):
            if isinstance(sub, dict) and sub.get("type") == "audio" and sub.get("data"):
                return base64.b64decode(sub["data"]), str(sub.get("mime_type") or sub.get("mimeType") or "audio/wav")
            if isinstance(sub, dict) and isinstance(sub.get("inline_data"), dict) and sub["inline_data"].get("data"):
                idat = sub["inline_data"]
                return base64.b64decode(idat["data"]), str(idat.get("mime_type") or "audio/wav")
    raise RuntimeError("Gemini Interactions response contained no audio payload.")


def synth_gemini_tts(text: str, voice: str, style: str, wav_out: Path, model: str = "gemini-3.8-flash-tts") -> None:
    api_key = load_gemini_api_key()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not found in environment or .env")

    content_item: dict = {"type": "text", "text": text}
    if style:
        content_item["annotations"] = [{"type": "speech_metadata", "style": style}]

    payload = {
        "model": model,
        "input": [{"type": "user_input", "content": [content_item]}],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voice or "Kore"}]},
    }
    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=90) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(f"Gemini TTS HTTP {err.code}: {detail}") from None

    raw_bytes, mime = _extract_audio_from_interaction(body)
    if not raw_bytes:
        raise RuntimeError("Gemini TTS returned 0 audio bytes.")

    with tempfile.TemporaryDirectory() as td:
        if raw_bytes[:4] in (b"RIFF", b"OggS", b"fLaC", b"ID3") or "wav" in mime or "mp3" in mime or "mpeg" in mime:
            ext = ".mp3" if ("mp3" in mime or "mpeg" in mime) else ".wav"
            raw_path = Path(td) / f"gemini_raw{ext}"
            raw_path.write_bytes(raw_bytes)
            run_ffmpeg(["ffmpeg", "-y", "-i", str(raw_path), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_out)])
        else:
            # Raw linear PCM (typically 24 kHz s16le mono)
            raw_path = Path(td) / "gemini_raw.pcm"
            raw_path.write_bytes(raw_bytes)
            rate = "24000"
            if "rate=" in mime:
                rate = mime.split("rate=", 1)[1].split(";", 1)[0].strip() or "24000"
            run_ffmpeg([
                "ffmpeg", "-y", "-f", "s16le", "-ar", rate, "-ac", "1", "-i", str(raw_path),
                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_out),
            ])


def synth_windows_sapi(text: str, lang: str, wav_out: Path) -> None:
    """100% offline Windows System.Speech fallback (zero network, zero pip deps)."""
    if sys.platform != "win32":
        raise RuntimeError("Windows SAPI fallback is only supported on Windows.")
    with tempfile.TemporaryDirectory() as td:
        txt_path = Path(td) / "script.txt"
        raw_wav = Path(td) / "sapi_raw.wav"
        txt_path.write_text(text, encoding="utf-8")
        ps_script = Path(td) / "speak.ps1"
        culture_prefix = "id" if lang == "id" else "en"
        ps_script.write_text(
            "\n".join([
                "Add-Type -AssemblyName System.Speech",
                "$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer",
                f"$v = $synth.GetInstalledVoices() | Where-Object {{ $_.Enabled -and $_.VoiceInfo.Culture.Name -like '{culture_prefix}*' }} | Select-Object -First 1",
                "if ($v) { $synth.SelectVoice($v.VoiceInfo.Name) }",
                "$synth.Rate = 0",
                f"$synth.SetOutputToWaveFile('{str(raw_wav)}')",
                f"$text = [System.IO.File]::ReadAllText('{str(txt_path)}', [System.Text.Encoding]::UTF8)",
                "$synth.Speak($text)",
                "$synth.Dispose()",
            ]),
            encoding="utf-8",
            newline="\n",
        )
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps_script)],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=90,
        )
        if proc.returncode != 0 or not raw_wav.is_file() or raw_wav.stat().st_size < 100:
            raise RuntimeError(f"Windows SAPI failed: {proc.stderr[-300:]}")
        run_ffmpeg(["ffmpeg", "-y", "-i", str(raw_wav), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(wav_out)])


def decode_audio_16k_f32(wav_path: Path):
    """Decode audio to 16 kHz mono float32 numpy array via FFmpeg (bypasses PyAV 19 / faster-whisper metadata_errors bug)."""
    import numpy as np

    if not shutil.which("ffmpeg"):
        raise RuntimeError("Required binary not found on PATH: ffmpeg")
    proc = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-i", str(wav_path),
            "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", "16000", "pipe:1",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg 16k decode failed: {proc.stderr.decode('utf-8', errors='replace')[-400:]}")
    return np.frombuffer(proc.stdout, dtype=np.float32)


def align_faster_whisper(wav_path: Path, lang: str, model_size: str = "base") -> list[dict]:
    from faster_whisper import WhisperModel

    audio_16k = decode_audio_16k_f32(wav_path)
    if audio_16k.size == 0:
        return []
    try:
        model = WhisperModel(model_size, device="cpu", compute_type="int8", local_files_only=True)
    except Exception:
        model = WhisperModel(model_size, device="cpu", compute_type="int8")
    segments, _ = model.transcribe(audio_16k, language=lang or None, word_timestamps=True, vad_filter=True)
    words: list[dict] = []
    for seg in segments:
        for w in (seg.words or []):
            tok = (w.word or "").strip()
            if tok and w.start is not None and w.end is not None:
                s = float(w.start)
                e = max(s, float(w.end))
                words.append({"w": tok, "start": round(s, 3), "end": round(e, 3)})
    return words


def synthesize_proportional_words(text: str, dur: float) -> list[dict]:
    """Emergency fallback if alignment fails completely on an offline run."""
    toks = [t for t in text.split() if t.strip()]
    if not toks or dur <= 0:
        return []
    weights = [max(1, len(t)) for t in toks]
    total = float(sum(weights))
    cursor = 0.0
    out: list[dict] = []
    for tok, w in zip(toks, weights):
        span = dur * (w / total)
        out.append({"w": tok, "start": round(cursor, 3), "end": round(cursor + max(0.05, span - 0.01), 3)})
        cursor += span
    return out


def format_srt_ts(sec: float) -> str:
    ms = max(0, int(round(sec * 1000)))
    h, rem = divmod(ms, 3600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_kinetic_srt(words: list[dict], srt_path: Path, max_words: int = 3) -> None:
    if max_words < 1:
        raise ValueError(f"max_words must be >= 1, got {max_words}")
    chunks: list[list[dict]] = []
    i = 0
    while i < len(words):
        chunk = words[i : i + max_words]
        for k, item in enumerate(chunk):
            tok = str(item.get("w", ""))
            if tok.endswith((".", "!", "?")) or (tok.endswith(",") and k >= 1):
                chunk = chunk[: k + 1]
                break
        i += len(chunk)
        chunks.append(chunk)

    lines: list[str] = []
    for idx, chunk in enumerate(chunks, 1):
        start = float(chunk[0]["start"])
        end = max(float(chunk[-1]["end"]), start + 0.35)
        if idx < len(chunks):
            next_start = float(chunks[idx][0]["start"])
            if next_start > start + 0.05:
                end = min(end, next_start - 0.01)
            else:
                end = max(start + 0.01, min(end, next_start))
        text = " ".join(str(c["w"]) for c in chunk)
        lines.extend([str(idx), f"{format_srt_ts(start)} --> {format_srt_ts(end)}", text, ""])
    srt_path.write_text("\n".join(lines), encoding="utf-8", newline="\n")


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio Unified VO TTS + Word Aligner Pipeline.")
    src_grp = ap.add_mutually_exclusive_group(required=True)
    src_grp.add_argument("--script", type=Path, help="Plain text script file to synthesize")
    src_grp.add_argument("--text", type=str, help="Inline script text to synthesize")
    src_grp.add_argument("--audio", type=Path, help="Existing VO audio file to conform & word-align")

    ap.add_argument("--engine", default="auto", choices=["auto", "gemini", "edge", "sapi"], help="TTS engine (default: auto)")
    ap.add_argument("--lang", default="en", choices=["en", "id"], help="Language code (default: en)")
    ap.add_argument("--voice", default="", help=f"Edge voice preset ({', '.join(VOICE_PRESETS)}) or exact Edge voice ID")
    ap.add_argument("--gemini-voice", default="Kore", help="Gemini 3.8 Flash TTS preset voice (default: Kore)")
    ap.add_argument("--gemini-model", default="gemini-3.8-flash-tts", help="Gemini TTS model ID")
    ap.add_argument("--style", default="", help="Acting direction for Gemini TTS (e.g. 'curious crisp documentary narrator')")
    ap.add_argument("--rate", default="+0%", help="Edge TTS speed delta (e.g. +5%%, -5%%)")
    ap.add_argument("--pitch", default="+0Hz", help="Edge TTS pitch delta (e.g. -2Hz, +2Hz)")
    ap.add_argument("--whisper-model", default="base", help="faster-whisper model for alignment (default: base)")
    ap.add_argument("--no-whisper", action="store_true", help="Use edge-tts WordBoundary timings directly without Whisper pass")
    ap.add_argument("--max-words-per-caption", type=int, default=3, help="Max words per kinetic SRT cue (default: 3)")
    ap.add_argument("--out-dir", type=Path, required=True, help="Output folder (e.g. Project/10_project/assets/vo)")
    args = ap.parse_args()

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    if args.max_words_per_caption < 1:
        ap.error("--max-words-per-caption must be >= 1.")

    args.out_dir.mkdir(parents=True, exist_ok=True)
    vo_wav = args.out_dir / "vo.wav"
    words_json = args.out_dir / "words.json"
    words_flat_json = args.out_dir / "words_flat.json"
    srt_path = args.out_dir / "captions.srt"

    edge_words: list[dict] = []
    script_text = ""
    used_engine = "external_audio"

    if args.audio:
        if not args.audio.is_file():
            raise SystemExit(f"[vo_pipeline] Audio not found: {args.audio}")
        if args.audio.resolve() == vo_wav.resolve():
            with tempfile.TemporaryDirectory(dir=str(args.out_dir)) as td:
                tmp_wav = Path(td) / "vo_conformed.wav"
                run_ffmpeg(["ffmpeg", "-y", "-i", str(args.audio), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(tmp_wav)])
                os.replace(tmp_wav, vo_wav)
        else:
            run_ffmpeg(["ffmpeg", "-y", "-i", str(args.audio), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(vo_wav)])
    else:
        if args.script:
            if not args.script.is_file():
                raise SystemExit(f"[vo_pipeline] Script file not found: {args.script}")
            script_text = args.script.read_text(encoding="utf-8").strip()
        else:
            script_text = (args.text or "").strip()
        if not script_text:
            raise SystemExit("[vo_pipeline] Empty script text.")

        default_key = "id-male" if args.lang == "id" else "en-male"
        edge_voice = VOICE_PRESETS.get(args.voice or default_key, args.voice or VOICE_PRESETS[default_key])

        order = [args.engine] if args.engine != "auto" else ["edge", "gemini", "sapi"]
        last_err = ""
        synth_ok = False
        for eng in order:
            try:
                if eng == "edge":
                    with tempfile.TemporaryDirectory() as td:
                        mp3_tmp = Path(td) / "vo_raw.mp3"
                        edge_words = asyncio.run(synth_edge_tts(script_text, edge_voice, args.rate, args.pitch, mp3_tmp))
                        run_ffmpeg(["ffmpeg", "-y", "-i", str(mp3_tmp), "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(vo_wav)])
                    used_engine = f"edge-tts:{edge_voice}"
                    synth_ok = True
                    break
                if eng == "gemini":
                    synth_gemini_tts(script_text, args.gemini_voice, args.style, vo_wav, model=args.gemini_model)
                    used_engine = f"{args.gemini_model}:{args.gemini_voice}"
                    synth_ok = True
                    break
                if eng == "sapi":
                    synth_windows_sapi(script_text, args.lang, vo_wav)
                    used_engine = "windows-sapi-offline"
                    synth_ok = True
                    break
            except Exception as exc:
                last_err = f"{eng}: {exc}"
                if args.engine != "auto":
                    raise SystemExit(f"[vo_pipeline] {eng} synthesis failed: {exc}") from None
                print(f"[vo_pipeline] WARN {eng} failed ({exc}); trying next engine...", file=sys.stderr)
        if not synth_ok:
            raise SystemExit(f"[vo_pipeline] All TTS engines failed. Last error: {last_err}")

    dur = probe_duration(vo_wav)
    words = list(edge_words)
    align_source = "edge_word_boundary" if edge_words else "none"
    if args.audio or (not args.no_whisper) or (not words):
        try:
            aligned = align_faster_whisper(vo_wav, args.lang, args.whisper_model)
            if aligned:
                words = aligned
                align_source = f"faster-whisper:{args.whisper_model}"
            elif not words and script_text:
                words = synthesize_proportional_words(script_text, dur)
                align_source = "proportional_fallback"
        except Exception as exc:
            if not words and script_text:
                words = synthesize_proportional_words(script_text, dur)
                align_source = "proportional_fallback"
                print(f"[vo_pipeline] WARN faster-whisper skipped ({exc}); using proportional timing.", file=sys.stderr)
            elif not words:
                raise SystemExit(f"[vo_pipeline] Alignment failed and no fallback text/boundaries: {exc}")
            else:
                print(f"[vo_pipeline] WARN faster-whisper skipped ({exc}); using edge-tts WordBoundary.", file=sys.stderr)

    full_text = script_text or " ".join(w["w"] for w in words)
    words_json.write_text(
        json.dumps(
            {
                "duration": round(dur, 3),
                "language": args.lang,
                "voice_engine": used_engine,
                "align_source": align_source,
                "text": full_text,
                "words": words,
            },
            indent=2,
            ensure_ascii=False,
        ) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    words_flat_json.write_text(
        json.dumps([{"s": w["start"], "e": w["end"], "w": w["w"]} for w in words], indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
        newline="\n",
    )
    write_kinetic_srt(words, srt_path, max_words=args.max_words_per_caption)

    print(f"OK: {vo_wav} ({dur:.2f}s) | engine={used_engine} | {len(words)} words ({align_source}) | {srt_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
