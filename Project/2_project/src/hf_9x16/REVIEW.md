# Visual & Technical QA Review — Doomscrolling Brain (8-Bit Explainer)

## 1. HyperFrames Contract Validation (`check --json`)
- **Result:** `ok: true`
- **Lint:** `0` errors, `0` warnings (6 files scanned; `scene-amygdala.html` refactored with `engine/amygdala-art.js`)
- **Runtime:** `0` errors, `0` warnings
- **Layout & Overlap:** `0` issues across all 9 timeline + 23 overlap samples
- **Craft:** `0` issues across all 384 samples (`0.125s` step)
- **Audio:** `0` errors, `0` warnings (BGM on Track 2, 29 non-overlapping SFX on Track 3 aligned `+0.03s` after visual peaks)

## 2. Visual Snapshot Review (`verify/qa_v1` -> `verify/qa_v2`)
### Issues Found & Fixed in v1 -> v2
1. **Bedroom scroller silhouette (`scene-hook`, `0.0s` / `47.98s`):** Replaced stacked primitive circles with a unified 16-bit SDF side-profile head, proportional neck, modern hair cap, blue-screen-lit hoodie flowing cleanly to the bottom nightstand shelf.
2. **Slot starburst overlap (`scene-dopamine`, `16.5s`):** Moved golden jackpot starburst particles behind `drawRetroSlotMachine` at outer perimeter (`dist: 74..134`) so `NEXT POST?` and `DOPAMINE HIT!` stay 100% unobstructed.
3. **Top HUD neural clutter (all scenes):** Restricted `BG_NODES` to `y = 182..580` so the top safe headline band (`y = 82..156`) stays pure uncluttered dark indigo across every act.
4. **Brain region callout clarity (`scene-amygdala`, `26.5s` & `29.8s`):** Removed overlapping hotspot dot from the kawaii brain's mouth on the Cortisol bar-chart beat, and switched the Melatonin Pineal cutaway to a pure anatomical brain diagram with zero eye collision.
5. **Cockpit ergonomics (`scene-pfc`, `33.0s` & `35.5s`):** Added a 4-LED console power strip and reshaped the PFC Pilot's arm into a natural bent two-segment reach to the `STOP` brake lever.

### Impeccable Pre-Render Audit Fixes Verified in v3 (`verify/qa_v3`)
6. **Two-pass `drawLine` shadow fix (`pixel-renderer.js`):** Separated shadow pass from foreground pass so upward anatomical callouts (`AMYGDALA`, `PINEAL CLOCK`) render bright and crisp over dark skies.
7. **Battery label backplates & high-contrast controls (`brain-art.js`, `scene-pfc.html`, `amygdala-art.js`):** Added `#090E1B` bordered pill backplates behind `SELF-CONTROL BATTERY` and `PREFRONTAL CORTEX RECHARGE`, raised `STOP` button contrast to `#FFFFFF` on `#BF2A45`, and added a `CORTISOL & STRESS` chart header.
8. **Bedroom silhouette & pupil ray aim (`brain-art.js`):** Trimmed left shoulder bulge, blended sleeve start, and targeted cyan rays straight into the scroller's eye pupil (`thumbnail_9x16.png`).
9. **Theming, A11y & 60fps perf (`brain-art.js`, `scene-*.html`):** Wired `data-composition-variables` (`color-ground`, `color-ink`, `color-accent`, `watermark`), added `role="img" aria-label` to all 5 canvases, and cached slot SVG sprites in `Uint32Array` maps to avoid per-frame `getImageData` copies.

## 3. Final Pre-Render Sign-Off Checklist
- [x] **Pixel Purity:** Unified `360×640` integer buffer upscaled `3×` nearest-neighbor to `1080×1920`, ordered 4×4 Bayer dithering, crisp `#080C14` 1-vpx outlines, zero CSS blur/glow.
- [x] **Safe Zones & Copy:** Top progress bar (`y = 82..88`) and 2-line headlines (`y = 104..140`) completely clear of top mobile chrome (`y >= 82 vpx`) and stage graphics (`y >= 186 vpx`).
- [x] **Seamless Loop Integrity:** `frame-00-at-0s.png` and `frame-08-at-47.98s.png` match pixel-for-pixel.
- [x] **Rights & Green-Dollar Hygiene:** 100% original procedural code, local crisp SVGs, original 48kHz stereo Node-synthesized BGM & SFX; clean neuroscience curiosity framing throughout.
