/**
 * Derinkuyu Underground City — Deterministic Isometric 16-Bit Pixel Cutaway & Forensic HUD Engine
 *
 * Pure deterministic functions of time `t` on the 360x640 virtual PixelBuffer (3x -> 1080x1920).
 * Zero unseeded Math.random(), zero CSS blur, strict ordered Bayer dithering & hue-aware outlines.
 */

import {
  VIRTUAL_W,
  VIRTUAL_H,
  bayerRampU32,
  bayerThreshold,
  clamp,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  hexToU32,
  lerp,
  mulberry32,
  seg,
} from "./pixel-renderer.js";
import { drawPixelText, measurePixelText } from "./pixel-font.js";
import { drawArrow, drawPolygon, drawRing, drawRoundRect, shade } from "./shapes.js";
import { ditherKeep } from "./fx.js";

// Locked Derinkuyu forensic palette tokens
export const DERINKUYU = {
  skyTop: "#0B1020",
  skyMid: "#191E36",
  skyHorizon: "#382522",
  duskGlow: "#613626",
  tuffDeep: "#241914",
  tuffDark: "#3D2C24",
  tuffMid: "#614639",
  tuffLight: "#8A6756",
  tuffHi: "#B28C78",
  tuffInk: "#1B120E",
  chamberDark: "#16100E",
  chamberWall: "#2C1E19",
  torchDeep: "#CC3B00",
  torchOrange: "#FF5500",
  torchAmber: "#FF9E00",
  torchGold: "#FFD000",
  torchCore: "#FFF4B8",
  hudDeep: "#004C61",
  hudMid: "#00A3C4",
  hudCyan: "#00E5FF",
  hudSky: "#38BDF8",
  hudIce: "#B8F6FF",
  threatDark: "#6E1010",
  threatMid: "#C81E1E",
  threatRed: "#FF2A2A",
  threatPink: "#FF9A9A",
  okGreen: "#4EE870",
  uiBg: "#0B0D17",
};

const TUFF_RAMP_U32 = [
  DERINKUYU.tuffDeep,
  DERINKUYU.tuffDark,
  DERINKUYU.tuffMid,
  DERINKUYU.tuffLight,
].map((c) => hexToU32(c));

const WATER_RAMP_U32 = [
  "#00384D",
  DERINKUYU.hudDeep,
  DERINKUYU.hudMid,
  DERINKUYU.hudCyan,
  DERINKUYU.hudIce,
].map((c) => hexToU32(c));

const TORCH_RAMP = [
  DERINKUYU.torchDeep,
  DERINKUYU.torchOrange,
  DERINKUYU.torchAmber,
  DERINKUYU.torchGold,
];

/** Draw a crisp isometric 3D stone block (top diamond + left shaded face + right dark face). */
export function drawIsoBox(fb, cx, cy, rx, ry, h, topCol, leftCol, rightCol, outlineHex = DERINKUYU.tuffInk) {
  const topPts = [
    [cx, cy - ry],
    [cx + rx, cy],
    [cx, cy + ry],
    [cx - rx, cy],
  ];
  const leftPts = [
    [cx - rx, cy],
    [cx, cy + ry],
    [cx, cy + ry + h],
    [cx - rx, cy + h],
  ];
  const rightPts = [
    [cx + rx, cy],
    [cx, cy + ry],
    [cx, cy + ry + h],
    [cx + rx, cy + h],
  ];
  drawPolygon(fb, leftPts, leftCol, outlineHex);
  drawPolygon(fb, rightPts, rightCol, outlineHex);
  drawPolygon(fb, topPts, topCol, outlineHex);
}

/** Tiny flickering pixel torch + Bayer radial warm glow (integer periodic over `dur` for seamless loop). */
export function drawTorch(fb, x, y, t, seed = 1, glowR = 14, dur = 55) {
  const ph = (t / Math.max(0.01, dur)) * Math.PI * 2;
  const fl = Math.sin(ph * 148 + seed * 3.1) * 0.5 + 0.5;
  const r = glowR * (0.88 + 0.24 * fl);
  fb.drawBayerRadialGlow(x, y - 2, r, DERINKUYU.torchOrange, 0.52);
  fb.drawBayerRadialGlow(x, y - 2, r * 0.55, DERINKUYU.torchGold, 0.65);
  // Wall sconce + flame pixels
  fb.fillRect(x, y, 1, 3, DERINKUYU.tuffDark);
  fb.fillRect(x - 1, y - 2, 3, 2, DERINKUYU.torchAmber);
  fb.setPixel(x, y - 3 - (fl > 0.55 ? 1 : 0), hexToU32(DERINKUYU.torchCore));
}

/** Tiny 16-bit pixel villager sprite (integer-cycle walk over `dur` for seamless loop). */
export function drawPixelVillager(fb, x, y, t, seed = 1, hasTorch = false, dur = 55) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const step = Math.floor(((t / Math.max(0.01, dur)) * 330 + seed)) % 2;
  const cloak = seed % 2 === 0 ? "#8A6756" : "#A67C52";
  // Head + tunic + legs
  fb.fillRect(ix - 1, iy - 6, 3, 2, "#F2C6A0");
  fb.fillRect(ix - 1, iy - 4, 3, 3, cloak);
  fb.setPixel(ix - 1, iy - 1, hexToU32(step === 0 ? "#241914" : "#3D2C24"));
  fb.setPixel(ix + 1, iy - 1, hexToU32(step === 1 ? "#241914" : "#3D2C24"));
  if (hasTorch) {
    fb.setPixel(ix + 2, iy - 4, hexToU32(DERINKUYU.torchAmber));
    fb.setPixel(ix + 2, iy - 5, hexToU32(DERINKUYU.torchCore));
  }
}

/** Tiny 16-bit enemy soldier sprite with crimson shield & banner/spear. */
export function drawEnemySoldier(fb, x, y, t, seed = 1, crouch = false) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const bob = Math.floor(t * 7 + seed) % 2;
  if (crouch) {
    // Crawling single-file posture inside narrow 1m tunnel
    fb.fillRect(ix - 4, iy - 4, 5, 3, "#5C5C68"); // helmet & armor
    fb.fillRect(ix + 1, iy - 4, 2, 2, "#E8B994"); // face
    fb.fillRect(ix - 5, iy - 2, 7, 2, DERINKUYU.threatMid); // crimson cloak
    fb.fillRect(ix + 2, iy - 3, 4, 1, "#D8E0E8"); // short blade/spear
    return;
  }
  fb.fillRect(ix - 1, iy - 8 + bob, 3, 2, "#9AA4B2"); // steel helm
  fb.fillRect(ix - 2, iy - 6 + bob, 4, 4, DERINKUYU.threatMid); // crimson tunic
  fb.fillRect(ix + 1, iy - 6 + bob, 2, 4, DERINKUYU.threatRed); // shield
  fb.fillRect(ix - 1, iy - 2, 1, 2, "#2B262B");
  fb.fillRect(ix + 1, iy - 2, 1, 2, "#2B262B");
  // Tall spear
  fb.fillRect(ix - 3, iy - 13 + bob, 1, 11, "#C0C8D4");
  fb.fillRect(ix - 3, iy - 14 + bob, 2, 2, "#FFFFFF");
}

/** Tiny pixel livestock sprite (sheep/donkey on levels 1-2, integer periodic over `dur`). */
export function drawLivestock(fb, x, y, t, seed = 1, dur = 55) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  const ph = (t / Math.max(0.01, dur)) * Math.PI * 2;
  const nod = Math.sin(ph * 22 + seed * 2) > 0.65 ? 1 : 0;
  const isSheep = seed % 2 === 0;
  const bodyCol = isSheep ? "#E8DFCF" : "#8A715B";
  fb.fillRect(ix - 3, iy - 4, 6, 3, bodyCol);
  fb.fillRect(ix + 2, iy - 4 + nod, 2, 2, isSheep ? "#3D2C24" : "#614639");
  fb.setPixel(ix - 2, iy - 1, hexToU32("#241914"));
  fb.setPixel(ix + 1, iy - 1, hexToU32("#241914"));
}

/**
 * Draw the complete 18-level Derinkuyu world cutaway at vertical scroll offset `scrollY`
 * (`scrollY = 0` shows the Anatolian village + upper 6 levels; `scrollY = 660` reaches Level 18 aquifer).
 *
 * Uses periodic phase `(tGlobal / dur) * 2π` for all idle animations so Frame 0 === Frame DUR!
 */
export function drawDerinkuyuTower(fb, scrollY, tGlobal, dur, opts = {}) {
  const {
    co2Level = 0, // 0..1 crimson/purple CO2 cloud haze in lower chambers
    siegeActive = false, // show red invading banners & soldiers on surface
    showShaftFlow = true,
    dimChambers = 0, // 0..1 darkening during CO2 hazard
    highlightZone = null, // "entrances" | "vents" | "water" | null
  } = opts;

  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;
  const surfaceY = Math.round(330 - scrollY);

  // 1. Sky above surface (visible when scrollY < 340)
  if (surfaceY > 0) {
    const skyH = Math.min(VIRTUAL_H, surfaceY + 8);
    const skyRamp = [DERINKUYU.skyTop, DERINKUYU.skyMid, DERINKUYU.skyHorizon, DERINKUYU.duskGlow].map((c) =>
      hexToU32(c),
    );
    for (let y = 0; y < skyH; y++) {
      const v = clamp01((y + scrollY * 0.35) / 340);
      const row = y * fb.w;
      for (let x = 0; x < fb.w; x++) {
        fb.u32[row + x] = bayerRampU32(skyRamp, v, x, y);
      }
    }
    // Twinkling periodic pixel stars (integer cycles over `dur` -> seamless loop)
    const starRng = mulberry32(1963);
    for (let i = 0; i < 36; i++) {
      const sx = Math.round(starRng() * VIRTUAL_W);
      const sy = Math.round(starRng() * 210 - scrollY * 0.25);
      if (sy < 2 || sy >= skyH - 12) continue;
      const tw = Math.sin(phase * (2 + (i % 3)) + i * 1.7);
      const col = tw > 0.45 ? "#FFF4B8" : tw > -0.2 ? "#9ED5FF" : "#4E5D88";
      fb.setPixel(sx, sy, hexToU32(col));
      if (i % 7 === 0 && tw > 0.5) {
        fb.setPixel(sx - 1, sy, hexToU32("#9ED5FF"));
        fb.setPixel(sx + 1, sy, hexToU32("#9ED5FF"));
      }
    }

    // Distant Cappadocian fairy-chimney mesa silhouettes
    const ridgeBase = surfaceY - 10;
    const chimneys = [
      [26, 22, 26], [62, 16, 36], [108, 28, 22], [258, 24, 30], [302, 18, 40], [336, 26, 24],
    ];
    for (const [cx, w, h] of chimneys) {
      drawPolygon(
        fb,
        [
          [cx - w / 2, ridgeBase + 8],
          [cx - w * 0.32, ridgeBase - h],
          [cx, ridgeBase - h - 6],
          [cx + w * 0.32, ridgeBase - h],
          [cx + w / 2, ridgeBase + 8],
        ],
        "#2A1B1A",
        "#180F0F",
      );
    }

    // Surface ground terrace (isometric Anatolian earth shelf)
    if (surfaceY < VIRTUAL_H + 40) {
      fb.fillRect(0, surfaceY - 6, VIRTUAL_W, 10, "#594132");
      fb.fillRect(0, surfaceY - 6, VIRTUAL_W, 2, "#8A6756");
      // Anatolian stone village houses (isometric 16-bit style)
      drawIsoBox(fb, 92, surfaceY - 12, 26, 10, 18, "#B28C78", "#8A6756", "#614639", DERINKUYU.tuffInk);
      // Warm lit windows + doorway
      fb.fillRect(76, surfaceY - 5, 5, 6, DERINKUYU.torchAmber);
      fb.fillRect(77, surfaceY - 4, 3, 4, DERINKUYU.torchGold);
      fb.fillRect(98, surfaceY - 3, 6, 8, "#241914");

      drawIsoBox(fb, 256, surfaceY - 10, 22, 9, 15, "#A5806B", "#7E5D4C", "#543D32", DERINKUYU.tuffInk);
      fb.fillRect(243, surfaceY - 4, 4, 5, DERINKUYU.torchOrange);
      fb.fillRect(262, surfaceY - 3, 5, 7, "#241914");

      // Center hidden cellar trapdoor / entrance dome above Level 1
      drawIsoBox(fb, 180, surfaceY - 9, 24, 9, 13, "#9C7762", "#755646", "#4D372C", DERINKUYU.tuffInk);
      fb.fillRect(172, surfaceY - 1, 16, 4, "#0E0A08");
      fb.fillRect(172, surfaceY - 2, 16, 1, DERINKUYU.hudCyan);

      // Campfire + rising periodic smoke pixel puffs
      const cfX = 136;
      const cfY = surfaceY - 4;
      drawTorch(fb, cfX, cfY, tGlobal, 9, 11);
      for (let s = 0; s < 5; s++) {
        const u = ((tGlobal / dur) * 6 + s * 0.2) % 1;
        const smX = Math.round(cfX + Math.sin(u * 6.28 + s) * 4);
        const smY = Math.round(cfY - 7 - u * 24);
        if (ditherKeep(smX, smY, 1 - u)) {
          fb.fillRect(smX, smY, 2, 2, "#8A7A72");
        }
      }

      // Surface goats OR invading army banners when siegeActive
      if (!siegeActive) {
        drawLivestock(fb, 46, surfaceY - 2, tGlobal, 2);
        drawLivestock(fb, 314, surfaceY - 2, tGlobal, 5);
        drawPixelVillager(fb, 154 + Math.sin(phase * 3) * 8, surfaceY - 1, tGlobal, 3, true);
      } else {
        // Invading siege army with crimson banners on left & right flanks
        const bannerPositions = [32, 60, 294, 326];
        for (let b = 0; b < bannerPositions.length; b++) {
          const bx = bannerPositions[b];
          const by = surfaceY - 3;
          // Crimson siege tent / banner pole
          fb.fillRect(bx, by - 26, 2, 26, "#C0C8D4");
          const wave = Math.round(Math.sin(tGlobal * 8 + b) * 2);
          drawPolygon(
            fb,
            [
              [bx + 2, by - 25],
              [bx + 16, by - 23 + wave],
              [bx + 13, by - 19 + wave],
              [bx + 16, by - 15 + wave],
              [bx + 2, by - 16],
            ],
            DERINKUYU.threatRed,
            DERINKUYU.threatDark,
          );
          drawEnemySoldier(fb, bx + (b < 2 ? 10 : -10), by, tGlobal, b + 1, false);
        }
      }
    }
  }

  // 2. Volcanic Tuff Subterranean Rock Matrix (Bayer-dithered strata bands)
  const rockTop = Math.max(0, surfaceY + 2);
  if (rockTop < VIRTUAL_H) {
    for (let y = rockTop; y < VIRTUAL_H; y++) {
      const worldDepth = Math.max(0, y - surfaceY);
      // Geological strata waves (porous Cappadocian volcanic tuff)
      const strata = Math.sin(worldDepth * 0.055) * 0.14 + Math.sin(worldDepth * 0.17) * 0.06;
      const depthDarken = clamp01(worldDepth / 980) * 0.45;
      const baseVal = clamp01(0.72 + strata - depthDarken - dimChambers * 0.25);
      const row = y * fb.w;
      for (let x = 0; x < fb.w; x++) {
        // Vignette edges deeper into raw bedrock
        const edgeDist = Math.min(x, fb.w - 1 - x) / 48;
        const val = clamp01(baseVal * (0.58 + 0.42 * clamp01(edgeDist)));
        fb.u32[row + x] = bayerRampU32(TUFF_RAMP_U32, val, x, y);
      }
    }
  }

  // 3. Central 55-Meter Vertical Ventilation & Water Shaft (x = 172..188)
  const shaftTopY = surfaceY + 4;
  const shaftBotY = surfaceY + 625;
  const shY0 = Math.max(0, shaftTopY);
  const shY1 = Math.min(VIRTUAL_H, shaftBotY);
  if (shY1 > shY0) {
    fb.fillRect(171, shY0, 18, shY1 - shY0, DERINKUYU.tuffInk);
    fb.fillRect(173, shY0, 14, shY1 - shY0, "#0F171E");
    // Stone masonry ribs down the shaft
    for (let wy = Math.ceil(shY0 / 12) * 12; wy < shY1; wy += 12) {
      fb.fillRect(173, wy, 2, 1, DERINKUYU.tuffMid);
      fb.fillRect(185, wy, 2, 1, DERINKUYU.tuffMid);
    }
    // Animated cyan thermal convection particles inside shaft (exact 19 integer cycles over `dur`)
    if (showShaftFlow && co2Level < 0.75) {
      for (let p = 0; p < 22; p++) {
        const flowPhase = (((tGlobal / Math.max(0.01, dur)) * 19 + p / 22) % 1);
        const py = Math.round(lerp(shaftBotY - 12, shaftTopY + 8, flowPhase));
        if (py < 0 || py >= VIRTUAL_H) continue;
        const px = 176 + ((p * 5) % 9);
        fb.fillRect(px, py, 2, 4, p % 2 === 0 ? DERINKUYU.hudCyan : DERINKUYU.hudSky);
      }
    }
  }

  // 4. All 18 Subterranean Carved Levels (each ~35 vpx tall, total 630 vpx deep)
  const levelH = 35;
  const rng = mulberry32(8018);
  for (let lv = 1; lv <= 18; lv++) {
    const wyTop = surfaceY + 14 + (lv - 1) * levelH;
    const wyBot = wyTop + 23;
    const leftSpan = 34 + ((lv * 13) % 24);
    const rightSpan = 326 - ((lv * 17) % 24);
    const seed = lv * 37;

    if (wyBot < -10 || wyTop > VIRTUAL_H + 10) {
      rng();
      continue;
    }

    // Left carved gallery & Right carved gallery connected to central shaft
    const rooms = [
      { x: leftSpan, w: 165 - leftSpan },
      { x: 195, w: rightSpan - 195 },
    ];
    for (let rIdx = 0; rIdx < rooms.length; rIdx++) {
      const rm = rooms[rIdx];
      if (rm.w < 28) continue;
      // Arched rock-cut chamber outline + interior
      drawRoundRect(fb, rm.x - 1, wyTop - 1, rm.w + 2, 24, 5, DERINKUYU.tuffInk);
      drawRoundRect(fb, rm.x, wyTop, rm.w, 22, 4, DERINKUYU.chamberDark);
      // Warm stone floor ledge
      fb.fillRect(rm.x + 2, wyTop + 19, rm.w - 4, 3, DERINKUYU.tuffDark);
      fb.fillRect(rm.x + 2, wyTop + 19, rm.w - 4, 1, DERINKUYU.tuffMid);

      // Connecting tunnel to central shaft
      if (rIdx === 0) {
        fb.fillRect(rm.x + rm.w - 2, wyTop + 8, 10, 10, DERINKUYU.chamberDark);
      } else {
        fb.fillRect(188, wyTop + 8, 10, 10, DERINKUYU.chamberDark);
      }

      // Torch glow inside chamber (dims as co2Level rises)
      if (dimChambers < 0.85) {
        const tx = rm.x + Math.round(rm.w * 0.5);
        const ty = wyTop + 9;
        drawTorch(fb, tx, ty, tGlobal, seed + rIdx, 15 * (1 - dimChambers * 0.55));
      }

      // Level-specific architectural details!
      if (lv <= 2) {
        // Livestock stalls (sheep & donkeys + wooden fence posts)
        fb.fillRect(rm.x + 12, wyTop + 13, 2, 6, "#7A5230");
        fb.fillRect(rm.x + rm.w - 14, wyTop + 13, 2, 6, "#7A5230");
        fb.fillRect(rm.x + 12, wyTop + 15, rm.w - 24, 1, "#9E6E42");
        drawLivestock(fb, rm.x + 26, wyTop + 19, tGlobal, seed + rIdx);
        if (rm.w > 78) drawLivestock(fb, rm.x + rm.w - 28, wyTop + 19, tGlobal, seed + rIdx + 3);
      } else if (lv <= 6) {
        // Living quarters, glowing bread ovens, vaulted school arches, moving pixel villagers
        const vx = rm.x + 18 + ((Math.sin(phase * 2 + lv + rIdx * 2) * 0.5 + 0.5) * Math.max(10, rm.w - 36));
        drawPixelVillager(fb, vx, wyTop + 19, tGlobal, seed + rIdx, rIdx === 0);
        // Vaulted rib arches
        for (let ax = rm.x + 16; ax < rm.x + rm.w - 12; ax += 22) {
          fb.fillRect(ax, wyTop + 1, 2, 18, "#3B2820");
        }
      } else if (lv <= 14) {
        // Storage cellars, wine amphorae, rolling circular millstone doors near shaft!
        const millX = rIdx === 0 ? rm.x + rm.w - 9 : rm.x + 9;
        fb.fillCircle(millX, wyTop + 13, 6, DERINKUYU.tuffLight, DERINKUYU.tuffInk);
        fb.fillCircle(millX, wyTop + 13, 2, DERINKUYU.chamberDark);
        // Storage amphora jars
        for (let j = 0; j < 3; j++) {
          const jx = rm.x + 16 + j * 14;
          if (jx > rm.x + rm.w - 20) break;
          fb.fillRect(jx, wyTop + 13, 4, 6, "#9E5B3C");
          fb.fillRect(jx + 1, wyTop + 12, 2, 1, "#C97D56");
        }
      } else {
        // Deep defensive chambers & cisterns
        fb.fillRect(rm.x + 10, wyTop + 14, rm.w - 20, 5, DERINKUYU.hudDeep);
        fb.fillRect(rm.x + 10, wyTop + 14, rm.w - 20, 1, DERINKUYU.hudCyan);
      }
    }

    // Small level index tick on far right margin inside rock
    if (lv % 2 === 1 && wyTop > 186 && wyTop < VIRTUAL_H - 110) {
      drawPixelText(fb, `L${lv}`, 342, wyTop + 7, {
        scale: 1,
        tall: true,
        color: highlightZone ? DERINKUYU.hudSky : DERINKUYU.tuffHi,
        outlineColor: DERINKUYU.uiBg,
      });
    }
  }

  // 5. Level 18 Deep Sealed Groundwater Aquifer Basin (y = surfaceY + 648..700)
  const aqTop = surfaceY + 648;
  const aqH = 44;
  if (aqTop < VIRTUAL_H && aqTop + aqH > 0) {
    // Solid stone seal cap directly above aquifer
    fb.fillRect(58, aqTop - 8, 244, 8, DERINKUYU.tuffMid);
    fb.fillRect(58, aqTop - 8, 244, 2, DERINKUYU.tuffLight);
    // Shimmering Bayer-dithered groundwater reservoir
    const y0 = Math.max(0, aqTop);
    const y1 = Math.min(VIRTUAL_H, aqTop + aqH);
    for (let y = y0; y < y1; y++) {
      const rel = (y - aqTop) / aqH;
      const row = y * fb.w;
      for (let x = 62; x < 298; x++) {
        const wave = Math.sin(x * 0.14 + phase * 6) * 0.12 + Math.cos(x * 0.08 - phase * 4 + y * 0.2) * 0.08;
        const val = clamp01(1 - rel * 0.65 + wave);
        fb.u32[row + x] = bayerRampU32(WATER_RAMP_U32, val, x, y);
      }
    }
    fb.strokeRect1px(62, aqTop, 236, aqH, DERINKUYU.hudCyan);
  }

  // 6. Optional Crimson/Purple CO2 Hazard Haze drifting upward (Scene 1 CO2 beat)
  if (co2Level > 0.02) {
    const cloudRng = mulberry32(404);
    const numPuffs = Math.round(32 * co2Level);
    for (let i = 0; i < numPuffs; i++) {
      const bx = 34 + cloudRng() * 292;
      const rise = ((tGlobal * (18 + (i % 5) * 4) + i * 31) % 360);
      const by = VIRTUAL_H - 40 - rise;
      const r = 14 + (i % 4) * 7;
      const col = i % 2 === 0 ? "#A81C3E" : "#6D1B5E";
      fb.drawBayerRadialGlow(bx, by, r, col, 0.58 * co2Level, true);
    }
  }
}

/**
 * Draw crisp retro tactical corner frame + optional subtle forensic pixel grid lines.
 */
export function drawForensicFrame(fb, opts = {}) {
  const { color = DERINKUYU.hudCyan, alert = false, topY = 186, botY = 492 } = opts;
  const col = alert ? DERINKUYU.threatRed : color;
  const x0 = 12;
  const x1 = VIRTUAL_W - 12;

  // 4 L-shaped tactical corner brackets framing the isometric viewport
  const len = 14;
  // Top-left
  fb.fillRect(x0, topY, len, 2, col);
  fb.fillRect(x0, topY, 2, len, col);
  // Top-right
  fb.fillRect(x1 - len, topY, len, 2, col);
  fb.fillRect(x1 - 2, topY, 2, len, col);
  // Bottom-left
  fb.fillRect(x0, botY - 2, len, 2, col);
  fb.fillRect(x0, botY - len, 2, len, col);
  // Bottom-right
  fb.fillRect(x1 - len, botY - 2, len, 2, col);
  fb.fillRect(x1 - 2, botY - len, 2, len, col);
}

/** Vertical Forensic Depth Telemetry Gauge on the left margin (0M -> -85M / -280 FT). */
export function drawDepthGauge(fb, depthMeters, opts = {}) {
  const x = opts.x ?? 18;
  const topY = opts.topY ?? 206;
  const height = opts.height ?? 248;
  const frac = clamp01(depthMeters / 85);

  // Dark backing rail
  fb.fillRect(x - 2, topY - 2, 10, height + 4, DERINKUYU.uiBg);
  fb.strokeRect1px(x - 2, topY - 2, 10, height + 4, DERINKUYU.hudMid);

  // Filled depth cyan meter
  const fillH = Math.max(2, Math.round(height * frac));
  fb.fillRect(x, topY, 6, fillH, DERINKUYU.hudCyan);
  // Active marker arrow
  const markerY = topY + fillH;
  fb.fillRect(x + 8, markerY - 1, 6, 3, DERINKUYU.torchGold);

  // Numeric depth tag right next to rail (`24 px` tall floor)
  const feet = Math.round(depthMeters * 3.294);
  const tagText = `-${Math.round(depthMeters)}M (-${feet}FT)`;
  const tw = measurePixelText(tagText, 1, 1, true).width;
  const ty = clamp(markerY - 6, topY, topY + height - 14);
  fb.fillRect(x + 15, ty - 2, tw + 8, 12, DERINKUYU.uiBg);
  fb.strokeRect1px(x + 15, ty - 2, tw + 8, 12, DERINKUYU.hudCyan);
  drawPixelText(fb, tagText, x + 19, ty, {
    scale: 1,
    tall: true,
    align: "left",
    color: DERINKUYU.hudIce,
    outlineColor: DERINKUYU.uiBg,
  });
}

/** Retro digital hazard clock (`04:00:00`) + pulsing O2 depletion bars + SCHEMATIC SIM badge. */
export function drawHazardOverlay(fb, t, startT) {
  const tau = Math.max(0, t - startT);
  const blink = Math.floor(t * 5) % 2 === 0;
  // Clock counts down rapidly from 04:00:00 to 00:00:00 to visualize stress-test collapse
  const remSec = Math.max(0, Math.round(14400 * (1 - clamp01(tau / 5.2))));
  const hh = String(Math.floor(remSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((remSec % 3600) / 60)).padStart(2, "0");
  const ss = String(remSec % 60).padStart(2, "0");

  // Top-right digital clock panel
  const px = 216;
  const py = 194;
  const pw = 128;
  const ph = 42;
  fb.fillRect(px, py, pw, ph, DERINKUYU.uiBg);
  fb.strokeRect1px(px, py, pw, ph, blink ? DERINKUYU.threatRed : DERINKUYU.threatMid);
  drawPixelText(fb, `${hh}:${mm}:${ss}`, px + pw / 2, py + 6, {
    scale: 2,
    color: blink ? DERINKUYU.threatRed : "#FFD000",
    outlineColor: DERINKUYU.uiBg,
  });
  drawPixelText(fb, "[!] CO2 CRITICAL", px + pw / 2, py + 28, {
    scale: 1,
    tall: true,
    color: DERINKUYU.threatPink,
    outlineColor: DERINKUYU.uiBg,
  });

  // Bottom-left O2 depletion bar + mandatory SCHEMATIC SIM disclosure (`>= 24 px` tall)
  const bx = 22;
  const by = 434;
  fb.fillRect(bx, by, 142, 42, DERINKUYU.uiBg);
  fb.strokeRect1px(bx, by, 142, 42, DERINKUYU.threatMid);
  drawPixelText(fb, "O2 RESERVE", bx + 6, by + 5, {
    scale: 1,
    tall: true,
    align: "left",
    color: "#FFFFFF",
    outlineColor: DERINKUYU.uiBg,
  });
  const o2Pct = Math.max(0.08, 1 - clamp01(tau / 4.8) * 0.92);
  fb.fillRect(bx + 6, by + 17, 130, 8, "#2A1215");
  fb.fillRect(bx + 6, by + 17, Math.round(130 * o2Pct), 8, o2Pct > 0.4 ? DERINKUYU.torchAmber : DERINKUYU.threatRed);
  drawPixelText(fb, "SCHEMATIC SIM", bx + 6, by + 29, {
    scale: 1,
    tall: true,
    align: "left",
    color: DERINKUYU.hudSky,
    outlineColor: DERINKUYU.uiBg,
  });
}

/** Blinking crimson tactical target reticle `[A]` / `[B]` / `[C]` with leader line & callout card. */
export function drawTacticalTarget(fb, x, y, letter, label, t, opts = {}) {
  const { active = true, pulse = 0, cardX = x + 36, cardY = y - 10, align = "left" } = opts;
  const blink = Math.floor(t * 6) % 2 === 0;
  const col = active ? (blink ? DERINKUYU.threatRed : DERINKUYU.torchGold) : "#6E5A54";
  const r = Math.round(11 + pulse * 4);

  // Corner reticle box around target coordinate
  fb.fillRect(x - r, y - r, 5, 2, col);
  fb.fillRect(x - r, y - r, 2, 5, col);
  fb.fillRect(x + r - 5, y - r, 5, 2, col);
  fb.fillRect(x + r - 2, y - r, 2, 5, col);
  fb.fillRect(x - r, y + r - 2, 5, 2, col);
  fb.fillRect(x - r, y + r - 5, 2, 5, col);
  fb.fillRect(x + r - 5, y + r - 2, 5, 2, col);
  fb.fillRect(x + r - 2, y + r - 5, 2, 5, col);
  fb.fillCircle(x, y, 2, col);

  // Leader line to tactical label box
  const boxText = `[${letter}] ${label}`;
  const tw = measurePixelText(boxText, 1, 1, true).width;
  const bw = tw + 12;
  const bh = 16;
  const bx = align === "left" ? cardX : cardX - bw;
  const by = cardY;
  fb.drawLine(x, y, align === "left" ? bx : bx + bw, by + 8, col, DERINKUYU.uiBg);

  fb.fillRect(bx, by, bw, bh, DERINKUYU.uiBg);
  fb.strokeRect1px(bx, by, bw, bh, active ? DERINKUYU.threatRed : DERINKUYU.hudMid);
  drawPixelText(fb, boxText, bx + bw / 2, by + 4, {
    scale: 1,
    tall: true,
    color: active ? "#FFFFFF" : "#9AA4B2",
    outlineColor: DERINKUYU.uiBg,
  });
}

/** Bold retro forensic verdict stamp (`A: BLOCKED`, `B: REROUTED`, `C: SEALED`). */
export function drawVerdictStamp(fb, cx, cy, text, colorHex, popScale = 1) {
  if (popScale <= 0.05) return;
  const scale = popScale > 0.8 ? 2 : 1;
  const m = measurePixelText(text, scale, 1, scale === 1);
  const bw = m.width + 18;
  const bh = m.height + 12;
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(cy - bh / 2);

  fb.fillRect(bx - 2, by - 2, bw + 4, bh + 4, DERINKUYU.uiBg);
  fb.strokeRect1px(bx, by, bw, bh, colorHex);
  fb.strokeRect1px(bx + 2, by + 2, bw - 4, bh - 4, colorHex);
  drawPixelText(fb, text, cx, by + 6, {
    scale,
    tall: scale === 1,
    color: colorHex,
    outlineColor: DERINKUYU.uiBg,
  });
}

/**
 * Scene 3 Panel A — 2D Side-Scrolling Cutaway of the 500KG Circular Rolling Stone Door.
 * `rollP`: 0..1 rolling progress of the giant millstone disc into its stone groove.
 */
export function drawStoneDoorCutaway(fb, t, rollP, opts = {}) {
  const { spearOut = 0, shakeX = 0, shakeY = 0 } = opts;

  // Solid volcanic tuff rock cross-section
  for (let y = 0; y < VIRTUAL_H; y++) {
    const strata = Math.sin(y * 0.07) * 0.14 + Math.cos(y * 0.19) * 0.05;
    const val = clamp01(0.56 + strata);
    const row = y * fb.w;
    for (let x = 0; x < VIRTUAL_W; x++) {
      fb.u32[row + x] = bayerRampU32(TUFF_RAMP_U32, val, x, y);
    }
  }

  const tunTop = 278 + Math.round(shakeY);
  const tunH = 92;
  const tunBot = tunTop + tunH;

  // Narrow 1-meter stone tunnel corridor (chokepoint)
  fb.fillRect(0, tunTop - 4, VIRTUAL_W, 4, DERINKUYU.tuffInk);
  fb.fillRect(0, tunBot, VIRTUAL_W, 4, DERINKUYU.tuffInk);
  fb.fillRect(0, tunTop, VIRTUAL_W, tunH, DERINKUYU.chamberDark);

  // Interior stone brick ribbing & warm torchlight on defender side (right)
  for (let x = 10; x < VIRTUAL_W; x += 26) {
    fb.fillRect(x, tunTop, 2, tunH, "#241914");
  }
  drawTorch(fb, 304, tunTop + 26, t, 41, 42);
  drawTorch(fb, 54, tunTop + 28, t, 12, 22);

  // Carved stone slot groove in ceiling & floor at x = 196..218
  fb.fillRect(194, tunTop - 22, 26, 22, "#130D0B");
  fb.strokeRect1px(194, tunTop - 22, 26, 22, DERINKUYU.tuffLight);
  fb.fillRect(194, tunBot, 26, 16, "#130D0B");
  fb.strokeRect1px(194, tunBot, 26, 16, DERINKUYU.tuffLight);

  // Invading soldiers crawling single-file from the left (stopped before door!)
  const march = Math.min(1, rollP * 1.15);
  const leadX = Math.round(lerp(56, 152, march) + shakeX);
  drawEnemySoldier(fb, leadX, tunBot - 2, t, 1, true);
  drawEnemySoldier(fb, leadX - 36, tunBot - 2, t, 2, true);
  drawEnemySoldier(fb, leadX - 72, tunBot - 2, t, 3, true);
  drawEnemySoldier(fb, leadX - 108, tunBot - 2, t, 4, true);

  // Defender silhouette on right interior side pushing door & holding long wooden spear
  const defX = 266;
  const defY = tunBot - 2;
  fb.fillRect(defX - 3, defY - 26, 6, 6, "#F2C6A0"); // head
  fb.fillRect(defX - 5, defY - 20, 10, 13, "#7A5842"); // tunic
  fb.fillRect(defX - 4, defY - 7, 3, 7, "#2C1E19");
  fb.fillRect(defX + 1, defY - 7, 3, 7, "#2C1E19");

  // 500KG Circular Millstone Door rolling horizontally from interior alcove into the tunnel groove!
  const doorR = 46;
  const doorCx = Math.round(lerp(282, 206, easeOutCubic(rollP)) + shakeX);
  const doorCy = Math.round(tunTop + tunH / 2 + shakeY);
  const stoneRamp = ["#3D2C24", "#6B574C", "#9A8478", "#C8B6A8"];
  fb.fillShadedEllipsoid(doorCx, doorCy, doorR, doorR, stoneRamp, {
    outlineHex: DERINKUYU.tuffInk,
    specularScale: 0.08,
  });
  // Rotating chisel grooves showing physical wheel roll!
  const rot = -rollP * Math.PI * 1.35;
  for (let k = 0; k < 6; k++) {
    const a = rot + (k * Math.PI) / 3;
    const x1 = Math.round(doorCx + Math.cos(a) * 14);
    const y1 = Math.round(doorCy + Math.sin(a) * 14);
    const x2 = Math.round(doorCx + Math.cos(a) * (doorR - 5));
    const y2 = Math.round(doorCy + Math.sin(a) * (doorR - 5));
    fb.drawLine(x1, y1, x2, y2, "#3D2C24");
  }
  drawRing(fb, doorCx, doorCy, doorR - 2, doorR - 4, "#3D2C24");
  // Central peephole / spear aperture
  fb.fillCircle(doorCx, doorCy, 7, "#0B0D17", "#B8A698");

  // Defender spear thrusting defensively through central aperture (stylized clean geometry)
  if (spearOut > 0.02) {
    const tipX = Math.round(lerp(doorCx + 4, doorCx - 38, spearOut));
    fb.fillRect(tipX, doorCy - 1, defX - tipX, 2, "#C99A64");
    drawPolygon(
      fb,
      [
        [tipX - 8, doorCy],
        [tipX + 2, doorCy - 4],
        [tipX + 2, doorCy + 4],
      ],
      "#E6F4FF",
      DERINKUYU.uiBg,
    );
  }

  // Telemetry spec bar below tunnel
  fb.fillRect(22, 412, 316, 42, DERINKUYU.uiBg);
  fb.strokeRect1px(22, 412, 316, 42, DERINKUYU.hudCyan);
  drawPixelText(fb, "ROLLING STONE DOOR: 500KG", 180, 418, {
    scale: 1,
    tall: true,
    color: DERINKUYU.torchGold,
    outlineColor: DERINKUYU.uiBg,
  });
  drawPixelText(fb, "DIAMETER 1.5M | INTERIOR LOCK ONLY", 180, 434, {
    scale: 1,
    tall: true,
    color: DERINKUYU.hudIce,
    outlineColor: DERINKUYU.uiBg,
  });
}

/**
 * Scene 3 Panel B — 52+ Disguised Vent Circuit Network (Surface Boulders + Rerouting Cyan Airflow).
 */
export function drawVentNetworkMap(fb, t, rerouteP) {
  const surfY = 258;
  // Upper dusk landscape
  fb.fillBayerVerticalGradient([DERINKUYU.skyTop, DERINKUYU.skyMid, DERINKUYU.skyHorizon]);
  // Subterranean dark volcanic blueprint grid below surface
  for (let y = surfY; y < VIRTUAL_H; y++) {
    const row = y * fb.w;
    for (let x = 0; x < fb.w; x++) {
      const grid = x % 18 === 0 || y % 18 === 0;
      fb.u32[row + x] = hexToU32(grid ? "#192630" : "#10161C");
    }
  }
  fb.fillRect(0, surfY - 3, VIRTUAL_W, 5, DERINKUYU.tuffMid);
  fb.fillRect(0, surfY - 3, VIRTUAL_W, 2, DERINKUYU.tuffLight);

  // Surface disguised boulders, sheds & 2 visible holes plugged by enemies
  const ventNodes = [
    { x: 42, blocked: false, cover: "BOULDER" },
    { x: 82, blocked: false, cover: "SHED" },
    { x: 126, blocked: true, cover: "OPEN" },
    { x: 168, blocked: false, cover: "BOULDER" },
    { x: 208, blocked: true, cover: "OPEN" },
    { x: 250, blocked: false, cover: "WELL" },
    { x: 292, blocked: false, cover: "BOULDER" },
    { x: 326, blocked: false, cover: "SHED" },
  ];

  // Subterranean cross-tunnel horizontal manifold bars (4 depth tiers)
  const tiers = [312, 356, 400, 444];
  for (const ty of tiers) {
    fb.fillRect(32, ty, 296, 4, "#1C3542");
    if (rerouteP > 0.15) {
      // Glowing cyan horizontal cross-flow pulses!
      for (let px = 34; px < 324; px += 12) {
        const shift = Math.floor((t * 48 + ty) % 12);
        fb.fillRect(px + shift, ty + 1, 5, 2, DERINKUYU.hudCyan);
      }
    }
  }

  // Draw each surface vent shaft + disguised surface cap + flow state
  for (let i = 0; i < ventNodes.length; i++) {
    const vn = ventNodes[i];
    const shaftH = 190;
    const isBlocked = vn.blocked;
    // Vertical shaft line
    fb.fillRect(vn.x - 2, surfY, 5, shaftH, isBlocked ? "#3B1418" : "#103A4A");
    if (isBlocked) {
      // Red blocked plug + enemy soldier shoveling boulder into hole
      fb.fillCircle(vn.x, surfY - 2, 7, DERINKUYU.threatMid, DERINKUYU.uiBg);
      drawEnemySoldier(fb, vn.x + 14, surfY - 2, t, i + 1, false);
      // Red X marker over plugged vent
      fb.drawLine(vn.x - 6, surfY - 16, vn.x + 6, surfY - 4, DERINKUYU.threatRed);
      fb.drawLine(vn.x + 6, surfY - 16, vn.x - 6, surfY - 4, DERINKUYU.threatRed);
    } else {
      // Disguised boulder / stone shed hiding the vent on surface!
      if (vn.cover === "BOULDER") {
        fb.fillShadedEllipsoid(vn.x, surfY - 5, 11, 7, [DERINKUYU.tuffDark, DERINKUYU.tuffMid, DERINKUYU.tuffLight, DERINKUYU.tuffHi], {
          outlineHex: DERINKUYU.tuffInk,
          specularScale: 0,
        });
      } else {
        drawIsoBox(fb, vn.x, surfY - 10, 10, 4, 8, "#9C7762", "#755646", "#4D372C", DERINKUYU.tuffInk);
      }
      // Active glowing cyan downward fresh-air pulse stream!
      const activeGlow = rerouteP > 0.05 ? 1 : 0.45;
      fb.drawBayerRadialGlow(vn.x, surfY + 6, 10, DERINKUYU.hudCyan, 0.45 * activeGlow);
      for (let p = 0; p < 6; p++) {
        const py = surfY + 4 + Math.floor(((t * 68 + i * 19 + p * 31) % (shaftH - 8)));
        fb.fillRect(vn.x - 1, py, 3, 6, DERINKUYU.hudCyan);
      }
      // Glowing network node intersections
      for (const ty of tiers) {
        fb.fillCircle(vn.x, ty + 2, 3, DERINKUYU.hudIce, DERINKUYU.hudDeep);
      }
    }
  }

  // Telemetry network readout box
  fb.fillRect(22, 458, 316, 32, DERINKUYU.uiBg);
  fb.strokeRect1px(22, 458, 316, 32, DERINKUYU.hudCyan);
  drawPixelText(fb, "52+ DISGUISED SHAFTS | AIRFLOW: 100%", 180, 469, {
    scale: 1,
    tall: true,
    color: DERINKUYU.okGreen,
    outlineColor: DERINKUYU.uiBg,
  });
}

/**
 * Scene 3 Hero Payoff — The 55m Central Thermal Chimney & Sealed Deep Groundwater Aquifer (-200 FT).
 */
export function drawAquiferPayoff(fb, t, revealP, opts = {}) {
  const { surfaceAttemptP = 0 } = opts;
  const surfY = 240;

  // Twilight sky band at top of viewport
  for (let y = 0; y < surfY; y++) {
    const row = y * fb.w;
    const v = clamp01(y / surfY);
    const skyRamp = [DERINKUYU.skyTop, DERINKUYU.skyMid, DERINKUYU.skyHorizon].map((c) => hexToU32(c));
    for (let x = 0; x < fb.w; x++) fb.u32[row + x] = bayerRampU32(skyRamp, v, x, y);
  }
  // Deep volcanic tuff bedrock down to Level 18
  for (let y = surfY; y < VIRTUAL_H; y++) {
    const strata = Math.sin(y * 0.06) * 0.14;
    const depth = clamp01((y - surfY) / 420) * 0.4;
    const val = clamp01(0.68 + strata - depth);
    const row = y * fb.w;
    for (let x = 0; x < fb.w; x++) {
      fb.u32[row + x] = bayerRampU32(TUFF_RAMP_U32, val, x, y);
    }
  }
  fb.fillRect(0, surfY - 3, VIRTUAL_W, 5, DERINKUYU.tuffLight);

  // Surface enemies at top left/right trying to drop red contaminant into central chimney
  drawEnemySoldier(fb, 134, surfY - 2, t, 1, false);
  drawEnemySoldier(fb, 224, surfY - 2, t, 2, false);

  // 55m Central Thermal Chimney (x = 160..200, y = surfY..406)
  fb.fillRect(158, surfY, 44, 168, DERINKUYU.tuffInk);
  fb.fillRect(162, surfY, 36, 164, "#0D1A24");

  // Helical cyan thermal convection arrows rising inside the 55m chimney
  for (let i = 0; i < 12; i++) {
    const u = ((t * 0.45 + i / 12) % 1);
    const ay = Math.round(lerp(398, surfY + 14, u));
    const ax = Math.round(180 + Math.sin(u * Math.PI * 4 + i) * 10);
    fb.fillRect(ax - 1, ay, 3, 5, i % 2 === 0 ? DERINKUYU.hudCyan : DERINKUYU.hudIce);
  }

  // Thick Sealed Stone Cap & Segmented Guard Gate at y = 278 blocking surface tampering!
  fb.fillRect(156, 278, 48, 10, DERINKUYU.tuffLight);
  fb.strokeRect1px(156, 278, 48, 10, DERINKUYU.tuffInk);
  fb.drawLine(206, 283, 228, 283, DERINKUYU.threatRed);
  fb.fillRect(228, 275, 86, 16, DERINKUYU.uiBg);
  fb.strokeRect1px(228, 275, 86, 16, DERINKUYU.threatRed);
  drawPixelText(fb, "SEALED CAP", 271, 279, {
    scale: 1,
    tall: true,
    color: DERINKUYU.threatPink,
    outlineColor: DERINKUYU.uiBg,
  });

  // Animated red surface particles bouncing harmlessly off the sealed cap
  if (surfaceAttemptP > 0) {
    for (let k = 0; k < 5; k++) {
      const cyc = ((t * 1.6 + k * 0.2) % 1);
      const py = cyc < 0.6 ? lerp(surfY + 4, 274, cyc / 0.6) : lerp(274, 258, (cyc - 0.6) / 0.4);
      const px = 172 + k * 4 + (cyc > 0.6 ? (k - 2) * 8 * (cyc - 0.6) : 0);
      fb.fillCircle(px, py, 2, DERINKUYU.threatRed);
    }
  }

  // Side interior chambers tapping into the ISOLATED DEEP GROUNDWATER AQUIFER!
  const chamberY = 346;
  drawRoundRect(fb, 34, chamberY, 108, 44, 5, DERINKUYU.chamberDark, DERINKUYU.tuffInk);
  drawTorch(fb, 56, chamberY + 16, t, 77, 18);
  drawPixelVillager(fb, 94, chamberY + 40, t, 8, false);
  // Interior-only sealed well shaft (x = 104..122, NEVER opens to surface!)
  fb.fillRect(104, chamberY + 38, 18, 66, DERINKUYU.tuffInk);
  fb.fillRect(107, chamberY + 38, 12, 66, "#0B1E29");
  // Rope & bucket pulling fresh blue water inside the cavern
  const bucketY = Math.round(lerp(chamberY + 86, chamberY + 46, (Math.sin(t * 2.4) * 0.5 + 0.5)));
  fb.fillRect(112, chamberY + 34, 2, bucketY - (chamberY + 34), "#C9A26B");
  fb.fillRect(109, bucketY, 8, 6, "#8A5E36");
  fb.fillRect(110, bucketY, 6, 2, DERINKUYU.hudCyan);

  // Sparkling Deep Groundwater Aquifer (-200 FT, y = 410..486)
  const aqY = 410;
  const aqH = Math.round(74 * clamp01(0.35 + revealP * 0.65));
  fb.drawBayerRadialGlow(180, aqY + 36, 130 * revealP, DERINKUYU.hudCyan, 0.45);
  for (let y = aqY; y < aqY + aqH; y++) {
    const rel = (y - aqY) / 74;
    const row = y * fb.w;
    for (let x = 28; x < 332; x++) {
      const wave = Math.sin(x * 0.12 + t * 4.5) * 0.14 + Math.cos(x * 0.06 - t * 3 + y * 0.15) * 0.08;
      const val = clamp01(1.0 - rel * 0.62 + wave);
      fb.u32[row + x] = bayerRampU32(WATER_RAMP_U32, val, x, y);
    }
  }
  fb.strokeRect1px(28, aqY, 304, aqH, DERINKUYU.hudCyan);

  // Crisp high-contrast forensic label plate on aquifer (>= 12:1 contrast over bright water!)
  fb.fillRect(72, aqY + 18, 216, 36, DERINKUYU.uiBg);
  fb.strokeRect1px(72, aqY + 18, 216, 36, DERINKUYU.hudCyan);
  drawPixelText(fb, "SEALED AQUIFER (-200 FT)", 180, aqY + 23, {
    scale: 1,
    tall: true,
    color: "#FFFFFF",
    outlineColor: DERINKUYU.uiBg,
  });
  drawPixelText(fb, "NO OPENING TO SURFACE", 180, aqY + 38, {
    scale: 1,
    tall: true,
    color: DERINKUYU.torchGold,
    outlineColor: DERINKUYU.uiBg,
  });

  // Crisp 55M SHAFT badge on right
  fb.fillRect(228, 326, 78, 16, DERINKUYU.uiBg);
  fb.strokeRect1px(228, 326, 78, 16, DERINKUYU.hudCyan);
  drawPixelText(fb, "55M SHAFT", 267, 330, {
    scale: 1,
    tall: true,
    color: DERINKUYU.hudIce,
    outlineColor: DERINKUYU.uiBg,
  });
  drawArrow(fb, 226, 334, 204, 334, 3, DERINKUYU.hudCyan, DERINKUYU.uiBg);
}
