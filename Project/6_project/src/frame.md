---
version: 2.0
name: Universal 8-Bit Pixel Explainer — Frame Spec
description: >
  HyperFrames-native design spec (frame.md) for 9:16 vertical 8-bit / 16-bit pixel-art
  explainers on any topic. Unit is 1080x1920 rendered via a 360x640 logical pixel canvas
  (3x integer nearest-neighbor upscale) with 4x4 ordered Bayer dithering, crisp 1-vpx dark
  outlines, topic-matched dark palettes, readable pixel typography, flexible camera moves,
  and -14 LUFS audio mastering.
unit: 1080x1920 (9:16 vertical, 360x640 virtual pixel grid @ 3x)
principle: pixel-grid is sacred · Bayer dither replaces blur · idea drives camera, sprites & beat

colors:
  ground_vault: "#0B1C18"
  ground_cyber: "#0B131E"
  ground_chronicle: "#1F1214"
  ground_hearth: "#24141C"
  ground_arcade: "#140D2E"
  ground_atlas: "#0C1B2E"
  ground_cobalt: "#13173E"
  ground_berry: "#360E32"
  ground_plum: "#240A32"
  ground_cutaway_sky: "#080D0E"
  outline_ink: "#101322"
  text_outline: "#0B0D17"
  white: "#FFFFFF"
  gold_accent: "#FDD13F"
  ice_subline: "#9ED5FF"
  mint_positive: "#4EE870"
  coral_alert: "#FF4D5E"
  violet_accent: "#C492FF"
  bubble_cream: "#FFF7E6"
  bubble_ink: "#2E1033"
  scanner_cyan: "#56E4EA"

typography:
  hook:     { fontFamily: "5x7 Pixel Bitmap", scale_vpx: 3, cap_px_1080: 63, equiv_px: 88, lineGap_vpx: 9, upper: true, outline: "3px solid #0B0D17" }
  headline: { fontFamily: "5x7 Pixel Bitmap (Silkscreen / Press Start 2P fallback)", scale_vpx: 2, cap_px_1080: 42, equiv_px: 58, lineGap_vpx: 7, upper: true, outline: "3px solid #0B0D17" }
  counter:  { fontFamily: "5x7 Pixel Bitmap (slashed zero)", scale_vpx: 3, cap_px_1080: 63, tabular: true, transitSafe: true, outline: "6px solid #0B0D17" }
  callout:  { fontFamily: "5x8 Tall Pixel Bitmap (tall: true)", scale_vpx: 1, cap_px_1080: 24, equiv_px: 33, upper: true, outline: "3px solid #0B0D17" }

spacing:
  safe_top_px: 252
  safe_bottom_px: 1560
  safe_left_px: 48
  safe_right_px: 1032
  headline_top_vpx: 98
  hud_divider_vpx: 192
  hero_center_vpx: 370

components:
  pixel-canvas:
    resolution: "360x640 logical -> 1080x1920 display (image-rendering: pixelated)"
    dither: "4x4 ordered Bayer matrix across 4-5 tonal bands"
    outline: "1 virtual pixel (3px @ 1080p) solid #101322"
  camera-2d:
    moves: ["pan", "dolly-zoom", "whip-pan", "drift", "impact-shake", "parallax-layers"]
    wipes: ["cutaway-vertical", "horizontal-scanner", "iris-circle"]
  sprites:
    sources: ["CC0 open packs", "procedural PixelBuffer", "local crisp SVG / Aseprite", "optional Gemini image-generator"]
    blitting: "drawSpriteBackdrop / drawSpriteObject / drawSpriteFrame (nearest-neighbor only)"
  hud-widgets:
    primitives: ["drawSpeechBubble", "drawCountdownDisplay", "drawRollingCounter", "drawProgressBar", "drawSplitDivider", "drawPixelBarChart", "drawLeaderCallout", "drawSpeedBadge", "drawZoomReticle", "drawXRayFlash"]
---

# Universal 8-Bit Pixel Explainer — Frame Spec

## Intent
Use this spec whenever building a vertical (`1080×1920`) 8-bit / 16-bit pixel-art explainer on **any topic** in HyperFrames. Every rendered element must feel native to one unified `360×640` pixel medium — never like generic web UI with a retro font pasted on top.

## Do
- Render scenes, sprites, charts, characters, and typography inside the `360×640` `PixelBuffer` (or nearest-neighbor quantized local sprites matched to the exact pixel density) and upscale 3× with `image-rendering: pixelated`.
- Quantize gradients and glows via ordered Bayer dithering (`bayerRampU32` / `drawBayerRadialGlow`).
- Pick palette, duration, BPM, camera choreography, and visual sourcing (CC0 assets, procedural code, local SVG/Aseprite, or optional Gemini `image-generator`) directly from the idea.
- Highlight **only 1–2 key words** per headline beat in `{gold}`, `{green:...}`, `{red:...}`, `{blue:...}`, or `{purple:...}`.
- Keep Frame 0 already alive with hook visual + `scale=3` opening headline over `drawHudScrim()`; align SFX by measured peak via `sfx-peaks.json` + `sync-timeline.mjs`; carve `>= 0.4s` silence before payoff; master final audio to `-14.0 LUFS / <= -1.0 dBTP` (verified with `ebur128`).

## Don't
- Never use CSS `filter: blur()`, soft radial gradients, smooth vector anti-aliasing, or blurry upscaled images.
- Never let diagonal leader lines slice across callout text (use direction-aware `drawLeaderCallout`).
- Never exceed 7 words per headline beat or collide HUD text (`y < 180`) with stage graphics (`y >= 188`).
- Never fetch remote URLs or use unseeded randomness during render — save all sprites/audio locally in `assets/`.
- Never use unverified/copyrighted assets; stick to original synthesis/code, verified `CC0`/`MIT`/`PD`, or attributed `CC-BY`.
