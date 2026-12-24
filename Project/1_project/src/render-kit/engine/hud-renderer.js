/**
 * Engineering Pixel — Original Signature "PIXEL-CAD / TACTILE SCHEMATIC" HUD Renderer (v2)
 *
 * Distinct original visual identity (zero layout or copy overlap with reference):
 *   1. Top-Left Compact Chamfered Time-Scale Tag (`LIVE 1:1`, `TIME 1/1024`) with live pulse dot.
 *   2. Top-Right Corner-Bracketed Dual Telemetry (`[ DRIVE 15360 RPM / RATIO 4:1 ]`) — open dark-glass CAD readout.
 *   3. Wide-Open Upper-Center 72% Cinema Stage (y = 78..474) unobstructed by top banners!
 *   4. Lower-Third Editorial Blueprint Card (y = 486..558) with vertical neon subsystem rail,
 *      chapter fraction (`01 / 04`), crisp 2-scale headline, technical sub-line, and integrated
 *      4-segment progress track along the bottom edge.
 *   5. Sleek Dark-Glass Chamfered 3D-Projected CAD Callouts with crisp orthogonal leader lines.
 */

import * as THREE from "./three.module.min.js";
import { drawPixelText, measurePixelText } from "./pixel-font.js";
import { VIRTUAL_W, VIRTUAL_H, clamp, clamp01, easeOutCubic, lerp, seg } from "./pixel-toon-pipeline.js";

export const HUD_THEMES = {
  amberLab: {
    accent: "#FFB82E",
    secondary: "#56E1FF",
    alert: "#FF5A47",
    cardBg: "rgba(10, 14, 30, 0.88)",
    cardBorder: "#2E3C66",
    cardCorner: "#FFB82E",
    inkPrimary: "#F8FAFF",
    inkMuted: "#9BAAD1",
    calloutBg: "rgba(11, 16, 34, 0.92)",
    calloutBorder: "#44588A",
    calloutInk: "#F2F6FF",
  },
  blueprintCad: {
    accent: "#4DD6FF",
    secondary: "#FFD452",
    alert: "#FF6B57",
    cardBg: "rgba(8, 17, 42, 0.90)",
    cardBorder: "#2D528C",
    cardCorner: "#4DD6FF",
    inkPrimary: "#FFFFFF",
    inkMuted: "#8BB6E8",
    calloutBg: "rgba(9, 19, 46, 0.92)",
    calloutBorder: "#4DD6FF",
    calloutInk: "#FFFFFF",
  },
  crimsonForge: {
    accent: "#FF4E4E",
    secondary: "#FFC64B",
    alert: "#FF4E4E",
    cardBg: "rgba(18, 14, 24, 0.90)",
    cardBorder: "#592A38",
    cardCorner: "#FF4E4E",
    inkPrimary: "#FFF7F2",
    inkMuted: "#C29CA6",
    calloutBg: "rgba(22, 16, 28, 0.92)",
    calloutBorder: "#8A3B48",
    calloutInk: "#FFF5F0",
  },
  emeraldCircuit: {
    accent: "#39E58C",
    secondary: "#FFD452",
    alert: "#FF5E4D",
    cardBg: "rgba(9, 22, 26, 0.90)",
    cardBorder: "#245C4F",
    cardCorner: "#39E58C",
    inkPrimary: "#F2FFF8",
    inkMuted: "#84C4A8",
    calloutBg: "rgba(10, 24, 28, 0.92)",
    calloutBorder: "#39E58C",
    calloutInk: "#F2FFF8",
  },
  cobaltClean: {
    accent: "#5496FF",
    secondary: "#6EF2C8",
    alert: "#FF5C5C",
    cardBg: "rgba(11, 18, 38, 0.88)",
    cardBorder: "#2E4680",
    cardCorner: "#5496FF",
    inkPrimary: "#F5F8FF",
    inkMuted: "#95ACDB",
    calloutBg: "rgba(12, 20, 42, 0.92)",
    calloutBorder: "#5496FF",
    calloutInk: "#F5F8FF",
  },
  monochromeInk: {
    accent: "#F5F7FA",
    secondary: "#FF6B35",
    alert: "#FF6B35",
    cardBg: "rgba(12, 14, 20, 0.90)",
    cardBorder: "#42495C",
    cardCorner: "#FF6B35",
    inkPrimary: "#FFFFFF",
    inkMuted: "#A0A8BD",
    calloutBg: "rgba(14, 16, 22, 0.94)",
    calloutBorder: "#69738C",
    calloutInk: "#FFFFFF",
  },
  minimal: null, // Wordless pure 3D mode
};

/** Draw a crisp chamfered-corner technical CAD panel on the 360x640 pixel canvas. */
function drawChamferPanel(ctx, x, y, w, h, fill, border, cut = 4) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);

  // Fill polygon snapped to integer grid (cut top-right & bottom-left corners)
  ctx.fillStyle = fill;
  ctx.fillRect(rx, ry + cut, rw, rh - cut * 2);
  ctx.fillRect(rx, ry, rw - cut, cut);
  ctx.fillRect(rx + cut, ry + rh - cut, rw - cut, cut);

  if (border) {
    ctx.fillStyle = border;
    // Top & bottom edges
    ctx.fillRect(rx, ry, rw - cut, 1);
    ctx.fillRect(rx + cut, ry + rh - 1, rw - cut, 1);
    // Left & right edges
    ctx.fillRect(rx, ry, 1, rh - cut);
    ctx.fillRect(rx + rw - 1, ry + cut, 1, rh - cut);
    // Stepped 45-degree pixel chamfers
    for (let i = 0; i <= cut; i++) {
      ctx.fillRect(rx + rw - cut - 1 + i, ry + i, 1, 1);
      ctx.fillRect(rx + i, ry + rh - cut - 1 + i, 1, 1);
    }
  }
}

export class PixelHudRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
    this._proj = new THREE.Vector3();
  }

  clear() {
    this.ctx.clearRect(0, 0, VIRTUAL_W, VIRTUAL_H);
  }

  /**
   * Top-Corner Minimal CAD Telemetry Brackets (leaves center-top 100% open for 3D framing!).
   */
  drawTopCorners(themeName, state, t) {
    const theme = HUD_THEMES[themeName];
    if (!theme) return;
    const ctx = this.ctx;

    const isLive = state.isLive;
    const isStepFlash = state.speedFlash > 0.05;
    const tagAccent = isStepFlash ? theme.secondary : isLive ? theme.alert : theme.accent;

    // ── 1. Top-Left Minimal Time-Scale Stamp (safe zone x = 20, y = 84) ──────
    const timeText = isStepFlash ? state.flashLabel || "RAMP x2" : state.timeTag || "LIVE 1:1";
    const tm = measurePixelText(timeText, 1);
    const tagW = Math.max(82, tm.width + 24);
    const tagH = 18;
    drawChamferPanel(ctx, 20, 84, tagW, tagH, theme.cardBg, theme.cardBorder, 3);

    // Live pulsing status pip (beats at exact 150 BPM -> 2.5 beats/sec!)
    const beatPulse = (t % 0.4) < 0.16;
    ctx.fillStyle = tagAccent;
    ctx.fillRect(26, 90, 5, 5);
    if (beatPulse || isStepFlash) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(27, 91, 3, 3);
    }

    drawPixelText(ctx, timeText, 36, 89, {
      scale: 1,
      color: isStepFlash ? "#FFFFFF" : tagAccent,
      align: "left",
    });

    // Optional clean micro brand tag directly beneath left stamp
    if (state.watermark) {
      drawPixelText(ctx, state.watermark, 21, 105, {
        scale: 1,
        color: theme.inkMuted,
        outlineColor: "#081214",
        align: "left",
      });
    }

    // ── 2. Top-Right Bracketed Dual-Metric Telemetry Stack (rightEdge = 294) ─
    const rX = 170;
    const rY = 84;
    const rW = 124;
    const rH = 29;
    ctx.fillStyle = theme.cardBg;
    ctx.fillRect(rX, rY, rW, rH);

    // Minimal CAD corner brackets [ ] instead of a heavy full box
    ctx.fillStyle = theme.cardCorner;
    // Top-left & bottom-left ticks
    ctx.fillRect(rX, rY, 5, 1);
    ctx.fillRect(rX, rY, 1, 6);
    ctx.fillRect(rX, rY + rH - 1, 5, 1);
    ctx.fillRect(rX, rY + rH - 6, 1, 6);
    // Top-right & bottom-right ticks
    ctx.fillRect(rX + rW - 5, rY, 5, 1);
    ctx.fillRect(rX + rW - 1, rY, 1, 6);
    ctx.fillRect(rX + rW - 5, rY + rH - 1, 5, 1);
    ctx.fillRect(rX + rW - 1, rY + rH - 6, 1, 6);

    // Line 1: Primary Live Metric (e.g. "DRIVE   15,360 RPM")
    drawPixelText(ctx, state.primaryLabel || "DRIVE", rX + 6, rY + 5, {
      scale: 1,
      color: theme.inkMuted,
      align: "left",
    });
    drawPixelText(ctx, state.primaryValue || "15360 RPM", rX + rW - 6, rY + 5, {
      scale: 1,
      color: theme.accent,
      align: "right",
    });

    // Hairline divider
    ctx.fillStyle = "rgba(120, 150, 210, 0.25)";
    ctx.fillRect(rX + 6, rY + 14, rW - 12, 1);

    // Line 2: Secondary Dynamic Engineering Metric (e.g. "RATIO        4:1")
    drawPixelText(ctx, state.secondaryLabel || "STAGE", rX + 6, rY + 18, {
      scale: 1,
      color: theme.inkMuted,
      align: "left",
    });
    drawPixelText(ctx, state.secondaryValue || "4:1 GEAR", rX + rW - 6, rY + 18, {
      scale: 1,
      color: theme.secondary,
      align: "right",
    });
  }

  /**
   * Lower-Third Editorial Blueprint Card (y = 490..558 vpx — distinct signature layout!).
   * Includes vertical subsystem color rail, `01 / 04` index, crisp headline + insight,
   * and integrated segmented chapter progress track.
   */
  drawLowerEditorialCard(themeName, card, localT, totalChapters = 4, tNorm = 0) {
    const theme = HUD_THEMES[themeName];
    if (!theme || !card) return;
    const ctx = this.ctx;

    const isFrameZero = card.start === 0;
    const slide = isFrameZero ? 1.0 : seg(localT, 0, 0.24, easeOutCubic);
    if (slide <= 0.01) return;

    const cardW = 274;
    const cardH = 62;
    const cx = 20;
    const cy = Math.round(436 + (1 - slide) * 14);
    const accent = card.accentColor || theme.accent;

    // Subtle ground drop shadow
    ctx.fillStyle = "rgba(4, 6, 14, 0.65)";
    ctx.fillRect(cx + 2, cy + 3, cardW, cardH);

    // Chamfered Obsidian Glass CAD Card
    drawChamferPanel(ctx, cx, cy, cardW, cardH, theme.cardBg, theme.cardBorder, 5);

    // Signature vertical neon accent rail on left edge
    ctx.fillStyle = accent;
    ctx.fillRect(cx + 3, cy + 4, 3, cardH - 12);

    // Top metadata row: Chapter fraction ("01 / 04") + right tag ("SECTION")
    const chapLabel = card.chapter
      ? `${String(card.chapter).padStart(2, "0")} / ${String(totalChapters).padStart(2, "0")}`
      : card.kicker || "SPEC // 3D CUTAWAY";
    drawPixelText(ctx, chapLabel, cx + 12, cy + 6, {
      scale: 1,
      color: accent,
      align: "left",
    });

    if (card.tag) {
      drawPixelText(ctx, card.tag, cx + cardW - 10, cy + 6, {
        scale: 1,
        color: theme.inkMuted,
        align: "right",
      });
    }

    // Main Headline (crisp 1-scale or 2-scale depending on length; instant on Frame 0!)
    const titleFull = String(card.title || "").toUpperCase();
    const typeProg = isFrameZero ? 1.0 : clamp01(localT / 0.28);
    const titleShown = titleFull.slice(0, Math.max(1, Math.ceil(titleFull.length * typeProg)));
    const useLarge = titleFull.length <= 21;
    drawPixelText(ctx, titleShown, cx + 12, cy + (useLarge ? 18 : 21), {
      scale: useLarge ? 2 : 1,
      color: theme.inkPrimary,
      align: "left",
    });

    // Concise technical insight sub-line
    if (card.subtitle) {
      drawPixelText(ctx, String(card.subtitle).toUpperCase(), cx + 12, cy + 38, {
        scale: 1,
        color: theme.inkMuted,
        align: "left",
      });
    }

    // Integrated 4-chapter segmented progress bar nestled cleanly along card bottom
    const barX = cx + 12;
    const barY = cy + cardH - 8;
    const barTotalW = cardW - 24;
    const gap = 4;
    const segW = Math.floor((barTotalW - gap * (totalChapters - 1)) / totalChapters);
    const activeChap = card.chapter || 0;

    for (let i = 0; i < totalChapters; i++) {
      const sx = barX + i * (segW + gap);
      ctx.fillStyle = "rgba(110, 136, 196, 0.25)";
      ctx.fillRect(sx, barY, segW, 3);

      let fillRatio = 0;
      if (activeChap > 0) {
        if (i + 1 < activeChap) fillRatio = 1;
        else if (i + 1 === activeChap) fillRatio = clamp01(localT / Math.max(0.5, card.end - card.start));
      } else if (card.isLoopOutro) {
        // Smoothly sweep progress bars back to 0% before t=32.0s so Frame 959 matches Frame 0 identically!
        const resetProg = clamp01(localT / 1.15);
        fillRatio = clamp01(1 - resetProg);
      } else {
        // Overview / hook bar starts clean at 0% on Frame 0
        const segStart = i / totalChapters;
        const segEnd = (i + 1) / totalChapters;
        fillRatio = clamp01((tNorm - segStart) / (segEnd - segStart));
      }

      if (fillRatio > 0.01) {
        ctx.fillStyle = i + 1 === activeChap ? accent : theme.secondary;
        ctx.fillRect(sx, barY, Math.max(2, Math.round(segW * fillRatio)), 3);
      }
    }
  }

  /**
   * Sleek Dark-Glass Chamfered 3D-Projected CAD Callout (orthogonal leader line + crosshair reticle).
   */
  drawWorldCallout(themeName, worldPos, camera, label, opts = {}) {
    const theme = HUD_THEMES[themeName];
    if (!theme) return;
    const pop = opts.pop ?? 1;
    if (pop <= 0.05) return;

    this._proj.copy(worldPos).project(camera);
    if (this._proj.z > 1) return;

    const px = Math.round((this._proj.x * 0.5 + 0.5) * VIRTUAL_W);
    const py = Math.round((-this._proj.y * 0.5 + 0.5) * VIRTUAL_H);
    if (px < 20 || px > 294 || py < 114 || py > 428) return;

    const ctx = this.ctx;
    const accent = opts.accentColor || theme.secondary;
    const dx = opts.offsetX ?? (px < 157 ? -46 : 46);
    const dy = opts.offsetY ?? -28;
    const ex = clamp(px + dx, 48, 266);
    const ey = clamp(py + dy, 126, 412);

    const text = String(label).toUpperCase();
    const tm = measurePixelText(text, 1);
    const tagW = tm.width + 16;
    const tagH = 15;
    const tx = clamp(Math.round(ex - tagW / 2), 22, 292 - tagW);
    const ty = clamp(Math.round(ey - tagH / 2), 122, 420 - tagH);

    const drawPixelLine = (x0, y0, x1, y1, color) => {
      ctx.fillStyle = color;
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        ctx.fillRect(Math.round(lerp(x0, x1, u)), Math.round(lerp(y0, y1, u)), 1, 1);
      }
    };

    const elbowX = Math.round(lerp(px, ex, 0.52));
    const elbowY = ey;
    drawPixelLine(px, py + 1, elbowX, elbowY + 1, "#060914");
    drawPixelLine(elbowX, elbowY + 1, ex, ey + 1, "#060914");
    drawPixelLine(px, py, elbowX, elbowY, accent);
    drawPixelLine(elbowX, elbowY, ex, ey, accent);

    // Crisp CAD crosshair reticle on 3D anchor
    ctx.fillStyle = "#060914";
    ctx.fillRect(px - 4, py - 1, 9, 3);
    ctx.fillRect(px - 1, py - 4, 3, 9);
    ctx.fillStyle = accent;
    ctx.fillRect(px - 3, py, 7, 1);
    ctx.fillRect(px, py - 3, 1, 7);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(px, py, 1, 1);

    // Dark-glass chamfered callout pill with left accent dot
    drawChamferPanel(ctx, tx, ty, tagW, tagH, theme.calloutBg, theme.calloutBorder, 3);
    ctx.fillStyle = accent;
    ctx.fillRect(tx + 4, ty + 6, 3, 3);
    drawPixelText(ctx, text, tx + 10, ty + 4, {
      scale: 1,
      color: theme.calloutInk,
      align: "left",
    });
  }

  /** Concentric pixelated calibration pulse ring on full-sync climax. */
  drawSyncPulse(cx, cy, progress, color = "#56E1FF") {
    if (progress <= 0 || progress >= 1) return;
    const ctx = this.ctx;
    const radii = [progress * 112, progress * 72];
    for (let rIdx = 0; rIdx < radii.length; rIdx++) {
      const r = radii[rIdx];
      if (r < 4) continue;
      ctx.fillStyle = rIdx === 0 ? color : "#FFFFFF";
      const pts = Math.max(24, Math.round(r * 3.0));
      for (let i = 0; i < pts; i++) {
        const a = (i / pts) * Math.PI * 2;
        ctx.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 2, 2);
      }
    }
  }
}
