/**
 * mascot.js — "BLIP", the recurring signature character of pixel-animation-v2.
 *
 * Original design (a rounded square sensor-bot with an antenna bulb). Zero third-party art.
 * One mascot = brand: it hosts the explainer, reacts on beats, and its palette is re-skinned per episode
 * (`BLIP_PALETTES`) so each video looks distinct while the character stays recognisable.
 *
 *   drawBlip(fb, cx, cy, t, { expr, scale, pal, m, tPhase, flip })
 *     expr   : "neutral" | "happy" | "shock" | "sad" | "think" | "blink" (auto blink when `autoBlink`)
 *     m      : a motion() result {dx,dy,sx,sy,rot} for squash/stretch/slam directed animation
 *     tPhase : seconds, drives walk-step feet + antenna bulb flash
 */

import { drawAsciiXform } from "./shapes.js";

const rep = (c, n) => c.repeat(n);
const plain = () => "o" + rep("c", 11) + "bo";

const TOP = [
  "......oo......",
  ".....oggo.....",
  "......oo......",
  "..oooooooooo..",
  ".occcccccccco.",
  "occdddccccccbo",
];

const EYES = {
  neutral: ["o" + "cwwccccc" + "wwc" + "bo", "o" + "cwkccccc" + "wkc" + "bo"],
  happy: ["o" + "cckkccckkcc".slice(0, 11) + "bo", plain()],
  shock: ["o" + "cwwwcccwwwc".slice(0, 11) + "bo", "o" + "cwkwcccwkwc".slice(0, 11) + "bo"],
  sad: [plain(), "o" + "ckwcccccwkc".slice(0, 11) + "bo"],
  think: ["o" + "cwwcccccwwc".slice(0, 11) + "bo", "o" + "ckwcccccckc".slice(0, 11) + "bo"],
  blink: [plain(), "o" + "ckkcccccckk".slice(0, 11) + "bo"],
};

const MOUTH = {
  neutral: [plain(), "o" + rep("c", 5) + "kk" + rep("c", 4) + "bo"],
  happy: ["o" + rep("c", 4) + "kkkk" + rep("c", 3) + "bo", "o" + rep("c", 5) + "kk" + rep("c", 4) + "bo"],
  shock: ["o" + rep("c", 5) + "kk" + rep("c", 4) + "bo", "o" + rep("c", 5) + "kk" + rep("c", 4) + "bo"],
  sad: [plain(), "o" + rep("c", 4) + "kkkk" + rep("c", 3) + "bo"],
  think: [plain(), "o" + rep("c", 6) + "kk" + rep("c", 3) + "bo"],
  blink: [plain(), "o" + rep("c", 5) + "kk" + rep("c", 4) + "bo"],
};

const BOTTOM = ["o" + rep("b", 12) + "o", "." + rep("o", 12) + "."];
const FEET = [
  "..ooo....ooo..",
  "...ooo..ooo...",
  "..ooo....ooo..",
  "....oo..oo....",
];

export const BLIP_PALETTES = {
  violet: { g: "#C9BCFF", o: "#1B1233", a: "#3B2A7A", b: "#5B45C9", c: "#8A6CFF", d: "#C9BCFF", w: "#FFFFFF", k: "#1B1233" },
  mint: { o: "#0E2B2A", a: "#1F6B61", b: "#2FA58F", c: "#6EE0BE", d: "#CFFFEF", w: "#FFFFFF", k: "#0E2B2A" },
  ember: { o: "#33120A", a: "#8A2E12", b: "#D6531F", c: "#FF8A3D", d: "#FFD9A6", w: "#FFFFFF", k: "#33120A" },
  sky: { o: "#0C2240", a: "#1B4F8F", b: "#2E86D6", c: "#6CC4FF", d: "#D7F0FF", w: "#FFFFFF", k: "#0C2240" },
  rose: { o: "#3A0D2A", a: "#8A1F55", b: "#D63D82", c: "#FF7FB0", d: "#FFD6E6", w: "#FFFFFF", k: "#3A0D2A" },
};

export function blipRows(expr = "neutral", step = 0) {
  const e = EYES[expr] ? expr : "neutral";
  return [...TOP, ...EYES[e], ...MOUTH[e], ...BOTTOM, FEET[step % FEET.length]];
}

/** Deterministic auto-blink (~120 ms every ~2.6 s, offset by seed). */
export function isBlinkTime(t, seed = 0) {
  const period = 2.6 + (seed % 5) * 0.17;
  const ph = (t + seed * 0.31) % period;
  return ph < 0.12;
}

export function drawBlip(fb, cx, cy, t, o = {}) {
  const pal = o.pal || BLIP_PALETTES.violet;
  const scale = o.scale ?? 3;
  let expr = o.expr || "neutral";
  if (o.autoBlink !== false && expr === "neutral" && isBlinkTime(t, o.seed ?? 0)) expr = "blink";
  const step = o.walk ? Math.floor((o.tPhase ?? t) * (o.walkFps ?? 8)) % 4 : 0;
  const rows = blipRows(expr, step);
  const m = o.m || { dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, a: 1 };
  if (m.a <= 0) return;
  // antenna bulb flash: swap bulb palette tone
  const flash = Math.floor((o.tPhase ?? t) * 4) % 2 === 0;
  const palX = { ...pal, g: flash ? pal.d : pal.w };
  drawAsciiXform(fb, rows, palX, cx + m.dx, cy + m.dy, scale, m.sx, m.sy, m.rot, { flip: !!o.flip });
}
