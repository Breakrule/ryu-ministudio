# Video 2 (`Project/7_project`) — `video-director` Fix Cards (`v1 -> v2`)

Generated from independent clean-context critic review of `v1` (`verify/qa_v1_mp4/report.md` + sheets).

## Fix Card 1 — Physics Truth, Prograde Spin & `FACTS.md` Completeness (`0.00–25.00s`, `33.60–36.90s`, Thumbnail)
- **Scope:** `src/FACTS.md`, `src/engine/earth-stage.js`, `src/compositions/scene-baseline.html`, `scene-storms.html`, `scene-weightless.html`, `scene-payoff.html`, `build/thumb.html`.
- **Must not change:** `40.0 s` 24-bar `144 BPM` musical grid, `oceanicMap` palette, 3 verbatim terms (`CENTRIFUGAL FORCE`, `CORIOLIS EFFECT`, `ORBITAL VELOCITY`), `0.80 s` silence (`29.15–29.95 s`), and `30.00 s` payoff peak.
- **Current failure:** Retrograde Earth/Moon spin (`+spinPhase`); `2X` leaves equatorial land dry; `8X` shows false `62 KG` before `54 KG`; `14X` drops `22 -> 12 KG` and creeps `SPIN` bar to `84%` while HUD stays `14X` / `0.3 G`; 8 displayed values missing from `FACTS.md`; `thumbnail_9x16.png` labels `20X+` ring as `17X` with `BOOST IN 1S`.
- **Observable target:** Prograde West-to-East rotation matching chevron arrows; `>= 85%` equatorial land submerged at `2X` with high-contrast gold/white chevrons; `8X` lands exclusively on `54 KG` right on `scaleDrop = 17.50 s`; `14X` locks at `23 KG` (`0.33 G -> 0.3 G`, `spinFrac = 0.673`); 100% of numbers traced in `FACTS.md`; thumbnail labeled `20X+ · PAST 17X LIMIT · SCHEMATIC` with no boost timer.
- **Banned shortcuts:** Do not hide numbers or fake accuracy by deleting scale/speed readouts.

## Fix Card 2 — Clean Transitions, Zero Overprinting & Continuous Orbital Anchor (`9.60–10.25s`, `19.60–20.25s`, `28.15–30.95s`, `33.60–40.00s`)
- **Scope:** All 4 `src/compositions/scene-*.html` + `src/engine/earth-stage.js`.
- **Must not change:** Seamless periodic Frame `2399 -> 0` wrap (`<= 2x` median step, `0.5–2.0` speed ratio).
- **Current failure:** `28.50–29.15 s` Bayer dissolve overprints `00 KG` onto `NEXT BOOST: 20X...` (3 QA pops); `33.60 s` hard-cuts `20X+` ring to `1X` Earth behind incoming VS panels; `10.0 s` & `30.0 s` jump orbital `ey` (`318 <-> 310`) and `30.0 s` inflates Earth taller (`ery: 44 -> 52`); `20.0 s` iris closes to blank dark frame; `36.55–36.80 s` blank header + `36.80 s` backwards boost-bar pop.
- **Observable target:** Orbital `ey = 314` locked across all orbital scenes; `28.15–28.45 s` clears shoreline HUD before clean iris pull-out (`0` overlapping text boxes, `0` pops); `30.0 s` sheds outward from `(114, 46)` to oblate `(78, 41)`; `33.6–33.9 s` keeps `20X+` ring beneath incoming VS panels; `20.0 s` iris reveals live shoreline (`0` blank frames); `37.20 s` clean loop wrap with pre-zeroed boost bar (`0` pop).
- **Banned shortcuts:** Do not replace transitions with hard cuts to black.

## Fix Card 3 — Phone Readability, Reels Safe Zone, Hook Motion & Audio-Visual Sync (`0.00–40.00s`)
- **Scope:** `src/timeline.json`, `src/engine/earth-stage.js`, `src/compositions/scene-*.html`.
- **Must not change:** Hook `>= 84 px` and Terms `>= 48 px` at `>= 7:1` contrast.
- **Current failure:** `0.0–4.17 s` & `37.77–40.0 s` QA frozen stretches; `4.9 s` blank header pop; 20 s locked framing + copy-pasted boost FX; right `VS` panel extends to `x = 338 vpx` (`> 292`); `8 px @ 360 px` micro-text on core numbers; `sfx-scale-drop` (`17.5 s`) & `sfx-float-lift` (`27.0 s`) out of sync with visual events; `4` uncued SFX (`2.5 s, 4.167 s, 7.5 s, 12.5 s`).
- **Observable target:** `0` QA frozen stretches (`r = 86` lively Earth + drifting cosmic strata + `3.0 s / 4.0 s` countdown ring pulses); `4` distinct tier framings (`1X -> 2X -> 4X -> 8X`); `VS` card strictly inside `x = 16..292 vpx` with `scale=2` primary metrics (`14 px @ 360 px`) held `>= 3.0 s`; every SFX peak locked within `<= 2 frames` of its visual trigger; `0` blank header gaps; quadratic atmospheric halo + softer `34`-row HUD canopy; anti-twinning astronaut limbs.
- **Banned shortcuts:** Do not add random noise/flicker just to beat `freeze_eps`—use purposeful astronomical motion.
