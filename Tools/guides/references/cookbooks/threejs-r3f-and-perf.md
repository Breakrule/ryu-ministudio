# R3F, Animation, and Performance Reference

Detailed Three.js / React Three Fiber motion patterns, instancing, disposal, and post-processing.

## AnimationMixer: full lifecycle

```js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

let mixer;
const actions = {};
let current;

new GLTFLoader().load('character.glb', (gltf) => {
  scene.add(gltf.scene);
  mixer = new THREE.AnimationMixer(gltf.scene);
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip);
    actions[clip.name] = action;
  }
  current = actions['Idle'];
  current.play();
});

function play(name, dur = 0.4) {
  const next = actions[name];
  if (!next || next === current) return;
  next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
  current.crossFadeTo(next, dur, false);   // warp=false → linear weight blend
  current = next;
}

// One-shot (non-looping) action, e.g. a jump that returns to idle:
function playOnce(name, returnTo = 'Idle') {
  const a = actions[name];
  a.setLoop(THREE.LoopOnce, 1);
  a.clampWhenFinished = true;
  a.reset().play();
  const onFinish = (e) => {
    if (e.action === a) { mixer.removeEventListener('finished', onFinish); play(returnTo); }
  };
  mixer.addEventListener('finished', onFinish);
}

// DETERMINISTIC VIDEO CAPTURE CONTRACT (Mini Studio):
// NEVER use THREE.Clock().getDelta() or clock.getElapsedTime() in offline renders.
// Always compute t = frame / fps and drive mixer deterministically:
function renderAtTime(t) {
  if (mixer) mixer.setTime(t);              // deterministic seekable playback
  renderer.render(scene, camera);
}
```
Common bug: using `clock.getDelta()` / `requestAnimationFrame` in headless frame capture makes frames drift or stutter across parallel workers. Always pass exact `t = frame / fps` to `mixer.setTime(t)`.

Partial-body blending: set `action.setEffectiveWeight(w)` and play multiple actions simultaneously; use `THREE.AnimationUtils.subclip` to extract a frame range.

## Deterministic R3F Frame Patterns (Remotion / Offline Capture)

```jsx
// In Remotion / offline R3F video capture, drive EVERYTHING from useCurrentFrame() / fps.
// Never accumulate `delta` or read `state.pointer` / `window.scrollY` / `Math.random()`.
const frame = useCurrentFrame();
const { fps } = useVideoConfig();
const t = frame / fps;

useFrame(() => {
  ref.current.rotation.y = t * 0.5;         // pure function of t
  ref.current.position.x = Math.sin(t * 2) * 0.4;
});
```
For camera paths, sample `CatmullRomCurve3.getPointAt(ease(t / duration))` directly from `t` instead of `ScrollControls` or `window.scrollY`.

## InstancedMesh: per-frame animation with color

```js
const count = 4000;
const inst = new THREE.InstancedMesh(
  new THREE.SphereGeometry(0.05, 8, 8),
  new THREE.MeshStandardMaterial(),
  count
);
inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);  // hint: updated each frame
scene.add(inst);

const dummy = new THREE.Object3D();
const color = new THREE.Color();
// Deterministic seeded PRNG (NEVER Math.random() in offline video renders)
import { mulberry32 } from '../../../Tools/director/three_polish_kit.js';
const rng = mulberry32(42);
const seeds = Array.from({ length: count }, () => rng() * 10);

function updateInstancesAtTime(t) {
  for (let i = 0; i < count; i++) {
    const a = i * 0.01 + t;
    dummy.position.set(Math.cos(a) * 3, Math.sin(seeds[i] + t) * 2, Math.sin(a) * 3);
    dummy.rotation.set(t, t * 0.5, 0);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    color.setHSL((i / count + t * 0.05) % 1, 0.6, 0.5);
    inst.setColorAt(i, color);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
}
```
For static instances, set matrices once and never touch `needsUpdate` again. Call `inst.computeBoundingSphere()` after setting matrices so frustum culling works.

## Fixed Pixel Ratio for Offline Capture

```js
renderer.setPixelRatio(1);  // lock pixel ratio (1 or 2) deterministically; NEVER use adaptive PerformanceMonitor in video renders
```

## Dispose on unmount (vanilla)

R3F disposes automatically. For vanilla Three, clean up to avoid GPU leaks:
```js
function disposeScene(obj) {
  obj.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        for (const key in m) {                       // dispose any texture properties
          const v = m[key];
          if (v && v.isTexture) v.dispose();
        }
        m.dispose();
      }
    }
  });
}
function teardown() {
  renderer.setAnimationLoop(null);
  disposeScene(scene);
  renderer.dispose();
  renderer.forceContextLoss?.();
  renderer.domElement.remove();
}
```

## Post-processing: bloom and depth of field

### Vanilla (EffectComposer)
```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  0.8,   // strength
  0.4,   // radius
  0.85   // threshold (only pixels brighter than this bloom)
);
composer.addPass(bloom);
composer.addPass(new BokehPass(scene, camera, { focus: 5.0, aperture: 0.0002, maxblur: 0.01 }));

renderer.setAnimationLoop(() => composer.render());   // render composer, not renderer
addEventListener('resize', () => composer.setSize(innerWidth, innerHeight));
```
For bloom to show, give emissive materials `emissiveIntensity > 1` or use HDR colors; only values above `threshold` bloom. Composer adds passes — keep DPR capped, post-processing is fill-rate heavy.

### R3F (@react-three/postprocessing)
```jsx
import { EffectComposer, Bloom, DepthOfField } from '@react-three/postprocessing';
<Canvas dpr={[1, 2]}>
  {/* scene */}
  <EffectComposer>
    <Bloom intensity={0.8} luminanceThreshold={0.85} mipmapBlur />
    <DepthOfField focusDistance={0.02} focalLength={0.05} bokehScale={3} />
  </EffectComposer>
</Canvas>
```
`mipmapBlur` on Bloom is faster and softer than the legacy blur. DepthOfField is expensive on mobile — gate it behind a capability check or disable below a DPR/fps threshold.
