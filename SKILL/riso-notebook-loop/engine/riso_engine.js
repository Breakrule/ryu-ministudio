/**
 * Mini Studio — Risograph Zine & Boiling Notebook-Doodle Engine (`riso_engine.js`)
 *
 * Deterministic HTML5 Canvas2D animation engine (`1080x1920 @ 24fps` camera,
 * `12fps` 3-frame seeded line boil). 100% offline, zero external dependencies.
 *
 * Features:
 *   - Cached procedural paper stock textures (never boils!):
 *       `lined-notebook`, `grid-graph`, `kraft-zine`, `chalk-slate`
 *   - 12fps 3-frame deterministic seeded line boil (`mulberry32`):
 *       `boilLine`, `boilCircle`, `boilArrow`, `boilBox`, `boilCurve`, `boilHatch`
 *   - True Multiply Risograph spot-color layering with 3-5px misregistration
 *     + cached angled halftone stipple screens:
 *       `spotCircle`, `spotBlob`, `spotBar`, `spotHighlight`
 *   - Animated chisel-tip highlighter sweep with bevel caps & wet-edge pooling
 *   - 12 procedural hand-drawn boiling icons/diagrams:
 *       `brain_gears`, `hourglass`, `snowball`, `lightbulb`, `battery`,
 *       `ladder`, `loop_arrows`, `scale_balance`, `clock`, `chart_curve`,
 *       `person_doodle`, `magnifying_glass`
 *   - Strict unified 9:16 safe zone (`x: 60..885, y: 250..1500`), `Lora` /
 *     `Fredoka` / `JetBrains Mono` typography, and word-synced kinetic captions.
 */
(function (root) {
  'use strict';

  const WIDTH = 1080;
  const HEIGHT = 1920;

  // Unified 9:16 Reels / Shorts / TikTok / Threads Safe Zone
  const SAFE = {
    left: 60,
    right: 885,
    top: 250,
    bottom: 1500,
    width: 825,
    height: 1250,
    cx: 472.5,
    cy: 875
  };

  // =========================================================================
  // 1. DETERMINISTIC PRNG, EASING & BOIL MATH
  // =========================================================================

  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t, overshoot) {
    const x = clamp(t, 0, 1);
    const c1 = overshoot !== undefined ? overshoot : 1.55;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  /**
   * 12fps 3-frame seeded boil index (`0, 1, 2`).
   * At 24fps render cadence, each drawn ink frame holds for 2 camera frames.
   */
  function boilPhase(t, boilFps, cycle) {
    const fps = boilFps || 12;
    const cyc = cycle || 3;
    const step = Math.floor(Math.max(0, t) * fps + 1e-6);
    return ((step % cyc) + cyc) % cyc;
  }

  function hexToRgba(hex, alpha) {
    if (!hex) return 'rgba(0,0,0,' + alpha + ')';
    if (hex.startsWith('rgba') || hex.startsWith('rgb')) return hex;
    let c = hex.replace('#', '');
    if (c.length === 3) {
      c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    }
    const n = parseInt(c, 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  // =========================================================================
  // 2. CACHED PROCEDURAL PAPER STOCK TEXTURES (ZERO BACKGROUND BOIL!)
  // =========================================================================

  const _paperCache = new Map();
  const _halftoneCache = new Map();

  function createOffscreen(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function getHalftonePattern(ctx, color, opts) {
    const o = opts || {};
    const spacing = o.spacing || 7;
    const dotRadius = o.dotRadius || 2.15;
    const angleDeg = o.angle !== undefined ? o.angle : 45;
    const alpha = o.alpha !== undefined ? o.alpha : 0.72;
    const baseFillAlpha = o.baseFillAlpha !== undefined ? o.baseFillAlpha : 0.34;
    const key = [color, spacing, dotRadius, angleDeg, alpha, baseFillAlpha].join('|');

    if (_halftoneCache.has(key)) {
      return _halftoneCache.get(key);
    }

    // Tileable angled halftone cell with slight organic Risograph dot variance
    const tile = spacing * 6;
    const c = createOffscreen(tile, tile);
    const g = c.getContext('2d');
    const rng = mulberry32(hashString(key));

    // Soft translucent base ink wash (authentic soy-ink absorption)
    if (baseFillAlpha > 0) {
      g.fillStyle = hexToRgba(color, baseFillAlpha);
      g.fillRect(0, 0, tile, tile);
    }

    g.save();
    g.translate(tile / 2, tile / 2);
    g.rotate((angleDeg * Math.PI) / 180);
    g.fillStyle = hexToRgba(color, alpha);

    const span = tile * 1.1;
    for (let y = -span; y <= span; y += spacing) {
      for (let x = -span; x <= span; x += spacing) {
        const jx = (rng() - 0.5) * 0.55;
        const jy = (rng() - 0.5) * 0.55;
        const rr = dotRadius * (0.86 + rng() * 0.28);
        g.beginPath();
        g.arc(x + jx, y + jy, rr, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();

    // Subtle micro-speckle for authentic stencil-master texture
    g.fillStyle = hexToRgba(color, alpha * 0.35);
    for (let i = 0; i < 42; i++) {
      const sx = rng() * tile;
      const sy = rng() * tile;
      g.fillRect(sx, sy, 1.2, 1.2);
    }

    const pat = ctx.createPattern(c, 'repeat');
    _halftoneCache.set(key, pat);
    return pat;
  }

  function addPaperFiberGrain(ctx, w, h, seed, isDark, strength) {
    const rng = mulberry32(seed);
    // Tile a 270x270 fine cellulose noise tile cleanly across 1080x1920 for fast cached init
    const tw = 270;
    const th = 270;
    const tile = createOffscreen(tw, th);
    const tg = tile.getContext('2d');
    const img = tg.createImageData(tw, th);
    const d = img.data;
    const amt = Math.round((strength || 0.06) * 255);

    for (let i = 0; i < d.length; i += 4) {
      const n = (rng() - 0.5) * 2;
      if (isDark) {
        const v = n > 0 ? 220 : 12;
        d[i] = v;
        d[i + 1] = v;
        d[i + 2] = v;
        d[i + 3] = Math.round(Math.abs(n) * amt * 0.9);
      } else {
        // Warm paper tooth speckles
        if (n > 0) {
          d[i] = 255; d[i + 1] = 250; d[i + 2] = 238;
        } else {
          d[i] = 122; d[i + 1] = 104; d[i + 2] = 80;
        }
        d[i + 3] = Math.round(Math.abs(n) * amt);
      }
    }
    tg.putImageData(img, 0, 0);

    // Subtle tiny organic paper fibers
    tg.lineWidth = 0.85;
    for (let f = 0; f < 85; f++) {
      const fx = rng() * tw;
      const fy = rng() * th;
      const ang = rng() * Math.PI * 2;
      const len = 3 + rng() * 9;
      tg.strokeStyle = isDark
        ? 'rgba(230,236,232,' + (0.02 + rng() * 0.03) + ')'
        : (rng() > 0.5 ? 'rgba(130,104,74,0.055)' : 'rgba(255,252,244,0.08)');
      tg.beginPath();
      tg.moveTo(fx, fy);
      tg.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      tg.stroke();
    }

    const pat = ctx.createPattern(tile, 'repeat');
    ctx.save();
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function drawZineRegistrationMarks(ctx, w, h, palette) {
    // Purely decorative faint printmaker crop marks in far corners (outside safe zone)
    ctx.save();
    ctx.strokeStyle = hexToRgba(palette.ink, palette.isDark ? 0.22 : 0.16);
    ctx.fillStyle = hexToRgba(palette.ink, palette.isDark ? 0.22 : 0.16);
    ctx.lineWidth = 1.4;

    const corners = [
      [34, 48],
      [w - 42, 48],
      [34, h - 48],
      [w - 42, h - 48]
    ];
    for (let i = 0; i < corners.length; i++) {
      const cx = corners[i][0];
      const cy = corners[i][1];
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx + 14, cy);
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();
    }

    // Tiny Risograph drum color calibration swatches at top-right far outside safe zone
    const swX = w - 150;
    const swY = 38;
    const swatches = [palette.spot1, palette.spot2, palette.spot3, palette.ink];
    ctx.globalAlpha = palette.isDark ? 0.55 : 0.48;
    for (let s = 0; s < swatches.length; s++) {
      ctx.fillStyle = swatches[s];
      ctx.fillRect(swX + s * 22, swY, 15, 15);
    }
    ctx.restore();
  }

  function getPaperCanvas(stockId, palette, w, h) {
    const key = stockId + '|' + palette.id + '|' + w + 'x' + h;
    if (_paperCache.has(key)) {
      return _paperCache.get(key);
    }

    const stocks = root.RISO_PAPER_STOCKS || {};
    const stock = stocks[stockId] || stocks['lined-notebook'] || {
      id: 'lined-notebook',
      base: '#F6F1E3',
      warmEdge: '#E8DEC7',
      ruling: 'rgba(95, 145, 192, 0.28)',
      margin: 'rgba(218, 92, 88, 0.42)',
      grainAlpha: 0.055,
      isDark: false
    };

    const canvas = createOffscreen(w, h);
    const ctx = canvas.getContext('2d');
    const rng = mulberry32(hashString('paper|' + key));

    // Base stock color + gentle overhead studio lamp gradient
    const bgGrad = ctx.createRadialGradient(w * 0.36, h * 0.24, 120, w * 0.5, h * 0.5, h * 0.88);
    bgGrad.addColorStop(0, stock.base);
    bgGrad.addColorStop(0.78, stock.base);
    bgGrad.addColorStop(1, stock.warmEdge || stock.base);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    if (stockId === 'lined-notebook') {
      // Subtle right-edge notebook page stack depth (x: 1052..1080)
      for (let p = 0; p < 5; p++) {
        const px = w - 26 + p * 5;
        ctx.fillStyle = p % 2 === 0 ? '#EAE0C9' : '#DFD3B8';
        ctx.fillRect(px, 0, 5, h);
        ctx.strokeStyle = 'rgba(105, 86, 62, 0.20)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, h);
        ctx.stroke();
      }
      // Subtle cast crease left of page stack
      const edgeGrad = ctx.createLinearGradient(w - 58, 0, w - 26, 0);
      edgeGrad.addColorStop(0, 'rgba(92, 74, 48, 0)');
      edgeGrad.addColorStop(1, 'rgba(92, 74, 48, 0.12)');
      ctx.fillStyle = edgeGrad;
      ctx.fillRect(w - 58, 0, 32, h);

      // College-ruled horizontal pale blue lines
      const lineStep = 56;
      const startY = 176;
      ctx.lineWidth = 1.6;
      for (let y = startY; y < h - 70; y += lineStep) {
        const jitter = (rng() - 0.5) * 0.7;
        ctx.strokeStyle = stock.ruling || 'rgba(95, 145, 192, 0.28)';
        ctx.beginPath();
        ctx.moveTo(0, y + jitter);
        ctx.lineTo(w - 26, y - jitter * 0.6);
        ctx.stroke();
      }

      // Classic coral-red vertical margin line (at x=50, framing left of x=60 safe zone)
      ctx.strokeStyle = stock.margin || 'rgba(218, 92, 88, 0.42)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(50, 0);
      ctx.lineTo(50, h);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(218, 92, 88, 0.18)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(54, 0);
      ctx.lineTo(54, h);
      ctx.stroke();

      // Subtle 3-ring binder punch holes along far-left edge (x=22)
      const holeYs = [330, 960, 1590];
      for (let i = 0; i < holeYs.length; i++) {
        const hy = holeYs[i];
        // Slight paper reinforcement ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(22, hy, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 252, 244, 0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 114, 92, 0.18)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Recessed punched hole
        const hGrad = ctx.createRadialGradient(18, hy - 3, 2, 22, hy, 15);
        hGrad.addColorStop(0, '#C5B89E');
        hGrad.addColorStop(0.75, '#DDD2BC');
        hGrad.addColorStop(1, '#B8AA8F');
        ctx.beginPath();
        ctx.arc(22, hy, 13.5, 0, Math.PI * 2);
        ctx.fillStyle = hGrad;
        ctx.fill();
        ctx.strokeStyle = stock.holeShadow || 'rgba(54, 42, 26, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    } else if (stockId === 'grid-graph') {
      const minor = 36;
      const major = 144;
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = stock.gridMinor || 'rgba(84, 134, 168, 0.14)';
      for (let x = 24; x < w - 24; x += minor) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, h - 24);
        ctx.stroke();
      }
      for (let y = 24; y < h - 24; y += minor) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(w - 24, y);
        ctx.stroke();
      }
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = stock.gridMajor || 'rgba(62, 114, 152, 0.26)';
      for (let x = 24; x < w - 24; x += major) {
        ctx.beginPath();
        ctx.moveTo(x, 24);
        ctx.lineTo(x, h - 24);
        ctx.stroke();
      }
      for (let y = 24; y < h - 24; y += major) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(w - 24, y);
        ctx.stroke();
      }
      // Drafting border frame
      ctx.strokeStyle = 'rgba(42, 86, 120, 0.34)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(24, 24, w - 48, h - 48);
    } else if (stockId === 'kraft-zine') {
      // Recycled kraft cardstock flecks, directional fibers & subtle fold shadow
      for (let i = 0; i < 620; i++) {
        const fx = rng() * w;
        const fy = rng() * h;
        const r = 0.8 + rng() * 2.4;
        ctx.fillStyle = rng() > 0.35
          ? (stock.fleckDark || 'rgba(112, 80, 44, 0.22)')
          : (stock.fleckLight || 'rgba(255, 248, 232, 0.28)');
        ctx.beginPath();
        ctx.ellipse(fx, fy, r * (1 + rng() * 1.4), r * 0.7, rng() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle zine fold crease near left spine
      const crease = ctx.createLinearGradient(0, 0, 44, 0);
      crease.addColorStop(0, 'rgba(72, 50, 24, 0.18)');
      crease.addColorStop(0.55, 'rgba(72, 50, 24, 0.05)');
      crease.addColorStop(1, 'rgba(72, 50, 24, 0)');
      ctx.fillStyle = crease;
      ctx.fillRect(0, 0, 44, h);
    } else if (stockId === 'chalk-slate') {
      // Cloudy chalk-eraser smears across matte slate
      for (let c = 0; c < 14; c++) {
        const cx = rng() * w;
        const cy = rng() * h;
        const rad = 180 + rng() * 320;
        const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, rad);
        g.addColorStop(0, 'rgba(235, 242, 236, ' + (0.02 + rng() * 0.03) + ')');
        g.addColorStop(1, 'rgba(235, 242, 236, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
      // Subtle chalkboard inner tray border
      ctx.strokeStyle = 'rgba(236, 242, 236, 0.09)';
      ctx.lineWidth = 2;
      ctx.strokeRect(26, 26, w - 52, h - 52);
    }

    // Add fine paper tooth & fibers (STATIC — never boils!)
    addPaperFiberGrain(ctx, w, h, hashString('grain|' + key), !!stock.isDark, stock.grainAlpha || 0.055);
    drawZineRegistrationMarks(ctx, w, h, palette);

    // Delicate physical lens/paper vignette
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.36, w * 0.5, h * 0.5, h * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, stock.isDark ? 'rgba(4,8,7,0.36)' : 'rgba(78,60,36,0.11)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    _paperCache.set(key, canvas);
    return canvas;
  }

  // =========================================================================
  // 3. SEEDED 12FPS 3-FRAME HAND-DRAWN LINE BOIL PRIMITIVES
  // =========================================================================

  function boilPoints(points, seed, phase, amp, subdivisions) {
    const rng = mulberry32((seed >>> 0) + (phase | 0) * 7919 + 17);
    const subs = subdivisions || 1;
    const out = [];
    for (let i = 0; i < points.length; i++) {
      const p0 = points[i];
      const jx0 = (rng() - 0.5) * 2 * amp;
      const jy0 = (rng() - 0.5) * 2 * amp;
      out.push([p0[0] + jx0, p0[1] + jy0]);
      if (i < points.length - 1 && subs > 1) {
        const p1 = points[i + 1];
        for (let s = 1; s < subs; s++) {
          const u = s / subs;
          const mx = lerp(p0[0], p1[0], u) + (rng() - 0.5) * 2 * amp;
          const my = lerp(p0[1], p1[1], u) + (rng() - 0.5) * 2 * amp;
          out.push([mx, my]);
        }
      }
    }
    return out;
  }

  function strokeSmoothPartial(ctx, pts, progress, closePath) {
    if (!pts || pts.length < 2 || progress <= 0.001) return;
    const totalSegs = pts.length - 1;
    const drawFloat = clamp(progress, 0, 1) * totalSegs;
    const whole = Math.floor(drawFloat);
    const frac = drawFloat - whole;

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= whole; i++) {
      const prev = pts[i - 1];
      const curr = pts[i];
      if (i < whole) {
        const mx = (prev[0] + curr[0]) * 0.5;
        const my = (prev[1] + curr[1]) * 0.5;
        ctx.quadraticCurveTo(prev[0], prev[1], mx, my);
      } else {
        ctx.lineTo(curr[0], curr[1]);
      }
    }
    if (whole < totalSegs && frac > 0.001) {
      const pA = pts[whole];
      const pB = pts[whole + 1];
      ctx.lineTo(lerp(pA[0], pB[0], frac), lerp(pA[1], pB[1], frac));
    }
    if (closePath && progress >= 0.999) {
      ctx.closePath();
    }
    ctx.stroke();
  }

  function boilLine(ctx, x1, y1, x2, y2, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const phase = o.phase || 0;
    const seed = o.seed || 101;
    const amp = o.amp !== undefined ? o.amp : 1.75;
    const width = o.width !== undefined ? o.width : 3.6;
    const color = o.color || '#171C3A';
    const dist = Math.hypot(x2 - x1, y2 - y1);
    const segs = clamp(Math.ceil(dist / 32), 2, 16);

    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      pts.push([lerp(x1, x2, u), lerp(y1, y2, u)]);
    }
    const jittered = boilPoints(pts, seed, phase, amp, 1);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.dashed) {
      ctx.setLineDash(Array.isArray(o.dashed) ? o.dashed : [12, 10]);
    }
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    strokeSmoothPartial(ctx, jittered, progress, false);

    // Subtle second dry-ink pen pass for authentic felt-tip richness
    if (o.doubleStroke !== false && !o.dashed) {
      const echo = boilPoints(pts, seed + 53, phase, amp * 1.15, 1);
      ctx.globalAlpha *= 0.28;
      ctx.lineWidth = Math.max(1.2, width * 0.56);
      strokeSmoothPartial(ctx, echo, progress, false);
    }
    ctx.restore();
  }

  function boilCurve(ctx, points, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (!points || points.length < 2 || progress <= 0.001) return;
    const phase = o.phase || 0;
    const seed = o.seed || 211;
    const amp = o.amp !== undefined ? o.amp : 1.9;
    const width = o.width !== undefined ? o.width : 3.8;
    const color = o.color || '#171C3A';
    const subs = o.subdivisions || 2;

    const jittered = boilPoints(points, seed, phase, amp, subs);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.dashed) {
      ctx.setLineDash(Array.isArray(o.dashed) ? o.dashed : [10, 9]);
    }
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    strokeSmoothPartial(ctx, jittered, progress, !!o.close);

    if (o.doubleStroke !== false && !o.dashed) {
      const echo = boilPoints(points, seed + 71, phase, amp * 1.2, subs);
      ctx.globalAlpha *= 0.26;
      ctx.lineWidth = Math.max(1.2, width * 0.54);
      strokeSmoothPartial(ctx, echo, progress, !!o.close);
    }
    ctx.restore();
  }

  function boilCircle(ctx, cx, cy, r, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const rx = o.rx !== undefined ? o.rx : r;
    const ry = o.ry !== undefined ? o.ry : r;
    const phase = o.phase || 0;
    const seed = o.seed || 307;
    const amp = o.amp !== undefined ? o.amp : clamp(Math.min(rx, ry) * 0.032, 1.3, 3.0);
    const steps = o.steps || 26;
    const startAng = o.startAngle !== undefined ? o.startAngle : -Math.PI * 0.52;
    const overlap = o.overlap !== undefined ? o.overlap : 0.28; // natural hand-drawn overshoot!
    const totalAng = (o.arcSpan !== undefined ? o.arcSpan : Math.PI * 2 + overlap);

    const rng = mulberry32((seed >>> 0) + phase * 7919 + 31);
    const w1 = rng() * Math.PI * 2;
    const w2 = rng() * Math.PI * 2;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const a = startAng + u * totalAng;
      const organic = 1 + Math.sin(a * 2 + w1) * 0.025 + Math.cos(a * 3 + w2) * 0.018;
      const x = cx + Math.cos(a) * rx * organic + (rng() - 0.5) * amp * 1.4;
      const y = cy + Math.sin(a) * ry * organic + (rng() - 0.5) * amp * 1.4;
      pts.push([x, y]);
    }

    ctx.save();
    ctx.strokeStyle = o.color || '#171C3A';
    ctx.lineWidth = o.width !== undefined ? o.width : 3.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    strokeSmoothPartial(ctx, pts, progress, false);

    if (o.doubleLoop || o.doubleStroke !== false) {
      const pts2 = [];
      const rng2 = mulberry32((seed >>> 0) + phase * 7919 + 97);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const a = startAng + 0.15 + u * (totalAng * (o.doubleLoop ? 0.96 : 0.72));
        const x = cx + Math.cos(a) * rx * 1.015 + (rng2() - 0.5) * amp * 1.8;
        const y = cy + Math.sin(a) * ry * 0.985 + (rng2() - 0.5) * amp * 1.8;
        pts2.push([x, y]);
      }
      ctx.globalAlpha *= o.doubleLoop ? 0.58 : 0.25;
      ctx.lineWidth = Math.max(1.3, (o.width || 3.8) * (o.doubleLoop ? 0.75 : 0.55));
      strokeSmoothPartial(ctx, pts2, progress, false);
    }
    ctx.restore();
  }

  function boilArrow(ctx, x1, y1, x2, y2, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const phase = o.phase || 0;
    const seed = o.seed || 409;
    const bend = o.bend !== undefined ? o.bend : 0;
    const headSize = o.headSize !== undefined ? o.headSize : 18;
    const width = o.width !== undefined ? o.width : 3.6;
    const color = o.color || '#171C3A';

    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = -dy / dist;
    const ny = dx / dist;
    const cx = mx + nx * bend;
    const cy = my + ny * bend;

    const segs = 10;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const iu = 1 - u;
      const px = iu * iu * x1 + 2 * iu * u * cx + u * u * x2;
      const py = iu * iu * y1 + 2 * iu * u * cy + u * u * y2;
      pts.push([px, py]);
    }

    const shaftProg = clamp(progress / 0.82, 0, 1);
    boilCurve(ctx, pts, {
      phase: phase,
      seed: seed,
      width: width,
      color: color,
      amp: o.amp !== undefined ? o.amp : 1.7,
      progress: shaftProg,
      subdivisions: 1,
      dashed: o.dashed,
      doubleStroke: o.doubleStroke
    });

    if (progress > 0.72) {
      const headProg = clamp((progress - 0.72) / 0.28, 0, 1);
      const last = pts[pts.length - 1];
      const prev = pts[pts.length - 2];
      const ang = Math.atan2(last[1] - prev[1], last[0] - prev[0]);
      const spread = 0.54;
      const h1x = x2 - Math.cos(ang - spread) * headSize;
      const h1y = y2 - Math.sin(ang - spread) * headSize;
      const h2x = x2 - Math.cos(ang + spread) * headSize;
      const h2y = y2 - Math.sin(ang + spread) * headSize;
      boilLine(ctx, x2, y2, h1x, h1y, {
        phase: phase, seed: seed + 13, width: width, color: color, amp: 1.2, progress: headProg
      });
      boilLine(ctx, x2, y2, h2x, h2y, {
        phase: phase, seed: seed + 29, width: width, color: color, amp: 1.2, progress: headProg
      });
    }
  }

  function boilBox(ctx, x, y, w, h, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const phase = o.phase || 0;
    const seed = o.seed || 503;
    const overs = o.overshoot !== undefined ? o.overshoot : 5;
    const width = o.width !== undefined ? o.width : 3.6;
    const color = o.color || '#171C3A';
    const amp = o.amp !== undefined ? o.amp : 1.8;

    // Optional Risograph misregistered offset shadow bar (drawn BEHIND card fill!)
    if (o.spotShadow) {
      const ox = o.shadowOffsetX !== undefined ? o.shadowOffsetX : 10;
      const oy = o.shadowOffsetY !== undefined ? o.shadowOffsetY : 10;
      spotBar(ctx, x + ox, y + oy, w, h, {
        color: o.spotShadow,
        palette: o.palette,
        seed: seed + 7,
        phase: phase,
        halftone: true,
        progress: easeOutCubic(clamp(progress * 1.3, 0, 1)),
        offsetX: 0,
        offsetY: 0,
        alpha: o.shadowAlpha !== undefined ? o.shadowAlpha : 0.78
      });
    }

    // Optional opaque card paper fill (keeps card text >= 13:1 contrast!)
    if (o.fill) {
      ctx.save();
      ctx.globalAlpha *= easeOutCubic(clamp(progress * 1.4, 0, 1));
      ctx.fillStyle = o.fill;
      ctx.fillRect(x, y, w, h);
      ctx.restore();
    }

    // Optional delicate Risograph spot-color halftone interior wash
    if (o.interiorTint) {
      spotBar(ctx, x + 2, y + 2, w - 4, h - 4, {
        color: o.interiorTint,
        palette: o.palette,
        seed: seed + 9,
        phase: phase,
        halftone: true,
        progress: easeOutCubic(clamp(progress * 1.3, 0, 1)),
        offsetX: 0,
        offsetY: 0,
        alpha: o.interiorAlpha !== undefined ? o.interiorAlpha : 0.16,
        baseFillAlpha: 0.14
      });
    }

    // 4 architectural hand-sketched sides with slight corner overshoot
    const pTop = clamp(progress * 4, 0, 1);
    const pRight = clamp(progress * 4 - 1, 0, 1);
    const pBottom = clamp(progress * 4 - 2, 0, 1);
    const pLeft = clamp(progress * 4 - 3, 0, 1);

    boilLine(ctx, x - overs, y, x + w + overs, y, { phase: phase, seed: seed + 1, width: width, color: color, amp: amp, progress: pTop });
    boilLine(ctx, x + w, y - overs, x + w, y + h + overs, { phase: phase, seed: seed + 2, width: width, color: color, amp: amp, progress: pRight });
    boilLine(ctx, x + w + overs, y + h, x - overs, y + h, { phase: phase, seed: seed + 3, width: width, color: color, amp: amp, progress: pBottom });
    boilLine(ctx, x, y + h + overs, x, y - overs, { phase: phase, seed: seed + 4, width: width, color: color, amp: amp, progress: pLeft });
  }

  function boilHatch(ctx, x, y, w, h, opts) {
    const o = opts || {};
    const step = o.step || 13;
    const phase = o.phase || 0;
    const seed = o.seed || 613;
    const color = o.color || '#171C3A';
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const total = w + h;
    let idx = 0;
    for (let d = -h; d < w; d += step) {
      const frac = (d + h) / total;
      if (frac > progress) break;
      boilLine(ctx, x + d, y + h, x + d + h, y, {
        phase: phase,
        seed: seed + idx * 11,
        width: o.width || 1.9,
        color: color,
        amp: 1.1,
        alpha: o.alpha !== undefined ? o.alpha : 0.45,
        doubleStroke: false
      });
      idx++;
    }
    ctx.restore();
  }

  // =========================================================================
  // 4. TRUE MULTIPLY RISOGRAPH SPOT-COLOR LAYERING & HALFTONE PRIMITIVES
  // =========================================================================

  function withRisoBlend(ctx, palette, fn) {
    ctx.save();
    ctx.globalCompositeOperation = (palette && palette.blendMode) || 'multiply';
    fn();
    ctx.restore();
  }

  function spotCircle(ctx, cx, cy, r, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const pal = o.palette || {};
    const color = o.color || pal.spot1 || '#F15B4C';
    const ox = o.offsetX !== undefined ? o.offsetX : (pal.misreg ? pal.misreg.x : 4);
    const oy = o.offsetY !== undefined ? o.offsetY : (pal.misreg ? pal.misreg.y : 3);
    const phase = o.phase || 0;
    const seed = o.seed || 701;
    const rx = (o.rx !== undefined ? o.rx : r) * easeOutBack(progress, 1.1);
    const ry = (o.ry !== undefined ? o.ry : r) * easeOutBack(progress, 1.1);

    const rng = mulberry32((seed >>> 0) + phase * 3571);
    const steps = 22;

    withRisoBlend(ctx, pal, function () {
      ctx.globalAlpha *= o.alpha !== undefined ? o.alpha : 0.88;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const wob = 1 + (rng() - 0.5) * 0.055;
        const px = cx + ox + Math.cos(a) * rx * wob;
        const py = cy + oy + Math.sin(a) * ry * wob;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      if (o.halftone !== false) {
        ctx.fillStyle = getHalftonePattern(ctx, color, {
          spacing: o.spacing || 7,
          dotRadius: o.dotRadius || 2.1,
          angle: o.angle !== undefined ? o.angle : 45,
          alpha: 0.78,
          baseFillAlpha: o.baseFillAlpha !== undefined ? o.baseFillAlpha : 0.42
        });
      } else {
        ctx.fillStyle = color;
      }
      ctx.fill();
    });
  }

  function spotBlob(ctx, cx, cy, rx, ry, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const pal = o.palette || {};
    const color = o.color || pal.spot2 || '#0E9AA7';
    const ox = o.offsetX !== undefined ? o.offsetX : (pal.misreg ? -pal.misreg.x : -4);
    const oy = o.offsetY !== undefined ? o.offsetY : (pal.misreg ? pal.misreg.y : 3);
    const seed = o.seed || 809;
    const phase = o.phase || 0;
    const scale = easeOutCubic(progress);

    const rng = mulberry32((seed >>> 0) + phase * 1009);
    const lobes = o.lobes || 10;
    const pts = [];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const radNoise = 0.84 + rng() * 0.30;
      pts.push([
        cx + ox + Math.cos(a) * rx * scale * radNoise,
        cy + oy + Math.sin(a) * ry * scale * radNoise
      ]);
    }

    withRisoBlend(ctx, pal, function () {
      ctx.globalAlpha *= o.alpha !== undefined ? o.alpha : 0.85;
      ctx.beginPath();
      const firstMidX = (pts[lobes - 1][0] + pts[0][0]) * 0.5;
      const firstMidY = (pts[lobes - 1][1] + pts[0][1]) * 0.5;
      ctx.moveTo(firstMidX, firstMidY);
      for (let i = 0; i < lobes; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % lobes];
        ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
      }
      ctx.closePath();

      ctx.fillStyle = o.halftone !== false
        ? getHalftonePattern(ctx, color, {
            spacing: o.spacing || 7.5,
            dotRadius: o.dotRadius || 2.2,
            angle: o.angle !== undefined ? o.angle : 15,
            alpha: 0.78,
            baseFillAlpha: o.baseFillAlpha !== undefined ? o.baseFillAlpha : 0.36
          })
        : color;
      ctx.fill();
    });
  }

  function spotBar(ctx, x, y, w, h, opts) {
    const o = opts || {};
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    if (progress <= 0.001) return;
    const pal = o.palette || {};
    const color = o.color || pal.spot1 || '#F15B4C';
    const ox = o.offsetX !== undefined ? o.offsetX : (pal.misreg ? pal.misreg.x : 4);
    const oy = o.offsetY !== undefined ? o.offsetY : (pal.misreg ? pal.misreg.y : 3);
    const seed = o.seed || 907;
    const phase = o.phase || 0;
    const rng = mulberry32((seed >>> 0) + phase * 4099);

    const drawW = w * easeOutCubic(progress);
    const bx = x + ox;
    const by = y + oy;

    withRisoBlend(ctx, pal, function () {
      ctx.globalAlpha *= o.alpha !== undefined ? o.alpha : 0.85;
      // Slightly deckled printed edge polygon
      ctx.beginPath();
      ctx.moveTo(bx + (rng() - 0.5) * 2, by + (rng() - 0.5) * 2);
      ctx.lineTo(bx + drawW + (rng() - 0.5) * 2, by + (rng() - 0.5) * 2);
      ctx.lineTo(bx + drawW + (rng() - 0.5) * 2, by + h + (rng() - 0.5) * 2);
      ctx.lineTo(bx + (rng() - 0.5) * 2, by + h + (rng() - 0.5) * 2);
      ctx.closePath();

      ctx.fillStyle = o.halftone !== false
        ? getHalftonePattern(ctx, color, {
            spacing: o.spacing || 7,
            dotRadius: o.dotRadius || 2.0,
            angle: o.angle !== undefined ? o.angle : 45,
            alpha: 0.75,
            baseFillAlpha: o.baseFillAlpha !== undefined ? o.baseFillAlpha : 0.45
          })
        : color;
      ctx.fill();
    });
  }

  function spotHighlight(ctx, x, y, w, h, opts) {
    const o = opts || {};
    return spotBar(ctx, x, y, w, h, Object.assign({
      halftone: true,
      angle: 15,
      spacing: 8,
      dotRadius: 1.9,
      baseFillAlpha: 0.34,
      alpha: 0.76
    }, o));
  }

  // =========================================================================
  // 5. ANIMATED CHISEL-TIP HIGHLIGHTER SWEEP
  // =========================================================================

  function drawHighlighter(ctx, x, y, w, h, progress, opts) {
    const p = clamp(progress, 0, 1);
    if (p <= 0.005 || w <= 2) return;
    const o = opts || {};
    const pal = o.palette || {};
    const color = o.color || pal.highlighter || '#FBE056';
    const phase = o.phase || 0;
    const seed = o.seed || 1103;
    const rng = mulberry32((seed >>> 0) + phase * 199);

    const drawW = w * easeOutCubic(p);
    const bevel = Math.min(h * 0.32, 16); // realistic chisel-tip angle
    const tilt = o.tilt !== undefined ? o.tilt : -0.012;

    ctx.save();
    ctx.translate(x, y + h * 0.5);
    ctx.rotate(tilt);
    ctx.globalCompositeOperation = pal.isDark ? 'screen' : 'multiply';

    // Main translucent marker body with organic upper/lower hand wobble
    const steps = Math.max(4, Math.ceil(drawW / 38));
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const px = u * drawW;
      const wob = Math.sin(u * Math.PI * 2.5 + seed) * 1.4 + (rng() - 0.5) * 1.3;
      topPts.push([px + bevel * 0.5, -h * 0.5 + wob]);
      botPts.push([px - bevel * 0.5, h * 0.5 + wob]);
    }

    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
    for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
    ctx.closePath();

    ctx.globalAlpha = o.alpha !== undefined ? o.alpha : (pal.isDark ? 0.65 : 0.78);
    ctx.fillStyle = color;
    ctx.fill();

    // Wet-ink pooling ridges along top & bottom chisel edges + slight ink bleed at cap
    ctx.globalAlpha = pal.isDark ? 0.25 : 0.34;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2.5, h * 0.14);
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1] + 2);
    for (let i = 1; i < topPts.length; i++) ctx.lineTo(topPts[i][0], topPts[i][1] + 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(botPts[0][0], botPts[0][1] - 2);
    for (let i = 1; i < botPts.length; i++) ctx.lineTo(botPts[i][0], botPts[i][1] - 2);
    ctx.stroke();

    // Chisel-tip stop ink-bleed bead when stroke finishes
    if (p > 0.85) {
      const bleedA = ((p - 0.85) / 0.15) * (pal.isDark ? 0.22 : 0.28);
      ctx.globalAlpha = bleedA;
      ctx.beginPath();
      ctx.moveTo(drawW + bevel * 0.5 - 5, -h * 0.48);
      ctx.lineTo(drawW + bevel * 0.5 + 3, -h * 0.48);
      ctx.lineTo(drawW - bevel * 0.5 + 3, h * 0.48);
      ctx.lineTo(drawW - bevel * 0.5 - 5, h * 0.48);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // =========================================================================
  // 6. 12 PROCEDURAL HAND-DRAWN BOILING ICON / DIAGRAM PRIMITIVES
  // =========================================================================

  function drawGear(ctx, cx, cy, r, teeth, rot, opts) {
    const pts = [];
    const total = teeth * 4;
    for (let i = 0; i <= total; i++) {
      const a = rot + (i / total) * Math.PI * 2;
      const mod = i % 4;
      const rad = (mod === 1 || mod === 2) ? r * 1.18 : r * 0.86;
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }
    boilCurve(ctx, pts, Object.assign({ subdivisions: 1, close: true }, opts));
    boilCircle(ctx, cx, cy, r * 0.36, Object.assign({ seed: (opts.seed || 10) + 19, steps: 14 }, opts));
  }

  const ICONS = {
    brain_gears: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;

      // Misregistered dual-drum Risograph lobes
      spotBlob(ctx, cx - s * 0.24, cy - s * 0.06, s * 0.56, s * 0.52, {
        color: pal.spot1, palette: pal, phase: ph, seed: 1201, progress: p, offsetX: -5, offsetY: 4, angle: 45
      });
      spotBlob(ctx, cx + s * 0.24, cy + s * 0.02, s * 0.50, s * 0.46, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1202, progress: p, offsetX: 5, offsetY: -3, angle: 15
      });

      // Hand-drawn brain cloud silhouette
      const brainPts = [
        [cx - s * 0.12, cy + s * 0.52],
        [cx - s * 0.52, cy + s * 0.44],
        [cx - s * 0.78, cy + s * 0.12],
        [cx - s * 0.74, cy - s * 0.34],
        [cx - s * 0.42, cy - s * 0.62],
        [cx + s * 0.04, cy - s * 0.66],
        [cx + s * 0.48, cy - s * 0.54],
        [cx + s * 0.76, cy - s * 0.20],
        [cx + s * 0.72, cy + s * 0.22],
        [cx + s * 0.42, cy + s * 0.46],
        [cx + s * 0.12, cy + s * 0.50],
        [cx + s * 0.04, cy + s * 0.74]
      ];
      boilCurve(ctx, brainPts, { phase: ph, seed: 1203, color: ink, width: 4.4, progress: p, amp: 2.1 });
      // Center fold sulcus
      boilCurve(ctx, [
        [cx - s * 0.04, cy - s * 0.60],
        [cx - s * 0.08, cy - s * 0.18],
        [cx + s * 0.02, cy + s * 0.28]
      ], { phase: ph, seed: 1204, color: ink, width: 3.0, progress: p });

      // Interlocking turning gears inside
      const rot = o.t * 1.15;
      drawGear(ctx, cx - s * 0.26, cy - s * 0.06, s * 0.26, 7, rot, {
        phase: ph, seed: 1205, color: ink, width: 3.2, progress: clamp(p * 1.2 - 0.15, 0, 1)
      });
      drawGear(ctx, cx + s * 0.26, cy + s * 0.04, s * 0.21, 6, -rot * (7 / 6) + 0.35, {
        phase: ph, seed: 1206, color: ink, width: 3.2, progress: clamp(p * 1.2 - 0.25, 0, 1)
      });

      // Tiny thought sparks above
      for (let i = 0; i < 3; i++) {
        const ang = -Math.PI * 0.72 + i * 0.44;
        const pulse = 0.75 + 0.25 * Math.sin(o.t * 4.5 + i);
        boilLine(ctx,
          cx + Math.cos(ang) * s * 0.80, cy + Math.sin(ang) * s * 0.76,
          cx + Math.cos(ang) * s * (0.98 * pulse), cy + Math.sin(ang) * s * (0.94 * pulse),
          { phase: ph, seed: 1210 + i, color: pal.spot1, width: 3.6, progress: clamp(p * 1.4 - 0.3, 0, 1) }
        );
      }
    },

    hourglass: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const cycle = (o.t * 0.22) % 1;

      // Risograph teal glass tint (misregistered!)
      spotCircle(ctx, cx, cy - s * 0.34, s * 0.38, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1301, progress: p, offsetX: 5, offsetY: 3, alpha: 0.48
      });
      spotCircle(ctx, cx, cy + s * 0.34, s * 0.38, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1302, progress: p, offsetX: 5, offsetY: 3, alpha: 0.48
      });

      // Animated falling coral sand cones
      const topH = lerp(s * 0.42, s * 0.12, cycle);
      const botH = lerp(s * 0.14, s * 0.44, cycle);
      withRisoBlend(ctx, pal, function () {
        ctx.fillStyle = getHalftonePattern(ctx, pal.spot1, { spacing: 6.5, dotRadius: 2.1, angle: 45, baseFillAlpha: 0.52 });
        // Top sand
        ctx.beginPath();
        ctx.moveTo(cx - topH * 0.95 + 3, cy - topH + 3);
        ctx.lineTo(cx + topH * 0.95 + 3, cy - topH + 3);
        ctx.lineTo(cx + 3, cy - s * 0.03 + 3);
        ctx.closePath();
        ctx.fill();
        // Bottom sand mound
        ctx.beginPath();
        ctx.moveTo(cx + 3, cy + s * 0.66 - botH + 3);
        ctx.lineTo(cx + s * 0.46 + 3, cy + s * 0.68 + 3);
        ctx.lineTo(cx - s * 0.46 + 3, cy + s * 0.68 + 3);
        ctx.closePath();
        ctx.fill();
      });

      // Top & bottom wooden caps
      boilBox(ctx, cx - s * 0.62, cy - s * 0.84, s * 1.24, s * 0.16, {
        phase: ph, seed: 1303, color: ink, width: 4.2, progress: p, spotShadow: pal.spot3, palette: pal, shadowOffsetX: 4, shadowOffsetY: 4
      });
      boilBox(ctx, cx - s * 0.62, cy + s * 0.68, s * 1.24, s * 0.16, {
        phase: ph, seed: 1304, color: ink, width: 4.2, progress: p, spotShadow: pal.spot3, palette: pal, shadowOffsetX: 4, shadowOffsetY: 4
      });

      // Glass walls
      boilCurve(ctx, [
        [cx - s * 0.48, cy - s * 0.68],
        [cx - s * 0.44, cy - s * 0.24],
        [cx - s * 0.08, cy],
        [cx - s * 0.44, cy + s * 0.26],
        [cx - s * 0.48, cy + s * 0.68]
      ], { phase: ph, seed: 1305, color: ink, width: 4.2, progress: p });
      boilCurve(ctx, [
        [cx + s * 0.48, cy - s * 0.68],
        [cx + s * 0.44, cy - s * 0.24],
        [cx + s * 0.08, cy],
        [cx + s * 0.44, cy + s * 0.26],
        [cx + s * 0.48, cy + s * 0.68]
      ], { phase: ph, seed: 1306, color: ink, width: 4.2, progress: p });

      // Falling sand stream dots
      boilLine(ctx, cx, cy, cx, cy + s * 0.62 - botH * 0.7, {
        phase: ph, seed: 1307, color: pal.spot1, width: 3.4, dashed: [5, 7], progress: p
      });
    },

    snowball: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const roll = Math.sin(o.t * 2.2) * 0.12;
      const spin = o.t * 2.8;

      // Diagonal hill slope with Risograph teal halftone shadow underneath
      withRisoBlend(ctx, pal, function () {
        ctx.globalAlpha = 0.42 * easeOutCubic(p);
        ctx.fillStyle = getHalftonePattern(ctx, pal.spot2, { spacing: 7, dotRadius: 2.0, angle: 15, baseFillAlpha: 0.32 });
        ctx.beginPath();
        ctx.moveTo(cx - s * 0.92, cy - s * 0.04);
        ctx.lineTo(cx + s * 0.94, cy + s * 0.66);
        ctx.lineTo(cx + s * 0.94, cy + s * 0.86);
        ctx.lineTo(cx - s * 0.92, cy + s * 0.20);
        ctx.closePath();
        ctx.fill();
      });

      boilLine(ctx, cx - s * 0.94, cy - s * 0.08, cx + s * 0.94, cy + s * 0.64, {
        phase: ph, seed: 1401, color: ink, width: 4.2, progress: p
      });

      // Tiny seed snowball trailing behind on slope
      const tinyX = cx - s * 0.62;
      const tinyY = cy - s * 0.10;
      spotCircle(ctx, tinyX, tinyY, s * 0.12, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1402, progress: p, offsetX: 3, offsetY: 3
      });
      boilCircle(ctx, tinyX, tinyY, s * 0.12, { phase: ph, seed: 1403, color: ink, width: 3.0, progress: p });

      // Medium growing snowball
      const midX = cx - s * 0.24;
      const midY = cy - s * 0.02;
      spotCircle(ctx, midX, midY, s * 0.22, {
        color: pal.spot3, palette: pal, phase: ph, seed: 1404, progress: p, offsetX: 4, offsetY: 3, alpha: 0.65
      });
      boilCircle(ctx, midX, midY, s * 0.22, { phase: ph, seed: 1405, color: ink, width: 3.4, progress: p });

      // Hero giant snowball rolling downward
      const bx = cx + s * (0.34 + roll * 0.35);
      const by = cy + s * (0.04 + roll * 0.14);
      const br = s * 0.42;

      spotCircle(ctx, bx, by, br, {
        color: pal.spot1, palette: pal, phase: ph, seed: 1406, progress: p, offsetX: 6, offsetY: 5, alpha: 0.82
      });
      boilCircle(ctx, bx, by, br, { phase: ph, seed: 1407, color: ink, width: 4.4, progress: p, doubleLoop: true });

      // Rotating hand-drawn spiral inside the snowball to show continuous rolling
      const spPts = [];
      for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        const a = spin + u * Math.PI * 3.1;
        const rr = u * br * 0.72;
        spPts.push([bx + Math.cos(a) * rr, by + Math.sin(a) * rr]);
      }
      boilCurve(ctx, spPts, { phase: ph, seed: 1408, color: ink, width: 3.0, progress: p, amp: 1.5, subdivisions: 1 });

      // Motion swoosh arcs & kicked-up specks
      boilCurve(ctx, [
        [bx - br * 1.35, by - br * 0.62],
        [bx - br * 0.92, by - br * 0.86],
        [bx - br * 0.42, by - br * 0.88]
      ], { phase: ph, seed: 1409, color: pal.spot2, width: 3.2, progress: p });
    },

    lightbulb: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const pulse = 1 + Math.sin(o.t * 4.2) * 0.04;

      // Glowing sunflower / coral Risograph aura (visibly misregistered!)
      spotCircle(ctx, cx, cy - s * 0.14, s * 0.64 * pulse, {
        color: pal.spot3 || pal.highlighter, palette: pal, phase: ph, seed: 1501, progress: p, offsetX: 5, offsetY: -4, alpha: 0.72
      });
      spotCircle(ctx, cx, cy - s * 0.14, s * 0.46, {
        color: pal.spot1, palette: pal, phase: ph, seed: 1502, progress: p, offsetX: -5, offsetY: 4, alpha: 0.36, angle: 15
      });

      // Bulb glass silhouette
      const bulbPts = [
        [cx - s * 0.24, cy + s * 0.38],
        [cx - s * 0.28, cy + s * 0.18],
        [cx - s * 0.52, cy - s * 0.08],
        [cx - s * 0.50, cy - s * 0.44],
        [cx - s * 0.22, cy - s * 0.68],
        [cx + s * 0.22, cy - s * 0.68],
        [cx + s * 0.50, cy - s * 0.44],
        [cx + s * 0.52, cy - s * 0.08],
        [cx + s * 0.28, cy + s * 0.18],
        [cx + s * 0.24, cy + s * 0.38]
      ];
      boilCurve(ctx, bulbPts, { phase: ph, seed: 1503, color: ink, width: 4.6, progress: p });

      // Glowing filament coil inside
      boilCurve(ctx, [
        [cx - s * 0.12, cy + s * 0.36],
        [cx - s * 0.16, cy - s * 0.06],
        [cx - s * 0.06, cy - s * 0.22],
        [cx, cy - s * 0.08],
        [cx + s * 0.08, cy - s * 0.22],
        [cx + s * 0.16, cy - s * 0.06],
        [cx + s * 0.12, cy + s * 0.36]
      ], { phase: ph, seed: 1504, color: pal.spot1, width: 3.4, progress: p });

      // Screw base ridges
      for (let r = 0; r < 3; r++) {
        const ry = cy + s * (0.44 + r * 0.13);
        const rw = s * (0.25 - r * 0.025);
        boilLine(ctx, cx - rw, ry, cx + rw, ry, { phase: ph, seed: 1510 + r, color: ink, width: 4.2, progress: p });
      }
      boilCurve(ctx, [
        [cx - s * 0.14, cy + s * 0.74],
        [cx, cy + s * 0.84],
        [cx + s * 0.14, cy + s * 0.74]
      ], { phase: ph, seed: 1515, color: ink, width: 4.0, progress: p });

      // Sunburst insight rays
      const rayAngles = [-2.55, -2.05, -1.57, -1.09, -0.59, -0.1, 3.24];
      for (let i = 0; i < rayAngles.length; i++) {
        const a = rayAngles[i];
        const inner = s * 0.68;
        const outer = s * (0.90 + 0.09 * Math.sin(o.t * 5 + i * 1.2));
        boilLine(ctx,
          cx + Math.cos(a) * inner, cy - s * 0.16 + Math.sin(a) * inner,
          cx + Math.cos(a) * outer, cy - s * 0.16 + Math.sin(a) * outer,
          { phase: ph, seed: 1520 + i, color: i % 2 === 0 ? pal.spot1 : ink, width: 3.8, progress: clamp(p * 1.4 - 0.3, 0, 1) }
        );
      }
    },

    battery: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const bw = s * 1.16;
      const bh = s * 1.38;
      const bx = cx - bw * 0.5;
      const by = cy - bh * 0.44;
      const drainMode = !!o.drain;

      // Positive terminal nub
      boilBox(ctx, cx - bw * 0.24, by - s * 0.22, bw * 0.48, s * 0.22, {
        phase: ph, seed: 1601, color: ink, width: 4.0, progress: p, spotShadow: pal.spot2, palette: pal, shadowOffsetX: 4, shadowOffsetY: 3
      });

      // Main chassis with Risograph offset shadow
      boilBox(ctx, bx, by, bw, bh, {
        phase: ph, seed: 1602, color: ink, width: 4.6, progress: p,
        fill: pal.cardFill, spotShadow: drainMode ? pal.spot1 : pal.spot2, palette: pal, shadowOffsetX: 8, shadowOffsetY: 8, shadowAlpha: 0.42
      });

      // Charge bars (either draining burnout or charging up!)
      const bars = 4;
      const pad = 16;
      const barH = (bh - pad * 2 - 12 * (bars - 1)) / bars;
      const level = drainMode
        ? lerp(3.8, 0.95, clamp((o.t % 3.0) / 2.2, 0, 1))
        : lerp(1.0, 4.0, easeOutCubic(clamp((o.t % 3.0) / 2.0, 0, 1)));

      for (let i = 0; i < bars; i++) {
        const barIdxFromBottom = i;
        const barY = by + bh - pad - (i + 1) * barH - i * 12;
        const filled = clamp(level - barIdxFromBottom, 0, 1);
        if (filled > 0.05) {
          const bColor = (drainMode && barIdxFromBottom === 0) ? pal.spot1 : (barIdxFromBottom >= 2 ? pal.spot2 : pal.spot3);
          spotBar(ctx, bx + pad, barY, bw - pad * 2, barH, {
            color: bColor, palette: pal, phase: ph, seed: 1610 + i, progress: filled * p, offsetX: 3, offsetY: 2, alpha: 0.88
          });
          boilBox(ctx, bx + pad, barY, bw - pad * 2, barH, {
            phase: ph, seed: 1620 + i, color: ink, width: 2.6, progress: p, overshoot: 2
          });
        } else {
          // Empty bar hatched lightly
          boilBox(ctx, bx + pad, barY, bw - pad * 2, barH, {
            phase: ph, seed: 1620 + i, color: pal.inkSoft, width: 2.0, progress: p, overshoot: 2
          });
        }
      }

      // Lightning spark accent at corner
      const lx = bx + bw + s * 0.18;
      const ly = by + s * 0.05;
      boilCurve(ctx, [
        [lx + 10, ly - 24],
        [lx - 12, ly + 4],
        [lx + 4, ly + 4],
        [lx - 8, ly + 32]
      ], { phase: ph, seed: 1630, color: pal.spot1, width: 4.2, progress: p, subdivisions: 1 });
    },

    ladder: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;

      // Tilted rails
      const topL = [cx - s * 0.16, cy - s * 0.84];
      const botL = [cx - s * 0.58, cy + s * 0.82];
      const topR = [cx + s * 0.44, cy - s * 0.78];
      const botR = [cx + s * 0.04, cy + s * 0.86];

      // Subtle Risograph shadow rail behind
      spotBar(ctx, cx - s * 0.62, cy + s * 0.72, s * 1.24, s * 0.18, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1700, progress: p, alpha: 0.45
      });

      boilLine(ctx, botL[0], botL[1], topL[0], topL[1], { phase: ph, seed: 1701, color: ink, width: 5.0, progress: p });
      boilLine(ctx, botR[0], botR[1], topR[0], topR[1], { phase: ph, seed: 1702, color: ink, width: 5.0, progress: p });

      // 5 rungs with progressive highlight dots climbing up
      const rungs = 5;
      const activeRung = Math.floor((o.t * 1.5) % rungs);
      for (let i = 0; i < rungs; i++) {
        const u = 0.14 + (i / (rungs - 1)) * 0.72;
        const lx = lerp(botL[0], topL[0], u);
        const ly = lerp(botL[1], topL[1], u);
        const rx = lerp(botR[0], topR[0], u);
        const ry = lerp(botR[1], topR[1], u);
        boilLine(ctx, lx - 4, ly, rx + 4, ry, { phase: ph, seed: 1710 + i, color: ink, width: 4.2, progress: p });
        if (i <= activeRung) {
          spotCircle(ctx, rx + 24, ry, 10, {
            color: i === activeRung ? pal.spot1 : pal.spot2, palette: pal, phase: ph, seed: 1720 + i, progress: p, offsetX: 3, offsetY: 2
          });
        }
      }

      // Upward progress arrow alongside
      boilArrow(ctx, cx + s * 0.50, cy + s * 0.56, cx + s * 0.76, cy - s * 0.64, {
        phase: ph, seed: 1730, color: pal.spot1, width: 4.2, bend: -22, progress: p, headSize: 20
      });
    },

    loop_arrows: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const spin = o.t * 0.55;
      const rad = s * 0.70;

      // Two overlapping misregistered Risograph rings (overprint intersection!)
      spotCircle(ctx, cx - 10, cy - 6, rad * 0.88, {
        color: pal.spot1, palette: pal, phase: ph, seed: 1801, progress: p, offsetX: -5, offsetY: -4, alpha: 0.52, angle: 45
      });
      spotCircle(ctx, cx + 10, cy + 6, rad * 0.88, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1802, progress: p, offsetX: 5, offsetY: 4, alpha: 0.52, angle: 15
      });

      // Punch clean paper center so it reads as an organic printed donut/loop
      ctx.save();
      ctx.fillStyle = pal.paper;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Two sweeping chasing arrows around the ring
      for (let k = 0; k < 2; k++) {
        const baseA = spin + k * Math.PI;
        const arcPts = [];
        const steps = 14;
        const span = Math.PI * 0.72;
        for (let i = 0; i <= steps; i++) {
          const a = baseA + (i / steps) * span;
          arcPts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
        }
        boilCurve(ctx, arcPts, {
          phase: ph, seed: 1810 + k, color: ink, width: 5.2, progress: p, subdivisions: 1
        });

        // Arrowhead at end of arc
        if (p > 0.65) {
          const tip = arcPts[arcPts.length - 1];
          const prev = arcPts[arcPts.length - 2];
          const ang = Math.atan2(tip[1] - prev[1], tip[0] - prev[0]);
          const hs = 24;
          boilLine(ctx, tip[0], tip[1], tip[0] - Math.cos(ang - 0.58) * hs, tip[1] - Math.sin(ang - 0.58) * hs, {
            phase: ph, seed: 1820 + k, color: ink, width: 5.0, progress: p
          });
          boilLine(ctx, tip[0], tip[1], tip[0] - Math.cos(ang + 0.58) * hs, tip[1] - Math.sin(ang + 0.58) * hs, {
            phase: ph, seed: 1830 + k, color: ink, width: 5.0, progress: p
          });
        }
      }

      // Optional nested mini spark / +1% stamp in center
      if (o.centerLabel) {
        ctx.save();
        ctx.font = '700 ' + Math.round(size * 0.17) + 'px "Lora", Georgia, serif';
        ctx.fillStyle = ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(o.centerLabel, cx, cy + 2);
        ctx.restore();
      }
    },

    scale_balance: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;

      // Tilt gradually toward the right side ("1% daily" outweighs "100% once"!)
      const tilt = lerp(-0.14, 0.24, easeInOutCubic(clamp((o.localT !== undefined ? o.localT : o.t) / 2.2, 0, 1)))
        + Math.sin(o.t * 2.8) * 0.03;

      // Fulcrum pedestal with hatched shadow
      spotBlob(ctx, cx, cy + s * 0.56, s * 0.50, s * 0.22, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1901, progress: p, alpha: 0.55
      });
      boilCurve(ctx, [
        [cx - s * 0.34, cy + s * 0.66],
        [cx, cy + s * 0.08],
        [cx + s * 0.34, cy + s * 0.66],
        [cx - s * 0.34, cy + s * 0.66]
      ], { phase: ph, seed: 1902, color: ink, width: 4.4, progress: p });
      boilLine(ctx, cx - s * 0.52, cy + s * 0.68, cx + s * 0.52, cy + s * 0.68, {
        phase: ph, seed: 1903, color: ink, width: 5.0, progress: p
      });

      // Tilting beam
      const beamLen = s * 0.80;
      const lx = cx - Math.cos(tilt) * beamLen;
      const ly = cy + s * 0.02 - Math.sin(tilt) * beamLen;
      const rx = cx + Math.cos(tilt) * beamLen;
      const ry = cy + s * 0.02 + Math.sin(tilt) * beamLen;
      boilLine(ctx, lx, ly, rx, ry, { phase: ph, seed: 1904, color: ink, width: 5.0, progress: p });
      boilCircle(ctx, cx, cy + s * 0.02, 11, { phase: ph, seed: 1905, color: ink, width: 3.6, progress: p });

      // Left pan (one big hollow sprint block)
      const panDrop = s * 0.44;
      boilLine(ctx, lx, ly, lx - 26, ly + panDrop, { phase: ph, seed: 1906, color: ink, width: 2.6, progress: p });
      boilLine(ctx, lx, ly, lx + 26, ly + panDrop, { phase: ph, seed: 1907, color: ink, width: 2.6, progress: p });
      boilCurve(ctx, [
        [lx - 36, ly + panDrop],
        [lx, ly + panDrop + 16],
        [lx + 36, ly + panDrop]
      ], { phase: ph, seed: 1908, color: ink, width: 4.0, progress: p });
      spotCircle(ctx, lx, ly + panDrop - 16, 22, {
        color: pal.spot2, palette: pal, phase: ph, seed: 1909, progress: p, offsetX: -3, offsetY: 3
      });
      boilCircle(ctx, lx, ly + panDrop - 16, 22, { phase: ph, seed: 1910, color: ink, width: 3.2, progress: p });

      // Right pan (stacked tiny glowing daily blocks outweighing it!)
      boilLine(ctx, rx, ry, rx - 30, ry + panDrop, { phase: ph, seed: 1911, color: ink, width: 2.6, progress: p });
      boilLine(ctx, rx, ry, rx + 30, ry + panDrop, { phase: ph, seed: 1912, color: ink, width: 2.6, progress: p });
      boilCurve(ctx, [
        [rx - 40, ry + panDrop],
        [rx, ry + panDrop + 18],
        [rx + 40, ry + panDrop]
      ], { phase: ph, seed: 1913, color: ink, width: 4.0, progress: p });

      // Stack of 5 vibrant coral spot blocks cleanly seated in right pan
      for (let b = 0; b < 5; b++) {
        const col = b % 2;
        const row = Math.floor(b / 2);
        const bx = rx - 15 + col * 24 + (row === 2 ? 12 : 0);
        const by = ry + panDrop - 16 - row * 18;
        spotBar(ctx, bx - 9, by - 9, 19, 17, {
          color: pal.spot1, palette: pal, phase: ph, seed: 1920 + b, progress: p, offsetX: 3, offsetY: 2
        });
        boilBox(ctx, bx - 9, by - 9, 19, 17, {
          phase: ph, seed: 1930 + b, color: ink, width: 2.4, progress: p, overshoot: 1.5
        });
      }
    },

    clock: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const r = s * 0.78;

      // Misregistered halftone face + subtle pie progress sweep
      spotCircle(ctx, cx, cy, r, {
        color: pal.spot3 || pal.highlighter, palette: pal, phase: ph, seed: 2001, progress: p, offsetX: 5, offsetY: 4, alpha: 0.45
      });

      const minAng = -Math.PI * 0.5 + o.t * 2.1;
      const hrAng = -Math.PI * 0.5 + o.t * 0.35;

      // Coral wedge swept by minute hand
      withRisoBlend(ctx, pal, function () {
        ctx.globalAlpha = 0.55 * easeOutCubic(p);
        ctx.fillStyle = getHalftonePattern(ctx, pal.spot1, { spacing: 6.5, dotRadius: 2.0, angle: 45, baseFillAlpha: 0.40 });
        ctx.beginPath();
        ctx.moveTo(cx + 3, cy + 3);
        ctx.arc(cx + 3, cy + 3, r * 0.82, -Math.PI * 0.5, minAng);
        ctx.closePath();
        ctx.fill();
      });

      boilCircle(ctx, cx, cy, r, { phase: ph, seed: 2002, color: ink, width: 4.8, progress: p, doubleLoop: true });

      // 12 hour ticks
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const inner = i % 3 === 0 ? r * 0.72 : r * 0.82;
        boilLine(ctx,
          cx + Math.cos(a) * inner, cy + Math.sin(a) * inner,
          cx + Math.cos(a) * (r * 0.93), cy + Math.sin(a) * (r * 0.93),
          { phase: ph, seed: 2010 + i, color: ink, width: i % 3 === 0 ? 4.0 : 2.4, progress: p, doubleStroke: false }
        );
      }

      // Hands + center pin
      boilLine(ctx, cx, cy, cx + Math.cos(hrAng) * r * 0.48, cy + Math.sin(hrAng) * r * 0.48, {
        phase: ph, seed: 2030, color: ink, width: 5.4, progress: p
      });
      boilLine(ctx, cx, cy, cx + Math.cos(minAng) * r * 0.72, cy + Math.sin(minAng) * r * 0.72, {
        phase: ph, seed: 2031, color: pal.spot1, width: 4.2, progress: p
      });
      boilCircle(ctx, cx, cy, 8, { phase: ph, seed: 2032, color: ink, width: 4.0, progress: p });
    },

    chart_curve: function (ctx, cx, cy, size, o) {
      const w = o.width || size * 1.9;
      const h = o.height || size * 1.15;
      const x0 = cx - w * 0.48;
      const y0 = cy + h * 0.42;
      const x1 = cx + w * 0.48;
      const y1 = cy - h * 0.46;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;

      // Subtle dashed baseline grid inside chart
      for (let g = 1; g <= 3; g++) {
        const gy = lerp(y0, y1, g / 4);
        boilLine(ctx, x0, gy, x1, gy, {
          phase: ph, seed: 2100 + g, color: pal.inkSoft, width: 1.5, dashed: [8, 12], alpha: 0.35, progress: p, doubleStroke: false
        });
      }

      // Build exponential J-curve points (`1.01^day` normalized)
      const curvePts = [];
      const flatPts = [];
      const N = 24;
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const px = lerp(x0 + 8, x1 - 16, u);
        // True exponential shape (slow start, dramatic hockey-stick lift after u > 0.5)
        const expVal = (Math.pow(1.01, u * 365) - 1) / (Math.pow(1.01, 365) - 1);
        const py = lerp(y0 - 18, y1 + 14, expVal);
        curvePts.push([px, py]);

        // "100% Once" sprint spikes at Day 1 then decays flat!
        const sprintVal = 0.22 * Math.exp(-u * 4.5) + 0.05;
        flatPts.push([px, lerp(y0 - 18, y1 + 14, sprintVal)]);
      }

      const drawP = easeOutCubic(clamp((p - 0.08) / 0.82, 0, 1));
      const visCount = Math.max(2, Math.floor(drawP * (N + 1)));

      // Risograph halftone coral area fill under exponential curve (misregistered!)
      if (visCount >= 2) {
        withRisoBlend(ctx, pal, function () {
          ctx.globalAlpha = 0.62;
          ctx.fillStyle = getHalftonePattern(ctx, pal.spot1, {
            spacing: 7, dotRadius: 2.2, angle: 45, baseFillAlpha: 0.36
          });
          ctx.beginPath();
          ctx.moveTo(curvePts[0][0] + 5, y0 + 4);
          for (let i = 0; i < visCount; i++) {
            ctx.lineTo(curvePts[i][0] + 5, curvePts[i][1] + 4);
          }
          ctx.lineTo(curvePts[visCount - 1][0] + 5, y0 + 4);
          ctx.closePath();
          ctx.fill();
        });
      }

      // Risograph teal flat-line sprint curve
      boilCurve(ctx, flatPts, {
        phase: ph, seed: 2110, color: pal.spot2, width: 4.0, dashed: [12, 9], progress: clamp(p * 1.2, 0, 1), subdivisions: 1
      });

      // Bold boiling exponential curve (ink + coral shadow pass)
      boilCurve(ctx, curvePts, {
        phase: ph, seed: 2111, color: pal.spot1, width: 8.5, progress: drawP, subdivisions: 1, alpha: 0.55, doubleStroke: false
      });
      boilCurve(ctx, curvePts, {
        phase: ph, seed: 2112, color: ink, width: 5.2, progress: drawP, subdivisions: 1
      });

      // Hand-drawn X and Y axes with arrowheads
      boilArrow(ctx, x0, y0 + 8, x0, y1 - 14, { phase: ph, seed: 2115, color: ink, width: 4.4, headSize: 16, progress: clamp(p * 2.2, 0, 1) });
      boilArrow(ctx, x0 - 8, y0, x1 + 14, y0, { phase: ph, seed: 2116, color: ink, width: 4.4, headSize: 16, progress: clamp(p * 2.2, 0, 1) });

      // Glowing circled apex dot when curve reaches peak
      if (drawP > 0.78) {
        const apex = curvePts[N];
        const pop = easeOutBack((drawP - 0.78) / 0.22);
        spotCircle(ctx, apex[0], apex[1], 24 * pop, {
          color: pal.spot3 || pal.highlighter, palette: pal, phase: ph, seed: 2120, progress: 1, offsetX: 4, offsetY: -3, alpha: 0.85
        });
        boilCircle(ctx, apex[0], apex[1], 14 * pop, { phase: ph, seed: 2121, color: ink, width: 4.0, progress: 1 });
      }

      // Axis labels inside chart area
      ctx.save();
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.fillStyle = pal.inkSoft;
      ctx.textAlign = 'left';
      ctx.fillText(o.xStartLabel || 'DAY 1', x0 + 6, y0 + 34);
      ctx.textAlign = 'right';
      ctx.fillText(o.xEndLabel || 'DAY 365', x1, y0 + 34);

      ctx.font = '600 28px "Fredoka", sans-serif';
      ctx.fillStyle = pal.spot2;
      ctx.textAlign = 'right';
      ctx.fillText(o.flatLabel || '100% Once (burnout)', x1 - 10, flatPts[N - 2][1] - 14);
      ctx.restore();
    },

    person_doodle: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const bob = Math.sin(o.t * 3.0) * 4;

      // Misregistered sweater body spot-color fill
      spotBlob(ctx, cx, cy + s * 0.42 + bob * 0.4, s * 0.54, s * 0.44, {
        color: pal.spot2, palette: pal, phase: ph, seed: 2201, progress: p, offsetX: 5, offsetY: 4, angle: 15
      });

      // Head with subtle warm coral cheek tint
      const headY = cy - s * 0.34 + bob;
      spotCircle(ctx, cx + s * 0.14, headY + s * 0.08, s * 0.12, {
        color: pal.spot1, palette: pal, phase: ph, seed: 2202, progress: p, offsetX: 2, offsetY: 2, alpha: 0.55
      });
      boilCircle(ctx, cx, headY, s * 0.34, { phase: ph, seed: 2203, color: ink, width: 4.4, progress: p });

      // Expressive hair tuft
      boilCurve(ctx, [
        [cx - s * 0.24, headY - s * 0.24],
        [cx - s * 0.08, headY - s * 0.48],
        [cx + s * 0.04, headY - s * 0.32],
        [cx + s * 0.22, headY - s * 0.44],
        [cx + s * 0.26, headY - s * 0.22]
      ], { phase: ph, seed: 2204, color: ink, width: 3.8, progress: p });

      // Eyes & warm smile
      ctx.save();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(cx - s * 0.11, headY - s * 0.02, 5.5, 0, Math.PI * 2);
      ctx.arc(cx + s * 0.12, headY - s * 0.02, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      boilCurve(ctx, [
        [cx - s * 0.12, headY + s * 0.12],
        [cx + s * 0.01, headY + s * 0.20],
        [cx + s * 0.14, headY + s * 0.11]
      ], { phase: ph, seed: 2205, color: ink, width: 3.2, progress: p });

      // Shoulders / sweater outline
      boilCurve(ctx, [
        [cx - s * 0.52, cy + s * 0.78],
        [cx - s * 0.46, cy + s * 0.20],
        [cx - s * 0.18, cy + s * 0.06],
        [cx + s * 0.18, cy + s * 0.06],
        [cx + s * 0.46, cy + s * 0.20],
        [cx + s * 0.52, cy + s * 0.78]
      ], { phase: ph, seed: 2206, color: ink, width: 4.4, progress: p });

      // Floating spark / exclamation accent near head
      const sx = cx + s * 0.54;
      const sy = headY - s * 0.22;
      boilLine(ctx, sx, sy - 22, sx + 4, sy + 4, { phase: ph, seed: 2207, color: pal.spot1, width: 4.8, progress: p });
      boilCircle(ctx, sx + 4, sy + 18, 4.5, { phase: ph, seed: 2208, color: pal.spot1, width: 3.8, progress: p });
    },

    magnifying_glass: function (ctx, cx, cy, size, o) {
      const s = size * 0.5;
      const p = o.progress;
      const ph = o.phase;
      const pal = o.palette;
      const ink = pal.ink;
      const scanX = Math.sin(o.t * 2.0) * 8;
      const scanY = Math.cos(o.t * 1.5) * 6;
      const lx = cx - s * 0.16 + scanX;
      const ly = cy - s * 0.16 + scanY;
      const lr = s * 0.52;

      // Tiny notebook text lines being inspected beneath lens
      for (let i = 0; i < 3; i++) {
        boilLine(ctx, cx - s * 0.62, cy - s * 0.22 + i * 24, cx + s * 0.16, cy - s * 0.22 + i * 24, {
          phase: ph, seed: 2300 + i, color: pal.inkSoft, width: 2.6, alpha: 0.45, progress: p, doubleStroke: false
        });
      }

      // Teal Risograph glass lens tint (misregistered!)
      spotCircle(ctx, lx, ly, lr, {
        color: pal.spot2, palette: pal, phase: ph, seed: 2305, progress: p, offsetX: 5, offsetY: 4, alpha: 0.50
      });

      // Handle with coral grip band
      const hx1 = lx + lr * 0.72;
      const hy1 = ly + lr * 0.72;
      const hx2 = lx + lr * 1.55;
      const hy2 = ly + lr * 1.55;
      boilLine(ctx, hx1, hy1, hx2, hy2, { phase: ph, seed: 2306, color: pal.spot1, width: 16, progress: p, doubleStroke: false });
      boilLine(ctx, hx1, hy1, hx2, hy2, { phase: ph, seed: 2307, color: ink, width: 5.2, progress: p });

      // Bold bezel circle
      boilCircle(ctx, lx, ly, lr, { phase: ph, seed: 2308, color: ink, width: 5.4, progress: p, doubleLoop: true });

      // Crisp specular glare arc inside lens
      boilCurve(ctx, [
        [lx - lr * 0.55, ly - lr * 0.18],
        [lx - lr * 0.36, ly - lr * 0.52],
        [lx - lr * 0.04, ly - lr * 0.62]
      ], { phase: ph, seed: 2309, color: pal.isDark ? '#FFFFFF' : pal.cardFill, width: 5.0, progress: p, doubleStroke: false });
    }
  };

  function drawIcon(ctx, name, cx, cy, size, opts) {
    const fn = ICONS[name] || ICONS.lightbulb;
    const o = Object.assign({
      t: 0,
      localT: 0,
      progress: 1,
      phase: 0,
      palette: (root.RISO_PALETTES && root.RISO_PALETTES['coral-teal-indigo']) || {}
    }, opts || {});
    ctx.save();
    fn(ctx, cx, cy, size, o);
    ctx.restore();
  }

  // =========================================================================
  // 7. TYPOGRAPHY, TEXT WRAPPING & SAFE-ZONE KINETIC CAPTIONS
  // =========================================================================

  function wrapLines(ctx, text, maxWidth) {
    const paragraphs = String(text || '').split('\n');
    const lines = [];
    for (let p = 0; p < paragraphs.length; p++) {
      const words = paragraphs[p].trim().split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      let cur = words[0];
      for (let i = 1; i < words.length; i++) {
        const test = cur + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          cur = test;
        } else {
          lines.push(cur);
          cur = words[i];
        }
      }
      lines.push(cur);
    }
    return lines;
  }

  /**
   * Draws wrapped headline text inside safe zone and sweeps an animated
   * chisel-tip highlighter behind any matching `highlightWord` substring!
   */
  function drawHeadline(ctx, text, x, y, maxWidth, opts) {
    const o = opts || {};
    const fontSize = o.fontSize || 88;
    const lineHeight = o.lineHeight || Math.round(fontSize * 1.12);
    const fontFamily = o.fontFamily || '"Lora", Georgia, serif';
    const weight = o.weight || '700';
    const align = o.align || 'left';
    const pal = o.palette || {};
    const phase = o.phase || 0;
    const progress = o.progress !== undefined ? clamp(o.progress, 0, 1) : 1;
    const hlWord = o.highlightWord || '';
    const hlProg = o.highlightProgress !== undefined ? clamp(o.highlightProgress, 0, 1) : 0;

    ctx.save();
    ctx.font = weight + ' ' + fontSize + 'px ' + fontFamily;
    ctx.textBaseline = 'top';
    ctx.textAlign = align;

    const lines = wrapLines(ctx, text, maxWidth);
    const rise = (1 - easeOutCubic(progress)) * 16;
    ctx.globalAlpha *= easeOutCubic(clamp(progress * 1.6, 0, 1));

    // Pass 1: Animated chisel-tip highlighter behind target substring
    if (hlWord && hlProg > 0.01) {
      const targetLower = hlWord.toLowerCase();
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const idx = line.toLowerCase().indexOf(targetLower);
        if (idx >= 0) {
          const prefix = line.slice(0, idx);
          const match = line.slice(idx, idx + hlWord.length);
          const totalW = ctx.measureText(line).width;
          const prefixW = ctx.measureText(prefix).width;
          const matchW = ctx.measureText(match).width;
          let lineLeft = x;
          if (align === 'center') lineLeft = x - totalW * 0.5;
          else if (align === 'right') lineLeft = x - totalW;

          drawHighlighter(
            ctx,
            lineLeft + prefixW - 8,
            y + i * lineHeight + rise + fontSize * 0.12,
            matchW + 18,
            fontSize * 0.88,
            hlProg,
            {
              palette: pal,
              color: o.highlightColor || pal.highlighter,
              phase: phase,
              seed: 3100 + i
            }
          );
        }
      }
    }

    // Pass 2: Subtle Risograph 2px spot-color misregistration shadow on large hooks
    if (o.risoEcho && !pal.isDark) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = hexToRgba(o.echoColor || pal.spot1, 0.24);
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], x + 3.5, y + i * lineHeight + rise + 2.5);
      }
      ctx.restore();
    }

    // Pass 3: Crisp primary dark ink typography (>= 7:1 contrast)
    ctx.fillStyle = o.color || pal.ink;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineHeight + rise);
    }
    ctx.restore();

    return y + lines.length * lineHeight;
  }

  function buildCaptionCues(words, storyboard) {
    if (Array.isArray(words) && words.length > 0) {
      const cues = [];
      let i = 0;
      while (i < words.length) {
        const chunk = words.slice(i, i + 4);
        let cut = chunk.length;
        for (let k = 0; k < chunk.length; k++) {
          const w = String(chunk[k].w || chunk[k].word || '');
          if (/[.,!?;:]$/.test(w) && k >= 1) {
            cut = k + 1;
            break;
          }
        }
        const slice = chunk.slice(0, cut);
        i += slice.length;
        const start = Number(slice[0].start !== undefined ? slice[0].start : slice[0].t || 0);
        const last = slice[slice.length - 1];
        const end = Math.max(Number(last.end !== undefined ? last.end : start + 0.55), start + 0.45);
        cues.push({
          start: start,
          end: end,
          words: slice.map(function (item) {
            return {
              text: String(item.w || item.word || ''),
              start: Number(item.start !== undefined ? item.start : item.t || start),
              end: Number(item.end !== undefined ? item.end : end)
            };
          })
        });
      }
      return cues;
    }

    // Fallback to storyboard.captions if no external words.json provided
    const raw = (storyboard && storyboard.captions) || [];
    return raw.map(function (c) {
      const parts = String(c.text || '').trim().split(/\s+/).filter(Boolean);
      const dur = Math.max(0.4, (c.end - c.start));
      return {
        start: c.start,
        end: c.end,
        words: parts.map(function (w, idx) {
          return {
            text: w,
            start: c.start + (idx / Math.max(1, parts.length)) * dur,
            end: c.start + ((idx + 1) / Math.max(1, parts.length)) * dur
          };
        })
      };
    });
  }

  function drawKineticCaptions(ctx, t, cues, pal, phase) {
    if (!cues || !cues.length) return;
    let active = null;
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].start && t < cues[i].end) {
        active = cues[i];
        break;
      }
    }
    if (!active || !active.words.length) return;

    const maxW = 760; // strictly inside SAFE x: 60..885 (centered at cx=472.5 -> 92..852)
    const fontSize = 44;
    const lineH = 58;

    ctx.save();
    ctx.font = '600 ' + fontSize + 'px "Fredoka", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // Word-wrap into 1-2 lines preserving word timing
    const lines = [];
    let curLine = [];
    let curW = 0;
    const spaceW = ctx.measureText(' ').width;
    for (let i = 0; i < active.words.length; i++) {
      const wd = active.words[i];
      const ww = ctx.measureText(wd.text).width;
      if (curLine.length > 0 && curW + spaceW + ww > maxW) {
        lines.push({ words: curLine, width: curW });
        curLine = [{ wd: wd, width: ww }];
        curW = ww;
      } else {
        curW += (curLine.length ? spaceW : 0) + ww;
        curLine.push({ wd: wd, width: ww });
      }
    }
    if (curLine.length) lines.push({ words: curLine, width: curW });

    const blockH = lines.length * lineH + 24;
    const boxW = Math.min(790, Math.max.apply(null, lines.map(function (l) { return l.width; })) + 56);
    const boxX = SAFE.cx - boxW * 0.5;
    const boxY = Math.min(1468 - blockH, 1344); // strictly above SAFE.bottom (1500)!

    // Soft paper-matched backing pill with sketchy ink border for guaranteed contrast
    ctx.fillStyle = pal.captionBg || 'rgba(246, 241, 227, 0.92)';
    ctx.fillRect(boxX, boxY, boxW, blockH);
    boilBox(ctx, boxX, boxY, boxW, blockH, {
      phase: phase, seed: 4201, color: pal.ink, width: 2.6, overshoot: 3, amp: 1.2
    });

    const startY = boxY + 12 + lineH * 0.5;
    for (let li = 0; li < lines.length; li++) {
      const ln = lines[li];
      let x = SAFE.cx - ln.width * 0.5;
      const y = startY + li * lineH;

      for (let wi = 0; wi < ln.words.length; wi++) {
        const entry = ln.words[wi];
        const isCurrent = t >= entry.wd.start && t < entry.wd.end + 0.08;
        const isSpoken = t >= entry.wd.start;

        if (isCurrent) {
          drawHighlighter(ctx, x - 6, y - fontSize * 0.50, entry.width + 12, fontSize * 0.98, 1, {
            palette: pal, color: pal.highlighter, phase: phase, seed: 4250 + wi, tilt: -0.015
          });
        }

        ctx.fillStyle = isSpoken ? pal.ink : pal.inkSoft;
        ctx.fillText(entry.wd.text, x, y);
        x += entry.width + spaceW;
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 8. BEAT STAGE RENDERERS (COMPARISON / PREDICTION / CHART / LOOP / HERO)
  // =========================================================================

  function renderBeatContent(ctx, beat, beatIdx, totalBeats, localT, t, pal, phase) {
    const enter = clamp(localT / 0.45, 0, 1);
    const drawP = clamp(localT / 0.72, 0, 1);
    const hlP = clamp((localT - 0.28) / 0.52, 0, 1);

    // 1. Top Zine Issue Stamp & Beat Dots (y: 256..312, strictly inside SAFE x: 60..885)
    ctx.save();
    const stampText = beat.stamp || ('PAGE // 0' + (beatIdx + 1));
    ctx.font = '500 26px "JetBrains Mono", monospace';
    ctx.fillStyle = pal.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const stampW = ctx.measureText(stampText).width + 26;
    spotBar(ctx, SAFE.left + 12, SAFE.top + 8, stampW, 38, {
      color: beatIdx % 2 === 0 ? pal.spot2 : pal.spot1,
      palette: pal, phase: phase, seed: 5000 + beatIdx, progress: easeOutCubic(enter),
      offsetX: 3, offsetY: 3, alpha: 0.42
    });
    boilBox(ctx, SAFE.left + 12, SAFE.top + 8, stampW, 38, {
      phase: phase, seed: 5010 + beatIdx, color: pal.ink, width: 2.2, overshoot: 2.5, progress: easeOutCubic(enter)
    });
    ctx.fillText(stampText, SAFE.left + 25, SAFE.top + 28);

    // Beat progress indicator dots (right-aligned inside SAFE.right = 885)
    const dotRight = SAFE.right - 22;
    const dotY = SAFE.top + 27;
    for (let b = 0; b < totalBeats; b++) {
      const dx = dotRight - (totalBeats - 1 - b) * 32;
      if (b === beatIdx) {
        spotCircle(ctx, dx, dotY, 10, {
          color: pal.spot1, palette: pal, phase: phase, seed: 5020 + b, offsetX: 2, offsetY: 2
        });
        boilCircle(ctx, dx, dotY, 10, { phase: phase, seed: 5030 + b, color: pal.ink, width: 2.6 });
      } else {
        boilCircle(ctx, dx, dotY, 7, { phase: phase, seed: 5030 + b, color: pal.inkSoft, width: 2.2, doubleStroke: false });
      }
    }

    // Boiling top horizontal divider
    boilLine(ctx, SAFE.left + 12, SAFE.top + 62, SAFE.right - 12, SAFE.top + 62, {
      phase: phase, seed: 5040 + beatIdx, color: pal.ink, width: 2.4, alpha: 0.55, progress: easeOutCubic(enter)
    });
    ctx.restore();

    // 2. Editorial Serif Headline (`Lora`, >= 84px on hook beat!)
    const isHook = beatIdx === 0 || beat.role === 'hook';
    const titlePx = beat.titleSize || (isHook ? 90 : 72);
    const titleAlign = beat.align || 'left';
    const titleX = titleAlign === 'center' ? SAFE.cx : SAFE.left + 16;
    const afterTitleY = drawHeadline(ctx, beat.title || '', titleX, SAFE.top + 82, SAFE.width - 32, {
      fontSize: titlePx,
      lineHeight: Math.round(titlePx * 1.12),
      align: titleAlign,
      palette: pal,
      phase: phase,
      progress: enter,
      highlightWord: beat.highlightWord || '',
      highlightColor: beat.highlightColor || pal.highlighter,
      highlightProgress: hlP,
      risoEcho: true,
      echoColor: beatIdx % 2 === 0 ? pal.spot1 : pal.spot2
    });

    // Optional subtitle right below headline
    let stageTop = afterTitleY + 14;
    if (beat.subtitle) {
      ctx.save();
      ctx.font = '500 36px "Fredoka", sans-serif';
      ctx.fillStyle = pal.inkSoft;
      ctx.textAlign = titleAlign;
      ctx.textBaseline = 'top';
      ctx.globalAlpha = easeOutCubic(clamp((localT - 0.14) / 0.4, 0, 1));
      const subLines = wrapLines(ctx, beat.subtitle, SAFE.width - 36);
      for (let i = 0; i < subLines.length; i++) {
        ctx.fillText(subLines[i], titleX, stageTop + i * 44);
      }
      stageTop += subLines.length * 44 + 14;
      ctx.restore();
    }

    // 3. Beat Layout Stage (centered in SAFE.cx = 472.5, y: ~550..1130)
    const stageCenterY = Math.max(stageTop + 235, 815);
    const layout = beat.layout || 'hero_icon';

    if (layout === 'comparison') {
      const leftItem = beat.left || { icon: 'battery', label: '100% Once', sub: 'Fast burnout', drain: true };
      const rightItem = beat.right || { icon: 'snowball', label: '1% Daily', sub: 'Quiet compounding' };
      const cardW = 356;
      const cardY = Math.max(stageTop + 16, 610);
      const maxCardBottom = beat.callout ? 1132 : 1240;
      const cardH = Math.min(448, Math.max(380, maxCardBottom - cardY));
      const leftX = SAFE.left + 18;
      const rightX = SAFE.right - 18 - cardW;
      const iconOffY = Math.round(cardH * 0.37);
      const labelOffY = Math.round(cardH * 0.76);
      const subOffY = Math.round(cardH * 0.88);

      // Left sketched card
      boilBox(ctx, leftX, cardY, cardW, cardH, {
        phase: phase, seed: 5101, color: pal.ink, width: 3.4, fill: pal.cardFill,
        interiorTint: pal.spot2, interiorAlpha: 0.16,
        spotShadow: pal.spot2, palette: pal, shadowOffsetX: 9, shadowOffsetY: 9, shadowAlpha: 0.58, progress: drawP
      });
      drawIcon(ctx, leftItem.icon, leftX + cardW * 0.5, cardY + iconOffY, 218, {
        t: t, localT: localT, progress: drawP, phase: phase, palette: pal, drain: leftItem.drain
      });
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '700 40px "Lora", Georgia, serif';
      ctx.fillStyle = pal.ink;
      ctx.fillText(leftItem.label, leftX + cardW * 0.5, cardY + labelOffY);
      ctx.font = '500 32px "Fredoka", sans-serif';
      ctx.fillStyle = pal.inkSoft;
      ctx.fillText(leftItem.sub || '', leftX + cardW * 0.5, cardY + subOffY);
      ctx.restore();

      // Right sketched card (highlighted winner side)
      const rightP = clamp((localT - 0.18) / 0.65, 0, 1);
      boilBox(ctx, rightX, cardY, cardW, cardH, {
        phase: phase, seed: 5102, color: pal.ink, width: 3.8, fill: pal.cardFill,
        interiorTint: pal.spot1, interiorAlpha: 0.18,
        spotShadow: pal.spot1, palette: pal, shadowOffsetX: 10, shadowOffsetY: 10, shadowAlpha: 0.72, progress: rightP
      });
      drawIcon(ctx, rightItem.icon, rightX + cardW * 0.5, cardY + iconOffY, 224, {
        t: t, localT: localT, progress: rightP, phase: phase, palette: pal
      });
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = '700 40px "Lora", Georgia, serif';
      ctx.fillStyle = pal.ink;
      ctx.fillText(rightItem.label, rightX + cardW * 0.5, cardY + labelOffY);
      ctx.font = '600 32px "Fredoka", sans-serif';
      ctx.fillStyle = pal.spot1;
      ctx.fillText(rightItem.sub || '', rightX + cardW * 0.5, cardY + subOffY);
      ctx.restore();

      // Center boiling VS badge overlapping divider
      const vsX = SAFE.cx;
      const vsY = cardY + cardH * 0.44;
      spotCircle(ctx, vsX, vsY, 38, {
        color: pal.spot3 || pal.highlighter, palette: pal, phase: phase, seed: 5103, progress: rightP, offsetX: 3, offsetY: 3, alpha: 0.92
      });
      boilCircle(ctx, vsX, vsY, 36, { phase: phase, seed: 5104, color: pal.ink, width: 3.8, progress: rightP });
      ctx.save();
      ctx.font = '700 34px "JetBrains Mono", monospace';
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', vsX, vsY + 2);
      ctx.restore();
    } else if (layout === 'prediction') {
      // Top illustration (bolder scale_balance + countdown clock)
      const iconY = stageTop + 178;
      drawIcon(ctx, beat.icon || 'scale_balance', SAFE.cx - 102, iconY, 318, {
        t: t, localT: localT, progress: drawP, phase: phase, palette: pal
      });
      drawIcon(ctx, beat.secondaryIcon || 'clock', SAFE.right - 134, iconY - 10, 184, {
        t: t, localT: localT, progress: clamp((localT - 0.15) / 0.6, 0, 1), phase: phase, palette: pal
      });

      // Interactive Prediction Box strictly inside SAFE x: 76..868
      const boxX = SAFE.left + 18;
      const boxY = iconY + 172;
      const boxW = SAFE.width - 36;
      const boxH = 270;
      const cardP = clamp((localT - 0.22) / 0.52, 0, 1);

      boilBox(ctx, boxX, boxY, boxW, boxH, {
        phase: phase, seed: 5201, color: pal.ink, width: 4.0, fill: pal.cardFill,
        interiorTint: pal.spot2, interiorAlpha: 0.10,
        spotShadow: pal.spot2, palette: pal, shadowOffsetX: 10, shadowOffsetY: 10, shadowAlpha: 0.68, progress: cardP
      });

      ctx.save();
      ctx.font = '700 44px "Lora", Georgia, serif';
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(beat.prompt || 'GUESS: 1.01 ^ 365 = ?', SAFE.cx, boxY + 28);

      // 3 hand-drawn choice pills
      const opts = beat.options || ['A) 3.65x', 'B) 12.4x', 'C) 37.78x'];
      const revealAt = beat.revealAt !== undefined ? beat.revealAt : 2.15;
      const revealed = localT >= revealAt;
      const ansIdx = beat.answerIndex !== undefined ? beat.answerIndex : 2;
      const pillGap = 18;
      const pillW = (boxW - 56 - pillGap * (opts.length - 1)) / opts.length;
      const pillY = boxY + 106;
      const pillH = 74;

      for (let i = 0; i < opts.length; i++) {
        const px = boxX + 28 + i * (pillW + pillGap);
        const isAns = revealed && i === ansIdx;
        if (isAns) {
          spotBar(ctx, px, pillY, pillW, pillH, {
            color: pal.spot1, palette: pal, phase: phase, seed: 5210 + i, offsetX: 4, offsetY: 4, alpha: 0.72
          });
        } else {
          spotBar(ctx, px, pillY, pillW, pillH, {
            color: pal.spot3 || pal.highlighter, palette: pal, phase: phase, seed: 5210 + i, offsetX: 3, offsetY: 3, alpha: 0.24
          });
        }
        boilBox(ctx, px, pillY, pillW, pillH, {
          phase: phase, seed: 5220 + i, color: pal.ink, width: isAns ? 4.4 : 2.8, overshoot: 2.5, progress: cardP
        });
        ctx.font = '700 34px "Fredoka", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(opts[i], px + pillW * 0.5, pillY + pillH * 0.52);
      }

      // Hint/countdown strip inside box
      ctx.font = '500 28px "JetBrains Mono", monospace';
      ctx.fillStyle = revealed ? pal.spot1 : pal.inkSoft;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const rem = Math.max(0, revealAt - localT);
      const foot = revealed
        ? (beat.revealNote || 'LOCKED IN -> CHECK THE CURVE!')
        : ('LOCK YOUR GUESS IN ' + Math.ceil(rem) + 's...');
      ctx.fillText(foot, SAFE.cx, boxY + boxH - 36);
      ctx.restore();
    } else if (layout === 'chart_reveal') {
      // Hero stat Risograph stamp badge at upper-left of chart
      const chartY = stageTop + 264;
      drawIcon(ctx, 'chart_curve', SAFE.cx + 8, chartY, 370, {
        width: 720,
        height: 410,
        t: t,
        localT: localT,
        progress: drawP,
        phase: phase,
        palette: pal,
        xStartLabel: beat.xStartLabel || 'DAY 1',
        xEndLabel: beat.xEndLabel || 'DAY 365',
        flatLabel: beat.flatLabel || '100% Once (fades)'
      });

      // Giant Risograph stamped callout badge inside empty upper-left of J-curve
      if (beat.heroStat) {
        const badgeP = clamp((localT - 0.35) / 0.45, 0, 1);
        const bx = SAFE.left + 96;
        const by = stageTop + 42;
        const pop = easeOutBack(badgeP, 1.35);
        ctx.save();
        ctx.translate(bx + 150, by + 68);
        ctx.rotate(-0.045);
        ctx.scale(pop, pop);
        spotBar(ctx, -152, -66, 310, 126, {
          color: pal.spot3 || pal.highlighter, palette: pal, phase: phase, seed: 5301, offsetX: 6, offsetY: 5, alpha: 0.72
        });
        boilBox(ctx, -152, -66, 310, 126, {
          phase: phase, seed: 5302, color: pal.ink, width: 4.0, overshoot: 4
        });
        ctx.font = '700 66px "Lora", Georgia, serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(beat.heroStat, 2, -14);
        ctx.font = '600 28px "JetBrains Mono", monospace';
        ctx.fillStyle = pal.spot1;
        ctx.fillText(beat.heroStatSub || '1.01 ^ 365', 2, 36);
        ctx.restore();
      }

      // Hand-drawn boiling annotation arrows pointing to Day 180 tipping point
      if (localT > 0.75) {
        const annP = clamp((localT - 0.75) / 0.45, 0, 1);
        boilArrow(ctx, SAFE.cx - 80, chartY + 34, SAFE.cx + 120, chartY + 56, {
          phase: phase, seed: 5310, color: pal.spot1, width: 3.6, bend: -26, progress: annP, headSize: 16
        });
        if (annP > 0.7) {
          boilCircle(ctx, SAFE.cx + 128, chartY + 58, 8, {
            phase: phase, seed: 5312, color: pal.ink, width: 3.2, progress: (annP - 0.7) / 0.3
          });
        }
        ctx.save();
        ctx.globalAlpha = easeOutCubic(annP);
        ctx.font = '600 32px "Fredoka", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'right';
        ctx.fillText(beat.tippingLabel || 'Tipping point!', SAFE.cx - 88, chartY + 32);
        ctx.restore();
      }
    } else if (layout === 'loop_close') {
      const iconY = stageTop + 210;
      drawIcon(ctx, beat.icon || 'loop_arrows', SAFE.cx - 125, iconY, 310, {
        t: t, localT: localT, progress: drawP, phase: phase, palette: pal, centerLabel: beat.centerLabel || '+1%'
      });
      drawIcon(ctx, beat.secondaryIcon || 'lightbulb', SAFE.cx + 205, iconY - 12, 235, {
        t: t, localT: localT, progress: clamp((localT - 0.16) / 0.6, 0, 1), phase: phase, palette: pal
      });

      // Curved hand-drawn connecting arrow between loop & lightbulb
      boilArrow(ctx, SAFE.cx + 20, iconY - 96, SAFE.cx + 112, iconY - 82, {
        phase: phase, seed: 5401, color: pal.spot1, width: 3.8, bend: -24, progress: clamp((localT - 0.25) / 0.5, 0, 1)
      });

      // Reflection / Loop-Back Prompt Card
      const cardX = SAFE.left + 26;
      const cardY = iconY + 186;
      const cardW = SAFE.width - 52;
      const cardH = 148;
      const cardP = clamp((localT - 0.22) / 0.5, 0, 1);
      boilBox(ctx, cardX, cardY, cardW, cardH, {
        phase: phase, seed: 5402, color: pal.ink, width: 4.0, fill: pal.cardFill,
        interiorTint: pal.spot1, interiorAlpha: 0.14,
        spotShadow: pal.spot1, palette: pal, shadowOffsetX: 10, shadowOffsetY: 10, shadowAlpha: 0.68, progress: cardP
      });
      ctx.save();
      ctx.globalAlpha = easeOutCubic(cardP);
      ctx.font = '700 44px "Lora", Georgia, serif';
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(beat.takeaway || 'Pick one tiny 1% habit today.', SAFE.cx, cardY + 54);
      ctx.font = '500 28px "JetBrains Mono", monospace';
      ctx.fillStyle = pal.spot2;
      ctx.fillText(beat.loopHint || 'REPEAT DAILY -> LOOP BACK TO DAY 1', SAFE.cx, cardY + 108);
      ctx.restore();
    } else {
      // Default `hero_icon` layout with optional marginalia annotations
      drawIcon(ctx, beat.icon || 'lightbulb', SAFE.cx, stageCenterY - 24, beat.iconSize || 340, {
        t: t, localT: localT, progress: drawP, phase: phase, palette: pal, centerLabel: beat.centerLabel
      });

      const anns = beat.annotations || [];
      for (let i = 0; i < anns.length; i++) {
        const a = anns[i];
        const ap = clamp((localT - 0.3 - i * 0.16) / 0.4, 0, 1);
        const ax = SAFE.cx + (a.x || 0);
        const ay = stageCenterY + (a.y || 0);
        if (a.arrowTo) {
          boilArrow(ctx, ax, ay, SAFE.cx + a.arrowTo[0], stageCenterY + a.arrowTo[1], {
            phase: phase, seed: 5500 + i, color: pal.spot1, width: 3.4, bend: a.bend || 18, progress: ap
          });
        }
        ctx.save();
        ctx.globalAlpha = easeOutCubic(ap);
        ctx.font = '600 34px "Fredoka", sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = a.align || 'center';
        ctx.fillText(a.text || '', ax, ay - 14);
        ctx.restore();
      }
    }

    // 4. Optional Formula / Margin Callout Note (`y: ~1178..1260`, above captions)
    if (beat.callout) {
      const cP = clamp((localT - 0.35) / 0.42, 0, 1);
      const cy = 1178;
      const cw = SAFE.width - 56;
      const cx = SAFE.left + 28;
      const ch = 82;
      ctx.save();
      ctx.globalAlpha = easeOutCubic(cP);
      spotHighlight(ctx, cx, cy, cw, ch, {
        color: beatIdx % 2 === 0 ? pal.spot2 : pal.spot1,
        palette: pal, phase: phase, seed: 5600 + beatIdx, progress: cP, offsetX: 5, offsetY: 4, alpha: 0.32
      });
      boilBox(ctx, cx, cy, cw, ch, {
        phase: phase, seed: 5610 + beatIdx, color: pal.ink, width: 2.8, overshoot: 3, progress: cP
      });
      // Auto-fit JetBrains Mono font size inside callout box with >= 26px side padding
      let callPx = 33;
      ctx.font = '600 ' + callPx + 'px "JetBrains Mono", monospace';
      const measured = ctx.measureText(beat.callout).width;
      if (measured > cw - 52) {
        callPx = Math.max(24, Math.floor(callPx * ((cw - 52) / measured)));
        ctx.font = '600 ' + callPx + 'px "JetBrains Mono", monospace';
      }
      ctx.fillStyle = pal.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(beat.callout, SAFE.cx, cy + ch * 0.52);
      ctx.restore();
    }
  }

  // =========================================================================
  // 9. ENGINE CONTROLLER (`createRisoEngine`)
  // =========================================================================

  function createRisoEngine(canvas, storyboard, words) {
    const ctx = canvas.getContext('2d');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    const sb = storyboard || {};
    const dur = Number(sb.duration || 12.0);
    const fps = Number(sb.fps || 24);
    const boilFps = Number(sb.boilFps || 12);
    const isLoop = sb.loop !== false;
    const theme = root.resolveRisoTheme
      ? root.resolveRisoTheme(sb.palette || 'coral-teal-indigo', sb.paper || 'lined-notebook')
      : { palette: (root.RISO_PALETTES && root.RISO_PALETTES['coral-teal-indigo']), paper: { id: 'lined-notebook' } };

    const beats = Array.isArray(sb.beats) && sb.beats.length ? sb.beats : [];
    const captions = buildCaptionCues(words, sb);

    // Pre-warm static paper canvas once so first seek(t) is instant
    const basePaper = getPaperCanvas(theme.paper.id, theme.palette, WIDTH, HEIGHT);

    function findBeat(t) {
      if (!beats.length) return { beat: null, index: 0 };
      for (let i = 0; i < beats.length; i++) {
        const b = beats[i];
        if (t >= b.start && t < b.end) {
          return { beat: b, index: i };
        }
      }
      return { beat: beats[beats.length - 1], index: beats.length - 1 };
    }

    function drawSafeZoneDebug(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.78)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.strokeRect(SAFE.left, SAFE.top, SAFE.width, SAFE.height);
      ctx.restore();
    }

    function render(rawTime, opts) {
      const o = opts || {};
      const t = isLoop ? (((rawTime % dur) + dur) % dur) : clamp(rawTime, 0, dur);
      const ph = boilPhase(t, boilFps, 3);

      const found = findBeat(t);
      const beat = found.beat;
      const beatIdx = found.index;
      const localT = beat ? Math.max(0, t - beat.start) : t;
      const beatDur = beat ? Math.max(0.1, beat.end - beat.start) : dur;

      // Per-beat optional paper/palette override while keeping cached paper static
      const beatTheme = (beat && (beat.palette || beat.paper))
        ? root.resolveRisoTheme(beat.palette || sb.palette, beat.paper || sb.paper)
        : theme;
      const pal = beatTheme.palette;
      const paperImg = (beatTheme.paper.id === theme.paper.id && pal.id === theme.palette.id)
        ? basePaper
        : getPaperCanvas(beatTheme.paper.id, pal, WIDTH, HEIGHT);

      // 1. Paint STATIC cached paper stock (zero background boil!)
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.drawImage(paperImg, 0, 0);

      // 2. Smooth 24fps overhead stop-motion camera breathe (seamless loop trig!)
      const loopAngle = (t / dur) * Math.PI * 2;
      const camX = isLoop ? Math.sin(loopAngle) * 4.5 : Math.sin(t * 0.7) * 4.5;
      const camY = isLoop ? Math.cos(loopAngle * 2) * 3.5 : Math.cos(t * 0.55) * 3.5;
      const camRot = isLoop ? Math.sin(loopAngle) * 0.0032 : Math.sin(t * 0.6) * 0.0032;

      // Subtle paper-turn settle ease at beat cuts (zero jarring pop, seamless at t=0!)
      let cutSlideX = 0;
      let cutAlpha = 1;
      if (beat && beatIdx > 0 && localT < 0.20) {
        const u = easeOutCubic(localT / 0.20);
        cutSlideX = (1 - u) * 32;
        cutAlpha = lerp(0.15, 1, u);
      } else if (beat && beatIdx === beats.length - 1 && isLoop && beatDur - localT < 0.22) {
        // Gentle dissolve prep right at loop close so Frame N kisses Frame 0 cleanly
        const u = (beatDur - localT) / 0.22;
        cutAlpha = lerp(0.82, 1, clamp(u, 0, 1));
      }

      ctx.save();
      ctx.translate(WIDTH * 0.5 + camX + cutSlideX, HEIGHT * 0.5 + camY);
      ctx.rotate(camRot);
      ctx.translate(-WIDTH * 0.5, -HEIGHT * 0.5);
      ctx.globalAlpha = cutAlpha;

      if (beat) {
        renderBeatContent(ctx, beat, beatIdx, beats.length, localT, t, pal, ph);
      }

      ctx.restore();

      // 3. Safe-zone kinetic captions (y: 1320..1468, rock-steady readability!)
      drawKineticCaptions(ctx, t, captions, pal, ph);

      // 4. Subtle hand-drawn loop timeline bar at bottom of safe zone (y = 1488 <= 1500)
      const barX = SAFE.left + 16;
      const barW = SAFE.width - 32;
      const barY = 1488;
      const prog = clamp(t / dur, 0, 1);
      boilLine(ctx, barX, barY, barX + barW, barY, {
        phase: ph, seed: 6001, color: pal.inkSoft, width: 2.2, alpha: 0.35, doubleStroke: false
      });
      boilLine(ctx, barX, barY, barX + barW * prog, barY, {
        phase: ph, seed: 6002, color: pal.spot1, width: 4.4, doubleStroke: false
      });
      boilCircle(ctx, barX + barW * prog, barY, 6.5, {
        phase: ph, seed: 6003, color: pal.ink, width: 3.0, doubleStroke: false
      });

      if (o.showSafeZone) {
        drawSafeZoneDebug(ctx);
      }
    }

    return {
      width: WIDTH,
      height: HEIGHT,
      duration: dur,
      fps: fps,
      safeZone: SAFE,
      render: render,
      // Expose all drawing primitives for custom scripted episodes
      primitives: {
        mulberry32: mulberry32,
        boilPhase: boilPhase,
        getPaperCanvas: getPaperCanvas,
        getHalftonePattern: getHalftonePattern,
        boilLine: boilLine,
        boilCircle: boilCircle,
        boilArrow: boilArrow,
        boilBox: boilBox,
        boilCurve: boilCurve,
        boilHatch: boilHatch,
        spotCircle: spotCircle,
        spotBlob: spotBlob,
        spotBar: spotBar,
        spotHighlight: spotHighlight,
        drawHighlighter: drawHighlighter,
        drawIcon: drawIcon,
        drawHeadline: drawHeadline,
        ICONS: Object.keys(ICONS)
      }
    };
  }

  root.RisoEngine = {
    WIDTH: WIDTH,
    HEIGHT: HEIGHT,
    SAFE: SAFE,
    create: createRisoEngine,
    mulberry32: mulberry32,
    boilPhase: boilPhase,
    boilLine: boilLine,
    boilCircle: boilCircle,
    boilArrow: boilArrow,
    boilBox: boilBox,
    boilCurve: boilCurve,
    boilHatch: boilHatch,
    spotCircle: spotCircle,
    spotBlob: spotBlob,
    spotBar: spotBar,
    spotHighlight: spotHighlight,
    drawHighlighter: drawHighlighter,
    drawIcon: drawIcon,
    drawHeadline: drawHeadline,
    ICONS: Object.keys(ICONS)
  };
})(typeof window !== 'undefined' ? window : globalThis);
