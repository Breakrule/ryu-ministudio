/**
 * 8-Bit Science Explainer — Crisp 5x7 Bitmap Pixel Font Renderer
 *
 * Renders ALL-CAPS bitmap typography directly onto the 360x640 PixelBuffer so
 * every glyph locks to the exact same 3px@1080p virtual pixel grid as the art:
 * - Slashed zero `0` (matches @science_in_8bit counters like 14,000 Hz / 20:00)
 * - Crisp 1-vpx 8-directional dark ink outline + optional 1-vpx drop shadow
 * - Two-tone inline highlighting: primary white + #FDD13F gold punchline tokens
 * - Zero network font fetches -> 100% deterministic offline & cloud HyperFrames renders
 */

import { hexToU32 } from "./pixel-renderer.js";

// 5x7 crisp retro pixel glyphs (each row is 5 bits, MSB on left)
const GLYPHS = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  // Lowercase z kept specifically for "Hz" / "kHz" scientific notation
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  "0": ["01110", "10011", "10011", "10101", "11001", "11001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "00110", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "÷": ["00000", "00100", "00000", "11111", "00000", "00100", "00000"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
  "%": ["11001", "11010", "00100", "00100", "01011", "10011", "00000"],
  "/": ["00001", "00010", "00100", "00100", "01000", "10000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01111"],
  "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  ">": ["10000", "01000", "00100", "00010", "00100", "01000", "10000"],
  "<": ["00001", "00010", "00100", "01000", "00100", "00010", "00001"],
  "·": ["00000", "00000", "00100", "01110", "00100", "00000", "00000"],
  "→": ["00000", "00100", "00010", "11111", "00010", "00100", "00000"],
  "▶": ["01000", "01100", "01110", "01111", "01110", "01100", "01000"],
};

function getGlyph(ch) {
  if (GLYPHS[ch]) return GLYPHS[ch];
  const up = ch.toUpperCase();
  return GLYPHS[up] || GLYPHS[" "];
}

/** Measure exact virtual pixel width & height of a text string. */
export function measurePixelText(text, scale = 2, letterSpacing = 1) {
  const s = String(text || "");
  if (!s.length) return { width: 0, height: 7 * scale };
  const step = (5 + letterSpacing) * scale;
  return {
    width: s.length * step - letterSpacing * scale,
    height: 7 * scale,
  };
}

/**
 * Draw crisp outlined bitmap text directly onto a PixelBuffer.
 */
export function drawPixelText(fb, text, x, y, opts = {}) {
  const {
    scale = 2,
    color = "#FFFFFF",
    outlineColor = "#0B0D17",
    shadowColor = null,
    align = "center",
    letterSpacing = 1,
    outlineThickness = 1,
  } = opts;

  const s = String(text || "");
  if (!s.length) return;
  const { width } = measurePixelText(s, scale, letterSpacing);

  let startX = Math.round(x);
  if (align === "center") startX = Math.round(x - width / 2);
  else if (align === "right") startX = Math.round(x - width);
  const startY = Math.round(y);

  const fillU32 = hexToU32(color);
  const outU32 = outlineColor ? hexToU32(outlineColor) : 0;
  const shdU32 = shadowColor ? hexToU32(shadowColor) : 0;
  const step = (5 + letterSpacing) * scale;

  // Pass 1: drop shadow + 8-directional crisp pixel outline
  if (outU32 || shdU32) {
    for (let i = 0; i < s.length; i++) {
      const g = getGlyph(s[i]);
      const gx = startX + i * step;
      for (let row = 0; row < 7; row++) {
        const bits = g[row];
        for (let col = 0; col < 5; col++) {
          if (bits[col] !== "1") continue;
          const px = gx + col * scale;
          const py = startY + row * scale;
          if (shdU32) {
            fb.fillRect(px + scale, py + scale, scale, scale, shdU32);
          }
          if (outU32) {
            const o = outlineThickness;
            fb.fillRect(px - o, py - o, scale + o * 2, scale + o * 2, outU32);
          }
        }
      }
    }
  }

  // Pass 2: crisp glyph fill
  for (let i = 0; i < s.length; i++) {
    const g = getGlyph(s[i]);
    const gx = startX + i * step;
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if (bits[col] !== "1") continue;
        fb.fillRect(gx + col * scale, startY + row * scale, scale, scale, fillU32);
      }
    }
  }
}

/**
 * Draw a centered single line containing inline highlighted tokens using `{gold}` syntax:
 * Example: "IS A {BUBBLE BORN}" -> "IS A " in white + "BUBBLE BORN" in #FDD13F gold.
 * Supports `{gold:...}`, `{green:...}`, `{blue:...}`, `{red:...}`, or plain `{...}` (= gold).
 */
export function drawRichPixelLine(fb, templateStr, cx, y, opts = {}) {
  const {
    scale = 2,
    defaultColor = "#FFFFFF",
    highlightColor = "#FDD13F",
    greenColor = "#4EE870",
    blueColor = "#9ED5FF",
    redColor = "#FF4D5E",
    purpleColor = "#C492FF",
    outlineColor = "#0B0D17",
    letterSpacing = 1,
    outlineThickness = 1,
  } = opts;

  const tokens = [];
  const regex = /\{(?:(gold|green|blue|red|purple):)?([^}]+)\}/g;
  let lastIdx = 0;
  let m;
  while ((m = regex.exec(templateStr)) !== null) {
    if (m.index > lastIdx) {
      tokens.push({ text: templateStr.slice(lastIdx, m.index), color: defaultColor });
    }
    const kind = m[1] || "gold";
    const col =
      kind === "green"
        ? greenColor
        : kind === "blue"
          ? blueColor
          : kind === "red"
            ? redColor
            : kind === "purple"
              ? purpleColor
              : highlightColor;
    tokens.push({ text: m[2], color: col });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < templateStr.length) {
    tokens.push({ text: templateStr.slice(lastIdx), color: defaultColor });
  }

  const plain = tokens.map((t) => t.text).join("");
  const { width } = measurePixelText(plain, scale, letterSpacing);
  const step = (5 + letterSpacing) * scale;
  let cursorX = Math.round(cx - width / 2);

  for (const tok of tokens) {
    drawPixelText(fb, tok.text, cursorX, y, {
      scale,
      color: tok.color,
      outlineColor,
      align: "left",
      letterSpacing,
      outlineThickness,
    });
    cursorX += tok.text.length * step;
  }
}

/**
 * Draw multi-line stacked @science_in_8bit headline block with automatic vertical rhythm.
 */
export function drawHeadlineStack(fb, lines, cx, topY, opts = {}) {
  const { scale = 2, lineGap = 6, ...rest } = opts;
  const lineH = 7 * scale + lineGap;
  lines.forEach((line, idx) => {
    const isObj = typeof line === "object" && line !== null;
    const text = isObj ? line.text : String(line);
    const lScale = isObj && line.scale ? line.scale : scale;
    const y = topY + idx * lineH;
    drawRichPixelLine(fb, text, cx, y, { scale: lScale, ...rest, ...(isObj ? line : {}) });
  });
}
