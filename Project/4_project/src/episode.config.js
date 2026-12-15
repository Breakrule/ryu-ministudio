/**
 * Thin compatibility wrapper around `timeline.json` (`engine/timeline-data.js`).
 *
 * Edit `timeline.json` as the single source of truth, then run:
 *   node engine/sfx-synth.mjs
 *   node scripts/sync-timeline.mjs
 */

import { TIMELINE } from "./engine/timeline-data.js";

export const EPISODE = {
  title: TIMELINE.meta?.title || "Universal 8-Bit Pixel Explainer",
  palette: TIMELINE.meta?.palette || "cyberTerminal",
  bpm: TIMELINE.meta?.bpm || 120,
  duration: TIMELINE.meta?.dur || 20.0,
  watermark: TIMELINE.meta?.watermark || "",
  cutaway: TIMELINE.cutaway || {
    macroSubject: "surface-macro",
    targetX: 180,
    targetY: 370,
    speedBadges: [],
    callouts: [],
  },
  timeline: TIMELINE,
};
