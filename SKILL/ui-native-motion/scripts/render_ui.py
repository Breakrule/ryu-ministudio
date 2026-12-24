#!/usr/bin/env python3
r"""
Mini Studio — Deterministic Playwright -> FFmpeg 9.1 Renderer for `ui-native-motion` (`render_ui.py`)

Serves a built `ui-native-motion` directory over localhost, drives headless Chromium
deterministically via `window.seek(t)`, audits safe-zone & caption overlaps, and either:
  - saves 4 distinct 1080x1920 Look Proof PNGs (`--stills-only`), OR
  - streams frames directly into FFmpeg (`-fps_mode cfr`, H.264 yuv420p BT.709 +faststart
    + optional 48 kHz AAC audio mux) with zero temporary frame clutter.

Run with Mini Studio's isolated Playwright runtime:
  $env:PYTHONDONTWRITEBYTECODE="1"
  "d:\animation\Mini Studio\Tools\runtimes\playwright\pw_python.cmd" `
      "SKILL/ui-native-motion/scripts/render_ui.py" `
      --web-dir "Project/1_project/build/ui_web" `
      --stills-only `
      --out "Project/1_project/verify"
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import mimetypes
import re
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
mimetypes.add_type("image/svg+xml", ".svg")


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


def slugify(label: str) -> str:
    clean = re.sub(r"[^a-zA-Z0-9_-]+", "_", str(label or "still")).strip("_").lower()
    return clean or "still"


def main() -> int:
    ap = argparse.ArgumentParser(description="Render ui-native-motion bundle to Look Proof PNGs or 60fps MP4.")
    ap.add_argument("--web-dir", type=Path, required=True, help="Compiled directory containing index.html & vendor/")
    ap.add_argument("--out", type=Path, required=True, help="Output .mp4 path (or directory if --stills-only)")
    ap.add_argument("--audio", type=Path, default=None, help="Optional mastered WAV/MP3/AAC audio to mux")
    ap.add_argument("--fps", type=int, default=0, help="Override FPS (default: window.FPS from storyboard)")
    ap.add_argument("--stills-only", action="store_true", help="Render 4 distinct 1080x1920 Look Proof PNGs")
    ap.add_argument("--stills-times", type=str, default="", help="Optional comma-separated still timestamps (s)")
    ap.add_argument("--fail-on-safezone", action="store_true", help="Exit 1 if any Look Proof violates safe zone")
    args = ap.parse_args()

    web_dir = args.web_dir.resolve()
    if not (web_dir / "index.html").is_file():
        print(f"[render_ui] ERROR: index.html not found in {web_dir}", file=sys.stderr)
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
            page.evaluate("() => document.fonts ? document.fonts.ready : Promise.resolve()")
            page.wait_for_function(
                "() => Boolean(window.READY && typeof window.seek === 'function')",
                timeout=30000,
            )

            meta = page.evaluate(
                """() => {
                    const st = document.getElementById('stage');
                    return {
                        w: st ? st.clientWidth : 1080,
                        h: st ? st.clientHeight : 1920,
                        dur: Number(window.DUR || 12),
                        fps: Number(window.FPS || 60),
                        lookProofs: window.__getLookProofs ? window.__getLookProofs() : [],
                    };
                }"""
            )
            w, h = int(meta["w"]), int(meta["h"])
            dur = float(meta["dur"])
            fps = int(args.fps or meta["fps"] or 60)
            page.set_viewport_size({"width": w, "height": h})

            print(f"[render_ui] Stage {w}x{h} @ {fps}fps | dur={dur:.2f}s | console_errs={len(console_errors)}")
            if console_errors:
                for ce in console_errors:
                    print(f"[render_ui] BROWSER_ERR: {ce}", file=sys.stderr)
                browser.close()
                return 1

            if args.stills_only:
                args.out.mkdir(parents=True, exist_ok=True)
                if args.stills_times.strip():
                    proofs = [
                        {"label": f"still_{i+1}", "t": float(tok.strip())}
                        for i, tok in enumerate(args.stills_times.split(","))
                        if tok.strip()
                    ]
                else:
                    proofs = meta["lookProofs"] or [
                        {"label": "hook_notification", "t": round(dur * 0.15, 2)},
                        {"label": "bento_toggle", "t": round(dur * 0.42, 2)},
                        {"label": "retro95_cascade", "t": round(dur * 0.76, 2)},
                        {"label": "final_cta", "t": round(dur * 0.93, 2)},
                    ]

                total_violations = 0
                total_overlaps = 0
                saved_paths: list[Path] = []
                for idx, item in enumerate(proofs[:4]):
                    t = min(max(0.0, float(item["t"])), max(0.0, dur - 0.02))
                    label = slugify(item.get("label", f"still_{idx + 1}"))
                    page.evaluate("(t) => window.seek(t)", t)
                    # Let layout/backdrop-filter settle cleanly for deterministic capture
                    page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
                    sz_viols = page.evaluate("() => window.__safeZoneAudit ? window.__safeZoneAudit() : []")
                    ov_viols = page.evaluate("() => window.__collisionAudit ? window.__collisionAudit() : []")
                    total_violations += len(sz_viols)
                    total_overlaps += len(ov_viols)

                    out_png = args.out / f"look_proof_{idx + 1}_{label}_{t:.2f}s.png"
                    page.screenshot(path=str(out_png), type="png")
                    saved_paths.append(out_png)
                    print(
                        f"  [{idx + 1}/4] t={t:.2f}s -> {out_png.name} "
                        f"| safeZoneViolations={len(sz_viols)} | captionOverlaps={len(ov_viols)}"
                    )
                    if sz_viols:
                        print(f"       SAFE_ZONE_DETAILS: {json.dumps(sz_viols)}")
                    if ov_viols:
                        print(f"       OVERLAP_DETAILS: {json.dumps(ov_viols)}")

                browser.close()
                if console_errors:
                    for ce in console_errors:
                        print(f"[render_ui] BROWSER_ERR: {ce}", file=sys.stderr)
                    return 1
                if args.fail_on_safezone and (total_violations > 0 or total_overlaps > 0):
                    print("[render_ui] FAIL: Safe-zone or overlap audit failed.", file=sys.stderr)
                    return 1
                print(
                    f"OK: Saved {len(saved_paths)} Look Proof PNGs -> {args.out} "
                    f"(safeZoneViolations={total_violations}, captionOverlaps={total_overlaps})"
                )
                return 0

            # Full MP4 deterministic render via FFmpeg 9.1 (-fps_mode cfr)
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
                "-c:v", "libx264", "-preset", "medium", "-crf", "17",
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
                    jpg_bytes = page.screenshot(type="jpeg", quality=95)
                    proc.stdin.write(jpg_bytes)
                    if (f + 1) % max(1, fps) == 0 or f == total_frames - 1:
                        print(f"[render_ui] frame {f + 1}/{total_frames} (t={t:.2f}s)", flush=True)
                proc.stdin.close()
            except (BrokenPipeError, OSError):
                pass

            rc = proc.wait()
            err_th.join(timeout=5.0)
            browser.close()

            if console_errors:
                for ce in console_errors:
                    print(f"[render_ui] BROWSER_ERR: {ce}", file=sys.stderr)
                return 1
            if rc != 0:
                stderr_text = b"".join(err_chunks).decode("utf-8", errors="replace").strip()
                print(f"[render_ui] FFmpeg failed (rc={rc}): {stderr_text}", file=sys.stderr)
                return rc
            print(f"OK: Rendered {total_frames} frames @ {fps}fps -> {args.out}")
            return 0
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    raise SystemExit(main())
