# Minimal Viral HUD & Callout System (270x480 Virtual Grid)

Every UI element is drawn directly onto the `270x480` pixel buffer with crisp 1px dark borders (`#121024`) and pixel-aligned typography. **The golden rule: the real-world pixel animation is the star, not the UI.** Keep at least **85% of the screen** completely clear of HUD overlays.

## 1. Default Minimal Viral HUD (Use By Default)

Designed for maximum global watch time on Reels, Shorts, and TikTok:

- **Top-Left Compact Status / Speed Pill (`x: 10..96, y: 12..27`)**:
  - One crisp pixel pill with 1px dark border (`#121024`) and high-contrast fill (`#D94640` red for `▶ REAL`, `#2563EB` blue for `64x SLOWER`, `#16A34A` green for `READY!`).
  - Acts as a subtle visual progress & speed anchor so viewers feel the time-dilation shifts and stay until the payoff.
- **Zero Full-Width Chapter Banners**:
  - Do **not** draw numbered cream/striped textbook banners (`1. THE MAGNETRON`, `2. THE PIN GOES ROUND`), giant analog speedometers, or rolling RPM odometers unless the user explicitly asks for the legacy telemetry HUD.
  - Never put a static video title banner at the top.

## 2. Plain-Language Micro-Callouts (Global Readability)

Design callouts so a viewer in any country understands instantly on mute:

- **Max 1–2 callouts visible at once**, popping in crisply right as a snap-zoom or pan settles, and clearing cleanly before the next camera move.
- **Max 3 words per label**, uppercase pixel font, everyday plain English only:
  - Good: `COIL SPINS`, `PIN SLIDES`, `BLADES SNIP`, `WAVES HIT`, `WATER SPINS`, `READY!`
  - Bad (avoid): `DIELECTRIC LOSS`, `OSCILLATING E-FIELD`, `ELECTROMAGNETIC HEAT -> DINNER READY`
- **Crisp Leader Line Style**:
  - Project the 3D world anchor `(wx, wy, wz)` to virtual pixel `(sx, sy)` so the pointer stays physically pinned to the moving part during pans, zooms, and orbits.
  - Stamp a `3x3px` bright accent dot (`#FFE875` with 1px `#121024` border).
  - Draw a crisp 1px white leader line (with 3px `#121024` outline backing) to a compact `#F4F0E2` pixel tag with 1px `#121024` border.
- **Safe Area & Zero-Truncation Guardrail**:
  - Keep all callouts strictly inside the Reels/Shorts safe zone (`x: 14..254`, `y: 44..390`—leaving the bottom ~90 virtual px clear for platform captions and the right edge clear for like/share icons).
  - Always measure rendered pixel width before drawing and clamp `lx` inside safe bounds so text NEVER clips or truncates.

## 3. Optional Legacy Telemetry HUD (Only When Explicitly Requested)

Only if the user specifically asks for the classic striped chapter banner + analog speedometer + RPM odometer:
- Top strip (`y: 8..32`): Left speed ribbon, center semicircular dial, right `RPM` counter.
- Compact banner (`y: 38..68`): Cream `#F0ECDE` placard with 8px side stripes, short 2–4 word headline, and strict width-fit verification.
