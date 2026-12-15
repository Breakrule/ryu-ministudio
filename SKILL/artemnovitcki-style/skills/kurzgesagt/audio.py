#!/usr/bin/env python3
"""Kurzgesagt-style procedural audio engine (Epic Mountain-inspired synth BGM + beat-locked SFX).

Generates stereo 44.1 kHz WAV with:
- Warm Lydian/Maj7 cosmic synth pad, 16th-note glass arpeggio, soft sub-bass, velvet micro-percussion
- Variable duration supporting any bar multiple (4s, 6s, 8s, 10s, 12s, 16s, 20s, 24s+)
- Seamless tail-wrapped loop (delay/pad tails wrap from end back to 0.0s with zero click)
- Beat-locked SFX cues: kalimba_pop (ascending pentatonic), ui_tick, velvet_whoosh,
  bounce_ping, impact_thump, cosmic_chime (payoff with smooth BGM sidechain duck)
"""
import math
import subprocess
import wave
import numpy as np

SR = 44100


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def save_stereo_wav(path: str, stereo: np.ndarray) -> None:
    """Save shape (N, 2) float32/float64 array in [-1, 1] as 16-bit stereo WAV."""
    stereo = np.clip(stereo, -0.96, 0.96)
    pcm = (stereo * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def _pan(mono: np.ndarray, pan: float = 0.0) -> np.ndarray:
    """Constant-power stereo pan: pan in [-1, 1]."""
    angle = (pan + 1.0) * (math.pi * 0.25)
    return np.stack([mono * math.cos(angle), mono * math.sin(angle)], axis=-1)


def _soft_bandpass_noise(n: int, f_lo: float, f_hi: float, seed: int = 42) -> np.ndarray:
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n).astype(np.float64)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    # Smooth bell-shaped bandpass
    lo_mask = 1.0 / (1.0 + np.exp(-(freqs - f_lo) / max(30.0, f_lo * 0.25)))
    hi_mask = 1.0 / (1.0 + np.exp((freqs - f_hi) / max(60.0, f_hi * 0.20)))
    y = np.fft.irfft(spec * lo_mask * hi_mask, n=n)
    mx = float(np.max(np.abs(y))) + 1e-9
    return y / mx


def _add_stereo_shimmer(stereo: np.ndarray) -> np.ndarray:
    """Subtle multi-tap stereo shimmer delay for lush Kurzgesagt space feel."""
    out = stereo.copy()
    n = len(out)
    taps = [
        (int(0.187 * SR), 0.19, 0.11),
        (int(0.312 * SR), 0.10, 0.17),
        (int(0.437 * SR), 0.11, 0.08),
    ]
    for delay, gl, gr in taps:
        if delay < n:
            out[delay:, 0] += stereo[:-delay, 1] * gl
            out[delay:, 1] += stereo[:-delay, 0] * gr
    return out


# =====================================================================
# BEAT-LOCKED KURZGESAGT SFX SUITE
# =====================================================================

_PENTATONIC_POPS = [72, 74, 76, 79, 81, 84, 86, 88]  # C5 D5 E5 G5 A5 C6 D6 E6


def synth_kalimba_pop(step: int = 0) -> np.ndarray:
    """Warm ascending wooden kalimba/marimba pluck for label pills & vector pops."""
    dur = 0.20
    n = int(SR * dur)
    t = np.arange(n) / SR
    note = _PENTATONIC_POPS[step % len(_PENTATONIC_POPS)]
    f0 = midi_to_hz(note)
    # Slight upward pitch bend on attack (organic pop!)
    freq = f0 * (1.0 - 0.08 * np.exp(-t * 95.0))
    phase = 2.0 * math.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 22.0)
    overtone = 0.32 * np.sin(phase * 2.0) * np.exp(-t * 48.0)
    knock = 0.22 * np.sin(2.0 * math.pi * (f0 * 3.8) * t) * np.exp(-t * 140.0)
    env_in = np.minimum(1.0, t / 0.003)
    mono = (body + overtone + knock) * env_in * 0.52
    pan = -0.20 if (step % 2 == 0) else 0.20
    return _pan(mono, pan)


def synth_ui_tick() -> np.ndarray:
    """Silky soft micro-tick (22ms) on beat when captions swap."""
    dur = 0.032
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 1650.0 * np.exp(-t * 60.0) + 620.0
    ph = 2.0 * math.pi * np.cumsum(f) / SR
    mono = np.sin(ph) * np.exp(-t * 150.0) * np.minimum(1.0, t / 0.0015) * 0.28
    return _pan(mono, 0.0)


def synth_velvet_whoosh(direction: str = "in", dur: float = 0.24) -> np.ndarray:
    """Velvety band-pass air sweep for cutaway peels, object slides, and loop reset."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    u = t / dur
    env = np.sin(math.pi * u) ** 1.4
    noise = _soft_bandpass_noise(n, 380.0, 2600.0, seed=101 if direction == "in" else 202)
    f0, f1 = (240.0, 680.0) if direction == "in" else (640.0, 220.0)
    glide = f0 * ((f1 / f0) ** u)
    tone = 0.22 * np.sin(2.0 * math.pi * np.cumsum(glide) / SR)
    mono = (noise * 0.38 + tone) * env * 0.45
    return _pan(mono, -0.15 if direction == "in" else 0.15)


def synth_bounce_ping(pitch_mult: float = 1.0) -> np.ndarray:
    """Glassy micro-bell ping for physics bounces (heat reflections / shield blocks)."""
    dur = 0.11
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 1180.0 * pitch_mult
    mono = (
        np.sin(2.0 * math.pi * f * t) * np.exp(-t * 42.0)
        + 0.35 * np.sin(2.0 * math.pi * (f * 2.01) * t) * np.exp(-t * 75.0)
    ) * np.minimum(1.0, t / 0.002) * 0.26
    return _pan(mono, 0.12 if pitch_mult >= 1.0 else -0.12)


def synth_impact_thump() -> np.ndarray:
    """Warm rubbery squash-and-stretch landing thump."""
    dur = 0.14
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = 46.0 + 95.0 * np.exp(-t * 42.0)
    ph = 2.0 * math.pi * np.cumsum(f) / SR
    mono = np.sin(ph) * np.exp(-t * 28.0) * np.minimum(1.0, t / 0.002) * 0.56
    return _pan(mono, 0.0)


def synth_cosmic_chime() -> np.ndarray:
    """Lush Major-9th shimmering Kurzgesagt payoff chime + warm sub-thump."""
    dur = 0.95
    n = int(SR * dur)
    t = np.arange(n) / SR
    out = np.zeros((n, 2), dtype=np.float64)
    # C5, E5, G5, B5, D6 arpeggiated micro-strum (22ms apart)
    notes = [(72, -0.35), (76, 0.30), (79, -0.20), (83, 0.25), (86, 0.0)]
    for i, (m, pan) in enumerate(notes):
        onset = int(i * 0.024 * SR)
        tt = np.arange(n - onset) / SR
        f = midi_to_hz(m)
        bell = (
            np.sin(2.0 * math.pi * f * tt) * np.exp(-tt * 4.2)
            + 0.28 * np.sin(2.0 * math.pi * (f * 2.0) * tt) * np.exp(-tt * 9.5)
            + 0.10 * np.sin(2.0 * math.pi * (f * 3.0) * tt) * np.exp(-tt * 16.0)
        ) * np.minimum(1.0, tt / 0.004) * 0.24
        out[onset:] += _pan(bell, pan)
    # Warm sub-pulse under chime
    thump = synth_impact_thump()
    out[: len(thump)] += thump * 0.65
    return out


# =====================================================================
# EPIC MOUNTAIN-STYLE COSMIC SYNTH BGM (ANY BAR MULTIPLE, SEAMLESS LOOP)
# =====================================================================

def synth_kurzgesagt_bgm(duration: float, bpm: float = 120.0, loop: bool = True) -> np.ndarray:
    """Synthesize warm cosmic Kurzgesagt synth BGM for any bar-aligned duration."""
    beat_s = 60.0 / bpm
    bar_s = beat_s * 4.0
    n_out = int(round(duration * SR))
    tail_s = 1.0 if loop else 0.0
    n_ext = n_out + int(round(tail_s * SR))
    mix = np.zeros((n_ext, 2), dtype=np.float64)

    # 4-bar Lydian/Maj7 wonder progression cycling smoothly for any duration
    # Fmaj7 -> G6 -> Em7 -> Am9
    chords = [
        (53, [65, 69, 72, 76]),  # Fmaj7
        (55, [67, 71, 74, 76]),  # G6
        (52, [64, 67, 71, 74]),  # Em7
        (57, [64, 67, 71, 72]),  # Am9
    ]
    num_bars = max(1, int(round(duration / bar_s)))

    # 1. Warm Cosmic Pad + Deep Sub-Bass per bar
    for b in range(num_bars):
        root, notes = chords[b % len(chords)]
        start_idx = int(round(b * bar_s * SR))
        seg_dur = bar_s + (0.35 if b < num_bars - 1 or loop else 0.0)
        seg_n = min(n_ext - start_idx, int(round(seg_dur * SR)))
        if seg_n <= 0:
            continue
        t = np.arange(seg_n) / SR
        # Smooth attack/release pad envelope
        pad_env = np.minimum(1.0, t / 0.22) * np.minimum(1.0, np.maximum(0.0, (seg_dur - t) / 0.30))

        # Lush detuned synth pad
        for idx_n, m in enumerate(notes):
            f = midi_to_hz(m)
            vib = 1.0 + 0.0022 * np.sin(2.0 * math.pi * 4.2 * t + idx_n)
            ph1 = 2.0 * math.pi * np.cumsum(f * 0.9985 * vib) / SR
            ph2 = 2.0 * math.pi * np.cumsum(f * 1.0015 * vib) / SR
            voice = (0.55 * np.sin(ph1) + 0.45 * np.sin(ph2) + 0.14 * np.sin(ph1 * 2.0)) * pad_env * 0.055
            pan = -0.35 + (idx_n / max(1, len(notes) - 1)) * 0.70
            mix[start_idx : start_idx + seg_n] += _pan(voice, pan)

        # Warm sub-bass on root
        f_bass = midi_to_hz(root - 12)
        bass_len = min(n_ext - start_idx, int(round(bar_s * SR)))
        tb = np.arange(bass_len) / SR
        # Gentle beat-pulse breathing on bass
        pulse = 0.78 + 0.22 * np.sin(2.0 * math.pi * (tb / beat_s) - math.pi * 0.5)
        b_env = np.minimum(1.0, tb / 0.04) * np.minimum(1.0, np.maximum(0.0, (bar_s - tb) / 0.06))
        bass = (np.sin(2.0 * math.pi * f_bass * tb) + 0.18 * np.sin(4.0 * math.pi * f_bass * tb)) * pulse * b_env * 0.15
        mix[start_idx : start_idx + bass_len] += _pan(bass, 0.0)

        # 2. 16th-Note Glass Pluck Arpeggio
        arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2, 0, 2, 3, 1, 2, 3, 2, 1]
        step_s = beat_s * 0.25
        # Subtle energy lift in middle/climax bars, gentle wind-down in final bar for loop
        bar_energy = 0.85 if b == 0 else (0.90 if (loop and b == num_bars - 1) else 1.12)
        for s_i in range(16):
            st_idx = int(round((b * bar_s + s_i * step_s) * SR))
            note_m = notes[arp_pattern[s_i]] + (12 if s_i in (3, 7, 11, 14) else 0)
            p_dur = 0.22
            pn = min(n_ext - st_idx, int(SR * p_dur))
            if pn <= 0:
                continue
            tp = np.arange(pn) / SR
            fp = midi_to_hz(note_m)
            # Soft triangle-sine hybrid pluck
            tri = (2.0 / math.pi) * np.arcsin(np.sin(2.0 * math.pi * fp * tp))
            pluck = (0.68 * np.sin(2.0 * math.pi * fp * tp) + 0.32 * tri) * np.exp(-tp * 14.5) * np.minimum(1.0, tp / 0.004)
            vel = (0.095 if s_i % 4 == 0 else 0.068) * bar_energy
            pan = -0.28 if (s_i % 2 == 0) else 0.28
            mix[st_idx : st_idx + pn] += _pan(pluck * vel, pan)

        # 3. Soft Velvet Kick (beats 1 & 3) + Brushed Shaker (off-beat 8ths)
        for beat_i in range(4):
            bt_idx = int(round((b * bar_s + beat_i * beat_s) * SR))
            if beat_i in (0, 2):
                kn = min(n_ext - bt_idx, int(SR * 0.16))
                if kn > 0:
                    tk = np.arange(kn) / SR
                    fk = 42.0 + 72.0 * np.exp(-tk * 38.0)
                    kick = np.sin(2.0 * math.pi * np.cumsum(fk) / SR) * np.exp(-tk * 20.0) * np.minimum(1.0, tk / 0.002)
                    mix[bt_idx : bt_idx + kn] += _pan(kick * 0.21, 0.0)
            # Off-beat brushed shaker
            sh_idx = int(round((b * bar_s + (beat_i + 0.5) * beat_s) * SR))
            sn = min(n_ext - sh_idx, int(SR * 0.055))
            if sn > 0:
                ts = np.arange(sn) / SR
                sh = _soft_bandpass_noise(sn, 5200.0, 11500.0, seed=b * 10 + beat_i) * np.exp(-ts * 72.0) * np.minimum(1.0, ts / 0.004)
                mix[sh_idx : sh_idx + sn] += _pan(sh * 0.045, 0.18 if beat_i % 2 == 0 else -0.18)

    mix = _add_stereo_shimmer(mix)

    # Seamless Tail-Wrap: fold extra tail_s back onto 0..tail_s so loop seam is invisible
    if loop and n_ext > n_out:
        tail = mix[n_out:]
        out = mix[:n_out].copy()
        out[: len(tail)] += tail
        # Micro-fade 4ms at exact seam edges to guarantee zero DC discontinuity
        f_n = min(int(0.004 * SR), n_out // 8)
        ramp = np.linspace(0.0, 1.0, f_n)[:, None]
        # Only soften if needed; tail-wrap already matches continuously
        out[:f_n] = out[:f_n] * (0.85 + 0.15 * ramp)
        out[-f_n:] = out[-f_n:] * (0.85 + 0.15 * ramp[::-1])
        return out

    return mix[:n_out]


def build_default_cues(spec: dict, duration: float, bpm: float = 120.0) -> list[dict]:
    """Generate beat-locked SFX cues when a spec does not list custom sfx cues."""
    beat = 60.0 / bpm
    loop = bool(spec.get("loop", True))
    lines = spec.get("lines") or []
    cues: list[dict] = []

    # Caption ticks evenly aligned to beat grid
    n_lines = max(1, len(lines))
    payoff_t = float(spec.get("payoff_at", max(beat * 4, duration - (beat * 4 if loop else beat * 3))))
    if n_lines > 1:
        span = max(beat * 2, payoff_t)
        step = round((span / (n_lines - 1)) / beat) * beat
        step = max(beat, step)
        for i in range(n_lines):
            t_c = payoff_t if i == n_lines - 1 else round((i * step) / (beat * 0.5)) * (beat * 0.5)
            if i > 0 and t_c < duration - 0.1:
                cues.append({"t": t_c, "type": "tick"})

    # Ascending kalimba pops across reveal window
    pop_times = spec.get("pop_times")
    if pop_times:
        for idx, pt in enumerate(pop_times):
            cues.append({"t": float(pt), "type": "pop", "step": idx})
    else:
        t_cur = beat * 1.0
        idx = 0
        while t_cur < payoff_t - beat * 0.4:
            cues.append({"t": t_cur, "type": "pop", "step": idx})
            t_cur += beat * 1.5
            idx += 1

    # Opening whoosh + payoff chime + optional 1-bar loop collapse whoosh
    cues.append({"t": beat * 0.5, "type": "whoosh_in"})
    cues.append({"t": payoff_t, "type": "payoff"})
    if loop and duration >= beat * 6:
        cues.append({"t": duration - beat * 2.0, "type": "whoosh_out"})

    return cues


def load_vo_stereo(vo_path: str, n_samples: int, offset_s: float = 0.25) -> np.ndarray:
    """Load any VO audio (.mp3/.wav/.m4a) via ffmpeg as 44.1 kHz stereo float64 padded/trimmed to n_samples."""
    raw = subprocess.run(
        [
            "ffmpeg", "-v", "error",
            "-i", str(vo_path),
            "-f", "f32le", "-ac", "2", "-ar", str(SR), "-",
        ],
        capture_output=True,
        check=True,
    ).stdout
    vo = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)
    if len(vo) == 0:
        return np.zeros((n_samples, 2), dtype=np.float64)

    # Normalize VO cleanly so ElevenLabs / edge-tts / mic levels stay consistent
    peak = float(np.max(np.abs(vo)))
    if peak > 1e-6:
        vo = vo * (0.86 / peak)

    out = np.zeros((n_samples, 2), dtype=np.float64)
    start = max(0, int(round(offset_s * SR)))
    avail = min(len(vo), max(0, n_samples - start))
    if avail > 0:
        out[start : start + avail] = vo[:avail]
    return out


def compute_vo_duck_envelope(vo: np.ndarray, duck_depth: float = 0.58) -> np.ndarray:
    """Smooth RMS envelope follower to duck BGM cleanly while narrator speaks."""
    mono = np.max(np.abs(vo), axis=1)
    # Downsample to 50 Hz control rate (20ms frames) for fast, smooth attack/release
    hop = SR // 50
    n_frames = max(1, len(mono) // hop)
    trimmed = mono[: n_frames * hop].reshape(n_frames, hop)
    rms = np.sqrt(np.mean(trimmed * trimmed, axis=1))
    # Speech activity gate (threshold 0.025)
    active = np.clip((rms - 0.020) / 0.045, 0.0, 1.0)

    # Smooth attack (80ms) and release (240ms)
    smoothed = np.zeros_like(active)
    cur = 0.0
    a_atk = 1.0 - math.exp(-0.02 / 0.06)
    a_rel = 1.0 - math.exp(-0.02 / 0.24)
    for i, val in enumerate(active):
        alpha = a_atk if val > cur else a_rel
        cur += alpha * (val - cur)
        smoothed[i] = cur

    gain_ctrl = 1.0 - duck_depth * smoothed
    x_ctrl = np.arange(n_frames) * hop + hop * 0.5
    return np.interp(np.arange(len(mono)), x_ctrl, gain_ctrl)


def render_audio(spec: dict, duration: float, out_wav: str, vo_path: str | None = None) -> str:
    """Synthesize complete Kurzgesagt BGM + beat-locked SFX (+ optional VO with ducking) and write stereo WAV."""
    bpm = float(spec.get("bpm", 120.0))
    loop = bool(spec.get("loop", True))
    bgm_gain = float(spec.get("bgm_gain", 0.82 if not vo_path else 0.58))

    mix = synth_kurzgesagt_bgm(duration=duration, bpm=bpm, loop=loop) * bgm_gain
    n = len(mix)

    vo_arr = None
    if vo_path:
        vo_offset = float(spec.get("vo_offset", 0.25))
        vo_arr = load_vo_stereo(vo_path, n, offset_s=vo_offset)
        duck_depth = float(spec.get("vo_duck", 0.58))
        duck_env = compute_vo_duck_envelope(vo_arr, duck_depth=duck_depth)
        mix *= duck_env[:, None]

    cues = spec.get("sfx") if isinstance(spec.get("sfx"), list) else build_default_cues(spec, duration, bpm)

    def place(sfx: np.ndarray, t_s: float, gain: float = 1.0, duck: float = 0.0):
        idx = int(round(t_s * SR))
        if idx < 0 or idx >= n:
            return
        end = min(n, idx + len(sfx))
        k = end - idx
        if duck > 0.0:
            env = np.ones(k, dtype=np.float64) * (1.0 - duck)
            fade = min(k // 4, int(0.05 * SR))
            if fade > 0:
                env[:fade] = np.linspace(1.0, 1.0 - duck, fade)
                env[-fade:] = np.linspace(1.0 - duck, 1.0, fade)
            mix[idx:end] *= env[:, None]
        mix[idx:end] += sfx[:k] * gain
        # Wrap short tail if looping and cue is near end
        if loop and idx + len(sfx) > n:
            rem = (idx + len(sfx)) - n
            wrap_n = min(n, rem)
            mix[:wrap_n] += sfx[k : k + wrap_n] * gain

    pop_counter = 0
    for cue in cues:
        ct = str(cue.get("type", "pop"))
        ts = float(cue.get("t", 0.0))
        gain = float(cue.get("gain", 1.0))
        if ct == "pop":
            step = int(cue.get("step", pop_counter))
            pop_counter += 1
            place(synth_kalimba_pop(step), ts, gain=0.88 * gain)
        elif ct == "tick":
            place(synth_ui_tick(), ts, gain=0.85 * gain)
        elif ct == "whoosh_in":
            place(synth_velvet_whoosh("in", float(cue.get("dur", 0.24))), ts, gain=0.78 * gain)
        elif ct == "whoosh_out":
            place(synth_velvet_whoosh("out", float(cue.get("dur", 0.28))), ts, gain=0.72 * gain)
        elif ct == "bounce":
            place(synth_bounce_ping(float(cue.get("pitch", 1.0))), ts, gain=0.75 * gain)
        elif ct == "thump":
            place(synth_impact_thump(), ts, gain=0.85 * gain)
        elif ct == "payoff":
            place(synth_cosmic_chime(), ts, gain=0.95 * gain, duck=0.35)

    if vo_arr is not None:
        vo_gain = float(spec.get("vo_gain", 1.0))
        mix += vo_arr * vo_gain

    # Gentle soft limiter / normalization
    peak = float(np.max(np.abs(mix)))
    if peak > 0.92:
        mix = mix * (0.92 / peak)

    save_stereo_wav(out_wav, mix)
    return out_wav
