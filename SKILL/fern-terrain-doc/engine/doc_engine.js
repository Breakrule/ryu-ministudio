import * as THREE from 'three';
import { buildTerrainWorld } from './terrain_mesh.js';
import { buildRouteOverlays, drawProjectedPins } from './route_overlays.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function applyEase(t, name = 'easeInOutCubic') {
  const x = clamp(t, 0, 1);
  if (name === 'linear') return x;
  if (name === 'easeOutCubic') return 1 - Math.pow(1 - x, 3);
  if (name === 'easeOutQuart') return 1 - Math.pow(1 - x, 4);
  if (name === 'easeInOutQuart') {
    return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
  }
  // easeInOutCubic default
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatHeadline(text, accentWord) {
  const safe = escapeHtml(text || '');
  if (!accentWord) return safe;
  const escapedTarget = escapeHtml(accentWord).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${escapedTarget})`, 'i'), '<span class="accent-word">$1</span>');
}

function formatNumber(val, decimals = 0) {
  if (decimals > 0) {
    return val.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return Math.round(val).toLocaleString('en-US');
}

/**
 * Group flat word timestamps (from faster-whisper words.json) into crisp 3-word documentary captions.
 */
function buildWordCaptionCues(words) {
  if (!Array.isArray(words) || !words.length) return [];
  const cues = [];
  let i = 0;
  while (i < words.length) {
    let chunk = words.slice(i, i + 3);
    for (let k = 0; k < chunk.length; k++) {
      const wStr = String(chunk[k].w ?? chunk[k].word ?? '');
      if (/[.!?,;:]$/.test(wStr) && k >= 1) {
        chunk = chunk.slice(0, k + 1);
        break;
      }
    }
    i += chunk.length;
    const start = Number(chunk[0].start ?? chunk[0].t ?? 0);
    const last = chunk[chunk.length - 1];
    const end = Math.max(Number(last.end ?? (Number(last.t ?? start) + 0.36)), start + 0.35);
    cues.push({
      start,
      end,
      words: chunk.map((w) => ({
        text: String(w.w ?? w.word ?? '').trim(),
        start: Number(w.start ?? w.t ?? start),
        end: Number(w.end ?? (Number(w.t ?? start) + 0.3)),
      })),
    });
  }
  return cues;
}

/**
 * Initialize the deterministic Dark-Terrain 3D Documentary Engine.
 */
export function initTerrainDocEngine(storyboard, wordsData = null) {
  const sb = storyboard || {};
  const width = Number(sb.width || 1080);
  const height = Number(sb.height || 1920);
  const fps = Number(sb.fps || 30);
  const shots = Array.isArray(sb.shots) && sb.shots.length ? sb.shots : [
    {
      id: 'overview',
      start: 0.0,
      end: 6.0,
      camFrom: [-22, 26, 36],
      camTo: [-10, 18, 24],
      lookFrom: [0, 0, 0],
      lookTo: [0, 0, -2],
      fovFrom: 40,
      fovTo: 36,
      coordLabel: '36.01°N  05.60°W',
      regionTag: 'STRATEGIC CORRIDOR',
    },
  ];
  const duration = Number(sb.duration || Math.max(...shots.map((s) => Number(s.end || 0))));
  const palette = {
    bg: sb.palette?.bg || '#070C15',
    accent: sb.palette?.accent || '#38BDF8',
    warning: sb.palette?.warning || '#F59E0B',
    danger: sb.palette?.danger || '#EF4444',
  };

  // Apply accent variables to document root
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--doc-bg', palette.bg);
  rootStyle.setProperty('--doc-accent', palette.accent);
  rootStyle.setProperty('--doc-warn', palette.warning);
  rootStyle.setProperty('--doc-danger', palette.danger);

  // Setup Three.js r187 WebGLRenderer
  const webglCanvas = document.getElementById('webgl-canvas');
  const hudCanvas = document.getElementById('hud-canvas');
  hudCanvas.width = width;
  hudCanvas.height = height;
  const hudCtx = hudCanvas.getContext('2d');

  const renderer = new THREE.WebGLRenderer({
    canvas: webglCanvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.bg);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.25, 260);

  // Documentary architectural lighting rig for 3D landmarks
  const hemiLight = new THREE.HemisphereLight(0x88b4dc, 0x0b1626, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xe2f0ff, 2.2);
  keyLight.position.set(34, 24, 28);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
  rimLight.position.set(-36, 18, -28);
  scene.add(rimLight);

  // Build topographic terrain, ocean, landmarks, and route overlays
  const world = buildTerrainWorld(scene, {
    preset: sb.preset || 'subsea-cable-corridor',
    seed: sb.seed ?? 1047,
    palette,
    landmarks: sb.landmarks,
  });
  const overlays = buildRouteOverlays(scene, world.sampler, {
    routes: sb.routes || [],
    beacons: sb.beacons || [],
  });

  // Resolve DOM HUD references
  const dom = {
    dossierTag: document.getElementById('hud-dossier-tag'),
    coordVal: document.getElementById('hud-coord-val'),
    schematicBadge: document.getElementById('hud-schematic-badge'),
    timecode: document.getElementById('hud-timecode'),
    hookCard: document.getElementById('hud-hook-card'),
    hookKicker: document.getElementById('hud-hook-kicker'),
    hookTitle: document.getElementById('hud-hook-title'),
    hookDeck: document.getElementById('hud-hook-deck'),
    hookBar: document.getElementById('hud-hook-bar'),
    statCard: document.getElementById('hud-stat-card'),
    statLabel: document.getElementById('hud-stat-label'),
    statValue: document.getElementById('hud-stat-value'),
    statUnit: document.getElementById('hud-stat-unit'),
    statBarFill: document.getElementById('hud-stat-bar-fill'),
    statSource: document.getElementById('hud-stat-source'),
    quizCard: document.getElementById('hud-quiz-card'),
    quizBadge: document.getElementById('hud-quiz-badge'),
    quizQuestion: document.getElementById('hud-quiz-question'),
    quizOptions: document.getElementById('hud-quiz-options'),
    quizTimerFill: document.getElementById('hud-quiz-timer-fill'),
    quizNote: document.getElementById('hud-quiz-note'),
    captionBox: document.getElementById('hud-caption-box'),
    captionText: document.getElementById('hud-caption-text'),
  };

  if (dom.dossierTag) {
    dom.dossierTag.textContent = (sb.dossierTag || 'INFRASTRUCTURE DOSSIER // 01').toUpperCase();
  }
  if (dom.schematicBadge) {
    dom.schematicBadge.style.display = sb.schematicBadge === false ? 'none' : 'inline-flex';
    dom.schematicBadge.textContent = (sb.schematicLabel || 'SCHEMATIC').toUpperCase();
  }

  // Prepare captions source (words.json overrides storyboard.captions when non-empty)
  const wordList = Array.isArray(wordsData) ? wordsData : (wordsData?.words || []);
  const wordCues = buildWordCaptionCues(wordList);
  const manualCaptions = Array.isArray(sb.captions) ? sb.captions : [];

  const camPos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();

  function findActiveShot(t) {
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (t >= s.start && t < s.end) return { shot: s, index: i };
    }
    return { shot: shots[shots.length - 1], index: shots.length - 1 };
  }

  function updateCamera(t) {
    const { shot } = findActiveShot(t);
    const span = Math.max(0.001, Number(shot.end) - Number(shot.start));
    const localT = clamp((t - Number(shot.start)) / span, 0, 1);
    const eased = applyEase(localT, shot.ease || 'easeInOutCubic');

    const cf = shot.camFrom || [-22, 24, 34];
    const ct = shot.camTo || cf;
    const lf = shot.lookFrom || [0, 0, 0];
    const lt = shot.lookTo || lf;

    camPos.set(lerp(cf[0], ct[0], eased), lerp(cf[1], ct[1], eased), lerp(cf[2], ct[2], eased));
    lookPos.set(lerp(lf[0], lt[0], eased), lerp(lf[1], lt[1], eased), lerp(lf[2], lt[2], eased));

    // Optional smooth drone azimuth orbital sweep around look target
    if (shot.orbitRad) {
      const ang = shot.orbitRad * eased;
      const dx = camPos.x - lookPos.x;
      const dz = camPos.z - lookPos.z;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      camPos.x = lookPos.x + dx * cosA - dz * sinA;
      camPos.z = lookPos.z + dx * sinA + dz * cosA;
    }

    // Subtle aerial gimbal micro-stabilization drift (deterministic)
    camPos.x += Math.sin(t * 0.72) * 0.14;
    camPos.y += Math.cos(t * 0.58) * 0.10;

    camera.position.copy(camPos);
    camera.fov = lerp(Number(shot.fovFrom ?? 38), Number(shot.fovTo ?? shot.fovFrom ?? 38), eased);
    camera.updateProjectionMatrix();
    camera.lookAt(lookPos);

    if (dom.coordVal) {
      const label = shot.coordLabel || sb.coordLabel || '36.01°N  05.60°W';
      const altMeters = Math.round(camPos.y * 145);
      dom.coordVal.textContent = `${label}  |  ALT ${altMeters.toLocaleString('en-US')}M`;
    }
    if (dom.timecode) {
      const sec = Math.floor(t);
      const fr = Math.floor((t - sec) * fps);
      dom.timecode.textContent = `T+${String(sec).padStart(2, '0')}:${String(fr).padStart(2, '0')}`;
    }

    return shot;
  }

  function updateDomHud(t) {
    let topOccupied = false;
    let bottomOccupied = false;

    // 1. Editorial Hook Title Card
    const hook = sb.hook;
    if (hook && dom.hookCard) {
      const hStart = Number(hook.start ?? 0.0);
      const hEnd = Number(hook.end ?? 3.4);
      const visible = t >= hStart && t <= hEnd;
      if (visible) {
        topOccupied = true;
        const enter = applyEase((t - hStart) / 0.28, 'easeOutCubic');
        const exit = t > hEnd - 0.28 ? 1.0 - applyEase((t - (hEnd - 0.28)) / 0.28, 'easeOutCubic') : 1.0;
        const alpha = clamp(enter * exit, 0, 1);
        const shiftY = (1 - enter) * 18;
        dom.hookCard.style.display = 'block';
        dom.hookCard.style.opacity = alpha.toFixed(3);
        dom.hookCard.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
        if (hook.accent) dom.hookCard.style.setProperty('--card-accent', hook.accent);
        if (dom.hookKicker) dom.hookKicker.textContent = (hook.kicker || 'GLOBAL INFRASTRUCTURE').toUpperCase();
        if (dom.hookTitle) dom.hookTitle.innerHTML = formatHeadline(hook.title || sb.title, hook.accentWord);
        if (dom.hookDeck) {
          dom.hookDeck.textContent = hook.deck || '';
          dom.hookDeck.style.display = hook.deck ? 'block' : 'none';
        }
        if (dom.hookBar) {
          const prog = clamp((t - hStart) / Math.max(0.1, hEnd - hStart), 0, 1);
          dom.hookBar.style.width = `${(prog * 100).toFixed(1)}%`;
        }
      } else {
        dom.hookCard.style.display = 'none';
      }
    }

    // 2. Kinetic Telemetry Stat Readout Card
    const stats = Array.isArray(sb.stats) ? sb.stats : [];
    const activeStat = stats.find((s) => t >= Number(s.start) && t <= Number(s.end));
    if (activeStat && dom.statCard) {
      const sStart = Number(activeStat.start);
      const sEnd = Number(activeStat.end);
      const enter = applyEase((t - sStart) / 0.30, 'easeOutCubic');
      const exit = t > sEnd - 0.28 ? 1.0 - applyEase((t - (sEnd - 0.28)) / 0.28, 'easeOutCubic') : 1.0;
      const alpha = clamp(enter * exit, 0, 1);
      const countP = applyEase((t - sStart) / Number(activeStat.rampDur ?? 0.72), 'easeOutQuart');
      const val = lerp(Number(activeStat.fromValue ?? 0), Number(activeStat.toValue ?? 0), countP);
      const formatted = `${activeStat.prefix || ''}${formatNumber(val, Number(activeStat.decimals || 0))}${activeStat.suffix || ''}`;

      const posMode = activeStat.position || 'upper';
      if (posMode === 'lower') {
        bottomOccupied = true;
        dom.statCard.classList.add('is-lower');
      } else {
        topOccupied = true;
        dom.statCard.classList.remove('is-lower');
      }

      dom.statCard.style.display = 'block';
      dom.statCard.style.opacity = alpha.toFixed(3);
      dom.statCard.style.transform = `translate3d(0, ${((1 - enter) * 16).toFixed(1)}px, 0)`;
      dom.statCard.style.setProperty('--card-accent', activeStat.accent || palette.accent);

      if (dom.statLabel) dom.statLabel.textContent = (activeStat.label || '').toUpperCase();
      if (dom.statValue) dom.statValue.textContent = formatted;
      if (dom.statUnit) dom.statUnit.textContent = (activeStat.unit || '').toUpperCase();
      if (dom.statBarFill) {
        const targetFrac = clamp(Number(activeStat.barFraction ?? 0.85), 0.05, 1.0);
        dom.statBarFill.style.width = `${(targetFrac * countP * 100).toFixed(1)}%`;
      }
      if (dom.statSource) {
        dom.statSource.textContent = activeStat.source ? `SOURCE: ${activeStat.source.toUpperCase()}` : '';
        dom.statSource.style.display = activeStat.source ? 'block' : 'none';
      }
    } else if (dom.statCard) {
      dom.statCard.style.display = 'none';
    }

    // 3. Interactive Audience Prediction / Bottleneck Quiz Card
    const quizzes = Array.isArray(sb.interactive) ? sb.interactive : [];
    const activeQuiz = quizzes.find((q) => t >= Number(q.start) && t <= Number(q.end));
    if (activeQuiz && dom.quizCard) {
      bottomOccupied = true;
      const qStart = Number(activeQuiz.start);
      const qEnd = Number(activeQuiz.end);
      const revealAt = Number(activeQuiz.revealAt ?? (qStart + (qEnd - qStart) * 0.62));
      const enter = applyEase((t - qStart) / 0.30, 'easeOutCubic');
      const exit = t > qEnd - 0.28 ? 1.0 - applyEase((t - (qEnd - 0.28)) / 0.28, 'easeOutCubic') : 1.0;
      const alpha = clamp(enter * exit, 0, 1);
      const revealed = t >= revealAt;

      dom.quizCard.style.display = 'block';
      dom.quizCard.style.opacity = alpha.toFixed(3);
      dom.quizCard.style.transform = `translate3d(0, ${((1 - enter) * 16).toFixed(1)}px, 0)`;
      dom.quizCard.style.setProperty('--card-accent', activeQuiz.accent || palette.warning);

      if (dom.quizBadge) {
        dom.quizBadge.textContent = (revealed ? (activeQuiz.revealBadge || 'VERIFIED TELEMETRY') : (activeQuiz.badge || 'PREDICT THE SCALE')).toUpperCase();
      }
      if (dom.quizQuestion) dom.quizQuestion.textContent = activeQuiz.question || '';
      if (dom.quizTimerFill) {
        const rem = revealed ? 1.0 : clamp((t - qStart) / Math.max(0.1, revealAt - qStart), 0, 1);
        dom.quizTimerFill.style.width = `${(rem * 100).toFixed(1)}%`;
        dom.quizTimerFill.style.background = revealed ? '#10B981' : (activeQuiz.accent || palette.warning);
      }
      if (dom.quizOptions) {
        const opts = activeQuiz.options || [];
        dom.quizOptions.innerHTML = opts.map((opt) => {
          const cls = revealed
            ? (opt.correct ? 'quiz-opt is-correct' : 'quiz-opt is-dim')
            : 'quiz-opt';
          return `<div class="${cls}"><span class="quiz-key">${escapeHtml(opt.key)}</span><span class="quiz-txt">${escapeHtml(opt.text)}</span></div>`;
        }).join('');
      }
      if (dom.quizNote) {
        dom.quizNote.textContent = revealed && activeQuiz.answerNote ? activeQuiz.answerNote : '';
        dom.quizNote.style.display = revealed && activeQuiz.answerNote ? 'block' : 'none';
      }
    } else if (dom.quizCard) {
      dom.quizCard.style.display = 'none';
    }

    // 4. Safe-Zone Kinetic Documentary Captions
    if (dom.captionBox && dom.captionText) {
      if (wordCues.length) {
        const cue = wordCues.find((c) => t >= c.start && t <= c.end);
        if (cue) {
          dom.captionBox.style.display = 'flex';
          dom.captionText.innerHTML = cue.words.map((w) => {
            const isActive = t >= w.start && t <= w.end + 0.08;
            return `<span class="${isActive ? 'cap-active' : 'cap-word'}">${escapeHtml(w.text)}</span>`;
          }).join(' ');
        } else {
          dom.captionBox.style.display = 'none';
        }
      } else {
        const cap = manualCaptions.find((c) => t >= Number(c.start) && t <= Number(c.end));
        if (cap) {
          dom.captionBox.style.display = 'flex';
          const tokens = String(cap.text || '').split(/\s+/).filter(Boolean);
          const span = Math.max(0.1, Number(cap.end) - Number(cap.start));
          const progress = clamp((t - Number(cap.start)) / span, 0, 0.999);
          const activeIdx = Math.floor(progress * tokens.length);
          const hlWord = (cap.highlight || '').toLowerCase();
          dom.captionText.innerHTML = tokens.map((tok, idx) => {
            const clean = tok.replace(/[^a-z0-9%$.-]/gi, '').toLowerCase();
            const isEmph = (hlWord && clean === hlWord) || idx === activeIdx;
            return `<span class="${isEmph ? 'cap-active' : 'cap-word'}">${escapeHtml(tok)}</span>`;
          }).join(' ');
        } else {
          dom.captionBox.style.display = 'none';
        }
      }
    }

    return { topOccupied, bottomOccupied };
  }

  function drawCanvasHud(t, hudState) {
    hudCtx.clearRect(0, 0, width, height);

    // Subtle top/bottom cinematic documentary vignette (keeps center terrain glowing)
    const topGrad = hudCtx.createLinearGradient(0, 0, 0, 390);
    topGrad.addColorStop(0, 'rgba(6, 10, 18, 0.78)');
    topGrad.addColorStop(0.55, 'rgba(6, 10, 18, 0.28)');
    topGrad.addColorStop(1, 'rgba(6, 10, 18, 0.0)');
    hudCtx.fillStyle = topGrad;
    hudCtx.fillRect(0, 0, width, 390);

    const botGrad = hudCtx.createLinearGradient(0, height - 470, 0, height);
    botGrad.addColorStop(0, 'rgba(6, 10, 18, 0.0)');
    botGrad.addColorStop(0.45, 'rgba(6, 10, 18, 0.42)');
    botGrad.addColorStop(1, 'rgba(6, 10, 18, 0.88)');
    hudCtx.fillStyle = botGrad;
    hudCtx.fillRect(0, height - 470, width, 470);

    // Subtle non-essential decorative viewfinder corner hairlines (zero text outside safe zone)
    hudCtx.save();
    hudCtx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    hudCtx.lineWidth = 1.5;
    const m = 34;
    const arm = 22;
    // Top-left & top-right faint ticks
    hudCtx.beginPath();
    hudCtx.moveTo(m, m + arm); hudCtx.lineTo(m, m); hudCtx.lineTo(m + arm, m);
    hudCtx.moveTo(width - m - arm, m); hudCtx.lineTo(width - m, m); hudCtx.lineTo(width - m, m + arm);
    hudCtx.moveTo(m, height - m - arm); hudCtx.lineTo(m, height - m); hudCtx.lineTo(m + arm, height - m);
    hudCtx.moveTo(width - m - arm, height - m); hudCtx.lineTo(width - m, height - m); hudCtx.lineTo(width - m, height - m - arm);
    hudCtx.stroke();
    hudCtx.restore();

    // Dynamic 3D-to-2D projected leader-line tactical pins avoiding active DOM cards
    const pinSafe = {
      xMin: 68,
      xMax: 876,
      yMin: hudState.topOccupied ? 610 : 352,
      yMax: hudState.bottomOccupied ? 970 : 1280,
    };
    drawProjectedPins(hudCtx, camera, world.sampler, sb.pins || [], t, width, height, pinSafe);
  }

  function seek(tSec) {
    const t = clamp(Number(tSec) || 0, 0, duration);
    updateCamera(t);
    world.update(t);
    overlays.update(t);
    renderer.render(scene, camera);
    const hudState = updateDomHud(t);
    drawCanvasHud(t, hudState);
  }

  /**
   * Audit every visible DOM HUD card against unified 9:16 safe zone (x:60..885, y:250..1500).
   */
  function layoutAudit() {
    const violations = [];
    const safe = { xMin: 60, xMax: 885, yMin: 250, yMax: 1500 };
    const ids = ['hud-header', 'hud-hook-card', 'hud-stat-card', 'hud-quiz-card', 'hud-caption-box'];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const cs = window.getComputedStyle(el);
      if (cs.display === 'none' || Number(cs.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.left < safe.xMin - 1 || r.right > safe.xMax + 1 || r.top < safe.yMin - 1 || r.bottom > safe.yMax + 1) {
        violations.push({
          id,
          rect: {
            left: Math.round(r.left),
            top: Math.round(r.top),
            right: Math.round(r.right),
            bottom: Math.round(r.bottom),
          },
          safe,
        });
      }
    }
    return violations;
  }

  // Render initial frame synchronously & publish deterministic render contract
  seek(0.0);
  window.DUR = duration;
  window.FPS = fps;
  window.seek = seek;
  window.__layoutAudit = layoutAudit;
  window.READY = true;

  return { seek, duration, fps, layoutAudit };
}
