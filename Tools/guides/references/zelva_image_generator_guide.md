# Hand-Drawn Illustrated Cinema — Gemini Nano Banana (`gemini-nano-banana-2.1`) & HyperFrames Guide

> **QUARANTINE NOTICE:** `SKILL/zelva-story-video` is **quarantined** (contains zero executable engine + bundled third-party `@ZelvaStudio` media). Use **`SKILL/handdrawn-cinema/SKILL.md`** for all hand-drawn illustrated true-story / documentary shorts — 100% original art direction, zero creator cloning, zero copyrighted references, and full offline SIL OFL typography (`Tools/vendor/fonts/`).

## 1. Generate Original Character & Style Sheet First
Run `Tools/standalone/gemini-image/gen_image.py` (`--model gemini-nano-banana-2.1` or `gemini-3-pro-image`, max `--size 4K`) with an **original** art-direction prompt (never copy third-party creator frames or handles):
```powershell
"Tools/standalone/gemini-image/.venv/Scripts/python.exe" "Tools/standalone/gemini-image/gen_image.py" ^
  --model gemini-nano-banana-2.1 --aspect-ratio 16:9 --size 2K ^
  --prompt "Original hand-inked editorial graphic-novel character turnaround sheet (front, 3/4, profile), warm matte gouache, consistent costume anchors, clean cream paper background, zero text" ^
  --out "Project/<N>_project/assets/shots/char_sheet.jpg"
```

## 2. Generate Per-Shot Stills (`9:16` or `16:9`, Consistent `.jpg`)
Pass `-i "Project/<N>_project/assets/shots/char_sheet.jpg"` to lock character identity across every shot (`shot_01.jpg`, `shot_02.jpg`, ...) inside **`Project/<N>_project/assets/shots/`**.
- **Prompt rules:** zero text/letters/watermarks inside image; specify dominant palette, rim/key light direction, grounded shadow, camera shot size (`wide`, `medium`, `close-up`, `OTS`, `low-angle`).
- Log every generated image as `AI_GENERATED_ORIGINAL` in `Project/<N>_project/assets/ASSET_MANIFEST.json` and mark YouTube Synthetic Media disclosure in `publish.md`.

## 3. Assemble @ 24 fps via `SKILL/handdrawn-cinema/` (HyperFrames)
Use `SKILL/handdrawn-cinema/scripts/build_cinema.py` to generate a deterministic 24 fps HyperFrames project inside `Project/<N>_project/src/` featuring:
- Motivated camera push-in / pull-back / parallax drift (alternating direction across cuts)
- Subtle deterministic 12 Hz film-grain & vignette (never per-frame boiling noise)
- Word-synced kinetic captions from `Tools/pipeline/audio/vo_pipeline.py` using bundled SIL OFL fonts (`Plus Jakarta Sans` / `Barlow Condensed` — never proprietary `Futura Bold`)
- Layered audio (`vo.wav` + `compose_bgm.py` / `real-sound` + `earshot` foley -> 2-pass `-14 LUFS` via `master_audio.py`)
- Automated QA (`video-director/scripts/qa_video.py` + `qc_render.py` + `asset_firewall.py`).
