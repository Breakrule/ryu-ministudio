#!/usr/bin/env python3
"""
Mini Studio — Blob Comedy Skit Deterministic Renderer (`render_blob.py`)

Serves a compiled `--web-dir` on 127.0.0.1:0, drives Chromium headless via
Playwright (`window.READY`, `window.DUR`, `window.FPS`, `window.seek(t)`), and:
  - `--stills-only`: captures 4 distinct 1080x1920 Look Proof PNG stills covering
    setup, escalation, freeze-frame zoom punchline, and payoff (verifying exact
    resolution, non-blank variance, and 0 console/page/HTTP errors).
  - Full MP4 render: pipes deterministic frames cleanly into FFmpeg 9.1
    (`-fps_mode cfr`, `libx264`, `yuv420p`, optional `--audio` mux).

Usage:
  # 4 Look Proof Stills:
  pw_python.cmd SKILL/blob-comedy-skit/scripts/render_blob.py ^
      --web-dir Project/12_project/src/episode ^
      --out Project/12_project/verify/proofs ^
      --stills-only

  # Full 30fps MP4 with audio:
  pw_python.cmd SKILL/blob-comedy-skit/scripts/render_blob.py ^
      --web-dir Project/12_project/src/episode ^
      --audio Project/12_project/assets/mix.wav ^
      --fps 30 ^
      --out Project/12_project/final.mp4
"""
from __future__ import annotations

import argparse
import functools
import http.server
import io
import json
import mimetypes
import shutil
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

CHROMIUM_ARGS = [
    "--use-gl=angle",
    "--enable-unsafe-swiftshader",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--no-sandbox",
]

EXTRA_MIME_TYPES = {
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".otf": "font/otf",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".wav": "audio/wav",
    ".mp3": "audio/mpeg",
}


class QuietStaticHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **EXTRA_MIME_TYPES}

    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def _start_server(web_dir: Path) -> tuple[ReusableTCPServer, int, threading.Thread]:
    for ext, mime in EXTRA_MIME_TYPES.items():
        mimetypes.add_type(mime, ext)
    handler = functools.partial(QuietStaticHandler, directory=str(web_dir))
    httpd = ReusableTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port, thread


def _pick_still_points(web_dir: Path, dur: float, custom_times: str | None) -> list[tuple[str, float]]:
    if custom_times:
        vals = [float(x.strip()) for x in custom_times.split(",") if x.strip()]
        return [
            (f"proof_{i+1:02d}_t{t:.2f}s".replace(".", "p"), max(0.0, min(dur - 0.01, t)))
            for i, t in enumerate(vals)
        ]

    sb_path = web_dir / "storyboard.json"
    if sb_path.is_file():
        try:
            sb = json.loads(sb_path.read_text(encoding="utf-8-sig"))
            beats = sb.get("beats") or []
            if len(beats) >= 4:
                # Select 4 distinct narrative beats: Setup (first), Escalation (second),
                # Freeze-frame/zoom Punchline (prioritizing freezeFrame/impactLines), Payoff (last)
                punch_idx = None
                for idx in range(2, len(beats) - 1):
                    if beats[idx].get("freezeFrame") or beats[idx].get("impactLines"):
                        punch_idx = idx
                        break
                if punch_idx is None:
                    punch_idx = len(beats) - 2
                idxs = [0, 1, punch_idx, len(beats) - 1]
                # Ensure uniqueness if tiny beat count
                dedup: list[int] = []
                for idx in idxs:
                    if idx not in dedup:
                        dedup.append(idx)
                pts: list[tuple[str, float]] = []
                for rank, bi in enumerate(dedup, start=1):
                    b = beats[bi]
                    s = float(b.get("start", 0.0))
                    e = float(b.get("end", dur))
                    # Sample cleanly after blend & bubble pop-in have fully settled (~55% into beat)
                    t = s + max(0.42, (e - s) * 0.55)
                    t = min(e - 0.12, t) if (e - s) > 0.35 else (s + e) * 0.5
                    bid = str(b.get("id", f"beat{rank}")).replace(" ", "_")
                    pts.append((f"proof_{rank:02d}_{bid}", max(0.0, min(dur - 0.02, t))))
                return pts
        except Exception:
            pass

    fracs = [0.14, 0.45, 0.76, 0.94]
    return [(f"proof_{i+1:02d}", round(dur * f, 3)) for i, f in enumerate(fracs)]


def _analyze_png(png_bytes: bytes) -> tuple[int, int, float, float]:
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    arr = np.asarray(img, dtype=np.float32)
    luma = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]
    return img.width, img.height, float(luma.mean()), float(luma.std())


def render_blob(
    web_dir: Path,
    out_path: Path,
    audio_path: Path | None = None,
    fps_override: int | None = None,
    stills_only: bool = False,
    custom_times: str | None = None,
    safe_guide: bool = False,
) -> int:
    if not web_dir.is_dir():
        raise FileNotFoundError(f"--web-dir does not exist: {web_dir}")
    if not (web_dir / "index.html").is_file():
        raise FileNotFoundError(f"Missing index.html inside: {web_dir}")

    httpd, port, _ = _start_server(web_dir)
    console_errors: list[str] = []
    page_errors: list[str] = []
    http_errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=CHROMIUM_ARGS)
            context = browser.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
            page = context.new_page()

            page.on(
                "console",
                lambda msg: console_errors.append(f"[{msg.type}] {msg.text}") if msg.type == "error" else None,
            )
            page.on("pageerror", lambda exc: page_errors.append(str(exc)))
            page.on(
                "response",
                lambda resp: http_errors.append(f"{resp.status} {resp.url}") if resp.status >= 400 else None,
            )

            qs = "?safe=1" if safe_guide else ""
            url = f"http://127.0.0.1:{port}/index.html{qs}"
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_function("() => window.READY === true", timeout=20000)

            dur = float(page.evaluate("() => window.DUR"))
            fps = int(fps_override or page.evaluate("() => window.FPS") or 30)

            if stills_only:
                stills_dir = out_path.parent if out_path.suffix.lower() in (".mp4", ".png") else out_path
                stills_dir.mkdir(parents=True, exist_ok=True)
                points = _pick_still_points(web_dir, dur, custom_times)
                print(f"Rendering {len(points)} Look Proof stills (1080x1920) -> {stills_dir}")
                for stem, ts in points:
                    page.evaluate("(t) => window.seek(t)", ts)
                    png_bytes = page.screenshot(type="png")
                    w, h, mean_luma, std_luma = _analyze_png(png_bytes)
                    if w != 1080 or h != 1920:
                        raise RuntimeError(f"Unexpected still dimensions {w}x{h} (expected 1080x1920)")
                    if std_luma < 4.0:
                        raise RuntimeError(f"Still {stem} at t={ts:.2f}s looks blank/flat (luma std={std_luma:.2f})")
                    dest = stills_dir / f"{stem}.png"
                    dest.write_bytes(png_bytes)
                    print(f"  [OK] {dest.name} (t={ts:.2f}s, {w}x{h}, luma={mean_luma:.1f}±{std_luma:.1f})")
            else:
                ffmpeg = shutil.which("ffmpeg")
                if not ffmpeg:
                    raise RuntimeError("ffmpeg not found on PATH.")
                out_path.parent.mkdir(parents=True, exist_ok=True)
                total_frames = max(1, int(round(dur * fps)))
                stderr_log = out_path.parent / f"{out_path.stem}.ffmpeg.log"

                cmd = [
                    ffmpeg,
                    "-y",
                    "-f", "image2pipe",
                    "-vcodec", "png",
                    "-framerate", str(fps),
                    "-i", "-",
                ]
                if audio_path is not None:
                    if not audio_path.is_file():
                        raise FileNotFoundError(f"--audio not found: {audio_path}")
                    cmd += ["-i", str(audio_path)]

                cmd += [
                    "-c:v", "libx264",
                    "-pix_fmt", "yuv420p",
                    "-crf", "18",
                    "-preset", "medium",
                    "-fps_mode", "cfr",
                    "-r", str(fps),
                ]
                if audio_path is not None:
                    cmd += ["-c:a", "aac", "-b:a", "192k", "-shortest"]
                else:
                    cmd += ["-an"]

                cmd += ["-movflags", "+faststart", str(out_path)]

                print(f"Rendering {total_frames} frames ({dur:.2f}s @ {fps}fps) -> {out_path}")
                t0 = time.perf_counter()
                with open(stderr_log, "wb") as log_f:
                    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=log_f)
                    assert proc.stdin is not None
                    for fi in range(total_frames):
                        ts = fi / float(fps)
                        page.evaluate("(t) => window.seek(t)", ts)
                        png_bytes = page.screenshot(type="png")
                        proc.stdin.write(png_bytes)
                        if (fi + 1) % max(1, fps * 2) == 0 or fi == total_frames - 1:
                            print(f"  frame {fi + 1}/{total_frames} (t={ts:.2f}s)")
                    proc.stdin.close()
                    rc = proc.wait()
                if rc != 0:
                    tail = stderr_log.read_text(encoding="utf-8", errors="replace")[-1200:]
                    raise RuntimeError(f"FFmpeg exited with code {rc}:\n{tail}")
                stderr_log.unlink(missing_ok=True)
                elapsed = time.perf_counter() - t0
                print(f"[OK] Encoded {out_path} ({out_path.stat().st_size:,} bytes) in {elapsed:.1f}s")

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    if console_errors or page_errors or http_errors:
        print("ERRORS detected during headless capture:", file=sys.stderr)
        for e in console_errors + page_errors + http_errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("Verification: 0 console errors, 0 page errors, 0 HTTP errors.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Deterministic 1080x1920 Playwright + FFmpeg renderer for Blob Comedy Skit.")
    parser.add_argument("--web-dir", type=Path, required=True, help="Compiled offline web bundle directory.")
    parser.add_argument("--out", type=Path, required=True, help="Output MP4 path (or directory when --stills-only).")
    parser.add_argument("--audio", type=Path, default=None, help="Optional WAV/MP3 audio track to mux.")
    parser.add_argument("--fps", type=int, default=None, help="Override FPS (defaults to storyboard FPS, 30).")
    parser.add_argument("--stills-only", action="store_true", help="Render 4 distinct 1080x1920 Look Proof PNGs.")
    parser.add_argument("--times", type=str, default=None, help="Optional comma-separated still timestamps (seconds).")
    parser.add_argument("--safe-guide", action="store_true", help="Draw green 9:16 safe-zone debug wireframe.")
    args = parser.parse_args()

    try:
        return render_blob(
            web_dir=args.web_dir,
            out_path=args.out,
            audio_path=args.audio,
            fps_override=args.fps,
            stills_only=args.stills_only,
            custom_times=args.times,
            safe_guide=args.safe_guide,
        )
    except Exception as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
