# Free-to-Use 3D, Audio & Font Asset Directory (`FREE-ASSETS.md`)

Keep every episode **100% offline-deterministic and commercially safe**. Never load remote URLs inside HyperFrames compositions; save every asset locally under `assets/`.

---

## 1. License Safety Matrix

| License | Commercial Safe? | Attribution Required? | Verdict |
|---|---|---|---|
| **CC0 1.0 / Public Domain** | Yes | No *(optional)* | **PREFERRED** |
| **MIT / BSD / Apache-2.0 / SIL OFL** | Yes | Log notice in `CREDITS.md` | **Safe** (includes Three.js MIT, GSAP) |
| **CC-BY 4.0 / 3.0** | Yes | Required in `CREDITS.md` + caption | **Allowed** |
| **CC-BY-NC / ND / Rip / Unlicensed** | **NO** | N/A | **BANNED** |

---

## 2. Procedural 3D vs. Free CC0 3D Model Libraries

Prefer procedural primitives (`engine/mechanical-primitives.js`) for **animated internal mechanisms** (gears, springs, pistons, switches, PCB components) because they guarantee exact kinematic meshing and clean cutaway topology.

For complex **exterior hero environments or prop silhouettes** (vehicles, trees, houses, hands, tools), you can optionally download verified **CC0** `.glb` / `.obj` low-poly models and automatically re-shade them with `createBayerToonMaterial`:

| Source | License | Best For |
|---|---|---|
| **Kenney 3D Kits** (`kenney.nl/assets?q=3d`) | **100% CC0** | Cars, aircraft, trains, workshops, furniture, tools, low-poly nature & towns |
| **Quaternius** (`quaternius.com`) | **100% CC0** | Stylized low-poly vehicles, buildings, props, cyberpunk & nature packs |
| **Poly Pizza** (`poly.pizza`) | Filter **`CC0`** | Thousands of clean low-poly GLB everyday props (gadgets, electronics, appliances) |
| **Sketchfab** (`sketchfab.com`) | Filter **`Downloadable + CC0`** | Mechanical shells, CAD exterior hulls (verify polygon budget `< 25k tris`) |

**Re-shading any imported 3D mesh into the Engineering Pixel medium:**
```js
meshGroup.traverse((child) => {
  if (child.isMesh) {
    child.material = createBayerToonMaterial({
      color: child.material?.color?.getStyle?.() || "#C4D1E6",
      ditherSpread: 0.25,
    });
  }
});
```

---

## 3. Free-to-Use BGM & Mechanical SFX

| Source | License | Best For |
|---|---|---|
| **Bundled Node Stereo Synth** (`engine/audio-synth.mjs`) | **100% Original** | Bar-exact electro-chiptune BGM with built-in tape-stop slowdown + crisp retro mechanical SFX |
| **Kenney Audio Packs** (`kenney.nl/assets?q=audio`) | **100% CC0** | Retro UI clicks, mechanical impacts, sci-fi switches, metallic clanks |
| **Freesound.org** (`freesound.org`) | Filter **`CC0`** | Real-world pneumatic hisses, drill whirs, ratchet clicks, steam horns, electric arcs |
| **OpenGameArt.org** (`opengameart.org`) | Filter **`CC0`** | 16-bit SNES/Genesis chiptune & synthwave loops |
| **FreePD.com** (`freepd.com`) | **100% CC0** | Quirky upbeat instrumental grooves |
| **BeepBox / JummBox / FamiStudio / ChipTone** | **Original Export** | Custom chiptune compositions and retro one-shot SFX |

Convert any downloaded audio to clean `48kHz` stereo WAV locally before wiring into `index.html`:
```powershell
ffmpeg -y -i "raw-sfx.ogg" -ar 48000 -ac 2 -c:a pcm_s16le "assets/audio/sfx-custom.wav"
```
