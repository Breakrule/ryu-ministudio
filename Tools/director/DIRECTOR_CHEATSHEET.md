# Mini Studio — Director & Polish Cheatsheet (1-Page Default)

> Compact operational core of `STORYBOARD_ENGINE.md` + `CRAFT_POLISH_SPEC.md`. Open the full bibles only when troubleshooting deep edge cases.

## 1. Pre-Code 4-Gate Checklist (Zero Scene Code Before `0 errors`)
1. **Gate 1 — Episode DNA Lock (`episode_ledger.py`):**
   - Run `python "Tools/director/episode_ledger.py" suggest`, then validate all 9 dims (`style`, `structure`, `hook`, `palette`, `mood`, `cast`, `camera`, `bgm`, `interactive`) via `episode_ledger.py check ...`.
   - Must differ on `>= 7/9` dims (`>= 6/9` floor) vs immediately prior episode and `>= 4/6` core dims (`structure, hook, palette, camera, bgm, interactive`) vs last 3. Same style consecutively requires `--series-override` + 4 changed visual/sonic dims.
2. **Gate 2 — Lean Story & Truth (`src/TREATMENT.md` `<=800` tok + `src/FACTS.md`):**
   - **One-Sentence Spine:** `<Subject> faces <problem>, then <turn>, so viewer feels/discovers <payoff>.`
   - **3 Candidate Structures -> Kill 2:** pick from `mystery-box`, `mechanism-peel`, `before-after-turn`, `countdown-escalation`, `two-perspective-collision`, `parable-to-mirror`; explicitly mark 2 `KILLED`.
   - **Clean Voice:** Apply `Tools/standalone/humanizer/CHEATSHEET.md` (zero `"In today's video"`, `"Let's dive in"`, `"Di video kali ini"`, `"Have you ever wondered"`, forced `"Not X, but Y"`). Keep `0:00–0:15` + title/thumbnail Green-Dollar clean.
   - **Truth Lock:** `FACTS.md` cites real sources for every number/claim or marks `SCHEMATIC` / `ILLUSTRATION`.
3. **Gate 3 — Retention Curve & Interactive Mechanic:**
   - `0.0s`: finished poster frame matching thumbnail (no blank fade-in).
   - `0.0–3.0s`: muted hook readable with sound OFF (`>= 84px`, `>= 7:1` contrast) + motion on frame 1.
   - Every `2.0–4.0s`: pattern interrupt (new shot size, camera move, prop change, or reveal). Midpoint (`~45%`) escalation turn; pre-payoff (`65–80%`) `0.4–0.7s` real silence before loudest peak; ending (`88–100%`) callback or seamless loop (`f(0) === f(DUR)`).
   - Include `>= 1` interactive mechanic: `binary-dilemma` | `prediction-pause` | `visual-easter-egg` | `vs-verdict` | `next-object-vote` | `seamless-loop-bridge`.
4. **Gate 4 — 9-Column Storyboard + `timeline.json` (`<=2k` tok):**
   - Table columns: `| # | Time | Shot Size & Camera | Props / Set / Crowd | Character Pose & Eye-Line | Lighting / Shadow / Texture | Spoken VO & Text (Read Time) | SFX / Music / Silence | Guard (Do Not...) |`
   - Validate: `python "Tools/director/storyboard_gate.py" "Project/<N>_project"` (`0` errors; add `--animatic` only when user/review needs HTML pitch board).

## 2. Visual Craft & Polish Bar
- **Props & Collisions:** 3-plane depth (FG/MG/BG); `>= 3` silhouette features on hero props (zero 2-box cars/furniture); zero SaaS chrome drift (`>20%`). Register 3D props in `three_polish_kit.js` `CollisionRegistry` (`Box3`) and 2D labels/boxes in `canvas_polish_kit.js` `LayoutGuard`.
- **Crowds & Living Holds:** `>= 3` extras use `createSeededCrowd()` / `spawnAntiTwinningCrowd()` (`±8–14%` scale, desaturated BG palette, Mulberry32 phase-offset idle). Keep 1 subtle life cue active during holds (blink, dust, wind, flicker) to avoid frozen-frame QA flags.
- **Characters:** Single on-model cast sheet; `blendPose()` over `0.15–0.35s` (no 1-frame teleports); planted feet (`< 1px` drift); anticipation `30–50px`, damped springs (`ζ = 0.45–0.7` playful / `0.75–1.0` clean), eye-line readable at `360px` phone width.
- **Lighting, Shadows & Materials:** 3-point hierarchy (Key + opposite-hue Fill + Rim); grounded `PCFSoftShadowMap` (fixed frustum) or floor contact shadow ellipses (never over text); no pure `#000`/`#FFF` floods. Cloth/paper/skin/wood/clay matte (`roughness 0.78–0.96`); gloss (`0.15–0.35`) only on glass/wet/metal/screens. Cache procedural textures once in object space.
- **Camera & Safe Zones:** Locked pivot origin; `>= 4` distinct camera moves per `30–60s`; log-space zoom (`z0*(z1/z0)^t`).
  - **`9:16` (`1080×1920`):** essentials inside **`x: 60..885`, `y: 250..1500`**.
  - **`16:9` (`1920×1080`):** essentials inside **`x: 96..1824`, `y: 54..950`**.
  - `yuv420p` safe contrast `>= 7:1` (avoid thin red text on dark/warm BG); hook `>= 84px`, CTA `>= 48px`, body `>= 32px`, floor `24px`.

## 3. Token-Lean Verification Loop (Stage A & B)
- **Stage A (Look Proof):** Render 2–6 key stills -> run `python "Tools/pipeline/qc/make_look_proof_sheet.py" "Project/<N>_project/verify/look_proof"` -> inspect **1 compact `verify/look_proof_sheet.jpg`** (open `<= 2` full-res PNGs only for flagged tiles). Run `/compact` after Look Proof approval.
- **Stage B (Ship Gate):** Run `python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"` -> read `verify/SCORECARD.md` + compact `contact_sheet.jpg`, `safe_zone_check.jpg`, `hook_sheet.jpg` (never open raw multi-MB `beats_sheet.jpg`/`phone_sheet.jpg` in main chat).
- **Independent Critic:** Spawn fresh subagent (`Model: "flash"` recommended) with compact sheets + `TREATMENT.md` + `FACTS.md` -> must score `>= 8/10` on all 9 axes (`Hook`, `Clarity`, `Readability`, `Motion`, `Rhythm`, `Composition/Look`, `Continuity`, `Truth`, `Sound Sync`) with `0 P0`. Then run `asset_firewall.py --init` + `episode_ledger.py record`.
