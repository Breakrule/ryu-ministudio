---
name: video-director
description: "Direct, storyboard, validate, and QA coded animations frame by frame (HTML/Canvas/SVG/Three.js/GSAP/HyperFrames/Remotion -> MP4). Provides TREATMENT.md, FACTS.md, timeline.json schema, check_timeline.py, qa_video.py, AI-tells ban list, and clean-context independent critic rubric. Use whenever storyboarding, directing, timing, fixing, or QA-checking any Mini Studio animation."
---

# Video Director (Mini Studio Wrapper)

Full skill source: `d:\animation\Mini Studio\Tools\standalone\video-director\video-director\`

Read `Tools/standalone/video-director/video-director/SKILL.md` before executing, and lazy-load references from `Tools/standalone/video-director/video-director/references/` (`briefs.md`, `craft.md`, `sound.md`, `quality.md`).

## Windows Commands (Isolated Venv)
- **Timeline gate (Phase 2):**
  ```powershell
  "Tools/standalone/video-director/.venv/Scripts/python.exe" "Tools/standalone/video-director/video-director/scripts/check_timeline.py" "Project/<N>_project/src/timeline.json"
  ```
- **Post-render QA gate (Phase 6):**
  ```powershell
  "Tools/standalone/video-director/.venv/Scripts/python.exe" "Tools/standalone/video-director/video-director/scripts/qa_video.py" "Project/<N>_project/<final.mp4>" --out "Project/<N>_project/verify/qa" --beats "Project/<N>_project/src/timeline.json"
  ```

## Mini Studio Integration
- Always output `TREATMENT.md`, `FACTS.md`, and `timeline.json` inside `Project/<N>_project/src/`.
- Pair with `Tools/director/STORYBOARD_ENGINE.md`, `Tools/director/CRAFT_POLISH_SPEC.md`, and `Tools/director/episode_ledger.py` to enforce audience retention, interactivity, visual polish, and cross-episode uniqueness.
- Always run a clean-context independent critic subagent (`references/quality.md` §4) before shipping final renders.
