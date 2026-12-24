/**
 * Mini Studio — Deterministic 5th-Gen Retro Low-Poly 3D Engine (`ps1_engine.js`)
 * 100% offline Three.js r187 runtime for `1080x1920 @ 30fps`.
 *
 * Pipeline:
 *   1. Render active low-poly 3D preset -> `270x480` NearestFilter `WebGLRenderTarget`
 *   2. Run full-screen 15-bit RGB555 4x4 Bayer dither + CRT scanline post-pass -> `1080x1920`
 *   3. Update crisp `1080x1920` retro HUD layer strictly inside unified safe zone
 *      (`x: 60..885, y: 250..1500`):
 *        - Security/VHS `[● REC  CAM 04 // 03:14 AM]` badge
 *        - Opening hook card (`>= 84px`, legible by 3.0s)
 *        - Retro 1998 beveled RPG typewriter dialogue box (`>= 36px`) with blinking `▼`
 *        - Interactive binary cliffhanger choice prompt (`A: INVESTIGATE` / `B: LOCK DOOR`)
 *
 * Exposes `window.READY`, `window.DUR`, `window.FPS`, `window.seek(t)`,
 * and `window.__safeZoneAudit()`.
 */
import * as THREE from '../vendor/js/three.module.js';
import {
  LOW_RES_H,
  LOW_RES_W,
  createPs1PostPass,
} from './ps1_shaders.js';
import { createPs1Scene } from './ps1_scenes.js';

const SAFE_BOUNDS = { minX: 60, maxX: 885, minY: 250, maxY: 1500 };

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function formatClock(baseTimeStr, elapsedSec) {
  // Parses "03:14 AM" and ticks seconds deterministically -> "03:14:07 AM"
  const m = String(baseTimeStr || '03:14 AM').match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!m) return baseTimeStr || '03:14 AM';
  let hh = parseInt(m[1], 10);
  let mm = parseInt(m[2], 10);
  let ss = parseInt(m[3] || '0', 10) + Math.floor(Math.max(0, elapsedSec));
  mm += Math.floor(ss / 60);
  ss %= 60;
  hh += Math.floor(mm / 60);
  mm %= 60;
  const suffix = m[4] ? ` ${m[4].toUpperCase()}` : '';
  return `${pad2(hh)}:${pad2(mm)}:${pad2(ss)}${suffix}`;
}

function wordsToDialogueLines(words) {
  if (!Array.isArray(words) || words.length === 0) return [];
  const lines = [];
  let bucket = [];
  let start = words[0].t ?? words[0].start ?? 0;
  for (let i = 0; i < words.length; i++) {
    const wObj = words[i];
    const token = String(wObj.w ?? wObj.word ?? '').trim();
    if (!token) continue;
    const wt = Number(wObj.t ?? wObj.start ?? start);
    const we = Number(wObj.e ?? wObj.end ?? wt + 0.35);
    if (bucket.length === 0) start = wt;
    bucket.push(token);
    const joined = bucket.join(' ');
    const endsSentence = /[.?!]$/.test(token);
    if (bucket.length >= 9 || joined.length >= 48 || endsSentence || i === words.length - 1) {
      lines.push({
        start,
        end: Math.max(we + 0.45, start + 1.6),
        speaker: 'TAPE LOG',
        text: joined,
        cps: 26,
      });
      bucket = [];
    }
  }
  return lines;
}

export async function bootPs1Engine(config = {}) {
  const stage = document.getElementById('stage');
  const canvas = document.getElementById('ps1-canvas');
  if (!stage || !canvas) {
    throw new Error('[ps1_engine] Missing #stage or #ps1-canvas in DOM.');
  }

  const stageW = 1080;
  const stageH = 1920;
  const dur = Number(config.duration || 12.0);
  const fps = Number(config.fps || 30);
  const jitterGrid = Array.isArray(config.jitterGrid) ? config.jitterGrid : [135, 240];
  const defaultPreset = config.preset || 'night-gas-station';

  // WebGLRenderer with hard pixel edges (antialias: false)
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(stageW, stageH, false);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = true;

  // Authentic low-res 270x480 (exact 1/4 of 1080x1920) NearestFilter offscreen target
  const lowW = Number(config.lowResWidth || LOW_RES_W);
  const lowH = Number(config.lowResHeight || LOW_RES_H);
  const renderTarget = new THREE.WebGLRenderTarget(lowW, lowH, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: true,
    stencilBuffer: false,
    generateMipmaps: false,
  });

  // Full-screen 15-bit Bayer dither + CRT scanlines post-pass
  const postPass = createPs1PostPass(renderTarget, {
    lowResWidth: lowW,
    lowResHeight: lowH,
    colorSteps: config.colorSteps ?? 31.0,
    ditherStrength: config.ditherStrength ?? 0.92,
    scanlineStrength: config.scanlineStrength ?? 0.11,
    vignetteStrength: config.vignetteStrength ?? 0.34,
    exposure: config.exposure ?? 1.18,
  });

  // Lazy scene cache (supports single-preset or multi-preset episodes)
  const sceneCache = new Map();
  function getSceneBundle(presetName) {
    const key = presetName || defaultPreset;
    if (!sceneCache.has(key)) {
      sceneCache.set(key, createPs1Scene(key, jitterGrid));
    }
    return sceneCache.get(key);
  }

  // Pre-build primary preset
  const primaryBundle = getSceneBundle(defaultPreset);

  // Perspective camera (portrait 9:16 aspect matching 270x480)
  const camera = new THREE.PerspectiveCamera(54, lowW / lowH, 0.15, 75);

  // Shots list fallback
  const shots = Array.isArray(config.shots) && config.shots.length > 0
    ? config.shots
    : [
        {
          start: 0,
          end: dur,
          preset: defaultPreset,
          camera: primaryBundle.defaultCamera,
        },
      ];

  // Dialogue lines (prefer explicit storyboard dialogue, fallback to synced words[])
  const dialogue = Array.isArray(config.dialogue) && config.dialogue.length > 0
    ? config.dialogue
    : wordsToDialogueLines(config.words);

  const hookCfg = config.hook || null;
  const choiceCfg = config.choice || null;
  const heroCfg = config.hero || { start: dur * 0.58, peak: dur * 0.78 };
  const baseClock = config.clockStart || primaryBundle.meta.clockStart || '03:14 AM';

  // HUD DOM handles (all strictly inside #safe-zone x:60..885, y:250..1500)
  const dom = {
    recDot: document.getElementById('hud-rec-dot'),
    camText: document.getElementById('hud-cam-text'),
    clockText: document.getElementById('hud-clock-text'),
    tapeTag: document.getElementById('hud-tape-tag'),
    hookBox: document.getElementById('hud-hook'),
    hookEyebrow: document.getElementById('hud-hook-eyebrow'),
    hookTitle: document.getElementById('hud-hook-title'),
    dialogueWrap: document.getElementById('hud-dialogue'),
    speakerTag: document.getElementById('hud-speaker'),
    dialogueText: document.getElementById('hud-dialogue-text'),
    advanceArrow: document.getElementById('hud-advance'),
    choiceWrap: document.getElementById('hud-choice'),
    choicePrompt: document.getElementById('hud-choice-prompt'),
    choiceRowA: document.getElementById('hud-choice-a'),
    choiceRowB: document.getElementById('hud-choice-b'),
    choiceLabelA: document.getElementById('hud-choice-a-label'),
    choiceLabelB: document.getElementById('hud-choice-b-label'),
    choiceFooter: document.getElementById('hud-choice-footer'),
    cutFlash: document.getElementById('hud-cut-flash'),
  };

  if (hookCfg && dom.hookTitle) {
    dom.hookEyebrow.textContent = hookCfg.eyebrow || `${primaryBundle.meta.location} // SIGNAL LOG`;
    dom.hookTitle.textContent = hookCfg.title || '3:14 AM NIGHT SHIFT';
  }

  if (choiceCfg && dom.choicePrompt) {
    dom.choicePrompt.textContent = choiceCfg.prompt || 'WHAT DO YOU DO?';
    dom.choiceLabelA.textContent = choiceCfg.optionA || 'A: INVESTIGATE';
    dom.choiceLabelB.textContent = choiceCfg.optionB || 'B: LOCK DOOR';
    dom.choiceFooter.textContent = choiceCfg.footer || 'COMMENT A OR B BEFORE TAPE ENDS';
  }

  function findActiveShot(t) {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (t >= s.start && (t < s.end || i === shots.length - 1)) {
        return { shot: s, index: i };
      }
    }
    return { shot: shots[0], index: 0 };
  }

  function seek(rawT) {
    const t = Math.max(0, Math.min(dur, Number(rawT) || 0));
    const { shot, index } = findActiveShot(t);
    const bundle = getSceneBundle(shot.preset || defaultPreset);

    // Hero progression (0 before hero.start -> 1 at hero.peak)
    const hStart = Number(heroCfg.start ?? dur * 0.55);
    const hPeak = Number(heroCfg.peak ?? dur * 0.78);
    const heroProgress = hPeak > hStart
      ? Math.max(0, Math.min(1, (t - hStart) / (hPeak - hStart)))
      : (t >= hStart ? 1 : 0);

    // Update 3D environment deterministically
    bundle.update(t, heroProgress);

    // Position fixed/tank security camera + subtle slow drift/sway
    const camDef = bundle.cameras[shot.camera] || bundle.cameras[bundle.defaultCamera];
    const localT = Math.max(0, t - shot.start);
    const shotDur = Math.max(0.1, (shot.end || dur) - shot.start);
    const frac = Math.min(1, localT / shotDur);

    const sway = shot.sway ?? 1.0;
    const swX = (camDef.swayAmp ? camDef.swayAmp[0] : 0.03) * sway;
    const swY = (camDef.swayAmp ? camDef.swayAmp[1] : 0.02) * sway;
    const drift = Array.isArray(shot.drift) ? shot.drift : [0, 0, 0];

    const px = (shot.pos ? shot.pos[0] : camDef.pos[0]) + drift[0] * frac + Math.sin(t * 0.85) * swX;
    const py = (shot.pos ? shot.pos[1] : camDef.pos[1]) + drift[1] * frac + Math.cos(t * 0.62) * swY;
    const pz = (shot.pos ? shot.pos[2] : camDef.pos[2]) + drift[2] * frac;

    const lookDrift = Array.isArray(shot.lookDrift) ? shot.lookDrift : [0, 0, 0];
    const lx = (shot.look ? shot.look[0] : camDef.look[0]) + lookDrift[0] * frac + Math.sin(t * 0.45) * swX * 0.6;
    const ly = (shot.look ? shot.look[1] : camDef.look[1]) + lookDrift[1] * frac;
    const lz = (shot.look ? shot.look[2] : camDef.look[2]) + lookDrift[2] * frac;

    camera.fov = Number(shot.fov ?? camDef.fov ?? 54);
    camera.position.set(px, py, pz);
    camera.lookAt(lx, ly, lz);
    camera.updateProjectionMatrix();

    // Deterministic CCTV static cut burst on shot transitions (0.16s decay)
    let staticBurst = 0.0;
    if (index > 0 && localT < 0.16 && shot.cutStatic !== false) {
      staticBurst = Math.pow(1.0 - localT / 0.16, 1.4);
    }
    if (shot.staticBoost) {
      staticBurst = Math.max(staticBurst, Number(shot.staticBoost));
    }

    // Pass 1: Render low-poly 3D scene -> 270x480 NearestFilter RenderTarget
    renderer.setRenderTarget(renderTarget);
    renderer.clear();
    renderer.render(bundle.scene, camera);

    // Pass 2: Full-screen 15-bit RGB555 Bayer dither + CRT scanline pass -> 1080x1920 screen
    postPass.uniforms.uTime.value = t;
    postPass.uniforms.uStaticBurst.value = staticBurst;
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(postPass.scene, postPass.camera);

    // ---- HUD UPDATES (strictly inside #safe-zone x:60..885, y:250..1500) ----
    if (dom.cutFlash) {
      dom.cutFlash.style.opacity = staticBurst > 0.15 ? String((staticBurst * 0.28).toFixed(3)) : '0';
    }

    // Top CCTV / VHS Recording Badge
    const camLabel = shot.camBadge || camDef.label || 'CAM 04';
    const clockNow = formatClock(baseClock, t);
    if (dom.camText) dom.camText.textContent = `[${camLabel} // ${clockNow}]`;
    if (dom.recDot) {
      dom.recDot.style.opacity = Math.floor(t * 2.0) % 2 === 0 ? '1' : '0.22';
    }
    if (dom.tapeTag) {
      dom.tapeTag.textContent = shot.tapeTag || config.tapeTag || 'TAPE-04  SP';
    }

    // Opening Hook Card (legible by 3.0s at >= 84px)
    if (dom.hookBox) {
      const hOn = hookCfg && t >= (hookCfg.start ?? 0) && t < (hookCfg.end ?? 2.85);
      if (hOn) {
        const hStartT = hookCfg.start ?? 0;
        const hEndT = hookCfg.end ?? 2.85;
        const fadeOut = hEndT - t < 0.25 ? Math.max(0, (hEndT - t) / 0.25) : 1;
        const popIn = Math.min(1, (t - hStartT) / 0.14);
        dom.hookBox.style.display = 'block';
        dom.hookBox.style.opacity = String((popIn * fadeOut).toFixed(3));
      } else {
        dom.hookBox.style.display = 'none';
      }
    }

    // Interactive Binary Cliffhanger Choice Card (takes priority over dialogue box in final act)
    const choiceActive = Boolean(
      choiceCfg && t >= (choiceCfg.start ?? dur - 2.8) && t <= (choiceCfg.end ?? dur + 0.1)
    );
    if (dom.choiceWrap) {
      if (choiceActive) {
        dom.choiceWrap.style.display = 'flex';
        const cLocal = t - (choiceCfg.start ?? dur - 2.8);
        const fadeIn = Math.min(1, cLocal / 0.18);
        dom.choiceWrap.style.opacity = String(fadeIn.toFixed(3));
        // Deterministic retro RPG cursor toggle between Option A and Option B
        const selectB = Math.floor(cLocal / 0.85) % 2 === 1;
        dom.choiceRowA.classList.toggle('active', !selectB);
        dom.choiceRowB.classList.toggle('active', selectB);
      } else {
        dom.choiceWrap.style.display = 'none';
      }
    }

    // Retro 1998 RPG Typewriter Dialogue Box (hidden while binary choice card is active)
    if (dom.dialogueWrap) {
      let activeLine = null;
      if (!choiceActive) {
        for (const line of dialogue) {
          if (t >= line.start && t < line.end) {
            activeLine = line;
            break;
          }
        }
      }
      if (activeLine) {
        dom.dialogueWrap.style.display = 'block';
        if (dom.speakerTag) {
          dom.speakerTag.textContent = activeLine.speaker || 'NIGHT LOG';
        }
        const fullText = String(activeLine.text || '');
        const cps = Number(activeLine.cps || 28);
        const elapsed = Math.max(0, t - activeLine.start);
        const charCount = Math.min(fullText.length, Math.max(1, Math.floor(elapsed * cps) + 1));
        const doneTyping = charCount >= fullText.length;
        const shown = fullText.slice(0, charCount);
        dom.dialogueText.textContent = doneTyping ? shown : `${shown}▌`;

        if (dom.advanceArrow) {
          const blinkOn = Math.floor(t * 2.6) % 2 === 0;
          dom.advanceArrow.style.opacity = doneTyping && blinkOn ? '1' : '0';
        }
      } else {
        dom.dialogueWrap.style.display = 'none';
      }
    }
  }

  /** Automated Safe-Zone Audit (`x: 60..885, y: 250..1500`) across visible HUD nodes */
  function safeZoneAudit() {
    const violations = [];
    const checkIds = ['hud-topbar', 'hud-hook', 'hud-dialogue', 'hud-choice'];
    for (const id of checkIds) {
      const el = document.getElementById(id);
      if (!el) continue;
      const st = window.getComputedStyle(el);
      if (st.display === 'none' || Number(st.opacity) <= 0.01) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      if (
        r.left < SAFE_BOUNDS.minX - 1 ||
        r.right > SAFE_BOUNDS.maxX + 1 ||
        r.top < SAFE_BOUNDS.minY - 1 ||
        r.bottom > SAFE_BOUNDS.maxY + 1
      ) {
        violations.push({
          id,
          rect: {
            left: Math.round(r.left),
            top: Math.round(r.top),
            right: Math.round(r.right),
            bottom: Math.round(r.bottom),
          },
          bounds: SAFE_BOUNDS,
        });
      }
    }
    return violations;
  }

  // Wait for offline SIL OFL fonts before declaring window.READY
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  window.DUR = dur;
  window.FPS = fps;
  window.seek = seek;
  window.__safeZoneAudit = safeZoneAudit;
  window.__ps1Meta = {
    preset: defaultPreset,
    lowRes: [lowW, lowH],
    jitterGrid,
    shotCount: shots.length,
  };

  // Render deterministic initial frame 0
  seek(0);
  window.READY = true;
}
