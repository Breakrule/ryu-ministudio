# Three.js Motion, Lighting & Disposal for Video (Lazy Reference)

> Adapted from `cloudai-x/threejs-skills` (`threejs-animation`, `threejs-fundamentals`) and `iart-ai/webgl-animation-skills@threejs-animation` for Mini Studio.
> Deep cookbooks: `cookbooks/threejs-r3f-and-perf.md`, `cookbooks/threejs-resource-disposal.md`.
> Applies to: `pov-painted-3d`, `papercraft`, `bedah-klasik`, `cartoon-premium-kit`, `ricks-style`, `robmotion`, `artemnovitckii-style-pack` (`breakdown`, `map-route`, `low-poly`, `minecraft`, `zach-d-films`, `ps2`, `sims`, `roblox`).

---

## 1. Package-First & Deterministic Frame Contract

1. **Never override package rigs or lighting tiers:** `pov-painted-3d` (`CastRegistry`, 9 moods, collision gate), `papercraft` (cardstock hinge spring), `bedah-klasik` (warm grey ink room), `cartoon-premium-kit` (Lite/Full sun tiers), and `robmotion` (R3F blocky rig) always take precedence.
2. **Deterministic time (`t = frame / fps`) only:**
   - Never accumulate `mesh.rotation.y += clock.getDelta() * speed` or call `Math.random()`.
   - Compute exact transforms as pure functions of `t` (`mesh.rotation.y = baseRot + t * speed`), use a seeded PRNG (e.g. Mulberry32) for procedural scatter/particles, and seek GLTF animations via **`mixer.setTime(t)`** (not incremental `mixer.update(dt)`).
   - For camera paths, sample **`curve.getPointAt(ease(u))`** on a `THREE.CatmullRomCurve3` instead of frame-dependent `lerp(dt)` damping.

---

## 2. GLTF Clips, Instancing & Camera Grammar

- **GLTF AnimationMixer (deterministic seek):**
  ```js
  const mixer = new THREE.AnimationMixer(gltf.scene);
  const idle = mixer.clipAction(gltf.animations[0]).play();
  // On each captured frame:
  function renderAt(t) {
    mixer.setTime(t);
    renderer.render(scene, camera);
  }
  ```
- **InstancedMesh (forests, crowds, rain, snow, voxels):**
  - Batch thousands of identical meshes into 1 draw call (`new THREE.InstancedMesh(geo, mat, count)`).
  - Precompute seeded per-instance seeds once; inside `renderAt(t)` update `dummy` from `(seed, t)`, call `inst.setMatrixAt(i, dummy.matrix)`, and set `inst.instanceMatrix.needsUpdate = true`.
- **Camera & Depth Hygiene:**
  - Keep `near` as large as safe (`0.1`–`0.5`, never `0.001`) and `far` tight (`200`–`500`) to prevent z-fighting on distant surfaces.
  - Offset overlapping coplanar decals/planes by `>= 0.01` world units.
  - Set `renderer.outputColorSpace = THREE.SRGBColorSpace` and intentional tone mapping (`ACESFilmicToneMapping` for cinematic/3D, `NoToneMapping` for flat/toon/papercraft kits).

---

## 3. Memory & Multi-Scene Cleanup (Prevents Chrome Headless Crashes)

Long renders (`1–10 min` or chaptered scenes) leak WebGL GPU memory unless old scenes are torn down cleanly (`cookbooks/threejs-resource-disposal.md`):
- Dispose every `geometry.dispose()`, `material.dispose()`, and every texture map (`map`, `normalMap`, `roughnessMap`, `emissiveMap`, `envMap`) when switching scenes.
- Cap shadow map sizes (`1024` or `2048`) and enable `castShadow` / `receiveShadow` only on hero objects.
- In Remotion / R3F (`robmotion`, `cartoon-premium-kit`), drive all motion from `useCurrentFrame() / fps` (never `useFrame` clock accumulation).
