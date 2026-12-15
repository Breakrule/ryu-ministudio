---
name: handdrawn-cinema
description: "Original 24 fps hand-drawn illustrated cinema pipeline (clean, executable replacement for removed zelva-story-video). Supports 2.5D fg/mid/bg depth parallax, motivated shot transitions (whip/ink_wipe/match_zoom/flash), SFX cue export, Gemini Nano Banana 2.1 Character Sheet Lock, 12 Hz film grain, vo_pipeline.py captions, interactive_overlays.js, and score_router.py scoring."
---

# Hand-Drawn Illustrated Cinema (`handdrawn-cinema`)

Clean, 100% original, zero-copyright narrative film style (`9:16` `1080x1920` or `16:9` `1920x1080` @ **`24 fps`**) with 2.5D depth parallax (`layers: {bg, mid, fg}`), motivated transitions (`cut`, `whip_left`, `whip_right`, `ink_wipe`, `match_zoom`, `flash`), beat-locked SFX cue export (`--cues-out`), and full 6-mechanic interactive overlays.

## Mandatory Pre-Production Gates
1. Run `episode_ledger.py check` (`Tools/director/STORYBOARD_ENGINE.md`) to lock a fresh palette, lighting mood, story structure, and interactive mechanic (`visual-easter-egg` or `binary-dilemma`).
2. Write `Project/<N>_project/src/TREATMENT.md`, `FACTS.md`, and `timeline.json` -> verify `0 errors` via `video-director/scripts/check_timeline.py`.
3. Clean Zone (`0:00–0:15`): zero dark buzzwords/gore/blood; use atmospheric noir silhouettes, shadow, and symbolic props.

## Step 1 — Voiceover & Word Alignment (`vo_pipeline.py`)
```powershell
"Tools/runtimes/playwright/pw_python.cmd" "Tools/pipeline/audio/vo_pipeline.py" ^
  --script "Project/<N>_project/src/vo_script.txt" --lang en ^
  --out-dir "Project/<N>_project/assets/vo"
```

## Step 2 — Original Character Sheet & Per-Shot Keyframes (`gemini-nano-banana-2.1`)
Choose a **unique original graphic-novel art direction per episode** (e.g., *warm ochre ink + watercolor wash*, *slate linocut + amber rim*, *pastel gouache + charcoal hatching* — never clone an existing YouTube creator's style lock):
```powershell
# 1. Character turnaround sheet (front + 3/4 + profile, zero text)
"Tools/standalone/gemini-image/.venv/Scripts/python.exe" "Tools/standalone/gemini-image/gen_image.py" ^
  --model gemini-nano-banana-2.1 --aspect-ratio 16:9 --size 2K ^
  --prompt "<Original art style>, character turnaround sheet of <character with 4 fixed costume anchors>, matte paper texture, directional key + rim light, zero text, zero watermark" ^
  --out "Project/<N>_project/assets/shots/char_sheet.jpg"

# 2. Per-shot stills (1.4–2.8s cadence; pass -i char_sheet.jpg for lock)
"Tools/standalone/gemini-image/.venv/Scripts/python.exe" "Tools/standalone/gemini-image/gen_image.py" ^
  --model gemini-nano-banana-2.1 --aspect-ratio 9:16 --size 2K ^
  -i "Project/<N>_project/assets/shots/char_sheet.jpg" ^
  --prompt "<Original art style>, <shot size & camera angle>, <character action + grounded cast shadow + rich background props/crowd>, zero text" ^
  --out "Project/<N>_project/assets/shots/shot_01.jpg"
```
Log all shots as `AI_GENERATED_ORIGINAL` in `Project/<N>_project/assets/ASSET_MANIFEST.json` and set YouTube Altered/Synthetic Content disclosure in `publish.md`.

## Step 3 — Layered Unique Sound Design (`-14 LUFS`)
1. Generate bespoke score via `compose_bgm.py` (unique genre/key/seed + pre-hero silence) OR verified CC0/CC-BY via `real-sound`.
2. Generate foley hits via `earshot make` (footsteps, rain, doors, paper, cloth).
3. Mix VO + ducked BGM + timed SFX cues to `-14.0 LUFS` (`<= -1.0 dBTP`) via `Tools/pipeline/audio/master_audio.py`.

## Step 4 — Build Deterministic 24 fps HyperFrames Project (`build_cinema.py`)
Create `Project/<N>_project/src/storyboard.json`:
```json
{
  "title": "Episode Title",
  "aspect": "9:16",
  "fps": 24,
  "accent": "#F2B544",
  "interactive_card": { "duration": 3.5, "prompt": "WHAT WOULD YOU CHOOSE?", "options": ["A. Stay Hidden", "B. Open The Door"] },
  "shots": [
    { "image": "shot_01.jpg", "start": 0.0, "end": 2.4, "move": "push", "caption_anchor": "Opening beat" },
    { "image": "shot_02.jpg", "start": 2.4, "end": 4.6, "move": "pan_right" }
  ]
}
```
Run builder & render via local HyperFrames CLI:
```powershell
python "SKILL/handdrawn-cinema/scripts/build_cinema.py" ^
  --storyboard "Project/<N>_project/src/storyboard.json" ^
  --shots-dir "Project/<N>_project/assets/shots" ^
  --words "Project/<N>_project/assets/vo/words.json" ^
  --audio "Project/<N>_project/assets/mix.wav" ^
  --out-dir "Project/<N>_project/src/episode"

python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/hf_render.log" --cwd "Project/<N>_project/src/episode" -- ^
  "d:\animation\Mini Studio\Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd" render --fps 24 --quality delivery --output "../../final.mp4"
```

## Step 5 — Unified Director Gate & Critic
1. Run `python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"`.
2. Spawn clean-context Independent Critic subagent (`>= 8/10` all 9 axes, `0 P0`).
3. Record episode DNA via `episode_ledger.py record`.
