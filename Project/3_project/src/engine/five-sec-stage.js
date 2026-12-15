/**
 * Episode-Specific 8-Bit / 16-Bit Pixel Art Stage — "The 5-Second Rule Has a Flaw"
 *
 * Pure deterministic rendering functions (360x640 PixelBuffer, 4x4 Bayer dithering,
 * 1-vpx #101322 outlines, zero unseeded randomness, periodic loop math).
 */

import {
  PixelBuffer,
  VIRTUAL_W,
  VIRTUAL_H,
  bayerRampU32,
  bayerThreshold,
  clamp01,
  easeInCubic,
  easeOutCubic,
  hexToU32,
  lerp,
  mulberry32,
  seg,
  springStep,
} from "./pixel-renderer.js";
import { drawKawaiiFace } from "./kawaii-rig.js";
import { drawPixelText, measurePixelText } from "./pixel-font.js";
import { drawSplitDivider } from "./ui-widgets.js";

const GUMMY_RAMP = ["#9E4B0E", "#D97A12", "#F7B526", "#FFE87C"];
const MICROBE_RAMP = ["#175429", "#2C8E46", "#58E074", "#C2FFD0"];
const MELON_RAMP = ["#8F1A2C", "#D4334B", "#FF5266", "#FFA1AC"];
const MELON_RIND = ["#1D5930", "#389450", "#6CD67A"];
const BREAD_CRUST = ["#6B3618", "#9E5324", "#C9783A"];
const BREAD_CRUMB = ["#B88952", "#DEB87E", "#F5DEC0", "#FFF4DF"];
const CARPET_RAMP = ["#4D1F35", "#85385A", "#C46382", "#FAD2CC"];
const STEEL_RAMP = ["#2C465E", "#4F7899", "#8BBCE0", "#D9F2FF"];

const _gummyBuf = new PixelBuffer(144, 144);
const _microbeBuf = new PixelBuffer(60, 60);
const _propBuf = new PixelBuffer(96, 96);

/**
 * Shared periodic hover height for Frame 0 and Frame 1800 seamless loop.
 * Uses -cos(phase * 16) so f(0) === f(DUR) and dy/dt === 0 at the seam.
 */
export function periodicGummyHoverY(tGlobal, dur, baseY = 268, amp = 5.5) {
  const phase = (tGlobal / Math.max(0.001, dur)) * Math.PI * 2;
  return baseY - Math.cos(phase * 16) * amp;
}

/**
 * Cozy 16-bit kitchen backdrop (hybrid Gemini quantized PNG + exact 1-vpx/frame dust motes).
 */
export function drawKitchenStage(fb, bgImg, cam, tGlobal, dur, pal) {
  fb.clear(pal.bgTop);
  const dx = cam.tx(0);
  const dy = cam.ty(0);
  const tw = cam.tr(VIRTUAL_W);
  const th = cam.tr(VIRTUAL_H);

  if (bgImg && bgImg.naturalWidth > 0) {
    fb.blitExternalImage(bgImg, dx, dy, tw, th);
  } else {
    fb.fillBayerVerticalGradient([pal.bgTop, pal.bgMid, pal.bgBottom]);
    const floorY = cam.ty(416);
    fb.fillRect(0, floorY, VIRTUAL_W, VIRTUAL_H - floorY, "#8A3A1E");
  }

  // Exact 1-vpx/frame periodic warm dust motes (5 exact wraps across 1800 frames)
  const rng = mulberry32(505);
  const phase = (tGlobal / Math.max(0.001, dur)) * Math.PI * 2;
  const scrollPx = (tGlobal / Math.max(0.001, dur)) * 1800;
  const moteA = hexToU32("#FFE0A8");
  const moteB = hexToU32("#E0A889");
  for (let i = 0; i < 20; i++) {
    const bx = (rng() * VIRTUAL_W + scrollPx * (i % 2 === 0 ? 1 : -1) + VIRTUAL_W * 10) % VIRTUAL_W;
    const by = 188 + rng() * 340 + Math.sin(phase * 4 + i * 1.7) * 4;
    const sx = cam.tx(bx);
    const sy = cam.ty(by);
    if (sy > 186 && sy < 620) {
      fb.fillRect(sx, sy, 2, 2, i % 3 === 0 ? moteA : moteB);
    }
  }
}

/**
 * Rich 16-Bit Laboratory Bench Backdrop (lit overhead inspection cone, tiled lab backsplash,
 * perspective bench counter ledge, subtle glassware silhouettes, and animated ambient motes).
 */
export function drawLabBackdrop(fb, tGlobal, dur, pal, opts = {}) {
  const { showBench = true } = opts;
  fb.fillBayerVerticalGradient([pal.bgBottom, "#2B1622", "#3D1F2E", "#24121B"]);

  // Subtle architectural lab backsplash tiles (y = 186..512)
  const tileLine = hexToU32("#201018");
  const tileHi = hexToU32("#4A2738");
  for (let y = 188; y < 512; y += 28) {
    fb.fillRect(0, y, VIRTUAL_W, 1, tileLine);
    fb.fillRect(0, y + 1, VIRTUAL_W, 1, tileHi);
  }
  for (let x = 20; x < VIRTUAL_W; x += 36) {
    for (let y = 188; y < 512; y += 28) {
      const off = ((y / 28) | 0) % 2 === 0 ? 0 : 18;
      fb.fillRect((x + off) % VIRTUAL_W, y, 1, 28, tileLine);
    }
  }

  // Warm overhead inspection lamp spotlight cone (pulsing subtly so stage feels alive)
  const lampPulse = 0.56 + 0.08 * Math.sin(tGlobal * 3.8);
  fb.drawBayerRadialGlow(180, 325, 168, "#5A2A3E", lampPulse);
  fb.drawBayerRadialGlow(180, 365, 96, "#7A3B48", 0.32);

  // Subtle 16-bit lab bench top & wood apron at lower stage (y = 512..640)
  if (showBench) {
    const benchY = 512;
    fb.fillRect(0, benchY - 2, VIRTUAL_W, 2, "#101322");
    fb.fillRect(0, benchY, VIRTUAL_W, 4, "#8A4D3E");
    fb.fillRect(0, benchY + 4, VIRTUAL_W, 14, "#592D2E");
    fb.fillRect(0, benchY + 18, VIRTUAL_W, 2, "#101322");
    fb.fillRect(0, benchY + 20, VIRTUAL_W, VIRTUAL_H - (benchY + 20), "#2B151D");
    // Subtle dark cabinet panel bevels below bench
    for (let cx = 18; cx < VIRTUAL_W - 20; cx += 110) {
      fb.strokeRect1px(cx, benchY + 30, 96, 86, "#42212C");
      fb.strokeRect1px(cx + 1, benchY + 31, 94, 84, "#1C0D13");
    }

    // Distant silhouette lab flask (left) & beaker (right) resting on far shelf (low-contrast depth)
    const glassFill = "#351B29";
    const glassEdge = "#593044";
    // Left Erlenmeyer silhouette
    fb.fillRect(16, 476, 10, 14, glassFill);
    fb.fillRect(10, 490, 22, 20, glassFill);
    fb.strokeRect1px(16, 476, 10, 14, glassEdge);
    fb.strokeRect1px(10, 490, 22, 20, glassEdge);
    // Right beaker silhouette
    fb.fillRect(326, 482, 22, 28, glassFill);
    fb.strokeRect1px(326, 482, 22, 28, glassEdge);
    fb.fillRect(328, 496, 18, 12, "#244A34");
  }

  // Animated floating microscope dust/spores drifting continuously (prevents dead still stretches)
  const rng = mulberry32(909);
  const scroll = (tGlobal / Math.max(0.001, dur)) * 1800;
  const spA = hexToU32("#E8B49A");
  const spB = hexToU32("#78E090");
  for (let i = 0; i < 24; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    const px = Math.round((rng() * VIRTUAL_W + scroll * dir * (0.5 + (i % 3) * 0.25) + VIRTUAL_W * 20) % VIRTUAL_W);
    const py = Math.round(192 + rng() * 310 + Math.sin(tGlobal * 2.4 + i * 1.5) * 6);
    fb.fillRect(px, py, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1, i % 5 === 0 ? spB : spA);
  }
}

/**
 * Crisp 2-frame Bayer radial burst clamped below y=186 (never washes top HUD, zero hard flat sheet).
 */
export function drawImpactBurst(fb, cx, cy, tGlobal, hitTime, dur = 0.036, colorHex = "#FFF6D6") {
  const dt = tGlobal - hitTime;
  if (dt < 0 || dt > dur) return;
  const strength = Math.pow(1 - dt / dur, 1.2) * 0.8;
  const u32 = hexToU32(colorHex);
  const radius = 195;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(fb.w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(186, Math.floor(cy - radius));
  const y1 = Math.min(fb.h - 1, Math.ceil(cy + radius));
  const r2 = radius * radius;
  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    const dy2 = dy * dy;
    const row = y * fb.w;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const d2 = dx * dx + dy2;
      if (d2 >= r2) continue;
      const falloff = Math.pow(1 - Math.sqrt(d2) / radius, 1.6) * strength;
      if (falloff > bayerThreshold(x, y, false)) {
        fb.u32[row + x] = u32;
      }
    }
  }
}

/**
 * Crisp top-to-bottom cyan scanner cutaway wipe (sweeps strictly downward from startY -> 640).
 */
export function drawTopDownCutawayWipe(fb, nextFb, progress, startY = 186, borderHex = "#56E4EA") {
  const p = clamp01(progress);
  if (p <= 0.005) return;
  const cutY = Math.round(lerp(startY, fb.h, p));
  const borderU = hexToU32(borderHex);
  const darkU = hexToU32("#080D0E");
  for (let y = startY; y < cutY; y++) {
    const off = y * fb.w;
    fb.u32.set(nextFb.u32.subarray(off, off + fb.w), off);
  }
  if (p < 0.995 && cutY < fb.h - 2) {
    fb.fillRect(0, cutY - 2, fb.w, 2, borderU);
    fb.fillRect(0, cutY, fb.w, 1, darkU);
  }
}

/**
 * Helper: fill a Bayer-shaded ellipse directly onto a target PixelBuffer.
 */
function fillBayerOval(buf, cx, cy, rx, ry, rampHex, lightDx = -0.35, lightDy = -0.45) {
  const ramp = rampHex.map((h) => hexToU32(h));
  const x0 = Math.max(1, Math.floor(cx - rx));
  const x1 = Math.min(buf.w - 2, Math.ceil(cx + rx));
  const y0 = Math.max(1, Math.floor(cy - ry));
  const y1 = Math.min(buf.h - 2, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    const ny = (y - cy) / Math.max(1, ry);
    const row = y * buf.w;
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(1, rx);
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const nz = Math.sqrt(Math.max(0, 1 - r2));
      const dot = clamp01(0.32 + 0.56 * nz + 0.34 * (nx * lightDx + ny * lightDy));
      buf.u32[row + x] = bayerRampU32(ramp, dot, x, y, false);
    }
  }
}

/**
 * Hero Golden 16-Bit Pixel Gummy Bear with unbroken 1-vpx #101322 outer outline,
 * glossy highlights, squash-and-stretch, optional animated crown, and up to 8 crawling microbes.
 */
export function drawGummyBear(fb, cx, cy, opts = {}) {
  const {
    scale = 1.0,
    squashX = 1.0,
    squashY = 1.0,
    t = 0,
    mood = "surprised",
    lookX = 0,
    lookY = 0,
    sweat = false,
    armAngle = 0,
    crown = false,
    crownLiftY = 0,
    outlineHex = "#101322",
    shadowOnFloorY = null,
    germsOnBody = 0,
  } = opts;

  if (shadowOnFloorY !== null) {
    const dist = Math.max(0, shadowOnFloorY - cy);
    const frac = clamp01(1 - dist / 240);
    const srx = Math.max(6, Math.round((16 + 18 * frac) * scale * squashX));
    const sry = Math.max(2, Math.round((3 + 4 * frac) * scale));
    const sy = Math.round(shadowOnFloorY);
    for (let y = sy - sry; y <= sy + sry; y++) {
      const ny = (y - sy) / Math.max(1, sry);
      for (let x = Math.round(cx - srx); x <= Math.round(cx + srx); x++) {
        const nx = (x - cx) / Math.max(1, srx);
        if (nx * nx + ny * ny <= 1) {
          if (0.45 + 0.4 * frac > bayerThreshold(x, y, false)) {
            fb.blendPixel(x, y, 16, 9, 14, 0.52);
          }
        }
      }
    }
  }

  _gummyBuf.clearTransparent();
  const bx = 72;
  const by = 76;
  const sx = scale * squashX;
  const sy = scale * squashY;

  fillBayerOval(_gummyBuf, bx - 11 * sx, by + 23 * sy, 7.5 * sx, 6.5 * sy, GUMMY_RAMP);
  fillBayerOval(_gummyBuf, bx + 11 * sx, by + 23 * sy, 7.5 * sx, 6.5 * sy, GUMMY_RAMP);
  fillBayerOval(_gummyBuf, bx, by + 9 * sy, 18 * sx, 18 * sy, GUMMY_RAMP);

  const armY = by + (4 + armAngle * 6) * sy;
  fillBayerOval(_gummyBuf, bx - 19 * sx, armY, 7 * sx, 6 * sy, GUMMY_RAMP);
  fillBayerOval(_gummyBuf, bx + 19 * sx, armY, 7 * sx, 6 * sy, GUMMY_RAMP);

  fillBayerOval(_gummyBuf, bx - 13 * sx, by - 26 * sy, 7 * sx, 7 * sy, GUMMY_RAMP);
  fillBayerOval(_gummyBuf, bx + 13 * sx, by - 26 * sy, 7 * sx, 7 * sy, GUMMY_RAMP);
  _gummyBuf.fillCircle(bx - 13 * sx, by - 26 * sy, Math.max(2, 3 * sx), "#C96A10");
  _gummyBuf.fillCircle(bx + 13 * sx, by - 26 * sy, Math.max(2, 3 * sx), "#C96A10");

  fillBayerOval(_gummyBuf, bx, by - 14 * sy, 17.5 * sx, 15.5 * sy, GUMMY_RAMP);

  const hlU = hexToU32("#FFF9D6");
  const hlW = hexToU32("#FFFFFF");
  _gummyBuf.fillEllipse(bx - 7 * sx, by - 22 * sy, Math.max(2, 3.5 * sx), Math.max(1.5, 2 * sy), hlU);
  _gummyBuf.setPixel(Math.round(bx - 8 * sx), Math.round(by - 23 * sy), hlW);
  _gummyBuf.fillEllipse(bx - 8 * sx, by + 4 * sy, Math.max(2, 3.2 * sx), Math.max(2, 5.2 * sy), hlU);
  _gummyBuf.fillEllipse(bx, by - 9 * sy, Math.max(3, 5.5 * sx), Math.max(2, 3.8 * sy), "#FFE87C");

  fb.blitBuffer(_gummyBuf, Math.round(cx - bx), Math.round(cy - by), outlineHex);

  drawKawaiiFace(fb, cx, cy - 13 * sy, {
    t,
    mood,
    lookX,
    lookY,
    eyeGap: 12 * sx,
    eyeRadius: 3.6 * Math.min(sx, sy),
    scale: Math.min(sx, sy) * 0.92,
    outlineHex,
    blushHex: "#FF6B7D",
    showBlush: true,
    sweat,
  });

  if (crown) {
    const crx = Math.round(cx);
    const cry = Math.round(cy - 34 * sy - crownLiftY);
    const cw = Math.round(20 * sx);
    const ch = Math.round(11 * sy);
    fb.fillRect(crx - Math.floor(cw / 2) - 1, cry - 1, cw + 2, ch + 2, outlineHex);
    fb.fillRect(crx - Math.floor(cw / 2), cry + 3, cw, ch - 3, "#FDD13F");
    fb.fillRect(crx - Math.floor(cw / 2), cry, 5, 5, "#FFF099");
    fb.fillRect(crx - 2, cry - 3, 5, 7, "#FFF099");
    fb.fillRect(crx + Math.floor(cw / 2) - 5, cry, 5, 5, "#FFF099");
    fb.setPixel(crx, cry + 6, hexToU32("#FF4D5E"));
    fb.setPixel(crx - 6, cry + 6, hexToU32("#4EE870"));
    fb.setPixel(crx + 6, cry + 6, hexToU32("#9ED5FF"));
    // Twinkling pixel sparkle beside crown
    if (crownLiftY < 2) {
      const spX = crx + Math.round(Math.sin(t * 7) * 16 * sx);
      const spY = cry - 4 + Math.round(Math.cos(t * 5) * 3);
      fb.drawLine(spX - 3, spY, spX + 3, spY, "#FFF7CC");
      fb.drawLine(spX, spY - 3, spX, spY + 3, "#FFF7CC");
    }
  }

  // Up to 8 lively crawling microbes clinging across gummy (unmistakable swarm silhouette at 360px!)
  if (germsOnBody > 0) {
    const spots = [
      [-18, 12, 0.58],
      [18, 10, 0.58],
      [-15, -24, 0.55],
      [15, -24, 0.55],
      [-8, 24, 0.56],
      [9, 24, 0.56],
      [-21, -4, 0.54],
      [21, -3, 0.54],
    ];
    const n = Math.min(spots.length, germsOnBody);
    for (let i = 0; i < n; i++) {
      const [ox, oy, ms] = spots[i];
      const wigX = Math.sin(t * 9.5 + i * 2.1) * 2.5;
      const wigY = Math.cos(t * 8.2 + i * 1.7) * 2.0;
      drawKawaiiMicrobe(fb, cx + ox * sx + wigX, cy + oy * sy + wigY, {
        scale: ms * scale,
        t,
        mood: "happy",
        seed: i + 11,
        running: false,
      });
    }
  }
}

/**
 * Adorable 16-Bit Mint-Green Kawaii Bacteria Sprite.
 */
export function drawKawaiiMicrobe(fb, cx, cy, opts = {}) {
  const {
    scale = 1.0,
    t = 0,
    mood = "happy",
    lookX = 0,
    lookY = 0,
    running = true,
    facing = 1,
    seed = 1,
    outlineHex = "#101322",
  } = opts;

  _microbeBuf.clearTransparent();
  const bx = 30;
  const by = 30;
  const rx = Math.max(4, 11 * scale);
  const ry = Math.max(3.5, 8.5 * scale);

  const spU = hexToU32("#2C8E46");
  const spikeCount = 6;
  for (let i = 0; i < spikeCount; i++) {
    const a = (i / spikeCount) * Math.PI * 2 + Math.sin(t * 7 + seed + i) * 0.16;
    const sx0 = bx + Math.cos(a) * (rx - 1);
    const sy0 = by + Math.sin(a) * (ry - 1);
    const sx1 = bx + Math.cos(a) * (rx + 3.5 * scale);
    const sy1 = by + Math.sin(a) * (ry + 3.5 * scale);
    _microbeBuf.drawLine(sx0, sy0, sx1, sy1, spU);
  }

  if (running && scale >= 0.48) {
    const legA = Math.sin(t * 22 + seed * 1.9) * 3.5 * scale;
    const legB = -legA;
    _microbeBuf.drawLine(bx - 3 * scale, by + ry - 1, bx - 4 * scale + legA, by + ry + 5 * scale, "#175429");
    _microbeBuf.drawLine(bx + 3 * scale, by + ry - 1, bx + 4 * scale + legB, by + ry + 5 * scale, "#175429");
  }

  fillBayerOval(_microbeBuf, bx, by, rx, ry, MICROBE_RAMP);
  if (scale >= 0.5) {
    _microbeBuf.fillCircle(bx - 3.5 * scale, by - 3.5 * scale, Math.max(1, 1.8 * scale), "#E6FFEB");
  }

  fb.blitBuffer(_microbeBuf, Math.round(cx - bx), Math.round(cy - by), outlineHex);

  if (scale >= 0.55) {
    drawKawaiiFace(fb, cx + facing * 1.2 * scale, cy + 0.5 * scale, {
      t,
      mood,
      lookX: lookX || facing * 0.5,
      lookY,
      eyeGap: 8 * scale,
      eyeRadius: 2.5 * scale,
      scale: scale * 0.72,
      outlineHex,
      blushHex: "#82F79C",
      showBlush: false,
      miniDotEyes: scale < 0.85,
      blinkOffset: seed * 0.7,
    });
  } else {
    const oU = hexToU32(outlineHex);
    fb.setPixel(Math.round(cx - 2), Math.round(cy - 1), oU);
    fb.setPixel(Math.round(cx + 2), Math.round(cy - 1), oU);
  }
}

/**
 * 16-Bit Pixel Watermelon Slice with animated sparkling water droplets.
 */
export function drawWatermelonSlice(fb, cx, cy, opts = {}) {
  const { scale = 1.0, t = 0, droplets = true, outlineHex = "#101322" } = opts;
  _propBuf.clearTransparent();
  const bx = 48;
  const by = 48;
  const w = Math.round(28 * scale);
  const h = Math.round(24 * scale);

  const rindU = MELON_RIND.map((c) => hexToU32(c));
  const fleshU = MELON_RAMP.map((c) => hexToU32(c));
  const pithU = hexToU32("#E8F7DC");

  for (let dy = -h; dy <= Math.round(h * 0.55); dy++) {
    const fracY = clamp01((dy + h) / (h * 1.4));
    const halfW = Math.round(fracY * w);
    const y = by + dy;
    if (y < 2 || y >= _propBuf.h - 2) continue;
    for (let dx = -halfW; dx <= halfW; dx++) {
      const x = bx + dx;
      if (x < 2 || x >= _propBuf.w - 2) continue;
      const curveY = h * 0.35 + (1 - (dx / Math.max(1, w)) ** 2) * (h * 0.2);
      if (dy > curveY) continue;
      const distBottom = curveY - dy;
      if (distBottom < 4.5 * scale) {
        const rv = clamp01(1 - distBottom / (4.5 * scale));
        _propBuf.u32[y * _propBuf.w + x] = bayerRampU32(rindU, rv, x, y);
      } else if (distBottom < 6.8 * scale) {
        _propBuf.u32[y * _propBuf.w + x] = pithU;
      } else {
        const shade = clamp01(0.35 + 0.45 * (1 - fracY) - 0.25 * (dx / Math.max(1, w)));
        _propBuf.u32[y * _propBuf.w + x] = bayerRampU32(fleshU, shade, x, y);
      }
    }
  }

  const seedU = hexToU32("#1E0D14");
  for (const [sx, sy] of [
    [-7, -1],
    [0, -7],
    [7, -1],
    [-4, 5],
    [5, 5],
  ]) {
    _propBuf.fillRect(
      Math.round(bx + sx * scale),
      Math.round(by + sy * scale),
      Math.max(1, Math.round(2 * scale)),
      Math.max(2, Math.round(3 * scale)),
      seedU,
    );
  }

  fb.blitBuffer(_propBuf, Math.round(cx - bx), Math.round(cy - by), outlineHex);

  if (droplets) {
    for (let i = 0; i < 3; i++) {
      const dropP = ((t * 1.65 + i * 0.33) % 1 + 1) % 1;
      const dx = Math.round(cx + (i - 1) * 14 * scale);
      const dy = Math.round(cy + (10 + dropP * 20) * scale);
      fb.fillCircle(dx, dy, Math.max(2, 2.6 * scale), "#66D9FF", outlineHex);
      fb.setPixel(dx - 1, dy - 1, hexToU32("#FFFFFF"));
    }
  }
}

/**
 * 16-Bit Pixel Bread / Toast Slice.
 */
export function drawToastSlice(fb, cx, cy, opts = {}) {
  const { scale = 1.0, outlineHex = "#101322" } = opts;
  _propBuf.clearTransparent();
  const bx = 48;
  const by = 48;
  const w = Math.round(20 * scale);
  const h = Math.round(18 * scale);

  fillBayerOval(_propBuf, bx, by - 9 * scale, w * 1.08, 9 * scale, BREAD_CRUST);
  _propBuf.fillRect(bx - w + 2, by - 9 * scale, (w - 2) * 2, h + 11 * scale, "#9E5324");
  fillBayerOval(_propBuf, bx, by - 8 * scale, w * 0.86, 6.5 * scale, BREAD_CRUMB);
  _propBuf.fillRect(bx - w + 5, by - 8 * scale, (w - 5) * 2, h + 7 * scale, "#DEB87E");
  _propBuf.fillRect(bx - w + 6, by - 8 * scale, (w - 6) * 2, 3, "#FFF4DF");
  const poreU = hexToU32("#B88952");
  for (const [px, py] of [
    [-6, -2],
    [4, 2],
    [-3, 7],
    [7, -4],
    [0, 10],
  ]) {
    _propBuf.fillRect(Math.round(bx + px * scale), Math.round(by + py * scale), 2, 2, poreU);
  }

  fb.blitBuffer(_propBuf, Math.round(cx - bx), Math.round(cy - by), outlineHex);
}

/**
 * Arcade Pixel Countdown Badge ("5.0 S" -> "4.3 S" -> "< 1 SEC" red alert).
 */
export function drawRetroTimerBadge(fb, cx, cy, labelStr, opts = {}) {
  const { alert = false, scale = 2, outlineHex = "#101322", pulse = 1.0 } = opts;
  const { width: tw, height: th } = measurePixelText(labelStr, scale, 1, false);
  const bw = Math.round((tw + 22) * pulse);
  const bh = Math.round((th + 14) * pulse);
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(cy - bh / 2);
  const borderHex = alert ? "#FF6B7D" : "#FDD13F";
  const bgHex = alert ? "#52101E" : "#1A0F16";
  const textHex = alert ? "#FFFFFF" : "#FDD13F";

  fb.fillRect(bx - 1, by, bw + 2, bh, outlineHex);
  fb.fillRect(bx, by - 1, bw, bh + 2, outlineHex);
  fb.fillRect(bx + 1, by + 1, bw - 2, bh - 2, bgHex);
  fb.strokeRect1px(bx + 1, by + 1, bw - 2, bh - 2, borderHex);

  drawPixelText(fb, labelStr, cx, Math.round(cy - th / 2), {
    scale,
    color: textHex,
    outlineColor: outlineHex,
    align: "center",
    outlineThickness: 1,
  });
}

/**
 * Gleaming flat Stainless-Steel / Ceramic-Tile cross-section.
 */
export function drawSteelSurface(fb, x0, x1, topY, botY, tGlobal) {
  const ramp = STEEL_RAMP.map((c) => hexToU32(c));
  const outU = hexToU32("#101322");
  const gleamPhase = (tGlobal * 42) % (x1 - x0 + 80);

  fb.fillRect(x0, topY - 2, x1 - x0, 2, outU);
  for (let y = topY; y < botY; y++) {
    const dy = y - topY;
    const baseShade = dy < 6 ? 0.92 : clamp01(0.75 - dy / Math.max(1, (botY - topY) * 1.1));
    const row = y * fb.w;
    for (let x = x0; x < x1; x++) {
      const diag = x - x0 + dy * 0.65 - gleamPhase;
      const glint = Math.abs(diag) < 10 ? 0.28 : 0;
      fb.u32[row + x] = bayerRampU32(ramp, clamp01(baseShade + glint), x, y, false);
    }
  }
  const midX = Math.round((x0 + x1) * 0.5);
  fb.fillRect(midX, topY, 2, botY - topY, "#1F3447");
  fb.fillRect(x0, topY, x1 - x0, 2, "#E6F7FF");
}

/**
 * Magnified woven tufted Carpet fiber cross-section showing deep valleys that trap microbes.
 */
export function drawCarpetSurface(fb, x0, x1, topY, botY, tGlobal) {
  const outU = hexToU32("#101322");
  const deepU = hexToU32("#1C0B15");
  const backingY = topY + 42;

  fb.fillRect(x0, topY, x1 - x0, backingY - topY, deepU);
  for (let y = backingY; y < botY; y++) {
    const row = y * fb.w;
    for (let x = x0; x < x1; x++) {
      const weave = ((x >> 2) + (y >> 2)) & 1;
      fb.u32[row + x] = weave ? hexToU32("#4A2632") : hexToU32("#361A24");
    }
  }
  fb.fillRect(x0, backingY, x1 - x0, 2, outU);

  const loopPitch = 22;
  const ramp = CARPET_RAMP.map((c) => hexToU32(c));
  for (let lx = x0 + 12; lx < x1 - 6; lx += loopPitch) {
    const sway = Math.sin(tGlobal * 3.2 + lx * 0.1) * 1.1;
    for (let s = 0; s <= 24; s++) {
      const a = (s / 24) * Math.PI;
      const px = lx + Math.cos(a) * 6.5 + sway * Math.sin(a);
      const py = topY + 12 - Math.sin(a) * 11;
      const shade = clamp01(0.35 + 0.58 * Math.sin(a));
      fb.fillCircle(px, py, 3.6, bayerRampU32(ramp, shade, px | 0, py | 0), "#101322");
    }
    for (let sy = topY + 12; sy <= backingY; sy += 2) {
      fb.fillRect(Math.round(lx - 8), sy, 5, 3, "#85385A");
      fb.fillRect(Math.round(lx + 4), sy, 5, 3, "#4D1F35");
      fb.setPixel(Math.round(lx - 9), sy, outU);
      fb.setPixel(Math.round(lx + 9), sy, outU);
    }
  }
}

/**
 * Crisp Phone-Legible Pill Backing (defaults to scale=2 = 42 px @ 1080p / 14 px on 360px phone!).
 */
export function drawCaptionPill(fb, cx, cy, text, opts = {}) {
  const {
    scale = 2,
    color = "#FFFFFF",
    bgHex = "#160C12",
    borderHex = null,
    outlineHex = "#0B0D17",
    padX = scale >= 2 ? 7 : 6,
    padY = scale >= 2 ? 4 : 3,
  } = opts;
  const tall = scale === 1;
  const { width: tw, height: th } = measurePixelText(text, scale, 1, tall);
  const bw = tw + padX * 2;
  const bh = th + padY * 2;
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(cy - padY);
  fb.fillRect(bx - 1, by, bw + 2, bh, outlineHex);
  fb.fillRect(bx, by - 1, bw, bh + 2, outlineHex);
  fb.fillRect(bx, by, bw, bh, bgHex);
  if (borderHex) fb.strokeRect1px(bx, by, bw, bh, borderHex);
  drawPixelText(fb, text, cx, cy, {
    scale,
    tall,
    color,
    outlineColor: outlineHex,
    align: "center",
  });
}

/**
 * Crisp Arcade Binary Vote Pill ("YES" / "NO") — scales text & box together cleanly (zero overflow).
 */
export function drawVotePill(fb, cx, cy, w, h, label, bgHex, hiHex, opts = {}) {
  const { outlineHex = "#101322", pulse = 1.0 } = opts;
  const pw = Math.round(w * pulse);
  const ph = Math.round(h * pulse);
  const x = Math.round(cx - pw / 2);
  const y = Math.round(cy - ph / 2);

  fb.fillRect(x - 1, y + 1, pw + 2, ph + 2, outlineHex);
  fb.fillRect(x + 1, y - 1, pw - 2, ph + 4, outlineHex);
  fb.fillRect(x, y, pw, ph, bgHex);
  fb.fillRect(x + 2, y + 1, pw - 4, 4, hiHex);
  fb.fillRect(x + 2, y + ph - 4, pw - 4, 4, outlineHex);

  const { height: th } = measurePixelText(label, 2, 1, false);
  if (pw >= 48) {
    drawPixelText(fb, label, cx, Math.round(cy - th / 2) - 1, {
      scale: 2,
      color: "#FFFFFF",
      outlineColor: outlineHex,
      align: "center",
      outlineThickness: 1,
    });
  }
}

/**
 * Shared Steel/Tile vs Carpet Showdown Frame Renderer.
 * Used BOTH by `scene-moisture` (inside its offscreen cutaway buffer for the real 0.7s cyan
 * `drawCutawayWipe` across 18.05..18.75s) AND by `scene-twist` from 18.75s onward (zero seam!).
 */
export function drawSurfaceShowdownFrame(fb, cam, tGlobal, dur, pal, opts = {}) {
  const {
    silenceT = 19.95,
    twistT = 20.625,
    splitAmt = 1.0,
  } = opts;

  drawLabBackdrop(fb, tGlobal, dur, pal, { showBench: false });

  const leftShift = Math.round((1 - splitAmt) * -190);
  const rightShift = Math.round((1 - splitAmt) * 190);
  const surfTopY = 428;
  const surfBotY = 502;

  const lx0 = Math.max(0, leftShift);
  const lx1 = Math.max(0, Math.min(178, 178 + leftShift));
  if (lx1 > lx0) drawSteelSurface(fb, lx0, lx1, surfTopY, surfBotY, tGlobal);

  const rx0 = Math.min(VIRTUAL_W, Math.max(182, 182 + rightShift));
  const rx1 = Math.min(VIRTUAL_W, VIRTUAL_W + rightShift);
  if (rx1 > rx0) drawCarpetSurface(fb, rx0, rx1, surfTopY, surfBotY, tGlobal);

  // Pre-payoff silence anticipation: asymmetric hover + upward anticipation lift + nervous shudder!
  const inSilence = tGlobal >= silenceT && tGlobal < twistT;
  const antLift = inSilence ? seg(tGlobal, silenceT, 0.35, easeOutCubic) * -10 : 0;
  const idleBobL = !inSilence && tGlobal < twistT ? Math.sin(tGlobal * 5.2) * 4.5 : 0;
  const idleBobR = !inSilence && tGlobal < twistT ? Math.sin(tGlobal * 5.2 + 1.8) * 4.5 : 0;
  const shiver = inSilence ? Math.sin(tGlobal * 48) * 2.2 : 0;

  // Slightly staggered landings (left drops 0.03s ahead -> zero robotic twinning!)
  const dropL = seg(tGlobal, twistT, 0.22, easeInCubic);
  const dropR = seg(tGlobal, twistT + 0.03, 0.22, easeInCubic);
  const gummyYL = lerp(296 + idleBobL + antLift, surfTopY - 30, dropL);
  const gummyYR = lerp(304 + idleBobR + antLift, surfTopY - 33, dropR);

  let sqXL = 1.0, sqYL = 1.0;
  if (tGlobal >= twistT + 0.22) {
    const sq = springStep(tGlobal - (twistT + 0.22), 1.0, 0.0, { freq: 3.4, zeta: 0.48 });
    sqXL = 1.0 + 0.24 * sq;
    sqYL = 1.0 - 0.2 * sq;
  }
  let sqXR = 1.0, sqYR = 1.0;
  if (tGlobal >= twistT + 0.25) {
    const sq = springStep(tGlobal - (twistT + 0.25), 1.0, 0.0, { freq: 3.4, zeta: 0.48 });
    sqXR = 1.0 + 0.22 * sq;
    sqYR = 1.0 - 0.18 * sq;
  }

  const landedL = tGlobal >= twistT + 0.22;
  const landedR = tGlobal >= twistT + 0.25;
  const leftCx = cam.tx(90 + leftShift + shiver);
  const rightCx = cam.tx(270 + rightShift - shiver);

  // LEFT (STEEL/TILE): microbes sit exposed on flat top -> 8-microbe crawling swarm on impact!
  const panicShake = landedL ? Math.sin(tGlobal * 26) * 1.4 : 0;
  for (let i = 0; i < 6; i++) {
    const bx = leftCx + (i - 2.5) * 22;
    const hop = Math.abs(Math.sin(tGlobal * 9 + i * 1.3)) * 3.5;
    if (!landedL || i === 0 || i === 5) {
      drawKawaiiMicrobe(fb, bx, surfTopY - 6 - hop, {
        scale: 0.62,
        t: tGlobal,
        mood: "happy",
        running: false,
        seed: 60 + i,
      });
    }
  }
  drawGummyBear(fb, leftCx + panicShake, cam.ty(gummyYL), {
    scale: 0.96,
    squashX: sqXL,
    squashY: sqYL,
    t: tGlobal,
    mood: landedL ? "worried" : "surprised",
    lookY: landedL ? 0.2 : 0.6,
    sweat: landedL,
    armAngle: landedL ? -0.65 : -0.85,
    germsOnBody: landedL ? 8 : 0,
  });

  // RIGHT (CARPET): crowned gummy rests cleanly on top tips (0 germs!) while 6 microbes bounce trapped deep below!
  const joyBounce = landedR ? Math.abs(Math.sin((tGlobal - (twistT + 0.25)) * 7)) * -4 : 0;
  drawGummyBear(fb, rightCx, cam.ty(gummyYR + joyBounce), {
    scale: 0.96,
    squashX: sqXR,
    squashY: sqYR,
    t: tGlobal,
    mood: landedR ? "happy" : "surprised",
    lookY: landedR ? 0.0 : 0.6,
    armAngle: landedR ? 0.1 : -0.85,
    crown: landedR,
    germsOnBody: 0,
  });

  for (let i = 0; i < 6; i++) {
    const tx = rightCx + (i - 2.5) * 22;
    const bounce = Math.abs(Math.sin(tGlobal * 8.5 + i * 1.4)) * 5;
    drawKawaiiMicrobe(fb, tx, surfTopY + 30 - bounce, {
      scale: 0.58,
      t: tGlobal,
      mood: "worried",
      running: false,
      seed: 80 + i,
    });
  }

  // Phone-legible scale=2 labels & staggered verdict pills!
  if (splitAmt > 0.68) {
    drawSplitDivider(fb, 180, {
      topY: 204,
      botY: 504,
      lineHex: landedR ? pal.textHighlight : "#66D9FF",
      outlineHex: pal.outline,
      badgeText: "VS",
      badgeY: 356,
    });

    if (tGlobal >= twistT + 0.28) {
      drawCaptionPill(fb, leftCx, 214, "HIGH GERMS", {
        scale: 2,
        color: "#FF8A98",
        bgHex: "#360D17",
        borderHex: "#FF5266",
      });
    } else if (!landedL) {
      drawCaptionPill(fb, leftCx, 214, "FLAT TOP", {
        scale: 2,
        color: "#9ED5FF",
        bgHex: "#151D29",
        borderHex: "#4B86B0",
      });
    }

    if (tGlobal >= twistT + 0.42) {
      drawCaptionPill(fb, rightCx, 214, "TRAPPED!", {
        scale: 2,
        color: "#80F590",
        bgHex: "#102819",
        borderHex: "#4EE870",
      });
    } else if (!landedR) {
      drawCaptionPill(fb, rightCx, 214, "FIBERS", {
        scale: 2,
        color: "#FFE0A8",
        bgHex: "#2B1520",
        borderHex: "#C46382",
      });
    }

    drawCaptionPill(fb, leftCx, 514, "STEEL/TILE", {
      scale: 2,
      color: landedL ? "#FF8A98" : "#9ED5FF",
      bgHex: landedL ? "#360D17" : "#151D29",
      borderHex: landedL ? "#FF5266" : "#4B86B0",
    });
    drawCaptionPill(fb, rightCx, 514, landedR ? "CARPET!" : "CARPET", {
      scale: 2,
      color: landedR ? "#80F590" : "#FFE0A8",
      bgHex: landedR ? "#102819" : "#2B1520",
      borderHex: landedR ? "#4EE870" : "#C46382",
    });

    drawCaptionPill(fb, 180, 550, "SCHEMATIC", {
      scale: 2,
      color: "#E8C8D4",
      bgHex: "#1C0E16",
      borderHex: "#57313D",
    });
  }
}

/**
 * Shared Moisture Bridge Split Frame (used by scene-moisture Part B and as base for
 * scene-twist's top-to-bottom cyan cutaway wipe at 18.75..19.30s -> zero headline/visual mismatch!).
 */
export function drawMoistureBridgeFrame(fb, tGlobal, dur, pal, enterX = 0, showLabels = true) {
  drawLabBackdrop(fb, tGlobal, dur, pal);
  const leftX = 90 + enterX;
  const rightX = 270 + enterX;
  const floorY = 442;

  fb.fillRect(Math.max(0, leftX - 80), floorY, 160, 32, "#472530");
  fb.fillRect(Math.max(0, leftX - 80), floorY, 160, 2, "#101322");

  fb.fillRect(Math.max(0, rightX - 80), floorY, 160, 32, "#633544");
  fb.fillRect(Math.max(0, rightX - 80), floorY, 160, 2, "#9E6074");
  fb.fillRect(Math.max(0, rightX - 80), floorY - 1, 160, 1, "#101322");

  const pulse = 0.62 + 0.25 * Math.sin(tGlobal * 10);
  fb.drawBayerRadialGlow(leftX, floorY - 18, 56, "#3C96C9", pulse);
  const waveW = 48 + Math.round(Math.sin(tGlobal * 9) * 4);
  fb.fillEllipse(leftX, floorY - 4, waveW, 13, "#66D9FF", "#101322");
  fb.fillEllipse(leftX, floorY - 6, waveW - 10, 7, "#D1F5FF");

  for (let d = 0; d < 9; d++) {
    const dp = ((tGlobal * 1.45 + d * 0.111) % 1 + 1) % 1;
    const dx = leftX + ((d % 5) - 2) * 16 + Math.sin(dp * Math.PI * 2 + d) * 3;
    const dy = lerp(floorY - 2, floorY - 46, dp);
    fb.fillCircle(dx, dy, 3.2, "#66D9FF", "#101322");
    fb.setPixel(Math.round(dx - 1), Math.round(dy - 1), 0xffffffff);
  }

  const melonBob = Math.sin(tGlobal * 6) * 2.5;
  drawWatermelonSlice(fb, leftX, floorY - 56 + melonBob, {
    scale: 1.28,
    t: tGlobal,
    droplets: true,
  });

  for (let i = 0; i < 7; i++) {
    const climbP = ((tGlobal * 0.95 + i * 0.143) % 1 + 1) % 1;
    const mx = leftX + ((i % 5) - 2) * 17 + Math.sin(climbP * Math.PI * 3 + i) * 5;
    const my = lerp(floorY + 10, floorY - 54, easeOutCubic(climbP));
    drawKawaiiMicrobe(fb, mx, my, {
      scale: 0.68,
      t: tGlobal,
      mood: "happy",
      running: false,
      seed: 20 + i,
    });
  }

  const gummyHop = Math.abs(Math.sin(tGlobal * 6.5)) * -3;
  drawGummyBear(fb, rightX, floorY - 36 + gummyHop, {
    scale: 1.08,
    t: tGlobal,
    mood: "happy",
    armAngle: Math.sin(tGlobal * 6.5) * 0.2,
    germsOnBody: 0,
  });

  for (let dx = -44; dx <= 44; dx += 10) {
    const shift = Math.round((tGlobal * 24) % 10);
    fb.fillRect(rightX + dx + shift - 5, floorY - 4, 5, 2, "#FDD13F");
  }

  for (let i = 0; i < 4; i++) {
    const bounce = Math.abs(Math.sin(tGlobal * 8.5 + i * 1.6)) * 10;
    const mx = rightX + (i - 1.5) * 28 + Math.sin(tGlobal * 5 + i) * 4;
    drawKawaiiMicrobe(fb, mx, floorY + 16 - bounce * 0.65, {
      scale: 0.62,
      t: tGlobal,
      mood: "worried",
      running: false,
      seed: 40 + i,
    });
  }

  if (showLabels) {
    drawSplitDivider(fb, 180, {
      topY: 204,
      botY: 504,
      lineHex: "#66D9FF",
      outlineHex: pal.outline,
      badgeText: "VS",
      badgeY: 356,
    });
    drawCaptionPill(fb, leftX, 214, "WET BRIDGE", {
      scale: 2,
      color: "#9ED5FF",
      bgHex: "#102333",
      borderHex: "#66D9FF",
    });
    drawCaptionPill(fb, rightX, 214, "DRY CANDY", {
      scale: 2,
      color: "#80F590",
      bgHex: "#102819",
      borderHex: "#4EE870",
    });
    drawCaptionPill(fb, leftX, 492, "UP TO 97%", {
      scale: 2,
      color: "#FF8A98",
      bgHex: "#360D17",
      borderHex: "#FF5266",
    });
    drawCaptionPill(fb, rightX, 492, "LOWEST", {
      scale: 2,
      color: "#80F590",
      bgHex: "#102819",
      borderHex: "#4EE870",
    });
    drawCaptionPill(fb, 180, 540, "SCHEMATIC", {
      scale: 2,
      color: "#E8C8D4",
      bgHex: "#1C0E16",
      borderHex: "#57313D",
    });
  }
}
