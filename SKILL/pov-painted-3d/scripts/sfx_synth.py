#!/usr/bin/env python3
"""Procedural Copyright-Free POV Thriller SFX Kit Synthesizer (44.1 kHz 16-bit Stereo WAV).

Generates 18 tailored foley & suspense cues matching the 6-layer Lockdown soundstage:
  pencil_scratch, locker_slam, heavy_thud, pa_chime, light_switch, dread_drone,
  heartbeat_slow, heartbeat_fast, phone_buzz, msg_pop, typing_clicks, footsteps_hall,
  door_knock_3, door_knock_4, handle_rattle, siren_distant, radio_squelch,
  riser_boom, sunlight_whoosh.

Usage:
    python sfx_synth.py "Project/1_project/assets/sfx"
"""
import argparse
import wave
from pathlib import Path
import numpy as np

SR = 44100


def write_wav(path: Path, stereo: np.ndarray):
    stereo = np.clip(stereo, -0.98, 0.98)
    pcm = (stereo * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def to_stereo(mono: np.ndarray, pan: float = 0.0) -> np.ndarray:
    l = np.cos((pan + 1.0) * np.pi / 4.0)
    r = np.sin((pan + 1.0) * np.pi / 4.0)
    return np.stack([mono * l, mono * r], axis=1)


def one_pole_lp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    alpha = np.clip(2.0 * np.pi * cutoff_hz / (2.0 * np.pi * cutoff_hz + SR), 0.0005, 0.999)
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def synth_all(out_dir: Path):
    out_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(2026)

    # 1. pencil_scratch (2.5s)
    t = np.linspace(0, 2.5, int(SR * 2.5), endpoint=False)
    noise = rng.standard_normal(len(t))
    hp = noise - one_pole_lp(noise, 1800)
    env = (0.5 + 0.5 * np.sin(2 * np.pi * 6.5 * t)) ** 2 * np.exp(-0.2 * t)
    write_wav(out_dir / "pencil_scratch.wav", to_stereo(hp * env * 0.25))

    # 2. locker_slam (1.4s)
    t = np.linspace(0, 1.4, int(SR * 1.4), endpoint=False)
    hit = np.sin(2 * np.pi * (140 * np.exp(-t * 14) + 52) * t) * np.exp(-t * 8.5)
    clang = (np.sin(2 * np.pi * 412 * t) + 0.6 * np.sin(2 * np.pi * 689 * t)) * np.exp(-t * 11)
    burst = one_pole_lp(rng.standard_normal(len(t)) * np.exp(-t * 18), 1200)
    write_wav(out_dir / "locker_slam.wav", to_stereo((hit * 0.7 + clang * 0.25 + burst * 0.5) * 0.85, pan=-0.25))

    # 3. heavy_thud (1.2s)
    t = np.linspace(0, 1.2, int(SR * 1.2), endpoint=False)
    sub = np.sin(2 * np.pi * (95 * np.exp(-t * 10) + 38) * t) * np.exp(-t * 6.5)
    rumble = one_pole_lp(rng.standard_normal(len(t)) * np.exp(-t * 9), 260)
    write_wav(out_dir / "heavy_thud.wav", to_stereo((sub * 0.85 + rumble * 0.45) * 0.9))

    # 4. pa_chime (1.8s: E5 -> C5 -> G4)
    t = np.linspace(0, 1.8, int(SR * 1.8), endpoint=False)
    sig = np.zeros_like(t)
    for idx, (f0, start) in enumerate([(659.25, 0.0), (523.25, 0.38), (392.0, 0.76)]):
        dt = np.maximum(0.0, t - start)
        m = t >= start
        tone = (np.sin(2 * np.pi * f0 * dt) + 0.25 * np.sin(2 * np.pi * f0 * 2 * dt)) * np.exp(-dt * 4.5)
        sig[m] += tone[m] * 0.42
    write_wav(out_dir / "pa_chime.wav", to_stereo(one_pole_lp(sig, 2600)))

    # 5. light_switch (0.7s crisp toggle + dying hum)
    t = np.linspace(0, 0.7, int(SR * 0.7), endpoint=False)
    click = rng.standard_normal(len(t)) * np.exp(-t * 160) * 0.8
    click2 = np.roll(click, int(SR * 0.032)) * 0.7
    hum = np.sin(2 * np.pi * 120 * t) * np.exp(-t * 12) * 0.12
    write_wav(out_dir / "light_switch.wav", to_stereo(click + click2 + hum))

    # 6. dread_drone (18.0s loopable low ominous bed)
    t = np.linspace(0, 18.0, int(SR * 18.0), endpoint=False)
    fade = np.minimum(1.0, np.minimum(t / 0.8, (18.0 - t) / 0.8))
    d1 = np.sin(2 * np.pi * 46.0 * t + 0.6 * np.sin(2 * np.pi * 0.11 * t)) * 0.36
    d2 = np.sin(2 * np.pi * 69.0 * t + 0.4 * np.cos(2 * np.pi * 0.17 * t)) * 0.22
    d3 = np.sin(2 * np.pi * 110.5 * t) * (0.06 + 0.04 * np.sin(2 * np.pi * 0.22 * t))
    air = one_pole_lp(rng.standard_normal(len(t)), 240) * 0.16
    l = (d1 + d2 + d3 + air) * fade * 0.7
    r = (d1 * 0.96 + np.sin(2 * np.pi * 69.3 * t) * 0.22 + d3 + one_pole_lp(rng.standard_normal(len(t)), 220) * 0.16) * fade * 0.7
    write_wav(out_dir / "dread_drone.wav", np.stack([l, r], axis=1))

    # 7 & 8. heartbeat_slow (72 BPM, 5s) & heartbeat_fast (120 BPM, 5s)
    for name, bpm in [("heartbeat_slow.wav", 72), ("heartbeat_fast.wav", 120)]:
        dur = 5.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sig = np.zeros_like(t)
        period = 60.0 / bpm
        for b in np.arange(0.05, dur - 0.2, period):
            for offset, amp, freq in [(0.0, 0.85, 58.0), (0.17, 0.52, 48.0)]:
                dt = t - (b + offset)
                m = (dt >= 0) & (dt < 0.16)
                sig[m] += np.sin(2 * np.pi * freq * dt[m]) * np.exp(-dt[m] * 28.0) * amp
        write_wav(out_dir / name, to_stereo(one_pole_lp(sig, 180)))

    # 9. phone_buzz (1.1s dual vibrate)
    t = np.linspace(0, 1.1, int(SR * 1.1), endpoint=False)
    gate = (((t > 0.02) & (t < 0.34)) | ((t > 0.50) & (t < 0.82))).astype(np.float32)
    vib = (np.sin(2 * np.pi * 165 * t) + 0.4 * np.sin(2 * np.pi * 330 * t)) * gate * 0.45
    write_wav(out_dir / "phone_buzz.wav", to_stereo(vib))

    # 10. msg_pop (0.25s crisp message bubble pop)
    t = np.linspace(0, 0.25, int(SR * 0.25), endpoint=False)
    f = 420 + 780 * np.exp(-t * 28)
    pop = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 24) * 0.55
    write_wav(out_dir / "msg_pop.wav", to_stereo(pop))

    # 11. typing_clicks (1.2s)
    t = np.linspace(0, 1.2, int(SR * 1.2), endpoint=False)
    sig = np.zeros_like(t)
    for k in np.arange(0.04, 1.12, 0.095):
        dt = t - k
        m = (dt >= 0) & (dt < 0.02)
        sig[m] += np.sin(2 * np.pi * 1900 * dt[m]) * np.exp(-dt[m] * 220) * 0.35
    write_wav(out_dir / "typing_clicks.wav", to_stereo(sig))

    # 12. footsteps_hall (3.6s slow heavy hallway steps)
    t = np.linspace(0, 3.6, int(SR * 3.6), endpoint=False)
    sig = np.zeros_like(t)
    for i, st in enumerate([0.1, 0.95, 1.80, 2.65]):
        dt = t - st
        m = (dt >= 0) & (dt < 0.28)
        thump = np.sin(2 * np.pi * 72 * dt[m]) * np.exp(-dt[m] * 20)
        scuff = rng.standard_normal(m.sum()) * np.exp(-dt[m] * 30) * 0.25
        sig[m] += (thump + scuff) * (0.45 + 0.14 * i)
    write_wav(out_dir / "footsteps_hall.wav", to_stereo(one_pole_lp(sig, 520)))

    # 13 & 14. door_knock_3 & door_knock_4
    for name, count in [("door_knock_3.wav", 3), ("door_knock_4.wav", 4)]:
        dur = 0.5 + count * 0.34
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        sig = np.zeros_like(t)
        for i in range(count):
            st = 0.06 + i * 0.32
            dt = t - st
            m = (dt >= 0) & (dt < 0.22)
            wood = (np.sin(2 * np.pi * 195 * dt[m]) + 0.55 * np.sin(2 * np.pi * 340 * dt[m])) * np.exp(-dt[m] * 34)
            snap = rng.standard_normal(m.sum()) * np.exp(-dt[m] * 75) * 0.35
            sig[m] += (wood + snap) * 0.72
        write_wav(out_dir / name, to_stereo(one_pole_lp(sig, 1400)))

    # 15. handle_rattle (1.1s metallic lever jiggle)
    t = np.linspace(0, 1.1, int(SR * 1.1), endpoint=False)
    sig = np.zeros_like(t)
    for st in [0.05, 0.24, 0.44, 0.68]:
        dt = t - st
        m = (dt >= 0) & (dt < 0.14)
        clack = (np.sin(2 * np.pi * 920 * dt[m]) + 0.7 * np.sin(2 * np.pi * 1480 * dt[m])) * np.exp(-dt[m] * 45)
        sig[m] += clack * 0.42
    write_wav(out_dir / "handle_rattle.wav", to_stereo(sig))

    # 16. siren_distant (5.0s muffled police siren)
    t = np.linspace(0, 5.0, int(SR * 5.0), endpoint=False)
    freq = 620 + 230 * np.sin(2 * np.pi * 0.55 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    siren = np.sin(phase) * 0.28 * np.minimum(1.0, np.minimum(t / 0.5, (5.0 - t) / 0.5))
    write_wav(out_dir / "siren_distant.wav", to_stereo(one_pole_lp(siren, 900), pan=0.35))

    # 17. radio_squelch (0.45s walkie-talkie static burst)
    t = np.linspace(0, 0.45, int(SR * 0.45), endpoint=False)
    n = rng.standard_normal(len(t))
    bp = one_pole_lp(n, 2800) - one_pole_lp(n, 500)
    env = np.exp(-((t - 0.12) ** 2) / 0.012)
    write_wav(out_dir / "radio_squelch.wav", to_stereo(bp * env * 0.65))

    # 18. riser_boom (3.2s: 1.4s tension riser -> 40Hz cliffhanger sub-boom!)
    t = np.linspace(0, 3.2, int(SR * 3.2), endpoint=False)
    sig = np.zeros_like(t)
    m_rise = t < 1.45
    u = t[m_rise] / 1.45
    r_freq = 75 + 480 * (u ** 2.4)
    r_phase = 2 * np.pi * np.cumsum(r_freq) / SR
    sig[m_rise] = (np.sin(r_phase) * 0.35 + one_pole_lp(rng.standard_normal(m_rise.sum()), 2400) * 0.25) * (u ** 1.8)
    m_boom = t >= 1.45
    dt = t[m_boom] - 1.45
    boom = np.sin(2 * np.pi * (82 * np.exp(-dt * 6.5) + 36) * dt) * np.exp(-dt * 2.2) * 0.92
    impact = one_pole_lp(rng.standard_normal(m_boom.sum()) * np.exp(-dt * 12), 450) * 0.5
    sig[m_boom] = boom + impact
    write_wav(out_dir / "riser_boom.wav", to_stereo(sig))

    # 19. sunlight_whoosh (1.8s airy outdoor release)
    t = np.linspace(0, 1.8, int(SR * 1.8), endpoint=False)
    air = one_pole_lp(rng.standard_normal(len(t)), 1600) - one_pole_lp(rng.standard_normal(len(t)), 180)
    env = np.sin(np.pi * (t / 1.8)) ** 1.6
    shimmer = np.sin(2 * np.pi * 523.25 * t) * 0.08 * env
    write_wav(out_dir / "sunlight_whoosh.wav", to_stereo(air * env * 0.35 + shimmer))

    print(f"Synthesized 19 POV thriller SFX WAVs -> {out_dir}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out_dir", help="Directory to write WAV SFX files")
    args = ap.parse_args()
    synth_all(Path(args.out_dir))


if __name__ == "__main__":
    main()
