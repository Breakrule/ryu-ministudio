/**
 * Shared v2 16-Bit World & Typography Compositing Engine (360x640 -> 1080x1920 @ 60fps)
 *
 * Zero marble mascots, zero recycled BG_NODES, zero top HUD progress chrome, zero scale=1 micro-text.
 * Fast cached Uint32Array blitting for 16-bit Bayer-quantized world PNGs and sprite cutouts.
 */

import {
  PixelBuffer,
  VIRTUAL_W,
  VIRTUAL_H,
  bayerThreshold,
  clamp01,
  easeOutCubic,
  hexToU32,
  lerp,
  parseHex,
} from "./pixel-renderer.js";
import { drawHeadlineStack, drawPixelText, measurePixelText } from "./pixel-font.js";

export const V2_PAL = {
  outline: "#080C14",
  textPrimary: "#FFFFFF",
  textHighlight: "#FDD13F",
  textBlue: "#9AE6FF",
  textGreen: "#5EF280",
  textRed: "#FF708A",
  textPurple: "#E2C2FF",
  amber: "#FF9B3E",
};

const HEADLINE_SCRATCH = new PixelBuffer(VIRTUAL_W, 200);
const BADGE_SCRATCH = new PixelBuffer(VIRTUAL_W, 96);

const RASTER_CACHE = new WeakMap();

/** Rasterize an <img> into a cached Uint32Array once per (w, h) for zero-copy 60fps blits. */
export function getCachedRaster(img, w, h) {
  if (!img || !img.complete || !img.naturalWidth) return null;
  const wi = Math.max(1, Math.round(w));
  const hi = Math.max(1, Math.round(h));
  let bySize = RASTER_CACHE.get(img);
  if (!bySize) {
    bySize = new Map();
    RASTER_CACHE.set(img, bySize);
  }
  const key = `${wi}x${hi}`;
  let u32 = bySize.get(key);
  if (!u32) {
    const off = document.createElement("canvas");
    off.width = wi;
    off.height = hi;
    const ctx = off.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, wi, hi);
    u32 = new Uint32Array(ctx.getImageData(0, 0, wi, hi).data.buffer);
    bySize.set(key, u32);
  }
  return { u32, w: wi, h: hi };
}

/** Blit a full 360x640 world PNG with optional camera zoom/pan/shake (nearest-neighbor). */
export function blitWorldBackdrop(fb, img, opts = {}) {
  const {
    zoom = 1.0,
    pivX = VIRTUAL_W / 2,
    pivY = VIRTUAL_H / 2,
    offsetX = 0,
    offsetY = 0,
    fallbackHex = "#090E1B",
  } = opts;

  if (!img || !img.complete || !img.naturalWidth) {
    fb.clear(fallbackHex);
    return;
  }

  // Fast exact 1:1 path (zero Canvas2D readback!)
  if (Math.abs(zoom - 1.0) < 0.001 && offsetX === 0 && offsetY === 0) {
    const r = getCachedRaster(img, VIRTUAL_W, VIRTUAL_H);
    if (r) {
      fb.u32.set(r.u32);
      return;
    }
  }

  // Nearest-neighbor camera transform from cached 360x640 source
  const src = getCachedRaster(img, VIRTUAL_W, VIRTUAL_H);
  if (!src) {
    fb.clear(fallbackHex);
    return;
  }
  const su = src.u32;
  const du = fb.u32;
  const invZ = 1 / Math.max(0.1, zoom);
  const bgU = hexToU32(fallbackHex);
  for (let y = 0; y < VIRTUAL_H; y++) {
    const sy = Math.floor(pivY + (y - pivY - offsetY) * invZ);
    const dRow = y * VIRTUAL_W;
    if (sy < 0 || sy >= VIRTUAL_H) {
      du.fill(bgU, dRow, dRow + VIRTUAL_W);
      continue;
    }
    const sRow = sy * VIRTUAL_W;
    for (let x = 0; x < VIRTUAL_W; x++) {
      const sx = Math.floor(pivX + (x - pivX - offsetX) * invZ);
      du[dRow + x] = sx >= 0 && sx < VIRTUAL_W ? su[sRow + sx] : bgU;
    }
  }
}

/** Blit a transparent pixel sprite centered at (cx, cy) with optional opacity via ordered Bayer dither! */
export function blitSpriteCentered(fb, img, cx, cy, targetW, targetH, opts = {}) {
  const { alpha = 1.0, flipX = false } = opts;
  const a = clamp01(alpha);
  if (a <= 0.01) return false;
  const r = getCachedRaster(img, targetW, targetH);
  if (!r) return false;

  const { u32, w, h } = r;
  const ox = Math.round(cx - w / 2);
  const oy = Math.round(cy - h / 2);
  for (let sy = 0; sy < h; sy++) {
    const ty = oy + sy;
    if (ty < 0 || ty >= fb.h) continue;
    const sRow = sy * w;
    const dRow = ty * fb.w;
    for (let sx = 0; sx < w; sx++) {
      const srcX = flipX ? w - 1 - sx : sx;
      const px = u32[sRow + srcX];
      if ((px >>> 24) < 128) continue;
      const tx = ox + sx;
      if (tx < 0 || tx >= fb.w) continue;
      if (a >= 0.99 || a > bayerThreshold(tx, ty, false)) {
        fb.u32[dRow + tx] = px;
      }
    }
  }
  return true;
}

/** Smooth Bayer-dithered dark/tinted atmosphere veil over a rectangular band (zero boolean snap!). */
export function applyBayerTint(fb, x0, y0, w, h, tintHex, strength01) {
  const s = clamp01(strength01);
  if (s <= 0.01) return;
  const [tr, tg, tb] = parseHex(tintHex);
  const rx0 = Math.max(0, Math.floor(x0));
  const ry0 = Math.max(0, Math.floor(y0));
  const rx1 = Math.min(fb.w, Math.ceil(x0 + w));
  const ry1 = Math.min(fb.h, Math.ceil(y0 + h));
  const bytes = fb.bytes;
  for (let y = ry0; y < ry1; y++) {
    for (let x = rx0; x < rx1; x++) {
      const off = (y * fb.w + x) * 4;
      bytes[off] = (bytes[off] * (1 - s) + tr * s) | 0;
      bytes[off + 1] = (bytes[off + 1] * (1 - s) + tg * s) | 0;
      bytes[off + 2] = (bytes[off + 2] * (1 - s) + tb * s) | 0;
    }
  }
}

/**
 * Bold Poster-Grade Pixel Headline Renderer (NO top progress bar chrome!).
 * Reads HyperFrames live composition variables (`color-ink`, `color-accent`, `watermark`).
 * Uses crisp 6-frame ordered-Bayer dissolve on enter/exit so headline swaps NEVER spike pops/cuts,
 * while guaranteeing 100% solid ink at `h.start + 0.10s` for maximum contrast (>= 11:1).
 */
export function drawPosterHeadline(fb, headlines, tLocal) {
  const vars = window.__hyperframes?.getVariables?.() || {};
  const ink = vars["color-ink"] || V2_PAL.textPrimary;
  const accent = vars["color-accent"] || V2_PAL.textHighlight;

  for (const h of headlines) {
    // Mid-scene swaps finish fading out 0.12s early and ramp smoothly across [h.start-0.10, h.start],
    // so by the exact beat frame (e.g. 3.5s, 12.5s, 27.5s, 36.5s) text is ALREADY 100% solid opaque!
    const isCutStart = h.start === 0 || Boolean(h.onCut);
    const enterStart = isCutStart ? h.start : Math.max(0, h.start - 0.1);
    const exitEnd = h.end;
    const fadeOutStart = isCutStart ? exitEnd : exitEnd - 0.2;
    const visEnd = h.nextIsMidSwap ? exitEnd - 0.1 : exitEnd;

    if (tLocal >= enterStart && tLocal < visEnd) {
      const sc = h.scale ?? 3;
      const topY = h.y ?? 88;
      const inP = isCutStart ? 1.0 : clamp01((tLocal - enterStart) / 0.1);
      const outP = h.nextIsMidSwap ? clamp01((visEnd - tLocal) / 0.1) : 1.0;
      const alpha = Math.min(inP, outP);
      const ent = easeOutCubic(inP);
      const yOffset = Math.round(lerp(3, 0, ent));

      if (alpha >= 0.99) {
        drawHeadlineStack(fb, h.lines, 180, topY + yOffset, {
          scale: sc,
          lineGap: sc >= 4 ? 8 : 7,
          defaultColor: ink,
          highlightColor: accent,
          greenColor: V2_PAL.textGreen,
          blueColor: V2_PAL.textBlue,
          redColor: V2_PAL.textRed,
          purpleColor: V2_PAL.textPurple,
          outlineColor: V2_PAL.outline,
          outlineThickness: sc >= 3 ? 2 : 1,
        });
      } else if (alpha > 0.02) {
        HEADLINE_SCRATCH.u32.fill(0);
        drawHeadlineStack(HEADLINE_SCRATCH, h.lines, 180, topY + yOffset, {
          scale: sc,
          lineGap: sc >= 4 ? 8 : 7,
          defaultColor: ink,
          highlightColor: accent,
          greenColor: V2_PAL.textGreen,
          blueColor: V2_PAL.textBlue,
          redColor: V2_PAL.textRed,
          purpleColor: V2_PAL.textPurple,
          outlineColor: V2_PAL.outline,
          outlineThickness: sc >= 3 ? 2 : 1,
        });
        const su = HEADLINE_SCRATCH.u32;
        const du = fb.u32;
        for (let y = 0; y < HEADLINE_SCRATCH.h; y++) {
          const row = y * VIRTUAL_W;
          for (let x = 0; x < VIRTUAL_W; x++) {
            const px = su[row + x];
            if ((px >>> 24) >= 128 && alpha > bayerThreshold(x, y, false)) {
              du[row + x] = px;
            }
          }
        }
      }
      break;
    }
  }

  if (vars.watermark) {
    drawPixelText(fb, vars.watermark, 180, 560, {
      scale: 2,
      color: "#6B80A8",
      outlineColor: V2_PAL.outline,
      align: "center",
    });
  }
}

/** Crisp scale=2 (42 px @ 1080p) pill badge with optional ordered-Bayer alpha ramp (zero 1f pop!). */
export function drawCrispBadge(fb, cx, cy, text, opts = {}) {
  const {
    color = "#FFFFFF",
    bg = "#0A1020",
    border = "#4CC4F0",
    scale = 2,
    padX = 7,
    padY = 4,
    alpha = 1.0,
  } = opts;
  const a = clamp01(alpha);
  if (a <= 0.02) return;
  const { width: tw, height: th } = measurePixelText(text, scale, 1);
  const bw = tw + padX * 2;
  const bh = th + padY * 2;
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(cy - bh / 2);

  if (a >= 0.99) {
    fb.fillRect(bx - 1, by - 1, bw + 2, bh + 2, V2_PAL.outline);
    fb.fillRect(bx, by, bw, bh, bg);
    fb.strokeRect1px(bx, by, bw, bh, border);
    drawPixelText(fb, text, cx, by + padY, {
      scale,
      color,
      outlineColor: V2_PAL.outline,
      align: "center",
    });
    return;
  }

  BADGE_SCRATCH.u32.fill(0);
  const localBy = 24;
  BADGE_SCRATCH.fillRect(bx - 1, localBy - 1, bw + 2, bh + 2, V2_PAL.outline);
  BADGE_SCRATCH.fillRect(bx, localBy, bw, bh, bg);
  BADGE_SCRATCH.strokeRect1px(bx, localBy, bw, bh, border);
  drawPixelText(BADGE_SCRATCH, text, cx, localBy + padY, {
    scale,
    color,
    outlineColor: V2_PAL.outline,
    align: "center",
  });
  const su = BADGE_SCRATCH.u32;
  const du = fb.u32;
  for (let sy = Math.max(0, localBy - 2); sy < Math.min(BADGE_SCRATCH.h, localBy + bh + 3); sy++) {
    const ty = by + (sy - localBy);
    if (ty < 0 || ty >= fb.h) continue;
    const sRow = sy * VIRTUAL_W;
    const dRow = ty * VIRTUAL_W;
    for (let x = Math.max(0, bx - 2); x < Math.min(VIRTUAL_W, bx + bw + 3); x++) {
      const px = su[sRow + x];
      if ((px >>> 24) >= 128 && a > bayerThreshold(x, ty, false)) {
        du[dRow + x] = px;
      }
    }
  }
}

/** Draw live animated colorful social-feed cards strictly inside a smartphone screen rectangle. */
export function drawLiveFeedInsideRect(fb, sx, sy, sw, sh, scrollPx, opts = {}) {
  const { mood = "mixed" } = opts;
  fb.fillRect(sx, sy, sw, sh, "#0B1F38");
  const cardH = 28;
  const gap = 4;
  const stride = cardH + gap;
  const offset = ((Math.round(scrollPx) % (stride * 4)) + stride * 4) % (stride * 4);
  const themes =
    mood === "badnews"
      ? [
          { img: "#BF2A45", hi: "#FF4D6A", dot: "#FDD13F" },
          { img: "#8F1E34", hi: "#FF7A90", dot: "#FF9B3E" },
          { img: "#A82A3B", hi: "#FF4D6A", dot: "#FFFFFF" },
          { img: "#7D1A2B", hi: "#FF9B3E", dot: "#FF4D6A" },
        ]
      : [
          { img: "#238AC4", hi: "#56D2FF", dot: "#FF4D6A" },
          { img: "#BF2A45", hi: "#FF4D6A", dot: "#FDD13F" },
          { img: "#CC8B1B", hi: "#FDD13F", dot: "#4EE870" },
          { img: "#6D35A8", hi: "#C492FF", dot: "#56D2FF" },
        ];

  for (let i = -1; i < 5; i++) {
    const cy = sy + i * stride - (offset % stride) + 3;
    const th = themes[((i + Math.floor(offset / stride)) % 4 + 4) % 4];
    const y0 = Math.max(sy + 1, cy);
    const y1 = Math.min(sy + sh - 1, cy + cardH);
    if (y1 <= y0) continue;
    fb.fillRect(sx + 3, y0, sw - 6, y1 - y0, "#162E4D");
    const iy0 = Math.max(sy + 1, cy + 3);
    const iy1 = Math.min(sy + sh - 1, cy + 16);
    if (iy1 > iy0) {
      fb.fillRect(sx + 6, iy0, sw - 12, iy1 - iy0, th.img);
      if (cy + 6 >= iy0 && cy + 10 < iy1) {
        fb.fillRect(sx + 9, cy + 6, 10, 4, th.hi);
        fb.fillRect(sx + sw - 13, cy + 6, 4, 4, th.dot);
      }
    }
    const barY = cy + 20;
    if (barY >= sy + 2 && barY + 2 < sy + sh - 1) {
      fb.fillRect(sx + 6, barY, Math.floor((sw - 14) * 0.72), 2, "#C9F6FF");
    }
  }
}

/**
 * Draw animated 3-reel symbols directly inside the bg-arcade-360x640.png slot windows.
 * Supports optional camera `zoom` & `(pivX, pivY)` so Scene 2 can push-in dynamically and
 * Scene 4 split-screen can scale cleanly inside the right column without clipping!
 */
export function drawArcadeSlotOverlay(fb, t, opts = {}) {
  const {
    reelScrolls = [0, 0, 0],
    leverPull = 0,
    jackpotGlow = 0,
    sprites = {},
    offsetX = 0,
    offsetY = 0,
    zoom = 1.0,
    pivX = 170,
    pivY = 360,
  } = opts;
  const out = V2_PAL.outline;
  const iconKeys = ["cat", "alert", "star", "heart"];
  const reelXs = [90, 145, 200];
  const reelW = 50;
  const reelY = 314;
  const reelH = 78;

  const mapX = (wx) => Math.round(pivX + (wx - pivX) * zoom + offsetX);
  const mapY = (wy) => Math.round(pivY + (wy - pivY) * zoom + offsetY);

  // Chasing golden marquee bulbs along arched brass crown
  for (let i = 0; i < 9; i++) {
    const frac = i / 8;
    const bx = mapX(lerp(88, 252, frac));
    const by = mapY(268 - Math.sin(frac * Math.PI) * 20);
    const lit = (Math.floor(t * 9) + i) % 3 === 0 || (jackpotGlow > 0.25 && (Math.floor(t * 14) + i) % 2 === 0);
    fb.fillCircle(bx, by, Math.max(1.8, 2.8 * zoom), lit ? "#FFF5B5" : "#59380D", out);
  }

  // Spinning icons clipped cleanly inside the 3 cream windows
  for (let r = 0; r < 3; r++) {
    const rx = mapX(reelXs[r]);
    const ry = mapY(reelY);
    const rw = Math.max(8, Math.round(reelW * zoom));
    const rh = Math.max(12, Math.round(reelH * zoom));
    fb.fillRect(rx + 1, ry + 1, rw - 2, rh - 2, "#EEF4FF");
    const shadeH = Math.max(3, Math.round(7 * zoom));
    fb.fillRect(rx + 1, ry + 1, rw - 2, shadeH, "#BACCE6");
    fb.fillRect(rx + 1, ry + rh - shadeH - 1, rw - 2, shadeH, "#BACCE6");

    const pos = reelScrolls[r];
    const baseIdx = Math.floor(pos);
    const frac = pos - baseIdx;
    const isSpinning = frac > 0.04 && frac < 0.96;

    for (let k = -1; k <= 1; k++) {
      const symIdx = ((baseIdx + k) % 4 + 4) % 4;
      const symY = Math.round(ry + rh / 2 + (k - frac) * 46 * zoom);
      const pad = Math.round(14 * zoom);
      if (symY < ry + pad || symY > ry + rh - pad) continue;
      const sz = Math.max(12, Math.round((isSpinning ? 30 : 38) * zoom));
      if (!blitSpriteCentered(fb, sprites[iconKeys[symIdx]], rx + rw / 2, symY, sz, sz)) {
        const cols = ["#F29452", "#FF4D6A", "#FDD13F", "#FF4D8A"];
        fb.fillCircle(rx + rw / 2, symY, Math.max(5, 12 * zoom), cols[symIdx], out);
      }
    }
    // Red payline pointer ticks
    const tickW = Math.max(2, Math.round(4 * zoom));
    fb.fillRect(rx, ry + Math.floor(rh / 2) - 1, tickW, 3, "#FF4D6A");
    fb.fillRect(rx + rw - tickW, ry + Math.floor(rh / 2) - 1, tickW, 3, "#FF4D6A");
  }

  // Mechanical brass & crimson side lever anchored at exact pivot (284, 376)
  const px = mapX(284);
  const py = mapY(376);
  const kx = mapX(284 + 24);
  const ky = mapY(lerp(376 - 64, 376 + 44, leverPull));
  fb.fillShadedCapsule(px, py, kx, ky, Math.max(2, 3.2 * zoom), ["#566D94", "#8FA8CF", "#DCEBFF"], { outlineHex: out });
  fb.fillShadedEllipsoid(kx, ky, Math.max(6, 12 * zoom), Math.max(6, 12 * zoom), ["#7A182B", "#BF2A45", "#FF4D6A", "#FFB0BE"], {
    outlineHex: out,
  });

  // Glowing golden dopamine impulses flowing down all 3 floor neural conduits
  const pulseSpeed = jackpotGlow > 0.2 ? 2.4 : 1.35;
  for (let i = 0; i < 4; i++) {
    const ph = (((t * pulseSpeed + i * 0.25) % 1) + 1) % 1;
    const wy = lerp(508, 636, ph);
    const col = jackpotGlow > 0.2 ? "#FDD13F" : "#9AE6FF";
    const rad = Math.max(2.5, 4.2 * zoom);
    // Center conduit
    fb.fillCircle(mapX(170), mapY(wy), rad, col, out);
    // Left & right flared floor conduits
    const spread = ph * 64;
    fb.fillCircle(mapX(132 - spread), mapY(wy), Math.max(2, 3.2 * zoom), col, out);
    fb.fillCircle(mapX(208 + spread), mapY(wy), Math.max(2, 3.2 * zoom), col, out);
  }
}
