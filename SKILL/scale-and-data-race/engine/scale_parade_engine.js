/**
 * Mini Studio — Mode B: 3D Logarithmic Scale Parade Engine (`scale_parade_engine.js`)
 * 1080x1920 @ 60fps | 100% Offline Three.js r187 + Projected Canvas2D Laser Caliper HUD
 * Deterministic `window.seek(t)`
 *
 * Features:
 * - True continuous logarithmic zoom (`S(t) = s0 * (s1/s0)^u`) in floating-origin normalized
 *   render space so 24-bit depth precision and 2048x2048 PCFSoftShadowMap stay razor-sharp from
 *   1.7m (human) to 8,849m (Everest) to 6,371 km (planetary curvature horizon).
 * - Custom GLSL decade-crossfading infinite studio measurement grid + Rayleigh atmospheric limb.
 * - Handcrafted procedural 3D architectural/cosmic landmarks (zero lazy boxes).
 * - 3D-projected glowing height/length laser caliper, live scale multiplier readout, log10 ruler,
 *   and kinetic captions strictly inside Unified 9:16 Safe Zone (x:60..885, y:250..1500).
 */

import * as THREE from 'three';

const SAFE = Object.freeze({ left: 60, right: 885, top: 250, bottom: 1500 });

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(u) {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
}

function smootherstep(u) {
  const x = clamp(u, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

function expLerp(a, b, u) {
  const la = Math.log(Math.max(1e-5, a));
  const lb = Math.log(Math.max(1e-5, b));
  return Math.exp(lerp(la, lb, clamp(u, 0, 1)));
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

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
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

function formatMultiplier(mult) {
  if (mult >= 1_000_000) return `${(mult / 1_000_000).toFixed(2)}M×`;
  if (mult >= 10_000) return `${Math.round(mult).toLocaleString('en-US')}×`;
  if (mult >= 100) return `${Math.round(mult).toLocaleString('en-US')}×`;
  if (mult >= 10) return `${mult.toFixed(1)}×`;
  return `${mult.toFixed(2)}×`;
}

// ---------------------------------------------------------------------------
// PROCEDURAL TEXTURES & CUSTOM SHADERS
// ---------------------------------------------------------------------------

function makeTowerFacadeTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#1E293B';
  g.fillRect(0, 0, 256, 512);

  // Curtain-wall glass rows with seeded lit amber & cyan interior floors
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 0; y < 512; y += 8) {
    const isSkyLobby = y % 64 === 0;
    for (let x = 0; x < 256; x += 8) {
      const r = rand();
      if (isSkyLobby) {
        g.fillStyle = r > 0.2 ? '#7DD3FC' : '#FDE68A';
      } else if (r > 0.72) {
        g.fillStyle = r > 0.88 ? '#FCD34D' : '#38BDF8';
      } else {
        g.fillStyle = r > 0.35 ? '#334155' : '#1E293B';
      }
      g.fillRect(x + 1, y + 1, 6, 5);
    }
    // Silver spandrel beam
    g.fillStyle = 'rgba(203, 213, 225, 0.32)';
    g.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEarthTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#0C4A6E');
  grad.addColorStop(0.5, '#075985');
  grad.addColorStop(1, '#0F172A');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);

  // Subtle continental & cloud bands
  let s = 1337;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < 42; i++) {
    const cx = rnd() * 512;
    const cy = 24 + rnd() * 208;
    const rx = 25 + rnd() * 68;
    const ry = 8 + rnd() * 22;
    g.fillStyle = i % 3 === 0 ? 'rgba(52, 211, 153, 0.16)' : 'rgba(224, 242, 254, 0.24)';
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, (rnd() - 0.5) * 0.4, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeInfiniteLogGridMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uScale: { value: 2.5 },
      uCamX: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uAccent: { value: new THREE.Color('#38BDF8') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uScale;
      uniform float uCamX;
      uniform float uOpacity;
      uniform vec3 uAccent;
      varying vec3 vWorldPos;

      float gridLine(vec2 coord, float cell) {
        vec2 p = coord / cell;
        vec2 grid = abs(fract(p - 0.5) - 0.5) / max(fwidth(p), vec2(0.0005));
        float line = min(grid.x, grid.y);
        return 1.0 - clamp(line, 0.0, 1.0);
      }

      void main() {
        // Reconstruct true physical XZ meters so grid scrolls authentically with camera pull-back
        vec2 physXZ = vec2(vWorldPos.x * uScale + uCamX, vWorldPos.z * uScale);

        float logS = log(max(uScale, 0.05)) / log(10.0);
        float basePow = floor(logS);
        float fracPow = fract(logS);

        float cellFine = pow(10.0, basePow - 1.0);
        float cellMed  = pow(10.0, basePow);
        float cellMaj  = pow(10.0, basePow + 1.0);

        float gFine = gridLine(physXZ, cellFine) * (1.0 - fracPow) * 0.36;
        float gMed  = gridLine(physXZ, cellMed)  * 0.55;
        float gMaj  = gridLine(physXZ, cellMaj)  * (0.35 + 0.55 * fracPow);

        // Runway centerline along Z = 0
        float zLine = 1.0 - clamp(abs(vWorldPos.z) / max(fwidth(vWorldPos.z) * 2.2, 0.002), 0.0, 1.0);

        float dist = length(vWorldPos.xz);
        float radialFade = smoothstep(26.0, 2.5, dist);

        vec3 baseCol = vec3(0.05, 0.09, 0.17);
        vec3 lineCol = mix(vec3(0.32, 0.48, 0.68), uAccent, 0.42);
        float intensity = clamp(gFine + gMed + gMaj, 0.0, 1.0);

        vec3 col = mix(baseCol, lineCol, intensity);
        col = mix(col, uAccent * 1.25, zLine * 0.65);

        float alpha = (0.78 * radialFade) * uOpacity;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

function makeAtmosphereMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uIntensity: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = pow(clamp(1.0 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 2.8);
        vec3 col = mix(vec3(0.18, 0.62, 1.0), vec3(0.68, 0.92, 1.0), rim);
        gl_FragColor = vec4(col, rim * 0.92 * uIntensity);
      }
    `,
  });
}

// ---------------------------------------------------------------------------
// HANDCRAFTED PROCEDURAL 3D LANDMARKS (unit normalized height/span = 1.0)
// ---------------------------------------------------------------------------

function setShadow(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return obj;
}

function buildHuman() {
  // Canonical height = 1.0 (maps to 1.7m)
  const g = new THREE.Group();
  const suitMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.52, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65, metalness: 0.15 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // Grounded meter disc plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.27, 0.032, 32),
    new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.4, metalness: 0.4 })
  );
  plinth.position.y = 0.016;
  g.add(plinth);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.008, 12, 40), accentMat);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.032;
  g.add(ring);

  // Boots & Legs
  [-0.072, 0.072].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.36, 8, 14), darkMat);
    leg.position.set(lx, 0.25, 0);
    g.add(leg);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.14), darkMat);
    boot.position.set(lx, 0.052, 0.025);
    g.add(boot);
  });

  // Pelvis & Torso Jacket
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.10, 16), darkMat);
  hips.position.y = 0.47;
  g.add(hips);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.108, 0.29, 18), suitMat);
  torso.position.y = 0.655;
  g.add(torso);

  // Shoulder collar trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 10, 24), accentMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 0.79;
  g.add(collar);

  // Arms
  [-1, 1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.28, 8, 12), suitMat);
    arm.position.set(side * 0.175, 0.62, 0);
    arm.rotation.z = side * 0.12;
    g.add(arm);
  });

  // Neck & Head + Visor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.055, 12), darkMat);
  neck.position.y = 0.825;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 22, 18), suitMat);
  head.scale.set(0.92, 1.06, 0.96);
  head.position.y = 0.905;
  g.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.042, 0.06), accentMat);
  visor.position.set(0, 0.915, 0.072);
  g.add(visor);

  return setShadow(g);
}

function buildCityBus() {
  // Canonical length = 1.0 (maps to 12.0m length; height 0.275 = 3.3m, width 0.212 = 2.55m)
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.36, metalness: 0.18 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.45, metalness: 0.10 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0B1324',
    emissive: '#1E3A5F',
    emissiveIntensity: 0.35,
    roughness: 0.15,
    metalness: 0.65,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65, metalness: 0.25 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.28, metalness: 0.78 });
  const headLightMat = new THREE.MeshStandardMaterial({ color: '#FEF9C3', emissive: '#FDE047', emissiveIntensity: 1.4 });
  const tailLightMat = new THREE.MeshStandardMaterial({ color: '#FB7185', emissive: '#E11D48', emissiveIntensity: 1.2 });

  // Lower chassis & main body
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.075, 0.205), trimMat);
  chassis.position.y = 0.068;
  g.add(chassis);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.185, 0.212), bodyMat);
  body.position.y = 0.165;
  g.add(body);

  // Roof cap + EV battery & HVAC pods
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.024, 0.204), roofMat);
  roof.position.y = 0.264;
  g.add(roof);

  [-0.24, 0.08].forEach((px) => {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.028, 0.14), roofMat);
    pod.position.set(px, 0.282, 0);
    g.add(pod);
  });

  // Recessed wrap-around panoramic tinted windows
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.095, 0.218), glassMat);
  sideWin.position.set(0.01, 0.195, 0);
  g.add(sideWin);

  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.115, 0.185), glassMat);
  frontWin.position.set(-0.492, 0.192, 0);
  g.add(frontWin);

  // Subtle vertical window mullions
  for (let i = -3; i <= 3; i++) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.10, 0.222), trimMat);
    post.position.set(i * 0.125, 0.195, 0);
    g.add(post);
  }

  // Headlights (left front) & taillights (right rear)
  [-0.065, 0.065].forEach((lz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.036), headLightMat);
    hl.position.set(-0.495, 0.095, lz);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.028), tailLightMat);
    tl.position.set(0.495, 0.105, lz);
    g.add(tl);
  });

  // 4 Wheels with metallic hubs
  const wheelGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.032, 20);
  const rimGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.035, 16);
  [-0.31, 0.30].forEach((wx) => {
    [-0.102, 0.102].forEach((wz) => {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.rotation.x = Math.PI * 0.5;
      wheel.position.set(wx, 0.044, wz);
      g.add(wheel);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(wx, 0.044, wz);
      g.add(rim);
    });
  });

  return setShadow(g);
}

function buildRocket() {
  // Canonical height = 1.0 (maps to 120m Heavy-Lift Orbital Vehicle)
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.32, metalness: 0.72 });
  const darkCarbon = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.55, metalness: 0.35 });
  const whiteCeramic = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.42, metalness: 0.12 });
  const gantryMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.55, metalness: 0.42 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#FDBA74',
    emissive: '#F97316',
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Launch pad concrete apron
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.028, 24), darkCarbon);
  pad.position.y = 0.014;
  g.add(pad);

  // Clustered Engine Skirt & Pre-ignition amber core glow
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.042, 20), darkCarbon);
  skirt.position.y = 0.048;
  g.add(skirt);

  const glowCore = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.024, 16), glowMat);
  glowCore.position.y = 0.032;
  g.add(glowCore);

  // Stage 1 Heavy Booster
  const stage1 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.52, 24), steelMat);
  stage1.position.y = 0.325;
  g.add(stage1);

  // 4 Folded Aero Legs & Grid Fins
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) * 0.5 + Math.PI * 0.25;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.12, 0.012), darkCarbon);
    leg.position.set(Math.cos(a) * 0.048, 0.11, Math.sin(a) * 0.048);
    leg.rotation.y = -a;
    g.add(leg);

    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.024, 0.008), darkCarbon);
    fin.position.set(Math.cos(a) * 0.056, 0.54, Math.sin(a) * 0.056);
    fin.rotation.y = -a;
    g.add(fin);
  }

  // Hot-staging Interstage Ring
  const interstage = new THREE.Mesh(new THREE.CylinderGeometry(0.0435, 0.0435, 0.042, 24), darkCarbon);
  interstage.position.y = 0.602;
  g.add(interstage);

  // Stage 2 Upper Ship & Heatshield Stripe
  const stage2 = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.24, 24), whiteCeramic);
  stage2.position.y = 0.742;
  g.add(stage2);

  // Aerodynamic Nose Cone Ogive
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.145, 24), whiteCeramic);
  nose.position.y = 0.932;
  g.add(nose);

  // Forward Aero Flaps
  [-1, 1].forEach((side) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.065, 0.009), darkCarbon);
    flap.position.set(side * 0.048, 0.87, 0);
    g.add(flap);
    const aft = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.085, 0.009), darkCarbon);
    aft.position.set(side * 0.052, 0.67, 0);
    g.add(aft);
  });

  // Launch Umbilical Gantry Tower beside Rocket
  const gantry = new THREE.Group();
  gantry.position.set(0.115, 0, -0.02);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.86, 0.032), gantryMat);
  mast.position.y = 0.43;
  gantry.add(mast);
  [0.24, 0.48, 0.72].forEach((ay) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.014, 0.018), darkCarbon);
    arm.position.set(-0.042, ay, 0);
    gantry.add(arm);
  });
  g.add(gantry);

  // Soft Cryo-vapor Vent Ring near launch pad
  const vapor = new THREE.Mesh(
    new THREE.TorusGeometry(0.095, 0.018, 10, 24),
    new THREE.MeshStandardMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.45, roughness: 0.95 })
  );
  vapor.rotation.x = Math.PI * 0.5;
  vapor.position.y = 0.045;
  vapor.name = 'cryo_vapor';
  g.add(vapor);

  return setShadow(g);
}

function buildMegatower(facadeTex) {
  // Canonical height = 1.0 (maps to 828m Spiraling Y-Plan Supertall Megatower)
  const g = new THREE.Group();
  const glassMat = new THREE.MeshStandardMaterial({
    map: facadeTex,
    emissiveMap: facadeTex,
    emissive: new THREE.Color('#7DD3FC'),
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.65,
  });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.28, metalness: 0.82 });
  const podiumMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.55, metalness: 0.25 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#FB7185',
    emissive: '#F43F5E',
    emissiveIntensity: 2.2,
  });

  // Landscaped Architectural Podium Base
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.032, 6), podiumMat);
  podium.position.y = 0.016;
  g.add(podium);

  // Central Hexagonal Core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.056, 0.78, 6), glassMat);
  core.position.y = 0.40;
  g.add(core);

  // 3 Spiraling Y-Plan Terraced Wings with stepped architectural setbacks
  const wingHeights = [
    [0.24, 0.44, 0.63],
    [0.19, 0.38, 0.56],
    [0.14, 0.31, 0.49],
  ];
  for (let w = 0; w < 3; w++) {
    const angle = (w * Math.PI * 2) / 3 + 0.35;
    wingHeights[w].forEach((wh, tierIdx) => {
      const dist = 0.088 - tierIdx * 0.024;
      const rad = 0.034 - tierIdx * 0.0065;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.88, rad, wh, 12), glassMat);
      seg.position.set(Math.cos(angle) * dist, wh * 0.5 + 0.02, Math.sin(angle) * dist);
      g.add(seg);

      // Metallic architectural terrace crown cap
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.92, rad * 0.92, 0.006, 12), silverMat);
      cap.position.set(Math.cos(angle) * dist, wh + 0.022, Math.sin(angle) * dist);
      g.add(cap);
    });
  }

  // Tapered Upper Lantern & Spire Needle (0.76 -> 1.0)
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.024, 0.12, 12), silverMat);
  lantern.position.y = 0.82;
  g.add(lantern);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0075, 0.14, 10), silverMat);
  spire.position.y = 0.93;
  g.add(spire);

  // Glowing Aviation Beacon at 1.00 apex
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.009, 12, 12), beaconMat);
  beacon.position.y = 0.996;
  beacon.name = 'aviation_beacon';
  g.add(beacon);

  return setShadow(g);
}

function buildMountain() {
  // Canonical height = 1.0 (maps to 8,849m Mount Everest faceted alpine massif)
  const g = new THREE.Group();
  const seg = 52;
  const width = 2.65;
  const depth = 2.15;
  const geo = new THREE.PlaneGeometry(width, depth, seg, seg);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cDarkRock = new THREE.Color('#1E293B');
  const cSlate = new THREE.Color('#475569');
  const cIce = new THREE.Color('#BAE6FD');
  const cSnow = new THREE.Color('#F8FAFC');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Three dramatic Himalayan arête ridges converging at summit (0, 1.0, 0)
    const r = Math.sqrt(x * x * 0.92 + z * z * 1.18);
    const ang = Math.atan2(z, x);
    const ridge1 = Math.pow(Math.abs(Math.cos(ang * 1.5 - 0.35)), 2.2) * 0.24;
    const ridge2 = Math.pow(Math.abs(Math.sin(ang * 2.5 + 0.8)), 3.0) * 0.11;

    // Secondary western shoulder (Lhotse/Nuptse silhouette companion peak)
    const rSub = Math.sqrt(Math.pow(x - 0.58, 2) * 1.6 + Math.pow(z + 0.18, 2) * 1.9);
    const subPeak = Math.max(0, 0.72 - rSub * 0.92);

    // Deterministic ridged alpine micro-noise
    const n1 = Math.sin(x * 7.3 + z * 5.1) * Math.cos(z * 6.4 - x * 4.2);
    const n2 = Math.sin(x * 16.0 - z * 13.0) * 0.5;
    const ridged = (1 - Math.abs(n1)) * 0.055 + (1 - Math.abs(n2)) * 0.022;

    const mainCone = Math.max(0, 1.0 - r * (0.94 - ridge1 - ridge2));
    const shaped = Math.pow(mainCone, 1.18);
    let h = Math.max(shaped, Math.pow(subPeak, 1.25));
    if (h > 0.02) h += ridged * clamp(h * 1.4, 0, 1);

    // Smooth skirt blend cleanly to y = 0 at perimeter
    const edgeMask = smoothstep(clamp(1.0 - Math.max(Math.abs(x) / (width * 0.48), Math.abs(z) / (depth * 0.48)), 0, 1));
    h = clamp(h * edgeMask, 0, 1.0);
    pos.setY(i, h);

    // Alpine altitude shading: obsidian foothills -> slate cliffs -> glacial cyan-snow summit
    const snowLine = 0.56 + 0.08 * Math.sin(ang * 4.0 + x * 6.0);
    if (h < 0.26) {
      tmp.copy(cDarkRock).lerp(cSlate, h / 0.26);
    } else if (h < snowLine) {
      tmp.copy(cSlate).lerp(cIce, ((h - 0.26) / Math.max(0.05, snowLine - 0.26)) * 0.42);
    } else {
      const su = clamp((h - snowLine) / (1.0 - snowLine), 0, 1);
      tmp.copy(cIce).lerp(cSnow, smoothstep(su));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  // Re-normalize exact apex to 1.000 so laser caliper hits summit pixel-perfectly
  let peakY = 0.001;
  for (let i = 0; i < pos.count; i++) peakY = Math.max(peakY, pos.getY(i));
  for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) / peakY);

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mtMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mtMat);
  g.add(mesh);

  // Lenticular summit cloud collar drifting near 7,500m
  const cloudGroup = new THREE.Group();
  cloudGroup.name = 'summit_clouds';
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#F1F5F9',
    transparent: true,
    opacity: 0.55,
    roughness: 0.95,
  });
  [
    [0.24, 0.78, 0.22, 0.28, 0.032, 0.14],
    [-0.30, 0.68, 0.16, 0.34, 0.036, 0.16],
    [0.12, 0.86, -0.18, 0.22, 0.025, 0.11],
  ].forEach(([cx, cy, cz, sx, sy, sz]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), cloudMat);
    puff.scale.set(sx, sy, sz);
    puff.position.set(cx, cy, cz);
    cloudGroup.add(puff);
  });
  g.add(cloudGroup);

  return setShadow(g);
}

// ---------------------------------------------------------------------------
// MAIN SCALE PARADE ENGINE
// ---------------------------------------------------------------------------

export function createScaleParadeEngine(stageEl, config, externalWords = []) {
  const W = Number(config.width || 1080);
  const H = Number(config.height || 1920);
  const FPS = Number(config.fps || 60);
  const DUR = Number(config.duration || 14.0);

  stageEl.innerHTML = '';
  stageEl.style.width = `${W}px`;
  stageEl.style.height = `${H}px`;
  stageEl.style.position = 'relative';
  stageEl.style.overflow = 'hidden';
  stageEl.style.background = '#050914';

  // Layer 1: Three.js WebGL Canvas
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  stageEl.appendChild(renderer.domElement);

  // Layer 2: Crisp Vector HUD + Projected 3D Laser Caliper Canvas2D
  const hudCanvas = document.createElement('canvas');
  hudCanvas.width = W;
  hudCanvas.height = H;
  hudCanvas.style.position = 'absolute';
  hudCanvas.style.inset = '0';
  hudCanvas.style.width = '100%';
  hudCanvas.style.height = '100%';
  hudCanvas.style.pointerEvents = 'none';
  stageEl.appendChild(hudCanvas);
  const hctx = hudCanvas.getContext('2d');

  // Parse landmarks
  const landmarks = (config.landmarks || []).map((lm, idx) => ({
    id: lm.id || `lm_${idx}`,
    kind: lm.kind || 'human',
    name: lm.name || 'Landmark',
    sizeMeters: Number(lm.sizeMeters || 1.7),
    frameMeters: Number(lm.frameMeters || (Number(lm.sizeMeters || 1.7) * 1.45)),
    physX: Number(lm.physX ?? 0),
    tFocus: Number(lm.tFocus ?? (idx * (DUR / Math.max(1, (config.landmarks || []).length)))),
    measureAxis: lm.measureAxis || 'height', // 'height' | 'length' | 'curvature'
    metricLabel: lm.metricLabel || `${lm.sizeMeters} m`,
    imperialLabel: lm.imperialLabel || '',
    note: lm.note || '',
    accent: lm.accent || '#38BDF8',
    multiplierOverride: lm.multiplierOverride ? Number(lm.multiplierOverride) : null,
  })).sort((a, b) => a.tFocus - b.tFocus);

  const baseRefMeters = Number(config.referenceMeters || landmarks[0]?.sizeMeters || 1.7);

  // Captions track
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

  // -------------------------------------------------------------------------
  // THREE.JS SCENE, LIGHTING, INFINITE LOG GRID & PLANETARY HORIZON
  // -------------------------------------------------------------------------
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#060B18');
  scene.fog = new THREE.FogExp2('#060B18', 0.032);

  const camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 140);

  // Editorial Studio Three-Point Lighting
  const hemi = new THREE.HemisphereLight('#BAE6FD', '#0F172A', 0.92);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.45);
  keyLight.position.set(4.5, 8.2, 5.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#38BDF8', 1.35);
  rimLight.position.set(-5.2, 4.2, -4.8);
  scene.add(rimLight);

  // Subtle shadow-catcher ground plane + infinite log grid overlay
  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(48, 48),
    new THREE.ShadowMaterial({ opacity: 0.42 })
  );
  shadowFloor.rotation.x = -Math.PI * 0.5;
  shadowFloor.position.y = 0.0005;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  const gridMat = makeInfiniteLogGridMaterial();
  const gridFloor = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), gridMat);
  gridFloor.rotation.x = -Math.PI * 0.5;
  gridFloor.position.y = 0;
  scene.add(gridFloor);

  // Planetary Curvature Horizon (emerges smoothly in stratospheric finale!)
  const planetGroup = new THREE.Group();
  const earthRadius = 11.5;
  const earthMesh = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius, 64, 48),
    new THREE.MeshStandardMaterial({
      map: makeEarthTexture(),
      roughness: 0.72,
      metalness: 0.08,
      emissive: '#075985',
      emissiveIntensity: 0.25,
    })
  );
  earthMesh.position.set(0, -earthRadius - 0.015, -1.2);
  planetGroup.add(earthMesh);

  const atmoMat = makeAtmosphereMaterial();
  const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(earthRadius * 1.032, 64, 48), atmoMat);
  atmoMesh.position.copy(earthMesh.position);
  planetGroup.add(atmoMesh);
  planetGroup.visible = false;
  scene.add(planetGroup);

  // Stratospheric Starfield (fades in as camera reaches high altitude)
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  let sSeed = 9001;
  const sRand = () => {
    sSeed = (sSeed * 1664525 + 1013904223) >>> 0;
    return sSeed / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = (sRand() - 0.5) * 2.2;
    const phi = 0.15 + sRand() * 1.15;
    const rad = 28 + sRand() * 16;
    starPos[i * 3] = Math.sin(theta) * rad;
    starPos[i * 3 + 1] = Math.sin(phi) * rad * 0.75 + 2.0;
    starPos[i * 3 + 2] = -Math.cos(theta) * rad;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#E0F2FE',
    size: 0.16,
    transparent: true,
    opacity: 0.0,
    sizeAttenuation: true,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Build Landmark 3D Meshes
  const facadeTex = makeTowerFacadeTexture();
  const meshMap = {};
  for (const lm of landmarks) {
    if (lm.kind === 'planet') continue;
    let obj;
    if (lm.kind === 'human') obj = buildHuman();
    else if (lm.kind === 'bus') obj = buildCityBus();
    else if (lm.kind === 'rocket') obj = buildRocket();
    else if (lm.kind === 'megatower') obj = buildMegatower(facadeTex);
    else if (lm.kind === 'mountain') obj = buildMountain();
    else obj = buildHuman();
    scene.add(obj);
    meshMap[lm.id] = obj;
  }

  // Interpolate continuous logarithmic camera scale S(t) and horizontal tracking X_cam(t)
  function sampleCameraState(t) {
    const ct = clamp(t, 0, DUR);
    if (!landmarks.length) {
      return { scale: 2.5, camX: 0, activeIdx: 0, segU: 0 };
    }
    if (ct <= landmarks[0].tFocus) {
      return { scale: landmarks[0].frameMeters, camX: landmarks[0].physX, activeIdx: 0, segU: 0 };
    }
    const lastIdx = landmarks.length - 1;
    if (ct >= landmarks[lastIdx].tFocus) {
      return {
        scale: landmarks[lastIdx].frameMeters,
        camX: landmarks[lastIdx].physX,
        activeIdx: lastIdx,
        segU: 1,
      };
    }

    let i0 = 0;
    for (let i = 0; i < lastIdx; i++) {
      if (ct >= landmarks[i].tFocus && ct <= landmarks[i + 1].tFocus) {
        i0 = i;
        break;
      }
    }
    const a = landmarks[i0];
    const b = landmarks[i0 + 1];
    const span = Math.max(0.01, b.tFocus - a.tFocus);
    const rawU = clamp((ct - a.tFocus) / span, 0, 1);

    // Micro-hold plateau at start of each landmark so viewer registers size, then smooth log glide!
    const holdFrac = 0.22;
    const glideU = rawU <= holdFrac ? 0 : smootherstep((rawU - holdFrac) / (1 - holdFrac));

    const scale = expLerp(a.frameMeters, b.frameMeters, glideU);
    // Log-coupled X tracking keeps previous smaller landmark neatly gliding left as next giant centers!
    const camX = lerp(a.physX, b.physX, glideU);
    const activeIdx = glideU < 0.52 ? i0 : i0 + 1;
    return { scale, camX, activeIdx, segU: glideU };
  }

  function projectToScreen(v3) {
    const p = v3.clone().project(camera);
    return {
      x: (p.x * 0.5 + 0.5) * W,
      y: (-p.y * 0.5 + 0.5) * H,
      z: p.z,
    };
  }

  let lastBoxes = [];

  function drawLaserCaliper(lm, scale, camX, t) {
    const accent = hexToRgb(lm.accent);
    const nx = (lm.physX - camX) / scale;
    const nSize = lm.sizeMeters / scale;

    hctx.save();
    if (lm.measureAxis === 'curvature') {
      // Glowing curved planetary horizon measurement arc inside showcase safe zone
      const cx = 472;
      const cy = 1780;
      const rad = 740;
      hctx.strokeStyle = rgbStr(accent, 0.88);
      hctx.lineWidth = 3;
      hctx.shadowColor = rgbStr(accent, 0.85);
      hctx.shadowBlur = 14;
      hctx.setLineDash([12, 8]);
      hctx.beginPath();
      hctx.arc(cx, cy, rad, -Math.PI * 0.65, -Math.PI * 0.35);
      hctx.stroke();
      hctx.setLineDash([]);
      hctx.shadowBlur = 0;

      // Floating planetary radius badge
      const badgeTxt = `${lm.metricLabel} · ${lm.name.toUpperCase()}`;
      hctx.font = '800 24px "JetBrains Mono", monospace';
      const bw = Math.min(760, hctx.measureText(badgeTxt).width + 36);
      const bx = clamp(cx - bw * 0.5, SAFE.left + 8, SAFE.right - bw - 8);
      const by = 990;
      roundRectPath(hctx, bx, by, bw, 46, 10);
      hctx.fillStyle = 'rgba(7, 12, 24, 0.90)';
      hctx.fill();
      hctx.lineWidth = 1.8;
      hctx.strokeStyle = rgbStr(accent, 0.85);
      hctx.stroke();
      hctx.fillStyle = '#F8FAFC';
      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';
      hctx.fillText(badgeTxt, bx + bw * 0.5, by + 23.5);
      hctx.restore();
      return;
    }

    if (lm.measureAxis === 'length') {
      // Horizontal laser caliper spanning 12m City Bus length just above roof
      const pL = projectToScreen(new THREE.Vector3(nx - nSize * 0.5, nSize * 0.33, 0));
      const pR = projectToScreen(new THREE.Vector3(nx + nSize * 0.5, nSize * 0.33, 0));
      const lx = clamp(Math.min(pL.x, pR.x), SAFE.left + 12, SAFE.right - 140);
      const rx = clamp(Math.max(pL.x, pR.x), lx + 90, SAFE.right - 12);
      const cy = clamp(Math.min(pL.y, pR.y) - 34, 540, 1180);

      // Glowing horizontal laser line
      hctx.strokeStyle = rgbStr(accent, 0.95);
      hctx.lineWidth = 2.8;
      hctx.shadowColor = rgbStr(accent, 0.85);
      hctx.shadowBlur = 12;
      hctx.beginPath();
      hctx.moveTo(lx, cy);
      hctx.lineTo(rx, cy);
      hctx.moveTo(lx, cy - 14);
      hctx.lineTo(lx, cy + 22);
      hctx.moveTo(rx, cy - 14);
      hctx.lineTo(rx, cy + 22);
      hctx.stroke();
      hctx.shadowBlur = 0;

      // Label tag centered above caliper
      const tag = `${lm.metricLabel} LENGTH`;
      hctx.font = '500 22px "JetBrains Mono", monospace';
      const tw = hctx.measureText(tag).width + 28;
      const tx = clamp((lx + rx - tw) * 0.5, SAFE.left + 8, SAFE.right - tw - 8);
      const ty = clamp(cy - 54, 520, 1120);
      roundRectPath(hctx, tx, ty, tw, 38, 9);
      hctx.fillStyle = 'rgba(7, 12, 24, 0.92)';
      hctx.fill();
      hctx.lineWidth = 1.6;
      hctx.strokeStyle = rgbStr(accent, 0.9);
      hctx.stroke();
      hctx.fillStyle = '#F8FAFC';
      hctx.textAlign = 'center';
      hctx.textBaseline = 'middle';
      hctx.fillText(tag, tx + tw * 0.5, ty + 19.5);
      hctx.restore();
      return;
    }

    // Default: Vertical glowing height laser caliper projecting exact 3D base -> apex!
    const pBase = projectToScreen(new THREE.Vector3(nx, 0, 0));
    const pTop = projectToScreen(new THREE.Vector3(nx, nSize, 0));
    const topY = clamp(pTop.y, 535, 1120);
    const botY = clamp(pBase.y, topY + 65, 1225);
    const laserX = clamp(pTop.x + 150, SAFE.left + 280, SAFE.right - 165);

    // Subtle horizontal leader ticks from object top & base to laser shaft
    hctx.strokeStyle = rgbStr(accent, 0.45);
    hctx.lineWidth = 1.5;
    hctx.setLineDash([6, 6]);
    hctx.beginPath();
    hctx.moveTo(clamp(pTop.x + 10, SAFE.left + 12, laserX), topY);
    hctx.lineTo(laserX, topY);
    hctx.moveTo(clamp(pBase.x + 10, SAFE.left + 12, laserX), botY);
    hctx.lineTo(laserX, botY);
    hctx.stroke();
    hctx.setLineDash([]);

    // Main vertical glowing laser shaft
    hctx.strokeStyle = rgbStr(accent, 0.95);
    hctx.lineWidth = 3;
    hctx.shadowColor = rgbStr(accent, 0.9);
    hctx.shadowBlur = 14;
    hctx.beginPath();
    hctx.moveTo(laserX, topY);
    hctx.lineTo(laserX, botY);
    hctx.moveTo(laserX - 12, topY);
    hctx.lineTo(laserX + 12, topY);
    hctx.moveTo(laserX - 12, botY);
    hctx.lineTo(laserX + 12, botY);
    hctx.stroke();
    hctx.shadowBlur = 0;

    // Graduation ticks along shaft
    const ticks = 8;
    hctx.strokeStyle = rgbStr(accent, 0.55);
    hctx.lineWidth = 1.4;
    for (let k = 1; k < ticks; k++) {
      const ty = lerp(topY, botY, k / ticks);
      const len = k === ticks / 2 ? 10 : 5;
      hctx.beginPath();
      hctx.moveTo(laserX - len, ty);
      hctx.lineTo(laserX + len, ty);
      hctx.stroke();
    }

    // Pulsing optical reticle at summit lock
    const pulse = 5 + 2.5 * Math.sin(t * 7.0);
    hctx.beginPath();
    hctx.arc(laserX, topY, pulse, 0, Math.PI * 2);
    hctx.fillStyle = '#F8FAFC';
    hctx.fill();

    // Floating Height Pill beside laser caliper (strictly inside SAFE.right!)
    const tag = lm.metricLabel;
    hctx.font = '500 24px "JetBrains Mono", monospace';
    const tw = hctx.measureText(tag).width + 28;
    const tx = clamp(laserX + 14, SAFE.left + 10, SAFE.right - tw - 6);
    const ty = clamp((topY + botY) * 0.5 - 21, 535, 1185);

    roundRectPath(hctx, tx, ty, tw, 42, 10);
    hctx.fillStyle = 'rgba(7, 12, 24, 0.92)';
    hctx.fill();
    hctx.lineWidth = 1.8;
    hctx.strokeStyle = rgbStr(accent, 0.92);
    hctx.stroke();

    hctx.fillStyle = '#F8FAFC';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'middle';
    hctx.fillText(tag, tx + tw * 0.5, ty + 21.5);
    hctx.restore();
  }

  function renderHud(t, state) {
    hctx.clearRect(0, 0, W, H);
    const boxes = [];
    const safeL = 64;
    const safeR = 880;
    const safeW = safeR - safeL; // 816px
    const activeLm = landmarks[state.activeIdx] || landmarks[0];
    const accentRgb = hexToRgb(activeLm?.accent || '#38BDF8');

    // Subtle upper & lower gradient scrims so HUD & captions always exceed 7:1 contrast
    const topScrim = hctx.createLinearGradient(0, 0, 0, 540);
    topScrim.addColorStop(0, 'rgba(5, 9, 20, 0.92)');
    topScrim.addColorStop(0.75, 'rgba(5, 9, 20, 0.72)');
    topScrim.addColorStop(1, 'rgba(5, 9, 20, 0.0)');
    hctx.fillStyle = topScrim;
    hctx.fillRect(0, 0, W, 540);

    const botScrim = hctx.createLinearGradient(0, 1210, 0, H);
    botScrim.addColorStop(0, 'rgba(5, 9, 20, 0.0)');
    botScrim.addColorStop(0.28, 'rgba(5, 9, 20, 0.78)');
    botScrim.addColorStop(1, 'rgba(5, 9, 20, 0.95)');
    hctx.fillStyle = botScrim;
    hctx.fillRect(0, 1210, W, H - 1210);

    // Draw projected 3D laser caliper in the central showcase stage
    if (activeLm) {
      drawLaserCaliper(activeLm, state.scale, state.camX, t);
    }

    // ------------------------------------------------------------------
    // 1. TOP HOOK HEADER (y: 254..394, hook >= 84px)
    // ------------------------------------------------------------------
    const eyebrow = String(config.eyebrow || '3D LOGARITHMIC SCALE PARADE').toUpperCase();
    hctx.save();
    hctx.font = '500 19px "JetBrains Mono", monospace';
    const ebW = Math.min(safeW, hctx.measureText(eyebrow).width + 36);
    roundRectPath(hctx, safeL, 256, ebW, 34, 8);
    hctx.fillStyle = rgbStr(accentRgb, 0.18);
    hctx.fill();
    hctx.lineWidth = 1.3;
    hctx.strokeStyle = rgbStr(accentRgb, 0.62);
    hctx.stroke();

    hctx.beginPath();
    hctx.arc(safeL + 16, 273, 4.5, 0, Math.PI * 2);
    hctx.fillStyle = rgbStr(accentRgb, 1.0);
    hctx.fill();

    hctx.fillStyle = '#F8FAFC';
    hctx.textBaseline = 'middle';
    hctx.textAlign = 'left';
    hctx.fillText(eyebrow, safeL + 30, 274);
    boxes.push({ id: 'eyebrow', x: safeL, y: 256, w: ebW, h: 34 });

    // Hook Headline (>= 84px guaranteed)
    const hookText = String(config.hook || config.title || 'SCALE PARADE').toUpperCase();
    let hookPx = 88;
    hctx.font = `400 ${hookPx}px "Bebas Neue", sans-serif`;
    let hw = hctx.measureText(hookText).width;
    if (hw > safeW) {
      hookPx = Math.max(84, Math.floor((hookPx * safeW) / hw));
      hctx.font = `400 ${hookPx}px "Bebas Neue", sans-serif`;
    }
    const hookLines = wrapTextLines(hctx, hookText, safeW, 2);
    hctx.fillStyle = '#F8FAFC';
    hctx.textBaseline = 'top';
    hctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    hctx.shadowBlur = 16;
    hctx.shadowOffsetY = 4;
    hookLines.forEach((ln, idx) => {
      hctx.fillText(ln, safeL, 298 + idx * (hookPx * 0.90));
    });
    hctx.shadowBlur = 0;
    hctx.shadowOffsetY = 0;
    const hookBot = 298 + hookLines.length * (hookPx * 0.90);
    boxes.push({ id: 'hook', x: safeL, y: 298, w: Math.min(safeW, hctx.measureText(hookLines[0] || '').width), h: hookBot - 298 });
    hctx.restore();

    // ------------------------------------------------------------------
    // 2. DUAL TELEMETRY DECK: ACTIVE LANDMARK + LIVE SCALE MULTIPLIER (y: 400..498)
    // ------------------------------------------------------------------
    const deckY = Math.max(396, hookBot + 10);
    const deckH = 98;
    const rightW = 258;
    const leftW = safeW - rightW - 16; // 542px

    // Left Card: Active Landmark Readout
    hctx.save();
    roundRectPath(hctx, safeL, deckY, leftW, deckH, 14);
    hctx.fillStyle = 'rgba(11, 19, 36, 0.88)';
    hctx.fill();
    hctx.lineWidth = 1.5;
    hctx.strokeStyle = rgbStr(accentRgb, 0.55);
    hctx.stroke();

    roundRectPath(hctx, safeL, deckY, 6, deckH, 6);
    hctx.fillStyle = rgbStr(accentRgb, 1.0);
    hctx.fill();

    if (activeLm) {
      hctx.font = '800 32px "Inter Tight", sans-serif';
      hctx.fillStyle = '#F8FAFC';
      hctx.textBaseline = 'top';
      hctx.textAlign = 'left';
      hctx.fillText(activeLm.name.toUpperCase(), safeL + 20, deckY + 14);

      const spec = activeLm.imperialLabel
        ? `${activeLm.metricLabel}  ·  ${activeLm.imperialLabel}`
        : activeLm.metricLabel;
      hctx.font = '500 21px "JetBrains Mono", monospace';
      hctx.fillStyle = rgbStr(accentRgb, 0.98);
      hctx.fillText(spec, safeL + 20, deckY + 56);
    }
    boxes.push({ id: 'landmark_card', x: safeL, y: deckY, w: leftW, h: deckH });
    hctx.restore();

    // Right Card: Live Exponential Scale Multiplier (1x -> 5,205x -> 3.75Mx)
    const rx = safeR - rightW;
    hctx.save();
    roundRectPath(hctx, rx, deckY, rightW, deckH, 14);
    hctx.fillStyle = 'rgba(11, 19, 36, 0.88)';
    hctx.fill();
    hctx.lineWidth = 1.5;
    hctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    hctx.stroke();

    hctx.font = '500 17px "JetBrains Mono", monospace';
    hctx.fillStyle = '#94A3B8';
    hctx.textAlign = 'center';
    hctx.textBaseline = 'top';
    hctx.fillText('SCALE VS HUMAN', rx + rightW * 0.5, deckY + 13);

    // Continuous multiplier based on current log scale (blends smoothly to planet override in finale)
    let liveMult = Math.max(1.0, (state.scale / (landmarks[0]?.frameMeters || 2.6)));
    if (activeLm?.multiplierOverride && state.activeIdx === landmarks.length - 1) {
      liveMult = expLerp(liveMult, activeLm.multiplierOverride, smoothstep(clamp((t - (DUR - 2.6)) / 1.8, 0, 1)));
    }
    hctx.font = '500 36px "JetBrains Mono", monospace';
    hctx.fillStyle = '#FBBF24';
    hctx.fillText(formatMultiplier(liveMult), rx + rightW * 0.5, deckY + 42);
    boxes.push({ id: 'multiplier_card', x: rx, y: deckY, w: rightW, h: deckH });
    hctx.restore();

    // ------------------------------------------------------------------
    // 3. BOTTOM LOGARITHMIC SCALE RULER (10^0m .. 10^5m) (y: 1264..1326)
    // ------------------------------------------------------------------
    const rulerY = 1272;
    const minLog = Math.log10(Math.max(1, landmarks[0]?.sizeMeters || 1.7));
    const maxLog = Math.log10(Math.max(10000, landmarks[landmarks.length - 1]?.frameMeters || 36000));
    const curLog = clamp(Math.log10(Math.max(1, state.scale * 0.72)), minLog, maxLog);
    const rulerU = clamp((curLog - minLog) / Math.max(0.1, maxLog - minLog), 0, 1);

    hctx.save();
    roundRectPath(hctx, safeL, rulerY, safeW, 8, 4);
    hctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
    hctx.fill();

    const fillW = Math.max(10, safeW * rulerU);
    roundRectPath(hctx, safeL, rulerY, fillW, 8, 4);
    const rg = hctx.createLinearGradient(safeL, rulerY, safeL + fillW, rulerY);
    rg.addColorStop(0, '#38BDF8');
    rg.addColorStop(0.6, '#A78BFA');
    rg.addColorStop(1, '#F59E0B');
    hctx.fillStyle = rg;
    hctx.fill();

    // Landmark pins along the logarithmic ruler
    const shortLabels = ['1.7m', '12m', '120m', '828m', '8.8km', 'EARTH'];
    landmarks.forEach((lm, idx) => {
      const lmLog = clamp(Math.log10(Math.max(1, lm.frameMeters * 0.72)), minLog, maxLog);
      const lu = clamp((lmLog - minLog) / Math.max(0.1, maxLog - minLog), 0, 1);
      const px = safeL + lu * safeW;
      const isActive = idx === state.activeIdx;
      const reached = idx <= state.activeIdx;

      hctx.beginPath();
      hctx.arc(px, rulerY + 4, isActive ? 7.5 : 5, 0, Math.PI * 2);
      hctx.fillStyle = isActive ? '#FEF08A' : (reached ? lm.accent : '#475569');
      hctx.fill();

      hctx.font = isActive ? '700 18px "JetBrains Mono", monospace' : '500 16px "JetBrains Mono", monospace';
      hctx.fillStyle = isActive ? '#F8FAFC' : '#94A3B8';
      hctx.textAlign = idx === 0 ? 'left' : idx === landmarks.length - 1 ? 'right' : 'center';
      hctx.textBaseline = 'top';
      hctx.fillText(shortLabels[idx] || lm.metricLabel, px, rulerY + 18);
    });
    boxes.push({ id: 'log_ruler', x: safeL, y: rulerY - 4, w: safeW, h: 48 });
    hctx.restore();

    // ------------------------------------------------------------------
    // 4. KINETIC SAFE-ZONE CAPTIONS (y: 1344..1492, strictly inside SAFE!)
    // ------------------------------------------------------------------
    const activeCap = captions.find((c) => t >= c.start && t <= c.end);
    if (activeCap && activeCap.text) {
      hctx.save();
      const capY = 1346;
      const capH = SAFE.bottom - 8 - capY; // 146px
      hctx.font = '800 42px "Inter Tight", sans-serif';
      const capLines = wrapTextLines(hctx, activeCap.text.toUpperCase(), safeW - 44, 2);
      const lineH = 48;
      const boxH = Math.min(capH, capLines.length * lineH + 34);
      const boxY = capY + (capH - boxH) * 0.5;

      let maxLineW = 0;
      for (const ln of capLines) maxLineW = Math.max(maxLineW, hctx.measureText(ln).width);
      const pillW = Math.min(safeW, maxLineW + 52);
      const pillX = safeL + (safeW - pillW) * 0.5;

      roundRectPath(hctx, pillX, boxY, pillW, boxH, 16);
      hctx.fillStyle = 'rgba(7, 11, 22, 0.92)';
      hctx.fill();
      hctx.lineWidth = 1.5;
      hctx.strokeStyle = 'rgba(248, 250, 252, 0.20)';
      hctx.stroke();

      const wordsMeta = activeCap.words || [];
      let wIdx = 0;
      hctx.textBaseline = 'middle';
      hctx.textAlign = 'left';
      capLines.forEach((ln, li) => {
        const tokens = ln.split(' ');
        const lw = hctx.measureText(ln).width;
        let wx = pillX + (pillW - lw) * 0.5;
        const wy = boxY + 17 + li * lineH + lineH * 0.5;
        tokens.forEach((tok) => {
          const wm = wordsMeta[wIdx++];
          const spoken = wm ? (t >= wm.start && t <= wm.end + 0.08) : false;
          const tw = hctx.measureText(tok).width;
          if (spoken) {
            roundRectPath(hctx, wx - 7, wy - 24, tw + 14, 46, 8);
            hctx.fillStyle = '#38BDF8';
            hctx.fill();
            hctx.fillStyle = '#050914';
          } else {
            hctx.fillStyle = '#F8FAFC';
          }
          hctx.fillText(tok, wx, wy);
          wx += tw + hctx.measureText(' ').width;
        });
      });

      boxes.push({ id: 'caption', x: pillX, y: boxY, w: pillW, h: boxH });
      hctx.restore();
    }

    lastBoxes = boxes;
  }

  function renderFrame(t) {
    const ct = clamp(t, 0, DUR);
    const state = sampleCameraState(ct);
    const activeLm = landmarks[state.activeIdx] || landmarks[0];

    // Normalized logarithmic camera placement:
    // Shifts lookAt slightly right so hero sits visually centered inside Safe Zone X (x: 60..885)!
    const planetBlend = smoothstep(clamp((Math.log10(state.scale) - 3.65) / 0.85, 0, 1));
    const camElev = lerp(0.54, 1.05, planetBlend);
    const camDist = lerp(2.65, 3.65, planetBlend);
    const subtleOrbit = Math.sin(ct * 0.28) * 0.14;

    camera.position.set(0.22 + subtleOrbit, camElev, camDist);
    camera.lookAt(0.14, lerp(0.38, 0.12, planetBlend), 0);
    camera.updateMatrixWorld();

    // Update studio floor infinite log grid shader
    gridMat.uniforms.uScale.value = state.scale;
    gridMat.uniforms.uCamX.value = state.camX;
    gridMat.uniforms.uOpacity.value = 1.0 - planetBlend * 0.88;
    gridMat.uniforms.uAccent.value.set(activeLm?.accent || '#38BDF8');
    shadowFloor.visible = planetBlend < 0.85;

    // Planetary curvature horizon & stars smoothly rise in final stratospheric pull-back
    planetGroup.visible = planetBlend > 0.01;
    if (planetGroup.visible) {
      const yLift = lerp(-1.8, -0.02, planetBlend);
      earthMesh.position.y = -earthRadius + yLift;
      atmoMesh.position.y = earthMesh.position.y;
      earthMesh.rotation.y = ct * 0.018;
      atmoMat.uniforms.uIntensity.value = planetBlend;
    }
    starMat.opacity = planetBlend * 0.85;

    // Update deep sky color from studio slate -> stratospheric indigo
    const skyCol = new THREE.Color('#081022').lerp(new THREE.Color('#020510'), planetBlend);
    scene.background = skyCol;
    scene.fog.color.copy(skyCol);
    scene.fog.density = lerp(0.030, 0.012, planetBlend);

    // Position and normalize every 3D landmark in log-normalized space
    for (const lm of landmarks) {
      const obj = meshMap[lm.id];
      if (!obj) continue;
      const nScale = lm.sizeMeters / state.scale;
      const nx = (lm.physX - state.camX) / state.scale;

      // Clean visibility culling so tiny distant dots or massive clipped foregrounds don't clutter
      const visible = nScale > 0.0025 && nScale < 14.0 && Math.abs(nx) < 16.0;
      obj.visible = visible;
      if (!visible) continue;

      obj.position.set(nx, 0, 0);
      obj.scale.setScalar(nScale);

      // Subtle living deterministic animation per landmark kind
      if (lm.kind === 'rocket') {
        const vap = obj.getObjectByName('cryo_vapor');
        if (vap) {
          const pulse = 1 + 0.08 * Math.sin(ct * 4.5);
          vap.scale.set(pulse, 1, pulse);
        }
      } else if (lm.kind === 'megatower') {
        const b = obj.getObjectByName('aviation_beacon');
        if (b && b.material) {
          b.material.emissiveIntensity = 1.2 + 1.4 * Math.abs(Math.sin(ct * 3.8));
        }
      } else if (lm.kind === 'mountain') {
        const cl = obj.getObjectByName('summit_clouds');
        if (cl) {
          cl.position.x = Math.sin(ct * 0.45) * 0.06;
        }
      }
    }

    renderer.render(scene, camera);
    renderHud(ct, state);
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
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ox > 2 && oy > 2) {
          issues.push({ type: 'hud_overlap', a: a.id, b: b.id, ox, oy });
        }
      }
    }
    return issues;
  }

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
