# Openverse Media Search & Attribution CLI (`Tools/pipeline/openverse/`)

Lightweight Python stdlib client for the public [Openverse API](https://api.openverse.org/v1/) (backed by [`WordPress/openverse`](https://github.com/WordPress/openverse)) instead of cloning the 1.63 GB server monorepo (Django + Elasticsearch + Airflow + Nuxt).

## Features
- Searches 800M+ openly licensed **images** and **audio** (Wikimedia, Flickr, Freesound, Jamendo, Openclipart, Smithsonian, etc.).
- Defaults to `--license cc0,pdm,by` so downloaded assets stay YouTube YPP Green-Dollar safe and avoid `BY-SA` ShareAlike, `NC`, and `ND` licenses (override with `--license "" --license-type commercial,modification` if needed).
- Automatically writes `openverse_provenance.json` and `OPENVERSE_ATTRIBUTION.md` in the output folder for `publish.md` credit and YPP provenance tracking.
- Works anonymously out of the box; optionally reads `OPENVERSE_CLIENT_ID` and `OPENVERSE_CLIENT_SECRET` from workspace `.env` for higher OAuth2 rate limits.

## Usage
```powershell
# Search commercial-safe tall 9:16 large photos for Shorts/Reels
python "Tools/pipeline/openverse/openverse_cli.py" search images "midnight kitchen" --aspect-ratio tall --size large --limit 5

# Search commercial-safe short sound effects or music
python "Tools/pipeline/openverse/openverse_cli.py" search audio "kitchen ambience" --category sound_effect --length short --limit 5

# List live indexed sources & counts (52 image sources, 3 audio sources)
python "Tools/pipeline/openverse/openverse_cli.py" stats audio

# Download by exact Openverse ID into a project's assets/ folder (auto-logs attribution)
python "Tools/pipeline/openverse/openverse_cli.py" download audio --id <UUID> --out "Project/<N>_project/assets/openverse"

# Or download top CC0/PDM match directly
python "Tools/pipeline/openverse/openverse_cli.py" download images --query "vintage newspaper texture" --license cc0,pdm --out "Project/<N>_project/assets/openverse"
```

## Live API Notes (`https://api.openverse.org/v1/`)
- **Anonymous Limits:** `100 req/min` burst, `1,000 req/day` sustained (IP-scoped).
- **Authenticated OAuth2:** Register once at `POST https://api.openverse.org/v1/auth_tokens/register/` (`name`, `description`, `email`), verify via email, then save `OPENVERSE_CLIENT_ID` and `OPENVERSE_CLIENT_SECRET` in workspace `.env`. Check quota via `python "Tools/pipeline/openverse/openverse_cli.py" rate-limit`.
