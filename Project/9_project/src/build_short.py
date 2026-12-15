"""Build a 49s 9:16 YouTube Short from night_train_00-60.mp4 with -14 LUFS audio."""

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(r"d:\animation\Mini Studio")
SOURCE = ROOT / "night_train_00-60.mp4"
PROJ = ROOT / "Project" / "9_project"
BUILD = PROJ / "build"
OUTPUT = PROJ / "night_train_short.mp4"

SEGMENTS = [
    ("city", 20),
    ("forest", 1500),
    ("bridge", 2100),
    ("snow", 2700),
    ("dawn", 3300),
    ("sunrise", 3540),
]
SEG_DUR = 9.0
XFADE = 1.0
TOTAL_DUR = len(SEGMENTS) * SEG_DUR - (len(SEGMENTS) - 1) * XFADE  # 49.0s


def run(cmd: list[str], capture: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
        stderr=subprocess.PIPE if capture else None,
    )


def main() -> None:
    BUILD.mkdir(parents=True, exist_ok=True)
    raw_mp4 = BUILD / "assembled_raw.mp4"

    # Build ffmpeg command with fast input seeking per segment
    cmd = ["ffmpeg", "-y", "-v", "warning"]
    for _, start in SEGMENTS:
        cmd += ["-ss", str(start), "-t", str(SEG_DUR), "-i", str(SOURCE)]

    vf_parts = []
    af_parts = []
    for i in range(len(SEGMENTS)):
        vf_parts.append(
            f"[{i}:v]crop=608:1080:700:0,scale=1080:1920:flags=lanczos,"
            f"fps=24,format=yuv420p,setpts=PTS-STARTPTS[v{i}]"
        )
        af_parts.append(f"[{i}:a]asetpts=PTS-STARTPTS[a{i}]")

    # Chain xfade (video) and acrossfade (audio)
    prev_v = "v0"
    prev_a = "a0"
    for i in range(1, len(SEGMENTS)):
        offset = i * (SEG_DUR - XFADE)
        next_v = f"xv{i}" if i < len(SEGMENTS) - 1 else "vout"
        next_a = f"xa{i}" if i < len(SEGMENTS) - 1 else "amix"
        vf_parts.append(
            f"[{prev_v}][v{i}]xfade=transition=fade:duration={XFADE}:offset={offset}[{next_v}]"
        )
        af_parts.append(f"[{prev_a}][a{i}]acrossfade=d={XFADE}:c1=tri:c2=tri[{next_a}]")
        prev_v = next_v
        prev_a = next_a

    # Smooth audio fade-in (0.5s) and fade-out (1.5s)
    af_parts.append(
        f"[amix]afade=t=in:st=0:d=0.5,afade=t=out:st={TOTAL_DUR - 1.5}:d=1.5[aout]"
    )

    filter_complex = ";".join(vf_parts + af_parts)
    cmd += [
        "-filter_complex",
        filter_complex,
        "-map",
        "[vout]",
        "-map",
        "[aout]",
        "-c:v",
        "libx264",
        "-crf",
        "18",
        "-preset",
        "medium",
        "-pix_fmt",
        "yuv420p",
        "-c:a",
        "pcm_s16le",
        "-ar",
        "48000",
        str(raw_mp4),
    ]
    print("Step 1/3: Assembling 6-scene crossfade Short...")
    run(cmd)

    # Pass 1 loudnorm analysis
    print("Step 2/3: Measuring loudness (Pass 1)...")
    res = run(
        [
            "ffmpeg",
            "-v",
            "info",
            "-i",
            str(raw_mp4),
            "-af",
            "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", res.stderr, re.DOTALL)
    if not m:
        print("Failed to parse loudnorm JSON", file=sys.stderr)
        sys.exit(1)
    stats = json.loads(m.group(0))
    print(
        f"  Measured: I={stats['input_i']} LUFS, TP={stats['input_tp']} dBTP, LRA={stats['input_lra']} LU"
    )

    # Pass 2 loudnorm + final mux (stream-copy video, encode AAC 192k audio)
    ln_filter = (
        f"loudnorm=I=-14:TP=-1.5:LRA=11:linear=true"
        f":measured_I={stats['input_i']}"
        f":measured_TP={stats['input_tp']}"
        f":measured_LRA={stats['input_lra']}"
        f":measured_thresh={stats['input_thresh']}"
        f":offset={stats['target_offset']}"
    )
    print("Step 3/3: Applying 2-pass -14 LUFS normalization and writing final MP4...")
    run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "warning",
            "-i",
            str(raw_mp4),
            "-c:v",
            "copy",
            "-af",
            ln_filter,
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            "48000",
            "-movflags",
            "+faststart",
            str(OUTPUT),
        ]
    )
    print(f"Done: {OUTPUT}")


if __name__ == "__main__":
    main()
