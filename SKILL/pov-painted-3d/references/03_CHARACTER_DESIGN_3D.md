# 03 — 3D Procedural Character Engineering (Three.js 1:1 Anatomy Spec)

Every character in the reference series is built from clean, unmistakable **procedural 3D primitives with black silhouette ink outlines**, NOT flat 2D cutouts and NOT blocky voxels. Follow these exact proportions and hierarchy rules in `kit/character.js` and `kit/povRig.js`.

---

## 1. The 5 Non-Negotiable Silhouette Signatures

If even ONE of these 5 cues is missing, the render stops looking 1-of-1:

1. **Puffy Sphere Deltoid Shoulders:** Every humanoid (students, teacher, friend, AND the Shadow Entity) has two distinct rounded **deltoid spheres** (`r = 0.105m`) seated at the upper-outer corners of the torso (`x = ±0.205m`, `y = +0.165m`), matching the shirt material with crisp inverted-hull outlines.
2. **Massive Oversized White Eyes:** Two huge bright-white convex ovals (`r = 0.072m`, spaced `±0.068m`) covering ~75% of upper face width, nearly touching over the nose bridge. Solid circular black pupils (`r = 0.024m` normal -> `0.013m` terrified pinprick).
3. **Dark-Mode Self-Luminous Eye Sclera:** In dark/lockdown moods, eye sclera gets an emissive boost (`0.22–0.30`) so wide terrified eyes NEVER vanish into dark shadow.
4. **Smooth Oval Head + Neck + Small Side Ears + Dark Nub Nose:** Never merge the head straight into the torso. Keep a clean cylindrical neck (`h = 0.10m`), protruding small hemisphere ears (`r = 0.042m`), and a subtle 15%-darker tiny sphere nose (`r = 0.025m`) tucked right beneath the inner eye gap.
5. **Pixel-Locked BackSide Ink Outlines:** Every mesh carries a screen-space constant-thickness (`2.6–3.2px` at 1080p) `BackSide` inverted-hull outline (`#0d0f14`), keeping silhouettes crisp whether the character is 8 meters down a hallway or 0.4 meters from the POV lens.

---

## 2. Exact Dimensional Rig Table (1 Three.js Unit = 1 Meter, Standing Height ≈ `1.68m`)

| Body Part | Primitive Geometry | Exact Dimensions (`m`) | Local Pivot / Offset | Material Notes |
|---|---|---|---|---|
| **Pelvis / Hips** | Rounded Box / Capsule | `w: 0.34, h: 0.16, d: 0.21` | `y = 0.80` (root hip pivot) | Pants fabric (`paintedMat`) |
| **Torso** | Tapered Capsule / Lathe | `rTop: 0.19, rBot: 0.175, h: 0.46`, scaled `Z: 0.62` | Child of hips, `y = +0.28` | Shirt/sweater painted fabric |
| **Deltoid Shoulders (L/R)** | `SphereGeometry(0.108, 20, 14)` | `scale: [1.05, 1.0, 0.92]` | Child of torso, `x = ±0.205, y = +0.155` | Same shirt material + hull ink |
| **Upper Arm (L/R)** | `CylinderGeometry(0.062, 0.054, 0.28, 16)` | Pivot at shoulder center | `y = -0.14` inside shoulder joint | Shirt sleeve color |
| **Elbow Joint (L/R)** | `SphereGeometry(0.054, 14, 10)` | Seamless bend hinge | `y = -0.28` of upper arm | Shirt sleeve color |
| **Forearm (L/R)** | `CylinderGeometry(0.052, 0.044, 0.26, 16)` | Pivot at elbow | `y = -0.13` inside elbow joint | Shirt sleeve color |
| **NPC Hand (L/R)** | `SphereGeometry(0.064, 16, 12)` | Slightly flattened `scaleZ: 0.85` | `y = -0.28` of forearm | Skin tone + hull ink |
| **Neck** | `CylinderGeometry(0.054, 0.062, 0.10, 14)` | Centered on torso top | `y = +0.26` of torso | Skin tone (slightly shaded) |
| **Head** | `SphereGeometry(0.205, 24, 18)` | `scale: [1.0, 1.04, 0.96]` | Pivot at neck top (`y = +0.20`) | Skin tone (`paintedMat`) + hull |
| **Ears (L/R)** | `SphereGeometry(0.042, 12, 10)` | `scale: [0.65, 1.0, 0.75]` | `x = ±0.202, y = -0.015, z = 0.0` | Skin tone + hull |
| **Nose** | `SphereGeometry(0.024, 10, 8)` | `scale: [1.0, 0.85, 0.8]` | `x = 0, y = -0.032, z = +0.194` | Skin darkened by `18%` |
| **Eye Sclera (L/R)** | `SphereGeometry(0.072, 18, 14)` | `scale: [0.96, 1.08, 0.35]` | `x = ±0.069, y = +0.016, z = +0.172` | `#f5f7fa` + dark-room emissive |
| **Pupil (L/R)** | `CircleGeometry(0.024, 18)` | Dynamic scale `0.55..1.15` | `z = +0.027` in front of sclera | `#0a0c10` unlit black + gaze offset |
| **Eyelids (L/R)** | Half-sphere / curved cap | Animates `0..1` close | Co-located on sclera | Skin tone (blink & half-lid squint) |
| **Eyebrows (L/R)** | `BoxGeometry(0.082, 0.018, 0.022)` | Rounded corners, tilts ±0.35 rad | `x = ±0.072, y = +0.108, z = +0.184` | Hair/dark brown color |
| **Mouth** | `SphereGeometry(0.032, 14, 10)` | Flattened pill `scale: [1.4, 0.35..1.6, 0.25]` | `x = 0, y = -0.098, z = +0.185` | `#1c1215` (animates visemes + silent lips) |
| **Thigh (L/R)** | `CylinderGeometry(0.082, 0.068, 0.38, 16)` | Pivot at hip (`x = ±0.095`) | `y = -0.19` | Pants color + hull |
| **Knee + Shin (L/R)** | `Sphere(0.066)` + `Cylinder(0.065, 0.052, 0.38)` | Pivot at knee (`y = -0.38`) | `y = -0.19` | Pants color + hull |
| **Shoe (L/R)** | Tapered `BoxGeometry(0.105, 0.075, 0.21)` | Flat heel, slight toe box | `y = -0.39, z = +0.045` | White sneakers or `#16181f` black shoes |

---

## 3. Cross-Scene Consistency (`cast.json` + `createCastRegistry`) & Full Customization Menu

**Consistency Rule (Mandatory Across Multi-Scene Episodes & Multi-Part Series):**
Never re-declare colors, hair, outfits, or seeds separately per room. Define every character ONCE in `cast.json`, create a single registry `const cast = createCastRegistry(ink, CAST_SPECS)`, bind `overlay.bindCast(cast)`, and call `cast.spawn(id, sceneRoot, sceneKey)` or `cast.moveToScene(id, nextRoot, pos, rotY)`. Every character will keep 100% identical skin, hair, outfit, accessories, proportions, texture seed, and caption color in every room!

| Customization Axis | Supported Options (All Preserve 1-of-1 Silhouette) |
|---|---|
| **`hairStyle` (10)** | `curly`, `bun`, `longBob`, `shortJagged`, `ponytail`, `buzz`, `bald`, `hijab` (`hijabColor`), `spiky`, `sidePart` |
| **`outfitStyle` (8)** | `sweater`, `tshirt` (short sleeves + skin forearms), `hoodie` (hood + drawstrings), `jacket` (open lapels + `innerShirt`), `vest`, `apron` (`apronColor` + pocket), `coat` (long trench/lab skirt), `uniform` (collar + tie) |
| **`accessories` (9)** | `glasses`, `sunglasses`, `cap` (`hatColor`), `beanie` (`hatColor`), `headphones` (`headphoneColor`), `scarf` (`scarfColor`), `badge` (prints `name`), `mustache`, `beard` |
| **Body Diversity** | `heightScale` (`0.82` child -> `1.0` standard -> `1.14` tall), `build` (`slim` \| `standard` \| `broad`) |
| **Poses (14)** | `stand`, `sitDesk`, `sitCouch`, `crouchHide`, `crouchWalk`, `walk`, `run`, `blockDoor`, `point`, `wave`, `handsUp`, `lean`, `lookPhone`, `shush` |
| **Emotions (10)** | `calm`, `happy`, `worry`, `terror`, `shock`, `stern`, `angry`, `deadpan`, `suspicious`, `sad` |
| **Entity Variants (4)** | `shadow` (blind-eyed black cloak), `doppelganger` (pale monochrome), `silhouette` (custom `eyeColor`), `masked` (white mask) — or omit completely for non-horror stories! |

---

## 3B. Hair Archetypes Notes (`kit/character.js`)

- **`curly` (Marcus archetype):** 16 deterministic overlapping spheres (`r = 0.062–0.078`) forming a dense puffy crown cap over top & back of skull (`#14151a`).
- **`bun` (Teacher archetype):** Smooth dome cap (`SphereGeometry` upper hemisphere, `#7a3f22` auburn-brown) + elevated spherical top-bun (`r = 0.095`, `y = +0.255, z = -0.02`) + optional thick black glasses (`TorusGeometry(0.080, 0.013, 10, 24)` × 2 + bridge bar).
- **`longBob` (Zoe archetype):** Rounded front bangs hemisphere cap (`#3b2a1e`) + curved extruded back hair curtain hanging down behind shoulders (`w: 0.34, h: 0.42, d: 0.08`).
- **`shortJagged` (Classmates / Noah):** Smooth dark dome cap with subtle triangular fringe wedges along the forehead/nape hairline.

---

## 4. The Antagonist / Shadow Entity & Doppelgänger (`createEntity`)

- **Body:** Built on the EXACT same skeleton (head + ears + puffy deltoid shoulder spheres + long arms) PLUS a flared **long trenchcoat/cloak skirt** (`CylinderGeometry(0.18, 0.32, 0.96, 20)` extending from waist down to mid-shin) so its silhouette reads tall, imposing, and eerie at 20 meters down a hallway.
- **Material:** Pure pitch-black matte void (`#06070b`, zero specular, near-zero diffuse response so even bright hallway lights never wash it grey).
- **Blind Luminous Eyes (CRITICAL):** Oversized pale milky-blue-white discs (`#cfd8e8`, emissive `0.78`), **ZERO pupils**, subtle diagonal specular sheen + tiny upper-inner dark notch (seen in `part6` close-up `p6_entity_closeup.png`!).
- **Signature Animation:** Slow rhythmic stalking stride + uncanny **head tilt (`±18°` roll)** toward whichever side a noise originates from.
- **Doppelgänger ("Number 24" Variant):** Monochrome pale-grey skin (`#9aa1ad`), dark charcoal outfit (`#1c2028`), flat hollow pale-grey eyes (`#c6cdd8`, no pupils), matching the protagonist's hair silhouette.

---

## 5. First-Person POV Hands & Active Props (`kit/povRig.js`)

Because the viewer IS the protagonist, foreground hands must sit crisply in camera space with **spring-damped inertia** (`0.08s` lag behind head turns so arms feel physically attached to shoulders, never glued stiffly to the glass):

1. **Desk / Writing Pose (`deskWrite`):** Twin angled slate-grey cuffed jacket sleeves (`#6b7380`, `EdgesGeometry` + hull) extending from bottom-left and bottom-right into rounded tan mitt hands (`#e8be96`). Left hand pins the exam paper; right hand grips a hexagonal yellow `#2` pencil oscillating gently over Scantron bubbles.
2. **Phone Grip Pose (`phone`):** Matte black smartphone (`0.105 × 0.205 × 0.011m`) glides up smoothly from `y = -0.45` (lap rest — still peeking slightly at the bottom edge!) to `y = -0.06` (reading height) in `0.36s`.
   - **Left Thumb:** Single elongated 3D capsule/ellipsoid (`r = 0.022, len = 0.075`) gripping left bezel edge.
   - **Right Fingers:** 4 stacked rounded 3D capsules (`r = 0.018, len = 0.052`) gripping right bezel edge with crisp black outlines.
   - **Live Screen CanvasTexture (`512×1024`):** Dynamically draws dark-mode chat bubbles, typing indicator dots, read receipts, Incoming Call screen, Live Audio Call waveform bars + timer, OR Video Call feed + `1% Low Battery` red alert popup — AND drives a real `PointLight` illuminating the 3D fingers!
3. **Grab / Throw Prop Pose (`holdProp`):** Right rounded ball/mitt hand + side thumb reaching forward/down to clutch a 3D prop (e.g., blinking red-LED police radio), pulling back with anticipation, then whipping forward on throw!
