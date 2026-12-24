"""Windows wrapper for read-only SKILL Python scripts that invoke `npx`/`npm` via subprocess.

Fixes `FileNotFoundError: [WinError 2]` on Windows where `npx` resolves to `npx.cmd`
and `subprocess.run(['npx', ...])` without `shell=True` fails (e.g. SKILL/artemnovitckii-style-pack/kit/anim.py).
Also suppresses `__pycache__` writes to keep `SKILL/` 100% read-only.

Usage:
  python "Tools/runners/win_npx_run.py" [--local-hf] <script.py> [script args...]

Example:
  python "Tools/runners/win_npx_run.py" "SKILL/artemnovitckii-style-pack/skills/graph/build.py" "Project/2_project/src/spec.json" --snap 3.5
"""
import argparse
import os
import runpy
import shutil
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

ROOT = Path(__file__).resolve().parents[2]
LOCAL_HF = ROOT / "Tools" / "runtimes" / "hyperframes" / "node_modules" / ".bin" / "hyperframes.cmd"


def _patch_cmd(cmd, use_local_hf: bool):
    if not isinstance(cmd, (list, tuple)) or not cmd:
        return cmd
    cmd_list = list(cmd)
    exe = str(cmd_list[0])
    exe_stem = Path(exe).stem.lower()

    # Optional: route `npx [--yes] hyperframes[@ver] ...` (including resolved `npx.cmd`) to local Tools/runtimes/hyperframes CLI
    if use_local_hf and exe_stem == "npx" and LOCAL_HF.exists():
        rest = cmd_list[1:]
        if rest and rest[0] in ("--yes", "-y"):
            rest = rest[1:]
        if rest and (rest[0] == "hyperframes" or rest[0].startswith("hyperframes@")):
            return [str(LOCAL_HF)] + rest[1:]

    if exe in ("npx", "npm"):
        resolved = shutil.which(exe)
        if resolved:
            cmd_list[0] = resolved
    return cmd_list


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Run a Python script with Windows npx/npm subprocess resolution (read-only SKILL safe)."
    )
    parser.add_argument(
        "--local-hf",
        action="store_true",
        help="Route `npx hyperframes[@ver]` calls to local Tools/runtimes/hyperframes CLI.",
    )
    parser.add_argument("script", help="Path to target Python script.")
    parser.add_argument("args", nargs=argparse.REMAINDER, help="Arguments passed to target script.")
    ns = parser.parse_args()

    script_path = Path(ns.script).resolve()
    if not script_path.is_file():
        parser.error(f"Script not found: {script_path}")

    orig_run = subprocess.run
    orig_popen = subprocess.Popen

    def patched_run(cmd, *a, **kw):
        return orig_run(_patch_cmd(cmd, ns.local_hf), *a, **kw)

    class PatchedPopen(orig_popen):
        def __init__(self, cmd, *a, **kw):
            super().__init__(_patch_cmd(cmd, ns.local_hf), *a, **kw)

    subprocess.run = patched_run
    subprocess.Popen = PatchedPopen

    script_dir = str(script_path.parent)
    if script_dir not in sys.path:
        sys.path.insert(0, script_dir)
    sys.argv = [str(script_path)] + list(ns.args)
    runpy.run_path(str(script_path), run_name="__main__")


if __name__ == "__main__":
    main()
