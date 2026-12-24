/**
 * iso_materials.js — Deterministic Seeded Procedural Material & Shader Library
 * Package: Mini Studio / iso-cozy-diorama (100% offline Three.js r187)
 *
 * Every CanvasTexture is synthesized once in object space using a seeded PRNG
 * (mulberry32) and cached in `_texCache` — zero per-frame noise, zero external
 * URLs, and honest physical roughness (0.80–0.96 for wood/plaster/felt/knit).
 */

import * as THREE from 'three';

const _texCache = new Map();

export function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, { isColor = true, repeat = [1, 1], anisotropy = 4 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Oak / Walnut / Cedar Wood Planks (paired albedo + bumpMap)
 */
export function createWoodPlankMaterial({
  baseHex = '#9E6E47',
  grainHex = '#6E4728',
  plankRows = 8,
  seed = 101,
  roughness = 0.84,
  bumpScale = 0.022,
  repeat = [2, 2],
} = {}) {
  const key = `wood:${baseHex}:${grainHex}:${plankRows}:${seed}:${repeat.join(',')}`;
  let pair = _texCache.get(key);
  if (!pair) {
    const size = 512;
    const rand = mulberry32(seed);
    const cMap = makeCanvas(size, size);
    const ctx = cMap.getContext('2d');
    const cBump = makeCanvas(size, size);
    const bCtx = cBump.getContext('2d');

    const [br, bg, bb] = hexToRgb(baseHex);
    const [gr, gg, gb] = hexToRgb(grainHex);
    const rowH = size / plankRows;

    bCtx.fillStyle = '#c8c8c8';
    bCtx.fillRect(0, 0, size, size);

    for (let row = 0; row < plankRows; row++) {
      const y0 = Math.floor(row * rowH);
      const y1 = Math.ceil((row + 1) * rowH);
      const h = y1 - y0;
      const splitX = Math.floor(((row * 0.37 + rand() * 0.45) % 1) * size);
      const segments = [
        { x: 0, w: splitX },
        { x: splitX, w: size - splitX },
      ];

      for (const seg of segments) {
        if (seg.w <= 2) continue;
        const tone = (rand() - 0.5) * 26;
        const r = clampByte(br + tone);
        const g = clampByte(bg + tone * 0.85);
        const b = clampByte(bb + tone * 0.7);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(seg.x, y0, seg.w, h);

        // Soft lengthwise tonal gradient across each plank
        const grad = ctx.createLinearGradient(seg.x, y0, seg.x + seg.w, y0 + h);
        grad.addColorStop(0, 'rgba(255,244,225,0.06)');
        grad.addColorStop(0.5, 'rgba(0,0,0,0.0)');
        grad.addColorStop(1, 'rgba(35,18,8,0.08)');
        ctx.fillStyle = grad;
        ctx.fillRect(seg.x, y0, seg.w, h);

        // Undulating organic wood grain fibers
        const fibers = 14 + Math.floor(rand() * 8);
        const freq = 0.012 + rand() * 0.012;
        const phase = rand() * Math.PI * 2;
        for (let f = 0; f < fibers; f++) {
          const fy = y0 + 3 + (f / fibers) * (h - 6);
          const amp = 1.2 + rand() * 2.4;
          const alpha = 0.09 + rand() * 0.14;
          ctx.strokeStyle = `rgba(${gr},${gg},${gb},${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.7 + rand() * 1.4;
          ctx.beginPath();
          for (let px = seg.x; px <= seg.x + seg.w; px += 12) {
            const wy = fy + Math.sin(px * freq + phase + f * 0.5) * amp;
            if (px === seg.x) ctx.moveTo(px, wy);
            else ctx.lineTo(px, wy);
          }
          ctx.stroke();

          bCtx.strokeStyle = `rgba(170,170,170,${(alpha * 0.6).toFixed(3)})`;
          bCtx.lineWidth = 1;
          bCtx.beginPath();
          for (let px = seg.x; px <= seg.x + seg.w; px += 16) {
            const wy = fy + Math.sin(px * freq + phase + f * 0.5) * amp;
            if (px === seg.x) bCtx.moveTo(px, wy);
            else bCtx.lineTo(px, wy);
          }
          bCtx.stroke();
        }

        // Occasional subtle wood knot
        if (rand() < 0.35 && seg.w > 80) {
          const kx = seg.x + 24 + rand() * (seg.w - 48);
          const ky = y0 + h * (0.3 + rand() * 0.4);
          ctx.fillStyle = `rgba(${gr},${gg},${gb},0.34)`;
          ctx.beginPath();
          ctx.ellipse(kx, ky, 7 + rand() * 5, 2.8 + rand() * 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Plank horizontal seam + vertical joint bevel
      ctx.fillStyle = 'rgba(28,16,9,0.58)';
      ctx.fillRect(0, y0, size, 2.2);
      ctx.fillStyle = 'rgba(255,236,205,0.11)';
      ctx.fillRect(0, y0 + 2.2, size, 1.2);
      ctx.fillStyle = 'rgba(28,16,9,0.52)';
      ctx.fillRect(splitX, y0, 2, h);

      bCtx.fillStyle = '#323232';
      bCtx.fillRect(0, y0, size, 2.5);
      bCtx.fillRect(splitX, y0, 2.5, h);
    }

    pair = {
      map: finalizeTexture(cMap, { isColor: true, repeat }),
      bumpMap: finalizeTexture(cBump, { isColor: false, repeat }),
    };
    _texCache.set(key, pair);
  }

  return new THREE.MeshStandardMaterial({
    map: pair.map,
    bumpMap: pair.bumpMap,
    bumpScale,
    roughness,
    metalness: 0.0,
  });
}

/**
 * Matte Warm Plaster Wall (paired trowel stucco albedo + subtle bumpMap)
 */
export function createPlasterMaterial({
  baseHex = '#E5DAC8',
  shadowHex = '#C6B79F',
  seed = 202,
  roughness = 0.93,
  bumpScale = 0.015,
  repeat = [1, 1],
} = {}) {
  const key = `plaster:${baseHex}:${shadowHex}:${seed}:${repeat.join(',')}`;
  let pair = _texCache.get(key);
  if (!pair) {
    const size = 512;
    const rand = mulberry32(seed);
    const cMap = makeCanvas(size, size);
    const ctx = cMap.getContext('2d');
    const cBump = makeCanvas(size, size);
    const bCtx = cBump.getContext('2d');

    const [sr, sg, sb] = hexToRgb(shadowHex);
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, baseHex);
    grad.addColorStop(0.75, baseHex);
    grad.addColorStop(1, shadowHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, size, size);

    // Broad ultra-soft radial trowel sweeps (subtle matte plaster depth, zero oval blotches)
    for (let i = 0; i < 95; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 36 + rand() * 72;
      const bright = rand() > 0.5;
      const rg = ctx.createRadialGradient(x, y, 2, x, y, rad);
      if (bright) {
        rg.addColorStop(0, `rgba(255,250,242,${(0.018 + rand() * 0.018).toFixed(3)})`);
        rg.addColorStop(1, 'rgba(255,250,242,0.0)');
      } else {
        rg.addColorStop(0, `rgba(${sr},${sg},${sb},${(0.022 + rand() * 0.022).toFixed(3)})`);
        rg.addColorStop(1, `rgba(${sr},${sg},${sb},0.0)`);
      }
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();

      const bv = bright ? 156 : 132;
      const bg = bCtx.createRadialGradient(x, y, 2, x, y, rad * 0.8);
      bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.12)`);
      bg.addColorStop(1, `rgba(${bv},${bv},${bv},0.0)`);
      bCtx.fillStyle = bg;
      bCtx.beginPath();
      bCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
      bCtx.fill();
    }

    // Fine mineral speckle
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const dark = rand() > 0.45;
      ctx.fillStyle = dark ? 'rgba(60,48,38,0.035)' : 'rgba(255,255,255,0.045)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    pair = {
      map: finalizeTexture(cMap, { isColor: true, repeat }),
      bumpMap: finalizeTexture(cBump, { isColor: false, repeat }),
    };
    _texCache.set(key, pair);
  }

  return new THREE.MeshStandardMaterial({
    map: pair.map,
    bumpMap: pair.bumpMap,
    bumpScale,
    roughness,
    metalness: 0.0,
  });
}

/**
 * Woven Felt & Scandinavian Pattern Rug (dead-matte roughness 0.95)
 */
export function createWovenRugMaterial({
  baseHex = '#C86D51',
  accentHex = '#F3E5CF',
  trimHex = '#2B3A4E',
  seed = 303,
  roughness = 0.95,
} = {}) {
  const key = `rug:${baseHex}:${accentHex}:${trimHex}:${seed}`;
  let pair = _texCache.get(key);
  if (!pair) {
    const size = 512;
    const rand = mulberry32(seed);
    const cMap = makeCanvas(size, size);
    const ctx = cMap.getContext('2d');
    const cBump = makeCanvas(size, size);
    const bCtx = cBump.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Outer frame border & geometric diamond motif
    ctx.strokeStyle = trimHex;
    ctx.lineWidth = 18;
    ctx.strokeRect(24, 24, size - 48, size - 48);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(48, 48, size - 96, size - 96);

    // Inner diamond weave
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 7;
    const step = 96;
    for (let gy = 96; gy <= size - 96; gy += step) {
      for (let gx = 96; gx <= size - 96; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, gy - 32);
        ctx.lineTo(gx + 32, gy);
        ctx.lineTo(gx, gy + 32);
        ctx.lineTo(gx - 32, gy);
        ctx.closePath();
        ctx.stroke();

        ctx.fillStyle = trimHex;
        ctx.beginPath();
        ctx.arc(gx, gy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Woven warp & weft fiber grain + bump
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 6) {
        const odd = ((x / 6 + y / 4) | 0) % 2 === 0;
        const j = (rand() - 0.5) * 14;
        ctx.fillStyle = odd ? `rgba(255,250,240,${(0.05 + rand() * 0.04).toFixed(3)})` : `rgba(20,14,10,${(0.06 + rand() * 0.04).toFixed(3)})`;
        ctx.fillRect(x, y, 5, 3);
        const bv = clampByte((odd ? 178 : 88) + j);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, 5, 3);
      }
    }

    pair = {
      map: finalizeTexture(cMap, { isColor: true, repeat: [1, 1] }),
      bumpMap: finalizeTexture(cBump, { isColor: false, repeat: [1, 1] }),
    };
    _texCache.set(key, pair);
  }

  return new THREE.MeshStandardMaterial({
    map: pair.map,
    bumpMap: pair.bumpMap,
    bumpScale: 0.032,
    roughness,
    metalness: 0.0,
  });
}

/**
 * Chunky Rib-Knit Wool Blanket (deep tactile V-stitch bump, roughness 0.95)
 */
export function createKnitBlanketMaterial({
  baseHex = '#D98E54',
  stripeHex = '#F5E8D6',
  seed = 404,
  roughness = 0.95,
} = {}) {
  const key = `knit:${baseHex}:${stripeHex}:${seed}`;
  let pair = _texCache.get(key);
  if (!pair) {
    const size = 512;
    const rand = mulberry32(seed);
    const cMap = makeCanvas(size, size);
    const ctx = cMap.getContext('2d');
    const cBump = makeCanvas(size, size);
    const bCtx = cBump.getContext('2d');

    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    // Cozy cream accent stripes near blanket edge
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, 68, size, 28);
    ctx.fillRect(0, 114, size, 12);
    ctx.fillRect(0, size - 96, size, 24);

    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, size, size);

    // Interlocking knitted V-stitches
    const colW = 16;
    const rowH = 14;
    for (let y = 0; y < size + rowH; y += rowH) {
      for (let x = 0; x < size + colW; x += colW) {
        const shade = (rand() - 0.5) * 0.06;
        ctx.strokeStyle = `rgba(255,248,238,${(0.16 + shade).toFixed(3)})`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + 2);
        ctx.lineTo(x + colW * 0.5, y + rowH - 2);
        ctx.lineTo(x + colW - 2, y + 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(28,16,10,0.16)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + colW * 0.5, y);
        ctx.lineTo(x + colW * 0.5, y + rowH);
        ctx.stroke();

        // Matching deep yarn bump
        bCtx.strokeStyle = '#dcdcdc';
        bCtx.lineWidth = 4.5;
        bCtx.beginPath();
        bCtx.moveTo(x + 2, y + 2);
        bCtx.lineTo(x + colW * 0.5, y + rowH - 2);
        bCtx.lineTo(x + colW - 2, y + 2);
        bCtx.stroke();
      }
    }

    pair = {
      map: finalizeTexture(cMap, { isColor: true, repeat: [1.5, 1.5] }),
      bumpMap: finalizeTexture(cBump, { isColor: false, repeat: [1.5, 1.5] }),
    };
    _texCache.set(key, pair);
  }

  return new THREE.MeshStandardMaterial({
    map: pair.map,
    bumpMap: pair.bumpMap,
    bumpScale: 0.042,
    roughness,
    metalness: 0.0,
  });
}

/**
 * Ceramic Subway / Square Glazed Tile (ramen bar & kitchenette backsplash)
 */
export function createCeramicTileMaterial({
  tileHex = '#DCE3E8',
  groutHex = '#5B6470',
  cols = 6,
  rows = 10,
  stagger = true,
  seed = 505,
  roughness = 0.42,
  repeat = [1, 1],
} = {}) {
  const key = `tile:${tileHex}:${groutHex}:${cols}x${rows}:${stagger}:${seed}:${repeat.join(',')}`;
  let pair = _texCache.get(key);
  if (!pair) {
    const size = 512;
    const rand = mulberry32(seed);
    const cMap = makeCanvas(size, size);
    const ctx = cMap.getContext('2d');
    const cBump = makeCanvas(size, size);
    const bCtx = cBump.getContext('2d');

    const [tr, tg, tb] = hexToRgb(tileHex);
    ctx.fillStyle = groutHex;
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(0, 0, size, size);

    const tw = size / cols;
    const th = size / rows;
    const gap = 3.5;

    for (let r = 0; r < rows; r++) {
      const offset = stagger && r % 2 === 1 ? tw * 0.5 : 0;
      for (let c = -1; c <= cols; c++) {
        const x = c * tw + offset + gap * 0.5;
        const y = r * th + gap * 0.5;
        const w = tw - gap;
        const h = th - gap;
        const delta = (rand() - 0.5) * 18;
        ctx.fillStyle = `rgb(${clampByte(tr + delta)},${clampByte(tg + delta)},${clampByte(tb + delta)})`;
        ctx.fillRect(x, y, w, h);

        // Subtle kiln glaze highlight
        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, 'rgba(255,255,255,0.16)');
        grad.addColorStop(1, 'rgba(0,0,0,0.08)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        bCtx.fillStyle = '#e0e0e0';
        bCtx.fillRect(x, y, w, h);
      }
    }

    pair = {
      map: finalizeTexture(cMap, { isColor: true, repeat }),
      bumpMap: finalizeTexture(cBump, { isColor: false, repeat }),
    };
    _texCache.set(key, pair);
  }

  return new THREE.MeshStandardMaterial({
    map: pair.map,
    bumpMap: pair.bumpMap,
    bumpScale: 0.025,
    roughness,
    metalness: 0.04,
  });
}

/**
 * Procedural Framed Art Poster Texture (4 curated mid-century / cozy themes)
 */
export function createWallPosterMaterial(variant = 'moonMountains', seed = 606) {
  const key = `poster:${variant}:${seed}`;
  let tex = _texCache.get(key);
  if (!tex) {
    const w = 256;
    const h = 340;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    if (variant === 'moonMountains') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1B2D4B');
      g.addColorStop(0.65, '#3E5B7C');
      g.addColorStop(1, '#D8A47F');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Warm moon
      ctx.fillStyle = '#FFE4B5';
      ctx.beginPath();
      ctx.arc(w * 0.65, h * 0.28, 36, 0, Math.PI * 2);
      ctx.fill();
      // Layered minimalist ridges
      ctx.fillStyle = '#2B425E';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.64);
      ctx.lineTo(w * 0.36, h * 0.45);
      ctx.lineTo(w * 0.72, h * 0.62);
      ctx.lineTo(w, h * 0.5);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#18263A';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.78);
      ctx.lineTo(w * 0.48, h * 0.60);
      ctx.lineTo(w, h * 0.74);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    } else if (variant === 'botanical') {
      ctx.fillStyle = '#F2E8D8';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#D98E54';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.42, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2D5242';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.45, h * 0.88);
      ctx.quadraticCurveTo(w * 0.48, h * 0.5, w * 0.56, h * 0.22);
      ctx.stroke();
      ctx.fillStyle = '#3B6E56';
      for (let i = 0; i < 5; i++) {
        const ly = h * (0.30 + i * 0.11);
        const side = i % 2 === 0 ? 1 : -1;
        ctx.save();
        ctx.translate(w * 0.5 + side * 6, ly);
        ctx.rotate(side * 0.55);
        ctx.beginPath();
        ctx.ellipse(side * 28, 0, 32, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (variant === 'ramenMenu') {
      ctx.fillStyle = '#1F242D';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#E6B87A';
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      // Stylized bowl emblem + warm price bars
      ctx.fillStyle = '#F07148';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.34, 48, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#F7DFB2';
      ctx.fillRect(w * 0.3, h * 0.30, w * 0.4, 10);
      ctx.fillStyle = '#E8D5B7';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(42, h * 0.56 + i * 28, w - 84 - (i % 2) * 28, 9);
      }
    } else {
      // Mid-century warm sun & arches
      ctx.fillStyle = '#F0E4D2';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#C85E42';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.34, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B425E';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.88, 84, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#E2A858';
      ctx.fillRect(w * 0.18, h * 0.54, w * 0.64, 14);
    }

    // Subtle paper mat border
    ctx.strokeStyle = '#FAF3E7';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);

    tex = finalizeTexture(c, { isColor: true, repeat: [1, 1] });
    _texCache.set(key, tex);
  }

  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.0,
  });
}

/**
 * Custom GLSL Animated Rain-Streaked Window Shader (Night Bokeh + Falling Rain + Droplets)
 */
export function createRainWindowMaterial({
  skyTop = '#0C1730',
  skyBottom = '#1E345A',
  bokehWarm = '#FFAE52',
  bokehCool = '#5CC4FF',
  rainIntensity = 1.0,
  daylight = false,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSkyTop: { value: new THREE.Color(skyTop) },
      uSkyBottom: { value: new THREE.Color(skyBottom) },
      uBokehWarm: { value: new THREE.Color(bokehWarm) },
      uBokehCool: { value: new THREE.Color(bokehCool) },
      uRainIntensity: { value: rainIntensity },
      uDaylight: { value: daylight ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSkyTop;
      uniform vec3 uSkyBottom;
      uniform vec3 uBokehWarm;
      uniform vec3 uBokehCool;
      uniform float uRainIntensity;
      uniform float uDaylight;
      varying vec2 vUv;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float rainLayer(vec2 uv, float scaleX, float scaleY, float speed, float t) {
        vec2 st = uv * vec2(scaleX, scaleY);
        float colId = floor(st.x);
        float colRand = hash21(vec2(colId, scaleX));
        st.y += t * speed * (0.75 + 0.5 * colRand) + colRand * 17.0;
        vec2 cell = floor(st);
        vec2 f = fract(st) - 0.5;
        float h = hash21(cell + vec2(colId, 1.7));
        float xShift = (h - 0.5) * 0.55;
        float yHead = sin(t * 1.8 + h * 6.2831) * 0.18;
        vec2 d = vec2((f.x - xShift) * 2.2, (f.y - yHead) * 0.72);
        float drop = smoothstep(0.24, 0.03, length(d));
        // Trailing wet streak above droplet
        float streakX = smoothstep(0.11, 0.01, abs(f.x - xShift));
        float streakY = smoothstep(-0.1, 0.45, f.y - yHead) * smoothstep(0.55, 0.05, f.y - yHead);
        return clamp(drop + streakX * streakY * 0.48, 0.0, 1.0) * step(0.25, h);
      }

      void main() {
        vec2 uv = vUv;
        // Twilight or golden sunlit sky gradient
        vec3 col = mix(uSkyBottom, uSkyTop, smoothstep(0.0, 1.0, uv.y));

        if (uDaylight < 0.5) {
          // Distant city skyline silhouette along lower third
          float bx = floor(uv.x * 11.0);
          float bh = 0.14 + 0.24 * hash21(vec2(bx, 3.1));
          float building = step(uv.y, bh);
          col = mix(col, uSkyTop * 0.45, building * 0.75);

          // Tiny distant apartment windows inside skyline
          vec2 winGrid = fract(vec2(uv.x * 33.0, uv.y * 28.0));
          float winCell = hash21(floor(vec2(uv.x * 33.0, uv.y * 28.0)));
          float litWin = step(0.66, winCell) * step(0.25, winGrid.x) * step(winGrid.x, 0.75)
                       * step(0.28, winGrid.y) * step(winGrid.y, 0.72) * building * step(0.05, uv.y);
          col += mix(uBokehWarm, uBokehCool, step(0.84, winCell)) * litWin * 0.62;

          // Soft dreamy bokeh orbs out in the rainy street
          for (int i = 0; i < 6; i++) {
            float fi = float(i);
            vec2 center = vec2(
              fract(0.14 + fi * 0.173 + sin(uTime * 0.15 + fi) * 0.015),
              0.18 + 0.42 * fract(fi * 0.39 + 0.11)
            );
            float r = 0.055 + 0.035 * fract(fi * 0.61);
            float dist = length((uv - center) * vec2(1.15, 1.0));
            float orb = smoothstep(r, r * 0.18, dist);
            vec3 bCol = (mod(fi, 2.0) < 0.5) ? uBokehWarm : uBokehCool;
            float pulse = 0.85 + 0.15 * sin(uTime * 1.4 + fi * 2.1);
            col += bCol * orb * 0.34 * pulse;
          }

          // Falling rain streaks across glass
          if (uRainIntensity > 0.01) {
            float r1 = rainLayer(uv, 16.0, 5.5, 1.35, uTime);
            float r2 = rainLayer(uv + vec2(0.37, 0.12), 28.0, 8.0, 2.05, uTime);
            float diag = sin((uv.x * 46.0 + uv.y * 14.0) + uTime * 9.5) * 0.5 + 0.5;
            float fineRain = pow(diag, 10.0) * 0.14;
            vec3 rainTint = mix(vec3(0.68, 0.86, 1.0), uBokehWarm, 0.22);
            col += rainTint * ((r1 * 0.52 + r2 * 0.36 + fineRain) * uRainIntensity);
          }

          // Subtle diagonal glass condensation reflection
          float sheen = smoothstep(0.18, 0.0, abs((uv.x * 0.8 + uv.y * 0.6) - 0.72));
          col += vec3(0.45, 0.68, 0.95) * sheen * 0.12;
        } else {
          // Warm golden sunlit sky + soft drifting clouds + leafy bokeh
          float sunDist = length((uv - vec2(0.72, 0.78)) * vec2(1.2, 1.0));
          col += vec3(1.0, 0.92, 0.70) * smoothstep(0.55, 0.0, sunDist) * 0.85;
          float cloud = smoothstep(0.35, 0.78, sin(uv.x * 6.0 + uTime * 0.18) * 0.5 + 0.5)
                      * smoothstep(0.42, 0.82, uv.y);
          col = mix(col, vec3(1.0, 0.97, 0.91), cloud * 0.35);
          // Warm diagonal sunbeam glow across pane
          float beam = smoothstep(0.32, 0.0, abs((uv.x * 0.65 - uv.y * 0.55) + 0.12));
          col += vec3(1.0, 0.90, 0.68) * beam * 0.28;
        }

        // Frame edge vignette for recessed glass depth
        float edge = smoothstep(0.0, 0.09, uv.x) * smoothstep(1.0, 0.91, uv.x)
                   * smoothstep(0.0, 0.09, uv.y) * smoothstep(1.0, 0.91, uv.y);
        col *= mix(0.68, 1.0, edge);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Custom GLSL Glowing Code / Cozy Workspace Monitor Shader (Zero Brand Logos!)
 */
export function createMonitorShaderMaterial({
  bgHex = '#10192B',
  accentA = '#5EEAD4',
  accentB = '#FFB454',
  accentC = '#A78BFA',
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 1.0 },
      uBg: { value: new THREE.Color(bgHex) },
      uAccentA: { value: new THREE.Color(accentA) },
      uAccentB: { value: new THREE.Color(accentB) },
      uAccentC: { value: new THREE.Color(accentC) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPower;
      uniform vec3 uBg;
      uniform vec3 uAccentA;
      uniform vec3 uAccentB;
      uniform vec3 uAccentC;
      varying vec2 vUv;

      float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

      void main() {
        vec2 uv = vUv;
        vec3 col = uBg;

        // Top minimal window bar (no OS trademarks)
        float topBar = step(0.88, uv.y);
        col = mix(col, uBg * 1.45 + vec3(0.03, 0.05, 0.09), topBar);

        // Left sidebar panel
        float sidebar = step(uv.x, 0.24) * (1.0 - topBar);
        col = mix(col, uBg * 0.78, sidebar);

        // Sidebar file tree lines
        if (sidebar > 0.5) {
          float sy = floor((1.0 - uv.y) * 14.0);
          float fy = fract((1.0 - uv.y) * 14.0);
          float lineLen = 0.08 + 0.11 * hash(sy + 4.0);
          float bar = step(0.30, fy) * step(fy, 0.62) * step(0.04, uv.x) * step(uv.x, 0.04 + lineLen);
          col = mix(col, uAccentA * 0.7, bar * 0.55);
        }

        // Scrolling crisp syntax-highlighted code lines in main editor pane
        if (uv.x > 0.27 && uv.x < 0.72 && uv.y > 0.14 && uv.y < 0.84) {
          float scroll = uTime * 0.45;
          float rowF = (0.84 - uv.y) * 11.0 + scroll;
          float row = floor(rowF);
          float fy = fract(rowF);
          float indent = 0.29 + 0.04 * floor(hash(row * 1.7) * 3.0);
          float tok1 = indent + 0.08 + 0.06 * hash(row * 3.1);
          float tok2 = tok1 + 0.11 + 0.14 * hash(row * 5.3);
          float inLine = step(0.24, fy) * step(fy, 0.72) * step(0.14, hash(row * 9.7));

          if (inLine > 0.5) {
            if (uv.x > indent && uv.x < tok1) {
              col = mix(col, uAccentC * 1.25, 0.96);
            } else if (uv.x > tok1 + 0.015 && uv.x < min(tok2, 0.70)) {
              vec3 cTok = (hash(row * 2.3) > 0.45) ? uAccentA * 1.2 : uAccentB * 1.25;
              col = mix(col, cTok, 0.96);
            }
          }
        }

        // Right-side stylized mini telemetry / preview pane
        if (uv.x > 0.75 && uv.x < 0.94 && uv.y > 0.20 && uv.y < 0.82) {
          col = mix(col, uBg * 1.35 + vec3(0.03, 0.06, 0.11), 0.75);
          float barIdx = floor((uv.x - 0.76) * 28.0);
          float barH = 0.24 + 0.34 * (0.5 + 0.5 * sin(barIdx * 1.4 + uTime * 1.6));
          float barMask = step(uv.y, barH) * step(0.24, uv.y) * step(0.2, fract((uv.x - 0.76) * 28.0));
          col = mix(col, mix(uAccentA, uAccentB, barIdx / 5.0), barMask * 0.9);
        }

        // Bottom live audio/waveform status strip
        if (uv.y < 0.12 && uv.y > 0.03 && uv.x > 0.27 && uv.x < 0.94) {
          float wave = 0.075 + 0.025 * sin(uv.x * 36.0 - uTime * 4.5) * sin(uv.x * 11.0 + uTime * 1.8);
          float glow = smoothstep(0.018, 0.003, abs(uv.y - wave));
          col += uAccentB * glow * 1.15;
        }

        // Subtle warm screen vignette + scanline shimmer
        float scan = 0.96 + 0.04 * sin(uv.y * 120.0);
        float vig = smoothstep(0.0, 0.07, uv.x) * smoothstep(1.0, 0.93, uv.x)
                  * smoothstep(0.0, 0.07, uv.y) * smoothstep(1.0, 0.93, uv.y);
        col *= scan * mix(0.82, 1.18, vig) * uPower;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Volumetric Warm Lamp / Sunbeam Halo Cone Shader (Soft Fresnel + Height Attenuation)
 */
export function createLampHaloMaterial({
  colorHex = '#FFB454',
  opacity = 0.24,
} = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uPower: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uPower;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        // vUv.y = 1 at lamp shade apex, 0 at floor/desk skirt
        float vertFade = pow(smoothstep(0.0, 0.85, vUv.y), 1.25) * smoothstep(1.0, 0.90, vUv.y);
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vViewPos);
        float edgeSoft = pow(abs(dot(n, v)), 1.35);
        float alpha = vertFade * edgeSoft * uOpacity * uPower;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/**
 * Simple seeded cloth-bound book spine material
 */
export function createBookMaterial(hex, seed = 707) {
  const key = `book:${hex}:${seed}`;
  let tex = _texCache.get(key);
  if (!tex) {
    const c = makeCanvas(64, 128);
    const ctx = c.getContext('2d');
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, 64, 128);
    // Subtle cloth weave tint + gold/cream foil spine bands
    ctx.fillStyle = 'rgba(255,246,225,0.65)';
    ctx.fillRect(0, 18, 64, 4);
    ctx.fillRect(0, 26, 64, 2);
    ctx.fillRect(0, 102, 64, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, 0, 7, 128);
    ctx.fillRect(57, 0, 7, 128);
    tex = finalizeTexture(c, { isColor: true, repeat: [1, 1] });
    _texCache.set(key, tex);
  }
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.0,
  });
}
