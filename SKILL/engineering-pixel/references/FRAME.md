# HyperFrames Design Tokens (`FRAME.md`)

Master copy of `render-kit/frame.md` defining spatial safe zones, resolution scale, studio cyclorama tokens, and audio mastering targets for all `engineering-pixel` episodes:

- **Output Canvas:** `1080×1920` (9:16 vertical), `30 fps` default (`--fps 60` supported).
- **Virtual Pixel Grid:** `360×640` (`3×` crisp integer nearest-neighbor upscale; zero sub-pixel blur).
- **Original Pixel-CAD Safe Zones (Virtual `360×640` px):**
  - Top-Left Time-Scale Stamp: `x = 18..112, y = 40..58`
  - Top-Right Corner-Bracket Telemetry: `x = 216..342, y = 40..69`
  - Wide-Open Center 3D Stage: **`y = 78..474`**
  - 3D Crosshair Callout Bounds: `x = 18..342, y = 92..462`
  - Lower-Third Editorial Card: `x = 18..342, y = 492..554`
- **Studio Cyclorama Tokens:** `#243263` -> `#131936` -> `#080B1A`, Outer Silhouette Ink `#0B0E1E`, Holographic Cyan `#56E1FF`, Tungsten Amber `#FFB82E`.
- **Audio Target:** `48 kHz` stereo WAV sources, zero voiceover default, two-pass linear FFmpeg `loudnorm=I=-14:TP=-1.5:LRA=7`.
