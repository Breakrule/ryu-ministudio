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

  /** Smoothly interpolate camera position and zoom between two keyframes. */
  keyframe(t, start, dur, target, ease = easeInOutCubic) {
    const p = seg(t, start, dur, ease);
    if (target.x !== undefined) this.x = lerp(this.x, target.x, p);
    if (target.y !== undefined) this.y = lerp(this.y, target.y, p);
    if (target.zoom !== undefined) this.zoom = lerp(this.zoom, target.zoom, p);
    return this;
  }

  /** Subtle deterministic handheld camera float (keeps still scenes alive). */
  addDrift(t, ampX = 1.8, ampY = 1.4, freq = 1.1) {
    this.shakeX += Math.sin(t * freq * 1.3) * ampX;
    this.shakeY += Math.cos(t * freq * 0.9) * ampY;
    return this;
  }

  /** Short decaying impact shake triggered at `hitTime` (C0 continuous sin(0)=0 -> ZERO 1-frame flash!). */
  addImpactShake(t, hitTime, dur = 0.32, amp = 2.2) {
    const dt = t - hitTime;
    if (dt < 0 || dt > dur) return this;
    const env = Math.sin(clamp01(dt / Math.min(0.05, dur)) * (Math.PI / 2)) * Math.pow(1 - dt / dur, 1.8) * amp;
    this.shakeX += Math.sin(dt * 24) * env;
    this.shakeY += Math.sin(dt * 18) * env * 0.65;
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
 * Crisp top-down vertical curtain wipe (breaks horizontal-wipe monotony at 27.5s).
 */
export function drawVerticalCurtainWipe(fb, nextFb, progress, opts = {}) {
  const { borderHex = "#56D2FF" } = opts;
  const p = clamp01(progress);
  if (p <= 0.005) return;
  const cutY = Math.round(fb.h * p);
  if (cutY > 0) {
    fb.u32.set(nextFb.u32.subarray(0, cutY * fb.w), 0);
  }
  if (p < 0.995) {
    fb.fillRect(0, Math.max(0, cutY - 1), fb.w, 2, borderHex);
    if (cutY + 1 < fb.h) fb.fillRect(0, cutY + 1, fb.w, 1, "#080D0E");
  }
}

/**
 * True vertical upward whip-pan: outgoing `prevFb` slides UP off-screen while incoming `nextFb`
 * rises cleanly from below (implements timeline.json "whip-pan" upward at 31.5s).
 */
export function drawVerticalWhipPan(fb, prevFb, nextFb, progress, opts = {}) {
  const { borderHex = "#D2A8FF" } = opts;
  const p = clamp01(progress);
  const shift = Math.round(fb.h * p);
  const splitY = fb.h - shift;

  // Top portion: remaining tail of outgoing prevFb shifted upward by `shift`
  for (let y = 0; y < splitY; y++) {
    const srcY = y + shift;
    if (srcY < fb.h) {
      fb.u32.set(prevFb.u32.subarray(srcY * fb.w, (srcY + 1) * fb.w), y * fb.w);
    }
  }
  // Bottom portion: incoming nextFb rising up from below
  for (let y = Math.max(0, splitY); y < fb.h; y++) {
    const srcY = y - splitY;
    if (srcY < fb.h) {
      fb.u32.set(nextFb.u32.subarray(srcY * fb.w, (srcY + 1) * fb.w), y * fb.w);
    }
  }
  if (p > 0.005 && p < 0.995 && splitY >= 1 && splitY < fb.h - 1) {
    fb.fillRect(0, splitY - 1, fb.w, 2, borderHex);
    fb.fillRect(0, splitY + 1, fb.w, 1, "#080D0E");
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
