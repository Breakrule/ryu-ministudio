#!/usr/bin/env node
/**
 * Engineering Pixel — 48kHz Stereo Retro Electro-Chiptune BGM & Mechanical SFX Synthesizer
 *
 * Generates 100% original, royalty-free, broadcast-ready 48kHz 16-bit stereo WAVs
 * into assets/audio/ for deterministic HyperFrames offline rendering:
 *
 *   - bgm-engineering-120bpm-loop.wav : 32.0s exact 16-bar @ 120 BPM F-major electro-chiptune
 *       groove featuring an authentic phase-integrated tape-stop slowdown at 2.0-3.2s,
 *       evolving A/B/C mechanical groove sections, 24.0-26.5s riser build, and seamless
 *       full-energy loop closure back to 0.00s.
 *   - sfx-tapestop.wav   : Motor deceleration / vinyl tape-stop pitch sweep
 *   - sfx-shell-open.wav : Pneumatic X-ray shell slide + crisp metallic latch
 *   - sfx-gear-click.wav : Tactile mechanical ratchet / gear-mesh click
 *   - sfx-spark.wav      : Electric commutator arc zap + crisp crackle
 *   - sfx-speedup.wav    : Rising F-major arcade arpeggio for "x2 FASTER!" beats
 *   - sfx-whoosh.wav     : Filtered stereo swoosh for camera orbit / clip-plane wipe
 *   - sfx-climax.wav     : Punchy sub-hit + sparkling Fmaj9 chord stinger on REAL SPEED
 *
 * Run: node engine/audio-synth.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../assets/audio");
const SR = 48000;

function writeStereoWav(filename, left, right) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(2, 22); // stereo
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);

  for (let i = 0; i < n; i++) {
    // Gentle soft-clip limiter to guarantee zero harsh digital clipping
    const sl = Math.tanh(left[i] * 1.05);
    const sr = Math.tanh(right[i] * 1.05);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sl)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sr)) * 32767), 44 + i * 4 + 2);
  }
  const dest = path.join(OUT_DIR, filename);
  fs.writeFileSync(dest, buf);
  console.log(`wrote ${dest} (${(n / SR).toFixed(2)}s stereo 48kHz)`);
}

function synthStereo(durSec, fn) {
  const n = Math.round(durSec * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [l, r] = fn(i / SR, i / n, i);
    L[i] = l;
    R[i] = r;
  }
  return [L, R];
}

// Deterministic seeded noise (zero Math.random!)
const hashNoise = (n) => {
  let x = ((n * 1664525 + 1013904223) ^ (n >>> 7)) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
  return (x / 2147483648) - 1;
};

const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const pulse = (ph, duty = 0.25) => ((((ph % 1) + 1) % 1) < duty ? 1 : -1);
const tri = (ph) => {
  const p = ((ph % 1) + 1) % 1;
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
};
const saw = (ph) => 2 * (((ph % 1) + 1) % 1) - 1;

/** Warm FM marimba/kalimba pluck voice (signature cozy-tech 16-bit texture!) */
function fmPluck(t, hz, modRatio = 2.0, modIdx = 2.2) {
  const env = Math.exp(-t * 14.0) * Math.min(1, t / 0.004);
  const mEnv = Math.exp(-t * 28.0) * modIdx;
  const mod = Math.sin(2 * Math.PI * hz * modRatio * t) * mEnv;
  return Math.sin(2 * Math.PI * hz * t + mod) * env;
}

/** Crisp retro 16-bit lead voice (filtered 25% pulse + warm sine sub) */
function retroLead(t, hz) {
  const env = Math.exp(-t * 11.0) * Math.min(1, t / 0.005);
  const p = pulse(hz * t, 0.25) * 0.45 + Math.sin(2 * Math.PI * hz * t) * 0.55;
  return p * env;
}

/** Punchy synth funk bass voice */
function funkBass(t, hz) {
  const env = Math.exp(-t * 8.5) * Math.min(1, t / 0.004);
  const fEnv = Math.exp(-t * 24.0);
  const body = tri(hz * t) * 0.65 + saw(hz * t) * (0.14 + 0.24 * fEnv);
  return body * env;
}

// ─── 1. MECHANICAL SFX SUITE ─────────────────────────────────────────────────

// A. Signature tape-stop / motor power-down pitch drop (0.95s)
{
  let ph1 = 0;
  let ph2 = 0;
  const [L, R] = synthStereo(0.95, (t, p, i) => {
    // Exponential motor/tape speed drop from 560 Hz down to 48 Hz
    const f = 560 * Math.pow(0.085, Math.pow(p, 0.82));
    ph1 += f / SR;
    ph2 += (f * 1.502) / SR;
    const env = Math.min(1, t / 0.015) * Math.pow(1 - p, 0.65);
    const tone = (tri(ph1) * 0.55 + pulse(ph2, 0.3) * 0.22 + Math.sin(2 * Math.PI * ph1 * 0.5) * 0.35);
    const whir = hashNoise(Math.floor(i / 4)) * 0.09 * (1 - p);
    const sig = (tone + whir) * env * 0.52;
    return [sig * 0.96, sig * 1.04];
  });
  writeStereoWav("sfx-tapestop.wav", L, R);
}

// B. Pneumatic X-ray shell slide + metallic click (0.48s)
{
  let lp = 0;
  const [L, R] = synthStereo(0.48, (t, p, i) => {
    const raw = hashNoise(i);
    const cut = 0.04 + 0.26 * Math.sin(Math.PI * p);
    lp += (raw - lp) * cut;
    const hiss = (raw - lp) * Math.sin(Math.PI * p) * 0.22;
    const latch = t < 0.09 ? fmPluck(t, 1180, 2.7, 3.0) * 0.5 : 0;
    const slideTone = Math.sin(2 * Math.PI * (240 + 480 * p) * t) * Math.sin(Math.PI * p) * 0.16;
    const sig = hiss + latch + slideTone;
    return [sig * 1.03, sig * 0.97];
  });
  writeStereoWav("sfx-shell-open.wav", L, R);
}

// C. Crisp mechanical ratchet / gear tooth click (0.16s)
{
  const [L, R] = synthStereo(0.16, (t, p, i) => {
    const snap = t < 0.012 ? hashNoise(i) * (1 - t / 0.012) * 0.6 : 0;
    const ping = fmPluck(t, 1480, 3.1, 3.2) * 0.45;
    const body = Math.sin(2 * Math.PI * (340 * Math.exp(-t * 30) + 110) * t) * Math.exp(-t * 36) * 0.38;
    const s = (snap + ping + body) * 0.85;
    return [s, s * 0.95];
  });
  writeStereoWav("sfx-gear-click.wav", L, R);
}

// D. Electric commutator arc spark zap (0.28s)
{
  const [L, R] = synthStereo(0.28, (t, p, i) => {
    const burst = Math.sin(2 * Math.PI * 38 * t) > -0.2 ? 1 : 0.25;
    const crackle = hashNoise(Math.floor(i / 2)) * Math.exp(-t * 14) * burst * 0.42;
    const zapHz = 1650 * Math.exp(-t * 9) + 220;
    const zap = pulse(zapHz * t, 0.2) * Math.exp(-t * 16) * 0.28;
    return [(crackle + zap) * 1.05, (crackle * 0.9 + zap) * 0.95];
  });
  writeStereoWav("sfx-spark.wav", L, R);
}

// E. "x2 FASTER!" rising arcade arpeggio chime (0.36s — F5 -> A5 -> C6)
{
  const notes = [midiToHz(77), midiToHz(81), midiToHz(84)];
  const [L, R] = synthStereo(0.36, (t) => {
    const idx = Math.min(2, Math.floor(t / 0.085));
    const lt = t - idx * 0.085;
    const v = fmPluck(lt, notes[idx], 2.0, 1.8) * 0.42 + retroLead(lt, notes[idx]) * 0.24;
    const tail = t > 0.30 ? Math.max(0, 1 - (t - 0.30) / 0.06) : 1;
    const panL = idx === 0 ? 1.05 : idx === 2 ? 0.92 : 1.0;
    const panR = idx === 0 ? 0.92 : idx === 2 ? 1.05 : 1.0;
    return [v * tail * panL, v * tail * panR];
  });
  writeStereoWav("sfx-speedup.wav", L, R);
}

// F. Smooth stereo whoosh for camera sweeps & shell close wipe (0.46s)
{
  let lp = 0;
  const [L, R] = synthStereo(0.46, (t, p, i) => {
    const raw = hashNoise(Math.floor(i / 3));
    const coeff = 0.03 + 0.28 * Math.sin(Math.PI * p);
    lp += (raw - lp) * coeff;
    const env = Math.sin(Math.PI * p);
    const sweep = tri((180 + 460 * env) * t) * 0.16;
    const s = (lp * 0.55 + sweep) * env;
    // Subtle left-to-right stereo pan matching horizontal wipe!
    return [s * (1.15 - 0.3 * p), s * (0.85 + 0.3 * p)];
  });
  writeStereoWav("sfx-whoosh.wav", L, R);
}

// G. Climax REAL SPEED impact + sparkling Fmaj9 power chime (0.72s)
{
  const chord = [65, 69, 72, 76, 79].map(midiToHz); // F4, A4, C5, E5, G5
  const [L, R] = synthStereo(0.72, (t) => {
    const subFreq = 128 * Math.exp(-t * 18) + 44;
    const boom = Math.sin(2 * Math.PI * subFreq * t) * Math.exp(-t * 8.5) * 0.52;
    let sparkleL = 0;
    let sparkleR = 0;
    for (let k = 0; k < chord.length; k++) {
      const onset = k * 0.032;
      if (t >= onset) {
        const lt = t - onset;
        const v = fmPluck(lt, chord[k], 2.0, 1.6) * 0.22;
        const pan = (k / (chord.length - 1)) * 0.4 - 0.2;
        sparkleL += v * (1 - pan);
        sparkleR += v * (1 + pan);
      }
    }
    const fade = t > 0.62 ? Math.max(0, 1 - (t - 0.62) / 0.10) : 1;
    return [(boom + sparkleL) * fade, (boom + sparkleR) * fade];
  });
  writeStereoWav("sfx-climax.wav", L, R);
}

// ─── 2. MULTI-SECTION 32.0s 120 BPM F-MAJOR ELECTRO-CHIPTUNE BGM ─────────────
// Built specifically for Engineering Pixel:
//   - 0.00 - 2.00s : Upbeat full-energy 16-bit electro-funk hook
//   - 2.00 - 3.20s : Authentic integrated tape-stop pitch drop + micro breath pause!
//   - 3.20 - 24.0s : Evolving mechanical slow-mo groove (Section A -> B -> C)
//   - 24.0 - 26.5s : Tension riser + 16th-note drum fill into REAL SPEED climax
//   - 26.5 - 32.0s : Full-energy celebratory chorus locking seamlessly back to t = 0.00s

{
  const DURATION = 32.0;
  const BPM = 120.0;
  const STEP_S = 60 / BPM / 4; // 0.125s per 16th note (256 steps = exactly 32.0s!)
  const N = Math.round(DURATION * SR);
  const rawL = new Float32Array(N);
  const rawR = new Float32Array(N);

  // Catchy F Major / D Minor funk-chiptune 4-bar progressions (64 sixteenth-note steps)
  // Chord cycle: Fmaj7 (bar 1) -> Dm7 (bar 2) -> Bbmaj7 (bar 3) -> C9sus4 / C7 (bar 4)
  const melodyA = [
    77, 0, 81, 0, 84, 0, 81, 79, 77, 0, 72, 0, 74, 0, 77, 0,
    74, 0, 77, 0, 81, 0, 79, 77, 74, 0, 69, 0, 72, 0, 74, 0,
    70, 0, 74, 0, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 72, 0,
    72, 0, 76, 0, 79, 0, 84, 0, 81, 0, 79, 0, 76, 0, 79, 0,
  ];

  // Section B: playful syncopated staccato marimba motif (gives clear contrast!)
  const melodyB = [
    84, 0, 0, 81, 0, 79, 81, 0, 77, 0, 79, 0, 81, 0, 0, 0,
    81, 0, 0, 77, 0, 74, 77, 0, 72, 0, 74, 0, 77, 0, 0, 0,
    82, 0, 81, 0, 77, 0, 74, 0, 77, 0, 79, 0, 81, 0, 82, 0,
    84, 0, 81, 0, 79, 0, 76, 0, 79, 0, 81, 0, 84, 0, 79, 0,
  ];

  const bassLine = [
    53, 0, 53, 0, 65, 0, 53, 0, 53, 0, 60, 0, 57, 0, 60, 0, // F2/F3 octave bounce
    50, 0, 50, 0, 62, 0, 50, 0, 50, 0, 57, 0, 53, 0, 57, 0, // D2/D3
    46, 0, 46, 0, 58, 0, 46, 0, 46, 0, 53, 0, 50, 0, 53, 0, // Bb1/Bb2
    48, 0, 48, 0, 60, 0, 48, 0, 55, 0, 52, 0, 48, 0, 55, 0, // C2/C3 turnaround
  ];

  const arpChords = [
    [65, 69, 72, 76], // Fmaj7
    [62, 65, 69, 72], // Dm7
    [58, 62, 65, 69], // Bbmaj7
    [60, 64, 67, 70], // C7
  ];

  // First synthesize the clean 32.0s musical groove on linear timeline
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const step = Math.floor(t / STEP_S);
    const lt = t - step * STEP_S;
    const bar = Math.floor(step / 16); // 0..15
    const stepInBar = step % 16;
    const pIdx = step % 64;

    const isHook = t < 3.2; // Keep full hook music alive through 2.0-3.2s so the tape-stop resampler bends real audio!
    const isGroove = t >= 3.2 && t < 24.0;
    const isBuild = t >= 24.0 && t < 26.5;
    const isClimax = t >= 26.5;

    // Select evolving melody across bars
    const mNote = (bar >= 6 && bar < 10) ? melodyB[pIdx] : melodyA[pIdx];
    const bNote = bassLine[pIdx];
    const chord = arpChords[bar % 4];

    let sigL = 0;
    let sigR = 0;

    // 1. Punchy synth bass (present in Hook, Groove, Climax; high-passed/thinned in Build)
    if (bNote > 0) {
      const bassGain = isBuild ? 0.14 : isClimax || isHook ? 0.30 : 0.25;
      const bv = funkBass(lt, midiToHz(bNote)) * bassGain;
      sigL += bv;
      sigR += bv;
    }

    // 2. Warm FM Marimba / Chiptune Lead
    if (mNote > 0) {
      const hz = midiToHz(mNote);
      const pluck = fmPluck(lt, hz, 2.0, 1.9);
      const sq = retroLead(lt, hz);
      let leadVal = 0;
      if (isHook || isClimax) {
        leadVal = (pluck * 0.24 + sq * 0.14);
        // Add shimmering octave harmonic during climax
        if (isClimax) leadVal += fmPluck(lt, hz * 2, 1.5, 1.0) * 0.08;
      } else if (isGroove) {
        // Cleaner, playful mechanical pluck during slow-mo explainer so SFX pop!
        leadVal = pluck * 0.22 + (bar >= 10 ? sq * 0.08 : 0);
      } else if (isBuild) {
        leadVal = pluck * 0.16;
      }
      sigL += leadVal * 1.08;
      sigR += leadVal * 0.92;
    }

    // 3. Sparkly 16th-note chord arpeggio (bars 8-15 & hook, opposite stereo pan!)
    if (isHook || isClimax || isBuild || bar >= 8) {
      const arpNote = chord[step % 4] + (isBuild ? 12 : 0);
      const av = fmPluck(lt, midiToHz(arpNote), 3.0, 1.2) * (isBuild ? 0.14 : isClimax ? 0.11 : 0.075);
      sigL += av * 0.85;
      sigR += av * 1.15;
    }

    // 4. Crisp Retro Electro-Chiptune Drum Pocket
    {
      let kick = 0;
      let snare = 0;
      let hat = 0;

      // Kick on 0, 6 (syncopated funk!), 8
      if (stepInBar === 0 || stepInBar === 8 || (!isBuild && stepInBar === 6)) {
        const kHz = 148 * Math.exp(-lt * 34) + 46;
        kick = Math.sin(2 * Math.PI * kHz * lt) * Math.exp(-lt * 22) * (isClimax || isHook ? 0.34 : 0.27);
      }
      // Build-up accelerating snare roll on bars 12..13.25
      if (isBuild) {
        const buildProg = (t - 24.0) / 2.5;
        const hitEvery = buildProg > 0.65 ? 1 : 2;
        if (stepInBar % hitEvery === 0) {
          snare = hashNoise(Math.floor(i / 2)) * Math.exp(-lt * 32) * (0.14 + 0.16 * buildProg);
        }
      } else if (stepInBar === 4 || stepInBar === 12) {
        // Snappy retro clap/snare on beats 2 & 4
        const nPart = hashNoise(Math.floor(i / 2)) * Math.exp(-lt * 28) * 0.16;
        const tPart = Math.sin(2 * Math.PI * 195 * lt) * Math.exp(-lt * 35) * 0.11;
        snare = nPart + tPart;
      }
      // Crisp 16th hi-hat groove (louder on off-beats)
      if (stepInBar % 2 === 1 || isClimax) {
        const hAmp = stepInBar % 2 === 1 ? 0.062 : 0.032;
        hat = hashNoise(i) * Math.exp(-lt * 85) * hAmp;
      }

      sigL += kick + snare * 1.04 + hat * 0.85;
      sigR += kick + snare * 0.96 + hat * 1.15;
    }

    rawL[i] = sigL;
    rawR[i] = sigR;
  }

  // 5. Render Authentic Tape-Stop Slowdown across t = 2.00..2.95s by resampling rawL/R
  //    at decelerating playback speed (1.0 -> 0.12), plus brief clean breath 2.95..3.20s!
  const outL = new Float32Array(rawL);
  const outR = new Float32Array(rawR);
  const dropStart = Math.round(2.0 * SR);
  const dropEnd = Math.round(2.95 * SR);
  const resumeStart = Math.round(3.2 * SR);

  let readPos = dropStart;
  for (let i = dropStart; i < dropEnd; i++) {
    const u = (i - dropStart) / (dropEnd - dropStart);
    const speed = Math.max(0.08, Math.pow(1 - u, 1.45));
    readPos += speed;
    const r0 = Math.min(N - 2, Math.floor(readPos));
    const frac = readPos - r0;
    const env = Math.pow(1 - u, 0.55);
    outL[i] = (rawL[r0] * (1 - frac) + rawL[r0 + 1] * frac) * env;
    outR[i] = (rawR[r0] * (1 - frac) + rawR[r0 + 1] * frac) * env;
  }
  for (let i = dropEnd; i < resumeStart; i++) {
    outL[i] = 0;
    outR[i] = 0;
  }
  // Smooth 15ms fade-in at groove resume (3.20s) + 12ms loop edges at 0s & 32s
  const fadeResume = Math.round(0.015 * SR);
  for (let k = 0; k < fadeResume; k++) {
    const g = k / fadeResume;
    outL[resumeStart + k] *= g;
    outR[resumeStart + k] *= g;
  }

  // 6. Subtle Stereo Slapback Delay (dotted-16th = 0.1875s) for studio polish & width
  const delaySamples = Math.round(0.1875 * SR);
  const wetL = new Float32Array(N);
  const wetR = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const prevIdx = (i - delaySamples + N) % N;
    wetL[i] = outL[i] + outR[prevIdx] * 0.14;
    wetR[i] = outR[i] + outL[prevIdx] * 0.14;
  }

  // Micro 8ms boundary taper at 0.00s & 32.00s so seamless autoplay loop never clicks
  const edge = Math.round(0.008 * SR);
  for (let k = 0; k < edge; k++) {
    const g = k / edge;
    wetL[k] *= g;
    wetR[k] *= g;
    wetL[N - 1 - k] *= g;
    wetR[N - 1 - k] *= g;
  }

  writeStereoWav("bgm-engineering-120bpm-loop.wav", wetL, wetR);
}
