#!/usr/bin/env python3
"""/kurzgesagt: spec.json -> Kurzgesagt-style flat-vector science explainer (1080x1920, variable bar-locked duration, BGM + beat-locked SFX, seamless loop).

    python build.py <spec.json> [--snap 1.5,3.2] [--no-audio]
"""
import json
import math
import shutil
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
KIT = HERE.parents[1] / "kit"
sys.path.insert(0, str(KIT))
sys.path.insert(0, str(HERE))

import anim  # noqa: E402
import audio as kurz_audio  # noqa: E402
import align_vo  # noqa: E402

DEFAULTS = {
    "lines": [
        "Could every planet fit",
        "between Earth and the *Moon*?",
        "At its farthest, *yes.*",
    ],
    "tag": "They all fit",
    "bpm": 120,
    "loop": True,
    "audio": True,
    "fps": 30,
    "bgm_gain": 0.82,
    "duration": None,
    "payoff_at": None,
    "pop_times": None,
    "sfx": None,
    "vo": None,
    "vo_text": None,
    "vo_voice": "id-ID-ArdiNeural",
    "vo_lang": None,
    "vo_model": "small",
    "vo_offset": 0.25,
    "vo_duck": 0.58,
    "vo_gain": 1.0,
}


def compute_duration(spec: dict) -> float:
    """Resolve bar-locked duration (supports 4s, 6s, 8s, 10s, 12s, 16s, 20s, 24s+)."""
    bpm = float(spec.get("bpm", 120.0))
    bar_s = (60.0 / bpm) * 4.0  # 2.0s at 120 BPM
    loop = bool(spec.get("loop", True))

    if spec.get("duration") is not None:
        raw = float(spec["duration"])
    else:
        # Auto-size duration from number of captions (~2.5s per caption, min 8s for loop, min 4s otherwise)
        n_lines = max(1, len(spec.get("lines") or []))
        raw = max(8.0 if loop else 4.0, n_lines * 2.5 + (2.0 if loop else 0.0))

    raw += float(spec.get("hold", 0.0))
    if loop:
        # Snap to exact bar boundary so BGM & sinusoidal motion loop seamlessly
        bars = max(2, int(round(raw / bar_s)))
        return round(bars * bar_s, 3)
    return round(max(2.0, raw), 3)


def check(spec: dict) -> None:
    lines = spec.get("lines")
    if not isinstance(lines, list) or len(lines) < 1:
        sys.exit('spec: "lines" must be a non-empty list of short captions')
    for l in lines:
        plain = str(l).replace("*", "")
        if len(plain) > 42:
            print(f'note: "{plain}" is long ({len(plain)} chars); keep under ~38 chars so it sits on 1 line.')
    if len(str(spec.get("tag", ""))) > 20:
        print("note: tag over ~20 chars makes a wide pill; consider shortening if cramped.")


def prepare_kurzgesagt(template: Path, spec: dict, dur: float, work: Path) -> None:
    """Write index.html + fonts + gsap.min.js + vector_kit.js into work folder."""
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)

    fps = int(spec.get("fps", 30))
    html = template.read_text(encoding="utf-8")
    data = json.dumps(spec, ensure_ascii=False).replace("</", "<\\/")
    rendered_html = (
        html.replace("__SPEC__", data)
        .replace("__DURATION__", f"{dur:.3f}")
        .replace("__FPS__", str(fps))
    )
    (work / "index.html").write_text(rendered_html, encoding="utf-8")

    for f in (KIT / "fonts").glob("*.woff2"):
        anim.link(f, work / "fonts" / f.name)
    anim.link(KIT / "vendor" / "gsap.min.js", work / "vendor" / "gsap.min.js")
    anim.link(HERE / "vector_kit.js", work / "vendor" / "vector_kit.js")


def run_hyperframes(*args) -> subprocess.CompletedProcess:
    """Cross-platform npx invocation (handles npx.cmd on Windows + UTF-8 output)."""
    npx_bin = shutil.which("npx") or "npx"
    return subprocess.run(
        [npx_bin, "--yes", anim.HYPERFRAMES, *map(str, args)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def take_snapshots(work: Path, times: list[float], out_dir: Path) -> None:
    r = run_hyperframes("snapshot", work, "--at", ",".join(f"{t:g}" for t in times))
    shots = sorted((work / "snapshots").glob("frame-*.png"))
    if not shots:
        sys.exit(f"snapshot failed:\n{r.stdout[-3000:]}\n{r.stderr[-3000:]}")
    out_dir.mkdir(parents=True, exist_ok=True)
    for f in shots:
        shutil.copy(f, out_dir / f.name)
    print(f"wrote {len(shots)} snapshots to {out_dir}")


def mux_audio(video_only: Path, wav_path: Path, out_mp4: Path) -> None:
    """Mux HyperFrames silent MP4 + procedural stereo WAV into final H.264 + AAC MP4."""
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-i", str(video_only),
        "-i", str(wav_path),
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True)


def verify_loop_seam(mp4_path: Path, dur: float) -> float:
    """Compare Frame 0 vs final frame (dur - 1/fps) to report seamless loop accuracy."""
    try:
        import numpy as np
        tmp0 = mp4_path.with_suffix(".f0.rgb")
        tmp1 = mp4_path.with_suffix(".f1.rgb")
        for t, dst in [(0.0, tmp0), (max(0.0, dur - 0.04), tmp1)]:
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error",
                    "-ss", f"{t:.3f}", "-i", str(mp4_path),
                    "-vframes", "1", "-vf", "scale=180:320",
                    "-f", "rawvideo", "-pix_fmt", "rgb24", str(dst),
                ],
                check=True,
            )
        a = np.frombuffer(tmp0.read_bytes(), dtype=np.uint8).astype(np.float32)
        b = np.frombuffer(tmp1.read_bytes(), dtype=np.uint8).astype(np.float32)
        tmp0.unlink(missing_ok=True)
        tmp1.unlink(missing_ok=True)
        if len(a) == len(b) and len(a) > 0:
            return float(np.mean(np.abs(a - b)))
    except Exception:
        pass
    return -1.0


def main() -> None:
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        sys.exit(f"usage: {Path(sys.argv[0]).name} <spec.json> [--snap 1.5,3.2] [--no-audio]")

    spec_path = Path(args[0]).resolve()
    snap = None
    if "--snap" in args:
        snap = [float(x) for x in args[args.index("--snap") + 1].split(",")]
    no_audio = "--no-audio" in args

    anim.check_setup(three=False)
    spec = json.loads(spec_path.read_text(encoding="utf-8"))
    for k, v in DEFAULTS.items():
        spec.setdefault(k, v)
    check(spec)

    dur = compute_duration(spec)
    fps = int(spec.get("fps", 30))
    out = Path(spec["out"]) if spec.get("out") else spec_path.with_suffix(".mp4")
    if not out.is_absolute():
        out = spec_path.parent / out
    out.parent.mkdir(parents=True, exist_ok=True)

    # Resolve Voiceover (Uploaded ElevenLabs/human file OR edge-tts) + faster-whisper alignment
    vo_path: Path | None = None
    vo_cfg = spec.get("vo")
    if vo_cfg == "edge-tts" or (not vo_cfg and spec.get("vo_text")):
        vo_text = spec.get("vo_text") or " ".join(str(l).replace("*", "") for l in spec.get("lines", []))
        vo_path = spec_path.parent / f"{out.stem}_vo.mp3"
        print(f"generating edge-tts VO ({spec.get('vo_voice')}) -> {vo_path.name}", flush=True)
        align_vo.generate_edge_tts(vo_text, voice=str(spec.get("vo_voice", "id-ID-ArdiNeural")), out_audio=vo_path)
    elif vo_cfg:
        p = Path(str(vo_cfg))
        vo_path = p if p.is_absolute() else (spec_path.parent / p).resolve()
        if not vo_path.exists():
            sys.exit(f"voiceover file not found: {vo_path}")

    if vo_path is not None:
        print(f"aligning VO with faster-whisper ({spec.get('vo_model', 'small')}) -> {vo_path.name}", flush=True)
        aligned = align_vo.ensure_aligned(
            vo_path,
            model_size=str(spec.get("vo_model", "small")),
            language=spec.get("vo_lang"),
        )
        vo_end = float(aligned.get("duration", 0.0)) + float(spec.get("vo_offset", 0.25)) + 1.0
        if vo_end > dur:
            bar_s = (60.0 / float(spec.get("bpm", 120.0))) * 4.0
            dur = round(math.ceil(vo_end / bar_s) * bar_s, 3) if spec.get("loop", True) else round(vo_end, 3)
            print(f"adjusted duration to {dur:.1f}s to fit VO ({aligned['duration']}s)", flush=True)

    template = HERE / "template.html"
    if spec.get("template"):
        template = (spec_path.parent / spec["template"]).resolve()

    work = spec_path.parent / ".work" / out.stem
    prepare_kurzgesagt(template, spec, dur, work)

    if snap:
        take_snapshots(work, snap, out.with_suffix(".snaps"))
        return

    use_audio = bool(spec.get("audio", True)) and not no_audio
    video_target = work / f"{out.stem}_silent.mp4" if use_audio else out
    if video_target.exists():
        video_target.unlink()

    print(f"rendering {out.name} ({dur:.1f}s @ {fps}fps, loop={spec['loop']}, audio={use_audio}) ...", flush=True)
    r = run_hyperframes("render", work, "-o", video_target, "--fps", fps, "-q", "high")
    if not video_target.exists():
        sys.exit(f"render failed:\n{r.stdout[-3000:]}\n{r.stderr[-3000:]}")
    for line in r.stdout.splitlines():
        if "rendered in" in line:
            print(line.strip())

    if use_audio:
        wav_path = work / f"{out.stem}_audio.wav"
        print(f"synthesizing Kurzgesagt BGM + beat-locked SFX ({spec['bpm']} BPM) -> {wav_path.name}", flush=True)
        kurz_audio.render_audio(spec, dur, str(wav_path), vo_path=str(vo_path) if vo_path else None)
        mux_audio(video_target, wav_path, out)

    sh = out.with_suffix(".sheet.jpg")
    anim.sheet(out, sh)

    if spec.get("loop", True):
        seam_diff = verify_loop_seam(out, dur)
        if seam_diff >= 0.0:
            print(f"loop seam check (frame 0 vs end mean_abs_diff): {seam_diff:.2f}")

    print(f"done: {out}\nsheet: {sh}")


if __name__ == "__main__":
    main()
