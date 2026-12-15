# REVIEW.md — What If Earth Spun Faster Every 5 Seconds? (`v10` Final)

- **Video:** `What_If_Earth_Spun_Faster_Every_5s_9x16.mp4` (`1080x1920 @ 60.000 fps`, `40.00 s`, seamless loop, visual-only)
- **Automated QA:** `verify/qa_final_v10/report.md` — **14 / 14 PASS**, **0 FAIL**, **0 WARN** (`pops: none`, `single-frame flashes: none`, `cuts vs plan: max error 0.0 f`, `loop seam: 0.621/255 = 0.68x median step`, `speed ratio: 0.99`, `loudness: -14.3 LUFS / -1.6 dBTP`, `loudest moment: 30.05 s (+0.05 s)`, `planned silence: 29.15–29.95 s @ -84.3 dBFS`).
- **Reviewer:** Independent clean-context critic (`4981a5f4-ffa0-469b-a3fd-e0b8f2368dc5`), grading rendered sheets, thumbnail, QA report, and planning docs cold.

---

## 1. Verdict
**`SHIP`** — All 9 axes score `>= 8/10` (`8.44/10` mean) with `0` P0 blockers.

**Muted One-Sentence Test (frames alone vs `TREATMENT.md`):**
- *From frames alone:* Every 5 seconds Earth spins faster—flooding the equator via centrifugal force, shearing clouds into Coriolis superstorm belts, flattening and lightening equatorial weight (`70 -> 55 -> 23 -> 00 KG`) until 17x orbital velocity lifts an equatorial astronaut to `0.0 G`, and finally flinging oceans and crust into a planetary ring past 17x.
- *vs `TREATMENT.md` intended sentence:* Exact semantic match across all causal stages and thresholds without narration.

---

## 2. Scores (1–10)

| Axis | Score | Evidence |
|---|---:|---|
| **Hook** | **9/10** | `hook_sheet.jpg` (`0.00–3.00s`): finished Frame 0, `EARTH SPINS FASTER / EVERY 5 SECONDS` (`~87.5 px`, `18.1:1`), live rotating Earth + orbiting Moon + ticking `IN 5S -> 2S` countdown flashing gold at `3.00s`. |
| **Readability** | **8/10** | All headlines (`~87.5 / ~58.3 px`, `12.5:1–18.1:1`), speedometer tiers, and scale numbers crisp at 360px with zero overprinting; slight deductions for `[SCHEMATIC]` dipping below `y = 514` at `33.90–37.50s` and boxy small `V` in `GRAV VS SPIN`. |
| **Clarity** | **9/10** | All 3 required terms (`CENTRIFUGAL FORCE`, `CORIOLIS EFFECT`, `ORBITAL VELOCITY`) appear verbatim paired directly with animated physical demonstrations; full causal chain unmistakable muted. |
| **Look** | **8/10** | Authentic 16-bit Bayer-dithered `oceanicMap` craft, disciplined gold/coral accent hierarchy, zero AI-tells, poster-grade `20X+` ringed Earth (`30.30s`, `thumbnail_9x16.png`); slight deduction for Scene 3 lower-half HUD stack density and subtle early `2X` arrows (`5.30–6.50s`). |
| **Motion** | **8/10** | Prograde spin, storm shear (`10.30–14.50s`), East-to-West sun whip, anti-twinned `0.0 G` astronaut/crate/droplet float (`25.30–28.72s`), astronaut-centered golden reverse iris (`28.72s`), live rotating VS miniatures, zero pops/flashes, `0.99` loop velocity ratio; capped at 8 because dense sub-0.3s transition strips (`19.6–20.0s`, `30.0–30.25s`) were not in default sheets. |
| **Rhythm** | **9/10** | Exact 5.0 s escalation (`0..30s`) with deliberate back-half sub-beats (`3/4s` ticks, `7.5s` ocean surge, `12.5s` storm thickening, `17.5s` `70->55 KG`, `22.5s` wave slam + `0.3 G` crate arc, `25.6s` float lift, `35.4s` `[INTACT]/[RING]` stamp lock) and true `0.80s` silent breath (`29.15–29.95s`) before `30.00s` payoff. |
| **Continuity** | **8/10** | Persistent Earth + speedometer constants, monotonic `70->55->23->00 KG` scale chain, escalating oblateness (`8X -> 17X -> 20X+`), clean pre-iris UI clear (`28.22–28.42s`), `0.68x` loop seam; minor shifts in `[SCHEMATIC]` vertical placement and `38.35–38.50s` brief speedometer re-entry delay. |
| **Truth** | **9/10** | Every speed, day length, gravity value, and equatorial weight traces verbatim to `FACTS.md`; proportional `GRAV VS SPIN` bars (`0.68 G` at `14X`, `1.0 G` at `17X`), explicit `EQUATOR` pier scoping, zero in-transit label/value mismatches, `SCHEMATIC` badges on all speculative `2X–20X+` tiers. |
| **Sound** | **8/10** | **Measured via `qa_video.py` / FFmpeg ebur128 only — NOT heard by ear.** All automated audio gates pass (`-14.3 LUFS`, `-1.6 dBTP`, `-84.3 dBFS` planned silence `29.15–29.95s`, loudest 100 ms at `30.05s` = `+0.05s` from `hero.t`); capped at 8 pending human ear audition. |

---

## 3. Issues Found

### P0 (Blocker)
None.

### P1 (Non-blocking — tracked for any future v11 pass)
1. **`5.30–6.50 s` (`scene-baseline`, early `2X` boost):** Early `2X` ocean flood ramps gradually toward `7.50 s` and initial yellow pole-to-equator arrows read softly at 360px before peaking at `7.50–9.50 s`.
2. **`20.30–27.50 s` (`scene-weightless`):** Lower-half HUD stack (`EQUATOR` / `0.3 G` / bottom speedometer) leaves a tight `~3–5 vpx` vertical clearance over the pier legs.
3. **`33.90–37.50 s` (`scene-payoff`, VS card):** `[SCHEMATIC]` badge sits below the VS card near `y ≈ 82–84.5%` (slightly below the `80.3%` Reels bottom safe line).

### P2 (Minor polish)
1. **`20.30–27.50 s`:** Small pixel `V` glyph in `GRAV VS SPIN` reads slightly boxy (`GRAU / US` at 360px); crate prop silhouette is compact.
2. **`38.35–38.50 s`:** Bottom `1X` speedometer enters right after the `38.05–38.40 s` VS card exit (settles by `39.20 s`).
3. **`thumbnail_9x16.png`:** `[SCHEMATIC]` sits prominently above ringed Earth; `[20X+]` inner spacing next to `33,400+` / `UNBOUND` is snug (`~1–2 vpx`).
4. **Verification note:** Final audio was verified via automated loudness/peak/silence metrics only, not auditioned by ear.

---

## 4. Single Weakest Shot
**`5.00–7.00 s` (early `2X` boost in `scene-baseline`):** The first post-hook escalation keeps Earth's circular silhouette with smaller pole-to-equator chevrons until the cyan equatorial flood band peaks at `7.50 s`, making the initial `2X` jump softer than `4X–20X+`.

---

## 5. Revision Progression (`v1 -> v10`)
- **`v1 -> v3`:** Fixed retrograde spin, `20X+` `< 0 G` truth, `Camera2D` orbital pivot lock (`ORBIT_CY`), live moving iris dive (`19.60–20.00 s`), periodic parallax dust (`0` frozen stretches), and matched `20X+` thumbnail.
- **`v4 -> v6`:** Extended full-depth ocean/pier to `y = 640`, implemented piecewise-continuous `integratedPulse()` monotonic physics, upgraded 100% of on-screen text to `scale >= 2`, kept astronaut boots honestly planted on `23 KG` (`0.3 G`), and unified `17X` cyan color semantics.
- **`v7 -> v8`:** Eliminated all ring clipping (`outerRx <= 162`), eliminated all 3 QA pops (`[22.6, 28.4, 38.4]`) via continuous `lerpHex` sky/nebula fades and symmetric transitions, mastered two-pass linear `loudnorm` at `TP=-2.0` (`-1.6 dBTP`), reversed Sun East-to-West, and added pier `EQUATOR` plate.
- **`v9 -> v10`:** Fixed `19.60–20.38 s` scale spoiler (`55 -> 23 KG` monotonic roll), centered all HUD/WEIGHT/VS blocks strictly inside `x = 68..292` (`cx = 180` AND Reels-safe), kept closing reverse iris centered on the floating astronaut (`x = 102`, zero limb slicing) after full UI clear (`28.42 s`), added `0.3 G` slow-arcing pier telemetry crate (`22.5–24.4 s`), removed redundant `0.0 G!` bubble, added `35.4 s` `[INTACT]/[RING]` stamp-lock beat + `sfx-clack.wav`, tightened ring halo (`falloff > 0.06`), replaced duplicate `"RING"` with `"UNBOUND"`, and fixed `19.8 s` `SCHEMATIC` off-left exit.
