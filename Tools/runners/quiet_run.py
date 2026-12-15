"""
Mini Studio — Quiet Command Runner (Token-Saving Log Filter)
Runs noisy commands (npm install, remotion render, hyperframes, ffmpeg, pip, build scripts),
resolves Windows .cmd/.bat/.exe shims safely via shutil.which(), enforces PYTHONDONTWRITEBYTECODE=1
to keep SKILL/ read-only, saves full unfiltered output to a log file, strips carriage-return
progress spam, and prints only status + duration + last N meaningful lines to stdout.

Usage:
    python "Tools/runners/quiet_run.py" --log "Project/1_project/build/render.log" -- npm install
    python "Tools/runners/quiet_run.py" --tail 10 -- npx hyperframes render
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path


def clean_lines(raw: str) -> list[str]:
    cleaned = []
    for line in raw.splitlines():
        if "\r" in line:
            line = line.split("\r")[-1]
        stripped = line.rstrip()
        if stripped:
            cleaned.append(stripped)
    return cleaned


def resolve_command(cmd: list[str]) -> list[str]:
    """Resolve executable shims (npm.cmd, npx.cmd, hyperframes.cmd, manim.cmd) on Windows."""
    if not cmd:
        return cmd
    resolved = list(cmd)
    exe = resolved[0]
    found = shutil.which(exe)
    if found:
        resolved[0] = found
    return resolved


def main() -> None:
    ap = argparse.ArgumentParser(description="Run a noisy command quietly and save full log to disk.")
    ap.add_argument("--log", type=Path, default=Path("build/last_cmd.log"), help="Path to write full output log")
    ap.add_argument("--tail", type=int, default=12, help="Lines to print on success (default: 12)")
    ap.add_argument("--fail-tail", type=int, default=40, help="Lines to print on failure (default: 40)")
    ap.add_argument("--cwd", type=Path, default=None, help="Optional working directory")
    ap.add_argument("cmd", nargs=argparse.REMAINDER, help="Command to execute (prefix with --)")
    args = ap.parse_args()

    cmd = list(args.cmd)
    if cmd and cmd[0] == "--":
        cmd = cmd[1:]
    if not cmd:
        ap.error("No command provided. Example: python Tools/runners/quiet_run.py -- npm install")

    cmd = resolve_command(cmd)
    args.log.parent.mkdir(parents=True, exist_ok=True)
    env = os.environ.copy()
    env["PYTHONDONTWRITEBYTECODE"] = "1"

    t0 = time.monotonic()
    try:
        proc = subprocess.run(
            cmd,
            cwd=str(args.cwd) if args.cwd else None,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
    except FileNotFoundError as exc:
        elapsed = time.monotonic() - t0
        msg = f"[quiet_run] FAILED (not found) | {elapsed:.1f}s | cmd={cmd[0]} | {exc}"
        args.log.write_text(msg + "\n", encoding="utf-8")
        print(msg, file=sys.stderr)
        sys.exit(127)

    elapsed = time.monotonic() - t0
    raw = proc.stdout or ""
    args.log.write_text(raw, encoding="utf-8")

    lines = clean_lines(raw)
    limit = args.tail if proc.returncode == 0 else args.fail_tail
    status = "OK" if proc.returncode == 0 else f"FAILED (exit {proc.returncode})"

    print(f"[quiet_run] {status} | {elapsed:.1f}s | lines={len(lines)} | log={args.log}")
    if lines:
        if len(lines) > limit:
            print(f"... ({len(lines) - limit} earlier lines omitted; see log) ...")
        for ln in lines[-limit:]:
            print(ln)

    sys.exit(proc.returncode)


if __name__ == "__main__":
    main()
