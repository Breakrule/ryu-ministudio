/**
 * Episode v2.1 Configuration — What Doomscrolling Does To Your Brain (8-Bit)
 * Synchronized 1:1 with Project/2_project/src/timeline.json and FACTS.md.
 *
 * Typography floors (at 1080x1920 = 3x upscale of 360x640):
 * - Hook (0.0-3.5s): scale = 4 -> 84 px cap height (~116.7 px font equivalent)
 * - Terms & Headlines (3.5-48.0s): scale = 3 -> 63 px cap height (~87.5 px font equivalent, >= 48 px floor)
 * - Secondary / SCHEMATIC labels: scale = 2 -> 42 px cap height (ZERO scale=1 micro-text!)
 */

export const EPISODE = {
  title: "What Doomscrolling Does To Your Brain",
  bpm: 120,
  duration: 48.0,
  watermark: "",

  hook: {
    duration: 9.0,
    headlines: [
      { start: 0.0, end: 3.5, scale: 4, y: 84, nextIsMidSwap: true, lines: ["YOUR {BRAIN} ON", "{blue:2 AM} SCROLLING"] },
      { start: 3.5, end: 6.3, scale: 3, y: 88, nextIsMidSwap: true, lines: ["ENDLESS FEEDS", "TRAP YOUR {MIND}"] },
      { start: 6.3, end: 9.0, scale: 3, y: 88, lines: ["LOOK", "{blue:INSIDE}"] },
    ],
  },

  dopamine: {
    duration: 11.5, // global 9.0..20.5
    headlines: [
      { start: 0.0, end: 3.5, scale: 3, y: 88, nextIsMidSwap: true, lines: ["1. {DOPAMINE}", "SLOT MACHINE"] },
      { start: 3.5, end: 7.2, scale: 3, y: 88, nextIsMidSwap: true, lines: ["{VARIABLE REWARD}", "HOOKS YOUR THUMB"] },
      { start: 7.2, end: 11.5, scale: 3, y: 88, lines: ["MAYBE THE", "{NEXT} POST"] },
    ],
  },

  amygdala: {
    duration: 11.0, // global 20.5..31.5
    headlines: [
      { start: 0.0, end: 3.7, scale: 3, y: 88, nextIsMidSwap: true, lines: ["2. {red:AMYGDALA}", "THREAT ALARM"] },
      { start: 3.7, end: 7.0, scale: 3, y: 88, lines: ["{red:CORTISOL}", "SURGES"] },
      { start: 7.0, end: 11.0, scale: 3, y: 88, onCut: true, lines: ["3. {blue:BLUE LIGHT}", "CUTS {purple:MELATONIN}"] },
    ],
  },

  pfc: {
    duration: 9.0, // global 31.5..40.5
    heroAt: 5.0,   // global 36.5s (preceded by 0.45s silence 36.05..36.50s)
    headlines: [
      { start: 0.0, end: 5.0, scale: 3, y: 88, lines: ["4. {purple:PREFRONTAL}", "{purple:CORTEX} LOSES {red:POWER}"] },
      { start: 5.0, end: 9.0, scale: 3, y: 88, onCut: true, lines: ["LOGIC {red:OFFLINE}", "IMPULSE {ON}"] },
    ],
  },

  reset: {
    duration: 7.5, // global 40.5..48.0
    headlines: [
      { start: 0.0, end: 3.7, scale: 3, y: 88, nextIsMidSwap: true, lines: ["PHONE FACE DOWN", "{green:BREAKS} THE LOOP"] },
      { start: 3.7, end: 7.5, scale: 3, y: 88, lines: ["GIVE YOUR {BRAIN}", "AN {green:ENDING}"] },
    ],
  },
};
