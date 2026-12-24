# Original Pixel-CAD Schematic HUD Guide (`HUD-THEMES.md`)

Reference for `render-kit/engine/hud-renderer.js` (`v2` original `engineering-pixel` identity).

---

## 1. Signature Layout Anatomy (Zero Reference Overlap)

`engineering-pixel` replaces top-clustered social HUD banners with an **asymmetric Pixel-CAD technical editorial layout**:

1. **Top-Left Minimal Time-Scale Stamp (`drawTopCorners`, `x=18, y=40`):**
   - Chamfered dark-glass badge with a beat-synced (`120 BPM`) glowing status square + concise time ratio (`LIVE 1:1`, `DECEL...`, `TIME 1/1024`, `TIME 1/256`, `SCALE 4X`).
2. **Top-Right Open-Bracket Dual Telemetry (`drawTopCorners`, `x=216..342, y=40`):**
   - Corner-bracketed `[ ]` transparent dark-glass stack showing **two live engineering values** that adapt contextually per chapter (e.g., `DRIVE 15360 RPM` / `OUTPUT 3840 RPM` -> `ROTOR 15 RPM` / `SOURCE 18V DC` -> `SUN 60 RPM` / `RATIO 4:1 GEAR` -> `CHUCK 60 RPM` / `CLUTCH 42 NM CAP`).
3. **Lower-Third Editorial Blueprint Card (`drawLowerEditorialCard`, `x=18..342, y=492..554`):**
   - Chamfered obsidian glass card anchored cleanly in the lower-third safe zone, leaving `y=78..474` completely open for cinematic 3D framing.
   - Left vertical neon accent rail colored per active subsystem (`#FF5A47` motor, `#FFB82E` planetary gears, `#56E1FF` clutch, `#39E58C` full sync).
   - Monospaced chapter index (`01 / 04`) + right spec tag (`4:1 REDUCTION`), declarative engineering headline (`PLANETARY GEARSTAGE`), technical insight sub-line, and integrated segmented chapter progress track along the bottom edge.
4. **Dark-Glass 3D-Projected CAD Callouts (`drawWorldCallout`):**
   - Projects live `THREE.Vector3` anchors into `360×640` space with a glowing 7×7 CAD crosshair reticle, stepped 1-vpx orthogonal leader line, and chamfered obsidian tag with colored dot (`SUN PINION`, `PLANET 3X`, `COIL PRELOAD`, `BALL BEARING`).

---

## 2. The 7 Original CAD Skins (`hudTheme`)

Switch in `episode.config.js` or via the HyperFrames Studio variable selector:

| Theme Key | Accent / Secondary | Card Surface | Ideal Domain |
|---|---|---|---|
| `amberLab` *(default)* | `#FFB82E` / `#56E1FF` | Obsidian `#0A0E1E` | Power tools, workshops, industrial robotics |
| `blueprintCad` | `#4DD6FF` / `#FFD452` | Drafting Navy `#08112A` | Aerospace, jet engines, mechanical engineering |
| `crimsonForge` | `#FF4E4E` / `#FFC64B` | Gunmetal `#120E18` | Automotive, racing drivetrains, hydraulics |
| `emeraldCircuit` | `#39E58C` / `#FFD452` | Deep Slate `#09161A` | Game controllers, chips, PCBs, consumer electronics |
| `cobaltClean` | `#5496FF` / `#6EF2C8` | Clean Indigo `#0B1226` | Medical devices, optical lenses, appliances |
| `monochromeInk` | `#F5F7FA` / `#FF6B35` | Charcoal `#0C0E14` | Horology, editorial documentaries, architecture |
| `minimal` | — | **None** | Pure wordless 3D mechanical cutaways |
