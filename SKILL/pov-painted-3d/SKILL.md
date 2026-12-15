---
name: pov-painted-3d
description: "Create 1-of-1 first-person POV animated stories of ANY topic or genre (mystery, thriller, comedy, moral dilemma, sci-fi, slice-of-life, historical/what-if; 9:16 1080x1920 @ 30 fps) in Three.js with painted textured 3D environments (6 ready sets + declarative buildCustomScene for any location), CastRegistry cross-scene character consistency lock (10 hairstyles, 8 outfits, 9 accessories, signature puffy deltoid shoulders & luminous oversized eyes), barrel-distorted continuous one-take POV camera + handheld props (phone, flashlight, readable note, coffee cup, desk writing, radio), 9 calibrated lighting moods, speaker-colored captions, and flexible ending cards. Zero npm install — native Chrome/Edge CDP -> FFmpeg."
---

# POV Painted 3D (`pov-painted-3d`)

A complete, self-contained Three.js studio kit for **1-of-1 First-Person POV Painted-3D Animated Stories** (`1080×1920`, `9:16`, `30 fps`, H.264 + AAC `-14.5 LUFS`).

**Creative Freedom + Visual Identity Lock:**
- **100% Free:** Any **topic or genre** (thriller, mystery, workplace comedy, moral dilemma, sci-fi, time-loop, historical/educational POV, slice-of-life), any **cast** (10 hairstyles, 8 outfit styles, 9 accessories, custom height/build, optional/zero monster), any **location** (6 ready sets + declarative `buildCustomScene` for custom rooms), any **lighting mood** (9 calibrated presets + custom `registerMood`), and any **ending style** (`binary` choice, `poll`, `theory`, `title`, or pure story ending).
- **100% Locked (1-of-1 DNA):** Painted textured 3D surfaces + crisp architectural & silhouette ink outlines, signature character anatomy (puffy sphere deltoid shoulders, smooth oval head, oversized luminous eyes), **strict cross-scene character consistency via `cast.json` + `createCastRegistry`**, barrel-distorted continuous one-take first-person POV physics, and measured lighting/audio gates.

## Package Contents

| Path | Purpose | Read When |
|---|---|---|
| `MASTER_PROMPT.md` | Copy-paste Gemini / LLM Director Prompt (user freedom + 1-of-1 style & cast lock) | Starting any new Gemini/LLM session |
| `references/01_FRAME_BY_FRAME_STUDY.md` | Forensic dissection of all 6 reference videos (cuts, beats, audio, measured light) | Studying the original reference DNA |
| `references/02_STORY_AND_SCRIPT.md` | Multi-genre POV story engine (Thriller, Comedy, Dilemma, Sci-Fi, True-Story/What-If) | Planning & writing any script |
| `references/03_CHARACTER_DESIGN_3D.md` | Procedural 3D anatomy + `CastRegistry` consistency lock + 10 hairs / 8 outfits / 9 accessories | Designing & locking cast across scenes |
| `references/04_PAINTED_3D_WORLD.md` | Procedural painted 3D materials (13 kinds) + 6 ready sets + declarative `buildCustomScene` | Building any custom room or location |
| `references/05_LIGHTING_AND_COLOR.md` | 9 calibrated lighting moods (`daylight`, `lockdown`, `hallway`, `exterior`, `twist`, `warmNight`, `sunset`, `neon`, `emergency`) + practicals & PostFX | Lighting & grading any genre |
| `references/06_POV_CAMERA_DIRECTING.md` | Continuous one-take POV physics + 6 handheld POV props (phone, flashlight, note, cup, desk, radio) | Directing & blocking shots |
| `references/07_AUDIO_VO_SFX.md` | 6-layer sound architecture, spatial voice filters, procedural SFX kit, `-14.5 LUFS` mix | Producing sound & VO |
| `references/08_QA_AND_STYLE_GATES.md` | Quantitative mood targets, cross-scene cast consistency & framing hard gates | Checking stills & final MP4 |
| `kit/` | Reusable Three.js ES-module engine (`engine`, `paintedMat`, `lighting`, `character`, `povRig`, `roomBuilder`, `sets`, `overlay`, `collision`) | Coding any episode |
| `scripts/` | CLI tools: `new_episode.py` (`--preset classroom|nightshift|custom`), `preview.mjs`, `render.mjs`, `sfx_synth.py`, `mix_audio.py`, `align_script.py`, `check_pov.py` | Scaffolding, rendering, QA |
| `template/` | Ready starter presets (`classroom/`, `nightshift/`, `custom/`) with `cast.json` + runnable `episode.js` | Starting every new episode |

## Workspace Isolation Rule

Never write generated episodes, frames, audio, or MP4s inside `SKILL/pov-painted-3d/`. Every project lives in `Project/<N>_project/`:
- `Project/<N>_project/src/episode/` — `index.html`, `cast.json`, `episode.js`, `timeline.json`
- `Project/<N>_project/assets/` — VO recordings/TTS, synthesized SFX (`sfx_synth.py`), mastered `-14.5 LUFS` audio
- `Project/<N>_project/verify/` — stills, contact sheet, quantitative style report
- `Project/<N>_project/build/` — draft renders, command logs
- `Project/<N>_project/` (root) — final `1080×1920` `.mp4`, `publish.md`, `thumbnail_9x16.png`

## Production Workflow (8 Stages + Mandatory Gates)

### Stage 1 — Topic, Genre & Creative Freedom Intake (`references/02_STORY_AND_SCRIPT.md`)
Ask the user (or accept directly if supplied):
1. **Topic & Genre:** Thriller/Mystery, Moral Dilemma, Workplace/Life Comedy, Sci-Fi/Time-Loop, or Historical/What-If POV? Standalone or multi-part series?
2. **Locations / Scenes:** Pick from ready sets (`buildClassroom`, `buildHallway`, `buildStore`, `buildApartment`, `buildElevator`, `buildExterior`) OR describe custom locations built with `buildCustomScene`!
3. **Ending Style:** `binary` choice (`WHAT WOULD YOU DO?`), `poll` (`YES / NO`), `theory` (`THE END?`), `title` punchline, or `none`?
4. Enforce **YouTube Green-Dollar Clean Zone** (zero profanity, gore, realistic blood, or dark buzzwords in 0:00–0:15, titles, thumbnails, or captions).
5. *Gate:* User locks premise, genre, scenes, and ending style.

### Stage 2 — Lock Single-Source-of-Truth Cast (`cast.json`) + Script (`references/03_CHARACTER_DESIGN_3D.md`)
1. Define EVERY character ONCE in `cast.json` (`id`, `name`, `skin`, `shirt`, `pants`, `shoes`, `hairStyle`, `hairColor`, `outfitStyle`, `accessories`, `heightScale`, `build`, `captionColor`, `seed`, `voiceFilter`).
2. **Consistency Invariant:** Every scene in the episode (and every Part 2..N in a series) loads the EXACT same `cast.json` via `createCastRegistry(ink, CAST)` and binds `overlay.bindCast(cast)`. Never re-declare ad-hoc colors or hair per scene!
3. Write a crisp `45–120s` script (`2–6` words/beat, diegetic storytelling via dialogue, phone, readable notes, or environmental props).
4. *Gate:* User approves `cast.json` and `script_brief.md`.

### Stage 3 — Scaffold Episode & Build Painted-3D Sets (`references/04_PAINTED_3D_WORLD.md`)
Run from workspace root (pick preset `classroom`, `nightshift`, or `custom`):
```bash
python "SKILL/pov-painted-3d/scripts/new_episode.py" "Project/<N>_project/src/episode" --preset custom --title "Episode Title"
```
Build scenes using `kit/sets.js` presets OR declarative `buildCustomScene(ink, spec)` + `addPaintedProp(ink, root, propSpec)`. Every surface MUST use procedural painted textures (`plaster`, `wood`, `tile`, `metal`, `fabric`, `brick`, `concrete`, `carpet`, `wallpaper`, `grass`, `asphalt`, `chalkboard`, `paper`) + crisp ink outlines.

### Stage 4 — Voiceover & 6-Layer Audio (`references/07_AUDIO_VO_SFX.md`)
```bash
python "SKILL/pov-painted-3d/scripts/sfx_synth.py" "Project/<N>_project/assets/sfx"
python "SKILL/pov-painted-3d/scripts/mix_audio.py" "Project/<N>_project/src/episode/timeline.json" --assets "Project/<N>_project/assets" --out "Project/<N>_project/assets/master_audio.wav"
```
*Gate:* User auditions mixed audio before final animation lock.

### Stage 5 — Direct Continuous POV Camera, Handheld Props & Lighting (`references/05_LIGHTING_AND_COLOR.md`, `references/06_POV_CAMERA_DIRECTING.md`)
- Drive smooth single-take head motion (`evaluatePovTrack`) with 6-layer human physics + handheld POV props (`deskHands`, `phone`, `flashlight`, `noteRaise` + `noteCard`, `cupHold`, `radioHold`).
- Light scenes using any of the 9 calibrated moods (`daylight`, `lockdown`, `hallway`, `exterior`, `twist`, `warmNight`, `sunset`, `neon`, `emergency`) or custom `lighting.registerMood(...)`.

### Stage 6 — 3D Collision Audit, Live Preview & Quantitative Style Audit (`references/08_QA_AND_STYLE_GATES.md`)
```bash
node "SKILL/pov-painted-3d/scripts/render.mjs" audit "Project/<N>_project/src/episode" --step 0.2
node "SKILL/pov-painted-3d/scripts/preview.mjs" "Project/<N>_project/src/episode"
node "SKILL/pov-painted-3d/scripts/render.mjs" stills "Project/<N>_project/src/episode" --at 1.5,5.5,10.5,14.5 --out "Project/<N>_project/verify/stills"
python "SKILL/pov-painted-3d/scripts/check_pov.py" --episode "Project/<N>_project/src/episode" --stills "Project/<N>_project/verify/stills" --moods "neon,warmNight,lockdown,twist" --report "Project/<N>_project/verify/style_report.json"
```
*Gate:* **Hard Zero-Clipping Gate (`render.mjs audit` MUST return 0 overlaps)** + inspect stills for style lock, cross-scene cast consistency, smooth walk/pose transitions (`evaluateWalkPath` + `applyPath` / `blendPose`), and readability (offer optional **Impeccable** visual audit before final render).

### Stage 7 & 8 — Render MP4 (`1080×1920 @ 30fps`) & Full QC
```bash
node "SKILL/pov-painted-3d/scripts/render.mjs" video "Project/<N>_project/src/episode" --out "Project/<N>_project/<slug>.mp4" --width 1080 --height 1920 --fps 30 --audio "Project/<N>_project/assets/master_audio.wav"
python "SKILL/pov-painted-3d/scripts/check_pov.py" --video "Project/<N>_project/<slug>.mp4" --out "Project/<N>_project/verify"
```
Inspect full 1 fps `contact_sheet.jpg`, confirm `-14.5 LUFS`, deliver `.mp4`, `thumbnail_9x16.png`, and `publish.md`.
