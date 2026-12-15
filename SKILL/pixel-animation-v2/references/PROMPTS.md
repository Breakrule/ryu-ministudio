# PROMPTS.md — Detailed Prompt Engineering Guide (Optional Gemini `image-generator`)

**Gemini `image-generator` is strictly OPTIONAL.** You may always use free-to-use CC0 sprites (`references/FREE-ASSETS.md`), procedural `PixelBuffer` art, or offline local `.svg` / Aseprite sprites instead.

When you **do** choose to generate custom pixel art via Antigravity's built-in `image-generator` (or `gemini-api` CLI), vague prompts produce blurry anti-aliased paintings, baked-in text, cluttered top margins, or dirty edges that cannot be chroma-keyed. **Always construct a detailed, spec-locked prompt using the 4 tested blueprints below.**

---

## Mandatory Anatomy of a High-Precision Pixel-Art Prompt

Every prompt passed to `image-generator` must explicitly specify all **8 parameters**:

1. **Art Era & Pixel Craft:** `"Authentic 16-bit SNES / GBA pixel art illustration, crisp visible pixel grid, 4-tone cel shading with subtle 4x4 ordered Bayer dithering, crisp 1-pixel solid dark charcoal (#0B0E10) outer and inner outlines."`
2. **Exact Subject, Pose & Camera Angle:** Exact facing direction (`"3/4 rear-side view facing right"`, `"pure side profile facing right"`, `"isometric 3/4 top-down diorama"`, `"front-facing symmetrical icon"`), posture, clothing/materials, and colors.
3. **Exact Framing & Canvas Percentages:** Vertical placement of top/bottom of subject and **exact percentage of uncluttered margin** (especially for 9:16 scenes where headlines sit in the top 32–36%).
4. **Target Overlay Zone (If Animated Overlays Layer On Top):** Keep the interactive zone (e.g., lower back, cheek, storefront window, screen, coin stack) completely plain and unobstructed — zero baked glows, arrows, or labels!
5. **Color Palette & Lighting Discipline:** Flat, clean top-left pixel lighting matching your episode's `PALETTE_PRESETS` hex tones; forbid muddy painterly gradients, lens flare, bloom, or motion blur.
6. **Background Spec:**
   - **Full 9:16 scenes:** Deep dark-tinted flat or subtly tiled/architectural pixel backdrop (never pure `#000000` void unless intended, never bright clutter behind top text).
   - **Isolated movable cutouts:** `"Pure solid flat #FF00FF hot magenta background filling 100% of the canvas outside the object's dark outline"` (zero drop shadow, zero soft glow, zero vignette, zero anti-aliasing against magenta!).
7. **Strict Negative Guardrails (Always Append):** `"NO text, NO letters, NO numbers, NO watermarks, NO UI boxes, NO arrows, NO glow effects, NO lens flare, NO smooth gradients, NO anti-aliasing, NO blur, NO cropped limbs/edges."`
8. **Target Aspect Ratio:** Explicitly request `9:16` for full vertical scenes or `1:1` for isolated props/icons/sprite sheets.

---

## Blueprint 1 — Full 9:16 Macro Character or Scene Backdrop (`360×640` target)

Use for opening hooks, human/animal/product scenes, street views, desks, kitchens, offices, or bookend loop shots composited via `drawSpriteBackdrop`.

```text
Authentic 16-bit SNES / GBA pixel art illustration in 9:16 vertical portrait aspect ratio.

SUBJECT & POSE:
[Describe exact subject, angle, clothing/colors, expression, and posture — e.g.:
"Three-quarter rear-side view of an adult standing upright facing right, wearing a plain matte
slate-blue short-sleeve T-shirt and dark navy pants, arms resting relaxed at sides. Neutral calm
posture with full lower back clearly visible and unobstructed."]

COMPOSITION & SAFE ZONES:
- TOP 34% OF FRAME (y = 0% to 34%): Completely empty, uncluttered dark [slate-navy #1A2230]
  pixel tile wall / sky backdrop ONLY — zero objects, zero lamps, zero posters, leaving clean
  negative space for pixel headlines.
- SUBJECT PLACEMENT: Subject occupies y = 32% down to 100% centered horizontally, with
  comfortable dark background margin on left and right edges.
- INTERACTIVE TARGET ZONE: Keep the [lower back / desk screen / face cheek / storefront] area
  completely clean and solid-shaded so animated pixel overlays can be composited later.

PIXEL CRAFT & PALETTE:
- Crisp visible pixel art grid, 4-tone cel shading with subtle ordered Bayer dithering.
- Clean 1-pixel solid dark ink (#0B0E10) outlines around all silhouettes and folds.
- Muted cohesive palette: [list 3-4 exact hex colors matching episode palette].
- Clean flat top-left lighting.

STRICT NEGATIVE RULES:
NO text, NO letters, NO numbers, NO arrows, NO glowing red/green effects, NO speech bubbles,
NO UI elements, NO watermarks, NO soft blur, NO painterly brush strokes, NO photo-realism.
```

### Post-Process to Exact `360×640` Nearest-Neighbor Grid:
```powershell
ffmpeg -y -i "<raw-output.jpg>" -vf "scale=360:640:force_original_aspect_ratio=increase,crop=360:640,scale=360:640:flags=neighbor" "assets/sprites/<scene>-360x640.png"
```
*Tip:* Visually inspect the quantized `360×640` PNG via `read_file` and record exact `(targetX, targetY)` pixel coordinates before wiring `drawSpriteBackdrop`. Note `skinMask: false` when overlaying flares onto clothing/objects (`skinMask: true` only masks warm peach skin tones).

---

## Blueprint 2 — Isolated Movable Object / Icon / Prop Cutout (`#FF00FF` Chroma Key)

Use for floating icons, coins, rockets, shields, coffee cups, servers, historical artifacts, ingredients, vehicles, or characters animated deterministically via `drawSpriteObject`.

```text
Single isolated 16-bit SNES / GBA pixel art game sprite icon in 1:1 square aspect ratio.

OBJECT:
[Describe exact prop, materials, colors, and silhouette — e.g.:
"A sturdy ornate medieval emerald-green (#239E5B / #4EE870) and warm gold (#EBBD38 / #FFF099)
pixel shield emblem featuring a crisp bold white medical plus cross in the center, front-facing
symmetrical perspective."]

PIXEL CRAFT & CHROMA ISOLATION:
- Centered cleanly in the middle of the square with at least 14% empty margin on all four sides
  (entire silhouette completely inside frame, never touching edges).
- Crisp solid 1-pixel pure black/charcoal (#0B0E10) outer pixel outline enclosing 100% of the
  object so its colors never bleed into the background.
- 3-to-4 tone pixel cel shading with crisp white pixel specular highlight; zero soft gradients.
- BACKGROUND: 100% uniform, completely flat solid hot magenta (#FF00FF) background ONLY.

STRICT NEGATIVE RULES:
NO drop shadow on the magenta background, NO outer glow, NO ground plane, NO sparkles outside
the outline, NO magenta/pink colors inside the object itself, NO vignette, NO checkerboard,
NO anti-aliasing on outer edges, NO text, NO numbers, NO watermarks.
```

### Post-Process Strip Magenta + Nearest-Neighbor Quantize:
```powershell
# Standard crisp cutout (adjust scale e.g. 48x48, 64x64, 96x96 to match 360x640 scene scale)
ffmpeg -y -i "<raw-prop.jpg>" -vf "format=rgba,colorkey=0xFF00FF:0.25:0.0,crop=iw-4:ih-4:2:2,scale=64:64:force_original_aspect_ratio=decrease:flags=neighbor" "assets/sprites/<prop>.png"
```
*(If using `gemini-api` CLI instead of built-in `image-generator`, pass `--background transparent --output-mime-type image/png` directly and skip `colorkey`!)*

*Mandatory Inspection:* Always open `assets/sprites/<prop>.png` via `read_file` immediately after FFmpeg to verify **zero magenta fringe** around the `#0B0E10` outline! If faint magenta pixels persist, raise `colorkey` similarity slightly (`0.28`) or regenerate with a stronger `#0B0E10` outline prompt.

---

## Blueprint 3 — Isometric / Side-Scroll / Top-Down Environment or Diorama (`9:16`)

Use for cities, historical eras, stock exchanges, server rooms, kitchens, maps, or storytelling backdrops.

```text
Authentic 16-bit pixel art [isometric / side-scroll / top-down] vertical 9:16 environment scene.

ENVIRONMENT:
[Describe setting, era, key architectural props, lighting — e.g.:
"Cozy twilight retro Tokyo street corner with a small glowing ramen stall at lower-center,
lanterns, dark asphalt road, vending machine, and indigo night sky above."]

COMPOSITION & HUD CLEARANCE:
- TOP 35% OF FRAME (y = 0% to 35%): Calm dark-tinted [deep midnight indigo #121830] sky or
  uncluttered dark background with minimal stars/clouds so crisp white & gold pixel headlines
  stay 100% readable at top.
- FOCAL STAGE (y = 40% to 88%): Rich 16-bit pixel architecture and foreground props with clear
  layered silhouettes.

PIXEL CRAFT:
- Strict 16-bit pixel grid, ordered Bayer dithering in twilight/sky transitions, crisp #0B0E10
  1-pixel outlines, warm contrasting focal lights against dark-tinted deep ground.

STRICT NEGATIVE RULES:
NO readable signs/text/Kanji/English letters, NO logos, NO UI overlays, NO blur, NO photoreal
lighting, NO bloom halos, NO watermarks.
```

---

## Blueprint 4 — Multi-Frame Animated Sprite Sheet (`4×1` or `2×2` Grid)

Use for walking characters, flapping birds/insects, spinning coins, boiling pots, or flickering torches animated via `drawSpriteFrame(fb, sheetImg, frameIdx, cols, rows, cx, cy, w, h)`.

```text
16-bit pixel art animation sprite sheet arranged in an exact evenly-spaced [4 columns x 1 row]
(or [2 columns x 2 rows]) grid on a pure flat #FF00FF hot magenta background.

ANIMATION CYCLE:
[Describe each frame cleanly left-to-right — e.g.:
"4-frame pixel art spinning gold coin animation: Frame 1 full front face with dollar/star mark,
Frame 2 angled 45 degrees, Frame 3 thin side edge glint, Frame 4 angled opposite 45 degrees."]

CONSISTENCY RULES:
- Identical character/object scale, baseline height, palette, and 1-pixel #0B0E10 outline across
  every single cell.
- Generous empty #FF00FF margin around every sprite inside its equal grid cell (zero touching
  between adjacent frames).
- Pure flat #FF00FF background, zero grid lines, zero frame numbers, zero drop shadows, zero text.
```

### Strip Chroma & Quantize Uniform Sheet:
```powershell
# Example: 4x1 horizontal strip -> 256x64 (four exact 64x64 cells)
ffmpeg -y -i "<raw-sheet.jpg>" -vf "format=rgba,colorkey=0xFF00FF:0.25:0.0,scale=256:64:flags=neighbor" "assets/sprites/<name>-sheet-4x1.png"
```

---

## Visual QA Gate (When to Regenerate vs. Switch to Free CC0 / Local SVG)

Inspect every generated image via `read_file` before compositing. Regenerate (tightening the violated constraint) OR pivot cleanly to a CC0 sprite / crisp local `.svg` if you spot any of these:
- **Cluttered top 32%:** Objects/heads colliding with the top headline band (`y = 0..185 vpx`).
- **Baked text, arrows, or watermarks:** AI painted letters or UI labels onto the art.
- **Soft airbrushed shading / painterly blur:** Loses crisp 8-bit/16-bit pixel identity after nearest-neighbor scaling.
- **Dirty chroma halo:** Soft shadows, glow, or pink/magenta hues inside the prop bleed through `colorkey`.
- **Quota / token limit hit:** Immediately switch without stalling to **Free CC0 Assets (`references/FREE-ASSETS.md`)**, **Crisp Offline Local `.svg`**, or **Procedural `PixelBuffer`**!
