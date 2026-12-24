/**
 * Mini Studio — UI Native Motion Presets & Spring Physics (`presets.js`)
 * 100% offline, deterministic, zero external dependencies.
 *
 * Themes:
 *   - liquid-glass (palettes: twilight-glass, aurora-mint, obsidian-amber)
 *   - retro-95     (palette:  retro-95-teal)
 */

export const STAGE = Object.freeze({
  width: 1080,
  height: 1920,
  safeZone: Object.freeze({
    xMin: 60,
    xMax: 885,
    yMin: 250,
    yMax: 1500,
    width: 825,
    height: 1250,
  }),
});

export const PALETTES = Object.freeze({
  'twilight-glass': {
    id: 'twilight-glass',
    theme: 'liquid-glass',
    bgBase: '#060A18',
    bgGrad: 'radial-gradient(125% 90% at 20% 10%, #162254 0%, #090E24 52%, #050712 100%)',
    blobs: [
      { color: '#3B82F6', alpha: 0.72, cx: 240, cy: 480, rx: 430, ry: 430, ax: 130, ay: 95, fx: 1, fy: 2, phase: 0.2 },
      { color: '#A855F7', alpha: 0.66, cx: 740, cy: 760, rx: 460, ry: 420, ax: 150, ay: 120, fx: 2, fy: 1, phase: 1.7 },
      { color: '#06B6D4', alpha: 0.62, cx: 360, cy: 1180, rx: 420, ry: 390, ax: 140, ay: 110, fx: 1, fy: 1, phase: 3.1 },
      { color: '#EC4899', alpha: 0.46, cx: 790, cy: 1360, rx: 380, ry: 360, ax: 110, ay: 90, fx: 2, fy: 2, phase: 4.5 },
      { color: '#6366F1', alpha: 0.52, cx: 520, cy: 290, rx: 350, ry: 300, ax: 95, ay: 70, fx: 1, fy: 2, phase: 5.4 },
    ],
    glassFill: 'linear-gradient(148deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.08) 46%, rgba(186,230,253,0.12) 100%)',
    glassFillStrong: 'linear-gradient(150deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.10) 52%, rgba(165,180,252,0.16) 100%)',
    glassDark: 'rgba(8, 12, 28, 0.78)',
    border: 'rgba(255, 255, 255, 0.30)',
    specular: 'rgba(255, 255, 255, 0.88)',
    accent: '#38BDF8',
    accent2: '#A855F7',
    success: '#34D399',
    warning: '#FBBF24',
    textPrimary: '#F8FAFC',
    textSecondary: '#DBEAFE',
    textMuted: '#94A3B8',
    captionBg: 'rgba(7, 11, 26, 0.84)',
    captionHighlight: '#38BDF8',
  },

  'aurora-mint': {
    id: 'aurora-mint',
    theme: 'liquid-glass',
    bgBase: '#031217',
    bgGrad: 'radial-gradient(125% 90% at 78% 12%, #0C3B42 0%, #051B24 54%, #030C12 100%)',
    blobs: [
      { color: '#10B981', alpha: 0.70, cx: 260, cy: 520, rx: 450, ry: 420, ax: 135, ay: 100, fx: 1, fy: 2, phase: 0.6 },
      { color: '#06B6D4', alpha: 0.68, cx: 740, cy: 820, rx: 460, ry: 430, ax: 145, ay: 115, fx: 2, fy: 1, phase: 2.2 },
      { color: '#6366F1', alpha: 0.56, cx: 310, cy: 1240, rx: 420, ry: 380, ax: 125, ay: 95, fx: 1, fy: 1, phase: 3.7 },
      { color: '#2DD4BF', alpha: 0.58, cx: 710, cy: 360, rx: 380, ry: 330, ax: 110, ay: 85, fx: 2, fy: 2, phase: 5.0 },
      { color: '#34D399', alpha: 0.44, cx: 680, cy: 1390, rx: 360, ry: 340, ax: 100, ay: 80, fx: 1, fy: 2, phase: 1.1 },
    ],
    glassFill: 'linear-gradient(148deg, rgba(236,253,245,0.20) 0%, rgba(255,255,255,0.07) 48%, rgba(45,212,191,0.13) 100%)',
    glassFillStrong: 'linear-gradient(150deg, rgba(236,253,245,0.26) 0%, rgba(255,255,255,0.10) 52%, rgba(52,211,153,0.17) 100%)',
    glassDark: 'rgba(4, 20, 26, 0.80)',
    border: 'rgba(167, 243, 208, 0.34)',
    specular: 'rgba(236, 253, 245, 0.90)',
    accent: '#2DD4BF',
    accent2: '#38BDF8',
    success: '#34D399',
    warning: '#FCD34D',
    textPrimary: '#F8FAFC',
    textSecondary: '#CCFBF1',
    textMuted: '#99C7C2',
    captionBg: 'rgba(4, 18, 24, 0.86)',
    captionHighlight: '#2DD4BF',
  },

  'obsidian-amber': {
    id: 'obsidian-amber',
    theme: 'liquid-glass',
    bgBase: '#0C080D',
    bgGrad: 'radial-gradient(125% 90% at 30% 15%, #3B1E14 0%, #150C14 55%, #09060A 100%)',
    blobs: [
      { color: '#F59E0B', alpha: 0.68, cx: 280, cy: 520, rx: 440, ry: 410, ax: 140, ay: 95, fx: 1, fy: 2, phase: 0.4 },
      { color: '#EA580C', alpha: 0.60, cx: 740, cy: 860, rx: 450, ry: 420, ax: 135, ay: 110, fx: 2, fy: 1, phase: 2.0 },
      { color: '#DB2777', alpha: 0.48, cx: 300, cy: 1230, rx: 410, ry: 370, ax: 125, ay: 95, fx: 1, fy: 1, phase: 3.8 },
      { color: '#FBBF24', alpha: 0.50, cx: 720, cy: 360, rx: 370, ry: 320, ax: 110, ay: 80, fx: 2, fy: 2, phase: 5.1 },
      { color: '#F97316', alpha: 0.42, cx: 680, cy: 1400, rx: 360, ry: 330, ax: 95, ay: 80, fx: 1, fy: 2, phase: 1.5 },
    ],
    glassFill: 'linear-gradient(148deg, rgba(255,251,235,0.20) 0%, rgba(255,255,255,0.07) 48%, rgba(251,191,36,0.13) 100%)',
    glassFillStrong: 'linear-gradient(150deg, rgba(255,251,235,0.26) 0%, rgba(255,255,255,0.10) 52%, rgba(245,158,11,0.18) 100%)',
    glassDark: 'rgba(18, 12, 16, 0.82)',
    border: 'rgba(253, 230, 138, 0.34)',
    specular: 'rgba(255, 251, 235, 0.90)',
    accent: '#FBBF24',
    accent2: '#FB923C',
    success: '#34D399',
    warning: '#F59E0B',
    textPrimary: '#FFFBEB',
    textSecondary: '#FDE68A',
    textMuted: '#D6BFA8',
    captionBg: 'rgba(16, 10, 14, 0.88)',
    captionHighlight: '#FBBF24',
  },

  'retro-95-teal': {
    id: 'retro-95-teal',
    theme: 'retro-95',
    bgBase: '#008080',
    desktopTeal: '#008080',
    desktopDark: '#006868',
    dialogFace: '#C0C0C0',
    dialogLight: '#FFFFFF',
    dialogMidLight: '#DFDFDF',
    dialogMidDark: '#808080',
    dialogDark: '#000000',
    titleActiveStart: '#000080',
    titleActiveEnd: '#1084D0',
    titleInactiveStart: '#808080',
    titleInactiveEnd: '#A6A6A6',
    titleText: '#FFFFFF',
    textPrimary: '#000000',
    textSecondary: '#1F2937',
    accent: '#000080',
    progressFill: '#000080',
    tooltipBg: '#FFFFE1',
    captionBg: '#000080',
    captionHighlight: '#FFE600',
  },
});

export const SPRING_PRESETS = Object.freeze({
  glassPop:   { zeta: 0.64, omega: 22 },
  snappy:     { zeta: 0.72, omega: 26 },
  pillMorph:  { zeta: 0.78, omega: 20 },
  toggleSnap: { zeta: 0.58, omega: 32 },
  cardFloat:  { zeta: 0.82, omega: 16 },
  retroPop:   { zeta: 0.88, omega: 34 },
});

/**
 * Analytical closed-form damped harmonic oscillator spring response.
 * Maps t >= 0 -> 0..1 with physically accurate overshoot when zeta < 1.
 *
 * @param {number} t     Elapsed seconds since trigger
 * @param {number} zeta  Damping ratio (0.45..1.5; <1 underdamped bounce)
 * @param {number} omega Angular frequency rad/s (12..40; higher = snappier)
 */
export function spring(t, zeta = 0.72, omega = 24) {
  if (t <= 0) return 0;
  if (t > 2.5 && zeta * omega * t > 14) return 1;
  const z = Math.max(0.05, Number(zeta));
  const w = Math.max(1.0, Number(omega));
  if (z < 0.9999) {
    const wd = w * Math.sqrt(1 - z * z);
    const decay = Math.exp(-z * w * t);
    return 1 - decay * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t));
  }
  if (z <= 1.0001) {
    const decay = Math.exp(-w * t);
    return 1 - decay * (1 + w * t);
  }
  const s = Math.sqrt(z * z - 1);
  const r1 = -w * (z - s);
  const r2 = -w * (z + s);
  const c1 = r2 / (r2 - r1);
  const c2 = -r1 / (r2 - r1);
  return 1 - (c1 * Math.exp(r1 * t) + c2 * Math.exp(r2 * t));
}

export function springPreset(t, name = 'glassPop') {
  const p = SPRING_PRESETS[name] || SPRING_PRESETS.glassPop;
  return spring(t, p.zeta, p.omega);
}

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function invLerp(a, b, v) {
  if (b === a) return 0;
  return clamp01((v - a) / (b - a));
}

export function easeOutCubic(x) {
  const t = clamp01(x);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(x) {
  const t = clamp01(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutBack(x, s = 1.45) {
  const t = clamp01(x) - 1;
  return 1 + (s + 1) * t * t * t + s * t * t;
}

export function steppedTime(t, fps = 12) {
  return Math.floor(t * fps) / fps;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolvePalette(paletteName, theme) {
  if (paletteName && PALETTES[paletteName]) {
    return PALETTES[paletteName];
  }
  if (theme === 'retro-95') {
    return PALETTES['retro-95-teal'];
  }
  return PALETTES['twilight-glass'];
}
