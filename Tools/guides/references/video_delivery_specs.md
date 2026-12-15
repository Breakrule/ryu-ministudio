# Video Delivery Specs & Multi-Platform Export Guide (Lazy Reference)

> Adapted from `iart-ai/freelance-motion-skills@video-delivery-specs` for Mini Studio.
> Deep lookup tables: `delivery_specs/platform-specs.md`, `delivery_specs/safe-areas.md`, `delivery_specs/repurposing-matrix.md`, `delivery_specs/qc-checklist.md`.
> Pair with `Tools/pipeline/qc/qc_render.py` and `Tools/standalone/ffmpeg-skill/templates/` (`youtube-shorts.json`, `youtube.json`, `tiktok.json`, `shorts.json`).

---

## 1. Platform Delivery Matrix (Mini Studio Defaults)

| Platform | Ratio | Pixels | Codec / Pixel Format | Video Target | Audio Target | UI Danger Zones |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **YouTube Shorts** | `9:16` | `1080x1920` | H.264 High (`yuv420p`, BT.709, `+faststart`) | `8–12 Mbps` (`CRF 17–19`), `<=60s` (up to `3m`) | AAC `192k`, `48 kHz` stereo, `-14.0 LUFS` / `<= -1.0 dBTP` | Unified safe box: `x: 60..885`, `y: 250..1500` (top `250px`, bottom `420px`, right `195px`) |
| **Instagram Reels** | `9:16` | `1080x1920` | H.264 (`yuv420p`, `+faststart`) | `8–12 Mbps`, `<=90s` | AAC `192k`, `48 kHz`, `-14.0 LUFS` | Unified safe box: `x: 60..885`, `y: 250..1500` |
| **TikTok** | `9:16` | `1080x1920` | H.264 (`yuv420p`, `+faststart`) | `8–12 Mbps`, `15s–10m` | AAC `192k`, `48 kHz`, `-14.0 LUFS` | Unified safe box: `x: 60..885`, `y: 250..1500` |
| **YouTube Long (`16:9`)** | `16:9` | `1920x1080` (or `3840x2160`) | H.264 (`yuv420p`, BT.709, `+faststart`) | `16–20 Mbps` (1080p) / `35–45 Mbps` (4K) | AAC `192k`, `48 kHz`, `-14.0 LUFS` | `x: 96..1824`, `y: 54..950` (`5%` margin + bottom `130px` scrubber/CC) |
| **IG Feed (`4:5`)** | `4:5` | `1080x1350` | H.264 (`yuv420p`, `+faststart`) | `8–10 Mbps` | AAC `192k`, `48 kHz`, `-14.0 LUFS` | Clean crop, center action |

---

## 2. Master Strategy & Repurposing Rules

- **Single target ratio:** Compose natively at target aspect ratio (`9:16` or `16:9`).
- **Multi-ratio (`16:9` + `9:16` + `1:1`):** Build the `16:9` master with a **center `1:1` title-safe spine** (`x = 420..1500` in `1920x1080`) so headlines and hero action survive cropping. For `9:16`, **re-layout** captions/HUD vertically instead of blind center-cropping text.
- **Captions:**
  - Vertical Shorts/Reels/TikTok: **open (burned-in)** captions inside the caption-safe band (above bottom `400px`, clear of right `140px`), high contrast, `1–2` lines max, `>= 1.0s` dwell on multi-word beats.
  - YouTube Long (`16:9`): upload clean **`.srt` sidecar** alongside clean master (or subtle lower-third inside inner 90%).

---

## 3. Standard FFmpeg Delivery Flags (BT.709 + Faststart)

```powershell
# Standard YouTube / Reels / TikTok H.264 master flags
-c:v libx264 -profile:v high -crf 18 -preset medium -pix_fmt yuv420p `
-colorspace bt709 -color_primaries bt709 -color_trc bt709 `
-c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart
```

---

## 4. Pre-Delivery Gate (Pairs with `qc_render.py` & `ffmpeg-skill/scripts/check.py`)

- [ ] Exact resolution, constant FPS (`24`/`30`/`60` matching package lock), `yuv420p`, `+faststart`.
- [ ] Clean frame `0` and final frame (zero black flash or unloaded font/image).
- [ ] Integrated loudness `-14.0 LUFS` (`-16.5` to `-12.0`), True Peak `<= -1.0 dBTP`, zero clipping.
- [ ] Captions, logos, and key HUD sit strictly outside platform UI danger zones (`delivery_specs/safe-areas.md`).
- [ ] Clean `Project/<N>_project/publish.md` + `thumbnail_*.png` verified under Green-Dollar Whole Package rule.
