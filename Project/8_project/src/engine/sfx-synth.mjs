#!/usr/bin/env node
/**
 * Universal 8-Bit Pixel Explainer — Deterministic 48 kHz Stereo Audio Synthesizer
 *
 * Reads `../timeline.json` (single source of truth) when present so BGM duration, BPM,
 * genre mood (`meta.audioMood`), musical arc, and pre-payoff silences stay synced by construction.
 *
 * Built-in BGM Mood Presets (`meta.audioMood` or `--mood <name>`):
 *   - "upbeat"  : C major / A minor bouncy 25% pulse lead, warm triangle bass (science, curiosity)
 *   - "finance" : D Dorian sleek synthwave-chiptune arpeggio + crisp ticker hats (finance, tech, coding)
 *   - "mystery" : E harmonic minor deep drone + sparse bell/harp motif (history, mystery, true crime)
 *   - "arcade"  : G major / E pentatonic high-energy 16th-note NES arps + snappy snare (gaming, lists, sports)
 *   - "cozy"    : F major 7 warm lo-fi triangle chords + mellow marimba lead (cooking, travel, craft)
 *   - "noir"    : C minor blues walking bass + smoky FM Rhodes bell (detective, urban, psychology)
 *   - "heroic"  : Bb major brassy detuned-saw fanfare + driving march (history, achievements, space)
 *   - "cyber"   : F# Phrygian acid bass + 2-op FM arpeggios (AI, security, hardware, deep tech)
 *
 * Pair with `node engine/sfx-extra.mjs` for 22 additional layered SFX cues (riser, drop, shatter,
 * glitch, sparkle, levelup, combo-1..4, zap, thud, swoosh-down, type, boing, stinger, error, swell,
 * rewind, powerup, blip-up, blip-down), all auto-indexed into `assets/audio/sfx-peaks.json`.
 *
 * Run: node engine/sfx-synth.mjs [--timeline timeline.json] [--mood upbeat|finance|mystery|arcade|cozy|noir|heroic|cyber]
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");
const OUT_DIR = path.join(KIT_DIR, "assets/audio");
const SR = 48000;

function readArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && process.argv[idx + 1] ? process.argv[idx + 1] : null;
}

function readTimeline() {
  const custom = readArg("--timeline");
  const tlPath = custom ? path.resolve(process.cwd(), custom) : path.join(KIT_DIR, "timeline.json");
  if (!fs.existsSync(tlPath)) return null;
  try {
    return JSON.parse(fs.readFileSync(tlPath, "utf8"));
  } catch (err) {
    console.warn(`[sfx-synth] Could not parse ${tlPath}: ${err.message}`);
    return null;
  }
}

/** Measure 10 ms RMS peak offset (seconds) from stereo or mono float arrays. */
export function measurePeakOffsetSec(left, right = left, sampleRate = SR) {
  const win = Math.max(1, Math.floor(0.01 * sampleRate)); // 10 ms RMS window
  const n = left.length;
  if (n <= win) return 0;
  let bestEnergy = -1;
  let bestIdx = 0;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const mono = 0.5 * (left[i] + right[i]);
    sumSq += mono * mono;
    if (i >= win) {
      const old = 0.5 * (left[i - win] + right[i - win]);
      sumSq -= old * old;
    }
    if (i >= win - 1 && sumSq > bestEnergy) {
      bestEnergy = sumSq;
      bestIdx = i - Math.floor(win / 2);
    }
  }
  return Number((Math.max(0, bestIdx) / sampleRate).toFixed(4));
}

/**
 * Zero-dependency RIFF/WAV reader for external CC0 WAV files (PCM 8/16/24/32-bit or IEEE float 32-bit).
 * Returns `{ dur, peak, sampleRate, channels, external: true }` or `null` on unsupported format.
 */
export function probeWavPeak(wavPath) {
  const buf = fs.readFileSync(wavPath);
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return null;
  }
  let fmt = null;
  let dataStart = -1;
  let dataSize = 0;
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const id = buf.toString("ascii", offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === "fmt " && size >= 16 && body + 16 <= buf.length) {
      let audioFormat = buf.readUInt16LE(body); // 1 = PCM, 3 = IEEE float, 0xFFFE = extensible
      if (audioFormat === 0xfffe && size >= 40 && body + 26 <= buf.length) {
        audioFormat = buf.readUInt16LE(body + 24);
      }
      fmt = {
        audioFormat,
        channels: buf.readUInt16LE(body + 2),
        sampleRate: buf.readUInt32LE(body + 4),
        bitsPerSample: buf.readUInt16LE(body + 14),
      };
    } else if (id === "data") {
      dataStart = body;
      dataSize = Math.min(size, buf.length - body);
      break;
    }
    offset = body + size + (size % 2);
  }
  if (!fmt || dataStart < 0 || !fmt.channels || !fmt.sampleRate) return null;
  if (fmt.audioFormat !== 1 && fmt.audioFormat !== 3) return null;

  const bytesPerSample = Math.floor(fmt.bitsPerSample / 8);
  const frameBytes = bytesPerSample * fmt.channels;
  if (!frameBytes) return null;
  const numFrames = Math.floor(dataSize / frameBytes);
  const mono = new Float32Array(numFrames);

  for (let i = 0; i < numFrames; i++) {
    let sum = 0;
    const base = dataStart + i * frameBytes;
    for (let ch = 0; ch < fmt.channels; ch++) {
      const p = base + ch * bytesPerSample;
      let v = 0;
      if (fmt.audioFormat === 3 && fmt.bitsPerSample === 32) {
        v = buf.readFloatLE(p);
      } else if (fmt.bitsPerSample === 16) {
        v = buf.readInt16LE(p) / 32768;
      } else if (fmt.bitsPerSample === 8) {
        v = (buf.readUInt8(p) - 128) / 128;
      } else if (fmt.bitsPerSample === 24) {
        let s = buf[p] | (buf[p + 1] << 8) | (buf[p + 2] << 16);
        if (s & 0x800000) s |= 0xff000000;
        v = s / 8388608;
      } else if (fmt.bitsPerSample === 32) {
        v = buf.readInt32LE(p) / 2147483648;
      }
      sum += v;
    }
    mono[i] = sum / fmt.channels;
  }

  return {
    dur: Number((numFrames / fmt.sampleRate).toFixed(3)),
    peak: measurePeakOffsetSec(mono, mono, fmt.sampleRate),
    sampleRate: fmt.sampleRate,
    channels: fmt.channels,
    external: true,
  };
}

function writeStereoWav(filename, left, right) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const numFrames = left.length;
  const channels = 2;
  const blockAlign = channels * 2;
  const dataBytes = numFrames * blockAlign;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(channels, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * blockAlign, 28);
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(dataBytes, 40);

  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }
  const dest = path.join(OUT_DIR, filename);
  fs.writeFileSync(dest, buf);
  const peakSec = measurePeakOffsetSec(left, right, SR);
  const durSec = Number((numFrames / SR).toFixed(3));
  console.log(`wrote ${dest} (${durSec.toFixed(2)}s, 48kHz stereo, peak@${peakSec.toFixed(3)}s)`);
  return { dur: durSec, peak: peakSec, sampleRate: SR, channels: 2 };
}

function synthStereo(durSec, fn, fadeInSec = 0.008, fadeOutSec = 0.012) {
  const n = Math.max(1, Math.round(durSec * SR));
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  const fiN = Math.max(1, Math.round(fadeInSec * SR));
  const foN = Math.max(1, Math.round(fadeOutSec * SR));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = i / n;
    const sample = fn(t, p, i);
    const l = Array.isArray(sample) ? sample[0] : sample;
    const r = Array.isArray(sample) ? sample[1] : sample;
    let env = 1;
    if (i < fiN) env *= i / fiN;
    if (i > n - foN) env *= Math.max(0, (n - i) / foN);
    left[i] = l * env;
    right[i] = r * env;
  }
  return { left, right };
}

const square = (phase, duty = 0.5) => (((phase % 1) + 1) % 1) < duty ? 1 : -1;
const saw = (phase) => 2 * (((phase % 1) + 1) % 1) - 1;
const triangle = (phase) => {
  const p = ((phase % 1) + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};
const lcgNoise = (idx) => {
  const x = (Math.imul(idx | 0, 1664525) + 1013904223) >>> 0;
  return x / 2147483648 - 1;
};
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Five genre/mood BGM presets (keys, waveforms, drum patterns, and tonic chord for in-key payoff)
export const MOOD_PRESETS = {
  upbeat: {
    name: "Upbeat Science / Curiosity (C Major)",
    defaultBpm: 120,
    payoffChord: [60, 64, 67], // C4-E4-G4
    payoffArp: [72, 76, 79, 84, 88],
    leadWave: "pulse25",
    leadDecay: 13,
    bassDecay: 9,
    melodyA: [
      72, 0, 76, 0, 79, 0, 76, 0, 84, 0, 79, 0, 76, 0, 74, 0,
      69, 0, 72, 0, 76, 0, 72, 0, 79, 0, 76, 0, 74, 0, 72, 0,
    ],
    melodyB: [
      72, 76, 79, 0, 84, 79, 76, 79, 86, 0, 84, 79, 76, 79, 74, 0,
      69, 72, 76, 0, 79, 76, 72, 76, 81, 0, 79, 76, 74, 72, 71, 0,
    ],
    melodyC: [
      76, 0, 79, 0, 84, 0, 88, 0, 84, 0, 79, 0, 76, 0, 79, 0,
      72, 0, 76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 74, 0, 72, 0,
    ],
    bass: [
      48, 0, 48, 0, 55, 0, 48, 0, 48, 0, 55, 0, 52, 0, 55, 0,
      45, 0, 45, 0, 52, 0, 45, 0, 45, 0, 52, 0, 48, 0, 52, 0,
    ],
    arpOffset: [19, 24],
    kickSteps: [0, 8],
    snareSteps: [],
    hatEveryOdd: true,
    gain: 0.56,
  },
  finance: {
    name: "Finance / Tech / Coding (D Dorian Synthwave)",
    defaultBpm: 116,
    payoffChord: [62, 65, 69], // D4-F4-A4
    payoffArp: [74, 77, 81, 86, 90],
    leadWave: "pulse12",
    leadDecay: 15,
    bassDecay: 11,
    melodyA: [
      74, 0, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 72, 0, 74, 0,
      74, 0, 79, 0, 81, 0, 84, 0, 81, 0, 79, 0, 77, 0, 74, 0,
    ],
    melodyB: [
      74, 77, 81, 77, 84, 81, 79, 77, 86, 0, 84, 81, 79, 77, 74, 0,
      72, 74, 77, 79, 81, 79, 77, 74, 81, 0, 79, 77, 74, 72, 74, 0,
    ],
    melodyC: [
      81, 0, 84, 0, 86, 0, 84, 0, 81, 0, 79, 0, 77, 0, 81, 0,
      74, 0, 77, 0, 81, 0, 86, 0, 84, 0, 81, 0, 79, 0, 74, 0,
    ],
    bass: [
      50, 50, 0, 50, 57, 0, 50, 0, 55, 55, 0, 55, 53, 0, 50, 0,
      48, 48, 0, 48, 55, 0, 48, 0, 50, 0, 53, 0, 55, 0, 57, 0,
    ],
    arpOffset: [12, 19],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatEveryOdd: true,
    gain: 0.54,
  },
  mystery: {
    name: "History / Mystery / True Crime (E Harmonic Minor)",
    defaultBpm: 96,
    payoffChord: [64, 67, 71], // E4-G4-B4
    payoffArp: [76, 79, 83, 87, 88],
    leadWave: "bell",
    leadDecay: 7.5,
    bassDecay: 5.5,
    melodyA: [
      76, 0, 0, 0, 79, 0, 0, 0, 75, 0, 0, 0, 76, 0, 0, 0,
      71, 0, 0, 0, 72, 0, 0, 0, 71, 0, 67, 0, 64, 0, 0, 0,
    ],
    melodyB: [
      76, 0, 79, 0, 83, 0, 79, 0, 84, 0, 83, 0, 79, 0, 75, 0,
      76, 0, 79, 0, 83, 0, 87, 0, 88, 0, 83, 0, 79, 0, 76, 0,
    ],
    melodyC: [
      83, 0, 0, 0, 88, 0, 83, 0, 79, 0, 0, 0, 76, 0, 79, 0,
      75, 0, 0, 0, 76, 0, 79, 0, 83, 0, 0, 0, 76, 0, 0, 0,
    ],
    bass: [
      40, 0, 0, 0, 40, 0, 47, 0, 43, 0, 0, 0, 47, 0, 46, 0,
      40, 0, 0, 0, 45, 0, 0, 0, 47, 0, 0, 0, 39, 0, 40, 0,
    ],
    arpOffset: [12, 19],
    kickSteps: [0, 10],
    snareSteps: [8],
    hatEveryOdd: false,
    gain: 0.56,
  },
  arcade: {
    name: "Gaming / Fast Lists / Sports (G Major NES Arcade)",
    defaultBpm: 140,
    payoffChord: [67, 71, 74], // G4-B4-D5
    payoffArp: [79, 83, 86, 91, 95],
    leadWave: "pulse50",
    leadDecay: 16,
    bassDecay: 12,
    melodyA: [
      79, 0, 83, 86, 91, 0, 86, 0, 83, 0, 79, 83, 86, 0, 81, 0,
      76, 0, 79, 83, 86, 0, 83, 0, 81, 0, 79, 76, 74, 0, 79, 0,
    ],
    melodyB: [
      79, 83, 86, 91, 93, 91, 86, 83, 95, 0, 91, 86, 83, 86, 81, 0,
      76, 79, 83, 86, 88, 86, 83, 79, 91, 88, 86, 83, 81, 79, 78, 0,
    ],
    melodyC: [
      86, 0, 91, 0, 95, 0, 91, 86, 88, 0, 86, 0, 83, 0, 86, 0,
      79, 0, 83, 0, 86, 0, 91, 0, 86, 0, 83, 0, 81, 0, 79, 0,
    ],
    bass: [
      55, 0, 55, 0, 62, 0, 55, 59, 52, 0, 52, 0, 59, 0, 52, 55,
      48, 0, 48, 0, 55, 0, 48, 52, 50, 0, 54, 0, 57, 0, 62, 0,
    ],
    arpOffset: [12, 16],
    kickSteps: [0, 6, 8, 14],
    snareSteps: [4, 12],
    hatEveryOdd: true,
    gain: 0.52,
  },
  cozy: {
    name: "Cooking / Lifestyle / Lo-Fi (F Major 7 Warm)",
    defaultBpm: 100,
    payoffChord: [65, 69, 72], // F4-A4-C5
    payoffArp: [77, 81, 84, 88, 89],
    leadWave: "marimba",
    leadDecay: 9.5,
    bassDecay: 7,
    melodyA: [
      77, 0, 0, 81, 84, 0, 81, 0, 88, 0, 84, 0, 81, 0, 79, 0,
      74, 0, 0, 77, 81, 0, 77, 0, 84, 0, 81, 0, 79, 0, 77, 0,
    ],
    melodyB: [
      77, 0, 81, 84, 88, 0, 84, 81, 89, 0, 88, 84, 81, 0, 79, 0,
      74, 0, 77, 81, 84, 0, 81, 79, 86, 0, 84, 81, 79, 0, 77, 0,
    ],
    melodyC: [
      81, 0, 84, 0, 88, 0, 89, 0, 88, 0, 84, 0, 81, 0, 84, 0,
      77, 0, 81, 0, 84, 0, 88, 0, 84, 0, 81, 0, 79, 0, 77, 0,
    ],
    bass: [
      53, 0, 0, 0, 60, 0, 53, 0, 50, 0, 0, 0, 57, 0, 50, 0,
      46, 0, 0, 0, 53, 0, 46, 0, 48, 0, 0, 0, 55, 0, 52, 0,
    ],
    arpOffset: [16, 23],
    kickSteps: [0, 8],
    snareSteps: [4, 12],
    hatEveryOdd: false,
    gain: 0.56,
  },
  noir: {
    name: "Noir / Psychology / Detective (C Minor Blues FM)",
    defaultBpm: 92,
    payoffChord: [60, 63, 67], // C4-Eb4-G4
    payoffArp: [72, 75, 79, 82, 84],
    leadWave: "fm2op",
    leadDecay: 8.5,
    bassDecay: 6.5,
    melodyA: [
      72, 0, 0, 75, 79, 0, 78, 77, 75, 0, 72, 0, 70, 0, 0, 0,
      67, 0, 70, 0, 72, 0, 75, 0, 74, 0, 72, 0, 0, 0, 0, 0,
    ],
    melodyB: [
      79, 0, 82, 0, 84, 0, 82, 79, 78, 77, 75, 0, 72, 0, 75, 0,
      72, 0, 75, 78, 79, 0, 82, 0, 79, 0, 75, 0, 72, 0, 0, 0,
    ],
    melodyC: [
      84, 0, 0, 82, 79, 0, 75, 0, 72, 0, 75, 0, 79, 0, 0, 0,
      75, 0, 78, 79, 84, 0, 79, 0, 75, 0, 72, 0, 72, 0, 0, 0,
    ],
    bass: [
      36, 0, 39, 0, 41, 0, 42, 0, 43, 0, 41, 0, 39, 0, 38, 0,
      36, 0, 43, 0, 41, 0, 39, 0, 38, 0, 43, 0, 36, 0, 0, 0,
    ],
    arpOffset: [15, 22],
    kickSteps: [0, 10],
    snareSteps: [4, 12],
    hatEveryOdd: true,
    gain: 0.55,
  },
  heroic: {
    name: "Heroic / Space / Milestone (Bb Major Fanfare)",
    defaultBpm: 128,
    payoffChord: [58, 62, 65], // Bb3-D4-F4
    payoffArp: [70, 74, 77, 82, 86],
    leadWave: "sawDetune",
    leadDecay: 11,
    bassDecay: 10,
    melodyA: [
      70, 0, 70, 74, 77, 0, 82, 0, 81, 0, 77, 0, 74, 0, 77, 0,
      75, 0, 74, 0, 70, 0, 74, 0, 77, 0, 74, 0, 72, 0, 70, 0,
    ],
    melodyB: [
      77, 0, 82, 0, 86, 0, 84, 82, 81, 0, 82, 77, 74, 0, 77, 0,
      75, 77, 79, 0, 82, 0, 81, 77, 79, 0, 77, 74, 72, 0, 77, 0,
    ],
    melodyC: [
      82, 0, 86, 0, 89, 0, 86, 0, 82, 0, 77, 0, 74, 0, 77, 0,
      70, 0, 74, 0, 77, 0, 82, 0, 81, 0, 77, 0, 74, 0, 70, 0,
    ],
    bass: [
      46, 0, 46, 46, 53, 0, 46, 0, 43, 0, 43, 43, 50, 0, 43, 0,
      39, 0, 39, 0, 46, 0, 39, 0, 41, 0, 41, 41, 48, 0, 41, 0,
    ],
    arpOffset: [12, 19],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12, 15],
    hatEveryOdd: true,
    gain: 0.52,
  },
  cyber: {
    name: "Cyber / AI / Hardware (F# Phrygian FM Acid)",
    defaultBpm: 132,
    payoffChord: [66, 69, 73], // F#4-A4-C#5
    payoffArp: [78, 81, 85, 90, 93],
    leadWave: "fm2op",
    leadDecay: 16,
    bassDecay: 13,
    melodyA: [
      78, 0, 79, 0, 78, 0, 81, 0, 85, 0, 81, 0, 79, 0, 78, 0,
      76, 0, 78, 0, 79, 0, 78, 76, 73, 0, 76, 0, 78, 0, 0, 0,
    ],
    melodyB: [
      78, 79, 81, 78, 85, 81, 79, 78, 86, 85, 81, 79, 78, 76, 78, 0,
      73, 76, 78, 79, 81, 79, 78, 76, 85, 0, 81, 79, 78, 76, 78, 0,
    ],
    melodyC: [
      85, 0, 90, 0, 85, 0, 81, 79, 78, 0, 81, 0, 85, 0, 78, 0,
      79, 0, 81, 0, 85, 0, 90, 0, 85, 0, 81, 0, 79, 0, 78, 0,
    ],
    bass: [
      42, 42, 54, 42, 43, 42, 54, 42, 42, 42, 54, 42, 45, 42, 40, 42,
      42, 42, 54, 42, 43, 42, 54, 42, 45, 0, 43, 0, 40, 0, 42, 0,
    ],
    arpOffset: [12, 15],
    kickSteps: [0, 4, 8, 12],
    snareSteps: [4, 12],
    hatEveryOdd: true,
    gain: 0.52,
  },
};

function renderLeadSample(wave, t, hz) {
  if (wave === "pulse12") return square(t * hz, 0.125) * 0.72 + saw(t * hz * 0.5) * 0.28;
  if (wave === "pulse50") return square(t * hz, 0.5);
  if (wave === "bell") return Math.sin(2 * Math.PI * t * hz) * 0.65 + triangle(t * hz * 2) * 0.35;
  if (wave === "marimba") return Math.sin(2 * Math.PI * t * hz) * 0.7 + triangle(t * hz) * 0.3;
  if (wave === "fm2op") return Math.sin(2 * Math.PI * t * hz + 1.45 * Math.sin(2 * Math.PI * t * hz * 2));
  if (wave === "sawDetune") return (saw(t * hz) + saw(t * hz * 1.006) + square(t * hz * 0.5, 0.25) * 0.4) * 0.45;
  return square(t * hz, 0.25);
}

export function runSynth() {
  const tl = readTimeline();
  const moodKey = (readArg("--mood") || tl?.meta?.audioMood || "upbeat").toLowerCase();
  const mood = MOOD_PRESETS[moodKey] || MOOD_PRESETS.upbeat;
  const BPM = Number(tl?.meta?.bpm) || mood.defaultBpm;
  const DUR = Number(tl?.meta?.dur) || 20.0;
  const HERO_T = Number.isFinite(tl?.hero?.t) ? tl.hero.t : DUR * 0.7;
  const SILENCES = Array.isArray(tl?.silences) ? tl.silences : [];

  const peaks = {};

  // ---- Core 6 SFX ----

  // 1. Countdown tick
  {
    const { left, right } = synthStereo(
      0.085,
      (t, p) => {
        const env = Math.exp(-t * 48);
        const freq = 960 - 240 * p;
        const s = square(t * freq, 0.25) * env * 0.36;
        return [s * 0.96, s * 1.04];
      },
      0.006,
      0.01,
    );
    peaks["sfx-tick.wav"] = writeStereoWav("sfx-tick.wav", left, right);
  }

  // 2. Bubble / fluid bloop
  {
    const { left, right } = synthStereo(
      0.16,
      (t, p) => {
        const env = Math.sin(Math.PI * p) * Math.exp(-t * 8);
        const freq = 330 + 660 * p * p;
        const body = Math.sin(2 * Math.PI * t * freq) * 0.65 + triangle(t * freq) * 0.35;
        return [body * env * 0.44, body * env * 0.48];
      },
      0.012,
      0.016,
    );
    peaks["sfx-bloop.wav"] = writeStereoWav("sfx-bloop.wav", left, right);
  }

  // 3. Crisp pop / lock impact
  {
    const { left, right } = synthStereo(
      0.15,
      (t) => {
        const env = Math.exp(-t * 32);
        const click = t < 0.018 ? lcgNoise(Math.floor(t * SR)) * (1 - t / 0.018) * 0.48 : 0;
        const body = square(t * (520 * Math.exp(-t * 18) + 120), 0.5) * env * 0.48;
        const s = (click + body) * 0.72;
        return [s, s];
      },
      0.005,
      0.015,
    );
    peaks["sfx-pop.wav"] = writeStereoWav("sfx-pop.wav", left, right);
  }

  // 4. Camera pan / cutaway wipe retro whoosh (peak at ~0.25s)
  {
    const { left, right } = synthStereo(
      0.44,
      (t, p) => {
        const env = Math.sin(Math.PI * p);
        const stepIdx = Math.floor((t * SR) / 6);
        const noise = lcgNoise(stepIdx) * 0.24;
        const sweep = triangle(t * (210 + 620 * Math.sin(Math.PI * p))) * 0.28;
        const pan = -0.25 + 0.5 * p;
        const s = (noise + sweep) * env * 0.55;
        return [s * (1 - pan), s * (1 + pan)];
      },
      0.025,
      0.025,
    );
    peaks["sfx-whoosh.wav"] = writeStereoWav("sfx-whoosh.wav", left, right);
  }

  // 5. Supporting sparkle chime (in active mood's key)
  {
    const notes = mood.payoffArp.slice(0, 4).map(midiToHz);
    const { left, right } = synthStereo(
      0.52,
      (t) => {
        const idx = Math.min(notes.length - 1, Math.floor(t / 0.085));
        const localT = t - idx * 0.085;
        const env = Math.exp(-localT * 9);
        const s = (square(t * notes[idx], 0.25) * 0.48 + triangle(t * notes[idx] * 0.5) * 0.42) * env * 0.42;
        return [s * (idx % 2 === 0 ? 1.05 : 0.9), s * (idx % 2 === 0 ? 0.9 : 1.05)];
      },
      0.012,
      0.04,
    );
    peaks["sfx-chime.wav"] = writeStereoWav("sfx-chime.wav", left, right);
  }

  // 6. Hero payoff stab + sub-bass + triumph arpeggio (in active mood's key; loudest 100 ms)
  {
    const chordHz = mood.payoffChord.map(midiToHz);
    const arpHz = mood.payoffArp.map(midiToHz);
    const rootSub = midiToHz(mood.payoffChord[0] - 24);
    const { left, right } = synthStereo(
      0.72,
      (t) => {
        const subEnv = Math.exp(-t * 4.5);
        const subFreq = rootSub * 1.6 * Math.exp(-t * 9) + rootSub;
        const sub = Math.sin(2 * Math.PI * t * subFreq) * subEnv * 0.68;

        const chordEnv = Math.exp(-t * 4.2);
        const chord =
          (square(t * chordHz[0], 0.25) + square(t * chordHz[1], 0.25) + square(t * chordHz[2], 0.25)) *
          0.21 *
          chordEnv;

        const idx = Math.min(arpHz.length - 1, Math.floor(t / 0.075));
        const lt = t - idx * 0.075;
        const arpEnv = Math.exp(-lt * 7.5);
        const arpL = square(t * arpHz[idx], 0.25) * arpEnv * 0.3;
        const arpR = triangle(t * arpHz[idx] * 1.003) * arpEnv * 0.3;

        return [
          Math.tanh((sub + chord + arpL) * 1.05) * 0.96,
          Math.tanh((sub + chord + arpR) * 1.05) * 0.96,
        ];
      },
      0.004,
      0.06,
    );
    peaks["sfx-payoff.wav"] = writeStereoWav("sfx-payoff.wav", left, right);
  }

  // ---- Extra 5 Topic SFX ----

  // 7. Coin / cash / value ding (classic B5 -> E6 two-tone)
  {
    const { left, right } = synthStereo(
      0.34,
      (t) => {
        const freq = t < 0.072 ? 987.77 : 1318.51;
        const lt = t < 0.072 ? t : t - 0.072;
        const env = Math.exp(-lt * (t < 0.072 ? 12 : 9.5));
        const s = (square(t * freq, 0.25) * 0.55 + Math.sin(2 * Math.PI * t * freq) * 0.45) * env * 0.52;
        return [s * 1.04, s * 0.96];
      },
      0.005,
      0.025,
    );
    peaks["sfx-coin.wav"] = writeStereoWav("sfx-coin.wav", left, right);
  }

  // 8. Mechanical key / switch clack (tech, coding, checklist, typewriter)
  {
    const { left, right } = synthStereo(
      0.075,
      (t) => {
        const env = Math.exp(-t * 68);
        const noise = lcgNoise(Math.floor((t * SR) / 2)) * 0.55;
        const body = triangle(t * (1450 * Math.exp(-t * 45) + 280)) * 0.45;
        const s = (noise + body) * env * 0.6;
        return [s * 0.98, s * 1.02];
      },
      0.003,
      0.01,
    );
    peaks["sfx-clack.wav"] = writeStereoWav("sfx-clack.wav", left, right);
  }

  // 9. Heavy retro impact / myth-bust thud (conflict, crash, stamp)
  {
    const { left, right } = synthStereo(
      0.38,
      (t) => {
        const sub = Math.sin(2 * Math.PI * t * (165 * Math.exp(-t * 14) + 44)) * Math.exp(-t * 9.5) * 0.68;
        const crunch = lcgNoise(Math.floor((t * SR) / 5)) * Math.exp(-t * 24) * 0.42;
        const s = Math.tanh((sub + crunch) * 1.1) * 0.78;
        return [s, s];
      },
      0.004,
      0.03,
    );
    peaks["sfx-impact.wav"] = writeStereoWav("sfx-impact.wav", left, right);
  }

  // 10. Retro dual-pitch alert / warning buzz (danger, error, urgent stat)
  {
    const { left, right } = synthStereo(
      0.32,
      (t) => {
        const pulseOn = (t % 0.14) < 0.09;
        if (!pulseOn) return [0, 0];
        const freq = t < 0.14 ? 740 : 587.33;
        const s = (square(t * freq, 0.25) * 0.55 + saw(t * freq * 0.5) * 0.25) * 0.46;
        return [s * 1.05, s * 0.95];
      },
      0.008,
      0.02,
    );
    peaks["sfx-alarm.wav"] = writeStereoWav("sfx-alarm.wav", left, right);
  }

  // 11. Sci-fi laser / energy scanner zap (tech, electricity, space)
  {
    const { left, right } = synthStereo(
      0.26,
      (t, p) => {
        const freq = 1480 * Math.exp(-t * 10.5) + 160;
        const env = (1 - p * 0.85) * Math.exp(-t * 5);
        const s = (square(t * freq, 0.25) * 0.5 + saw(t * freq) * 0.35) * env * 0.48;
        const pan = -0.2 + 0.4 * p;
        return [s * (1 - pan), s * (1 + pan)];
      },
      0.006,
      0.02,
    );
    peaks["sfx-laser.wav"] = writeStereoWav("sfx-laser.wav", left, right);
  }

  // ---- Dynamic Mood-Driven Bar-Locked BGM (with pre-drop drum fill + SFX side-chain ducking) ----
  const STEP_S = 60 / BPM / 4;
  // Resolve SFX cue times so BGM ducks cleanly under foreground SFX hits
  const beatLookup = new Map();
  for (const sc of tl?.scenes || []) {
    for (const [k, v] of Object.entries(sc.beats || {})) beatLookup.set(`${sc.id}.${k}`, Number(v));
  }
  const sfxHits = (tl?.sfx || [])
    .map((c) => {
      const base = typeof c.at === "number" ? c.at : beatLookup.get(c.at);
      return Number.isFinite(base) ? { t: base + (Number(c.offset) || 0), gain: Number(c.gain) || 0.4 } : null;
    })
    .filter(Boolean);

  function sfxDuckEnvelope(t) {
    let duck = 1.0;
    for (const h of sfxHits) {
      const dt = t - h.t;
      if (dt >= -0.02 && dt <= 0.24) {
        const depth = Math.min(0.42, 0.18 + h.gain * 0.26);
        const shape = dt < 0 ? (dt + 0.02) / 0.02 : Math.exp(-dt * 13);
        duck = Math.min(duck, 1 - depth * shape);
      }
    }
    return duck;
  }

  function isPreSilenceFill(t) {
    for (const s of SILENCES) {
      const a = Number(s.from);
      if (Number.isFinite(a) && t >= a - STEP_S * 4 && t < a) return true;
    }
    return false;
  }

  function silenceEnvelope(t) {
    let gain = 1.0;
    for (const s of SILENCES) {
      const a = Number(s.from);
      const b = Number(s.to);
      if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) continue;
      const ramp = 0.025;
      const holdEnd = b + 0.03;
      if (t >= a && t <= holdEnd) return 0.0;
      if (t > a - ramp && t < a) {
        gain = Math.min(gain, (a - t) / ramp);
      } else if (t > holdEnd && t < holdEnd + ramp) {
        gain = Math.min(gain, (t - holdEnd) / ramp);
      }
    }
    return gain;
  }

  {
    const kickSet = new Set(mood.kickSteps);
    const snareSet = new Set(mood.snareSteps);
    const { left, right } = synthStereo(
      DUR,
      (t) => {
        const sil = silenceEnvelope(t);
        if (sil <= 0.0001) return [0, 0];

        const step = Math.floor(t / STEP_S);
        const localT = t - step * STEP_S;
        const frac = t / Math.max(0.01, DUR);

        const isPostHero = t >= HERO_T;
        const isMid = !isPostHero && frac >= 0.35;
        const mel = isPostHero ? mood.melodyC : isMid ? mood.melodyB : mood.melodyA;
        const mNote = mel[step % mel.length];
        const bNote = mood.bass[step % mood.bass.length];

        let leadL = 0;
        let leadR = 0;
        if (mNote > 0) {
          const env = Math.exp(-localT * mood.leadDecay);
          const leadGain = isMid ? 0.13 : 0.105;
          const raw = renderLeadSample(mood.leadWave, t, midiToHz(mNote)) * env * leadGain;
          leadL = raw * 1.12;
          leadR = raw * 0.88;
        }

        let arpL = 0;
        let arpR = 0;
        if ((isMid || isPostHero) && step % 2 === 0 && bNote > 0) {
          const off = step % 4 === 0 ? mood.arpOffset[0] : mood.arpOffset[1];
          const aEnv = Math.exp(-localT * 17);
          const aRaw = triangle(t * midiToHz(bNote + off)) * aEnv * 0.058;
          arpL = aRaw * 0.8;
          arpR = aRaw * 1.2;
        }

        let bass = 0;
        if (bNote > 0) {
          const env = Math.exp(-localT * mood.bassDecay);
          bass = triangle(t * midiToHz(bNote)) * env * 0.19;
        }

        let perc = 0;
        const beatStep = step % 16;
        if (kickSet.has(beatStep)) {
          const kFreq = 132 * Math.exp(-localT * 32) + 42;
          perc += Math.sin(2 * Math.PI * localT * kFreq) * Math.exp(-localT * 24) * 0.19;
        }
        if (snareSet.has(beatStep)) {
          perc += lcgNoise(Math.floor((t * SR) / 4)) * Math.exp(-localT * 34) * 0.085;
        }
        if (mood.hatEveryOdd && beatStep % 2 === 1) {
          perc += lcgNoise(Math.floor((t * SR) / 3)) * Math.exp(-localT * 78) * (isMid ? 0.045 : 0.03);
        }
        // Tight 4-step tom/snare roll into silence drops or every 4th bar turnaround
        const barIdx = Math.floor(step / 16);
        const inTurnaround = barIdx % 4 === 3 && beatStep >= 13;
        if (isPreSilenceFill(t) || inTurnaround) {
          const tomPitch = 190 - (beatStep % 4) * 26;
          perc +=
            (Math.sin(2 * Math.PI * localT * tomPitch) * 0.11 + lcgNoise(Math.floor((t * SR) / 3)) * 0.07) *
            Math.exp(-localT * 38);
        }

        const scale = mood.gain * sil * sfxDuckEnvelope(t);
        return [(leadL + arpL + bass + perc) * scale, (leadR + arpR + bass + perc) * scale];
      },
      0.015,
      0.015,
    );
    peaks["bgm-8bit-loop.wav"] = writeStereoWav("bgm-8bit-loop.wav", left, right);
  }

  // ---- Auto Peak-Scan Any External CC0/Custom WAVs Dropped in assets/audio/ ----
  if (fs.existsSync(OUT_DIR)) {
    for (const file of fs.readdirSync(OUT_DIR)) {
      if (!file.toLowerCase().endsWith(".wav") || peaks[file]) continue;
      const full = path.join(OUT_DIR, file);
      try {
        const info = probeWavPeak(full);
        if (info) {
          peaks[file] = info;
          console.log(
            `scanned external WAV ${file} (${info.dur.toFixed(2)}s, ${info.sampleRate}Hz ${info.channels}ch, peak@${info.peak.toFixed(3)}s)`,
          );
        }
      } catch (err) {
        console.warn(`[sfx-synth] Could not scan external WAV ${file}: ${err.message}`);
      }
    }
  }

  const peaksPath = path.join(OUT_DIR, "sfx-peaks.json");
  fs.writeFileSync(peaksPath, JSON.stringify(peaks, null, 2) + "\n", "utf8");
  console.log(`wrote ${peaksPath} (mood=${moodKey}: ${mood.name}, ${Object.keys(peaks).length} WAV entries)`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runSynth();
}
