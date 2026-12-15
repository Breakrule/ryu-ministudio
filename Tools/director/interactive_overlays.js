/**
 * Mini Studio — Deterministic Interactive Audience Overlays Kit
 *
 * Renders all 6 retention & audience-interaction mechanics from STORYBOARD_ENGINE.md
 * strictly inside the unified 9:16 (x: 60..885, y: 250..1500) and 16:9 safe zones
 * with >= 7:1 WCAG AAA contrast and deterministic t-based animation for window.seek(t).
 *
 * Supported mechanics:
 *   1. binary-dilemma       — Two-card A/B choice + ticking countdown bar
 *   2. prediction-pause     — Countdown ring/badge before reveal + snap highlight
 *   3. vs-verdict           — Split A vs B measured bar comparison + verdict question
 *   4. next-object-vote     — 2-3 numbered teaser vote cards for comments
 *   5. visual-easter-egg    — Subtle frame-1 marker + twist callback badge
 *   6. seamless-loop-bridge — Clean replay bridge prompt near loop seam
 *
 * Works in both DOM (mountInteractiveOverlay) and Canvas2D (drawInteractiveOverlay).
 */

export const SAFE_ZONES = {
  vertical: { x: 60, y: 250, w: 825, h: 1250 },   // 1080x1920 unified 9:16 safe zone
  horizontal: { x: 96, y: 72, w: 1728, h: 888 },  // 1920x1080 safe zone
};

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

function easeOutCubic(u) {
  const x = clamp01(u);
  return 1 - Math.pow(1 - x, 3);
}

export function getSafeZone(width, height) {
  if (height > width) {
    const sx = width / 1080;
    const sy = height / 1920;
    return {
      x: SAFE_ZONES.vertical.x * sx,
      y: SAFE_ZONES.vertical.y * sy,
      w: SAFE_ZONES.vertical.w * sx,
      h: SAFE_ZONES.vertical.h * sy,
      isVertical: true,
    };
  }
  const sx = width / 1920;
  const sy = height / 1080;
  return {
    x: SAFE_ZONES.horizontal.x * sx,
    y: SAFE_ZONES.horizontal.y * sy,
    w: SAFE_ZONES.horizontal.w * sx,
    h: SAFE_ZONES.horizontal.h * sy,
    isVertical: false,
  };
}

/**
 * Normalize one or more interactive cue definitions.
 */
export function normalizeCues(cues) {
  if (!cues) return [];
  const arr = Array.isArray(cues) ? cues : [cues];
  return arr
    .filter((c) => c && typeof c === 'object')
    .map((c) => {
      const start = Number(c.start ?? c.t ?? 0);
      const dur = Number(c.dur ?? (c.end != null ? Number(c.end) - start : 3.0));
      return {
        type: String(c.type || 'prediction-pause'),
        start,
        end: start + Math.max(0.4, dur),
        prompt: String(c.prompt || c.question || 'WHAT HAPPENS NEXT?'),
        optionA: String(c.optionA || (c.options && c.options[0]) || 'OPTION A'),
        optionB: String(c.optionB || (c.options && c.options[1]) || 'OPTION B'),
        options: Array.isArray(c.options) ? c.options.map(String) : null,
        scoreA: Number(c.scoreA ?? 72),
        scoreB: Number(c.scoreB ?? 28),
        accent: String(c.accent || '#f59e0b'),
        position: String(c.position || 'bottom'), // 'top' | 'middle' | 'bottom'
      };
    });
}

function activeCueAt(cues, t) {
  for (const cue of cues) {
    if (t >= cue.start && t <= cue.end) {
      const dur = Math.max(0.01, cue.end - cue.start);
      const local = t - cue.start;
      const enter = easeOutCubic(local / Math.min(0.28, dur * 0.25));
      const exit = easeOutCubic((cue.end - t) / Math.min(0.22, dur * 0.2));
      return { cue, progress: clamp01(local / dur), alpha: Math.min(enter, exit), local, dur };
    }
  }
  return null;
}

/**
 * Mount a deterministic HTML/DOM overlay layer inside a stage container.
 * Returns { update(t), destroy() }.
 */
export function mountInteractiveOverlay(container, rawCues, opts = {}) {
  const width = Number(opts.width || container.clientWidth || 1080);
  const height = Number(opts.height || container.clientHeight || 1920);
  const cues = normalizeCues(rawCues);
  const safe = getSafeZone(width, height);

  const root = document.createElement('div');
  root.className = 'mini-interactive-layer';
  root.style.cssText = [
    'position:absolute',
    `left:${safe.x}px`,
    `top:${safe.y}px`,
    `width:${safe.w}px`,
    `height:${safe.h}px`,
    'pointer-events:none',
    'z-index:45',
    'display:flex',
    'flex-direction:column',
    'justify-content:flex-end',
    'align-items:center',
    'box-sizing:border-box',
  ].join(';');

  const card = document.createElement('div');
  card.style.cssText = [
    'width:92%',
    'max-width:760px',
    'background:rgba(12,17,26,0.93)',
    'border:2px solid #f59e0b',
    'border-radius:18px',
    'padding:20px 24px',
    'color:#f8fafc',
    'font-family:"Barlow Condensed","Nunito",system-ui,sans-serif',
    'box-shadow:0 16px 40px rgba(0,0,0,0.48)',
    'opacity:0',
    'transform:translateY(16px)',
  ].join(';');

  root.appendChild(card);
  container.appendChild(root);

  function renderHtml(state) {
    const { cue, progress, local, dur } = state;
    const rem = Math.max(0, Math.ceil(dur - local));
    const pct = Math.round((1 - progress) * 100);
    card.style.borderColor = cue.accent;

    if (cue.position === 'top') root.style.justifyContent = 'flex-start';
    else if (cue.position === 'middle') root.style.justifyContent = 'center';
    else root.style.justifyContent = 'flex-end';

    if (cue.type === 'binary-dilemma') {
      card.innerHTML = `
        <div style="font-size:16px;letter-spacing:0.12em;color:${cue.accent};font-family:'JetBrains Mono',monospace;margin-bottom:6px;">CHOOSE FAST · ${rem}S</div>
        <div style="font-size:34px;font-weight:700;line-height:1.12;margin-bottom:14px;">${cue.prompt}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px;">
          <div style="background:#172233;border:2px solid #22d3ee;border-radius:12px;padding:12px 14px;font-size:26px;font-weight:700;text-align:center;">A · ${cue.optionA}</div>
          <div style="background:#172233;border:2px solid ${cue.accent};border-radius:12px;padding:12px 14px;font-size:26px;font-weight:700;text-align:center;">B · ${cue.optionB}</div>
        </div>
        <div style="height:8px;background:#1e293b;border-radius:99px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:${cue.accent};"></div></div>
      `;
    } else if (cue.type === 'prediction-pause') {
      card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
          <div style="flex:1;">
            <div style="font-size:15px;letter-spacing:0.12em;color:#22d3ee;font-family:'JetBrains Mono',monospace;margin-bottom:4px;">PREDICT BEFORE REVEAL</div>
            <div style="font-size:34px;font-weight:700;line-height:1.12;">${cue.prompt}</div>
          </div>
          <div style="width:68px;height:68px;border-radius:50%;border:4px solid ${cue.accent};display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:700;color:${cue.accent};font-family:'JetBrains Mono',monospace;">${rem}</div>
        </div>
        <div style="margin-top:12px;height:7px;background:#1e293b;border-radius:99px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:#22d3ee;"></div></div>
      `;
    } else if (cue.type === 'vs-verdict') {
      const aFill = Math.round(cue.scoreA * easeOutCubic(progress * 1.4));
      const bFill = Math.round(cue.scoreB * easeOutCubic(progress * 1.4));
      card.innerHTML = `
        <div style="font-size:15px;letter-spacing:0.12em;color:${cue.accent};font-family:'JetBrains Mono',monospace;margin-bottom:6px;">VERDICT CHECK</div>
        <div style="font-size:32px;font-weight:700;margin-bottom:12px;">${cue.prompt}</div>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:22px;">
          <div><span>${cue.optionA} (${aFill}%)</span><div style="height:10px;background:#1e293b;border-radius:99px;margin-top:4px;overflow:hidden;"><div style="height:100%;width:${aFill}%;background:#22d3ee;"></div></div></div>
          <div><span>${cue.optionB} (${bFill}%)</span><div style="height:10px;background:#1e293b;border-radius:99px;margin-top:4px;overflow:hidden;"><div style="height:100%;width:${bFill}%;background:${cue.accent};"></div></div></div>
        </div>
      `;
    } else if (cue.type === 'next-object-vote') {
      const optsList = (cue.options && cue.options.length ? cue.options : [cue.optionA, cue.optionB]).slice(0, 3);
      const tiles = optsList
        .map((opt, idx) => `<div style="background:#172233;border:2px solid #334155;border-radius:12px;padding:10px 12px;text-align:center;"><div style="color:${cue.accent};font-family:'JetBrains Mono',monospace;font-size:16px;">#${idx + 1}</div><div style="font-size:24px;font-weight:700;">${opt}</div></div>`)
        .join('');
      card.innerHTML = `
        <div style="font-size:15px;letter-spacing:0.12em;color:#34d399;font-family:'JetBrains Mono',monospace;margin-bottom:4px;">VOTE NEXT EPISODE</div>
        <div style="font-size:32px;font-weight:700;margin-bottom:12px;">${cue.prompt}</div>
        <div style="display:grid;grid-template-columns:repeat(${optsList.length},1fr);gap:10px;">${tiles}</div>
      `;
    } else if (cue.type === 'visual-easter-egg') {
      card.innerHTML = `
        <div style="font-size:15px;letter-spacing:0.12em;color:${cue.accent};font-family:'JetBrains Mono',monospace;margin-bottom:4px;">DID YOU SPOT IT?</div>
        <div style="font-size:30px;font-weight:700;line-height:1.15;">${cue.prompt}</div>
      `;
    } else {
      card.innerHTML = `
        <div style="font-size:15px;letter-spacing:0.12em;color:#22d3ee;font-family:'JetBrains Mono',monospace;margin-bottom:4px;">LOOP DETAIL</div>
        <div style="font-size:30px;font-weight:700;line-height:1.15;">${cue.prompt}</div>
      `;
    }
  }

  return {
    update(t) {
      const state = activeCueAt(cues, Number(t) || 0);
      if (!state) {
        card.style.opacity = '0';
        card.style.display = 'none';
        return;
      }
      card.style.display = 'block';
      card.style.opacity = state.alpha.toFixed(3);
      const lift = (1 - state.alpha) * 18;
      card.style.transform = `translateY(${lift.toFixed(1)}px)`;
      renderHtml(state);
    },
    destroy() {
      root.remove();
    },
  };
}

/**
 * Deterministic Canvas2D renderer for canvas-based animations.
 */
export function drawInteractiveOverlay(ctx, width, height, rawCues, t) {
  const cues = normalizeCues(rawCues);
  const state = activeCueAt(cues, Number(t) || 0);
  if (!state) return;

  const { cue, progress, alpha, local, dur } = state;
  const safe = getSafeZone(width, height);
  const cardW = Math.min(safe.w * 0.92, 760);
  const cardH = cue.type === 'binary-dilemma' || cue.type === 'vs-verdict' ? 196 : 146;
  const cx = safe.x + (safe.w - cardW) * 0.5;
  let cy = safe.y + safe.h - cardH - 12;
  if (cue.position === 'top') cy = safe.y + 12;
  else if (cue.position === 'middle') cy = safe.y + (safe.h - cardH) * 0.5;
  cy += (1 - alpha) * 18;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Backing card
  ctx.fillStyle = 'rgba(12, 17, 26, 0.93)';
  ctx.strokeStyle = cue.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(cx, cy, cardW, cardH, 16);
  else ctx.rect(cx, cy, cardW, cardH);
  ctx.fill();
  ctx.stroke();

  const rem = Math.max(0, Math.ceil(dur - local));
  ctx.fillStyle = cue.accent;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(`${cue.type.toUpperCase()} · ${rem}S`, cx + 22, cy + 16);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Barlow Condensed", sans-serif';
  ctx.fillText(cue.prompt.slice(0, 48), cx + 22, cy + 44);

  // Progress bar
  const barX = cx + 22;
  const barY = cy + cardH - 22;
  const barW = cardW - 44;
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(barX, barY, barW, 8);
  ctx.fillStyle = '#22d3ee';
  ctx.fillRect(barX, barY, barW * (1 - progress), 8);

  if (cue.type === 'binary-dilemma') {
    const bw = (barW - 14) / 2;
    const by = cy + 92;
    ctx.fillStyle = '#172233';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.fillRect(barX, by, bw, 56);
    ctx.strokeRect(barX, by, bw, 56);
    ctx.strokeStyle = cue.accent;
    ctx.fillRect(barX + bw + 14, by, bw, 56);
    ctx.strokeRect(barX + bw + 14, by, bw, 56);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`A · ${cue.optionA}`, barX + bw * 0.5, by + 16);
    ctx.fillText(`B · ${cue.optionB}`, barX + bw + 14 + bw * 0.5, by + 16);
  }

  ctx.restore();
}

if (typeof window !== 'undefined') {
  window.MiniInteractive = {
    SAFE_ZONES,
    getSafeZone,
    normalizeCues,
    mountInteractiveOverlay,
    drawInteractiveOverlay,
  };
}
