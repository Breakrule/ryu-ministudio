# SFX Credits

All bundled `.wav` sound effects in this directory are original procedural / studio-safe assets for the `bedah-klasik` cutaway package.

## Bundled Files

- `flush-long.wav`
- `flush-short.wav`
- `refill-hiss.wav`

## Additional SFX (Zero-Copyright Policy)

Raw third-party Pixabay `.mp3` files previously included in this template were removed to keep all Mini Studio assets cleanly auditable under `Tools/pipeline/compliance/asset_firewall.py`.

Generate additional foley and UI accents per project inside `Project/<N>_project/assets/sfx/` using:

1. **Earshot (local CPU foley synth, zero licensing friction):**
   `Tools\standalone\earshot\.venv\Scripts\earshot.exe make "soft mechanical click" -o assets/sfx/click.wav`
2. **Real-Sound / Openverse CC0-PDM-BY verified audio:**
   `python Tools/pipeline/openverse/openverse_cli.py search "whoosh" --type audio --license cc0`
3. **Fallback procedural bank:** `Tools/pipeline/sfx/*.wav`

Record every asset in `Project/<N>_project/assets/ASSET_MANIFEST.json`.
