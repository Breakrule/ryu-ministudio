/**
 * Deterministic 2D Pixel Camera & Transition Library (360x640 virtual grid)
 *
 * Gives episodes full creative freedom over camera choreography — pans, zooms,
 * whip-pans, parallax scrolling, handheld drift, impact shake, iris wipes, and
 * horizontal split wipes — while staying 100% pure function of timeline time `t`.
 */

import {
  VIRTUAL_W,
  VIRTUAL_H,
  clamp01,
  easeInOutCubic,
  hexToU32,
  lerp,
  seg,
} from "./pixel-renderer.js";

/**
 * Pure deterministic 2D camera mapping world coordinates to 360x640 screen pixels.
 */
export class Camera2D {
  constructor(opts = {}) {
    this.x = opts.x ?? VIRTUAL_W / 2;
    this.y = opts.y ?? VIRTUAL_H / 2;
    this.zoom = opts.zoom ?? 1.0;
    this.pivotX = opts.pivotX ?? VIRTUAL_W / 2;
    this.pivotY = opts.pivotY ?? VIRTUAL_H / 2;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  /** Smoothly interpolate camera position and zoom (log-space zoom per video-director craft.md §8). */
  keyframe(t, start, dur, target, ease = easeInOutCubic) {
    const p = seg(t, start, dur, ease);
    if (target.x !== undefined) this.x = lerp(this.x, target.x, p);
    if (target.y !== undefined) this.y = lerp(this.y, target.y, p);
    if (target.zoom !== undefined) {
      const z0 = Math.max(0.01, this.zoom);
      const z1 = Math.max(0.01, target.zoom);
      this.zoom = Math.exp(lerp(Math.log(z0), Math.log(z1), p));
    }
    return this;
  }

  /**
   * Evaluate a declarative pure camera track `[{ t, x, y, zoom, ease? }, ...]` at `t`
   * without order-dependent mutation. Zoom interpolates in log space.
   */
  evalTrack(t, track = []) {
    if (!track.length) return this;
    if (t <= track[0].t) {
      this.x = track[0].x ?? this.x;
      this.y = track[0].y ?? this.y;
      this.zoom = track[0].zoom ?? this.zoom;
      return this;
    }
    const last = track[track.length - 1];
    if (t >= last.t) {
      this.x = last.x ?? this.x;
      this.y = last.y ?? this.y;
      this.zoom = last.zoom ?? this.zoom;
      return this;
    }
    for (let i = 0; i < track.length - 1; i++) {
      const a = track[i];
      const b = track[i + 1];
      if (t >= a.t && t <= b.t) {
        const ease = b.ease || easeInOutCubic;
        const p = seg(t, a.t, Math.max(0.0001, b.t - a.t), ease);
        this.x = lerp(a.x ?? VIRTUAL_W / 2, b.x ?? VIRTUAL_W / 2, p);
        this.y = lerp(a.y ?? VIRTUAL_H / 2, b.y ?? VIRTUAL_H / 2, p);
        const z0 = Math.max(0.01, a.zoom ?? 1);
        const z1 = Math.max(0.01, b.zoom ?? 1);
        this.zoom = Math.exp(lerp(Math.log(z0), Math.log(z1), p));
        return this;
      }
    }
    return this;
  }

  /** Subtle exponential beat scale punch (1-3% zoom pop decaying as e^(-14*dt)). */
  addBeatPunch(t, hitTime, amp = 0.025, decay = 14) {
    const dt = t - hitTime;
    if (dt < 0 || dt > 0.45) return this;
    this.zoom *= 1 + amp * Math.exp(-decay * dt);
    return this;
  }

  /** Subtle deterministic handheld camera float (keeps still scenes alive). */
  addDrift(t, ampX = 1.8, ampY = 1.4, freq = 1.1) {
    this.shakeX += Math.sin(t * freq * 1.3) * ampX;
    this.shakeY += Math.cos(t * freq * 0.9) * ampY;
    return this;
  }

  /** Short exponentially decaying impact shake triggered at `hitTime` (craft.md §8). */
  addImpactShake(t, hitTime, dur = 0.28, amp = 3.2, decayRate = 14) {
    const dt = t - hitTime;
    if (dt < 0 || dt > dur) return this;
    const decay = Math.exp(-decayRate * dt) * amp;
    this.shakeX += Math.sin(dt * 98) * decay;
    this.shakeY += Math.cos(dt * 82) * decay * 0.7;
    return this;
  }

  /** World X -> integer virtual screen pixel X. */
  tx(wx) {
    return Math.round(this.pivotX + (wx - this.x) * this.zoom + this.shakeX);
  }

  /** World Y -> integer virtual screen pixel Y. */
  ty(wy) {
    return Math.round(this.pivotY + (wy - this.y) * this.zoom + this.shakeY);
  }

  /** World radius / length -> zoomed pixel length. */
  tr(wr) {
    return Math.max(1, wr * this.zoom);
  }
}

/**
 * Draw crisp horizontal parallax scrolling skyline / mountain / grid / wave bands.
 * Each layer: { yTop, height, speed, color, outlineHex?, patternFn?(x, y) }
 */
export function drawParallaxLayers(fb, layers, scrollX = 0) {
  for (const layer of layers) {
    const colU = hexToU32(layer.color);
    const outU = layer.outlineHex ? hexToU32(layer.outlineHex) : 0;
    const shift = Math.round(scrollX * (layer.speed ?? 0.5));
    const yBase = Math.round(layer.yTop);
    const maxY = Math.min(fb.h, yBase + Math.round(layer.height));

    for (let x = 0; x < fb.w; x++) {
      const wx = x + shift;
      const ridge = layer.ridgeFn ? Math.round(layer.ridgeFn(wx)) : 0;
      const topY = Math.max(0, yBase + ridge);
      if (outU && topY > 0 && topY < fb.h) {
        fb.setPixel(x, topY - 1, outU);
      }
      for (let y = topY; y < maxY; y++) {
        if (layer.windowFn && layer.windowFn(wx, y - topY)) {
          fb.setPixel(x, y, hexToU32(layer.windowHex || "#FDD13F"));
        } else {
          fb.setPixel(x, y, colU);
        }
      }
    }
  }
}

/**
 * Crisp horizontal scanner / whip wipe between base `fb` and `nextFb`.
 */
export function drawHorizontalWipe(fb, nextFb, progress, opts = {}) {
  const { direction = "left-to-right", borderHex = "#56E4EA" } = opts;
  const p = clamp01(progress);
  if (p <= 0.005) return;
  const cutX = Math.round(fb.w * (direction === "left-to-right" ? p : 1 - p));
  const x0 = direction === "left-to-right" ? 0 : cutX;
  const x1 = direction === "left-to-right" ? cutX : fb.w;

  for (let y = 0; y < fb.h; y++) {
    const off = y * fb.w;
    fb.u32.set(nextFb.u32.subarray(off + x0, off + x1), off + x0);
  }
  if (p < 0.995) {
    fb.fillRect(Math.max(0, cutX - 1), 0, 2, fb.h, borderHex);
    fb.fillRect(Math.max(0, cutX + 1), 0, 1, fb.h, "#080D0E");
  }
}

/**
 * Retro 8-bit circular iris transition revealing `nextFb` outward from `(cx, cy)`.
 */
export function drawIrisWipe(fb, nextFb, progress, cx = VIRTUAL_W / 2, cy = VIRTUAL_H / 2, borderHex = "#FDD13F") {
  const p = clamp01(progress);
  if (p <= 0.005) return;
  const maxR = Math.hypot(Math.max(cx, fb.w - cx), Math.max(cy, fb.h - cy)) + 4;
  const r = p * maxR;
  const rIn2 = r * r;
  const rOut2 = (r + 2) * (r + 2);
  const borderU = hexToU32(borderHex);

  for (let y = 0; y < fb.h; y++) {
    const dy = y - cy;
    const dy2 = dy * dy;
    const row = y * fb.w;
    for (let x = 0; x < fb.w; x++) {
      const dx = x - cx;
      const d2 = dx * dx + dy2;
      if (d2 <= rIn2) {
        fb.u32[row + x] = nextFb.u32[row + x];
      } else if (p < 0.995 && d2 <= rOut2) {
        fb.u32[row + x] = borderU;
      }
    }
  }
}
