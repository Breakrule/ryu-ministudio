"""Install this skill into ~/.claude/skills/<this folder name> so Claude Code finds it from any folder.
Copy the whole skill folder to another computer, then run this there. Re-run after editing.

    python -I <skill>/scripts/install.py
"""
import shutil
from pathlib import Path

SKILL = Path(__file__).resolve().parent.parent
DEST = Path.home() / ".claude/skills" / SKILL.name

if SKILL == DEST:
    raise SystemExit(f"already installed at {DEST}")
if DEST.exists():
    shutil.rmtree(DEST)
shutil.copytree(SKILL, DEST, ignore=shutil.ignore_patterns("__pycache__", "episodes"))
print(f"installed {SKILL.name} -> {DEST}")
