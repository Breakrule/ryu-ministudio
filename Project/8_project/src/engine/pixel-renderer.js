/**
 * 8-Bit Science Explainer — Deterministic 360x640 Bayer-Dithered Pixel Engine
 *
 * Measured directly from the target corpus (1080x1920 @ 60fps = 3x nearest-neighbor
 * upscale of a 360x640 logical pixel canvas with 4x4 ordered Bayer dithering and
 * 1-virtual-pixel dark ink outlines).
 *
 * HyperFrames contract compliant:
 * - Zero Date.now(), zero unseeded Math.random(), zero requestAnimationFrame.
 * - Pure function of timeline time `t` via `hf-seek`.
 */

export const VIRTUAL_W = 360;
export const VIRTUAL_H = 640;

// Classic 4x4 ordered Bayer threshold matrix normalized to [0, 1)
const BAYER_4X4 = [
  [0 / 16, 8 / 16, 2 / 16, 10 / 16],
  [12 / 16, 4 / 16, 14 / 16, 6 / 16],
  [3 / 16, 11 / 16, 1 / 16, 9 / 16],
  [15 / 16, 7 / 16, 13 / 16, 5 / 16],
];

// Coarse 2x2 ordered Bayer matrix (produces the 2-vpx checkerboard texture measured at 6px@1080p)
const BAYER_2X2 = [
  [0 / 4, 2 / 4],
  [3 / 4, 1 / 4],
];

/** Deterministic PRNG (mulberry32). */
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

/** Pure math & easing helpers (seek-safe). */
export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : clamp01((v - a) / (b - a)));
export const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
export const easeInCubic = (t) => {
  const x = clamp01(t);
  return x * x * x;
};
export const easeOutBack = (t, overshoot = 1.70158) => {
  const x = clamp01(t) - 1;
  return 1 + (overshoot + 1) * x * x * x + overshoot * x * x;
};
export const easeOutExpo = (t) => {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
};
export const seg = (t, start, dur, ease = easeInOutCubic) =>
  ease(clamp01((t - start) / Math.max(0.0001, dur)));

/**
 * Closed-form analytical spring step (pure function of `tau = t - t0`, zero carried state).
 * Supports underdamped (`zeta < 1`) and critically damped (`zeta >= 1`) motion (video-director craft.md §4).
 */
export function springStep(tau, from, to, opts = {}) {
  if (tau <= 0) return from;
  const { freq = 2.2, zeta = 0.78 } = opts;
  const w = 2 * Math.PI * Math.max(0.05, freq);
  const delta = to - from;
  if (zeta >= 0.999) {
    const decay = Math.exp(-w * tau);
    return to - delta * (1 + w * tau) * decay;
  }
  const z = Math.max(0.05, zeta);
  const wd = w * Math.sqrt(1 - z * z);
  const decay = Math.exp(-z * w * tau);
  return to - delta * decay * (Math.cos(wd * tau) + ((z * w) / wd) * Math.sin(wd * tau));
}

/**
 * Sum multiple spring target transitions deterministically (`[{ t, to, freq?, zeta? }, ...]`).
 */
export function summedSprings(t, initial, changes = [], defaultOpts = {}) {
  let val = initial;
  let prev = initial;
  for (const ch of changes) {
    if (t > ch.t) {
      val += springStep(t - ch.t, 0, ch.to - prev, { ...defaultOpts, ...ch });
    }
    prev = ch.to;
  }
  return val;
}

/**
 * Deterministic image preload barrier for `window.READY` (prevents Frame 0 race on local sprites).
 */
export function preloadImages(ids = []) {
  const list = ids
    .map((id) => (typeof id === "string" ? document.getElementById(id) : id))
    .filter(Boolean);
  return Promise.all(
    list.map((img) => {
      if (img.complete && img.naturalWidth > 0) return Promise.resolve();
      if (typeof img.decode === "function") {
        return img.decode().catch(() => {});
      }
      return new Promise((resolve) => {
        img.addEventListener("load", resolve, { once: true });
        img.addEventListener("error", resolve, { once: true });
      });
    }),
  );
}

/** Parse #RGB / #RRGGBB / #RRGGBBAA into [r, g, b, a]. */
export function parseHex(hex) {
  if (Array.isArray(hex)) return hex;
  const h = String(hex).replace(/^#/, "");
  if (h.length === 3) {
    return [
      parseInt(h[0] + h[0], 16),
      parseInt(h[1] + h[1], 16),
      parseInt(h[2] + h[2], 16),
      255,
    ];
  }
  if (h.length === 6) {
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      255,
    ];
  }
  if (h.length === 8) {
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
      parseInt(h.slice(6, 8), 16),
    ];
  }
  return [255, 255, 255, 255];
}

/** Pack RGBA into little-endian Uint32 for fast ImageData blitting. */
export function packRGBA(r, g, b, a = 255) {
  return ((a & 255) << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
}

export function hexToU32(hex, alphaOverride = null) {
  const [r, g, b, a] = parseHex(hex);
  return packRGBA(r, g, b, alphaOverride === null ? a : alphaOverride);
}

/** Bayer threshold at integer pixel (x, y). */
export function bayerThreshold(x, y, coarse = false) {
  if (coarse) {
    return BAYER_2X2[((y & 1) + 2) & 1][((x & 1) + 2) & 1];
  }
  return BAYER_4X4[((y & 3) + 4) & 3][((x & 3) + 4) & 3];
}

/**
 * Pick a color from a palette ramp [darkest ... lightest] at normalized intensity `val` in [0,1]
 * using ordered Bayer dithering between adjacent bands.
 */
export function bayerRampU32(rampU32, val, x, y, coarse = false) {
  const n = rampU32.length;
  if (n === 1) return rampU32[0];
  const scaled = clamp01(val) * (n - 1);
  const idx = Math.floor(scaled);
  if (idx >= n - 1) return rampU32[n - 1];
  const frac = scaled - idx;
  return frac > bayerThreshold(x, y, coarse) ? rampU32[idx + 1] : rampU32[idx];
}

/**
 * Software 360x640 RGBA framebuffer.
 * All drawing happens in crisp integer virtual pixels, then presented to the
 * 1080x1920 display canvas with nearest-neighbor scaling.
 */
export class PixelBuffer {
  constructor(width = VIRTUAL_W, height = VIRTUAL_H) {
    this.w = width;
    this.h = height;
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
    this.imageData = this.ctx.createImageData(width, height);
    this.u32 = new Uint32Array(this.imageData.data.buffer);
    this.bytes = this.imageData.data;
  }

  clear(hex = "#13173E") {
    this.u32.fill(hexToU32(hex));
  }

  clearTransparent() {
    this.u32.fill(0);
  }

  setPixel(x, y, u32) {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    this.u32[yi * this.w + xi] = u32;
  }

  blendPixel(x, y, r, g, b, alpha01) {
    const xi = x | 0;
    const yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= this.w || yi >= this.h) return;
    const a = clamp01(alpha01);
    if (a <= 0) return;
    if (a >= 0.999) {
      this.u32[yi * this.w + xi] = packRGBA(r, g, b, 255);
      return;
    }
    const off = (yi * this.w + xi) * 4;
    const inv = 1 - a;
    this.bytes[off] = (this.bytes[off] * inv + r * a) | 0;
    this.bytes[off + 1] = (this.bytes[off + 1] * inv + g * a) | 0;
    this.bytes[off + 2] = (this.bytes[off + 2] * inv + b * a) | 0;
    this.bytes[off + 3] = 255;
  }

  fillRect(x, y, w, h, hex) {
    const u32 = typeof hex === "number" ? hex : hexToU32(hex);
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.floor(x + w));
    const y1 = Math.min(this.h, Math.floor(y + h));
    for (let yy = y0; yy < y1; yy++) {
      this.u32.fill(u32, yy * this.w + x0, yy * this.w + x1);
    }
  }

  strokeRect1px(x, y, w, h, hex) {
    const u32 = typeof hex === "number" ? hex : hexToU32(hex);
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const wi = Math.floor(w);
    const hi = Math.floor(h);
    for (let dx = 0; dx < wi; dx++) {
      this.setPixel(xi + dx, yi, u32);
      this.setPixel(xi + dx, yi + hi - 1, u32);
    }
    for (let dy = 0; dy < hi; dy++) {
      this.setPixel(xi, yi + dy, u32);
      this.setPixel(xi + wi - 1, yi + dy, u32);
    }
  }

  /** Vertical Bayer-dithered gradient across palette ramp (top -> bottom). */
  fillBayerVerticalGradient(hexRamp, coarse = false) {
    const ramp = hexRamp.map((c) => hexToU32(c));
    for (let y = 0; y < this.h; y++) {
      const v = y / Math.max(1, this.h - 1);
      const row = y * this.w;
      for (let x = 0; x < this.w; x++) {
        this.u32[row + x] = bayerRampU32(ramp, v, x, y, coarse);
      }
    }
  }

  /** Radial Bayer-dithered atmospheric glow (zero H.264 banding, pure pixel dither). */
  drawBayerRadialGlow(cx, cy, radius, hexColor, maxStrength = 0.85, coarse = false) {
    const u32 = hexToU32(hexColor);
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + radius));
    const r2 = radius * radius;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const dy2 = dy * dy;
      const row = y * this.w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy2;
        if (d2 >= r2) continue;
        const falloff = Math.pow(1 - Math.sqrt(d2) / radius, 1.5) * maxStrength;
        if (falloff > bayerThreshold(x, y, coarse)) {
          this.u32[row + x] = u32;
        }
      }
    }
  }

  /** Filled pixel circle with optional 1-vpx outline. */
  fillCircle(cx, cy, radius, hex, outlineHex = null) {
    const fill = typeof hex === "number" ? hex : hexToU32(hex);
    const out = outlineHex ? hexToU32(outlineHex) : 0;
    const x0 = Math.max(0, Math.floor(cx - radius - 2));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + radius + 2));
    const y0 = Math.max(0, Math.floor(cy - radius - 2));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + radius + 2));
    const rIn = radius * radius;
    const rOut = (radius + 1.15) * (radius + 1.15);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const dy2 = dy * dy;
      const row = y * this.w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy2;
        if (d2 <= rIn) {
          this.u32[row + x] = fill;
        } else if (out && d2 <= rOut) {
          this.u32[row + x] = out;
        }
      }
    }
  }

  /** Filled pixel ellipse with optional 1-vpx outline. */
  fillEllipse(cx, cy, rx, ry, hex, outlineHex = null) {
    const fill = typeof hex === "number" ? hex : hexToU32(hex);
    const out = outlineHex ? hexToU32(outlineHex) : 0;
    const x0 = Math.max(0, Math.floor(cx - rx - 2));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx + 2));
    const y0 = Math.max(0, Math.floor(cy - ry - 2));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry + 2));
    const irx = 1 / Math.max(0.5, rx);
    const iry = 1 / Math.max(0.5, ry);
    const orx = 1 / Math.max(0.5, rx + 1.1);
    const ory = 1 / Math.max(0.5, ry + 1.1);
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const row = y * this.w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const nIn = dx * dx * irx * irx + dy * dy * iry * iry;
        if (nIn <= 1) {
          this.u32[row + x] = fill;
        } else if (out) {
          const nOut = dx * dx * orx * orx + dy * dy * ory * ory;
          if (nOut <= 1) this.u32[row + x] = out;
        }
      }
    }
  }

  /**
   * 3D-shaded Bayer-dithered pixel ellipsoid (signature @science_in_8bit organ/cell/bubble/bone look).
   * `rampHex` goes [shadow, midDark, midLight, highlight].
   */
  fillShadedEllipsoid(cx, cy, rx, ry, rampHex, opts = {}) {
    const {
      lightX = -0.38,
      lightY = -0.45,
      outlineHex = "#101322",
      specularHex = "#FFFFFF",
      specularScale = 0.22,
      coarse = false,
    } = opts;
    const ramp = rampHex.map((c) => hexToU32(c));
    const out = outlineHex ? hexToU32(outlineHex) : 0;
    const spec = specularHex ? hexToU32(specularHex) : 0;

    const x0 = Math.max(0, Math.floor(cx - rx - 2));
    const x1 = Math.min(this.w - 1, Math.ceil(cx + rx + 2));
    const y0 = Math.max(0, Math.floor(cy - ry - 2));
    const y1 = Math.min(this.h - 1, Math.ceil(cy + ry + 2));
    const irx = 1 / Math.max(1, rx);
    const iry = 1 / Math.max(1, ry);
    const orx = 1 / Math.max(1, rx + 1.2);
    const ory = 1 / Math.max(1, ry + 1.2);

    // Normalize light vector
    const lz = 0.78;
    const lLen = Math.hypot(lightX, lightY, lz);
    const lx = lightX / lLen;
    const ly = lightY / lLen;
    const lzn = lz / lLen;

    const specCx = cx + lightX * rx * 0.68;
    const specCy = cy + lightY * ry * 0.62;
    const specRx = Math.max(2, rx * specularScale);
    const specRy = Math.max(1.5, ry * specularScale * 0.62);

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const ny = dy * iry;
      const row = y * this.w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const nx = dx * irx;
        const r2 = nx * nx + ny * ny;
        if (r2 <= 1) {
          const nz = Math.sqrt(Math.max(0, 1 - r2));
          const ndotl = clamp01(nx * lx + ny * ly + nz * lzn);
          // Slight rim lift + smooth tonal mapping
          const shade = clamp01(ndotl * 0.92 + 0.08);
          let col = bayerRampU32(ramp, shade, x, y, coarse);
          if (spec && specularScale > 0) {
            const sdx = (x - specCx) / specRx;
            const sdy = (y - specCy) / specRy;
            if (sdx * sdx + sdy * sdy <= 1) col = spec;
          }
          this.u32[row + x] = col;
        } else if (out) {
          const nOut = dx * dx * orx * orx + dy * dy * ory * ory;
          if (nOut <= 1) this.u32[row + x] = out;
        }
      }
    }
  }

  /** Cylindrical Bayer-dithered capsule (bones, pipes, blood vessels, stems). */
  fillShadedCapsule(x1, y1, x2, y2, radius, rampHex, opts = {}) {
    const { outlineHex = "#101322", coarse = false } = opts;
    const ramp = rampHex.map((c) => hexToU32(c));
    const out = outlineHex ? hexToU32(outlineHex) : 0;
    const pad = radius + 2;
    const minX = Math.max(0, Math.floor(Math.min(x1, x2) - pad));
    const maxX = Math.min(this.w - 1, Math.ceil(Math.max(x1, x2) + pad));
    const minY = Math.max(0, Math.floor(Math.min(y1, y2) - pad));
    const maxY = Math.min(this.h - 1, Math.ceil(Math.max(y1, y2) + pad));

    const vx = x2 - x1;
    const vy = y2 - y1;
    const vLen2 = vx * vx + vy * vy || 1;
    const vLen = Math.sqrt(vLen2);
    // Perpendicular unit vector pointing left-top
    const px = -vy / vLen;
    const py = vx / vLen;

    const rIn = radius;
    const rOut = radius + 1.25;

    for (let y = minY; y <= maxY; y++) {
      const row = y * this.w;
      for (let x = minX; x <= maxX; x++) {
        const wx = x - x1;
        const wy = y - y1;
        const proj = clamp01((wx * vx + wy * vy) / vLen2);
        const cx = x1 + proj * vx;
        const cy = y1 + proj * vy;
        const dx = x - cx;
        const dy = y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= rIn) {
          // Signed cross coordinate in [-1, 1] for cylindrical lighting
          const side = clamp((dx * px + dy * py) / Math.max(1, rIn), -1, 1);
          const nz = Math.sqrt(Math.max(0, 1 - side * side));
          const shade = clamp01(0.18 + 0.58 * nz - 0.34 * side);
          this.u32[row + x] = bayerRampU32(ramp, shade, x, y, coarse);
        } else if (out && dist <= rOut) {
          this.u32[row + x] = out;
        }
      }
    }
  }

  /** Bresenham 1-vpx pixel line (with optional 1-vpx shadow below). */
  drawLine(x0, y0, x1, y1, hex, shadowHex = null) {
    const col = typeof hex === "number" ? hex : hexToU32(hex);
    const shd = shadowHex ? hexToU32(shadowHex) : 0;
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = -Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx + dy;
    while (true) {
      if (shd) {
        this.setPixel(ix0 + 1, iy0 + 1, shd);
        this.setPixel(ix0, iy0 + 1, shd);
      }
      this.setPixel(ix0, iy0, col);
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        ix0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  /** Pixel-dotted concentric ring (Lightning shockwave / radar / wave pulse). */
  drawDottedEllipse(cx, cy, rx, ry, hex, dotCount = 72, phase = 0, solidArc = false) {
    const col = typeof hex === "number" ? hex : hexToU32(hex);
    const steps = solidArc ? Math.max(64, Math.round(2 * Math.PI * Math.max(rx, ry))) : dotCount;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2 + phase;
      const x = Math.round(cx + Math.cos(a) * rx);
      const y = Math.round(cy + Math.sin(a) * ry);
      this.setPixel(x, y, col);
    }
  }

  /** Organic dark cellular/wavy background motifs (signature @science_in_8bit depth layer). */
  drawBioBackground(t, palette, seed = 42) {
    const rng = mulberry32(seed);
    const strandCol = hexToU32(palette.bgMotif || "#2C2E6E");
    const cellCol = hexToU32(palette.bgMotifDeep || "#1A1E52");
    const speckCol = hexToU32(palette.speck || "#8B95D6");

    // 5 subtle undulating vertical biological strands
    for (let s = 0; s < 5; s++) {
      const baseX = (s + 0.5) * (this.w / 5) + (rng() - 0.5) * 28;
      const freq = 0.018 + rng() * 0.012;
      const amp = 8 + rng() * 10;
      const halfW = 5 + Math.floor(rng() * 5);
      const speed = 0.6 + rng() * 0.5;
      const ph = rng() * Math.PI * 2;
      for (let y = 0; y < this.h; y++) {
        const cx = baseX + Math.sin(y * freq + t * speed + ph) * amp;
        const x0 = Math.max(0, Math.floor(cx - halfW));
        const x1 = Math.min(this.w - 1, Math.ceil(cx + halfW));
        const row = y * this.w;
        for (let x = x0; x <= x1; x++) {
          // Subtle diagonal stripe hatch inside strand
          const diag = ((x + y) >> 2) & 1;
          if (diag || x === x0 || x === x1) {
            this.u32[row + x] = strandCol;
          }
        }
      }
    }

    // 9 slow-drifting dark cellular rings with nuclei
    for (let c = 0; c < 9; c++) {
      const cx = rng() * this.w;
      const cy = ((rng() * this.h + t * (4 + rng() * 4)) % (this.h + 60)) - 30;
      const r = 14 + rng() * 20;
      this.fillCircle(cx, cy, r, strandCol);
      this.fillCircle(cx + 2, cy - 1, r * 0.36, cellCol);
    }

    // 28 tiny 1-vpx ambient floating particles
    for (let p = 0; p < 28; p++) {
      const px = Math.floor((rng() * this.w + Math.sin(t * 0.7 + p) * 4 + this.w) % this.w);
      const py = Math.floor(((rng() * this.h - t * (6 + rng() * 8)) % this.h + this.h) % this.h);
      this.setPixel(px, py, speckCol);
    }
  }

  /**
   * Composite an offscreen PixelBuffer onto this buffer, optionally adding a crisp
   * 1-vpx dark outline around all non-transparent pixels.
   */
  blitBuffer(srcBuf, dx = 0, dy = 0, outlineHex = null) {
    const out = outlineHex ? hexToU32(outlineHex) : 0;
    const sw = srcBuf.w;
    const sh = srcBuf.h;
    const su = srcBuf.u32;
    const ox = Math.round(dx);
    const oy = Math.round(dy);

    if (out) {
      for (let y = 0; y < sh; y++) {
        const ty = oy + y;
        if (ty < 0 || ty >= this.h) continue;
        const sRow = y * sw;
        for (let x = 0; x < sw; x++) {
          if ((su[sRow + x] >>> 24) === 0) continue;
          const tx = ox + x;
          // 4-neighbor crisp pixel outline
          if (x === 0 || (su[sRow + x - 1] >>> 24) === 0) this.setPixel(tx - 1, ty, out);
          if (x === sw - 1 || (su[sRow + x + 1] >>> 24) === 0) this.setPixel(tx + 1, ty, out);
          if (y === 0 || (su[sRow - sw + x] >>> 24) === 0) this.setPixel(tx, ty - 1, out);
          if (y === sh - 1 || (su[sRow + sw + x] >>> 24) === 0) this.setPixel(tx, ty + 1, out);
        }
      }
    }

    for (let y = 0; y < sh; y++) {
      const ty = oy + y;
      if (ty < 0 || ty >= this.h) continue;
      const sRow = y * sw;
      const dRow = ty * this.w;
      for (let x = 0; x < sw; x++) {
        const px = su[sRow + x];
        if ((px >>> 24) === 0) continue;
        const tx = ox + x;
        if (tx >= 0 && tx < this.w) this.u32[dRow + tx] = px;
      }
    }
  }

  /**
   * Blit an external loaded PNG sprite (e.g., from Aseprite / pixel generator)
   * onto the 360x640 buffer with nearest-neighbor sampling and alpha cutout.
   */
  blitExternalImage(img, dx, dy, targetW, targetH) {
    if (!img || !img.naturalWidth) return;
    this.ctx.putImageData(this.imageData, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(img, Math.round(dx), Math.round(dy), Math.round(targetW), Math.round(targetH));
    this.imageData = this.ctx.getImageData(0, 0, this.w, this.h);
    this.u32 = new Uint32Array(this.imageData.data.buffer);
    this.bytes = this.imageData.data;
  }

  /** Flush buffer and integer-upscale to the target 1080x1920 display canvas. */
  present(targetCanvas) {
    this.ctx.putImageData(this.imageData, 0, 0);
    const tCtx = targetCanvas.getContext("2d");
    tCtx.imageSmoothingEnabled = false;
    tCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    tCtx.drawImage(this.canvas, 0, 0, targetCanvas.width, targetCanvas.height);
  }
}

/**
 * Curated bio-themed dark palettes measured directly from the 7 target videos.
 */
export const PALETTE_PRESETS = {
  // Knuckle Cracking (deep cobalt-indigo + warm bone + synovial orange)
  cobaltBone: {
    name: "Cobalt & Synovial",
    bgTop: "#13173E",
    bgMid: "#222661",
    bgBottom: "#171B47",
    bgMotif: "#34327D",
    bgMotifDeep: "#1B1E54",
    speck: "#6E76C7",
    heroRamp: ["#855C3A", "#C49558", "#E6C78A", "#F4EAC7"],
    glowRamp: ["#C93860", "#F06436", "#FD9C3E", "#FFE066"],
    accentBlue: ["#144B96", "#2380E0", "#49BEFF", "#B5ECFF"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#9ED5FF",
    textPositive: "#4EE870",
    textAlert: "#FF4D5E",
    outline: "#101322",
  },
  // Saliva / Oral Biology (deep berry-maroon + pink mucosa + saliva blue)
  berryMucosa: {
    name: "Berry & Mucosa",
    bgTop: "#360E32",
    bgMid: "#4F1942",
    bgBottom: "#3D1236",
    bgMotif: "#6B2453",
    bgMotifDeep: "#3F1336",
    speck: "#B56A96",
    heroRamp: ["#7D284D", "#B84570", "#E47A95", "#F8B2C2"],
    glowRamp: ["#2B5288", "#4778B8", "#6EA4E0", "#B5DCFF"],
    accentBlue: ["#254B7E", "#487BB8", "#76AEE8", "#C8E8FF"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD23F",
    textSubtle: "#B9DEFF",
    textPositive: "#4EE870",
    textAlert: "#FF5266",
    outline: "#101322",
  },
  // Liver Regeneration (royal plum + warm mahogany organ + magenta hepatocytes)
  plumCellular: {
    name: "Plum & Hepatocyte",
    bgTop: "#240A32",
    bgMid: "#36144C",
    bgBottom: "#290D38",
    bgMotif: "#521E66",
    bgMotifDeep: "#2D0E3D",
    speck: "#B878C9",
    heroRamp: ["#5C1B26", "#963038", "#C9574D", "#E88D72"],
    glowRamp: ["#7D2355", "#B23F79", "#E061AC", "#FB9CEB"],
    accentBlue: ["#1B6875", "#2D98A8", "#4CC8D4", "#A8F0F5"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#9ED5FF",
    textPositive: "#4EE870",
    textAlert: "#FF4A4A",
    outline: "#160820",
  },
  // Hearing / Cochlea (deep midnight navy + golden bone spiral + cyan/magenta waves)
  midnightAcoustic: {
    name: "Midnight & Acoustic",
    bgTop: "#0F163B",
    bgMid: "#152052",
    bgBottom: "#10173D",
    bgMotif: "#0B0F26",
    bgMotifDeep: "#080B1C",
    speck: "#566CA8",
    heroRamp: ["#634532", "#9E764E", "#D6AE68", "#F0E2C4"],
    glowRamp: ["#135952", "#248575", "#43C4A8", "#9EF5DC"],
    accentBlue: ["#1B5A9E", "#2C9BF0", "#68D2FF", "#C4F2FF"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#9ED5FF",
    textPositive: "#58F07A",
    textAlert: "#FF5E9C",
    outline: "#120E19",
  },
  // Lightning / Weather (night slate sky + storm indigo + electric cyan)
  stormNight: {
    name: "Storm & Electric",
    bgTop: "#131932",
    bgMid: "#1F2949",
    bgBottom: "#1B2223",
    bgMotif: "#2D3661",
    bgMotifDeep: "#151B36",
    speck: "#B8C7F0",
    heroRamp: ["#1E2347", "#323A6B", "#4B548F", "#727CB8"],
    glowRamp: ["#1E6A85", "#35A4C7", "#7CE3FF", "#E6FBFF"],
    accentBlue: ["#2D6646", "#448B5C", "#61B976", "#9BE3A8"],
    textPrimary: "#FFFFFF",
    textHighlight: "#F5D34A",
    textSubtle: "#9ED5FF",
    textPositive: "#61B976",
    textAlert: "#FF5C5C",
    outline: "#0E111D",
  },
  // Medical Cross-Section Cutaway (How Leech Work / How Toe Nails Work)
  medicalCutaway: {
    name: "Histology Cutaway",
    bgTop: "#0A100D",
    bgMid: "#121A14",
    bgBottom: "#080D0E",
    bgMotif: "#233022",
    bgMotifDeep: "#141C14",
    speck: "#8BA676",
    heroRamp: ["#6E1727", "#993B4B", "#C9727E", "#EBB1B8"],
    glowRamp: ["#8E5C4B", "#C48A64", "#E2B284", "#F4D6B0"],
    accentBlue: ["#1A595E", "#349499", "#56E4EA", "#B8FAFC"],
    textPrimary: "#FFFFFF",
    textHighlight: "#F0C85A",
    textSubtle: "#C6E3CE",
    textPositive: "#7CE87E",
    textAlert: "#E83B4A",
    outline: "#0A0C0E",
  },
  // Finance / Economics / Investing (deep emerald-obsidian + gold coin + mint growth + coral drop)
  financeGold: {
    name: "Vault & Gold",
    bgTop: "#0B1C18",
    bgMid: "#132E27",
    bgBottom: "#091512",
    bgMotif: "#1D453A",
    bgMotifDeep: "#0E231D",
    speck: "#73B89E",
    heroRamp: ["#7A5212", "#BA851F", "#EBBD38", "#FFF099"],
    glowRamp: ["#135935", "#249958", "#4EE870", "#B5FFD0"],
    accentBlue: ["#1A5276", "#2E86C1", "#5DADE2", "#AED6F1"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#A3E4D7",
    textPositive: "#4EE870",
    textAlert: "#FF5266",
    outline: "#09100E",
  },
  // Tech / Coding / Cybersecurity / AI (dark terminal slate-teal + neon cyan + phosphor mint)
  cyberTerminal: {
    name: "Cyber & Terminal",
    bgTop: "#0B131E",
    bgMid: "#122033",
    bgBottom: "#0A101A",
    bgMotif: "#1D3552",
    bgMotifDeep: "#0E1929",
    speck: "#56B4D3",
    heroRamp: ["#164F6B", "#2682AB", "#4CC4F0", "#C2F5FF"],
    glowRamp: ["#5E2075", "#9636B8", "#C862ED", "#F0B8FF"],
    accentBlue: ["#145C36", "#239E5B", "#4EE870", "#B5FFD0"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#8CE0FF",
    textPositive: "#4EE870",
    textAlert: "#FF4D6A",
    outline: "#080C12",
  },
  // History / Culture / Storytelling / Literature (deep burgundy-espresso + parchment + brass)
  parchmentHistory: {
    name: "Chronicle & Brass",
    bgTop: "#1F1214",
    bgMid: "#331D20",
    bgBottom: "#1A0E10",
    bgMotif: "#4D2B30",
    bgMotifDeep: "#241315",
    speck: "#C9A682",
    heroRamp: ["#6E4F32", "#A87E52", "#DBB888", "#F7E6C4"],
    glowRamp: ["#7D2228", "#BA3840", "#E8665E", "#FFB4A2"],
    accentBlue: ["#2C4D5C", "#487B91", "#78B0C4", "#C2E3ED"],
    textPrimary: "#FFF9EE",
    textHighlight: "#FDD13F",
    textSubtle: "#E8D0B0",
    textPositive: "#7CE87E",
    textAlert: "#FF5C5C",
    outline: "#120A0B",
  },
  // Food / Cooking / Lifestyle / Craft (warm roast plum + terracotta + buttercream + herb)
  kitchenWarm: {
    name: "Hearth & Spice",
    bgTop: "#24141C",
    bgMid: "#3A2029",
    bgBottom: "#1E1016",
    bgMotif: "#57313D",
    bgMotifDeep: "#29161E",
    speck: "#E0A889",
    heroRamp: ["#8A3A1E", "#C95E32", "#F29452", "#FFE0A8"],
    glowRamp: ["#245C32", "#3E9650", "#6CD67A", "#C4F7C8"],
    accentBlue: ["#2D5878", "#4B86B0", "#82BEE6", "#CBEAFF"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#FFD4B8",
    textPositive: "#6CD67A",
    textAlert: "#FF5266",
    outline: "#140B0F",
  },
  // Gaming / Pop Culture / Music / Sports (synthwave twilight + magenta + arcade cyan + gold)
  arcadeNeon: {
    name: "Arcade & Synth",
    bgTop: "#140D2E",
    bgMid: "#23174D",
    bgBottom: "#110B26",
    bgMotif: "#382475",
    bgMotifDeep: "#1A103B",
    speck: "#9A7CE8",
    heroRamp: ["#7A1652", "#BD2B7E", "#F556AA", "#FFB3DC"],
    glowRamp: ["#135B73", "#2498B8", "#56E4EA", "#C9FCFF"],
    accentBlue: ["#8A5D12", "#CC8F1F", "#FDD13F", "#FFF5A8"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#99F0FA",
    textPositive: "#58F07A",
    textAlert: "#FF4D73",
    outline: "#0B071A",
  },
  // Travel / Geography / Maps / Logistics (abyssal navy + teal ocean + warm sand + coral pins)
  oceanicMap: {
    name: "Atlas & Ocean",
    bgTop: "#0C1B2E",
    bgMid: "#142E4A",
    bgBottom: "#0A1626",
    bgMotif: "#1E456B",
    bgMotifDeep: "#0F2238",
    speck: "#7CB4DE",
    heroRamp: ["#6E5734", "#AB8A54", "#DEC283", "#FAF0C8"],
    glowRamp: ["#145966", "#2591A3", "#52D1E0", "#BDF7FF"],
    accentBlue: ["#8F2730", "#CC414C", "#FF737D", "#FFC2C7"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FDD13F",
    textSubtle: "#A3DCFF",
    textPositive: "#58F07A",
    textAlert: "#FF5E6C",
    outline: "#08101C",
  },
  // Derinkuyu Underground City (volcanic tuff strata + flickering torchlight + forensic cyan HUD + threat crimson)
  derinkuyuForensic: {
    name: "Derinkuyu Forensic",
    bgTop: "#140E0C",
    bgMid: "#231914",
    bgBottom: "#0E0A08",
    bgMotif: "#3D2C24",
    bgMotifDeep: "#1B1310",
    speck: "#8A6756",
    heroRamp: ["#3D2C24", "#614639", "#8A6756", "#B8937E"],
    glowRamp: ["#CC4400", "#FF5500", "#FF9E00", "#FFD000"],
    accentBlue: ["#005D73", "#00A3C4", "#00E5FF", "#B8F6FF"],
    threatRamp: ["#6E1010", "#C81E1E", "#FF2A2A", "#FF9A9A"],
    textPrimary: "#FFFFFF",
    textHighlight: "#FFD000",
    textSubtle: "#38BDF8",
    textPositive: "#4EE870",
    textAlert: "#FF6E75",
    outline: "#0B0D17",
  },
};
