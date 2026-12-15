# TREATMENT.md — Why Coffee Fools Your Brain

**Idea (one sentence):** Coffee doesn't give you energy — caffeine blocks your brain's adenosine sleep receptors until the ~5-hour crash hits all at once.
**Promise (<= 7 words, on screen by 3.0 s):** `COFFEE DOESN'T GIVE YOU ENERGY`
**Hook (0–3 s, sound off):** `COFFEE DOESN'T / GIVE YOU {ENERGY}` at `scale=3` (`88 px` equiv, `>= 84 px` floor) over dark Bayer scrim; Frame 0 alive.
**Terms (shown verbatim):** `ADENOSINE`, `CAFFEINE`, `HALF-LIFE`
**Spec:** `1080×1920` (`360×640` 3×), `60 fps`, `32.0 s` (`16 bars @ 120 BPM`), seamless loop `true`.

## Dials
- **Clock:** `music` (`120 BPM`, `16 bars`) · **Continuity:** `journey` (vertical pan + zoom split, zero hard cuts)
- **Register:** `handmade` (8-bit Bayer pixel art, kawaii faces) · **Text policy:** `hero`
- **Constant:** Central adenosine receptor stems (`hero-receptor.js`) · **Palette:** `cobaltBone` · **Accent:** `#FDD13F` = caffeine / key figures.

## Arc
- **Hook (`0–3.5s`):** Receptor pulses alive; `COFFEE DOESN'T GIVE YOU ENERGY`.
- **Escalation (`3.5–22.0s`):** Adenosine builds over `10 HRS AWAKE` -> vertical pan into dock -> caffeine blocks receptor (`OCCUPIED!`) while adenosine piles up.
- **Silence (`25.3–26.0s`):** `0.7s` full BGM silence right after `5 HRS` counter lands (`24.3s`, held `1.0s`).
- **Hero Moment (`26.0s`, 81%):** 3-frame flash below HUD + payoff stab -> `BLOCKED` vs `CRASH` (`ALERT` vs `TIRED`).
- **Loop (`29.2–32.0s`):** Right joint exits, caffeine clears, left receptor zooms seamlessly back to exact Frame 0 geometry & velocity.
