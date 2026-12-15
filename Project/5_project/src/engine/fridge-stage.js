/**
 * Episode-Specific 8-Bit / 16-Bit Pixel Art Stage — "Catching the Fridge Light"
 *
 * Clean, uncluttered 1-focal-subject visual storytelling:
 *  - Cozy midnight kitchen room + volumetric Bayer golden light spill on checkered floor
 *  - ONE giant retro cream-mint 16-bit fridge with silky 60fps 3D-perspective swinging door
 *  - Clean macro cutaway of the spring-loaded normally-closed door switch + live bulb circuit
 *  - Smooth animated pixel fingertip pressing the secret button wide open
 */

import {
  PixelBuffer,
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

const FRIDGE_BODY_RAMP = ["#6C8E89", "#98BEB6", "#C7E3DA", "#EBF7F2"];
const FRIDGE_DARK_RAMP = ["#1D294D", "#2B3B69", "#3B4F85", "#5269A3"];
const GLOW_FLOOR_COLOR = [255, 224, 128];

export function drawCaptionPill(fb, cx, cy, text, opts = {}) {
  const {
    scale = 2,
    color = "#FFFFFF",
    bgHex = "#0B112B",
    borderHex = null,
    outlineHex = "#060814",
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

export function drawImpactBurst(fb, cx, cy, tGlobal, hitTime, dur = 0.036, colorHex = "#FFF7CC") {
  const dt = tGlobal - hitTime;
  if (dt < 0 || dt > dur) return;
  const strength = Math.pow(1 - dt / dur, 1.2) * 0.78;
  const u32 = hexToU32(colorHex);
  const radius = 190;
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

export function drawTopDownCutawayWipe(fb, nextFb, progress, startY = 186, borderHex = "#68D2FF") {
  const p = clamp01(progress);
  if (p <= 0.005) return;
  const cutY = Math.round(lerp(startY, fb.h, p));
  const borderU = hexToU32(borderHex);
  const whiteU = hexToU32("#FFFFFF");
  const darkU = hexToU32("#080B1C");
  for (let y = startY; y < cutY; y++) {
    const off = y * fb.w;
    fb.u32.set(nextFb.u32.subarray(off, off + fb.w), off);
  }
  if (p < 0.995 && cutY < fb.h - 6) {
    fb.fillRect(0, cutY - 6, fb.w, 2, borderU);
    fb.fillRect(0, cutY - 4, fb.w, 2, whiteU);
    fb.fillRect(0, cutY - 2, fb.w, 2, borderU);
    fb.fillRect(0, cutY, fb.w, 2, darkU);
  }
}

/**
 * Cozy Midnight Kitchen Room Backdrop + Dynamic Volumetric Bayer Golden Light Spill on Floor!
 */
export function drawMidnightKitchen(fb, bgImg, cam, tGlobal, dur, pal, opts = {}) {
  const { lightAmt = 1.0, openFrac = 1.0 } = opts; // lightAmt: 0=pitch dark, 1=bright golden
  fb.clear(pal.bgTop);
  const dx = cam.tx(0);
  const dy = cam.ty(0);
  const tw = cam.tr(VIRTUAL_W);
  const th = cam.tr(VIRTUAL_H);

  if (bgImg && bgImg.naturalWidth > 0) {
    fb.blitExternalImage(bgImg, dx, dy, tw, th);
  } else {
    fb.fillBayerVerticalGradient(["#0B102B", "#111942", "#172257", "#0D1330"]);
    const floorY = cam.ty(486);
    for (let y = floorY; y < VIRTUAL_H; y += 22) {
      for (let x = 0; x < VIRTUAL_W; x += 28) {
        const chk = (((x / 28) | 0) + ((y / 22) | 0)) & 1;
        fb.fillRect(x, y, 28, 22, chk ? "#16214A" : "#0D1433");
      }
    }
  }

  // Subtle ambient warm golden glow illuminating wall & checkered floor proportional to openFrac * lightAmt!
  const beamStrength = clamp01(lightAmt) * clamp01(openFrac);
  if (beamStrength > 0.015) {
    // 1. Soft warm wall halo behind open fridge (clamped cleanly below top HUD & fridge ceiling!)
    const haloR = Math.round(64 + 128 * beamStrength);
    fb.drawBayerRadialGlow(cam.tx(176), cam.ty(376), cam.tr(haloR), "#7D622E", 0.44 * beamStrength);

    // 2. Crisp volumetric light trapezoid spilling ONLY from the actual open doorway crack onto the checkered floor!
    // Matches exact door outer edge so zero light ever leaks through the solid left steel cabinet wall!
    const uOpen = clamp(openFrac * 65, 0, 70) / 65;
    const crackRightWorld = Math.min(246, 104 + (334 - 104) * Math.pow(uOpen, 0.85));
    const floorTopY = cam.ty(498);
    const floorBotY = VIRTUAL_H;
    const slitLeftTop = cam.tx(110);
    const slitRightTop = cam.tx(Math.max(118, crackRightWorld));
    const fanLeftBot = cam.tx(lerp(80, 12, clamp01(openFrac)));
    const fanRightBot = cam.tx(lerp(136, 336, Math.pow(clamp01(openFrac), 0.82)));

    for (let y = Math.max(186, floorTopY); y < floorBotY; y++) {
      const fy = clamp01((y - floorTopY) / Math.max(1, floorBotY - floorTopY));
      const xL = Math.max(0, Math.round(lerp(slitLeftTop, fanLeftBot, fy)));
      const xR = Math.min(VIRTUAL_W - 1, Math.round(lerp(slitRightTop, fanRightBot, fy)));
      const falloff = (1 - fy * 0.52) * (0.60 + 0.32 * beamStrength);
      for (let x = xL; x <= xR; x++) {
        const edgeDist = Math.min(x - xL, xR - x);
        const edgeFade = clamp01(edgeDist / 8);
        const a = falloff * edgeFade;
        if (a > bayerThreshold(x, y, false)) {
          fb.blendPixel(x, y, GLOW_FLOOR_COLOR[0], GLOW_FLOOR_COLOR[1], GLOW_FLOOR_COLOR[2], 0.54 * clamp01(lightAmt));
        }
      }
    }
  }

  // Subtle smooth floating midnight dust motes (exact 5-wrap integer scroll across 30s = 1800 frames -> smooth loop!)
  const rng = mulberry32(808);
  const scroll = (tGlobal / Math.max(0.001, dur)) * 1800;
  const moteU = hexToU32(beamStrength > 0.2 ? "#FFF0A8" : "#4A609C");
  for (let i = 0; i < 18; i++) {
    const bx = (rng() * VIRTUAL_W + scroll * (i % 2 === 0 ? 1 : -1) + VIRTUAL_W * 12) % VIRTUAL_W;
    const by = 192 + rng() * 340 + Math.sin((tGlobal / dur) * Math.PI * 2 * 6 + i) * 4;
    fb.fillRect(cam.tx(bx), cam.ty(by), 2, 2, moteU);
  }
}

/**
 * ONE Giant Iconic 16-Bit Retro Refrigerator with Smooth 60 FPS 3D-Perspective Swinging Door,
 * Warm Glowing Stocked Shelves, Exposed Door-Frame Switch, and Peeking Eyes!
 */
export function drawRetroFridge(fb, cam, tGlobal, opts = {}) {
  const {
    openDeg = 65,       // 0 (shut) .. 68 (wide open)
    lightOn = true,
    switchPress = 0,    // 0 (out / ON) .. 1 (pressed in / OFF)
    highlightSwitch = false,
    peekingEyes = false,
    eyeMood = "curious", // "curious" | "disappointed" | "excited"
    eyeY = 350,
  } = opts;

  const out = "#080B1C";
  const fL = 104;
  const fR = 252;
  const fT = 224;
  const fB = 502;
  const fW = fR - fL;
  const fH = fB - fT;
  const openFrac = clamp01(openDeg / 68);

  const sxL = cam.tx(fL);
  const sxR = cam.tx(fR);
  const syT = cam.ty(fT);
  const syB = cam.ty(fB);
  const sW = sxR - sxL;
  const sH = syB - syT;

  // Ground contact shadow under fridge feet
  fb.fillRect(sxL - 4, syB - 2, sW + 8, cam.tr(8), "#070A18");

  // 1. Retro Rounded Outer Cabinet Shell (lit subtly by interior glow or cool midnight tones)
  const shellRamp = (lightOn && openFrac > 0.05 ? FRIDGE_BODY_RAMP : FRIDGE_DARK_RAMP).map((h) => hexToU32(h));
  fb.fillRect(sxL - 2, syT + 2, sW + 4, sH - 2, out);
  fb.fillRect(sxL + 2, syT - 2, sW - 4, sH + 4, out);
  fb.fillRect(sxL, syT, sW, sH, shellRamp[1]);
  // Retro top bevel highlight + left/right casing shading
  fb.fillRect(sxL + 2, syT + 2, sW - 4, cam.tr(8), shellRamp[3]);
  fb.fillRect(sxL + 2, syT + 10, cam.tr(10), sH - 12, shellRamp[2]);
  fb.fillRect(sxR - cam.tr(10), syT + 10, cam.tr(8), sH - 12, shellRamp[0]);
  // Cute stubby retro fridge feet
  fb.fillRect(sxL + cam.tr(12), syB, cam.tr(16), cam.tr(6), "#1E2742");
  fb.fillRect(sxR - cam.tr(28), syB, cam.tr(16), cam.tr(6), "#1E2742");

  // 2. Interior Glowing (or Pitch Dark!) Fridge Cavity + Cozy Stocked Shelves
  const inL = cam.tx(fL + 12);
  const inR = cam.tx(fR - 10);
  const inT = cam.ty(fT + 16);
  const inB = cam.ty(fB - 14);
  const inW = inR - inL;
  const inH = inB - inT;

  fb.fillRect(inL - 1, inT - 1, inW + 2, inH + 2, out);

  if (lightOn) {
    // Radiant warm buttercream interior Bayer gradient!
    const litRamp = ["#FFFBD6", "#FFE88A", "#F2CE74", "#D9A95B"].map((h) => hexToU32(h));
    for (let y = inT; y < inB; y++) {
      const v = clamp01((y - inT) / Math.max(1, inH));
      const row = y * fb.w;
      for (let x = inL; x < inR; x++) {
        fb.u32[row + x] = bayerRampU32(litRamp, v, x, y, false);
      }
    }
  } else {
    // Deep dramatic pitch-dark midnight interior when light clicks OFF!
    const darkRamp = ["#0B1026", "#111838", "#16204A"].map((h) => hexToU32(h));
    for (let y = inT; y < inB; y++) {
      const v = clamp01((y - inT) / Math.max(1, inH));
      const row = y * fb.w;
      for (let x = inL; x < inR; x++) {
        fb.u32[row + x] = bayerRampU32(darkRamp, v, x, y, false);
      }
    }
  }

  // Top Ceiling Fridge Light Bulb Dome (glow strictly clipped INSIDE cavity so zero light bleeds through steel roof!)
  const bulbX = cam.tx(180);
  const bulbY = cam.ty(fT + 26);
  if (lightOn) {
    const glowR = Math.round(cam.tr(54));
    const glowU = hexToU32("#FFFBD6");
    const gx0 = Math.max(inL, bulbX - glowR);
    const gx1 = Math.min(inR - 1, bulbX + glowR);
    const gy0 = Math.max(inT, bulbY - glowR);
    const gy1 = Math.min(inB - 1, bulbY + glowR);
    const r2 = glowR * glowR;
    for (let y = gy0; y <= gy1; y++) {
      const dy = y - (bulbY + 4);
      const dy2 = dy * dy;
      const row = y * fb.w;
      for (let x = gx0; x <= gx1; x++) {
        const dx = x - bulbX;
        const d2 = dx * dx + dy2;
        if (d2 >= r2) continue;
        const fall = Math.pow(1 - Math.sqrt(d2) / glowR, 1.5) * 0.72;
        if (fall > bayerThreshold(x, y, false)) fb.u32[row + x] = glowU;
      }
    }
    fb.fillEllipse(bulbX, bulbY, cam.tr(14), cam.tr(8), "#FFFFFF", "#D99E26");
    fb.fillEllipse(bulbX, bulbY, cam.tr(9), cam.tr(5), "#FFFBD6");
  } else {
    fb.fillEllipse(bulbX, bulbY, cam.tr(14), cam.tr(8), "#2B365E", out);
  }

  // 3 Clean Glass Shelves + Cozy Pixel Groceries (lit warm vs dim midnight blue!)
  const shelfYs = [fT + 96, fT + 174, fT + 236];
  const shelfCol = lightOn ? "#D9F5FF" : "#253463";
  const shelfEdge = lightOn ? "#68B5D9" : "#121B3B";
  for (const syWorld of shelfYs) {
    const sy = cam.ty(syWorld);
    fb.fillRect(inL + 2, sy, inW - 4, cam.tr(4), shelfCol);
    fb.fillRect(inL + 2, sy + cam.tr(4), inW - 4, cam.tr(2), shelfEdge);
  }

  // Shelf 1 items: Gable-top Milk Carton (blue/white) + Butter Dish (gold)
  const milkX = cam.tx(144), milkY = cam.ty(fT + 56);
  fb.fillRect(milkX + cam.tr(3), milkY - cam.tr(6), cam.tr(18), cam.tr(6), lightOn ? "#E8F4FA" : "#253461");
  fb.strokeRect1px(milkX + cam.tr(3), milkY - cam.tr(6), cam.tr(18), cam.tr(6), out);
  fb.fillRect(milkX, milkY, cam.tr(24), cam.tr(40), lightOn ? "#FFFFFF" : "#2E3F73");
  fb.fillRect(milkX, milkY + cam.tr(14), cam.tr(24), cam.tr(14), lightOn ? "#4BA8E6" : "#1C2B57");
  fb.fillRect(milkX + cam.tr(4), milkY + cam.tr(18), cam.tr(16), cam.tr(4), lightOn ? "#CBEAFF" : "#2B3E73");
  fb.strokeRect1px(milkX, milkY, cam.tr(24), cam.tr(40), out);

  const butX = cam.tx(186), butY = cam.ty(fT + 78);
  fb.fillRect(butX, butY, cam.tr(36), cam.tr(18), lightOn ? "#FFE066" : "#29355C");
  fb.fillRect(butX + cam.tr(2), butY + cam.tr(2), cam.tr(32), cam.tr(4), lightOn ? "#FFF7CC" : "#3A497A");
  fb.strokeRect1px(butX, butY, cam.tr(36), cam.tr(18), out);

  // Shelf 2 items: Orange Juice Pitcher + Strawberry Jam Jar + Green Soda Can
  const ojX = cam.tx(134), ojY = cam.ty(fT + 126);
  fb.fillRect(ojX + cam.tr(5), ojY - cam.tr(6), cam.tr(14), cam.tr(6), lightOn ? "#FFF7CC" : "#253461");
  fb.strokeRect1px(ojX + cam.tr(5), ojY - cam.tr(6), cam.tr(14), cam.tr(6), out);
  fb.fillRect(ojX, ojY, cam.tr(26), cam.tr(48), lightOn ? "#FF9436" : "#2D3861");
  fb.fillRect(ojX + cam.tr(4), ojY + cam.tr(4), cam.tr(6), cam.tr(36), lightOn ? "#FFD27D" : "#3A497A");
  fb.strokeRect1px(ojX, ojY, cam.tr(26), cam.tr(48), out);

  const jamX = cam.tx(174), jamY = cam.ty(fT + 144);
  fb.fillRect(jamX, jamY, cam.tr(24), cam.tr(30), lightOn ? "#E8455A" : "#292E54");
  fb.fillRect(jamX + cam.tr(3), jamY + cam.tr(5), cam.tr(4), cam.tr(14), lightOn ? "#FF99A6" : "#3D4473");
  fb.fillRect(jamX - 2, jamY - cam.tr(5), cam.tr(28), cam.tr(6), lightOn ? "#FDD13F" : "#34416E");
  fb.strokeRect1px(jamX, jamY, cam.tr(24), cam.tr(30), out);

  const sodaX = cam.tx(210), sodaY = cam.ty(fT + 148);
  fb.fillRect(sodaX, sodaY, cam.tr(18), cam.tr(26), lightOn ? "#58E074" : "#223654");
  fb.fillRect(sodaX + cam.tr(3), sodaY + cam.tr(3), cam.tr(3), cam.tr(18), lightOn ? "#B5FFD0" : "#324D75");
  fb.strokeRect1px(sodaX, sodaY, cam.tr(18), cam.tr(26), out);

  // Shelf 3 crisper drawer (bottom): Glossy Apples & Lemon with pixel stems & specular highlights
  const crX = cam.tx(126), crY = cam.ty(fT + 206);
  fb.fillCircle(crX + cam.tr(18), crY + cam.tr(16), cam.tr(11), lightOn ? "#FF5266" : "#282D54", out);
  fb.fillRect(crX + cam.tr(17), crY + cam.tr(2), cam.tr(3), cam.tr(4), lightOn ? "#58E074" : "#213654");
  if (lightOn) fb.fillRect(crX + cam.tr(13), crY + cam.tr(10), cam.tr(3), cam.tr(3), "#FFB8C0");
  fb.fillCircle(crX + cam.tr(47), crY + cam.tr(16), cam.tr(11), lightOn ? "#58E074" : "#213654", out);
  fb.fillRect(crX + cam.tr(46), crY + cam.tr(2), cam.tr(3), cam.tr(4), lightOn ? "#FFF099" : "#2E395E");
  if (lightOn) fb.fillRect(crX + cam.tr(42), crY + cam.tr(10), cam.tr(3), cam.tr(3), "#C4FFD0");
  fb.fillCircle(crX + cam.tr(77), crY + cam.tr(16), cam.tr(11), lightOn ? "#FDD13F" : "#2E395E", out);
  if (lightOn) fb.fillRect(crX + cam.tr(72), crY + cam.tr(10), cam.tr(3), cam.tr(3), "#FFFBD6");

  // 3. THE SECRET DOOR-FRAME SWITCH mounted visibly on the front-left cabinet rim at (110, 344)!
  const swCx = cam.tx(fL + 6);
  const swY = cam.ty(344);
  const swDepress = Math.round(cam.tr(5 * (1 - clamp01(switchPress))));
  // Recessed dark rectangular bezel on the left cabinet rim
  fb.fillRect(swCx - cam.tr(6), swY - cam.tr(10), cam.tr(12), cam.tr(20), "#141D3D");
  fb.strokeRect1px(swCx - cam.tr(6), swY - cam.tr(10), cam.tr(12), cam.tr(20), out);
  // Crisp 3D white spring-loaded plunger cap protruding forward/left from rim (flattens flush when pressed!)
  const capX = swCx - cam.tr(3) - swDepress;
  const capW = cam.tr(7) + swDepress;
  fb.fillRect(capX, swY - cam.tr(6), capW, cam.tr(12), "#FFFFFF");
  fb.fillRect(capX, swY + cam.tr(3), capW, cam.tr(3), "#A8C3DE");
  fb.strokeRect1px(capX, swY - cam.tr(6), capW, cam.tr(12), out);

  if (highlightSwitch) {
    const pulseR = Math.round(cam.tr(15 + Math.sin(tGlobal * 8) * 3));
    fb.drawDottedEllipse(swCx, swY, pulseR, pulseR, "#68D2FF", 24, tGlobal * 2);
  }

  // 4. SILKY 60 FPS 3D-PERSPECTIVE SWINGING FRIDGE DOOR (hinged smoothly on right edge fR!)
  // Perceptual curve keeps tiny angles (1°..15°) crystal clear as a glowing razor crack,
  // smoothly swings through edge-on (~39°), and opens wide to x=334 at 65°!
  const uOpen = clamp(openDeg, 0, 70) / 65;
  const doorOuterX = fL + (334 - fL) * Math.pow(uOpen, 0.85);
  const doorProjW = Math.abs(doorOuterX - fR);
  const edgeProximity = Math.exp(-Math.pow((doorOuterX - fR) / 90, 2));
  const perspFlare = 22 * edgeProximity * clamp01(openDeg / 18);

  const dHingeX = cam.tx(fR);
  const dOuterX = cam.tx(doorOuterX);
  const isShowingFront = doorOuterX < fR; // < 39° shows retro mint door exterior; >= 39° shows door interior racks!

  const xMin = Math.min(dHingeX, dOuterX);
  const xMax = Math.max(dHingeX, dOuterX);
  // Gate door brightness identically to cabinet shell so a shut door never flashes bright mint!
  const doorLit = lightOn && openFrac > 0.04;
  const doorColorRamp = (doorLit ? FRIDGE_BODY_RAMP : FRIDGE_DARK_RAMP).map((h) => hexToU32(h));

  for (let x = Math.max(0, xMin); x <= Math.min(VIRTUAL_W - 1, xMax); x++) {
    const u = Math.abs(x - dHingeX) / Math.max(1, Math.abs(dOuterX - dHingeX)); // 0 at hinge, 1 at outer swing edge
    const colTop = Math.round(cam.ty(fT - perspFlare * u));
    const colBot = Math.round(cam.ty(fB + perspFlare * u));
    const colH = Math.max(4, colBot - colTop);

    // Outer top/bottom black outline pixels
    fb.setPixel(x, colTop, hexToU32(out));
    fb.setPixel(x, colBot, hexToU32(out));

    if (isShowingFront) {
      // Sleek retro rounded mint-cream door exterior (darkens realistically as light shuts off!)
      const shadeIdx = u < 0.14 ? 0 : u > 0.86 ? 2 : 1;
      const colFill = doorColorRamp[shadeIdx];
      fb.fillRect(x, colTop + 1, 1, colH - 1, colFill);
      // Warm golden rim light along the left edge when light is still ON!
      if (lightOn && x - xMin <= 3 && openDeg > 0.5) {
        fb.fillRect(x, colTop + 2, 1, colH - 3, "#FFE88A");
      }
    } else {
      // Inner door shelves, recessed liner trim & condiment bottles visible when door is swung wide open!
      const innerFill = lightOn ? "#D9E8E4" : "#1D284D";
      const linerShade = lightOn ? "#BBD6D0" : "#151F40";
      const rackCol = lightOn ? "#8CC0CC" : "#2D3E70";
      const rackHi = lightOn ? "#E8FAFF" : "#405591";
      fb.fillRect(x, colTop + 1, 1, colH - 1, innerFill);
      // Recessed cream inner door frame panel
      if (u > 0.08 && u < 0.92) {
        fb.fillRect(x, colTop + cam.tr(12), 1, colH - cam.tr(24), linerShade);
      }
      // 2 cute horizontal inner door racks with condiments & crisp top glass rail!
      const r1 = colTop + Math.round(colH * 0.34);
      const r2 = colTop + Math.round(colH * 0.68);
      if (u > 0.12 && u < 0.88) {
        // Ketchup & mustard bottles tucked on upper door rack
        if (u > 0.20 && u < 0.40) {
          fb.fillRect(x, r1 - cam.tr(22), 1, cam.tr(22), lightOn ? "#E8455A" : "#282E54");
        } else if (u > 0.50 && u < 0.68) {
          fb.fillRect(x, r1 - cam.tr(18), 1, cam.tr(18), lightOn ? "#FDD13F" : "#2E395E");
        }
        // Tall blue milk jug / water bottle on lower door rack
        if (u > 0.24 && u < 0.50) {
          fb.fillRect(x, r2 - cam.tr(28), 1, cam.tr(28), lightOn ? "#68B5E8" : "#23355E");
        }
        fb.fillRect(x, r1, 1, cam.tr(14), rackCol);
        fb.fillRect(x, r1, 1, cam.tr(3), rackHi);
        fb.fillRect(x, r2, 1, cam.tr(14), rackCol);
        fb.fillRect(x, r2, 1, cam.tr(3), rackHi);
      }
    }
  }

  // Crisp 3D outer door thickness strip + gray rubber magnetic gasket (gives silky solidity through edge-on 39°!)
  const outerTop = Math.round(cam.ty(fT - perspFlare));
  const outerBot = Math.round(cam.ty(fB + perspFlare));
  const outerH = Math.max(6, outerBot - outerTop);
  const thickW = Math.max(3, Math.round(cam.tr(4 + 4 * edgeProximity)));
  const edgeLeft = isShowingFront ? dOuterX - thickW : dOuterX;
  if (openDeg > 0.4) {
    fb.fillRect(edgeLeft, outerTop, thickW, outerH, doorLit ? "#C7E3DA" : "#3B4F85");
    // Magnetic rubber seal strip on inner face of door edge
    fb.fillRect(isShowingFront ? edgeLeft : edgeLeft + thickW - 2, outerTop + 2, 2, outerH - 4, "#4A5975");
    fb.strokeRect1px(edgeLeft, outerTop, thickW, outerH, out);
  }
  fb.fillRect(dOuterX - 1, outerTop, 2, outerH, out);
  fb.fillRect(dHingeX - 1, syT, 2, sH, out);

  if (isShowingFront && doorProjW > 24) {
    // Sleek vertical retro chrome door handle near outer left edge
    const hX = Math.round(lerp(dHingeX, dOuterX, 0.84));
    const hY = Math.round(lerp(outerTop, outerBot, 0.36));
    const hH = Math.round((outerBot - outerTop) * 0.24);
    fb.fillRect(hX - 3, hY - 1, 8, hH + 2, out);
    fb.fillRect(hX - 2, hY, 6, hH, doorLit ? "#E8F4FA" : "#5E73A3");
    fb.fillRect(hX - 1, hY + 2, 2, hH - 4, "#FFFFFF");

    // Retro horizontal chrome freezer divider trim + vintage chrome emblem bar
    if (doorProjW > 56) {
      const midX = Math.round(lerp(dHingeX, dOuterX, 0.48));
      const badgeW = Math.round(doorProjW * 0.34);
      const badgeY = Math.round(lerp(outerTop, outerBot, 0.14));
      fb.fillRect(midX - Math.floor(badgeW / 2) - 1, badgeY - 1, badgeW + 2, 8, out);
      fb.fillRect(midX - Math.floor(badgeW / 2), badgeY, badgeW, 6, doorLit ? "#EBF7F2" : "#4A6094");
      fb.fillRect(midX - Math.floor(badgeW / 2), badgeY, badgeW, 2, doorLit ? "#FFFFFF" : "#6F88BF");
      // Subtle lower door panel crease
      const creaseY = Math.round(lerp(outerTop, outerBot, 0.72));
      const creaseX0 = Math.min(dHingeX, dOuterX) + 8;
      const creaseW = Math.max(4, Math.abs(dHingeX - dOuterX) - 16);
      fb.fillRect(creaseX0, creaseY, creaseW, 2, doorLit ? "#6C8E89" : "#1D294D");
    }
  }

  // 5. Adorable Glowing Peeking Pixel Eyes watching the narrowing crack from the left!
  if (peekingEyes) {
    const ex = cam.tx(64);
    const ey = cam.ty(eyeY + Math.sin(tGlobal * 3.5) * 2);
    const blink = ((tGlobal % 3.2) > 3.08);
    if (eyeMood === "disappointed") {
      // Cute disappointed "-_-" closed flat eyelids with soft dark rim
      fb.fillRect(ex - 16, ey, 11, 4, "#9ED5FF");
      fb.fillRect(ex + 4, ey, 11, 4, "#9ED5FF");
      fb.strokeRect1px(ex - 17, ey - 1, 13, 6, out);
      fb.strokeRect1px(ex + 3, ey - 1, 13, 6, out);
    } else if (eyeMood === "excited") {
      // Bold, unmistakable sparkling golden "^ ^" happy victory eyes with crisp 2-vpx strokes & pixel sparkles!
      for (const ox of [-11, 11]) {
        for (const dy of [0, 1, 2]) {
          fb.drawLine(ex + ox - 7, ey + 4 + dy, ex + ox, ey - 5 + dy, dy === 1 ? "#FFFBD6" : "#FDD13F", dy === 0 ? out : null);
          fb.drawLine(ex + ox, ey - 5 + dy, ex + ox + 7, ey + 4 + dy, dy === 1 ? "#FFFBD6" : "#FDD13F", dy === 0 ? out : null);
        }
      }
      // Cute twinkling victory sparkle star beside happy eyes
      const spOn = Math.floor(tGlobal * 6) % 2 === 0;
      const spX = ex + 24, spY = ey - 10;
      fb.fillRect(spX - (spOn ? 4 : 2), spY, spOn ? 9 : 5, 2, "#FFFBD6");
      fb.fillRect(spX, spY - (spOn ? 4 : 2), 2, spOn ? 9 : 5, "#FFFBD6");
    } else {
      // Intense wide curious eyes peering right at the glowing door crack with subtle inquisitive brows!
      for (const ox of [-10, 10]) {
        fb.fillRect(ex + ox - 5, ey - 11, 10, 2, "#9ED5FF");
        if (blink) {
          fb.fillRect(ex + ox - 5, ey, 10, 2, "#FFFFFF");
        } else {
          fb.fillEllipse(ex + ox, ey, 6, 7, "#FFFFFF", out);
          fb.fillCircle(ex + ox + 2, ey, 3, "#080B1C");
          fb.setPixel(ex + ox + 1, ey - 2, hexToU32(lightOn ? "#FFF099" : "#9ED5FF"));
        }
      }
    }
  }
}

/**
 * Clean Uncluttered Macro Cutaway of the Spring-Loaded Fridge Door Switch + Live Bulb Circuit!
 * Positioned cleanly inside Shorts/Reels/TikTok safe zones (right edge <= 84%, bottom pill <= 72%).
 */
export function drawSwitchCutawayFrame(fb, tGlobal, dur, pal, opts = {}) {
  const { pressFrac = 0, showLabels = true, postBreakZoom = 0 } = opts; // pressFrac: 0..1 (breaks circuit at >= 0.95!)
  const circuitOn = pressFrac < 0.95;
  const out = "#080B1C";

  // Rich midnight blueprint cavity backdrop with subtle scrolling dot matrix
  fb.fillBayerVerticalGradient(["#0B102B", "#121B45", "#182459", "#0D1330"]);
  const gridShift = Math.round((tGlobal * 8) % 24);
  const gridU = hexToU32("#1F2E6B");
  for (let x = 20; x < VIRTUAL_W; x += 24) {
    for (let y = 188 + (gridShift % 24); y < 580; y += 24) fb.fillRect(x, y, 2, 2, gridU);
  }

  // Smooth drifting background specks
  const rng = mulberry32(616);
  const scroll = (tGlobal / Math.max(0.001, dur)) * 1800;
  for (let i = 0; i < 24; i++) {
    const px = Math.round((rng() * VIRTUAL_W + scroll * (i % 2 === 0 ? 1 : -1) + VIRTUAL_W * 12) % VIRTUAL_W);
    const py = Math.round(192 + rng() * 350 + Math.sin(tGlobal * 3 + i) * 5);
    fb.fillRect(px, py, 2, 2, hexToU32(circuitOn ? "#8CD8F0" : "#4E68B0"));
  }

  // Subtle vertical stage lift when post-break emphasis pulses
  const cy = 338 - Math.round(postBreakZoom * 4);

  // 1. Left: Incoming Retro Fridge Door Edge + Gray Rubber Seal sliding smoothly rightward to push plunger!
  const doorRightX = Math.round(lerp(56, 120, clamp01(pressFrac)));
  fb.fillRect(0, 232, doorRightX - 10, 178, "#98BEB6");
  fb.fillRect(0, 232, doorRightX - 10, 8, "#EBF7F2");
  fb.fillRect(doorRightX - 12, 232, 12, 178, "#4A5975"); // magnetic rubber gasket
  fb.strokeRect1px(0, 232, doorRightX, 178, out);

  // 2. Center: Macro Door-Frame Switch Housing (x=122..220, y=268..410) with corner mounting rivets
  const hL = 122, hR = 220, hT = 268, hB = 410;
  fb.fillRect(hL - 2, hT - 2, hR - hL + 4, hB - hT + 4, out);
  fb.fillRect(hL, hT, hR - hL, hB - hT, "#22305E");
  fb.fillRect(hL + 6, hT + 6, hR - hL - 12, hB - hT - 12, "#101738");
  fb.strokeRect1px(hL + 6, hT + 6, hR - hL - 12, hB - hT - 12, "#4B64A3");
  for (const [rx, ry] of [[hL + 2, hT + 2], [hR - 5, hT + 2], [hL + 2, hB - 5], [hR - 5, hB - 5]]) {
    fb.fillRect(rx, ry, 3, 3, "#6882BA");
  }

  // White Push-Button Plunger rod physically contacted & compressed by rubber gasket!
  const plungerTipX = Math.max(doorRightX, 82);
  const plungerBackX = plungerTipX + 62;
  // Mechanical insulated actuator cam extending down from plunger to physically push the lower brass contact arm open!
  const camX = plungerBackX - 16;
  const camBotY = cy + 34 + (circuitOn ? 0 : 12);
  fb.fillRect(camX, cy + 14, 12, camBotY - (cy + 14), "#9AB2CC");
  fb.fillRect(camX + 2, cy + 14, 4, camBotY - (cy + 16), "#DCEBFA");
  fb.strokeRect1px(camX, cy + 14, 12, camBotY - (cy + 14), out);

  fb.fillRect(plungerTipX, cy - 15, plungerBackX - plungerTipX, 30, "#EBF7F2");
  fb.fillRect(plungerTipX + 2, cy - 13, plungerBackX - plungerTipX - 4, 7, "#FFFFFF");
  fb.strokeRect1px(plungerTipX, cy - 15, plungerBackX - plungerTipX, 30, out);

  // Smoothly Compressing Zig-Zag Coil Spring inside housing!
  const springStart = plungerBackX;
  const springEnd = hR - 11;
  const coils = 5;
  for (let c = 0; c < coils; c++) {
    const x0 = Math.round(lerp(springStart, springEnd, c / coils));
    const xMid = Math.round(lerp(springStart, springEnd, (c + 0.5) / coils));
    const x1 = Math.round(lerp(springStart, springEnd, (c + 1) / coils));
    fb.drawLine(x0, cy, xMid, cy - 11, "#9ED5FF", out);
    fb.drawLine(xMid, cy - 11, x1, cy + 11, "#9ED5FF", out);
  }

  // Internal Normally-Closed Brass Contacts (CLOSED glowing gold -> SNAPS OPEN when actuator cam hits 95%!)
  const contY = cy + 34;
  const breakGap = circuitOn ? 0 : 18;
  // Fixed upper brass bar
  fb.fillRect(hL + 12, contY, 46, 7, circuitOn ? "#FDD13F" : "#7A6A4B");
  fb.strokeRect1px(hL + 12, contY, 46, 7, out);
  // Movable lower brass contact arm (physically pushed down & apart by the plunger cam at 95%!)
  fb.fillRect(hL + 46, contY + 4 + breakGap, 44, 7, circuitOn ? "#FDD13F" : "#7A6A4B");
  fb.strokeRect1px(hL + 46, contY + 4 + breakGap, 44, 7, out);

  // Electric spark flash right at the break moment + vivid animated open-circuit highlight ring!
  if (!circuitOn) {
    if (pressFrac < 0.995) {
      fb.drawBayerRadialGlow(hL + 52, contY + 10, 26, "#68D2FF", 0.78);
    }
    const gapR = Math.round(16 + Math.sin(tGlobal * 11) * 4);
    fb.drawBayerRadialGlow(hL + 52, contY + 12, gapR + 10, "#249E5B", 0.30 + 0.16 * Math.sin(tGlobal * 10));
    fb.drawDottedEllipse(hL + 52, contY + 12, gapR, Math.round(gapR * 0.72), "#58F07A", 20, tGlobal * 4.0);
  }

  // 3. Right: Clean Live Copper Wire -> ONE Giant Retro Fridge Light Bulb (shifted left to clear Shorts right icons!)
  const bulbCx = 274;
  const bulbCy = cy - 4;
  const wireCol = circuitOn ? "#FDD13F" : "#3A497A";
  const wireY = contY + 5;
  const bendTopY = bulbCy + 34;
  fb.fillRect(hR, wireY, bulbCx - hR + 3, 5, wireCol);
  fb.fillRect(bulbCx - 2, bendTopY, 5, wireY - bendTopY + 5, wireCol);
  fb.strokeRect1px(hR, wireY, bulbCx - hR + 3, 5, out);

  // Marching golden electric current sparks continuously along horizontal AND vertical wire into bulb!
  if (circuitOn) {
    const horizLen = bulbCx - (hR + 4);
    const vertLen = Math.max(8, wireY - bendTopY);
    const totalLen = horizLen + vertLen;
    for (let s = 0; s < 5; s++) {
      const dist = (((tGlobal * 2.1 + s * 0.2) % 1 + 1) % 1) * totalLen;
      if (dist <= horizLen) {
        const sx = Math.round(hR + 4 + dist);
        fb.fillRect(sx - 2, wireY - 1, 5, 7, "#FFFFFF");
      } else {
        const sy = Math.round(wireY - (dist - horizLen));
        fb.fillRect(bulbCx - 3, sy - 2, 7, 5, "#FFFFFF");
      }
    }
  }

  // Giant Retro Light Bulb (r=28 -> right edge 302 = 83.9%, cleanly clearing Shorts/Reels right icons!)
  if (circuitOn) {
    const glowPulse = 0.68 + 0.18 * Math.sin(tGlobal * 9);
    fb.drawBayerRadialGlow(bulbCx, bulbCy, 62, "#FFE066", glowPulse);
    fb.fillCircle(bulbCx, bulbCy, 28, "#FFE866", out);
    fb.fillCircle(bulbCx - 4, bulbCy - 4, 19, "#FFFBD6");
    fb.fillCircle(bulbCx - 8, bulbCy - 9, 7, "#FFFFFF");
    // Glowing filament
    fb.drawLine(bulbCx - 6, bulbCy + 7, bulbCx, bulbCy - 5, "#F07A26");
    fb.drawLine(bulbCx, bulbCy - 5, bulbCx + 6, bulbCy + 7, "#F07A26");
  } else {
    fb.fillCircle(bulbCx, bulbCy, 28, "#243059", out);
    fb.fillCircle(bulbCx - 7, bulbCy - 9, 7, "#3D4F85");
    fb.drawLine(bulbCx - 6, bulbCy + 7, bulbCx, bulbCy - 5, "#141B38");
    fb.drawLine(bulbCx, bulbCy - 5, bulbCx + 6, bulbCy + 7, "#141B38");
    // Rising cooling-filament pixel wisps drifting smoothly up from the freshly shut-off bulb!
    for (let w = 0; w < 3; w++) {
      const phase = ((tGlobal * 1.15 + w * 0.33) % 1 + 1) % 1;
      const wx = Math.round(bulbCx - 12 + w * 12 + Math.sin(tGlobal * 7 + w * 2) * 5);
      const wy = Math.round(bulbCy - 30 - phase * 34);
      const wr = phase < 0.7 ? 5 : 3;
      if (wy > 258) {
        fb.fillCircle(wx, wy, wr, phase < 0.5 ? "#6E8AC7" : "#445B96");
      }
    }
  }
  // Bulb screw base
  fb.fillRect(bulbCx - 13, bulbCy + 23, 26, 15, "#7B8CA8");
  fb.strokeRect1px(bulbCx - 13, bulbCy + 23, 26, 15, out);
  fb.fillRect(bulbCx - 11, bulbCy + 28, 22, 2, "#465570");
  fb.fillRect(bulbCx - 11, bulbCy + 33, 22, 2, "#465570");

  // 4. Crisp Phone-Legible scale=2 Labels & Closure Meter (100% clear of Shorts right & bottom safe zones!)
  if (showLabels) {
    drawCaptionPill(fb, 174, 182, "SCHEMATIC", {
      scale: 2,
      color: "#C4D6F5",
      bgHex: "#0B112B",
      borderHex: "#3D528F",
    });
    drawCaptionPill(fb, Math.max(46, Math.min(78, doorRightX - 22)), 208, "DOOR", {
      scale: 2,
      color: "#C7E3DA",
      bgHex: "#101E33",
      borderHex: "#6C8E89",
    });
    drawCaptionPill(fb, 171, 240, "SWITCH", {
      scale: 2,
      color: "#9ED5FF",
      bgHex: "#101E33",
      borderHex: "#68D2FF",
    });
    drawCaptionPill(fb, bulbCx, 240, circuitOn ? "ON" : "OFF!", {
      scale: 2,
      color: circuitOn ? "#FFF099" : "#FF8A98",
      bgHex: circuitOn ? "#36280B" : "#3B0E18",
      borderHex: circuitOn ? "#FDD13F" : "#FF7885",
    });

    // Clean door-closure % readout bar lifted to y=426 (pill y=456 <= 71.2% height — Shorts caption safe!)
    const pct = Math.min(95, Math.round(clamp01(pressFrac) * 96));
    const barW = 236;
    const barX = 56;
    const barY = 426;
    fb.fillRect(barX - 2, barY - 2, barW + 4, 18, out);
    fb.fillRect(barX, barY, barW, 14, "#152047");
    const fillW = Math.round(barW * clamp01(pressFrac));
    if (fillW > 2) {
      fb.fillRect(barX, barY, fillW, 14, circuitOn ? "#FDD13F" : "#FF6B7D");
      fb.fillRect(barX, barY, fillW, 3, "#FFFFFF");
    }
    // 95% break tick mark
    const markX = barX + Math.round(barW * 0.95);
    fb.fillRect(markX, barY - 4, 3, 22, "#58F07A");

    drawCaptionPill(fb, 174, 456, circuitOn ? `CLOSED: ${pct}%` : "CLICK! 95%", {
      scale: 2,
      color: circuitOn ? "#FFFFFF" : "#80F590",
      bgHex: "#0B112B",
      borderHex: circuitOn ? "#68D2FF" : "#58F07A",
    });
  }
}

/**
 * Clean 16-Bit Pixel Pointing Hand / Fingertip in the foreground pressing the front-left rim switch!
 * Responds dynamically to `lightOn` so darkness immersion holds cleanly when the fridge snaps pitch dark!
 */
export function drawPixelFinger(fb, tipX, tipY, opts = {}) {
  const { pressing = false, lightOn = true } = opts;
  const out = "#080B1C";
  const tx = Math.round(tipX);
  const ty = Math.round(tipY);
  if (tx < -4) return;

  // Dynamic lit vs midnight-dark palette so the foreground hand matches the room lighting!
  const skinMid = lightOn ? "#F2B68C" : "#6A688F";
  const skinHi = lightOn ? "#FFE0C4" : "#8B8AB5";
  const skinPalm = lightOn ? "#E3A378" : "#5B5A80";
  const skinShade = lightOn ? "#C7835C" : "#434263";
  const nailFill = lightOn ? "#FFF2E6" : "#9FA3C9";
  const nailEdge = lightOn ? "#B8724F" : "#3E4061";
  const sleeveBase = lightOn ? "#4B86B0" : "#223963";
  const sleeveStripe = lightOn ? "#82BEE6" : "#3A5A91";
  const sleeveDark = lightOn ? "#336285" : "#162647";
  const cuffWhite = lightOn ? "#E8F4FA" : "#7B93BA";

  // Soft foreground drop-shadow so hand clearly hovers in front of the fridge rim
  fb.fillRect(tx - 44, ty - 4, 46, 19, "#050712");
  fb.fillRect(tx - 74, ty - 6, 36, 40, "#050712");

  // Palm & smoothly tucked thumb base (connected seamlessly to index finger)
  fb.fillRect(tx - 78, ty - 12, 36, 40, skinPalm);
  fb.fillRect(tx - 76, ty - 10, 32, 6, skinHi);
  fb.fillRect(tx - 76, ty + 20, 32, 6, skinShade);
  fb.strokeRect1px(tx - 78, ty - 12, 36, 40, out);

  // Curled thumb resting naturally on top of palm
  fb.fillRect(tx - 68, ty - 17, 20, 7, skinMid);
  fb.fillRect(tx - 66, ty - 16, 16, 2, skinHi);
  fb.strokeRect1px(tx - 68, ty - 17, 20, 7, out);

  // 3 snugly tucked curled pixel fingers flush against palm
  for (let k = 0; k < 3; k++) {
    const ky = ty + 8 + k * 7;
    const kw = 18 - k * 2;
    fb.fillRect(tx - 54, ky, kw, 7, skinMid);
    fb.fillRect(tx - 54, ky + 4, kw, 3, skinShade);
    fb.strokeRect1px(tx - 54, ky, kw, 7, out);
  }

  // Chunky tapered 16-bit pointing index finger reaching cleanly to (tx, ty)
  fb.fillRect(tx - 48, ty - 9, 48, 18, out);
  fb.fillRect(tx - 46, ty - 7, 45, 14, skinMid);
  fb.fillRect(tx - 46, ty - 7, 43, 4, skinHi);
  fb.fillRect(tx - 46, ty + 3, 43, 4, skinShade);
  fb.fillRect(tx - 26, ty - 6, 2, 4, skinShade);
  fb.fillRect(tx - 12, ty - 5, 9, 6, nailFill);
  fb.strokeRect1px(tx - 12, ty - 5, 9, 6, nailEdge);
  fb.fillRect(tx - 2, ty - 6, 4, 12, skinMid);
  fb.fillRect(tx + 1, ty - 5, 2, 10, out);

  // Retro blue-striped cozy pajama sleeve cuff extending cleanly off left edge
  const cuffW = Math.max(0, tx - 72);
  if (cuffW > 0) {
    fb.fillRect(0, ty - 15, cuffW, 46, sleeveBase);
    fb.fillRect(0, ty - 5, cuffW, 7, sleeveStripe);
    fb.fillRect(0, ty + 11, cuffW, 7, sleeveStripe);
    fb.fillRect(0, ty + 23, cuffW, 8, sleeveDark);
    fb.fillRect(Math.max(0, cuffW - 8), ty - 15, Math.min(8, cuffW), 46, cuffWhite);
    fb.strokeRect1px(0, ty - 15, cuffW, 46, out);
  }

  // Crisp comic "CLICK!" radiating action lines right around the pressed button!
  if (pressing) {
    fb.drawLine(tx + 5, ty - 13, tx + 15, ty - 23, "#FFFBD6", out);
    fb.drawLine(tx + 9, ty, tx + 21, ty, "#FDD13F", out);
    fb.drawLine(tx + 5, ty + 13, tx + 15, ty + 23, "#FFFBD6", out);
  }
}
