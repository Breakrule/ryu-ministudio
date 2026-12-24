#!/usr/bin/env python3
"""
Mini Studio — Deterministic Playwright WebGL -> FFmpeg 9.1 Renderer (`render_terrain.py`)

Serves a built `fern-terrain-doc` web directory over localhost (127.0.0.1:0), launches headless
Chromium with ANGLE/SwiftShader WebGL, verifies `window.__layoutAudit()` against the unified
9:16 safe zone (x:60..885, y:250..1500), and either:
  - `--stills-only`: captures 4 distinct 1080x1920 Look Proof PNG stills
  - full render: streams deterministic frames directly into FFmpeg (`-fps_mode cfr`, H.264
    yuv420p BT.709 +faststart + optional 48kHz stereo AAC audio mux)

Run with:
  $env:PYTHONDONTWRITEBYTECODE="1"
  & "Tools/runtimes/playwright/pw_python.cmd" "SKILL/fern-terrain-doc/scripts/render_terrain.py" ^
      --web-dir "Project/1_project/build/terrain_web" ^
      --out "Project/1_project/verify/look_proofs" --stills-only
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
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("font/ttf", ".ttf")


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


def choose_still_times(web_dir: Path, dur: float) -> list[float]:
    sb_path = web_dir / "storyboard.json"
    if sb_path.is_file():
        try:
            sb = json.loads(sb_path.read_text(encoding="utf-8"))
            shots = sb.get("shots") or []
            if len(shots) >= 4:
                times = []
                # Pick visually distinct storytelling moments inside each of the first 4 shots
                offsets = [0.38, 0.52, 0.65, 0.58]
                for idx in range(4):
                    s = shots[idx]
                    a = float(s.get("start", 0.0))
                    b = float(s.get("end", dur))
                    t = a + (b - a) * offsets[idx]
                    times.append(round(min(max(0.0, t), max(0.0, dur - 0.04)), 2))
                return times
        except Exception:
            pass
    return [round(min(max(0.0, dur * f), max(0.0, dur - 0.04)), 2) for f in (0.08, 0.36, 0.70, 0.90)]


def main() -> int:
    ap = argparse.ArgumentParser(description="Render fern-terrain-doc web project to MP4 or Look Proof stills.")
    ap.add_argument("--web-dir", type=Path, required=True, help="Directory containing index.html & vendor/")
    ap.add_argument("--out", type=Path, required=True, help="Output .mp4 path (or directory if --stills-only)")
    ap.add_argument("--audio", type=Path, default=None, help="Optional mastered audio WAV/MP3/AAC to mux")
    ap.add_argument("--fps", type=int, default=0, help="Override FPS (default: read window.FPS, typically 30)")
    ap.add_argument("--stills-only", action="store_true", help="Save 4 distinct 1080x1920 Look Proof PNGs")
    ap.add_argument("--gl", default="auto", choices=["auto", "swiftshader"], help="WebGL backend (default: auto)")
    args = ap.parse_args()

    web_dir = args.web_dir.resolve()
    if not (web_dir / "index.html").is_file():
        raise SystemExit(f"[render_terrain] index.html not found in {web_dir}")

    httpd, port, _ = start_server(web_dir)
    console_errors: list[str] = []
    try:
        with sync_playwright() as p:
            gl_args = (
                ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
                if args.gl == "swiftshader"
                else ["--use-gl=angle", "--enable-unsafe-swiftshader"]
            )
            browser = p.chromium.launch(
                headless=True,
                args=[
                    *gl_args,
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                    "--no-sandbox",
                ],
            )
            page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
            page.on("pageerror", lambda err: console_errors.append(str(err)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="load", timeout=60000)
            page.wait_for_function("() => Boolean(window.READY && typeof window.seek === 'function')", timeout=30000)

            meta = page.evaluate(
                """() => {
                    const st = document.getElementById('stage');
                    return {
                        w: st ? st.clientWidth : 1080,
                        h: st ? st.clientHeight : 1920,
                        dur: Number(window.DUR || 14),
                        fps: Number(window.FPS || 30),
                    };
                }"""
            )
            w, h = int(meta["w"]), int(meta["h"])
            dur = float(meta["dur"])
            fps = int(args.fps or meta["fps"] or 30)
            page.set_viewport_size({"width": w, "height": h})

            if console_errors:
                for ce in console_errors:
                    print(f"[render_terrain] BROWSER_ERR: {ce}", file=sys.stderr)
                browser.close()
                return 1

            still_times = choose_still_times(web_dir, dur)
            layout_issues: list[dict] = []
            for st in still_times:
                page.evaluate("(t) => window.seek(t)", st)
                issues = page.evaluate("() => window.__layoutAudit ? window.__layoutAudit() : []")
                for item in issues:
                    layout_issues.append({"t": st, **item})

            print(
                f"[render_terrain] Stage {w}x{h} @ {fps}fps, dur={dur:.2f}s | "
                f"safe_zone_violations={len(layout_issues)} | errs={len(console_errors)}"
            )
            if layout_issues:
                print(f"[render_terrain] SAFE_ZONE_WARN: {json.dumps(layout_issues[:6])}", file=sys.stderr)

            if args.stills_only:
                args.out.mkdir(parents=True, exist_ok=True)
                saved = []
                for idx, t in enumerate(still_times):
                    page.evaluate("(t) => window.seek(t)", t)
                    out_png = args.out / f"look_proof_{idx + 1}_{t:.2f}s.png"
                    page.screenshot(path=str(out_png), type="png")
                    saved.append(out_png)
                browser.close()
                if console_errors:
                    for ce in console_errors:
                        print(f"[render_terrain] BROWSER_ERR: {ce}", file=sys.stderr)
                    return 1
                print(f"OK: Saved {len(saved)} Look Proof stills -> {args.out}")
                return 0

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
            try:
                for f in range(total_frames):
                    t = f / float(fps)
                    page.evaluate("(t) => window.seek(t)", t)
                    jpg_bytes = page.screenshot(type="jpeg", quality=94)
                    proc.stdin.write(jpg_bytes)
                    if (f + 1) % max(1, fps) == 0 or f == total_frames - 1:
                        print(f"[render_terrain] frame {f + 1}/{total_frames} (t={t:.2f}s)", flush=True)
                proc.stdin.close()
            except (BrokenPipeError, OSError):
                pass

            rc = proc.wait()
            err_th.join(timeout=5)
            err_bytes = b"".join(err_chunks)
            browser.close()

            if rc != 0:
                raise RuntimeError(
                    f"FFmpeg encode failed ({rc}): {err_bytes.decode('utf-8', errors='replace')[-600:]}"
                )
            if console_errors:
                print(f"[render_terrain] BROWSER_ERR ({len(console_errors)}): {console_errors[:3]}", file=sys.stderr)
                return 1

            print(f"OK: Rendered {total_frames} frames ({w}x{h} @ {fps}fps) -> {args.out}")
            return 0
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    sys.exit(main())
