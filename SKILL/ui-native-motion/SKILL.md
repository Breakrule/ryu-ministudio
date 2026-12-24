---
name: ui-native-motion
description: "Screen-native dual-theme UI motion graphics engine (1080x1920 @ 60fps or 8-15s seamless Threads/Reels loops). Combines Liquid Glass refractive OS widgets (Dynamic Pill, frosted notification banners, Bento stat/waveform/toggle/chat cards, SVG cursor ripples) with Retro 95 classic teal desktop dialogs (3D bevels, cascading pop-up stack, chunked loading bar, blinking pixel cursor, CRT scanlines), 10 original procedural 48 kHz WAV SFX, kinetic safe-zone captions, and interactive A/B poll cards."
---

# UI Native Motion (`ui-native-motion`)

Flagship screen-native UI motion engine (`1080x1920 @ 60fps` vertical Shorts/Reels or `8–15s` seamless social loops), 100% offline with Mini Studio SIL OFL fonts (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`, `Pixelify Sans`) and zero copyrighted trademarks.

## Core Pillars
1. **Dual-Theme Native Craft:** Switch seamlessly within a single timeline between **Liquid Glass** (frosted `backdrop-filter: blur(28px)` refraction over animated twilight mesh gradients) and **Retro 95** (classic `#008080` teal desktop with crisp 3D double-beveled gray dialogs and CRT scanline wipes).
2. **Real Spring Physics (`presets.js`):** Analytical closed-form damped harmonic oscillator `spring(t, zeta, omega)` drives card pops, Dynamic Pill morphs, toggle knob travel + mid-flight stretch, and chat bubble arrivals — zero mushy linear eases.
3. **Deterministic Frame-Exact Rendering:** Pure `window.seek(t)` evaluation (no `requestAnimationFrame` drift or non-deterministic CSS animations) ensures Look Proof stills match full 60 fps MP4 exports pixel-for-pixel.
4. **Unified 9:16 Safe-Zone Discipline:** Every essential headline, pill, widget, dialog, interactive A/B card, and kinetic caption is mathematically locked inside `x: 60..885, y: 250..1500` (`825 × 1250 px`) and audited automatically via `window.__safeZoneAudit()` and `window.__collisionAudit()`.

## Dual Theme Modes & 4 Palettes
| Theme | Palettes | Signature Elements |
| :--- | :--- | :--- |
| **`liquid-glass`** | `twilight-glass`, `aurora-mint`, `obsidian-amber` | Animated luminous aurora mesh + caustic light ribbons, expanding `Dynamic Pill` status bar, `blur(28px) saturate(195%)` frosted notification banners with specular top rim highlights, 2-column Bento widgets (tabular stat odometer + SVG sparkline, 20-bar live audio waveform, spring-physics toggle switch, typing-to-reply chat bubble card), smooth SVG pointer cursor with dual click ripples, interactive A/B poll + CTA monolith. |
| **`retro-95`** | `retro-95-teal` | Classic `#008080` teal desktop, full-bleed decorative taskbar & top-margin icons, crisp 3D beveled `#C0C0C0` dialogs with `#000080 -> #1084D0` navy gradient titlebars, rhythmic cascading pop-up stack, sunken chunked progress loading bar, blinking stepped pixel cursor depressing the `[ OK ]` button, toggleable subtle CRT scanlines + CRT scanline wipe transitions. |

## Built-In Procedural Audio Pack (`assets/sfx/`)
10 original 48 kHz 16-bit stereo WAV files synthesized by `engine/sfx_synth.py`:
`glass_tap.wav`, `notif_chime.wav`, `toggle_on.wav`, `toggle_off.wav`, `card_whoosh.wav`, `cursor_click.wav`, `retro_chord.wav`, `retro_error.wav`, `pop_in.wav`, `payoff_bell.wav`.

Regenerate (with zero `__pycache__`):
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
python "SKILL/ui-native-motion/engine/sfx_synth.py"
```

## Production Workflow CLI
1. **Pre-Code Gate:** Validate `TREATMENT.md`, `FACTS.md`, and `timeline.json` (see starter `render-kit/timeline.example.json`) via `Tools/director/storyboard_gate.py`.
2. **Audio:** Generate VO (`Tools/pipeline/audio/vo_pipeline.py` -> `words.json`), clean procedural/CC0 BGM (`Tools/pipeline/audio/score_router.py`), mix package SFX from `SKILL/ui-native-motion/assets/sfx/` + `Tools/pipeline/audio/master_audio.py` (`-14 LUFS`).
3. **Build Offline Episode Bundle:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   python "SKILL/ui-native-motion/scripts/build_ui.py" `
     --storyboard "Project/<N>_project/src/storyboard.json" `
     --words "Project/<N>_project/assets/vo/words.json" `
     --out-dir "Project/<N>_project/build/ui_web"
   ```
4. **Stage A — Render 4 Look Proof Stills (`1080x1920` PNG) + Safe-Zone Audit:**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
     "SKILL/ui-native-motion/scripts/render_ui.py" `
     --web-dir "Project/<N>_project/build/ui_web" `
     --stills-only --fail-on-safezone `
     --out "Project/<N>_project/verify"
   ```
5. **Stage B — Full 60 fps MP4 Render (FFmpeg 9.1 `-fps_mode cfr`, BT.709):**
   ```powershell
   $env:PYTHONDONTWRITEBYTECODE="1"
   "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
     "SKILL/ui-native-motion/scripts/render_ui.py" `
     --web-dir "Project/<N>_project/build/ui_web" `
     --audio "Project/<N>_project/assets/mix.wav" `
     --fps 60 `
     --out "Project/<N>_project/final.mp4"
   ```
6. **Final QA:** Run `python "Tools/pipeline/qc/director_gate.py" "Project/<N>_project"`.

## Green-Dollar & Zero-Trademark Compliance
- **Zero OS / Hardware Trademarks:** Never place proprietary device, software, or operating-system brand names or copyrighted logos in titles, thumbnails, dialog titlebars, app labels, VO, or captions. Use original descriptive names (`Dynamic Pill`, `Liquid Glass`, `Retro 95`, `Motion Engine`, `Desktop Shell`).
- **Original Vectors & Fonts Only:** All icons are inline geometric SVGs (`engine/ui_engine.js`), and all fonts are bundled SIL OFL files from `Tools/vendor/fonts/` (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`, `Pixelify Sans`). Never reference proprietary fonts or remote CDNs.
- **Clean 0:00–0:15 Hook Zone:** Keep copy energetic, educational, and advertiser-safe; avoid shock/violent buzzwords in notifications, error alerts, or captions.
- **Craft Reference:** Read [references/STYLE_AND_CRAFT.md](references/STYLE_AND_CRAFT.md) for glass refraction tokens, spring damping math (`zeta`, `omega`), safe-zone layout specs, and Threads 10s loop vs Shorts 40s explainer recipes.
