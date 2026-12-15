"""Check a rendered film: loudness and true peak, a 1 fps contact sheet, and optional side-by-side
frames against a reference video.

    python -I <skill>/scripts/check_video.py <video.mp4> [--ref ref.mp4 --at 3,14,22 [--ref-at 3,14,22]]

Targets: integrated -14 LUFS (±1), true peak <= -1.5 dBTP. Writes <video>_sheet.jpg and <video>_vs_ref.jpg.
"""
import argparse
import re
import subprocess
from pathlib import Path


def ff(*args):
    return subprocess.run(["ffmpeg", "-hide_banner", *args], capture_output=True, text=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--ref")
    ap.add_argument("--at", default="")
    ap.add_argument("--ref-at", default="")
    a = ap.parse_args()
    v = Path(a.video)

    r = ff("-i", str(v), "-af", "ebur128=peak=true", "-f", "null", "-")
    lufs = re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr)
    peak = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r.stderr)
    if lufs:
        I, P = float(lufs[-1]), float(peak[-1]) if peak else None
        ok = abs(I + 14) <= 1 and (P is None or P <= -1.5)
        print(f"loudness {I} LUFS, true peak {P} dBTP: {'OK' if ok else 'ADJUST (target -14 LUFS, peak <= -1.5)'}")
    else:
        print("no audio stream found")

    sheet = v.with_name(v.stem + "_sheet.jpg")
    ff("-y", "-v", "error", "-i", str(v), "-vf", "fps=1,scale=180:-1,tile=9x5", "-frames:v", "1", str(sheet))
    print(f"contact sheet -> {sheet}")

    if a.ref and a.at:
        ts = [float(x) for x in a.at.split(",")]
        rts = [float(x) for x in a.ref_at.split(",")] if a.ref_at else ts
        tmp, inputs = [], []
        for i, (t, rt) in enumerate(zip(ts, rts)):
            for src, tt, tag in ((a.ref, rt, "r"), (str(v), t, "o")):
                p = v.with_name(f"_cmp_{tag}{i}.png")
                ff("-y", "-v", "error", "-ss", str(tt), "-i", src, "-frames:v", "1", "-vf", "scale=540:960", str(p))
                tmp.append(p)
        n = len(ts)
        for p in tmp:
            inputs += ["-i", str(p)]
        refs = "".join(f"[{2 * i}]" for i in range(n))
        ours = "".join(f"[{2 * i + 1}]" for i in range(n))
        out = v.with_name(v.stem + "_vs_ref.jpg")
        fc = f"{refs}hstack={n}[a];{ours}hstack={n}[b];[a][b]vstack" if n > 1 else "[0][1]vstack"
        ff("-y", "-v", "error", *inputs, "-filter_complex", fc, str(out))
        for p in tmp:
            p.unlink(missing_ok=True)
        print(f"top: reference, bottom: ours -> {out}")


if __name__ == "__main__":
    main()
