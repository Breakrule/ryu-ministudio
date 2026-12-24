---
name: mini-studio
description: "Entry-point 2-step style selector, director storyboard router, anti-sameness ledger gate, zero-copyright asset firewall, and YouTube Green-Dollar compliance hub for Mini Studio. Use whenever the user asks to create, animate, storyboard, script, or render a video, Short, Reel, TikTok, or Threads loop in Mini Studio without naming a specific style. Routes across 26 clean active SKILL/<package>/ style bundles (including 15-style artemnovitckii-style-pack suite, 20-style stickman-style director, ricks-style 2D-in-3D cartoon shorts, and flagship handdrawn-cinema, editorial-collage, clay-diorama-3d, ui-native-motion, riso-notebook-loop, physics-sim-arcade, iso-cozy-diorama, ps1-retro-3d, scale-and-data-race, blob-comedy-skit, fern-terrain-doc), enforces Project/<N>_project/ isolation, storyboard_gate.py, director_gate.py, episode_ledger.py uniqueness, and asset_firewall.py copyright hygiene."
---

# Mini Studio — Director Router, Style Selector & Quality Harness

All animation style bundles live in `d:\animation\Mini Studio\SKILL\<package>\` (**read-only during video production — never write project outputs, frames, `node_modules`, or `__pycache__` inside `SKILL\`; modify `SKILL\` only under explicit user maintainer override per `AGENTS.md` §1.1**). Shared cross-style upgrades live in `d:\animation\Mini Studio\Tools\upgrades\`.

---

## Step 1 — Interactive 2-Step Style Selection + Anti-Sameness Check (Mandatory Gate)

Before writing any script, storyboard, or code:

1. Check `Project/STUDIO_LEDGER.json` (`python "Tools/director/episode_ledger.py" history`) so you actively suggest **fresh styles** instead of repeating the last project's style.
2. **Shortcut rules:**
   - If the user **already named a specific style**, skip to **Step 1C / Step 2**.
   - If the user **already named a category**, skip Question 1 and ask only Question 2.
3. Otherwise run a **2-step interactive selection** via `ask_question`:

### Step 1A — Ask Category First (5 Groups)
1. **Cutaway, How-It-Works & Physics Sims** — Open up everyday machines/objects & narrated physics/crowd/marble/sorting simulations (`3d-blueprint-cutaway`, `pixel-xray-cutaway`, `physics-sim-arcade`)
2. **2D Character, Illustrated Cinema, Parables & Comedy** — Illustrated true stories, squishy blob micro-comedy skits, 20-style stickman director, 2D-in-3D toon shorts, character stories & psychology parables (`handdrawn-cinema`, `blob-comedy-skit`, `ricks-style`, `stickman-style`, `2d-in-3d-toon`, `silhouette-psych-parable`, `pastel-stickman-story`)
3. **3D Storytelling, Dioramas, Retro 3D & POV** — Cozy isometric 3D rooms, 5th-gen PS1 retro mystery, tactile stop-motion clay, handcrafted pop-up papercraft, first-person painted-3D POV & blocky 3D avatars (`iso-cozy-diorama`, `ps1-retro-3d`, `clay-diorama-3d`, `papercraft-popup`, `pov-painted-3d`, `blocky-3d-showcase`)
4. **Explainer, UI Motion, Riso, Collage, Data & STEM** — Liquid Glass & Retro-95 OS UI motion, Risograph boiling notebook loops, 3D dark-terrain mini-docs, bar-chart & 3D scale races, documentary collage, 8-bit pixel explainers, Manim STEM & 29-style HTML (`ui-native-motion`, `riso-notebook-loop`, `fern-terrain-doc`, `scale-and-data-race`, `editorial-collage`, `pixel-animation-v2`, `manim`, `rez-motion-custom`, `29-style-html-anim`)
5. **Quick Reels & 3D Explainers (`artemnovitckii-style-pack`)** — 15-style Reel suite (`ps2`, `sims`, `roblox`, `anthropic`, `vox`, `graph`, `map-route`, `breakdown`, `minimalistic-graphics`, `dan-koe`, `kurzgesagt`, `low-poly`, `minecraft`, `stick-figure`, `zach-d-films`)

### Step 1B — Exact Styles Within Each Category

#### Group 1: Cutaway, How-It-Works & Physics Sims
| Style ID | Skill Entry File | Key Spec & Notes |
| :--- | :--- | :--- |
| **`3d-blueprint-cutaway`** | `SKILL/bedah-klasik/SKILL.md` | ~40s `9:16` cutaway, Three.js + HyperFrames, live HUD + sparkline. **Replace bundled Pixabay MP3s with `earshot`/`CC0`; use `Tools/vendor/` offline Three.js + `three_polish_kit.js` shadows.** |
| **`pixel-xray-cutaway`** | `SKILL/pixel-engineering-cutaway/SKILL.md` | `22–28s` `9:16` `@60fps` zero-cut pixel X-ray loop (supports tight VO + captions overlay). **Use `compose_bgm.py` for unique BGM (never repeat hardcoded track).** |
| **`physics-sim-arcade`** *(Flagship Clean)* | `SKILL/physics-sim-arcade/SKILL.md` | `60 fps` pure-Python (`pw_python.cmd`) SDF bloom physics, crowd & musical-collision sims (`escape_rings`, `marble_race`, `crowd_bottleneck`, `sorting_battle`) + sample-accurate collision-synced 48 kHz polyphonic WAV synth. **Mandatory VO hypothesis + viewer bet for YPP originality.** |

#### Group 2: 2D Character, Illustrated Cinema, Parables & Comedy
| Style ID | Skill Entry File | Key Spec & Notes |
| :--- | :--- | :--- |
| **`handdrawn-cinema`** *(Flagship Clean)* | `SKILL/handdrawn-cinema/SKILL.md` | `24 fps` original illustrated graphic-novel cinema (`gemini-nano-banana-2.1` multi-ref Character Sheet Lock + HyperFrames 2.5D camera moves + `vo_pipeline.py` OFL captions + interactive end card). **Replaces quarantined `SKILL/zelva-story-video`.** |
| **`blob-comedy-skit`** *(Flagship Clean)* | `SKILL/blob-comedy-skit/SKILL.md` | `30 fps` offline Canvas2D expressive solo/duo squishy bean comedy rig (`8` blended moods, volume-conserving squash-stretch, lip-sync, props, snap-zoom punchlines, `10` comedy SFX WAVs). Built for IG DM shares, Threads `10–15s` loops & Shorts skits. |
| **`ricks-style`** | `SKILL/ricks-style/SKILL.md` | `55–70s` `9:16` 2D bean-head characters in painted 3D toon world (Three.js + Remotion, ink pass, DoF, gliding cameras, Python SFX/march synth). **Study-only `references/frames/` & `sheets/` must NEVER enter project assets or renders; zero creator/channel names.** |
| **`stickman-style`** | `SKILL/stickman-style/skills/directing-stickman-videos/SKILL.md` | 20-style Stickman Video Director: Model Engine (`A1–A10`: Classic B&W, Modern Pop, Prehistoric, Cozy, Historical, Amber Noir, Rubber Hose, Painted Anime, Voxel, Paper Stop-Motion) & Code Engine (`B1–B10`: Line Art, Colorful, Retro TV, Survival Thriller, Avatar Explainer, Meme Story, Pixel Theater, Greek Myth, Whiteboard, Slice of Life) + 890 CC0/CC-BY audio assets. **Zero trademarks in titles/tags.** |
| **`2d-in-3d-toon`** | `SKILL/cartoon-premium-kit/animated-shorts-kit/SKILL.md` *(+ `MASTER_PROMPT.md`)* | `45–65s` flat 2D hand-inked characters in a lit 3D toon world (sun shadows, face shading, DoF). **Never clone `"Ricks Clips"`; import `modern_props_and_cast.js` for non-1930s worlds & `vo_pipeline.py` for alignment.** |
| **`silhouette-psych-parable`** | `SKILL/psych-parable/SKILL.md` | `60–80s` `9:16` psychology parable with 2-bone sloped leg IK silhouettes (HyperFrames). **Apply `SKILL_WRAPPERS.md` §3 `<defs>` leak cleanup, grounded shadows, offline fonts, and fresh phrasing.** |
| **`pastel-stickman-story`** | `SKILL/stikman-cerita/SKILL.md` | 2D pastel comic stickman stories (`pw_python.cmd` + Pillow + FFmpeg) with virtual parallax camera. **Custom non-SMP outfits/cast, grounded shadows, `vo_pipeline.py` + `compose_bgm.py` + `earshot`.** |

> **Removed Legacy Package:** `SKILL/zelva-story-video` was physically deleted (zero executable engine + third-party `@ZelvaStudio` media). Always route illustrated true-story requests to **`handdrawn-cinema`** (`SKILL/handdrawn-cinema/`).

#### Group 3: 3D Storytelling, Dioramas, Retro 3D & POV
| Style ID | Skill Entry File | Key Spec & Notes |
| :--- | :--- | :--- |
| **`iso-cozy-diorama`** *(Flagship Clean)* | `SKILL/iso-cozy-diorama/SKILL.md` | `30 fps` offline Three.js r187 `OrthographicCamera` cozy cutaway miniature rooms (`rainy-coder-loft`, `midnight-ramen-bar`, `sunlit-bookshop`, `tiny-micro-apartment`), `2048×2048` PCF shadows, procedural wood/felt/rug textures, snap-in furniture springs, rain/steam shaders, `Box3` collision audit. |
| **`ps1-retro-3d`** *(Flagship Clean)* | `SKILL/ps1-retro-3d/SKILL.md` | `30 fps` offline Three.js r187 5th-gen retro low-poly mystery (`270×480` `NearestFilter` render target, clip-space vertex-snap wobble shader, 15-bit RGB555 Bayer dither, dense fog, CRT scanlines, RPG typewriter box, binary cliffhanger). **Clean atmospheric mystery only; zero trademarks/gore.** |
| **`clay-diorama-3d`** *(Flagship Clean)* | `SKILL/clay-diorama-3d/SKILL.md` | Tactile miniature stop-motion clay 3D (`24 fps` smooth camera / `12 fps` on-twos characters), matte clay fingerprint textures, 2048×2048 PCF shadows, `CollisionRegistry`, `createSeededCrowd()`, modern cast & vehicles (`Tools/vendor/` offline Three.js). |
| **`papercraft-popup`** *(Flagship)* | `SKILL/papercraft/SKILL.md` | Handcrafted pop-up cardstock 3D/2D diorama (`pw_python.cmd` + Three.js r187), dead-matte layered paper, world-colored shadows, tilt-shift macro lens, living weather/creatures, grain foley + felt piano. **Pass `--lufs -14`; pair with `STORYBOARD_ENGINE.md` + `vo_pipeline.py` for narrated films.** |
| **`pov-painted-3d`** | `SKILL/pov-painted-3d/SKILL.md` *(+ `MASTER_PROMPT.md`)* | `45–120s` `9:16` first-person POV painted-3D stories (`CastRegistry`, 9 lighting moods, built-in interactive end cards, 3D collision audit). **Use `Tools/vendor/` offline libs, `modern_props_and_cast.js` for vehicles/crowds, and keep camelCase mood names.** |
| **`blocky-3d-showcase`** | `SKILL/robmotion/SKILL.md` | Blocky 3D plastic avatar stories (Remotion + R3F, GTAO + 4096 shadows + water + crowd `Army`). **Never use `"Roblox"` in titles/tags; import `modern_props_and_cast.js` for non-Ottoman modern stories.** |

#### Group 4: Explainer, UI Motion, Riso, Collage, Data & STEM
| Style ID | Skill Entry File | Key Spec & Notes |
| :--- | :--- | :--- |
| **`ui-native-motion`** *(Flagship Clean)* | `SKILL/ui-native-motion/SKILL.md` | `60 fps` offline screen-native OS motion (`liquid-glass` refractive frosted Bento widgets/toggles/notifications + `retro-95` beveled desktop cascade, spring physics, live SVG/pixel cursor, `10` haptic SFX WAVs). Built for IG Reels, TikTok, Shorts & `8–15s` Threads loops. **Zero OS trademarks.** |
| **`riso-notebook-loop`** *(Flagship Clean)* | `SKILL/riso-notebook-loop/SKILL.md` | `24 fps` camera / `12 fps` 3-frame seeded ink-boil Risograph zine & notebook doodle loops (`4` cached paper/chalk stocks, `5` multiply spot-ink palettes with offset halftone grain, chisel highlighter sweep, `12` boiling icons). #1 anti-AI Threads & IG Reels visual essay engine. |
| **`fern-terrain-doc`** *(Flagship Clean)* | `SKILL/fern-terrain-doc/SKILL.md` | `30 fps` offline Three.js r187 dark topographic DEM contour isoline mini-docs (`maritime-strait`, `subsea-cable-corridor`, `mountain-megaproject`), glowing dashed supply routes, radar beacons, tactical dossier HUD. **Zero trademark channel names in titles.** |
| **`scale-and-data-race`** *(Flagship Clean)* | `SKILL/scale-and-data-race/SKILL.md` | `60 fps` dual-mode offline data & scale engine: `bar_race` (Canvas2D spring rank-swapping timeline race + milestone callouts) & `scale_parade` (Three.js r187 continuous logarithmic 3D scale pull-back + glowing laser caliper). **Verify numbers in `FACTS.md` + narrate insights.** |
| **`editorial-collage`** *(Flagship Clean)* | `SKILL/editorial-collage/SKILL.md` | `30 fps` HyperFrames mixed-media paper cutout + legal Openverse CC0/PDM archival photo evidence board + red-yarn SVG draw-on + halftone texture + `Lora`/`Inter Tight`/`JetBrains Mono` offline OFL fonts. |
| **`pixel-animation-v2`** | `SKILL/pixel-animation-v2/SKILL.md` | Universal `9:16` (`360×640` -> `3×` `1080×1920 @ 60fps`) Bayer-dithered pixel-art explainer/story via HyperFrames + `check-directing.mjs`. **Check `episode_ledger.py` before picking (avoid back-to-back pixel monoculture).** |
| **`manim`** | `SKILL/manim/SKILL.md` | Programmatic math/physics/CS/algorithm explainers (`Tools/runtimes/manim/manim.cmd`). **Use Pango `Text`/`MarkupText` (no `pdflatex`), custom palette/bg, `vo_pipeline.py`, and NEVER copy quarantined `3b1b` examples.** |
| **`rez-motion-custom`** | `SKILL/motion-graphics/SKILL.md` | Kinetic typography & editorial explainers — **prefer `ui-native-motion` / `riso-notebook-loop` / `editorial-collage` or build via `.agents/skills/video-director` + HyperFrames + `hyperframes-registry`.** |
| **`29-style-html-anim`** | `SKILL/konten-animasi/SKILL.md` | 4-stage `CHECKPOINT-*.md` HTML/SVG explainer pipeline (best styles: `flat-kartun`, `ikon-offset`). **Use `vo_pipeline.py` for real alignment + `compose_bgm.py` (no internet audio downloads per `AGENTS.md` §5).** |

#### Group 5: Quick Reels & 3D Explainers (`artemnovitckii-style-pack`)
15 sub-styles (`ps2`, `sims`, `roblox`, `anthropic`, `vox`, `graph`, `minimalistic-graphics`, `dan-koe`, `map-route`, `breakdown`, `kurzgesagt`, `low-poly`, `minecraft`, `stick-figure`, `zach-d-films` / alias `zach-3d-films`). **Always run `build.py` via `python "Tools/runners/win_npx_run.py" --local-hf`, apply `SKILL_WRAPPERS.md` §5 Windows/read-only fixes, add unique audio via `compose_bgm.py`/`earshot`, and NEVER include trademarked brand/creator names in titles or tags.**

### Step 1C — Ask Custom Duration Tier (Eligible Styles Only)
Skip Step 1C only for `pixel-xray-cutaway`, `pixel-animation-v2`, and `artemnovitckii-style-pack`. For all other styles, ask: `50–60 sec` | `1–10 min` | `>10 min` (full chaptering rules: `Tools/guides/duration/DURATION_GUIDE.md`).

---

## Step 2 — Mandatory Pre-Production Director Gates (Before Any Scene Code!)

Execute these 4 fast gates in order (see `Tools/director/STORYBOARD_ENGINE.md` & `Tools/director/CRAFT_POLISH_SPEC.md`):
1. **Uniqueness DNA Gate:** Run `python "Tools/director/episode_ledger.py" suggest` then validate your chosen 9 DNA dimensions via `python "Tools/director/episode_ledger.py" check ...` (`>= 6/9` dims differ from prior project; `>= 4/6` core dims differ from last 3 projects).
2. **Director Treatment + Truth + Interactive Beat Map:** Write `Project/<N>_project/src/TREATMENT.md` (3 structures -> kill 2, 0–3s muted hook, pattern interrupt every 2–4s, >= 1 interactive audience mechanic, 9-column storyboard covering Props/Crowds/Characters/Lighting/Shadows/Texture/Camera/Sound/Guards), `src/FACTS.md`, and `src/script_brief.md` (humanized via `Tools/standalone/humanizer/CHEATSHEET.md`).
3. **Machine-Verified Storyboard Gate + Visual Animatic:** Write `Project/<N>_project/src/timeline.json` and pass:
   ```powershell
   python "Tools/director/storyboard_gate.py" "Project/<N>_project" --animatic "Project/<N>_project/verify/animatic.html"
   ```
4. **Read Chosen Style + Minimal Supplements:** Read the chosen style's `SKILL.md` + mapped lazy supplements in `Tools/guides/references/INDEX.md` + `Tools/upgrades/SKILL_WRAPPERS.md`. Keep `SKILL/` read-only during production; prefer `Tools/vendor/` offline libs & OFL fonts.

---

## Step 3 — Production, Shared Workspace & Audio Craft (`Project/<N>_project/`)

1. Create next numbered folder `Project/<N+1>_project/` (`src/`, `assets/`, `verify/`, `build/`). Never overwrite prior projects.
2. **Look Proof Stills First (Phase 3):** Render 2–4 full-size stills of the most distinct beats -> inspect shadows, matte/specular material honesty, grounded contacts, collisions (`CollisionRegistry`/`LayoutGuard`), and unified safe zones (`9:16` `x: 60..885, y: 250..1500`).
3. **Layered Unique Audio (`-14.0 LUFS`, `<= -1.0 dBTP`, `48 kHz` stereo):**
   - VO + word timestamps: `Tools/pipeline/audio/vo_pipeline.py` (via `pw_python.cmd`).
   - Unique BGM: `compose_bgm.py` (unique genre/key/BPM/seed + pre-hero silence + `beats.json`) OR verified CC0/CC-BY via `openverse_cli.py` + `real-sound`.
   - Foley & SFX: package synth -> `earshot` -> `real-sound` -> `Tools/pipeline/sfx/` (last fallback). Respect `AGENTS.md` §5 bans.
   - Mix & 2-pass master: `Tools/pipeline/audio/master_audio.py` (supports `--vo`, `--bgm`, `--sfx`, `--sfx-cues`) or `real-sound/scripts/mix.py`.
4. Wrap noisy commands with `python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/cmd.log" -- <cmd>`.

---

## Step 4 — Verification, Critic, Firewall & Delivery Gates

**Stage A — Before Final Render (Look Proof / Preview Stage):**
- Ask user `(Yes/No)` to run **Impeccable** on HTML/UI cards/thumbnail + inspect full-res Look Proof stills against `Tools/director/CRAFT_POLISH_SPEC.md`.

**Stage B — After Final Render (Mandatory Quality & Zero-Copyright Gates):**
1. **Unified Director Post-Render Gate (`verify/SCORECARD.md`):**
   ```powershell
   python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"
   ```
   (Runs `storyboard_gate.py`, `qc_render.py` + `video-director/scripts/qa_video.py`, `earshot timeline`, `asset_firewall.py`, `check_green_dollar.py`, and `STUDIO_LEDGER.json` check in one command; requires `SHIP` or resolved `REVIEW` with `0` P0 fails.)
2. **Clean-Context Independent Critic:** Spawn a fresh subagent with `contact_sheet.jpg`, `safe_zone_check.jpg`, `qa/hook_sheet.jpg`, `qa/phone_sheet.jpg`, `TREATMENT.md`, and `FACTS.md` (`Tools/standalone/video-director/video-director/references/quality.md` §4). Must score `>= 8/10` on all axes with `0 P0` before shipping.
3. **Manifest Init (if new media added) & DNA Record:**
   ```powershell
   python "Tools/pipeline/compliance/asset_firewall.py" "Project/<N>_project" --init
   python "Tools/director/episode_ledger.py" record --project "<N>_project" ...
   ```
4. **Prune Temp Bloat (Optional):** `python "Tools/runners/clean_project.py" "Project/<N>_project"` after final ship.
5. **Report Token Usage:** Report exact tokens if exposed by runtime, else clearly state unavailable and give a labeled `~est.`.
6. **Ask User `(Yes/No)` for Optional Deep Green-Dollar Review** of `Project/<N>_project/verify/compliance_report.md`.
