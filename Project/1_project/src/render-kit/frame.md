# Engineering Pixel — HyperFrames Design Tokens (`frame.md`)

- **Canvas:** `1080×1920` (9:16 vertical), virtual pixel framebuffer `360×640` (`3×` nearest-neighbor scale), `30 fps` default (`--fps 60` optional).
- **Duration:** Bar-locked seamless loop (`32.0s` = `16 bars @ 120 BPM` default).
- **Original Pixel-CAD Safe Zones (Virtual `360×640` coordinates):**
  - Top-Left Time-Scale Stamp: `x = 18..112, y = 40..58` (`LIVE 1:1` / `TIME 1/1024`)
  - Top-Right Dual Telemetry Brackets: `x = 216..342, y = 40..69` (`[ DRIVE / OUTPUT ]`)
  - Center 3D Cinema Stage: **`y = 78..474`** (open 72% vertical frame, unobstructed by top banners!)
  - 3D Crosshair Callouts: `x = 18..342, y = 92..462`
  - Lower-Third Editorial Blueprint Card: `x = 18..342, y = 492..554` (`01 / 04` + integrated chapter track)
- **Core Studio Tokens:**
  - Cyclorama Spotlight: `#243263` -> `#131936` -> `#080B1A`
  - Outer Silhouette Ink: `#0B0E1E`
  - Tungsten Amber Accent: `#FFB82E`
  - Holographic Cyan Scanner / Accent: `#56E1FF`
  - Obsidian CAD Glass: `rgba(10, 14, 30, 0.88)`
- **Audio Spec:** Zero voiceover default; `48kHz` stereo WAVs; two-pass linear FFmpeg `loudnorm=I=-14:TP=-1.5:LRA=7`.
