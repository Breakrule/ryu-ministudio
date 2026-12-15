/**
 * Flexible 360x640 Macro Subject & Sprite Library for 8-Bit Science Explainers
 *
 * Prevents visual repetition (never hardcode a single arm/hand across unrelated topics!).
 * Provides 5 distinct pluggable 8-bit visual archetypes sharing one deterministic
 * zoom/shake/reticle/speed-line camera contract:
 *   1. "side-profile-head" : Expressive side-profile human head, ear, cheek, jaw, neck & sweater
 *   2. "torso-organ"       : Upper torso silhouette with anatomical Bayer window (lungs / heart / stomach)
 *   3. "surface-macro"     : Extreme macro skin/material terrain (pores, follicles, fissures — zero limbs)
 *   4. "kawaii-hero"       : Standalone Mode A Bayer-shaded object/organ/cell with gaze-tracking kawaii face
 *   5. "sprite"            : Nearest-neighbor 360x640 external PNG sprite blitter (Aseprite / AI pixel art)
 */

import {
  VIRTUAL_W,
  VIRTUAL_H,
  bayerThreshold,
  clamp,
  clamp01,
  hexToU32,
  lerp,
  mulberry32,
  parseHex,
} from "./pixel-renderer.js";
import { drawKawaiiFace } from "./kawaii-rig.js";
import { drawZoomReticle } from "./ui-widgets.js";

function sdTaperedCapsule(px, py, ax, ay, ra, bx, by, rb) {
  const bax = bx - ax;
  const bay = by - ay;
  const l2 = bax * bax + bay * bay;
  const h = clamp01(((px - ax) * bax + (py - ay) * bay) / Math.max(1e-5, l2));
  const dx = px - (ax + bax * h);
  const dy = py - (ay + bay * h);
  const r = ra + (rb - ra) * h;
  return Math.hypot(dx, dy) - r;
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Shared clinical / cozy dark tiled pixel backdrop. */
export function drawTiledBackdrop(fb, colors = ["#232B26", "#1C231F", "#141916"]) {
  const cA = hexToU32(colors[0]);
  const cB = hexToU32(colors[1]);
  const grout = hexToU32(colors[2]);
  const tileW = 36;
  const tileH = 36;
  for (let y = 0; y < fb.h; y++) {
    const ty = Math.floor(y / tileH);
    const ly = y % tileH;
    const row = y * fb.w;
    for (let x = 0; x < fb.w; x++) {
      const ox = (ty & 1) * 18;
      const tx = Math.floor((x + ox) / tileW);
      const lx = (x + ox) % tileW;
      if (lx === 0 || ly === 0) {
        fb.u32[row + x] = grout;
      } else {
        fb.u32[row + x] = ((tx + ty) & 1) === 0 ? cA : cB;
      }
    }
  }
}

/** Shared radial speed lines + cyan corner reticle overlay. */
function drawMacroOverlays(fb, pivX, pivY, tx, ty, opts) {
  const {
    tGlobal = 0,
    showSpeedLines = 0,
    showReticle = false,
    reticleSize = 22,
    reticleColor = "#56E4EA",
  } = opts;

  if (showSpeedLines > 0.05) {
    const lineCol = hexToU32("#E8F7FA");
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + tGlobal * 0.6;
      const r0 = 75 + (i % 3) * 18;
      const r1 = r0 + 55 * showSpeedLines;
      fb.drawLine(
        pivX + Math.cos(a) * r0,
        pivY + Math.sin(a) * r0,
        pivX + Math.cos(a) * r1,
        pivY + Math.sin(a) * r1,
        lineCol,
      );
    }
  }

  if (showReticle) {
    drawZoomReticle(fb, tx(pivX), ty(pivY), reticleSize, reticleColor, "#080D0E");
  }
}

// ============================================================================
// 1. SIDE-PROFILE HUMAN HEAD, CHEEK, EAR, NECK & SWEATER (zero limbs!)
// ============================================================================

function profileHeadSDF(wx, wy) {
  // Clean cute indie-pixel-art proportions (no internal pinch holes!)
  const skull = sdCircle(wx, wy, 162, 294, 58);
  const face = sdTaperedCapsule(wx, wy, 174, 278, 38, 198, 336, 26);
  let d = smin(skull, face, 10);

  // Soft crisp side-profile nose tip (right-facing)
  const nose = sdTaperedCapsule(wx, wy, 206, 298, 9.5, 228, 312, 5.2);
  d = smin(d, nose, 4);

  // Smooth rounded chin & jawline (single continuous smooth blend — zero black pocket!)
  const chin = sdCircle(wx, wy, 210, 354, 15);
  const jaw = sdTaperedCapsule(wx, wy, 158, 354, 26, 206, 352, 16);
  d = smin(d, smin(jaw, chin, 6), 8);

  // Natural proportional neck descending smoothly deep into collar (wy=352..468)
  const neck = sdTaperedCapsule(wx, wy, 154, 352, 28, 152, 468, 30);
  return smin(d, neck, 9);
}

function hairCapSDF(wx, wy) {
  // Neat modern side-parted pixel hair cap (rounded dome, soft bang, tidy nape above collar)
  const crown = sdTaperedCapsule(wx, wy, 122, 256, 36, 194, 248, 32);
  const bang = sdTaperedCapsule(wx, wy, 192, 240, 18, 224, 258, 11);
  const back = sdTaperedCapsule(wx, wy, 106, 276, 26, 112, 342, 21);
  const sideburn = sdTaperedCapsule(wx, wy, 142, 268, 14, 144, 302, 9);
  return smin(smin(crown, bang, 8), smin(back, sideburn, 8), 10);
}

const PROFILE_FLAKES = (() => {
  const rng = mulberry32(818);
  const arr = [];
  for (let i = 0; i < 22; i++) {
    const a = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 19;
    arr.push({
      dx: Math.cos(a) * r * 1.1,
      dy: Math.sin(a) * r * 0.9,
      w: rng() > 0.55 ? 2 : 1,
    });
  }
  return arr;
})();

/**
 * Draw an expressive 8-bit side-profile human character (head, face, ear, neck, sweater).
 * Ideal for dermatology (eczema/acne/sunburn), ENT (ear/sinus/throat), neuro, or sleep topics.
 */
export function drawSideProfileHead(fb, opts = {}) {
  const {
    tGlobal = 0,
    zoom = 1.0,
    shakeX = 0,
    shakeY = 0,
    backdropColors = ["#212832", "#1A2029", "#12161D"],
    skinRampHex = ["#966047", "#C28466", "#E3AC8E", "#F8D3BA"],
    hairRampHex = ["#241612", "#3D251E", "#5C392E", "#7D5244"],
    shirtRampHex = ["#152E3B", "#1F4457", "#2E6078"],
    mood = "calm", // "calm" | "itchy" | "happy"
    targetX = 172,
    targetY = 382,
    flareStrength = 0,
    flareCoreHex = "#D13049",
    flareRimHex = "#EE667A",
    showFlakes = true,
    itchSparks = 0,
    showReticle = false,
    reticleSize = 22,
    showSpeedLines = 0,
  } = opts;

  drawTiledBackdrop(fb, backdropColors);

  const pivX = targetX;
  const pivY = targetY;
  const tx = (wx) => Math.round(pivX + (wx - pivX) * zoom + shakeX);
  const ty = (wy) => Math.round(pivY + (wy - pivY) * zoom + shakeY);
  const tr = (wr) => Math.max(1, wr * zoom);

  const outline = "#0B0E10";
  const outU = hexToU32(outline);
  const skinRamp = skinRampHex.map((h) => hexToU32(h));
  const hairRamp = hairRampHex.map((h) => hexToU32(h));
  const rashCoreU = hexToU32(flareCoreHex);
  const rashRimU = hexToU32(flareRimHex);

  // Pass 1: Cozy crewneck sweater shoulders & torso (smooth dome shoulders, zero clipped edges!)
  const shMinY = Math.max(0, Math.floor(ty(416)));
  const shMaxY = Math.min(fb.h - 1, Math.ceil(ty(645)));
  const shMinX = Math.max(0, Math.floor(tx(10)));
  const shMaxX = Math.min(fb.w - 1, Math.ceil(tx(310)));
  const shirtDark = hexToU32(shirtRampHex[0]);
  const shirtMid = hexToU32(shirtRampHex[1]);
  const shirtHi = hexToU32(shirtRampHex[2]);
  const outlineW = 1.45 / zoom;

  for (let y = shMinY; y <= shMaxY; y++) {
    const wy = pivY + (y - pivY - shakeY) / zoom;
    const row = y * fb.w;
    for (let x = shMinX; x <= shMaxX; x++) {
      const wx = pivX + (x - pivX - shakeX) / zoom;
      const body = sdTaperedCapsule(wx, wy, 154, 488, 92, 154, 650, 108);
      const slopeL = sdTaperedCapsule(wx, wy, 154, 444, 34, 72, 496, 36);
      const slopeR = sdTaperedCapsule(wx, wy, 154, 444, 34, 236, 496, 36);
      const d = smin(body, Math.min(slopeL, slopeR), 16);
      if (d > outlineW) continue;
      if (d > 0) {
        fb.u32[row + x] = outU;
        continue;
      }
      const shade = clamp01((wx - 58) / 192);
      fb.u32[row + x] =
        shade < 0.32
          ? shirtHi
          : shade > 0.72
            ? shirtDark
            : shade > 0.48 + bayerThreshold(x, y, false) * 0.28
              ? shirtDark
              : shirtMid;
    }
  }

  // Pass 2: Unified Bayer-dithered Head, Face, Jaw & Neck SDF (smoothly rounded bottom inside collar!)
  const hMinX = Math.max(0, Math.floor(tx(80)));
  const hMaxX = Math.min(fb.w - 1, Math.ceil(tx(246)));
  const hMinY = Math.max(0, Math.floor(ty(210)));
  const hMaxY = Math.min(fb.h - 1, Math.ceil(ty(498)));
  const rashRx = 22 * (0.45 + 0.55 * flareStrength);
  const rashRy = 20 * (0.45 + 0.55 * flareStrength);

  for (let y = hMinY; y <= hMaxY; y++) {
    const wy = pivY + (y - pivY - shakeY) / zoom;
    const row = y * fb.w;
    for (let x = hMinX; x <= hMaxX; x++) {
      const wx = pivX + (x - pivX - shakeX) / zoom;
      const d = profileHeadSDF(wx, wy);
      if (d > outlineW) continue;
      if (d > 0) {
        fb.u32[row + x] = outU;
        continue;
      }
      // Clip bottom of neck neatly inside rounded sweater crewneck arc
      const collarCurveY = 446 + Math.max(0, 1 - ((wx - 154) / 42) ** 2) * 14;
      if (wy > collarCurveY + 2) continue;
      if (wy > collarCurveY) {
        fb.u32[row + x] = outU;
        continue;
      }

      // Smooth cel + subtle edge Bayer lighting (clean modern pixel art, zero lumpy artifacts!)
      const edgeF = clamp01(1 + d / 26);
      const sideGrad = clamp01((wx - 115) / 115);
      let lum = clamp01(0.32 + sideGrad * 0.46 + (1 - edgeF) * 0.24);
      // Soft shadow under jaw on upper neck
      if (wy > 362 && wy < 382 && wx > 134 && wx < 194) {
        lum = clamp01(lum - (1 - Math.abs(wy - 371) / 12) * 0.26);
      }

      const scaled = lum * (skinRamp.length - 1);
      const baseIdx = Math.min(skinRamp.length - 2, Math.floor(scaled));
      const frac = scaled - baseIdx;
      let colU = frac > bayerThreshold(x, y, false) ? skinRamp[baseIdx + 1] : skinRamp[baseIdx];

      if (flareStrength > 0.02 && d < -1.2) {
        const bnx = (wx - targetX) / Math.max(1, rashRx);
        const bny = (wy - targetY) / Math.max(1, rashRy);
        const wobble = Math.sin(wx * 0.26 + wy * 0.22) * 0.14;
        const bd2 = bnx * bnx + bny * bny + wobble;
        if (bd2 < 1) {
          const fall = Math.pow(1 - Math.sqrt(Math.max(0, bd2)), 1.05) * flareStrength;
          if (fall > bayerThreshold(x, y, false)) {
            colU = bd2 < 0.48 ? rashCoreU : rashRimU;
          }
        }
      }

      fb.u32[row + x] = colU;
    }
  }

  // Ribbed crewneck collar band curving cleanly around base of neck
  for (let x = Math.max(0, tx(110)); x <= Math.min(fb.w - 1, tx(198)); x++) {
    const wx = pivX + (x - pivX - shakeX) / zoom;
    const u = (wx - 154) / 42;
    if (Math.abs(u) > 1) continue;
    const cyTop = ty(446 + (1 - u * u) * 14);
    const bandH = Math.max(5, Math.round(10 * zoom));
    const ribCol = ((Math.round(wx) >> 2) & 1) === 0 ? shirtHi : shirtMid;
    fb.fillRect(x, cyTop, 1, bandH, ribCol);
    fb.setPixel(x, cyTop, outU);
    fb.setPixel(x, cyTop + bandH, outU);
  }

  // Pass 3: Layered 8-bit Pixel Hair Cap (cleanly hugs cranium & nape, leaves ear & neck visible)
  const hrMinX = Math.max(0, Math.floor(tx(64)));
  const hrMaxX = Math.min(fb.w - 1, Math.ceil(tx(244)));
  const hrMinY = Math.max(0, Math.floor(ty(190)));
  const hrMaxY = Math.min(fb.h - 1, Math.ceil(ty(396)));
  for (let y = hrMinY; y <= hrMaxY; y++) {
    const wy = pivY + (y - pivY - shakeY) / zoom;
    const row = y * fb.w;
    for (let x = hrMinX; x <= hrMaxX; x++) {
      const wx = pivX + (x - pivX - shakeX) / zoom;
      const d = hairCapSDF(wx, wy);
      if (d > outlineW) continue;
      if (d > 0) {
        fb.u32[row + x] = outU;
        continue;
      }
      const gx = hairCapSDF(wx + 1.2, wy) - hairCapSDF(wx - 1.2, wy);
      const gy = hairCapSDF(wx, wy + 1.2) - hairCapSDF(wx, wy - 1.2);
      const glen = Math.hypot(gx, gy) || 1;
      const edgeF = clamp01(1 + d / 26);
      const nz = Math.sqrt(Math.max(0.08, 1 - edgeF * edgeF));
      const lum = clamp01(
        0.15 + 0.85 * Math.max(0, (gx / glen) * edgeF * 0.35 + (gy / glen) * edgeF * -0.5 + nz * 0.78),
      );
      const scaled = lum * (hairRamp.length - 1);
      const baseIdx = Math.min(hairRamp.length - 2, Math.floor(scaled));
      const frac = scaled - baseIdx;
      fb.u32[row + x] = frac > bayerThreshold(x, y, false) ? hairRamp[baseIdx + 1] : hairRamp[baseIdx];
    }
  }

  // Pass 4: Crisp Facial Features — Ear, Expressive Eye, Brow, Mouth, Subtle Jawline & Collar Rim
  if (zoom < 2.1) {
    // Detailed side ear
    fb.fillEllipse(tx(144), ty(312), tr(10), tr(14), skinRampHex[2], outline);
    fb.drawLine(tx(142), ty(305), tx(147), ty(312), "#9E664B");
    fb.drawLine(tx(147), ty(312), tx(143), ty(318), "#9E664B");

    // Subtle crisp jawline definition
    fb.drawLine(tx(158), ty(355), tx(192), ty(356), "#B5795C");

    // Expressive acting eye at (204, 286)
    const ex = tx(204);
    const ey = ty(286);
    const blinkCycle = tGlobal % 3.4;
    const isBlinking = mood === "calm" && blinkCycle > 3.24;

    if (mood === "itchy") {
      // Scrunched itchy squint (">" shape) + furrowed worried eyebrow + tiny sweat drop!
      fb.drawLine(tx(196), ty(283), tx(208), ty(287), outline);
      fb.drawLine(tx(196), ty(284), tx(208), ty(288), outline);
      fb.drawLine(tx(208), ty(287), tx(197), ty(292), outline);
      fb.drawLine(tx(208), ty(288), tx(197), ty(293), outline);
      // Furrowed eyebrow
      fb.drawLine(tx(194), ty(274), tx(210), ty(278), "#2D1C17");
      fb.drawLine(tx(194), ty(275), tx(210), ty(279), "#2D1C17");
      // Tiny grimace mouth
      fb.drawLine(tx(212), ty(333), tx(220), ty(331), "#7A3D34");
      // Animated cyan sweat drop near temple
      const dropY = ty(266 + Math.sin(tGlobal * 6) * 2);
      fb.fillCircle(tx(180), dropY, tr(3.2), "#6CE2FF", "#103242");
      fb.setPixel(tx(179), dropY - Math.round(tr(1)), hexToU32("#FFFFFF"));
    } else if (mood === "happy") {
      // Warm happy "^" curved smiling eye + happy upturned smile + rosy cheek!
      fb.drawLine(tx(196), ty(288), tx(203), ty(283), outline);
      fb.drawLine(tx(203), ty(283), tx(210), ty(288), outline);
      fb.drawLine(tx(196), ty(289), tx(203), ty(284), outline);
      fb.drawLine(tx(203), ty(284), tx(210), ty(289), outline);
      // Relaxed arched brow
      fb.drawLine(tx(195), ty(274), tx(210), ty(273), "#2D1C17");
      // Soft happy smile
      fb.drawLine(tx(210), ty(331), tx(221), ty(331), "#7A3D34");
      fb.drawLine(tx(210), ty(331), tx(207), ty(329), "#7A3D34");
      // Rosy happy cheek blush
      fb.fillEllipse(tx(196), ty(304), tr(6), tr(3.5), "#F09B9E");
    } else {
      // Calm / neutral open pixel eye with crisp white glint (blinks deterministically)
      if (isBlinking) {
        fb.drawLine(tx(197), ty(287), tx(209), ty(287), outline);
        fb.drawLine(tx(197), ty(288), tx(209), ty(288), outline);
      } else {
        fb.fillEllipse(ex, ey, tr(5.5), tr(5.0), "#FFFFFF", outline);
        fb.fillCircle(tx(206), ey, tr(3.2), "#181C26");
        fb.setPixel(tx(204), ty(284), hexToU32("#FFFFFF"));
      }
      // Calm eyebrow
      fb.drawLine(tx(195), ty(276), tx(210), ty(275), "#2D1C17");
      fb.drawLine(tx(195), ty(277), tx(210), ty(276), "#2D1C17");
      // Gentle calm mouth line
      fb.drawLine(tx(212), ty(332), tx(221), ty(332), "#8A4A3E");
    }

    // Subtle nostril dot
    fb.setPixel(tx(223), ty(309), hexToU32("#8F5740"));
  }

  // Pass 5: Dry flaky eczema scales over target rash site
  if (showFlakes && flareStrength > 0.25) {
    const flakeU = hexToU32("#F7E6D5");
    const nFlakes = Math.floor(PROFILE_FLAKES.length * clamp01((flareStrength - 0.2) / 0.8));
    for (let i = 0; i < nFlakes; i++) {
      const f = PROFILE_FLAKES[i];
      fb.fillRect(
        tx(targetX + f.dx),
        ty(targetY + f.dy),
        Math.max(1, Math.round(f.w * zoom)),
        Math.max(1, Math.round(zoom)),
        flakeU,
      );
    }
  }

  // Pass 6: Crisp pixel itch lightning zig-zags radiating from neck/cheek flare
  if (itchSparks > 0.05) {
    const bolts = [
      [targetX - 24, targetY - 10, -22, -14],
      [targetX + 26, targetY - 8, 22, -14],
      [targetX + 24, targetY + 14, 20, 12],
    ];
    bolts.forEach(([bx, by, dx, dy], idx) => {
      const wave = 0.74 + 0.26 * Math.sin(tGlobal * 22 + idx * 2.1);
      const sc = itchSparks * wave;
      const boltCol = idx === 1 ? "#FF667C" : "#FFF48A";
      const sx = tx(bx);
      const sy = ty(by);
      const mx = tx(bx + dx * 0.52 * sc);
      const my = ty(by + dy * 0.52 * sc - 5);
      const ex = tx(bx + dx * sc);
      const ey = ty(by + dy * sc);
      fb.drawLine(sx, sy, mx, my, boltCol, outline);
      fb.drawLine(mx, my, ex, ey, boltCol, outline);
      fb.drawLine(sx, sy + 1, mx, my + 1, boltCol);
      fb.drawLine(mx, my + 1, ex, ey + 1, boltCol);
    });
  }

  drawMacroOverlays(fb, pivX, pivY, tx, ty, opts);
}

// ============================================================================
// 2. UPPER TORSO + ANATOMICAL ORGAN WINDOW (lungs / heart / stomach)
// ============================================================================

export function drawTorsoOrganView(fb, opts = {}) {
  const {
    tGlobal = 0,
    zoom = 1.0,
    shakeX = 0,
    shakeY = 0,
    organ = "lungs", // "lungs" | "heart" | "stomach"
    backdropColors = ["#151D2B", "#101622", "#0B0F18"],
    targetX = 180,
    targetY = 365,
  } = opts;

  drawTiledBackdrop(fb, backdropColors);
  const pivX = targetX;
  const pivY = targetY;
  const tx = (wx) => Math.round(pivX + (wx - pivX) * zoom + shakeX);
  const ty = (wy) => Math.round(pivY + (wy - pivY) * zoom + shakeY);
  const tr = (wr) => Math.max(1, wr * zoom);

  // Stylized translucent dark-cyan anatomical chest silhouette
  fb.fillShadedEllipsoid(tx(180), ty(218), tr(42), tr(48), ["#23394D", "#335470", "#4A779C"], {
    outlineHex: "#080D14",
  });
  fb.fillShadedCapsule(tx(180), ty(255), tx(180), ty(300), tr(22), ["#23394D", "#335470", "#4A779C"], {
    outlineHex: "#080D14",
  });
  fb.fillShadedEllipsoid(tx(180), ty(435), tr(108), tr(145), ["#1D3142", "#2C4961", "#3F6787"], {
    outlineHex: "#080D14",
  });

  // Glowing inner anatomical cutaway oval
  fb.fillEllipse(tx(180), ty(380), tr(72), tr(84), "#161B2E", "#56E4EA");

  const pulse = 1 + Math.sin(tGlobal * 4.2) * 0.05;
  if (organ === "heart") {
    fb.fillShadedEllipsoid(
      tx(186),
      ty(376),
      tr(34 * pulse),
      tr(40 * pulse),
      ["#7A1324", "#B8213A", "#E8435E", "#FF8FA2"],
      { outlineHex: "#0B0D14" },
    );
  } else if (organ === "stomach") {
    fb.fillShadedCapsule(
      tx(168),
      ty(350),
      tx(198),
      ty(404),
      tr(28 * pulse),
      ["#7D344C", "#B85272", "#E6839F", "#F7B5C7"],
      { outlineHex: "#0B0D14" },
    );
  } else {
    // Pair of breathing lungs + trachea
    fb.fillRect(tx(174), ty(306), Math.round(12 * zoom), Math.round(48 * zoom), "#BBD7E6");
    fb.fillShadedEllipsoid(
      tx(148),
      ty(384),
      tr(26 * pulse),
      tr(48 * pulse),
      ["#782A42", "#B04565", "#E07592", "#F7AFC2"],
      { outlineHex: "#0B0D14" },
    );
    fb.fillShadedEllipsoid(
      tx(212),
      ty(384),
      tr(26 * pulse),
      tr(48 * pulse),
      ["#782A42", "#B04565", "#E07592", "#F7AFC2"],
      { outlineHex: "#0B0D14" },
    );
  }

  drawMacroOverlays(fb, pivX, pivY, tx, ty, opts);
}

// ============================================================================
// 3. EXTREME SURFACE MACRO PATCH (zero limbs — pure cinematic macro lens!)
// ============================================================================

const MACRO_PORES = (() => {
  const rng = mulberry32(707);
  const arr = [];
  for (let i = 0; i < 48; i++) {
    arr.push({
      x: 18 + rng() * 324,
      y: 170 + rng() * 440,
      hasHair: rng() > 0.62,
    });
  }
  return arr;
})();

export function drawSurfaceMacroPatch(fb, opts = {}) {
  const {
    tGlobal = 0,
    zoom = 1.0,
    shakeX = 0,
    shakeY = 0,
    skinRampHex = ["#A87155", "#C98D6E", "#E3AC8E", "#F5CEB5"],
    flareStrength = 0,
    flareCoreHex = "#D13049",
    flareRimHex = "#EE667A",
    targetX = 180,
    targetY = 360,
  } = opts;

  const pivX = targetX;
  const pivY = targetY;
  const tx = (wx) => Math.round(pivX + (wx - pivX) * zoom + shakeX);
  const ty = (wy) => Math.round(pivY + (wy - pivY) * zoom + shakeY);

  const ramp = skinRampHex.map((h) => hexToU32(h));
  const coreU = hexToU32(flareCoreHex);
  const rimU = hexToU32(flareRimHex);

  // Full-bleed curved warm macro skin landscape with diamond micro-relief grain
  for (let y = 0; y < fb.h; y++) {
    const wy = pivY + (y - pivY - shakeY) / zoom;
    const row = y * fb.w;
    for (let x = 0; x < fb.w; x++) {
      const wx = pivX + (x - pivX - shakeX) / zoom;
      const ridge =
        (Math.sin((wx + wy) * 0.24) * Math.sin((wx - wy) * 0.24)) * 0.14;
      const dome = 1 - ((wx - 180) / 290) ** 2 * 0.45 - ((wy - 340) / 420) ** 2 * 0.35;
      const lum = clamp01(dome * 0.8 + ridge);
      const scaled = lum * (ramp.length - 1);
      const idx = Math.min(ramp.length - 2, Math.floor(scaled));
      let colU = scaled - idx > bayerThreshold(x, y, false) ? ramp[idx + 1] : ramp[idx];

      if (flareStrength > 0.02) {
        const dx = (wx - targetX) / (58 * (0.5 + 0.5 * flareStrength));
        const dy = (wy - targetY) / (46 * (0.5 + 0.5 * flareStrength));
        const d2 = dx * dx + dy * dy + Math.sin(wx * 0.18 + wy * 0.16) * 0.12;
        if (d2 < 1 && Math.pow(1 - Math.sqrt(Math.max(0, d2)), 1.05) * flareStrength > bayerThreshold(x, y, false)) {
          colU = d2 < 0.45 ? coreU : rimU;
        }
      }
      fb.u32[row + x] = colU;
    }
  }

  // Crisp skin pores & fine vellus hairs
  const poreCol = hexToU32("#8C5942");
  const hairCol = hexToU32("#4A2B1D");
  for (const p of MACRO_PORES) {
    const sx = tx(p.x);
    const sy = ty(p.y);
    if (sx < 2 || sx > fb.w - 3 || sy < 2 || sy > fb.h - 3) continue;
    fb.setPixel(sx, sy, poreCol);
    if (p.hasHair) {
      fb.drawLine(sx, sy, sx + Math.round(7 * zoom), sy - Math.round(9 * zoom), hairCol);
    }
  }

  drawMacroOverlays(fb, pivX, pivY, tx, ty, opts);
}

// ============================================================================
// 4. STANDALONE KAWAII HERO OBJECT / ORGAN (Mode A flexible mascot!)
// ============================================================================

export function drawKawaiiHeroObject(fb, opts = {}) {
  const {
    tGlobal = 0,
    zoom = 1.0,
    shakeX = 0,
    shakeY = 0,
    backdropColors = ["#171C47", "#12163A", "#0D102B"],
    heroRampHex = ["#855C3A", "#C49558", "#E6C78A", "#F4EAC7"],
    mood = "neutral",
    gazeX = 0,
    gazeY = 0,
    targetX = 180,
    targetY = 345,
  } = opts;

  drawTiledBackdrop(fb, backdropColors);
  const pivX = targetX;
  const pivY = targetY;
  const tx = (wx) => Math.round(pivX + (wx - pivX) * zoom + shakeX);
  const ty = (wy) => Math.round(pivY + (wy - pivY) * zoom + shakeY);
  const tr = (wr) => Math.max(1, wr * zoom);

  const bob = Math.sin(tGlobal * 3.1) * 4;
  fb.fillShadedEllipsoid(tx(180), ty(345 + bob), tr(66), tr(74), heroRampHex, {
    outlineHex: "#101322",
    specularScale: 0.18,
  });
  drawKawaiiFace(fb, tx(180), ty(342 + bob), {
    t: tGlobal,
    mood,
    gazeX,
    gazeY,
    eyeSpread: tr(22),
    eyeRadius: tr(8),
  });

  drawMacroOverlays(fb, pivX, pivY, tx, ty, opts);
}

// ============================================================================
// 5. EXTERNAL PIXEL-ART PNG SPRITE BLITTER (Unlimited visual freedom!)
// ============================================================================

/**
 * Blit any pre-loaded Image / HTMLImageElement (e.g. Aseprite, LibreSprite, or
 * generated pixel-art PNG quantized to 360x640) cleanly onto the PixelBuffer with
 * nearest-neighbor scaling, optional skin-masked Bayer flare/flakes/itch bolts,
 * smooth camera zoom, shake, speed lines, and cyan reticle lock-on.
 */
export function drawSpriteBackdrop(fb, img, opts = {}) {
  const {
    tGlobal = 0,
    zoom = 1.0,
    shakeX = 0,
    shakeY = 0,
    targetX = 180,
    targetY = 320,
    backdropHex = "#1A2029",
    flareStrength = 0,
    flareCoreHex = "#D13049",
    flareRimHex = "#EE667A",
    flareRx = 24,
    flareRy = 20,
    skinMask = true,
    showFlakes = false,
    itchSparks = 0,
    sweatDrop = null, // optional { x, y } world coord
  } = opts;

  fb.clear(backdropHex);
  const pivX = targetX;
  const pivY = targetY;
  const tx = (wx) => Math.round(pivX + (wx - pivX) * zoom + shakeX);
  const ty = (wy) => Math.round(pivY + (wy - pivY) * zoom + shakeY);
  const tr = (wr) => Math.max(1, wr * zoom);

  if (img && img.complete && img.naturalWidth > 0) {
    const drawW = Math.round(VIRTUAL_W * zoom);
    const drawH = Math.round(VIRTUAL_H * zoom);
    const drawX = Math.round(pivX - pivX * zoom + shakeX);
    const drawY = Math.round(pivY - pivY * zoom + shakeY);
    fb.blitExternalImage(img, drawX, drawY, drawW, drawH);
  }

  const outline = "#0B0E10";

  // Optional animated Bayer-dithered dermatology flare / effect strictly masked to skin pixels!
  if (flareStrength > 0.02) {
    const coreU = hexToU32(flareCoreHex);
    const rimU = hexToU32(flareRimHex);
    const rx = flareRx * (0.45 + 0.55 * flareStrength);
    const ry = flareRy * (0.45 + 0.55 * flareStrength);
    const minX = Math.max(0, Math.floor(tx(targetX - rx - 4)));
    const maxX = Math.min(fb.w - 1, Math.ceil(tx(targetX + rx + 4)));
    const minY = Math.max(0, Math.floor(ty(targetY - ry - 4)));
    const maxY = Math.min(fb.h - 1, Math.ceil(ty(targetY + ry + 4)));
    const bytes = fb.bytes;

    for (let y = minY; y <= maxY; y++) {
      const wy = pivY + (y - pivY - shakeY) / zoom;
      const row = y * fb.w;
      for (let x = minX; x <= maxX; x++) {
        if (skinMask) {
          const bi = (row + x) * 4;
          const r = bytes[bi];
          const g = bytes[bi + 1];
          const b = bytes[bi + 2];
          // Warm skin heuristic (excludes dark slate wall, dark brown hair, teal collar)
          if (!(r > 170 && g > 110 && r > b + 16)) continue;
        }
        const wx = pivX + (x - pivX - shakeX) / zoom;
        const bnx = (wx - targetX) / Math.max(1, rx);
        const bny = (wy - targetY) / Math.max(1, ry);
        const wobble = Math.sin(wx * 0.24 + wy * 0.2) * 0.14;
        const bd2 = bnx * bnx + bny * bny + wobble;
        if (bd2 < 1) {
          const fall = Math.pow(1 - Math.sqrt(Math.max(0, bd2)), 1.05) * flareStrength;
          if (fall > bayerThreshold(x, y, false)) {
            fb.u32[row + x] = bd2 < 0.48 ? coreU : rimU;
          }
        }
      }
    }

    if (showFlakes && flareStrength > 0.25) {
      const flakeU = hexToU32("#F7E6D5");
      const nFlakes = Math.floor(PROFILE_FLAKES.length * clamp01((flareStrength - 0.2) / 0.8));
      for (let i = 0; i < nFlakes; i++) {
        const f = PROFILE_FLAKES[i];
        const sx = tx(targetX + f.dx * (flareRx / 22));
        const sy = ty(targetY + f.dy * (flareRy / 20));
        if (sx < 1 || sx >= fb.w - 2 || sy < 1 || sy >= fb.h - 2) continue;
        fb.fillRect(sx, sy, Math.max(1, Math.round(f.w * zoom)), Math.max(1, Math.round(zoom)), flakeU);
      }
    }
  }

  // Optional crisp pixel sweat drop on temple/cheek during uncomfortable flare
  if (sweatDrop && zoom < 1.9) {
    const sy = ty(sweatDrop.y + Math.sin(tGlobal * 6.5) * 2.2);
    const sx = tx(sweatDrop.x);
    fb.fillCircle(sx, sy + Math.round(tr(1)), tr(3.4), "#6CE2FF", "#103242");
    fb.fillRect(sx - Math.round(tr(1)), sy - Math.round(tr(3.5)), Math.max(2, Math.round(tr(2.5))), Math.max(2, Math.round(tr(3))), "#6CE2FF");
    fb.setPixel(sx - 1, sy, hexToU32("#FFFFFF"));
  }

  // Optional crisp pixel itch lightning bolts radiating from target spot
  if (itchSparks > 0.05) {
    const bolts = [
      [targetX - flareRx - 2, targetY - 10, -20, -14],
      [targetX + flareRx + 2, targetY - 10, 20, -14],
      [targetX + flareRx, targetY + 14, 18, 12],
    ];
    bolts.forEach(([bx, by, dx, dy], idx) => {
      const wave = 0.74 + 0.26 * Math.sin(tGlobal * 22 + idx * 2.1);
      const sc = itchSparks * wave;
      const boltCol = idx === 1 ? "#FF667C" : "#FFF48A";
      const sx = tx(bx);
      const sy = ty(by);
      const mx = tx(bx + dx * 0.52 * sc);
      const my = ty(by + dy * 0.52 * sc - 5);
      const ex = tx(bx + dx * sc);
      const ey = ty(by + dy * sc);
      fb.drawLine(sx, sy, mx, my, boltCol, outline);
      fb.drawLine(mx, my, ex, ey, boltCol, outline);
      fb.drawLine(sx, sy + 1, mx, my + 1, boltCol);
      fb.drawLine(mx, my + 1, ex, ey + 1, boltCol);
    });
  }

  drawMacroOverlays(fb, pivX, pivY, tx, ty, opts);
}

/**
 * Blit an isolated transparent movable pixel-art object sprite (e.g. Gemini-generated
 * tooth, mosquito, coffee cup, pill, organ, microchip quantized to PNG) centered at (cx, cy).
 * Supports nearest-neighbor integer scaling, optional horizontal flip, and subtle bobbing.
 */
export function drawSpriteObject(fb, img, cx, cy, targetW, targetH, opts = {}) {
  if (!img || !img.complete || !img.naturalWidth) return;
  const { flipX = false, bobAmp = 0, bobFreq = 3.0, tGlobal = 0 } = opts;
  const by = bobAmp ? Math.sin(tGlobal * bobFreq) * bobAmp : 0;
  const w = Math.max(1, Math.round(targetW));
  const h = Math.max(1, Math.round(targetH));
  const dx = Math.round(cx - w / 2);
  const dy = Math.round(cy + by - h / 2);

  if (!flipX) {
    fb.blitExternalImage(img, dx, dy, w, h);
    return;
  }
  // Horizontal flip via PixelBuffer's 2D context with nearest-neighbor sampling
  fb.ctx.putImageData(fb.imageData, 0, 0);
  fb.ctx.save();
  fb.ctx.imageSmoothingEnabled = false;
  fb.ctx.translate(dx + w, dy);
  fb.ctx.scale(-1, 1);
  fb.ctx.drawImage(img, 0, 0, w, h);
  fb.ctx.restore();
  fb.imageData = fb.ctx.getImageData(0, 0, fb.w, fb.h);
  fb.u32 = new Uint32Array(fb.imageData.data.buffer);
  fb.bytes = fb.imageData.data;
}

/**
 * Blit a single frame from a uniform pixel-art sprite sheet (CC0 pack, Aseprite export,
 * or generated multi-pose sheet) deterministically by `frameIdx`.
 * Works with any grid (`cols` x `rows`), nearest-neighbor integer scaling, optional flipX/bob.
 */
export function drawSpriteFrame(
  fb,
  sheetImg,
  frameIdx,
  cols,
  rows,
  cx,
  cy,
  targetW,
  targetH,
  opts = {},
) {
  if (!sheetImg || !sheetImg.complete || !sheetImg.naturalWidth) return;
  const { flipX = false, bobAmp = 0, bobFreq = 3.0, tGlobal = 0 } = opts;
  const total = Math.max(1, cols * rows);
  const idx = ((Math.floor(frameIdx) % total) + total) % total;
  const col = idx % cols;
  const row = Math.floor(idx / cols);
  const cellW = sheetImg.naturalWidth / cols;
  const cellH = sheetImg.naturalHeight / rows;

  const by = bobAmp ? Math.sin(tGlobal * bobFreq) * bobAmp : 0;
  const w = Math.max(1, Math.round(targetW));
  const h = Math.max(1, Math.round(targetH));
  const dx = Math.round(cx - w / 2);
  const dy = Math.round(cy + by - h / 2);

  fb.ctx.putImageData(fb.imageData, 0, 0);
  fb.ctx.save();
  fb.ctx.imageSmoothingEnabled = false;
  if (flipX) {
    fb.ctx.translate(dx + w, dy);
    fb.ctx.scale(-1, 1);
    fb.ctx.drawImage(sheetImg, col * cellW, row * cellH, cellW, cellH, 0, 0, w, h);
  } else {
    fb.ctx.drawImage(sheetImg, col * cellW, row * cellH, cellW, cellH, dx, dy, w, h);
  }
  fb.ctx.restore();
  fb.imageData = fb.ctx.getImageData(0, 0, fb.w, fb.h);
  fb.u32 = new Uint32Array(fb.imageData.data.buffer);
  fb.bytes = fb.imageData.data;
}

/**
 * Unified macro-subject router for Mode B / Hybrid templates.
 * Supported kinds: "side-profile-head" | "torso-organ" | "surface-macro" | "kawaii-hero" | "sprite"
 */
export function drawMacroSubject(fb, kind = "side-profile-head", opts = {}) {
  switch (kind) {
    case "torso-organ":
      return drawTorsoOrganView(fb, opts);
    case "surface-macro":
      return drawSurfaceMacroPatch(fb, opts);
    case "kawaii-hero":
      return drawKawaiiHeroObject(fb, opts);
    case "sprite":
      return drawSpriteBackdrop(fb, opts.spriteImage, opts);
    case "side-profile-head":
    default:
      return drawSideProfileHead(fb, opts);
  }
}
