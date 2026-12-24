---
name: blob-comedy-skit
description: Minimalist "Squishy Blob / Bean" Micro-Comedy Skits (1080x1920 @ 30fps, 100% offline Canvas2D expressive character acting rig with volume-conserving squash-and-stretch, 8 blended facial expressions, lip-sync, comedic snap-zoom & freeze-frame punchlines, hand-inked speech bubbles, and 4 cozy pastel sets — built for global English Instagram Reels DM shares & Threads loops).
---

# Blob Comedy Skit (`blob-comedy-skit`)

A flagship Mini Studio style package for minimalist, ultra-relatable **Squishy Blob / Bean** micro-comedy skits (`1080x1920 @ 30fps`). Designed specifically to maximize **DM shares**, **comment tagging**, and **seamless rewatch loops** on Instagram Reels, Threads, TikTok, and YouTube Shorts.

---

## 1. Visual & Comedy Pillars

1. **Tactile Plush Bean Silhouette**: Soft pear-bottomed mochi/bean body with thick dark-navy hand-inked contour (`#1A1E2E`), subtle cel-shading crescent, glossy jelly-bean top highlight, warm translucent rosy cheeks, animated stubby mitten arms, and an anchored ground shadow ellipse that responds inversely to jump height.
2. **Physics-Honest Squash & Stretch**: All acting squash/stretch obeys strict volume conservation (`sx * sy = 1`) anchored at the ground contact pivot so characters feel bouncy and heavy—never floating or warping into sterile ellipses.
3. **Zero 1-Frame Teleports**: Every mood, gaze vector, arm pose, lean, and camera move smoothly interpolates over `0.15s–0.30s` (with spring overshoot on energetic beats and deliberate slow easing on deadpan/melting beats).
4. **Duo Contrast Casting**: Supports `1` solo hero bean OR `2` contrasting duo beans (e.g., `Mint Bean` = Rational Brain vs `Peach Bean` = 3 AM Inner-Brain) with independent breathing phase offsets (`+1.9 rad`) so partners never pulse like synchronized clones.
5. **Comedic Timing Grammar**:
   - **Anticipation**: `0.12s–0.18s` squash crouch or brow dip before every jump, spin, or shock outburst.
   - **Deadpan Blink**: Brief `0.5s–0.8s` comedic beat of near-silence punctuated by an explicit double eye blink (`blink_pip.wav`) right before the punchline lands.
   - **Snap-Zoom Freeze Punchline**: Rapid `0.14s` camera zoom (`1.0x -> 1.82x`) centered directly on the bean's deadpan or panicked face, backed by radial speed lines, subtle edge vignette, and `zoom_punch.wav`.
6. **Unified 9:16 Safe Zone**: All headlines (`>= 84px`), timestamp badges, speech bubbles, captions (`>= 36px`), and key facial focal points stay strictly inside `x: 60..885, y: 250..1500` at `1080x1920` with `>= 7:1` ink-on-pastel contrast.

---

## 2. Dual Format Architecture

Choose the format that fits the joke structure before writing `TREATMENT.md` and `storyboard.json`:

| Format | Target Duration | Best For | Structural Arc |
| :--- | :--- | :--- | :--- |
| **Threads / Reels Micro-Loop** | `10–15 s` (`300–450` frames @ 30 fps) | Ultra-relatable daily truths ("11:59 PM vs 3:17 AM", "Brain during exams", "Coffee #1 vs Coffee #4") | `0–3s` Relatable Hook & Setup -> `3–7.5s` Escalation / Inner-Voice Temptation -> `7.7–8.35s` Deadpan Silence Beat -> `8.4–10.6s` Snap-Zoom Freeze Punchline -> `10.6–12s` Payoff & Visual Loop Reset |
| **Full Relatable Comedy Skit** | `25–45 s` (`750–1350` frames @ 30 fps) | 3-beat escalation sketches (Rule of Three, workplace/study dialogues, overthinking spirals) | `0–3s` Hook -> `3–12s` Beat 1 Normalcy -> `12–22s` Beat 2 Absurd Escalation -> `22–28s` Silence + Climax Freeze Zoom -> `28–38s` Twist / Button Joke + Share Prompt |

---

## 3. Built-In Sets, Moods, Props & Accents

- **4 Cozy Pastel Sets** (`set` field in `storyboard.json`):
  - `3am-bedroom` — Midnight indigo bedroom, arched moonlit window, soft duvet foreground, dim bedside lamp, nightstand clock badge, dynamic cyan phone face-glow.
  - `coffee-desk` — Warm latte café/study desk, diagonal sunlit window blinds, leafy plant silhouette, corkboard memos, oak desk surface.
  - `warm-cream-stage` — Viral butter-cream pastel studio stage with paper grain, radial studio glow, and drifting micro-doodles.
  - `office-cubicle` — Soft sage acoustic panel cubicle, desk calendar, warm desk top, pendant glow, minimalist office mug/monitor silhouettes.
- **8 Blended Expression Moods**: `deadpan`, `happy`, `panic`, `suspicious`, `sleepy`, `smug`, `shocked`, `melting`.
- **6 Hand-Inked Props**: `glowing_phone`, `coffee_mug`, `laptop`, `alarm_clock`, `sticky_note`, `megaphone`.
- **5 Anime Comedic Accents**: `sweat_drop`, `anger_vein`, `sparkle_eyes`, `dizzy_spiral`, `steam_puff`.
- **10 Original Procedural Comedy SFX** (`assets/sfx/`): `squish_boing.wav`, `blink_pip.wav`, `bubble_pop.wav`, `zoom_punch.wav`, `phone_ping.wav`, `sweat_drop.wav`, `alarm_beep.wav`, `sad_trombone_blip.wav`, `rimshot_snap.wav`, `sigh_whoosh.wav`.

---

## 4. Production Pipeline (100% Offline)

1. **Pre-Code Director Gate**: Create `TREATMENT.md`, `FACTS.md`, and `timeline.json` inside `Project/<N>_project/src/`, then validate with `storyboard_gate.py` (`0 errors`).
2. **Audio & Word Alignment**: Generate expressive voiceover (`vo_pipeline.py` -> `vo.wav`, `words.json`), layer package-native SFX from `SKILL/blob-comedy-skit/assets/sfx/` + optional `compose_bgm.py` playful pizzicato/lo-fi bed, and master to `-14 LUFS` via `master_audio.py`.
3. **Compile Offline Web Bundle**:
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   & "Tools\runtimes\playwright\pw_python.cmd" "SKILL\blob-comedy-skit\scripts\build_blob.py" `
     --storyboard "Project\<N>_project\src\storyboard.json" `
     --words "Project\<N>_project\assets\vo\words.json" `
     --out-dir "Project\<N>_project\src\episode"
   ```
4. **Stage A — Look Proof Stills (4 Full-Res 1080x1920 PNGs)**:
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   & "Tools\runtimes\playwright\pw_python.cmd" "SKILL\blob-comedy-skit\scripts\render_blob.py" `
     --web-dir "Project\<N>_project\src\episode" `
     --out "Project\<N>_project\verify\proofs" `
     --stills-only
   ```
   Pass `--safe-guide` during debug inspection to visualize the `x:60..885, y:250..1500` safe box.
5. **Final Deterministic 30fps MP4 Render**:
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   & "Tools\runtimes\playwright\pw_python.cmd" "SKILL\blob-comedy-skit\scripts\render_blob.py" `
     --web-dir "Project\<N>_project\src\episode" `
     --audio "Project\<N>_project\assets\mix.wav" `
     --fps 30 `
     --out "Project\<N>_project\final.mp4"
   ```

---

## 5. Green-Dollar & YPP Originality Rules

- **Zero Third-Party Trademarks**: Never reference real phone/app/drink/creator brand names in scripts, HUD clocks, stickers, or titles. Use generic relatable labels ("3 AM Feed", "Sleep Schedule", "Late-Night Brain").
- **Clean 0:00–0:15 Comedy Zone**: Relatable everyday humor (sleep habits, procrastination, caffeine, overthinking, awkward small talk). Zero profanity, self-harm metaphors, dark buzzwords, or edgy slurs.
- **Beat Repetitive Content Rejections**: Rotate sets (`3am-bedroom`, `coffee-desk`, `warm-cream-stage`, `office-cubicle`), bean colorways, duo vs solo blocking, prop props, camera punchline rhythms, and fresh original dialogue across episodes (`>= 6/9` unique DNA dimensions in `STUDIO_LEDGER.json`).
- **Original Audio + Visual Provenance**: All rendering uses 100% offline SIL OFL fonts (`Fredoka`, `Baloo 2`, `Nunito`, `JetBrains Mono`) and original procedural Canvas2D art + 48 kHz WAV SFX. Always declare synthetic/animated content honestly in `publish.md`.
