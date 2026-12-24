# Three.js 4-Pass Shaders & Mechanical Primitives API (`THREE-SHADERS.md`)

Developer reference for `render-kit/engine/pixel-toon-pipeline.js` (`v2`) and `render-kit/engine/mechanical-primitives.js` (`v2`).

---

## 1. `PixelToonComposer` (4-Pass Directed Render Pipeline)

```js
const composer = new PixelToonComposer(glCanvas, {
  virtualW: 360,
  virtualH: 640,
  outputW: 1080,
  outputH: 1920,
  outlineColor: "#0B0E1E",
  depthThreshold: 0.20,   // outer silhouette sensitivity
  normalThreshold: 0.44,  // inner mechanical crease sensitivity
  aoStrength: 0.72,       // 8-tap screen-space depth-crevice AO
  bevelHighlight: 0.28,   // 1-vpx upward bevel corner catch
  bloomThreshold: 1.02,   // HDR threshold for smooth additive bloom
  bloomStrength: 0.85,
  bgCenter: "#243263",    // studio cyclorama spotlight center
  bgMid: "#131936",
  bgEdge: "#080B1A",
  gridStrength: 0.12,     // faint 24-vpx CAD drafting cross-grid
});

composer.render(scene, camera, {
  bloomStrength: 0.85,
  flashWhite: 0.0,
  gridStrength: 0.12,
  shadowFocus: new THREE.Vector3(0, -0.8, 0.6),
  time: t,
});
```

- **Pass 0 (`shadowTarget`):** `1024×1024` orthographic depth pass from `SHARED_LIGHTING.uLightDir` looking at `shadowFocus` (skips translucent X-ray shells & particles).
- **Pass 1 (`normalTarget`):** `360×640` view-space normal buffer for solid meshes.
- **Pass 2 (`colorTarget`):** `360×640` `HalfFloatType` color + `DepthTexture` cleared to `alpha = 0` so Pass 3 composites cleanly over the Bayer studio cyclorama.
- **Pass 3 (`postMat`):** Full `1080×1920` composite adding Bayer cyclorama + CAD grid, 8-tap Bayer-dithered SSAO, selective silhouette/tinted-crease/bevel-highlight edges, and smooth HDR additive bloom.

---

## 2. `createBayerToonMaterial(opts)`

4-stop hue-shifted Bayer cel material with hardware 4-tap PCF shadow sampling, dual-temperature fill + rim kicker, metallic reflection banding, procedural surface textures, glowing clip-plane cut rim, and atmospheric fog.

```js
const mat = createBayerToonMaterial({
  color: "#CCD8EB",
  shadowColor: "#667A9E",       // hue-shifted mid-shadow
  deepShadowColor: "#283352",   // rich indigo core shadow
  highlightColor: "#FFFFFF",
  rimColor: "#9AE8FF",
  rimStrength: 0.58,
  fillStrength: 0.22,
  metallic: 0.78,               // 0..1 crisp horizon metal sheen band
  specularStrength: 0.72,
  specularPower: 28.0,
  surfacePattern: 1,            // 0=smooth, 1=brushed steel, 2=rubber knurl, 3=copper wire, 4=wood grain
  patternScale: 16.0,
  patternContrast: 0.12,
  ditherSpread: 0.22,
  receiveShadow: true,          // set false on deep interior focal coils if needed
  castShadow: true,
  emissive: "#6EEBFF",
  emissiveIntensity: 0.0,       // > 1.02 triggers smooth post-pixelation bloom
  map: decalTexture,
  clipEnabled: false,
  clipNormal: [0, 0, 1],
  clipOffset: 99.0,
  clipEdgeColor: "#7CEBFF",     // luminous scanner cut edge along active clip plane!
  dissolve: 1.0,
});
```

---

## 3. `createFresnelXRayMaterial(opts)`

Translucent holographic Fresnel shell (`coreAlpha: 0.07`, `rimPower: 2.85`, `rimIntensity: 1.08`) with horizontal scanline sheen and glowing cyan clip-plane boundary (`clipDist > -0.10`). Automatically sets `castShadow = false` and `excludeFromNormalOutline = true`.

---

## 4. Mechanical Primitives (`mechanical-primitives.js`)

- `createGearGeometry(teeth, pitchRadius, thickness, { boreRadius, spokes, bevel })` — 2-segment beveled involute-style 3D spur gear.
- `createRingGearGeometry(teeth, innerPitchR, outerR, thickness, { arcRatio, startAngle })` — cutaway internal-toothed planetary ring gear.
- `createCoilSpringGeometry(turns, coilRadius, wireRadius, length, segs)` — helical steel compression spring.
- `createArcSegmentGeometry(innerR, outerR, startAngle, endAngle, depth)` — beveled stator magnet arcs & clutch plates.
- `createBallBearingGroup(innerR, outerR, width, ballCount, raceMat, ballMat)` — cutaway bearing race exposing orbiting chrome steel balls (`ballsGroup.rotation.z = shaftAngle * 0.5`).
- `createChamferedProfileGeometry(points2D, depth, bevel)` — sculpted beveled 3D ergonomic handles, battery packs, and mechanical brackets.
- `solveSliderCrank(thetaRad, crankRadius, rodLength)` — exact slider-crank piston kinematics.

### Planetary Gearbox Kinematic Law
For stationary outer ring ($Z_r$), sun ($Z_s$), and planet ($Z_p$) with $Z_r = Z_s + 2 Z_p$:
- Carrier angle: $\theta_c = \theta_s \cdot \frac{Z_s}{Z_s + Z_r}$
- Planet self-rotation relative to carrier: $\theta_{p,\text{rel}} = -\theta_c \cdot \frac{Z_r}{Z_p}$
- Always compute $\theta_s(t) = \int_0^t \omega(u)\,du$ analytically (never `t * omega(t)`).
