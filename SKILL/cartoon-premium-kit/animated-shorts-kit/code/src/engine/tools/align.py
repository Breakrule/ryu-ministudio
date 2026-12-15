#!/usr/bin/env python3
"""Word-level voiceover aligner for cartoon-premium-kit.

Delegates to Mini Studio's unified faster-whisper aligner (`Tools/pipeline/audio/vo_pipeline.py`)
instead of deprecated PocketSphinx, outputting `[{w, s, e}, ...]` JSON expected by `timeline.py`.

Usage:
  python align.py <voice.wav> <script_text_or_lang> <out_words.json>
"""
from __future__ import annotations

import json
import subprocess
import sys
import tempfile
from pathlib import Path

STUDIO_ROOT = Path(__file__).resolve().parents[6]
PW_PYTHON = STUDIO_ROOT / "Tools" / "runtimes" / "playwright" / "pw_python.cmd"
VO_PIPELINE = STUDIO_ROOT / "Tools" / "pipeline" / "audio" / "vo_pipeline.py"


def main() -> int:
    if len(sys.argv) < 4:
        sys.exit("Usage: python align.py <voice.wav> <lang_or_text> <out_words.json>")
    audio_path = Path(sys.argv[1]).resolve()
    lang = sys.argv[2].strip().lower() if sys.argv[2].strip().lower() in ("en", "id") else "en"
    out_json = Path(sys.argv[3]).resolve()

    with tempfile.TemporaryDirectory() as td:
        runner = [str(PW_PYTHON)] if PW_PYTHON.is_file() else [sys.executable]
        cmd = runner + [
            str(VO_PIPELINE),
            "--audio", str(audio_path),
            "--lang", lang,
            "--out-dir", td,
        ]
        proc = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if proc.returncode != 0:
            sys.exit(f"[align.py] vo_pipeline failed:\n{proc.stderr[-600:]}")
        wf = Path(td) / "words_flat.json"
        words = json.loads(wf.read_text(encoding="utf-8"))
        out_json.parent.mkdir(parents=True, exist_ok=True)
        out_json.write_text(json.dumps(words, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        print(len(words), words[:3], words[-2:])
    return 0


if __name__ == "__main__":
    sys.exit(main())
