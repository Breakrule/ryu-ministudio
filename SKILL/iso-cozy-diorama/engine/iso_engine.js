/**
 * iso_engine.js — Deterministic Three.js r187 Orthographic Isometric Diorama Engine
 * Package: Mini Studio / iso-cozy-diorama (100% offline, 1080x1920 @ 30fps)
 *
 * Exposes the Mini Studio deterministic render contract:
 *   window.DUR, window.FPS, window.seek(t), window.READY, window.__collisionAudit()
 */

import * as THREE from 'three';
import { buildCozyRoom } from './iso_rooms.js';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(u) {
  return 1 - Math.pow(1 - u, 3);
}

/**
 * Analytical underdamped spring overshoot (100% deterministic function of u in [0, 1])
 */
function evalSpringPop(u) {
  if (u <= 0) return 0.001;
  if (u >= 0.985) return 1.0;
  const decay = Math.exp(-6.8 * u);
  const osc = Math.cos(u * Math.PI * 2.45);
  return Math.max(0.001, 1.0 - decay * osc);
}

/**
 * Soft radial shadow halo beneath floating cutaway slab
 */
function createFloatingShadowPlane() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(4, 7, 15, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 10, 22, 0.34)');
  grad.addColorStop(1, 'rgba(6, 10, 22, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 8.8), mat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(0, -0.82, 0);
  return plane;
}

/**
 * Group word-level timestamps into punchy 2–3 word kinetic caption cues
 */
function buildCaptionCues(words, maxWords = 3) {
  if (!Array.isArray(words) || words.length === 0) return [];
  const cues = [];
  let i = 0;
  while (i < words.length) {
    let chunk = words.slice(i, i + maxWords);
    for (let k = 0; k < chunk.length; k++) {
      const txt = String(chunk[k].w || chunk[k].word || '');
      if (/[.!?,;:]$/.test(txt) && k >= 1) {
        chunk = chunk.slice(0, k + 1);
        break;
      }
    }
    i += chunk.length;
    const start = Number(chunk[0].start ?? chunk[0].t ?? 0);
    const end = Math.max(Number(chunk[chunk.length - 1].end ?? start + 0.42), start + 0.36);
    cues.push({
      start,
      end,
      words: chunk.map((w) => ({
        text: String(w.w || w.word || ''),
        start: Number(w.start ?? w.t ?? start),
        end: Number(w.end ?? end),
      })),
    });
  }
  return cues;
}

export function initIsoDiorama(config = {}) {
  const W = Number(config.width || 1080);
  const H = Number(config.height || 1920);
  const FPS = Number(config.fps || 30);
  const DUR = Number(config.duration || 12.0);
  const presetName = config.preset || 'rainy-coder-loft';
  const loop = config.loop !== false;

  const stage = document.getElementById('stage');
  stage.style.width = `${W}px`;
  stage.style.height = `${H}px`;

  // WebGLRenderer with ACES tone mapping + 2048x2048 PCFSoftShadowMap
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  stage.insertBefore(renderer.domElement, stage.firstChild);

  const scene = new THREE.Scene();

  // Build selected modular cozy room preset
  const room = buildCozyRoom(presetName, config.assemblySchedule || {});
  const preset = room.preset;
  scene.add(room.root);
  scene.add(createFloatingShadowPlane());

  // Apply harmonious preset backdrop gradient behind transparent WebGL canvas
  const bgEl = document.getElementById('backdrop');
  if (bgEl) {
    bgEl.style.background = `
      radial-gradient(ellipse 75% 44% at 50% 53%, ${preset.accentHex}24 0%, ${preset.coolAccentHex}12 42%, transparent 74%),
      linear-gradient(180deg, ${preset.backdropTop} 0%, ${preset.backdropMid} 52%, ${preset.backdropBot} 100%)
    `;
  }

  // Apply preset accent CSS variable
  document.documentElement.style.setProperty('--iso-accent', config.accent || preset.accentHex);
  document.documentElement.style.setProperty('--iso-cool', preset.coolAccentHex);

  // Studio + Practical Lighting Rig
  const ambient = new THREE.AmbientLight(preset.ambientHex, preset.ambientIntensity);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiIntensity);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(preset.keyHex, preset.keyIntensity);
  keyLight.position.set(preset.keyPos[0], preset.keyPos[1], preset.keyPos[2]);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 1.0;
  keyLight.shadow.camera.far = 26.0;
  const sBounds = 5.4;
  keyLight.shadow.camera.left = -sBounds;
  keyLight.shadow.camera.right = sBounds;
  keyLight.shadow.camera.top = sBounds;
  keyLight.shadow.camera.bottom = -sBounds;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(preset.fillHex, preset.fillIntensity);
  fillLight.position.set(preset.fillPos[0], preset.fillPos[1], preset.fillPos[2]);
  scene.add(fillLight);

  // Architectural Orthographic Isometric Camera
  const aspect = W / H;
  const baseHalfW = Number(config.cameraHalfWidth || 4.55);
  const baseHalfH = baseHalfW / aspect;
  const camera = new THREE.OrthographicCamera(
    -baseHalfW,
    baseHalfW,
    baseHalfH,
    -baseHalfH,
    0.1,
    60
  );

  const camRadius = 14.5;
  const baseAzimuth = Math.PI * 0.25; // Classic 45° isometric corner view
  const camElevY = 12.2;              // ~31° cozy architectural pitch
  const lookTarget = new THREE.Vector3(0.0, Number(config.lookAtY ?? 1.08), 0.0);

  // Safe-zone UI elements
  const eyebrowEl = document.getElementById('hud-eyebrow');
  const hookEl = document.getElementById('hud-hook');
  const calloutCard = document.getElementById('callout-card');
  const calloutTag = document.getElementById('callout-tag');
  const calloutTitle = document.getElementById('callout-title');
  const calloutMeta = document.getElementById('callout-meta');
  const progressBar = document.getElementById('progress-fill');
  const captionBox = document.getElementById('caption-box');

  if (eyebrowEl) {
    eyebrowEl.textContent = config.eyebrow || `${preset.name.toUpperCase()} · ${preset.areaLabel}`;
  }
  if (hookEl) {
    hookEl.textContent = config.hookHeadline || `BUILDING A ${preset.name.toUpperCase()}`;
  }

  const callouts = Array.isArray(config.callouts) ? config.callouts : [];
  const words = Array.isArray(config.words) ? config.words : [];
  const captionCues = buildCaptionCues(words, 3);

  const sortedItems = [...room.assemblyItems].sort((a, b) => a.assembleAt - b.assembleAt);
  const maxAssembleEnd = sortedItems.reduce((m, it) => Math.max(m, it.assembleAt + it.duration), 1.0);

  /**
   * Core Deterministic Frame Evaluation (`window.seek(t)`)
   */
  function seek(tRaw) {
    const t = clamp(Number(tRaw) || 0, 0, DUR);
    const norm = DUR > 0 ? t / DUR : 0;

    // 1. Subtle orthographic camera orbit & zoom breathing
    const orbitPhase = loop ? norm * Math.PI * 2 : norm * Math.PI * 1.4;
    const orbitAmp = Number(config.orbitAmp ?? 0.068); // ±3.9° subtle architectural breathe
    const az = baseAzimuth + Math.sin(orbitPhase) * orbitAmp;
    const elev = camElevY + Math.cos(orbitPhase) * 0.35;
    camera.position.set(
      Math.cos(az) * camRadius,
      elev,
      Math.sin(az) * camRadius
    );
    camera.lookAt(lookTarget);

    // Subtle zoom breathing (zooms gently in as room comes alive, returns on loop)
    const zoomCurve = loop
      ? 0.96 + 0.065 * Math.sin(norm * Math.PI)
      : 0.95 + 0.075 * easeOutCubic(clamp(norm * 1.15, 0, 1));
    camera.zoom = zoomCurve;
    camera.updateProjectionMatrix();

    // 2. Snap-in Spring Furniture Assembly + Practical Lamp Ignition
    let latestActiveItem = sortedItems[0];
    let assembledCount = 0;

    for (const item of sortedItems) {
      const localT = t - item.assembleAt;
      if (localT < 0) {
        item.group.visible = false;
        item.group.scale.setScalar(0.001);
        item.group.position.copy(item.targetPos);
        if (item.lampData) {
          for (const l of item.lampData.lights) l.light.intensity = 0;
          for (const h of item.lampData.halos) h.uniforms.uPower.value = 0;
          for (const b of item.lampData.bulbs) b.mat.emissiveIntensity = 0;
        }
        continue;
      }

      item.group.visible = true;
      latestActiveItem = item;
      const u = clamp(localT / Math.max(0.08, item.duration), 0, 1);
      if (u >= 0.9) assembledCount++;

      const spring = evalSpringPop(u);
      const dropY = item.dropHeight * (1 - easeOutCubic(u));

      // Gentle squash-and-stretch settle during landing
      const squash = u < 0.85 ? Math.sin(u * Math.PI * 2.2) * Math.exp(-5.0 * u) * 0.07 : 0;
      item.group.scale.set(
        item.targetScale.x * spring * (1 + squash),
        item.targetScale.y * spring * (1 - squash * 0.8),
        item.targetScale.z * spring * (1 + squash)
      );
      item.group.position.set(
        item.targetPos.x,
        item.targetPos.y + dropY,
        item.targetPos.z
      );

      // Practical lamp / glowing monitor ignition + subtle warm filament flicker
      if (item.lampData) {
        const onAt = item.lampOnAt !== null ? item.lampOnAt : item.assembleAt + item.duration * 0.6;
        const onU = clamp((t - onAt) / 0.28, 0, 1);
        const warmBreath = 1.0 + 0.028 * Math.sin(t * 5.3 + item.assembleAt) + 0.014 * Math.sin(t * 11.9);
        const power = easeOutCubic(onU) * warmBreath;
        for (const l of item.lampData.lights) l.light.intensity = l.baseIntensity * power;
        for (const h of item.lampData.halos) h.uniforms.uPower.value = power;
        for (const b of item.lampData.bulbs) b.mat.emissiveIntensity = b.baseEmissive * power;
      }
    }

    // 3. Living Shaders (Rainy window droplets/bokeh + Monitor scrolling code)
    for (const sh of room.shaders) {
      if (sh.uniforms && sh.uniforms.uTime) {
        sh.uniforms.uTime.value = t;
      }
    }

    // 4. Exterior 3D Falling Rain Streaks
    for (const r of room.rainStreaks) {
      const cycle = (t * r.speed + r.phase) % 1.0;
      r.mesh.position.set(
        r.x - cycle * 0.14,
        r.height * 0.5 - cycle * r.height,
        r.z
      );
    }

    // 5. Rising Animated Steam Wisps (Ceramic Mug / Ramen Broth Pot)
    for (const st of room.steamParticles) {
      const cycle = (t * 0.42 + st.phase) % 1.0;
      const y = st.baseY + cycle * st.maxHeight;
      const curlX = Math.sin(cycle * Math.PI * 2.5 + st.driftSeed) * (0.025 + cycle * 0.055);
      const curlZ = Math.cos(cycle * Math.PI * 2.0 + st.driftSeed) * (0.02 + cycle * 0.045);
      st.mesh.position.set(curlX, y, curlZ);
      const puffScale = 0.55 + cycle * 1.35;
      st.mesh.scale.setScalar(puffScale);
      const alpha = Math.sin(cycle * Math.PI) * 0.34;
      st.mat.opacity = alpha;
    }

    // 6. Floating Ambient Warm Dust Motes
    for (const dm of room.dustMotes) {
      dm.mesh.position.set(
        dm.base[0] + Math.sin(t * 0.65 + dm.seed) * 0.16,
        dm.base[1] + Math.cos(t * 0.52 + dm.seed * 1.3) * 0.14,
        dm.base[2] + Math.sin(t * 0.48 + dm.seed * 0.7) * 0.15
      );
      dm.mat.opacity = 0.12 + 0.14 * (0.5 + 0.5 * Math.sin(t * 1.9 + dm.seed));
    }

    // 7. Safe-Zone Editorial Callouts & Kinetic Captions
    const activeCaption = captionCues.find((c) => t >= c.start && t <= c.end);
    if (captionBox) {
      if (activeCaption) {
        captionBox.style.display = 'flex';
        captionBox.innerHTML = activeCaption.words
          .map((w) => {
            const isNow = t >= w.start && t <= w.end;
            return `<span class="cap-word${isNow ? ' active' : ''}">${w.text.replace(/</g, '&lt;')}</span>`;
          })
          .join(' ');
      } else {
        captionBox.style.display = 'none';
        captionBox.innerHTML = '';
      }
    }

    if (calloutCard) {
      // If active kinetic caption occupies bottom safe slot, dock callout softly hidden so ZERO text collides
      calloutCard.style.opacity = activeCaption ? '0' : '1';
      const activeCallout = callouts.find((c) => t >= c.start && t <= c.end);
      const stepNum = String(Math.min(sortedItems.length, assembledCount + 1)).padStart(2, '0');
      const totalStr = String(sortedItems.length).padStart(2, '0');
      const pct = clamp((t / Math.max(0.5, maxAssembleEnd)) * 100, 4, 100);

      if (calloutTag) {
        calloutTag.textContent = activeCallout?.tag || `BUILD ${stepNum} / ${totalStr}`;
      }
      if (calloutTitle) {
        calloutTitle.textContent = activeCallout?.title || (latestActiveItem ? latestActiveItem.label : preset.name.toUpperCase());
      }
      if (calloutMeta) {
        calloutMeta.textContent = activeCallout?.meta || preset.areaLabel;
      }
      if (progressBar) {
        progressBar.style.width = `${pct.toFixed(1)}%`;
      }
    }

    // Subtle hook fade/presence (always legible from Frame 0!)
    if (hookEl && config.hookEnd && t > config.hookEnd) {
      const fadeOut = clamp(1 - (t - config.hookEnd) / 0.45, 0.88, 1.0);
      hookEl.style.opacity = String(fadeOut);
    }

    renderer.render(scene, camera);
  }

  /**
   * Real Three.js Box3 Collision Audit across floor-level solid furniture
   */
  function collisionAudit() {
    // Evaluate at fully assembled timestamp first
    const prevVisible = room.assemblyItems.map((it) => ({
      v: it.group.visible,
      p: it.group.position.clone(),
      s: it.group.scale.clone(),
    }));

    for (const it of room.assemblyItems) {
      it.group.visible = true;
      it.group.position.copy(it.targetPos);
      it.group.scale.copy(it.targetScale);
    }
    scene.updateMatrixWorld(true);

    const boxes = room.colliders.map((c) => {
      const b = new THREE.Box3().setFromObject(c.group);
      // Slight 0.025 tolerance for flush floor touch / bevel margin
      b.expandByScalar(-0.025);
      return { id: c.id, box: b };
    });

    const overlaps = [];
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        if (boxes[i].box.intersectsBox(boxes[j].box)) {
          overlaps.push({ a: boxes[i].id, b: boxes[j].id });
        }
      }
    }

    // Restore previous state
    room.assemblyItems.forEach((it, idx) => {
      it.group.visible = prevVisible[idx].v;
      it.group.position.copy(prevVisible[idx].p);
      it.group.scale.copy(prevVisible[idx].s);
    });
    return overlaps;
  }

  window.DUR = DUR;
  window.FPS = FPS;
  window.seek = seek;
  window.__collisionAudit = collisionAudit;
  window.READY = document.fonts.ready.then(() => {
    seek(0);
    return true;
  });

  return { scene, camera, renderer, room, seek, collisionAudit };
}
