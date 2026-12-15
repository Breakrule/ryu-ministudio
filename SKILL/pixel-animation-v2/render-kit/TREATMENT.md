# TREATMENT.md — Episode Pre-Production Brief (Fill Before Coding)

> Copy this template when starting any new episode. Replace all `<placeholders>` with your topic's concrete numbers, pick an outside-genre benchmark, and write **3 candidate structures** (killing 2) before opening any example scene (`video-director` Principle 12).

**Idea (one sentence):** `<Subject> <does/becomes> <turn>, so the viewer <understands/feels> <payoff>.`
**Promise (<= 7 words, on screen by 3.0 s):** `<Hook headline — numbers/comparisons go in FACTS.md>`
**Hook (0–3 s, sound off):** `<Hook copy>` at `scale=3` (`87.5 px` equiv, `>= 84 px` floor) · CTA: `<none | handle/action>` · Frame 0 alive.
**Terms (shown verbatim, and said if narrated):** `<1–3 standard searchable terms for this topic>`
**Audience · channel · how it's watched:** `<Short-form vertical feed (Shorts/Reels/TikTok), muted autoplay, 360px phone width>`
**Spec:** `1080×1920` (`360×640` logical `3×` nearest-neighbor), `60 fps`, `<N s>` (`<Bars>` bars @ `<BPM>` BPM), seamless loop `<true|false>`.

## Benchmark (Grammar Only — Never Copy Content)
- `<Reference work 1>`: learn `<pacing / camera / color logic / score shape>` · don't take `<characters / shots / melody / handles>`
- `<Reference work 2>`: learn `<...>` · don't take `<...>`

## Structures Considered (Escape First Idea)
1. `<Structure 1, e.g. single continuous zoom-in cutaway>`
2. `<Structure 2, e.g. side-by-side VS comparison with verdict flash>`
3. `<Structure 3, e.g. segmented 4-step progress timeline>`
**Chosen:** `<1|2|3>` because `<topic-specific reason>`. Rejected: `<one line each for the other two>`.

## Dials
- **Clock:** `<music grid @ BPM | voice | reads>`
- **Continuity:** `<one-shape | journey | morph-chain | cut-on-beat | chaptered>`
- **Register:** `handmade` (quantized `360×640` pixel art, Bayer dithering, crisp 1-vpx outlines, `60 fps` smooth camera)
- **Text policy:** `hero` (top HUD band `y=84..180` over dark Bayer scrim; callouts `tall: true` >= `24 px @ 1080p`)
- **Constant the eye holds:** `<Persistent hero object/motif across scenes>`
- **Palette:** `<One of 12 PALETTE_PRESETS or custom 4-stop ramp>` · **Accent** = `<hex>` means `<one meaning>`

## Arc
- **Hook (0–3 s):** `<Immediate visual tension + hook copy>`
- **Turn at `<t>`:** `<Visual/narrative flip>`
- **Hero moment = payoff at `<t>` (60–90% of runtime):** `<Quantified reveal / native animation trick>`
- **Arc quantity:** `<What visibly changes>` = `<beat 1 -> beat 2 -> beat 3>`
- **Ending answers opening by:** `<seamless loop return | scale reveal | callback>`
- **Actions that must be seen (never captioned instead of animated):** `<list>`

## Beat Sheet (Maps Directly to `timeline.json`)
| # | t start–end | What happens | Reads (in order) | Cued to | Camera (`Camera2D`) | Transition out (+ reason) | Sound | Guard (do not ...) |
|---|---|---|---|---|---|---|---|---|
| 1 | `0.0–<t1>` | `<...>` | `<read 1, read 2>` | `bar 0` | `<...>` | `<type + bridge + why>` | `<BGM + peak-aligned SFX>` | `<do not overlap HUD with bright art>` |

## Sound Plan
- **Source:** `engine/sfx-synth.mjs` (`48 kHz stereo`) | CC0 library | BeepBox/FamiStudio
- **Silences (`>= 0.4 s`, `>= 15 dB` below P90 & `< -30 dBFS`):** `<from–to>` immediately before payoff
- **Loudest 100 ms:** `<hero.t>` (`sfx-payoff.wav` peak-aligned)
- **Score growth:** `<Section A opening -> Section B build -> silence drop -> Section C resolution>`

## Truth & Honesty
- All on-screen stats traced in `FACTS.md`.
- Illustrative/schematic diagrams labelled (`SCHEMATIC` / `ILLUSTRATION`, `>= 24 px`).
- Counters attach claim units only after landing (`transitSafe: true`).

## DECISIONS (Autonomous Mode Log)
- `DECISION: <choice> because <reason>`
