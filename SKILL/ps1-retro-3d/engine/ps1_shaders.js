/**
 * Mini Studio — 5th-Gen Retro Low-Poly 3D Shader & Texture Kit (`ps1_shaders.js`)
 * 100% offline Three.js r187 module.
 *
 * Implements authentic 1996-1999 32-bit console graphics hardware artifacts:
 *   1. Clip-space vertex-grid snapping via `onBeforeCompile` (`uPs1JitterGrid`)
 *      causing genuine low-poly vertex wobble during camera drift & cuts.
 *   2. Crunchy 64x64 / 32x32 `NearestFilter` procedural pixel textures (no mipmaps).
 *   3. Full-screen post-processing pass converting linear RenderTarget -> sRGB,
 *      applying 4x4 ordered Bayer 15-bit RGB555 quantization at low-res raster
 *      coordinates, subtle CRT scanlines, edge vignette, and cut static bursts.
 */
import * as THREE from '../vendor/js/three.module.js';

export const LOW_RES_W = 270;
export const LOW_RES_H = 480;

export function createSeededRng(seed = 19980314) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function hexToRgb(hex) {
  const n = typeof hex === 'string' ? parseInt(hex.replace('#', ''), 16) : hex;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbStr(r, g, b, a = 1) {
  return a >= 1
    ? `rgb(${clampByte(r)},${clampByte(g)},${clampByte(b)})`
    : `rgba(${clampByte(r)},${clampByte(g)},${clampByte(b)},${a})`;
}

/**
 * Generates crunchy low-res NearestFilter procedural pixel textures (no mipmaps).
 * Supported kinds:
 *   asphalt, concrete, awning_stripe, tile_floor, steel_door, brick_stone,
 *   wood_plank, kiosk_glass, payphone_panel, pine_needles, water_dark,
 *   sign_panel, ceiling_grid, hazard_stripe, road_curb, lighthouse_band
 */
export function createPs1Texture(kind, opts = {}) {
  const w = opts.width || 64;
  const h = opts.height || 64;
  const seed = opts.seed ?? 1998;
  const rng = createSeededRng(seed);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const paintNoise = (baseHex, variance, speckChance = 0.08, speckDelta = 24) => {
    const [br, bg, bb] = hexToRgb(baseHex);
    const img = ctx.createImageData(w, h);
    const d = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        let n = (rng() - 0.5) * variance;
        if (rng() < speckChance) n += (rng() - 0.5) * speckDelta;
        d[idx] = clampByte(br + n);
        d[idx + 1] = clampByte(bg + n * 1.02);
        d[idx + 2] = clampByte(bb + n * 1.08);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  };

  switch (kind) {
    case 'asphalt': {
      paintNoise(opts.baseColor || '#202830', 18, 0.16, 26);
      // Damp puddle patches
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = rgbStr(18, 28, 36, 0.45);
        const rx = Math.floor(rng() * w);
        const ry = Math.floor(rng() * h);
        const rw = 8 + Math.floor(rng() * 14);
        const rh = 6 + Math.floor(rng() * 10);
        ctx.fillRect(rx, ry, rw, rh);
      }
      // Hairline tar cracks
      ctx.fillStyle = '#0d1216';
      for (let c = 0; c < 3; c++) {
        let cx = Math.floor(rng() * w);
        let cy = Math.floor(rng() * h);
        for (let s = 0; s < 16; s++) {
          ctx.fillRect(cx % w, cy % h, 1, 1);
          cx += rng() > 0.45 ? 1 : 0;
          cy += rng() > 0.5 ? 1 : -1;
          if (cy < 0) cy += h;
        }
      }
      if (opts.stripe) {
        ctx.fillStyle = '#b7974a';
        ctx.fillRect(Math.floor(w * 0.46), 0, 3, h);
        ctx.fillStyle = '#202830';
        for (let y = 0; y < h; y += 8) {
          if (rng() > 0.55) ctx.fillRect(Math.floor(w * 0.46), y, 3, 2);
        }
      }
      break;
    }

    case 'concrete': {
      paintNoise(opts.baseColor || '#465156', 18, 0.1, 20);
      // Brutalist block seams
      ctx.fillStyle = 'rgba(14, 18, 22, 0.55)';
      ctx.fillRect(0, 0, w, 1);
      ctx.fillRect(0, Math.floor(h / 2), w, 1);
      ctx.fillRect(Math.floor(w / 2), 0, 1, Math.floor(h / 2));
      ctx.fillRect(Math.floor(w / 4), Math.floor(h / 2), 1, Math.floor(h / 2));
      // Vertical damp streaks from top seam
      for (let x = 2; x < w; x += 5) {
        if (rng() > 0.4) {
          const len = 8 + Math.floor(rng() * 26);
          ctx.fillStyle = 'rgba(15, 24, 24, 0.28)';
          ctx.fillRect(x, 1, 2, len);
        }
      }
      // Subtle lower grime band
      ctx.fillStyle = 'rgba(12, 18, 16, 0.35)';
      ctx.fillRect(0, h - 10, w, 10);
      break;
    }

    case 'awning_stripe': {
      paintNoise('#24383d', 12, 0.06, 12);
      // Upper dark trim
      ctx.fillStyle = '#18262b';
      ctx.fillRect(0, 0, w, 12);
      // Classic faded 1990s amber + cream canopy bands
      ctx.fillStyle = '#d4822a';
      ctx.fillRect(0, 14, w, 16);
      ctx.fillStyle = '#e8cf9b';
      ctx.fillRect(0, 32, w, 8);
      ctx.fillStyle = '#993e26';
      ctx.fillRect(0, 42, w, 10);
      // Weathered vertical panel seams & grime drips
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = 'rgba(10, 14, 16, 0.45)';
        ctx.fillRect(x, 0, 1, h);
      }
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = 'rgba(18, 22, 20, 0.26)';
        ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * h), 2, 4 + Math.floor(rng() * 10));
      }
      break;
    }

    case 'tile_floor': {
      paintNoise('#323d40', 14, 0.08, 14);
      const cell = 16;
      for (let ty = 0; ty < h; ty += cell) {
        for (let tx = 0; tx < w; tx += cell) {
          const alt = ((tx / cell) + (ty / cell)) % 2 === 0;
          ctx.fillStyle = alt ? 'rgba(190, 215, 210, 0.14)' : 'rgba(12, 18, 20, 0.22)';
          ctx.fillRect(tx + 1, ty + 1, cell - 2, cell - 2);
          ctx.fillStyle = 'rgba(10, 14, 16, 0.65)';
          ctx.fillRect(tx, ty, cell, 1);
          ctx.fillRect(tx, ty, 1, cell);
        }
      }
      // Scuffs
      for (let i = 0; i < 20; i++) {
        ctx.fillStyle = 'rgba(10, 14, 16, 0.32)';
        ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * h), 3, 2);
      }
      break;
    }

    case 'steel_door': {
      paintNoise('#434f54', 14, 0.08, 16);
      // Outer door frame bevel
      ctx.fillStyle = '#232c30';
      ctx.fillRect(0, 0, w, 3);
      ctx.fillRect(0, h - 3, w, 3);
      ctx.fillRect(0, 0, 3, h);
      ctx.fillRect(w - 3, 0, 3, h);
      // Recessed upper window slit & lower kickplate
      ctx.fillStyle = '#141e22';
      ctx.fillRect(14, 8, w - 28, 12);
      ctx.fillStyle = '#5f7e7a';
      ctx.fillRect(16, 10, w - 32, 8);
      // Cross wire grid on glass
      ctx.fillStyle = '#212d2f';
      for (let x = 20; x < w - 18; x += 6) ctx.fillRect(x, 10, 1, 8);
      // Recessed lower panel
      ctx.fillStyle = '#2e383c';
      ctx.fillRect(10, 30, w - 20, 22);
      ctx.fillStyle = '#536268';
      ctx.fillRect(11, 31, w - 22, 1);
      // Caution kick stripe
      for (let x = 4; x < w - 4; x += 6) {
        ctx.fillStyle = '#c4962c';
        ctx.fillRect(x, h - 9, 3, 5);
        ctx.fillStyle = '#181c1e';
        ctx.fillRect(x + 3, h - 9, 3, 5);
      }
      // Metallic handle
      ctx.fillStyle = '#b4c4c8';
      ctx.fillRect(w - 13, 30, 6, 2);
      // Stencil number label
      if (opts.label) {
        ctx.fillStyle = '#e7d9a7';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(opts.label), w / 2, 28);
      }
      break;
    }

    case 'brick_stone': {
      paintNoise(opts.baseColor || '#3c454a', 18, 0.12, 24);
      const rowH = 8;
      for (let y = 0; y < h; y += rowH) {
        ctx.fillStyle = 'rgba(12, 16, 20, 0.72)';
        ctx.fillRect(0, y, w, 1);
        const offset = ((y / rowH) % 2) * 8;
        for (let x = offset; x < w; x += 16) {
          ctx.fillRect(x, y, 1, rowH);
          const shade = (rng() - 0.5) * 28;
          ctx.fillStyle = shade > 0 ? `rgba(210,220,230,${shade / 240})` : `rgba(8,12,16,${-shade / 160})`;
          ctx.fillRect(x + 1, y + 1, 14, rowH - 1);
          ctx.fillStyle = 'rgba(12, 16, 20, 0.72)';
        }
      }
      break;
    }

    case 'lighthouse_band': {
      paintNoise('#b6b2a4', 16, 0.1, 18);
      // Horizontal red-rust maritime stripes
      ctx.fillStyle = '#7e2f2b';
      ctx.fillRect(0, 12, w, 16);
      ctx.fillRect(0, 40, w, 14);
      // Stone joints over stripes
      for (let y = 0; y < h; y += 8) {
        ctx.fillStyle = 'rgba(15, 20, 26, 0.42)';
        ctx.fillRect(0, y, w, 1);
        const off = ((y / 8) % 2) * 8;
        for (let x = off; x < w; x += 16) ctx.fillRect(x, y, 1, 8);
      }
      // Salt weathering streaks
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(16, 28, 34, 0.25)';
        ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * h), 2, 6);
      }
      break;
    }

    case 'wood_plank': {
      paintNoise(opts.baseColor || '#483b31', 16, 0.12, 18);
      const plankH = 12;
      for (let y = 0; y < h; y += plankH) {
        const tint = (rng() - 0.5) * 18;
        ctx.fillStyle = tint > 0 ? 'rgba(200,170,130,0.12)' : 'rgba(12,10,8,0.18)';
        ctx.fillRect(0, y + 1, w, plankH - 2);
        // Dark board gap
        ctx.fillStyle = '#120f0d';
        ctx.fillRect(0, y, w, 2);
        // Horizontal wood grain lines
        ctx.fillStyle = 'rgba(22, 16, 12, 0.35)';
        ctx.fillRect(0, y + 5, w, 1);
        ctx.fillRect(0, y + 8, w, 1);
        // Nail heads
        ctx.fillStyle = '#1c2022';
        ctx.fillRect(6, y + 4, 2, 2);
        ctx.fillRect(w - 8, y + 7, 2, 2);
      }
      break;
    }

    case 'kiosk_glass': {
      // Interior cool-mint fluorescent glow behind convenience blinds
      ctx.fillStyle = '#1b3532';
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#78dfc0');
      grad.addColorStop(0.45, '#3b8b7b');
      grad.addColorStop(1, '#12292a');
      ctx.fillStyle = grad;
      ctx.fillRect(3, 3, w - 6, h - 6);
      // Interior shelf silhouettes
      ctx.fillStyle = '#122628';
      ctx.fillRect(4, Math.floor(h * 0.55), w - 8, 3);
      ctx.fillRect(4, Math.floor(h * 0.74), w - 8, 4);
      // Retro product box silhouettes on shelves
      for (let x = 8; x < w - 12; x += 9) {
        ctx.fillStyle = rng() > 0.5 ? '#204542' : '#173234';
        ctx.fillRect(x, Math.floor(h * 0.42), 6, 8);
        ctx.fillRect(x + 1, Math.floor(h * 0.62), 5, 8);
      }
      // Warm amber neon "24H" sign glow in upper-left window
      ctx.fillStyle = '#ff9838';
      ctx.fillRect(9, 10, 22, 11);
      ctx.fillStyle = '#fff0c4';
      ctx.fillRect(11, 12, 18, 7);
      ctx.fillStyle = '#8b2d16';
      ctx.font = 'bold 7px monospace';
      ctx.fillText('24H', 13, 18);
      // Aluminum window mullions
      ctx.fillStyle = '#1e272b';
      ctx.fillRect(0, 0, w, 3);
      ctx.fillRect(0, h - 3, w, 3);
      ctx.fillRect(0, 0, 3, h);
      ctx.fillRect(w - 3, 0, 3, h);
      ctx.fillRect(Math.floor(w / 2), 0, 2, h);
      break;
    }

    case 'payphone_panel': {
      paintNoise('#323c42', 12, 0.08, 14);
      // Brushed metal bezel
      ctx.fillStyle = '#5c6b72';
      ctx.fillRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#20282d';
      ctx.fillRect(9, 9, w - 18, h - 18);
      // Instruction plate & coin slot
      ctx.fillStyle = '#d4c9a6';
      ctx.fillRect(14, 12, 22, 8);
      ctx.fillStyle = '#0e1316';
      ctx.fillRect(41, 13, 5, 7);
      // Numeric 3x4 keypad buttons
      for (let ky = 0; ky < 4; ky++) {
        for (let kx = 0; kx < 3; kx++) {
          ctx.fillStyle = '#b9c6cc';
          ctx.fillRect(24 + kx * 6, 25 + ky * 6, 4, 4);
        }
      }
      // Handset cradle on left
      ctx.fillStyle = '#101418';
      ctx.fillRect(12, 24, 8, 26);
      // Amber glowing signal LED
      ctx.fillStyle = '#ffae3d';
      ctx.fillRect(42, 26, 4, 4);
      break;
    }

    case 'pine_needles': {
      paintNoise('#14292b', 18, 0.2, 22);
      // Layered jagged dark evergreen needles
      for (let y = 0; y < h; y += 6) {
        ctx.fillStyle = '#0a181a';
        for (let x = 0; x < w; x += 8) {
          ctx.fillRect(x, y, 5, 2);
          ctx.fillRect(x + 2, y + 2, 3, 2);
        }
        ctx.fillStyle = '#1e3c3c';
        for (let x = 3; x < w; x += 10) {
          ctx.fillRect(x, y + 3, 4, 2);
        }
      }
      break;
    }

    case 'water_dark': {
      paintNoise('#0f2030', 14, 0.12, 18);
      for (let y = 0; y < h; y += 4) {
        const shift = Math.floor(Math.sin(y * 0.45) * 6);
        ctx.fillStyle = y % 8 === 0 ? 'rgba(110, 168, 206, 0.34)' : 'rgba(7, 14, 22, 0.42)';
        for (let x = (shift + w) % 12; x < w; x += 12) {
          ctx.fillRect(x, y, 6, 2);
        }
      }
      break;
    }

    case 'sign_panel': {
      ctx.fillStyle = opts.bgColor || '#15242b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = opts.borderColor || '#d4822a';
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = opts.bgColor || '#15242b';
      ctx.fillRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = opts.textColor || '#ffdf9e';
      ctx.font = `bold ${opts.fontSize || 12}px monospace`;
      ctx.textAlign = 'center';
      const lines = (opts.lines || ['OUTPOST 9', 'FUEL 24H']);
      lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, Math.floor(h * (lines.length === 1 ? 0.62 : 0.42 + i * 0.32)));
      });
      // Grime speckles
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = 'rgba(8, 12, 14, 0.25)';
        ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * h), 2, 2);
      }
      break;
    }

    case 'ceiling_grid': {
      paintNoise('#2e3839', 14, 0.1, 16);
      for (let y = 0; y < h; y += 16) {
        ctx.fillStyle = '#172021';
        ctx.fillRect(0, y, w, 2);
      }
      for (let x = 0; x < w; x += 16) {
        ctx.fillStyle = '#172021';
        ctx.fillRect(x, 0, 2, h);
      }
      // Acoustic dots
      ctx.fillStyle = 'rgba(12, 16, 17, 0.4)';
      for (let i = 0; i < 65; i++) {
        ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * h), 1, 1);
      }
      break;
    }

    case 'hazard_stripe': {
      ctx.fillStyle = '#c49328';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#171b1e';
      for (let i = -h; i < w + h; i += 14) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 7, 0);
        ctx.lineTo(i + 7 - h, h);
        ctx.lineTo(i - h, h);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    default: {
      paintNoise(opts.baseColor || '#4a545a', 18, 0.1, 18);
      break;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) {
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Patches a Three.js r187 MeshLambertMaterial or MeshBasicMaterial via `onBeforeCompile`
 * so clip-space vertices snap onto a discrete retro pixel grid (`jitterGrid`).
 */
export function makePs1Material(opts = {}) {
  const unlit = Boolean(opts.unlit);
  const flatShading = opts.flatShading ?? false;
  const jitter = opts.jitterGrid || [135, 240];
  const jitterUniform = { value: new THREE.Vector2(jitter[0], jitter[1]) };

  const common = {
    color: opts.color !== undefined ? opts.color : 0xffffff,
    map: opts.map || null,
    transparent: Boolean(opts.transparent),
    opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
    side: opts.side !== undefined ? opts.side : THREE.FrontSide,
    fog: opts.fog !== undefined ? opts.fog : true,
    depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : !opts.transparent,
    vertexColors: Boolean(opts.vertexColors),
    blending: opts.blending !== undefined ? opts.blending : THREE.NormalBlending,
  };

  let mat;
  if (unlit) {
    mat = new THREE.MeshBasicMaterial(common);
  } else {
    mat = new THREE.MeshLambertMaterial({
      ...common,
      flatShading,
      emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
      emissiveIntensity: opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 1.0,
      emissiveMap: opts.emissiveMap || null,
    });
  }

  mat.userData.uPs1JitterGrid = jitterUniform;
  mat.customProgramCacheKey = () =>
    `ps1_vsnap_r187_${unlit ? 'basic' : 'lambert'}_${flatShading ? 'flat' : 'gouraud'}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPs1JitterGrid = jitterUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec2 uPs1JitterGrid;`
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
if (uPs1JitterGrid.x > 1.0 && gl_Position.w > 0.0001) {
  vec2 ps1Half = uPs1JitterGrid * 0.5;
  vec2 ps1Ndc = gl_Position.xy / gl_Position.w;
  vec2 ps1Snap = floor(ps1Ndc * ps1Half + 0.5) / ps1Half;
  gl_Position.xy = ps1Snap * gl_Position.w;
}`
      );
    mat.userData.compiledShader = shader;
  };

  return mat;
}

/**
 * Translucent retro volumetric light cone material (used under sodium lamps,
 * fluorescent banks, and rotating lighthouse beams). Soft vertical gradient +
 * gentle PS1 vertex snap so beams quantize nicely in the 15-bit Bayer pass.
 */
export function makeVolumetricConeMaterial(colorHex = 0xffa642, opacity = 0.24, jitterGrid = [135, 240]) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uPs1JitterGrid: { value: new THREE.Vector2(jitterGrid[0], jitterGrid[1]) },
    },
    vertexShader: `
      uniform vec2 uPs1JitterGrid;
      varying vec2 vUv;
      varying float vViewDot;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vec3 nView = normalize(normalMatrix * normal);
        vec3 vDir = normalize(-mvPos.xyz);
        vViewDot = abs(dot(nView, vDir));
        gl_Position = projectionMatrix * mvPos;
        if (uPs1JitterGrid.x > 1.0 && gl_Position.w > 0.0001) {
          vec2 h = uPs1JitterGrid * 0.5;
          gl_Position.xy = (floor((gl_Position.xy / gl_Position.w) * h + 0.5) / h) * gl_Position.w;
        }
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying float vViewDot;
      void main() {
        // vUv.y = 1 at apex, 0 at wide base of ConeGeometry
        float heightFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float edgeSoft = pow(clamp(vViewDot, 0.0, 1.0), 1.35);
        float alpha = heightFade * edgeSoft * uOpacity;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/**
 * Full-screen PS1 Post-Processing Pass:
 *   - Samples 270x480 NearestFilter WebGLRenderTarget (linear)
 *   - Converts linear -> sRGB gamma cleanly
 *   - Applies 4x4 ordered Bayer dithering & 15-bit RGB555 color quantization (31 steps/channel)
 *   - Adds authentic subtle CRT 480-line scanlines, analog vignette, chromatic split,
 *     and deterministic CCTV static tear bursts on camera cuts.
 */
export function createPs1PostPass(renderTarget, opts = {}) {
  const lowW = opts.lowResWidth || LOW_RES_W;
  const lowH = opts.lowResHeight || LOW_RES_H;

  const uniforms = {
    tDiffuse: { value: renderTarget.texture },
    uLowRes: { value: new THREE.Vector2(lowW, lowH) },
    uColorSteps: { value: opts.colorSteps ?? 31.0 }, // 5 bits/channel = 15-bit RGB555
    uDitherStrength: { value: opts.ditherStrength ?? 0.92 },
    uScanlineStrength: { value: opts.scanlineStrength ?? 0.11 },
    uVignetteStrength: { value: opts.vignetteStrength ?? 0.34 },
    uExposure: { value: opts.exposure ?? 1.16 },
    uTime: { value: 0.0 },
    uStaticBurst: { value: 0.0 }, // 0..1 spike during CCTV camera cuts
    uChromaticShift: { value: opts.chromaticShift ?? 0.0011 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform vec2 uLowRes;
      uniform float uColorSteps;
      uniform float uDitherStrength;
      uniform float uScanlineStrength;
      uniform float uVignetteStrength;
      uniform float uExposure;
      uniform float uTime;
      uniform float uStaticBurst;
      uniform float uChromaticShift;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Canonical 4x4 ordered Bayer threshold matrix in [-0.5, +0.5]
      float bayer4x4(vec2 pix) {
        int x = int(mod(pix.x, 4.0));
        int y = int(mod(pix.y, 4.0));
        int idx = y * 4 + x;
        float m = 0.0;
        if (idx == 0) m = 0.0;
        else if (idx == 1) m = 8.0;
        else if (idx == 2) m = 2.0;
        else if (idx == 3) m = 10.0;
        else if (idx == 4) m = 12.0;
        else if (idx == 5) m = 4.0;
        else if (idx == 6) m = 14.0;
        else if (idx == 7) m = 6.0;
        else if (idx == 8) m = 3.0;
        else if (idx == 9) m = 11.0;
        else if (idx == 10) m = 1.0;
        else if (idx == 11) m = 9.0;
        else if (idx == 12) m = 15.0;
        else if (idx == 13) m = 7.0;
        else if (idx == 14) m = 13.0;
        else m = 5.0;
        return (m + 0.5) / 16.0 - 0.5;
      }

      void main() {
        // Snap UV to exact low-res 270x480 texel centers
        vec2 lowPix = floor(vUv * uLowRes);
        vec2 snappedUv = (lowPix + 0.5) / uLowRes;

        // Horizontal tear offset during camera static cut
        if (uStaticBurst > 0.01) {
          float band = floor(lowPix.y / 6.0);
          float tear = (hash21(vec2(band, floor(uTime * 30.0))) - 0.5) * 0.08 * uStaticBurst;
          snappedUv.x = clamp(snappedUv.x + tear, 0.0, 1.0);
        }

        // Subtle CRT lateral chromatic offset (stronger during cut burst)
        float shift = uChromaticShift * (1.0 + uStaticBurst * 4.5);
        float rLin = texture2D(tDiffuse, vec2(clamp(snappedUv.x + shift, 0.0, 1.0), snappedUv.y)).r;
        float gLin = texture2D(tDiffuse, snappedUv).g;
        float bLin = texture2D(tDiffuse, vec2(clamp(snappedUv.x - shift, 0.0, 1.0), snappedUv.y)).b;
        vec3 linCol = vec3(rLin, gLin, bLin) * uExposure;

        // Linear -> sRGB gamma before 15-bit hardware framebuffer quantization
        vec3 col = pow(max(linCol, vec3(0.0)), vec3(1.0 / 2.2));

        // 15-bit RGB555 4x4 ordered Bayer dithering at low-res pixel coordinates
        float dither = bayer4x4(lowPix) * uDitherStrength / uColorSteps;
        col = floor(clamp(col + dither, 0.0, 1.0) * uColorSteps + 0.5) / uColorSteps;

        // Subtle analog static grain + cut burst snow
        float grain = (hash21(lowPix + fract(uTime * 23.7)) - 0.5) * (0.028 + uStaticBurst * 0.52);
        col = clamp(col + vec3(grain), 0.0, 1.0);

        // 480-line CRT horizontal scanlines (gentle so midtones stay luminous)
        float scanWave = 0.5 + 0.5 * sin(vUv.y * uLowRes.y * 6.2831853);
        col *= 1.0 - uScanlineStrength * (1.0 - scanWave);

        // Subtle CRT corner vignette
        vec2 centered = vUv * 2.0 - 1.0;
        float vig = 1.0 - dot(centered * vec2(0.85, 0.72), centered * vec2(0.85, 0.72)) * uVignetteStrength;
        col *= clamp(vig, 0.45, 1.0);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });

  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  postScene.add(quad);

  return { scene: postScene, camera: postCam, material, uniforms };
}
