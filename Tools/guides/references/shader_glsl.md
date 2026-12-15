# GLSL Fragment Shaders for Video & Three.js (Lazy Reference)

> Adapted from `iart-ai/webgl-animation-skills@shader-glsl` for Mini Studio.
> Full noise, fbm, SDF, and cosine-palette snippets: `cookbooks/glsl-cookbook.md`.
> Use in Three.js (`pov-painted-3d`, `papercraft`, `bedah-klasik`, `cartoon-premium-kit`, `robmotion`) and WebGL/HyperFrames backgrounds (`motion-graphics`).

---

## 1. Deterministic Time Contract (Critical for Video)

Never use `THREE.Clock().getElapsedTime()`, `performance.now()`, or `requestAnimationFrame` for `u_time` during video capture. Drive uniforms strictly from the render frame:

```js
const uniforms = {
  u_time:       { value: 0 },
  u_resolution: { value: new THREE.Vector2(width, height) },
  u_progress:   { value: 0 }, // 0..1 transition driver
};

// Called by HyperFrames / Playwright / Remotion / CDP per frame:
function renderFrame(frameIndex, fps) {
  uniforms.u_time.value = frameIndex / fps;
  renderer.render(scene, camera);
}
```

For **seamless loops** of duration `D`, feed cyclic phase into periodic functions (`sin(2.0 * PI * u_time / D)` or sample 2D noise on a circle `vec2(cos(a), sin(a)) * radius`).

---

## 2. Fragment Skeleton & Core Building Blocks

```glsl
precision highp float;
uniform float u_time;
uniform vec2  u_resolution;

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;        // 0..1
  vec2 p  = uv * 2.0 - 1.0;                            // -1..1 centered
  p.x *= u_resolution.x / u_resolution.y;              // aspect-correct
  // Inigo Quilez cosine palette: a + b * cos(6.28318 * (c * t + d))
  vec3 col = 0.5 + 0.5 * cos(u_time + p.xyx + vec3(0.0, 2.0, 4.0));
  gl_FragColor = vec4(col, 1.0);
}
```

- **Crisp SDF anti-aliasing:** `float px = fwidth(d); float mask = smoothstep(px, -px, d);`
- **Deterministic hash / value noise / fbm:** Pure math on coordinates — zero texture fetches, identical across every render pass. See `cookbooks/glsl-cookbook.md`.
- **Domain warping (clouds, smoke, marble, aurora):**
  ```glsl
  vec2 q = vec2(fbm(p), fbm(p + vec2(5.2, 1.3)));
  float n = fbm(p + 4.0 * q + u_time * 0.12);
  ```

---

## 3. Video Transitions & Stylization Shaders

- **Organic dissolve wipe:** Threshold `noise(uv * 18.0)` against `u_progress` with `smoothstep(u_progress - 0.05, u_progress, n)`.
- **Displacement wipe:** Offset UVs along `dispTex.r * u_progress * 0.25` before mixing `tex0` and `tex1`.
- **Subtle film grain (deterministic):** `float grain = (hash(uv * u_resolution + floor(u_time * 24.0)) - 0.5) * 0.04;`
- **Chromatic aberration / glitch:** Offset `.r` and `.b` UV channels by `0.004 * u_glitch` (keep strobe/glitch `<= 3` flashes/sec).

---

## 4. Studio Guardrails

- Keep `renderer.setPixelRatio(1)` at exact target render size (`1080x1920` or `1920x1080`) so `gl_FragCoord` matches `u_resolution` 1:1.
- Respect the chosen `SKILL/<package>/` art direction (e.g., matte cardstock in `papercraft`, ink outlines in `bedah-klasik`, painted brush look in `pov-painted-3d` — never add glossy neon shaders where they clash with package style).
- Always call `material.dispose()` and `geometry.dispose()` when swapping scenes in multi-scene captures.
