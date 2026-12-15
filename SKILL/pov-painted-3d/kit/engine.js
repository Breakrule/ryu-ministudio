// Deterministic Three.js WebGL2 Renderer + Custom POV PostFX Pipeline
// Features: Multisampled RT, Barrel Lens Distortion, Vignette, Painterly Micro-Grain,
// Mood Grade (Exposure/Saturation/Tint), Sunlight Flash, Blackout Boom & Choice-Card Blur.
import * as THREE from "three";
import { createInkKit } from "./paintedMat.js";
import { createColliderWorld } from "./collision.js";

const POST_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const POST_FRAG = `
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform float uTime;
  uniform float uBarrel;
  uniform float uChromatic;
  uniform float uVignette;
  uniform float uGrain;
  uniform float uExposure;
  uniform float uSaturation;
  uniform float uContrast;
  uniform vec3 uTint;
  uniform float uFlash;
  uniform float uBlackout;
  uniform float uBlur;
  varying vec2 vUv;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  vec2 barrelUv(vec2 uv, float k) {
    vec2 c = uv * 2.0 - 1.0;
    float r2 = dot(c, c);
    // Mild pincushion-compensated barrel warp curving outer architectural lines cleanly
    vec2 w = c * (1.0 + k * r2) / (1.0 + k * 0.62);
    return w * 0.5 + 0.5;
  }

  vec3 linearToSRGB(vec3 c) {
    vec3 lo = c * 12.92;
    vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
    return mix(lo, hi, step(vec3(0.0031308), c));
  }

  vec3 sampleColor(vec2 uv) {
    vec2 dir = (uv - 0.5) * uChromatic;
    float r = texture2D(uTex, clamp(uv + dir, 0.001, 0.999)).r;
    float g = texture2D(uTex, clamp(uv, 0.001, 0.999)).g;
    float b = texture2D(uTex, clamp(uv - dir, 0.001, 0.999)).b;
    return vec3(r, g, b);
  }

  vec3 sampleBlurred(vec2 uv, float radius) {
    vec3 result = sampleColor(uv);
    if (radius > 0.0005) {
      vec2 px = radius / uRes;
      vec3 acc = vec3(0.0);
      float wsum = 0.0;
      for (int y = -2; y <= 2; y++) {
        for (int x = -2; x <= 2; x++) {
          float w = exp(-0.32 * float(x * x + y * y));
          vec2 o = vec2(float(x), float(y)) * px * 1.8;
          acc += texture2D(uTex, clamp(uv + o, 0.001, 0.999)).rgb * w;
          wsum += w;
        }
      }
      result = acc / wsum;
    }
    return result;
  }

  void main() {
    vec2 uv = barrelUv(vUv, uBarrel);
    vec3 col = sampleBlurred(uv, uBlur);

    // Linear exposure + gentle highlight roll-off, then proper Linear -> sRGB encoding
    col *= uExposure;
    col = col / (1.0 + col * 0.14);
    col = linearToSRGB(clamp(col, 0.0, 1.0));

    // Display-space saturation, mood tint & contrast
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    col = mix(vec3(luma), col, uSaturation);
    col *= uTint;
    col = (col - 0.5) * uContrast + 0.5;
    col = max(col, 0.0);

    // Optical vignette
    vec2 vc = vUv * 2.0 - 1.0;
    float vr = dot(vc * vec2(0.86, 1.0), vc * vec2(0.86, 1.0));
    float vig = 1.0 - smoothstep(0.38, 1.75, vr) * uVignette;
    col *= vig;

    // Subtle deterministic painterly micro-grain
    float frameSeed = floor(uTime * 30.0) * 0.73;
    float gNoise = hash12(floor(vUv * uRes * 0.5) + frameSeed) - 0.5;
    col += gNoise * uGrain;

    // Blinding sunlight whiteout flash & blackout boom
    col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 1.0));
    col = mix(col, vec3(0.015, 0.018, 0.028), clamp(uBlackout, 0.0, 1.0));

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export function createEngine(opts = {}) {
  const params = new URLSearchParams(window.location.search);
  const W = Number(params.get("w")) || opts.width || 1080;
  const H = Number(params.get("h")) || opts.height || 1920;
  const isRenderMode = params.get("render") === "1";

  const stage = opts.stage || document.getElementById("stage");
  stage.style.width = `${W}px`;
  stage.style.height = `${H}px`;

  let canvas = stage.querySelector("canvas#gl");
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = "gl";
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;";
    stage.prepend(canvas);
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // Handled cleanly inside PostFX shader
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x141a2e);

  const camera = new THREE.PerspectiveCamera(74, W / H, 0.04, 140);
  camera.rotation.order = "YXZ";
  scene.add(camera);

  // Multisampled linear HalfFloat WebGL2 render target (prevents dark-indigo banding!)
  const maxSamples = renderer.capabilities.isWebGL2 ? Math.min(4, renderer.capabilities.maxSamples || 4) : 0;
  const rt = new THREE.WebGLRenderTarget(W, H, {
    samples: maxSamples,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.HalfFloatType,
    colorSpace: THREE.LinearSRGBColorSpace,
  });

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const postUniforms = {
    uTex: { value: rt.texture },
    uRes: { value: new THREE.Vector2(W, H) },
    uTime: { value: 0 },
    uBarrel: { value: opts.barrel ?? 0.105 },
    uChromatic: { value: 0.0014 },
    uVignette: { value: 0.18 },
    uGrain: { value: 0.022 },
    uExposure: { value: 1.05 },
    uSaturation: { value: 1.02 },
    uContrast: { value: 1.04 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uFlash: { value: 0.0 },
    uBlackout: { value: 0.0 },
    uBlur: { value: 0.0 },
  };
  const postMat = new THREE.ShaderMaterial({
    uniforms: postUniforms,
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));

  const ink = createInkKit({ width: W, height: H, defaultLineW: Math.max(2.0, (W / 1080) * 2.8) });
  const colliders = createColliderWorld();

  function setPost(patch = {}) {
    if (patch.barrel !== undefined) postUniforms.uBarrel.value = patch.barrel;
    if (patch.chromatic !== undefined) postUniforms.uChromatic.value = patch.chromatic;
    if (patch.vignette !== undefined) postUniforms.uVignette.value = patch.vignette;
    if (patch.grain !== undefined) postUniforms.uGrain.value = patch.grain;
    if (patch.exposure !== undefined) postUniforms.uExposure.value = patch.exposure;
    if (patch.saturation !== undefined) postUniforms.uSaturation.value = patch.saturation;
    if (patch.contrast !== undefined) postUniforms.uContrast.value = patch.contrast;
    if (patch.tint !== undefined) postUniforms.uTint.value.set(patch.tint);
    if (patch.flash !== undefined) postUniforms.uFlash.value = patch.flash;
    if (patch.blackout !== undefined) postUniforms.uBlackout.value = patch.blackout;
    if (patch.blur !== undefined) postUniforms.uBlur.value = patch.blur;
  }

  function renderFrame(t) {
    postUniforms.uTime.value = t;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(postScene, postCam);
  }

  /**
   * Registers deterministic window.renderAt(t) + interactive preview scrubber when opened in browser.
   */
  function mountEpisode({ duration, update }) {
    window.DURATION = duration;
    window.renderAt = (t) => {
      const clamped = Math.max(0, Math.min(duration, t));
      update(clamped);
      renderFrame(clamped);
    };
    window.__povAuditCollisions = (minOverlapCm = 2.0) => colliders.audit(camera, minOverlapCm);
    window.ready = Promise.resolve(true);

    if (!isRenderMode) {
      // Scale stage nicely to fit desktop/mobile viewport and show accessible scrub bar
      const fit = () => {
        const scale = Math.min((window.innerWidth - 28) / W, (window.innerHeight - 96) / H, 1);
        stage.style.transformOrigin = "top center";
        stage.style.transform = `scale(${scale})`;
      };
      fit();
      window.addEventListener("resize", fit);

      if (!document.getElementById("pov-preview-style")) {
        const st = document.createElement("style");
        st.id = "pov-preview-style";
        st.textContent = `
          #pvBar {
            position:fixed; left:50%; bottom:14px; transform:translateX(-50%);
            display:flex; align-items:center; gap:10px; max-width:calc(100vw - 24px);
            background:rgba(12,15,24,0.94); color:#eef2ff; padding:6px 12px;
            border-radius:14px; border:1px solid #2b344d;
            font:600 13px/1 system-ui,sans-serif; z-index:9999;
            box-shadow:0 8px 28px rgba(0,0,0,0.45);
          }
          #pvPlay {
            background:#1c8c3f; color:#ffffff; border:0; border-radius:10px;
            min-height:44px; min-width:74px; padding:0 14px; font-weight:800; cursor:pointer;
          }
          #pvPlay:hover { background:#23a34b; }
          #pvRange {
            width:min(280px, 48vw); height:44px; accent-color:#5ecbff;
            touch-action:none; cursor:pointer;
          }
          #pvPlay:focus-visible, #pvRange:focus-visible {
            outline:2px solid #7ce8ff; outline-offset:2px;
          }
          #pvTime { min-width:96px; font-variant-numeric:tabular-nums; text-align:right; }
          @media (prefers-reduced-motion: reduce) {
            #pvPlay { transition: none; }
          }
        `;
        document.head.appendChild(st);
      }

      const bar = document.createElement("div");
      bar.id = "pvBar";
      bar.setAttribute("role", "toolbar");
      bar.setAttribute("aria-label", "Episode preview controls");
      bar.innerHTML =
        `<button id="pvPlay" type="button" aria-label="Play or pause timeline" aria-pressed="false">Play</button>` +
        `<input id="pvRange" type="range" aria-label="Scrub episode timeline" min="0" max="${duration}" step="0.0333" value="0">` +
        `<span id="pvTime" aria-live="off">0.00 / ${duration.toFixed(1)}s</span>`;
      document.body.appendChild(bar);

      const range = bar.querySelector("#pvRange");
      const btn = bar.querySelector("#pvPlay");
      const lbl = bar.querySelector("#pvTime");
      let cur = Number(params.get("t")) || 0;
      let playing = false;
      let lastMs = performance.now();

      const syncPlayUi = () => {
        btn.textContent = playing ? "Pause" : "Play";
        btn.setAttribute("aria-pressed", playing ? "true" : "false");
      };

      const draw = (t) => {
        cur = Math.max(0, Math.min(duration, t));
        range.value = cur;
        lbl.textContent = `${cur.toFixed(2)} / ${duration.toFixed(1)}s`;
        window.renderAt(cur);
      };
      range.addEventListener("input", () => {
        playing = false;
        syncPlayUi();
        draw(Number(range.value));
      });
      btn.addEventListener("click", () => {
        playing = !playing;
        syncPlayUi();
        lastMs = performance.now();
      });
      window.addEventListener("keydown", (ev) => {
        if (ev.code === "Space" && document.activeElement !== range) {
          ev.preventDefault();
          playing = !playing;
          syncPlayUi();
          lastMs = performance.now();
        } else if (ev.code === "ArrowRight") {
          ev.preventDefault();
          playing = false;
          syncPlayUi();
          draw(cur + 1 / 30);
        } else if (ev.code === "ArrowLeft") {
          ev.preventDefault();
          playing = false;
          syncPlayUi();
          draw(cur - 1 / 30);
        }
      });
      const tick = (now) => {
        if (playing) {
          const dt = (now - lastMs) / 1000;
          lastMs = now;
          draw((cur + dt) % duration);
        }
        requestAnimationFrame(tick);
      };
      draw(cur);
      requestAnimationFrame(tick);
    } else {
      window.renderAt(0);
    }
  }

  return {
    THREE,
    W,
    H,
    renderer,
    scene,
    camera,
    ink,
    colliders,
    postUniforms,
    setPost,
    renderFrame,
    mountEpisode,
  };
}
