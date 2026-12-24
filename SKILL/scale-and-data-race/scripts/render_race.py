#!/usr/bin/env python3
"""
Mini Studio — Deterministic Playwright -> FFmpeg 9.1 Renderer for `scale-and-data-race` (`render_race.py`)

Serves a compiled `--web-dir` over 127.0.0.1:0 with strict MIME types, drives deterministic
`window.seek(t)` frames inside headless Chromium (WebGL ANGLE + SwiftShader safe), audits
`window.__collisionAudit()`, and either:
  - `--stills-only`: Saves 4 distinct 1080x1920 Look Proof PNGs into `--out` directory
  - Full render: Streams lossless/high-craft JPEG frames directly into FFmpeg 9.1 (`-fps_mode cfr`,
    H.264 yuv420p BT.709 `+faststart` + optional 48 kHz AAC audio mux) with zero temp frame bloat.

Usage:
  $env:PYTHONDONTWRITEBYTECODE="1"
  "Tools/runtimes/playwright/pw_python.cmd" "SKILL/scale-and-data-race/scripts/render_race.py" `
    --web-dir "Project/1_project/build/race_web" `
    --stills-only --out "Project/1_project/verify/look_proof"
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import mimetypes
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/ttf", ".ttf")
mimetypes.add_type("text/css", ".css")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(web_dir: Path) -> tuple[socketserver.TCPServer, int, threading.Thread]:
    handler = functools.partial(QuietHandler, directory=str(web_dir))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    th = threading.Thread(target=httpd.serve_forever, daemon=True)
    th.start()
    return httpd, port, th


def main() -> int:
    ap = argparse.ArgumentParser(description="Render scale-and-data-race web project to 1080x1920 stills or MP4.")
    ap.add_argument("--web-dir", type=Path, required=True, help="Compiled web directory containing index.html & vendor/")
    ap.add_argument("--out", type=Path, required=True, help="Output .mp4 path (or folder when --stills-only)")
    ap.add_argument("--audio", type=Path, default=None, help="Optional mastered audio WAV to mux")
    ap.add_argument("--fps", type=int, default=0, help="Override FPS (default: read window.FPS, typically 60)")
    ap.add_argument("--stills-only", action="store_true", help="Render 4 distinct 1080x1920 Look Proof PNGs")
    ap.add_argument("--fail-on-collision", action="store_true", help="Exit 1 if safe-zone or HUD collision occurs")
    args = ap.parse_args()

    web_dir = args.web_dir.resolve()
    if not (web_dir / "index.html").is_file():
        print(f"ERROR: index.html not found in {web_dir}", file=sys.stderr)
        return 1

    httpd, port, _ = start_server(web_dir)
    console_errors: list[str] = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--use-gl=angle",
                    "--enable-unsafe-swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                ],
            )
            page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
            page.on("pageerror", lambda err: console_errors.append(str(err)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="load", timeout=60000)
            page.wait_for_function("() => Boolean(window.READY && typeof window.seek === 'function')", timeout=45000)

            meta = page.evaluate(
                """() => {
                    const st = document.getElementById('stage');
                    return {
                        w: st ? st.clientWidth : 1080,
                        h: st ? st.clientHeight : 1920,
                        dur: Number(window.DUR || 14.0),
                        fps: Number(window.FPS || 60),
                    };
                }"""
            )
            w, h = int(meta["w"]), int(meta["h"])
            dur = float(meta["dur"])
            fps = int(args.fps or meta["fps"] or 60)
            page.set_viewport_size({"width": w, "height": h})

            if console_errors:
                for ce in console_errors:
                    print(f"[render_race] BROWSER_ERR: {ce}", file=sys.stderr)
                browser.close()
                return 1

            if args.stills_only:
                args.out.mkdir(parents=True, exist_ok=True)
                sample_fracs = [0.05, 0.36, 0.68, 0.93]
                all_collisions: list[dict] = []
                for idx, frac in enumerate(sample_fracs):
                    t = min(max(0.0, dur * frac), max(0.0, dur - 0.04))
                    page.evaluate("(t) => window.seek(t)", t)
                    cols = page.evaluate("() => window.__collisionAudit ? window.__collisionAudit() : []")
                    if cols:
                        all_collisions.extend([{**c, "t": round(t, 2)} for c in cols])
                    out_png = args.out / f"look_proof_{idx + 1}_{t:.2f}s.png"
                    page.screenshot(path=str(out_png), type="png")
                    print(f"[render_race] Saved {out_png.name} (t={t:.2f}s, collisions={len(cols)})")

                browser.close()
                if console_errors:
                    for ce in console_errors:
                        print(f"[render_race] BROWSER_ERR: {ce}", file=sys.stderr)
                    return 1
                if all_collisions:
                    print(f"[render_race] Collision audit findings: {json.dumps(all_collisions[:6])}")
                    if args.fail_on_collision:
                        return 1
                print(f"OK: Saved 4 Look Proof PNGs ({w}x{h}) -> {args.out} | errs=0")
                return 0

            # Full MP4 render via FFmpeg 9.1 (-fps_mode cfr)
            args.out.parent.mkdir(parents=True, exist_ok=True)
            total_frames = max(1, int(round(dur * fps)))

            ff_cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-f", "image2pipe", "-vcodec", "mjpeg", "-r", str(fps), "-i", "pipe:0",
            ]
            if args.audio and args.audio.is_file():
                ff_cmd.extend(["-i", str(args.audio)])
            else:
                ff_cmd.extend(["-f", "lavfi", "-t", f"{dur:.3f}", "-i", "anullsrc=r=48000:cl=stereo"])

            ff_cmd.extend([
                "-vf", "format=yuv420p",
                "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                "-pix_fmt", "yuv420p", "-color_range", "tv",
                "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                "-r", str(fps), "-fps_mode", "cfr",
                "-af", "apad",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-t", f"{dur:.3f}", "-movflags", "+faststart",
                str(args.out),
            ])

            err_chunks: list[bytes] = []
            proc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            assert proc.stdin is not None and proc.stderr is not None

            def _drain_stderr() -> None:
                while True:
                    chunk = proc.stderr.read(4096)
                    if not chunk:
                        break
                    err_chunks.append(chunk)

            err_th = threading.Thread(target=_drain_stderr, daemon=True)
            err_th.start()

            collision_count = 0
            try:
                for f in range(total_frames):
                    t = f / float(fps)
                    page.evaluate("(t) => window.seek(t)", t)
                    if f % max(1, fps) == 0:
                        cols = page.evaluate("() => window.__collisionAudit ? window.__collisionAudit() : []")
                        collision_count += len(cols)
                    jpg = page.screenshot(type="jpeg", quality=95)
                    proc.stdin.write(jpg)
                    if (f + 1) % max(1, fps) == 0 or f == total_frames - 1:
                        print(f"[render_race] frame {f + 1}/{total_frames} (t={t:.2f}s)", flush=True)
                proc.stdin.close()
            except (BrokenPipeError, OSError):
                pass

            rc = proc.wait()
            err_th.join(timeout=5)
            err_text = b"".join(err_chunks).decode("utf-8", errors="replace")
            browser.close()

            if rc != 0:
                print(f"[render_race] FFmpeg failed (rc={rc}): {err_text[-600:]}", file=sys.stderr)
                return 1
            if console_errors:
                print(f"[render_race] Browser errors ({len(console_errors)}): {console_errors[:3]}", file=sys.stderr)
                return 1
            if collision_count > 0 and args.fail_on_collision:
                print(f"[render_race] Failed collision audit: {collision_count} issues", file=sys.stderr)
                return 1

            print(f"OK: Rendered {total_frames} frames ({w}x{h} @ {fps}fps) -> {args.out}")
            return 0
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
