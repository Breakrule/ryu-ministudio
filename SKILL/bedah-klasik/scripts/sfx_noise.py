"""Make simple water and air sounds from filtered noise when no recorded effect is at hand.
Recorded effects (Freesound CC0, Pixabay, ElevenLabs SFX) sound better: prefer them.

    python -I <skill>/scripts/sfx_noise.py <out.wav> --kind flush|refill|hiss|rush --dur 3
"""
import argparse
import subprocess

KINDS = {
    # brown + pink noise, band-limited, with an envelope
    "flush": ("anoisesrc=d={d}:c=brown:r=48000:a=0.9:seed=11", "anoisesrc=d={d}:c=pink:r=48000:a=0.5:seed=5",
              "highpass=f=160,lowpass=f=3500,tremolo=f=5.5:d=0.25,afade=t=in:d=0.1,afade=t=out:st={fo}:d={fd},volume=1.6"),
    "rush": ("anoisesrc=d={d}:c=brown:r=48000:a=0.9:seed=7", "anoisesrc=d={d}:c=pink:r=48000:a=0.5:seed=3",
             "highpass=f=180,lowpass=f=3800,afade=t=in:d=0.06,afade=t=out:st={fo}:d={fd},volume=1.6"),
    "refill": ("anoisesrc=d={d}:c=pink:r=48000:a=0.6:seed=9", None,
               "highpass=f=1200,lowpass=f=6000,afade=t=in:d=0.4,afade=t=out:st={fo}:d={fd},volume=0.5"),
    "hiss": ("anoisesrc=d={d}:c=white:r=48000:a=0.5:seed=4", None,
             "highpass=f=2500,lowpass=f=9000,afade=t=in:d=0.02,afade=t=out:st={fo}:d={fd},volume=0.8"),
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--kind", default="flush", choices=KINDS)
    ap.add_argument("--dur", type=float, default=3.0)
    a = ap.parse_args()
    s1, s2, chain = KINDS[a.kind]
    fd = min(a.dur * 0.55, 2.8)
    fmt = {"d": a.dur, "fo": a.dur - fd, "fd": fd}
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", s1.format(**fmt)]
    if s2:
        cmd += ["-f", "lavfi", "-i", s2.format(**fmt), "-filter_complex", "[0][1]amix=2," + chain.format(**fmt)]
    else:
        cmd += ["-af", chain.format(**fmt)]
    subprocess.run(cmd + [a.out], check=True)
    print(f"{a.kind} {a.dur}s -> {a.out}")


if __name__ == "__main__":
    main()
