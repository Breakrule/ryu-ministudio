#!/usr/bin/env python3
"""
Mini Studio — Unified Copyright-Free Music Score Router (`score_router.py`)

Routes music production cleanly across 3 copyright-audited sources, always delivering:
  - 48 kHz stereo PCM WAV (`--out`) ready for `master_audio.py`
  - Beat/bar grid JSON (`--beats-out`) for beat-locked cutting & transitions
  - Provenance sidecar JSON (`--provenance-out`) for `ASSET_MANIFEST.json`

Sources:
  1. `procedural` — Offline deterministic 6-genre x 12-key x 4-scale composer (`compose_bgm.py`)
  2. `lyria`      — Studio-grade instrumental AI score via Gemini `lyria-3-clip-preview` / `lyria-3.5`
                    Interactions API (`Api-Revision: 2026-05-20`, reads `GEMINI_API_KEY` from `.env`)
  3. `openverse`  — Commercial-safe (`cc0,pdm,by`) real music recordings via `openverse_cli.py`,
                    automatically conformed to target duration with fade-out & beat detection

Usage:
  python Tools/pipeline/audio/score_router.py --source procedural --genre editorial_pizzicato ^
      --key D --scale dorian --bpm 112 --duration 35 --seed 402 ^
      --out Project/10_project/assets/bgm.wav --beats-out Project/10_project/src/beats.json

  python Tools/pipeline/audio/score_router.py --source lyria ^
      --prompt "Warm plucked pizzicato strings and upright bass, curious documentary groove, 112 BPM, instrumental only" ^
      --duration 30 --out Project/10_project/assets/bgm.wav --beats-out Project/10_project/src/beats.json

  python Tools/pipeline/audio/score_router.py --source openverse --query "ambient piano loop" ^
      --duration 35 --out Project/10_project/assets/bgm.wav --beats-out Project/10_project/src/beats.json
"""
from __future__ import annotations

import argparse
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
COMPOSE_BGM = STUDIO_ROOT / "Tools" / "pipeline" / "audio" / "compose_bgm.py"
OPENVERSE_CLI = STUDIO_ROOT / "Tools" / "pipeline" / "openverse" / "openverse_cli.py"
DETECT_BEATS = STUDIO_ROOT / "Tools" / "standalone" / "beat-sync-editing" / "scripts" / "detect_beats.py"
EARSHOT_PY = STUDIO_ROOT / "Tools" / "standalone" / "earshot" / ".venv" / "Scripts" / "python.exe"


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


def run_cmd(cmd: list[str], env_extra: dict[str, str] | None = None) -> subprocess.CompletedProcess:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONDONTWRITEBYTECODE"] = "1"
    if env_extra:
        env.update(env_extra)
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)


def run_detect_beats(wav_path: Path, beats_out: Path, fallback_bpm: float, duration: float) -> None:
    if DETECT_BEATS.is_file() and EARSHOT_PY.is_file():
        proc = run_cmd([str(EARSHOT_PY), str(DETECT_BEATS), str(wav_path), "--out", str(beats_out)])
        if proc.returncode == 0 and beats_out.is_file():
            return
    # Deterministic mathematical beat grid fallback
    spb = 60.0 / max(40.0, fallback_bpm)
    beats = []
    bars = []
    t = 0.0
    idx = 0
    while t < duration:
        beats.append(round(t, 3))
        if idx % 4 == 0:
            bars.append(round(t, 3))
        t += spb
        idx += 1
    beats_out.parent.mkdir(parents=True, exist_ok=True)
    beats_out.write_text(
        json.dumps({"bpm": fallback_bpm, "duration": duration, "beats": beats, "bars": bars, "source": "grid_fallback"}, indent=2) + "\n",
        encoding="utf-8",
        newline="\n",
    )


def conform_wav_loop(src_audio: Path, out_wav: Path, duration: float) -> None:
    fade_start = max(0.0, duration - 1.2)
    cmd = [
        "ffmpeg", "-y", "-stream_loop", "-1", "-i", str(src_audio),
        "-t", f"{duration:.3f}",
        "-af", f"afade=t=in:st=0:d=0.15,afade=t=out:st={fade_start:.3f}:d=1.2",
        "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le",
        str(out_wav),
    ]
    proc = run_cmd(cmd)
    if proc.returncode != 0:
        raise RuntimeError(f"FFmpeg conform failed: {proc.stderr[-500:]}")


def generate_procedural(args: argparse.Namespace) -> dict:
    cmd = [
        sys.executable, str(COMPOSE_BGM),
        "--genre", args.genre,
        "--key", args.key,
        "--scale", args.scale,
        "--bpm", str(args.bpm),
        "--duration", str(args.duration),
        "--seed", str(args.seed),
        "--out", str(args.out),
    ]
    if args.beats_out:
        cmd.extend(["--beats-out", str(args.beats_out)])
    proc = run_cmd(cmd)
    if proc.returncode != 0:
        raise RuntimeError(f"compose_bgm.py failed: {proc.stderr[-500:] or proc.stdout[-500:]}")
    return {
        "file": str(args.out),
        "source": "compose_bgm.py",
        "license": "ORIGINAL_PROCEDURAL",
        "genre": args.genre,
        "key": args.key,
        "scale": args.scale,
        "bpm": args.bpm,
        "seed": args.seed,
    }


def _extract_lyria_audio(resp: dict) -> tuple[bytes, str]:
    if isinstance(resp.get("output_audio"), dict) and resp["output_audio"].get("data"):
        oa = resp["output_audio"]
        return base64.b64decode(oa["data"]), str(oa.get("mime_type") or oa.get("mimeType") or "audio/mpeg")
    for list_key in ("outputs", "steps"):
        for item in (resp.get(list_key) or []):
            if not isinstance(item, dict):
                continue
            if item.get("type") == "audio" and item.get("data"):
                return base64.b64decode(item["data"]), str(item.get("mime_type") or item.get("mimeType") or "audio/mpeg")
            for sub in (item.get("content") or []):
                if isinstance(sub, dict) and sub.get("type") == "audio" and sub.get("data"):
                    return base64.b64decode(sub["data"]), str(sub.get("mime_type") or "audio/mpeg")
    raise RuntimeError("Lyria API response did not contain an audio block.")


def generate_lyria(args: argparse.Namespace) -> dict:
    api_key = load_gemini_api_key()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY not found in environment or .env")
    prompt = args.prompt or f"Instrumental {args.genre.replace('_', ' ')} background music, {args.key} {args.scale}, {args.bpm} BPM, clean studio mix, no vocals"
    model = args.lyria_model or ("lyria-3.5" if args.duration > 32 else "lyria-3-clip-preview")

    payload = {
        "model": model,
        "input": prompt,
    }
    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
            "Api-Revision": "2026-05-20",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as err:
        detail = err.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(f"Lyria HTTP {err.code}: {detail}") from None

    raw_bytes, mime = _extract_lyria_audio(body)
    ext = ".wav" if "wav" in mime else ".mp3"
    with tempfile.TemporaryDirectory() as td:
        raw_path = Path(td) / f"lyria_raw{ext}"
        raw_path.write_bytes(raw_bytes)
        conform_wav_loop(raw_path, args.out, args.duration)

    if args.beats_out:
        run_detect_beats(args.out, args.beats_out, args.bpm, args.duration)

    return {
        "file": str(args.out),
        "source": f"gemini:{model}",
        "license": "AI_GENERATED_ORIGINAL",
        "prompt": prompt,
        "duration": args.duration,
    }


def generate_openverse(args: argparse.Namespace) -> dict:
    query = args.query or args.prompt or args.genre.replace("_", " ")
    with tempfile.TemporaryDirectory() as td:
        td_path = Path(td)
        proc = run_cmd([
            sys.executable, str(OPENVERSE_CLI), "search", query,
            "--media", "audio", "--license", "cc0,pdm,by", "--page-size", "5", "--json",
        ])
        if proc.returncode != 0:
            raise RuntimeError(f"openverse search failed: {proc.stderr[-400:]}")
        data = json.loads(proc.stdout)
        results = data.get("results") or []
        if not results:
            raise RuntimeError(f"No CC0/PDM/BY Openverse audio results for query={query!r}")
        pick = results[0]
        item_id = pick["id"]
        dl_proc = run_cmd([
            sys.executable, str(OPENVERSE_CLI), "download",
            "--media", "audio", "--id", str(item_id),
            "--out-dir", str(td_path), "--license", "cc0,pdm,by",
        ])
        if dl_proc.returncode != 0:
            raise RuntimeError(f"openverse download failed: {dl_proc.stderr[-400:]}")
        audio_files = [p for p in td_path.iterdir() if p.is_file() and p.suffix.lower() in {".mp3", ".wav", ".ogg", ".flac", ".m4a"}]
        if not audio_files:
            raise RuntimeError("openverse download succeeded but produced no audio file.")
        conform_wav_loop(audio_files[0], args.out, args.duration)

        # Copy attribution markdown next to output if generated
        attr_src = td_path / "OPENVERSE_ATTRIBUTION.md"
        if attr_src.is_file():
            shutil.copy2(attr_src, args.out.parent / "OPENVERSE_ATTRIBUTION.md")

    if args.beats_out:
        run_detect_beats(args.out, args.beats_out, args.bpm, args.duration)

    return {
        "file": str(args.out),
        "source": f"openverse:{pick.get('id')}",
        "title": pick.get("title"),
        "creator": pick.get("creator"),
        "license": str(pick.get("license") or "cc0").upper(),
        "url": pick.get("foreign_landing_url") or pick.get("url"),
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Mini Studio Unified Music Score Router")
    ap.add_argument("--source", default="procedural", choices=["procedural", "lyria", "openverse"])
    ap.add_argument("--out", type=Path, required=True, help="Output 48kHz stereo WAV path")
    ap.add_argument("--beats-out", type=Path, help="Optional output beats.json path")
    ap.add_argument("--provenance-out", type=Path, help="Optional provenance JSON output")
    ap.add_argument("--duration", type=float, default=30.0, help="Target duration in seconds")
    ap.add_argument("--genre", default="editorial_pizzicato", help="Procedural genre")
    ap.add_argument("--key", default="D", help="Musical key (C..B)")
    ap.add_argument("--scale", default="dorian", help="Scale (major|minor|dorian|phrygian)")
    ap.add_argument("--bpm", type=float, default=112.0, help="Tempo BPM")
    ap.add_argument("--seed", type=int, default=1001, help="Deterministic seed for procedural composer")
    ap.add_argument("--prompt", default="", help="Prompt for Lyria AI music generation")
    ap.add_argument("--lyria-model", default="", help="Override Lyria model ID (lyria-3-clip-preview | lyria-3.5)")
    ap.add_argument("--query", default="", help="Search query for Openverse CC0/PDM/BY audio")
    args = ap.parse_args()

    args.out.parent.mkdir(parents=True, exist_ok=True)
    if args.beats_out:
        args.beats_out.parent.mkdir(parents=True, exist_ok=True)

    if args.source == "procedural":
        prov = generate_procedural(args)
    elif args.source == "lyria":
        prov = generate_lyria(args)
    else:
        prov = generate_openverse(args)

    if args.provenance_out:
        args.provenance_out.parent.mkdir(parents=True, exist_ok=True)
        args.provenance_out.write_text(json.dumps(prov, indent=2) + "\n", encoding="utf-8", newline="\n")

    print(f"OK: {args.out} | source={args.source} | license={prov['license']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
