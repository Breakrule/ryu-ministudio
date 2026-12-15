# 04 — Painted Textured 3D World & Architectural Props

How to build environments and props in Three.js that feel like a **hand-painted graphic novel / 2.5D-in-3D animated world** rather than generic untextured WebGL primitives.

---

## 1. The Painted-3D Surface Formula (`kit/paintedMat.js`)

Every single background wall, floor, ceiling, door, desk, locker, bookshelf, tree, car, and exterior building MUST pass through `paintedMat` — NEVER raw `MeshBasicMaterial({ color })` or sterile plastic `MeshStandardMaterial`:

### Layer 1 — Seeded Procedural Gouache / Brushstroke `CanvasTexture` (`512×512`)
Every surface type receives a deterministic procedural painted texture generated at startup (zero external image downloads, 100% offline & reproducible):
- **`plaster` (Classroom/Hallway Walls):** Base warm-cream (`#d8d3c2`) or cool institutional putty (`#c9ced4`) layered with 260 translucent wide horizontal/diagonal gouache strokes (`±5%` value variation, soft warm/cool shift), micro-stipple paper tooth, and subtle baseboard/ceiling ambient-occlusion gradient.
- **`wood` (Desks, Bookshelves, Trim):** Warm honey-oak (`#d1a76a`) or chestnut (`#8c6239`) with flowing painted wood-grain streaks, gentle knot swirls, and soft darker beveled edge wash.
- **`tile` (Classroom & Hallway Floors):** Cool slate-blue-grey (`#8d95a6`) grid tiles with hand-brushed tonal variation per tile (`±4%`), soft imperfect painted grout seams (`#70788a`), and gentle sheen variation.
- **`metal` (Lockers, Doors, Chair Legs):** Painted cool blue-grey steel (`#6e7b91` lockers, `#566b8e` doors) with vertical brushed-metal streaks, subtle recessed vent louvers, and darker edge wear.
- **`chalkboard` (Hero Story Prop):** Deep forest-slate green (`#2d5e45`) dusted with chalk smudges, hand-drawn chalk typography (`BIOLOGY FINAL / 10:00 - 11:30 / NO PHONES. NO TALKING.`), and crisp vector/chalk diagrams (DNA helix).
- **`fabric` (Character Sweaters, Pants, Backpacks):** Subtle woven gouache dabs so large colored areas (red/mustard/pink sweaters) carry tactile warmth instead of flat plastic fill.
- **`grass` & `asphalt` (Exteriors):** Layered broad painterly lawn washes (`#62be58` / `#4da648`) and textured warm-grey asphalt (`#737a84`) with crisp painted white parking lines.
- **`brick`, `concrete`, `carpet`, `wallpaper` (Multi-Genre Interiors):** Hand-painted staggered brick courses with mortar seams, brushed concrete walls/bunkers, speckled cozy carpet, and subtle vertical-striped painted wallpaper for apartments, cafes, alleys, offices, and cabins.

### Layer 2 — Soft Painterly Shading (Zero Plastic Specular!)
- Use `MeshLambertMaterial` (with subtle `emissive` support for dark-room readability) or 3-band smooth-ramped `MeshToonMaterial` with our procedural `CanvasTexture` map.
- Keep roughness effectively matte (no shiny plastic Phong/Blinn highlights on walls, skin, or sweaters!).
- Floor tiles and glass doors may carry a very gentle light-pool bounce from practical spotlights (under-door beam, radio LED, exit backlight).

### Layer 3 — Dual Ink Outline System
- **Architectural Crease Lines (`EdgesGeometry` + `LineSegments` / `LineSegments2`):** Applied to walls, ceiling light panels, lockers, door frames, desks, chairs, bookshelves, baseboards, windows, and vehicles at `thresholdAngle = 28°–32°` in warm ink black (`#11141c`).
- **Organic Silhouette Outlines (Pixel-Locked `BackSide` Hull Shader):** Applied to curved props (backpacks, water bottles, tree canopies, rounded furniture, character bodies, POV fingers) so every silhouette reads cleanly at constant screen-space line weight (`2.4–3.2px`).

---

## 2. Color Discipline: Muted World vs Popping Characters

A major reason the reference looks immediately professional is **saturation separation**:
- **Walls, floors, desks, lockers, ceilings:** Desaturated (`12–25%` saturation) warm neutrals & cool slate-blues (`#d8d3c2`, `#8d95a6`, `#6e7b91`, `#566b8e`).
- **Hero Characters & Critical Story Props:** High-clarity distinct hues (`45–75%` saturation) so the eye locks onto characters and clues instantly in both daylight and deep indigo lockdown:
  - Marcus: Vibrant terracotta red sweater (`#d44434`)
  - Teacher: Warm mustard sweater (`#cfa02e`) + auburn bun (`#7a3f22`)
  - Zoe: Soft magenta-pink sweater (`#d9719f`) + purple tagged backpack (`#7b3ec9`)
  - Critical UI/Props: Red `LOCKDOWN` poster header (`#c9333e`), green `EXIT` sign (`#28a855`), yellow `#2` pencil (`#f2c53d`), blinking red police radio LED (`#ff2438`).

---

## 3. Diegetic Props That Tell the Story Without Narration

Never leave a 3D set feeling like an empty Unity box. Populate every scene with **story-bearing painted props** (`kit/sets.js`):
1. **Classroom (`buildClassroom`):**
   - `8.4m × 3.2m × 9.6m` painted room with suspended ceiling fluorescent panel grid (`2×3` fixtures that physically switch from bright emissive to dead dark grey on lockdown!).
   - Front wall: Green chalk-dusted chalkboard, wall intercom speaker (with animated concentric orange sound-wave rings when PA broadcasts!), blue classroom door with narrow frosted vertical glass window + lever handle (rotates during handle-rattle!) + **animated bottom floor light-gap mesh & passing shadow blocker**, glowing green `EXIT` sign, ticking analog wall clock, red-bordered `LOCKDOWN` poster (`1 LOCK / 2 LIGHTS / 3 OUT OF SIGHT`).
   - Left wall: Bookshelf stacked with colorful painted book spines + row of 6 grey-blue metal lockers with dark vent slots.
   - Right wall: Wide classroom windows with horizontal Venetian blinds (letting red/blue police siren lights slice through!).
   - Floor: Rows of painted oak-top student desks + slate-blue metal frame chairs, plus Zoe's purple backpack with crisp white `"ZOE"` name tag right beside the protagonist's desk!
2. **Hallway (`buildHallway`):**
   - `3.6m × 3.1m × 22.0m` liminal corridor with continuous blue-grey lockers along left wall, inset blue classroom doors + painted wainscoting trim along right wall, tiled floor, row of 6 overhead rectangular fluorescent light strips (individually controllable for eerie horror flicker!).
   - Far end: Bright backlit **double EXIT doors** with white frosted glass panels, metal push-bars, and glowing green `EXIT` sign above.
   - Floor storytelling props: Dropped dark-blue police officer cap (with gold badge) + black walkie-talkie **police radio** with pulsing red LED `PointLight`!
3. **Exterior School Yard (`buildExterior`):**
   - Gradient sky dome (`#88c2f2` zenith -> `#d6ecff` horizon) with chunky painted white clouds, bright painterly green grass lawn (`#62be58`), grey paved sidewalk & parking lot, blocky two-tone black-and-white **police cruisers** with alternating red/blue roof lightbars, painted multi-sphere cartoon trees, and a 2-story tan `HIGH SCHOOL` facade with blue windows and canopy entrance.
4. **Late-Night Convenience Store / Cafe (`buildStore`):**
   - Painted checkout counter + glowing green register, dual glowing beverage coolers packed with colorful painted cans, snack aisles, glass storefront window, and emissive neon `OPEN 24/7` sign with real `PointLight` spill.
5. **Cozy / Creepy Bedroom or Studio Apartment (`buildApartment`):**
   - Painted striped wallpaper, warm hardwood floor, bed with pillows & blanket, desk + glowing monitor (`02:14 AM`), warm practical floor lamp, bookshelf, potted plant, Venetian window blinds, and wooden hallway door.
6. **Claustrophobic Metallic Elevator / Airlock (`buildElevator`):**
   - Brushed painted steel panels, animated sliding double doors (`setElevatorDoors(0..1)`), neon floor indicator (`FLOOR 13`), glowing button panel, handrails, and flickerable ceiling panel.
7. **Build ANY Custom Room (`buildCustomScene` + `addPaintedProp` in `kit/roomBuilder.js`):**
   - Pass `{ width, height, depth, wallKind, wallColor, floorKind, floorColor, ceilingLights, doors, windows, props }` to assemble any new location (subway, hospital ward, office, courtroom, cabin, spaceship, kitchen) using 15 modular painted props (`desk`, `table`, `counter`, `register`, `chair`, `couch`, `bed`, `shelf`, `cooler`, `monitor`, `lamp`, `plant`, `crate`, `sign`, `poster`) — guaranteed 1-of-1 painted-3D + ink outlines!
