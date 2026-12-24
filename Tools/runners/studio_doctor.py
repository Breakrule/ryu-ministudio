#!/usr/bin/env python3
"""Mini Studio — 5-Second Studio Doctor (Health, Skill Discovery, Runtimes, Vendor, Hygiene).

Verifies:
  1. All `.agents/skills/` folders are real directories (zero broken NTFS Junctions) with valid SKILL.md.
  2. Core runtimes (`python`, `pw_python.cmd`, `manim.cmd`, `hyperframes`, `ffmpeg`, `earshot`, `video-director`, `rea-video`, `ffmpeg-skill`).
  3. Offline `Tools/vendor/` libraries & SIL OFL fonts exist.
  4. `SKILL/` read-only integrity (zero `__pycache__` or `.pyc` or `node_modules` pollution).
  5. Workspace hygiene (root `.git`, `.env` key names only, `Project/*/build/` bloat, `STUDIO_LEDGER.json`).

Usage:
    python "Tools/runners/studio_doctor.py"
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def check_cmd(label: str, cmd: list[str]) -> tuple[bool, str]:
    exe = shutil.which(cmd[0]) if not Path(cmd[0]).is_file() else cmd[0]
    if not exe:
        return False, f"{cmd[0]} not found"
    try:
        proc = subprocess.run(
            [exe] + cmd[1:],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
        )
        first = ((proc.stdout or "") + "\n" + (proc.stderr or "")).strip().splitlines()
        summary = first[0][:72] if first else f"exit={proc.returncode}"
        return proc.returncode == 0, summary
    except Exception as e:
        return False, str(e)[:72]


def main() -> int:
    fails = 0
    warns = 0

    print("=== Mini Studio Doctor ===")

    # 1. .agents/skills/ discovery check (no broken junctions!)
    skills_dir = ROOT / ".agents" / "skills"
    skill_dirs = sorted(p for p in skills_dir.iterdir() if p.is_dir()) if skills_dir.is_dir() else []
    junctions = [p.name for p in skill_dirs if p.is_symlink() or (hasattr(p, "is_junction") and p.is_junction())]
    missing_md = [p.name for p in skill_dirs if not (p / "SKILL.md").is_file()]
    if junctions or missing_md:
        fails += 1
        print(f"[FAIL] .agents/skills/: junctions={junctions}, missing_md={missing_md}")
    else:
        print(f"[PASS] .agents/skills/: {len(skill_dirs)} discoverable real skill dirs ({', '.join(p.name for p in skill_dirs)})")

    # 2. Core runtimes
    checks = [
        ("system python", ["python", "--version"]),
        ("node", ["node", "--version"]),
        ("ffmpeg", ["ffmpeg", "-version"]),
        ("pw_python", [str(ROOT / "Tools/runtimes/playwright/pw_python.cmd"), "--version"]),
        ("manim", [str(ROOT / "Tools/runtimes/manim/manim.cmd"), "--version"]),
        ("hyperframes", [str(ROOT / "Tools/runtimes/hyperframes/node_modules/.bin/hyperframes.cmd"), "--version"]),
        ("video-director py", [str(ROOT / "Tools/standalone/video-director/.venv/Scripts/python.exe"), "--version"]),
        ("earshot", [str(ROOT / "Tools/standalone/earshot/.venv/Scripts/earshot.exe"), "--version"]),
        ("ffmpeg-skill", ["python", "-B", str(ROOT / "Tools/standalone/ffmpeg-skill/scripts/_contract.py"), "doctor"]),
    ]
    for label, cmd in checks:
        ok, info = check_cmd(label, cmd)
        tag = "PASS" if ok else "FAIL"
        if not ok:
            fails += 1
        print(f"[{tag}] runtime/{label}: {info}")

    # 3. Core studio scripts & director modules
    required_files = [
        "Tools/REGISTRY.md",
        "Tools/runners/style_brief.py",
        "Tools/runners/scaffold_project.py",
        "Tools/runners/quiet_run.py",
        "Tools/runners/win_npx_run.py",
        "Tools/runners/clean_project.py",
        "Tools/pipeline/audio/master_audio.py",
        "Tools/pipeline/audio/vo_pipeline.py",
        "Tools/pipeline/audio/compose_bgm.py",
        "Tools/pipeline/audio/score_router.py",
        "Tools/pipeline/qc/qc_render.py",
        "Tools/pipeline/qc/director_gate.py",
        "Tools/pipeline/qc/make_look_proof_sheet.py",
        "Tools/pipeline/openverse/openverse_cli.py",
        "Tools/pipeline/compliance/check_green_dollar.py",
        "Tools/pipeline/compliance/asset_firewall.py",
        "Tools/director/DIRECTOR_CHEATSHEET.md",
        "Tools/director/STORYBOARD_ENGINE.md",
        "Tools/director/CRAFT_POLISH_SPEC.md",
        "Tools/director/episode_ledger.py",
        "Tools/director/storyboard_gate.py",
        "Tools/director/interactive_overlays.js",
        "Tools/director/three_polish_kit.js",
        "Tools/director/canvas_polish_kit.js",
        "SKILL/clay-diorama-3d/scripts/build_clay.py",
        "SKILL/clay-diorama-3d/scripts/render_clay.py",
        "SKILL/editorial-collage/scripts/build_collage.py",
        "SKILL/handdrawn-cinema/scripts/build_cinema.py",
        "SKILL/ui-native-motion/scripts/build_ui.py",
        "SKILL/ui-native-motion/scripts/render_ui.py",
        "SKILL/riso-notebook-loop/scripts/build_riso.py",
        "SKILL/riso-notebook-loop/scripts/render_riso.py",
        "SKILL/physics-sim-arcade/scripts/render_sim.py",
        "SKILL/iso-cozy-diorama/scripts/build_iso.py",
        "SKILL/iso-cozy-diorama/scripts/render_iso.py",
        "SKILL/ps1-retro-3d/scripts/build_ps1.py",
        "SKILL/ps1-retro-3d/scripts/render_ps1.py",
        "SKILL/scale-and-data-race/scripts/build_race.py",
        "SKILL/scale-and-data-race/scripts/render_race.py",
        "SKILL/blob-comedy-skit/scripts/build_blob.py",
        "SKILL/blob-comedy-skit/scripts/render_blob.py",
        "SKILL/fern-terrain-doc/scripts/build_terrain.py",
        "SKILL/fern-terrain-doc/scripts/render_terrain.py",
        "Project/STUDIO_LEDGER.json",
    ]
    missing_core = [f for f in required_files if not (ROOT / f).is_file()]
    if missing_core:
        fails += 1
        print(f"[FAIL] Core studio files missing ({len(missing_core)}): {', '.join(missing_core[:5])}")
    else:
        print(f"[PASS] Core studio tools & director modules: all {len(required_files)} present")

    # 4. Offline Vendor pack
    vendor_fonts = list((ROOT / "Tools/vendor/fonts").glob("*.*")) if (ROOT / "Tools/vendor/fonts").is_dir() else []
    vendor_js = list((ROOT / "Tools/vendor/js").glob("*.js")) if (ROOT / "Tools/vendor/js").is_dir() else []
    if len(vendor_fonts) >= 8 and len(vendor_js) >= 2:
        print(f"[PASS] Offline Tools/vendor/: {len(vendor_fonts)} OFL fonts, {len(vendor_js)} JS libs")
    else:
        warns += 1
        print(f"[WARN] Offline Tools/vendor/ incomplete: fonts={len(vendor_fonts)}, js={len(vendor_js)}")

    # 5. SKILL/ read-only purity check
    skill_root = ROOT / "SKILL"
    pycache = list(skill_root.rglob("__pycache__"))
    nm_dirs = list(skill_root.rglob("node_modules"))
    if pycache or nm_dirs:
        fails += 1
        print(f"[FAIL] SKILL/ read-only pollution: __pycache__={len(pycache)}, node_modules={len(nm_dirs)}")
    else:
        print("[PASS] SKILL/ read-only integrity: 0 __pycache__, 0 node_modules")

    # 6. Root git & .env check (key names only, NEVER print values!)
    has_git = (ROOT / ".git").is_dir()
    print(f"[{'PASS' if has_git else 'WARN'}] Root git repository: {'present' if has_git else 'missing'}")
    if not has_git:
        warns += 1

    env_path = ROOT / ".env"
    if env_path.is_file():
        keys = [m.group(1).strip() for ln in env_path.read_text(encoding="utf-8", errors="ignore").splitlines() if (m := re.match(r"^([^#=]+)=", ln))]
        print(f"[INFO] .env configured keys: {', '.join(keys) or 'none'}")
    else:
        warns += 1
        print("[WARN] .env not found")

    # 7. Project build bloat check
    proj_root = ROOT / "Project"
    build_mb = 0.0
    if proj_root.is_dir():
        for d in proj_root.iterdir():
            b = d / "build"
            if b.is_dir():
                build_mb += sum(f.stat().st_size for f in b.rglob("*") if f.is_file()) / 1e6
    if build_mb > 150.0:
        warns += 1
        print(f"[WARN] Project/*/build/ bloat: {build_mb:.1f} MB (run clean_project.py --all)")
    else:
        print(f"[PASS] Project/*/build/ size: {build_mb:.1f} MB")

    # 8. Dead bloat & purged copyright check
    for dead in (
        "Tools/standalone/claude-shorts",
        "Tools/runtimes/remotion",
        "SKILL/zelva-story-video",
        "SKILL/manim/examples/lorenz_attractor.py",
        "SKILL/manim/examples/attention",
    ):
        if (ROOT / dead).exists():
            warns += 1
            print(f"[WARN] Dead/unused directory still present: {dead}")

    print(f"\nDoctor Summary: FAIL={fails}, WARN={warns}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
