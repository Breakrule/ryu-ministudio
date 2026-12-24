#!/usr/bin/env python3
"""Mini Studio — 0-Token Blind Scene Contract, Syntax & Firewall Linter (`scene_lint.py`).

Validates Stage 2 dropped-in scene files BEFORE the main studio agent opens or renders them,
keeping passing scene code out of chat context to save input tokens:
  1. Target existence & anti-stub check (blocks empty/TODO/truncated AI outputs).
  2. Contract export check (verifies required exports from stage2_manifest.json).
  3. Syntax check (JS/ESM via `node --check`, Python via `ast.parse`, JSON, HTML inline `<script>`).
  4. Determinism & offline hygiene (flags Date.now(), unseeded Math.random(), live CDNs).
  5. Zero-Copyright & Green-Dollar hygiene (proprietary fonts, trademarks, gore terms,
     plus live `Tools/pipeline/compliance/asset_firewall.py` project audit).

Usage:
  python "Tools/runners/scene_lint.py" "Project/4_project"
  python "Tools/runners/scene_lint.py" "Project/4_project" --files src/scenes/s01_hook.js
  python "Tools/runners/scene_lint.py" "Project/4_project" --strict --json
"""

from __future__ import annotations

import argparse
import ast
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any

sys.dont_write_bytecode = True
os.environ["PYTHONDONTWRITEBYTECODE"] = "1"

ROOT = Path(__file__).resolve().parents[2]
COMPLIANCE_DIR = ROOT / "Tools" / "pipeline" / "compliance"
sys.path.insert(0, str(COMPLIANCE_DIR))
import asset_firewall  # noqa: E402

STUB_MARKERS = (
    "drop stage 2 output here",
    "// todo",
    "# todo",
    "/* todo",
    "... rest of",
    "// ...",
    "placeholder implementation",
)

HARD_TRADEMARKS_RE = re.compile(
    r"\b(?:Roblox|Minecraft|Kurzgesagt|Zach\s+D\s+Films|ZelvaStudio|Ricks\s+Clips|Studio\s+Ghibli|PlayStation)\b",
    re.IGNORECASE,
)
SOFT_TRADEMARKS_RE = re.compile(r"\b(?:Sims|Vox)\b")

LIVE_CDN_RE = re.compile(
    r"https?://(?:cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|unpkg\.com|cdnjs\.cloudflare\.com)[^\s'\"<>]*",
    re.IGNORECASE,
)

VISUAL_GORE_RE = re.compile(
    r"\b(?:blood\s+splatter|blood\s+pool|realistic\s+blood|bleeding\s+wound|open\s+wound|"
    r"severed\s+head|severed\s+limb|dismembered|bloody\s+corpse|darah\s+muncrat|genangan\s+darah|"
    r"luka\s+berdarah|mayat\s+berdarah|kepala\s+terpenggal)\b",
    re.IGNORECASE,
)

SCRIPT_BLOCK_RE = re.compile(r"<script([^>]*)>(.*?)</script>", re.IGNORECASE | re.DOTALL)
NODE_BIN = shutil.which("node")


def resolve_project(raw: str) -> Path:
    p = Path(raw)
    if not p.is_absolute():
        p = ROOT / p
    return p.resolve()


def safe_inside(proj: Path, rel_str: str) -> Path:
    cleaned = rel_str.replace("\\", "/").lstrip("/")
    cand = (proj / cleaned).resolve()
    try:
        cand.relative_to(proj.resolve())
    except ValueError as exc:
        raise ValueError(f"Path escapes project root: {rel_str}") from exc
    return cand


def check_js_syntax(code: str, is_module_hint: bool = False) -> tuple[bool, str]:
    if not NODE_BIN:
        return True, "skipped (node not on PATH)"

    # Strip TypeScript-only syntax check? We don't run node on .ts/.tsx directly.
    def _run(flags: list[str]) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [NODE_BIN, *flags],
            input=code,
            text=True,
            capture_output=True,
            encoding="utf-8",
            errors="replace",
            timeout=15,
        )

    flags = ["--input-type=module", "--check"] if is_module_hint else ["--check"]
    res = _run(flags)
    if res.returncode == 0:
        return True, "ok"

    err = (res.stderr or res.stdout or "").strip()
    if not is_module_hint and ("import statement" in err or "Unexpected token 'export'" in err or "Cannot use import" in err):
        res2 = _run(["--input-type=module", "--check"])
        if res2.returncode == 0:
            return True, "ok (ESM)"
        err = (res2.stderr or res2.stdout or "").strip()

    lines = [ln.strip() for ln in err.splitlines() if ln.strip()]
    err_line = next((ln for ln in lines if "Error:" in ln), "")
    loc = lines[0] if lines else ""
    summary = f"{loc} — {err_line}" if (loc and err_line and loc != err_line) else (err_line or " | ".join(lines[:3]))
    return False, summary or "JS syntax error"


def check_html_syntax(raw: str) -> tuple[list[str], list[str]]:
    fails: list[str] = []
    warns: list[str] = []
    opens = len(re.findall(r"<script\b", raw, re.IGNORECASE))
    closes = len(re.findall(r"</script\s*>", raw, re.IGNORECASE))
    if opens != closes:
        fails.append(f"[SYNTAX] Unbalanced <script> tags (open={opens}, close={closes})")
        return fails, warns

    for idx, m in enumerate(SCRIPT_BLOCK_RE.finditer(raw), start=1):
        attrs = (m.group(1) or "").lower()
        body = m.group(2) or ""
        if "src=" in attrs and not body.strip():
            continue
        if any(t in attrs for t in ("application/json", "importmap", "text/plain", "x-shader")):
            continue
        if not body.strip():
            continue
        is_mod = "type=\"module\"" in attrs or "type='module'" in attrs or "type=module" in attrs
        ok, msg = check_js_syntax(body, is_module_hint=is_mod)
        if not ok:
            fails.append(f"[SYNTAX] Inline <script> #{idx}: {msg}")
    return fails, warns


def has_export(raw: str, name: str) -> bool:
    patterns = (
        rf"\bexport\s+(?:async\s+)?(?:function|const|let|var|class)\s+{re.escape(name)}\b",
        rf"\bexport\s*\{{[^}}]*\b{re.escape(name)}\b[^}}]*\}}",
        rf"\bmodule\.exports(?:\.{re.escape(name)})?\s*=",
        rf"\bdef\s+{re.escape(name)}\s*\(",
    )
    return any(re.search(pat, raw) for pat in patterns)


def discover_targets(proj: Path, explicit_files: list[str] | None) -> tuple[list[dict[str, Any]], str]:
    manifest_scenes: list[dict[str, Any]] = []
    manifest_by_file: dict[str, dict[str, Any]] = {}
    manifest_path = proj / "build" / "prompts" / "stage2_manifest.json"
    if manifest_path.is_file():
        try:
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
            scenes = data.get("scenes", [])
            if isinstance(scenes, list):
                manifest_scenes = [s for s in scenes if isinstance(s, dict) and s.get("target_file")]
                for s in manifest_scenes:
                    manifest_by_file[str(s["target_file"]).replace("\\", "/")] = s
        except Exception:
            pass

    if explicit_files:
        items = []
        for f in explicit_files:
            p = safe_inside(proj, f)
            rel = str(p.relative_to(proj)).replace("\\", "/")
            meta = manifest_by_file.get(rel, {})
            items.append({
                "id": meta.get("id", p.stem),
                "target_file": rel,
                "required_exports": meta.get("required_exports", []),
            })
        return items, "cli --files"

    if manifest_scenes:
        return manifest_scenes, "build/prompts/stage2_manifest.json"

    # Fallback scan for common modular scene folders or single scene.html
    candidates: list[Path] = []
    for folder in (
        proj / "src" / "scenes",
        proj / "src" / "render-kit" / "compositions",
        proj / "src" / "compositions",
    ):
        if folder.is_dir():
            for p in sorted(folder.iterdir()):
                if p.is_file() and p.suffix.lower() in {".js", ".mjs", ".ts", ".tsx", ".html", ".py", ".json"}:
                    candidates.append(p)
    if not candidates:
        for single in (proj / "src" / "scene.html", proj / "src" / "index.html", proj / "src" / "episode_config.json"):
            if single.is_file():
                candidates.append(single)

    items = [
        {"id": p.stem, "target_file": str(p.relative_to(proj)).replace("\\", "/"), "required_exports": []}
        for p in candidates
    ]
    return items, "auto-discovery"


def lint_one_file(proj: Path, entry: dict[str, Any]) -> dict[str, Any]:
    rel = str(entry["target_file"]).replace("\\", "/")
    req_exports = entry.get("required_exports") or []
    fails: list[str] = []
    warns: list[str] = []

    try:
        path = safe_inside(proj, rel)
    except ValueError as exc:
        return {"file": rel, "status": "FAIL", "fails": [f"[PATH] {exc}"], "warns": []}

    if not path.is_file():
        return {"file": rel, "status": "FAIL", "fails": [f"[MISSING] Target file not found: {rel}"], "warns": []}

    raw = path.read_text(encoding="utf-8", errors="replace")
    stripped = raw.strip()
    ext = path.suffix.lower()

    # 1. Anti-stub / truncation check
    if len(stripped) < 40 and ext != ".json":
        fails.append(f"[STUB] File too short ({len(stripped)} chars) — incomplete scene output.")
    low = raw.lower()
    for marker in STUB_MARKERS:
        if marker in low:
            fails.append(f"[STUB] Contains placeholder marker '{marker}' — finish full implementation.")
            break

    # 2. Required contract exports
    for exp in req_exports:
        if not has_export(raw, str(exp)):
            fails.append(f"[CONTRACT] Missing required export '{exp}'.")

    # 3. Syntax validation
    if ext in {".js", ".mjs", ".cjs"}:
        ok, msg = check_js_syntax(raw, is_module_hint=(ext == ".mjs" or "export " in raw or "import " in raw))
        if not ok:
            fails.append(f"[SYNTAX] {msg}")
    elif ext == ".py":
        try:
            ast.parse(raw, filename=rel)
        except SyntaxError as exc:
            fails.append(f"[SYNTAX] Line {exc.lineno}: {exc.msg}")
    elif ext == ".json":
        try:
            json.loads(raw)
        except json.JSONDecodeError as exc:
            fails.append(f"[SYNTAX] JSON line {exc.lineno} col {exc.colno}: {exc.msg}")
    elif ext in {".html", ".htm"}:
        h_fails, h_warns = check_html_syntax(raw)
        fails.extend(h_fails)
        warns.extend(h_warns)

    # 4. Determinism & offline checks
    if ext in {".js", ".mjs", ".ts", ".tsx", ".html", ".htm"}:
        if re.search(r"\bDate\.now\s*\(|\bnew\s+Date\s*\(", raw):
            warns.append("[CLOCK] Uses Date.now()/new Date() — drive motion from deterministic localT/frame instead.")
        if re.search(r"\bMath\.random\s*\(", raw):
            warns.append("[RNG] Uses unseeded Math.random() — use seeded PRNG (e.g. Mulberry32) for deterministic frames.")

    cdn_hit = LIVE_CDN_RE.search(raw)
    if cdn_hit:
        fails.append(f"[OFFLINE/CDN] Live CDN URL '{cdn_hit.group(0)[:72]}' — use offline assets/vendor/ instead.")

    # 5. Copyright & Green-Dollar hard checks
    pf = asset_firewall.PROPRIETARY_FONT_RE.search(raw)
    if pf:
        fails.append(f"[FONT] Proprietary font {pf.group(0)} — replace with SIL OFL font from assets/vendor/fonts/.")

    tm_hard = HARD_TRADEMARKS_RE.search(raw)
    if tm_hard:
        fails.append(f"[TRADEMARK] Banned brand/creator name '{tm_hard.group(0)}' in scene file.")
    else:
        tm_soft = SOFT_TRADEMARKS_RE.search(raw)
        if tm_soft:
            warns.append(f"[TRADEMARK] Check brand term '{tm_soft.group(0)}' — ensure zero third-party trademark in visuals/text.")

    gore = VISUAL_GORE_RE.search(raw)
    if gore:
        fails.append(f"[GREEN-DOLLAR] Graphic gore visual cue '{gore.group(0)}' — use stylized silhouette/lighting only.")

    status = "FAIL" if fails else ("WARN" if warns else "PASS")
    return {"file": rel, "status": status, "bytes": len(raw.encode("utf-8")), "fails": fails, "warns": warns}


def main() -> int:
    ap = argparse.ArgumentParser(description="0-token blind linter for Stage 2 scene files + asset firewall.")
    ap.add_argument("project", help="Project directory (e.g. Project/4_project)")
    ap.add_argument("--files", nargs="*", default=None, help="Specific relative scene files inside project to lint")
    ap.add_argument("--skip-firewall", action="store_true", help="Skip project-wide asset_firewall.py audit")
    ap.add_argument("--strict", action="store_true", help="Treat warnings as non-zero exit")
    ap.add_argument("--json", action="store_true", help="Emit machine-readable JSON report")
    args = ap.parse_args()

    proj = resolve_project(args.project)
    if not proj.is_dir():
        print(f"ERROR: Project directory not found: {proj}", file=sys.stderr)
        return 1

    targets, source = discover_targets(proj, args.files)
    results = [lint_one_file(proj, entry) for entry in targets]

    fw_fails: list[str] = []
    fw_warns: list[str] = []
    if not args.skip_firewall:
        fw_fails, fw_warns = asset_firewall.audit_project(proj)

    total_fails = sum(len(r["fails"]) for r in results) + len(fw_fails)
    total_warns = sum(len(r["warns"]) for r in results) + len(fw_warns)

    if not targets:
        total_warns += 1

    overall = "PASS"
    if total_fails > 0:
        overall = "FAIL"
    elif total_warns > 0:
        overall = "WARN"

    if args.json:
        print(json.dumps({
            "project": proj.name,
            "source": source,
            "status": overall,
            "files": results,
            "firewall": {"fails": fw_fails, "warns": fw_warns},
        }, indent=2, ensure_ascii=False))
    else:
        print(f"=== Scene Lint: {proj.name} ({len(results)} file(s) via {source}) -> {overall} ===")
        if not targets:
            print("  [WARN] No scene files found (run export_stage_prompts.py stage2 or pass --files).")
        for r in results:
            size_kb = f"{r.get('bytes', 0) / 1024:.1f} KB" if "bytes" in r else "-"
            print(f"  [{r['status']:4s}] {r['file']} ({size_kb})")
            for f_msg in r["fails"]:
                print(f"         FAIL: {f_msg}")
            for w_msg in r["warns"]:
                print(f"         WARN: {w_msg}")
        if not args.skip_firewall:
            fw_status = "FAIL" if fw_fails else ("WARN" if fw_warns else "PASS")
            print(f"  [{fw_status:4s}] asset_firewall.py (fails={len(fw_fails)}, warns={len(fw_warns)})")
            for f_msg in fw_fails:
                print(f"         FAIL: {f_msg}")
            for w_msg in fw_warns[:5]:
                print(f"         WARN: {w_msg}")
        if overall == "PASS":
            print("  [NEXT] Render 2-6 Look Proof stills -> make_look_proof_sheet.py (skip reading passing scene files in chat!).")
        elif overall == "FAIL":
            print("  [NEXT] Fix ONLY the FAIL files above (re-export or open only failing file), then re-run scene_lint.py.")

    if total_fails > 0 or (args.strict and total_warns > 0):
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
