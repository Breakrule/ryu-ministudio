/**
 * fx.js — stateless, seek-safe pixel effects. Every function is a pure function of time:
 * no carried state, no Math.random (seeded mulberry32), so any frame renders identically.
 *
 *   Particles : emitParticles + PARTICLE_PRESETS (burst, confetti, sparks, dust, coinBurst, stars, embers, smoke, bubbles)
 *   Impact    : drawShockwave, drawSpeedLines, drawSunburst, flashFrame, drawImpactStar
 *   Trails    : drawTrail, ditherKeep
 *   Post      : postCRT (scanlines + dither vignette + fringe), glitchRGB, drawMosaic, disintegrate, paletteCycle
 *
 * Pixel-medium law: no alpha-smooth glow. Fades are done by ordered-dither dropout (`ditherKeep`).
 */

import { bayerThreshold, clamp01, easeOutCubic, hexToU32, lerp, mulberry32, parseHex, VIRTUAL_H, VIRTUAL_W } from "./pixel-renderer.js";

/** Ordered-dither fade: returns true if pixel (x,y) survives at visibility `keep` (0..1). */
export function ditherKeep(x, y, keep) {
  if (keep >= 0.999) return true;
  if (keep <= 0.001) return false;
  return keep > bayerThreshold(x | 0, y | 0);
}

// ───────────────────────── particles ─────────────────────────

/**
 * Preset particle configs. Override any field via `{ ...PARTICLE_PRESETS.burst, x, y, colors }`.
 * Fields: count, seed, colors[], angle (rad, 0=right), spread (rad), speed:[min,max] px/s, gravity px/s²,
 * drag 1/s, life:[min,max] s, size:[min,max] px, shape ('square'|'plus'|'dot'|'spark'), spin, twinkle
 */
export const PARTICLE_PRESETS = {
  burst: { count: 28, seed: 11, angle: 0, spread: Math.PI * 2, speed: [60, 190], gravity: 90, drag: 2.2, life: [0.45, 0.9], size: [2, 3], shape: "square" },
  confetti: { count: 46, seed: 23, angle: -Math.PI / 2, spread: 1.7, speed: [120, 300], gravity: 240, drag: 1.4, life: [1.1, 1.9], size: [2, 3], shape: "square", spin: true },
  sparks: { count: 20, seed: 5, angle: -Math.PI / 2, spread: 2.2, speed: [90, 260], gravity: 330, drag: 0.8, life: [0.25, 0.6], size: [1, 2], shape: "spark" },
  dust: { count: 12, seed: 3, angle: -Math.PI / 2, spread: 2.9, speed: [14, 54], gravity: -16, drag: 3.0, life: [0.5, 0.95], size: [2, 3], shape: "dot" },
  coinBurst: { count: 14, seed: 41, angle: -Math.PI / 2, spread: 1.5, speed: [140, 260], gravity: 420, drag: 0.4, life: [0.8, 1.2], size: [3, 4], shape: "square", twinkle: true },
  stars: { count: 16, seed: 9, angle: 0, spread: Math.PI * 2, speed: [20, 90], gravity: 0, drag: 1.2, life: [0.6, 1.1], size: [3, 5], shape: "plus", twinkle: true },
  embers: { count: 18, seed: 17, angle: -Math.PI / 2, spread: 0.9, speed: [20, 70], gravity: -30, drag: 0.5, life: [0.9, 1.6], size: [1, 2], shape: "dot", twinkle: true },
  smoke: { count: 10, seed: 31, angle: -Math.PI / 2, spread: 0.7, speed: [10, 28], gravity: -12, drag: 1.1, life: [0.9, 1.5], size: [4, 7], shape: "dot" },
  bubbles: { count: 10, seed: 13, angle: -Math.PI / 2, spread: 0.6, speed: [18, 44], gravity: -22, drag: 0.8, life: [1.0, 1.8], size: [3, 6], shape: "ring" },
};

/**
 * Draw a stateless particle emission started at `t0`. `cfg` = preset + { x, y, colors }.
 * `intensity` multiplies count (use `escalate()` from motion.js for combos).
 */
export function emitParticles(fb, t, t0, cfg, intensity = 1) {
  const tau = t - t0;
  if (tau < 0) return 0;
  const colors = (cfg.colors || ["#FFFFFF"]).map((c) => hexToU32(c));
  const n = Math.max(1, Math.round(cfg.count * intensity));
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    const r = mulberry32(((cfg.seed ?? 1) * 7919 + i * 104729) | 0);
    const life = lerp(cfg.life[0], cfg.life[1], r());
    if (tau > life) continue;
    const ang = (cfg.angle ?? 0) + (r() - 0.5) * (cfg.spread ?? Math.PI * 2);
    const sp = lerp(cfg.speed[0], cfg.speed[1], r());
    const drag = cfg.drag ?? 1;
    const k = drag > 0.001 ? (1 - Math.exp(-drag * tau)) / drag : tau; // integrated drag
    const vx = Math.cos(ang) * sp;
    const vy = Math.sin(ang) * sp;
    const x = (cfg.x ?? 180) + vx * k;
    const y = (cfg.y ?? 320) + vy * k + 0.5 * (cfg.gravity ?? 0) * tau * tau;
    const size = Math.round(lerp(cfg.size[0], cfg.size[1], r()));
    const col = colors[(r() * colors.length) | 0];
    const p = tau / life;
    let keep = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
    if (cfg.twinkle && Math.floor(tau * 18 + i) % 3 === 0) keep *= 0.35;
    plotParticle(fb, Math.round(x), Math.round(y), size, col, cfg.shape || "square", keep, cfg.spin ? Math.floor(tau * 10 + i) % 2 : 0);
    drawn++;
  }
  return drawn;
}

function plotParticle(fb, x, y, s, col, shape, keep, alt) {
  const put = (px, py) => {
    if (ditherKeep(px, py, keep)) fb.setPixel(px, py, col);
  };
  switch (shape) {
    case "dot":
      for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) {
        if (s > 3 && (dx === 0 || dx === s - 1) && (dy === 0 || dy === s - 1)) continue;
        put(x + dx, y + dy);
      }
      break;
    case "plus": {
      const h = Math.max(1, s >> 1);
      for (let d = -h; d <= h; d++) {
        put(x + d, y);
        put(x, y + d);
      }
      break;
    }
    case "spark":
      for (let d = 0; d < s + 1; d++) put(x + d, y - d);
      break;
    case "ring": {
      const r = s;
      for (let a = 0; a < 12; a++) put(Math.round(x + Math.cos((a / 12) * 6.283) * r), Math.round(y + Math.sin((a / 12) * 6.283) * r));
      break;
    }
    default: {
      const w = alt ? Math.max(1, s - 1) : s;
      const h = alt ? s + 1 : s;
      for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) put(x + dx, y + dy);
    }
  }
}

// ───────────────────────── impact FX ─────────────────────────

/** Expanding dotted ring (dither fade). */
export function drawShockwave(fb, cx, cy, tau, o = {}) {
  const dur = o.dur ?? 0.5;
  if (tau < 0 || tau > dur) return;
  const p = tau / dur;
  const r = (o.maxR ?? 90) * easeOutCubic(p);
  const col = hexToU32(o.color || "#FFFFFF");
  const thick = o.thick ?? 2;
  const keep = 1 - p;
  const steps = Math.max(24, Math.round(r * 6));
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    for (let k = 0; k < thick; k++) {
      const x = Math.round(cx + Math.cos(a) * (r - k));
      const y = Math.round(cy + Math.sin(a) * (r - k) * (o.squash ?? 1));
      if (ditherKeep(x, y, keep)) fb.setPixel(x, y, col);
    }
  }
}

/** Radial speed lines from (cx,cy) — manga/arcade "whoosh" feel. Fully deterministic. */
export function drawSpeedLines(fb, t, o = {}) {
  const cx = o.cx ?? VIRTUAL_W / 2;
  const cy = o.cy ?? VIRTUAL_H / 2;
  const count = o.count ?? 22;
  const col = hexToU32(o.color || "#FFFFFF");
  const inner = o.inner ?? 70;
  const outer = o.outer ?? 420;
  const flicker = Math.floor(t * (o.fps ?? 20));
  for (let i = 0; i < count; i++) {
    const r = mulberry32(((o.seed ?? 3) * 977 + i * 131 + flicker * 17) | 0);
    const a = (i / count) * Math.PI * 2 + (r() - 0.5) * 0.2;
    const r0 = inner + r() * (outer - inner) * 0.5;
    const r1 = r0 + 40 + r() * 140;
    fb.drawLine(Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0), Math.round(cx + Math.cos(a) * r1), Math.round(cy + Math.sin(a) * r1), o.color || "#FFFFFF");
  }
}

/** Rotating two-tone sunburst behind a hero (payoff/reward beats). `alpha` via dither 0..1. */
export function drawSunburst(fb, cx, cy, t, o = {}) {
  const rays = o.rays ?? 16;
  const a = hexToU32(o.colorA || "#FFD23F");
  const b = hexToU32(o.colorB || "#FFB02E");
  const rMax = o.rMax ?? 520;
  const keep = o.keep ?? 1;
  const rot = t * (o.speed ?? 0.35);
  const x0 = Math.max(0, Math.floor(cx - rMax));
  const x1 = Math.min(fb.w, Math.ceil(cx + rMax));
  const y0 = Math.max(0, Math.floor(cy - rMax));
  const y1 = Math.min(fb.h, Math.ceil(cy + rMax));
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (!ditherKeep(x, y, keep)) continue;
      const ang = Math.atan2(y - cy, x - cx) - rot;
      const idx = Math.floor(((ang / (Math.PI * 2) + 1) % 1) * rays * 2);
      if (idx % 2 === 0) fb.u32[y * fb.w + x] = a;
      else if (o.both) fb.u32[y * fb.w + x] = b;
    }
  }
}

/** Hard full-frame flash for `frames` frames @60fps starting at t0 (from `startY` down; keep headline clean). */
export function flashFrame(fb, t, t0, o = {}) {
  const frames = o.frames ?? 3;
  const f = Math.floor((t - t0) * 60 + 1e-6);
  if (f < 0 || f >= frames) return false;
  const y0 = o.startY ?? 186;
  const col = hexToU32(o.color || "#FFFFFF");
  const keep = o.invert ? 1 : 1 - f / frames;
  for (let y = y0; y < fb.h; y++) for (let x = 0; x < fb.w; x++) if (ditherKeep(x, y, keep)) fb.u32[y * fb.w + x] = col;
  return true;
}

/** Comic "POW" starburst polygon outline at impact (1–2 frames, 8 points). */
export function drawImpactStar(fb, cx, cy, tau, o = {}) {
  const dur = o.dur ?? 0.18;
  if (tau < 0 || tau > dur) return;
  const p = tau / dur;
  const R = (o.r ?? 38) * (0.6 + 0.4 * easeOutCubic(p));
  const pts = 10;
  const col = o.color || "#FFFFFF";
  let px = null;
  let py = null;
  let fx = null;
  let fy = null;
  for (let i = 0; i <= pts * 2; i++) {
    const rr = i % 2 === 0 ? R : R * 0.55;
    const a = (i / (pts * 2)) * Math.PI * 2 + (o.rot ?? 0);
    const x = Math.round(cx + Math.cos(a) * rr);
    const y = Math.round(cy + Math.sin(a) * rr);
    if (px !== null && ditherKeep(x, y, 1 - p * 0.6)) fb.drawLine(px, py, x, y, col);
    if (fx === null) {
      fx = x;
      fy = y;
    }
    px = x;
    py = y;
  }
}

// ───────────────────────── trails ─────────────────────────

/**
 * Motion trail: calls `drawFn(fb, pos, i, keep)` for `n` ghosts sampled `dt` seconds apart (oldest first).
 * `posFn(t)` must be a pure function returning {x,y,...}. Ghost draw should use `ditherKeep(x,y,keep)` per pixel.
 */
export function drawTrail(fb, t, posFn, drawFn, n = 5, dt = 0.03) {
  for (let i = n; i >= 1; i--) {
    const keep = (1 - i / (n + 1)) * 0.7;
    drawFn(fb, posFn(t - i * dt), i, keep);
  }
}

// ───────────────────────── post / transitions ─────────────────────────

/**
 * Signature CRT-ish post pass. Cheap, pixel-locked:
 *  scan   : darken every other virtual row by this fraction (0 = off)
 *  vig    : dither-vignette strength 0..1
 *  fringe : red channel offset in virtual px at screen edges (0 or 1)
 */
export function postCRT(fb, o = {}) {
  const scan = o.scan ?? 0.1;
  const vig = o.vig ?? 0.35;
  const fringe = o.fringe ?? 1;
  const w = fb.w;
  const h = fb.h;
  const px = fb.u32;
  const src = fringe ? px.slice() : null;
  const cx = w / 2;
  const cy = h / 2;
  const maxD = Math.hypot(cx, cy);
  for (let y = 0; y < h; y++) {
    const darkRow = scan > 0 && (y & 1) === 1;
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let c = px[i];
      const dEdge = Math.hypot(x - cx, y - cy) / maxD;
      if (fringe && dEdge > 0.72) {
        const xr = Math.min(w - 1, Math.max(0, x + (x < cx ? -fringe : fringe)));
        const cr = src[y * w + xr];
        c = (c & 0xffffff00) | (cr & 0xff); // take R from offset sample (little-endian: low byte = R)
      }
      let r = c & 255;
      let g = (c >> 8) & 255;
      let b = (c >> 16) & 255;
      let mul = 1;
      if (darkRow) mul -= scan;
      if (vig > 0 && dEdge > 0.6) {
        const v = clamp01((dEdge - 0.6) / 0.5) * vig;
        if (v > bayerThreshold(x, y)) mul -= 0.28;
      }
      if (mul !== 1) {
        r = (r * mul) | 0;
        g = (g * mul) | 0;
        b = (b * mul) | 0;
      }
      px[i] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
  }
}

/** Horizontal band-shift glitch + RGB split. amount 0..1; deterministic per 1/30s step. */
export function glitchRGB(fb, t, amount = 0.5, seed = 9, o = {}) {
  if (amount <= 0.01) return;
  const w = fb.w;
  const h = fb.h;
  const src = fb.u32.slice();
  const step = Math.floor(t * 30);
  const r = mulberry32((seed * 7919 + step * 31) | 0);
  const bands = 2 + Math.round(amount * 5);
  const y0 = o.startY ?? 186;
  for (let b = 0; b < bands; b++) {
    const by = y0 + Math.floor(r() * (h - y0 - 8));
    const bh = 2 + Math.floor(r() * 14 * amount);
    const dx = Math.round((r() - 0.5) * 36 * amount);
    for (let y = by; y < Math.min(h, by + bh); y++) {
      for (let x = 0; x < w; x++) {
        const sx = (x - dx + w) % w;
        fb.u32[y * w + x] = src[y * w + sx];
      }
    }
  }
  const split = Math.max(1, Math.round(amount * 3));
  for (let y = y0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const xr = Math.min(w - 1, x + split);
      fb.u32[i] = (fb.u32[i] & 0xffffff00) | (fb.u32[y * w + xr] & 0xff);
    }
  }
}

/** Mosaic/pixelate a rectangle (transitions: big blocks → 1 px). `block` integer ≥ 1. */
export function drawMosaic(fb, block, rect = null) {
  const b = Math.max(1, Math.round(block));
  if (b <= 1) return;
  const [rx, ry, rw, rh] = rect || [0, 0, fb.w, fb.h];
  const src = fb.u32.slice();
  for (let y = ry; y < ry + rh; y += b) {
    for (let x = rx; x < rx + rw; x += b) {
      const sx = Math.min(fb.w - 1, x + (b >> 1));
      const sy = Math.min(fb.h - 1, y + (b >> 1));
      const c = src[sy * fb.w + sx];
      for (let yy = y; yy < Math.min(ry + rh, y + b); yy++) for (let xx = x; xx < Math.min(rx + rw, x + b); xx++) fb.u32[yy * fb.w + xx] = c;
    }
  }
}

/**
 * Disintegrate: pixels inside `rect` fly away as progress p goes 0→1. `bgHex` fills the vacated area.
 * Call AFTER drawing the object. Pure per-pixel seeded; p=0 is untouched.
 */
export function disintegrate(fb, rect, p, bgHex, seed = 4, o = {}) {
  if (p <= 0) return;
  const [rx, ry, rw, rh] = rect;
  const bg = hexToU32(bgHex);
  const src = fb.u32.slice();
  const w = fb.w;
  const dirX = o.dirX ?? 1;
  const dirY = o.dirY ?? -0.6;
  for (let y = ry; y < ry + rh; y++) {
    for (let x = rx; x < rx + rw; x++) {
      if (x < 0 || y < 0 || x >= w || y >= fb.h) continue;
      const c = src[y * w + x];
      if (c === bg) continue;
      const r = mulberry32((seed * 99991 + y * 7919 + x * 104729) | 0);
      const delay = ((x - rx) / rw) * 0.45 * (o.sweep ?? 1) + r() * 0.25;
      const q = clamp01((p - delay) / 0.45);
      fb.u32[y * w + x] = bg;
      if (q >= 1) continue;
      const nx = Math.round(x + (dirX * 30 + (r() - 0.5) * 50) * q);
      const ny = Math.round(y + (dirY * 30 - 12 + (r() - 0.5) * 40) * q + 40 * q * q);
      if (ditherKeep(nx, ny, 1 - q)) fb.setPixel(nx, ny, c);
    }
  }
}

/** Rotate a colour ramp by `t*speed` steps → palette cycling for water/fire/neon without redraw. */
export function paletteCycle(ramp, t, speed = 4) {
  const n = ramp.length;
  const k = Math.floor(t * speed) % n;
  return ramp.map((_, i) => ramp[(i + k) % n]);
}

/** Convenience: lerp two hex colours (for flashes / day-night grading) → hex. */
export function mixHex(a, b, t) {
  const A = parseHex(a);
  const B = parseHex(b);
  const f = (i) => Math.round(lerp(A[i], B[i], clamp01(t))).toString(16).padStart(2, "0");
  return `#${f(0)}${f(1)}${f(2)}`;
}
