# Style & Craft Spec — `ps1-retro-3d` (5th-Gen Retro Low-Poly 3D)

## 1. Authentic Hardware Shader Pipeline (`engine/ps1_shaders.js`)
- **Internal Framebuffer:** `270×480` `THREE.WebGLRenderTarget` (`minFilter: NearestFilter`, `magFilter: NearestFilter`, `generateMipmaps: false`) upscaled exact `4x` to `1080×1920` with zero bilinear smoothing.
- **Clip-Space Vertex Snapping:** Every scene material built via `makePs1Material()` injects clip-space quantization in `onBeforeCompile`:
  ```glsl
  vec4 snapped = gl_Position;
  snapped.xyz = gl_Position.xyz / gl_Position.w;
  snapped.xy = floor(uJitterGrid * snapped.xy + 0.5) / uJitterGrid;
  snapped.xyz *= gl_Position.w;
  gl_Position = snapped;
  ```
  Recommended `jitterGrid`: `96–140` (subtle authentic polygon breathing without unreadable melting).
- **15-Bit RGB555 Bayer Dither:** Post-pass shader adds `4×4` ordered Bayer threshold `[-0.5, +0.5] / 31.0` before quantizing RGB channels to `31` levels (5 bits/channel), turning smooth fog & volumetric light cones into nostalgic hardware-authentic dither gradients.
- **Crunchy Low-Res Procedural Textures:** All bricks, asphalt, concrete, hazard stripes, wood planks, and kiosk signage are procedurally drawn on `64×64` nearest-neighbor `CanvasTexture` surfaces cached once at init (zero external images, zero per-frame noise).

## 2. Atmosphere, Lighting & Fog Law
- **Dense Exponential Distance Fog:** Keep background silhouettes dissolving cleanly into cool midnight-teal (`#0B161B`), damp concrete-slate (`#0E1418`), or harbor-mist navy (`#09131C`) so the viewer's imagination fills the edge of frame.
- **Warm Practical vs. Cold Fog Contrast:** Pair flickering warm amber sodium-vapor light cones (`#F5A64B`) or cool greenish-white fluorescent buzz (`#B7F0D2`) against deep fog so low-poly forms read unmistakably at `360px` mobile scale.
- **Fixed & Security Camera Grammar:** Favor locked wide establishing angles, slightly canted CCTV ceiling mounts, slow breathing micro-sways (`±0.015 rad`), and abrupt camera-angle switches synced to `cam_static_cut.wav`.

## 3. Unified Safe Zone & Typography (`x: 60..885, y: 250..1500`)
- **Fonts (100% Offline SIL OFL from `Tools/vendor/fonts/`):**
  - Hook title (`>= 84px`): `Bungee` uppercase (`#F6F2E2` on `#0A1118`, `>= 12:1` contrast).
  - Security camera header (`24–28px`): `JetBrains Mono` / `Pixelify Sans`.
  - RPG typewriter dialogue & binary A/B cliffhanger options (`36–46px`): `Pixelify Sans` + `JetBrains Mono`.
- **Safe-Zone Guard:** All HUD plaques (`REC` header, hook plaque, dialogue box, A/B choice card) render inside `#safe-hud` clamped strictly within `x: 60..885, y: 250..1500` and are verified automatically by `window.__safeZoneAudit()`.

## 4. Viral Retention & Audio Recipe
- **0–3s Muted Hook:** Open mid-shift on a concrete timestamp (`3:14 AM NIGHT SHIFT`) with an immediate visual oddity (flickering sodium beam, ringing payphone, distant silhouette at fog edge).
- **Interactive Payoff (`binary-dilemma`):** End every episode on a crisp two-option RPG cliffhanger (`A: INVESTIGATE` vs `B: LOCK DOOR`, `COMMENT A OR B`) right after a `0.45–0.6s` silent pause and `low_drone_hit.wav`.
- **Lo-Fi Audio Hygiene:** Bitcrush/band-limit mechanical foley (`11–22 kHz` warmth inside `48 kHz` mastered container) while keeping spoken VO clear and intelligible (`-14.0 LUFS`, `<= -1.0 dBTP`).
