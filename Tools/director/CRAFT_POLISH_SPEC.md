# Mini Studio — Animation Director Visual Polish Bible

Studio-wide craft bar for **Props, Crowds, Characters, Shadows, Textures, Lighting, Camera, and Safe Zones**. Built directly from real `.impeccable/` audit defects so every Mini Studio style looks directed, never AI-slop.

---

## 1. Props & Set Dressing (Zero Floating Boxes, Zero Collisions)
- **3-Plane Depth Rule:** Every narrative shot separates **Foreground** (framing silhouette/prop with subtle parallax/blur), **Midground** (hero subject + interactive props), and **Background** (environmental storytelling + atmospheric haze/depth cue). Never leave a hero floating on a dead flat fill.
- **No Primitive Box Substitutes:** Never ship a vehicle, furniture piece, or hero prop built from 2 bare boxes (e.g., police car without wheels/windshield). Every hero prop needs >= 3 recognizable silhouette features (bevels, fasteners, handles, trim, wheels, screen glow, or labels).
- **Mandatory Collision & Anchor Gate:**
  - **3D (`Three.js`):** Register every static prop/furniture piece in `Tools/director/three_polish_kit.js` `CollisionRegistry` (`Box3`). Characters/hands must never intersect desks, counters, walls, or screens (`0` P0 collisions).
  - **2D (`Canvas/SVG/HTML`):** Check all hero labels, shadows, hands, and badges through `Tools/director/canvas_polish_kit.js` `LayoutGuard` (zero text-over-prop, shadow-over-label, or overlapping callout boxes).
- **Anti-SaaS Drift Rule:** In explainers/motion graphics, represent ideas through physical metaphors, diagrams, and crafted world props — never default to macOS traffic-light chrome or generic rounded SaaS cards for >20% of runtime.

---

## 2. Crowds & Living Ambient World (Kills Frozen-Stretch QA Fails)
- **Anti-Twinning Law:** Code loves cloning identical figures moving in unison. When rendering `>= 3` extras/crowds/trees/particles, use `createSeededCrowd()` (`three_polish_kit.js`) or `spawnAntiTwinningCrowd()` (`canvas_polish_kit.js`) to stagger:
  - Height/scale jitter (`±8%–14%`)
  - Palette shift within the scene's value hierarchy (desaturated background extras so hero pops!)
  - Phase-offset idle animation (`breathing`, `head turn`, `weight shift`, `blink`) using deterministic Mulberry32 PRNG
- **Living Holds:** Outside intentional dramatic freeze-frames, keep 1 subtle secondary life cue active (dust motes, cloud shadow drift, warm lamp flicker, wind sway, idle blink) so `qa_video.py` never flags dead frozen stretches.

---

## 3. Characters (Silhouette, Acting, Pose Blending, Contacts)
- **On-Model Sheet Lock:** Define every recurring character once in a single constants/cast file (3–5 visual anchors in order: hair/headgear -> upper garment -> lower garment -> footwear -> signature prop).
- **No 1-Frame Pose Teleports:** Blend poses smoothly via `blendPose(poseA, poseB, ease(t))` over `0.15s–0.35s`. Never snap crouch->stand or neutral->panic in 1 frame.
- **Planted Contacts (No Moonwalking):**
  - Feet/paws meet the ground plane with zero gap and stay anchored during stance phase (`world foot drift < 1px`).
  - Held props sit inside/between palms, never floating 10cm away or piercing wrists.
- **12 Animation Principles (Code Edition):**
  - **Anticipation:** Wind up `30–50px` (at 1080p) before fast moves (`4px` is invisible on phones).
  - **Follow-Through & Drag:** Hair, coats, hats, badges, and child limbs lag parent torso by `2–4 frames`.
  - **Arcs & Weight:** Use closed-form damped springs (`ζ = 0.45–0.7` playful, `0.75–1.0` editorial/clean) — never linear start/stop easing.
  - **Clear Eye-Line & Expression:** Eyebrows and gaze lead every reaction (`eyes move first -> head turns -> body follows`). Verify eyebrow angle at 360px phone scale.

---

## 4. Lighting & Shadows (Value Separation + Grounded Weight)
- **Mandatory 3-Point Value Hierarchy:**
  1. **Key Light:** Directional, establishes time-of-day color temperature (`warm amber 3200K` / `daylight 5600K` / `moonlit cyan 7500K`).
  2. **Hemisphere / Fill Light:** Soft opposite-hue fill so shadow sides carry rich color instead of dead `#000000` mud.
  3. **Rim / Backlight:** Separates dark silhouettes/hair/objects from dark backgrounds (prevents subject blending into dark walls).
- **Grounded Contact Shadows (Required in 2D AND 3D):**
  - Every grounded character and prop MUST cast either a real PCF soft shadow (`Three.js` `PCFSoftShadowMap`, fixed shadow frustum so shadows never swim) or a soft world-colored contact shadow ellipse (`createContactShadow()` / `drawContactShadow()`).
  - Contact shadows render strictly on the floor/ground layer **under** characters and **never** overlapping foreground text/captions.
- **No Pure `#000` / `#FFF` Floods:** Use hue-tinted darks (`#0E121B`, `#141019`) and warm/cool off-whites (`#F4F1EA`, `#EDF2F7`).

---

## 5. Textures & Material Honesty (No Plastic Rubber Donuts)
- **Match Specular to Material:** Cloth, paper, skin, wood, plaster, and clay MUST be dead-matte to satin (`roughness: 0.78–0.96`, zero sharp white glossy highlight). Reserve low roughness (`0.15–0.35`) strictly for glass, wet surfaces, polished metal, and screens.
- **Object-Space Cached Textures:** Generate paper fibre, clay fingerprint bump, brushstroke gouache, or halftone textures ONCE from a deterministic seed and cache them in object space (`createProceduralTexture()` / `createCachedTexture()`). Never regenerate per-frame random noise on surfaces (causes ugly boiling and destroys H.264 compression).
- **Film Grain in Post:** Apply subtle film grain at `12 Hz` or in FFmpeg encode pass — subtle enough that viewers feel warmth, never consciously name "heavy noise filter".

---

## 6. Camera Craft & Unified Safe Zones
- **Locked Pivot Origin:** Never switch camera pivot conventions between scenes (`cam=null` vs `Camera2D`), or seamless loops will jump.
- **Motivated Variety:** Plan `>= 4` distinct camera moves per `30–60s` episode (`establishing push`, `OTS`, `low-angle hero`, `top-down diagram`, `dolly track`, `static reveal hold`). Never repeat the same move on adjacent shots, and never zoom in and straight back out.
- **Log-Space Zoom & Velocity-Matched Cuts:** Interpolate zoom exponentially (`zoom0 * (zoom1/zoom0)^t`) so zoom speed feels linear to the human eye; cut on peak action velocity.
- **Single Studio Safe-Zone Law (Unified Across All Guides & QC):**
  - **Vertical `9:16` (`1080×1920`):** Keep ALL essential text, HUDs, captions, and faces inside **`x: 60..885` (`right rail 195px reserved for Like/Comment/Share`), `y: 250..1500` (`top 250px` status/tabs, `bottom 420px` caption/audio bar)**.
  - **Landscape `16:9` (`1920×1080`):** Keep essentials inside **`x: 96..1824`, `y: 54..950`** (`bottom 130px` YouTube scrubber/CC).
- **H.264 `yuv420p` Chroma Contrast Safety:** Red/terracotta/coral small text on warm or dark backgrounds blurs under 4:2:0 subsampling. Enforce `>= 7:1` luminance contrast for hook/CTA text (`hook >= 84px`, `CTA/terms >= 48px`, body `>= 32px`, zero readable text `< 24px`).

---

## 7. Pre-Render & Post-Render Visual Audit Gate
Static code scanners (`impeccable detect`) return `0` findings on `<canvas>`/`WebGL`/HyperFrames templates. Therefore EVERY render must pass:
1. **Look Proof Stills (Phase 3):** Render 2–4 full-res stills of the most distinct beats before building all scenes; inspect shadows, materials, safe zones, and collisions.
2. **Automated Telemetry (`qa_video.py`):** Verify `hook_sheet.jpg` (0–3s muted test), `phone_sheet.jpg` (360px legibility), 0 unexplained freezes/flashes/pops, loop seam, and `-14 LUFS`.
3. **Clean-Context Independent Critic:** Fresh subagent scores 9 axes (`Hook`, `Clarity`, `Readability`, `Motion`, `Rhythm`, `Composition/Look`, `Continuity`, `Truth`, `Sound Sync`) — **must score >= 8/10 on every axis with 0 P0 defects before shipping.**
