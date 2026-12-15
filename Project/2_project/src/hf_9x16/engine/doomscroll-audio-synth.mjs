#!/usr/bin/env node
/**
 * Doomscrolling Brain Explainer — Deterministic 48kHz Stereo 8-Bit Chiptune & SFX Synth
 *
 * Generates 100% original, copyright-free 48kHz 16-bit stereo WAVs:
 * - 48.0s seamless 120 BPM A-Minor / D-Dorian 4-section synth-chiptune BGM
 *   with a clean 0.45s climax breath-drop (36.05s..36.50s) before the X-Ray verdict flash
 * - 12 topic-tailored diegetic retro 8-bit SFX
 *
 * Run: node engine/doomscroll-audio-synth.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../assets/audio");
const MASTER_AUDIO_DIR = path.resolve(__dirname, "../../../assets/audio");
const SR = 48000;

function writeStereoWav(filename, left, right) {
  const numFrames = left.length;
  const buf = Buffer.alloc(44 + numFrames * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numFrames * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // Stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numFrames * 4, 40);

  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 44 + i * 4 + 2);
  }

  for (const dir of [OUT_DIR, MASTER_AUDIO_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, filename), buf);
  }
  console.log(`wrote ${filename} (${(numFrames / SR).toFixed(2)}s, 48kHz stereo)`);
}

function synthStereo(durSec, fn) {
  const n = Math.round(durSec * SR);
  const left = new Float32Array(n);
  const right = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const res = fn(i / SR, i / n, i);
    if (Array.isArray(res)) {
      left[i] = res[0];
      right[i] = res[1];
    } else {
      left[i] = res;
      right[i] = res;
    }
  }
  // Short 3ms anti-click edge fade at exact endpoints
  const fadeN = Math.min(Math.floor(SR * 0.003), Math.floor(n / 4));
  for (let i = 0; i < fadeN; i++) {
    const g = i / fadeN;
    left[i] *= g;
    right[i] *= g;
    left[n - 1 - i] *= g;
    right[n - 1 - i] *= g;
  }
  return [left, right];
}

const pulse = (phase, duty = 0.5) => ((((phase % 1) + 1) % 1) < duty ? 1 : -1);
const triangle = (phase) => {
  const p = ((phase % 1) + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};
const saw = (phase) => 2 * (((phase % 1) + 1) % 1) - 1;
const lcgNoise = (idx) => {
  const x = (Math.imul(idx | 0, 1664525) + 1013904223) >>> 0;
  return x / 2147483648 - 1;
};
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// ============================================================================
// 12 BESPOKE DIEGETIC 8-BIT SFX WAVs (48kHz STEREO)
// ============================================================================

// 1. Thumb screen swipe flick
writeStereoWav(
  "sfx-swipe.wav",
  ...synthStereo(0.13, (t, p) => {
    const env = Math.sin(Math.PI * p) * Math.exp(-t * 14);
    const freq = 340 + 780 * p * p;
    const body = triangle(t * freq) * 0.55 + Math.sin(2 * Math.PI * t * freq) * 0.35;
    const click = t < 0.015 ? lcgNoise(Math.floor(t * SR / 2)) * 0.25 : 0;
    const v = (body + click) * env * 0.65;
    return [v * 0.95, v * 1.05];
  }),
);

// 2. Digital bedside clock / reel click tick
writeStereoWav(
  "sfx-clock-tick.wav",
  ...synthStereo(0.08, (t, p) => {
    const env = Math.exp(-t * 55);
    const freq = 1080 - 220 * p;
    return pulse(t * freq, 0.25) * env * 0.45;
  }),
);

// 3. Cyan reticle sci-fi lock-on dual beep (A5 -> E6)
writeStereoWav(
  "sfx-reticle-lock.wav",
  ...synthStereo(0.22, (t) => {
    const second = t >= 0.085;
    const lt = second ? t - 0.085 : t;
    const freq = second ? 1318.5 : 880.0;
    const env = Math.exp(-lt * 22);
    const v = (pulse(t * freq, 0.25) * 0.6 + triangle(t * freq) * 0.4) * env * 0.52;
    return [second ? v * 0.85 : v * 1.05, second ? v * 1.05 : v * 0.85];
  }),
);

// 4. Camera zoom / scanner cutaway whoosh
writeStereoWav(
  "sfx-zoom-whoosh.wav",
  ...synthStereo(0.5, (t, p) => {
    const env = Math.sin(Math.PI * p);
    const stepIdx = Math.floor((t * SR) / 7);
    const noise = lcgNoise(stepIdx) * 0.28;
    const glide = triangle(t * (190 + 680 * Math.sin(Math.PI * p))) * 0.34;
    const pan = 0.75 + 0.5 * p;
    const base = (noise + glide) * env * 0.62;
    return [base * (1.25 - pan * 0.4), base * (0.75 + pan * 0.4)];
  }),
);

// 5. Mechanical arcade slot lever clack
writeStereoWav(
  "sfx-lever-clack.wav",
  ...synthStereo(0.16, (t) => {
    const env = Math.exp(-t * 32);
    const click = t < 0.02 ? lcgNoise(Math.floor(t * SR / 3)) * 0.6 : 0;
    const thud = pulse(t * (380 * Math.exp(-t * 20) + 95), 0.5) * env * 0.55;
    return (click + thud) * 0.78;
  }),
);

// 6. Decelerating slot reel spin ratchets
writeStereoWav(
  "sfx-reel-spin.wav",
  ...synthStereo(0.9, (t, p) => {
    // Tick frequency slows from 28 Hz down to 9 Hz as reels lock
    const phase = 28 * t - 9.5 * t * t;
    const tickLocal = ((phase % 1) + 1) % 1;
    const tickEnv = Math.exp(-tickLocal * 18);
    const note = 520 + (Math.floor(phase) % 4) * 110;
    const v = pulse(t * note, 0.25) * tickEnv * (1 - p * 0.35) * 0.36;
    const panL = Math.floor(phase) % 2 === 0 ? 1.1 : 0.85;
    const panR = Math.floor(phase) % 2 === 0 ? 0.85 : 1.1;
    return [v * panL, v * panR];
  }),
);

// 7. Golden Dopamine Jackpot Arpeggio (A5 -> C#6 -> E6 -> A6 -> C#7)
writeStereoWav(
  "sfx-jackpot.wav",
  ...synthStereo(0.68, (t) => {
    const notes = [880, 1108.73, 1318.51, 1760, 2217.46];
    const idx = Math.min(notes.length - 1, Math.floor(t / 0.085));
    const lt = t - idx * 0.085;
    const env = Math.exp(-lt * 7.5) * (t < 0.58 ? 1 : Math.max(0, 1 - (t - 0.58) / 0.1));
    const f = notes[idx];
    const lead = pulse(t * f, 0.25) * 0.5 + triangle(t * f * 0.5) * 0.4;
    const shimmer = pulse(t * (f * 1.004), 0.125) * 0.2;
    return [(lead + shimmer) * env * 0.55, (lead - shimmer * 0.7) * env * 0.55];
  }),
);

// 8. Amygdala retro danger sonar alert ping (F5 -> B4 -> F5)
writeStereoWav(
  "sfx-alarm-ping.wav",
  ...synthStereo(0.42, (t) => {
    const segIdx = t < 0.14 ? 0 : t < 0.28 ? 1 : 2;
    const lt = t - segIdx * 0.14;
    const freq = segIdx === 1 ? 493.88 : 698.46;
    const env = Math.exp(-lt * 13);
    const v = (pulse(t * freq, 0.5) * 0.45 + saw(t * freq * 0.5) * 0.25) * env * 0.52;
    return [v * 1.05, v * 0.95];
  }),
);

// 9. GameBoy-style battery / melatonin power-down pitch drop
writeStereoWav(
  "sfx-power-down.wav",
  ...synthStereo(0.55, (t, p) => {
    const steps = [659.25, 523.25, 392.0, 293.66, 196.0, 130.81];
    const idx = Math.min(steps.length - 1, Math.floor(p * steps.length));
    const lt = t - (idx / steps.length) * 0.55;
    const env = Math.exp(-lt * 9) * (1 - p * 0.3);
    const v = (pulse(t * steps[idx], 0.25) * 0.55 + triangle(t * steps[idx] * 0.5) * 0.45) * env * 0.5;
    return [v, v];
  }),
);

// 10. HERO CLIMAX IMPACT CHIME (36.53s — designed to be the single loudest 100ms in the film!)
writeStereoWav(
  "sfx-verdict-chime.wav",
  ...synthStereo(0.62, (t) => {
    const sub = Math.sin(2 * Math.PI * t * (96 * Math.exp(-t * 14) + 46)) * Math.exp(-t * 7.5) * 0.52;
    const hit = t < 0.04 ? lcgNoise(Math.floor((t * SR) / 2)) * (1 - t / 0.04) * 0.45 : 0;
    const env = Math.exp(-t * 4.8);
    const chord =
      pulse(t * 440, 0.25) * 0.24 +
      pulse(t * 880, 0.25) * 0.28 +
      pulse(t * 1318.51, 0.25) * 0.24 +
      triangle(t * 1760) * 0.22;
    const v = Math.max(-0.96, Math.min(0.96, sub + hit + chord * env));
    return [v, v * 0.98];
  }),
);

// 11. Warm matte phone face-down flip thud + click
writeStereoWav(
  "sfx-phone-flip.wav",
  ...synthStereo(0.24, (t) => {
    const thudEnv = Math.exp(-t * 28);
    const thud = Math.sin(2 * Math.PI * t * (145 * Math.exp(-t * 16) + 52)) * thudEnv * 0.72;
    const tap = t > 0.06 && t < 0.11 ? lcgNoise(Math.floor(t * SR / 5)) * Math.exp(-(t - 0.06) * 60) * 0.35 : 0;
    return [thud + tap, thud + tap * 0.85];
  }),
);

// 12. Uplifting PFC back-online power-up chord (A4 -> C#5 -> E5 -> A5 -> E6)
writeStereoWav(
  "sfx-power-up.wav",
  ...synthStereo(0.62, (t) => {
    const notes = [440, 554.37, 659.25, 880, 1318.51];
    const idx = Math.min(notes.length - 1, Math.floor(t / 0.09));
    const lt = t - idx * 0.09;
    const env = Math.exp(-lt * 6.5) * (t < 0.52 ? 1 : Math.max(0, 1 - (t - 0.52) / 0.1));
    const f = notes[idx];
    const v = (pulse(t * f, 0.25) * 0.45 + triangle(t * f * 0.5) * 0.45) * env * 0.55;
    return [v * 0.94, v * 1.06];
  }),
);

// ============================================================================
// 48.0s SEAMLESS 120 BPM A-MINOR / D-DORIAN SYNTH-CHIPTUNE BGM (24 BARS)
// ============================================================================
// 1 bar = 2.0s (16 sixteenth-note steps @ 0.125s/step), 24 bars = 384 steps = 48.0s exact!
const BPM = 120;
const STEP_S = 60 / BPM / 4; // 0.125s

// Section A (Bars 0..3: 0-8s): Hypnotic midnight A-minor scroll pulse (Am -> F -> Dm -> E)
const melA = [
  69, 0, 72, 0, 76, 0, 72, 0, 79, 0, 76, 0, 72, 0, 71, 0,
  65, 0, 69, 0, 72, 0, 69, 0, 76, 0, 72, 0, 69, 0, 67, 0,
  62, 0, 65, 0, 69, 0, 72, 0, 74, 0, 72, 0, 69, 0, 65, 0,
  64, 0, 68, 0, 71, 0, 76, 0, 74, 0, 71, 0, 68, 0, 71, 0,
];
const bassA = [
  45, 0, 45, 0, 52, 0, 45, 0, 45, 0, 52, 0, 48, 0, 52, 0,
  41, 0, 41, 0, 48, 0, 41, 0, 41, 0, 48, 0, 45, 0, 48, 0,
  38, 0, 38, 0, 45, 0, 38, 0, 38, 0, 45, 0, 41, 0, 45, 0,
  40, 0, 40, 0, 47, 0, 40, 0, 44, 0, 47, 0, 52, 0, 47, 0,
];

// Section B (Bars 4..9: 8-20s): Upbeat Dopamine Slot Arcade (bouncy octave arps)
const melB = [
  81, 0, 76, 79, 81, 0, 84, 0, 79, 0, 76, 0, 72, 0, 76, 0,
  77, 0, 72, 76, 77, 0, 81, 0, 76, 0, 72, 0, 69, 0, 72, 0,
  74, 0, 77, 0, 81, 0, 77, 74, 79, 0, 76, 0, 74, 0, 71, 0,
  76, 0, 79, 0, 83, 0, 79, 0, 76, 0, 74, 0, 71, 0, 68, 0,
];
const bassB = [
  45, 57, 45, 0, 52, 57, 45, 0, 48, 60, 48, 0, 55, 60, 48, 0,
  41, 53, 41, 0, 48, 53, 41, 0, 43, 55, 43, 0, 50, 55, 43, 0,
  38, 50, 38, 0, 45, 50, 38, 0, 43, 55, 43, 0, 50, 55, 43, 0,
  40, 52, 40, 0, 47, 52, 40, 0, 44, 56, 47, 0, 52, 0, 47, 0,
];

// Section C (Bars 10..17: 20-36s): Tense Amygdala & Cortisol Drive (Am -> Bb -> E7 -> Am)
const melC = [
  76, 0, 76, 72, 76, 0, 77, 0, 76, 0, 72, 0, 69, 0, 0, 0,
  77, 0, 77, 74, 77, 0, 81, 0, 77, 0, 74, 0, 70, 0, 0, 0,
  76, 0, 75, 0, 76, 0, 80, 0, 76, 0, 71, 0, 68, 0, 71, 0,
  69, 0, 72, 0, 76, 0, 72, 0, 69, 0, 64, 0, 69, 0, 0, 0,
];
const bassC = [
  45, 45, 52, 45, 45, 45, 52, 45, 45, 45, 48, 45, 45, 45, 52, 45,
  46, 46, 53, 46, 46, 46, 53, 46, 46, 46, 50, 46, 46, 46, 53, 46,
  40, 40, 47, 40, 40, 40, 52, 40, 44, 44, 47, 44, 47, 47, 52, 47,
  45, 45, 52, 45, 48, 48, 52, 48, 45, 45, 40, 45, 45, 0, 43, 0,
];

// Section D (Bars 20..23: 40-48s): Warm Reset Resolution (Fmaj7 -> G6 -> Amaj7/Am9 -> wrap!)
const melD = [
  77, 0, 76, 0, 72, 0, 76, 0, 79, 0, 76, 0, 72, 0, 69, 0,
  79, 0, 76, 0, 74, 0, 76, 0, 83, 0, 79, 0, 76, 0, 74, 0,
  81, 0, 76, 0, 73, 0, 76, 0, 81, 0, 83, 0, 85, 0, 81, 0,
  76, 0, 72, 0, 69, 0, 72, 0, 76, 0, 72, 0, 71, 0, 68, 0,
];
const bassD = [
  41, 0, 48, 0, 53, 0, 48, 0, 41, 0, 48, 0, 53, 0, 48, 0,
  43, 0, 50, 0, 55, 0, 50, 0, 43, 0, 50, 0, 55, 0, 50, 0,
  45, 0, 52, 0, 57, 0, 52, 0, 45, 0, 52, 0, 57, 0, 52, 0,
  45, 0, 48, 0, 52, 0, 48, 0, 40, 0, 47, 0, 52, 0, 47, 0,
];

writeStereoWav(
  "bgm-doomscroll-120bpm-48s.wav",
  ...synthStereo(48.0, (t) => {
    // Climax Breath-Drop: TRUE DIGITAL SILENCE right before 36.50s climax!
    if (t >= 36.05 && t < 36.5) {
      return [0, 0];
    }

    const step = Math.floor(t / STEP_S);
    const localT = t - step * STEP_S;
    const bar = Math.floor(step / 16); // 0..23
    const beatStep = step % 16;

    // Pick section melody & bass
    let mArr = melA;
    let bArr = bassA;
    let leadGain = 0.14;
    let duty = 0.25;
    let energy = 1.0;

    if (bar >= 4 && bar < 10) {
      mArr = melB;
      bArr = bassB;
      leadGain = 0.16;
      duty = 0.25;
    } else if (bar >= 10 && bar < 18) {
      mArr = melC;
      bArr = bassC;
      leadGain = bar >= 16 ? 0.10 : 0.15; // Thins out as PFC drains (32..36s)
      duty = 0.5;
      energy = bar >= 16 ? 0.72 : 1.08;
    } else if (bar >= 18 && bar < 20) {
      mArr = melB;
      bArr = bassC;
      leadGain = 0.16;
      duty = 0.25;
      energy = 1.05;
    } else if (bar >= 20) {
      // Hushed, warm peaceful twilight resolution (soft so 36.53s climax owns the loudness peak!)
      mArr = melD;
      bArr = bassD;
      leadGain = 0.095;
      duty = 0.25;
      energy = t >= 44.2 ? 0.52 * Math.max(0.25, 1 - (t - 44.2) / 5.5) : 0.62;
    }

    const mNote = mArr[step % 64];
    const bNote = bArr[step % 64];

    // Lead channel (subtle stereo ping-pong)
    let leadL = 0;
    let leadR = 0;
    if (mNote > 0) {
      const env = Math.exp(-localT * 13);
      const raw = pulse(t * midiToHz(mNote), duty) * env * leadGain;
      const pan = (step % 2 === 0) ? 0.18 : -0.18;
      leadL = raw * (1 - pan);
      leadR = raw * (1 + pan);
    }

    // Subtle fifth/octave arpeggio shimmer in Sections B & D
    let arpL = 0;
    let arpR = 0;
    if ((bar >= 4 && bar < 10) || (bar >= 20 && bar < 23)) {
      const arpNotes = bar >= 20 ? [69, 73, 76, 81] : [69, 72, 76, 79];
      const aNote = arpNotes[step % 4];
      const aEnv = Math.exp(-localT * 22);
      const aRaw = pulse(t * midiToHz(aNote), 0.125) * aEnv * 0.055;
      arpL = aRaw * 1.25;
      arpR = aRaw * 0.75;
    }

    // Center warm triangle bass
    let bass = 0;
    if (bNote > 0) {
      const bEnv = Math.exp(-localT * 8.5);
      bass = triangle(t * midiToHz(bNote)) * bEnv * 0.27;
    }

    // Tight 8-bit drum kit (hushed during Act 5 twilight resolution!)
    let perc = 0;
    if (bar < 20) {
      if (beatStep === 0 || beatStep === 8 || (bar >= 10 && bar < 16 && beatStep === 14)) {
        const kFreq = 138 * Math.exp(-localT * 34) + 42;
        perc += Math.sin(2 * Math.PI * localT * kFreq) * Math.exp(-localT * 24) * 0.22;
      }
      if (bar >= 4 && (beatStep === 4 || beatStep === 12)) {
        const sn = lcgNoise(Math.floor((t * SR) / 4)) * Math.exp(-localT * 42) * 0.095;
        perc += sn;
      }
      if (beatStep % 2 === 1 && !(bar >= 16 && bar < 18)) {
        perc += lcgNoise(Math.floor((t * SR) / 3)) * Math.exp(-localT * 82) * 0.042;
      }
    }

    const postDropEnv = t >= 36.5 && t < 36.53 ? (t - 36.5) / 0.03 : 1.0;

    const l = (leadL + arpL + bass + perc) * 0.68 * energy * postDropEnv;
    const r = (leadR + arpR + bass + perc) * 0.68 * energy * postDropEnv;
    return [l, r];
  }),
);
