/**
 * Shared Topic-Neutral Starter Stage Renderer (used by scene-hook, scene-mechanism, scene-payoff).
 *
 * Sharing one pure draw function between the opening and closing scenes guarantees pixel-exact
 * loop closure (`f(0) === f(DUR)` and `f'(0) === f'(DUR)`) with zero geometry drift.
 */

import {
  VIRTUAL_W,
  VIRTUAL_H,
  clamp01,
  hexToU32,
  mulberry32,
} from "./pixel-renderer.js";
import { shade, SPRITE_FRAMES, SPRITE_PALETTES, drawAscii, frameAt } from "./shapes.js";
import { postCRT } from "./fx.js";
import { BLIP_PALETTES, drawBlip, isBlinkTime } from "./mascot.js";

/**
 * Periodic pixel-grid starfield / architectural dot backdrop (integer cycles over `dur` -> seamless loop).
 */
export function drawPixelGridBackdrop(fb, tGlobal, dur, pal, seed = 42) {
  fb.fillBayerVerticalGradient([pal.bgTop, pal.bgMid, pal.bgBottom]);

  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;
  const motifU = hexToU32(pal.bgMotif);
  const deepU = hexToU32(pal.bgMotifDeep);
  const speckU = hexToU32(pal.speck);

  // Subtle scrolling 24-vpx pixel grid (exact 4 grid-cell wraps over `dur`)
  const step = 24;
  const scrollY = Math.round(((tGlobal / dur) * step * 4) % step);
  for (let y = scrollY; y < VIRTUAL_H; y += step) {
    for (let x = 0; x < VIRTUAL_W; x += 2) {
      fb.setPixel(x, y, deepU);
    }
  }
  for (let x = 12; x < VIRTUAL_W; x += step) {
    for (let y = 0; y < VIRTUAL_H; y += 2) {
      fb.setPixel(x, y, deepU);
    }
  }

  // Periodic orbiting pixel diamond markers (integer cycles over `dur`)
  const rng = mulberry32(seed);
  for (let i = 0; i < 24; i++) {
    const bx = rng() * VIRTUAL_W;
    const by = 190 + rng() * (VIRTUAL_H - 230);
    const cycles = 2 + (i % 3);
    const px = Math.round(bx + Math.sin(phase * cycles + i) * 5);
    const py = Math.round(by + Math.cos(phase * cycles + i * 1.3) * 4);
    if (i % 3 === 0) {
      fb.fillRect(px - 1, py, 3, 1, motifU);
      fb.fillRect(px, py - 1, 1, 3, motifU);
    } else {
      fb.setPixel(px, py, speckU);
    }
  }
}

/**
 * Draw a flat-banded (un-dithered) 4-color orb for side-by-side comparison.
 */
export function drawFlatBandedOrb(fb, cx, cy, radius, rampHex, outlineHex = "#080C12") {
  const ramp = rampHex.map((c) => hexToU32(c));
  const out = outlineHex ? hexToU32(outlineHex) : 0;
  const x0 = Math.max(0, Math.floor(cx - radius - 2));
  const x1 = Math.min(fb.w - 1, Math.ceil(cx + radius + 2));
  const y0 = Math.max(0, Math.floor(cy - radius - 2));
  const y1 = Math.min(fb.h - 1, Math.ceil(cy + radius + 2));
  const rIn = radius;
  const rOut = radius + 1.25;
  const lx = -0.38;
  const ly = -0.45;
  const lz = 0.78;
  const lLen = Math.hypot(lx, ly, lz);

  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    const ny = dy / Math.max(1, radius);
    const row = y * fb.w;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const nx = dx / Math.max(1, radius);
      const r2 = nx * nx + ny * ny;
      if (r2 <= 1) {
        const nz = Math.sqrt(Math.max(0, 1 - r2));
        const ndotl = clamp01((nx * lx + ny * ly + nz * lz) / lLen);
        const shade = clamp01(ndotl * 0.92 + 0.08);
        const idx = Math.min(ramp.length - 1, Math.floor(shade * ramp.length));
        fb.u32[row + x] = ramp[idx];
      } else if (out && Math.hypot(dx, dy) <= rOut) {
        fb.u32[row + x] = out;
      }
    }
  }
}

/**
 * Draw the shared Hero Bayer-Dithered Orb + periodic aura (identical in Frame 0 and Frame end).
 */
export function drawHeroDitherOrb(fb, cx, cy, radius, tGlobal, dur, pal) {
  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;
  const pulse = 1 + Math.sin(phase * 5) * 0.045;
  const bobY = Math.sin(phase * 5) * 4.5;
  const oy = cy + bobY;

  fb.drawBayerRadialGlow(cx, oy, radius * 1.9 * pulse, pal.glowRamp[0], 0.78);
  fb.drawBayerRadialGlow(cx, oy, radius * 1.48 * pulse, pal.glowRamp[1], 0.85);
  fb.drawBayerRadialGlow(cx, oy, radius * 1.15 * pulse, pal.glowRamp[2], 0.72);
  fb.drawDottedEllipse(cx, oy, radius * 1.38 * pulse, radius * 1.38 * pulse, pal.textSubtle, 36, phase * 2);

  fb.fillShadedEllipsoid(cx, oy, radius, radius, pal.heroRamp, {
    outlineHex: shade(pal.heroRamp[0], -0.55),
    specularScale: 0.22,
  });

  // Two orbiting pixel sparkles (exact 2 integer revolutions over `dur` -> Frame 0 === Frame DUR)
  for (let k = 0; k < 2; k++) {
    const ang = phase * 2 + k * Math.PI;
    const sx = Math.round(cx + Math.cos(ang) * radius * 1.38 * pulse);
    const sy = Math.round(oy + Math.sin(ang) * radius * 0.62 * pulse);
    const spFrame = frameAt(SPRITE_FRAMES.sparkle, (tGlobal / dur) * 8 + k * 0.5, 1);
    drawAscii(fb, spFrame, SPRITE_PALETTES.sparkle, sx, sy, 2, { center: true });
  }
}

/**
 * Signature pixel-hardware post pass (subtle scanline + ordered-dither vignette + edge chromatic fringe).
 * Call BEFORE `drawHudScrim` + `drawActiveHeadline` so world art gets the tactile CRT finish while
 * HUD typography stays razor-crisp and >= 7:1 contrast.
 */
export function applySignatureLook(fb, opts = {}) {
  postCRT(fb, { scan: 0.08, vig: 0.32, fringe: 1, ...opts });
}

/**
 * Draw BLIP stage host with integer-cycle idle motion over `dur` so Frame 0 === Frame DUR.
 * Safe-zone parked in bottom-left stage area (`x=46, y=566`, clear of TikTok/Reels right/bottom chrome).
 */
export function drawStageHost(fb, tGlobal, dur, opts = {}) {
  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;
  const idleY = Math.sin(phase * 10) * 2;
  const seamSafe = tGlobal > 0.3 && tGlobal < dur - 0.3;
  let expr = opts.expr || "neutral";
  if (expr === "neutral" && seamSafe && isBlinkTime(tGlobal, 2)) expr = "blink";
  const baseM = opts.m || { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, a: 1 };
  const tPhase = (tGlobal / Math.max(0.01, dur)) * 20; // 20s canonical -> 80 quarter- flashes (even integer at 0 & dur)
  drawBlip(fb, opts.x ?? 46, (opts.y ?? 566) + idleY, tGlobal, {
    expr,
    scale: opts.scale ?? 2,
    pal: opts.pal || BLIP_PALETTES.mint,
    autoBlink: false,
    tPhase,
    flip: opts.flip ?? false,
    m: baseM,
  });
}
