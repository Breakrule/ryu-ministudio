// Painted-3D Procedural Texture, Painterly Material & Dual Ink Outline Engine
import * as THREE from "three";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";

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

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)];
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbaShift([r, g, b], dr, dg, db, a) {
  return `rgba(${clampByte(r + dr)},${clampByte(g + dg)},${clampByte(b + db)},${a})`;
}

const texCache = new Map();

/**
 * Generates deterministic procedural gouache/painted 512x512 CanvasTextures
 * so every background wall, floor, desk, locker, prop, and outfit reads as
 * hand-painted textured 3D instead of sterile flat WebGL color.
 */
export function makePaintedTexture(kind, baseHex, opts = {}) {
  const {
    seed = 1337,
    size = 512,
    repeat = [1, 1],
    strokeStrength = 1.0,
    groutHex = "#6c7486",
    tiles = 4,
    text = null,
    subtext = null,
  } = opts;

  const key = JSON.stringify({ kind, baseHex, seed, size, repeat, strokeStrength, groutHex, tiles, text, subtext });
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const rng = mulberry32(seed);
  const rgb = hexToRgb(baseHex);

  // Base gouache fill
  ctx.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  ctx.fillRect(0, 0, size, size);

  const addBrushStrokes = (count, minW, maxW, minH, maxH, delta, alphaMax, angleSpread = 0.25) => {
    for (let i = 0; i < count; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const w = minW + rng() * (maxW - minW);
      const h = minH + rng() * (maxH - minH);
      const sign = rng() > 0.5 ? 1 : -1;
      const d = sign * (0.35 + rng() * 0.65) * delta * strokeStrength;
      const warm = (rng() - 0.5) * 6 * strokeStrength;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rng() - 0.5) * angleSpread);
      ctx.fillStyle = rgbaShift(rgb, d + warm, d, d - warm, 0.08 + rng() * alphaMax);
      ctx.beginPath();
      ctx.roundRect(-w * 0.5, -h * 0.5, w, h, Math.min(w, h) * 0.42);
      ctx.fill();
      ctx.restore();
    }
  };

  const addPaperTooth = (count, delta = 12, alpha = 0.06) => {
    for (let i = 0; i < count; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 1 + rng() * 2.5;
      const d = (rng() > 0.5 ? 1 : -1) * delta * strokeStrength;
      ctx.fillStyle = rgbaShift(rgb, d, d, d, alpha);
      ctx.fillRect(x, y, r, r);
    }
  };

  if (kind === "plaster") {
    addBrushStrokes(210, size * 0.14, size * 0.42, size * 0.04, size * 0.14, 14, 0.14, 0.4);
    addBrushStrokes(90, size * 0.06, size * 0.18, size * 0.02, size * 0.06, 18, 0.10, 0.9);
    // Subtle vertical ambient gradient (slightly cooler/darker near floor & ceiling seams)
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0.0, "rgba(18,22,34,0.10)");
    grad.addColorStop(0.12, "rgba(0,0,0,0)");
    grad.addColorStop(0.88, "rgba(0,0,0,0)");
    grad.addColorStop(1.0, "rgba(18,22,34,0.14)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    addPaperTooth(900, 10, 0.05);
  } else if (kind === "wood") {
    addBrushStrokes(140, size * 0.35, size * 0.95, 6, 26, 18, 0.16, 0.06);
    // Flowing painted wood grain lines
    for (let i = 0; i < 42; i++) {
      const y0 = rng() * size;
      const d = (rng() > 0.4 ? -1 : 1) * (16 + rng() * 14) * strokeStrength;
      ctx.strokeStyle = rgbaShift(rgb, d, d * 0.9, d * 0.7, 0.22);
      ctx.lineWidth = 1.5 + rng() * 3.5;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      const amp = 3 + rng() * 9;
      ctx.bezierCurveTo(size * 0.33, y0 + amp, size * 0.66, y0 - amp, size, y0 + (rng() - 0.5) * 6);
      ctx.stroke();
    }
    addPaperTooth(600, 10, 0.05);
  } else if (kind === "tile") {
    const step = size / tiles;
    for (let gy = 0; gy < tiles; gy++) {
      for (let gx = 0; gx < tiles; gx++) {
        const d = (rng() - 0.5) * 14 * strokeStrength;
        ctx.fillStyle = rgbaShift(rgb, d, d, d + 2, 1.0);
        ctx.fillRect(gx * step, gy * step, step, step);
        // Inner painterly brush wash per tile
        for (let k = 0; k < 6; k++) {
          const td = (rng() - 0.5) * 14 * strokeStrength;
          ctx.fillStyle = rgbaShift(rgb, td, td, td, 0.14);
          ctx.fillRect(
            gx * step + rng() * step * 0.5,
            gy * step + rng() * step * 0.5,
            step * (0.25 + rng() * 0.45),
            step * (0.12 + rng() * 0.3)
          );
        }
      }
    }
    // Soft painted grout seams
    ctx.strokeStyle = groutHex;
    ctx.lineWidth = Math.max(2, Math.round(size * 0.008));
    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    addPaperTooth(700, 9, 0.045);
  } else if (kind === "metal") {
    addBrushStrokes(180, 10, 38, size * 0.25, size * 0.85, 14, 0.13, 0.05);
    // Subtle vertical panel highlight + edge wear
    const grad = ctx.createLinearGradient(0, 0, size, 0);
    grad.addColorStop(0, "rgba(15,20,32,0.12)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.06)");
    grad.addColorStop(0.75, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(15,20,32,0.14)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    addPaperTooth(500, 8, 0.04);
  } else if (kind === "fabric") {
    addBrushStrokes(220, 18, 68, 14, 48, 13, 0.13, 0.8);
    addPaperTooth(900, 11, 0.055);
  } else if (kind === "skin") {
    addBrushStrokes(90, 32, 96, 26, 76, 8, 0.09, 0.7);
    addPaperTooth(450, 6, 0.035);
  } else if (kind === "grass") {
    addBrushStrokes(320, 28, 120, 12, 42, 22, 0.18, 0.55);
    addBrushStrokes(140, 6, 16, 24, 58, 24, 0.16, 0.25);
    addPaperTooth(800, 12, 0.05);
  } else if (kind === "asphalt") {
    addBrushStrokes(240, 20, 85, 16, 65, 14, 0.14, 1.2);
    addPaperTooth(2000, 18, 0.09);
  } else if (kind === "chalkboard") {
    // Deep forest chalkboard with chalk eraser dust clouds
    addBrushStrokes(180, 40, 160, 20, 90, 14, 0.14, 0.3);
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = `rgba(235,244,236,${0.015 + rng() * 0.035})`;
      ctx.beginPath();
      ctx.ellipse(rng() * size, rng() * size, 30 + rng() * 90, 14 + rng() * 40, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Lesson title & DNA helix
    ctx.fillStyle = "rgba(244,248,242,0.92)";
    ctx.font = `800 ${Math.round(size * 0.088)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText(text || "BIOLOGY FINAL", size * 0.06, size * 0.22);
    ctx.font = `600 ${Math.round(size * 0.048)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillStyle = "rgba(232,242,235,0.82)";
    ctx.fillText(subtext || "10:00 - 11:30", size * 0.06, size * 0.32);
    ctx.font = `700 ${Math.round(size * 0.042)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText("NO PHONES.  NO TALKING.", size * 0.06, size * 0.84);
    ctx.fillText("Good luck!", size * 0.66, size * 0.56);
    // Chalk DNA double helix on right side
    ctx.strokeStyle = "rgba(240,248,242,0.82)";
    ctx.lineWidth = Math.max(2, size * 0.007);
    const x0 = size * 0.56;
    const x1 = size * 0.94;
    const yc = size * 0.34;
    const amp = size * 0.075;
    for (let phase = 0; phase < 2; phase++) {
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const u = i / 48;
        const px = x0 + (x1 - x0) * u;
        const py = yc + Math.sin(u * Math.PI * 5 + phase * Math.PI) * amp;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    for (let i = 3; i < 46; i += 4) {
      const u = i / 48;
      const px = x0 + (x1 - x0) * u;
      const yA = yc + Math.sin(u * Math.PI * 5) * amp;
      const yB = yc + Math.sin(u * Math.PI * 5 + Math.PI) * amp;
      ctx.beginPath();
      ctx.moveTo(px, yA);
      ctx.lineTo(px, yB);
      ctx.stroke();
    }
  } else if (kind === "paper") {
    addBrushStrokes(90, 40, 140, 20, 70, 7, 0.08, 0.3);
    addPaperTooth(500, 7, 0.04);
  } else if (kind === "brick") {
    // Hand-painted brick courses with subtle value variation & mortar seams
    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    ctx.fillStyle = groutHex || "#4d4a46";
    ctx.fillRect(0, 0, size, size);
    const gap = Math.max(4, Math.round(size * 0.011));
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const d = (rng() - 0.5) * 26 * strokeStrength;
        const wrm = (rng() - 0.5) * 10 * strokeStrength;
        ctx.fillStyle = rgbaShift(rgb, d + wrm, d * 0.8, d * 0.6, 1.0);
        const bx = c * cw + offset + gap * 0.5;
        const by = r * rh + gap * 0.5;
        ctx.beginPath();
        ctx.roundRect(bx, by, cw - gap, rh - gap, 4);
        ctx.fill();
      }
    }
    addBrushStrokes(90, 24, 90, 10, 28, 12, 0.10, 0.15);
    addPaperTooth(700, 12, 0.055);
  } else if (kind === "concrete") {
    addBrushStrokes(260, 24, 130, 18, 86, 18, 0.16, 0.7);
    addPaperTooth(1600, 16, 0.075);
  } else if (kind === "carpet") {
    addBrushStrokes(280, 14, 52, 14, 52, 14, 0.14, 1.5);
    addPaperTooth(2200, 14, 0.085);
  } else if (kind === "wallpaper") {
    addBrushStrokes(140, 36, 120, 18, 60, 10, 0.10, 0.2);
    // Subtle vertical painted stripe wallpaper motif
    const stripes = 8;
    const sw = size / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = rgbaShift(rgb, i % 2 === 0 ? 10 : -10, i % 2 === 0 ? 10 : -10, i % 2 === 0 ? 10 : -10, 0.24);
      ctx.fillRect(i * sw, 0, sw * 0.45, size);
    }
    addPaperTooth(650, 8, 0.045);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  texCache.set(key, tex);
  return tex;
}

/**
 * Creates a soft painted 3D Lambert material with baked gouache texture.
 */
export function makePaintedMat(kind, colorHex, opts = {}) {
  const {
    seed = 1337,
    repeat = [1, 1],
    strokeStrength = 1.0,
    groutHex = "#6c7486",
    tiles = 4,
    text = null,
    subtext = null,
    emissive = 0x000000,
    emissiveIntensity = 0.0,
    side = THREE.FrontSide,
    transparent = false,
    opacity = 1.0,
    toneMapped = true,
  } = opts;

  const map = makePaintedTexture(kind, colorHex, {
    seed,
    repeat,
    strokeStrength,
    groutHex,
    tiles,
    text,
    subtext,
  });

  return new THREE.MeshLambertMaterial({
    color: 0xffffff,
    map,
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
    side,
    transparent,
    opacity,
    toneMapped,
  });
}

/**
 * Creates crisp printed CanvasTexture decals (exam sheet, LOCKDOWN poster, EXIT sign, name tag, door signs).
 */
export function makeCanvasDecal(w, h, drawFn, opts = {}) {
  const { cw = 512, ch = Math.round((512 * h) / w), emissive = false, emissiveIntensity = 0.0, transparent = false } = opts;
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  drawFn(c.getContext("2d"), cw, ch);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = emissive
    ? new THREE.MeshBasicMaterial({ map: tex, transparent, toneMapped: false })
    : new THREE.MeshLambertMaterial({
        map: tex,
        transparent,
        emissive: emissiveIntensity > 0 ? new THREE.Color(0xffffff) : new THREE.Color(0x000000),
        emissiveMap: emissiveIntensity > 0 ? tex : null,
        emissiveIntensity,
      });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}

/**
 * Factory creating shared resolution-aware ink line & silhouette outline helpers.
 */
export function createInkKit({ width = 1080, height = 1920, inkHex = 0x10131a, defaultLineW = 2.8 } = {}) {
  const res = new THREE.Vector2(width, height);
  const inkColor = new THREE.Color(inkHex);
  const lineMats = [];
  const hullMats = [];

  function setResolution(w, h) {
    res.set(w, h);
    for (const m of lineMats) m.resolution.set(w, h);
    for (const m of hullMats) m.uniforms.res.value.set(w, h);
  }

  function makeLineMat(px = defaultLineW, color = inkHex, extra = {}) {
    const m = new LineMaterial({
      color,
      linewidth: px,
      worldUnits: false,
      ...extra,
    });
    m.resolution.copy(res);
    lineMats.push(m);
    return m;
  }

  // Pixel-locked screen-space inverted-hull silhouette outline (BackSide)
  function makeHullMat(px = defaultLineW, color = inkColor) {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: false,
      depthWrite: true,
      uniforms: {
        px: { value: px },
        res: { value: res.clone() },
        ink: { value: color.clone() },
      },
      vertexShader: `
        uniform float px;
        uniform vec2 res;
        void main() {
          vec4 clipPos = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          vec3 viewNorm = normalize(normalMatrix * normal);
          vec2 clipNorm = (projectionMatrix * vec4(viewNorm, 0.0)).xy;
          float len = length(clipNorm);
          if (len > 1e-5) {
            vec2 offset = (clipNorm / len) * (px * 2.0 / res) * clipPos.w;
            clipPos.xy += offset;
          }
          gl_Position = clipPos;
        }
      `,
      fragmentShader: `
        uniform vec3 ink;
        void main() {
          gl_FragColor = vec4(ink, 1.0);
        }
      `,
    });
    hullMats.push(m);
    return m;
  }

  function addEdges(mesh, { lineW = defaultLineW, edgeAngle = 28, color = inkHex } = {}) {
    const eg = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(mesh.geometry, edgeAngle));
    const ls = new LineSegments2(eg, makeLineMat(lineW, color));
    ls.renderOrder = 2;
    mesh.add(ls);
    mesh.userData.edges = ls;
    return ls;
  }

  function addHull(mesh, { lineW = defaultLineW, color = inkColor } = {}) {
    const h = new THREE.Mesh(mesh.geometry, makeHullMat(lineW, color));
    h.castShadow = false;
    h.receiveShadow = false;
    mesh.add(h);
    mesh.userData.hull = h;
    return h;
  }

  function part(geo, mat, opts = {}) {
    const {
      pos = [0, 0, 0],
      rot = null,
      scale = null,
      edges = false,
      hull = false,
      edgeAngle = 28,
      lineW = defaultLineW,
      castShadow = true,
      receiveShadow = true,
      parent = null,
      name = "",
    } = opts;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scale) {
      if (typeof scale === "number") m.scale.setScalar(scale);
      else m.scale.set(scale[0], scale[1], scale[2]);
    }
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    if (name) m.name = name;
    if (edges) addEdges(m, { lineW, edgeAngle });
    if (hull) addHull(m, { lineW });
    if (parent) parent.add(m);
    return m;
  }

  return {
    res,
    inkColor,
    setResolution,
    makeLineMat,
    makeHullMat,
    addEdges,
    addHull,
    part,
    makePaintedTexture,
    makePaintedMat,
    makeCanvasDecal,
  };
}
