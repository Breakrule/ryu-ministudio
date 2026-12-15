#!/usr/bin/env python3
"""Mini Studio — Safe Project Build & Bloat Cleaner.

Prunes temporary `build/` render chunks, frame dumps, and logs inside `Project/<N>_project/`
while strictly preserving final deliverables (`*.mp4` in project root, `publish.md`,
`thumbnail*`, `src/`, `assets/`, `verify/`, `*.srt`, `CHECKPOINT-*.md`).

Usage:
    python "Tools/runners/clean_project.py" --all --dry-run
    python "Tools/runners/clean_project.py" --all
    python "Tools/runners/clean_project.py" "Project/7_project"
"""

from __future__ import annotations

import argparse
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PROJECTS_DIR = ROOT / "Project"


def dir_size_bytes(path: Path) -> int:
    if not path.exists():
        return 0
    return sum(f.stat().st_size for f in path.rglob("*") if f.is_file())


def clean_one(proj_dir: Path, dry_run: bool = False) -> tuple[int, int]:
    """Remove temp files inside `<proj_dir>/build/`. Returns (files_removed, bytes_freed)."""
    build_dir = proj_dir / "build"
    if not build_dir.is_dir():
        return 0, 0
    files = [f for f in build_dir.rglob("*") if f.is_file()]
    size = sum(f.stat().st_size for f in files)
    if not files:
        return 0, 0

    if not dry_run:
        for child in list(build_dir.iterdir()):
            if child.is_dir():
                shutil.rmtree(child, ignore_errors=True)
            else:
                try:
                    child.unlink()
                except OSError:
                    pass
    return len(files), size


def main() -> int:
    ap = argparse.ArgumentParser(description="Safely prune Project/<N>_project/build/ temp artifacts.")
    ap.add_argument("target", nargs="?", type=Path, help="Single project folder (e.g. Project/7_project)")
    ap.add_argument("--all", action="store_true", help="Clean build/ across all Project/<N>_project folders")
    ap.add_argument("--dry-run", action="store_true", help="Report reclaimable space without deleting anything")
    args = ap.parse_args()

    targets: list[Path] = []
    if args.all:
        if PROJECTS_DIR.is_dir():
            targets = sorted(d for d in PROJECTS_DIR.iterdir() if d.is_dir() and d.name.endswith("_project"))
    elif args.target:
        targets = [args.target.resolve()]
    else:
        ap.error("Specify a project path or --all.")

    total_files = 0
    total_bytes = 0
    mode = "DRY-RUN" if args.dry_run else "CLEANED"
    for proj in targets:
        nfiles, nbytes = clean_one(proj, dry_run=args.dry_run)
        total_files += nfiles
        total_bytes += nbytes
        if nfiles:
            print(f"[{mode}] {proj.name}/build/: {nfiles} files ({nbytes / 1e6:.2f} MB)")

    print(f"[SUMMARY] {mode}: {total_files} files, {total_bytes / 1e6:.2f} MB across {len(targets)} project(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
