# Video Director Audit & Object-Variety Diagnosis — Project 2

**Target:** `Project/2_project/What_Doomscrolling_Does_To_Your_Brain_9x16.mp4` (`1080×1920 @ 60fps`, `48.00s`)
**Tools Run:** `Tools/standalone/video-director/video-director/scripts/qa_video.py` + Blind Independent Motion Critic subagent (`references/quality.md` §4)
**Evidence Sheets:** `verify/vd_qa/report.md`, `verify/vd_qa/hook_sheet.jpg`, `verify/vd_qa/beats_sheet.jpg`, `verify/vd_qa/phone_sheet.jpg`
**Disclosure:** Audio was measured (not heard); `FACTS.md` and `timeline.json` were not present in the original build.

---

## 1. Automated Measurement Summary (`qa_video.py`)

| Status | Check | Measured Result |
|---|---|---|
| **PASS** | Frame 0 | `mean 30.3`, `contrast 32.3` |
| **PASS** | Loudness | `-14.3 LUFS` (target `-14.0 ± 1`), True Peak `-1.2 dBTP` (`<= -1.0`) |
| **PASS** | Planned Cuts | `max error 0.0 f` on `9.0, 20.5, 31.5, 40.5s` (16 unplanned internal hard cuts/flash frames detected) |
| **FAIL** | Single-Frame Flash | `16.467s` (`sin(dt * 98)` jackpot shake aliasing against Bayer dither at 60 fps) |
| **FAIL** | Loop Seam Velocity | `seam 0.333/255`, **`speed_ratio = 0.49`** (fails `0.5–2.0`; 15 identical frozen copies `47.75–48.00s`) |
| **FAIL / WARN** | Dramatic Audio Arc | Silence landed cleanly `36.05–36.50s`, but **`silence_before_peak: false`** — loudest 100 ms landed 6.6 s late at **`43.1s` (`-6.5 dBFS`)** instead of `36.53s` |
| **WARN** | Frozen Stretches | `41.68–42.80s` (`1.12s` dead hold after phone flip) and `44.80–46.80s` (`2.00s` dead hold on takeaway brain) |
| **WARN** | Pops / Snaps | `8.183s` (nightstand pop-off), `8.783s` (phone clip), `15.0s` (panel swap), `35.383s` (room boolean snap), `42.8s` (nightstand pop-off) |

---

## 2. Blind Independent Critic Scores (`quality.md` §4)

**Verdict: `one more pass` (Reject — 0/9 axes >= 8, 7 P0 defects)**
**Single Weakest Shot:** `40.50s–42.80s` (`scene-reset` Beat 1 — opens on a 100% blank `#0B1121` frame, 1D card-squash stick flip, audio thud `0.47s` early, `1.12s` dead freeze, 7px micro-text badges).

| Axis | Score | Primary Defect |
|---|---:|---|
| Hook | **4/10** | 42 px headline (half of `84 px` floor); brain invisible until `3.50s`; scroller frozen `0–3s` |
| Clarity | **6/10** | Macro 3-step arc reads muted, but 3 brief actions dropped (`02:14` flash, slot in VS, 30s timer/wave) |
| Readability | **3/10** | All terms/labels rendered at `scale=1` = `21 px` @ 1080p (`7 px` @ 360px phone width); `31.50s` battery clipped off-right |
| Motion quality | **4/10** | `16.467s` flash FAIL, `47.75–48.0s` loop speed FAIL, 5 boolean pop snaps, 1D phone card-flip, un-eased speech bubbles |
| Rhythm & variety | **4/10** | `1.12s` + `2.00s` dead freezes, 12-frame whiteout strobe (`36.50–36.68s`), uniform slideshow cadence |
| Composition & look | **4/10** | 6 AI-tells: persistent top HUD bar, identical `BG_NODES` backdrop across 4 acts, repeated Bayer halos, skeleton phone bars, blank frames `20.5s`/`40.5s` |
| Continuity | **3/10** | Blank transition grounds at `20.50s` and `40.50s`, teleporting brain (`24.5s`/`28.2s`), face popping on/off |
| Truth | **2/10** | 7 untraced illustrative metrics (`88%`, `84%`, `22%`, `98 BPM`, `142`, `19%`, `0–100%`) with zero `ILLUSTRATIVE`/`SCHEMATIC` label; in-transit values on paused frames; 30s = 100% PFC over-claim |
| Sound sync | **4/10** | Loudest 100 ms at `43.1s` instead of `36.53s` payoff; `sfx-phone-flip` `0.47s` early; `sfx-zoom-whoosh` pasted on all 5 cuts |

---

## 3. Root Cause: Why `pixel-8bit-explainer` Looks "Style-Locked" With Limited Object Variety

Your observation is 100% spot on. Even though `SKILL/pixel-8bit-explainer/SKILL.md` allows 4 visual sourcing modes, building inside `render-kit/engine/` using procedural canvas primitives locks every video into the exact same visual species as `render-kit/preview-sheet.jpg`:

1. **The 3-Primitive Procedural Ceiling ("Shiny Marble Mascot Syndrome"):** `PixelBuffer` only provides 3 shaded primitives (`fillShadedEllipsoid`, `fillShadedCapsule`, `fillRect`). Every distinct character (`Dopamine`, `Amygdala`, `PFC Pilot`, and even the 8-blob `Brain`) collapses into the exact same shiny Bayer-dithered sphere with identical white sclera `drawKawaiiFace` eyes and cream speech bubbles — swapping topics only swaps RGB hex ramps on the same marble.
2. **Almost-Empty Sprite Pipeline:** `assets/sprites/` only held four tiny `16×16` SVG slot icons (`~10s` of screen time inside tiny 30px squares). Every hero object, room, hand, and prop fell back to raw JS rectangles and circles instead of real 16-bit illustrated scenes (Gemini `PROMPTS.md` quantized to `360×640`), CC0 sprite sheets/tilesets (Kenney / OpenGameArt / itch.io), or large hand-crafted multi-part pixel sprites.
3. **Rigid 3-Band PowerPoint Wireframe (`y=82..148` HUD -> `y=200..390` Floating Toy -> `y=422..508` Navy Telemetry Box):** 8 of 9 beats share the exact same vertical card skeleton with persistent top progress chrome and dark-blue bordered lower boxes.
4. **One Recycled Background Constellation Across 4 Acts:** `BG_NODES` stamps the exact same 15 dots and lines behind Acts 2–5 (`9.0s–46.8s`) with only a color shift; `drawParallaxLayers` and `Camera2D.keyframe` were never used, so there are zero distinct rooms or spatial depth.
5. **Structural Inheritance from `render-kit` Demo:** Inherited the exact same beat grammar as the caffeine reference (white `drawXRayFlash` -> `VS` split -> forced rewind to Frame 0), plus reused the exact same colored-bar `drawPixelPhoneFeed` mockup 5 times.
6. **Bitmap Font Scale Ceiling on `360×640`:** Rendering 5×7 glyphs at `scale=2` (42 px) and `scale=1` (21 px) locks every video into tiny uniform ALL-CAPS pixel labels instead of bold varied display type (`>= 84 px` hook / `>= 48 px` key terms) with breathing room.

---

## 4. Top 3 Priority Fix Cards (`briefs.md` §9)

### Fix Card 1 — Unlock Real Object & World Variety (Break the Procedural-Sphere Lock)
- **DIAGNOSIS:** *"Same film as last time"* (`quality.md` §5) + 3-primitive ellipsoid ceiling + recycled 3-band HUD wireframe.
- **SCOPE:** Visual assets, backgrounds, and stage staging across Acts 1–5 (`0.00s–48.00s`).
- **KEEP:** `9:16` `1080×1920` crisp nearest-neighbor pixel medium (`360×640` Bayer-dithered or 16-bit pixel density), core 3-mechanism neuroscience story (`Dopamine -> Amygdala/Cortisol/Melatonin -> Prefrontal Cortex -> Physical Reset`), `-14 LUFS` audio target.
- **FAILURE NOW:** Three shiny marble mascots (`Dopamine`, `Amygdala`, `PFC Pilot`), 5× stamped 8-blob brain, 5× stamped skeleton-bar phone, one repeated `BG_NODES` dot backdrop, persistent top HUD chrome.
- **TARGET:** Distinct authored environments & silhouettes per act using real visual assets (quantized 16-bit Gemini scenes/cutouts via `PROMPTS.md`, CC0 tilesets/sprites, or bespoke multi-frame pixel-art SVGs/PNGs):
  - **Act 1 (`0–9s`):** Full-bleed illustrated 16-bit late-night bedroom with real bed, lamp, hands gripping phone, and glowing neural reveal by `1.8s` (zero top progress bar).
  - **Act 2 (`9–20.5s`):** Scrolling retro arcade/factory reel room (multi-layer `drawParallaxLayers`) with a distinct mechanical 16-bit slot machine & tactile crank (no floating yellow sphere mascot).
  - **Act 3 (`20.5–31.5s`):** Dedicated anatomical cross-section cutaway (distinct from the marble brain) transitioning smoothly to a glowing blue-light circadian clock room.
  - **Act 4 (`31.5–40.5s`):** First-person retro cockpit/control panel with real mechanical switches & physical power breakers (no marble pilot), cutting cleanly into the `VS` split.
  - **Act 5 (`40.5–48s`):** Full-bleed nightstand diorama with a multi-pose animated hand placing the phone face-down, warm bedside light returning, ending on a clean poster frame (or velocity-matched loop).
- **SHORTCUTS FORBIDDEN:** Swapping RGB ramps on `fillShadedEllipsoid`, reusing `BG_NODES`, keeping top HUD progress bar chrome, or pasting `drawPixelPhoneFeed` skeleton bars.
- **PROOF:** Side-by-side comparison of new `beats_sheet.jpg` & `phone_sheet.jpg` against `verify/vd_qa/beats_sheet.jpg` showing >= 4 distinct spatial worlds and zero marble-character reuse.

### Fix Card 2 — Typography Floors, Honest Data & Muted 0–3s Hook
- **DIAGNOSIS:** Hook < 84 px floor, phone-width legibility fail (`21 px` labels), and untraced fabricated scientific metrics (`Truth: 2/10`).
- **SCOPE:** Typography renderer (`engine/pixel-font.js` / native 1080p crisp bitmap HUD layer), `hook` (`0–3s`), `amygdala-art.js` (`24.5–31.5s`), `scene-pfc.html`, `scene-reset.html`, plus new `FACTS.md`.
- **KEEP:** Concise visual-first copy (`<= 5–6` words per headline), `>= 7:1` contrast, dark outlines, safe-area margins (`x: 60–1020`, `y: 250–1500`).
- **FAILURE NOW:** `42 px` headlines, `21 px` (`7 px` at phone width) terms/labels, `88% STRESS / 98 BPM / 142 SWIPES / 100% PFC IN 30 SEC` presented without citations or `ILLUSTRATIVE` labels.
- **TARGET:** Hook headline `>= 84 px` at 1080p naming `"BRAIN"` + `"SCROLL"` by `1.5s` with visual brain active by `2.0s`; all key scientific terms (`DOPAMINE`, `AMYGDALA`, `CORTISOL`, `MELATONIN`, `PREFRONTAL CORTEX`) `>= 48 px` at 1080p; remove micro-text clutter; replace fabricated percentages/BPM with honest qualitative directional meters (`LOW -> HIGH`, `SURGING`, `SUPPRESSED`) or explicitly badge `SCHEMATIC` beside the graphic; reframe 30-second reset honestly as `"BREAKS THE LOOP"`.
- **SHORTCUTS FORBIDDEN:** Scaling blurry fonts, keeping `scale=1` labels, or keeping unlabeled invented percentages.
- **PROOF:** `hook_sheet.jpg` passes the muted 0–3s test; every remaining word is crisp on `phone_sheet.jpg` (`360px`); every claim traces to `FACTS.md`.

### Fix Card 3 — Technical Fails: Transitions, Flash, Loop Seam & Audio Climax
- **DIAGNOSIS:** `qa_video.py` FAILs (`16.467s` flash, `speed_ratio = 0.49` loop seam), blank frames (`20.50s`, `40.50s`), `1.12s` + `2.00s` dead freezes, and failed dramatic audio peak (`43.1s` instead of `36.53s`).
- **SCOPE:** `camera.js` (`addImpactShake`), `ui-widgets.js` (`drawXRayFlash`, `drawSpeechBubble`), seam transitions (`20.5s`, `31.5s`, `40.5s`, `46.8–48.0s`), `doomscroll-audio-synth.mjs`, and `index.html` SFX cues.
- **KEEP:** `-14 LUFS` / `<= -1.0 dBTP` mastering, `36.05–36.50s` silence drop, `60 fps` constant frame rate.
- **FAILURE NOW:** Single-frame flash at `16.467s`; blank void at `20.50s` & `40.50s`; 12-frame whiteout strobe at `36.50s`; 15 frozen end frames (`speed_ratio = 0.49`); loudest audio peak at `43.1s` (`silence_before_peak: false`); `sfx-phone-flip` `0.47s` early; `sfx-zoom-whoosh` on all 5 cuts.
- **TARGET:** `qa_video.py` exits `0` with: `flashes: []`, zero blank transition frames (transitions composite over actual outgoing frame), `<= 2`-frame targeted climax accent (preserving `>= 7:1` headline contrast), zero unintended frozen stretches, `loudest_at` at `36.50–36.75s` (`silence_before_peak: true`), SFX synced within `<= 2` frames of visual contact, whooshes removed from at least half the cuts, and clean poster ending (or velocity-matched loop `speed_ratio ∈ [0.7, 1.4]`).
- **SHORTCUTS FORBIDDEN:** Dropping QA checks or muting audio tracks globally instead of balancing the climax hit.
- **PROOF:** Clean `qa_video.py` run (`0 FAIL`, `0` unexplained `WARN`) + transition strips across `20.5s`, `36.5s`, `40.5s`, `47.5–48.0s`.
