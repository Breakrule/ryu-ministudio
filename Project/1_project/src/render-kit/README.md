# Engineering Pixel — HyperFrames + Three.js 3D Cutaway Render Kit (v2)

Copy this entire `render-kit/` directory into a new episode folder to create a directed, shadow-mapped pixelated cel-shaded 3D mechanical cutaway video with the original `engineering-pixel` Pixel-CAD schematic identity.

## Quick Start

```powershell
# 1. Regenerate 48kHz stereo BGM (with tape-stop slowdown) + mechanical SFX WAVs
node engine/audio-synth.mjs

# 2. Validate HyperFrames contract & runtime
node "$HOME\.gemini\config\skills\hyperframes\scripts\plugin-cli.mjs" check --json

# 3. Inspect beat frames visually
node "$HOME\.gemini\config\skills\hyperframes\scripts\plugin-cli.mjs" snapshot --at 0,3.1,6.5,13.5,20.0,25.5,26.8,28.9,31.95

# 4. Render MP4 and master to broadcast -14.0 LUFS
node "$HOME\.gemini\config\skills\hyperframes\scripts\plugin-cli.mjs" render --quality delivery -o out/episode.mp4
```

## Key Files

- `episode.config.js` — Swap CAD HUD skin (`amberLab`, `blueprintCad`, `crimsonForge`, `emeraldCircuit`, `cobaltClean`, `monochromeInk`, `minimal`), top-corner telemetry metrics, lower-third editorial cards, and 3D crosshair callouts.
- `engine/pixel-toon-pipeline.js` — 4-pass Three.js WebGL stack: `1024×1024` hardware cast shadows, `360×640` 4-stop hue-shifted Bayer toon shader + procedural surface textures, glowing scanner clip-plane X-ray shells, studio cyclorama spotlight + CAD cross-grid, 8-tap SSAO, selective Sobel + bevel-catch edges, and smooth HDR bloom.
- `engine/mechanical-primitives.js` — Procedural 3D spur gears, cutaway ring gears, helical coil springs, ball-bearing races, chamfered housings, magnet arcs, and slider-crank solver.
- `engine/demo-machine.js` — Showcase 3D cordless drill cutaway with grounded oak workshop bench, cast shadows, wound copper coils, 4:1 planetary gearbox, and spring detent clutch.
- `engine/hud-renderer.js` — Original Pixel-CAD schematic HUD renderer (top-corner brackets + lower-third editorial card + 3D crosshair callouts).
- `engine/audio-synth.mjs` — Zero-dependency 48kHz stereo retro electro-chiptune BGM (with built-in live tape-stop slowdown!) + diegetic mechanical SFX generator.
