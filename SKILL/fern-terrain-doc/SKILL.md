---
name: fern-terrain-doc
description: Dark-Terrain 3D Infrastructure & Geopolitics Mini-Docs (1080x1920 @ 30fps, 100% offline Three.js r187 topographic DEM elevation contours, glowing animated dashed maritime/cable supply-route arcs, pulsing radar chokepoint beacons, and floating editorial telemetry dossier HUD).
---

# Dark-Terrain 3D Infrastructure & Geopolitics Mini-Docs (`fern-terrain-doc`)

Flagship 100% offline Three.js r187 procedural topographic documentary package for high-RPM visual explainers on global trade bottlenecks, subsea fiber-optic corridors, energy grids, strategic straits, and alpine megaprojects.

## Core Visual Pillars

1. **Sculpted Topographic DEM Elevation Mesh (`engine/terrain_mesh.js`)**
   - Seeded multi-octave domain-warped ridged simplex heightfield generating realistic coastlines, continental shelves, abyssal trenches, mountain ridges, and canyon walls.
   - Custom GLSL screen-space derivative (`fwidth`) anti-aliased **topographic elevation contour isolines** (minor steel-blue hairlines + major glowing slate-cyan index contours + luminous shoreline edge contour + submerged bathymetric contours).
   - Translucent dark matte tactical ocean/reservoir plane with depth-based absorption and maritime latitude/longitude coordinate ticks.
   - Grounded low-poly architectural infrastructure landmarks (`landing_station`, `port_crane`, `radar_tower`, `dam_wall`, `undersea_repeater`, `coastal_city_cluster`) seated cleanly on exact terrain height `getHeight(x, z)`.

2. **Glowing Supply-Route Traces & Chokepoint Telemetry (`engine/route_overlays.js`)**
   - 3D elevated and seabed-hugging Bezier supply-route tubes with animated dashed flow shaders, soft additive halo ribbons, progressive draw-in reveals, and deterministic glowing signal/vessel pulse packets.
   - Pulsing concentric 3D radar chokepoint beacon rings with rotating tactical reticles and vertical beacon spires.
   - 3D-to-2D camera-projected leader-line tactical pins with automatic safe-zone clamping and vertical collision de-confliction.

3. **Cinematic Drone Choreography & Editorial Dossier HUD (`engine/doc_engine.js`)**
   - Deterministic `window.seek(t)` engine driving multi-shot sweeping aerial drone camera keyframes (wide orbital overview -> low-angle chokepoint dive -> high-angle cartographic map -> hero beacon push-in).
   - High-contrast frosted dark-slate editorial dossier HUD (`Inter Tight`, `Barlow Condensed`, `JetBrains Mono`, `Bebas Neue`) strictly inside the unified 9:16 safe zone (`x: 60..885, y: 250..1500`):
     - Classification header bar with live coordinates and mandatory `SCHEMATIC` honesty badge
     - Bold editorial hook card (`>= 84px`, legible by `0.2s`)
     - Kinetic stat odometer readout card with source attribution
     - Interactive audience prediction / quiz card with animated countdown bar and answer reveal
     - Safe-zone active-word kinetic documentary captions (`>= 38px`)

## 3 Modular Terrain Presets

| Preset ID | Macro Geography | Built-in Landmarks | Best Story Archetypes |
|---|---|---|---|
| `subsea-cable-corridor` | Twin continental shelves flanking a steep diagonal oceanic trench, coastal landing headlands, mid-trench seamount ridge | Coastal landing stations, glowing seabed optical repeaters, radar watchtower, coastal city clusters | Subsea internet cables, transatlantic fiber bottlenecks, deep-sea repair logistics |
| `maritime-strait` | Narrow strategic shipping strait between mountainous peninsulas, jagged headland capes, rocky mid-channel islets, deep sheltered port bay | Container gantry crane terminals, coastal radar towers, navigation chokepoint beacons, port city lights | Global shipping chokepoints, container trade routes, canal & strait geopolitics |
| `mountain-megaproject` | Jagged alpine mountain range carved by a deep S-curve river gorge, stepped high-altitude reservoir basin | Curved concrete arch dam wall spanning canyon narrows, ridge transmission pylons, tunnel portal, observation radar | Hydroelectric dams, alpine rail tunnels, cross-border power interconnects |

## Documentary Factuality & Green-Dollar Compliance (Hard Rules)

- **Strict `FACTS.md` Sourcing:** Every statistic, depth, length, throughput, or dollar figure shown on a telemetry card or spoken in VO must be verified and cited in `Project/<N>_project/src/FACTS.md` (e.g., TeleGeography, UNCTAD, IMO, USGS, IEA). Display the compact source citation on data cards.
- **Schematic Honesty Tag:** Always keep `schematicBadge: true` (renders the crisp `SCHEMATIC` / `TOPOGRAPHIC MODEL` badge inside the dossier header) whenever procedural relief illustrates real-world geography.
- **Zero Third-Party Trademarks:** Never place external documentary channel names, creator brands, or commercial platform trademarks in video titles, thumbnails, descriptions, HUD banners, or captions. Keep every title analytical, original, and curiosity-driven.
- **Neutral Green-Dollar Documentary Framing:** Focus on engineering, geography, logistics, resilience, and economics. Keep `0:00–0:15`, titles, thumbnails, and scripts completely free of graphic violence, profanity, or sensationalist conflict buzzwords.

## Package Directory Layout

- `SKILL.md` — Package overview, presets, compliance rules, and CLI workflow
- `references/STYLE_AND_CRAFT.md` — Color system, contour GLSL architecture, camera arcs, and safe-zone layout math
- `engine/terrain_mesh.js` — Three.js r187 DEM heightfield, contour shader, ocean shader, and 3D infrastructure landmarks
- `engine/route_overlays.js` — 3D animated supply-route tubes, pulse packets, concentric radar beacons, and 2D projected leader pins
- `engine/doc_engine.js` — Deterministic `window.seek(t)` drone camera choreographer and editorial dossier HUD
- `engine/sfx_synth.py` — Procedural 48 kHz stereo documentary SFX synthesizer (8 WAV cues)
- `assets/sfx/*.wav` — Pre-generated clean royalty-free documentary SFX pack
- `render-kit/index.html` — 100% offline WebGL + HUD stage template (`window.READY`, `window.DUR`, `window.FPS`, `window.seek(t)`)
- `render-kit/storyboard.example.json` — Complete 14s starter mini-doc storyboard
- `render-kit/timeline.example.json` — Validated timeline blueprint (`0 error(s), 0 warning(s)`)
- `scripts/build_terrain.py` — Offline episode compiler (copies vendor JS/fonts, engine, storyboard, optional `words.json`)
- `scripts/render_terrain.py` — Deterministic Playwright WebGL -> FFmpeg 9.1 (`-fps_mode cfr`) renderer (`--stills-only` & full MP4)

## Production Workflow CLI Commands

### 1. Validate Pre-Code Timeline
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "Tools/runtimes/playwright/pw_python.cmd" "Tools/standalone/video-director/video-director/scripts/check_timeline.py" "Project/<N>_project/src/timeline.json"
```

### 2. Regenerate Procedural SFX Pack (Optional — Pre-Generated in `assets/sfx/`)
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "Tools/runtimes/playwright/pw_python.cmd" "SKILL/fern-terrain-doc/engine/sfx_synth.py"
```

### 3. Build 100% Offline Episode Web Bundle
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "Tools/runtimes/playwright/pw_python.cmd" "SKILL/fern-terrain-doc/scripts/build_terrain.py" `
  --storyboard "Project/<N>_project/src/storyboard.json" `
  --words "Project/<N>_project/assets/vo/words.json" `
  --out-dir "Project/<N>_project/build/terrain_web"
```

### 4. Stage A — Render 4 Full-Res 1080x1920 Look Proof Stills
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "Tools/runtimes/playwright/pw_python.cmd" "SKILL/fern-terrain-doc/scripts/render_terrain.py" `
  --web-dir "Project/<N>_project/build/terrain_web" `
  --out "Project/<N>_project/verify/look_proofs" `
  --stills-only
```

### 5. Stage B — Render Final 1080x1920 @ 30fps MP4 with Mastered Audio
```powershell
$env:PYTHONDONTWRITEBYTECODE="1"
& "Tools/runtimes/playwright/pw_python.cmd" "SKILL/fern-terrain-doc/scripts/render_terrain.py" `
  --web-dir "Project/<N>_project/build/terrain_web" `
  --audio "Project/<N>_project/assets/mix.wav" `
  --fps 30 `
  --out "Project/<N>_project/final.mp4"
```

## Audio Routing Recommendation
1. Start with bundled clean documentary SFX in `SKILL/fern-terrain-doc/assets/sfx/` (`radar_ping.wav`, `dossier_click.wav`, `route_trace_hum.wav`, `drone_whoosh.wav`, `stat_tick.wav`, `sub_impact.wav`, `alert_beacon.wav`, `reveal_chord.wav`).
2. Layer ambient geopolitical tension score via `Tools/pipeline/audio/score_router.py` (`procedural` dark documentary/minimal pulse or verified CC0/BY stems).
3. Mix VO + BGM + SFX cues through `Tools/pipeline/audio/master_audio.py` to `-14 LUFS` true peak `<= -1.0 dBTP`.
