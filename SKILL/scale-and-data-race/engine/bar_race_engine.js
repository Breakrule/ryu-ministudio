/**
 * Mini Studio — Mode A: Damped-Spring Bar-Chart Race Engine (`bar_race_engine.js`)
 * 1080x1920 @ 60fps | 100% Offline Canvas2D | Deterministic `window.seek(t)`
 *
 * Features:
 * - Pre-integrated 60Hz deterministic 2nd-order damped-spring solver for smooth row-swap overtakes,
 *   auto-scaling X-axis transitions, overtake glow sweeps, particle spark bursts, and crown bounces.
 * - Colorblind-safe high-contrast editorial palettes + WCAG luminance-aware inner label ink.
 * - Contextual milestone callout banners explaining *why* rank overtakes occurred.
 * - Giant tabular year/era readout, leader-share telemetry, milestone timeline scrubber,
 *   and kinetic safe-zone captions strictly inside Unified 9:16 Safe Zone (x:60..885, y:250..1500).
 */

const SAFE = Object.freeze({ left: 60, right: 885, top: 250, bottom: 1500 });

const DEFAULT_PALETTE = [
  '#F59E0B', // Luminous Amber (Solar / Primary)
  '#38BDF8', // Sky Cyan (Hydro / Water)
  '#10B981', // Emerald Mint (Wind)
  '#A78BFA', // Electric Violet (Bio / Tech)
  '#FB7185', // Coral Rose (Offshore / Geothermal)
  '#F97316', // Signal Orange
  '#2DD4BF', // Teal
  '#E879F9', // Orchid
];

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(u) {
  const x = clamp(u, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(u) {
  const x = clamp(u, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function hexToRgb(hex) {
  const clean = String(hex || '#38BDF8').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbStr({ r, g, b }, a = 1) {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
}

function mixRgb(c1, c2, t) {
  return {
    r: lerp(c1.r, c2.r, t),
    g: lerp(c1.g, c2.g, t),
    b: lerp(c1.b, c2.b, t),
  };
}

function relLuminance({ r, g, b }) {
  const f = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function formatNumber(val, decimals = 0) {
  if (!Number.isFinite(val)) return '0';
  if (decimals > 0) {
    return val.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return Math.round(val).toLocaleString('en-US');
}

function niceTickStep(maxVal, targetTicks = 4) {
  const rough = Math.max(1e-6, maxVal / Math.max(2, targetTicks));
  const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
  const frac = rough / pow10;
  let nice = 1;
  if (frac <= 1.2) nice = 1;
  else if (frac <= 2.4) nice = 2;
  else if (frac <= 5.5) nice = 5;
  else nice = 10;
  return nice * pow10;
}

function roundRectPath(ctx, x, y, w, h, tl, tr, br, bl) {
  const rTL = Math.min(tl, w * 0.5, h * 0.5);
  const rTR = Math.min(tr, w * 0.5, h * 0.5);
  const rBR = Math.min(br, w * 0.5, h * 0.5);
  const rBL = Math.min(bl, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rTL, y);
  ctx.lineTo(x + w - rTR, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rTR);
  ctx.lineTo(x + w, y + h - rBR);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
  ctx.lineTo(x + rBL, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rBL);
  ctx.lineTo(x, y + rTL);
  ctx.quadraticCurveTo(x, y, x + rTL, y);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxW, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${cur} ${words[i]}`;
    if (ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length >= maxLines - 1) {
        cur = words.slice(i).join(' ');
        break;
      }
    }
  }
  lines.push(cur);
  return lines.slice(0, maxLines);
}

function groupWordsToCaptions(words, maxWords = 4) {
  if (!Array.isArray(words) || !words.length) return [];
  const cues = [];
  let i = 0;
  while (i < words.length) {
    let chunk = words.slice(i, i + maxWords);
    for (let k = 0; k < chunk.length; k++) {
      const w = String(chunk[k].w || chunk[k].word || '');
      if (/[.!?,;:]$/.test(w) && k >= 1) {
        chunk = chunk.slice(0, k + 1);
        break;
      }
    }
    i += chunk.length;
    const start = Number(chunk[0].start ?? chunk[0].t ?? 0);
    const end = Math.max(Number(chunk[chunk.length - 1].end ?? start + 0.45), start + 0.4);
    cues.push({
      start,
      end,
      text: chunk.map((c) => String(c.w || c.word || '')).join(' '),
      words: chunk.map((c) => ({
        w: String(c.w || c.word || ''),
        start: Number(c.start ?? c.t ?? start),
        end: Number(c.end ?? (Number(c.start ?? c.t ?? start) + 0.25)),
      })),
    });
  }
  return cues;
}

export function createBarRaceEngine(stageEl, config, externalWords = []) {
  const W = Number(config.width || 1080);
  const H = Number(config.height || 1920);
  const FPS = Number(config.fps || 60);
  const DUR = Number(config.duration || 14.0);
  const SIM_FPS = 60;
  const DT = 1 / SIM_FPS;

  // Build crisp 1080x1920 canvas inside #stage
  stageEl.innerHTML = '';
  stageEl.style.width = `${W}px`;
  stageEl.style.height = `${H}px`;
  stageEl.style.position = 'relative';
  stageEl.style.overflow = 'hidden';
  stageEl.style.background = '#060A14';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  stageEl.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: false });

  // Parse series & timeline keyframes
  const entities = (config.entities || []).map((e, idx) => {
    const color = e.color || DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
    const rgb = hexToRgb(color);
    const bright = mixRgb(rgb, { r: 255, g: 255, b: 255 }, 0.26);
    const dark = mixRgb(rgb, { r: 8, g: 12, b: 24 }, 0.34);
    return {
      id: e.id,
      name: e.name || e.id,
      code: (e.code || e.id.slice(0, 3)).toUpperCase(),
      category: e.category || '',
      color,
      rgb,
      bright,
      dark,
      lum: relLuminance(rgb),
    };
  });

  const keyframes = (config.keyframes || [])
    .slice()
    .sort((a, b) => Number(a.year) - Number(b.year));
  const minYear = keyframes.length ? Number(keyframes[0].year) : 2010;
  const maxYear = keyframes.length ? Number(keyframes[keyframes.length - 1].year) : 2026;
  const maxBars = Math.min(Number(config.maxBars || 7), Math.max(1, entities.length));
  const unit = String(config.unit || '');
  const decimals = Number(config.decimals || 0);
  const raceStartT = Number(config.raceStartT ?? 0.55);
  const raceEndT = Number(config.raceEndT ?? (DUR - 1.15));

  const milestones = (config.milestones || []).map((m) => ({
    year: Number(m.year),
    title: String(m.title || ''),
    detail: String(m.detail || ''),
    accent: m.accent || '#F59E0B',
    tag: m.tag || 'MILESTONE',
  })).sort((a, b) => a.year - b.year);

  // Caption track (prefer real VO words.json, fallback to config.captions)
  const captions = externalWords && externalWords.length
    ? groupWordsToCaptions(externalWords, 4)
    : (config.captions || []).map((c) => {
      const s = Number(c.start ?? c.from ?? 0);
      const e = Number(c.end ?? c.to ?? s + 1.5);
      const tokens = String(c.text || '').split(/\s+/).filter(Boolean);
      const step = tokens.length ? (e - s) / tokens.length : 0.3;
      return {
        start: s,
        end: e,
        text: String(c.text || ''),
        words: tokens.map((w, idx) => ({ w, start: s + idx * step, end: s + (idx + 1) * step })),
      };
    });

  // Sample exact interpolated values at arbitrary continuous year
  function sampleValuesAtYear(year) {
    if (!keyframes.length) return {};
    if (year <= keyframes[0].year) return { ...keyframes[0].values };
    const last = keyframes[keyframes.length - 1];
    if (year >= last.year) return { ...last.values };
    let lo = 0;
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (year >= keyframes[i].year && year <= keyframes[i + 1].year) {
        lo = i;
        break;
      }
    }
    const k0 = keyframes[lo];
    const k1 = keyframes[lo + 1];
    const span = Math.max(1e-6, k1.year - k0.year);
    const u = clamp((year - k0.year) / span, 0, 1);
    // Smooth hermite interpolation between yearly points for organic growth
    const smoothU = u * u * (3 - 2 * u);
    const out = {};
    for (const ent of entities) {
      const v0 = Number(k0.values?.[ent.id] ?? 0);
      const v1 = Number(k1.values?.[ent.id] ?? 0);
      out[ent.id] = lerp(v0, v1, lerp(u, smoothU, 0.45));
    }
    return out;
  }

  function timeToYear(t) {
    if (t <= raceStartT) return minYear;
    if (t >= raceEndT) return maxYear;
    const u = clamp((t - raceStartT) / Math.max(0.01, raceEndT - raceStartT), 0, 1);
    // Slight acceleration through middle eras, settling smoothly into final year
    const shaped = lerp(u, u * u * (3 - 2 * u), 0.16);
    return lerp(minYear, maxYear, shaped);
  }

  // Pre-bake deterministic 60Hz 2nd-order damped-spring simulation
  const totalSteps = Math.max(2, Math.ceil(DUR * SIM_FPS) + 2);
  const simFrames = new Array(totalSteps);

  const springPos = {};
  const springVel = {};
  const prevRank = {};
  const overtakeFlash = {};
  const overtakeAge = {};
  const overtakeDelta = {};
  const overtakeSeed = {};

  // Initialize at t=0
  const initVals = sampleValuesAtYear(minYear);
  const initRanked = entities
    .map((e) => ({ id: e.id, val: initVals[e.id] || 0 }))
    .sort((a, b) => b.val - a.val);
  initRanked.forEach((item, rank) => {
    springPos[item.id] = rank;
    springVel[item.id] = 0;
    prevRank[item.id] = rank;
    overtakeFlash[item.id] = 0;
    overtakeAge[item.id] = 99;
    overtakeDelta[item.id] = 0;
    overtakeSeed[item.id] = 1;
  });

  let scaleMax = Math.max(10, (initRanked[0]?.val || 100) * 1.15);
  let scaleVel = 0;
  let leaderId = initRanked[0]?.id || entities[0]?.id || '';
  let crownPop = 1.0;
  let crownChangeAge = 99;
  let leaderAccent = hexToRgb(entities.find((e) => e.id === leaderId)?.color || '#F59E0B');

  // Critically-underdamped spring constants (crisp overtake glide with tiny tactile settle)
  const ROW_K = 155.0;
  const ROW_C = 21.5;
  const SCALE_K = 68.0;
  const SCALE_C = 16.2;

  for (let step = 0; step < totalSteps; step++) {
    const t = step * DT;
    const year = timeToYear(t);
    const vals = sampleValuesAtYear(year);

    const ranked = entities
      .map((e, idx) => ({ id: e.id, val: vals[e.id] || 0, tie: idx }))
      .sort((a, b) => (b.val - a.val) || (a.tie - b.tie));

    const rankMap = {};
    let totalVal = 0;
    ranked.forEach((item, r) => {
      rankMap[item.id] = r;
      totalVal += Math.max(0, item.val);
    });

    const topVal = Math.max(1, ranked[0]?.val || 1);
    const targetScale = Math.max(Number(config.minAxisMax || 50), topVal * 1.14);
    const sAcc = (targetScale - scaleMax) * SCALE_K - scaleVel * SCALE_C;
    scaleVel += sAcc * DT;
    scaleMax = Math.max(1, scaleMax + scaleVel * DT);

    // Check leader crown handover
    const curLeader = ranked[0]?.id || leaderId;
    if (curLeader !== leaderId && step > 10) {
      leaderId = curLeader;
      crownChangeAge = 0;
    } else {
      crownChangeAge += DT;
    }
    crownPop = crownChangeAge < 0.65 ? easeOutBack(crownChangeAge / 0.45) : 1.0;

    const targetLeaderRgb = entities.find((e) => e.id === leaderId)?.rgb || { r: 245, g: 158, b: 11 };
    leaderAccent = mixRgb(leaderAccent, targetLeaderRgb, 0.055);

    const snapEntities = {};
    for (const ent of entities) {
      const id = ent.id;
      const targetR = rankMap[id];
      const oldR = prevRank[id];

      if (targetR < oldR && step > 6 && targetR < maxBars) {
        overtakeFlash[id] = 1.0;
        overtakeAge[id] = 0;
        overtakeDelta[id] = oldR - targetR;
        overtakeSeed[id] = (overtakeSeed[id] * 17 + step) % 997;
      } else {
        overtakeFlash[id] = Math.max(0, overtakeFlash[id] * Math.exp(-DT * 2.4));
        overtakeAge[id] += DT;
      }
      prevRank[id] = targetR;

      const acc = (targetR - springPos[id]) * ROW_K - springVel[id] * ROW_C;
      springVel[id] += acc * DT;
      springPos[id] += springVel[id] * DT;

      snapEntities[id] = {
        val: vals[id] || 0,
        rank: targetR,
        ySlot: springPos[id],
        flash: overtakeFlash[id],
        overtakeAge: overtakeAge[id],
        delta: overtakeDelta[id],
        seed: overtakeSeed[id],
      };
    }

    simFrames[step] = {
      t,
      year,
      scaleMax,
      totalVal,
      leaderId,
      crownPop,
      crownChangeAge,
      leaderAccent: { ...leaderAccent },
      entities: snapEntities,
    };
  }

  // Pre-build subtle diagonal hatch pattern canvas for bar texture
  const hatchCanvas = document.createElement('canvas');
  hatchCanvas.width = 24;
  hatchCanvas.height = 24;
  const hctx = hatchCanvas.getContext('2d');
  hctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  hctx.lineWidth = 2;
  hctx.beginPath();
  hctx.moveTo(-4, 24);
  hctx.lineTo(24, -4);
  hctx.moveTo(8, 28);
  hctx.lineTo(28, 8);
  hctx.stroke();
  const hatchPattern = ctx.createPattern(hatchCanvas, 'repeat');

  let lastBoxes = [];

  function sampleFrame(t) {
    const ct = clamp(t, 0, DUR);
    const f = ct * SIM_FPS;
    const i0 = clamp(Math.floor(f), 0, totalSteps - 1);
    const i1 = clamp(i0 + 1, 0, totalSteps - 1);
    const u = f - i0;
    const s0 = simFrames[i0];
    const s1 = simFrames[i1];

    const ents = {};
    for (const e of entities) {
      const a = s0.entities[e.id];
      const b = s1.entities[e.id];
      ents[e.id] = {
        val: lerp(a.val, b.val, u),
        rank: u < 0.5 ? a.rank : b.rank,
        ySlot: lerp(a.ySlot, b.ySlot, u),
        flash: lerp(a.flash, b.flash, u),
        overtakeAge: lerp(a.overtakeAge, b.overtakeAge, u),
        delta: u < 0.5 ? a.delta : b.delta,
        seed: a.seed,
      };
    }
    return {
      t: ct,
      year: lerp(s0.year, s1.year, u),
      scaleMax: lerp(s0.scaleMax, s1.scaleMax, u),
      totalVal: lerp(s0.totalVal, s1.totalVal, u),
      leaderId: s0.leaderId,
      crownPop: lerp(s0.crownPop, s1.crownPop, u),
      crownChangeAge: lerp(s0.crownChangeAge, s1.crownChangeAge, u),
      leaderAccent: mixRgb(s0.leaderAccent, s1.leaderAccent, u),
      entities: ents,
    };
  }

  function drawCrown(cx, cy, size, alpha = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;
    const w = size;
    const h = size * 0.66;
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, h * 0.45);
    ctx.lineTo(-w * 0.52, -h * 0.35);
    ctx.lineTo(-w * 0.20, h * 0.05);
    ctx.lineTo(0, -h * 0.55);
    ctx.lineTo(w * 0.20, h * 0.05);
    ctx.lineTo(w * 0.52, -h * 0.35);
    ctx.lineTo(w * 0.48, h * 0.45);
    ctx.closePath();

    const g = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.45);
    g.addColorStop(0, '#FEF08A');
    g.addColorStop(0.55, '#F59E0B');
    g.addColorStop(1, '#B45309');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
    ctx.shadowBlur = 12;
    ctx.fill();

    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.8)';
    ctx.stroke();
    ctx.restore();
  }

  function drawBackground(frame) {
    // Rich deep obsidian editorial studio gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#070C18');
    bg.addColorStop(0.42, '#0B1325');
    bg.addColorStop(1, '#050811');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Dynamic ambient leader-tinted glow (upper left & lower glow, subtle & refined)
    const accent = frame.leaderAccent;
    const glowTop = ctx.createRadialGradient(260, 320, 10, 260, 320, 620);
    glowTop.addColorStop(0, rgbStr(accent, 0.16));
    glowTop.addColorStop(0.5, rgbStr(accent, 0.04));
    glowTop.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowTop;
    ctx.fillRect(0, 0, W, H);

    const glowBot = ctx.createRadialGradient(780, 1480, 20, 780, 1480, 560);
    glowBot.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
    glowBot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowBot;
    ctx.fillRect(0, 0, W, H);

    // Precision architectural drafting micro-dot grid
    ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
    for (let gx = 40; gx < W; gx += 48) {
      for (let gy = 48; gy < H; gy += 48) {
        ctx.fillRect(gx, gy, 1.5, 1.5);
      }
    }

    // Subtle editorial vertical hairline accent left of safe zone
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(42, 240);
    ctx.lineTo(42, 1515);
    ctx.stroke();

    // Subtle studio vignette
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, 420, W * 0.5, H * 0.48, 1180);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2, 4, 10, 0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  function renderFrame(t) {
    const frame = sampleFrame(t);
    const boxes = [];
    drawBackground(frame);

    const introU = easeOutCubic(clamp(t / 0.45, 0, 1));
    const safeL = 64;
    const safeR = 880;
    const safeW = safeR - safeL; // 816px strictly inside x:60..885

    // ------------------------------------------------------------------
    // 1. HEADER HOOK (y: 254..434, hook >= 84px)
    // ------------------------------------------------------------------
    const eyebrow = String(config.eyebrow || 'DATA RACE · LIVE TIMELINE').toUpperCase();
    ctx.save();
    ctx.font = '500 19px "JetBrains Mono", monospace';
    const ebW = Math.min(safeW, ctx.measureText(eyebrow).width + 34);
    roundRectPath(ctx, safeL, 256, ebW, 34, 8, 8, 8, 8);
    ctx.fillStyle = rgbStr(frame.leaderAccent, 0.16);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = rgbStr(frame.leaderAccent, 0.55);
    ctx.stroke();

    // Live pulsing dot inside eyebrow pill
    const dotPulse = 0.65 + 0.35 * Math.sin(t * 6.0);
    ctx.beginPath();
    ctx.arc(safeL + 16, 273, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = rgbStr(frame.leaderAccent, dotPulse);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(eyebrow, safeL + 29, 274);
    boxes.push({ id: 'eyebrow', x: safeL, y: 256, w: ebW, h: 34 });

    // Hook title (>= 84px guaranteed!)
    const hookText = String(config.hook || config.title || 'DATA RACE').toUpperCase();
    let hookPx = 88;
    ctx.font = `400 ${hookPx}px "Bebas Neue", sans-serif`;
    let hookW = ctx.measureText(hookText).width;
    if (hookW > safeW) {
      hookPx = Math.max(84, Math.floor((hookPx * safeW) / hookW));
      ctx.font = `400 ${hookPx}px "Bebas Neue", sans-serif`;
    }
    const hookLines = wrapTextLines(ctx, hookText, safeW, 2);
    const hookSlide = (1 - introU) * 14;
    ctx.fillStyle = '#F8FAFC';
    ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    hookLines.forEach((line, idx) => {
      ctx.fillText(line, safeL, 300 + idx * (hookPx * 0.92) + hookSlide);
    });
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    const hookBottom = 300 + hookLines.length * (hookPx * 0.92);
    boxes.push({ id: 'hook', x: safeL, y: 300, w: Math.min(safeW, ctx.measureText(hookLines[0] || '').width), h: hookBottom - 300 });

    // Subtitle + Source badge
    const subY = Math.max(396, hookBottom + 6);
    ctx.font = '700 24px "Inter Tight", sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.textBaseline = 'top';
    ctx.fillText(String(config.subtitle || ''), safeL, subY);

    if (config.sourceNote) {
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillStyle = '#64748B';
      ctx.textAlign = 'right';
      ctx.fillText(String(config.sourceNote), safeR, subY + 4);
      ctx.textAlign = 'left';
    }
    ctx.restore();

    // ------------------------------------------------------------------
    // 2. DYNAMIC AUTO-SCALING X-AXIS & GRIDLINES (y: 444..1068)
    // ------------------------------------------------------------------
    const stageTop = Math.max(444, subY + 44);
    const barAreaTop = stageTop + 36;
    const rowPitch = 82;
    const barH = 58;
    const stageBot = barAreaTop + maxBars * rowPitch - 14;

    const rankBadgeW = 54;
    const barX0 = safeL + rankBadgeW + 12; // 130
    const valColReserve = 128;
    const barTrackW = safeR - barX0 - valColReserve; // 622px max fill track
    const fullGridW = safeR - barX0;

    // Subtle recessed race arena backdrop plate
    ctx.save();
    roundRectPath(ctx, safeL - 4, stageTop - 6, safeW + 8, stageBot - stageTop + 20, 16, 16, 16, 16);
    ctx.fillStyle = 'rgba(13, 21, 40, 0.58)';
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.stroke();

    // Dynamic nice ticks
    const stepVal = niceTickStep(frame.scaleMax, 4);
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.textBaseline = 'bottom';

    // Axis baseline vertical line at x = barX0
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.30)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(barX0, barAreaTop - 8);
    ctx.lineTo(barX0, stageBot + 4);
    ctx.stroke();

    for (let v = 0; v <= frame.scaleMax * 1.35; v += stepVal) {
      const frac = v / frame.scaleMax;
      const gx = barX0 + frac * barTrackW;
      if (gx > safeR - 8) break;
      const edgeFade = clamp((safeR - gx) / 56, 0, 1);

      if (v > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(148, 163, 184, ${(0.15 * edgeFade).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(gx, barAreaTop - 6);
        ctx.lineTo(gx, stageBot + 4);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = `rgba(148, 163, 184, ${(0.78 * edgeFade).toFixed(3)})`;
      ctx.textAlign = v === 0 ? 'left' : 'center';
      const labelTxt = v === 0 ? '0' : `${formatNumber(v)}${unit ? ` ${unit}` : ''}`;
      ctx.fillText(labelTxt, gx, barAreaTop - 12);
    }
    ctx.restore();

    // ------------------------------------------------------------------
    // 3. SPRING-ANIMATED BARS + OVERTAKE GLOW + CROWN (Z-sorted!)
    // ------------------------------------------------------------------
    // Sort draw order so lower bars draw first and overtaking / higher bars draw ON TOP!
    const drawOrder = entities
      .map((ent) => ({ ent, st: frame.entities[ent.id] }))
      .filter(({ st }) => st.ySlot < maxBars + 0.65)
      .sort((a, b) => {
        // Active flashers render highest so overtakes visibly pass in front
        const af = a.st.flash > 0.05 ? 1 : 0;
        const bf = b.st.flash > 0.05 ? 1 : 0;
        if (af !== bf) return af - bf;
        return b.st.ySlot - a.st.ySlot;
      });

    ctx.save();
    // Clip vertically inside race stage with slight padding for crown
    ctx.beginPath();
    ctx.rect(safeL - 6, barAreaTop - 18, safeW + 12, stageBot - barAreaTop + 34);
    ctx.clip();

    for (const { ent, st } of drawOrder) {
      const slotFade = st.ySlot > maxBars - 1
        ? clamp(1 - (st.ySlot - (maxBars - 1)) / 0.75, 0, 1)
        : 1;
      if (slotFade <= 0.01) continue;

      const by = barAreaTop + st.ySlot * rowPitch;
      const frac = clamp(st.val / frame.scaleMax, 0, 1.03);
      const barW = Math.max(12, frac * barTrackW);
      const isLeader = ent.id === frame.leaderId && st.rank === 0;
      const flash = st.flash;

      ctx.save();
      ctx.globalAlpha = slotFade;

      // Left Rank Pill (#1..#7)
      roundRectPath(ctx, safeL, by, rankBadgeW, barH, 11, 11, 11, 11);
      if (isLeader) {
        const lg = ctx.createLinearGradient(safeL, by, safeL + rankBadgeW, by + barH);
        lg.addColorStop(0, '#FDE047');
        lg.addColorStop(0.5, '#F59E0B');
        lg.addColorStop(1, '#B45309');
        ctx.fillStyle = lg;
        ctx.shadowColor = 'rgba(251, 191, 36, 0.45)';
        ctx.shadowBlur = 14;
      } else {
        ctx.fillStyle = flash > 0.12 ? rgbStr(ent.rgb, 0.28) : 'rgba(15, 23, 42, 0.92)';
        ctx.shadowBlur = 0;
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = isLeader ? 1.5 : 1.2;
      ctx.strokeStyle = isLeader ? 'rgba(255, 251, 235, 0.85)' : (flash > 0.12 ? rgbStr(ent.bright, 0.75) : 'rgba(148, 163, 184, 0.22)');
      ctx.stroke();

      // Rank text inside badge
      ctx.font = '800 24px "Inter Tight", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isLeader ? '#0F172A' : '#E2E8F0';
      ctx.fillText(`#${st.rank + 1}`, safeL + rankBadgeW * 0.5, by + barH * 0.5 + (isLeader ? 5 : 1));

      // Golden Crown perched cleanly at top of #1 badge
      if (isLeader) {
        const cScale = clamp(frame.crownPop, 0.65, 1.25);
        drawCrown(safeL + rankBadgeW * 0.5, by + 9, 22 * cScale, 1.0);
      }

      // Grounded bar shadow + overtake outer bloom
      ctx.save();
      roundRectPath(ctx, barX0, by, barW, barH, 6, 13, 13, 6);
      ctx.shadowColor = flash > 0.08 ? rgbStr(ent.bright, 0.65 * flash) : 'rgba(0, 0, 0, 0.52)';
      ctx.shadowBlur = flash > 0.08 ? 24 : 14;
      ctx.shadowOffsetY = flash > 0.08 ? 0 : 6;

      // Multi-stop horizontal bar gradient
      const bgGrad = ctx.createLinearGradient(barX0, by, barX0 + barW, by);
      bgGrad.addColorStop(0, rgbStr(ent.dark, 0.96));
      bgGrad.addColorStop(0.55, rgbStr(ent.rgb, 0.98));
      bgGrad.addColorStop(1, rgbStr(ent.bright, 1.0));
      ctx.fillStyle = bgGrad;
      ctx.fill();
      ctx.restore();

      // Clipped inner craft: diagonal micro-hatch, top specular rim, overtake light sweep
      ctx.save();
      roundRectPath(ctx, barX0, by, barW, barH, 6, 13, 13, 6);
      ctx.clip();

      if (hatchPattern) {
        ctx.fillStyle = hatchPattern;
        ctx.fillRect(barX0, by, barW, barH);
      }

      // Top glossy rim highlight
      const rim = ctx.createLinearGradient(0, by, 0, by + 16);
      rim.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
      rim.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = rim;
      ctx.fillRect(barX0, by, barW, 16);

      // Leading-edge bright tip flare
      const tipG = ctx.createLinearGradient(barX0 + barW - 22, 0, barX0 + barW, 0);
      tipG.addColorStop(0, 'rgba(255,255,255,0)');
      tipG.addColorStop(1, `rgba(255,255,255,${(0.32 + 0.45 * flash).toFixed(3)})`);
      ctx.fillStyle = tipG;
      ctx.fillRect(barX0 + barW - 22, by, 22, barH);

      // Overtake sweeping light ribbon
      if (flash > 0.03) {
        const sweepU = clamp(st.overtakeAge / 0.58, 0, 1);
        const sweepX = barX0 - 80 + sweepU * (barW + 180);
        const sg = ctx.createLinearGradient(sweepX - 55, by, sweepX + 55, by + barH);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, `rgba(255,255,255,${(0.75 * flash).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sg;
        ctx.fillRect(barX0, by, barW, barH);
      }
      ctx.restore();

      // Subtle bar border
      roundRectPath(ctx, barX0, by, barW, barH, 6, 13, 13, 6);
      ctx.lineWidth = flash > 0.1 ? 2.0 : 1.0;
      ctx.strokeStyle = flash > 0.1 ? `rgba(255, 255, 255, ${(0.85 * flash).toFixed(3)})` : 'rgba(255, 255, 255, 0.18)';
      ctx.stroke();

      // Deterministic spark burst off right edge on overtake!
      if (flash > 0.04 && st.overtakeAge < 0.72) {
        const pAge = st.overtakeAge;
        for (let sp = 0; sp < 9; sp++) {
          const ang = -1.1 + (sp / 8) * 2.2 + Math.sin(st.seed + sp * 3.7) * 0.22;
          const spd = 65 + ((st.seed * 13 + sp * 41) % 95);
          const sx = barX0 + barW + Math.cos(ang) * spd * pAge;
          const sy = by + barH * 0.5 + Math.sin(ang) * spd * pAge;
          const sr = Math.max(1.2, (4.2 - pAge * 5.0));
          if (sx < safeR + 4) {
            ctx.beginPath();
            ctx.arc(sx, sy, sr, 0, Math.PI * 2);
            ctx.fillStyle = sp % 2 === 0 ? `rgba(254, 240, 138, ${flash.toFixed(3)})` : rgbStr(ent.bright, flash);
            ctx.fill();
          }
        }
      }

      // Smart Entity Code + Label Placement (always >= 7:1 contrast, never clipped!)
      const valText = `${formatNumber(st.val, decimals)}${unit ? ` ${unit}` : ''}`;
      ctx.font = '500 24px "JetBrains Mono", monospace';
      const valW = ctx.measureText(valText).width;
      const valX = Math.min(safeR - valW, barX0 + barW + 14);

      ctx.font = '800 25px "Inter Tight", sans-serif';
      const nameW = ctx.measureText(ent.name).width;
      const insidePillW = 48 + nameW + 26;

      const darkInkOnBar = ent.lum > 0.34;
      const insideFg = darkInkOnBar ? '#080D1A' : '#F8FAFC';
      const codePillBg = darkInkOnBar ? 'rgba(8, 13, 26, 0.22)' : 'rgba(8, 13, 26, 0.38)';

      if (barW >= insidePillW) {
        // Place code tag + bold label crisply inside the bar
        roundRectPath(ctx, barX0 + 10, by + 13, 46, 32, 7, 7, 7, 7);
        ctx.fillStyle = codePillBg;
        ctx.fill();
        ctx.font = '500 16px "JetBrains Mono", monospace';
        ctx.fillStyle = insideFg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ent.code, barX0 + 33, by + 30);

        ctx.font = '800 25px "Inter Tight", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = insideFg;
        ctx.fillText(ent.name, barX0 + 66, by + 30);
      } else {
        // Compact bar: place short label cleanly right of bar tip before numeric value
        const labelX = barX0 + barW + 12;
        const gapToVal = safeR - valW - 16 - labelX;
        if (gapToVal >= nameW) {
          ctx.font = '800 23px "Inter Tight", sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#E2E8F0';
          ctx.fillText(ent.name, labelX, by + 30);
        } else if (gapToVal >= 44) {
          ctx.font = '700 21px "JetBrains Mono", monospace';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#CBD5E1';
          ctx.fillText(ent.code, labelX, by + 30);
        }
      }

      // Crisp tabular numeric value (right of bar, clamped inside safeR!)
      ctx.font = '500 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isLeader ? '#FEF08A' : '#F1F5F9';
      const drawValX = Math.min(safeR, Math.max(barX0 + barW + 14 + valW, barW >= insidePillW ? barX0 + barW + 14 + valW : safeR));
      ctx.fillText(valText, drawValX, by + 30);

      // Overtake Delta Pill (`▲ +1` or `★ NEW #1`) popping neatly near bar tip
      if (flash > 0.14 && st.delta > 0) {
        const badgeTxt = st.rank === 0 ? '★ NEW #1' : `▲ +${st.delta}`;
        ctx.font = '800 18px "Inter Tight", sans-serif';
        const bw = ctx.measureText(badgeTxt).width + 20;
        const bx = clamp(barX0 + barW - bw - 10, barX0 + 10, safeR - bw);
        const byPill = by - 14 - (1 - flash) * 6;
        roundRectPath(ctx, bx, byPill, bw, 26, 13, 13, 13, 13);
        ctx.fillStyle = st.rank === 0 ? '#F59E0B' : '#10B981';
        ctx.fill();
        ctx.fillStyle = '#070C18';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeTxt, bx + bw * 0.5, byPill + 13.5);
      }

      ctx.restore();
    }
    ctx.restore();

    // ------------------------------------------------------------------
    // 4. LOWER DECK: MILESTONE CALLOUT CARD + GIANT YEAR COUNTER (y: 1082..1262)
    // ------------------------------------------------------------------
    const deckY = Math.max(1082, stageBot + 22);
    const deckH = 174;
    const yearBoxW = 296;
    const cardW = safeW - yearBoxW - 18; // 502px

    // Find active milestone (latest milestone whose year <= current year)
    let activeMs = milestones[0] || null;
    let activeMsIdx = 0;
    for (let i = 0; i < milestones.length; i++) {
      if (frame.year >= milestones[i].year - 0.12) {
        activeMs = milestones[i];
        activeMsIdx = i;
      }
    }

    // Milestone Callout Banner (Left: safeL .. safeL + cardW)
    ctx.save();
    const msAccent = hexToRgb(activeMs?.accent || '#F59E0B');
    const msYearAge = activeMs ? Math.max(0, frame.year - (activeMs.year - 0.12)) : 10;
    const msPop = easeOutCubic(clamp(msYearAge / 0.45, 0, 1));
    const msSlide = (1 - msPop) * 18;

    roundRectPath(ctx, safeL, deckY + msSlide, cardW, deckH, 16, 16, 16, 16);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = rgbStr(msAccent, 0.45 + 0.35 * (1 - msPop));
    ctx.stroke();

    // Left vertical colored accent bar
    roundRectPath(ctx, safeL, deckY + msSlide, 7, deckH, 16, 0, 0, 16);
    ctx.fillStyle = rgbStr(msAccent, 0.95);
    ctx.fill();

    if (activeMs) {
      // Tag + Year pill
      const msTag = `${activeMs.tag} · ${Math.round(activeMs.year)}`;
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillStyle = rgbStr(msAccent, 1.0);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(msTag, safeL + 22, deckY + msSlide + 16);

      // Milestone Headline
      ctx.font = '800 30px "Inter Tight", sans-serif';
      ctx.fillStyle = '#F8FAFC';
      const msTitleLines = wrapTextLines(ctx, activeMs.title, cardW - 36, 1);
      ctx.fillText(msTitleLines[0] || '', safeL + 22, deckY + msSlide + 44);

      // Why-it-happened explanation (2 lines max, >= 22px crisp editorial copy)
      ctx.font = '700 22px "Inter Tight", sans-serif';
      ctx.fillStyle = '#CBD5E1';
      const detailLines = wrapTextLines(ctx, activeMs.detail, cardW - 36, 2);
      detailLines.forEach((ln, idx) => {
        ctx.fillText(ln, safeL + 22, deckY + msSlide + 88 + idx * 30);
      });
    }
    boxes.push({ id: 'milestone_card', x: safeL, y: deckY, w: cardW, h: deckH });
    ctx.restore();

    // Giant Ticking Year & Telemetry Counter (Right: safeR - yearBoxW .. safeR)
    const yearBoxX = safeR - yearBoxW;
    ctx.save();
    roundRectPath(ctx, yearBoxX, deckY, yearBoxW, deckH, 16, 16, 16, 16);
    ctx.fillStyle = 'rgba(11, 18, 34, 0.92)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    ctx.stroke();

    // Colossal Year Readout
    const dispYear = Math.floor(frame.year + 0.001);
    ctx.font = '400 112px "Bebas Neue", sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = rgbStr(frame.leaderAccent, 0.35);
    ctx.shadowBlur = 18;
    ctx.fillText(String(dispYear), yearBoxX + yearBoxW * 0.5, deckY + 6);
    ctx.shadowBlur = 0;

    // Leader Share & Total Telemetry below Year
    const leaderVal = frame.entities[frame.leaderId]?.val || 0;
    const sharePct = frame.totalVal > 0 ? (leaderVal / frame.totalVal) * 100 : 0;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(
      `TOTAL ${formatNumber(frame.totalVal)} ${unit}`.trim(),
      yearBoxX + yearBoxW * 0.5,
      deckY + 118
    );
    ctx.fillStyle = rgbStr(frame.leaderAccent, 0.95);
    ctx.fillText(
      `#1 SHARE ${sharePct.toFixed(1)}%`,
      yearBoxX + yearBoxW * 0.5,
      deckY + 143
    );
    boxes.push({ id: 'year_counter', x: yearBoxX, y: deckY, w: yearBoxW, h: deckH });
    ctx.restore();

    // ------------------------------------------------------------------
    // 5. TIMELINE PROGRESS BAR & MILESTONE PIPS (y: 1274..1314)
    // ------------------------------------------------------------------
    const trackY = deckY + deckH + 22;
    const trackH = 8;
    const progressU = clamp((frame.year - minYear) / Math.max(0.01, maxYear - minYear), 0, 1);

    ctx.save();
    roundRectPath(ctx, safeL, trackY, safeW, trackH, 4, 4, 4, 4);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    ctx.fill();

    const fillW = Math.max(8, safeW * progressU);
    roundRectPath(ctx, safeL, trackY, fillW, trackH, 4, 4, 4, 4);
    const pg = ctx.createLinearGradient(safeL, trackY, safeL + fillW, trackY);
    pg.addColorStop(0, '#38BDF8');
    pg.addColorStop(1, rgbStr(frame.leaderAccent, 1.0));
    ctx.fillStyle = pg;
    ctx.fill();

    // Milestone diamond pips along progress bar
    for (let i = 0; i < milestones.length; i++) {
      const m = milestones[i];
      const mu = clamp((m.year - minYear) / Math.max(0.01, maxYear - minYear), 0, 1);
      const mx = safeL + mu * safeW;
      const reached = frame.year >= m.year - 0.1;
      ctx.save();
      ctx.translate(mx, trackY + trackH * 0.5);
      ctx.rotate(Math.PI * 0.25);
      const sz = i === activeMsIdx ? 8 : 6;
      ctx.fillStyle = reached ? (m.accent || '#F59E0B') : '#475569';
      ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
      ctx.restore();
    }

    // Playhead glow dot
    ctx.beginPath();
    ctx.arc(safeL + fillW, trackY + trackH * 0.5, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.shadowColor = rgbStr(frame.leaderAccent, 0.85);
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Start & end year labels
    ctx.font = '500 17px "JetBrains Mono", monospace';
    ctx.fillStyle = '#64748B';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(String(minYear), safeL, trackY + 14);
    ctx.textAlign = 'right';
    ctx.fillText(String(maxYear), safeR, trackY + 14);
    ctx.restore();

    // ------------------------------------------------------------------
    // 6. KINETIC SAFE-ZONE CAPTIONS (y: 1344..1492, strictly inside SAFE!)
    // ------------------------------------------------------------------
    const activeCap = captions.find((c) => t >= c.start && t <= c.end);
    if (activeCap && activeCap.text) {
      ctx.save();
      const capY = Math.max(1344, trackY + 46);
      const capH = Math.min(138, SAFE.bottom - 8 - capY);
      ctx.font = '800 42px "Inter Tight", sans-serif';
      const capLines = wrapTextLines(ctx, activeCap.text.toUpperCase(), safeW - 44, 2);
      const lineH = 48;
      const boxH = Math.min(capH, capLines.length * lineH + 34);
      const boxY = capY + (capH - boxH) * 0.5;

      // Measure tight centered pill width
      let maxLineW = 0;
      for (const ln of capLines) maxLineW = Math.max(maxLineW, ctx.measureText(ln).width);
      const pillW = Math.min(safeW, maxLineW + 52);
      const pillX = safeL + (safeW - pillW) * 0.5;

      roundRectPath(ctx, pillX, boxY, pillW, boxH, 16, 16, 16, 16);
      ctx.fillStyle = 'rgba(7, 11, 22, 0.92)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.18)';
      ctx.stroke();

      // Render words with active spoken highlight
      const wordsMeta = activeCap.words || [];
      let wordCursor = 0;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      capLines.forEach((ln, li) => {
        const tokens = ln.split(' ');
        const lw = ctx.measureText(ln).width;
        let wx = pillX + (pillW - lw) * 0.5;
        const wy = boxY + 17 + li * lineH + lineH * 0.5;
        tokens.forEach((tok, ti) => {
          const wm = wordsMeta[wordCursor++];
          const isSpoken = wm ? (t >= wm.start && t <= wm.end + 0.08) : false;
          const tw = ctx.measureText(tok).width;
          if (isSpoken) {
            roundRectPath(ctx, wx - 7, wy - 24, tw + 14, 46, 8, 8, 8, 8);
            ctx.fillStyle = '#F59E0B';
            ctx.fill();
            ctx.fillStyle = '#070C18';
          } else {
            ctx.fillStyle = '#F8FAFC';
          }
          ctx.fillText(tok, wx, wy);
          wx += tw + ctx.measureText(' ').width;
        });
      });

      boxes.push({ id: 'caption', x: pillX, y: boxY, w: pillW, h: boxH });
      ctx.restore();
    }

    lastBoxes = boxes;
  }

  function collisionAudit() {
    const issues = [];
    for (const b of lastBoxes) {
      if (b.x < SAFE.left - 1 || b.x + b.w > SAFE.right + 1 || b.y < SAFE.top - 1 || b.y + b.h > SAFE.bottom + 1) {
        issues.push({ type: 'safe_zone_breach', box: b, safe: SAFE });
      }
    }
    for (let i = 0; i < lastBoxes.length; i++) {
      for (let j = i + 1; j < lastBoxes.length; j++) {
        const a = lastBoxes[i];
        const b = lastBoxes[j];
        const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (overlapX > 2 && overlapY > 2) {
          issues.push({ type: 'hud_overlap', a: a.id, b: b.id, overlapX, overlapY });
        }
      }
    }
    return issues;
  }

  // Initial draw at t=0
  renderFrame(0);

  return {
    dur: DUR,
    fps: FPS,
    seek(t) {
      renderFrame(t);
    },
    collisionAudit,
  };
}
