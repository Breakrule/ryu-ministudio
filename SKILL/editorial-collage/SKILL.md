---
name: editorial-collage
description: "Mixed-media documentary, mystery, history, and finance collage explainer engine (30 fps HyperFrames). Includes build_collage.py camera-on-evidence-board compiler, torn-paper SVG clip masks, Openverse CC0/PDM archival photo mounting, animated red-yarn SVG connections, marker highlighter sweeps, kinetic stat counters, safe-zone captions, and earshot paper/shutter foley."
---

# Editorial Mixed-Media Collage (`editorial-collage`)

Tactile documentary & mystery multi-scene collage engine (`9:16` `1080x1920` or `16:9` `1920x1080` @ **`30 fps`**) built for HyperFrames with 100% offline `Tools/vendor/` libraries and zero copyrighted imagery.

## Visual Signature
- **Giant Evidence / Drafting Board Camera:** `build_collage.py` pins multiple torn-paper evidence cards onto a 4000×4000 drafting board and smoothly glides/zooms the camera from card to card while animating red-yarn SVG links (`stroke-dashoffset`).
- **Tactile Print Craft:** Polygon torn-paper masks, dimensional push-pins, grounded static drop shadows, animated highlighter marker sweeps, and kinetic numeric stat counters.
- **Typography (SIL OFL Offline):** `Lora` serif headlines + `Barlow Condensed` labels + `Bebas Neue` stats + `JetBrains Mono` exhibit tags (`Tools/vendor/fonts/`).
- **Legal Archival Media:** Fetch public-domain / CC0 / CC-BY photos strictly through `Tools/pipeline/openverse/openverse_cli.py` (`--license cc0,pdm,by`), logging provenance in `ASSET_MANIFEST.json`.

## Production Workflow
1. **Pre-Code Gate:** Run `episode_ledger.py check` + `python Tools/director/storyboard_gate.py Project/<N>_project --animatic Project/<N>_project/verify/animatic.html`.
2. **Audio:** Generate VO (`vo_pipeline.py`), music (`score_router.py --genre editorial_pizzicato`), and tactile foley (`earshot make "paper tearing"`, `"camera shutter"`, `"pushpin into cork"`), then master via `master_audio.py`.
3. **Compile & Render:**
   ```powershell
   python "SKILL/editorial-collage/scripts/build_collage.py" `
     --storyboard "Project/<N>_project/src/collage_storyboard.json" `
     --media-dir "Project/<N>_project/assets/media" `
     --words "Project/<N>_project/assets/vo/words.json" `
     --audio "Project/<N>_project/assets/mix.wav" `
     --out-dir "Project/<N>_project/src/episode"

   python "Tools/runners/quiet_run.py" --log "Project/<N>_project/build/hf_render.log" --cwd "Project/<N>_project/src/episode" -- `
     "d:\animation\Mini Studio\Tools\runtimes\hyperframes\node_modules\.bin\hyperframes.cmd" render --fps 30 --quality delivery --output "../../final.mp4"
   ```
4. **Unified Gate:** Run `python Tools/pipeline/qc/director_gate.py Project/<N>_project`.
