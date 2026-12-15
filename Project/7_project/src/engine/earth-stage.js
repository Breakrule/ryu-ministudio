/**
 * Project 7 — Bespoke 16-Bit Cosmic & Planetary Pixel Art Library (v2 Revision)
 * "What If Earth Spun Faster Every 5 Seconds?"
 *
 * Pure deterministic drawing functions on 360x640 PixelBuffer:
 *  - Abyssal oceanicMap parallax starfield & drifting periodic Bayer nebula (0px loop seam)
 *  - Prograde spherical-projected rotating 16-bit Pixel Earth with quadratic halo falloff,
 *    dramatic pole-to-equator ocean flooding (smooth Bayer latitude blend), Jupiter-style
 *    Coriolis storm bands, and equatorial stress fissures
 *  - Two-pass (back + front) prograde stylized Saturn-like pixel water & rock debris ring
 *  - Safe-zone-locked 5-Second Boost Timer & Equatorial Speedometer HUD (scale=2 KM/H, x<=292, y<=514)
 *  - Shared live equatorial shoreline diorama (14X 23 KG / 0.3 G -> 17X 00 KG / 0.0 G)
 *  - Anti-twinned stylized pixel astronaut, big scale=2 weight scale, & crisp pixel chevrons
 */

import {
  VIRTUAL_W,
  VIRTUAL_H,
  bayerRampU32,
  bayerThreshold,
  clamp,
  clamp01,
  easeOutCubic,
  hexToU32,
  lerp,
  mulberry32,
  parseHex,
  springStep,
} from "./pixel-renderer.js";
import { drawPixelText } from "./pixel-font.js";
import { drawSpeechBubble } from "./ui-widgets.js";

export const ORBIT_CY = 314;

/** Smooth continuous RGB hex color interpolation (eliminates 1-frame binary palette snaps!). */
function lerpHex(hexA, hexB, t) {
  const f = clamp01(t);
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const r = Math.round(lerp(r1, r2, f));
  const g = Math.round(lerp(g1, g2, f));
  const b = Math.round(lerp(b1, b2, f));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase()}`;
}

/**
 * Exact monotonic closed-form integral of a fast-attack pulse boost.
 * Guarantees 0 teleport at t === beatT and strictly non-negative velocity (never reverses!).
 */
export function integratedPulse(t, beatT, dur, totalExtra) {
  if (t <= beatT) return 0;
  const u = clamp01((t - beatT) / Math.max(0.01, dur));
  return totalExtra * (1 - Math.pow(1 - u, 2.8));
}

export const EARTH_RAMPS = {
  ocean: ["#0A2540", "#144F70", "#258AA3", "#52D1E0"],
  shallow: ["#145966", "#2591A3", "#52D1E0", "#BDF7FF"],
  land: ["#275736", "#428F4E", "#75C466", "#DEC283"],
  polar: ["#7C9EB5", "#B5D2E6", "#E1F2FC", "#FFFFFF"],
  cloud: ["#6E8CA8", "#A3C2D9", "#D6EEFF", "#FFFFFF"],
  gold: ["#7A5212", "#BA851F", "#EBBD38", "#FFF099"],
  coral: ["#7A1C28", "#BF3644", "#FF5E6C", "#FFB8BF"],
  suit: ["#667B94", "#9FB4CC", "#D8E7F5", "#FFFFFF"],
  metal: ["#28384D", "#4A6280", "#7D9AB8", "#C8DDF0"],
};

/** Crisp BOLD scale=2 pixel badge (42px @ 1080p = 14px @ 360px phone — zero squint!). */
export function drawEarthBadge(fb, x, y, text, opts = {}) {
  const { align = "left", color = "#A3DCFF", bgHex = "#0A1626", borderHex = "#2591A3" } = opts;
  const s = String(text);
  const tw = s.length * 12 - 2;
  const bw = tw + 14;
  const bh = 20;
  const bx = align === "center" ? Math.round(x - bw / 2) : align === "right" ? Math.round(x - bw) : Math.round(x);
  const by = Math.round(y);
  fb.fillRect(bx - 1, by - 1, bw + 2, bh + 2, "#060C16");
  fb.fillRect(bx, by, bw, bh, bgHex);
  fb.strokeRect1px(bx, by, bw, bh, borderHex);
  drawPixelText(fb, s, bx + bw / 2, by + 3, {
    scale: 2,
    color,
    outlineColor: "#060C16",
    align: "center",
  });
}

/**
 * Crisp outlined pixel chevron arrow (replaces flat |- / -| bars across all scenes).
 * dir: "right" | "left" | "down" | "up"
 */
export function drawPixelChevron(fb, tipX, tipY, dir = "right", opts = {}) {
  const {
    stemLen = 12,
    headSize = 5,
    color = "#FDD13F",
    hiColor = "#FFFFFF",
    outlineHex = "#060C16",
  } = opts;
  const tx = Math.round(tipX);
  const ty = Math.round(tipY);
  const s = Math.max(3, Math.round(headSize));

  if (dir === "right" || dir === "left") {
    const sign = dir === "right" ? 1 : -1;
    // Outlined stem
    if (stemLen > 0) {
      const sx = sign > 0 ? tx - stemLen - 2 : tx + 2;
      fb.fillRect(sx - 1, ty - 2, stemLen + 2, 5, outlineHex);
      fb.fillRect(sx, ty - 1, stemLen, 3, color);
      fb.fillRect(sx, ty - 1, stemLen, 1, hiColor);
    }
    // Stepped 1-vpx outlined chevron arrowhead (9-vpx tall at headSize=4..5)
    for (let i = 0; i < s; i++) {
      const x = tx - sign * i;
      const halfH = i;
      fb.fillRect(x - 1, ty - halfH - 1, 3, halfH * 2 + 3, outlineHex);
    }
    for (let i = 0; i < s; i++) {
      const x = tx - sign * i;
      const halfH = i;
      fb.fillRect(x, ty - halfH, 1, halfH * 2 + 1, i <= 1 ? hiColor : color);
    }
  } else {
    const sign = dir === "down" ? 1 : -1;
    // Outlined vertical stem
    if (stemLen > 0) {
      const sy = sign > 0 ? ty - stemLen - 2 : ty + 2;
      fb.fillRect(tx - 2, sy - 1, 5, stemLen + 2, outlineHex);
      fb.fillRect(tx - 1, sy, 3, stemLen, color);
      fb.fillRect(tx - 1, sy, 1, stemLen, hiColor);
    }
    // Stepped 1-vpx outlined vertical chevron arrowhead (9-vpx wide at headSize=5)
    for (let i = 0; i < s; i++) {
      const y = ty - sign * i;
      const halfW = i;
      fb.fillRect(tx - halfW - 1, y - 1, halfW * 2 + 3, 3, outlineHex);
    }
    for (let i = 0; i < s; i++) {
      const y = ty - sign * i;
      const halfW = i;
      fb.fillRect(tx - halfW, y, halfW * 2 + 1, 1, i <= 1 ? hiColor : color);
    }
  }
}

/** Smooth wrapped Bayer radial glow with quadratic falloff (zero wrap seam at x=0/360). */
function drawWrappedNebulaGlow(fb, cx, cy, radius, hexColor, maxStrength, exponent = 2.0) {
  const u32 = hexToU32(hexColor);
  const offsets = [0];
  if (cx - radius < 0) offsets.push(fb.w);
  if (cx + radius >= fb.w) offsets.push(-fb.w);

  const r2 = radius * radius;
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(fb.h - 1, Math.ceil(cy + radius));
  for (const oxOff of offsets) {
    const ox = cx + oxOff;
    const x0 = Math.max(0, Math.floor(ox - radius));
    const x1 = Math.min(fb.w - 1, Math.ceil(ox + radius));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      const dy2 = dy * dy;
      const row = y * fb.w;
      for (let x = x0; x <= x1; x++) {
        const dx = x - ox;
        const d2 = dx * dx + dy2;
        if (d2 >= r2) continue;
        const falloff = Math.pow(1 - Math.sqrt(d2) / radius, exponent) * maxStrength;
        if (falloff > bayerThreshold(x, y, false)) {
          fb.u32[row + x] = u32;
        }
      }
    }
  }
}

/**
 * Abyssal cosmic space backdrop with smoothly drifting periodic nebula puffs & parallax star layers.
 * 100% periodic in `tGlobal / dur` for zero-seam seamless loops & continuous astronomical motion!
 */
export function drawSpaceBackdrop(fb, tGlobal, dur, opts = {}) {
  const { alertTint = 0, speedStreaks = 0 } = opts;
  const frac = ((tGlobal / Math.max(0.01, dur)) % 1 + 1) % 1;
  const phase = frac * Math.PI * 2;

  const at = clamp01(alertTint);
  fb.fillBayerVerticalGradient(
    [
      lerpHex("#0A1526", "#131329", at),
      lerpHex("#122640", "#1F1E3D", at),
      lerpHex("#081220", "#0E1324", at),
    ],
    false,
  );

  // Smoothly drifting periodic cosmic nebula puffs (continuous alertTint color blend -> zero 33.66s snap!)
  const neb1X = (76 + frac * fb.w * 1.0) % fb.w;
  const neb2X = (272 + frac * fb.w * 2.0) % fb.w;
  const neb3X = (180 + frac * fb.w * 1.0) % fb.w;
  drawWrappedNebulaGlow(fb, neb1X, 248, 108, lerpHex("#153D5E", "#3B1E3D", at), 0.32, 2.0);
  drawWrappedNebulaGlow(fb, neb2X, 424, 114, lerpHex("#143850", "#4D2032", at), 0.28, 2.0);
  drawWrappedNebulaGlow(fb, neb3X, 340, 88, lerpHex("#184766", "#361A36", at), 0.18, 2.2);

  // 64 deterministic multi-layer parallax stars & drifting cosmic dust (exact integer wraps!)
  const rng = mulberry32(1670);
  for (let i = 0; i < 64; i++) {
    const baseX = rng() * fb.w;
    const sy = Math.floor(rng() * fb.h);
    const layer = i % 3; // 0: distant (1x wrap), 1: mid (2x wrap), 2: foreground dust (4x wrap)
    const wraps = layer === 0 ? 1 : layer === 1 ? 2 : 4;
    const sx = Math.floor((baseX + frac * fb.w * wraps) % fb.w);
    const k = 3 + (i % 5);
    const off = rng() * Math.PI * 2;
    const tw = Math.sin(phase * k + off);

    if (layer === 2) {
      // Soft foreground drifting stardust motes (gives rich depth & smooth frame delta)
      const dustU = hexToU32(i % 6 === 2 ? "#7ACCE0" : "#4A789C");
      fb.setPixel(sx, sy, dustU);
      fb.setPixel((sx + 1) % fb.w, sy, hexToU32("#264966"));
      continue;
    }

    const colHex = i % 7 === 0 ? "#FDD13F" : i % 5 === 0 ? "#A3DCFF" : "#E8F5FF";
    if (tw > -0.35) {
      fb.setPixel(sx, sy, hexToU32(colHex));
      if (tw > 0.65 && i % 4 === 0) {
        const dim = hexToU32("#5A82A6");
        fb.setPixel(sx - 1, sy, dim);
        fb.setPixel(sx + 1, sy, dim);
        fb.setPixel(sx, sy - 1, dim);
        fb.setPixel(sx, sy + 1, dim);
      }
    }
  }

  // Optional subtle horizontal kinetic warp stars during hyper-spin boosts
  if (speedStreaks > 0.05) {
    const srng = mulberry32(28400);
    const count = Math.round(14 * clamp01(speedStreaks));
    for (let i = 0; i < count; i++) {
      const y = 192 + Math.floor(srng() * 310);
      const len = 8 + Math.floor(srng() * 18 * speedStreaks);
      const speed = 140 + srng() * 180;
      const x = Math.floor(((srng() * fb.w + tGlobal * speed) % (fb.w + len)) - len);
      fb.fillRect(x, y, len, 1, i % 3 === 0 ? "#FDD13F" : "#52D1E0");
    }
  }
}

/** Smooth deterministic multi-octave continent height field on sphere (lon, lat). */
function sampleContinent(lon, lat) {
  const c1 = Math.sin(lon * 2.0 + 0.5) * Math.cos(lat * 2.1 - 0.2);
  const c2 = Math.sin(lon * 3.0 - 1.4) * Math.sin(lat * 2.8 + 0.6) * 0.55;
  const c3 = Math.cos(lon * 5.0 + lat * 3.2) * 0.25;
  const c4 = Math.sin(lon * 7.0 - lat * 5.0) * 0.12;
  return c1 + c2 + c3 + c4;
}

/**
 * Draw true 3D spherical-projected 16-bit Bayer-dithered prograde rotating Pixel Earth!
 */
export function drawPixelEarth(fb, cx, cy, rx, ry, opts = {}) {
  const {
    spinPhase = 0,
    oceanBulge = 0,
    stormLevel = 0,
    strainLevel = 0,
    ringActive = 0,
    outlineHex = "#060C16",
    showHalo = true,
  } = opts;

  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const oceanRamp = EARTH_RAMPS.ocean.map((h) => hexToU32(h));
  const shallowRamp = EARTH_RAMPS.shallow.map((h) => hexToU32(h));
  const landRamp = EARTH_RAMPS.land.map((h) => hexToU32(h));
  const polarRamp = EARTH_RAMPS.polar.map((h) => hexToU32(h));
  const cloudRamp = EARTH_RAMPS.cloud.map((h) => hexToU32(h));
  const strainU = hexToU32("#FDD13F");
  const strainCoreU = hexToU32("#FFF7C2");
  const outU = hexToU32(outlineHex);
  const rimU = hexToU32(strainLevel > 0.4 ? "#FDD13F" : "#52D1E0");

  // Tighter elliptical quadratic atmospheric Bayer glow halo (clipped > 0.06 -> zero sparse speckled red dots!)
  if (showHalo) {
    const haloRx = rx * 1.24;
    const haloRy = ry * 1.28;
    const haloU = hexToU32(strainLevel > 0.45 ? "#FF5E6C" : "#2591A3");
    const hx0 = Math.max(0, Math.floor(ox - haloRx));
    const hx1 = Math.min(fb.w - 1, Math.ceil(ox + haloRx));
    const hy0 = Math.max(0, Math.floor(oy - haloRy));
    const hy1 = Math.min(fb.h - 1, Math.ceil(oy + haloRy));
    const ihrx = 1 / Math.max(1, haloRx);
    const ihry = 1 / Math.max(1, haloRy);
    for (let y = hy0; y <= hy1; y++) {
      const eny = (y - oy) * ihry;
      const eny2 = eny * eny;
      const row = y * fb.w;
      for (let x = hx0; x <= hx1; x++) {
        const enx = (x - ox) * ihrx;
        const ed2 = enx * enx + eny2;
        if (ed2 >= 1) continue;
        const falloff = Math.pow(1 - Math.sqrt(ed2), 2.3) * 0.28;
        if (falloff > 0.06 && falloff > bayerThreshold(x, y, false)) {
          fb.u32[row + x] = haloU;
        }
      }
    }
  }

  const x0 = Math.max(0, Math.floor(ox - rx - 3));
  const x1 = Math.min(fb.w - 1, Math.ceil(ox + rx + 3));
  const y0 = Math.max(0, Math.floor(oy - ry - 3));
  const y1 = Math.min(fb.h - 1, Math.ceil(oy + ry + 3));

  const irx = 1 / Math.max(1, rx);
  const iry = 1 / Math.max(1, ry);
  const orx = 1 / Math.max(1, rx + 1.35);
  const ory = 1 / Math.max(1, ry + 1.35);

  // Normalized sunlight vector (crisp upper-left orbital illumination)
  const lx = -0.44;
  const ly = -0.3;
  const lz = 0.846;

  for (let y = y0; y <= y1; y++) {
    const dy = y - oy;
    const ny = dy * iry;
    const row = y * fb.w;
    for (let x = x0; x <= x1; x++) {
      const dx = x - ox;
      const nx = dx * irx;
      const r2 = nx * nx + ny * ny;
      if (r2 <= 1) {
        const nz = Math.sqrt(Math.max(0, 1 - r2));
        const ndotl = clamp01(nx * lx + ny * ly + nz * lz);
        const shade = clamp01(ndotl * 0.86 + 0.14);

        // Crisp 2-vpx sunlit turquoise/gold atmospheric limb rim
        if (r2 > 0.91 && ndotl > 0.25) {
          fb.u32[row + x] = rimU;
          continue;
        }

        // PROGRADE rotation (West -> East = left-to-right across the front hemisphere!)
        const lon = Math.atan2(nx, nz) - spinPhase;
        const lat = Math.asin(clamp(ny, -1, 1));
        const absLat = Math.abs(lat);

        // Equatorial ocean migration: high oceanBulge floods >=85% of equatorial land
        // while draining poles to expose vast polar mega-continents!
        const eqWeight = Math.exp(-(absLat * absLat) / 0.32);
        const landThresh = 0.14 + oceanBulge * (1.45 * eqWeight - 0.42 * (1 - eqWeight));

        // 1. Base surface with smooth Bayer-blended equatorial shallow ocean band (no hard stripe!)
        let col;
        if (absLat > 1.24 - oceanBulge * 0.08 && ringActive < 0.4) {
          col = bayerRampU32(polarRamp, shade, x, y, false);
        } else {
          const h = sampleContinent(lon, lat);
          if (h > landThresh) {
            const landShade = clamp01(shade * 0.92 + (h - landThresh) * 0.3);
            col = bayerRampU32(landRamp, landShade, x, y, false);
          } else {
            const shallowMix = clamp01(oceanBulge * eqWeight * 1.15);
            const useShallow = shallowMix > bayerThreshold(x, y, false);
            col = bayerRampU32(useShallow ? shallowRamp : oceanRamp, shade, x, y, false);
          }
        }

        // 2. Coriolis superstorm horizontal zonal bands & prograde spiral eddies
        if (stormLevel > 0.04) {
          const bandFreq = lerp(5.0, 15.0, stormLevel);
          const bandWave = Math.sin(lat * bandFreq + Math.sin(lon * 2.0 - spinPhase * 0.4) * (1.2 - stormLevel * 0.8));
          const swirl = Math.cos(lon * 4.0 - spinPhase * 1.2 + lat * 6.0);
          const cloudMask = bandWave * 0.65 + swirl * 0.35;
          if (cloudMask > lerp(0.86, 0.28, stormLevel)) {
            col = bayerRampU32(cloudRamp, clamp01(shade + 0.12), x, y, false);
          }
        } else {
          // Gentle calm 1X clouds
          const calmCloud = Math.sin(lon * 2.5 + 1.1) * Math.cos(lat * 3.5 + 0.4) + Math.cos(lon * 4.0 - lat * 2.0) * 0.45;
          if (calmCloud > 0.88) {
            col = bayerRampU32(cloudRamp, clamp01(shade + 0.14), x, y, false);
          }
        }

        // 3. Glowing golden equatorial stress fissures near 17X -> 20X limit
        if (strainLevel > 0.05 && absLat < 0.48) {
          const crack = Math.abs(Math.sin(lon * 7.0 + Math.sin(lat * 14.0) * 1.6) * Math.cos(lat * 9.0 + lon * 2.0));
          if (crack < 0.09 * strainLevel) {
            col = crack < 0.04 * strainLevel ? strainCoreU : strainU;
          }
        }

        fb.u32[row + x] = col;
      } else {
        const nOut = dx * dx * orx * orx + dy * dy * ory * ory;
        if (nOut <= 1) fb.u32[row + x] = outU;
      }
    }
  }
}

/**
 * Draw tilted prograde Saturn-like pixel ocean & crust debris ring around Earth.
 * Call once with `backPass = true` BEFORE drawPixelEarth, and once with `backPass = false` AFTER!
 */
export function drawPlanetaryRing(fb, cx, cy, rx, ry, ringProg, t, backPass = false) {
  const p = clamp01(ringProg);
  if (p <= 0.02) return;

  const ox = Math.round(cx);
  const oy = Math.round(cy);
  // Single linear progression (callers already ease ringProg) + strict outerRx <= 162 cap so ring NEVER clips edges!
  const innerRx = Math.min(100, lerp(rx * 1.02, rx * 1.24, p));
  const outerRx = Math.min(162, lerp(rx * 1.14, rx * 2.04, p));
  const tilt = 0.28;

  // 1. Luminous Bayer-dithered Saturn-like translucent ocean & dust ring band with Cassini gap
  const bandMinX = Math.max(0, Math.floor(ox - outerRx - 2));
  const bandMaxX = Math.min(fb.w - 1, Math.ceil(ox + outerRx + 2));
  const bandMinY = Math.max(0, Math.floor(oy - outerRx * tilt - 4));
  const bandMaxY = Math.min(fb.h - 1, Math.ceil(oy + outerRx * tilt + 4));
  const cyanU = hexToU32("#52D1E0");
  const iceU = hexToU32("#BDF7FF");
  const goldU = hexToU32("#FDD13F");
  const sandU = hexToU32("#DEC283");
  for (let y = bandMinY; y <= bandMaxY; y++) {
    const dy = y - oy;
    const isBack = dy < 0;
    if (isBack !== backPass) continue;
    const ny = dy / tilt;
    const row = y * fb.w;
    for (let x = bandMinX; x <= bandMaxX; x++) {
      const dx = x - ox;
      const dist = Math.hypot(dx, ny);
      if (dist < innerRx || dist > outerRx) continue;
      const u = (dist - innerRx) / Math.max(1, outerRx - innerRx);
      if (u > 0.52 && u < 0.6) continue;
      const edgeFade = Math.sin(u * Math.PI);
      const density = (0.34 + 0.42 * edgeFade) * p;
      if (density > bayerThreshold(x, y, false)) {
        fb.u32[row + x] = u < 0.28 ? iceU : u < 0.52 ? cyanU : u < 0.78 ? goldU : sandU;
      }
    }
  }

  // 2. Orbiting prograde discrete pixel ocean droplets & rocky crust chunks (left-to-right in front!)
  const count = 84;
  const rng = mulberry32(20267);
  for (let i = 0; i < count; i++) {
    const baseA = (i / count) * Math.PI * 2;
    const radFrac = rng();
    const speed = 2.6 - radFrac * 1.1;
    const a = baseA - t * speed; // Decreasing angle -> cos(a) increases across front (sinA > 0) = prograde!
    const sinA = Math.sin(a);
    const isBack = sinA < 0;
    if (isBack !== backPass) continue;

    const r = lerp(innerRx, outerRx, radFrac);
    const px = Math.round(ox + Math.cos(a) * r);
    const py = Math.round(oy + sinA * r * tilt + (rng() - 0.5) * 3 * p);

    const kind = i % 4;
    if (kind === 0) {
      fb.fillRect(px - 2, py - 1, 5, 3, "#060C16");
      fb.fillRect(px - 1, py - 1, 3, 2, "#DEC283");
      fb.setPixel(px - 1, py - 1, hexToU32("#FFF0B5"));
    } else if (kind === 1 || kind === 3) {
      fb.fillRect(px - 2, py, 4, 2, "#BDF7FF");
    } else {
      fb.fillRect(px - 1, py - 1, 3, 2, "#FDD13F");
    }
  }
}

/**
 * Draw orbiting 16-bit pixel Moon locked strictly to periodic integer phase for seamless loops!
 */
export function drawOrbitingMoon(fb, cx, cy, orbitRx, orbitRy, angle, backPass = false) {
  const sinA = Math.sin(angle);
  if ((sinA < 0) !== backPass) return;
  const mx = Math.round(cx + Math.cos(angle) * orbitRx);
  const my = Math.round(cy + sinA * orbitRy);
  if (mx < -16 || mx > fb.w + 16) return;
  fb.fillShadedEllipsoid(mx, my, 10, 10, EARTH_RAMPS.metal, { outlineHex: "#060C16", specularScale: 0 });
  fb.fillCircle(mx - 3, my - 2, 2, "#4A6280");
  fb.fillCircle(mx + 3, my + 2, 2.5, "#3B506B");
}

/**
 * Draw crisp safe-zone-locked 5-Second Boost Timer + Equatorial Speedometer HUD!
 * Upgraded phone readability: BOTH multiplier AND KM/H speed render at scale=2 (42px @ 1080p)!
 * Strictly inside x = 18..292, y = 456..514 (100% clear of Reels right rail & bottom chrome!).
 */
export function drawSpeedometerHud(fb, tGlobal, opts = {}) {
  const {
    multStr = "1X",
    speedStr = "1,670 KM/H",
    dayStr = "24 HR DAY",
    tierColor = "#52D1E0",
    showBoostTimer = true,
    yOffset = 0,
    xOverride = null,
    tickPulse = 0,
    forceZeroBoost = false,
  } = opts;

  const bx = xOverride !== null ? Math.round(xOverride) : 68;
  const by = Math.round(452 + yOffset);
  if (by > fb.h + 4) return;
  const bw = 224;
  const bh = 62;

  const borderHex = tickPulse > 0.15 ? "#FFF099" : tierColor;

  // Crisp metallic navy HUD console: x=68..292 -> EXACT cx=180 dead-centered AND <=292 Reels safe!
  fb.fillRect(bx - 2, by - 2, bw + 4, bh + 4, "#060C16");
  fb.fillRect(bx, by, bw, bh, "#0B1829");
  fb.strokeRect1px(bx, by, bw, bh, borderHex);
  fb.fillRect(bx + 1, by + 1, bw - 2, 2, tickPulse > 0.15 ? "#544818" : "#1A3352");

  // Left Speed Multiplier Pill (bold scale=2, 56vpx wide fits "20X+" 46vpx with 5vpx padding)
  fb.fillRect(bx + 5, by + 6, 56, 32, "#060C16");
  fb.strokeRect1px(bx + 5, by + 6, 56, 32, borderHex);
  drawPixelText(fb, multStr, bx + 33, by + 15, {
    scale: 2,
    color: tierColor,
    outlineColor: "#060C16",
    align: "center",
  });

  // Row 1 Right: Primary KM/H Speed readout at BOLD scale=2 (142vpx max fits inside 152vpx!)
  drawPixelText(fb, speedStr, bx + 67, by + 5, {
    scale: 2,
    align: "left",
    color: "#FFFFFF",
    outlineColor: "#060C16",
  });

  // Row 2 Right: Concise Day Length & Countdown BOTH at BOLD scale=2 (23vpx clear gap!)
  drawPixelText(fb, dayStr, bx + 67, by + 24, {
    scale: 2,
    align: "left",
    color: "#A3DCFF",
    outlineColor: "#060C16",
  });

  // Bottom segmented 5-second charge bar (clean empty 0% on loop return)
  if (showBoostTimer) {
    const isLoopReset = forceZeroBoost || tGlobal >= 38.05;
    const segT = isLoopReset ? 0 : ((tGlobal % 5.0) + 5.0) % 5.0;
    const secsLeft = isLoopReset ? 5 : Math.max(1, Math.ceil(5.0 - segT));
    const fillFrac = isLoopReset ? 0 : clamp01(segT / 5.0);

    drawPixelText(fb, `IN ${secsLeft}S`, bx + bw - 5, by + 24, {
      scale: 2,
      align: "right",
      color: tickPulse > 0.15 ? "#FFFFFF" : secsLeft <= 1 ? "#FDD13F" : "#A3DCFF",
      outlineColor: "#060C16",
    });

    const barX = bx + 5;
    const barY = by + 45;
    const barW = bw - 10;
    const barH = 10;
    fb.fillRect(barX - 1, barY - 1, barW + 2, barH + 2, "#060C16");
    fb.fillRect(barX, barY, barW, barH, "#13263D");
    const fw = Math.round(barW * fillFrac);
    if (fw >= 2) {
      fb.fillRect(barX, barY, fw, barH, tickPulse > 0.15 ? "#FDD13F" : tierColor);
      fb.fillRect(barX, barY, fw, 2, "#FFFFFF");
    }
    for (let s = 1; s < 5; s++) {
      fb.fillRect(barX + Math.round((barW * s) / 5), barY, 1, barH, "#060C16");
    }
  } else {
    drawPixelText(fb, "PAST 17X LIMIT", bx + bw / 2, by + 43, {
      scale: 2,
      align: "center",
      color: "#FDD13F",
      outlineColor: "#060C16",
    });
  }
}

/**
 * Draw matte stylized 16-bit pixel astronaut with anti-twinned limbs (+1.1 rad offset)
 * and wind-braced grounded stance (no pogo hop!).
 */
export function drawPixelAstronaut(fb, cx, cy, scale = 1.0, opts = {}) {
  const { floating = 0, t = 0, windGust = 0 } = opts;
  const s = scale;
  const fl = clamp01(floating);
  const leanX = fl < 0.1 ? Math.round((1.8 + windGust * 2.5 + Math.sin(t * 8.5) * 0.8) * s) : Math.round(Math.sin(t * 2.8) * 1.5 * fl * s);
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  const outHex = "#060C16";

  // Oxygen backpack behind torso
  fb.fillRect(ox + leanX - Math.round(16 * s), oy - Math.round(10 * s), Math.round(32 * s), Math.round(24 * s), outHex);
  fb.fillRect(ox + leanX - Math.round(14 * s), oy - Math.round(8 * s), Math.round(28 * s), Math.round(20 * s), "#667B94");

  // Legs: firmly planted wide stance when grounded; anti-twinned (+1.1 rad offset) playful float kick at 0G!
  const kickL = fl > 0.08 ? Math.sin(t * 7.2) * 6.5 * fl * s : 0;
  const kickR = fl > 0.08 ? Math.sin(t * 6.3 + 1.1) * 6.5 * fl * s : 0;
  const kneeDropL = fl > 0.08 ? Math.cos(t * 5.8) * 2.5 * fl * s : 0;
  const kneeDropR = fl > 0.08 ? Math.cos(t * 6.6 + 1.15) * 2.5 * fl * s : 0;
  fb.fillShadedCapsule(
    ox + leanX - Math.round(7 * s),
    oy + Math.round(11 * s),
    ox - Math.round(10 * s) + kickL,
    oy + Math.round(28 * s) + kneeDropL,
    Math.round(4.5 * s),
    EARTH_RAMPS.suit,
    { outlineHex: outHex },
  );
  fb.fillShadedCapsule(
    ox + leanX + Math.round(7 * s),
    oy + Math.round(11 * s),
    ox + Math.round(10 * s) + kickR,
    oy + Math.round(28 * s) + kneeDropR,
    Math.round(4.5 * s),
    EARTH_RAMPS.suit,
    { outlineHex: outHex },
  );
  // Boots
  fb.fillRect(ox - Math.round(15 * s) + Math.round(kickL), oy + Math.round(26 * s) + Math.round(kneeDropL), Math.round(10 * s), Math.round(6 * s), "#28384D");
  fb.fillRect(ox + Math.round(5 * s) + Math.round(kickR), oy + Math.round(26 * s) + Math.round(kneeDropR), Math.round(10 * s), Math.round(6 * s), "#28384D");

  // Matte torso suit + teal chest telemetry strip
  fb.fillShadedEllipsoid(ox + leanX, oy + Math.round(2 * s), Math.round(13 * s), Math.round(15 * s), EARTH_RAMPS.suit, { outlineHex: outHex, specularScale: 0 });
  fb.fillRect(ox + leanX - Math.round(6 * s), oy - Math.round(2 * s), Math.round(12 * s), Math.round(7 * s), "#2591A3");
  fb.fillRect(ox + leanX - Math.round(4 * s), oy, Math.round(3 * s), Math.round(3 * s), "#FDD13F");
  fb.fillRect(ox + leanX + Math.round(1 * s), oy, Math.round(3 * s), Math.round(3 * s), "#58F07A");

  // Arms: asymmetric wind-bracing when grounded; anti-twinned (+1.15 rad) buoyant reach when floating!
  const armLiftL = lerp(7, -15, fl) * s + (fl > 0.08 ? Math.sin(t * 5.9) * 4.5 * fl * s : -windGust * 3 * s);
  const armLiftR = lerp(3, -10, fl) * s + (fl > 0.08 ? Math.sin(t * 6.8 + 1.15) * 4.5 * fl * s : windGust * 2 * s);
  fb.fillShadedCapsule(
    ox + leanX - Math.round(12 * s),
    oy - Math.round(3 * s),
    ox + leanX - Math.round(22 * s),
    oy + armLiftL,
    Math.round(4 * s),
    EARTH_RAMPS.suit,
    { outlineHex: outHex },
  );
  fb.fillShadedCapsule(
    ox + leanX + Math.round(12 * s),
    oy - Math.round(3 * s),
    ox + leanX + Math.round(22 * s),
    oy + armLiftR,
    Math.round(4 * s),
    EARTH_RAMPS.suit,
    { outlineHex: outHex },
  );

  // Matte helmet + golden reflective pixel visor
  const hy = oy - Math.round(20 * s);
  fb.fillShadedEllipsoid(ox + leanX, hy, Math.round(16 * s), Math.round(15 * s), EARTH_RAMPS.suit, { outlineHex: outHex, specularScale: 0 });
  fb.fillShadedEllipsoid(ox + leanX + Math.round(1 * s), hy + Math.round(1 * s), Math.round(11.5 * s), Math.round(8.5 * s), EARTH_RAMPS.gold, { outlineHex: outHex, specularScale: 0.24 });
}

/** Draw chunky retro metallic equatorial weight scale displaying BOLD scale=2 KG readout! */
export function drawWeightScale(fb, cx, cy, kgStr, opts = {}) {
  const { accentHex = "#52D1E0" } = opts;
  const ox = Math.round(cx);
  const oy = Math.round(cy);
  // Top weigh pad
  fb.fillRect(ox - 34, oy - 6, 68, 7, "#060C16");
  fb.fillRect(ox - 32, oy - 5, 64, 5, "#7D9AB8");
  fb.fillRect(ox - 32, oy - 5, 64, 2, "#C8DDF0");
  // Heavy base housing + wide recessed scale=2 digital KG screen (42px @ 1080p!)
  fb.fillRect(ox - 44, oy, 88, 32, "#060C16");
  fb.fillRect(ox - 42, oy + 2, 84, 28, "#28384D");
  fb.strokeRect1px(ox - 42, oy + 2, 84, 28, "#7D9AB8");
  fb.fillRect(ox - 36, oy + 6, 72, 20, "#081220");
  drawPixelText(fb, kgStr, ox, oy + 9, {
    scale: 2,
    color: accentHex,
    outlineColor: "#060C16",
    align: "center",
  });
}

/**
 * Shared Equatorial Shoreline Diorama (14X 23 KG / 0.3 G -> 17X 00 KG / 0.0 G).
 * Shared verbatim by scene-storms's live 19.60->20.00s iris dive (zero blank frames!)
 * and scene-weightless (20.00->29.15s)!
 */
/**
 * Draw ONLY the shoreline world (sky, sun, wind, full-depth ocean, pier, scale, astronaut).
 * Separated from drawShorelineUi so scene-weightless can cleanly alpha-fade UI in place (0 edge clip!).
 */
export function drawShorelineWorld(fb, tLocal, tGlobal, opts = {}) {
  const {
    cam = null,
    is17x = false,
    floatP = 0,
    boost14xT = 20.0,
    boost17xT = 25.0,
    windTickT = 22.5,
    floatLiftT = 25.6,
  } = opts;

  const surge2P = easeOutCubic(clamp01((tGlobal - windTickT) / 0.45));
  const windGust = !is17x && tGlobal >= windTickT && tGlobal < windTickT + 0.48
    ? Math.pow(1 - clamp01((tGlobal - windTickT) / 0.48), 1.8)
    : 0;
  const liftBurstP = is17x && tGlobal >= floatLiftT && tGlobal < floatLiftT + 0.75
    ? clamp01((tGlobal - floatLiftT) / 0.75)
    : 0;

  // Piecewise-continuous monotonic phase displacements across 20.0 -> 25.0 -> 29.15s (ZERO teleports!)
  const t25 = boost17xT - boost14xT;
  const sunDisp = tGlobal < boost17xT ? tLocal * 155 : t25 * 155 + (tGlobal - boost17xT) * 260;
  const windDisp =
    (tGlobal < boost17xT ? tLocal * 210 : t25 * 210 + (tGlobal - boost17xT) * 310) +
    integratedPulse(tGlobal, windTickT, 0.48, 88);
  const dropDisp = tGlobal < boost17xT ? tLocal * 24 : t25 * 24 + (tGlobal - boost17xT) * 56;

  // 1. Equatorial Shoreline Sky (continuous RGB interpolation across surge2P -> ZERO 22.6s QA pop!)
  const skyMix = is17x ? 0.35 : surge2P;
  fb.fillBayerVerticalGradient(
    [
      lerpHex("#0C1D33", "#081326", skyMix),
      lerpHex("#1D4466", "#163152", skyMix),
      lerpHex("#2B6A7D", "#2D5F78", skyMix),
    ],
    false,
  );

  // Racing Sun arcing physically East-to-West (right-to-left across equatorial sky! Zero 25.0s jump!)
  const sunX = Math.round(390 - ((((sunDisp) % 420) + 420) % 420));
  fb.drawBayerRadialGlow(sunX, 232, 34, "#FDD13F", 0.34, false);
  fb.fillCircle(sunX, 232, 11, "#FFF099", "#060C16");

  // Supersonic horizontal wind streaks STRICTLY below SCHEMATIC badge (continuous count/thickness!)
  const wrng = mulberry32(1417);
  const streakCount = is17x ? 28 : Math.round(lerp(14, 30, surge2P));
  for (let i = 0; i < streakCount; i++) {
    const wy = 216 + Math.floor(wrng() * 148);
    const wlen = (16 + Math.floor(wrng() * 28)) + Math.round((surge2P * 14) + windGust * 14);
    const span = fb.w + wlen;
    const wx = Math.floor((((wrng() * 400 + windDisp) % span) + span) % span - wlen);
    const thick = (i >= 18 && surge2P > 0.7) ? 2 : 1;
    fb.fillRect(wx, wy, wlen, thick, i % 3 === 0 ? "#FFFFFF" : i % 2 === 0 ? "#BDF7FF" : "#52D1E0");
  }

  // 2. Full-depth Churning Equatorial Ocean (swells smoothly 10 vpx higher across 22.5->23.0s -> zero snap!)
  const oceanY = Math.round(lerp(378, 368, is17x ? 1 : surge2P));
  const shallowRamp = EARTH_RAMPS.shallow.map((h) => hexToU32(h));
  const deepRamp = ["#06111F", "#0A2036", "#103954", "#1B667A"].map((h) => hexToU32(h));
  for (let y = oceanY; y < fb.h; y++) {
    const row = y * fb.w;
    if (y < 462) {
      const f = clamp01((y - oceanY) / 88);
      for (let x = 0; x < fb.w; x++) {
        const wave = Math.sin((x + tLocal * 120) * 0.14 + y * 0.2) * (0.12 + surge2P * 0.06);
        fb.u32[row + x] = bayerRampU32(shallowRamp, clamp01(0.75 - f * 0.58 + wave), x, y, false);
      }
    } else {
      const df = clamp01((y - 462) / (fb.h - 462));
      for (let x = 0; x < fb.w; x++) {
        const swell = Math.sin((x + tLocal * 75) * 0.09 + y * 0.12) * 0.07;
        fb.u32[row + x] = bayerRampU32(deepRamp, clamp01(0.82 - df * 0.78 + swell), x, y, false);
      }
    }
  }
  fb.fillRect(0, oceanY, fb.w, Math.round(lerp(2, 4, is17x ? 0.5 : surge2P)), "#BDF7FF");
  // Smoothly emerging surging whitecap foam across 22.5->23.0s (no binary threshold pop!)
  const crestCount = !is17x ? Math.round(10 * surge2P) : 0;
  if (crestCount > 0) {
    const crng = mulberry32(2250);
    for (let c = 0; c < crestCount; c++) {
      const cx = Math.floor((((crng() * 320 + windDisp * 0.55) % 340) + 340) % 340);
      const cw = Math.round((12 + Math.floor(crng() * 18)) * surge2P);
      fb.fillRect(cx, oceanY - 2, cw, 3, "#FFFFFF");
      fb.fillRect(cx + 3, oceanY - 4, Math.max(4, cw - 6), 2, "#BDF7FF");
    }
  }

  // Grounded Coastal Stone Observation Pier + High-Contrast Recessed EQUATOR Plate (matches FACTS.md:17!)
  fb.fillRect(34, 444, 24, fb.h - 444, "#060C16");
  fb.fillRect(37, 444, 18, fb.h - 444, "#1C2B3D");
  fb.fillRect(37, 444, 4, fb.h - 444, "#324861");
  fb.fillRect(144, 444, 24, fb.h - 444, "#060C16");
  fb.fillRect(147, 444, 18, fb.h - 444, "#1C2B3D");
  fb.fillRect(147, 444, 4, fb.h - 444, "#324861");
  fb.fillRect(24, 410, 158, 42, "#060C16");
  fb.fillRect(26, 412, 154, 38, "#3B4F66");
  fb.fillRect(26, 412, 154, 4, "#7D9AB8");
  fb.fillRect(26, 444, 154, 6, "#243447");
  fb.fillRect(54, 421, 98, 22, "#132030");
  fb.strokeRect1px(54, 421, 98, 22, "#5E7B99");
  drawPixelText(fb, "EQUATOR", 103, 425, {
    scale: 2,
    color: "#E8F5FF",
    outlineColor: "#060C16",
    align: "center",
  });

  // Low-gravity 0.3 G physical prop on right edge of pier: chunky stylized telemetry crate!
  // Rests flat 20.0->22.5s; at 22.5s wave slam, gets lofted high in slow 0.3 G hang-time arc (y~318) before
  // settling gently back at 24.4s; at 17X (0.0 G) drifts freely skyward alongside astronaut!
  const crateBaseX = 166;
  const crateBaseY = 398;
  let crateY = crateBaseY;
  let crateX = crateBaseX;
  if (is17x) {
    crateY = Math.round(lerp(crateBaseY, 278, floatP) + Math.cos(tLocal * 3.1) * 5 * floatP);
    crateX = Math.round(crateBaseX + Math.sin(tLocal * 2.2) * 6 * floatP);
  } else if (tGlobal >= windTickT && tGlobal < windTickT + 1.9) {
    // Slow parabolic 0.3 G hang-time arc peaking ~76 vpx above pier around 23.45s (unmistakable at 22.8s & 23.5s!)
    const u = clamp01((tGlobal - windTickT) / 1.9);
    const arc = Math.sin(u * Math.PI);
    crateY = Math.round(crateBaseY - 72 * Math.pow(arc, 0.85));
    crateX = Math.round(crateBaseX + Math.sin(u * Math.PI * 2) * 5);
  }
  fb.fillRect(crateX - 11, crateY - 10, 22, 20, "#060C16");
  fb.fillRect(crateX - 9, crateY - 8, 18, 16, "#BA851F");
  fb.fillRect(crateX - 9, crateY - 8, 18, 4, "#FDD13F");
  fb.fillRect(crateX - 7, crateY - 2, 14, 8, "#28384D");
  fb.fillRect(crateX - 5, crateY, 4, 4, "#52D1E0");
  fb.fillRect(crateX + 1, crateY, 4, 4, "#FF5E6C");

  // Pier-side splash plumes & slow-arcing 0.3 G spray droplets peaking near y=300 on windTick (22.5s)!
  if (!is17x && surge2P > 0.05) {
    const sp = Math.abs(Math.sin(tLocal * 7.0));
    const rBig = Math.max(1, Math.round(4 * surge2P));
    const rSm = Math.max(1, Math.round(3 * surge2P));
    fb.fillCircle(24, oceanY - Math.round((4 + sp * 10) * surge2P), rBig, "#FFFFFF", "#52D1E0");
    fb.fillCircle(18, oceanY - Math.round((2 + sp * 6) * surge2P), rSm, "#BDF7FF");
    fb.fillCircle(184, oceanY - Math.round((4 + (1 - sp) * 10) * surge2P), rBig, "#FFFFFF", "#52D1E0");
    fb.fillCircle(190, oceanY - Math.round((2 + (1 - sp) * 6) * surge2P), rSm, "#BDF7FF");
  }

  // Slow-arcing 0.3 G droplets rise to ~y=302 after 22.5s wave slam (vs low 356 before 22.5s); full sky lift at 17X!
  const drng = mulberry32(981);
  const dropCount = is17x ? 22 : Math.round(lerp(8, 20, surge2P));
  for (let d = 0; d < dropCount; d++) {
    const dx = 18 + Math.floor(drng() * 270);
    const maxH = 156;
    const dy = oceanY + 4 - Math.round((((dropDisp + drng() * maxH) % maxH) + maxH) % maxH);
    const minVisibleY = is17x ? 216 : Math.round(lerp(356, 302, surge2P));
    if (dy >= minVisibleY) {
      fb.fillCircle(dx, dy, is17x ? 3 : surge2P > 0.5 && d % 3 === 0 ? 3 : 2, "#BDF7FF", "#060C16");
    }
  }
  if (liftBurstP > 0.01 && liftBurstP < 0.99) {
    const brng = mulberry32(2560);
    for (let b = 0; b < 12; b++) {
      const bx = 30 + Math.floor(brng() * 180);
      const by = Math.round(lerp(376, 232 + brng() * 50, easeOutCubic(liftBurstP)));
      fb.fillCircle(bx, by, 3, "#FFFFFF", "#2591A3");
    }
  }

  // 3. Retro Equatorial Weight Scale + Astronaut (strictly monotonic: 55 KG during <20.0s iris ->
  //    unitless transit roll 20.00->20.24s -> locked 23 KG BEFORE 20.30s beat frame -> 00 KG at 17X!)
  const scaleX = cam ? cam.tx(102) : 102;
  const scaleY = cam ? cam.ty(390) : 390;
  let kgStr = "23 KG";
  if (is17x) {
    kgStr = "00 KG";
  } else if (tGlobal < boost14xT) {
    kgStr = "55 KG";
  } else if (tGlobal < boost14xT + 0.24) {
    const rp = easeOutCubic(clamp01((tGlobal - boost14xT) / 0.24));
    kgStr = `${Math.round(lerp(55, 23, rp))}`;
  }
  drawWeightScale(fb, scaleX, scaleY, kgStr, {
    accentHex: is17x ? "#BDF7FF" : "#FDD13F",
  });

  const astroBaseY = scaleY - 41;
  const liftY = is17x ? lerp(0, -42, floatP) + Math.sin(tLocal * 3.8) * 3.5 * floatP : 0;
  drawPixelAstronaut(fb, scaleX, astroBaseY + liftY, 1.28, {
    floating: is17x ? floatP : 0,
    t: tLocal,
    windGust: is17x ? 0 : Math.max(windGust, surge2P * 1.65),
  });

  return { astroY: astroBaseY + liftY };
}

/**
 * Draw shoreline UI widgets (0.0 G! bubble, GRAV VS SPIN meter, SCHEMATIC badge, speedometer).
 * Kept cleanly clear of every world element: SCHEMATIC y=190..210, 0.0 G! y=222..246 (12vpx gap!),
 * GRAV VS SPIN x=202..292 (8vpx clear of 0.0 G! right edge 194!).
 */
export function drawShorelineUi(fb, tLocal, tGlobal, opts = {}) {
  const {
    is17x = false,
    boost17xT = 25.0,
    floatLiftT = 25.6,
    uiEnterP = 1,
    uiExitP = 0,
    forceZeroBoost = false,
  } = opts;

  const slide = Math.max(clamp01(uiExitP), 1 - clamp01(uiEnterP));

  // Right-side GRAV vs SPIN Tug-of-War Meter strictly inside x = 198..292 (94 vpx wide, generous padding!)
  // Redundant 0.0 G! speech bubble removed so 25.6s upward droplet burst + floating astronaut own the stage cleanly!
  const meterShift = Math.round(slide * 165);
  if (meterShift < 155) {
    const mx = 198 + meterShift;
    const my = 212;
    const mw = 94;
    const mh = 198;
    fb.fillRect(mx - 2, my - 2, mw + 4, mh + 4, "#060C16");
    fb.fillRect(mx, my, mw, mh, "#0A1626");
    fb.strokeRect1px(mx, my, mw, mh, is17x ? "#52D1E0" : "#FDD13F");

    drawPixelText(fb, "GRAV", mx + mw / 2, my + 5, {
      scale: 2,
      color: "#52D1E0",
      outlineColor: "#060C16",
    });
    drawPixelText(fb, "VS SPIN", mx + mw / 2, my + 23, {
      scale: 2,
      color: "#FDD13F",
      outlineColor: "#060C16",
    });

    const barTop = my + 43;
    const barMaxH = 92;
    fb.fillRect(mx + 18, barTop, 20, barMaxH, "#52D1E0");
    fb.fillRect(mx + 18, barTop, 20, 2, "#FFFFFF");

    const spinFrac = is17x
      ? lerp(0.677, 1.0, easeOutCubic(clamp01((tGlobal - boost17xT) / 0.12)))
      : 0.677;
    const spinH = Math.round(barMaxH * spinFrac);
    fb.fillRect(mx + 56, barTop, 20, barMaxH, "#13263D");
    fb.fillRect(mx + 56, barTop + barMaxH - spinH, 20, spinH, "#FDD13F");
    fb.fillRect(mx + 56, barTop + barMaxH - spinH, 20, 2, "#FFFFFF");

    if (is17x && spinFrac >= 0.99) {
      fb.fillRect(mx + 12, barTop - 1, mw - 24, 2, "#FFFFFF");
    }

    drawPixelText(fb, "G", mx + 28, barTop + barMaxH + 5, { scale: 2, color: "#52D1E0", outlineColor: "#060C16" });
    drawPixelText(fb, "S", mx + 66, barTop + barMaxH + 5, { scale: 2, color: "#FDD13F", outlineColor: "#060C16" });

    if (!is17x || spinFrac >= 0.99) {
      drawPixelText(fb, is17x ? "0.0 G" : "0.3 G", mx + mw / 2, my + mh - 20, {
        scale: 2,
        color: is17x ? "#BDF7FF" : "#FDD13F",
        outlineColor: "#060C16",
      });
    }
  }

  // Anchored BOLD scale=2 SCHEMATIC badge slides cleanly UP off-top on exit (ZERO left-border CHEMATIC clip!)
  const badgeY = 190 - Math.round(slide * 230);
  if (badgeY > -24) {
    drawEarthBadge(fb, 102, badgeY, "SCHEMATIC", {
      align: "center",
      color: is17x ? "#BDF7FF" : "#A3DCFF",
      borderHex: is17x ? "#52D1E0" : "#2591A3",
    });
  }

  // Speedometer console (slides cleanly downward off-screen on exit!)
  drawSpeedometerHud(fb, tGlobal, {
    multStr: is17x ? "17X" : "14X",
    speedStr: is17x ? "28,400 KM/H" : "23,380 KM/H",
    dayStr: is17x ? "84 MIN" : "1.7 HR",
    tierColor: is17x ? "#52D1E0" : "#FDD13F",
    yOffset: Math.round(slide * 195),
    forceZeroBoost,
  });
}

/** Combined shoreline stage helper (supports hideUi for scene-storms live iris dive). */
export function drawShorelineStage(fb, tLocal, tGlobal, opts = {}) {
  drawShorelineWorld(fb, tLocal, tGlobal, opts);
  if (!opts.hideUi) {
    drawShorelineUi(fb, tLocal, tGlobal, opts);
  }
}

/**
 * Shared Frame 0 / Loop-Closure 1X Orbital Earth composition.
 * Shared verbatim by scene-baseline (0.0s) and scene-payoff (37.2–40.0s) for 0px loop seam!
 */
export function drawBaselineEarthStage(fb, tGlobal, dur, opts = {}) {
  const {
    cam = null,
    spinRate = 1.0,
    oceanBulge = 0,
    stormLevel = 0,
    strainLevel = 0,
    rx = 86,
    ry = 86,
    showMoon = true,
    moonOrbitScale = 1.0,
    showBoostHud = true,
    showSpinChevrons = true,
    chargeGlow = 0,
    hudOpts = {},
  } = opts;

  // Exact integer periodic phase so Frame 2399 -> Frame 0 wraps with zero jump!
  const frac = ((tGlobal / Math.max(0.01, dur)) % 1 + 1) % 1;
  const phase = frac * Math.PI * 2;
  const earthX = cam ? cam.tx(180) : 180;
  const earthY = cam ? cam.ty(ORBIT_CY) : ORBIT_CY;
  const erx = cam ? Math.round(cam.tr(rx)) : rx;
  const ery = cam ? Math.round(cam.tr(ry)) : ry;
  // Prograde Moon: 4 exact full left-to-right front orbits over 40.0s!
  const moonAngle = -phase * 4.0 + 2.55;
  const moonRx = Math.round(erx * 1.54 * moonOrbitScale);
  const moonRy = Math.round(ery * 0.48 * moonOrbitScale);

  drawSpaceBackdrop(fb, tGlobal, dur, { alertTint: strainLevel, speedStreaks: Math.max(0, (spinRate - 2) / 14) });

  // Faint elliptical moon orbit path + back-pass Moon
  if (showMoon) {
    fb.drawDottedEllipse(earthX, earthY, moonRx, moonRy, "#244A6E", 48, 0, false);
    drawOrbitingMoon(fb, earthX, earthY, moonRx, moonRy, moonAngle, true);
  }

  // Subtle anticipation charge glow right before 5.0s boost (4.65 -> 5.00s)
  if (chargeGlow > 0.02) {
    fb.drawBayerRadialGlow(earthX, earthY, Math.round(erx * (1.28 + chargeGlow * 0.32)), "#FDD13F", 0.34 * chargeGlow, false);
  }

  // Prograde rotating 16-bit Pixel Earth (12 exact full turns over 40.0s at 1X -> lively & exact loop!)
  const spinPhase = phase * 12.0 * spinRate;
  drawPixelEarth(fb, earthX, earthY, erx, ery, {
    spinPhase,
    oceanBulge,
    stormLevel,
    strainLevel,
  });

  // Smooth prograde equatorial rotation-direction chevrons (tighter ry=0.10 & +1.75 rad clears Moon at 1.5s!)
  if (showSpinChevrons) {
    const chevOrbitRx = Math.round(erx * 1.24);
    const chevOrbitRy = Math.round(ery * 0.1);
    for (let i = 0; i < 2; i++) {
      const ca = -phase * 12.0 + i * Math.PI + 1.75;
      if (Math.sin(ca) > 0.05) {
        const cx = Math.round(earthX + Math.cos(ca) * chevOrbitRx);
        const cy = Math.round(earthY + Math.sin(ca) * chevOrbitRy);
        drawPixelChevron(fb, cx + 6, cy, "right", {
          stemLen: 10,
          headSize: 4,
          color: chargeGlow > 0.1 ? "#FDD13F" : "#52D1E0",
          hiColor: "#FFFFFF",
        });
      }
    }
  }

  if (showMoon) {
    drawOrbitingMoon(fb, earthX, earthY, moonRx, moonRy, moonAngle, false);
  }

  if (showBoostHud) {
    drawSpeedometerHud(fb, tGlobal, hudOpts);
  }
}
