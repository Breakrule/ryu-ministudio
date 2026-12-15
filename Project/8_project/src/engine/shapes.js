/**
 * shapes.js â€” pixel-perfect primitives, procedural props and ASCII sprite art.
 *
 * Everything here is ORIGINAL (authored in this file) â€” zero third-party art, zero licence risk.
 * All functions are pure & deterministic: same args => same pixels. Draw into a `PixelBuffer`.
 *
 * Sections
 *   1. Primitives   : polygon, roundRect, ring, bezier, star, arrow, heart, bolt, gear, diamond
 *   2. Outline pass : `outlineMask` selective dark-shade outline around any drawn shape callback
 *   3. ASCII sprites: `drawAscii` + `SPRITES` (heart, star, coin x4, gem, bolt, key, flame x3, sparkle x4, cloudâ€¦)
 *   4. Props        : cloud, tree, house, chest, bottle, battery, magnifier, lightbulb, rocket, clock
 */

import { hexToU32, parseHex, clamp01 } from "./pixel-renderer.js";

const u = (c) => (typeof c === "number" ? c : hexToU32(c));

/** Darken / lighten a hex colour (amt -1..1). Used for hue-aware outlines instead of pure black. */
export function shade(hex, amt) {
  const [r, g, b] = parseHex(hex);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  const h = (v) => f(v).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ 1. Primitives â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/** Scanline polygon fill. pts = [[x,y],...]. Optional 1-px outline colour. */
export function drawPolygon(fb, pts, fill, outline = null) {
  if (!pts || pts.length < 3) return;
  const f = u(fill);
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  minY = Math.max(0, Math.floor(minY));
  maxY = Math.min(fb.h - 1, Math.ceil(maxY));
  for (let y = minY; y <= maxY; y++) {
    const yc = y + 0.5;
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
        xs.push(a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const x0 = Math.round(xs[k]);
      const x1 = Math.round(xs[k + 1]);
      for (let x = x0; x < x1; x++) fb.setPixel(x, y, f);
    }
  }
  if (outline) {
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      fb.drawLine(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1]), outline);
    }
  }
}

/** Rounded rectangle with optional outline (radius in px). */
export function drawRoundRect(fb, x, y, w, h, r, fill, outline = null) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  r = Math.max(0, Math.min(r, (Math.min(w, h) / 2) | 0));
  const f = u(fill);
  const o = outline ? u(outline) : null;
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      const cx = xx < r ? r - 1 - xx : xx >= w - r ? xx - (w - r) : -1;
      const cy = yy < r ? r - 1 - yy : yy >= h - r ? yy - (h - r) : -1;
      let inside = true;
      let edge = xx === 0 || yy === 0 || xx === w - 1 || yy === h - 1;
      if (cx >= 0 && cy >= 0) {
        const d = Math.hypot(cx + 0.5, cy + 0.5);
        inside = d <= r;
        edge = inside && d > r - 1.2;
      }
      if (!inside) continue;
      fb.setPixel(x + xx, y + yy, o && edge ? o : f);
    }
  }
}

/** Ring / donut (outer r1, inner r0). */
export function drawRing(fb, cx, cy, r1, r0, hex) {
  const c = u(hex);
  for (let y = -r1; y <= r1; y++) {
    for (let x = -r1; x <= r1; x++) {
      const d = Math.hypot(x, y);
      if (d <= r1 + 0.2 && d >= r0 - 0.2) fb.setPixel(Math.round(cx + x), Math.round(cy + y), c);
    }
  }
}

/** Quadratic/cubic bezier as connected 1-px line segments. pts = 3 or 4 control points. */
export function drawBezier(fb, pts, hex, steps = 40) {
  let px = null;
  let py = null;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const m = 1 - t;
    let x;
    let y;
    if (pts.length === 3) {
      x = m * m * pts[0][0] + 2 * m * t * pts[1][0] + t * t * pts[2][0];
      y = m * m * pts[0][1] + 2 * m * t * pts[1][1] + t * t * pts[2][1];
    } else {
      x = m ** 3 * pts[0][0] + 3 * m * m * t * pts[1][0] + 3 * m * t * t * pts[2][0] + t ** 3 * pts[3][0];
      y = m ** 3 * pts[0][1] + 3 * m * m * t * pts[1][1] + 3 * m * t * t * pts[2][1] + t ** 3 * pts[3][1];
    }
    x = Math.round(x);
    y = Math.round(y);
    if (px !== null) fb.drawLine(px, py, x, y, hex);
    px = x;
    py = y;
  }
}

/** N-point star. `inner` is inner/outer radius ratio. */
export function drawStar(fb, cx, cy, r, fill, outline = null, points = 5, inner = 0.45, rot = -Math.PI / 2) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = rot + (i * Math.PI) / points;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  drawPolygon(fb, pts, fill, outline);
}

/** Thick arrow from (x0,y0) to (x1,y1). */
export function drawArrow(fb, x0, y0, x1, y1, thick, fill, outline = null) {
  const a = Math.atan2(y1 - y0, x1 - x0);
  const len = Math.hypot(x1 - x0, y1 - y0);
  const head = Math.min(len * 0.5, thick * 2.4);
  const nx = -Math.sin(a);
  const ny = Math.cos(a);
  const bx = x1 - Math.cos(a) * head;
  const by = y1 - Math.sin(a) * head;
  const hw = thick * 1.4;
  const t2 = thick / 2;
  drawPolygon(
    fb,
    [
      [x0 + nx * t2, y0 + ny * t2],
      [bx + nx * t2, by + ny * t2],
      [bx + nx * hw, by + ny * hw],
      [x1, y1],
      [bx - nx * hw, by - ny * hw],
      [bx - nx * t2, by - ny * t2],
      [x0 - nx * t2, y0 - ny * t2],
    ],
    fill,
    outline,
  );
}

/** Heart (vector) â€” scale s â‰ˆ half-width. */
export function drawHeart(fb, cx, cy, s, fill, outline = null) {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    const x = 16 * Math.sin(t) ** 3;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    pts.push([cx + (x / 16) * s, cy + (y / 16) * s]);
  }
  drawPolygon(fb, pts, fill, outline);
}

/** Lightning bolt. */
export function drawBolt(fb, cx, cy, s, fill, outline = null) {
  const p = [
    [0.15, -1],
    [-0.55, 0.1],
    [-0.05, 0.1],
    [-0.3, 1],
    [0.6, -0.2],
    [0.08, -0.2],
    [0.45, -1],
  ].map(([x, y]) => [cx + x * s, cy + y * s]);
  drawPolygon(fb, p, fill, outline);
}

/** Cog / gear with `teeth` teeth, rotating by `rot` radians. */
export function drawGear(fb, cx, cy, r, teeth, rot, fill, outline = null, holeHex = null) {
  const pts = [];
  const n = teeth * 4;
  for (let i = 0; i < n; i++) {
    const phase = i % 4;
    const rr = phase === 1 || phase === 2 ? r : r * 0.78;
    const a = rot + (i / n) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  drawPolygon(fb, pts, fill, outline);
  if (holeHex) fb.fillCircle(Math.round(cx), Math.round(cy), Math.max(2, Math.round(r * 0.28)), holeHex, outline);
}

/** Diamond / rhombus. */
export function drawDiamond(fb, cx, cy, rx, ry, fill, outline = null) {
  drawPolygon(fb, [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]], fill, outline);
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ 2. Outline pass â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Render `drawFn(fb)` then add a 1-px outline around everything it drew, in `outlineHex`
 * (use `shade(fill,-0.55)` for hue-aware outlines â€” a signature trait of this style).
 * Works by snapshotting alpha-agnostic pixel differences against a scratch copy.
 */
export function outlineMask(fb, drawFn, outlineHex, diagonal = false) {
  const before = fb.u32.slice();
  drawFn(fb);
  const o = u(outlineHex);
  const w = fb.w;
  const h = fb.h;
  const changed = new Uint8Array(w * h);
  for (let i = 0; i < changed.length; i++) if (fb.u32[i] !== before[i]) changed[i] = 1;
  const nb = diagonal
    ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]
    : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (changed[y * w + x]) continue;
      for (const [dx, dy] of nb) {
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < w && yy < h && changed[yy * w + xx]) {
          fb.u32[y * w + x] = o;
          break;
        }
      }
    }
  }
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ 3. ASCII sprites â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Draw ASCII art. `rows` = array of strings; each char maps through `pal` ('.' / ' ' = transparent).
 * (x,y) = top-left unless `center` true. `scale` integer. `flip` mirrors horizontally.
 * `tint` optional fn(char)->hex override.
 */
export function drawAscii(fb, rows, pal, x, y, scale = 1, opts = {}) {
  const { center = false, flip = false, alpha = 1, hueMap = null } = opts;
  const h = rows.length;
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const ox = Math.round(center ? x - (w * scale) / 2 : x);
  const oy = Math.round(center ? y - (h * scale) / 2 : y);
  for (let j = 0; j < h; j++) {
    const row = rows[j];
    for (let i = 0; i < w; i++) {
      const ch = row[flip ? w - 1 - i : i];
      if (!ch || ch === "." || ch === " ") continue;
      const hex = (hueMap && hueMap[ch]) || pal[ch];
      if (!hex) continue;
      if (alpha >= 0.999) {
        const c = u(hex);
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) fb.setPixel(ox + i * scale + sx, oy + j * scale + sy, c);
      } else {
        const [r, g, b] = parseHex(hex);
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) fb.blendPixel(ox + i * scale + sx, oy + j * scale + sy, r, g, b, clamp01(alpha));
      }
    }
  }
}

/**
 * Original hand-authored sprites. Keys: o outline, a/b/c/d = 4-step ramp (darkâ†’light), w highlight.
 * Pair with `SPRITE_PALETTES[name]` or pass any {o,a,b,c,d,w} map (palette-swap = instant new object).
 */
export const SPRITES = {
  heart: [
    "..oo...oo..",
    ".oddo.occo.",
    "oddcccccbbo",
    "odcccccbbbo",
    "occcccbbbbo",
    ".occcbbbbo.",
    "..occbbbo..",
    "...obbbo...",
    "....obo....",
    ".....o.....",
  ],
  star: [
    ".....o.....",
    "....odo....",
    "...odcco...",
    "ooocccccooo",
    "odcccccccbo",
    ".occcccbbo.",
    "..occcbbo..",
    "..occbbbo..",
    ".occbo.obbo",
    ".obbo...obo",
    "..oo.....oo",
  ],
  gem: [
    "..oooooo..",
    ".oddccccbo",
    "odcccccbbo",
    "oooooooooo",
    ".occcbbbo.",
    "..occbbo..",
    "...obbo...",
    "....oo....",
  ],
  bolt: [
    "....oo.",
    "...occo",
    "..occo.",
    ".occcoo",
    "occccco",
    ".oocbo.",
    "...obo.",
    "..obo..",
    "..oo...",
  ],
  key: [
    ".oooo.......",
    "occddco.....",
    "ocoooco.....",
    "occddcooooo.",
    ".oooocccccco",
    ".....oooooco",
    ".......oco.o",
    ".......ooo..",
  ],
  cloud: [
    "......oooo......",
    "....oodddcoo....",
    "..ooddcccccco...",
    ".oddcccccccccoo.",
    "odcccccccccccbbo",
    "occcccccccccbbbo",
    ".ooobbbbbbbboooo",
    "....oooooooo....",
  ],
  skull: [
    "..oooooooo..",
    ".occcccccco.",
    "occcccccccco",
    "occooccooccb",
    "occooccooccb",
    "occcccooccbo",
    ".occcccccbo.",
    "..ocoocoobo.",
    "..obobobobo.",
    "...oooooo...",
  ],
};

/** Animated sprite frame sets. Use `frameAt(set, t, fps)`. */
export const SPRITE_FRAMES = {
  coin: [
    [
      "..oooo..",
      ".occddo.",
      "ocdccddo",
      "ocdccbbo",
      "ocdccbbo",
      "ocdbbbbo",
      ".obbbbo.",
      "..oooo..",
    ],
    [
      "...oo...",
      "..ocdo..",
      "..ocbo..",
      "..ocbo..",
      "..ocbo..",
      "..ocbo..",
      "..obbo..",
      "...oo...",
    ],
    [
      "...oo...",
      "...oo...",
      "...ob...",
      "...ob...",
      "...ob...",
      "...ob...",
      "...oo...",
      "...oo...",
    ],
    [
      "...oo...",
      "..odco..",
      "..obco..",
      "..obco..",
      "..obco..",
      "..obco..",
      "..obbo..",
      "...oo...",
    ],
  ],
  flame: [
    [
      "....o.....",
      "...ooo....",
      "..occoo...",
      "..occcco..",
      ".occddcco.",
      ".ocdddcbo.",
      ".ocdddcbo.",
      "..obbbbo..",
      "...oooo...",
    ],
    [
      ".....o....",
      "....oco...",
      "...occo...",
      "..occcoo..",
      ".occddcco.",
      ".ocdddcco.",
      ".ocdddcbo.",
      "..obbbbo..",
      "...oooo...",
    ],
    [
      "...o......",
      "..oco.....",
      "..occoo...",
      "..occcco..",
      ".occddcco.",
      ".ocdddcbo.",
      "..ocddbo..",
      "..obbbbo..",
      "...oooo...",
    ],
  ],
  sparkle: [
    ["..d..", "..d..", "ddwdd", "..d..", "..d.."],
    [".....", ".d.d.", "..w..", ".d.d.", "....."],
    ["..d..", "..d..", "ddwdd", "..d..", "..d.."],
    [".....", "..d..", ".dwd.", "..d..", "....."],
  ],
};

export const SPRITE_PALETTES = {
  heart: { o: "#3A0D2A", a: "#7A1138", b: "#C41E4F", c: "#F2476F", d: "#FFB3C6", w: "#FFFFFF" },
  star: { o: "#4A2F00", a: "#B26B00", b: "#F2A91A", c: "#FFD23F", d: "#FFF1A8", w: "#FFFFFF" },
  gem: { o: "#0C2A4A", a: "#1B5E9B", b: "#2E9BD6", c: "#7BD8F5", d: "#E3FAFF", w: "#FFFFFF" },
  bolt: { o: "#3B2A00", a: "#B27B00", b: "#F2B705", c: "#FFE14D", d: "#FFFBD0", w: "#FFFFFF" },
  key: { o: "#3B2A00", a: "#B27B00", b: "#F2B705", c: "#FFD23F", d: "#FFF1A8", w: "#FFFFFF" },
  cloud: { o: "#233A66", a: "#7D93BF", b: "#B9C8E6", c: "#E6EEFB", d: "#FFFFFF", w: "#FFFFFF" },
  skull: { o: "#1A1426", a: "#8C8AA6", b: "#C7C5DB", c: "#EEEDF7", d: "#FFFFFF", w: "#FFFFFF" },
  coin: { o: "#4A2F00", a: "#B26B00", b: "#F2A91A", c: "#FFD23F", d: "#FFF1A8", w: "#FFFFFF" },
  flame: { o: "#4A0F00", a: "#B22A00", b: "#F25C05", c: "#FFA21A", d: "#FFE066", w: "#FFFFFF" },
  sparkle: { o: "#000000", a: "#FFFFFF", b: "#FFFFFF", c: "#FFFFFF", d: "#FFF4B0", w: "#FFFFFF" },
};

/** Pick animation frame from a frame set at time t (looping). */
export function frameAt(frames, t, fps = 8) {
  const i = Math.floor(Math.max(0, t) * fps) % frames.length;
  return frames[i];
}

/** Convenience: draw a named static sprite with its default (or swapped) palette. */
export function drawSprite(fb, name, x, y, scale = 2, opts = {}) {
  const rows = SPRITES[name];
  if (!rows) return;
  drawAscii(fb, rows, opts.pal || SPRITE_PALETTES[name], x, y, scale, { center: true, ...opts });
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ 4. Procedural props â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export function drawPropCloud(fb, cx, cy, s, fill = "#EAF1FF", outline = "#5F78AD") {
  outlineMask(
    fb,
    (b) => {
      b.fillEllipse(Math.round(cx), Math.round(cy + s * 0.15), Math.round(s * 1.1), Math.round(s * 0.45), fill);
      b.fillCircle(Math.round(cx - s * 0.45), Math.round(cy - s * 0.05), Math.round(s * 0.5), fill);
      b.fillCircle(Math.round(cx + s * 0.1), Math.round(cy - s * 0.3), Math.round(s * 0.62), fill);
      b.fillCircle(Math.round(cx + s * 0.6), Math.round(cy - s * 0.02), Math.round(s * 0.45), fill);
    },
    outline,
  );
}

export function drawPropTree(fb, x, baseY, s, leaf = "#3FBF6A", trunk = "#8A5A2B", outline = "#17402A", sway = 0) {
  outlineMask(
    fb,
    (b) => {
      b.fillRect(Math.round(x - s * 0.1), Math.round(baseY - s * 0.55), Math.round(s * 0.2), Math.round(s * 0.55), trunk);
      b.fillCircle(Math.round(x + sway), Math.round(baseY - s * 0.85), Math.round(s * 0.5), leaf);
      b.fillCircle(Math.round(x - s * 0.3 + sway), Math.round(baseY - s * 0.6), Math.round(s * 0.34), shade(leaf, -0.12));
      b.fillCircle(Math.round(x + s * 0.32 + sway), Math.round(baseY - s * 0.62), Math.round(s * 0.34), shade(leaf, 0.1));
    },
    outline,
  );
}

export function drawPropHouse(fb, x, baseY, s, wall = "#F4E3C1", roof = "#D9573B", outline = "#3A1F14", door = "#7A4A2A") {
  outlineMask(
    fb,
    (b) => {
      b.fillRect(Math.round(x - s / 2), Math.round(baseY - s * 0.6), Math.round(s), Math.round(s * 0.6), wall);
      drawPolygon(b, [[x - s * 0.62, baseY - s * 0.6], [x, baseY - s * 1.05], [x + s * 0.62, baseY - s * 0.6]], roof);
      b.fillRect(Math.round(x - s * 0.1), Math.round(baseY - s * 0.32), Math.round(s * 0.2), Math.round(s * 0.32), door);
      b.fillRect(Math.round(x + s * 0.22), Math.round(baseY - s * 0.45), Math.round(s * 0.16), Math.round(s * 0.16), "#8FD3F4");
    },
    outline,
  );
}

/** Treasure chest. `open` 0..1 lifts the lid. */
export function drawPropChest(fb, cx, baseY, s, open = 0, wood = "#9A5B2B", band = "#F2B705", outline = "#2D1808") {
  const o = clamp01(open);
  outlineMask(
    fb,
    (b) => {
      b.fillRect(Math.round(cx - s / 2), Math.round(baseY - s * 0.5), Math.round(s), Math.round(s * 0.5), wood);
      b.fillRect(Math.round(cx - s / 2), Math.round(baseY - s * 0.32), Math.round(s), 2, band);
      const lidY = baseY - s * 0.5 - s * 0.28 - o * s * 0.2;
      b.fillRect(Math.round(cx - s / 2), Math.round(lidY), Math.round(s), Math.round(s * 0.28), shade(wood, 0.1));
      b.fillRect(Math.round(cx - 2), Math.round(lidY + s * 0.1), 4, 5, band);
      if (o > 0.05) b.fillRect(Math.round(cx - s / 2 + 2), Math.round(baseY - s * 0.5 - 1), Math.round(s - 4), 3, "#FFE680");
    },
    outline,
  );
}

export function drawPropBottle(fb, cx, baseY, s, liquid = "#4FC3F7", fillLevel = 0.6, glass = "#D6F1FF", outline = "#16384D") {
  outlineMask(
    fb,
    (b) => {
      const bw = Math.round(s * 0.5);
      const bh = Math.round(s * 0.62);
      b.fillRect(Math.round(cx - bw / 2), Math.round(baseY - bh), bw, bh, glass);
      b.fillRect(Math.round(cx - bw / 6 - 1), Math.round(baseY - bh - s * 0.22), Math.round(bw / 3) + 2, Math.round(s * 0.22), glass);
      const lh = Math.round(bh * clamp01(fillLevel));
      b.fillRect(Math.round(cx - bw / 2) + 1, Math.round(baseY - lh), bw - 2, lh, liquid);
      b.fillRect(Math.round(cx - bw / 6 - 1), Math.round(baseY - bh - s * 0.3), Math.round(bw / 3) + 2, 3, "#B07A3A");
    },
    outline,
  );
}

/** Battery with charge 0..1. */
export function drawPropBattery(fb, cx, cy, w, h, charge, good = "#5CE06B", warn = "#FF5D5D", shell = "#E6EAF2", outline = "#1B2233") {
  const c = clamp01(charge);
  const col = c > 0.3 ? good : warn;
  outlineMask(
    fb,
    (b) => {
      b.fillRect(Math.round(cx - w / 2), Math.round(cy - h / 2), w, h, shell);
      b.fillRect(Math.round(cx + w / 2), Math.round(cy - h / 4), 3, Math.round(h / 2), shell);
      b.fillRect(Math.round(cx - w / 2) + 2, Math.round(cy - h / 2) + 2, Math.max(0, Math.round((w - 4) * c)), h - 4, col);
    },
    outline,
  );
}

export function drawPropMagnifier(fb, cx, cy, r, ang = Math.PI / 4, glassHex = "#BDEBFF", frame = "#F2B705", outline = "#2D2005") {
  outlineMask(
    fb,
    (b) => {
      const hx = cx + Math.cos(ang) * r * 1.35;
      const hy = cy + Math.sin(ang) * r * 1.35;
      const tx = cx + Math.cos(ang) * r * 2.4;
      const ty = cy + Math.sin(ang) * r * 2.4;
      b.drawLine(Math.round(hx), Math.round(hy), Math.round(tx), Math.round(ty), "#7A4A2A");
      b.drawLine(Math.round(hx) + 1, Math.round(hy), Math.round(tx) + 1, Math.round(ty), "#7A4A2A");
      b.fillCircle(Math.round(cx), Math.round(cy), Math.round(r), frame);
      b.fillCircle(Math.round(cx), Math.round(cy), Math.round(r) - 2, glassHex);
    },
    outline,
  );
}

export function drawPropBulb(fb, cx, cy, r, on = 1, glassOn = "#FFE97A", glassOff = "#9AA4B8", base = "#6B7488", outline = "#1E2433") {
  outlineMask(
    fb,
    (b) => {
      b.fillCircle(Math.round(cx), Math.round(cy), Math.round(r), on > 0.5 ? glassOn : glassOff);
      b.fillRect(Math.round(cx - r * 0.45), Math.round(cy + r * 0.8), Math.round(r * 0.9), Math.round(r * 0.5), base);
      b.fillRect(Math.round(cx - r * 0.3), Math.round(cy + r * 1.3), Math.round(r * 0.6), 2, shade(base, -0.2));
    },
    outline,
  );
}

export function drawPropRocket(fb, cx, cy, s, flameT = 0, body = "#F4F6FB", accent = "#E8453C", window_ = "#6BC8FF", outline = "#1A2036") {
  outlineMask(
    fb,
    (b) => {
      drawPolygon(b, [[cx, cy - s], [cx + s * 0.32, cy - s * 0.35], [cx + s * 0.32, cy + s * 0.45], [cx - s * 0.32, cy + s * 0.45], [cx - s * 0.32, cy - s * 0.35]], body);
      drawPolygon(b, [[cx, cy - s], [cx + s * 0.32, cy - s * 0.35], [cx - s * 0.32, cy - s * 0.35]], accent);
      drawPolygon(b, [[cx + s * 0.32, cy + s * 0.1], [cx + s * 0.62, cy + s * 0.55], [cx + s * 0.32, cy + s * 0.45]], accent);
      drawPolygon(b, [[cx - s * 0.32, cy + s * 0.1], [cx - s * 0.62, cy + s * 0.55], [cx - s * 0.32, cy + s * 0.45]], accent);
      b.fillCircle(Math.round(cx), Math.round(cy - s * 0.1), Math.max(2, Math.round(s * 0.14)), window_);
      const fl = 0.7 + 0.3 * Math.abs(Math.sin(flameT * 24));
      drawPolygon(b, [[cx - s * 0.2, cy + s * 0.45], [cx, cy + s * (0.45 + 0.6 * fl)], [cx + s * 0.2, cy + s * 0.45]], "#FFB02E");
    },
    outline,
  );
}

/** Analog clock; `time01` 0..1 = fraction of a 12h face. */
export function drawPropClock(fb, cx, cy, r, time01, face = "#FFF8E6", rim = "#2B3A67", hand = "#1B1B2F") {
  fb.fillCircle(Math.round(cx), Math.round(cy), Math.round(r), face, rim);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    fb.setPixel(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(cy + Math.sin(a) * (r - 3)), u(hand));
  }
  const am = time01 * Math.PI * 24 - Math.PI / 2;
  const ah = time01 * Math.PI * 2 - Math.PI / 2;
  fb.drawLine(Math.round(cx), Math.round(cy), Math.round(cx + Math.cos(am) * (r - 4)), Math.round(cy + Math.sin(am) * (r - 4)), hand);
  fb.drawLine(Math.round(cx), Math.round(cy), Math.round(cx + Math.cos(ah) * (r * 0.5)), Math.round(cy + Math.sin(ah) * (r * 0.5)), "#E8453C");
}

/**
 * Transformed ASCII sprite (non-uniform scale, rotation) via nearest-neighbour inverse mapping â€” stays pixel-crisp.
 * (cx,cy) = centre. `scale` base integer scale; `sx/sy` extra squash/stretch; `rot` radians (applied in screen space).
 * Pair with `motion()` output: drawAsciiXform(fb, rows, pal, x + m.dx, y + m.dy, 3, m.sx, m.sy, m.rot).
 */
export function drawAsciiXform(fb, rows, pal, cx, cy, scale = 2, sx = 1, sy = 1, rot = 0, opts = {}) {
  const h = rows.length;
  const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const W = w * scale * Math.abs(sx);
  const H = h * scale * Math.abs(sy);
  const reach = Math.ceil(Math.hypot(W, H) / 2) + 1;
  const cs = Math.cos(-rot);
  const sn = Math.sin(-rot);
  const flip = opts.flip ? -1 : 1;
  const keepFn = opts.keep;
  for (let py = -reach; py <= reach; py++) {
    for (let px = -reach; px <= reach; px++) {
      const rx = px * cs - py * sn;
      const ry = px * sn + py * cs;
      const ux = Math.floor((rx / (scale * sx)) * flip + w / 2);
      const uy = Math.floor(ry / (scale * sy) + h / 2);
      if (ux < 0 || uy < 0 || ux >= w || uy >= h) continue;
      const ch = rows[uy][ux];
      if (!ch || ch === "." || ch === " ") continue;
      const hex = pal[ch];
      if (!hex) continue;
      const X = Math.round(cx + px);
      const Y = Math.round(cy + py);
      if (keepFn && !keepFn(X, Y)) continue;
      fb.setPixel(X, Y, u(hex));
    }
  }
}
