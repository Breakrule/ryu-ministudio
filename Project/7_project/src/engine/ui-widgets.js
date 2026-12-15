/**
 * 8-Bit Science Explainer — Reusable Pixel HUD & Story Widgets
 *
 * Every recurring UI primitive measured across all 7 target videos:
 * Mode A (@science_in_8bit):
 * - Pixel chamfered speech bubble ("NOPE!", "PHEW", "NO PROBLEM.")
 * - Pixel countdown / frequency timer ("20:00", "19", "14,000 Hz", "2 SEC")
 * - Rolling big-number counter ("0 -> 585", "30% -> 100%")
 * - 1-3 frame white X-ray flash beat
 * - Blueprint dashed/hatched region with red X
 *
 * Mode B (Medical Cutaway — How Leech Work / How Toe Nails Work):
 * - Top-left playback speed badge ("▶ SLOW", "▶▶ HR", "▶▶ DAY 3")
 * - Diagonal white/black 1-vpx leader-line callout with 3x3 square anchor
 * - Corner reticle zoom lock ("[ ]")
 * - Cyan-bordered vertical cutaway wipe viewport
 */

import { bayerThreshold, clamp01, easeOutCubic, hexToU32, lerp, parseHex } from "./pixel-renderer.js";
import { drawPixelText, measurePixelText } from "./pixel-font.js";

/**
 * Crisp Bayer-dithered dark readability band behind HUD text so headlines & counters
 * always clear >= 7:1 contrast even when bright stage visuals pass behind them.
 */
export function drawHudScrim(fb, yTop = 76, yBot = 182, opts = {}) {
  const {
    color = "#0B0D17",
    maxAlpha = 0.88,
    fadeRows = 16,
    fadeTop = true,
    borderHex = null,
    coarse = false,
  } = opts;
  const [r, g, b] = parseHex(color);
  const y0 = Math.max(0, Math.floor(yTop));
  const y1 = Math.min(fb.h, Math.ceil(yBot));
  for (let y = y0; y < y1; y++) {
    let f = 1;
    if (fadeRows > 0) {
      if (fadeTop && y - y0 < fadeRows) f = Math.min(f, (y - y0) / fadeRows);
      if (y1 - 1 - y < fadeRows) f = Math.min(f, (y1 - 1 - y) / fadeRows);
    }
    const alpha = clamp01(f) * maxAlpha;
    for (let x = 0; x < fb.w; x++) {
      if (alpha > bayerThreshold(x, y, coarse)) {
        fb.blendPixel(x, y, r, g, b, Math.min(0.95, 0.55 + alpha * 0.45));
      }
    }
  }
  if (borderHex && y1 < fb.h) {
    fb.fillRect(16, y1 - 1, fb.w - 32, 1, borderHex);
  }
}

/**
 * Chamfered pixel speech bubble (1-vpx clipped corners, crisp black outline, pixel tail).
 * Animates scale + upward rise deterministically via `popProgress` (0..1+).
 */
export function drawSpeechBubble(fb, x, y, text, opts = {}) {
  const {
    scale = 1,
    tall = scale === 1,
    bg = "#FFF7E6",
    ink = "#2E1033",
    outline = "#101322",
    tailDir = "bottom-left",
    padX = 6,
    padY = 4,
    popProgress = 1,
  } = opts;

  if (popProgress <= 0.02) return;
  const vis = Math.min(1.12, Math.max(0.05, popProgress));
  const { width: tw, height: th } = measurePixelText(text, scale, 1, tall);
  const fullW = tw + padX * 2;
  const fullH = th + padY * 2;
  const bw = Math.max(8, Math.round(fullW * Math.min(1.08, 0.35 + 0.65 * vis)));
  const bh = Math.max(8, Math.round(fullH * Math.min(1.08, 0.35 + 0.65 * vis)));
  const riseY = Math.round((1 - Math.min(1, popProgress)) * 7);
  const bx = Math.round(x - bw / 2);
  const by = Math.round(y - bh / 2 + riseY);

  const bgU = hexToU32(bg);
  const outU = hexToU32(outline);

  // Fill chamfered box (missing 4 exact corner pixels -> authentic 8-bit rounded box)
  fb.fillRect(bx + 1, by, bw - 2, bh, bgU);
  fb.fillRect(bx, by + 1, bw, bh - 2, bgU);

  // Crisp 1-vpx pixel outline
  fb.fillRect(bx + 1, by - 1, bw - 2, 1, outU);
  fb.fillRect(bx + 1, by + bh, bw - 2, 1, outU);
  fb.fillRect(bx - 1, by + 1, 1, bh - 2, outU);
  fb.fillRect(bx + bw, by + 1, 1, bh - 2, outU);
  fb.setPixel(bx, by, outU);
  fb.setPixel(bx + bw - 1, by, outU);
  fb.setPixel(bx, by + bh - 1, outU);
  fb.setPixel(bx + bw - 1, by + bh - 1, outU);

  // Crisp pixel tail
  if (popProgress > 0.35) {
    if (tailDir === "bottom-left") {
      const tx = bx + 6;
      const ty = by + bh;
      fb.drawLine(tx, ty, tx - 5, ty + 5, bgU);
      fb.drawLine(tx + 3, ty, tx - 5, ty + 5, outU);
      fb.drawLine(tx - 1, ty, tx - 6, ty + 5, outU);
      fb.fillRect(tx, ty - 1, 3, 2, bgU);
    } else if (tailDir === "bottom-right") {
      const tx = bx + bw - 8;
      const ty = by + bh;
      fb.drawLine(tx, ty, tx + 5, ty + 5, bgU);
      fb.drawLine(tx - 1, ty, tx + 5, ty + 5, outU);
      fb.drawLine(tx + 3, ty, tx + 6, ty + 5, outU);
      fb.fillRect(tx, ty - 1, 3, 2, bgU);
    }
  }

  if (popProgress > 0.82 && bw >= fullW - 2) {
    drawPixelText(fb, text, bx + bw / 2, by + Math.max(2, Math.round((bh - th) / 2)), {
      scale,
      tall,
      color: ink,
      outlineColor: null,
      align: "center",
    });
  }
}

/**
 * Pixel countdown / numeric display (e.g., "20:00", "19", "14,000 Hz", "2 SEC").
 */
export function drawCountdownDisplay(fb, cx, cy, valueStr, opts = {}) {
  const {
    scale = 3,
    color = "#FFFFFF",
    unit = "",
    unitColor = "#FFFFFF",
    unitScale = 1,
    showClockIcon = false,
    outlineColor = "#0B0D17",
  } = opts;

  const { width: vw, height: vh } = measurePixelText(valueStr, scale, 1);
  drawPixelText(fb, valueStr, cx, cy, {
    scale,
    color,
    outlineColor,
    align: "center",
    outlineThickness: scale >= 3 ? 2 : 1,
  });

  if (showClockIcon) {
    const ix = Math.round(cx - vw / 2 - 11);
    const iy = Math.round(cy + vh / 2);
    fb.fillCircle(ix, iy, 4, color, outlineColor);
    fb.fillCircle(ix, iy, 2.5, outlineColor);
    fb.drawLine(ix, iy, ix, iy - 2, color);
    fb.drawLine(ix, iy, ix + 2, iy, color);
  }

  if (unit) {
    drawPixelText(fb, unit, cx, cy + vh + 5, {
      scale: unitScale,
      tall: unitScale === 1,
      color: unitColor,
      outlineColor,
      align: "center",
    });
  }
}

/**
 * Smooth seek-safe rolling stat counter (e.g., 0 -> 585).
 * When `transitSafe: true` (default), `suffix` appears only once the counter lands so no
 * paused frame pairs a claim/unit with an in-transit number (video-director craft.md §11).
 */
export function drawRollingCounter(fb, cx, cy, t, startT, dur, fromVal, toVal, opts = {}) {
  const {
    suffix = "",
    color = "#FDD13F",
    scale = 3,
    outlineColor = "#0B0D17",
    transitSafe = true,
  } = opts;
  const rawP = clamp01((t - startT) / Math.max(0.01, dur));
  const p = easeOutCubic(rawP);
  const current = Math.round(lerp(fromVal, toVal, p));
  const landed = rawP >= 0.999;
  const formatted = current.toLocaleString("en-US") + (!transitSafe || landed ? suffix : "");
  drawPixelText(fb, formatted, cx, cy, {
    scale,
    color,
    outlineColor,
    align: "center",
    outlineThickness: scale >= 3 ? 2 : 1,
  });
  return current;
}

/**
 * Crisp 1-to-3 frame white X-ray flash overlay (<= 0.05s @ 60fps so it is felt, not seen as fog).
 * Use `startY` (e.g. 184) to keep top HUD headlines crisp during the stage flash.
 */
export function drawXRayFlash(fb, t, flashAt, duration = 0.05, opts = {}) {
  const { startY = 0, maxStrength = 0.72 } = opts;
  const dt = t - flashAt;
  if (dt < 0 || dt > duration) return;
  const strength = Math.pow(1 - dt / duration, 1.5) * maxStrength;
  const bytes = fb.bytes;
  const inv = 1 - strength;
  const add = 255 * strength;
  const y0 = Math.max(0, Math.floor(startY));
  const startIdx = y0 * fb.w * 4;
  for (let i = startIdx; i < bytes.length; i += 4) {
    bytes[i] = Math.min(255, (bytes[i] * inv + add) | 0);
    bytes[i + 1] = Math.min(255, (bytes[i + 1] * inv + add) | 0);
    bytes[i + 2] = Math.min(255, (bytes[i + 2] * inv + add) | 0);
  }
}

/**
 * Mode B: Top-left scientific speed / time-lapse badge ("▶ SLOW", "▶▶ HR", "▶▶ DAY 3").
 * Uses 8-vpx tall glyphs (24 px @ 1080p) to clear the readability floor.
 */
export function drawSpeedBadge(fb, x, y, label, fastForward = false, color = "#E6F0EA") {
  const icon = fastForward ? "▶▶ " : "▶ ";
  drawPixelText(fb, icon + label, x, y, {
    scale: 1,
    tall: true,
    color,
    outlineColor: "#080D0E",
    align: "left",
    outlineThickness: 1,
  });
}

/**
 * Direction-aware 1-vpx diagonal leader-line callout with 3x3 square anchor dot.
 * Automatically places text ABOVE upward leaders and BELOW downward leaders so the
 * diagonal line never slices across characters.
 */
export function drawLeaderCallout(fb, anchorX, anchorY, labelX, labelY, label, opts = {}) {
  const {
    color = "#FFFFFF",
    outlineColor = "#080D0E",
    scale = 1,
    align = "left",
    progress = 1,
    autoDirection = true,
  } = opts;

  const p = clamp01(progress);
  if (p <= 0.02) return;

  const isBelow = autoDirection && labelY > anchorY;
  const { width: tw } = measurePixelText(label, scale, 1);

  let lineEndX = labelX;
  if (autoDirection) {
    if (align === "left") {
      lineEndX =
        anchorX > labelX + tw * 0.5 ? labelX + Math.min(tw, Math.round(tw * 0.65)) : labelX + 4;
    } else if (align === "right") {
      lineEndX =
        anchorX < labelX - tw * 0.5 ? labelX - Math.min(tw, Math.round(tw * 0.65)) : labelX - 4;
    }
  }
  const lineEndY = autoDirection ? (isBelow ? labelY - 3 : labelY + 2) : labelY;

  const tipX = lerp(anchorX, lineEndX, p);
  const tipY = lerp(anchorY, lineEndY, p);

  // Crisp 1-vpx line with black shadow
  fb.drawLine(anchorX, anchorY, tipX, tipY, color, outlineColor);

  // 3x3 anchor dot with 1-vpx black border
  const ax = Math.round(anchorX);
  const ay = Math.round(anchorY);
  fb.fillRect(ax - 2, ay - 2, 5, 5, outlineColor);
  fb.fillRect(ax - 1, ay - 1, 3, 3, color);

  if (p > 0.65) {
    const useTall = scale === 1;
    const textY = isBelow ? labelY : labelY - (useTall ? 10 : 9) * scale;
    drawPixelText(fb, label, labelX, textY, {
      scale,
      tall: useTall,
      color,
      outlineColor,
      align,
      outlineThickness: 1,
    });
  }
}

/**
 * Reusable segmented chapter / step / timeline progress bar (for multi-point lists,
 * timelines, stages, or rankings on any topic).
 * `segments`: [{ label: "1", col: "#E8435E" }, ...], `stagePos`: continuous [0..segments.length].
 */
export function drawProgressBar(fb, x, y, width, segments, stagePos, opts = {}) {
  const {
    barH = 8,
    outlineHex = "#080D0E",
    borderHex = "#39485C",
    inactiveHex = "#202A3A",
    showCursor = true,
  } = opts;
  if (!segments || segments.length === 0) return;

  const count = segments.length;
  const segW = Math.floor(width / count);
  const totalW = segW * count;
  const outU = hexToU32(outlineHex);
  const borderU = hexToU32(borderHex);

  fb.fillRect(x - 2, y - 2, totalW + 4, barH + 4, outU);
  fb.strokeRect1px(x - 1, y - 1, totalW + 2, barH + 2, borderU);

  const clampedPos = Math.max(0, Math.min(count, stagePos));
  const activeIdx = Math.min(count - 1, Math.floor(clampedPos));

  segments.forEach((s, idx) => {
    const sx = x + idx * segW;
    const isActive = idx === activeIdx;
    const isPast = idx < activeIdx;
    fb.fillRect(sx, y, segW - 1, barH, isActive || isPast ? s.col : inactiveHex);
    if (isActive) fb.fillRect(sx, y, segW - 1, 2, "#FFFFFF");
    if (idx > 0) fb.fillRect(sx - 1, y, 1, barH, outU);
    if (s.label) {
      drawPixelText(fb, s.label, sx + Math.floor(segW / 2), y + barH + 5, {
        scale: 1,
        tall: true,
        color: isActive ? "#FFFFFF" : isPast ? "#A5B5C7" : "#5F7085",
        outlineColor: outlineHex,
        align: "center",
      });
    }
  });

  if (showCursor) {
    const curX = Math.round(x + clamp01(clampedPos / count) * (totalW - 2));
    const tipY = y - 2;
    for (let row = 0; row < 4; row++) {
      fb.fillRect(curX - row - 1, tipY - row - 1, row * 2 + 3, 1, outU);
      fb.fillRect(curX - row, tipY - row - 1, row * 2 + 1, 1, "#FFFFFF");
    }
  }
}

/**
 * Crisp pixel vertical split divider (for before/after, myth/fact, or X-vs-Y comparisons).
 */
export function drawSplitDivider(fb, splitX, opts = {}) {
  const {
    topY = 180,
    botY = 580,
    lineHex = "#56E4EA",
    outlineHex = "#080D0E",
    badgeText = "VS",
    badgeY = 380,
  } = opts;
  const x = Math.round(splitX);
  fb.fillRect(x - 2, topY, 5, botY - topY, outlineHex);
  fb.fillRect(x - 1, topY, 3, botY - topY, lineHex);
  if (badgeText) {
    const bw = measurePixelText(badgeText, 1, 1).width + 10;
    const bh = 15;
    const bx = Math.round(x - bw / 2);
    const by = Math.round(badgeY - bh / 2);
    fb.fillRect(bx - 1, by - 1, bw + 2, bh + 2, outlineHex);
    fb.fillRect(bx, by, bw, bh, "#101626");
    fb.strokeRect1px(bx, by, bw, bh, lineHex);
    drawPixelText(fb, badgeText, x, by + 3, {
      scale: 1,
      tall: true,
      color: "#FFFFFF",
      outlineColor: outlineHex,
      align: "center",
    });
  }
}

/**
 * Crisp 8-bit animated vertical bar chart (ideal for finance, rankings, history, tech, sports).
 * `items`: [{ label: "2020", value: 42, maxValue: 100, col: "#4EE870", valueText: "$42B" }, ...]
 */
export function drawPixelBarChart(fb, x, y, w, h, items, opts = {}) {
  const {
    progress = 1,
    axisHex = "#5F7085",
    outlineHex = "#0B0D17",
    gap = 12,
  } = opts;
  if (!items || items.length === 0) return;

  const p = easeOutCubic(clamp01(progress));
  const n = items.length;
  const barW = Math.max(10, Math.floor((w - gap * (n + 1)) / n));
  const baseY = Math.round(y + h);

  // Crisp pixel baseline
  fb.fillRect(x, baseY, w, 2, axisHex);
  fb.fillRect(x, baseY + 2, w, 1, outlineHex);

  items.forEach((item, idx) => {
    const bx = Math.round(x + gap + idx * (barW + gap));
    const maxV = Math.max(1e-5, item.maxValue || 100);
    const frac = clamp01((item.value || 0) / maxV) * p;
    const bh = Math.max(2, Math.round(frac * (h - 14)));
    const by = baseY - bh;
    const col = item.col || "#FDD13F";

    fb.fillRect(bx - 1, by - 1, barW + 2, bh + 1, outlineHex);
    fb.fillRect(bx, by, barW, bh, col);
    // Crisp top bevel highlight
    fb.fillRect(bx, by, barW, 2, "#FFFFFF");

    if (item.valueText && p >= 0.999) {
      drawPixelText(fb, item.valueText, bx + Math.floor(barW / 2), by - 12, {
        scale: 1,
        tall: true,
        color: "#FFFFFF",
        outlineColor: outlineHex,
        align: "center",
      });
    }
    if (item.label) {
      drawPixelText(fb, item.label, bx + Math.floor(barW / 2), baseY + 6, {
        scale: 1,
        tall: true,
        color: "#C6D8EB",
        outlineColor: outlineHex,
        align: "center",
      });
    }
  });
}

/**
 * Mode B: Corner reticle "[ ]" zoom-lock box (Leech 02.5s zoom trigger).
 */
export function drawZoomReticle(fb, cx, cy, halfSize, color = "#B8FAFC", outline = "#080D0E") {
  const s = Math.round(halfSize);
  const arm = Math.max(4, Math.round(s * 0.45));
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  for (const [sx, sy] of corners) {
    const x0 = Math.round(cx + sx * s);
    const y0 = Math.round(cy + sy * s);
    fb.drawLine(x0, y0, x0 - sx * arm, y0, color, outline);
    fb.drawLine(x0, y0, x0, y0 - sy * arm, color, outline);
  }
}

/**
 * Mode B: Cyan-bordered vertical cutaway wipe box revealing histological cross-section
 * over the macro surface (Leech 03.3s->03.7s open & 29.2s->29.5s close).
 */
export function drawCutawayWipe(fb, cutawayFb, openProgress, anchorY = 180, borderHex = "#56E4EA") {
  const p = clamp01(openProgress);
  if (p <= 0.005) return;
  const halfUp = Math.round(anchorY * p);
  const halfDown = Math.round((fb.h - anchorY) * p);
  const y0 = Math.max(0, anchorY - halfUp);
  const y1 = Math.min(fb.h, anchorY + halfDown);
  const borderU = hexToU32(borderHex);
  const darkU = hexToU32("#080D0E");

  for (let y = y0; y < y1; y++) {
    const off = y * fb.w;
    fb.u32.set(cutawayFb.u32.subarray(off, off + fb.w), off);
  }

  if (p < 0.995) {
    // Crisp 2-vpx cyan scanner frame at top and bottom wipe edges
    if (y0 > 1) {
      fb.fillRect(0, y0 - 1, fb.w, 1, darkU);
      fb.fillRect(0, y0, fb.w, 2, borderU);
    }
    if (y1 < fb.h - 2) {
      fb.fillRect(0, y1 - 2, fb.w, 2, borderU);
      fb.fillRect(0, y1, fb.w, 1, darkU);
    }
  }
}
