import * as THREE from 'three';

/**
 * Deterministic seeded Mulberry32 PRNG.
 */
export function mulberry32(seed) {
  let a = (seed >>> 0) || 1337;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Seeded 2D gradient noise + multi-octave FBM & ridged multifractal.
 */
function createNoise2D(seed = 42) {
  const rand = mulberry32(seed);
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const grads = [
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [1, 0], [-1, 0], [0, 1], [0, -1],
  ];

  function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function noise2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);

    const aa = perm[perm[X] + Y] & 7;
    const ab = perm[perm[X] + Y + 1] & 7;
    const ba = perm[perm[X + 1] + Y] & 7;
    const bb = perm[perm[X + 1] + Y + 1] & 7;

    const gAA = grads[aa][0] * xf + grads[aa][1] * yf;
    const gBA = grads[ba][0] * (xf - 1) + grads[ba][1] * yf;
    const gAB = grads[ab][0] * xf + grads[ab][1] * (yf - 1);
    const gBB = grads[bb][0] * (xf - 1) + grads[bb][1] * (yf - 1);

    return lerp(lerp(gAA, gBA, u), lerp(gAB, gBB, u), v);
  }

  function fbm(x, y, octaves = 5, lacunarity = 2.08, gain = 0.5) {
    let amp = 0.5;
    let freq = 1.0;
    let sum = 0.0;
    let norm = 0.0;
    for (let i = 0; i < octaves; i++) {
      sum += amp * noise2D(x * freq, y * freq);
      norm += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    return sum / norm;
  }

  function ridged(x, y, octaves = 4, lacunarity = 2.15, gain = 0.52) {
    let amp = 0.55;
    let freq = 1.0;
    let sum = 0.0;
    let norm = 0.0;
    let weight = 1.0;
    for (let i = 0; i < octaves; i++) {
      let n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
      n = n * n * weight;
      weight = Math.min(1.0, Math.max(0.15, n * 1.6));
      sum += n * amp;
      norm += amp;
      freq *= lacunarity;
      amp *= gain;
    }
    return sum / norm;
  }

  return { noise2D, fbm, ridged };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Create a preset-aware procedural DEM heightfield function + water level metadata.
 * Presets: 'subsea-cable-corridor' | 'maritime-strait' | 'mountain-megaproject'
 */
export function createTerrainSampler(preset = 'subsea-cable-corridor', seed = 1047) {
  const { fbm, ridged } = createNoise2D(seed);
  const waterLevel = preset === 'mountain-megaproject' ? 2.15 : 0.0;

  function sampleSubseaCorridor(x, z) {
    // Sweeping diagonal oceanic trench pinching sharply near (0, 0) chokepoint
    const warp = fbm(x * 0.022 + 3.1, z * 0.022 - 1.7, 3) * 5.2;
    const channelCenter = 6.2 * Math.sin(z * 0.058) - 0.14 * z + warp * 0.45;
    const distFromCenter = Math.abs(x - channelCenter);

    // Narrow chokepoint pinch near z = 0 (-10..+10), wider basins north & south
    const pinch = 1.0 - 0.48 * Math.exp(-(z * z) / 220.0);
    const halfWidth = 10.8 * pinch + 3.8 * smoothstep(14.0, 42.0, Math.abs(z));

    const coastTransition = smoothstep(halfWidth - 3.6, halfWidth + 5.2, distFromCenter);
    const deepTrench = 1.0 - smoothstep(1.2, halfWidth - 1.5, distFromCenter);

    // Continental landmass mountain relief
    const ridgeVal = ridged(x * 0.042 + 7.4, z * 0.042 + 2.1, 4);
    const broadVal = fbm(x * 0.018 - 4.2, z * 0.018 + 6.5, 4);
    const landElev = 1.15 + ridgeVal * 6.8 + broadVal * 2.4 + smoothstep(halfWidth + 4, 48, distFromCenter) * 2.8;

    // Abyssal bathymetry with subtle underwater seamount ridge near chokepoint
    const seabedDetail = fbm(x * 0.065 + 1.2, z * 0.065 - 2.4, 3) * 0.95;
    const seamount = 1.35 * Math.exp(-((x - 1.5) ** 2 + (z + 6.0) ** 2) / 36.0);
    const seaElev = -1.65 - deepTrench * 3.1 + seabedDetail + seamount;

    let h = seaElev * (1.0 - coastTransition) + landElev * coastTransition;

    // Carve subtle flat coastal landing benches on West (-16, 4) & East (16, -5)
    const padW = Math.exp(-((x + 15.5) ** 2 + (z - 4.0) ** 2) / 24.0);
    const padE = Math.exp(-((x - 15.5) ** 2 + (z + 5.0) ** 2) / 24.0);
    const padS = Math.exp(-((x - 12.5) ** 2 + (z - 15.5) ** 2) / 22.0);
    h = h * (1 - padW * 0.65) + 1.45 * (padW * 0.65);
    h = h * (1 - padE * 0.65) + 1.65 * (padE * 0.65);
    h = h * (1 - padS * 0.55) + 2.1 * (padS * 0.55);
    return h;
  }

  function sampleMaritimeStrait(x, z) {
    // Narrow shipping strait curved diagonally between steep mountainous headlands
    const warp = fbm(x * 0.025 + 1.9, z * 0.025 + 4.3, 3) * 4.5;
    const straitCenter = 5.0 * Math.sin(z * 0.068 + 0.35) + 0.16 * z + warp * 0.42;
    const dist = Math.abs(x - straitCenter);

    const pinch = 1.0 - 0.52 * Math.exp(-((z + 2.0) ** 2) / 180.0);
    const halfWidth = 9.4 * pinch + 5.0 * smoothstep(15.0, 44.0, Math.abs(z));

    const landMask = smoothstep(halfWidth - 2.8, halfWidth + 4.5, dist);
    const fairway = 1.0 - smoothstep(1.0, halfWidth - 1.2, dist);

    const ridgeVal = ridged(x * 0.048 - 2.1, z * 0.048 + 5.4, 4);
    const broadVal = fbm(x * 0.02 + 8.1, z * 0.02 - 3.3, 4);
    const landElev = 1.4 + ridgeVal * 8.2 + broadVal * 2.5 + smoothstep(halfWidth + 4, 44, dist) * 2.6;
    const seaElev = -1.4 - fairway * 2.8 + fbm(x * 0.07, z * 0.07, 3) * 0.65;

    let h = seaElev * (1.0 - landMask) + landElev * landMask;

    // Two dramatic rocky navigation islets near channel edges
    const islet1 = 3.2 * Math.exp(-((x - 4.8) ** 2 + (z - 9.5) ** 2) / 9.5);
    const islet2 = 2.6 * Math.exp(-((x + 5.2) ** 2 + (z + 12.0) ** 2) / 8.0);
    h += islet1 + islet2;

    // Flat port quay apron on NW bank (-13, -6)
    const quay = Math.exp(-((x + 12.8) ** 2 + (z + 5.5) ** 2) / 26.0);
    h = h * (1 - quay * 0.72) + 0.85 * (quay * 0.72);
    return h;
  }

  function sampleMountainMegaproject(x, z) {
    // Deep alpine S-curve gorge sliced through dramatic ridged peaks
    const warp = fbm(x * 0.03 + 2.5, z * 0.03 - 1.1, 3) * 3.4;
    const gorgeCenter = 4.6 * Math.sin(z * 0.072) + warp * 0.35;
    const dist = Math.abs(x - gorgeCenter);

    // Dam sits at z = -2.0; upstream (z < -2) widens into reservoir basin
    const upstreamMask = smoothstep(0.5, -5.0, z);
    const gorgeHalfWidth = 3.8 + upstreamMask * 5.8 + smoothstep(8, 36, Math.abs(z)) * 2.5;
    const wallSlope = smoothstep(gorgeHalfWidth - 1.8, gorgeHalfWidth + 8.5, dist);

    const alpineRidges = ridged(x * 0.044 + 4.2, z * 0.044 - 3.7, 5);
    const detail = fbm(x * 0.09, z * 0.09, 3) * 1.1;
    const peakElev = 3.5 + alpineRidges * 9.8 + detail + smoothstep(14, 48, dist) * 2.8;

    // Downstream floor sits deep at -1.5; upstream reservoir floor at -1.4 under waterLevel=+2.15
    const floorElev = -1.6 + 0.8 * smoothstep(2.0, gorgeHalfWidth, dist) + detail * 0.35;
    let h = floorElev * (1.0 - wallSlope) + peakElev * wallSlope;

    // Pinch cliff abutments tight right at dam axis (z ≈ -2.0)
    const damAxis = Math.exp(-((z + 2.0) ** 2) / 14.0);
    const abutment = smoothstep(3.0, 6.2, dist) * damAxis * 2.2;
    h += abutment;
    return h;
  }

  function getHeight(x, z) {
    if (preset === 'maritime-strait') return sampleMaritimeStrait(x, z);
    if (preset === 'mountain-megaproject') return sampleMountainMegaproject(x, z);
    return sampleSubseaCorridor(x, z);
  }

  function getNormal(x, z, eps = 0.25) {
    const hL = getHeight(x - eps, z);
    const hR = getHeight(x + eps, z);
    const hD = getHeight(x, z - eps);
    const hU = getHeight(x, z + eps);
    return new THREE.Vector3(hL - hR, 2.0 * eps, hD - hU).normalize();
  }

  return { preset, seed, waterLevel, getHeight, getNormal };
}

/**
 * Custom GLSL Topographic DEM Contour Shader Material.
 * Uses WebGL2 built-in fwidth() for razor-sharp anti-aliased elevation isolines at any zoom.
 */
function createTerrainShaderMaterial(palette, waterLevel, preset) {
  const cAccent = new THREE.Color(palette.accent || '#38BDF8');
  const cWarn = new THREE.Color(palette.warning || '#F59E0B');
  const cBg = new THREE.Color(palette.bg || '#070C15');

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uWaterLevel: { value: waterLevel },
      uAccent: { value: cAccent },
      uWarn: { value: cWarn },
      uBgColor: { value: cBg },
      uSunDir: { value: new THREE.Vector3(0.66, 0.42, 0.56).normalize() },
      uRimDir: { value: new THREE.Vector3(-0.72, 0.36, -0.58).normalize() },
      uIsAlpine: { value: preset === 'mountain-megaproject' ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vNormalDir;
      varying float vElev;

      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        vElev = position.y;
        vNormalDir = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;

      uniform float uTime;
      uniform float uWaterLevel;
      uniform vec3 uAccent;
      uniform vec3 uWarn;
      uniform vec3 uBgColor;
      uniform vec3 uSunDir;
      uniform vec3 uRimDir;
      uniform float uIsAlpine;

      varying vec3 vWorldPos;
      varying vec3 vNormalDir;
      varying float vElev;

      float contourBand(float val, float spacing, float widthPx) {
        float scaled = val / spacing;
        float fw = max(fwidth(scaled), 0.0006);
        float dist = abs(fract(scaled - 0.5) - 0.5) / fw;
        return 1.0 - smoothstep(widthPx * 0.45, widthPx * 1.15, dist);
      }

      float gridLine(vec2 coord, float spacing, float widthPx) {
        vec2 sc = coord / spacing;
        vec2 fw = max(fwidth(sc), vec2(0.0006));
        vec2 d = abs(fract(sc - 0.5) - 0.5) / fw;
        float line = 1.0 - smoothstep(widthPx * 0.45, widthPx * 1.15, min(d.x, d.y));
        return line;
      }

      void main() {
        vec3 N = normalize(vNormalDir);
        float relElev = vElev - uWaterLevel;
        float slope = 1.0 - clamp(N.y, 0.0, 1.0);

        // Grazing documentary key + cool back rim lighting
        float ndl = max(dot(N, uSunDir), 0.0);
        float rim = max(dot(N, uRimDir), 0.0);
        float hemi = 0.5 + 0.5 * N.y;

        // Hypsometric dark slate-navy terrain palette
        vec3 colAbyss = vec3(0.024, 0.055, 0.105);
        vec3 colShelf = vec3(0.045, 0.115, 0.185);
        vec3 colLow = vec3(0.062, 0.105, 0.172);
        vec3 colMid = vec3(0.095, 0.165, 0.258);
        vec3 colHigh = vec3(0.165, 0.275, 0.405);
        vec3 colPeak = vec3(0.275, 0.415, 0.555);

        vec3 baseCol;
        if (relElev < 0.0) {
          float depthT = clamp(-relElev / 4.8, 0.0, 1.0);
          baseCol = mix(colShelf, colAbyss, smoothstep(0.0, 1.0, depthT));
        } else {
          float h1 = smoothstep(0.0, 3.2, relElev);
          float h2 = smoothstep(2.8, 7.6, relElev);
          float h3 = smoothstep(7.2, 11.5, relElev);
          baseCol = mix(colLow, colMid, h1);
          baseCol = mix(baseCol, colHigh, h2);
          baseCol = mix(baseCol, colPeak, h3 * (0.65 + 0.35 * uIsAlpine));
          // Darken sheer cliff faces slightly for crisp cartographic relief
          baseCol = mix(baseCol, vec3(0.045, 0.082, 0.138), slope * 0.42);
        }

        // Shade terrain with crisp grazing sunlight & subtle cool rim
        vec3 lit = baseCol * (0.42 + 0.36 * hemi + 1.15 * pow(ndl, 1.15));
        lit += vec3(0.11, 0.24, 0.38) * pow(rim, 1.8) * (0.28 + 0.55 * slope);

        // Anti-aliased topographic elevation contour isolines
        float minorC = contourBand(relElev, 0.52, 0.95);
        float majorC = contourBand(relElev, 2.60, 1.55);

        // Distance-attenuated contour intensity so far horizon stays clean
        float distCam = length(vWorldPos.xz);
        float nearFade = 1.0 - smoothstep(34.0, 68.0, distCam);

        if (relElev >= -0.05) {
          // Land topographic contours
          vec3 minorCol = mix(vec3(0.20, 0.42, 0.62), uAccent, 0.25);
          vec3 majorCol = mix(vec3(0.38, 0.72, 0.96), uAccent, 0.62);
          lit = mix(lit, minorCol, minorC * 0.46 * nearFade);
          lit = mix(lit, majorCol, majorC * 0.86 * nearFade);
        } else {
          // Submerged bathymetric contours
          float bathyMinor = contourBand(relElev, 0.65, 0.95);
          float bathyMajor = contourBand(relElev, 2.00, 1.35);
          lit = mix(lit, vec3(0.10, 0.36, 0.55), bathyMinor * 0.36 * nearFade);
          lit = mix(lit, uAccent * 0.65, bathyMajor * 0.55 * nearFade);
        }

        // Crisp luminous shoreline contour right at waterLevel
        float shoreGlow = exp(-abs(relElev) * 10.5);
        float shoreEdge = 1.0 - smoothstep(0.0, 0.11, abs(relElev));
        if (uIsAlpine < 0.5 || vWorldPos.z < -1.8) {
          lit += uAccent * (shoreGlow * 0.42 + shoreEdge * 0.82) * nearFade;
        }

        // Subtle cartographic lat/lon grid ticks across terrain
        float macroGrid = gridLine(vWorldPos.xz, 12.0, 0.85);
        lit = mix(lit, vec3(0.28, 0.52, 0.72), macroGrid * 0.13 * nearFade);

        // Deterministic slow tactical topographic scan wave sweeping radially from chokepoint
        float scanRadius = mod(uTime * 7.5, 56.0);
        float scanRing = exp(-abs(distCam - scanRadius) * 0.42) * smoothstep(56.0, 38.0, scanRadius);
        lit += uAccent * scanRing * (0.10 + 0.32 * majorC) * nearFade;

        // Smooth radial horizon fog blending seamlessly into dark navy documentary void
        float fogFactor = smoothstep(38.0, 74.0, distCam);
        vec3 finalCol = mix(lit, uBgColor, fogFactor);

        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

/**
 * Translucent Tactical Matte Ocean / Reservoir Plane with depth absorption & shoreline rim.
 */
function createOceanMesh(sampler, palette, size = 140, segs = 200) {
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const terrainElevAttr = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    terrainElevAttr[i] = sampler.getHeight(x, z);
  }
  geo.setAttribute('aTerrainElev', new THREE.BufferAttribute(terrainElevAttr, 1));

  const cAccent = new THREE.Color(palette.accent || '#38BDF8');
  const cBg = new THREE.Color(palette.bg || '#070C15');

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0.0 },
      uWaterLevel: { value: sampler.waterLevel },
      uAccent: { value: cAccent },
      uBgColor: { value: cBg },
      uIsAlpine: { value: sampler.preset === 'mountain-megaproject' ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      attribute float aTerrainElev;
      varying vec3 vWorldPos;
      varying float vTerrainElev;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vTerrainElev = aTerrainElev;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;

      uniform float uTime;
      uniform float uWaterLevel;
      uniform vec3 uAccent;
      uniform vec3 uBgColor;
      uniform float uIsAlpine;

      varying vec3 vWorldPos;
      varying float vTerrainElev;

      float gridLine(vec2 coord, float spacing, float widthPx) {
        vec2 sc = coord / spacing;
        vec2 fw = max(fwidth(sc), vec2(0.0006));
        vec2 d = abs(fract(sc - 0.5) - 0.5) / fw;
        return 1.0 - smoothstep(widthPx * 0.45, widthPx * 1.15, min(d.x, d.y));
      }

      void main() {
        // In mountain-megaproject, reservoir exists only upstream of dam (z < -2.0)
        if (uIsAlpine > 0.5 && vWorldPos.z > -2.05) discard;

        float depth = uWaterLevel - vTerrainElev;
        if (depth <= 0.02) discard;

        float distCam = length(vWorldPos.xz);
        float nearFade = 1.0 - smoothstep(38.0, 74.0, distCam);

        // Animated subtle capillary sheen
        float wave1 = sin(vWorldPos.x * 0.65 + vWorldPos.z * 0.42 + uTime * 1.15);
        float wave2 = cos(vWorldPos.x * 0.38 - vWorldPos.z * 0.85 - uTime * 0.85);
        float ripple = (wave1 * 0.5 + wave2 * 0.5) * 0.5 + 0.5;

        // Depth-based marine absorption
        vec3 shallowCol = vec3(0.048, 0.165, 0.275);
        vec3 abyssCol = vec3(0.018, 0.042, 0.088);
        vec3 waterCol = mix(shallowCol, abyssCol, smoothstep(0.0, 3.6, depth));
        waterCol += vec3(0.025, 0.075, 0.125) * ripple * 0.35;

        // Crisp tactical nautical coordinate grid + micro-ticks
        float majorGrid = gridLine(vWorldPos.xz, 12.0, 0.95);
        float minorGrid = gridLine(vWorldPos.xz, 4.0, 0.65);
        waterCol += uAccent * (majorGrid * 0.24 + minorGrid * 0.06) * nearFade;

        // Luminous shallow-shelf coastline highlight
        float foam = exp(-depth * 4.2);
        waterCol += uAccent * foam * 0.55 * nearFade;

        // Translucent enough to reveal glowing submerged bathymetric contours underneath!
        float alpha = mix(0.48, 0.72, smoothstep(0.0, 3.2, depth));
        waterCol = mix(waterCol, uBgColor, smoothstep(38.0, 74.0, distCam));
        alpha = mix(alpha, 0.96, smoothstep(44.0, 72.0, distCam));

        gl_FragColor = vec4(waterCol, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = sampler.waterLevel;
  mesh.renderOrder = 2;
  return { mesh, material: mat };
}

/**
 * Build grounded low-poly architectural infrastructure landmarks seated on terrain height.
 */
function buildLandmarkModel(lm, sampler) {
  const group = new THREE.Group();
  const x = lm.pos[0];
  const z = lm.pos[2] ?? lm.pos[1] ?? 0;
  const groundY = sampler.getHeight(x, z);
  const y = lm.pos.length === 3 ? (lm.groundSnap === false ? lm.pos[1] : groundY + (lm.yOffset || 0)) : groundY;
  group.position.set(x, y, z);
  if (lm.rotY) group.rotation.y = lm.rotY;

  const accentColor = new THREE.Color(lm.color || '#38BDF8');
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x162234,
    roughness: 0.55,
    metalness: 0.45,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x26354a,
    roughness: 0.82,
    metalness: 0.1,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: accentColor });
  const amberGlow = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const redGlow = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const animated = [];

  if (lm.type === 'landing_station') {
    // Concrete coastal apron pad embedded cleanly into slope
    const pad = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 2.8), concreteMat);
    pad.position.y = -0.35;
    group.add(pad);

    // Main armored cable landing facility hall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 1.7), darkSteel);
    hall.position.set(-0.2, 0.72, 0);
    group.add(hall);

    // Glowing roof status strip
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.12, 1.76), glowMat);
    strip.position.set(-0.2, 1.24, 0);
    group.add(strip);

    // Comm tower + telemetry dish
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.5, 6), darkSteel);
    mast.position.set(0.95, 1.4, -0.45);
    group.add(mast);

    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 12, 1, true), concreteMat);
    dish.position.set(0.95, 2.4, -0.45);
    dish.rotation.z = Math.PI * 0.35;
    group.add(dish);

    // Subtle translucent vertical light spire
    const spireMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.18, 5.2, 8), spireMat);
    spire.position.set(-0.2, 3.6, 0);
    group.add(spire);

    const halo = new THREE.Mesh(new THREE.RingGeometry(1.55, 1.82, 32), new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.42;
    group.add(halo);
    animated.push((t) => {
      const s = 1.0 + 0.14 * Math.sin(t * 2.8 + x);
      halo.scale.set(s, s, 1);
      spireMat.opacity = 0.22 + 0.12 * Math.sin(t * 3.1 + z);
    });
  } else if (lm.type === 'port_crane') {
    // Concrete pier quay
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.8, 3.6), concreteMat);
    pier.position.y = -0.5;
    group.add(pier);

    // 3 iconic ship-to-shore gantry cranes
    for (let i = -1; i <= 1; i++) {
      const cg = new THREE.Group();
      cg.position.set(i * 1.95, 0.4, 0.35);

      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.5, 0.16), darkSteel);
      legL.position.set(-0.35, 1.25, -0.3);
      const legR = legL.clone();
      legR.position.set(0.35, 1.25, -0.3);
      const legF1 = legL.clone();
      legF1.position.set(-0.35, 1.25, 0.3);
      const legF2 = legL.clone();
      legF2.position.set(0.35, 1.25, 0.3);
      cg.add(legL, legR, legF1, legF2);

      // Horizontal cantilevered gantry boom reaching over water
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 3.8), darkSteel);
      boom.position.set(0, 2.35, 0.75);
      cg.add(boom);

      // Top apex + stay cable struts
      const apex = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.22), darkSteel);
      apex.position.set(0, 2.9, -0.1);
      cg.add(apex);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), amberGlow);
      beacon.position.set(0, 3.4, -0.1);
      cg.add(beacon);

      const tipLight = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), glowMat);
      tipLight.position.set(0, 2.48, 2.55);
      cg.add(tipLight);

      group.add(cg);
    }

    // Muted container stacks on the pier apron
    const boxColors = [0x1f3c5c, 0x4a252c, 0x3b331d, 0x1e3545];
    for (let c = 0; c < 6; c++) {
      const cm = new THREE.MeshStandardMaterial({ color: boxColors[c % boxColors.length], roughness: 0.75 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.42), cm);
      box.position.set(-2.2 + (c % 3) * 1.15, 0.62 + Math.floor(c / 3) * 0.44, -1.05);
      group.add(box);
    }
  } else if (lm.type === 'radar_tower') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.25, 1.2, 8), concreteMat);
    base.position.y = -0.2;
    group.add(base);

    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.58, 3.8, 6), darkSteel);
    tower.position.y = 2.1;
    group.add(tower);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.22, 12), concreteMat);
    deck.position.y = 3.95;
    group.add(deck);

    // Rotating radar bar + translucent volumetric sweep wedge
    const rotor = new THREE.Group();
    rotor.position.y = 4.35;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.26, 0.14), glowMat);
    rotor.add(bar);

    const sweepMat = new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sweepGeo = new THREE.CircleGeometry(6.8, 24, 0, Math.PI * 0.36);
    sweepGeo.rotateX(-Math.PI / 2);
    const sweep = new THREE.Mesh(sweepGeo, sweepMat);
    sweep.position.y = -0.15;
    rotor.add(sweep);
    group.add(rotor);

    const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), redGlow);
    strobe.position.y = 4.78;
    group.add(strobe);

    animated.push((t) => {
      rotor.rotation.y = t * 1.35 + x * 0.2;
      const pulse = 0.65 + 0.35 * Math.sin(t * 6.0);
      strobe.scale.setScalar(0.85 + 0.35 * pulse);
    });
  } else if (lm.type === 'dam_wall') {
    // Curved segmented reinforced-concrete arch dam spanning canyon narrows
    const segs = 12;
    const spanAngle = Math.PI * 0.42;
    const radius = 9.5;
    for (let i = 0; i < segs; i++) {
      const a = -spanAngle * 0.5 + (i / (segs - 1)) * spanAngle;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.45, 6.2, 1.35), concreteMat);
      wall.position.set(Math.sin(a) * radius, 0.6, Math.cos(a) * radius - radius);
      wall.rotation.y = a;
      group.add(wall);

      if (i % 2 === 0) {
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), amberGlow);
        lamp.position.set(Math.sin(a) * radius, 3.85, Math.cos(a) * radius - radius);
        group.add(lamp);
      }
      if (i >= 3 && i <= 8) {
        const gate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.3, 0.16), glowMat);
        gate.position.set(Math.sin(a) * (radius + 0.68), 1.9, Math.cos(a) * (radius + 0.68) - radius);
        gate.rotation.y = a;
        group.add(gate);
      }
    }
  } else if (lm.type === 'undersea_repeater') {
    // Subsea optical fiber repeater pod resting on seabed trench
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.9, 12), darkSteel);
    pod.rotation.z = Math.PI / 2;
    pod.position.y = 0.38;
    group.add(pod);

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 20), glowMat);
    ring1.rotation.y = Math.PI / 2;
    ring1.position.set(-0.55, 0.38, 0);
    const ring2 = ring1.clone();
    ring2.position.set(0.55, 0.38, 0);
    group.add(ring1, ring2);

    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), glowMat);
    orb.position.set(0, 0.85, 0);
    group.add(orb);

    animated.push((t) => {
      const s = 0.85 + 0.35 * (0.5 + 0.5 * Math.sin(t * 4.5 + x));
      orb.scale.setScalar(s);
    });
  } else if (lm.type === 'coastal_city_cluster') {
    // Clustered matte low-poly architectural blocks with warm micro-lights
    const rand = mulberry32(Math.floor(Math.abs(x * 73 + z * 139)) + 77);
    const count = lm.count || 16;
    const spread = lm.spread || 5.2;
    for (let i = 0; i < count; i++) {
      const ox = (rand() - 0.5) * spread * 2.0;
      const oz = (rand() - 0.5) * spread * 2.0;
      const localGround = sampler.getHeight(x + ox, z + oz);
      if (localGround < sampler.waterLevel + 0.25) continue;

      const bw = 0.42 + rand() * 0.65;
      const bd = 0.42 + rand() * 0.65;
      const bh = 0.55 + Math.pow(rand(), 1.6) * 2.3;
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), darkSteel);
      bldg.position.set(ox, localGround - y + bh * 0.5 - 0.15, oz);
      group.add(bldg);

      // Subtle warm city window crown pinpoint
      if (rand() > 0.32) {
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(bw * 0.72, 0.08, bd * 0.72),
          rand() > 0.25 ? amberGlow : glowMat
        );
        crown.position.set(ox, localGround - y + bh - 0.12, oz);
        group.add(crown);
      }
    }
  }

  return { group, update: (t) => animated.forEach((fn) => fn(t)) };
}

/**
 * Default landmarks per preset when storyboard omits custom landmarks.
 */
function defaultLandmarksForPreset(preset) {
  if (preset === 'maritime-strait') {
    return [
      { id: 'port_nw', type: 'port_crane', pos: [-12.8, 0, -5.5], rotY: 0.45, color: '#F59E0B' },
      { id: 'radar_e', type: 'radar_tower', pos: [12.5, 0, -1.5], color: '#EF4444' },
      { id: 'city_w', type: 'coastal_city_cluster', pos: [-17.5, 0, 5.5], count: 18, spread: 5.5 },
      { id: 'city_e', type: 'coastal_city_cluster', pos: [17.0, 0, 8.5], count: 14, spread: 4.8 },
    ];
  }
  if (preset === 'mountain-megaproject') {
    return [
      { id: 'arch_dam', type: 'dam_wall', pos: [-0.8, 0, -2.0], rotY: 0.08, color: '#38BDF8', groundSnap: false },
      { id: 'ridge_radar', type: 'radar_tower', pos: [10.5, 0, -3.5], color: '#F59E0B' },
      { id: 'station_w', type: 'landing_station', pos: [-11.5, 0, 5.0], rotY: -0.35, color: '#38BDF8' },
    ];
  }
  // subsea-cable-corridor
  return [
    { id: 'station_west', type: 'landing_station', pos: [-15.5, 0, 4.0], rotY: 0.28, color: '#38BDF8' },
    { id: 'station_east', type: 'landing_station', pos: [15.5, 0, -5.0], rotY: -0.42, color: '#38BDF8' },
    { id: 'radar_south', type: 'radar_tower', pos: [12.5, 0, 15.5], color: '#F59E0B' },
    { id: 'repeater_mid', type: 'undersea_repeater', pos: [0.5, 0, -1.2], rotY: 0.3, color: '#EF4444' },
    { id: 'city_west', type: 'coastal_city_cluster', pos: [-20.5, 0, -6.5], count: 18, spread: 5.8 },
    { id: 'city_east', type: 'coastal_city_cluster', pos: [20.0, 0, 6.5], count: 16, spread: 5.2 },
  ];
}

/**
 * Assemble complete dark topographic DEM terrain, translucent ocean plane, and grounded landmarks.
 */
export function buildTerrainWorld(scene, config = {}) {
  const preset = config.preset || 'subsea-cable-corridor';
  const seed = Number.isFinite(config.seed) ? config.seed : 1047;
  const palette = config.palette || {};
  const size = 140;
  const segs = 250;

  const sampler = createTerrainSampler(preset, seed);

  // Build displaced DEM geometry with smooth analytic normals
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = sampler.getHeight(x, z);
    pos.setY(i, y);
    const n = sampler.getNormal(x, z, 0.28);
    norm.setXYZ(i, n.x, n.y, n.z);
  }
  pos.needsUpdate = true;
  norm.needsUpdate = true;

  const terrainMat = createTerrainShaderMaterial(palette, sampler.waterLevel, preset);
  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.renderOrder = 1;
  scene.add(terrainMesh);

  // Translucent tactical ocean / reservoir plane
  const ocean = createOceanMesh(sampler, palette, size, 190);
  scene.add(ocean.mesh);

  // Subtle atmospheric star / satellite altitude grid dust in upper sky
  const starGeo = new THREE.BufferGeometry();
  const rand = mulberry32(seed + 999);
  const starCount = 120;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (rand() - 0.5) * 160;
    starPos[i * 3 + 1] = 24 + rand() * 36;
    starPos[i * 3 + 2] = (rand() - 0.5) * 160;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x6495c4,
    size: 0.24,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Grounded low-poly architectural landmarks
  const lmConfigs = (config.landmarks && config.landmarks.length)
    ? config.landmarks
    : defaultLandmarksForPreset(preset);
  const landmarkGroup = new THREE.Group();
  const landmarkUpdaters = [];
  for (const lm of lmConfigs) {
    const built = buildLandmarkModel(lm, sampler);
    landmarkGroup.add(built.group);
    landmarkUpdaters.push(built.update);
  }
  scene.add(landmarkGroup);

  return {
    sampler,
    terrainMesh,
    oceanMesh: ocean.mesh,
    landmarkGroup,
    update(t) {
      terrainMat.uniforms.uTime.value = t;
      ocean.material.uniforms.uTime.value = t;
      for (const fn of landmarkUpdaters) fn(t);
    },
  };
}
