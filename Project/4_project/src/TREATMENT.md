# TREATMENT.md — Billboard Evolution (English Satire on Indonesian Roadside)

**Idea (one sentence):** A roadside campaign billboard grows bigger every cycle while its policy plan shrinks to a microscopic speck, quantified on a satire bar chart until a self-lit mega-billboard chops down the neighborhood shade tree and plunges a sunny daytime sky into a starry eclipse, leaving an orange street cat sweeping a tiny flashlight and asking viewers how massive billboards get in their city.
**Promise (<= 7 words, on screen by 3.0 s):** `BIGGER BILLBOARD SMALLER PROMISES`
**Hook (0–3 s, sound off):** `BIGGER {BILLBOARD}` / `SMALLER {red:PROMISES}` at `scale=3` (`88 px` equiv, `>= 84 px` floor) over a sunny 16-bit Indonesian roadside street with a modest `CYCLE 1` billboard, shady tree, snoozing orange street cat, and cruising scooter · Frame 0 alive.
**Terms (shown verbatim):** `BILLBOARD`, `PROMISES`, `EVOLUTION`
**Audience · channel · how it's watched:** Global & Indonesian English short-form vertical feed (Shorts / Reels / TikTok), muted autoplay, `360 px` phone width, zero-voiceover visual satire.
**Spec:** `1080×1920` (`360×640` logical `3×` nearest-neighbor), `60 fps`, `32.0 s` (`16 bars @ 120 BPM`), seamless loop `true`.

## Safety & Impeccable Polish Notes
- **100% generic fictional cartoon character:** Neutral cream/navy/gold poster with zero likeness to any real politician, party, logo, or ballot number (UU ITE & Green-Dollar safe).
- **Explicit disclosure:** Satire bar chart carries a crisp `scale=2` **`SATIRE - ILLUSTRATION`** pill (`42 px @ 1080p`).
- **Impeccable Polish Applied:** Bright sunny daytime sky (`#267AB5..#BCEBF8`, zero stars) plunging into starry midnight eclipse at `22.0 s`; non-overlapping left-aligned chart legend (`FACE` / `PLAN`) clear of `MAX!`; crescent-peeking eclipsed Sun at `(306, 216)`; visible self-lit floodlights mounted atop the MEGA-BILLBOARD; unoccluded lit left streetlamp; startled pixel birds fleeing the tree when the crane arrives; animated cat fleeing right-to-left then sweeping a glowing flashlight (`SO DARK!` anchored directly above cat); `BILLBOARD ECLIPSE` & `DROP A COMMENT!` kept safely above `y <= 73%`; opposite-lane Indonesian street traffic (`ojek` + `angkot`).

## Benchmark (Grammar Only)
- **Classic 16-bit SNES town cutscenes:** warm environmental comedy props (napping orange cat, cruising scooter, daytime streetlights clicking on).
- **Editorial visual satire cartoons:** escalating visual proportion ratio telling the joke without narration.

## Structures Considered
1. Pure bar-chart animation only (rejected: too dry).
2. **Street Comedy -> Live Satire Bar Chart -> Solar Eclipse Payoff Loop (Chosen):** fuses the growing-face/shrinking-plan chart with beloved roadside props and pays off with a literal daytime billboard eclipse + comment prompt.
3. Side-scrolling road counting billboards (rejected: weakens the proportion ratio gag).

## Dials
- **Clock:** `music` (`120 BPM`, `4/4`, `16 bars = 32.0 s`)
- **Continuity:** `one-world` + `scale-through` + `top-down-cutaway`
- **Constant:** Growing roadside **Billboard** + **Orange Street Cat** & **Shade Tree** on the black-and-white striped `trotoar`.
- **Palette:** `oceanicMap` · **Accents:** Gold `#FDD13F` = billboard face & sun; Coral `#FF7885` = shrinking promises / overload; Mint `#58F07A` = shade tree & comment CTA; Ice `#A3DCFF` = sky / blueprint grid.

## Sound Plan
- **Source:** `node engine/sfx-synth.mjs` (`48 kHz stereo`, `upbeat`, `120 BPM`, `16 bars = 32.0 s`).
- **Silences:** `21.30–21.94 s` (`0.64 s` true silence immediately before `hero.t = 22.00 s`).
- **Loudest 100 ms:** `22.00 s` (`sfx-payoff.wav`, `gain: 1.0`).
