/**
 * Shared Receptor Hero Drawer for Coffee & Adenosine example.
 * Guarantees pixel-exact seamless loop closure (`f(0) === f(32)` and `f'(0) === f'(32)`).
 */

import { drawKawaiiFace } from "./kawaii-rig.js";

export function drawReceptorHero(fb, cx, cy, scale, tGlobal, dur, pal, opts = {}) {
  const {
    pullApart = 0,
    upperMood = "neutral",
    lowerMood = "neutral",
    upperLookX = 0,
    upperLookY = -0.3,
    sweat = false,
    molecule = null, // null | "caffeine" | "adenosine"
    moleculeAlpha = 1,
  } = opts;

  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;
  const pulse = 1 + Math.sin(phase * 8) * 0.04;

  fb.drawBayerRadialGlow(cx, cy, 108 * scale * pulse, pal.glowRamp[0], 0.85);
  fb.drawBayerRadialGlow(cx, cy, 86 * scale * pulse, pal.glowRamp[1], 0.92);
  fb.drawBayerRadialGlow(cx, cy, 66 * scale * pulse, pal.glowRamp[2], 0.82);

  const topY = cy - (58 + pullApart) * scale;
  const botY = cy + (62 + pullApart * 0.5) * scale;
  const stemR = Math.max(8, 26 * scale);

  fb.fillShadedCapsule(cx, -10, cx, topY, stemR, pal.heroRamp, { outlineHex: pal.outline });
  fb.fillShadedCapsule(cx, botY, cx, 650, stemR, pal.heroRamp, { outlineHex: pal.outline });

  fb.fillShadedEllipsoid(cx, topY + 6 * scale, 44 * scale, 38 * scale, pal.heroRamp, {
    outlineHex: pal.outline,
  });
  fb.fillShadedEllipsoid(cx, botY - 4 * scale, 46 * scale, 30 * scale, pal.heroRamp, {
    outlineHex: pal.outline,
  });

  if (molecule && moleculeAlpha > 0.05) {
    const r = 16 * scale * moleculeAlpha;
    const ramp =
      molecule === "caffeine"
        ? ["#B56812", "#E69B1E", "#FDD13F", "#FFF5B8"]
        : pal.accentBlue;
    fb.fillShadedEllipsoid(cx, cy + 2 * scale, r, r, ramp, { outlineHex: pal.outline });
  }

  drawKawaiiFace(fb, cx, topY + 6 * scale, {
    t: tGlobal,
    mood: upperMood,
    lookX: upperLookX,
    lookY: upperLookY,
    eyeGap: 24 * scale,
    eyeRadius: 5.2 * scale,
    scale,
    sweat,
    outlineHex: pal.outline,
  });

  drawKawaiiFace(fb, cx, botY - 6 * scale, {
    t: tGlobal,
    mood: lowerMood,
    lookX: 0,
    lookY: -0.6,
    eyeGap: 26 * scale,
    eyeRadius: 4.5 * scale,
    scale,
    blinkOffset: 1.4,
    outlineHex: pal.outline,
  });

  return { topY, botY };
}
