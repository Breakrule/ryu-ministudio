# Breakdown & Remake Plan — Original 7-Video Benchmark Corpus

> **Historical Reference Note:** This document preserves the empirical `rea-video` forensic study of the original 7 science/medical benchmark videos from which the skill's `360×640` Bayer-dithered pixel medium, typography hierarchy, and `-14 LUFS` audio floor were extracted. The finalized skill (`SKILL.md`, `STYLE.md`, `REMIX.md`, `PROMPTS.md`, `FREE-ASSETS.md`) generalizes this medium to **all topics**, flexible durations/BPMs, free CC0 assets, bespoke camera moves, and optional Gemini image generation.

Generated from `rea-video` (`survey` -> `decompose` -> visual + direct-audio `review` -> `apply-review` -> `videomd --check`) plus cross-corpus pixel-grid, color-palette, and EBU R128 loudness forensics across all **7 target videos** in `target/`.

---

## 1. Executive Verdict

- **Primary Production Method:**
  - **5 of 7 videos (`@science_in_8bit` series — Lightning, Knuckle, Liver, Cochlea, Saliva):** **100% `code_render`** (programmatic `360×640` ordered Bayer-dithered pixel framebuffer upscaled 3× nearest-neighbor to `1080×1920 @ 60fps`, or 2× to `720×1280 @ 30fps`). Zero filmed footage, zero AI video generation, zero spoken voiceover.
  - **2 of 7 videos (`How Leech Work`, `How Toe Nails Work` — Medical Cutaway series):** **97% `anim_2d` (hand-drawn 2D pixel-art sprite animation) + 3% `code_render` (reticle zoom, cyan cutaway wipe viewport, speed badges, diagonal leader-line callouts)** at `720×1280 @ 30fps`. Zero filmed footage, zero AI video generation, zero spoken voiceover.
- **Universal Structural DNA Across All 7 Videos:**
  1. **Exact 29–36s vertical 9:16 format** (clustering at **`32.0s` = 16 bars @ 120 BPM**).
  2. **100% Zero-Voiceover:** Pure 8-bit chiptune BGM (`115–120 BPM`, `C` or `F` major) + crisp diegetic retro SFX (`11–17` hits/video), mastered tightly to **`-14.0` to `-14.3 LUFS`**.
     - *Audio Review Correction:* Offline `rea-video` flagged chiptune synth leads in `saliva` (`400.9 Hz`) and `leech` (`232.1 Hz`) as "female TTS voice-over." Direct audio listening confirmed **zero spoken voice** across all videos; those stems are bright square/marimba chiptune lead lines.
  3. **Zero Hard Scene Cuts:** Single unified 2D anatomical world linked by smooth ease-in-out pan/zoom (`0.7–2.0s`) or a symmetrical cyan-bordered vertical cutaway wipe (`0.3–0.5s`).
  4. **Seamless Infinite Loop:** Every single video returns pixel-exact to Frame 0 during its final `1.0–3.5s` so TikTok/Reels/Shorts autoplay loops invisibly.

---

## 2. Full 7-Video Target Corpus Matrix

| # | Topic | Mode | Res / FPS | Dur | Virtual Grid | Dominant Ground & Gold | Loudness | Loop Hook -> Payoff |
|---|---|---|---|---|---|---|---|---|
| 1 | **Lightning Safety** | Mode A (`code_render`) | 720×1280 @ 29.8fps | 31.9s | `360×640` (2×) | `#1F2949` slate / `#F5D34A` | `-14.3 LUFS` | Window flash -> `3 SEC = 1 KM` shockwaves -> `WHEN THUNDER ROARS, GO INDOORS` -> window loop |
| 2 | **Knuckle Cracking** *(deep breakdown)* | Mode A (`code_render`) | 1080×1920 @ 59.8fps | 32.0s | `360×640` (3×) | `#13173E` cobalt / `#FEA53C` | `-14.3 LUFS` | Bubble pop + soda metaphor -> `20:00` timer -> 60-yr dual split + X-ray flash `HEALTHY` -> single joint loop |
| 3 | **How Leech Work** *(deep breakdown)* | Mode B (`anim_2d` + `code_render`) | 720×1280 @ 30.0fps | 33.3s | `~90×160` macro / `~180×320` micro | `#080D0E` obsidian / `#904651` dermis | `-14.1 LUFS` | Swamp leg -> reticle zoom + cyan wipe -> `3 JAW` / `CARD PEEL` / `FIBRIN WEB` / `Y-SCAB OFF` -> swamp loop |
| 4 | **How Toe Nails Work** | Mode B (`anim_2d` + `code_render`) | 720×1280 @ 30.0fps | 29.3s | `~90×160` macro / `~180×320` micro | `#080D0E` obsidian / `#B36770` dermis | `-14.1 LUFS` | Foot + clipper -> cross-section `BAD CUT` / `PAIN` / `PLATELETS` / `HEALING` -> healed foot loop |
| 5 | **Liver Regeneration** | Mode A (`code_render`) | 720×1280 @ 29.8fps | 31.9s | `360×640` (2×) | `#2D0E3D` plum / `#FB7CE5` cell | `-14.2 LUFS` | `LOSE 70%` + `NO PROBLEM.` -> hex cell zoom mitosis -> `100%` -> 2 donated pieces regrow -> loop |
| 6 | **Hearing Test (Cochlea)** | Mode A (`code_render`) | 1080×1920 @ 59.8fps | 36.0s | `360×640` (3×) | `#131B46` navy / `#FDD13F` | `-14.3 LUFS` | Live `8,000 -> 16,000 Hz` sine tones + lighting cochlea hair cells -> `COMMENT YOUR NUMBER` -> ear loop |
| 7 | **Don't Swallow (Saliva)** *(deep breakdown)* | Mode A (`code_render`) | 1080×1920 @ 59.8fps | 34.0s | `360×640` (3×) | `#41133C` berry / `#FDD23F` | `-14.0 LUFS` | `DON'T SWALLOW` 20s timer -> pan down to trachea/esophagus `GULP!`/`PHEW` -> `585 TINY BREATH-HOLDS` -> mouth loop |

---

## 3. Deep `rea-video` Breakdowns (Summary)

*(Full media/stem `breakdown/` archives are kept separate from this portable skill package.)*

All three full `VIDEO.md` packages passed `rea-video videomd --check` after human-eye visual review (`apply-review`):

### A. Saliva (`saliva`)
- **Verdict:** `code_render 100%` (confidence `0.921`), `59.82 fps`, `120.2 BPM` (`C major`), `60%` beat-synced transitions, `17` SFX hits (`14` distinct retro clicks/dings/pops), zero voiceover.
- **Timeline:**
  - `#1 (0.00–0.47s)`: Opening hook `DON'T SWALLOW` inside pink pixel mouth (Frame 0 live).
  - `#2 (0.47–13.50s)`: 20s countdown (`20 -> 9`), rising blue saliva wave, sweating tongue, `NOPE!` speech bubble (`10.6s`).
  - `#3 (13.50–23.65s)`: `0.87s` vertical slide down to throat fork (`AIR` vs `FOOD`), bolus `GULP!` (`21.5s`), epiglottis seals trachea, `PHEW` bubble (`22.1s`).
  - `#4 (23.65–30.97s)`: Zoom-out dual view (mouth + throat), rolling stat counter `0 -> 585 TINY BREATH-HOLDS`.
  - `#5 (30.97–32.97s)`: `2.03s` smooth zoom back into mouth close-up, `DID YOU MAKE IT? NOW TRY NOT TO THINK ABOUT IT`.
  - `#6 (32.97–33.97s)`: `1.0s` loop handoff matching Frame 0 pixel-exact.

### B. Knuckle Cracking (`knuckle`)
- **Verdict:** `code_render 100%` (confidence `0.983`), `59.81 fps`, `120.2 BPM` (`F major`), `67%` beat-synced transitions, `11` SFX hits, zero voiceover (`Voice: False`).
- **Timeline:**
  - `#1 (0.00–20.17s)`: Single kawaii bone joint pops open -> blue gas bubble nucleates -> soda thought bubble (`6.1s`) -> `20:00 -> RELOADED` countdown.
  - `#2 (20.17–24.52s)`: `0.72s` smooth zoom-out horizontal split (`CRACKED` vs `NEVER`), year counter rolls `4 -> 60 YEARS`, ending on a crisp **1-frame white X-ray flash at `24.48s`**.
  - `#3 (24.52–28.42s)`: Post-flash sparkles + neon green `HEALTHY / HEALTHY`, `NO ARTHRITIS IN EITHER HAND` -> `SEND THIS TO YOUR KNUCKLE CRACKER`.
  - `#4 (28.42–31.97s)`: `1.15s` smooth zoom-in returning left joint to Frame 0 coordinates -> seamless loop.

### C. How Leech Work (`leech`)
- **Verdict:** Mixed `anim_2d 97% + code_render 3%`, `30.0 fps`, `114.8 BPM` (`F major`), `16` retro SFX hits, zero voiceover.
- **Timeline:**
  - `#1 (0.00–2.80s)`: Macro swamp wading leg, leeches attach, white reticle `[ ]` locks on at `2.30s`.
  - `#2 (2.80–3.50s)`: `0.83s` rotated zoom + `0.53s` cyan-bordered vertical cutaway wipe opening (`code_render`).
  - `#3 (3.50–29.33s)`: Locked 4-layer pixel skin cross-section (`▶ SLOW` -> `▶▶ HR` -> `▶▶ DAY 6`), leader-line callouts (`3 JAW`, `CARD PEEL`, `FIBRIN WEB`, `MACROPHAGE`, `Y-SCAB OFF`).
  - `#4 (29.33–29.73s)`: `0.27s` reverse cyan cutaway wipe closing (`code_render`).
  - `#5 (29.73–33.33s)`: `0.63s` reverse zoom-out to healed macro leg with water ripples & fresh leeches entering -> seamless loop.

---

## 4. Remake & Cross-Topic Adaptation Strategy

### Why HyperFrames + Deterministic Pixel Canvas Beats Video Generation Models Here
Attempting to replicate `@science_in_8bit` with AI video generators (MiniMax H3, Seedance, Kling, Veo) fails on **four hard requirements** of this genre:
1. **Pixel-grid integrity:** Video diffusion models blur, shimmer, and melt 1-vpx outlines and 4×4 Bayer dithering patterns within 1–2 seconds.
2. **Typography & live counters:** AI models garble pixel countdowns (`20:00 -> 19:59`, `0 -> 585`, `14,000 Hz`).
3. **Exact scientific diagrams:** Mechanisms (epiglottis switching pipes, cavitation bubble nucleating, macrophage cleanup) drift into nonsense hallucinations.
4. **Pixel-exact seamless loops:** Only programmatic timelines guarantee `frame(last) == frame(0)`.

### Recommended 3-Track Remake Architecture (All Inside `render-kit/`)

| Element | Recommended Production Track | Why |
|---|---|---|
| **Base Canvas, Bayer Shading, Camera Rig, Transitions, Headlines, Counters, Speech Bubbles, Kawaii Eyes, Cutaway Wipes** | **HyperFrames + `render-kit/engine/`** (`360×640` deterministic `PixelBuffer` via `hf-seek`) | 100% pixel-exact, crisp 60fps easing, instant topic/copy swaps via `episode.config.js`, zero AI flicker, exact seamless loop |
| **Complex Organic Hero Sprites (Optional — e.g. insects, detailed hands, intricate Mode B organs)** | **Aseprite / LibreSprite** (hand-crafted) OR **AI Pixel Sprite Gen** (PixelLab / Retro Diffusion / GPT Image 2.5 -> quantized to `360×640` transparent PNG) -> blitted into `PixelBuffer` via `fb.blitExternalImage()` | Combines rich custom pixel illustration with deterministic HyperFrames camera, eyes, callouts, and lighting |
| **Soundtrack & Diegetic Pixel SFX** | **120 BPM Chiptune Loop** (`engine/sfx-synth.mjs` starter, FamiStudio/BeepBox, or HeyGen/Suno chiptune track) + **ChipTone/jsfxr SFX** placed `+0.03s` after hits + FFmpeg `-14 LUFS` master | Replicates the exact zero-voiceover viral audio feel measured across all 7 target videos |

### Cost & Licensing Options (Per `rea-video` Remake Routes)
1. **HyperFrames Code Rebuild (Recommended — Included in `render-kit/`):** Open-source Apache-2.0 framework, local headless Chrome + FFmpeg rendering, zero per-clip model cost (uses Node.js + your agent/coding model subscription).
2. **DIY Hybrid (Aseprite + HyperFrames / `rea-video assemble`):** Draw complex pixel sprite layers in Aseprite/LibreSprite and assemble inside HyperFrames or stitch custom clips with `rea-video assemble`.
3. **Optional AI Hybrid (for non-procedural illustration concepts):** Use `capsule-cinema` (`rea-video remake-plan` -> `--dry-run`) or image models (`gpt-image-2.5`, `nano-banana-2.1`, `pixel-lab`) strictly for static reference sprites (never raw AI video for text/counters), then quantize and animate inside HyperFrames.
4. **ChatCut (rea-video sponsor):** Desktop/web AI editor if you prefer timeline-based hosted editing (account required; AI generation uses paid membership credits).
