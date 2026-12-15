/**
 * Project 6 — Bespoke 16-Bit Pixel Art Stage Library
 * "Why You Wake Up 1 Minute Before Your Alarm"
 *
 * Pure deterministic drawing functions on 360x640 PixelBuffer:
 *  - Cozy pre-dawn -> sunrise bedroom backdrop (periodic seamless loop)
 *  - Retro twin-bell brass/mahogany LED alarm clock (06:58 / 06:59 / 07:00)
 *  - Expressive stylized waking sleeper character with animated hand & switch flip
 *  - Intricate 24-hour golden brass Circadian Dial & interlocking SCN gears
 *  - Glass PER protein overnight pendulum chamber
 *  - Pre-dawn ACTH/Cortisol telemetry & sleep-depth waveform instruments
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
  parseHex,
} from "./pixel-renderer.js";
import { drawPixelText } from "./pixel-font.js";

// Warm brass, mahogany, twilight, sunrise, and LED ramps tailored to parchmentHistory
export const ALARM_RAMPS = {
  brass: ["#593C1E", "#996B35", "#DBB267", "#FFF0B5"],
  wood: ["#2E1714", "#4D2820", "#733D2E", "#9B5A42"],
  quilt: ["#3D1F33", "#663452", "#914E73", "#BA779B"],
  pillow: ["#8F7A70", "#C4B1A5", "#E8DBD0", "#FFF7EE"],
  skin: ["#8C543E", "#C47E5E", "#E8A682", "#FFD1B3"],
  hair: ["#1B1018", "#301D29", "#4D3140", "#6E4A5C"],
  ledRed: ["#6E121B", "#B8212E", "#FF424E", "#FFB8BD"],
  ledMint: ["#155C32", "#269E54", "#5CE88A", "#C4FFD6"],
  skyNight: ["#140D1B", "#24162B", "#3A2238", "#573244"],
  skyDawn: ["#2B192E", "#6B3140", "#C96A42", "#FAD06B"],
  cyan: ["#1C4B5C", "#2F7B94", "#5CB8D4", "#B8F0FF"],
  glass: ["#192A33", "#2E4D5C", "#5E8FA3", "#C9F2FF"],
};

// Crisp 7-segment pixel digit definitions (each digit is 9x15 virtual pixels at scale=1)
const SEG_MAP = {
  "0": [1, 1, 1, 0, 1, 1, 1],
  "1": [0, 0, 1, 0, 0, 1, 0],
  "2": [1, 0, 1, 1, 1, 0, 1],
  "3": [1, 0, 1, 1, 0, 1, 1],
  "4": [0, 1, 1, 1, 0, 1, 0],
  "5": [1, 1, 0, 1, 0, 1, 1],
  "6": [1, 1, 0, 1, 1, 1, 1],
  "7": [1, 0, 1, 0, 0, 1, 0],
  "8": [1, 1, 1, 1, 1, 1, 1],
  "9": [1, 1, 1, 1, 0, 1, 1],
};

function mixHex(hexA, hexB, t) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const f = clamp01(t);
  const r = Math.round(lerp(a[0], b[0], f));
  const g = Math.round(lerp(a[1], b[1], f));
  const bl = Math.round(lerp(a[2], b[2], f));
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${bl.toString(16).padStart(2, "0")}`;
}

/** Draw one crisp 7-segment pixel LED digit. */
export function drawLedDigit(fb, x, y, ch, scale = 2, litHex = "#FF4D58", dimHex = "#2A1216") {
  const segs = SEG_MAP[ch] || [0, 0, 0, 0, 0, 0, 0];
  const s = Math.max(1, Math.round(scale));
  const lit = hexToU32(litHex);
  const dim = hexToU32(dimHex);
  const w = 5 * s;
  const h = 4 * s;
  const t = Math.max(1, Math.round(s * 1.1));

  // Top (0)
  fb.fillRect(x + t, y, w - t, t, segs[0] ? lit : dim);
  // Top-left (1)
  fb.fillRect(x, y + t, t, h - t, segs[1] ? lit : dim);
  // Top-right (2)
  fb.fillRect(x + w, y + t, t, h - t, segs[2] ? lit : dim);
  // Middle (3)
  fb.fillRect(x + t, y + h, w - t, t, segs[3] ? lit : dim);
  // Bottom-left (4)
  fb.fillRect(x, y + h + t, t, h - t, segs[4] ? lit : dim);
  // Bottom-right (5)
  fb.fillRect(x + w, y + h + t, t, h - t, segs[5] ? lit : dim);
  // Bottom (6)
  fb.fillRect(x + t, y + 2 * h, w - t, t, segs[6] ? lit : dim);
}

/** Draw 4-digit HH:MM retro LED readout centered at (cx, cy) with clear HH : MM grouping. */
export function drawLedTime(fb, cx, cy, timeStr, opts = {}) {
  const { scale = 2, litHex = "#FF6470", dimHex = "#1B0C0F", colonOn = true } = opts;
  const s = Math.max(1, Math.round(scale));
  const digW = 6 * s + Math.round(s * 0.6);
  const gap = Math.max(2, Math.round(s * 1.15));
  const colPad = Math.max(3, Math.round(s * 1.9));
  const dotSz = Math.max(2, s + 1);
  const totalW = digW * 4 + gap * 2 + colPad * 2 + dotSz;
  const totalH = 9 * s;
  let px = Math.round(cx - totalW / 2);
  const py = Math.round(cy - totalH / 2);

  const chars = String(timeStr).replace(":", "").padStart(4, "0");
  drawLedDigit(fb, px, py, chars[0], s, litHex, dimHex);
  px += digW + gap;
  drawLedDigit(fb, px, py, chars[1], s, litHex, dimHex);
  px += digW + colPad;

  // Blinking colon dots centered cleanly between HH and MM
  const dotCol = hexToU32(colonOn ? litHex : dimHex);
  fb.fillRect(px, py + Math.round(2.4 * s), dotSz, dotSz, dotCol);
  fb.fillRect(px, py + Math.round(5.6 * s), dotSz, dotSz, dotCol);
  px += dotSz + colPad;

  drawLedDigit(fb, px, py, chars[2], s, litHex, dimHex);
  px += digW + gap;
  drawLedDigit(fb, px, py, chars[3], s, litHex, dimHex);
}

/**
 * Draw cozy pre-dawn -> sunrise bedroom backdrop with window, twinkling stars,
 * distant pine skyline, swaying curtains, wooden wall wainscot, and floating sunrise dust motes.
 * 100% periodic in `tGlobal / dur` for zero-seam seamless loops!
 */
export function drawBedroomBackdrop(fb, tGlobal, dur, opts = {}) {
  const { dawn = 0.14, cam = null, hideCenterMullion = false, splitFurniture = false, shiftY = 0 } = opts;
  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;

  // 1. Warm espresso-plum bedroom wallpaper with subtle vertical wood/stripe Bayer texture
  const wallTop = mixHex("#1D1014", "#2E191B", dawn);
  const wallMid = mixHex("#2E191F", "#4A2724", dawn);
  const wallBot = mixHex("#190D10", "#2A1516", dawn);
  fb.fillBayerVerticalGradient([wallTop, wallMid, wallBot], false);

  // Subtle vertical retro wallpaper stripes
  const stripeU = hexToU32(mixHex("#261419", "#3D201D", dawn));
  for (let x = 8; x < fb.w; x += 18) {
    fb.fillRect(x, 0, 3, fb.h, stripeU);
  }

  // 2. Centered tall pre-dawn bedroom window (world x=74..286, y=188..382 + optional shiftY)
  const wx0 = cam ? cam.tx(74) : 74;
  const wy0 = (cam ? cam.ty(188) : 188) + Math.round(shiftY);
  const ww = cam ? Math.round(cam.tr(212)) : 212;
  const wh = cam ? Math.round(cam.tr(194)) : 194;
  const outU = hexToU32("#100A0C");

  // Outer wooden window sill & casing
  fb.fillRect(wx0 - 8, wy0 - 8, ww + 16, wh + 16, outU);
  fb.fillRect(wx0 - 6, wy0 - 6, ww + 12, wh + 12, "#593026");
  fb.fillRect(wx0 - 5, wy0 - 5, ww + 10, 2, "#8C523E");
  fb.fillRect(wx0 - 12, wy0 + wh + 6, ww + 24, 9, outU);
  fb.fillRect(wx0 - 10, wy0 + wh + 7, ww + 20, 7, "#733D2E");
  fb.fillRect(wx0 - 10, wy0 + wh + 7, ww + 20, 2, "#A8694E");

  // Sky gradient inside window panes (Bayer-dithered pre-dawn -> golden sunrise)
  const skyRamp = [
    mixHex("#110B1C", "#241933", dawn),
    mixHex("#21142E", "#5C2C42", dawn),
    mixHex("#40213A", "#C4633E", dawn),
    mixHex("#823E3E", "#FCD062", dawn),
  ].map((h) => hexToU32(h));

  const xStart = Math.max(0, wx0);
  const xEnd = Math.min(fb.w, wx0 + ww);
  const yStart = Math.max(0, wy0);
  const yEnd = Math.min(fb.h, wy0 + wh);
  for (let y = yStart; y < yEnd; y++) {
    const v = clamp01((y - wy0) / Math.max(1, wh - 1));
    const row = y * fb.w;
    for (let x = xStart; x < xEnd; x++) {
      fb.u32[row + x] = bayerRampU32(skyRamp, v, x, y, false);
    }
  }

  // Rising golden sun arc clipped strictly inside window glass bounds!
  if (dawn > 0.1) {
    const sunX = wx0 + Math.round(ww * 0.52);
    const sunY = wy0 + wh - Math.round(lerp(4, 46, dawn));
    const sunR = Math.round(lerp(12, 28, dawn));
    const glowR = Math.round(sunR * 2.4);
    const glowU = hexToU32("#FDD13F");
    const sunOuterU = hexToU32("#FFF0A8");
    const sunCoreU = hexToU32("#FFFFFF");
    const gx0 = Math.max(xStart, sunX - glowR);
    const gx1 = Math.min(xEnd - 1, sunX + glowR);
    const gy0 = Math.max(yStart, sunY - glowR);
    const gy1 = Math.min(yEnd - 1, sunY + glowR);
    const rOuter2 = sunR * sunR;
    const rCore2 = Math.max(4, sunR - 4) * Math.max(4, sunR - 4);
    for (let y = gy0; y <= gy1; y++) {
      const dy = y - sunY;
      const row = y * fb.w;
      for (let x = gx0; x <= gx1; x++) {
        const dx = x - sunX;
        const d2 = dx * dx + dy * dy;
        if (d2 <= rCore2) {
          fb.u32[row + x] = sunCoreU;
        } else if (d2 <= rOuter2) {
          fb.u32[row + x] = sunOuterU;
        } else if (d2 < glowR * glowR) {
          const falloff = Math.pow(1 - Math.sqrt(d2) / glowR, 1.5) * (0.28 + dawn * 0.5);
          if (falloff > bayerThreshold(x, y, false)) fb.u32[row + x] = glowU;
        }
      }
    }
  }

  // Crisp pixel crescent moon (upper-left sky, fades out as sunrise brightens)
  if (dawn < 0.72) {
    const mx = wx0 + Math.round(ww * 0.22);
    const my = wy0 + Math.round(wh * 0.24);
    fb.fillCircle(mx, my, 10, "#FAF0C8", "#2B182E");
    fb.fillCircle(mx + 4, my - 2, 9, mixHex("#191026", "#3E213A", dawn));
  }

  // Deterministic twinkling stars (strictly periodic in phase)
  const rng = mulberry32(659);
  for (let i = 0; i < 24; i++) {
    const sx = wx0 + 10 + Math.floor(rng() * Math.max(1, ww - 20));
    const sy = wy0 + 8 + Math.floor(rng() * Math.max(1, wh * 0.56));
    const freq = 2 + (i % 4);
    const offset = rng() * Math.PI * 2;
    const tw = Math.sin(phase * freq + offset);
    if (tw > -0.15 && dawn < 0.8) {
      const col = tw > 0.55 ? "#FFF7DC" : "#D4B8C8";
      fb.setPixel(sx, sy, hexToU32(col));
      if (tw > 0.72 && i % 3 === 0) {
        fb.setPixel(sx - 1, sy, hexToU32("#C9A6B8"));
        fb.setPixel(sx + 1, sy, hexToU32("#C9A6B8"));
        fb.setPixel(sx, sy - 1, hexToU32("#C9A6B8"));
        fb.setPixel(sx, sy + 1, hexToU32("#C9A6B8"));
      }
    }
  }

  // Distant pine & rooftop silhouette at bottom of window
  const hillCol = hexToU32(mixHex("#170E1C", "#301A26", dawn));
  const houseCol = hexToU32(mixHex("#1F1221", "#3B2029", dawn));
  for (let x = xStart; x < xEnd; x++) {
    const u = (x - wx0) / Math.max(1, ww);
    const ridge = Math.round(18 + Math.sin(u * 11) * 6 + Math.cos(u * 23) * 4);
    const topY = Math.max(yStart, wy0 + wh - ridge);
    for (let y = topY; y < yEnd; y++) {
      fb.u32[y * fb.w + x] = hillCol;
    }
  }
  // Tiny distant pixel cottage roofs & 2 warm glowing windows
  const cotX = wx0 + Math.round(ww * 0.68);
  const cotY = wy0 + wh - 24;
  if (cotX > xStart && cotX + 24 < xEnd) {
    fb.fillRect(cotX, cotY, 22, 24, houseCol);
    for (let r = 0; r < 8; r++) {
      fb.fillRect(cotX - 2 + r, cotY - r, 26 - r * 2, 1, houseCol);
    }
    fb.fillRect(cotX + 5, cotY + 6, 4, 5, "#FDD13F");
    fb.fillRect(cotX + 13, cotY + 6, 4, 5, "#FDD13F");
  }

  // Window muntin crossbars & clean sill drawn AFTER sky/sun so nothing bleeds outside glass
  const midX = wx0 + Math.round(ww / 2);
  const midY = wy0 + Math.round(wh * 0.54);
  if (!hideCenterMullion) {
    fb.fillRect(midX - 2, yStart, 4, yEnd - yStart, outU);
    fb.fillRect(midX - 1, yStart, 2, yEnd - yStart, "#66362B");
  }
  fb.fillRect(xStart, midY - 2, xEnd - xStart, 4, outU);
  fb.fillRect(xStart, midY - 1, xEnd - xStart, 2, "#66362B");
  // Crisp bottom wooden window sill on top of glass edge
  fb.fillRect(wx0 - 12, wy0 + wh, ww + 24, 11, outU);
  fb.fillRect(wx0 - 10, wy0 + wh + 1, ww + 20, 8, "#733D2E");
  fb.fillRect(wx0 - 10, wy0 + wh + 1, ww + 20, 2, "#A8694E");

  // Flowing side pixel curtains with subtle periodic breeze
  const sway = Math.sin(phase * 4) * 2.5;
  const curtDark = hexToU32(mixHex("#361824", "#542332", dawn));
  const curtMid = hexToU32(mixHex("#522436", "#7D3649", dawn));
  const curtHi = hexToU32(mixHex("#70344A", "#A85263", dawn));
  for (let y = wy0 - 6; y < wy0 + wh + 26; y++) {
    if (y < 0 || y >= fb.h) continue;
    const frac = clamp01((y - wy0) / Math.max(1, wh));
    const wave = Math.round(Math.sin(frac * 5.5 + phase * 4) * 2 + sway * frac);
    const leftW = Math.round(24 - frac * 6) + wave;
    const rightW = Math.round(24 - frac * 6) - wave;
    // Left curtain
    for (let dx = 0; dx < Math.max(8, leftW); dx++) {
      const px = wx0 - 8 + dx;
      const fold = ((dx + Math.round(frac * 3)) % 6) < 2 ? curtHi : ((dx % 6) < 4 ? curtMid : curtDark);
      fb.setPixel(px, y, dx === leftW - 1 ? outU : fold);
    }
    // Right curtain
    for (let dx = 0; dx < Math.max(8, rightW); dx++) {
      const px = wx0 + ww + 8 - dx;
      const fold = ((dx + Math.round(frac * 3)) % 6) < 2 ? curtHi : ((dx % 6) < 4 ? curtMid : curtDark);
      fb.setPixel(px, y, dx === rightW - 1 ? outU : fold);
    }
  }

  // Diagonal warm sunrise light shafts entering the room when dawn lifts
  if (dawn > 0.28) {
    const strength = clamp01((dawn - 0.28) / 0.72) * 0.24;
    for (let y = wy0 + 10; y < fb.h - 40; y++) {
      const shift = Math.round((y - wy0) * 0.42);
      for (let ray = 0; ray < 3; ray++) {
        const rx0 = wx0 + 28 + ray * 58 - shift;
        const rw = 24;
        for (let x = rx0; x < rx0 + rw; x++) {
          if (x < 0 || x >= fb.w) continue;
          if (strength > bayerThreshold(x, y, false)) {
            fb.blendPixel(x, y, 255, 224, 130, 0.32);
          }
        }
      }
    }
  }

  // Lower foreground: either full nightstand (close-up silence) or split Bed (left) + Nightstand (right)
  const tableY = (cam ? cam.ty(492) : 492) + Math.round(shiftY);
  const splitX = cam ? cam.tx(178) : 178;
  const woodRamp = ALARM_RAMPS.wood.map((h) => hexToU32(h));
  if (splitFurniture) {
    // Left zone: cozy dark wood bed headboard behind pillow + quilted bed deck (x = 0..splitX)
    const hbY = cam ? cam.ty(410) : 410;
    const hbX1 = Math.max(0, Math.min(fb.w, splitX - 8));
    if (hbX1 > 0 && hbY < fb.h) {
      fb.fillRect(0, hbY - 2, hbX1 + 2, fb.h - hbY + 2, outU);
      for (let y = Math.max(0, hbY); y < fb.h; y++) {
        const f = clamp01((y - hbY) / 90);
        const row = y * fb.w;
        for (let x = 0; x < hbX1; x++) {
          const panel = ((x % 36) < 2) ? -0.14 : 0;
          fb.u32[row + x] = bayerRampU32(woodRamp, clamp01(0.52 - f * 0.32 + panel), x, y, false);
        }
      }
      // Carved headboard top rail & brass post finial
      fb.fillRect(0, hbY, hbX1, 4, "#8C523E");
      fb.fillRect(0, hbY + 4, hbX1, 2, outU);
      fb.fillShadedEllipsoid(hbX1 - 3, hbY - 4, 7, 7, ALARM_RAMPS.brass, { outlineHex: "#10090B" });
    }
    // Right zone: stepped wooden bedside nightstand (x = splitX..fb.w, y >= tableY)
    const nx0 = Math.max(0, splitX);
    if (nx0 < fb.w && tableY < fb.h) {
      fb.fillRect(nx0 - 2, tableY - 2, fb.w - nx0 + 2, fb.h - tableY + 2, outU);
      for (let y = Math.max(0, tableY); y < fb.h; y++) {
        const f = clamp01((y - tableY) / 140);
        const row = y * fb.w;
        for (let x = nx0; x < fb.w; x++) {
          const grain = ((x >> 3) + (y >> 2)) % 9 === 0 ? 0.08 : 0;
          fb.u32[row + x] = bayerRampU32(woodRamp, clamp01(0.76 - f * 0.65 + grain), x, y, false);
        }
      }
      fb.fillRect(nx0, tableY, fb.w - nx0, 3, "#B37252");
      fb.fillRect(nx0, tableY + 22, fb.w - nx0, 2, outU);
      // Nightstand drawer frame & brass knob
      const dwX = nx0 + 18;
      const dwY = tableY + 36;
      const dwW = Math.max(40, fb.w - nx0 - 36);
      if (dwY + 48 < fb.h) {
        fb.strokeRect1px(dwX, dwY, dwW, 50, "#10090B");
        fb.strokeRect1px(dwX + 1, dwY + 1, dwW - 2, 48, "#733D2E");
        fb.fillShadedEllipsoid(dwX + Math.round(dwW / 2), dwY + 24, 6, 5, ALARM_RAMPS.brass, { outlineHex: "#10090B" });
      }
    }
  } else if (tableY < fb.h) {
    fb.fillRect(0, tableY - 2, fb.w, 2, outU);
    for (let y = Math.max(0, tableY); y < fb.h; y++) {
      const f = clamp01((y - tableY) / 140);
      const row = y * fb.w;
      for (let x = 0; x < fb.w; x++) {
        const grain = ((x >> 3) + (y >> 2)) % 9 === 0 ? 0.08 : 0;
        fb.u32[row + x] = bayerRampU32(woodRamp, clamp01(0.75 - f * 0.65 + grain), x, y, false);
      }
    }
    fb.fillRect(0, tableY, fb.w, 2, "#B37252");
    fb.fillRect(0, tableY + 22, fb.w, 2, outU);
  }

  // 26 gently drifting warm golden dust motes + soft periodic sway (keeps opening visibly alive!)
  const moteRng = mulberry32(991);
  for (let i = 0; i < 26; i++) {
    const mx0 = moteRng() * fb.w;
    const my0 = 190 + moteRng() * 340;
    const k = 2 + (i % 4);
    const mx = Math.round((mx0 + Math.sin(phase * k + i) * 18 + fb.w) % fb.w);
    const my = Math.round(my0 + Math.cos(phase * k + i * 1.3) * 12);
    if (my > 186 && my < fb.h - 20) {
      const mCol = hexToU32(dawn > 0.5 ? "#FFF0A8" : "#DBB888");
      fb.setPixel(mx, my, mCol);
      if (i % 3 === 0) fb.setPixel(mx + 1, my, mCol);
    }
  }
}

/**
 * Draw our signature chunky retro twin-bell brass & mahogany LED bedside alarm clock.
 */
export function drawBedsideClock(fb, cx, cy, scale = 1.0, opts = {}) {
  const {
    timeStr = "06:59",
    colonOn = true,
    switchOff = false,
    ringing = false,
    tremblePhase = 0,
    ledMode = "red",
    t = 0,
  } = opts;

  const s = scale;
  const rx = Math.round(64 * s);
  const ry = Math.round(42 * s);
  const shakeX = ringing ? Math.round(Math.sin(t * 72) * 3.5 * s) : 0;
  const shakeY = ringing ? Math.round(Math.cos(t * 64) * 2.0 * s) : 0;
  const ox = Math.round(cx + shakeX);
  const oy = Math.round(cy + shakeY);
  const outHex = "#10090B";

  // Cast drop shadow on nightstand
  fb.fillEllipse(ox, oy + ry + Math.round(7 * s), rx + Math.round(4 * s), Math.round(8 * s), "#14090A");

  // Brass peg feet
  fb.fillShadedEllipsoid(ox - Math.round(rx * 0.68), oy + ry + Math.round(2 * s), Math.round(9 * s), Math.round(6 * s), ALARM_RAMPS.brass, { outlineHex: outHex });
  fb.fillShadedEllipsoid(ox + Math.round(rx * 0.68), oy + ry + Math.round(2 * s), Math.round(9 * s), Math.round(6 * s), ALARM_RAMPS.brass, { outlineHex: outHex });

  // Twin top brass bells
  const bellOffX = Math.round(38 * s);
  const bellY = oy - ry - Math.round(6 * s);
  const bellR = Math.round(18 * s);
  // Bell stems
  fb.fillShadedCapsule(ox - Math.round(24 * s), oy - ry + Math.round(6 * s), ox - bellOffX, bellY + Math.round(6 * s), Math.max(2, Math.round(3 * s)), ALARM_RAMPS.brass, { outlineHex: outHex });
  fb.fillShadedCapsule(ox + Math.round(24 * s), oy - ry + Math.round(6 * s), ox + bellOffX, bellY + Math.round(6 * s), Math.max(2, Math.round(3 * s)), ALARM_RAMPS.brass, { outlineHex: outHex });
  fb.fillShadedEllipsoid(ox - bellOffX, bellY, bellR, Math.round(bellR * 0.72), ALARM_RAMPS.brass, { outlineHex: outHex });
  fb.fillShadedEllipsoid(ox + bellOffX, bellY, bellR, Math.round(bellR * 0.72), ALARM_RAMPS.brass, { outlineHex: outHex });

  // Center hammer striker (trembles during anticipation silence, swings rapidly when ringing)
  const hammerAng = ringing
    ? Math.sin(t * 78) * 0.55
    : tremblePhase > 0
      ? Math.sin(tremblePhase * 42) * 0.14
      : 0;
  const hTipX = ox + Math.round(Math.sin(hammerAng) * 20 * s);
  const hTipY = oy - ry - Math.round(14 * s);
  fb.fillShadedCapsule(ox, oy - ry + Math.round(2 * s), hTipX, hTipY, Math.max(1.5, Math.round(2 * s)), ALARM_RAMPS.brass, { outlineHex: outHex });
  fb.fillCircle(hTipX, hTipY, Math.max(3, Math.round(4.5 * s)), "#FFF0B5", outHex);

  // Top snooze/alarm toggle switch button (flips visibly from red ON -> depressed mint OFF!)
  const swW = Math.round(24 * s);
  const swH = Math.round((switchOff ? 5 : 10) * s);
  const swX = ox - Math.round(swW / 2);
  const swY = oy - ry - swH + Math.round(2 * s);
  fb.fillRect(swX - 1, swY - 1, swW + 2, swH + 2, outHex);
  fb.fillRect(swX, swY, swW, swH, switchOff ? "#5CE88A" : "#FF4D5E");
  fb.fillRect(swX, swY, swW, Math.max(1, Math.round(2 * s)), "#FFFFFF");

  // Ringing pixel sound arcs around bells
  if (ringing) {
    for (let k = 0; k < 2; k++) {
      const arcR = bellR + Math.round((7 + k * 7) * s);
      fb.drawDottedEllipse(ox - bellOffX - Math.round(4 * s), bellY - Math.round(2 * s), arcR, arcR, "#FF5C5C", 18, t * 5);
      fb.drawDottedEllipse(ox + bellOffX + Math.round(4 * s), bellY - Math.round(2 * s), arcR, arcR, "#FF5C5C", 18, -t * 5);
    }
  }

  // Main wooden-and-brass chamfered clock body
  const bx = ox - rx;
  const by = oy - ry;
  const bw = rx * 2;
  const bh = ry * 2;
  // Crisp outer ink outline
  fb.fillRect(bx + 3, by - 2, bw - 6, bh + 4, outHex);
  fb.fillRect(bx - 2, by + 3, bw + 4, bh - 6, outHex);
  fb.fillRect(bx + 1, by, bw - 2, bh, outHex);

  // Bayer-shaded mahogany & brass chassis
  const woodRamp = ALARM_RAMPS.wood.map((h) => hexToU32(h));
  for (let y = Math.max(0, by); y < Math.min(fb.h, by + bh); y++) {
    const ny = (y - by) / Math.max(1, bh);
    const row = y * fb.w;
    for (let x = Math.max(0, bx); x < Math.min(fb.w, bx + bw); x++) {
      // Chamfer 3-pixel corners
      const dxEdge = Math.min(x - bx, bx + bw - 1 - x);
      const dyEdge = Math.min(y - by, by + bh - 1 - y);
      if (dxEdge + dyEdge < 3) continue;
      const shade = clamp01(0.88 - ny * 0.65);
      fb.u32[row + x] = bayerRampU32(woodRamp, shade, x, y, false);
    }
  }
  // Brass inner trim frame
  const inset = Math.max(4, Math.round(6 * s));
  fb.strokeRect1px(bx + inset - 1, by + inset - 1, bw - inset * 2 + 2, bh - inset * 2 + 2, "#DBB267");
  fb.strokeRect1px(bx + inset, by + inset, bw - inset * 2, bh - inset * 2, outHex);

  // Obsidian LED screen cavity
  const sx = bx + inset + 2;
  const sy = by + inset + 2;
  const sw = bw - (inset + 2) * 2;
  const sh = bh - (inset + 2) * 2;
  fb.fillRect(sx, sy, sw, sh, "#12090C");

  // Warm Bayer LED glow behind digits
  const glowHex = ledMode === "mint" ? "#269E54" : ledMode === "gold" ? "#DBB267" : "#8F1822";
  fb.drawBayerRadialGlow(ox, oy, Math.round(rx * 0.72), glowHex, 0.34, false);

  // 7-segment HH:MM display (dark unlit segments eliminate ghost-8 noise)
  const litHex = ledMode === "mint" ? "#7CE87E" : ledMode === "gold" ? "#FDD13F" : "#FF6470";
  const dimHex = ledMode === "mint" ? "#0D1F14" : ledMode === "gold" ? "#1F180B" : "#1B0C0F";
  const ledScale = Math.max(1, Math.round(2.4 * s));
  drawLedTime(fb, ox, oy - Math.round(3 * s), timeStr, { scale: ledScale, litHex, dimHex, colonOn });

  // Small crisp AM / ALARM status badge inside bottom of clock screen
  const statusStr = switchOff ? "ALARM OFF" : "AL 07:00";
  const statusCol = switchOff ? "#7CE87E" : "#DBB267";
  drawPixelText(fb, statusStr, ox, sy + sh - Math.max(10, Math.round(11 * s)), {
    scale: 1,
    tall: true,
    color: statusCol,
    outlineColor: "#0B0709",
    align: "center",
  });
}

/**
 * Draw stylized cozy pixel sleeper resting on pillow beside the clock.
 * `awake`: 0 (sleeping) -> 1 (eyes wide open alert/happy)
 * `handReach`: 0 (under quilt) -> 1 (reaching over to flip clock switch OFF!)
 */
export function drawSleeperCharacter(fb, cx, cy, opts = {}) {
  const {
    t = 0,
    dur = 38.4,
    awake = 1,
    happy = false,
    jolted = false,
    lookX = 0,
    lookY = 0,
    scale = 1.0,
    handReach = 0,
    handTargetX = cx + 70,
    handTargetY = cy - 10,
    fullBed = false,
    clickSparks = 0,
  } = opts;

  const phase = (t / Math.max(0.01, dur)) * Math.PI * 2;
  const breath = Math.sin(phase * 8) * 1.8 * scale;
  const s = scale;
  const ox = Math.round(cx);
  const oy = Math.round(cy + breath);
  const outHex = "#10090B";
  const outU = hexToU32(outHex);

  // Cozy MATTE pillow behind head (zero plastic specular!)
  fb.fillShadedEllipsoid(ox - Math.round(4 * s), oy + Math.round(10 * s), Math.round(50 * s), Math.round(25 * s), ALARM_RAMPS.pillow, { outlineHex: outHex, specularScale: 0 });

  // Matte tucked plum quilt — full draped rectangular bed in bedroom view, clean matte tuck in VS card
  if (fullBed) {
    const bx0 = Math.max(0, Math.round(ox - 92 * s));
    const bx1 = Math.min(fb.w, Math.round(ox + 72 * s));
    const by0 = Math.round(oy + 28 * s);
    const by1 = Math.min(fb.h, Math.round(oy + 195 * s));
    const quiltRamp = ALARM_RAMPS.quilt.map((h) => hexToU32(h));
    fb.fillRect(bx0 - 2, by0 - 2, bx1 - bx0 + 4, by1 - by0 + 4, outU);
    for (let y = Math.max(0, by0); y < by1; y++) {
      const fy = clamp01((y - by0) / Math.max(1, by1 - by0));
      const row = y * fb.w;
      for (let x = bx0; x < bx1; x++) {
        // Subtle matte stitched quilt grid & gentle body swell over chest
        const dx = (x - ox) / Math.max(1, 58 * s);
        const swell = Math.max(0, 1 - dx * dx) * 0.24 * (1 - fy * 0.7);
        const stitch = ((x - bx0) % 24 === 0 || (y - by0) % 24 === 0) ? -0.1 : 0;
        const shade = clamp01(0.66 - fy * 0.48 + swell + stitch);
        fb.u32[row + x] = bayerRampU32(quiltRamp, shade, x, y, false);
      }
    }
    // Soft draped cream top blanket fold (matte cloth, curved gently around shoulders)
    const foldH = Math.round(13 * s);
    for (let x = bx0; x < bx1; x++) {
      const arch = Math.round(Math.sin(clamp01((x - bx0) / Math.max(1, bx1 - bx0)) * Math.PI) * -4 * s);
      const fy0 = by0 + arch;
      fb.setPixel(x, fy0 - 1, outU);
      fb.setPixel(x, fy0 + foldH, outU);
      for (let dy = 0; dy < foldH; dy++) {
        const col = dy < 3 ? "#FFF7EE" : dy < foldH - 3 ? "#E8DBD0" : "#C4B1A5";
        fb.setPixel(x, fy0 + dy, hexToU32(col));
      }
    }
  } else {
    // Compact matte duvet shoulder mound for VS split card (zero plastic gloss!)
    fb.fillShadedEllipsoid(ox, oy + Math.round(44 * s), Math.round(56 * s), Math.round(30 * s), ALARM_RAMPS.quilt, { outlineHex: outHex, specularScale: 0 });
    fb.fillShadedCapsule(ox - Math.round(38 * s), oy + Math.round(25 * s), ox + Math.round(38 * s), oy + Math.round(25 * s), Math.round(5 * s), ALARM_RAMPS.pillow, { outlineHex: outHex });
  }

  // Head (warm matte Bayer-shaded stylized pixel oval)
  const headR = Math.round(27 * s);
  const headY = oy - Math.round(4 * s);
  fb.fillShadedEllipsoid(ox, headY, headR, Math.round(headR * 0.96), ALARM_RAMPS.skin, { outlineHex: outHex, specularScale: 0 });

  // Clean stepped morning bangs sitting neatly above the forehead (zero bear-ear side blobs)
  fb.fillShadedEllipsoid(ox - Math.round(1 * s), headY - Math.round(19 * s), Math.round(headR * 0.98), Math.round(headR * 0.42), ALARM_RAMPS.hair, { outlineHex: outHex, specularScale: 0 });
  // Subtle forehead bangs fringe cleanly above eyebrows
  fb.fillRect(ox - Math.round(16 * s), headY - Math.round(14 * s), Math.round(32 * s), Math.round(5 * s), "#301D29");
  fb.fillRect(ox - Math.round(14 * s), headY - Math.round(9 * s), Math.round(8 * s), Math.round(2 * s), "#1B1018");
  fb.fillRect(ox + Math.round(4 * s), headY - Math.round(9 * s), Math.round(9 * s), Math.round(2 * s), "#1B1018");
  // Morning cowlick strand
  fb.fillShadedCapsule(ox + Math.round(2 * s), headY - Math.round(28 * s), ox + Math.round(10 * s), headY - Math.round(37 * s), Math.round(2.3 * s), ALARM_RAMPS.hair, { outlineHex: outHex });

  // Soft rosy cheeks
  const eyeY = headY + Math.round(2 * s);
  const eyeGap = Math.round(12 * s);
  fb.fillEllipse(ox - eyeGap - Math.round(4 * s), eyeY + Math.round(8 * s), Math.round(4 * s), Math.round(2 * s), "#E87A82");
  fb.fillEllipse(ox + eyeGap + Math.round(4 * s), eyeY + Math.round(8 * s), Math.round(4 * s), Math.round(2 * s), "#E87A82");

  // Eyes (sleeping closed lids / jolted spirals / bright awake looking at clock / happy arcs)
  const blinkPeriodic = Math.sin(phase * 10 + 2.4) > 0.965;
  const drawEye = (ex) => {
    if (awake < 0.35 || (blinkPeriodic && !jolted && !happy)) {
      fb.drawLine(ex - Math.round(4 * s), eyeY + 1, ex + Math.round(4 * s), eyeY + 1, outHex);
      fb.drawLine(ex - Math.round(3 * s), eyeY + 2, ex + Math.round(3 * s), eyeY + 2, outHex);
    } else if (happy) {
      const w = Math.round(4.5 * s);
      fb.drawLine(ex - w, eyeY + 2, ex, eyeY - Math.round(2 * s), outHex);
      fb.drawLine(ex, eyeY - Math.round(2 * s), ex + w, eyeY + 2, outHex);
      fb.drawLine(ex - w, eyeY + 3, ex, eyeY - Math.round(1 * s), outHex);
      fb.drawLine(ex, eyeY - Math.round(1 * s), ex + w, eyeY + 3, outHex);
    } else {
      const er = Math.max(3, Math.round((jolted ? 5.6 : 4.8) * s));
      fb.fillEllipse(ex, eyeY, er, Math.round(er * 1.08), "#FFFFFF", outHex);
      const px = ex + Math.round(clamp(lookX, -1, 1) * er * 0.42);
      const py = eyeY + Math.round(clamp(lookY, -1, 1) * er * 0.38);
      const pr = Math.max(1.5, Math.round((jolted ? 1.8 : 2.6) * s));
      fb.fillCircle(px, py, pr, outHex);
      fb.setPixel(px - 1, py - 1, hexToU32("#FFFFFF"));
    }
  };
  drawEye(ox - eyeGap);
  drawEye(ox + eyeGap);

  // Expressive eyebrows
  if (jolted) {
    fb.drawLine(ox - eyeGap - Math.round(5 * s), eyeY - Math.round(7 * s), ox - eyeGap + Math.round(3 * s), eyeY - Math.round(10 * s), outHex);
    fb.drawLine(ox + eyeGap - Math.round(3 * s), eyeY - Math.round(10 * s), ox + eyeGap + Math.round(5 * s), eyeY - Math.round(7 * s), outHex);
  }

  // Mouth
  const my = eyeY + Math.round(12 * s);
  if (jolted) {
    fb.fillEllipse(ox, my + 1, Math.round(5 * s), Math.round(4 * s), "#6E1D2A", outHex);
  } else if (happy) {
    fb.drawLine(ox - Math.round(5 * s), my - 1, ox - 1, my + 2, outHex);
    fb.drawLine(ox - 1, my + 2, ox + 1, my + 2, outHex);
    fb.drawLine(ox + 1, my + 2, ox + Math.round(5 * s), my - 1, outHex);
  } else if (awake < 0.35) {
    fb.drawLine(ox - Math.round(3 * s), my, ox + Math.round(3 * s), my, outHex);
  } else {
    // Curious awake "o" / gentle morning smile
    fb.drawLine(ox - Math.round(4 * s), my, ox + Math.round(4 * s), my, outHex);
    fb.setPixel(ox + Math.round(5 * s), my - 1, hexToU32(outHex));
  }

  // Animated sleeper hand arching over top-left bell with distinct wrist cuff, thumb & index finger!
  if (handReach > 0.02) {
    const p = easeOutCubic(clamp01(handReach));
    const startX = ox + Math.round(42 * s);
    const startY = oy + Math.round(24 * s);
    const arcY = -Math.sin(p * Math.PI) * 18 * s;
    const hx = Math.round(lerp(startX + 12 * s, handTargetX, p));
    const hy = Math.round(lerp(startY - 12 * s, handTargetY, p) + arcY);
    const elbowX = Math.round(lerp(startX, hx, 0.48));
    const elbowY = Math.round(Math.min(startY, hy) - 14 * s);
    // Warm cream pajama sleeve (distinct from plum blanket so arm reads clearly as sleeper's pajama!)
    fb.fillShadedCapsule(startX, startY, elbowX, elbowY, Math.round(5.5 * s), ALARM_RAMPS.pillow, { outlineHex: outHex });
    fb.fillShadedCapsule(elbowX, elbowY, hx - Math.round(6 * s), hy - Math.round(1 * s), Math.round(4.5 * s), ALARM_RAMPS.pillow, { outlineHex: outHex });
    // Palm + distinct thumb + index finger pressing down cleanly on the toggle
    fb.fillShadedEllipsoid(hx, hy, Math.round(6.5 * s), Math.round(5 * s), ALARM_RAMPS.skin, { outlineHex: outHex, specularScale: 0 });
    fb.fillShadedCapsule(hx + Math.round(2 * s), hy + Math.round(1 * s), hx + Math.round(7 * s), hy + Math.round(5 * s), Math.round(2 * s), ALARM_RAMPS.skin, { outlineHex: outHex });
    fb.fillShadedCapsule(hx - Math.round(2 * s), hy + Math.round(2 * s), hx - Math.round(1 * s), hy + Math.round(6 * s), Math.round(1.8 * s), ALARM_RAMPS.skin, { outlineHex: outHex });
  }

  // Crisp mint pixel click-sparks bursting off the switch on flip!
  if (clickSparks > 0.02 && clickSparks < 0.98) {
    const sp = easeOutCubic(clickSparks);
    const dirs = [[-1, -1.1], [0, -1.4], [1, -1.1]];
    for (const [dx, dy] of dirs) {
      const sx = Math.round(handTargetX + 6 * s + dx * (6 + sp * 16) * s);
      const sy = Math.round(handTargetY - 4 * s + dy * (4 + sp * 14) * s);
      fb.fillRect(sx - 1, sy - 1, 3, 3, "#7CE87E");
      fb.setPixel(sx, sy, hexToU32("#FFFFFF"));
    }
  }
}

/**
 * Draw crisp Bayer-shaded brass interlocking gear centered at (cx, cy).
 */
export function drawBrassGear(fb, cx, cy, outerR, teeth = 12, angle = 0, opts = {}) {
  const {
    rampHex = ALARM_RAMPS.brass,
    outlineHex = "#10090B",
    hubHex = "#241315",
    spokes = 4,
    dotColor = null,
  } = opts;
  const ramp = rampHex.map((h) => hexToU32(h));
  const outU = hexToU32(outlineHex);
  const innerR = outerR * 0.78;
  const holeR = outerR * 0.24;
  const rMax = outerR + 2;

  const x0 = Math.max(0, Math.floor(cx - rMax));
  const x1 = Math.min(fb.w - 1, Math.ceil(cx + rMax));
  const y0 = Math.max(0, Math.floor(cy - rMax));
  const y1 = Math.min(fb.h - 1, Math.ceil(cy + rMax));

  for (let y = y0; y <= y1; y++) {
    const dy = y - cy;
    const row = y * fb.w;
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const d = Math.hypot(dx, dy);
      if (d > rMax) continue;
      const a = Math.atan2(dy, dx) - angle;
      const toothWave = Math.cos(a * teeth);
      const gearEdge = toothWave > 0.15 ? outerR : innerR;

      if (d <= gearEdge && d >= holeR) {
        // Check cutout windows between spokes for real horology look
        const inRing = d > innerR * 0.72 || d < holeR * 1.55;
        const spokeAng = Math.abs(Math.sin(a * spokes * 0.5));
        const isSpoke = spokeAng < 0.24;
        if (!inRing && !isSpoke) {
          if (Math.abs(d - innerR * 0.72) < 1.3 || Math.abs(d - holeR * 1.55) < 1.3 || spokeAng < 0.3) {
            fb.u32[row + x] = outU;
          }
          continue;
        }
        const shade = clamp01(0.55 - (dx / Math.max(1, outerR)) * 0.3 - (dy / Math.max(1, outerR)) * 0.38);
        fb.u32[row + x] = bayerRampU32(ramp, shade, x, y, false);
      } else if (d <= gearEdge + 1.35 && d >= holeR - 1.2) {
        fb.u32[row + x] = outU;
      }
    }
  }

  // Center pin & optional glowing neuron nodes around the gear rim
  fb.fillCircle(cx, cy, Math.max(2.5, holeR * 0.65), hubHex, outlineHex);
  fb.fillCircle(cx, cy, Math.max(1.5, holeR * 0.3), "#FFF0B5");
  if (dotColor) {
    const dotR = innerR * 0.86;
    for (let i = 0; i < teeth; i += 2) {
      const a = angle + (i / teeth) * Math.PI * 2;
      const nx = Math.round(cx + Math.cos(a) * dotR);
      const ny = Math.round(cy + Math.sin(a) * dotR);
      fb.fillCircle(nx, ny, 2.2, dotColor, outlineHex);
    }
  }
}

/**
 * Draw the Hero Constant: 24-Hour Golden Brass Circadian Pocket-Clock Dial.
 */
export function drawCircadianDial(fb, cx, cy, r, hour24 = 6.98, opts = {}) {
  const { outlineHex = "#10090B", glow = true } = opts;
  const ox = Math.round(cx);
  const oy = Math.round(cy);

  if (glow) {
    fb.drawBayerRadialGlow(ox, oy, r * 1.65, "#FDD13F", 0.42, false);
  }

  // Top pocket-watch crown & bow ring
  fb.drawDottedEllipse(ox, oy - r - Math.round(r * 0.16), Math.round(r * 0.2), Math.round(r * 0.16), "#DBB267", 24, 0, true);
  fb.fillRect(ox - Math.round(r * 0.12), oy - r - Math.round(r * 0.08), Math.round(r * 0.24), Math.round(r * 0.14), "#996B35");

  // Outer brass bezel
  fb.fillShadedEllipsoid(ox, oy, r, r, ALARM_RAMPS.brass, { outlineHex, specularScale: 0.16 });

  // Inner dial face split into Night (bottom/left indigo) and Dawn/Day (top/right amber)
  const faceR = Math.round(r * 0.82);
  const nightU = hexToU32("#1C152E");
  const dawnU = hexToU32("#5C2D36");
  const dayU = hexToU32("#2E4A5C");
  const outU = hexToU32(outlineHex);
  const r2 = faceR * faceR;
  for (let y = Math.max(0, oy - faceR - 1); y <= Math.min(fb.h - 1, oy + faceR + 1); y++) {
    const dy = y - oy;
    const row = y * fb.w;
    for (let x = Math.max(0, ox - faceR - 1); x <= Math.min(fb.w - 1, ox + faceR + 1); x++) {
      const dx = x - ox;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r2) {
        if (dy < -faceR * 0.15) fb.u32[row + x] = dayU;
        else if (dy < faceR * 0.18) fb.u32[row + x] = dawnU;
        else fb.u32[row + x] = nightU;
      } else if (d2 <= (faceR + 1.3) * (faceR + 1.3)) {
        fb.u32[row + x] = outU;
      }
    }
  }

  // Sun (top) and Crescent Moon (bottom) emblems inside dial
  if (faceR >= 24) {
    fb.fillCircle(ox, oy - Math.round(faceR * 0.52), Math.max(3, Math.round(faceR * 0.16)), "#FDD13F", outlineHex);
    fb.fillCircle(ox, oy + Math.round(faceR * 0.52), Math.max(3, Math.round(faceR * 0.15)), "#C2E3ED", outlineHex);
    fb.fillCircle(ox + Math.round(faceR * 0.08), oy + Math.round(faceR * 0.49), Math.max(2, Math.round(faceR * 0.13)), "#1C152E");
  }

  // 12 crisp hour tick notches + highlighted golden 6 AM dawn marker at 9-o'clock!
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isDawn6 = i === 9;
    const x1 = ox + Math.cos(a) * (faceR - 2);
    const y1 = oy + Math.sin(a) * (faceR - 2);
    const x2 = ox + Math.cos(a) * (faceR - Math.max(3, r * (isDawn6 ? 0.2 : 0.12)));
    const y2 = oy + Math.sin(a) * (faceR - Math.max(3, r * (isDawn6 ? 0.2 : 0.12)));
    fb.drawLine(x1, y1, x2, y2, isDawn6 ? "#FDD13F" : i % 3 === 0 ? "#FFF0B5" : "#DBB267");
    if (isDawn6 && faceR >= 24) {
      fb.fillCircle(Math.round(x1), Math.round(y1), 2.5, "#FDD13F", outlineHex);
    }
  }

  // Golden 24-hour clock hand (0h = bottom midnight, 6h = left dawn, 12h = top noon)
  const handAng = ((hour24 / 24) * Math.PI * 2) + Math.PI / 2;
  const hx = ox + Math.cos(handAng) * (faceR * 0.74);
  const hy = oy + Math.sin(handAng) * (faceR * 0.74);
  fb.drawLine(ox, oy, hx, hy, "#FDD13F", outlineHex);
  fb.drawLine(ox + 1, oy, hx + 1, hy, "#FFF0B5");
  fb.fillCircle(ox, oy, Math.max(2.5, Math.round(r * 0.09)), "#FFF0B5", outlineHex);
}

/**
 * Draw subtle SCHEMATIC / citation honesty tag (strictly >= 24px @ 1080p via scale=1, tall=true).
 */
export function drawSchematicBadge(fb, x, y, text = "SCHEMATIC", opts = {}) {
  const { align = "left", color = "#E8D0B0", bgHex = "#1A0E10", borderHex = "#734B3E" } = opts;
  const charW = 6;
  const tw = text.length * charW;
  const bw = tw + 10;
  const bh = 14;
  const bx = align === "center" ? Math.round(x - bw / 2) : align === "right" ? Math.round(x - bw) : Math.round(x);
  const by = Math.round(y);
  fb.fillRect(bx - 1, by - 1, bw + 2, bh + 2, "#0B0709");
  fb.fillRect(bx, by, bw, bh, bgHex);
  fb.strokeRect1px(bx, by, bw, bh, borderHex);
  drawPixelText(fb, text, bx + bw / 2, by + 3, {
    scale: 1,
    tall: true,
    color,
    outlineColor: "#0B0709",
    align: "center",
  });
}

/**
 * Draw the complete Frame 0 / Loop-Closure Cozy Bedroom Composition.
 * Shared verbatim by scene-hook (0.0s) and scene-payoff (35.2–38.4s) so loop seam is pixel-perfect!
 */
export function drawOpeningNightstandScene(fb, tGlobal, dur, opts = {}) {
  const {
    cam = null,
    dawn = 0.16,
    timeStr = "06:59",
    awake = 1.0,
    happy = false,
    lookX = 0.92,
    lookY = 0.18,
    switchOff = false,
    handReach = 0,
    handRetractOffset = 0,
    clickSparks = 0,
    tremblePhase = 0,
    ledMode = "red",
  } = opts;

  const phase = (tGlobal / Math.max(0.01, dur)) * Math.PI * 2;
  // Exact 32 half-cycles over 38.4s (every 1.2s = 2 beats @ 100 BPM) -> periodic at loop boundary!
  const colonOn = Math.floor((tGlobal / dur) * 32) % 2 === 0;

  drawBedroomBackdrop(fb, tGlobal, dur, { dawn, cam, splitFurniture: true });

  // Warm brass wall sconce lamp mounted cleanly above headboard on left wall (subtle breathing candle halo)
  const lampX = cam ? cam.tx(32) : 32;
  const lampY = cam ? cam.ty(350) : 350;
  const lampS = cam ? cam.zoom : 1.0;
  if (lampX > -40 && lampX < fb.w + 40) {
    fb.fillRect(lampX - Math.round(14 * lampS), lampY + Math.round(12 * lampS), Math.round(14 * lampS), Math.round(5 * lampS), "#10090B");
    fb.fillRect(lampX - Math.round(12 * lampS), lampY + Math.round(13 * lampS), Math.round(12 * lampS), Math.round(3 * lampS), "#A87E52");
    for (let dy = 0; dy < Math.round(24 * lampS); dy++) {
      const f = dy / Math.max(1, 24 * lampS);
      const hw = Math.round(lerp(9, 17, f) * lampS);
      fb.fillRect(lampX - hw - 1, lampY - Math.round(10 * lampS) + dy, hw * 2 + 2, 1, "#10090B");
      fb.fillRect(lampX - hw, lampY - Math.round(10 * lampS) + dy, hw * 2, 1, f > 0.7 ? "#DBB267" : "#F2D69B");
    }
    const glowPulse = 0.21 + 0.07 * Math.sin(phase * 12);
    fb.drawBayerRadialGlow(lampX, lampY + Math.round(16 * lampS), Math.round((36 + 4 * Math.sin(phase * 12)) * lampS), "#FDD13F", glowPulse, false);
  }

  // Sleeper tucked in matte quilted bed (left zone) looking right at the 06:59 alarm clock on nightstand
  const slX = cam ? cam.tx(96) : 96;
  const slY = cam ? cam.ty(444) : 444;
  const clockX = cam ? cam.tx(262) : 262;
  const clockY = cam ? cam.ty(456) : 456;
  const sc = cam ? cam.zoom : 1.0;

  // Bedside retro alarm clock sitting cleanly on the stepped right wooden nightstand
  drawBedsideClock(fb, clockX, clockY, 0.9 * sc, {
    timeStr,
    colonOn,
    switchOff,
    tremblePhase,
    ledMode,
    t: tGlobal,
  });

  // Draw sleeper after clock so high-arcing arm reaches cleanly over left bell to flip switch OFF!
  drawSleeperCharacter(fb, slX, slY, {
    t: tGlobal,
    dur,
    awake,
    happy,
    lookX,
    lookY,
    scale: 1.02 * sc,
    fullBed: true,
    handReach,
    clickSparks,
    handTargetX: clockX - Math.round((8 + handRetractOffset * 14) * sc),
    handTargetY: clockY - Math.round((46 + handRetractOffset * 12) * sc),
  });
}
