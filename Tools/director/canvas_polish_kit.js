/**
 * Mini Studio — Director 2D Canvas/SVG Polish Kit
 * Pure deterministic helpers for 2D/HyperFrames/Canvas animations:
 *   - mulberry32(seed) deterministic PRNG
 *   - drawContactShadow() soft grounded world-tinted contact shadow
 *   - LayoutGuard (2D AABB overlap & unified 9:16 / 16:9 safe-zone validator)
 *   - blendPose() smooth eased pose interpolation (eliminates 1-frame teleports)
 *   - createCachedTexture() object-space cached paper/grain/halftone Canvas patterns
 *   - spawnAntiTwinningCrowd() staggered silhouettes/extras with unique scale/phase/palette
 */

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const SAFE_ZONES = {
  "9:16": { w: 1080, h: 1920, minX: 60, maxX: 885, minY: 250, maxY: 1500 },
  "16:9": { w: 1920, h: 1080, minX: 96, maxX: 1824, minY: 54, maxY: 950 },
};

export function easeOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t) {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Interpolate numeric properties between poseA and poseB smoothly (zero 1-frame teleports).
 */
export function blendPose(poseA, poseB, alpha, easeFn = easeInOutCubic) {
  const u = easeFn(alpha);
  const out = { ...poseA };
  for (const key of Object.keys(poseB)) {
    const a = poseA[key];
    const b = poseB[key];
    if (typeof a === "number" && typeof b === "number") {
      out[key] = a + (b - a) * u;
    } else if (u >= 0.5) {
      out[key] = b;
    }
  }
  return out;
}

/**
 * Soft world-tinted grounded contact shadow (draw BEFORE character/prop, never over text).
 */
export function drawContactShadow(ctx, cx, cy, rx, ry, tintRgb = "22, 18, 30", maxAlpha = 0.34) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(1, rx));
  const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
  grad.addColorStop(0, `rgba(${tintRgb}, ${maxAlpha})`);
  grad.addColorStop(0.6, `rgba(${tintRgb}, ${maxAlpha * 0.45})`);
  grad.addColorStop(1, `rgba(${tintRgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Object-space cached offscreen texture tile (paper, halftone, linen) — never per-frame random boil.
 */
export function createCachedTexture(kind = "paper", seed = 42, size = 160) {
  const rng = mulberry32(seed);
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");

  if (kind === "paper") {
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(40,32,24,0.04)";
      ctx.fillRect(rng() * size, rng() * size, 1 + rng() * 3, 1);
    }
  } else if (kind === "halftone") {
    const step = 8;
    ctx.fillStyle = "rgba(20,18,24,0.08)";
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const ox = ((y / step) % 2) * (step * 0.5);
        ctx.beginPath();
        ctx.arc(x + ox, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return c;
}

/**
 * 2D AABB Layout & Safe-Zone Collision Checker (catches overlapping labels/badges/hands).
 */
export class LayoutGuard {
  constructor(aspect = "9:16") {
    this.safe = SAFE_ZONES[aspect] || SAFE_ZONES["9:16"];
    this.boxes = [];
  }

  clear() {
    this.boxes.length = 0;
  }

  register(id, x, y, w, h, kind = "text") {
    this.boxes.push({ id, x, y, w, h, kind });
  }

  audit() {
    const issues = [];
    for (const b of this.boxes) {
      if (b.kind === "text" || b.kind === "hud") {
        if (b.x < this.safe.minX || b.x + b.w > this.safe.maxX || b.y < this.safe.minY || b.y + b.h > this.safe.maxY) {
          issues.push({ type: "SAFE_ZONE_BREACH", id: b.id, box: [b.x, b.y, b.w, b.h] });
        }
      }
    }
    for (let i = 0; i < this.boxes.length; i++) {
      for (let j = i + 1; j < this.boxes.length; j++) {
        const a = this.boxes[i];
        const b = this.boxes[j];
        const overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        if (overlap) {
          issues.push({ type: "OVERLAP", a: a.id, b: b.id });
        }
      }
    }
    return issues;
  }
}

/**
 * Generate deterministic anti-twinning 2D crowd/extras descriptors.
 */
export function spawnAntiTwinningCrowd({ count = 10, seed = 91, minX = 120, maxX = 860, baseY = 1260, palette = ["#334155", "#475569", "#3f3f46", "#44403c"] } = {}) {
  const rng = mulberry32(seed);
  const crowd = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const x = minX + t * (maxX - minX) + (rng() - 0.5) * 44;
    const depth = 0.78 + rng() * 0.32;
    crowd.push({
      x,
      y: baseY - (1 - depth) * 75,
      scale: depth,
      color: palette[Math.floor(rng() * palette.length)],
      phase: rng() * Math.PI * 2,
      bobSpeed: 1.5 + rng() * 0.9,
      headTilt: (rng() - 0.5) * 0.14,
    });
  }
  return crowd.sort((a, b) => a.scale - b.scale);
}
