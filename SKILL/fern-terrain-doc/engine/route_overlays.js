import * as THREE from 'three';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function easeOutCubic(x) {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Sample elevated, surface-hugging, or bathymetry-hugging 3D curve points from 2D/3D waypoints.
 */
function buildRouteCurve(route, sampler) {
  const raw = route.points || [];
  const mode = route.mode || 'seabed';
  const clearance = Number.isFinite(route.clearance) ? route.clearance : (mode === 'arc' ? 1.0 : 0.48);
  const arcHeight = Number.isFinite(route.arcHeight) ? route.arcHeight : 4.2;

  // Subdivide raw control segments first so terrain hugging follows ridges/trenches cleanly
  const densePts = [];
  const subPerSeg = mode === 'arc' ? 6 : 8;
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    const x = p[0];
    const z = p.length === 3 ? p[2] : p[1];
    const explicitY = p.length === 3 ? p[1] : null;
    densePts.push({ x, z, explicitY, frac: raw.length > 1 ? i / (raw.length - 1) : 0 });
  }

  const pts3D = [];
  if (densePts.length < 2) {
    return new THREE.CatmullRomCurve3([new THREE.Vector3(-10, 1, 0), new THREE.Vector3(10, 1, 0)]);
  }

  // First build smooth XZ spline through control waypoints
  const xzCurve = new THREE.CatmullRomCurve3(
    densePts.map((d) => new THREE.Vector3(d.x, 0, d.z)),
    false,
    'catmullrom',
    0.45
  );
  const totalSamples = Math.max(24, (densePts.length - 1) * subPerSeg);
  for (let s = 0; s <= totalSamples; s++) {
    const u = s / totalSamples;
    const p = xzCurve.getPoint(u);
    const groundY = sampler.getHeight(p.x, p.z);
    let y;
    if (mode === 'arc') {
      const lift = Math.sin(u * Math.PI) * arcHeight;
      y = Math.max(groundY, sampler.waterLevel) + clearance + lift;
    } else if (mode === 'surface') {
      y = Math.max(groundY, sampler.waterLevel) + clearance;
    } else {
      // 'seabed' — follows seabed canyon floor cleanly above bathymetry & rises over coastal shelves
      y = groundY + clearance;
    }
    pts3D.push(new THREE.Vector3(p.x, y, p.z));
  }
  return new THREE.CatmullRomCurve3(pts3D, false, 'catmullrom', 0.35);
}

/**
 * Custom GLSL animated dashed glowing flow shader for 3D supply-route core & halo tubes.
 */
function createRouteTubeMaterial(colorHex, opts = {}) {
  const isHalo = Boolean(opts.isHalo);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: isHalo ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0.0 },
      uColor: { value: new THREE.Color(colorHex || '#38BDF8') },
      uReveal: { value: 1.0 },
      uDashFreq: { value: opts.dashFreq || 24.0 },
      uSpeed: { value: opts.speed || 0.42 },
      uOpacity: { value: isHalo ? 0.36 : 0.96 },
      uIsHalo: { value: isHalo ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;

      uniform float uTime;
      uniform vec3 uColor;
      uniform float uReveal;
      uniform float uDashFreq;
      uniform float uSpeed;
      uniform float uOpacity;
      uniform float uIsHalo;

      varying vec2 vUv;

      void main() {
        if (vUv.x > uReveal) discard;

        // Animated crisp dash pattern flowing smoothly along curve u
        float phase = fract(vUv.x * uDashFreq - uTime * uSpeed * uDashFreq * 0.22);
        float dash = smoothstep(0.08, 0.20, phase) * (1.0 - smoothstep(0.68, 0.80, phase));

        // Subtle continuous baseline glow + bright animated dash segments
        float energy = mix(0.28, 1.0, dash);

        // Hot leading trace spark at drawing tip during reveal
        float tipDist = max(0.0, uReveal - vUv.x);
        float tipGlow = uReveal < 0.995 ? exp(-tipDist * 34.0) * 1.45 : 0.0;

        // Soft fade right at start/end endpoints
        float endFade = smoothstep(0.0, 0.025, vUv.x) * smoothstep(1.0, 0.975, vUv.x);

        vec3 col = mix(uColor, vec3(1.0), clamp(dash * 0.42 + tipGlow * 0.75, 0.0, 0.95));
        float alpha = (energy + tipGlow) * uOpacity * endFade;
        if (uIsHalo > 0.5) {
          // Soften cross-section edges of additive halo tube
          float tubeEdge = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
          alpha *= pow(tubeEdge, 1.4) * 0.75;
        }
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Custom GLSL pulsing concentric 3D chokepoint radar ring disc.
 */
function createRadarDiscMaterial(colorHex) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0.0 },
      uColor: { value: new THREE.Color(colorHex || '#EF4444') },
      uAlpha: { value: 1.0 },
      uAlert: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;

      uniform float uTime;
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uAlert;

      varying vec2 vUv;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float ang = atan(p.y, p.x);

        // 3 staggered concentric expanding radar shock rings
        float rings = 0.0;
        for (int i = 0; i < 3; i++) {
          float phase = fract(uTime * (0.44 + 0.16 * uAlert) + float(i) * 0.3333);
          float ringR = 0.10 + phase * 0.88;
          float thickness = mix(0.022, 0.012, phase);
          float w = exp(-abs(r - ringR) / thickness);
          float fade = (1.0 - phase) * smoothstep(0.0, 0.08, phase);
          rings += w * fade * 0.92;
        }

        // Rotating segmented tactical reticle ring at r = 0.48
        float seg = smoothstep(0.0, 0.25, sin(ang * 16.0 - uTime * 1.6));
        float reticle = exp(-abs(r - 0.48) / 0.014) * (0.28 + 0.72 * seg);

        // Outer subtle boundary circle with cardinal ticks
        float outerRing = exp(-abs(r - 0.92) / 0.010) * 0.38;
        float tickMask = smoothstep(0.96, 0.995, abs(cos(ang * 2.0)));
        float ticks = tickMask * smoothstep(0.76, 0.80, r) * smoothstep(0.96, 0.92, r) * 0.65;

        // Hot center core glow
        float core = exp(-r * 7.8) * 1.25;

        // Subtle radial fill tint inside radar zone
        float areaTint = (1.0 - smoothstep(0.0, 0.92, r)) * 0.14;

        float intensity = rings + reticle * 0.78 + outerRing + ticks + core + areaTint;
        vec3 col = mix(uColor, vec3(1.0), clamp(core * 0.65 + rings * 0.28, 0.0, 0.85));
        gl_FragColor = vec4(col, clamp(intensity * uAlpha, 0.0, 1.0));
      }
    `,
  });
}

/**
 * Build all 3D animated supply routes, gliding signal/cargo packets, and pulsing chokepoint beacons.
 */
export function buildRouteOverlays(scene, sampler, config = {}) {
  const overlayGroup = new THREE.Group();
  scene.add(overlayGroup);

  const routeUpdaters = [];
  const beaconUpdaters = [];

  const routes = config.routes || [];
  for (const rt of routes) {
    const curve = buildRouteCurve(rt, sampler);
    const radius = rt.radius || 0.15;
    const tubularSegments = rt.segments || 140;
    const color = rt.color || '#38BDF8';
    const revealStart = Number.isFinite(rt.revealStart) ? rt.revealStart : 0.0;
    const revealEnd = Number.isFinite(rt.revealEnd) ? rt.revealEnd : Math.max(revealStart + 1.2, 1.5);
    const dashFreq = rt.dashFreq || 22.0;
    const speed = rt.speed || 0.45;

    // Core glowing dashed tube
    const coreGeo = new THREE.TubeGeometry(curve, tubularSegments, radius, 8, false);
    const coreMat = createRouteTubeMaterial(color, { dashFreq, speed, isHalo: false });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.renderOrder = 5;
    overlayGroup.add(coreMesh);

    // Wide soft additive halo aura tube
    const haloGeo = new THREE.TubeGeometry(curve, tubularSegments, radius * 2.75, 8, false);
    const haloMat = createRouteTubeMaterial(color, { dashFreq, speed, isHalo: true });
    const haloMesh = new THREE.Mesh(haloGeo, haloMat);
    haloMesh.renderOrder = 4;
    overlayGroup.add(haloMesh);

    // Deterministic gliding signal / vessel pulse packets
    const packetCount = Number.isFinite(rt.packets) ? rt.packets : 4;
    const packetMeshes = [];
    const packetGeo = new THREE.CapsuleGeometry(radius * 1.45, radius * 4.8, 4, 8);
    packetGeo.rotateX(Math.PI / 2);
    const packetMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).lerp(new THREE.Color('#FFFFFF'), 0.55),
    });
    const packetHaloGeo = new THREE.SphereGeometry(radius * 3.6, 10, 10);
    const packetHaloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    for (let k = 0; k < packetCount; k++) {
      const pg = new THREE.Group();
      pg.add(new THREE.Mesh(packetGeo, packetMat));
      pg.add(new THREE.Mesh(packetHaloGeo, packetHaloMat));
      overlayGroup.add(pg);
      packetMeshes.push({ group: pg, offset: k / Math.max(1, packetCount) });
    }

    const tangentTmp = new THREE.Vector3();
    const lookTmp = new THREE.Vector3();

    routeUpdaters.push((t) => {
      const rev = revealEnd <= revealStart
        ? (t >= revealStart ? 1.0 : 0.0)
        : easeOutCubic((t - revealStart) / (revealEnd - revealStart));

      coreMat.uniforms.uTime.value = t;
      coreMat.uniforms.uReveal.value = rev;
      haloMat.uniforms.uTime.value = t;
      haloMat.uniforms.uReveal.value = rev;
      coreMesh.visible = rev > 0.005;
      haloMesh.visible = rev > 0.005;

      for (const pk of packetMeshes) {
        const u = ((t * speed * 0.28 + pk.offset) % 1.0 + 1.0) % 1.0;
        if (rev <= 0.05 || u > rev) {
          pk.group.visible = false;
          continue;
        }
        pk.group.visible = true;
        const pos = curve.getPointAt(u);
        curve.getTangentAt(u, tangentTmp);
        pk.group.position.copy(pos);
        lookTmp.copy(pos).add(tangentTmp);
        pk.group.lookAt(lookTmp);
      }
    });
  }

  // Pulsing concentric 3D chokepoint radar beacons
  const beacons = config.beacons || [];
  for (const bc of beacons) {
    const x = bc.pos[0];
    const z = bc.pos.length === 3 ? bc.pos[2] : bc.pos[1];
    const groundY = sampler.getHeight(x, z);
    const baseY = Math.max(groundY, sampler.waterLevel) + (bc.yOffset ?? 0.35);
    const radius = bc.radius || 5.4;
    const color = bc.color || '#EF4444';
    const startT = Number.isFinite(bc.start) ? bc.start : 0.0;
    const endT = Number.isFinite(bc.end) ? bc.end : 9999.0;

    const bg = new THREE.Group();
    bg.position.set(x, baseY, z);
    overlayGroup.add(bg);

    const discGeo = new THREE.PlaneGeometry(radius * 2.0, radius * 2.0);
    discGeo.rotateX(-Math.PI / 2);
    const discMat = createRadarDiscMaterial(color);
    discMat.uniforms.uAlert.value = bc.alert === false ? 0.0 : 1.0;
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.renderOrder = 6;
    bg.add(disc);

    // Vertical spire connecting terrain/seabed floor up to floating beacon diamond
    const spireHeight = Math.max(2.6, (baseY - groundY) + 2.4);
    const spireGeo = new THREE.CylinderGeometry(0.045, 0.045, spireHeight, 6);
    const spireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.78,
    });
    const spire = new THREE.Mesh(spireGeo, spireMat);
    spire.position.y = (groundY - baseY) + spireHeight * 0.5;
    bg.add(spire);

    const diamondGeo = new THREE.OctahedronGeometry(0.42, 0);
    const diamondMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).lerp(new THREE.Color('#FFFFFF'), 0.35),
      transparent: true,
      opacity: 0.95,
    });
    const diamond = new THREE.Mesh(diamondGeo, diamondMat);
    const diamondY = (groundY - baseY) + spireHeight + 0.32;
    diamond.position.y = diamondY;
    bg.add(diamond);

    beaconUpdaters.push((t) => {
      const fadeIn = easeOutCubic((t - startT) / 0.45);
      const fadeOut = t > endT - 0.35 ? 1.0 - easeOutCubic((t - (endT - 0.35)) / 0.35) : 1.0;
      const alpha = clamp(fadeIn * fadeOut, 0, 1);
      bg.visible = alpha > 0.01;
      discMat.uniforms.uTime.value = t;
      discMat.uniforms.uAlpha.value = alpha;
      spireMat.opacity = 0.78 * alpha;
      diamondMat.opacity = 0.95 * alpha;
      diamond.rotation.y = t * 1.9;
      diamond.position.y = diamondY + Math.sin(t * 3.4) * 0.14;
    });
  }

  return {
    group: overlayGroup,
    update(t) {
      for (const fn of routeUpdaters) fn(t);
      for (const fn of beaconUpdaters) fn(t);
    },
  };
}

/**
 * Project 3D world landmark coordinates into 2D screen space and draw crisp leader-line tactical pins.
 * Strictly clamps every pin card inside the unified 9:16 safe zone and prevents overlaps.
 */
export function drawProjectedPins(ctx, camera, sampler, pins, t, width, height, safeZone) {
  if (!pins || !pins.length) return;

  const sz = safeZone || { xMin: 68, xMax: 878, yMin: 355, yMax: 1290 };
  const active = [];
  const proj = new THREE.Vector3();

  for (const pin of pins) {
    const startT = Number.isFinite(pin.start) ? pin.start : 0.0;
    const endT = Number.isFinite(pin.end) ? pin.end : 9999.0;
    if (t < startT || t > endT) continue;

    const fadeIn = easeOutCubic((t - startT) / 0.32);
    const fadeOut = t > endT - 0.28 ? 1.0 - easeOutCubic((t - (endT - 0.28)) / 0.28) : 1.0;
    const alpha = clamp(fadeIn * fadeOut, 0, 1);
    if (alpha <= 0.02) continue;

    const wx = pin.pos[0];
    const wz = pin.pos.length === 3 ? pin.pos[2] : pin.pos[1];
    const groundY = sampler.getHeight(wx, wz);
    const wy = pin.pos.length === 3 && pin.absoluteY
      ? pin.pos[1]
      : Math.max(groundY, sampler.waterLevel) + (pin.yOffset ?? 1.4);

    proj.set(wx, wy, wz).project(camera);
    // Skip points behind camera
    if (proj.z > 1.0 || proj.z < -1.0) continue;

    const sx = (proj.x * 0.5 + 0.5) * width;
    const sy = (-proj.y * 0.5 + 0.5) * height;
    // Skip pins way outside screen
    if (sx < -80 || sx > width + 80 || sy < -80 || sy > height + 80) continue;

    // Measure compact frosted telemetry pill dimensions
    ctx.save();
    ctx.font = '600 25px "Barlow Condensed", "Inter Tight", sans-serif';
    const titleW = ctx.measureText((pin.label || '').toUpperCase()).width;
    ctx.font = '500 18px "JetBrains Mono", monospace';
    const subW = pin.sublabel ? ctx.measureText(pin.sublabel).width : 0;
    ctx.restore();

    const boxW = Math.min(340, Math.max(176, Math.max(titleW, subW) + 36));
    const boxH = pin.sublabel ? 66 : 42;

    const sidePref = pin.side || (sx > (sz.xMin + sz.xMax) * 0.52 ? 'left' : 'right');
    const offsetX = Number.isFinite(pin.offsetX) ? pin.offsetX : (sidePref === 'left' ? -(boxW + 52) : 52);
    const offsetY = Number.isFinite(pin.offsetY) ? pin.offsetY : -68;

    let bx = clamp(sx + offsetX, sz.xMin, sz.xMax - boxW);
    let by = clamp(sy + offsetY, sz.yMin, sz.yMax - boxH);

    active.push({
      pin,
      alpha,
      sx,
      sy,
      bx,
      by,
      boxW,
      boxH,
      color: pin.color || '#38BDF8',
    });
  }

  // Sort top-to-bottom and resolve any vertical overlap cleanly inside safe zone
  active.sort((a, b) => a.by - b.by);
  const minGap = 14;
  for (let i = 1; i < active.length; i++) {
    const prev = active[i - 1];
    const curr = active[i];
    const horizOverlap = !(curr.bx + curr.boxW < prev.bx - 10 || curr.bx > prev.bx + prev.boxW + 10);
    if (horizOverlap && curr.by < prev.by + prev.boxH + minGap) {
      curr.by = Math.min(sz.yMax - curr.boxH, prev.by + prev.boxH + minGap);
    }
  }

  // Draw crisp leader lines + frosted telemetry pin pills
  for (const item of active) {
    const { sx, sy, bx, by, boxW, boxH, color, alpha, pin } = item;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Leader connection anchor on closest edge of label pill
    const connectRight = bx + boxW < sx;
    const anchorX = connectRight ? bx + boxW : bx;
    const anchorY = by + boxH * 0.5;
    const elbowX = connectRight ? anchorX + 24 : anchorX - 24;

    // Dark outline under leader line for contrast over bright contours
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(elbowX, anchorY);
    ctx.lineTo(anchorX, anchorY);
    ctx.strokeStyle = 'rgba(5, 9, 18, 0.85)';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // Luminous tactical leader line
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(elbowX, anchorY);
    ctx.lineTo(anchorX, anchorY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.stroke();

    // Glowing anchor target reticle at projected 3D point
    ctx.beginPath();
    ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Frosted dark telemetry card pill (strictly inside safe zone)
    ctx.fillStyle = 'rgba(8, 13, 22, 0.90)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 4);
    ctx.fill();
    ctx.stroke();

    // Left accent status stripe
    ctx.fillStyle = color;
    ctx.fillRect(bx, by, 4.5, boxH);

    // Crisp uppercase title
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 25px "Barlow Condensed", "Inter Tight", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText((pin.label || '').toUpperCase(), bx + 14, by + 8);

    // Optional mono telemetry subline
    if (pin.sublabel) {
      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 18px "JetBrains Mono", monospace';
      ctx.fillText(pin.sublabel, bx + 14, by + 37);
    }

    ctx.restore();
  }
}
