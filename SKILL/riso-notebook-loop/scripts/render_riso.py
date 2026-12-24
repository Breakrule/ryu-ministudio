#!/usr/bin/env python3
"""
Mini Studio — Risograph Notebook Loop Deterministic Renderer (`render_riso.py`)

Serves a compiled `--web-dir` over 127.0.0.1:0, drives Chromium headless via
Playwright (`window.READY`, `window.DUR`, `window.FPS`, `window.seek(t)`), and
either:
  - `--stills-only`: saves 4 distinct 1080x1920 PNG Look Proof stills across
    the episode beats (verifying dimensions, non-blank variance, 0 JS errors)
  - Full MP4 render: pipes deterministic frames directly into FFmpeg 9.1
    (`-fps_mode cfr`, `libx264`, `yuv420p`, optional `--audio` mux).

Usage:
  # 4 Look Proof stills:
  pw_python.cmd SKILL/riso-notebook-loop/scripts/render_riso.py ^
      --web-dir Project/12_project/src/episode ^
      --out Project/12_project/verify/proofs ^
      --stills-only

  # Full 24fps MP4 with mixed audio:
  pw_python.cmd SKILL/riso-notebook-loop/scripts/render_riso.py ^
      --web-dir Project/12_project/src/episode ^
      --audio Project/12_project/assets/mix.wav ^
      --fps 24 ^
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
        return [(f"proof_{i+1:02d}_t{t:.2f}s".replace(".", "p"), max(0.0, min(dur - 0.01, t))) for i, t in enumerate(vals)]

    sb_path = web_dir / "storyboard.json"
    if sb_path.is_file():
        try:
            sb = json.loads(sb_path.read_text(encoding="utf-8-sig"))
            beats = sb.get("beats") or []
            if len(beats) >= 4:
                # Pick 4 evenly distributed beats at ~62% inside each beat (after draw-in & highlight)
                idxs = [0, 1, 2, len(beats) - 1]
                pts: list[tuple[str, float]] = []
                for rank, bi in enumerate(idxs, start=1):
                    b = beats[bi]
                    s = float(b.get("start", 0.0))
                    e = float(b.get("end", dur))
                    # For prediction beat, sample right after option reveal if present
                    if b.get("layout") == "prediction" and b.get("revealAt") is not None:
                        t = min(e - 0.15, s + float(b["revealAt"]) + 0.35)
                    else:
                        t = s + (e - s) * 0.62
                    bid = str(b.get("id", f"beat{rank}")).replace(" ", "_")
                    pts.append((f"proof_{rank:02d}_{bid}", max(0.0, min(dur - 0.02, t))))
                return pts
        except Exception:
            pass

    fracs = [0.14, 0.42, 0.68, 0.90]
    return [(f"proof_{i+1:02d}", round(dur * f, 3)) for i, f in enumerate(fracs)]


def _analyze_png(png_bytes: bytes) -> tuple[int, int, float, float]:
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    arr = np.asarray(img, dtype=np.float32)
    luma = 0.2126 * arr[:, :, 0] + 0.7152 * arr[:, :, 1] + 0.0722 * arr[:, :, 2]
    return img.width, img.height, float(luma.mean()), float(luma.std())


def render_riso(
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
            fps = int(fps_override or page.evaluate("() => window.FPS") or 24)

            if stills_only:
                stills_dir = out_path.parent if out_path.suffix.lower() in (".mp4", ".png") else out_path
                stills_dir.mkdir(parents=True, exist_ok=True)
                points = _pick_still_points(web_dir, dur, custom_times)
                print(f"Rendering {len(points)} Look Proof stills (1080x1920) -> {stills_dir}")
                for stem, ts in points:
                    page.evaluate("(t) => window.seek(t)", ts)
                    png_bytes = page.screenshot(type="png", full_page=False)
                    w, h, mean_l, std_l = _analyze_png(png_bytes)
                    dest = stills_dir / f"{stem}.png"
                    dest.write_bytes(png_bytes)
                    print(f"  OK  {dest.name:28s}  t={ts:5.2f}s  {w}x{h}  luma={mean_l:5.1f}  std={std_l:5.1f}")
                    if w != 1080 or h != 1920 or std_l < 6.0:
                        raise RuntimeError(f"Still failed sanity check ({dest.name}): {w}x{h}, std={std_l:.2f}")
            else:
                ffmpeg = shutil.which("ffmpeg")
                if not ffmpeg:
                    raise RuntimeError("ffmpeg not found on PATH")

                out_path.parent.mkdir(parents=True, exist_ok=True)
                log_path = out_path.with_suffix(out_path.suffix + ".ffmpeg.log")
                total_frames = max(1, int(round(dur * fps)))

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
                        raise FileNotFoundError(f"Audio file not found: {audio_path}")
                    cmd += ["-i", str(audio_path)]

                cmd += [
                    "-c:v", "libx264",
                    "-pix_fmt", "yuv420p",
                    "-crf", "17",
                    "-preset", "medium",
                    "-fps_mode", "cfr",
                    "-movflags", "+faststart",
                ]
                if audio_path is not None:
                    cmd += ["-c:a", "aac", "-b:a", "192k", "-shortest"]
                cmd += [str(out_path)]

                print(f"Rendering {total_frames} frames @ {fps}fps ({dur:.2f}s) -> {out_path}")
                t0 = time.perf_counter()
                with open(log_path, "wb") as log_f:
                    proc = subprocess.Popen(
                        cmd,
                        stdin=subprocess.PIPE,
                        stdout=subprocess.DEVNULL,
                        stderr=log_f,
                    )
                    assert proc.stdin is not None
                    try:
                        for i in range(total_frames):
                            ts = i / fps
                            page.evaluate("(t) => window.seek(t)", ts)
                            frame_png = page.screenshot(type="png", full_page=False)
                            proc.stdin.write(frame_png)
                            if (i + 1) % max(1, fps * 2) == 0 or (i + 1) == total_frames:
                                elapsed = time.perf_counter() - t0
                                print(f"  frame {i+1:4d}/{total_frames}  ({100.0*(i+1)/total_frames:5.1f}%)  {elapsed:5.1f}s")
                    finally:
                        proc.stdin.close()
                    ret = proc.wait()
                if ret != 0:
                    tail = log_path.read_text(encoding="utf-8", errors="replace")[-1200:]
                    raise RuntimeError(f"FFmpeg exited with code {ret}. Log tail:\n{tail}")
                print(f"OK  Encoded {out_path} ({out_path.stat().st_size / 1024:.1f} KB)")

            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()

    all_errs = console_errors + page_errors + http_errors
    if all_errs:
        print("ERROR: Browser/runtime errors detected during render:", file=sys.stderr)
        for e in all_errs:
            print("  ", e, file=sys.stderr)
        return 1

    print("PASS: 0 console errors, 0 page errors, 0 HTTP 4xx/5xx errors.")
    return 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Deterministic Playwright -> FFmpeg 9.1 Risograph renderer.")
    parser.add_argument("--web-dir", type=Path, required=True, help="Compiled web bundle directory from build_riso.py")
    parser.add_argument("--out", type=Path, required=True, help="Output MP4 path (or directory when --stills-only)")
    parser.add_argument("--audio", type=Path, default=None, help="Optional mixed audio WAV/MP3 path for MP4 mux")
    parser.add_argument("--fps", type=int, default=None, help="Frame rate override (default from storyboard, 24)")
    parser.add_argument("--stills-only", action="store_true", help="Render 4 distinct 1080x1920 PNG Look Proof stills")
    parser.add_argument("--times", type=str, default=None, help="Optional comma-separated timestamps for --stills-only")
    parser.add_argument("--safe-guide", action="store_true", help="Draw red dashed safe-zone overlay (debug only)")
    args = parser.parse_args()

    code = render_riso(
        web_dir=args.web_dir,
        out_path=args.out,
        audio_path=args.audio,
        fps_override=args.fps,
        stills_only=args.stills_only,
        custom_times=args.times,
        safe_guide=args.safe_guide,
    )
    sys.exit(code)


if __name__ == "__main__":
    main()
