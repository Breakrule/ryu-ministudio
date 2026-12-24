/**
 * Mini Studio — Blob Comedy Skit Deterministic Scene Engine (`skit_engine.js`)
 *
 * Renders 1080x1920 @ 30fps Canvas2D comedy skits driven purely by `seek(t)`.
 * Features:
 *   - 4 tactile cozy pastel sets: 3am-bedroom, coffee-desk, warm-cream-stage, office-cubicle
 *   - Smooth 0.15s–0.30s pose, expression, and camera blending (zero 1-frame teleports)
 *   - Comedic snap-zoom punchline camera + dramatic freeze-frame + radial impact speed lines
 *   - Hand-inked speech / thought / shout bubbles with pop-in spring & strict safe-zone clamping
 *   - Top >=84px hook title, animated timestamp pill, and bottom safe-zone kinetic captions
 *   - Unified 9:16 Safe Zone strictly enforced: x: 60..885, y: 250..1500
 */
(function (global) {
  "use strict";

  const W = 1080;
  const H = 1920;
  const INK = "#1A1E2E";

  // Unified Mini Studio 9:16 Safe Zone
  const SAFE = {
    x1: 60,
    x2: 885,
    y1: 250,
    y2: 1500,
    w: 825,
    h: 1250,
    cx: 472.5,
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, u) {
    return a + (b - a) * u;
  }

  function easeOutCubic(u) {
    const k = 1 - clamp(u, 0, 1);
    return 1 - k * k * k;
  }

  function easeInOutCubic(u) {
    const x = clamp(u, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(u, s) {
    const c1 = s != null ? s : 1.70158;
    const c3 = c1 + 1;
    const x = clamp(u, 0, 1) - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function easeSpringPop(u) {
    const x = clamp(u, 0, 1);
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    return 1 - Math.exp(-7.5 * x) * Math.cos(10.5 * x);
  }

  // Deterministic PRNG for subtle paper texture & stars (zero frame flicker)
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Build deterministic 256x256 subtle paper/grain texture tile once
  function createGrainPattern(ctx) {
    const tile = document.createElement("canvas");
    tile.width = 256;
    tile.height = 256;
    const g = tile.getContext("2d");
    const rng = mulberry32(4242);
    const img = g.createImageData(256, 256);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = rng() > 0.5 ? 255 : 22;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = Math.floor(rng() * 11);
    }
    g.putImageData(img, 0, 0);
    return ctx.createPattern(tile, "repeat");
  }

  /**
   * Word-wraps text cleanly inside maxWidth using current ctx.font.
   */
  function wrapLines(ctx, text, maxWidth) {
    const rawParas = String(text || "").split("\n");
    const lines = [];
    for (let p = 0; p < rawParas.length; p++) {
      const words = rawParas[p].trim().split(/\s+/);
      let line = "";
      for (let i = 0; i < words.length; i++) {
        const test = line ? line + " " + words[i] : words[i];
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = words[i];
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  /**
   * Draws rich atmospheric sets (3am-bedroom, coffee-desk, warm-cream-stage, office-cubicle).
   */
  function drawSetBackground(ctx, setName, opts, t) {
    const lighting = (opts && opts.lighting) || "night";
    const clockText = (opts && opts.clock) || "11:59";
    const phoneGlow = clamp((opts && opts.phoneGlow) || 0, 0, 1);

    if (setName === "3am-bedroom") {
      const isMorning = lighting === "morning";
      // 1. Cozy wall gradient
      const wall = ctx.createLinearGradient(0, 0, 0, H);
      if (isMorning) {
        wall.addColorStop(0, "#FFE0C2");
        wall.addColorStop(0.52, "#FFD2B8");
        wall.addColorStop(1, "#F3BCA6");
      } else {
        wall.addColorStop(0, "#1D2445");
        wall.addColorStop(0.55, "#283360");
        wall.addColorStop(1, "#1C2342");
      }
      ctx.fillStyle = wall;
      ctx.fillRect(-260, -260, W + 520, H + 520);

      // Subtle cozy vertical wallpaper stripes
      ctx.save();
      ctx.fillStyle = isMorning ? "rgba(255, 255, 255, 0.14)" : "rgba(255, 255, 255, 0.032)";
      for (let x = -240; x < W + 260; x += 72) {
        ctx.fillRect(x, -260, 26, H + 520);
      }
      ctx.restore();

      // 2. Arched bedroom window on upper-left showing moonlit night OR sunrise morning
      ctx.save();
      const wx = 155, wy = 480, ww = 310, wh = 430;
      ctx.beginPath();
      ctx.moveTo(wx, wy + wh);
      ctx.lineTo(wx, wy + ww * 0.5);
      ctx.arc(wx + ww * 0.5, wy + ww * 0.5, ww * 0.5, Math.PI, 0, false);
      ctx.lineTo(wx + ww, wy + wh);
      ctx.closePath();

      // Sky gradient inside window
      const sky = ctx.createLinearGradient(wx, wy, wx, wy + wh);
      if (isMorning) {
        sky.addColorStop(0, "#97D6FF");
        sky.addColorStop(0.55, "#FFE3A8");
        sky.addColorStop(1, "#FFB399");
      } else {
        sky.addColorStop(0, "#0F1530");
        sky.addColorStop(0.7, "#1A2552");
        sky.addColorStop(1, "#2A3973");
      }
      ctx.fillStyle = sky;
      ctx.fill();

      ctx.save();
      ctx.clip();
      if (isMorning) {
        // Rising warm sun disc + soft cloud puffs
        ctx.fillStyle = "#FFF5BD";
        ctx.beginPath();
        ctx.arc(wx + ww * 0.55, wy + wh * 0.72, 68, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 250, 240, 0.85)";
        ctx.beginPath();
        ctx.arc(wx + 92, wy + 185, 42, 0, Math.PI * 2);
        ctx.arc(wx + 140, wy + 178, 34, 0, Math.PI * 2);
        ctx.arc(wx + 230, wy + 250, 38, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crescent moon & twinkling stars
        const mx = wx + 116, my = wy + 132;
        ctx.fillStyle = "#FFF0A8";
        ctx.beginPath();
        ctx.arc(mx, my, 42, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#121938";
        ctx.beginPath();
        ctx.arc(mx + 18, my - 10, 38, 0, Math.PI * 2);
        ctx.fill();

        const starPts = [
          [224, 96, 4.5], [254, 152, 3.2], [192, 186, 3.8],
          [74, 214, 3.0], [244, 232, 4.0], [126, 260, 2.8], [202, 294, 3.5],
        ];
        for (let i = 0; i < starPts.length; i++) {
          const sp = starPts[i];
          const tw = 0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.6);
          ctx.fillStyle = "rgba(255, 248, 210, " + (0.45 + 0.55 * tw).toFixed(2) + ")";
          ctx.beginPath();
          ctx.arc(wx + sp[0], wy + sp[1], sp[2] * (0.85 + 0.3 * tw), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Window frame & cross mullions
      ctx.strokeStyle = isMorning ? "#FFF4E4" : "#3E4C80";
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(wx + ww * 0.5, wy + 6);
      ctx.lineTo(wx + ww * 0.5, wy + wh);
      ctx.moveTo(wx + 6, wy + wh * 0.56);
      ctx.lineTo(wx + ww - 6, wy + wh * 0.56);
      ctx.strokeStyle = isMorning ? "#FFF4E4" : "#3E4C80";
      ctx.lineWidth = 10;
      ctx.stroke();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Window sill ledge
      ctx.fillStyle = isMorning ? "#FFEEDB" : "#495991";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(wx - 22, wy + wh - 6, ww + 44, 24, 10);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Soft diagonal light shaft from window across bedroom
      ctx.save();
      const shaft = ctx.createLinearGradient(wx + 60, wy + 120, wx + 660, 1420);
      if (isMorning) {
        shaft.addColorStop(0, "rgba(255, 244, 194, 0.34)");
        shaft.addColorStop(1, "rgba(255, 244, 194, 0.0)");
      } else {
        shaft.addColorStop(0, "rgba(166, 206, 255, 0.14)");
        shaft.addColorStop(1, "rgba(166, 206, 255, 0.0)");
      }
      ctx.fillStyle = shaft;
      ctx.beginPath();
      ctx.moveTo(wx + 20, wy + 120);
      ctx.lineTo(wx + ww, wy + 140);
      ctx.lineTo(W, 1340);
      ctx.lineTo(280, 1440);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 3. Cute wall shelf + potted succulent on right wall
      ctx.save();
      ctx.fillStyle = isMorning ? "#D79E74" : "#444F80";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(645, 770, 215, 20, 8);
      ctx.fill();
      ctx.stroke();

      // Mini framed starry poster above shelf
      ctx.fillStyle = isMorning ? "#FFF7EA" : "#354173";
      ctx.beginPath();
      ctx.roundRect(692, 608, 126, 132, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isMorning ? "#FF9E8A" : "#6D7EBD";
      ctx.beginPath();
      ctx.arc(755, 672, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4. Cozy tufted bed headboard
      ctx.save();
      ctx.fillStyle = isMorning ? "#E6A992" : "#3B4778";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(78, 1020, 795, 340, [48, 48, 0, 0]);
      ctx.fill();
      ctx.stroke();

      // Quilted headboard dimples
      ctx.fillStyle = isMorning ? "#CC8D76" : "#2D3762";
      for (let rx = 200; rx <= 750; rx += 138) {
        ctx.beginPath();
        ctx.arc(rx, 1110, 9, 0, Math.PI * 2);
        ctx.arc(rx, 1210, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 5. Fluffy pillows resting against headboard
      ctx.save();
      ctx.fillStyle = isMorning ? "#FFF8EE" : "#D4DAF2";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      // Left pillow
      ctx.beginPath();
      ctx.roundRect(128, 1175, 315, 175, 58);
      ctx.fill();
      ctx.stroke();
      // Right pillow
      ctx.beginPath();
      ctx.roundRect(496, 1182, 315, 168, 58);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 6. Plush foreground duvet/mattress bed surface (beans rest at groundY = 1365)
      ctx.save();
      const bedGrad = ctx.createLinearGradient(0, 1300, 0, H);
      if (isMorning) {
        bedGrad.addColorStop(0, "#FFF2E2");
        bedGrad.addColorStop(0.25, "#F6DCCB");
        bedGrad.addColorStop(1, "#E3BEAC");
      } else {
        bedGrad.addColorStop(0, "#505E96");
        bedGrad.addColorStop(0.24, "#404C80");
        bedGrad.addColorStop(1, "#2A335C");
      }
      ctx.fillStyle = bedGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(-260, 1338);
      ctx.quadraticCurveTo(W * 0.5, 1302, W + 260, 1338);
      ctx.lineTo(W + 260, H + 260);
      ctx.lineTo(-260, H + 260);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Soft duvet quilt fold line
      ctx.strokeStyle = isMorning ? "rgba(180, 118, 96, 0.35)" : "rgba(22, 28, 56, 0.35)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(60, 1468);
      ctx.quadraticCurveTo(W * 0.48, 1435, W - 50, 1475);
      ctx.stroke();
      ctx.restore();

      // Ambient cyan screen spill onto duvet when phone is glowing!
      if (phoneGlow > 0.02 && !isMorning) {
        ctx.save();
        const spill = ctx.createRadialGradient(420, 1280, 30, 420, 1280, 420);
        spill.addColorStop(0, "rgba(116, 238, 255, " + (0.28 * phoneGlow).toFixed(3) + ")");
        spill.addColorStop(1, "rgba(116, 238, 255, 0)");
        ctx.fillStyle = spill;
        ctx.fillRect(0, 880, W, 820);
        ctx.restore();
      }

      // Cozy nightstand lamp silhouette on far right (outside safe text rail)
      ctx.save();
      ctx.fillStyle = isMorning ? "#E6AC84" : "#3A4470";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.roundRect(892, 1210, 175, 290, 18);
      ctx.fill();
      ctx.stroke();
      // Mini nightstand clock glow
      ctx.fillStyle = "#171D33";
      ctx.beginPath();
      ctx.roundRect(906, 1164, 118, 48, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isMorning ? "#FF6E7A" : "#7DF2FF";
      ctx.font = "500 24px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(clockText).replace(/\s*(AM|PM)$/i, ""), 965, 1189);
      ctx.restore();

      return;
    }

    if (setName === "coffee-desk") {
      // Warm sunlit café/study wall
      const wall = ctx.createLinearGradient(0, 0, 0, H);
      wall.addColorStop(0, "#FAF0E2");
      wall.addColorStop(0.65, "#F2DFC8");
      wall.addColorStop(1, "#E5CCB0");
      ctx.fillStyle = wall;
      ctx.fillRect(-260, -260, W + 520, H + 520);

      // Diagonal warm sunlight rays from window blinds
      ctx.save();
      ctx.fillStyle = "rgba(255, 249, 224, 0.34)";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-40, 260 + i * 190);
        ctx.lineTo(W + 40, 620 + i * 190);
        ctx.lineTo(W + 40, 710 + i * 190);
        ctx.lineTo(-40, 350 + i * 190);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Corkboard on upper wall
      ctx.save();
      ctx.fillStyle = "#D9A87C";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(120, 560, 440, 310, 18);
      ctx.fill();
      ctx.stroke();
      // Pinned pastel sticky notes
      const notes = [
        { x: 162, y: 604, c: "#FFF08A", r: -0.06 },
        { x: 300, y: 618, c: "#FFC8D6", r: 0.05 },
        { x: 422, y: 600, c: "#B8F0D8", r: -0.04 },
      ];
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        ctx.save();
        ctx.translate(n.x + 48, n.y + 48);
        ctx.rotate(n.r);
        ctx.fillStyle = n.c;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4;
        ctx.fillRect(-44, -44, 88, 88);
        ctx.strokeRect(-44, -44, 88, 88);
        ctx.fillStyle = "#FF6B7B";
        ctx.beginPath();
        ctx.arc(0, -32, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();

      // Potted leafy plant silhouette on right
      ctx.save();
      ctx.fillStyle = "#6BB384";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      const leaves = [[830, 1080, -0.5], [885, 1030, -0.1], [935, 1080, 0.45], [855, 1140, -0.75]];
      for (let i = 0; i < leaves.length; i++) {
        const lf = leaves[i];
        ctx.beginPath();
        ctx.ellipse(lf[0], lf[1], 48, 22, lf[2] + Math.sin(t * 1.6 + i) * 0.03, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = "#DF8B68";
      ctx.beginPath();
      ctx.roundRect(818, 1145, 116, 130, [10, 10, 28, 28]);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Caramel oak desk foreground
      ctx.save();
      const desk = ctx.createLinearGradient(0, 1320, 0, H);
      desk.addColorStop(0, "#D9A477");
      desk.addColorStop(0.25, "#C78F61");
      desk.addColorStop(1, "#A97349");
      ctx.fillStyle = desk;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.fillRect(-260, 1326, W + 520, H - 1060);
      ctx.beginPath();
      ctx.moveTo(-260, 1326);
      ctx.lineTo(W + 260, 1326);
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (setName === "office-cubicle") {
      // Soft sage acoustic cubicle backdrop
      const wall = ctx.createLinearGradient(0, 0, 0, H);
      wall.addColorStop(0, "#EBF2ED");
      wall.addColorStop(0.65, "#DCE6DF");
      wall.addColorStop(1, "#C9D7CE");
      ctx.fillStyle = wall;
      ctx.fillRect(-260, -260, W + 520, H + 520);

      // Acoustic felt vertical panel ribs
      ctx.save();
      ctx.strokeStyle = "rgba(42, 62, 54, 0.12)";
      ctx.lineWidth = 4;
      for (let x = 96; x < W; x += 120) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 1326);
        ctx.stroke();
      }
      // Top aluminum cubicle trim bar
      ctx.fillStyle = "#B6C6BC";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.fillRect(-10, 480, W + 20, 28);
      ctx.strokeRect(-10, 480, W + 20, 28);

      // Minimalist desk calendar on cubicle wall
      ctx.fillStyle = "#FFFDF8";
      ctx.beginPath();
      ctx.roundRect(140, 595, 190, 200, 16);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FF7E8A";
      ctx.beginPath();
      ctx.roundRect(140, 595, 190, 54, [16, 16, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = "800 32px 'Nunito', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("MON", 235, 633);
      ctx.font = "700 68px 'Fredoka', sans-serif";
      ctx.fillText("09", 235, 742);
      ctx.restore();

      // Warm oak office desk surface
      ctx.save();
      const desk = ctx.createLinearGradient(0, 1326, 0, H);
      desk.addColorStop(0, "#E5C69F");
      desk.addColorStop(1, "#CCA578");
      ctx.fillStyle = desk;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.fillRect(-260, 1326, W + 520, H - 1060);
      ctx.beginPath();
      ctx.moveTo(-260, 1326);
      ctx.lineTo(W + 260, 1326);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Default: "warm-cream-stage" — iconic viral pastel butter-cream minimalist comedy stage
    const bg = ctx.createRadialGradient(SAFE.cx, 960, 80, SAFE.cx, 960, 1180);
    bg.addColorStop(0, "#FFFBF2");
    bg.addColorStop(0.55, "#F9F0DF");
    bg.addColorStop(1, "#EDE0C8");
    ctx.fillStyle = bg;
    ctx.fillRect(-260, -260, W + 520, H + 520);

    // Subtle floating pastel geometric doodles (tiny stars & soft circles)
    ctx.save();
    const doodles = [
      { x: 145, y: 610, r: 14, c: "#FFD3C2" },
      { x: 810, y: 540, r: 18, c: "#C7EFE0" },
      { x: 215, y: 890, r: 11, c: "#DFD4FF" },
      { x: 785, y: 920, r: 15, c: "#FFE79E" },
      { x: 520, y: 510, r: 10, c: "#FFC5D6" },
    ];
    for (let i = 0; i < doodles.length; i++) {
      const dd = doodles[i];
      const dy = Math.sin(t * 1.4 + i * 1.3) * 10;
      ctx.fillStyle = dd.c;
      ctx.beginPath();
      ctx.arc(dd.x, dd.y + dy, dd.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Clean warm studio floor plane
    ctx.save();
    const floor = ctx.createLinearGradient(0, 1330, 0, H);
    floor.addColorStop(0, "#EFE1C7");
    floor.addColorStop(1, "#E2CFAF");
    ctx.fillStyle = floor;
    ctx.fillRect(-260, 1330, W + 520, H - 1060);
    ctx.strokeStyle = "rgba(26, 30, 46, 0.22)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-260, 1330);
    ctx.lineTo(W + 260, 1330);
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Dramatic manga/comedy radial impact lines for snap-zoom punchline freeze-frames.
   */
  function drawImpactLines(ctx, intensity, cx, cy, t, darkBg) {
    if (intensity <= 0.01) return;
    ctx.save();
    const count = 46;
    const rng = mulberry32(9001);
    const col = darkBg ? "rgba(255, 248, 232, " : "rgba(26, 30, 46, ";

    // Soft spotlight edge vignette framing the zoom punchline
    const vig = ctx.createRadialGradient(cx, cy, 320, cx, cy, 1080);
    vig.addColorStop(0, "rgba(18, 22, 42, 0)");
    vig.addColorStop(0.68, "rgba(18, 22, 42, " + (0.16 * intensity).toFixed(3) + ")");
    vig.addColorStop(1, "rgba(18, 22, 42, " + (0.48 * intensity).toFixed(3) + ")");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Crisp tapered speed wedges radiating outside focal zone
    for (let i = 0; i < count; i++) {
      const baseAng = (i / count) * Math.PI * 2;
      const jitter = (rng() - 0.5) * 0.07 + Math.sin(t * 28 + i) * 0.008;
      const ang = baseAng + jitter;
      const rInner = 400 + rng() * 140;
      const rOuter = 1350;
      const halfSpread = (0.006 + rng() * 0.014) * intensity;
      const alpha = (0.24 + rng() * 0.36) * intensity;

      ctx.fillStyle = col + alpha.toFixed(3) + ")";
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rInner, cy + Math.sin(ang) * rInner);
      ctx.lineTo(cx + Math.cos(ang - halfSpread) * rOuter, cy + Math.sin(ang - halfSpread) * rOuter);
      ctx.lineTo(cx + Math.cos(ang + halfSpread) * rOuter, cy + Math.sin(ang + halfSpread) * rOuter);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws a clean hand-inked speech / thought / shout bubble strictly clamped inside SAFE.
   */
  function drawSpeechBubble(ctx, b, t, beatStart, beatEnd) {
    const start = beatStart + (b.delay || 0);
    const end = b.duration != null ? start + b.duration : beatEnd;
    if (t < start || t > end + 0.02) return;

    // Animated spring pop-in & snappy fade-out
    const enterU = clamp((t - start) / 0.22, 0, 1);
    const exitU = clamp((end - t) / 0.14, 0, 1);
    const popScale = easeSpringPop(enterU) * (exitU < 1 ? easeOutCubic(exitU) : 1);
    if (popScale <= 0.02) return;

    const style = b.style || "speech";
    const fontSize = Math.max(38, b.fontSize || 42);
    const fontFamily = style === "shout" ? "'Baloo 2', 'Fredoka', sans-serif" : "'Fredoka', 'Nunito', sans-serif";
    const fontWeight = style === "shout" ? "800" : "600";

    ctx.save();
    ctx.font = fontWeight + " " + fontSize + "px " + fontFamily;

    const maxInnerW = Math.min(b.maxWidth || 620, SAFE.w - 90);
    const lines = wrapLines(ctx, b.text, maxInnerW);
    let maxLineW = 0;
    for (let i = 0; i < lines.length; i++) {
      maxLineW = Math.max(maxLineW, ctx.measureText(lines[i]).width);
    }

    const padX = 34;
    const padY = 24;
    const lineH = Math.round(fontSize * 1.24);
    const boxW = Math.min(SAFE.w - 28, Math.max(210, maxLineW + padX * 2));
    const boxH = lines.length * lineH + padY * 2;

    // Position and STRICTLY clamp inside SAFE bounds (x: 68..877, y: 265..1060)
    const rawCx = b.x != null ? b.x : SAFE.cx;
    const rawCy = b.y != null ? b.y : 680;
    const bx = clamp(rawCx - boxW * 0.5, SAFE.x1 + 10, SAFE.x2 - boxW - 10);
    const by = clamp(rawCy - boxH * 0.5, SAFE.y1 + 16, SAFE.y2 - boxH - 120);
    const cx = bx + boxW * 0.5;
    const cy = by + boxH * 0.5;

    // Target point of speaker tail
    const tailX = clamp(b.tailX != null ? b.tailX : cx, bx + 44, bx + boxW - 44);
    const tailTipX = b.targetX != null ? b.targetX : tailX;
    const tailTipY = b.targetY != null ? b.targetY : by + boxH + 46;

    // Scale around tail anchor for juicy cartoon pop-in!
    const pivotX = clamp(tailX, bx, bx + boxW);
    const pivotY = by + boxH;
    ctx.translate(pivotX, pivotY);
    ctx.scale(popScale, popScale);
    ctx.translate(-pivotX, -pivotY);

    const fillCol = b.fill || (style === "shout" ? "#FFF2A6" : "#FFFDF8");
    const rad = style === "thought" ? 42 : 34;

    // Soft comic drop shadow
    ctx.fillStyle = "rgba(20, 24, 48, 0.22)";
    ctx.beginPath();
    ctx.roundRect(bx + 7, by + 9, boxW, boxH, rad);
    ctx.fill();

    // Directional tail or thought cloud dots
    if (style === "thought") {
      const dots = [
        { f: 0.28, r: 12 },
        { f: 0.62, r: 8.5 },
        { f: 0.92, r: 5.5 },
      ];
      for (let i = 0; i < dots.length; i++) {
        const dt = dots[i];
        const dx = lerp(tailX, tailTipX, dt.f);
        const dy = lerp(by + boxH + 8, Math.min(by + boxH + 74, tailTipY), dt.f);
        ctx.fillStyle = fillCol;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(dx, dy, dt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else {
      // Crisp curved speech pointer
      const tipY = Math.min(by + boxH + 54, tailTipY);
      const tipX = clamp(tailTipX, SAFE.x1 + 30, SAFE.x2 - 30);
      ctx.fillStyle = fillCol;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5.5;
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(tailX - 20, by + boxH - 4);
      ctx.quadraticCurveTo(tailX - 10, tipY - 10, tipX, tipY);
      ctx.quadraticCurveTo(tailX + 16, tipY - 12, tailX + 20, by + boxH - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Main rounded plush bubble pill
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, rad);
    ctx.fill();
    ctx.stroke();

    // Cover inner seam where speech tail meets bottom border cleanly
    if (style !== "thought") {
      ctx.fillStyle = fillCol;
      ctx.fillRect(tailX - 18, by + boxH - 10, 36, 12);
    }

    // Optional mini speaker tag dot on top-left corner of bubble
    if (b.speakerBadge) {
      ctx.save();
      ctx.font = "700 24px 'Nunito', sans-serif";
      const badgeW = ctx.measureText(b.speakerBadge).width + 28;
      const badgeX = bx + 22;
      const badgeY = by - 20;
      ctx.fillStyle = b.badgeColor || "#9AE6C9";
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(badgeX, badgeY, badgeW, 34, 17);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(b.speakerBadge, badgeX + badgeW * 0.5, badgeY + 18);
      ctx.restore();
    }

    // Crisp >= 7:1 ink text inside bubble
    ctx.fillStyle = INK;
    ctx.font = fontWeight + " " + fontSize + "px " + fontFamily;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const startY = by + padY + lineH * 0.5;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], cx, startY + i * lineH);
    }

    ctx.restore();
  }

  /**
   * Draws top >= 84px Hook Title & Timestamp Pill strictly inside SAFE.
   */
  function drawTopHUD(ctx, sb, beat, t, darkBg) {
    ctx.save();

    // 1. Optional crisp digital clock pill (top-left inside SAFE)
    const clockStr = beat.clock || sb.clock;
    if (clockStr) {
      const isAlert = !!beat.clockAlert;
      ctx.font = "500 34px 'JetBrains Mono', monospace";
      const pillW = Math.max(210, ctx.measureText(clockStr).width + 64);
      const pillH = 56;
      const px = SAFE.cx - pillW * 0.5;
      const py = SAFE.y1 + 8;

      ctx.fillStyle = isAlert ? "#FF6275" : (darkBg ? "#141A33" : "#FFFDF8");
      ctx.strokeStyle = darkBg && !isAlert ? "#86ECFF" : INK;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.roundRect(px, py, pillW, pillH, 28);
      ctx.fill();
      ctx.stroke();

      // Blinking status dot
      const dotOn = Math.sin(t * 6.2) > -0.2;
      ctx.fillStyle = isAlert ? "#FFF7B2" : (darkBg ? "#7CF3FF" : "#5AD8A6");
      ctx.globalAlpha = dotOn ? 1 : 0.35;
      ctx.beginPath();
      ctx.arc(px + 28, py + pillH * 0.5, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = isAlert ? "#FFFFFF" : (darkBg ? "#F2FDFF" : INK);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(clockStr, px + pillW * 0.5 + 10, py + pillH * 0.5 + 1);
    }

    // 2. Hook Headline (>= 84px!) shown in opening hook window or when explicitly requested
    const hookText = beat.hookText !== undefined ? beat.hookText : (t <= (sb.hookDuration || 3.4) ? sb.hook : null);
    if (hookText) {
      const enter = easeSpringPop(clamp(t / 0.28, 0, 1));
      const yBase = clockStr ? SAFE.y1 + 88 : SAFE.y1 + 22;
      const fontSize = Math.max(84, sb.hookFontSize || 86);
      ctx.font = "700 " + fontSize + "px 'Fredoka', 'Baloo 2', sans-serif";
      const lines = wrapLines(ctx, hookText, SAFE.w - 24);
      const lineH = Math.round(fontSize * 1.06);

      ctx.save();
      const midY = yBase + (lines.length * lineH) * 0.5;
      ctx.translate(SAFE.cx, midY);
      ctx.scale(enter, enter);
      ctx.translate(-SAFE.cx, -midY);

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      for (let i = 0; i < lines.length; i++) {
        const ly = yBase + lineH * 0.5 + i * lineH;
        // Scale down horizontally slightly only if a single word exceeds SAFE width (never shrinks below safe floor visually)
        const measured = ctx.measureText(lines[i]).width;
        const maxW = SAFE.w - 20;
        if (darkBg) {
          // High-contrast crisp cream-white letters with thick velvety navy contour (> 12:1 contrast!)
          ctx.strokeStyle = INK;
          ctx.lineWidth = 16;
          ctx.strokeText(lines[i], SAFE.cx, ly, maxW);
          ctx.fillStyle = i === 1 ? "#FFE787" : "#FFFDF8";
          ctx.fillText(lines[i], SAFE.cx, ly, maxW);
        } else {
          // Warm cream halo + crisp dark navy ink on pastel set (> 11:1 contrast!)
          ctx.strokeStyle = "#FFFDF8";
          ctx.lineWidth = 15;
          ctx.strokeText(lines[i], SAFE.cx, ly, maxW);
          ctx.fillStyle = INK;
          ctx.fillText(lines[i], SAFE.cx, ly, maxW);
        }
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Draws bottom safe-zone kinetic caption pill strictly above y = 1495 inside SAFE.
   */
  function drawSafeCaption(ctx, text, words, t, darkBg) {
    if (!text) return;
    ctx.save();
    const fontSize = 40;
    ctx.font = "800 " + fontSize + "px 'Nunito', 'Fredoka', sans-serif";
    const maxInner = SAFE.w - 72;
    const lines = wrapLines(ctx, text, maxInner);
    let maxW = 0;
    for (let i = 0; i < lines.length; i++) {
      maxW = Math.max(maxW, ctx.measureText(lines[i]).width);
    }
    const lineH = 50;
    const padX = 32;
    const padY = 16;
    const boxW = Math.min(SAFE.w - 16, maxW + padX * 2);
    const boxH = lines.length * lineH + padY * 2;
    const bx = clamp(SAFE.cx - boxW * 0.5, SAFE.x1 + 8, SAFE.x2 - boxW - 8);
    const by = SAFE.y2 - boxH - 12;

    // High-contrast tactile pill (>= 12:1 contrast!)
    ctx.fillStyle = darkBg ? "rgba(20, 25, 48, 0.92)" : "rgba(26, 30, 46, 0.92)";
    ctx.strokeStyle = darkBg ? "#9CE7FF" : "#FFFDF8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 26);
    ctx.fill();
    ctx.stroke();

    // Find currently spoken word for playful butter-yellow highlight
    let activeWord = "";
    if (Array.isArray(words)) {
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        const s = Number(w.start != null ? w.start : w.t);
        const e = Number(w.end != null ? w.end : s + 0.26);
        if (t >= s && t <= e) {
          activeWord = String(w.word || w.w || "").toLowerCase().replace(/[^a-z0-9]/g, "");
          break;
        }
      }
    }

    ctx.textBaseline = "middle";
    const startY = by + padY + lineH * 0.5;
    for (let li = 0; li < lines.length; li++) {
      const tokens = lines[li].split(" ");
      const lineW = ctx.measureText(lines[li]).width;
      let curX = bx + (boxW - lineW) * 0.5;
      const ly = startY + li * lineH;
      ctx.textAlign = "left";
      for (let ti = 0; ti < tokens.length; ti++) {
        const tok = tokens[ti];
        const clean = tok.toLowerCase().replace(/[^a-z0-9]/g, "");
        ctx.fillStyle = activeWord && clean === activeWord ? "#FFE47A" : "#FFFDF8";
        ctx.fillText(tok, curX, ly);
        curX += ctx.measureText(tok + " ").width;
      }
    }
    ctx.restore();
  }

  /**
   * Optional debug overlay (?safe=1) visualizing unified 9:16 safe bounds.
   */
  function drawSafeGuide(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(0, 255, 160, 0.85)";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(SAFE.x1, SAFE.y1, SAFE.w, SAFE.h);
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(0, 255, 160, 0.9)";
    ctx.font = "600 22px 'JetBrains Mono', monospace";
    ctx.fillText("SAFE ZONE x:60..885 y:250..1500", SAFE.x1 + 10, SAFE.y1 - 12);
    ctx.restore();
  }

  /**
   * Resolves a beat's character properties by merging cast defaults + beat overrides.
   */
  function resolveCharPose(baseCast, beatCharOverride) {
    const o = beatCharOverride || {};
    return {
      id: baseCast.id,
      color: o.color || baseCast.color || "mint",
      accessory: o.accessory !== undefined ? o.accessory : (baseCast.accessory || "none"),
      phaseOffset: baseCast.phaseOffset != null ? baseCast.phaseOffset : 0,
      breathSpeed: baseCast.breathSpeed != null ? baseCast.breathSpeed : 3.1,
      blinkSeed: baseCast.blinkSeed != null ? baseCast.blinkSeed : 1.0,
      x: o.x != null ? o.x : (baseCast.x != null ? baseCast.x : SAFE.cx),
      groundY: o.groundY != null ? o.groundY : (baseCast.groundY != null ? baseCast.groundY : 1365),
      scale: o.scale != null ? o.scale : (baseCast.scale != null ? baseCast.scale : 1.0),
      mood: o.mood || baseCast.mood || "deadpan",
      lookX: o.lookX != null ? o.lookX : 0,
      lookY: o.lookY != null ? o.lookY : 0,
      facing: o.facing != null ? o.facing : (baseCast.facing != null ? baseCast.facing : 1),
      tilt: o.tilt != null ? o.tilt : 0,
      lean: o.lean != null ? o.lean : 0,
      hop: o.hop != null ? o.hop : 0,
      hopBounce: !!o.hopBounce,
      stretchPop: o.stretchPop != null ? o.stretchPop : 0,
      armPose: o.armPose || "idle",
      prop: o.prop || "none",
      propOptions: o.propOptions || null,
      accent: o.accent || "none",
      phoneGlow: o.phoneGlow != null ? o.phoneGlow : (o.prop === "glowing_phone" ? 0.95 : 0),
      speaking: !!o.speaking,
      blinkAt: o.blinkAt || null,
    };
  }

  function createEngine(canvas, storyboard, words) {
    const ctx = canvas.getContext("2d");
    canvas.width = W;
    canvas.height = H;
    const grain = createGrainPattern(ctx);

    const sb = storyboard || {};
    const beats = Array.isArray(sb.beats) && sb.beats.length > 0 ? sb.beats : [{ id: "b1", start: 0, end: 12 }];
    const cast = Array.isArray(sb.cast) && sb.cast.length > 0
      ? sb.cast
      : [{ id: "mint", color: "mint", x: SAFE.cx, groundY: 1365, scale: 1.05, phaseOffset: 0, blinkSeed: 1.1 }];

    const dur = Number(sb.dur || beats[beats.length - 1].end || 12);
    const fps = Number(sb.fps || 30);
    const wordList = Array.isArray(words) ? words : (words && Array.isArray(words.words) ? words.words : []);
    const showSafeGuide = typeof window !== "undefined" && window.location && window.location.search.indexOf("safe=1") >= 0;

    function findBeatIndex(t) {
      for (let i = 0; i < beats.length; i++) {
        if (t < beats[i].end || i === beats.length - 1) {
          return i;
        }
      }
      return beats.length - 1;
    }

    function render(rawT) {
      const t = clamp(Number(rawT) || 0, 0, dur);
      const bi = findBeatIndex(t);
      const beat = beats[bi];
      const prevBeat = bi > 0 ? beats[bi - 1] : beat;

      const localT = Math.max(0, t - beat.start);
      // Enforce smooth 0.15s–0.30s pose blending unless intentional hardCut!
      const rawBlend = beat.blend != null ? beat.blend : 0.22;
      const blendDur = beat.hardCut ? 0.001 : clamp(rawBlend, 0.15, 0.30);
      const blendU = beat.hardCut ? 1 : easeInOutCubic(clamp(localT / blendDur, 0, 1));

      // Freeze-frame clock locks character idle breathing right after snap-zoom settles!
      const isFreeze = !!beat.freezeFrame;
      const animT = isFreeze ? (beat.start + Math.min(localT, 0.16)) : t;

      // Camera interpolation (supports rapid snap-zoom punchlines!)
      const prevCam = prevBeat.camera || { zoom: 1, focusX: SAFE.cx, focusY: 1090 };
      const curCam = beat.camera || { zoom: 1, focusX: SAFE.cx, focusY: 1090 };
      const camDur = curCam.zoomDur != null ? curCam.zoomDur : (curCam.snap ? 0.15 : blendDur);
      const camRaw = clamp(localT / Math.max(0.05, camDur), 0, 1);
      const camEase = curCam.snap ? easeOutBack(camRaw, 1.35) : easeInOutCubic(camRaw);

      const zoom = lerp(prevCam.zoom != null ? prevCam.zoom : 1, curCam.zoom != null ? curCam.zoom : 1, camEase);
      const focusX = lerp(prevCam.focusX != null ? prevCam.focusX : SAFE.cx, curCam.focusX != null ? curCam.focusX : SAFE.cx, camEase);
      const focusY = lerp(prevCam.focusY != null ? prevCam.focusY : 1090, curCam.focusY != null ? curCam.focusY : 1090, camEase);

      // Comedic punch shake decaying cleanly over 0.28s
      const shakeAmt = (curCam.shake || 0) * Math.exp(-localT * 9.5);
      const shakeX = shakeAmt > 0.1 ? Math.sin(t * 78) * shakeAmt : 0;
      const shakeY = shakeAmt > 0.1 ? Math.cos(t * 64) * shakeAmt * 0.7 : 0;

      const setName = beat.set || sb.set || "warm-cream-stage";
      const lighting = beat.lighting || sb.lighting || "night";
      const darkBg = setName === "3am-bedroom" && lighting !== "morning";

      // Check aggregate phoneGlow for bed ambient spill
      let scenePhoneGlow = 0;
      for (let ci = 0; ci < cast.length; ci++) {
        const cId = cast[ci].id;
        const pPose = resolveCharPose(cast[ci], prevBeat.characters && prevBeat.characters[cId]);
        const cPose = resolveCharPose(cast[ci], beat.characters && beat.characters[cId]);
        scenePhoneGlow = Math.max(scenePhoneGlow, lerp(pPose.phoneGlow, cPose.phoneGlow, blendU));
      }

      // === WORLD SPACE (Camera Zoom & Pan) ===
      ctx.save();
      // Zoom smoothly toward focal point while keeping focal point well-framed inside safe zone!
      const anchorX = SAFE.cx;
      const anchorY = 1090;
      ctx.translate(anchorX + shakeX, anchorY + shakeY);
      ctx.scale(zoom, zoom);
      ctx.translate(-focusX, -focusY);

      // 1. Cozy tactile pastel set background
      drawSetBackground(ctx, setName, {
        lighting: lighting,
        clock: beat.clock || sb.clock || "11:59",
        phoneGlow: scenePhoneGlow,
      }, animT);

      // 2. Render cast (1 solo hero or 2 contrasting duo beans)
      for (let ci = 0; ci < cast.length; ci++) {
        const cDef = cast[ci];
        const pPose = resolveCharPose(cDef, prevBeat.characters && prevBeat.characters[cDef.id]);
        const cPose = resolveCharPose(cDef, beat.characters && beat.characters[cDef.id]);

        // Anticipation crouch + bouncy hop arc when beat requests `hopBounce: true`
        let dynamicHop = lerp(pPose.hop, cPose.hop, blendU);
        let stretchImpulse = 1.0;
        if (cPose.hopBounce && localT < 0.56) {
          if (localT < 0.12) {
            // Anticipation squash crouch!
            const crouchU = Math.sin((localT / 0.12) * Math.PI);
            stretchImpulse = 1.0 - 0.14 * crouchU;
          } else if (localT < 0.40) {
            const airU = (localT - 0.12) / 0.28;
            dynamicHop += Math.sin(airU * Math.PI) * 58;
            stretchImpulse = 1.0 + 0.14 * Math.sin(airU * Math.PI);
          } else {
            // Damped landing squish!
            const landU = (localT - 0.40) / 0.16;
            stretchImpulse = 1.0 - 0.11 * Math.sin(landU * Math.PI);
          }
        } else if (cPose.stretchPop && localT < 0.30) {
          // Damped vertical shock/punchline stretch spring!
          const u = localT / 0.30;
          stretchImpulse = 1.0 + cPose.stretchPop * Math.exp(-u * 4.5) * Math.sin(u * Math.PI * 2.2);
        }

        const charState = {
          x: lerp(pPose.x, cPose.x, blendU),
          groundY: lerp(pPose.groundY, cPose.groundY, blendU),
          scale: lerp(pPose.scale, cPose.scale, blendU),
          color: cPose.color,
          accessory: cPose.accessory,
          moodA: pPose.mood,
          moodB: cPose.mood,
          moodBlend: blendU,
          lookX: lerp(pPose.lookX, cPose.lookX, blendU),
          lookY: lerp(pPose.lookY, cPose.lookY, blendU),
          facing: cPose.facing,
          hop: dynamicHop,
          tilt: lerp(pPose.tilt, cPose.tilt, blendU),
          lean: lerp(pPose.lean, cPose.lean, blendU),
          stretchImpulse: stretchImpulse,
          phaseOffset: cDef.phaseOffset != null ? cDef.phaseOffset : ci * 1.95,
          breathSpeed: cDef.breathSpeed != null ? cDef.breathSpeed : (3.1 + ci * 0.42),
          armPose: blendU < 0.45 ? pPose.armPose : cPose.armPose,
          prop: blendU < 0.35 ? pPose.prop : cPose.prop,
          propOptions: cPose.propOptions,
          accent: blendU < 0.35 ? pPose.accent : cPose.accent,
          phoneGlow: lerp(pPose.phoneGlow, cPose.phoneGlow, blendU),
          shadowAlpha: darkBg ? 0.40 : 0.22,
          blinkSeed: cDef.blinkSeed != null ? cDef.blinkSeed : (1.2 + ci * 2.1),
          explicitBlinks: cPose.blinkAt,
          words: wordList,
          speakerId: cDef.id,
          speaking: cPose.speaking && !isFreeze,
        };

        global.BlobRig.drawBlob(ctx, charState, animT);
      }

      // 3. Optional standalone stage props (e.g. furiously rattling bedside alarm clock!)
      if (Array.isArray(beat.stageProps)) {
        for (let pi = 0; pi < beat.stageProps.length; pi++) {
          const sp = beat.stageProps[pi];
          const pScale = sp.scale != null ? sp.scale : 1.0;
          const pEnter = easeSpringPop(clamp(localT / 0.24, 0, 1));
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.scale(pScale * pEnter, pScale * pEnter);
          // Grounded mini contact shadow
          ctx.fillStyle = darkBg ? "rgba(10, 14, 30, 0.42)" : "rgba(26, 30, 46, 0.22)";
          ctx.beginPath();
          ctx.ellipse(0, 34, 38, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          global.BlobRig.drawProp(ctx, sp.prop, 0, 0, t, 1, sp.options || { ringing: true });
          ctx.restore();
        }
      }

      ctx.restore();
      // === END WORLD SPACE ===

      // 4. Dramatic freeze-frame radial impact lines & punch flash (screen space)
      if (beat.impactLines || isFreeze) {
        const impFade = easeOutCubic(clamp(localT / 0.14, 0, 1));
        drawImpactLines(ctx, impFade * (beat.impactIntensity != null ? beat.impactIntensity : 0.92), SAFE.cx, 1070, t, darkBg);
      }
      if (beat.flash && localT < 0.10) {
        ctx.save();
        ctx.fillStyle = "rgba(255, 253, 245, " + ((1 - localT / 0.10) * 0.48).toFixed(3) + ")";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // 5. Tactile paper grain warmth overlay
      if (grain) {
        ctx.save();
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      // 6. Top Hook Title (>= 84px) & Clock Pill (strictly inside SAFE)
      drawTopHUD(ctx, sb, beat, t, darkBg);

      // 7. Hand-Inked Speech / Thought Bubbles (strictly inside SAFE)
      if (Array.isArray(beat.bubbles)) {
        for (let bi2 = 0; bi2 < beat.bubbles.length; bi2++) {
          drawSpeechBubble(ctx, beat.bubbles[bi2], t, beat.start, beat.end);
        }
      }

      // 8. Bottom Safe-Zone Kinetic Caption Bar (strictly inside SAFE y <= 1495)
      if (beat.caption) {
        drawSafeCaption(ctx, beat.caption, wordList, t, darkBg);
      }

      // 9. Optional safe-zone debug wireframe (?safe=1)
      if (showSafeGuide) {
        drawSafeGuide(ctx);
      }
    }

    return {
      dur: dur,
      fps: fps,
      seek: render,
    };
  }

  global.BlobSkitEngine = {
    W: W,
    H: H,
    SAFE: SAFE,
    createEngine: createEngine,
  };
})(typeof window !== "undefined" ? window : globalThis);
