/**
 * Mini Studio — UI Native Motion Deterministic Engine (`ui_engine.js`)
 * Dual-Theme Screen-Native Animation Engine:
 *   1. `liquid-glass` — Refractive frosted OS widgets, twilight aurora mesh,
 *      Dynamic Pill status bar, Bento widgets, spring toggle, chat bubbles,
 *      smooth SVG cursor + click ripples.
 *   2. `retro-95`     — Classic teal desktop, 3D beveled gray dialogs,
 *      navy gradient titlebars, cascading pop-up stack, chunked progress bar,
 *      blinking pixel cursor pressing OK, CRT subtle scanlines, retro taskbar.
 *
 * Exposes:
 *   window.READY, window.DUR, window.FPS, window.seek(t),
 *   window.__safeZoneAudit(), window.__collisionAudit(), window.__getLookProofs()
 */

import {
  STAGE,
  PALETTES,
  SPRING_PRESETS,
  spring,
  springPreset,
  clamp01,
  lerp,
  invLerp,
  easeOutCubic,
  easeInOutCubic,
  steppedTime,
  mulberry32,
  resolvePalette,
} from './presets.js';

const SAFE = STAGE.safeZone;

/* -------------------------------------------------------------------------- */
/*  Inline Original Vector Icon Library (Zero External Assets / Trademarks)   */
/* -------------------------------------------------------------------------- */
const ICONS = {
  spark: `<svg viewBox="0 0 36 36" fill="none"><path d="M18 3L21.8 13.2L32 17L21.8 20.8L18 31L14.2 20.8L4 17L14.2 13.2L18 3Z" fill="currentColor"/></svg>`,
  layers: `<svg viewBox="0 0 36 36" fill="none"><path d="M18 5L32 12.5L18 20L4 12.5L18 5Z" fill="currentColor"/><path d="M4 18.5L18 26L32 18.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 24.5L18 32L32 24.5" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  bolt: `<svg viewBox="0 0 36 36" fill="none"><path d="M20.5 3L7 20.5H17.5L15.5 33L29 15.5H18.5L20.5 3Z" fill="currentColor"/></svg>`,
  pulse: `<svg viewBox="0 0 36 36" fill="none"><path d="M4 19H10.5L14.5 9L20.5 27L24.5 16L27.5 19H32" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  bell: `<svg viewBox="0 0 36 36" fill="none"><path d="M18 5C12.5 5 9 9.2 9 14.5V21L6 25.5H30L27 21V14.5C27 9.2 23.5 5 18 5Z" fill="currentColor"/><path d="M14.5 28.5C15.2 30.3 16.5 31.5 18 31.5C19.5 31.5 20.8 30.3 21.5 28.5H14.5Z" fill="currentColor"/></svg>`,
  sliders: `<svg viewBox="0 0 36 36" fill="none"><path d="M6 11H30M6 25H30" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="14" cy="11" r="4.5" fill="currentColor"/><circle cx="23" cy="25" r="4.5" fill="currentColor"/></svg>`,
  check: `<svg viewBox="0 0 36 36" fill="none"><path d="M7 18.5L14.5 26L29 10.5" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chat: `<svg viewBox="0 0 36 36" fill="none"><path d="M6 9.5C6 7 8 5 10.5 5H25.5C28 5 30 7 30 9.5V21.5C30 24 28 26 25.5 26H14L7 31.5V26H10.5C8 26 6 24 6 21.5V9.5Z" fill="currentColor"/></svg>`,
  retroInfo: `<svg viewBox="0 0 36 36" shape-rendering="crispEdges"><circle cx="18" cy="18" r="15" fill="#FFFFFF" stroke="#000000" stroke-width="2.5"/><rect x="16" y="9" width="4" height="4" fill="#000080"/><rect x="16" y="15" width="4" height="12" fill="#000080"/></svg>`,
  retroWarn: `<svg viewBox="0 0 36 36" shape-rendering="crispEdges"><polygon points="18,3 33,31 3,31" fill="#FFE600" stroke="#000000" stroke-width="2.5"/><rect x="16.5" y="12" width="3" height="10" fill="#000000"/><rect x="16.5" y="24" width="3" height="3.5" fill="#000000"/></svg>`,
  retroDisk: `<svg viewBox="0 0 36 36" shape-rendering="crispEdges"><rect x="4" y="4" width="28" height="28" fill="#000080" stroke="#000000" stroke-width="2"/><rect x="10" y="4" width="16" height="10" fill="#DFDFDF" stroke="#000000" stroke-width="1.5"/><rect x="20" y="6" width="4" height="6" fill="#000080"/><rect x="9" y="18" width="18" height="12" fill="#FFFFFF" stroke="#000000" stroke-width="1.5"/><rect x="12" y="22" width="12" height="2" fill="#808080"/><rect x="12" y="26" width="9" height="2" fill="#808080"/></svg>`,
  retroMonitor: `<svg viewBox="0 0 36 36" shape-rendering="crispEdges"><rect x="3" y="5" width="30" height="21" fill="#DFDFDF" stroke="#000000" stroke-width="2"/><rect x="6" y="8" width="24" height="15" fill="#008080" stroke="#000000" stroke-width="1.5"/><rect x="13" y="26" width="10" height="4" fill="#808080" stroke="#000000" stroke-width="1.5"/><rect x="8" y="30" width="20" height="3" fill="#C0C0C0" stroke="#000000" stroke-width="1.5"/></svg>`,
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getIcon(name) {
  return ICONS[name] || ICONS.spark;
}

/* -------------------------------------------------------------------------- */
/*  Injected Offline CSS Stylesheet (Liquid Glass + Retro-95 + Safe Zone)     */
/* -------------------------------------------------------------------------- */
function injectStyles() {
  if (document.getElementById('ui-native-motion-css')) return;
  const style = document.createElement('style');
  style.id = 'ui-native-motion-css';
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #060A18;
      font-family: 'Inter', system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
      user-select: none;
    }

    #stage {
      position: relative;
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #060A18;
    }

    #bg-canvas {
      position: absolute;
      inset: 0;
      width: 1080px;
      height: 1920px;
      display: block;
      z-index: 1;
    }

    /* Subtle noise sheen for optical glass richness */
    #grain-overlay {
      position: absolute;
      inset: 0;
      z-index: 2;
      pointer-events: none;
      opacity: 0.04;
      background-image: radial-gradient(rgba(255,255,255,0.65) 1px, transparent 0);
      background-size: 28px 28px;
      mask-image: radial-gradient(ellipse 75% 65% at 45% 46%, rgba(0,0,0,0.85), transparent 85%);
      -webkit-mask-image: radial-gradient(ellipse 75% 65% at 45% 46%, rgba(0,0,0,0.85), transparent 85%);
    }

    /* Unified 9:16 Safe-Zone Container (x: 60..885, y: 250..1500) */
    #safe-stage {
      position: absolute;
      left: ${SAFE.xMin}px;
      top: ${SAFE.yMin}px;
      width: ${SAFE.width}px;
      height: ${SAFE.height}px;
      z-index: 10;
      pointer-events: none;
    }

    .scene-layer {
      position: absolute;
      inset: 0;
      width: ${SAFE.width}px;
      height: ${SAFE.height}px;
      display: none;
    }
    .scene-layer.active {
      display: block;
    }

    /* ---------------------- LIQUID GLASS MATERIAL ---------------------- */
    .glass-card {
      position: relative;
      border-radius: 34px;
      background: var(--glass-fill);
      backdrop-filter: blur(28px) saturate(195%) brightness(1.08);
      -webkit-backdrop-filter: blur(28px) saturate(195%) brightness(1.08);
      border: 1.5px solid var(--glass-border);
      box-shadow:
        0 26px 56px rgba(0, 0, 0, 0.48),
        0 8px 18px rgba(0, 0, 0, 0.28),
        inset 0 1.5px 1px rgba(255, 255, 255, 0.56),
        inset 0 -1px 2px rgba(0, 0, 0, 0.26);
      overflow: hidden;
    }
    .glass-card::before {
      content: '';
      position: absolute;
      left: 6%;
      right: 6%;
      top: 0;
      height: 2px;
      background: linear-gradient(90deg, transparent 0%, var(--glass-specular) 32%, #FFFFFF 50%, var(--glass-specular) 68%, transparent 100%);
      opacity: 0.92;
      pointer-events: none;
    }
    .glass-sheen {
      position: absolute;
      top: -35%;
      width: 44%;
      height: 170%;
      background: linear-gradient(108deg, transparent 20%, rgba(255,255,255,0.22) 50%, transparent 80%);
      transform: skewX(-22deg);
      pointer-events: none;
    }

    /* Dynamic Pill Status Bar */
    .dynamic-pill-wrap {
      position: absolute;
      left: 0;
      right: 0;
      top: 6px;
      display: flex;
      justify-content: center;
      z-index: 25;
    }
    .dynamic-pill {
      position: relative;
      height: 82px;
      border-radius: 44px;
      background: var(--glass-dark);
      backdrop-filter: blur(30px) saturate(185%);
      -webkit-backdrop-filter: blur(30px) saturate(185%);
      border: 1.5px solid rgba(255, 255, 255, 0.26);
      box-shadow:
        0 18px 40px rgba(0, 0, 0, 0.52),
        inset 0 1.5px 1px rgba(255, 255, 255, 0.42);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 26px;
      overflow: hidden;
      white-space: nowrap;
    }
    .pill-left {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .pill-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 14px var(--accent);
      flex-shrink: 0;
    }
    .pill-title {
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
      font-weight: 800;
      font-size: 27px;
      letter-spacing: 0.04em;
      color: #FFFFFF;
    }
    .pill-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .pill-eq {
      display: flex;
      align-items: center;
      gap: 4px;
      height: 28px;
    }
    .pill-eq span {
      display: block;
      width: 5px;
      border-radius: 3px;
      background: var(--accent);
    }
    .pill-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      font-weight: 500;
      padding: 6px 14px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      color: #F8FAFC;
      border: 1px solid rgba(255, 255, 255, 0.20);
    }

    /* Flex vertical stacks inside #safe-stage so headlines NEVER collide with cards */
    .scene-flow {
      position: absolute;
      left: 6px;
      right: 6px;
      top: 104px;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    /* Hook Typography */
    .hook-block {
      padding: 0 4px;
      text-align: left;
    }
    .hook-kicker {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 8px 18px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.13);
      border: 1px solid rgba(255, 255, 255, 0.28);
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 14px;
    }
    .hook-title {
      font-family: 'Plus Jakarta Sans', 'Inter Tight', sans-serif;
      font-weight: 800;
      font-size: 86px;
      line-height: 1.03;
      letter-spacing: -0.03em;
      color: #FFFFFF;
      text-shadow: 0 12px 34px rgba(0, 0, 0, 0.55);
    }
    .hook-title .accent-word {
      color: var(--accent);
    }

    /* Notification Cards */
    .notif-stack {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .notif-card {
      padding: 22px 26px;
      display: flex;
      align-items: flex-start;
      gap: 20px;
    }
    .notif-icon {
      width: 72px;
      height: 72px;
      border-radius: 22px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: #FFFFFF;
      box-shadow:
        0 12px 26px rgba(0, 0, 0, 0.35),
        inset 0 1.5px 1px rgba(255, 255, 255, 0.55);
    }
    .notif-icon svg { width: 38px; height: 38px; }
    .notif-content { flex: 1; min-width: 0; }
    .notif-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 8px;
    }
    .notif-app {
      font-family: 'JetBrains Mono', monospace;
      font-size: 23px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-secondary);
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .notif-pip {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 10px var(--accent);
    }
    .notif-time {
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      color: var(--text-muted);
    }
    .notif-head {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 40px;
      line-height: 1.15;
      color: #FFFFFF;
      margin-bottom: 8px;
    }
    .notif-body {
      font-family: 'Inter', sans-serif;
      font-weight: 500;
      font-size: 36px;
      line-height: 1.24;
      color: #E2E8F0;
    }
    .notif-ghost {
      height: 44px;
      margin: -10px 28px 0 28px;
      border-radius: 0 0 28px 28px;
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-top: none;
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
    }

    /* ---------------------- BENTO WIDGET GRID ---------------------- */
    .section-head {
      padding: 0 4px;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 52px;
      line-height: 1.08;
      letter-spacing: -0.025em;
      color: #FFFFFF;
      text-shadow: 0 10px 28px rgba(0,0,0,0.45);
    }
    .bento-wrap {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .bento-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }
    .bento-stat-card {
      height: 306px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .bento-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .bento-label {
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--text-secondary);
    }
    .trend-chip {
      font-family: 'JetBrains Mono', monospace;
      font-size: 21px;
      padding: 5px 12px;
      border-radius: 999px;
      background: rgba(52, 211, 153, 0.22);
      border: 1px solid rgba(52, 211, 153, 0.55);
      color: #A7F3D0;
    }
    .stat-value {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 80px;
      line-height: 1.0;
      letter-spacing: -0.03em;
      color: #FFFFFF;
      font-variant-numeric: tabular-nums;
      margin-top: 6px;
    }
    .sparkline-svg {
      width: 100%;
      height: 92px;
      overflow: visible;
    }

    /* Waveform Card */
    .bento-wave-card {
      height: 306px;
      padding: 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .wave-bars {
      height: 152px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 5px;
      padding: 8px 2px;
    }
    .wave-bar {
      flex: 1;
      border-radius: 999px;
      background: linear-gradient(180deg, #FFFFFF 0%, var(--accent) 45%, var(--accent2) 100%);
      box-shadow: 0 0 12px rgba(45, 212, 191, 0.36);
      min-height: 14px;
    }
    .wave-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      color: var(--text-secondary);
    }

    /* Toggle Switch Card */
    .bento-toggle-card {
      height: 184px;
      padding: 28px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
    }
    .toggle-left {
      display: flex;
      align-items: center;
      gap: 22px;
    }
    .toggle-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 42px;
      line-height: 1.1;
      color: #FFFFFF;
      margin-bottom: 6px;
    }
    .toggle-sub {
      font-family: 'Inter', sans-serif;
      font-weight: 600;
      font-size: 36px;
      line-height: 1.15;
      color: var(--text-secondary);
    }
    .toggle-track {
      position: relative;
      width: 172px;
      height: 92px;
      border-radius: 46px;
      padding: 8px;
      border: 2px solid rgba(255, 255, 255, 0.34);
      box-shadow: inset 0 4px 12px rgba(0, 0, 0, 0.45);
      flex-shrink: 0;
    }
    .toggle-knob {
      position: absolute;
      top: 8px;
      left: 8px;
      width: 72px;
      height: 72px;
      border-radius: 50%;
      background: radial-gradient(circle at 32% 28%, #FFFFFF 0%, #E2E8F0 65%, #CBD5E1 100%);
      box-shadow:
        0 8px 20px rgba(0, 0, 0, 0.42),
        inset 0 2px 2px #FFFFFF;
      transform-origin: center center;
    }

    /* Chat Conversation Card */
    .bento-chat-card {
      height: 298px;
      padding: 22px 26px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .chat-bubbles {
      display: flex;
      flex-direction: column;
      gap: 16px;
      flex: 1;
      justify-content: center;
    }
    .bubble {
      max-width: 88%;
      padding: 18px 24px;
      border-radius: 26px;
      font-family: 'Inter', sans-serif;
      font-weight: 600;
      font-size: 36px;
      line-height: 1.22;
      position: relative;
    }
    .bubble-in {
      align-self: flex-start;
      background: rgba(15, 23, 42, 0.72);
      border: 1.5px solid rgba(255, 255, 255, 0.24);
      color: #F8FAFC;
      border-bottom-left-radius: 8px;
    }
    .bubble-out {
      align-self: flex-end;
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%);
      color: #041316;
      font-weight: 700;
      border-bottom-right-radius: 8px;
      box-shadow: 0 12px 28px rgba(0, 0, 0, 0.34);
    }
    .typing-pill {
      align-self: flex-end;
      display: inline-flex;
      align-items: center;
      gap: 10px;
      padding: 18px 24px;
      border-radius: 24px;
      background: rgba(255, 255, 255, 0.16);
      border: 1.5px solid rgba(255, 255, 255, 0.28);
    }
    .typing-dot {
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: #FFFFFF;
    }

    /* ---------------------- RETRO-95 THEME ---------------------- */
    .retro-header {
      position: absolute;
      left: 6px;
      right: 6px;
      top: 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 24px;
      background: #C0C0C0;
      border-top: 3px solid #FFFFFF;
      border-left: 3px solid #FFFFFF;
      border-right: 3px solid #000000;
      border-bottom: 3px solid #000000;
      box-shadow:
        inset 2px 2px 0 #DFDFDF,
        inset -2px -2px 0 #808080,
        7px 7px 0 rgba(0, 0, 0, 0.36);
    }
    .retro-header-title {
      font-family: 'Pixelify Sans', 'JetBrains Mono', monospace;
      font-weight: 700;
      font-size: 58px;
      line-height: 1.02;
      color: #000080;
      letter-spacing: 0.01em;
    }
    .retro-header-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 24px;
      font-weight: 500;
      padding: 8px 16px;
      background: #000080;
      color: #FFE600;
      border: 2px solid #000000;
    }

    .retro-dialog {
      position: absolute;
      background: #C0C0C0;
      border-top: 3px solid #DFDFDF;
      border-left: 3px solid #DFDFDF;
      border-right: 3px solid #000000;
      border-bottom: 3px solid #000000;
      box-shadow:
        inset 2px 2px 0 #FFFFFF,
        inset -2px -2px 0 #808080,
        10px 10px 0 rgba(0, 0, 0, 0.36);
      padding: 6px;
    }
    .retro-titlebar {
      height: 52px;
      background: linear-gradient(90deg, #000080 0%, #1084D0 100%);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 10px 0 14px;
    }
    .retro-titlebar.inactive {
      background: linear-gradient(90deg, #7B7B7B 0%, #A6A6A6 100%);
    }
    .retro-titlebar-left {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .retro-titlebar-ico {
      width: 28px;
      height: 28px;
      flex-shrink: 0;
    }
    .retro-titlebar-text {
      font-family: 'Pixelify Sans', 'Inter', sans-serif;
      font-weight: 700;
      font-size: 28px;
      color: #FFFFFF;
      letter-spacing: 0.02em;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .retro-win-btns {
      display: flex;
      gap: 5px;
    }
    .retro-win-btn {
      width: 34px;
      height: 32px;
      background: #C0C0C0;
      border-top: 2px solid #FFFFFF;
      border-left: 2px solid #FFFFFF;
      border-right: 2px solid #000000;
      border-bottom: 2px solid #000000;
      box-shadow: inset -1px -1px 0 #808080;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'JetBrains Mono', monospace;
      font-size: 22px;
      font-weight: 700;
      color: #000000;
      line-height: 1;
    }
    .retro-body {
      padding: 26px 26px 24px 26px;
      color: #000000;
    }
    .retro-msg-row {
      display: flex;
      align-items: flex-start;
      gap: 22px;
      margin-bottom: 24px;
    }
    .retro-big-icon {
      width: 68px;
      height: 68px;
      flex-shrink: 0;
    }
    .retro-msg-title {
      font-family: 'Pixelify Sans', 'Plus Jakarta Sans', sans-serif;
      font-weight: 700;
      font-size: 42px;
      line-height: 1.12;
      color: #000000;
      margin-bottom: 8px;
    }
    .retro-msg-text {
      font-family: 'Inter', sans-serif;
      font-weight: 600;
      font-size: 36px;
      line-height: 1.24;
      color: #111827;
    }

    /* Classic Chunked Progress Bar */
    .retro-prog-head {
      display: flex;
      justify-content: space-between;
      font-family: 'JetBrains Mono', monospace;
      font-size: 25px;
      color: #000000;
      margin-bottom: 10px;
    }
    .retro-prog-well {
      height: 52px;
      background: #FFFFFF;
      border-top: 3px solid #808080;
      border-left: 3px solid #808080;
      border-right: 3px solid #FFFFFF;
      border-bottom: 3px solid #FFFFFF;
      box-shadow: inset 2px 2px 0 #000000;
      padding: 6px;
      display: flex;
      align-items: center;
      gap: 5px;
      margin-bottom: 26px;
      overflow: hidden;
    }
    .retro-prog-block {
      width: 24px;
      height: 100%;
      background: #000080;
      flex-shrink: 0;
    }

    .retro-btn-row {
      display: flex;
      justify-content: flex-end;
      gap: 18px;
    }
    .retro-btn {
      position: relative;
      min-width: 170px;
      height: 68px;
      background: #C0C0C0;
      border-top: 3px solid #FFFFFF;
      border-left: 3px solid #FFFFFF;
      border-right: 3px solid #000000;
      border-bottom: 3px solid #000000;
      box-shadow: inset 2px 2px 0 #DFDFDF, inset -2px -2px 0 #808080;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Pixelify Sans', 'Inter', sans-serif;
      font-weight: 700;
      font-size: 36px;
      color: #000000;
    }
    .retro-btn.focused::after {
      content: '';
      position: absolute;
      inset: 7px;
      border: 2px dotted #000000;
      pointer-events: none;
    }
    .retro-btn.pressed {
      border-top: 3px solid #000000;
      border-left: 3px solid #000000;
      border-right: 3px solid #FFFFFF;
      border-bottom: 3px solid #FFFFFF;
      box-shadow: inset 2px 2px 0 #808080;
      padding-top: 3px;
      padding-left: 3px;
    }

    /* ---------------------- INTERACTIVE A/B + CTA ---------------------- */
    .ab-card {
      padding: 28px 30px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .ab-option {
      position: relative;
      border-radius: 24px;
      padding: 20px 24px;
      background: rgba(8, 12, 24, 0.56);
      border: 1.5px solid rgba(255, 255, 255, 0.24);
      overflow: hidden;
    }
    .ab-fill {
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      border-radius: 22px;
      opacity: 0.42;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.34);
    }
    .ab-row {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .ab-left {
      display: flex;
      align-items: center;
      gap: 18px;
    }
    .ab-key {
      width: 58px;
      height: 58px;
      border-radius: 16px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 36px;
      color: #09060A;
      flex-shrink: 0;
    }
    .ab-label {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 40px;
      color: #FFFFFF;
    }
    .ab-pct {
      font-family: 'JetBrains Mono', monospace;
      font-size: 38px;
      font-weight: 500;
      color: #FFFFFF;
      font-variant-numeric: tabular-nums;
    }

    .cta-card {
      padding: 34px 32px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 18px;
    }
    .cta-headline {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 58px;
      line-height: 1.08;
      color: #FFFFFF;
    }
    .cta-pill-btn {
      display: inline-flex;
      align-items: center;
      gap: 14px;
      padding: 18px 34px;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent2) 100%);
      color: #09060A;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-weight: 800;
      font-size: 38px;
      box-shadow: 0 14px 32px rgba(0, 0, 0, 0.42), inset 0 2px 1px rgba(255,255,255,0.55);
    }
    .cta-sub {
      font-family: 'Inter', sans-serif;
      font-weight: 600;
      font-size: 36px;
      color: var(--text-secondary);
    }

    /* ---------------------- KINETIC SAFE-ZONE CAPTIONS ---------------------- */
    #caption-dock {
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 12px;
      min-height: 108px;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 40;
      pointer-events: none;
    }
    .caption-pill {
      max-width: 100%;
      padding: 18px 28px;
      border-radius: 26px;
      background: var(--caption-bg);
      border: 1.5px solid rgba(255, 255, 255, 0.26);
      backdrop-filter: blur(22px) saturate(160%);
      -webkit-backdrop-filter: blur(22px) saturate(160%);
      box-shadow: 0 18px 38px rgba(0, 0, 0, 0.46);
      text-align: center;
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
      font-weight: 800;
      font-size: 40px;
      line-height: 1.22;
      color: #FFFFFF;
    }
    .caption-pill.retro {
      border-radius: 0;
      background: #000080;
      border-top: 3px solid #FFFFFF;
      border-left: 3px solid #FFFFFF;
      border-right: 3px solid #000000;
      border-bottom: 3px solid #000000;
      box-shadow: 6px 6px 0 rgba(0, 0, 0, 0.42);
      backdrop-filter: none;
      -webkit-backdrop-filter: none;
      font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
      font-weight: 800;
      font-size: 40px;
      color: #FFFFFF;
    }
    .cap-word {
      display: inline-block;
      margin: 0 5px;
      color: #F8FAFC;
    }
    .cap-word.active {
      color: var(--caption-highlight);
      transform: scale(1.06);
    }

    /* ---------------------- CURSOR + RIPPLE LAYER ---------------------- */
    #cursor-layer {
      position: absolute;
      inset: 0;
      z-index: 50;
      pointer-events: none;
      overflow: hidden;
    }
    #svg-cursor {
      position: absolute;
      left: 0;
      top: 0;
      width: 68px;
      height: 68px;
      transform-origin: 6px 4px;
      filter: drop-shadow(0 10px 16px rgba(0, 0, 0, 0.48));
      display: none;
    }
    .click-ripple {
      position: absolute;
      border-radius: 50%;
      pointer-events: none;
      transform: translate(-50%, -50%);
      display: none;
    }

    /* ---------------------- CRT SCANLINES + WIPE ---------------------- */
    #crt-overlay {
      position: absolute;
      inset: 0;
      z-index: 60;
      pointer-events: none;
      display: none;
      background:
        repeating-linear-gradient(
          0deg,
          rgba(0, 0, 0, 0.12) 0px,
          rgba(0, 0, 0, 0.12) 2px,
          rgba(255, 255, 255, 0.02) 2px,
          rgba(255, 255, 255, 0.02) 6px
        ),
        radial-gradient(ellipse 85% 85% at 50% 50%, transparent 62%, rgba(0, 0, 0, 0.34) 100%);
    }
    #wipe-overlay {
      position: absolute;
      inset: 0;
      z-index: 70;
      pointer-events: none;
      display: none;
    }
  `;
  document.head.appendChild(style);
}

/* -------------------------------------------------------------------------- */
/*  Background Canvas Renderer (Liquid Glass Mesh & Retro-95 Desktop)         */
/* -------------------------------------------------------------------------- */
function renderBackground(ctx, t, dur, loop, theme, palette) {
  const W = STAGE.width;
  const H = STAGE.height;
  ctx.clearRect(0, 0, W, H);

  if (theme === 'retro-95') {
    // Classic teal desktop fill
    ctx.fillStyle = palette.desktopTeal || '#008080';
    ctx.fillRect(0, 0, W, H);

    // Subtle nostalgic ambient vignette (keeps center crisp #008080)
    const vig = ctx.createRadialGradient(W * 0.45, H * 0.46, 260, W * 0.5, H * 0.5, 1180);
    vig.addColorStop(0, 'rgba(255,255,255,0.04)');
    vig.addColorStop(1, 'rgba(0,40,40,0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    // Subtle decorative desktop icons in top-left ambient margin (above safe zone y < 230)
    const icons = [
      { label: 'My Desk', x: 74, y: 74, kind: 'pc' },
      { label: 'Archive', x: 214, y: 74, kind: 'folder' },
      { label: 'Audio', x: 354, y: 74, kind: 'disk' },
    ];
    for (const ic of icons) {
      ctx.save();
      ctx.translate(ic.x, ic.y);
      if (ic.kind === 'pc') {
        ctx.fillStyle = '#DFDFDF';
        ctx.fillRect(4, 0, 56, 42);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 0, 56, 42);
        ctx.fillStyle = '#000080';
        ctx.fillRect(10, 6, 44, 30);
        ctx.fillStyle = '#808080';
        ctx.fillRect(20, 42, 24, 8);
        ctx.fillStyle = '#C0C0C0';
        ctx.fillRect(10, 50, 44, 6);
        ctx.strokeRect(10, 50, 44, 6);
      } else if (ic.kind === 'folder') {
        ctx.fillStyle = '#FFE600';
        ctx.fillRect(4, 6, 24, 10);
        ctx.fillRect(4, 14, 56, 40);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(4, 14, 56, 40);
      } else {
        ctx.fillStyle = '#000080';
        ctx.fillRect(8, 4, 48, 48);
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(8, 4, 48, 48);
        ctx.fillStyle = '#DFDFDF';
        ctx.fillRect(18, 4, 28, 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(16, 28, 32, 20);
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 22px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ic.label, 32, 82);
      ctx.restore();
    }

    // Authentic Retro Bottom Taskbar (decorative chrome at y: 1844..1920)
    const tbY = 1844;
    const tbH = 76;
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(0, tbY, W, tbH);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, tbY, W, 3);
    ctx.fillStyle = '#DFDFDF';
    ctx.fillRect(0, tbY + 3, W, 2);

    // Start Button (original 4-tile geometric emblem — zero trademarks)
    const drawBevel = (x, y, w, h, sunken = false) => {
      ctx.fillStyle = '#C0C0C0';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = sunken ? '#808080' : '#FFFFFF';
      ctx.fillRect(x, y, w, 3);
      ctx.fillRect(x, y, 3, h);
      ctx.fillStyle = sunken ? '#FFFFFF' : '#000000';
      ctx.fillRect(x, y + h - 3, w, 3);
      ctx.fillRect(x + w - 3, y, 3, h);
    };
    drawBevel(14, tbY + 12, 166, 52, false);
    // 4-tile pixel mosaic badge
    ctx.fillStyle = '#E11D48'; ctx.fillRect(28, tbY + 24, 12, 12);
    ctx.fillStyle = '#16A34A'; ctx.fillRect(42, tbY + 24, 12, 12);
    ctx.fillStyle = '#2563EB'; ctx.fillRect(28, tbY + 38, 12, 12);
    ctx.fillStyle = '#EAB308'; ctx.fillRect(42, tbY + 38, 12, 12);
    ctx.fillStyle = '#000000';
    ctx.font = '700 30px "Pixelify Sans", "Inter", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Start', 66, tbY + 49);

    // Depressed Active Task Button
    drawBevel(196, tbY + 12, 412, 52, true);
    ctx.fillStyle = '#000080';
    ctx.fillRect(212, tbY + 26, 22, 22);
    ctx.fillStyle = '#000000';
    ctx.font = '700 25px "Inter", sans-serif';
    ctx.fillText('RETRO_95_ENGINE.EXE', 246, tbY + 47);

    // System Tray Clock Well
    drawBevel(W - 190, tbY + 12, 174, 52, true);
    ctx.fillStyle = '#000000';
    ctx.font = '500 25px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('09:50 AM', W - 103, tbY + 47);
    return;
  }

  // ---- LIQUID GLASS ANIMATED TWILIGHT MESH BLOBS ----
  ctx.fillStyle = palette.bgBase || '#060A18';
  ctx.fillRect(0, 0, W, H);

  // Subtle base vertical gradient
  const baseGrad = ctx.createLinearGradient(0, 0, W * 0.7, H);
  baseGrad.addColorStop(0, palette.bgBase || '#060A18');
  baseGrad.addColorStop(0.5, '#0B132B');
  baseGrad.addColorStop(1, palette.bgBase || '#050814');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, W, H);

  // Loop-friendly phase angle (exact 2*PI cycle over dur when loop=true)
  const omega = loop ? (Math.PI * 2) / Math.max(1, dur) : 0.65;
  const blobs = palette.blobs || PALETTES['twilight-glass'].blobs;

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const b of blobs) {
    const x = b.cx + Math.sin(t * omega * b.fx + b.phase) * b.ax;
    const y = b.cy + Math.cos(t * omega * b.fy + b.phase * 1.3) * b.ay;
    const r = Math.max(b.rx, b.ry);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexToRgba(b.color, b.alpha));
    g.addColorStop(0.45, hexToRgba(b.color, b.alpha * 0.42));
    g.addColorStop(1, hexToRgba(b.color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous diagonal refractive light ribbons passing behind glass panels
  const ribbonShift = Math.sin(t * omega + 0.5) * 140;
  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.translate(W * 0.48 + ribbonShift * (i === 0 ? 1 : -0.8), 640 + i * 480);
    ctx.rotate(-0.34 + i * 0.14);
    const rg = ctx.createLinearGradient(-560, 0, 560, 0);
    const c = i === 0 ? palette.accent : palette.accent2;
    rg.addColorStop(0, hexToRgba(c, 0));
    rg.addColorStop(0.5, hexToRgba(c, 0.24));
    rg.addColorStop(1, hexToRgba(c, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(-560, -75, 1120, 150);
    ctx.restore();
  }

  // Seeded floating soft bokeh orbs for optical depth
  const rand = mulberry32(4209);
  for (let i = 0; i < 16; i++) {
    const bx0 = rand() * W;
    const by0 = rand() * H;
    const br = 6 + rand() * 18;
    const sp = 1 + Math.floor(rand() * 2);
    const ph = rand() * Math.PI * 2;
    const bx = bx0 + Math.sin(t * omega * sp + ph) * 38;
    const by = by0 + Math.cos(t * omega * sp + ph * 0.7) * 44;
    const alpha = 0.08 + 0.10 * (0.5 + 0.5 * Math.sin(t * omega * 2 + ph));
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || '#FFFFFF').replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r},${g},${b},${clamp01(alpha).toFixed(3)})`;
}

/* -------------------------------------------------------------------------- */
/*  Palette CSS Variable Setter                                               */
/* -------------------------------------------------------------------------- */
function applyPaletteVars(stageEl, palette) {
  stageEl.style.setProperty('--glass-fill', palette.glassFill || 'rgba(255,255,255,0.14)');
  stageEl.style.setProperty('--glass-dark', palette.glassDark || 'rgba(8,12,28,0.80)');
  stageEl.style.setProperty('--glass-border', palette.border || 'rgba(255,255,255,0.30)');
  stageEl.style.setProperty('--glass-specular', palette.specular || 'rgba(255,255,255,0.88)');
  stageEl.style.setProperty('--accent', palette.accent || '#38BDF8');
  stageEl.style.setProperty('--accent2', palette.accent2 || '#A855F7');
  stageEl.style.setProperty('--text-secondary', palette.textSecondary || '#DBEAFE');
  stageEl.style.setProperty('--text-muted', palette.textMuted || '#94A3B8');
  stageEl.style.setProperty('--caption-bg', palette.captionBg || 'rgba(7,11,26,0.86)');
  stageEl.style.setProperty('--caption-highlight', palette.captionHighlight || '#38BDF8');
}

/* -------------------------------------------------------------------------- */
/*  Scene Builders + Deterministic Updaters                                   */
/* -------------------------------------------------------------------------- */
function buildDynamicPillHTML(pillCfg = {}) {
  const title = esc(pillCfg.title || 'LIVE SYNC');
  const badge = esc(pillCfg.badge || '60 FPS');
  return `
    <div class="dynamic-pill-wrap" data-essential="true">
      <div class="dynamic-pill" data-role="pill">
        <div class="pill-left">
          <span class="pill-dot" data-role="pill-dot"></span>
          <span class="pill-title" data-role="pill-title">${title}</span>
        </div>
        <div class="pill-right" data-role="pill-right">
          <div class="pill-eq" data-role="pill-eq">
            <span></span><span></span><span></span><span></span><span></span>
          </div>
          <span class="pill-badge">${badge}</span>
        </div>
      </div>
    </div>
  `;
}

function updateDynamicPill(layer, localT, pillCfg = {}) {
  const pill = layer.querySelector('[data-role="pill"]');
  if (!pill) return;
  const expandAt = Number(pillCfg.expandAt ?? 0.08);
  const compactW = Number(pillCfg.compactWidth ?? 250);
  const expandedW = Number(pillCfg.expandedWidth ?? 788);
  const p = springPreset(localT - expandAt, 'pillMorph');
  const w = lerp(compactW, expandedW, clamp01(p * 0.96 + 0.04 * p));
  pill.style.width = `${Math.round(Math.max(compactW, Math.min(SAFE.width - 12, w)))}px`;

  const right = layer.querySelector('[data-role="pill-right"]');
  if (right) {
    right.style.opacity = String(clamp01((p - 0.35) / 0.55));
  }

  const eqBars = layer.querySelectorAll('[data-role="pill-eq"] span');
  eqBars.forEach((bar, i) => {
    const h = 8 + 18 * (0.5 + 0.5 * Math.sin(localT * 10.5 + i * 1.15));
    bar.style.height = `${h.toFixed(1)}px`;
  });
}

/* --- Scene Type 1: Hook + Refractive Glass Notifications --- */
function createHookNotificationsScene(scene) {
  const el = document.createElement('div');
  el.className = 'scene-layer';
  el.dataset.sceneId = scene.id;

  const titleParts = (scene.headline || 'WHY MODERN UI FEELS ALIVE').split('*');
  const formattedHeadline = titleParts
    .map((part, idx) => (idx % 2 === 1 ? `<span class="accent-word">${esc(part)}</span>` : esc(part)))
    .join('');

  const notifs = scene.notifications || [];
  const notifHTML = notifs.map((n, i) => `
    <div class="glass-card notif-card" data-essential="true" data-notif-idx="${i}">
      <div class="glass-sheen" data-sheen="${i}"></div>
      <div class="notif-icon" style="background: ${esc(n.iconBg || 'linear-gradient(135deg,#38BDF8,#6366F1)')};">
        ${getIcon(n.icon || 'spark')}
      </div>
      <div class="notif-content">
        <div class="notif-meta">
          <div class="notif-app"><span class="notif-pip"></span>${esc(n.app || 'SYSTEM')}</div>
          <div class="notif-time">${esc(n.time || 'now')}</div>
        </div>
        <div class="notif-head">${esc(n.title || '')}</div>
        <div class="notif-body">${esc(n.body || '')}</div>
      </div>
    </div>
  `).join('');

  el.innerHTML = `
    ${buildDynamicPillHTML(scene.pill)}
    <div class="scene-flow">
      <div class="hook-block" data-essential="true" data-role="hook-block">
        ${scene.kicker ? `<div class="hook-kicker">${esc(scene.kicker)}</div>` : ''}
        <div class="hook-title">${formattedHeadline}</div>
      </div>
      <div class="notif-stack">
        ${notifHTML}
        <div class="notif-ghost" data-role="notif-ghost"></div>
      </div>
    </div>
  `;

  return {
    el,
    update(localT) {
      updateDynamicPill(el, localT, scene.pill);

      const hook = el.querySelector('[data-role="hook-block"]');
      if (hook) {
        const hp = springPreset(localT - 0.04, 'snappy');
        const yOff = (1 - hp) * 42;
        hook.style.opacity = String(clamp01(localT / 0.16));
        hook.style.transform = `translate3d(0, ${yOff.toFixed(2)}px, 0) scale(${lerp(0.95, 1, clamp01(hp)).toFixed(4)})`;
      }

      const cards = el.querySelectorAll('[data-notif-idx]');
      cards.forEach((card, i) => {
        const cfg = notifs[i] || {};
        const onset = Number(cfg.at ?? (0.42 + i * 0.45));
        const sp = springPreset(localT - onset, 'glassPop');
        const vis = clamp01((localT - onset) / 0.14);
        const yOff = (1 - sp) * -72;
        const sc = lerp(0.88, 1.0, sp);
        card.style.opacity = String(vis);
        card.style.transform = `translate3d(0, ${yOff.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;

        const sheen = card.querySelector('[data-sheen]');
        if (sheen) {
          const sx = lerp(-60, 145, ((localT * 0.34 + i * 0.28) % 1.35) / 1.35);
          sheen.style.left = `${sx.toFixed(1)}%`;
        }
      });

      const ghost = el.querySelector('[data-role="notif-ghost"]');
      if (ghost) {
        const gp = springPreset(localT - 1.05, 'cardFloat');
        ghost.style.opacity = String(clamp01(gp) * 0.85);
        ghost.style.transform = `translate3d(0, ${((1 - gp) * -18).toFixed(1)}px, 0)`;
      }
    },
  };
}

/* --- Scene Type 2: Bento Widgets + Waveform + Toggle + Chat --- */
function createBentoWidgetsScene(scene) {
  const el = document.createElement('div');
  el.className = 'scene-layer';
  el.dataset.sceneId = scene.id;

  const stat = scene.stat || { label: 'RETENTION LIFT', prefix: '+', target: 340, suffix: '%', trend: '+42%' };
  const wave = scene.waveform || { label: 'LIVE AUDIO', bars: 20 };
  const toggle = scene.toggle || { title: 'LIQUID PHYSICS', offText: 'SPRING: STANDBY', onText: 'SPRING: ACTIVE', switchAt: 1.55 };
  const chat = scene.chat || {
    label: 'LIVE THREAD',
    incoming: 'Wait — what about retro?',
    outgoing: 'Watch this instant switch...',
    typingAt: 1.65,
    replyAt: 2.35,
  };

  const numBars = Math.max(12, Math.min(24, Number(wave.bars || 20)));
  const barsHTML = Array.from({ length: numBars }, (_, i) => `<div class="wave-bar" data-wbar="${i}"></div>`).join('');

  el.innerHTML = `
    ${buildDynamicPillHTML(scene.pill)}
    <div class="scene-flow" style="top:100px; gap:18px;">
      <div class="section-head" data-essential="true" data-role="sec-head">${esc(scene.headline || 'BENTO SPRING WIDGETS')}</div>
      <div class="bento-wrap">
      <div class="bento-row-2">
        <div class="glass-card bento-stat-card" data-essential="true" data-bento="0">
          <div class="glass-sheen" data-sheen="0"></div>
          <div class="bento-card-top">
            <span class="bento-label">${esc(stat.label)}</span>
            <span class="trend-chip">${esc(stat.trend || '+42%')}</span>
          </div>
          <div class="stat-value" data-role="stat-num">${esc(stat.prefix || '')}0${esc(stat.suffix || '')}</div>
          <svg class="sparkline-svg" viewBox="0 0 340 92">
            <defs>
              <linearGradient id="sparkGrad-${esc(scene.id)}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2DD4BF" stop-opacity="0.52"/>
                <stop offset="100%" stop-color="#2DD4BF" stop-opacity="0.0"/>
              </linearGradient>
            </defs>
            <path data-role="spark-area" d="M6 76 C56 72, 74 52, 118 56 C164 60, 190 28, 240 32 C282 35, 304 14, 332 10 L332 90 L6 90 Z" fill="url(#sparkGrad-${esc(scene.id)})" opacity="0"/>
            <path data-role="spark-line" d="M6 76 C56 72, 74 52, 118 56 C164 60, 190 28, 240 32 C282 35, 304 14, 332 10" fill="none" stroke="#2DD4BF" stroke-width="5" stroke-linecap="round" stroke-dasharray="420" stroke-dashoffset="420"/>
            <circle data-role="spark-dot" cx="332" cy="10" r="8" fill="#FFFFFF" stroke="#2DD4BF" stroke-width="4" opacity="0"/>
          </svg>
        </div>

        <div class="glass-card bento-wave-card" data-essential="true" data-bento="1">
          <div class="glass-sheen" data-sheen="1"></div>
          <div class="bento-card-top">
            <span class="bento-label">${esc(wave.label)}</span>
            <span class="pill-dot"></span>
          </div>
          <div class="wave-bars">${barsHTML}</div>
          <div class="wave-footer">
            <span>48 kHz</span>
            <span data-role="wave-clock">00:00.0</span>
          </div>
        </div>
      </div>

      <div class="glass-card bento-toggle-card" data-essential="true" data-bento="2" data-role="toggle-card">
        <div class="glass-sheen" data-sheen="2"></div>
        <div class="toggle-left">
          <div class="notif-icon" style="background: linear-gradient(135deg,#10B981,#06B6D4);">${getIcon('sliders')}</div>
          <div>
            <div class="toggle-title">${esc(toggle.title)}</div>
            <div class="toggle-sub" data-role="toggle-sub">${esc(toggle.offText)}</div>
          </div>
        </div>
        <div class="toggle-track" data-role="toggle-track">
          <div class="toggle-knob" data-role="toggle-knob"></div>
        </div>
      </div>

      <div class="glass-card bento-chat-card" data-essential="true" data-bento="3">
        <div class="glass-sheen" data-sheen="3"></div>
        <div class="bento-card-top">
          <span class="bento-label">${esc(chat.label)}</span>
          <span class="bento-label" style="color: var(--accent);">SYNCED</span>
        </div>
        <div class="chat-bubbles">
          <div class="bubble bubble-in" data-role="chat-in">${esc(chat.incoming)}</div>
          <div class="typing-pill" data-role="chat-typing" style="display:none;">
            <span class="typing-dot" data-tdot="0"></span>
            <span class="typing-dot" data-tdot="1"></span>
            <span class="typing-dot" data-tdot="2"></span>
          </div>
          <div class="bubble bubble-out" data-role="chat-out" style="display:none;">${esc(chat.outgoing)}</div>
        </div>
      </div>
    </div>
    </div>
  `;

  const rand = mulberry32(9911);
  const barPhases = Array.from({ length: numBars }, () => ({
    f1: 4.5 + rand() * 5.0,
    f2: 8.0 + rand() * 6.5,
    p1: rand() * Math.PI * 2,
    p2: rand() * Math.PI * 2,
    bias: 0.45 + 0.55 * Math.sin((rand() * 0.5 + 0.25) * Math.PI),
  }));

  return {
    el,
    update(localT, globalT) {
      updateDynamicPill(el, localT, scene.pill);

      const head = el.querySelector('[data-role="sec-head"]');
      if (head) {
        const sp = springPreset(localT - 0.03, 'snappy');
        head.style.opacity = String(clamp01(localT / 0.14));
        head.style.transform = `translate3d(0, ${((1 - sp) * 28).toFixed(1)}px, 0)`;
      }

      // Stagger bento cards in
      el.querySelectorAll('[data-bento]').forEach((card, i) => {
        const onset = 0.08 + i * 0.12;
        const sp = springPreset(localT - onset, 'glassPop');
        card.style.opacity = String(clamp01((localT - onset) / 0.14));
        card.style.transform = `translate3d(0, ${((1 - sp) * 46).toFixed(1)}px, 0) scale(${lerp(0.92, 1, sp).toFixed(4)})`;

        const sheen = card.querySelector('[data-sheen]');
        if (sheen) {
          const sx = lerp(-65, 145, ((localT * 0.30 + i * 0.22) % 1.4) / 1.4);
          sheen.style.left = `${sx.toFixed(1)}%`;
        }
      });

      // Stat counter + sparkline draw-in
      const countP = easeOutCubic(invLerp(0.20, 1.35, localT));
      const statVal = Math.round(Number(stat.target || 340) * countP);
      const statEl = el.querySelector('[data-role="stat-num"]');
      if (statEl) statEl.textContent = `${stat.prefix || ''}${statVal}${stat.suffix || ''}`;

      const sparkLine = el.querySelector('[data-role="spark-line"]');
      const sparkArea = el.querySelector('[data-role="spark-area"]');
      const sparkDot = el.querySelector('[data-role="spark-dot"]');
      if (sparkLine) sparkLine.setAttribute('stroke-dashoffset', String((420 * (1 - countP)).toFixed(1)));
      if (sparkArea) sparkArea.setAttribute('opacity', String((countP * 0.92).toFixed(3)));
      if (sparkDot) sparkDot.setAttribute('opacity', String(clamp01((countP - 0.82) / 0.18).toFixed(3)));

      // Live audio waveform bars
      const bars = el.querySelectorAll('[data-wbar]');
      bars.forEach((bar, i) => {
        const bp = barPhases[i];
        const env = 0.55 + 0.45 * Math.sin((i / (numBars - 1)) * Math.PI);
        const waveVal = 0.5 + 0.32 * Math.sin(globalT * bp.f1 + bp.p1) + 0.18 * Math.cos(globalT * bp.f2 + bp.p2);
        const h = 18 + 120 * env * clamp01(waveVal);
        bar.style.height = `${h.toFixed(1)}px`;
      });
      const clk = el.querySelector('[data-role="wave-clock"]');
      if (clk) clk.textContent = `00:${globalT.toFixed(1).padStart(4, '0')}`;

      // Spring-physics toggle switch
      const switchAt = Number(toggle.switchAt ?? 1.55);
      const togP = localT >= switchAt ? springPreset(localT - switchAt, 'toggleSnap') : 0;
      const togClamp = clamp01(togP);
      const track = el.querySelector('[data-role="toggle-track"]');
      const knob = el.querySelector('[data-role="toggle-knob"]');
      const sub = el.querySelector('[data-role="toggle-sub"]');
      const card = el.querySelector('[data-role="toggle-card"]');
      if (track && knob) {
        const r = Math.round(lerp(30, 16, togClamp));
        const g = Math.round(lerp(41, 185, togClamp));
        const b = Math.round(lerp(59, 129, togClamp));
        track.style.background = `rgba(${r},${g},${b},0.92)`;
        track.style.boxShadow = togClamp > 0.2
          ? `0 0 ${Math.round(32 * togClamp)}px rgba(52, 211, 153, ${(0.58 * togClamp).toFixed(2)}), inset 0 3px 10px rgba(0,0,0,0.28)`
          : `inset 0 4px 12px rgba(0,0,0,0.48)`;

        // Overshoot travel + dynamic squish/stretch in mid-flight
        const travel = 80 * togP;
        const dt = localT - switchAt;
        const speedSquish = dt > 0 && dt < 0.22 ? Math.sin((dt / 0.22) * Math.PI) * 0.20 : 0;
        const sx = 1 + speedSquish;
        const sy = 1 - speedSquish * 0.45;
        knob.style.transform = `translate3d(${travel.toFixed(2)}px, 0, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
      }
      if (sub) {
        sub.textContent = localT >= switchAt + 0.04 ? toggle.onText : toggle.offText;
        sub.style.color = localT >= switchAt + 0.04 ? '#6EE7B7' : 'var(--text-secondary)';
      }
      if (card) {
        card.style.borderColor = localT >= switchAt ? 'rgba(110, 231, 183, 0.58)' : 'var(--glass-border)';
      }

      // Chat conversation expansion
      const chatIn = el.querySelector('[data-role="chat-in"]');
      const typing = el.querySelector('[data-role="chat-typing"]');
      const chatOut = el.querySelector('[data-role="chat-out"]');
      const typingAt = Number(chat.typingAt ?? 1.65);
      const replyAt = Number(chat.replyAt ?? 2.35);

      if (chatIn) {
        const ip = springPreset(localT - 0.55, 'glassPop');
        chatIn.style.opacity = String(clamp01((localT - 0.55) / 0.14));
        chatIn.style.transform = `translate3d(${((1 - ip) * -36).toFixed(1)}px, 0, 0) scale(${lerp(0.92, 1, ip).toFixed(3)})`;
      }
      if (typing && chatOut) {
        if (localT >= typingAt && localT < replyAt) {
          typing.style.display = 'inline-flex';
          chatOut.style.display = 'none';
          const tp = springPreset(localT - typingAt, 'glassPop');
          typing.style.opacity = String(clamp01(tp));
          typing.querySelectorAll('[data-tdot]').forEach((d, idx) => {
            const bounce = Math.sin(localT * 10 - idx * 0.95);
            d.style.transform = `translateY(${(-Math.max(0, bounce) * 8).toFixed(1)}px)`;
            d.style.opacity = String((0.45 + 0.55 * (0.5 + 0.5 * bounce)).toFixed(2));
          });
        } else if (localT >= replyAt) {
          typing.style.display = 'none';
          chatOut.style.display = 'block';
          const rp = springPreset(localT - replyAt, 'glassPop');
          chatOut.style.opacity = String(clamp01((localT - replyAt) / 0.12));
          chatOut.style.transform = `translate3d(${((1 - rp) * 36).toFixed(1)}px, 0, 0) scale(${lerp(0.88, 1, rp).toFixed(3)})`;
        } else {
          typing.style.display = 'none';
          chatOut.style.display = 'none';
        }
      }
    },
  };
}

/* --- Scene Type 3: Retro-95 Cascading Dialogs + Progress + Pixel OK --- */
function createRetro95CascadeScene(scene) {
  const el = document.createElement('div');
  el.className = 'scene-layer';
  el.dataset.sceneId = scene.id;

  const cascade = scene.cascade || [
    { title: 'SYSTEM_CORE.EXE', icon: 'retroMonitor', msg: 'Mounting classic desktop...', x: 10, y: 148, w: 620, at: 0.14 },
    { title: 'ALERT_BOX.DLL', icon: 'retroWarn', msg: 'High-contrast bevels loaded!', x: 56, y: 244, w: 630, at: 0.38 },
    { title: 'AUDIO_SYNTH.SYS', icon: 'retroDisk', msg: 'FM startup chord synced.', x: 102, y: 340, w: 640, at: 0.62 },
  ];
  const hero = scene.heroDialog || {
    title: 'RETRO_95_ENGINE.EXE',
    icon: 'retroInfo',
    heading: 'NOSTALGIA ENGINE READY',
    body: 'Zero bloat. Crisp bevels. Instant clarity.',
    x: 118,
    y: 446,
    w: 696,
    at: 0.90,
    progressStart: 1.02,
    progressEnd: 2.05,
    okLabel: 'OK',
    cancelLabel: 'Cancel',
    clickAt: 2.25,
  };

  const cascadeHTML = cascade.map((d, i) => `
    <div class="retro-dialog" data-essential="true" data-rcasc="${i}" style="left:${d.x}px; top:${d.y}px; width:${d.w}px; z-index:${12 + i}; display:none;">
      <div class="retro-titlebar inactive" data-rtbar="${i}">
        <div class="retro-titlebar-left">
          <div class="retro-titlebar-ico">${getIcon(d.icon || 'retroMonitor')}</div>
          <div class="retro-titlebar-text">${esc(d.title)}</div>
        </div>
        <div class="retro-win-btns">
          <div class="retro-win-btn">_</div>
          <div class="retro-win-btn">×</div>
        </div>
      </div>
      <div class="retro-body" style="padding:18px 22px;">
        <div class="retro-msg-row" style="margin-bottom:0; align-items:center;">
          <div class="retro-big-icon" style="width:52px;height:52px;">${getIcon(d.icon || 'retroInfo')}</div>
          <div class="retro-msg-text" style="font-size:36px;">${esc(d.msg)}</div>
        </div>
      </div>
    </div>
  `).join('');

  const totalBlocks = 21;
  const blocksHTML = Array.from({ length: totalBlocks }, (_, i) => `<div class="retro-prog-block" data-pblk="${i}" style="visibility:hidden;"></div>`).join('');

  el.innerHTML = `
    <div class="retro-header" data-essential="true" data-role="retro-head">
      <div class="retro-header-title">${esc(scene.headline || 'RETRO 95 MODE')}</div>
      <div class="retro-header-badge">${esc(scene.badge || 'BUILD 95')}</div>
    </div>
    ${cascadeHTML}
    <div class="retro-dialog" data-essential="true" data-role="retro-hero" style="left:${hero.x}px; top:${hero.y}px; width:${hero.w}px; z-index:24; display:none;">
      <div class="retro-titlebar">
        <div class="retro-titlebar-left">
          <div class="retro-titlebar-ico">${getIcon(hero.icon || 'retroInfo')}</div>
          <div class="retro-titlebar-text">${esc(hero.title)}</div>
        </div>
        <div class="retro-win-btns">
          <div class="retro-win-btn">_</div>
          <div class="retro-win-btn">□</div>
          <div class="retro-win-btn">×</div>
        </div>
      </div>
      <div class="retro-body">
        <div class="retro-msg-row">
          <div class="retro-big-icon">${getIcon(hero.icon || 'retroInfo')}</div>
          <div>
            <div class="retro-msg-title">${esc(hero.heading)}</div>
            <div class="retro-msg-text">${esc(hero.body)}</div>
          </div>
        </div>
        <div class="retro-prog-head">
          <span data-role="retro-prog-label">Loading assets...</span>
          <span data-role="retro-prog-pct">0%</span>
        </div>
        <div class="retro-prog-well">${blocksHTML}</div>
        <div class="retro-btn-row">
          <div class="retro-btn focused" data-role="retro-ok">${esc(hero.okLabel || 'OK')}</div>
          <div class="retro-btn">${esc(hero.cancelLabel || 'Cancel')}</div>
        </div>
      </div>
    </div>
  `;

  return {
    el,
    update(localT) {
      // Stepped crisp retro timing (no mushy easing on classic 95 pops)
      const head = el.querySelector('[data-role="retro-head"]');
      if (head) {
        const sp = springPreset(localT, 'retroPop');
        head.style.opacity = String(clamp01(localT / 0.08));
        head.style.transform = `translate3d(0, ${((1 - clamp01(sp)) * -20).toFixed(0)}px, 0)`;
      }

      const heroAt = Number(hero.at ?? 0.90);
      cascade.forEach((d, i) => {
        const win = el.querySelector(`[data-rcasc="${i}"]`);
        const tbar = el.querySelector(`[data-rtbar="${i}"]`);
        if (!win) return;
        const onset = Number(d.at ?? (0.14 + i * 0.24));
        if (localT >= onset) {
          win.style.display = 'block';
          const nextOnset = i + 1 < cascade.length ? Number(cascade[i + 1].at ?? (onset + 0.24)) : heroAt;
          if (tbar) {
            tbar.classList.toggle('inactive', localT >= nextOnset);
          }
        } else {
          win.style.display = 'none';
        }
      });

      const heroEl = el.querySelector('[data-role="retro-hero"]');
      if (heroEl) {
        if (localT >= heroAt) {
          heroEl.style.display = 'block';
          const p0 = Number(hero.progressStart ?? (heroAt + 0.12));
          const p1 = Number(hero.progressEnd ?? (heroAt + 1.15));
          const rawProg = invLerp(p0, p1, steppedTime(localT, 15));
          const filled = Math.round(rawProg * totalBlocks);
          const pct = Math.round((filled / totalBlocks) * 100);

          heroEl.querySelectorAll('[data-pblk]').forEach((blk, idx) => {
            blk.style.visibility = idx < filled ? 'visible' : 'hidden';
          });
          const pctEl = heroEl.querySelector('[data-role="retro-prog-pct"]');
          const lblEl = heroEl.querySelector('[data-role="retro-prog-label"]');
          if (pctEl) pctEl.textContent = `${pct}%`;
          if (lblEl) lblEl.textContent = pct >= 100 ? 'Ready! Click OK' : 'Loading assets...';

          const okBtn = heroEl.querySelector('[data-role="retro-ok"]');
          const clickAt = Number(hero.clickAt ?? 2.25);
          if (okBtn) {
            const pressed = localT >= clickAt && localT <= clickAt + 0.22;
            okBtn.classList.toggle('pressed', pressed);
          }
        } else {
          heroEl.style.display = 'none';
        }
      }
    },
  };
}

/* --- Scene Type 4: Interactive A/B Poll + Final CTA Payoff --- */
function createInteractiveCTAScene(scene) {
  const el = document.createElement('div');
  el.className = 'scene-layer';
  el.dataset.sceneId = scene.id;

  const poll = scene.poll || {
    question: 'WHICH UI WINS?',
    optionA: { key: 'A', label: 'LIQUID GLASS', pct: 62, color: '#FBBF24' },
    optionB: { key: 'B', label: 'RETRO 95', pct: 38, color: '#2DD4BF' },
  };
  const cta = scene.cta || {
    headline: 'COMMENT A OR B',
    button: 'SAVE FOR YOUR NEXT EDIT',
    sub: 'Both engines included offline',
  };

  el.innerHTML = `
    ${buildDynamicPillHTML(scene.pill)}
    <div class="scene-flow" style="top:106px; gap:26px;">
      <div class="hook-block" data-essential="true" data-role="cta-head">
        <div class="hook-title" style="font-size:84px;">${esc(poll.question)}</div>
      </div>
      <div style="display:flex; flex-direction:column; gap:26px;">
      <div class="glass-card ab-card" data-essential="true" data-role="ab-card">
        <div class="glass-sheen" data-sheen="0"></div>
        <div class="ab-option">
          <div class="ab-fill" data-role="fill-a" style="background:${esc(poll.optionA.color)}; width:0%;"></div>
          <div class="ab-row">
            <div class="ab-left">
              <div class="ab-key" style="background:${esc(poll.optionA.color)};">${esc(poll.optionA.key)}</div>
              <div class="ab-label">${esc(poll.optionA.label)}</div>
            </div>
            <div class="ab-pct" data-role="pct-a">0%</div>
          </div>
        </div>
        <div class="ab-option">
          <div class="ab-fill" data-role="fill-b" style="background:${esc(poll.optionB.color)}; width:0%;"></div>
          <div class="ab-row">
            <div class="ab-left">
              <div class="ab-key" style="background:${esc(poll.optionB.color)};">${esc(poll.optionB.key)}</div>
              <div class="ab-label">${esc(poll.optionB.label)}</div>
            </div>
            <div class="ab-pct" data-role="pct-b">0%</div>
          </div>
        </div>
      </div>

      <div class="glass-card cta-card" data-essential="true" data-role="cta-card">
        <div class="glass-sheen" data-sheen="1"></div>
        <div class="cta-headline">${esc(cta.headline)}</div>
        <div class="cta-pill-btn" data-role="cta-btn">
          <span style="width:34px;height:34px;display:inline-flex;">${getIcon('spark')}</span>
          <span>${esc(cta.button)}</span>
        </div>
        <div class="cta-sub">${esc(cta.sub)}</div>
      </div>
    </div>
    </div>
  `;

  return {
    el,
    update(localT) {
      updateDynamicPill(el, localT, scene.pill);

      const head = el.querySelector('[data-role="cta-head"]');
      if (head) {
        const sp = springPreset(localT - 0.02, 'snappy');
        head.style.opacity = String(clamp01(localT / 0.14));
        head.style.transform = `translate3d(0, ${((1 - sp) * 30).toFixed(1)}px, 0)`;
      }

      const abCard = el.querySelector('[data-role="ab-card"]');
      if (abCard) {
        const sp = springPreset(localT - 0.12, 'glassPop');
        abCard.style.opacity = String(clamp01((localT - 0.12) / 0.14));
        abCard.style.transform = `translate3d(0, ${((1 - sp) * 44).toFixed(1)}px, 0) scale(${lerp(0.92, 1, sp).toFixed(4)})`;
      }

      const barP = easeOutCubic(invLerp(0.28, 1.15, localT));
      const pA = Math.round(Number(poll.optionA.pct || 62) * barP);
      const pB = Math.round(Number(poll.optionB.pct || 38) * barP);
      const fA = el.querySelector('[data-role="fill-a"]');
      const fB = el.querySelector('[data-role="fill-b"]');
      const tA = el.querySelector('[data-role="pct-a"]');
      const tB = el.querySelector('[data-role="pct-b"]');
      if (fA) fA.style.width = `${pA}%`;
      if (fB) fB.style.width = `${pB}%`;
      if (tA) tA.textContent = `${pA}%`;
      if (tB) tB.textContent = `${pB}%`;

      const ctaCard = el.querySelector('[data-role="cta-card"]');
      if (ctaCard) {
        const sp = springPreset(localT - 0.30, 'glassPop');
        ctaCard.style.opacity = String(clamp01((localT - 0.30) / 0.16));
        ctaCard.style.transform = `translate3d(0, ${((1 - sp) * 48).toFixed(1)}px, 0) scale(${lerp(0.92, 1, sp).toFixed(4)})`;
      }

      const ctaBtn = el.querySelector('[data-role="cta-btn"]');
      if (ctaBtn) {
        const pulse = 1 + 0.028 * Math.sin(localT * 5.2);
        ctaBtn.style.transform = `scale(${pulse.toFixed(4)})`;
      }

      el.querySelectorAll('[data-sheen]').forEach((sh, i) => {
        const sx = lerp(-65, 145, ((localT * 0.42 + i * 0.35) % 1.3) / 1.3);
        sh.style.left = `${sx.toFixed(1)}%`;
      });
    },
  };
}

/* -------------------------------------------------------------------------- */
/*  Smooth SVG Cursor + Retro Pixel Cursor + Click Ripple System              */
/* -------------------------------------------------------------------------- */
const MODERN_CURSOR_SVG = `
  <svg viewBox="0 0 64 64" fill="none">
    <path d="M10 6L10 50L22.5 38.5L31.5 56L39.5 52L30.5 34.5L47 34.5L10 6Z" fill="#FFFFFF" stroke="#0B1120" stroke-width="4" stroke-linejoin="round"/>
  </svg>
`;

const RETRO_CURSOR_SVG = `
  <svg viewBox="0 0 64 64" shape-rendering="crispEdges" fill="none">
    <path d="M10 6V48H16V42H22V48H28V54H36V44H30V36H44V30H38V24H32V18H26V12H20V6H10Z" fill="#000000"/>
    <path d="M14 12V40H18V36H24V44H28V48H32V42H26V32H38V28H32V22H26V16H20V12H14Z" fill="#FFFFFF"/>
  </svg>
`;

function updateCursor(cursorEl, ripple1, ripple2, scene, localT) {
  const cfg = scene.cursor;
  if (!cfg || !Array.isArray(cfg.waypoints) || cfg.waypoints.length < 2) {
    cursorEl.style.display = 'none';
    ripple1.style.display = 'none';
    ripple2.style.display = 'none';
    return;
  }

  const pts = cfg.waypoints;
  const startT = pts[0].t;
  const endT = pts[pts.length - 1].t;
  if (localT < startT || localT > endT + 0.45) {
    cursorEl.style.display = 'none';
    ripple1.style.display = 'none';
    ripple2.style.display = 'none';
    return;
  }

  const isRetro = scene.theme === 'retro-95';
  const mode = isRetro ? 'retro' : 'modern';
  if (cursorEl.dataset.mode !== mode) {
    cursorEl.innerHTML = isRetro ? RETRO_CURSOR_SVG : MODERN_CURSOR_SVG;
    cursorEl.dataset.mode = mode;
  }

  // Evaluate deterministic waypoint interpolation (stepped 18fps for authentic retro feel)
  const evalT = isRetro ? steppedTime(localT, 18) : localT;
  let x = pts[pts.length - 1].x;
  let y = pts[pts.length - 1].y;
  let vx = 0;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (evalT >= a.t && evalT <= b.t) {
      const f = easeInOutCubic(invLerp(a.t, b.t, evalT));
      x = lerp(a.x, b.x, f);
      y = lerp(a.y, b.y, f);
      vx = b.x - a.x;
      break;
    }
  }

  // Click press scale & dual expanding ripples
  let clickScale = 1.0;
  let activeRipple = null;
  const clicks = cfg.clicks || [];
  for (const c of clicks) {
    const ct = typeof c === 'number' ? c : c.t;
    const dt = localT - ct;
    if (dt >= 0 && dt < 0.22) {
      clickScale = 1 - 0.16 * Math.sin((dt / 0.22) * Math.PI);
    }
    if (dt >= 0 && dt < 0.62) {
      activeRipple = { dt, x: c.x ?? x, y: c.y ?? y };
    }
  }

  // Retro blink cadence on idle pointer
  const blinkAlpha = isRetro && localT > endT - 0.1 ? (Math.floor(localT * 6) % 2 === 0 ? 1 : 0.72) : 1;
  const fadeIn = clamp01((localT - startT) / 0.14);
  const fadeOut = localT > endT ? 1 - clamp01((localT - endT) / 0.35) : 1;
  const tilt = isRetro ? 0 : Math.max(-8, Math.min(8, vx * 0.015));

  cursorEl.style.display = 'block';
  cursorEl.style.opacity = String((fadeIn * fadeOut * blinkAlpha).toFixed(3));
  // Coordinates are relative to #safe-stage (0..825, 0..1250)
  cursorEl.style.transform = `translate3d(${(x - 10).toFixed(1)}px, ${(y - 6).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg) scale(${clickScale.toFixed(3)})`;

  if (activeRipple) {
    const u = activeRipple.dt / 0.62;
    const r1 = lerp(18, 128, easeOutCubic(u));
    const r2 = lerp(10, 86, easeOutCubic(clamp01((activeRipple.dt - 0.06) / 0.50)));
    const a1 = (1 - u) * 0.85;
    const a2 = (1 - clamp01((activeRipple.dt - 0.06) / 0.50)) * 0.65;
    const strokeColor = isRetro ? '#FFE600' : '#38BDF8';

    ripple1.style.display = 'block';
    ripple1.style.left = `${activeRipple.x.toFixed(1)}px`;
    ripple1.style.top = `${activeRipple.y.toFixed(1)}px`;
    ripple1.style.width = `${r1.toFixed(1)}px`;
    ripple1.style.height = `${r1.toFixed(1)}px`;
    ripple1.style.border = `${isRetro ? 4 : 4}px solid ${strokeColor}`;
    ripple1.style.borderRadius = isRetro ? '0px' : '50%';
    ripple1.style.opacity = String(a1.toFixed(3));

    ripple2.style.display = activeRipple.dt > 0.06 ? 'block' : 'none';
    ripple2.style.left = `${activeRipple.x.toFixed(1)}px`;
    ripple2.style.top = `${activeRipple.y.toFixed(1)}px`;
    ripple2.style.width = `${r2.toFixed(1)}px`;
    ripple2.style.height = `${r2.toFixed(1)}px`;
    ripple2.style.border = `3px solid #FFFFFF`;
    ripple2.style.borderRadius = isRetro ? '0px' : '50%';
    ripple2.style.opacity = String(a2.toFixed(3));
  } else {
    ripple1.style.display = 'none';
    ripple2.style.display = 'none';
  }
}

/* -------------------------------------------------------------------------- */
/*  Kinetic Safe-Zone Captions (words.json OR storyboard captions[])          */
/* -------------------------------------------------------------------------- */
function normalizeWords(rawWords) {
  if (!rawWords) return [];
  const arr = Array.isArray(rawWords) ? rawWords : (rawWords.words || []);
  return arr
    .filter((w) => w && (w.word || w.w) && Number.isFinite(Number(w.start ?? w.t)))
    .map((w) => ({
      word: String(w.word ?? w.w).trim(),
      start: Number(w.start ?? w.t),
      end: Number(w.end ?? (Number(w.start ?? w.t) + 0.35)),
    }));
}

function groupWordLines(words, maxChars = 28) {
  const lines = [];
  let cur = [];
  let len = 0;
  for (const w of words) {
    const gap = cur.length > 0 ? w.start - cur[cur.length - 1].end : 0;
    if (cur.length > 0 && (len + w.word.length + 1 > maxChars || gap > 0.55 || cur.length >= 5)) {
      lines.push({ start: cur[0].start, end: cur[cur.length - 1].end, words: cur });
      cur = [];
      len = 0;
    }
    cur.push(w);
    len += w.word.length + 1;
  }
  if (cur.length > 0) {
    lines.push({ start: cur[0].start, end: cur[cur.length - 1].end, words: cur });
  }
  return lines;
}

function renderCaptions(dockEl, t, theme, wordLines, fallbackCaptions) {
  let activeLine = null;
  if (wordLines.length > 0) {
    activeLine = wordLines.find((l) => t >= l.start - 0.04 && t <= l.end + 0.14);
  }
  if (!activeLine && Array.isArray(fallbackCaptions)) {
    const cap = fallbackCaptions.find((c) => t >= c.from && t <= c.to);
    if (cap) {
      const tokens = String(cap.text || '').split(/\s+/).filter(Boolean);
      const span = Math.max(0.1, cap.to - cap.from);
      const step = span / Math.max(1, tokens.length);
      activeLine = {
        start: cap.from,
        end: cap.to,
        words: tokens.map((word, idx) => ({
          word,
          start: cap.from + idx * step,
          end: cap.from + (idx + 1) * step,
        })),
      };
    }
  }

  if (!activeLine) {
    dockEl.innerHTML = '';
    return;
  }

  const sp = springPreset(t - activeLine.start, 'snappy');
  const cls = theme === 'retro-95' ? 'caption-pill retro' : 'caption-pill';
  const htmlWords = activeLine.words
    .map((w) => {
      const isActive = t >= w.start && t <= w.end + 0.06;
      return `<span class="cap-word${isActive ? ' active' : ''}">${esc(w.word)}</span>`;
    })
    .join('');

  dockEl.innerHTML = `
    <div class="${cls}" data-essential="true" style="transform: translate3d(0, ${((1 - clamp01(sp)) * 18).toFixed(1)}px, 0) scale(${lerp(0.95, 1, clamp01(sp)).toFixed(3)});">
      ${htmlWords}
    </div>
  `;
}

/* -------------------------------------------------------------------------- */
/*  Transition Wipe Overlay (CRT Scanline Wipe / Smooth Fade)                 */
/* -------------------------------------------------------------------------- */
function renderTransition(wipeEl, scene, localT) {
  const kind = scene.transitionIn || 'none';
  const trDur = Number(scene.transitionDur ?? 0.28);
  if (kind === 'none' || localT < 0 || localT >= trDur) {
    wipeEl.style.display = 'none';
    return;
  }
  const u = localT / trDur;
  wipeEl.style.display = 'block';
  if (kind === 'crt-wipe') {
    const barY = lerp(0, 100, easeOutCubic(u));
    const flash = Math.sin(u * Math.PI);
    wipeEl.style.background = `
      linear-gradient(180deg,
        transparent ${Math.max(0, barY - 12)}%,
        rgba(255,255,255,${(0.75 * flash).toFixed(2)}) ${barY}%,
        rgba(0,128,128,${(0.65 * (1 - u)).toFixed(2)}) ${Math.min(100, barY + 6)}%,
        rgba(6,10,24,${(0.85 * (1 - u)).toFixed(2)}) ${Math.min(100, barY + 24)}%,
        transparent 100%)
    `;
  } else {
    wipeEl.style.background = `rgba(6, 10, 24, ${(0.72 * (1 - easeOutCubic(u))).toFixed(3)})`;
  }
}

/* -------------------------------------------------------------------------- */
/*  Main Engine Bootstrap                                                     */
/* -------------------------------------------------------------------------- */
export function initUINativeMotion({ storyboard, words = null, mountId = 'stage' }) {
  injectStyles();

  const stage = document.getElementById(mountId);
  if (!stage) throw new Error(`Mount element #${mountId} not found`);

  const meta = storyboard.meta || {};
  const dur = Number(meta.dur || 12.0);
  const fps = Number(meta.fps || 60);
  const loop = Boolean(meta.loop ?? true);
  const crtEnabledGlobal = Boolean(meta.crtScanlines ?? true);

  stage.innerHTML = `
    <canvas id="bg-canvas" width="1080" height="1920"></canvas>
    <div id="grain-overlay"></div>
    <div id="safe-stage">
      <div id="scenes-root"></div>
      <div id="caption-dock"></div>
      <div id="cursor-layer">
        <div class="click-ripple" id="ripple-1"></div>
        <div class="click-ripple" id="ripple-2"></div>
        <div id="svg-cursor"></div>
      </div>
    </div>
    <div id="crt-overlay"></div>
    <div id="wipe-overlay"></div>
  `;

  const bgCanvas = document.getElementById('bg-canvas');
  const bgCtx = bgCanvas.getContext('2d');
  const grainEl = document.getElementById('grain-overlay');
  const scenesRoot = document.getElementById('scenes-root');
  const captionDock = document.getElementById('caption-dock');
  const cursorEl = document.getElementById('svg-cursor');
  const ripple1 = document.getElementById('ripple-1');
  const ripple2 = document.getElementById('ripple-2');
  const crtOverlay = document.getElementById('crt-overlay');
  const wipeOverlay = document.getElementById('wipe-overlay');

  const scenes = (storyboard.scenes || []).map((sc) => {
    let instance;
    switch (sc.type) {
      case 'hook-notifications':
        instance = createHookNotificationsScene(sc);
        break;
      case 'bento-widgets':
        instance = createBentoWidgetsScene(sc);
        break;
      case 'retro-95-cascade':
        instance = createRetro95CascadeScene(sc);
        break;
      case 'interactive-cta':
        instance = createInteractiveCTAScene(sc);
        break;
      default:
        instance = createHookNotificationsScene(sc);
    }
    scenesRoot.appendChild(instance.el);
    return { cfg: sc, instance };
  });

  const wordLines = groupWordLines(normalizeWords(words));
  const fallbackCaptions = storyboard.captions || [];

  function findActiveScene(t) {
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i].cfg;
      const isLast = i === scenes.length - 1;
      if (t >= s.start && (t < s.end || (isLast && t <= s.end + 0.05))) {
        return scenes[i];
      }
    }
    return scenes[scenes.length - 1];
  }

  function seek(rawT) {
    const t = Math.max(0, Math.min(dur, Number(rawT) || 0));
    const active = findActiveScene(t);
    if (!active) return;

    const sc = active.cfg;
    const localT = Math.max(0, t - sc.start);
    const theme = sc.theme || meta.defaultTheme || 'liquid-glass';
    const palette = resolvePalette(sc.palette || meta.defaultPalette, theme);

    applyPaletteVars(stage, palette);
    renderBackground(bgCtx, t, dur, loop, theme, palette);
    grainEl.style.display = theme === 'liquid-glass' ? 'block' : 'none';

    const showCRT = theme === 'retro-95' && (sc.crtScanlines ?? crtEnabledGlobal);
    crtOverlay.style.display = showCRT ? 'block' : 'none';

    for (const s of scenes) {
      const isAct = s === active;
      s.instance.el.classList.toggle('active', isAct);
    }
    active.instance.update(localT, t);

    updateCursor(cursorEl, ripple1, ripple2, sc, localT);
    renderCaptions(captionDock, t, theme, wordLines, fallbackCaptions);
    renderTransition(wipeOverlay, sc, localT);
  }

  function safeZoneAudit() {
    const violations = [];
    const nodes = document.querySelectorAll('.scene-layer.active [data-essential="true"], #caption-dock [data-essential="true"]');
    nodes.forEach((node) => {
      const style = window.getComputedStyle(node);
      if (style.display === 'none' || Number(style.opacity) < 0.02) return;
      const r = node.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      const pad = 2; // subpixel tolerance
      if (r.left < SAFE.xMin - pad || r.right > SAFE.xMax + pad || r.top < SAFE.yMin - pad || r.bottom > SAFE.yMax + pad) {
        violations.push({
          role: node.dataset.role || node.className,
          rect: { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) },
          safeZone: SAFE,
        });
      }
    });
    return violations;
  }

  function collisionAudit() {
    const overlaps = [];
    const cap = document.querySelector('#caption-dock [data-essential="true"]');
    const activeNodes = Array.from(document.querySelectorAll('.scene-layer.active [data-essential="true"]'))
      .filter((node) => {
        const st = window.getComputedStyle(node);
        if (st.display === 'none' || Number(st.opacity) < 0.05) return false;
        const r = node.getBoundingClientRect();
        return r.width >= 2 && r.height >= 2;
      });

    // 1. Check active essentials against caption dock
    if (cap) {
      const cr = cap.getBoundingClientRect();
      if (cr.height >= 2) {
        activeNodes.forEach((node) => {
          const r = node.getBoundingClientRect();
          const ix = Math.max(0, Math.min(r.right, cr.right) - Math.max(r.left, cr.left));
          const iy = Math.max(0, Math.min(r.bottom, cr.bottom) - Math.max(r.top, cr.top));
          if (ix > 4 && iy > 4) {
            overlaps.push({
              pair: [node.dataset.role || node.className, 'caption-dock'],
              overlapPx: { w: Math.round(ix), h: Math.round(iy) },
            });
          }
        });
      }
    }

    // 2. Check non-cascading sibling essential boxes against each other (skip intentional retro dialog cascades)
    const nonCascade = activeNodes.filter((n) => !n.classList.contains('retro-dialog'));
    for (let i = 0; i < nonCascade.length; i++) {
      for (let j = i + 1; j < nonCascade.length; j++) {
        const a = nonCascade[i];
        const b = nonCascade[j];
        if (a.contains(b) || b.contains(a)) continue;
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        const ix = Math.max(0, Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left));
        const iy = Math.max(0, Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top));
        if (ix > 4 && iy > 4) {
          overlaps.push({
            pair: [a.dataset.role || a.className, b.dataset.role || b.className],
            overlapPx: { w: Math.round(ix), h: Math.round(iy) },
          });
        }
      }
    }
    return overlaps;
  }

  function getLookProofs() {
    if (Array.isArray(storyboard.lookProofs) && storyboard.lookProofs.length > 0) {
      return storyboard.lookProofs;
    }
    return [
      { label: 'hook_notification', t: Number((dur * 0.14).toFixed(2)) },
      { label: 'bento_toggle', t: Number((dur * 0.42).toFixed(2)) },
      { label: 'retro95_cascade', t: Number((dur * 0.75).toFixed(2)) },
      { label: 'final_cta', t: Number((dur * 0.93).toFixed(2)) },
    ];
  }

  // Expose Mini Studio deterministic Playwright contract
  window.DUR = dur;
  window.FPS = fps;
  window.seek = seek;
  window.__safeZoneAudit = safeZoneAudit;
  window.__collisionAudit = collisionAudit;
  window.__getLookProofs = getLookProofs;

  seek(0);
  window.READY = true;
  return { seek, safeZoneAudit, collisionAudit, getLookProofs };
}
