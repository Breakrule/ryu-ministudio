/**
 * Engineering Pixel — Advanced 4-Pass Three.js Pixel-Toon 3D Cutaway Pipeline (v2)
 *
 * High-craft directed stylized 3D rendering stack:
 *   Pass 0: 1024x1024 orthographic hardware shadow depth map (opaque meshes only)
 *           for crisp cast shadows across gears, coils, and grounded benches.
 *   Pass 1: 360x640 view-space normal buffer (opaque meshes) for selective
 *           depth-silhouette outlines, tinted inner creases, and 1-vpx bevel highlights.
 *   Pass 2: 360x640 HalfFloat color + DepthTexture with custom GLSL 4-stop hue-shifted
 *           4x4 Ordered Bayer Toon Shading, dual-temperature studio lights (warm key +
 *           cool sky fill + dramatic rim kicker), procedural micro-surface textures
 *           (brushed metal, copper windings, diamond knurling, wood grain), cast shadow
 *           sampling, translucent Fresnel X-ray shells, and animated clip-plane wipes.
 *   Pass 3: Full 1080x1920 post-process:
 *           - 4x4 Bayer-dithered studio cyclorama spotlight backdrop + subtle CAD grid
 *           - 8-tap screen-space depth-crevice AO (darkens gear roots & internal cavities)
 *           - Depth-weighted outer dark-ink silhouettes + tinted inner creases + bevel rim catch
 *           - Atmospheric perspective tint + smooth post-pixelation additive HDR bloom
 *
 * 100% deterministic: zero Math.random(), zero Date.now(), zero external fetches.
 */

import * as THREE from "./three.module.min.js";
import { drawPixelText } from "./pixel-font.js";

export const VIRTUAL_W = 360;
export const VIRTUAL_H = 640;

// Shared shadow & studio light uniforms updated automatically by PixelToonComposer.render()
const _defaultDepthTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
_defaultDepthTex.needsUpdate = true;

export const SHARED_LIGHTING = {
  uLightDir: { value: new THREE.Vector3(0.56, 0.78, 0.42).normalize() },
  uFillDir: { value: new THREE.Vector3(-0.68, 0.22, 0.55).normalize() },
  uRimDir: { value: new THREE.Vector3(-0.35, 0.58, -0.74).normalize() },
  uShadowMap: { value: _defaultDepthTex },
  uShadowMatrix: { value: new THREE.Matrix4() },
  uShadowEnabled: { value: 0.0 },
  uFogColor: { value: new THREE.Color("#141B3B") },
  uFogNear: { value: 14.0 },
  uFogFar: { value: 36.0 },
};

// ─── Deterministic Math & Easing ─────────────────────────────────────────────

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const clamp01 = (v) => clamp(v, 0, 1);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeOutBack = (t) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp01(t) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
};

export function seg(t, start, dur, ease = easeInOutCubic) {
  if (dur <= 0) return t >= start ? 1 : 0;
  return ease(clamp01((t - start) / dur));
}

export function evalCameraKeyframes(t, keyframes, camera, targetOut = new THREE.Vector3()) {
  if (!keyframes || !keyframes.length) return targetOut;
  if (t <= keyframes[0].t) {
    const k = keyframes[0];
    camera.position.set(k.pos[0], k.pos[1], k.pos[2]);
    targetOut.set(k.target[0], k.target[1], k.target[2]);
    if (k.fov) {
      camera.fov = k.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(targetOut);
    return targetOut;
  }
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) {
    camera.position.set(last.pos[0], last.pos[1], last.pos[2]);
    targetOut.set(last.target[0], last.target[1], last.target[2]);
    if (last.fov) {
      camera.fov = last.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(targetOut);
    return targetOut;
  }

  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = (b.ease || easeInOutCubic)(clamp01((t - a.t) / Math.max(1e-5, b.t - a.t)));
      camera.position.set(
        lerp(a.pos[0], b.pos[0], u),
        lerp(a.pos[1], b.pos[1], u),
        lerp(a.pos[2], b.pos[2], u)
      );
      targetOut.set(
        lerp(a.target[0], b.target[0], u),
        lerp(a.target[1], b.target[1], u),
        lerp(a.target[2], b.target[2], u)
      );
      const fov = lerp(a.fov || 36, b.fov || 36, u);
      if (Math.abs(camera.fov - fov) > 0.001) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(targetOut);
      return targetOut;
    }
  }
  return targetOut;
}

// ─── Shared GLSL Bayer 4x4 Ordered Dither Helper ─────────────────────────────

const GLSL_BAYER_4X4 = /* glsl */ `
float bayer4x4(vec2 fragCoord) {
  int x = int(mod(floor(fragCoord.x), 4.0));
  int y = int(mod(floor(fragCoord.y), 4.0));
  int idx = y * 4 + x;
  if (idx == 0)  return  0.0 / 16.0;
  if (idx == 1)  return  8.0 / 16.0;
  if (idx == 2)  return  2.0 / 16.0;
  if (idx == 3)  return 10.0 / 16.0;
  if (idx == 4)  return 12.0 / 16.0;
  if (idx == 5)  return  4.0 / 16.0;
  if (idx == 6)  return 14.0 / 16.0;
  if (idx == 7)  return  6.0 / 16.0;
  if (idx == 8)  return  3.0 / 16.0;
  if (idx == 9)  return 11.0 / 16.0;
  if (idx == 10) return  1.0 / 16.0;
  if (idx == 11) return  9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return  7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}
`;

/**
 * Helper to derive rich hue-shifted deep/mid/highlight ramps (never flat muddy gray shadows!).
 */
function buildRichRamp(baseHex, opts = {}) {
  const base = new THREE.Color(baseHex || "#B8C4D8");
  const deepShadow = opts.deepShadowColor
    ? new THREE.Color(opts.deepShadowColor)
    : base.clone().multiplyScalar(0.32).lerp(new THREE.Color("#14193A"), 0.42);
  const shadow = opts.shadowColor
    ? new THREE.Color(opts.shadowColor)
    : base.clone().multiplyScalar(0.58).lerp(new THREE.Color("#1C2552"), 0.25);
  const highlight = opts.highlightColor
    ? new THREE.Color(opts.highlightColor)
    : base.clone().lerp(new THREE.Color("#FFFDF0"), 0.46);
  return { base, shadow, deepShadow, highlight };
}

// ─── Custom GLSL 4-Stop Hue-Shifted Bayer Toon Material (with Cast Shadows + Surface Detail) ─

/**
 * surfacePattern:
 *   0 = smooth painted / molded shell
 *   1 = machined brushed metal (fine axial lathe striations + metallic sheen band)
 *   2 = tactical rubber diamond knurling
 *   3 = wound copper wire coils (parallel wire ribs)
 *   4 = layered workshop timber wood grain
 */
export function createBayerToonMaterial(opts = {}) {
  const ramp = buildRichRamp(opts.color, opts);
  const rimColor = new THREE.Color(opts.rimColor || "#6BE2FF");
  const fillColor = new THREE.Color(opts.fillColor || "#4C74C9");
  const emissive = new THREE.Color(opts.emissive || "#000000");

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: ramp.base },
      uShadowColor: { value: ramp.shadow },
      uDeepShadowColor: { value: ramp.deepShadow },
      uHighlightColor: { value: ramp.highlight },
      uRimColor: { value: rimColor },
      uFillColor: { value: fillColor },
      uRimStrength: { value: opts.rimStrength ?? 0.58 },
      uFillStrength: { value: opts.fillStrength ?? 0.22 },
      uSpecularStrength: { value: opts.specularStrength ?? 0.48 },
      uSpecularPower: { value: opts.specularPower ?? 28.0 },
      uMetallic: { value: opts.metallic ?? 0.0 }, // 0..1 adds crisp secondary metallic horizon band
      uSurfacePattern: { value: opts.surfacePattern ?? 0.0 },
      uPatternScale: { value: opts.patternScale ?? 14.0 },
      uPatternContrast: { value: opts.patternContrast ?? 0.14 },
      uDitherSpread: { value: opts.ditherSpread ?? 0.22 },
      uReceiveShadow: { value: opts.receiveShadow === false ? 0.0 : 1.0 },
      uEmissive: { value: emissive },
      uEmissiveIntensity: { value: opts.emissiveIntensity ?? 0.0 },
      uMap: { value: opts.map || null },
      uHasMap: { value: opts.map ? 1.0 : 0.0 },
      // World-space cutaway clip plane
      uClipEnabled: { value: opts.clipEnabled ? 1.0 : 0.0 },
      uClipNormal: { value: new THREE.Vector3(...(opts.clipNormal || [1, 0, 0])) },
      uClipOffset: { value: opts.clipOffset ?? 999.0 },
      uClipEdgeColor: { value: new THREE.Color(opts.clipEdgeColor || "#7CEBFF") },
      // Bayer dissolve (1.0 solid -> 0.0 invisible)
      uDissolve: { value: opts.dissolve ?? 1.0 },
      // Shared global studio lighting + real hardware shadow map + depth fog
      uLightDir: SHARED_LIGHTING.uLightDir,
      uFillDir: SHARED_LIGHTING.uFillDir,
      uRimDir: SHARED_LIGHTING.uRimDir,
      uShadowMap: SHARED_LIGHTING.uShadowMap,
      uShadowMatrix: SHARED_LIGHTING.uShadowMatrix,
      uShadowEnabled: SHARED_LIGHTING.uShadowEnabled,
      uFogColor: SHARED_LIGHTING.uFogColor,
      uFogNear: SHARED_LIGHTING.uFogNear,
      uFogFar: SHARED_LIGHTING.uFogFar,
    },
    vertexShader: /* glsl */ `
      uniform mat4 uShadowMatrix;

      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      varying vec4 vShadowCoord;
      varying vec2 vUv;
      varying float vCamDist;

      void main() {
        vUv = uv;
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vec3 toCam = cameraPosition - worldPos.xyz;
        vCamDist = length(toCam);
        vViewDir = normalize(toCam);
        vShadowCoord = uShadowMatrix * worldPos;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uShadowColor;
      uniform vec3 uDeepShadowColor;
      uniform vec3 uHighlightColor;
      uniform vec3 uRimColor;
      uniform vec3 uFillColor;
      uniform float uRimStrength;
      uniform float uFillStrength;
      uniform float uSpecularStrength;
      uniform float uSpecularPower;
      uniform float uMetallic;
      uniform float uSurfacePattern;
      uniform float uPatternScale;
      uniform float uPatternContrast;
      uniform float uDitherSpread;
      uniform float uReceiveShadow;
      uniform vec3 uEmissive;
      uniform float uEmissiveIntensity;
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uClipEnabled;
      uniform vec3 uClipNormal;
      uniform float uClipOffset;
      uniform vec3 uClipEdgeColor;
      uniform float uDissolve;

      uniform vec3 uLightDir;
      uniform vec3 uFillDir;
      uniform vec3 uRimDir;
      uniform sampler2D uShadowMap;
      uniform float uShadowEnabled;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;

      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;
      varying vec4 vShadowCoord;
      varying vec2 vUv;
      varying float vCamDist;

      ${GLSL_BAYER_4X4}

      float sampleShadow4Tap(vec4 sc, float ndl) {
        if (uShadowEnabled < 0.5 || uReceiveShadow < 0.5) return 1.0;
        vec3 proj = sc.xyz / sc.w;
        if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.999) {
          return 1.0;
        }
        float bias = max(0.0022, 0.0065 * (1.0 - max(0.0, ndl)));
        float texel = 1.0 / 1024.0;
        float lit = 0.0;
        lit += (proj.z - bias <= texture2D(uShadowMap, proj.xy + vec2(-texel, -texel)).r) ? 1.0 : 0.0;
        lit += (proj.z - bias <= texture2D(uShadowMap, proj.xy + vec2( texel, -texel)).r) ? 1.0 : 0.0;
        lit += (proj.z - bias <= texture2D(uShadowMap, proj.xy + vec2(-texel,  texel)).r) ? 1.0 : 0.0;
        lit += (proj.z - bias <= texture2D(uShadowMap, proj.xy + vec2( texel,  texel)).r) ? 1.0 : 0.0;
        return lit * 0.25;
      }

      float evalSurfacePattern(vec3 lp, vec2 uv) {
        if (uSurfacePattern < 0.5) return 0.0;
        if (uSurfacePattern < 1.5) {
          // 1: Brushed machined metal striations along local axis + subtle harmonic
          float g = sin(lp.z * uPatternScale * 2.2) * 0.5 + sin((lp.x + lp.y) * uPatternScale * 1.4) * 0.5;
          return g * uPatternContrast;
        }
        if (uSurfacePattern < 2.5) {
          // 2: Diamond rubber grip knurling
          float d1 = abs(fract((lp.y + lp.z) * uPatternScale * 0.45) - 0.5);
          float d2 = abs(fract((lp.y - lp.z) * uPatternScale * 0.45) - 0.5);
          return (step(0.28, max(d1, d2)) - 0.5) * 2.0 * uPatternContrast;
        }
        if (uSurfacePattern < 3.5) {
          // 3: Parallel wound copper wire coils
          float w = sin(lp.y * uPatternScale * 3.8);
          return w * uPatternContrast * 1.35;
        }
        // 4: Organic workshop timber wood grain
        float ring = sin((lp.x * 2.8 + sin(lp.y * 1.4) * 0.6) * uPatternScale * 0.4);
        return ring * uPatternContrast * 1.25;
      }

      void main() {
        float clipDist = dot(vWorldPos, uClipNormal) - uClipOffset;
        if (uClipEnabled > 0.5 && clipDist > 0.0) {
          discard;
        }
        float b = bayer4x4(gl_FragCoord.xy);
        if (uDissolve < 0.999 && b >= uDissolve) {
          discard;
        }

        vec3 N = normalize(vNormalWorld);
        if (!gl_FrontFacing) N = -N;
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uLightDir);

        float ndl = dot(N, L);
        float shadow = sampleShadow4Tap(vShadowCoord, ndl);

        // Micro-surface procedural bump perturbation
        float micro = evalSurfacePattern(vLocalPos, vUv);

        // Hemisphere wrap + real hardware cast shadows (shadows pull shade down cleanly into deep/shadow stops!)
        float wrap = clamp(ndl * 0.52 + 0.48, 0.0, 1.0);
        float shadowPull = mix(0.28, 1.0, shadow);
        float shade = clamp(wrap * shadowPull + micro, 0.0, 1.0);

        // Optional crisp UV decal texture
        vec3 deep = uDeepShadowColor;
        vec3 shad = uShadowColor;
        vec3 base = uBaseColor;
        vec3 hi   = uHighlightColor;

        if (uHasMap > 0.5) {
          vec4 tex = texture2D(uMap, vUv);
          base = mix(base, tex.rgb, tex.a);
          shad = mix(shad, tex.rgb * 0.55, tex.a);
          deep = mix(deep, tex.rgb * 0.30, tex.a);
          hi   = mix(hi, mix(tex.rgb, vec3(1.0, 0.99, 0.93), 0.35), tex.a);
        }

        // 4-Stop Hue-Shifted Cel Ramp with 4x4 Ordered Bayer Dithered Band Transitions
        float s0 = smoothstep(0.24 - uDitherSpread * 0.7, 0.24 + uDitherSpread * 0.7, shade);
        vec3 col = (s0 > b) ? shad : deep;

        float s1 = smoothstep(0.49 - uDitherSpread, 0.49 + uDitherSpread, shade);
        if (s1 > b) col = base;

        float s2 = smoothstep(0.81 - uDitherSpread * 0.75, 0.81 + uDitherSpread * 0.75, shade);
        if (s2 > b) col = hi;

        // Cool directional studio fill light in shadow regions (prevents dead flat shadows!)
        float fillAmt = max(0.0, dot(N, normalize(uFillDir))) * (1.0 - s1 * 0.7) * uFillStrength;
        if (fillAmt > 0.06 + b * 0.14) {
          col = mix(col, mix(col, uFillColor, 0.55), 0.42);
        }

        // Crisp double-banded metallic reflection (for machined steel / brass / copper!)
        if (uMetallic > 0.05) {
          vec3 R = reflect(-V, N);
          float horizonBand = smoothstep(0.18, 0.52, abs(R.y + 0.18)) * (1.0 - smoothstep(0.55, 0.85, abs(R.y + 0.18)));
          float metalGlint = horizonBand * uMetallic * (0.45 + 0.55 * shadow);
          if (metalGlint > 0.28 + b * 0.34) {
            col = mix(col, hi, 0.65);
          }
        }

        // Primary crisp Blinn-Phong specular highlight (masked by real shadow!)
        vec3 H = normalize(L + V);
        float spec = pow(max(0.0, dot(N, H)), uSpecularPower) * uSpecularStrength * (0.35 + 0.65 * shadow);
        if (spec > 0.22 + b * 0.32) {
          col = mix(col, vec3(1.0, 0.99, 0.94), 0.78);
        }

        // Dramatic studio rim kicker opposite key light (sculpts 3D silhouettes out of background!)
        float fresnel = pow(1.0 - max(0.0, dot(N, V)), 2.6);
        float rimAlign = smoothstep(-0.35, 0.65, dot(N, normalize(uRimDir)));
        float rimVal = fresnel * (0.38 + 0.62 * rimAlign) * uRimStrength;
        if (rimVal > 0.24 + b * 0.28) {
          col = mix(col, uRimColor, 0.62);
        }

        // Crisp glowing scanner rim right along the active horizontal cutaway clip plane!
        if (uClipEnabled > 0.5 && clipDist > -0.11 && clipDist <= 0.0) {
          col = uClipEdgeColor * 1.35; // >1.0 feeds subtle scanner bloom!
        }

        // Subtle atmospheric depth perspective (far rear parts gently tint into studio navy)
        float fogT = clamp((vCamDist - uFogNear) / max(0.001, (uFogFar - uFogNear)), 0.0, 0.38);
        col = mix(col, uFogColor, fogT);

        // HDR emissive contribution (values > 1.02 drive smooth post-pixelation bloom!)
        col += uEmissive * uEmissiveIntensity;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });

  mat.userData.isPixelToon = true;
  mat.userData.castShadow = opts.castShadow !== false;
  mat.userData.excludeFromNormalOutline = Boolean(opts.noOutline);
  return mat;
}

// ─── Translucent Fresnel X-Ray Shell Material (with Glowing Scanner Wipe Edge!) ─

export function createFresnelXRayMaterial(opts = {}) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCoreColor: { value: new THREE.Color(opts.coreColor || "#18244A") },
      uRimColor: { value: new THREE.Color(opts.rimColor || "#8FE4FF") },
      uCoreAlpha: { value: opts.coreAlpha ?? 0.14 },
      uRimPower: { value: opts.rimPower ?? 2.3 },
      uRimIntensity: { value: opts.rimIntensity ?? 1.15 },
      uOpacity: { value: opts.opacity ?? 1.0 },
      uClipEnabled: { value: opts.clipEnabled ? 1.0 : 0.0 },
      uClipNormal: { value: new THREE.Vector3(...(opts.clipNormal || [-1, 0, 0])) },
      uClipOffset: { value: opts.clipOffset ?? 999.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec3 vViewDir;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform float uCoreAlpha;
      uniform float uRimPower;
      uniform float uRimIntensity;
      uniform float uOpacity;
      uniform float uClipEnabled;
      uniform vec3 uClipNormal;
      uniform float uClipOffset;

      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec3 vViewDir;

      ${GLSL_BAYER_4X4}

      void main() {
        if (uOpacity <= 0.005) discard;
        float clipDist = dot(vWorldPos, uClipNormal) - uClipOffset;
        if (uClipEnabled > 0.5 && clipDist > 0.0) {
          discard;
        }
        vec3 N = normalize(vNormalWorld);
        vec3 V = normalize(vViewDir);
        float ndv = abs(dot(N, V));
        float fresnel = pow(1.0 - ndv, uRimPower);
        float b = bayer4x4(gl_FragCoord.xy);

        // Crisp Bayer-dithered glass rim + subtle horizontal scanline sheen
        float scan = 0.92 + 0.08 * step(0.5, fract(gl_FragCoord.y * 0.25));
        float rimMask = step(0.30 + b * 0.24, fresnel * uRimIntensity);
        vec3 col = mix(uCoreColor, uRimColor * scan, rimMask);
        // Subtle glowing cyan rim right on the active clip-plane wipe boundary!
        if (uClipEnabled > 0.5 && clipDist > -0.10) {
          col = vec3(0.6, 1.25, 1.45);
          rimMask = 1.0;
        }
        float alpha = mix(uCoreAlpha, 0.86, rimMask) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  mat.userData.castShadow = false;
  mat.userData.excludeFromNormalOutline = true;
  return mat;
}

// ─── Diegetic 3D Decal Texture Helper ────────────────────────────────────────

export function createDiegeticStripTexture(labels, opts = {}) {
  const width = opts.width || 256;
  const height = opts.height || 64;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = opts.bgColor || "#F7C931";
  ctx.fillRect(0, 0, width, height);

  if (opts.stripeColor) {
    ctx.fillStyle = opts.stripeColor;
    ctx.fillRect(0, 0, width, 5);
    ctx.fillRect(0, height - 5, width, 5);
  }

  const count = labels.length;
  const cellW = width / count;
  for (let i = 0; i < count; i++) {
    const cx = Math.round((i + 0.5) * cellW);
    if (opts.rotate90) {
      ctx.save();
      ctx.translate(cx, Math.round(height / 2));
      ctx.rotate(-Math.PI / 2);
      drawPixelText(ctx, labels[i], 0, -Math.round((7 * (opts.scale || 4)) / 2), {
        scale: opts.scale || 4,
        color: opts.textColor || "#181B2E",
        align: "center",
      });
      ctx.restore();
    } else {
      drawPixelText(ctx, labels[i], cx, Math.round(height / 2 - 14), {
        scale: opts.scale || 4,
        color: opts.textColor || "#181B2E",
        align: "center",
      });
    }
    if (opts.tickColor) {
      ctx.fillStyle = opts.tickColor;
      ctx.fillRect(Math.round(i * cellW), Math.round(height * 0.78), 3, 10);
      ctx.fillRect(Math.round((i + 0.5) * cellW), 6, 2, 7);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ─── Deterministic 3D Voxel Particle Flow System ─────────────────────────────

export class VoxelParticleSystem {
  constructor(count, seed = 42, opts = {}) {
    this.count = count;
    this.rng = mulberry32(seed);
    this.seeds = Array.from({ length: count }, () => ({
      u: this.rng(),
      v: this.rng(),
      w: this.rng(),
      phase: this.rng(),
      speed: 0.7 + this.rng() * 0.65,
      size: 0.65 + this.rng() * 0.7,
    }));

    const geo = new THREE.BoxGeometry(opts.baseSize || 0.09, opts.baseSize || 0.09, opts.baseSize || 0.09);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    mat.userData.castShadow = false;
    mat.userData.excludeFromNormalOutline = true;
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false;
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
  }

  update(t, evaluator) {
    for (let i = 0; i < this.count; i++) {
      const res = evaluator(this.seeds[i], i, t);
      if (!res || !res.visible || res.scale <= 0.001) {
        this._dummy.position.set(0, -999, 0);
        this._dummy.scale.set(0, 0, 0);
      } else {
        this._dummy.position.set(res.x, res.y, res.z);
        this._dummy.rotation.set(res.rx || 0, res.ry || 0, res.rz || 0);
        this._dummy.scale.setScalar(res.scale);
        if (res.colorHex) {
          this._color.set(res.colorHex);
          if (res.emissiveBoost && res.emissiveBoost > 1) {
            this._color.multiplyScalar(res.emissiveBoost);
          }
          this.mesh.setColorAt(i, this._color);
        }
      }
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// ─── 4-Pass Pixel-Toon Post-Process Composer (Shadows + SSAO + Outlines + Studio Stage + Bloom) ─

export class PixelToonComposer {
  constructor(canvas, opts = {}) {
    this.virtualW = opts.virtualW || VIRTUAL_W;
    this.virtualH = opts.virtualH || VIRTUAL_H;
    this.outputW = opts.outputW || 1080;
    this.outputH = opts.outputH || 1920;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true,
    });
    this.renderer.setSize(this.outputW, this.outputH, false);
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;

    // Pass 0: 1024x1024 Hardware Orthographic Shadow Map Target
    const shadowDepthTex = new THREE.DepthTexture(1024, 1024);
    shadowDepthTex.type = THREE.UnsignedIntType;
    shadowDepthTex.minFilter = THREE.NearestFilter;
    shadowDepthTex.magFilter = THREE.NearestFilter;
    this.shadowTarget = new THREE.WebGLRenderTarget(1024, 1024, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthTexture: shadowDepthTex,
      depthBuffer: true,
    });
    this.shadowCam = new THREE.OrthographicCamera(-8.5, 8.5, 8.5, -8.5, 1.0, 32.0);
    this.shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
    this._biasMatrix = new THREE.Matrix4().set(
      0.5, 0.0, 0.0, 0.5,
      0.0, 0.5, 0.0, 0.5,
      0.0, 0.0, 0.5, 0.5,
      0.0, 0.0, 0.0, 1.0
    );

    // Pass 1: 360x640 View-Space Normal Target
    this.normalTarget = new THREE.WebGLRenderTarget(this.virtualW, this.virtualH, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      depthBuffer: true,
    });
    this.normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });

    // Pass 2: 360x640 HDR Color + Depth Target
    const depthTexture = new THREE.DepthTexture(this.virtualW, this.virtualH);
    depthTexture.type = THREE.UnsignedIntType;
    depthTexture.minFilter = THREE.NearestFilter;
    depthTexture.magFilter = THREE.NearestFilter;

    this.colorTarget = new THREE.WebGLRenderTarget(this.virtualW, this.virtualH, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthTexture,
      depthBuffer: true,
    });

    // Pass 3: Full-Res Post-Process Shader (Studio Cyclorama + SSAO + Depth/Normal Outlines + Bevel Highlights + Bloom)
    this.postScene = new THREE.Scene();
    this.postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.postMat = new THREE.ShaderMaterial({
      uniforms: {
        tColor: { value: this.colorTarget.texture },
        tDepth: { value: depthTexture },
        tNormal: { value: this.normalTarget.texture },
        uVirtualRes: { value: new THREE.Vector2(this.virtualW, this.virtualH) },
        uCameraNear: { value: 0.2 },
        uCameraFar: { value: 60.0 },
        uOutlineColor: { value: new THREE.Color(opts.outlineColor || "#0B0E1E") },
        uDepthThreshold: { value: opts.depthThreshold ?? 0.20 },
        uNormalThreshold: { value: opts.normalThreshold ?? 0.44 },
        uAOStrength: { value: opts.aoStrength ?? 0.72 },
        uBevelHighlight: { value: opts.bevelHighlight ?? 0.28 },
        uBloomThreshold: { value: opts.bloomThreshold ?? 1.02 },
        uBloomStrength: { value: opts.bloomStrength ?? 0.85 },
        uFlashWhite: { value: 0.0 },
        // Directed Bayer-dithered Studio Cyclorama Spotlight Backdrop
        uBgCenter: { value: new THREE.Color(opts.bgCenter || "#23305E") },
        uBgMid: { value: new THREE.Color(opts.bgMid || "#131936") },
        uBgEdge: { value: new THREE.Color(opts.bgEdge || "#080B1A") },
        uGridStrength: { value: opts.gridStrength ?? 0.12 },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tColor;
        uniform sampler2D tDepth;
        uniform sampler2D tNormal;
        uniform vec2 uVirtualRes;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform vec3 uOutlineColor;
        uniform float uDepthThreshold;
        uniform float uNormalThreshold;
        uniform float uAOStrength;
        uniform float uBevelHighlight;
        uniform float uBloomThreshold;
        uniform float uBloomStrength;
        uniform float uFlashWhite;
        uniform vec3 uBgCenter;
        uniform vec3 uBgMid;
        uniform vec3 uBgEdge;
        uniform float uGridStrength;
        uniform float uTime;

        varying vec2 vUv;

        ${GLSL_BAYER_4X4}

        float linearizeDepth(float d) {
          float z = d * 2.0 - 1.0;
          return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear)));
        }

        vec3 bloomSample(vec2 uv) {
          vec3 c = texture2D(tColor, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
          float lum = max(c.r, max(c.g, c.b));
          return max(vec3(0.0), c - vec3(uBloomThreshold)) * step(uBloomThreshold, lum);
        }

        vec3 renderStudioCyclorama(vec2 vPx, float b) {
          vec2 uv = vPx / uVirtualRes;
          // Spotlight focused cleanly behind hero mechanical zone (center-slightly-up)
          vec2 delta = (uv - vec2(0.50, 0.52)) * vec2(1.0, 1.55);
          float dist = length(delta);

          // 3-band Bayer-dithered radial cyclorama vignette
          float t1 = smoothstep(0.20, 0.52, dist);
          vec3 bg = (t1 > b) ? uBgMid : uBgCenter;
          float t2 = smoothstep(0.52, 0.92, dist);
          if (t2 > b) bg = uBgEdge;

          // Subtle technical drafting cross-grid ticks (24-vpx spacing, strongest near spotlight)
          if (uGridStrength > 0.001) {
            float gx = mod(vPx.x, 24.0);
            float gy = mod(vPx.y, 24.0);
            float lineMask = max(step(gx, 0.5), step(gy, 0.5)) * 0.25;
            float crossMask = (step(gx, 2.5) * step(gy, 0.5) + step(gy, 2.5) * step(gx, 0.5)) * 0.85;
            float gridFade = clamp(1.0 - dist * 1.15, 0.0, 1.0);
            bg += vec3(0.32, 0.56, 0.95) * (lineMask + crossMask) * gridFade * uGridStrength;
          }
          return bg;
        }

        void main() {
          vec2 texel = 1.0 / uVirtualRes;
          vec2 vPx = floor(vUv * uVirtualRes);
          vec2 snappedUv = (vPx + 0.5) * texel;
          float b = bayer4x4(vPx);

          vec4 rawSample = texture2D(tColor, snappedUv);
          float dC = linearizeDepth(texture2D(tDepth, snappedUv).r);
          float isBg = step(uCameraFar * 0.90, dC);

          // 1. Replace empty background with rich Bayer-dithered studio cyclorama + CAD grid
          vec3 studioBg = renderStudioCyclorama(vPx, b);
          // Blend translucent X-ray shells cleanly over studio cyclorama when depth buffer is background
          vec3 baseCol = mix(rawSample.rgb, mix(studioBg, rawSample.rgb, rawSample.a), isBg);

          // 2. 8-Direction Screen-Space Depth-Crevice Ambient Occlusion (adds sculptural 3D depth!)
          if (isBg < 0.5 && uAOStrength > 0.01) {
            vec2 aoDirs[8];
            aoDirs[0] = vec2( 1.0,  0.0);
            aoDirs[1] = vec2(-1.0,  0.0);
            aoDirs[2] = vec2( 0.0,  1.0);
            aoDirs[3] = vec2( 0.0, -1.0);
            aoDirs[4] = vec2( 0.707,  0.707);
            aoDirs[5] = vec2(-0.707,  0.707);
            aoDirs[6] = vec2( 0.707, -0.707);
            aoDirs[7] = vec2(-0.707, -0.707);

            float occ = 0.0;
            for (int i = 0; i < 8; i++) {
              float dNear = linearizeDepth(texture2D(tDepth, snappedUv + aoDirs[i] * texel * 2.0).r);
              float dFar  = linearizeDepth(texture2D(tDepth, snappedUv + aoDirs[i] * texel * 5.0).r);
              float diff1 = dC - dNear;
              float diff2 = dC - dFar;
              occ += step(0.035, diff1) * step(diff1, 0.95) * 0.75;
              occ += step(0.08,  diff2) * step(diff2, 1.85) * 0.45;
            }
            float ao = clamp((occ / 7.5) * uAOStrength, 0.0, 0.85);
            // Bayer-dithered AO darkening with cool deep-indigo crevice tint!
            if (ao > 0.14 + b * 0.34) {
              baseCol = mix(baseCol, baseCol * vec3(0.46, 0.50, 0.70), 0.72);
            }
          }

          // 3. Selective Depth-Silhouette Outlines + Tinted Inner Creases + Crisp Bevel Highlights
          float dL = linearizeDepth(texture2D(tDepth, snappedUv - vec2(texel.x, 0.0)).r);
          float dR = linearizeDepth(texture2D(tDepth, snappedUv + vec2(texel.x, 0.0)).r);
          float dU = linearizeDepth(texture2D(tDepth, snappedUv + vec2(0.0, texel.y)).r);
          float dD = linearizeDepth(texture2D(tDepth, snappedUv - vec2(0.0, texel.y)).r);

          float depthDiff = max(max(abs(dC - dL), abs(dC - dR)), max(abs(dC - dU), abs(dC - dD)));
          // Only draw silhouette outline on the foreground side (keeps edges razor-crisp 1-vpx!)
          float closerDepth = min(min(dL, dR), min(dU, dD));
          float silhouetteEdge = step(uDepthThreshold * max(1.0, closerDepth * 0.13), depthDiff);

          vec3 nC = texture2D(tNormal, snappedUv).rgb;
          vec3 nL = texture2D(tNormal, snappedUv - vec2(texel.x, 0.0)).rgb;
          vec3 nR = texture2D(tNormal, snappedUv + vec2(texel.x, 0.0)).rgb;
          vec3 nU = texture2D(tNormal, snappedUv + vec2(0.0, texel.y)).rgb;
          vec3 nD = texture2D(tNormal, snappedUv - vec2(0.0, texel.y)).rgb;

          float normalDiff = max(
            max(length(nC - nL), length(nC - nR)),
            max(length(nC - nU), length(nC - nD))
          );
          float hasGeom = 1.0 - isBg;
          float creaseEdge = step(uNormalThreshold, normalDiff) * hasGeom;

          // Bright 1-vpx bevel edge catch on upward-facing hard mechanical corners!
          float topCorner = step(0.18, (nC.g - nD.g) + (nC.r - nL.r) * 0.65) * creaseEdge * (1.0 - silhouetteEdge);
          vec3 tonedPixel = clamp(baseCol, 0.0, 1.0);
          if (topCorner > 0.5 && uBevelHighlight > 0.01) {
            tonedPixel = mix(tonedPixel, vec3(1.0, 0.98, 0.90), uBevelHighlight);
          } else if (creaseEdge > 0.5 && silhouetteEdge < 0.5) {
            // Softer tinted inner mechanical crease (prevents flat cartoon clutter!)
            vec3 creaseInk = mix(tonedPixel * 0.34, uOutlineColor, 0.58);
            tonedPixel = mix(tonedPixel, creaseInk, 0.84);
          }
          // Bold crisp dark-ink outer silhouette
          tonedPixel = mix(tonedPixel, uOutlineColor, silhouetteEdge * 0.94);

          // 4. Smooth Post-Pixelation Additive Bloom (full 1080x1920 continuous UV!)
          vec3 glow = vec3(0.0);
          if (uBloomStrength > 0.001) {
            vec2 dirs[8];
            dirs[0] = vec2( 1.0,  0.0);
            dirs[1] = vec2(-1.0,  0.0);
            dirs[2] = vec2( 0.0,  1.0);
            dirs[3] = vec2( 0.0, -1.0);
            dirs[4] = vec2( 0.707,  0.707);
            dirs[5] = vec2(-0.707,  0.707);
            dirs[6] = vec2( 0.707, -0.707);
            dirs[7] = vec2(-0.707, -0.707);

            glow += bloomSample(vUv) * 0.26;
            for (int i = 0; i < 8; i++) {
              glow += bloomSample(vUv + dirs[i] * texel * 2.2) * 0.068;
              glow += bloomSample(vUv + dirs[i] * texel * 5.6) * 0.044;
              glow += bloomSample(vUv + dirs[i] * texel * 11.5) * 0.024;
            }
          }

          vec3 finalCol = tonedPixel + glow * uBloomStrength;
          finalCol = mix(finalCol, vec3(1.0), clamp(uFlashWhite, 0.0, 1.0));
          gl_FragColor = vec4(clamp(finalCol, 0.0, 1.0), 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMat);
    this.postScene.add(quad);
  }

  render(scene, camera, opts = {}) {
    this.postMat.uniforms.uCameraNear.value = camera.near;
    this.postMat.uniforms.uCameraFar.value = camera.far;
    this.postMat.uniforms.uBloomStrength.value = opts.bloomStrength ?? 0.85;
    this.postMat.uniforms.uFlashWhite.value = opts.flashWhite ?? 0.0;
    this.postMat.uniforms.uTime.value = opts.time ?? 0.0;
    if (opts.gridStrength !== undefined) {
      this.postMat.uniforms.uGridStrength.value = opts.gridStrength;
    }

    // Update shadow camera aligned with global key light looking at scene focal center
    const focus = opts.shadowFocus || new THREE.Vector3(0, -0.4, 0.6);
    const lDir = SHARED_LIGHTING.uLightDir.value;
    this.shadowCam.position.copy(focus).addScaledVector(lDir, 15.0);
    this.shadowCam.lookAt(focus);
    this.shadowCam.updateMatrixWorld();
    this.shadowCam.updateProjectionMatrix();

    SHARED_LIGHTING.uShadowMatrix.value
      .copy(this._biasMatrix)
      .multiply(this.shadowCam.projectionMatrix)
      .multiply(this.shadowCam.matrixWorldInverse);
    SHARED_LIGHTING.uShadowMap.value = this.shadowTarget.depthTexture;
    SHARED_LIGHTING.uShadowEnabled.value = 1.0;

    // Collect non-shadow / non-outline objects (X-ray shells, particles)
    const hiddenForShadow = [];
    const hiddenForNormals = [];
    scene.traverse((obj) => {
      if (!obj.visible || !obj.material) return;
      if (obj.material.userData?.castShadow === false) hiddenForShadow.push(obj);
      if (obj.material.userData?.excludeFromNormalOutline) hiddenForNormals.push(obj);
    });

    const prevBg = scene.background;
    scene.background = null;

    // Pass 0: Render 1024x1024 Hardware Shadow Depth Map
    for (const obj of hiddenForShadow) obj.visible = false;
    scene.overrideMaterial = this.shadowMat;
    this.renderer.setClearColor(0xffffff, 1);
    this.renderer.setRenderTarget(this.shadowTarget);
    this.renderer.clear();
    this.renderer.render(scene, this.shadowCam);
    scene.overrideMaterial = null;
    for (const obj of hiddenForShadow) obj.visible = true;

    // Pass 1: Render 360x640 View-Space Normal Map (opaque solid meshes)
    for (const obj of hiddenForNormals) obj.visible = false;
    scene.overrideMaterial = this.normalMat;
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.setRenderTarget(this.normalTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);
    scene.overrideMaterial = null;
    for (const obj of hiddenForNormals) obj.visible = true;

    // Pass 2: Render 360x640 HDR Color + Depth (transparent background clear alpha=0 so studio cyclorama composites cleanly!)
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setRenderTarget(this.colorTarget);
    this.renderer.clear();
    this.renderer.render(scene, camera);
    scene.background = prevBg;

    // Pass 3: Upscale 3x nearest + Studio Cyclorama + SSAO + Depth/Normal Outlines + Bevel Catch + Smooth Bloom
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }
}
