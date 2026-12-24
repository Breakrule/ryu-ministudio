# Mini Studio — Custom Duration & Chaptering Guide

External duration framework applied by `mini-studio` **without modifying any read-only bundle inside `SKILL/`**.

---

## 1. Excluded Packages (Native Duration Only — Skip Step 1C)

Do **not** ask for custom duration (`50–60s` / `1–10 min` / `>10 min`) when the user selects any of these 5 active native-duration packages (note: `zelva-story-video` is quarantined — replaced by `handdrawn-cinema`):
1. **`engineering-pixel`** — keep native `32.0s` (`16 bars @ 120 BPM`) zero-cut Pixel-CAD loop spec.
2. **`how-it-works-3d`** — keep native `16–40s` `9:16` `30 fps` directed-time-slowing seamless loop spec.
3. **`pixel-engineering-cutaway`** (`pixel-xray-cutaway`) — keep native `22–28s` zero-cut seamless loop spec.
4. **`pixel-animation-v2`** — keep native `15–90s` (`85–160 BPM` bar-locked) vertical HyperFrames spec.
5. **`artemnovitckii-style-pack`** (all 15 sub-styles) — keep each sub-style's native duration spec.

---

## 2. Duration Tiers (Eligible Packages)

Eligible packages: `bedah-klasik`, `stikman-cerita`, `stickman-style`, `psych-parable`, `cartoon-premium-kit`, `ricks-style`, `robmotion`, `pov-painted-3d`, `papercraft`, `motion-graphics`, `konten-animasi`, `manim`, `handdrawn-cinema`, `editorial-collage`, `clay-diorama-3d`, `ui-native-motion`, `riso-notebook-loop`, `physics-sim-arcade`, `iso-cozy-diorama`, `ps1-retro-3d`, `scale-and-data-race`, `blob-comedy-skit`, `fern-terrain-doc`.

| Tier | Target Length | Est. Script Words (ID ~2.5 wps / EN ~2.7–3.5 wps) | Default Aspect Ratio | Render & Pacing Architecture |
|---|---|---|---|---|
| **Short (`50–60 sec`)** | `50–60s` | ~130–160 ID / ~150–190 EN | `9:16` (or package default) | Single tight narrative arc, hook in `0–3s`, single-pass render. |
| **Mid-Form (`1–10 min`)** | `60s–600s` | ~160–1,500 ID / ~180–1,800 EN | Ask **`16:9` vs `9:16`** (`16:9` recommended for `>3 min`) | Split into **chapters of `60–120s`** each. Visual/location/lighting reset every `45–90s`. Render chapter-by-chapter into `build/ch_*.mp4` and join with `ffmpeg -f concat`. |
| **Long-Form (`>10 min`)** | `600s+` | `>1,500` ID / `>1,800` EN | **`16:9` default** (confirm before forcing `9:16`) | Mandatory **2–3 min chapter pipeline** with `CHECKPOINT-ch<N>.md` per chapter so context & token burn stay controlled. Cap 3D WebGL engines at **`30 fps`** (not 60 fps). Render + verify Chapter 1 first before generating remaining chapters. |

---

## 3. Package-Specific Adaptation Modes (Zero Edits to `SKILL/`)

| Package | `50–60 sec` | `1–10 min` | `>10 min` |
|---|---|---|---|
| **`konten-animasi`** | Single arc (~10–12 scenes) | Native chaptering (`60–120s`/bab) + `CHECKPOINT-*.md` | Native multi-chapter (`2–3 min`/bab) + chunked MP4 concat |
| **`motion-graphics`** | Single tight explainer | Chaptered sections with title bumpers + `chunk_*.mp4` | Chaptered deep-dive (`16:9`), section bumpers + visual rhythm resets |
| **`stikman-cerita`** | Single complete story | Multi-act story (`2–5` chapters, resumable `render.py`) | Episodic/multi-chapter story (`2–3 min`/chapter, render + concat per chapter) |
| **`stickman-style`** | Native `50–60s` Short/Reel (`A1–A10` Model Engine or `B1–B10` Code Engine, `9:16`/`16:9`) | Chaptered multi-act stickman explainer/story (`60–120s`/chapter, `B1–B10` FFmpeg concat or staged `A1–A10` clips) | Episodic documentary/story series (`2–3 min`/chapter, `16:9` default, `CHECKPOINT-ch<N>.md`) |
| **`robmotion`** | Native 60fps showcase or story | Multi-place story (`3–6` places, optional `30 fps`, ask `16:9` vs `9:16`) | Multi-chapter story (`2–3 min`/chapter, **`30 fps`**, `16:9` recommended, Place/Chapter 1 approved first) |
| **`cartoon-premium-kit`** | Native 45–65s sweet spot | Multi-act story (`2–4` chapters concatenated; use **Lite** light tier for speed) | Multi-chapter series (`16:9`, **Lite** light tier, chapter-by-chapter Remotion render + concat) |
| **`ricks-style`** | Native `55–70s` vertical 2D-in-3D toon story (`1080×1920` or `2K` `@30fps`, `templates/bridge/`) | Multi-act historical/science short (`2–4` chapters rendered separately & concatenated; prune `remotion-tmp` between chapters) | Multi-chapter anthology (`16:9`/`9:16`, `2–3 min`/chapter, `CHECKPOINT-ch<N>.md`, prune `remotion-tmp` per chapter) |
| **`psych-parable`** | Native 1-fable 9-beat arc | **Anthology Mode:** chain `2–5` distinct parables/biases (`60–90s` each) with chapter title cards instead of stretching 1 fable | **Deep-Dive Anthology:** `5–10` parables/case studies grouped under 1 theme (`16:9`, chapter cards + summary synthesis) |
| **`bedah-klasik`** | Native 1-object teardown (slightly richer detail) | **Multi-Object Teardown Mode:** chain `2–6` related objects/subsystems (`~50–90s` per object, each with its own 3D cutaway) | **Compilation Teardown Mode:** `8–12` objects/mechanisms under 1 theme (`16:9` or `9:16` compilation, rendered per object + joined) |
| **`pov-painted-3d`** | Native single-episode POV arc (`1–2` rooms, `30 fps`, shared `cast.json`) | **Multi-Room / Multi-Part POV:** `2–5` scenes sharing 1 `cast.json`, chaptered render + concat (`9:16` or `16:9`) | **Long-Form POV Series:** `2–3 min`/chapter (`30 fps`), shared `cast.json` consistency lock, `CHECKPOINT-ch<N>.md` per chapter |
| **`papercraft`** | Single pop-up diorama film (`capture.py clip:timeline=... --size reel\|hd --audio`) | **Multi-Page Pop-Up Chapters:** `60–120s`/page fold transition, chaptered `capture.py` + `ffmpeg -f concat` (`16:9` recommended for `>3 min`) | **Pop-Up Storybook Anthology:** `2–3 min`/chapter, `30 fps` cap for Playwright WebGL stability, `CHECKPOINT-ch<N>.md` per chapter |
| **`manim`** | Single tight STEM theorem/visual proof (`-qh`, `30/60 fps`, Pango `Text`/`MarkupText`) | **Multi-Concept Chapters:** `60–120s`/scene (`manim.cmd` per chapter + `ffmpeg -f concat`), visual palette reset per section | **Full Lecture Series (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md`, `vo_pipeline.py` word-synced waits |
| **`handdrawn-cinema`** | Single 24 fps illustrated true story (`25–40` shots, HyperFrames parallax + `vo_pipeline.py`) | **Chaptered Illustrated Mini-Doc:** `60–120s`/act sharing 1 Character Sheet Lock + chapter title plate | **Full Illustrated Documentary (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`editorial-collage`** | Single investigative/mystery collage Short (`30 fps`, HyperFrames + Openverse CC0/PDM) | **Multi-Chapter Evidence Board:** `60–120s`/clue board with distinct paper/palette theme per chapter | **Deep-Dive Documentary (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`clay-diorama-3d`** | Single stop-motion clay vignette (`24 fps` cam / `12 fps` char on twos, `three_polish_kit.js`) | **Multi-Set Miniature Story:** `2–4` dioramas sharing 1 clay cast + chapter concat | **Long-Form Miniature Anthology (`16:9`):** `2–3 min`/chapter @ `24 fps` + `CHECKPOINT-ch<N>.md` |
| **`ui-native-motion`** | `8–15s` Threads loop or `30–60s` Liquid Glass / Retro-95 OS explainer (`60 fps`) | **Chaptered Tech/App Breakdown:** `60–120s` per UI module switching palettes/OS modes | **Deep Tech Essay (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`riso-notebook-loop`** | `8–15s` Threads loop or `30–60s` boiling Risograph visual essay (`24 fps` / `12 fps` boil) | **Multi-Page Zine Essay:** `60–120s` page-flip chapters across `4` paper/chalk stocks | **Notebook Lecture Series (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`physics-sim-arcade`** | `15–60s` narrated arena (`escape_rings`, `marble_race`, `crowd_bottleneck`, `sorting_battle` @ `60 fps`) | **Tournament / Multi-Experiment Mode:** chain `3–6` distinct hypotheses & arenas (`~45–75s` each) | **Physics Experiment Anthology (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`iso-cozy-diorama`** | `12–60s` orthographic snap-in room assembly or cozy vignette (`30 fps`, Three.js r187) | **Multi-Room Architecture Tour:** `2–4` room presets concatenated with smooth chapter cards | **Cozy Miniature Series (`16:9`):** `2–3 min`/chapter @ `30 fps` + `CHECKPOINT-ch<N>.md` |
| **`ps1-retro-3d`** | `15–60s` 5th-gen low-poly mystery vignette + binary choice cliffhanger (`30 fps`) | **Multi-Tape Night Shift Anthology:** `2–4` environments (`night-gas-station` -> `foggy-corridor` -> `lighthouse-dock`) | **Long-Form Mystery Log (`16:9`):** `2–3 min`/chapter @ `30 fps` + `CHECKPOINT-ch<N>.md` |
| **`scale-and-data-race`** | `15–60s` `bar_race` timeline or logarithmic `scale_parade` (`60 fps`) | **Multi-Era Data Deep-Dive:** pair `bar_race` chapters with `scale_parade` perspective breaks | **Full Scale / History Compendium (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`blob-comedy-skit`** | `10–15s` Threads loop or `25–55s` solo/duo bean comedy skit (`30 fps`) | **Sketch Compilation:** `3–6` punchy standalone relatable skits with chapter title cards | **Comedy Anthology (`16:9`):** `2–3 min`/chapter + `CHECKPOINT-ch<N>.md` |
| **`fern-terrain-doc`** | `20–60s` 3D contour terrain + route chokepoint mini-doc (`30 fps`) | **Chaptered Geopolitics / Infrastructure Doc:** `60–120s`/region switching terrain presets | **Full Visual Documentary (`16:9`):** `2–3 min`/chapter @ `30 fps` + `CHECKPOINT-ch<N>.md` |

---

## 4. Chapter Assembly & Concatenation Recipe (`build/`)

When rendering `1–10 min` or `>10 min` in chapters:
1. Build and visually approve **Chapter 1** (preview + optional pre-render Impeccable check) before building Chapters `2..N`.
2. Render each chapter cleanly to `Project/<N>_project/build/ch_01.mp4`, `ch_02.mp4`, ... with identical resolution, fps, pixel format (`yuv420p`), and audio sample rate (`48000 Hz`).
3. Write `Project/<N>_project/build/chapters.txt`:
   ```text
   file 'ch_01.mp4'
   file 'ch_02.mp4'
   ```
4. Concatenate without quality loss, then master loudness (`-14 LUFS`) if approved:
   ```powershell
   ffmpeg -y -f concat -safe 0 -i "Project/<N>_project/build/chapters.txt" -c copy "Project/<N>_project/final.mp4"
   ```
5. Save `CHECKPOINT-ch<N>.md` in `Project/<N>_project/` after every finished chapter on `>10 min` videos so production can resume cleanly across chats without re-reading old code.
