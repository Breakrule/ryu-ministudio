# FREE-ASSETS.md — Free-to-Use Open Asset Directory & Licensing Playbook

Always keep episodes **100% legally clean, reproducible, and free to publish commercially**. Use only original code/synthesis, verified **CC0 / Public Domain / MIT / SIL OFL** assets, optional self-generated sprites, or properly credited **CC-BY** assets.

---

## 1. License Safety Rules (Check Before Downloading!)

| License | Commercial Video Safe? | Attribution Needed? | Verdict |
|---|---|---|---|
| **CC0 1.0 / Public Domain (PD)** | Yes | No *(optional)* | **GOLD STANDARD — preferred for all sprites, icons, SFX, and BGM** |
| **MIT / BSD / Apache-2.0 / Zlib** | Yes | Keep license notice in `CREDITS.md` | **Safe** (common for pixel icon packs & fonts) |
| **SIL Open Font License (OFL)** | Yes | Font license notice in `CREDITS.md` | **Safe** (Google Fonts retro pixel fonts) |
| **CC-BY 4.0 / CC-BY 3.0** | Yes | **Required** in `CREDITS.md` + video description | **Allowed** — log author, title, URL & license in `CREDITS.md` |
| **CC-BY-SA** *(ShareAlike)* | Caution | ShareAlike may affect derivatives | **Avoid** unless required |
| **CC-BY-NC / ND / "Personal Use Only" / Unlicensed Rip** | **NO** | N/A | **BANNED — never download or embed** |

---

## 2. Verified Free-to-Use Pixel Art, Sprites, Tilesets & Icons

| Source | License Filter | What You Can Get Free | Best Topics |
|---|---|---|---|
| **Kenney.nl** (`kenney.nl/assets`) | **100% CC0** *(every asset!)* | 1-bit & 16-bit pixel packs: Tiny Town, Tiny Dungeon, Pixel Platformer, UI Pack Pixel Adventure, Isometric City/Vehicles, Food, Space, Retro Input Prompts, Boardgame Icons | Gaming, cities, finance, tech, cooking, travel, RPG storytelling, UI badges |
| **OpenGameArt.org** (`opengameart.org`) | Filter **`License: CC0`** | Huge community library of pixel characters, walk cycles, weather, animals, buildings, machinery, historical weapons/props, 8-bit backgrounds | History, nature, storytelling, action, gaming, science |
| **itch.io Free Pixel Assets** (`itch.io/game-assets/free/tag-pixel-art`) | Verify pack page says **`CC0`** or **`Free for commercial use`** | Modern 16-bit character sheets, cozy interiors, office/tech desks, food sprites, fantasy & cyberpunk tilesets | Productivity, tech, cooking, finance, lifestyle, culture |
| **Pixelarticons** (`pixelarticons.com` / GitHub `halfmage/pixelarticons`) | **MIT** | 480+ razor-sharp 24×24 pixel-grid SVG icons (charts, coins, servers, clocks, hearts, warnings, shields, arrows, laptops, locks) | Finance, coding, cybersecurity, lists, productivity, HUD badges |
| **Wikimedia Commons** (`commons.wikimedia.org`) | Filter **`CC0` / `Public Domain`** | Real world maps, historical portraits, flags, classical art, scientific diagrams — convert cleanly into 8-bit Bayer pixel art via FFmpeg nearest-neighbor + palette quantization! | History, geography, biographies, world stats, economics |

---

## 3. Verified Free-to-Use Retro Pixel Fonts

*(Bundled `engine/pixel-font.js` already renders crisp 5×7 ALL-CAPS pixel text 100% offline with zero external files! Add these SIL OFL fonts only if using DOM overlays like `compositions/captions.html`.)*

- **Silkscreen** (`SIL OFL` — Google Fonts): ultra-crisp 8-bit headline & UI pixel font.
- **Press Start 2P** (`SIL OFL` — Google Fonts): classic NES arcade 8×8 uppercase font.
- **Pixelify Sans** (`SIL OFL` — Google Fonts): clean variable pixel font for dense subtitles.
- **VT323** (`SIL OFL` — Google Fonts): retro terminal monospace for coding/cybersecurity topics.

---

## 4. Verified Free-to-Use 8-Bit Audio (BGM & SFX)

| Source | License | Best For | Workflow Tip |
|---|---|---|---|
| **Local Node WAV Synth** (`engine/sfx-synth.mjs` + episode custom synth) | **100% Original (Zero Rights Risk)** | Exact bar-locked chiptune loops (`85–160 BPM`, any key/duration) + tailored SFX | Zero downloads, deterministic stereo `48kHz` WAVs, never clips or misses loop point |
| **Kenney Audio Packs** (`kenney.nl/assets?q=audio`) | **100% CC0** | Retro UI clicks, coins, casino/money sounds, sci-fi zaps, impacts, RPG footsteps, interface chimes | Convert OGG/MP3 to `48kHz` stereo WAV via FFmpeg into `assets/audio/` |
| **Freesound.org** (`freesound.org`) | Strictly filter **`License: Creative Commons 0`** | Real-world foley (typing, sizzling pan, thunder, cash register, crowd cheer, heartbeat, swoosh) + retro game bleeps | Download locally -> trim/normalize via FFmpeg -> save in `assets/audio/` |
| **OpenGameArt Music & SFX** (`opengameart.org`) | Strictly filter **`License: CC0`** | Authentic 8-bit/16-bit NES, GameBoy, synthwave, medieval RPG, and boss-battle chiptune tracks | Verify exact loop duration and trim to clean musical bar boundaries |
| **FreePD.com** (`freepd.com`) | **100% CC0** | Royalty-free upbeat, quirky, mystery, horror, and arcade instrumental music beds | Ideal when mixing upbeat non-chiptune beds with retro SFX |
| **ChipTone / jsfxr / Bfxr / BeepBox / FamiStudio** | **CC0 / Original Export** | Instant custom 8-bit sound effects and bar-exact chiptune loops authored from scratch | Export WAV directly into `assets/audio/` |

---

## 5. Local Asset Ingestion & Quantization Checklist (Never Hotlink!)

HyperFrames renders offline in headless Chrome — **NEVER load sprites, fonts, or audio from remote `https://` URLs inside compositions.** Always save locally inside your episode folder:

1. **Save locally:**
   - Sprites & sprite sheets -> `assets/sprites/<name>.png` (or `.svg`)
   - Audio tracks & SFX -> `assets/audio/<name>.wav`
   - Optional local fonts -> `assets/fonts/<name>.woff2`
2. **Snap sprites to the `360×640` pixel medium (nearest-neighbor only):**
   ```powershell
   # Resize single prop cleanly without blur
   ffmpeg -y -i "download.png" -vf "scale=64:64:force_original_aspect_ratio=decrease:flags=neighbor" "assets/sprites/prop.png"

   # Convert a public-domain photo/map/portrait into crisp 16-bit palette-quantized pixel art!
   ffmpeg -y -i "pd-reference.jpg" -vf "scale=360:640:force_original_aspect_ratio=increase,crop=360:640,split[a][b];[a]palettegen=max_colors=24:stats_mode=single[p];[b][p]paletteuse=dither=bayer:bayer_scale=3" "assets/sprites/scene-360x640.png"
   ```
   *(Notice that FFmpeg `palettegen=max_colors=24` + `paletteuse=dither=bayer:bayer_scale=3` turns ANY CC0/Public-Domain map, monument, or photo into genuine ordered-Bayer 16-bit pixel art in 1 second with ZERO AI tokens!)*
3. **Normalize downloaded audio to clean `48kHz` stereo WAV:**
   ```powershell
   ffmpeg -y -i "downloaded-sfx.ogg" -ar 48000 -ac 2 -c:a pcm_s16le "assets/audio/sfx-coin.wav"
   ```
4. **Log attribution (when any `CC-BY` or `MIT` asset is used):**
   Create `CREDITS.md` in the episode folder listing: `Asset File | Author | Source URL | License`. (Pure `CC0` / original code / original synth requires zero credit, though noting `CC0` provenance in `CREDITS.md` is good practice.)
