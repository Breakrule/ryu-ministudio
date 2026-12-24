#!/usr/bin/env python3
"""Original 120 BPM Retro Synth-Funk BGM & Punchy Zero-Cut Camera/Mechanical SFX Synthesizer."""
import argparse
import os
import tempfile
import wave
import numpy as np

SR = 48000


def save_wav(path, samples):
    samples = np.clip(samples, -0.98, 0.98)
    pcm = (samples * 32767.0).astype(np.int16)
    stereo = np.stack([pcm, pcm], axis=1) if pcm.ndim == 1 else pcm
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(stereo.tobytes())


def midi_to_hz(m):
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def bandpass_noise(n, f_lo, f_hi, seed=42):
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    spec *= (freqs >= f_lo) & (freqs <= f_hi)
    out = np.fft.irfft(spec, n=n)
    return out / (np.max(np.abs(out)) + 1e-9)


def synth_original_bgm(duration=24.0, bpm=120.0):
    """Compose an original copyright-free 120 BPM D-Dorian retro synth-funk loop."""
    n_total = int(duration * SR)
    mix = np.zeros(n_total, dtype=np.float32)
    step_s = 60.0 / bpm / 4.0  # 16th-note grid
    n_steps = int(duration / step_s)

    bass_seq = [
        38, 0, 38, 41, 0, 43, 45, 0, 48, 0, 45, 43, 41, 0, 40, 0,
        38, 0, 45, 43, 0, 41, 40, 0, 43, 0, 45, 48, 50, 0, 45, 0,
    ]
    chords = [
        [62, 65, 69, 72],  # Dm7
        [67, 71, 74, 77],  # G7
        [60, 64, 67, 71],  # Cmaj7
        [57, 62, 64, 69],  # A7sus4
    ]
    arp_seq = [74, 0, 77, 79, 0, 81, 0, 77, 74, 0, 72, 74, 0, 79, 77, 0]

    for s in range(n_steps):
        t0 = int(s * step_s * SR)
        if s % 16 in (0, 4, 8, 10, 12):
            k_len = min(int(0.11 * SR), n_total - t0)
            if k_len > 0:
                tk = np.arange(k_len) / SR
                fk = 124.0 * np.exp(-tk / 0.024) + 44.0
                kick = np.sin(2 * np.pi * np.cumsum(fk) / SR) * np.exp(-tk / 0.04) * 0.44
                mix[t0 : t0 + k_len] += kick

        if s % 16 in (4, 12):
            s_len = min(int(0.095 * SR), n_total - t0)
            if s_len > 0:
                ts = np.arange(s_len) / SR
                sn = (bandpass_noise(s_len, 1100, 5200, seed=s) * 0.26 + np.sin(2 * np.pi * 195 * ts) * 0.14) * np.exp(-ts / 0.028)
                mix[t0 : t0 + s_len] += sn

        if s % 2 == 0 or s % 16 in (7, 15):
            h_len = min(int(0.035 * SR), n_total - t0)
            if h_len > 0:
                th = np.arange(h_len) / SR
                amp = 0.09 if s % 4 == 2 else 0.055
                mix[t0 : t0 + h_len] += bandpass_noise(h_len, 6500, 12000, seed=100 + s) * np.exp(-th / 0.011) * amp

        bm = bass_seq[s % len(bass_seq)]
        if bm > 0:
            b_len = min(int(step_s * 1.45 * SR), n_total - t0)
            if b_len > 0:
                tb = np.arange(b_len) / SR
                f = midi_to_hz(bm)
                tri = 2 * np.abs(2 * ((f * tb) % 1.0) - 1.0) - 1.0
                pls = np.where(((f * tb) % 1.0) < 0.25, 1.0, -1.0)
                env = np.minimum(1.0, tb / 0.006) * np.exp(-tb / 0.13)
                mix[t0 : t0 + b_len] += (tri * 0.25 + pls * 0.08) * env

        if s % 16 in (2, 6, 11, 14):
            ch = chords[(s // 16) % len(chords)]
            c_len = min(int(0.24 * SR), n_total - t0)
            if c_len > 0:
                tc = np.arange(c_len) / SR
                env = np.minimum(1.0, tc / 0.008) * np.exp(-tc / 0.11)
                chord_sig = np.zeros(c_len, dtype=np.float32)
                for m in ch:
                    f = midi_to_hz(m)
                    mod = np.sin(2 * np.pi * f * 2.0 * tc) * 0.45 * np.exp(-tc / 0.05)
                    chord_sig += np.sin(2 * np.pi * f * tc + mod) * 0.048
                mix[t0 : t0 + c_len] += chord_sig * env

        am = arp_seq[s % len(arp_seq)]
        if am > 0 and (s // 16) % 2 == 1:
            a_len = min(int(0.11 * SR), n_total - t0)
            if a_len > 0:
                ta = np.arange(a_len) / SR
                f = midi_to_hz(am)
                env = np.minimum(1.0, ta / 0.004) * np.exp(-ta / 0.045)
                mix[t0 : t0 + a_len] += np.sin(2 * np.pi * f * ta) * env * 0.095

    return np.tanh(mix * 1.1) * 0.72


def synth_impact_slam():
    """Punchy 0.0s hook hit / button slam / physical impact."""
    dur = 0.18
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 175.0 * np.exp(-t / 0.028) + 42.0
    sub = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.055) * 0.75
    snap = bandpass_noise(n, 900, 6200, seed=55) * np.exp(-t / 0.015) * 0.45
    return np.tanh((sub + snap) * 1.2) * 0.92


def synth_zoom_whoosh(direction="in", dur=0.26):
    """Snappy camera whip-zoom / fast pan air-whoosh (zero-cut transition cue)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    win = np.sin(np.pi * t / dur) ** 1.25
    air = bandpass_noise(n, 380, 4200, seed=71 if direction == "in" else 73) * 0.58
    f_start, f_end = (240.0, 1280.0) if direction == "in" else (1180.0, 220.0)
    freq = np.geomspace(f_start, f_end, n)
    ph = 2 * np.pi * np.cumsum(freq) / SR
    sweep = np.sin(ph) * 0.24
    return (air + sweep) * win * 0.85


def synth_arcade_bleep(pitch_mult=1.0):
    """Playful 8-bit macro delight blip."""
    dur = 0.065
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.linspace(520.0 * pitch_mult, 920.0 * pitch_mult, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    tri = 2 * np.abs(2 * ((ph / (2 * np.pi)) % 1.0) - 1.0) - 1.0
    env = np.minimum(1.0, t / 0.004) * np.exp(-t / 0.022)
    return tri * env * 0.75


def synth_level_clear_ding():
    """Satisfying payoff chime + bright harmonic bell."""
    dur = 0.55
    n = int(dur * SR)
    t = np.arange(n) / SR
    bell = (
        np.sin(2 * np.pi * 2093.0 * t) * 0.42 * np.exp(-t / 0.16)
        + np.sin(2 * np.pi * 4186.0 * t) * 0.22 * np.exp(-t / 0.09)
    )
    notes = [(0.0, 523.25), (0.06, 659.25), (0.12, 783.99), (0.18, 1046.5)]
    fanfare = np.zeros(n, dtype=np.float32)
    for t0, hz in notes:
        i0 = int(t0 * SR)
        seg = n - i0
        ts = np.arange(seg) / SR
        fanfare[i0:] += np.sin(2 * np.pi * hz * ts) * np.exp(-ts / 0.085) * 0.24
    return np.tanh((bell + fanfare) * 1.1) * 0.88


def synth_tape_stop(dur=0.65):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 560.0 * np.exp(-t / 0.20) + 48.0
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = 2.0 * ((ph / (2 * np.pi)) % 1.0) - 1.0
    env = np.minimum(1.0, t / 0.015) * np.exp(-t / 0.34)
    return (saw * 0.38 + np.sin(ph) * 0.42) * env * 0.85


def synth_snip_click(pitch_mult=1.0):
    n = int(0.035 * SR)
    t = np.arange(n) / SR
    f1 = 2900.0 * pitch_mult
    f2 = 5200.0 * pitch_mult
    sig = np.sin(2 * np.pi * f1 * t) * 0.45 + np.sin(2 * np.pi * f2 * t) * 0.25
    sig += bandpass_noise(n, 2200, 7000, seed=11) * 0.35
    return sig * np.exp(-t / 0.007) * 0.85


def synth_gear_tick(pitch_mult=1.0):
    n = int(0.030 * SR)
    t = np.arange(n) / SR
    f = (1450.0 * pitch_mult) * np.exp(-t / 0.012) + 520.0 * pitch_mult
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.008) * 0.80


def synth_motor_buzz(dur=2.0, rpm=7200.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f0 = max(55.0, (rpm / 60.0) * 1.2)
    ph = 2 * np.pi * f0 * t
    buzz = np.sin(ph) * 0.45 + np.sin(2 * ph) * 0.28 + np.sin(3 * ph) * 0.14
    air = bandpass_noise(n, 600, 3200, seed=17) * 0.16
    fade = np.minimum(1.0, t / 0.06) * np.minimum(1.0, (dur - t) / 0.06)
    return (buzz + air) * fade * 0.32


def synth_xray_whoosh():
    return synth_zoom_whoosh("in", dur=0.32)


def synth_badge_pop():
    dur = 0.08
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.linspace(460, 880, n)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / 0.022) * 0.72


def synth_spark_zap():
    dur = 0.11
    n = int(dur * SR)
    t = np.arange(n) / SR
    fm = np.sin(2 * np.pi * 2400 * t + 6.0 * np.sin(2 * np.pi * 280 * t))
    crackle = bandpass_noise(n, 2500, 8500, seed=33) * 0.45
    return (fm * 0.45 + crackle) * np.exp(-t / 0.032) * 0.72


def generate_pack(out_dir, bgm_duration=24.0):
    os.makedirs(out_dir, exist_ok=True)
    files = {
        "bgm_original.wav": synth_original_bgm(bgm_duration),
        "impact_slam.wav": synth_impact_slam(),
        "zoom_whoosh_in.wav": synth_zoom_whoosh("in"),
        "zoom_whoosh_out.wav": synth_zoom_whoosh("out"),
        "tape_stop.wav": synth_tape_stop(),
        "arcade_bleep.wav": synth_arcade_bleep(1.0),
        "level_clear_ding.wav": synth_level_clear_ding(),
        "snip_click.wav": synth_snip_click(1.0),
        "gear_tick.wav": synth_gear_tick(1.0),
        "motor_buzz.wav": synth_motor_buzz(2.0, 7200.0),
        "badge_pop.wav": synth_badge_pop(),
        "spark_zap.wav": synth_spark_zap(),
    }
    for name, sig in files.items():
        save_wav(os.path.join(out_dir, name), sig)
    return list(files.keys())


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Synthesize original retro synth-funk BGM & punchy zero-cut SFX.")
    p.add_argument("--out-dir", default=os.path.join(tempfile.gettempdir(), "eng_audio"), help="Output folder for WAVs")
    p.add_argument("--duration", type=float, default=24.0, help="BGM loop duration in seconds")
    args = p.parse_args()
    names = generate_pack(args.out_dir, args.duration)
    print(f"Synthesized {len(names)} original audio files in {args.out_dir}: {', '.join(names)}")
