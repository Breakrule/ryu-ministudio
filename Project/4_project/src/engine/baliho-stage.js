/**
 * Episode-Specific 8-Bit / 16-Bit Pixel Art Stage — "Billboard Evolution" (English Satire)
 *
 * 100% generic fictional cartoon satire (zero real likeness, zero real party symbols/colors).
 * Pure deterministic rendering on 360x640 PixelBuffer, bright-day -> dark-eclipse sky remap,
 * atop-billboard self-lit floodlights, unoccluded streetlamp, flashlight cat, opposite-lane
 * traffic (ojek scooter + angkot van), and exact periodic loop math.
 */

import {
  PixelBuffer,
  VIRTUAL_W,
  VIRTUAL_H,
  bayerRampU32,
  bayerThreshold,
  clamp01,
  easeOutCubic,
  hexToU32,
  lerp,
  mulberry32,
  seg,
} from "./pixel-renderer.js";
import { drawKawaiiFace } from "./kawaii-rig.js";
import { drawPixelText, measurePixelText } from "./pixel-font.js";

const CAT_RAMP = ["#9E4A14", "#D97220", "#FA9E38", "#FFD47A"];
const TREE_RAMP = ["#174F2B", "#2B8544", "#4EC968", "#A6F59C"];
const SKIN_RAMP = ["#B56D4A", "#DE956C", "#F5BE96", "#FFE3C7"];
const SUN_RAMP = ["#D97714", "#F7B526", "#FFE866", "#FFFBD6"];
const DAY_SKY_RAMP = ["#267AB5", "#4BA8D6", "#83CEE8", "#BCEBF8"];
const ECLIPSE_SKY_RAMP = ["#060B17", "#0B1426", "#111F38", "#182A47"];

const _catBuf = new PixelBuffer(96, 96);
const _scooterBuf = new PixelBuffer(64, 48);
const _angkotBuf = new PixelBuffer(84, 52);

export function drawCaptionPill(fb, cx, cy, text, opts = {}) {
  const {
    scale = 2,
    color = "#FFFFFF",
    bgHex = "#0B1626",
    borderHex = null,
    outlineHex = "#060B14",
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
 * Crisp opaque top-to-bottom cyan cutaway scan wipe (6-vpx bright scanner bar leaves zero debris!).
 */
export function drawTopDownCutawayWipe(fb, nextFb, progress, startY = 186, borderHex = "#7CE8F5") {
  const p = clamp01(progress);
  if (p <= 0.005) return;
  const cutY = Math.round(lerp(startY, fb.h, p));
  const borderU = hexToU32(borderHex);
  const whiteU = hexToU32("#FFFFFF");
  const darkU = hexToU32("#08101C");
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
 * 16-Bit Indonesian Tropical Street Backdrop with dramatic DAY -> ECLIPSE sky shift!
 * Remaps only blue sky pixels (preserving crisp terracotta ruko roofs & trotoar) so Daytime is
 * bright sunny tropical blue (zero stars!) and Eclipse plunges into deep starry night!
 */
export function drawStreetBackdrop(fb, bgImg, cam, tGlobal, dur, pal, opts = {}) {
  const { eclipseAmt = 0 } = opts;
  fb.clear(pal.bgTop);
  const dx = cam.tx(0);
  const dy = cam.ty(0);
  const tw = cam.tr(VIRTUAL_W);
  const th = cam.tr(VIRTUAL_H);

  if (bgImg && bgImg.naturalWidth > 0) {
    fb.blitExternalImage(bgImg, dx, dy, tw, th);
  } else {
    fb.fillBayerVerticalGradient(DAY_SKY_RAMP);
  }

  // Color-keyed tropical sky remap: bright sunlit blue in daytime -> dark starry navy in eclipse!
  const dayRamp = DAY_SKY_RAMP.map((h) => hexToU32(h));
  const eclRamp = ECLIPSE_SKY_RAMP.map((h) => hexToU32(h));
  const horizonY = Math.min(VIRTUAL_H, Math.max(200, cam.ty(430)));
  const bytes = fb.bytes;
  const ecl = clamp01(eclipseAmt);

  for (let y = 0; y < horizonY; y++) {
    const skyV = clamp01((y - 110) / Math.max(1, horizonY - 110));
    const row = y * fb.w;
    for (let x = 0; x < fb.w; x++) {
      const off = (row + x) * 4;
      const r = bytes[off];
      const g = bytes[off + 1];
      const b = bytes[off + 2];
      // Identify cool navy sky pixels without touching warm terracotta roofs or beige walls
      if (b > r + 10 && r < 76) {
        if (ecl < 0.02) {
          fb.u32[row + x] = bayerRampU32(dayRamp, skyV, x, y, false);
        } else if (ecl > 0.98) {
          fb.u32[row + x] = bayerRampU32(eclRamp, skyV, x, y, false);
        } else {
          const useEcl = ecl > bayerThreshold(x, y, false);
          fb.u32[row + x] = useEcl
            ? bayerRampU32(eclRamp, skyV, x, y, false)
            : bayerRampU32(dayRamp, skyV, x, y, false);
        }
      }
    }
  }

  // Softly darken buildings & road ONLY during eclipse (massive visual contrast shift!)
  if (ecl > 0.02) {
    const shadeAlpha = ecl * 0.56;
    for (let y = Math.max(186, cam.ty(365)); y < VIRTUAL_H; y++) {
      for (let x = 0; x < VIRTUAL_W; x++) {
        if (shadeAlpha > bayerThreshold(x, y, false)) {
          fb.blendPixel(x, y, 6, 11, 24, 0.72);
        }
      }
    }
  }

  // Twinkling stars ONLY during daytime eclipse (ZERO stars in sunny daytime!)
  if (ecl > 0.45) {
    const rng = mulberry32(414);
    const starU = hexToU32("#FFF7CC");
    for (let i = 0; i < 24; i++) {
      const sx = Math.round(rng() * VIRTUAL_W);
      const sy = Math.round(188 + rng() * 145);
      const twk = Math.sin(tGlobal * 7 + i * 2.1);
      if (twk > -0.15) fb.fillRect(sx, sy, twk > 0.5 ? 2 : 1, twk > 0.5 ? 2 : 1, starU);
    }
  }

  // Big fluffy 16-bit white tropical clouds drifting smoothly (2 exact wraps of 420 vpx across 32s!)
  const cloudScroll = (tGlobal / Math.max(0.001, dur)) * 840;
  const cloudCol = ecl > 0.5 ? "#1B2E45" : "#D6F4FF";
  const cloudHi = ecl > 0.5 ? "#2B4463" : "#FFFFFF";
  const cloudOut = ecl > 0.5 ? "#08101C" : "#3E89B5";
  const clouds = [
    { x: 42, y: 230, w: 62, h: 18 },
    { x: 184, y: 256, w: 54, h: 15 },
    { x: 315, y: 218, w: 58, h: 16 },
  ];
  for (const c of clouds) {
    const cx = ((c.x + cloudScroll) % (VIRTUAL_W + 60)) - 30;
    const sx = cam.tx(cx);
    const sy = cam.ty(c.y);
    fb.fillEllipse(sx, sy, cam.tr(c.w * 0.5), cam.tr(c.h * 0.5), cloudCol, cloudOut);
    fb.fillEllipse(sx - 8, sy - 4, cam.tr(c.w * 0.34), cam.tr(c.h * 0.38), cloudHi);
    fb.fillEllipse(sx + 10, sy - 2, cam.tr(c.w * 0.25), cam.tr(c.h * 0.3), cloudHi);
  }
}

/**
 * Radiant Golden Tropical Sun with rotating rays & cool pixel sunglasses!
 */
export function drawHappySun(fb, cx, cy, tGlobal, opts = {}) {
  const { scale = 1.0, eclipsed = false } = opts;
  const r = Math.round(23 * scale);

  const rayCount = 12;
  const raySpin = (tGlobal / 32.0) * Math.PI * 2 * (eclipsed ? 12 : 6);
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2 + raySpin;
    const r0 = r + 3;
    const r1 = r + (eclipsed ? 22 : 13) + Math.sin(tGlobal * 7 + i) * 3;
    fb.drawLine(
      cx + Math.cos(a) * r0,
      cy + Math.sin(a) * r0,
      cx + Math.cos(a) * r1,
      cy + Math.sin(a) * r1,
      "#FFE866",
      "#08101C",
    );
  }

  fb.drawBayerRadialGlow(cx, cy, r * 2.5, "#FFE066", eclipsed ? 0.45 : 0.62);
  fb.fillCircle(cx, cy, r + 1, "#08101C");
  const ramp = SUN_RAMP.map((h) => hexToU32(h));
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) {
        const d = clamp01(1 - Math.hypot(dx + 4, dy + 4) / (r * 1.3));
        fb.setPixel(x, y, bayerRampU32(ramp, d, x, y));
      }
    }
  }

  if (!eclipsed && scale >= 0.7) {
    fb.fillRect(cx - 10, cy - 4, 8, 5, "#08101C");
    fb.fillRect(cx + 2, cy - 4, 8, 5, "#08101C");
    fb.fillRect(cx - 2, cy - 3, 4, 2, "#08101C");
    fb.setPixel(cx - 8, cy - 3, hexToU32("#9ED5FF"));
    fb.setPixel(cx + 4, cy - 3, hexToU32("#9ED5FF"));
    fb.drawLine(cx - 4, cy + 5, cx + 4, cy + 5, "#08101C");
  }
}

/**
 * Unoccluded Roadside Streetlamp (positioned cleanly on left curb, clicking ON with pulsing glow cone in eclipse!).
 */
export function drawStreetLamp(fb, x, groundY, lit = false, tGlobal = 0) {
  const topY = groundY - 156;
  fb.fillRect(x - 3, topY, 6, 156, "#4A5C70");
  fb.strokeRect1px(x - 3, topY, 6, 156, "#08101C");
  fb.fillRect(x, topY, 26, 4, "#637A91");
  fb.strokeRect1px(x, topY, 26, 4, "#08101C");
  fb.fillRect(x + 19, topY + 3, 13, 6, lit ? "#FFFBD6" : "#6B7C8F");
  fb.strokeRect1px(x + 19, topY + 3, 13, 6, "#08101C");

  if (lit) {
    const flicker = 0.88 + 0.12 * Math.sin(tGlobal * 11);
    fb.drawBayerRadialGlow(x + 25, topY + 7, 34, "#FFE866", 0.72 * flicker);
    const lx = x + 25;
    const ly = topY + 10;
    for (let dy = 0; dy < 146; dy++) {
      const halfW = Math.round(8 + dy * 0.36);
      const alpha = clamp01((1 - dy / 152) * 0.58 * flicker);
      const y = ly + dy;
      if (y >= fb.h) break;
      for (let dx = -halfW; dx <= halfW; dx++) {
        const px = lx + dx;
        if (px < 0 || px >= fb.w) continue;
        const edge = 1 - Math.abs(dx) / Math.max(1, halfW);
        if (alpha * edge > bayerThreshold(px, y, false)) {
          fb.blendPixel(px, y, 255, 236, 140, 0.65);
        }
      }
    }
  }
}

/**
 * Lush Shady Roadside Tree (consistent art across all scenes; zero retconned face; trims cleanly to cute stump!).
 */
export function drawShadeTree(fb, cx, groundY, tGlobal, opts = {}) {
  const { cut = false, shaking = false, cutTime = 22.0 } = opts;
  const out = "#08101C";

  if (cut) {
    const sx = Math.round(cx);
    const sy = Math.round(groundY - 22);
    fb.fillRect(sx - 14, sy, 28, 22, "#6E4326");
    fb.fillRect(sx - 10, sy + 2, 10, 20, "#8C5835");
    fb.strokeRect1px(sx - 14, sy, 28, 22, out);
    fb.fillEllipse(sx, sy, 14, 4, "#E8C796", out);
    fb.fillEllipse(sx, sy, 7, 2, "#C49558");
    fb.fillEllipse(sx + 16, sy + 8, 5, 3, "#58E074", out);

    // Continuous fluttering fallen leaves drifting around the stump!
    const dt = Math.max(0, tGlobal - cutTime);
    for (let i = 0; i < 6; i++) {
      const lp = ((dt * 0.45 + i * 0.17) % 1 + 1) % 1;
      const lx = sx + (i - 2.5) * 18 + Math.sin(tGlobal * 5 + i * 2) * 9;
      const ly = lerp(groundY - 115, groundY - 3, lp);
      fb.fillEllipse(lx, ly, 4, 2.5, "#4EC968", out);
    }
    return;
  }

  fb.fillEllipse(cx - 4, groundY + 4, 48, 8, "#1A3347");
  const sway = Math.sin((tGlobal / 32.0) * Math.PI * 2 * 12) * 1.5 + (shaking ? Math.sin(tGlobal * 42) * 2.2 : 0);

  fb.fillRect(cx - 11, groundY - 76, 22, 76, "#6E4326");
  fb.fillRect(cx - 7, groundY - 76, 8, 76, "#8C5835");
  fb.strokeRect1px(cx - 11, groundY - 76, 22, 76, out);

  const puffs = [
    [-26 + sway, -96, 28, 24],
    [26 + sway, -96, 28, 24],
    [0 + sway, -122, 34, 28],
    [0 + sway, -88, 36, 22],
  ];
  const ramp = TREE_RAMP.map((h) => hexToU32(h));
  for (const [ox, oy, rx, ry] of puffs) {
    const px = Math.round(cx + ox);
    const py = Math.round(groundY + oy);
    fb.fillEllipse(px, py, rx + 1, ry + 1, out);
    for (let y = py - ry; y <= py + ry; y++) {
      const ny = (y - py) / ry;
      for (let x = px - rx; x <= px + rx; x++) {
        const nx = (x - px) / rx;
        if (nx * nx + ny * ny <= 1) {
          const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
          const shade = clamp01(0.25 + 0.6 * nz - 0.3 * nx - 0.35 * ny);
          fb.setPixel(x, y, bayerRampU32(ramp, shade, x, y));
        }
      }
    }
  }
}

/**
 * Beloved Orange Street Cat ("Kucing Oren") — naps in shade, sprints left when crane arrives,
 * and sweeps a tiny glowing pixel flashlight beam during the daytime eclipse!
 */
export function drawKucingOren(fb, cx, groundY, tGlobal, opts = {}) {
  const {
    scale = 1.0,
    mood = "sleepy",
    lookX = -0.4,
    lookY = -0.3,
    sweat = false,
    flashlight = false,
    running = false,
  } = opts;
  const out = "#08101C";
  const bounceY = running ? Math.abs(Math.sin(tGlobal * 24)) * -8 : 0;

  // Grounding contact shadow on concrete trotoar
  fb.fillEllipse(cx, groundY + 2, Math.round(16 * scale), Math.round(4 * scale), "#101B29");

  // Sweeping glowing flashlight beam held by cat during dark eclipse!
  if (flashlight) {
    const sweepAngle = -0.35 + Math.sin(tGlobal * 4.5) * 0.42;
    const fx = Math.round(cx + 15 * scale);
    const fy = Math.round(groundY - 18 * scale);
    // Sweeping golden Bayer beam cone
    for (let dist = 6; dist < 86; dist++) {
      const spread = Math.round(2 + dist * 0.24);
      const bx = fx + Math.cos(sweepAngle) * dist;
      const by = fy + Math.sin(sweepAngle) * dist;
      const alpha = clamp01((1 - dist / 90) * 0.68);
      for (let s = -spread; s <= spread; s++) {
        const px = Math.round(bx - Math.sin(sweepAngle) * s);
        const py = Math.round(by + Math.cos(sweepAngle) * s);
        if (px < 0 || px >= fb.w || py < 186 || py >= fb.h) continue;
        const edge = 1 - Math.abs(s) / Math.max(1, spread);
        if (alpha * edge > bayerThreshold(px, py, false)) {
          fb.blendPixel(px, py, 255, 245, 165, 0.72);
        }
      }
    }
    // Crisp tiny pixel flashlight prop in cat's paw
    fb.fillRect(fx - 4, fy - 3, 10, 6, "#FF5E6C");
    fb.strokeRect1px(fx - 4, fy - 3, 10, 6, out);
    fb.fillRect(fx + 5, fy - 4, 3, 8, "#FFF7CC");
  }

  _catBuf.clearTransparent();
  const bx = 48;
  const by = 60;
  const s = scale;

  const tailWag = Math.sin((tGlobal / 32.0) * Math.PI * 2 * 24) * 4;
  for (let i = 0; i < 12; i++) {
    const a = (i / 11) * 1.8;
    const tx = bx + 13 * s + Math.sin(a) * 12 * s;
    const ty = by + 6 * s - i * 1.4 * s + tailWag * (i / 12);
    _catBuf.fillCircle(tx, ty, 3 * s, i % 3 === 0 ? "#B85414" : "#FA9E38");
  }

  fillBayerOval(_catBuf, bx, by + 4 * s, 14 * s, 13 * s, CAT_RAMP);
  _catBuf.fillEllipse(bx, by + 7 * s, 7 * s, 7 * s, "#FFF2D6");

  for (let row = 0; row < 10 * s; row++) {
    const w = Math.max(1, Math.round((row / (10 * s)) * 8 * s));
    _catBuf.fillRect(Math.round(bx - 11 * s - w / 2), Math.round(by - 25 * s + row), w, 2, "#FA9E38");
    _catBuf.fillRect(Math.round(bx + 11 * s - w / 2), Math.round(by - 25 * s + row), w, 2, "#FA9E38");
  }

  fillBayerOval(_catBuf, bx, by - 11 * s, 14 * s, 11.5 * s, CAT_RAMP);
  _catBuf.fillRect(Math.round(bx - 4 * s), Math.round(by - 21 * s), 2, Math.round(5 * s), "#9E4A14");
  _catBuf.fillRect(Math.round(bx), Math.round(by - 22 * s), 2, Math.round(6 * s), "#9E4A14");
  _catBuf.fillRect(Math.round(bx + 4 * s), Math.round(by - 21 * s), 2, Math.round(5 * s), "#9E4A14");

  fb.blitBuffer(_catBuf, Math.round(cx - bx), Math.round(groundY + bounceY - 17 * s - by), out);

  drawKawaiiFace(fb, cx, groundY + bounceY - 28 * s, {
    t: tGlobal,
    mood,
    lookX,
    lookY,
    eyeGap: 10 * s,
    eyeRadius: 3 * s,
    scale: 0.8 * s,
    sweat,
    outlineHex: out,
    blushHex: "#FF7CA8",
  });

  if (mood === "sleepy") {
    const zp = ((tGlobal / 32.0) * 20) % 1;
    drawPixelText(fb, "Z", cx + 16 + zp * 10, groundY - 46 - zp * 16, {
      scale: 1,
      tall: true,
      color: "#FFFFFF",
      outlineColor: out,
      align: "center",
    });
  }
}

/**
 * Opposite-Lane Indonesian Street Traffic (Green-Jacket Ojek Scooter -> + Classic Blue Angkot Van <-)
 * Exact integer wraps across 32s (f(0)===f(32)) keeping every street beat continuously alive!
 */
export function drawStreetTraffic(fb, tGlobal, dur, groundY, opts = {}) {
  const { eclipsed = false } = opts;
  const out = "#08101C";

  // 1. Classic Blue-Teal Indonesian Angkot Minivan cruising LEFT along far lane (3 exact wraps across 32s!)
  const pVan = ((tGlobal / Math.max(0.001, dur)) * 3 + 0.35) % 1;
  const vx = Math.round(lerp(VIRTUAL_W + 60, -60, pVan));
  const vy = Math.round(groundY + 52 + Math.sin(tGlobal * 18) * 0.6);

  if (eclipsed) {
    for (let dx = 28; dx < 102; dx++) {
      const hh = Math.round((dx - 24) * 0.22);
      for (let dy = -hh; dy <= hh; dy++) {
        if (0.5 * (1 - dx / 108) > bayerThreshold(vx - dx, vy - 2 + dy, false)) {
          fb.blendPixel(vx - dx, vy - 2 + dy, 255, 245, 175, 0.6);
        }
      }
    }
  }

  _angkotBuf.clearTransparent();
  const vbx = 42, vby = 28;
  _angkotBuf.fillRect(vbx - 28, vby - 16, 56, 20, "#2B88A8");
  _angkotBuf.fillRect(vbx - 28, vby - 4, 56, 4, "#FDD13F"); // classic yellow stripe!
  _angkotBuf.fillRect(vbx - 26, vby - 14, 14, 9, "#B5EDFF"); // front windshield
  _angkotBuf.fillRect(vbx - 8, vby - 14, 15, 9, "#82BEE6"); // mid window
  _angkotBuf.fillRect(vbx + 11, vby - 14, 13, 9, "#82BEE6"); // rear window
  _angkotBuf.fillRect(vbx - 28, vby - 2, 4, 4, "#FFF7CC"); // headlight
  _angkotBuf.fillCircle(vbx - 16, vby + 5, 5.5, "#1E2633", out);
  _angkotBuf.fillCircle(vbx + 16, vby + 5, 5.5, "#1E2633", out);
  _angkotBuf.fillCircle(vbx - 16, vby + 5, 2, "#C9D6E3");
  _angkotBuf.fillCircle(vbx + 16, vby + 5, 2, "#C9D6E3");
  fb.blitBuffer(_angkotBuf, vx - vbx, vy - vby, out);

  // 2. Green-Jacket Ojek Scooter cruising RIGHT along near lane (5 exact wraps across 32s!)
  const pScoot = ((tGlobal / Math.max(0.001, dur)) * 5) % 1;
  const x = Math.round(lerp(-40, VIRTUAL_W + 40, pScoot));
  const y = Math.round(groundY + 76 + Math.sin(tGlobal * 24) * 0.8);

  if (eclipsed) {
    for (let dx = 18; dx < 92; dx++) {
      const hh = Math.round((dx - 16) * 0.25);
      for (let dy = -hh; dy <= hh; dy++) {
        if (0.5 * (1 - dx / 96) > bayerThreshold(x + dx, y - 6 + dy, false)) {
          fb.blendPixel(x + dx, y - 6 + dy, 255, 245, 180, 0.6);
        }
      }
    }
  }

  _scooterBuf.clearTransparent();
  const bx = 32, by = 28;
  _scooterBuf.fillCircle(bx - 12, by + 6, 5, "#1E2633", out);
  _scooterBuf.fillCircle(bx + 12, by + 6, 5, "#1E2633", out);
  _scooterBuf.fillCircle(bx - 12, by + 6, 2, "#A3B8CC");
  _scooterBuf.fillCircle(bx + 12, by + 6, 2, "#A3B8CC");
  _scooterBuf.fillRect(bx - 14, by - 2, 24, 7, "#E8564A");
  _scooterBuf.fillRect(bx + 6, by - 12, 6, 15, "#F29452");
  _scooterBuf.fillRect(bx + 10, by - 11, 4, 4, "#FFF7CC");
  _scooterBuf.fillRect(bx - 7, by - 14, 11, 12, "#2E9E5B");
  _scooterBuf.fillCircle(bx - 1, by - 19, 6, "#2E9E5B", out);
  _scooterBuf.fillRect(bx + 1, by - 21, 5, 3, "#9ED5FF");
  fb.blitBuffer(_scooterBuf, x - bx, y - by, out);
}

/**
 * Generic Fictional Campaign Billboard — Quantized Chunky Pixel Style + 3 Distinct Stage Expressions
 * + Prominent Self-Lit Vanity Floodlights mounted cleanly below HUD on MEGA-BILLBOARD!
 */
export function drawCampaignBillboard(fb, cx, groundY, opts = {}) {
  const {
    w = 96,
    h = 92,
    poleH = 44,
    faceFrac = 0.45,
    stage = 1, // 1=neutral, 2=wide grin, 3=cheeky wink/glint, 4=mega smug grin
    t = 0,
    showMagnifier = false,
    mega = false,
    badgeLabel = null,
  } = opts;

  const out = "#08101C";
  const bw = Math.round(w);
  const bh = Math.round(h);
  const bx = Math.round(cx - bw / 2);
  const by = Math.round(groundY - poleH - bh);

  // Support poles / industrial steel truss
  if (mega) {
    fb.fillRect(bx + 24, by + bh, 14, poleH, "#4A5A6B");
    fb.fillRect(bx + bw - 38, by + bh, 14, poleH, "#4A5A6B");
    fb.strokeRect1px(bx + 24, by + bh, 14, poleH, out);
    fb.strokeRect1px(bx + bw - 38, by + bh, 14, poleH, out);
  } else if (bw > 125) {
    fb.fillRect(cx - 10, by + bh, 20, poleH, "#5C6D80");
    fb.strokeRect1px(cx - 10, by + bh, 20, poleH, out);
    for (let ty = by + bh + 4; ty < groundY - 6; ty += 12) {
      fb.drawLine(cx - 9, ty, cx + 9, ty + 10, "#2A3645");
      fb.drawLine(cx + 9, ty, cx - 9, ty + 10, "#2A3645");
    }
  } else {
    fb.fillRect(cx - 5, by + bh, 10, poleH, "#7A5230");
    fb.strokeRect1px(cx - 5, by + bh, 10, poleH, out);
  }

  // Outer frame + cream poster
  fb.fillRect(bx - 3, by - 3, bw + 6, bh + 6, out);
  fb.fillRect(bx - 1, by - 1, bw + 2, bh + 2, mega ? "#FDD13F" : "#C9D6E3");
  fb.fillRect(bx + 1, by + 1, bw - 2, bh - 2, "#FFF7E6");

  // Top neutral navy header strip + gold trim
  const hdrH = Math.max(8, Math.round(bh * 0.09));
  fb.fillRect(bx + 1, by + 1, bw - 2, hdrH, "#2C4C70");
  fb.fillRect(bx + 1, by + hdrH, bw - 2, 2, "#FDD13F");

  // PROMINENT Self-Lit Vanity Floodlights mounted cleanly atop MEGA-BILLBOARD (sweeping bright cones!)
  if (mega) {
    const lampYs = by - 16;
    for (let li = 0; li < 3; li++) {
      const fxOff = [0.22, 0.5, 0.78][li];
      const lx = Math.round(bx + bw * fxOff);
      // Staggered flick-on right after slam + lively warm shimmer!
      const lampOn = 0.75 + 0.25 * Math.sin(t * 9 + li * 2.1);
      // Tall bracket arm + chunky floodlight housing (clearly visible above top frame!)
      fb.fillRect(lx - 2, lampYs + 6, 4, 12, "#5C6D80");
      fb.strokeRect1px(lx - 2, lampYs + 6, 4, 12, out);
      fb.fillRect(lx - 11, lampYs, 22, 8, "#1E2B3B");
      fb.strokeRect1px(lx - 11, lampYs, 22, 8, out);
      fb.fillRect(lx - 9, lampYs + 5, 18, 3, "#FFFBD6");
      // Bright downward spotlight glow illuminating its own poster while street sits dark!
      fb.drawBayerRadialGlow(lx, by + 26, 52, "#FFF3B0", 0.52 * lampOn);
    }
  }

  const innerTop = by + hdrH + 3;
  const innerH = Math.max(20, bh - hdrH - 6);
  const faceH = Math.round(innerH * clamp01(faceFrac));
  const progTop = innerTop + faceH;
  const progH = Math.max(2, innerH - faceH);

  // --- QUANTIZED CHUNKY PIXEL CARTOON MASCOT (step=2 coarse pixel grid to match town art!) ---
  const fcx = Math.round(cx);
  const fcy = Math.round(innerTop + faceH * 0.52);
  const headR = Math.max(10, Math.min(bw * 0.34, faceH * 0.42));

  // Generic dark neutral suit shoulders
  const suitW = Math.round(Math.min(bw * 0.44, headR * 1.45));
  const suitTop = Math.round(fcy + headR * 0.52);
  const suitH = Math.max(4, progTop - suitTop);
  if (suitH > 3) {
    fb.fillRect(fcx - suitW, suitTop, suitW * 2, suitH, "#2A3648");
    const tieW = Math.max(4, Math.round(headR * 0.3));
    fb.fillRect(fcx - tieW, suitTop, tieW * 2, Math.min(suitH, Math.round(headR * 0.45)), "#FFFFFF");
    fb.fillRect(fcx - tieW, suitTop + 2, tieW * 2, Math.max(3, Math.round(headR * 0.18)), "#E8665E");
  }

  // Chunky pixel ears
  const earR = Math.max(3, Math.round(headR * 0.22));
  fb.fillCircle(fcx - Math.round(headR * 0.96), fcy + 1, earR, "#DE956C", out);
  fb.fillCircle(fcx + Math.round(headR * 0.96), fcy + 1, earR, "#DE956C", out);

  // Coarse 2x2-quantized pixel head (eliminates smooth vector-circle mixel clash!)
  const rx = Math.round(headR);
  const qStep = headR > 26 ? 2 : 1;
  const sRamp = SKIN_RAMP.map((c) => hexToU32(c));
  for (let y = fcy - rx - qStep; y <= fcy + rx + qStep; y += qStep) {
    if (y < innerTop || y >= progTop - 1) continue;
    for (let x = fcx - rx - qStep; x <= fcx + rx + qStep; x += qStep) {
      if (x <= bx + 1 || x >= bx + bw - 2) continue;
      const dx = x - fcx;
      const dy = y - fcy;
      const dist = Math.hypot(dx, dy);
      if (dist <= rx) {
        const nz = Math.sqrt(Math.max(0, 1 - (dist * dist) / (rx * rx)));
        const shade = clamp01(0.42 + 0.46 * nz - 0.26 * (dx / rx));
        // Discrete 3-step cel bands (zero smooth continuous radial gradient!)
        const idx = shade > 0.72 ? 3 : shade > 0.48 ? 2 : shade > 0.24 ? 1 : 0;
        fb.fillRect(x, y, qStep, qStep, sRamp[idx]);
      } else if (dist <= rx + qStep + 0.6) {
        fb.fillRect(x, y, qStep, qStep, out);
      }
    }
  }

  // Rosy cheeks
  if (headR >= 16) {
    const chR = Math.max(2, Math.round(headR * 0.16));
    fb.fillRect(fcx - Math.round(headR * 0.64), Math.round(fcy + headR * 0.16), chR * 2, chR + 1, "#F2948A");
    fb.fillRect(fcx + Math.round(headR * 0.64) - chR * 2, Math.round(fcy + headR * 0.16), chR * 2, chR + 1, "#F2948A");
  }

  // Hair cap
  fb.fillEllipse(fcx, Math.round(fcy - headR * 0.78), Math.round(headR * 0.92), Math.max(3, Math.round(headR * 0.34)), "#222733", out);

  // Stage-Distinct Expressions (Stage 1 polite -> Stage 2 wide grin -> Stage 3/4 smug periodic wink!)
  const eyeOff = Math.round(headR * 0.36);
  const eyeY = Math.round(fcy - headR * 0.12);
  const gR = Math.max(3, Math.round(headR * 0.25));
  const winking = stage >= 3 && Math.sin(t * 2.4) > 0.72;

  // Left eye (always wide glasses)
  fb.fillCircle(fcx - eyeOff, eyeY, gR, "#FFFFFF", out);
  fb.fillCircle(fcx - eyeOff, eyeY, Math.max(1.5, gR * 0.42), out);
  // Right eye (periodic smug wink on Cycle 3 & MEGA!)
  fb.fillCircle(fcx + eyeOff, eyeY, gR, "#FFFFFF", out);
  if (winking) {
    fb.fillRect(fcx + eyeOff - Math.round(gR * 0.6), eyeY, Math.round(gR * 1.2), 2, out);
  } else {
    fb.fillCircle(fcx + eyeOff, eyeY, Math.max(1.5, gR * 0.42), out);
  }
  fb.drawLine(fcx - eyeOff + gR, eyeY, fcx + eyeOff - gR, eyeY, out);

  // Grin grows smugger across stages!
  const smileW = Math.round(headR * (stage === 1 ? 0.36 : stage === 2 ? 0.5 : 0.6));
  const smileH = Math.max(3, Math.round(headR * (stage === 1 ? 0.16 : 0.28)));
  const smileY = Math.round(fcy + headR * 0.32);
  fb.fillRect(fcx - smileW, smileY, smileW * 2, smileH, "#FFFFFF");
  fb.strokeRect1px(fcx - smileW, smileY, smileW * 2, smileH, out);
  fb.fillEllipse(fcx - Math.round(smileW * 0.35), smileY - 2, Math.max(3, Math.round(smileW * 0.42)), Math.max(2, Math.round(headR * 0.14)), "#222733");
  fb.fillEllipse(fcx + Math.round(smileW * 0.35), smileY - 2, Math.max(3, Math.round(smileW * 0.42)), Math.max(2, Math.round(headR * 0.14)), "#222733");

  // Animated 4-point tooth sparkle on Stage 2+!
  if (stage >= 2) {
    const spPulse = Math.abs(Math.sin(t * 7.5));
    const spSize = Math.round((mega ? 18 : 10) * (0.45 + 0.55 * spPulse));
    const sx = fcx + Math.round(smileW * 0.55);
    const sy = smileY + 2;
    fb.drawLine(sx - spSize, sy, sx + spSize, sy, "#FFF7CC", out);
    fb.drawLine(sx, sy - spSize, sx, sy + spSize, "#FFF7CC", out);
    fb.fillCircle(sx, sy, Math.max(2, Math.round(spSize * 0.25)), "#FFFFFF");
  }

  // --- SHRINKING PLAN TEXT ZONE ---
  fb.fillRect(bx + 2, progTop, bw - 4, Math.max(2, progH), "#E8DCC8");
  if (progH >= 24) {
    drawPixelText(fb, "PLAN", fcx, progTop + 4, {
      scale: 1,
      tall: true,
      color: "#1B2E45",
      outlineColor: null,
      align: "center",
    });
    for (let li = 0; li < 3; li++) {
      const ly = progTop + 15 + li * 6;
      if (ly < by + bh - 4) fb.fillRect(bx + 12, ly, bw - 24 - li * 8, 3, "#4A5C70");
    }
  } else if (progH >= 10) {
    fb.fillRect(bx + 18, progTop + 3, bw - 36, 2, "#8A3A48");
    fb.fillRect(bx + 24, progTop + 7, bw - 48, 2, "#8A3A48");
  } else {
    fb.fillRect(fcx - 3, progTop + 1, 6, 2, "#FF4D5E");
  }

  // Animated Magnifying Glass with crisp visible tiny red speck inside lens!
  if (showMagnifier) {
    const mx = fcx + Math.round(Math.sin(t * 4.5) * 4);
    const my = progTop + 2;
    fb.fillCircle(mx, my, 17, "#08101C");
    fb.fillCircle(mx, my, 15, "#9ED5FF");
    fb.fillCircle(mx, my, 12, "#E8FAFF");
    fb.fillRect(mx - 4, my - 2, 8, 4, "#FF4D5E");
    for (let i = 0; i < 14; i++) {
      fb.fillRect(mx + 10 + i, my + 10 + i, 4, 4, "#8A3A1E");
      fb.setPixel(mx + 9 + i, my + 13 + i, hexToU32(out));
    }
  }

  if (badgeLabel) {
    drawCaptionPill(fb, cx, by - 22, badgeLabel, {
      scale: 2,
      color: "#FDD13F",
      bgHex: "#0C1B2E",
      borderHex: "#52D1E0",
    });
  }
}

export function drawBlueprintBackdrop(fb, tGlobal, dur, pal) {
  fb.fillBayerVerticalGradient(["#091424", "#0E223A", "#153252", "#0B192B"]);
  const gLine = hexToU32("#1B3C61");
  const gCross = hexToU32("#2E5E8A");
  for (let x = 20; x < VIRTUAL_W; x += 24) {
    for (let y = 186; y < VIRTUAL_H; y += 2) fb.setPixel(x, y, gLine);
  }
  for (let y = 196; y < VIRTUAL_H; y += 24) {
    for (let x = 0; x < VIRTUAL_W; x += 2) fb.setPixel(x, y, gLine);
  }
  for (let x = 20; x < VIRTUAL_W; x += 24) {
    for (let y = 196; y < VIRTUAL_H; y += 24) fb.setPixel(x, y, gCross);
  }
  const glowPulse = 0.45 + 0.08 * Math.sin(tGlobal * 3.6);
  fb.drawBayerRadialGlow(180, 345, 165, "#1E4F73", glowPulse);

  const rng = mulberry32(313);
  const scroll = (tGlobal / Math.max(0.001, dur)) * 1800;
  const spU = hexToU32("#8CD8F0");
  for (let i = 0; i < 22; i++) {
    const px = Math.round((rng() * VIRTUAL_W + scroll * (i % 2 === 0 ? 1 : -1) + VIRTUAL_W * 12) % VIRTUAL_W);
    const py = Math.round(192 + rng() * 380 + Math.sin(tGlobal * 2.5 + i) * 5);
    fb.fillRect(px, py, 2, 2, spU);
  }
}

/**
 * Shared Satire Bar Chart Stage with labelled Y-axis (0%, 50%, 100%), left-aligned legend,
 * staggered rises, lively pulsing OVERLOAD gauge, and explicit SATIRE - ILLUSTRATION pill!
 */
export function drawChartStageFrame(fb, tGlobal, dur, pal, opts = {}) {
  const { chartInT = 12.0, overloadT = 16.0, showLabels = true } = opts;
  drawBlueprintBackdrop(fb, tGlobal, dur, pal);

  const isOver = tGlobal >= overloadT;
  const overP = seg(tGlobal, overloadT, 1.35, easeOutCubic);
  const shakeX = isOver ? Math.round(Math.sin(tGlobal * 42) * 2.5) : 0;

  if (showLabels) {
    drawCaptionPill(fb, 76, 198, "FACE", {
      scale: 2,
      color: "#FFF099",
      bgHex: "#36240B",
      borderHex: "#FDD13F",
    });
    drawCaptionPill(fb, 168, 198, "PLAN", {
      scale: 2,
      color: "#FF8A98",
      bgHex: "#360E17",
      borderHex: "#FF7885",
    });
  }

  const baseY = 478;
  const topLineY = 266;
  const maxH = baseY - topLineY;
  const axisX = 46;
  fb.fillRect(axisX, baseY, 294, 3, "#8CC8E0");
  fb.fillRect(axisX, baseY + 3, 294, 1, pal.outline);
  fb.fillRect(axisX, topLineY, 2, maxH, "#528BB0");

  // Labelled Y-axis ticks (0%, 50%, 100%)
  if (showLabels) {
    drawPixelText(fb, "100", 24, topLineY - 4, { scale: 1, tall: true, color: "#9ED5FF", outlineColor: pal.outline, align: "center" });
    drawPixelText(fb, "50", 24, Math.round((topLineY + baseY) / 2) - 4, { scale: 1, tall: true, color: "#9ED5FF", outlineColor: pal.outline, align: "center" });
    drawPixelText(fb, "0%", 24, baseY - 6, { scale: 1, tall: true, color: "#9ED5FF", outlineColor: pal.outline, align: "center" });
  }

  // Exact 100% dashed ceiling line
  for (let x = axisX; x < 340; x += 12) {
    fb.fillRect(x, topLineY, 6, 2, isOver ? "#FF7885" : "#3B6C94");
  }

  const p1 = seg(tGlobal, chartInT + 0.1, 0.95, easeOutCubic);
  const p2 = seg(tGlobal, chartInT + 1.25, 0.95, easeOutCubic);
  const p3 = seg(tGlobal, chartInT + 2.4, 0.95, easeOutCubic);

  const groups = [
    { cx: 92, prog: p1, face: 0.35, text: 0.65, lbl: "THEN", fTxt: "35%", pTxt: "65%" },
    { cx: 190, prog: p2, face: 0.75, text: 0.25, lbl: "NEXT", fTxt: "75%", pTxt: "25%" },
    { cx: 288, prog: p3, face: 0.99, text: 0.03, lbl: "NOW", fTxt: "99%", pTxt: "1%" },
  ];

  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const barW = 34;
    const extraOver = i === 2 && isOver ? Math.round(overP * 44 + Math.sin(tGlobal * 10) * 3) : 0;
    const jitter = i === 2 && isOver ? shakeX : 0;

    const fh = Math.max(4, Math.round(maxH * g.face * g.prog) + extraOver);
    const fx = Math.round(g.cx - barW - 2 + jitter);
    const fy = baseY - fh;
    fb.fillRect(fx - 1, fy - 1, barW + 2, fh + 1, pal.outline);
    fb.fillRect(fx, fy, barW, fh, i === 2 && isOver ? "#FFE066" : "#EBBD38");
    fb.fillRect(fx, fy, barW, 3, "#FFFBD6");

    const ph = Math.max(4, Math.round(maxH * g.text * g.prog));
    const px = Math.round(g.cx + 2);
    const py = baseY - ph;
    fb.fillRect(px - 1, py - 1, barW + 2, ph + 1, pal.outline);
    fb.fillRect(px, py, barW, ph, "#FF6675");
    fb.fillRect(px, py, barW, 2, "#FFB8C0");

    if (showLabels && g.prog >= 0.995) {
      drawPixelText(fb, i === 2 && isOver ? "MAX!" : g.fTxt, fx + barW / 2, Math.max(198, fy - 18), {
        scale: 2,
        color: i === 2 && isOver ? "#FFE866" : "#FFFFFF",
        outlineColor: pal.outline,
        align: "center",
      });
      drawPixelText(fb, g.pTxt, px + barW / 2, py - 18, {
        scale: 2,
        color: "#FFA6B0",
        outlineColor: pal.outline,
        align: "center",
      });
    }

    if (showLabels) {
      drawPixelText(fb, g.lbl, g.cx, baseY + 10, {
        scale: 2,
        color: "#D8EEFF",
        outlineColor: pal.outline,
        align: "center",
      });
    }
  }

  if (isOver && showLabels) {
    const sparkX = 270 + shakeX;
    for (let s = 0; s < 6; s++) {
      const sp = ((tGlobal * 2.5 + s * 0.17) % 1 + 1) % 1;
      const dx = sparkX + (s - 2.5) * 14 * sp;
      const dy = topLineY - 8 - Math.sin(sp * Math.PI) * 28;
      fb.fillRect(Math.round(dx), Math.round(dy), 3, 3, "#FFF099");
    }
    const alarmFlash = Math.sin(tGlobal * 14) > 0;
    drawCaptionPill(fb, 128 + Math.round(shakeX * 0.5), 252, "OVERLOAD!", {
      scale: 2,
      color: "#FFFFFF",
      bgHex: alarmFlash ? "#8F1428" : "#520E1A",
      borderHex: "#FF7885",
    });
  }

  if (showLabels) {
    drawCaptionPill(fb, 180, 536, "SATIRE - ILLUSTRATION", {
      scale: 2,
      color: "#D8EEFF",
      bgHex: "#0C1B2E",
      borderHex: "#52D1E0",
    });
  }
}
