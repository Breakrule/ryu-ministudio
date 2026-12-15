#!/usr/bin/env python3
"""Generate v4 full-bleed editorial HyperFrames compositions (16:9 1920x1080 & 9:16 1080x1920)
for Project/1_project — Mengenal Piti Rambang (Kawin Tangkap Sumba, NTT).

v4 Impeccable + 4_ref Craft Upgrade:
- 100% full-bleed flat-geometric editorial vector worlds across ALL 9 scenes (ZERO SaaS cards,
  ZERO macOS windows, ZERO nested cards, ZERO black/heavy outline borders, ZERO eyebrows above headings).
- Self-hosted variable WOFF2 webfonts (Playfair Display + Plus Jakarta Sans) wired cleanly in index.html
  plus active HyperFrames Studio CSS variables (--accent, --gold, --indigo, --sand).
- Symmetric 9:16 optical centering (x = 540px), 1:1 aspect-matched 9:16 backgrounds, >=28px readable floor,
  hardened >=4.5:1 terracotta/emerald video-safe contrast, and gravity-accurate counter-rotated justice scales.
- Clean borderless documentary subtitles (<=47 chars, <=2 short lines) synced to voiceover.mp3 (+1.00s offset).
"""
import json
import shutil
from pathlib import Path

PROJ_ROOT = Path(r"d:\animation\Mini Studio\Project\1_project")
SRC_ROOT = PROJ_ROOT / "src"
FONTS_SRC = PROJ_ROOT / "assets" / "fonts"

# Phrase-synced documentary captions (<=47 chars, <=2 short lines; t_video = t_audio + 1.00s)
CAPTION_CUES = [
    (1.00,   3.35, "Di Pulau Sumba, Nusa Tenggara Timur,"),
    (3.70,   5.40, "ada istilah lama yang memicu"),
    (5.40,   7.10, "perdebatan besar di seluruh Indonesia."),
    (7.85,   9.55, "Orang menyebutnya Piti Rambang,"),
    (9.90,  12.25, "atau lebih dikenal sebagai kawin tangkap."),
    (14.35, 15.70, "Dalam bahasa lokal Sumba Barat"),
    (15.70, 17.00, "dan Sumba Barat Daya,"),
    (17.30, 19.35, "Piti Rambang secara harfiah berarti"),
    (19.35, 21.40, "mengambil atau menarik secara paksa,"),
    (21.85, 23.45, "dikenal juga di sebagian wilayah"),
    (23.45, 24.95, "sebagai Yappa Mawinne."),
    (25.40, 27.60, "Namun sesepuh adat Marapu dan kajian"),
    (27.60, 29.80, "antropologi mencatat perbedaan besar"),
    (29.80, 31.90, "antara tradisi lama dan praktik hari ini."),
    (32.50, 35.40, "Dulu, Piti Rambang bagian dari protokol"),
    (35.40, 38.75, "perjodohan yang disepakati kedua keluarga"),
    (38.75, 42.05, "lengkap dengan tata krama dan belis."),
    (43.35, 45.65, "Bahkan pepatah Sumba mengibaratkan perempuan"),
    (45.65, 47.90, "seperti gori dan pigang —"),
    (47.90, 50.05, "guci dan piring giok yang dijaga penuh hormat."),
    (50.60, 52.45, "Masalah muncul ketika praktik itu"),
    (52.45, 54.25, "bergeser jauh dari akar adatnya."),
    (54.80, 57.55, "Sejak akhir 2019, Juni 2020,"),
    (57.55, 59.80, "hingga terulang 7 September 2023"),
    (59.80, 62.00, "di Sumba Barat Daya,"),
    (62.35, 64.25, "rekaman pengambilan perempuan di ruang publik"),
    (64.25, 66.05, "memicu kegemparan nasional."),
    (66.45, 68.60, "Perempuan dibawa pergi tanpa persetujuan"),
    (68.60, 70.70, "dirinya maupun restu keluarga."),
    (71.15, 73.15, "Sebagian oknum memakainya untuk"),
    (73.15, 75.05, "memotong negosiasi belis atau"),
    (75.05, 76.90, "menekan keluarga lewat rasa malu sosial."),
    (77.30, 82.65, "Tokoh adat Marapu sendiri menegaskan,"),
    (83.10, 85.35, "pemaksaan di jalanan semacam itu"),
    (85.35, 87.55, "membajak nilai leluhur."),
    (87.90, 90.00, "Dari sisi hak asasi manusia dan hukum"),
    (90.00, 91.95, "Indonesia, garis batasnya sangat tegas."),
    (92.25, 94.90, "UU Perkawinan mensyaratkan persetujuan"),
    (94.90, 97.45, "sukarela kedua calon mempelai,"),
    (97.75, 100.05, "sementara UU HAM menjamin kemerdekaan"),
    (100.05, 102.20, "dan rasa aman setiap warga."),
    (102.50, 106.40, "Pelaku pemaksaan dapat dijerat"),
    (106.40, 110.25, "pasal penculikan dalam KUHP,"),
    (110.60, 113.55, "serta Pasal 10 UU No. 12 Tahun 2022"),
    (113.55, 116.45, "tentang TPKS mengenai pemaksaan perkawinan."),
    (116.80, 119.20, "Komnas Perempuan dan pemerintah daerah"),
    (119.20, 121.55, "se-Sumba melalui MoU & deklarasi menegaskan,"),
    (122.00, 124.30, "dalih tradisi tidak bisa membenarkan"),
    (124.30, 126.55, "pelanggaran hukum dan hak perempuan."),
    (126.90, 128.50, "Lalu, apakah kawin tangkap"),
    (128.50, 129.95, "masih relevan di zaman sekarang?"),
    (130.30, 132.10, "Jawabannya jelas: praktik pemaksaan"),
    (132.10, 133.90, "tidak memiliki tempat di masa kini."),
    (134.25, 135.90, "Budaya yang kuat selalu mampu"),
    (135.90, 137.55, "bertumbuh bersama kemanusiaan."),
    (137.85, 139.60, "Menjaga keagungan adat Sumba berarti"),
    (139.60, 141.30, "merawat tenun, musyawarah keluarga,"),
    (141.30, 142.90, "dan penghormatan pada perempuan,"),
    (142.90, 144.45, "memastikan setiap perempuan merdeka"),
    (144.45, 145.95, "menentukan hidup & masa depannya sendiri."),
]

SCENES_META = [
    ("s01",   0.0, 13.0),
    ("s02",  13.0, 12.0),
    ("s03",  25.0, 17.5),
    ("s04",  42.5,  7.7),
    ("s05",  50.2, 16.0),
    ("s06",  66.2, 21.6),
    ("s07",  87.8, 28.7),
    ("s08", 116.5, 10.3),
    ("s09", 126.8, 27.2),
]

FONT_FACES_CSS = """
      @font-face {
        font-family: "Playfair Display";
        font-style: normal;
        font-weight: 700 900;
        font-display: block;
        src: url("assets/fonts/playfair-display-latin.woff2") format("woff2");
      }
      @font-face {
        font-family: "Playfair Display";
        font-style: italic;
        font-weight: 700 900;
        font-display: block;
        src: url("assets/fonts/playfair-display-italic-latin.woff2") format("woff2");
      }
      @font-face {
        font-family: "Plus Jakarta Sans";
        font-style: normal;
        font-weight: 400 800;
        font-display: block;
        src: url("assets/fonts/plus-jakarta-sans-latin.woff2") format("woff2");
      }
"""

def tenun_pattern_svg(pat_id: str, width: int, height: int = 24) -> str:
    """Undistorted repeating Sumba diamond woven band using SVG <pattern> (F17)."""
    return f"""
<svg viewBox="0 0 {width} {height}" width="{width}" height="{height}" style="width:100%;height:{height}px;display:block;" data-layout-ignore>
  <defs>
    <pattern id="{pat_id}" width="72" height="{height}" patternUnits="userSpaceOnUse">
      <rect width="72" height="{height}" fill="#1E2844"/>
      <rect y="2" width="72" height="2" fill="#E3B04B"/>
      <rect y="{height - 4}" width="72" height="2" fill="#E3B04B"/>
      <polygon points="18,{height//2} 28,5 38,{height//2} 28,{height-5}" fill="#B84B32"/>
      <polygon points="54,{height//2} 60,7 66,{height//2} 60,{height-7}" fill="#F6E6CF"/>
    </pattern>
  </defs>
  <rect width="{width}" height="{height}" fill="url(#{pat_id})"/>
</svg>
"""


def make_index_html(w: int, h: int) -> str:
    vars_json = json.dumps([
        {"id": "accent", "type": "color", "label": "Terracotta Accent", "default": "#A23D24"},
        {"id": "gold", "type": "color", "label": "Sumba Gold", "default": "#E3B04B"},
        {"id": "indigo", "type": "color", "label": "Tenun Indigo", "default": "#1E2844"},
        {"id": "sand", "type": "color", "label": "Warm Sand", "default": "#F5E3C8"},
    ])
    scene_hosts = "\n".join(
        f'      <div id="{sid}" class="clip" data-composition-id="{sid}" data-composition-src="compositions/{sid}.html" '
        f'data-start="{st}" data-duration="{dur}" data-track-index="1" data-track-kind="graphics" '
        f'data-width="{w}" data-height="{h}"></div>'
        for sid, st, dur in SCENES_META
    )
    return f"""<!doctype html>
<html lang="id" data-composition-variables='{vars_json}'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width={w}, height={h}" />
    <title>Mengenal Piti Rambang — Sumba, NTT ({w}x{h})</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
{FONT_FACES_CSS}
      :root {{
        --accent: #A23D24;
        --accent-bright: #C85B3E;
        --gold: #E3B04B;
        --indigo: #1E2844;
        --sand: #F5E3C8;
        --ink: #181E30;
        --emerald: #1F5B42;
        --font-display: 'Playfair Display', Georgia, serif;
        --font-sans: 'Plus Jakarta Sans', system-ui, sans-serif;
      }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{
        width: {w}px;
        height: {h}px;
        overflow: hidden;
        background: var(--indigo);
        font-family: var(--font-sans);
        color: var(--ink);
        -webkit-font-smoothing: antialiased;
      }}
      #root {{
        position: relative;
        width: {w}px;
        height: {h}px;
        overflow: hidden;
      }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="154" data-width="{w}" data-height="{h}">
{scene_hosts}
      <div id="captions" class="clip" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="154" data-track-index="2" data-track-kind="captions" data-width="{w}" data-height="{h}" style="z-index: 40;"></div>
      <audio id="master-audio" class="clip" src="assets/master_audio.wav" data-start="0" data-duration="154" data-track-index="3" data-volume="1"></audio>
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


def make_captions_html(w: int, h: int, vert: bool) -> str:
    """Clean borderless documentary subtitles (F9 + User Choice A3), optically centered in 9:16."""
    items = []
    tweens = []
    for idx, (t0, t1, txt) in enumerate(CAPTION_CUES):
        cid = f"cap-{idx:02d}"
        allow_attrs = "data-layout-allow-caption-zone data-layout-allow-safe-zone" if vert else "data-layout-allow-caption-zone"
        items.append(
            f'      <div id="{cid}" class="cap-box" {allow_attrs}>'
            f'<div class="cap-line">{txt}</div></div>'
        )
        fade_out = round(max(t0 + 0.25, t1 - 0.16), 2)
        tweens.append(
            f'      tl.fromTo("#{cid}", {{ opacity: 0, y: 8 }}, {{ opacity: 1, y: 0, duration: 0.18, ease: "power3.out" }}, {t0});\n'
            f'      tl.to("#{cid}", {{ opacity: 0, y: -4, duration: 0.15, ease: "power2.in" }}, {fade_out});'
        )

    # Symmetric optical centering in 9:16 (left 160 / right 160 -> center = 540px!)
    # Positioned cleanly at bottom: 455px (above Reels/TikTok/Shorts UI & below all visual focal areas)
    bottom_px = 455 if vert else 44
    side_px = 160 if vert else 240
    font_px = 29 if vert else 30

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      pointer-events: none;
      font-family: var(--font-sans);
    }}
    .cap-box {{
      position: absolute;
      left: {side_px}px;
      right: {side_px}px;
      bottom: {bottom_px}px;
      display: flex;
      justify-content: center;
      opacity: 0;
    }}
    .cap-line {{
      background: rgba(16, 20, 34, 0.74);
      color: #FFFBF4;
      font-size: {font_px}px;
      font-weight: 600;
      line-height: 1.32;
      text-align: center;
      padding: {"11px 22px" if vert else "10px 26px"};
      border-radius: 10px;
      text-shadow: 0 2px 6px rgba(0, 0, 0, 0.38);
      max-width: {w - side_px * 2}px;
      text-wrap: balance;
    }}
  </style>
  <div id="root" data-composition-id="captions" data-width="{w}" data-height="{h}">
{chr(10).join(items)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
{chr(10).join(tweens)}
    window.__timelines["captions"] = tl;
  </script>
</template>
"""


def make_s01(w: int, h: int, vert: bool) -> str:
    """S01 (0..13s): Full-Bleed Sunlit Sumba Savana + Uma Mbatangu + Lontar Palms + Instant 0.9s Hook (F8, F18, F23)."""
    tenun = tenun_pattern_svg("s01-pat", w, 24)
    if vert:
        sky_svg = """
      <svg id="s01-sky-svg" viewBox="0 0 1080 1040" preserveAspectRatio="xMidYMax slice" data-layout-allow-overflow>
        <circle id="s01-sun" cx="760" cy="240" r="106" fill="#FFF3D6" opacity="0.9"/>
        <circle cx="760" cy="240" r="158" fill="#FDE0B6" opacity="0.28"/>
        <g id="s01-clouds" fill="#FCECD5" opacity="0.86">
          <path d="M40,185 Q115,135 205,162 Q270,125 350,165 Q390,168 395,190 L30,190 Z"/>
          <path d="M635,120 Q715,82 810,108 Q875,80 950,118 L625,126 Z"/>
        </g>
        <g id="s01-birds" fill="#463532" opacity="0.72">
          <path d="M260,295 Q272,282 286,294 Q300,282 312,295 Q298,290 286,299 Q274,290 260,295 Z"/>
          <path d="M335,268 Q345,258 356,267 Q367,258 377,268 Q365,264 356,271 Q347,264 335,268 Z"/>
          <path d="M402,315 Q410,307 419,314 Q428,307 436,315 Q426,312 419,318 Q412,312 402,315 Z"/>
        </g>
        <!-- Faceted Far Savana Hills -->
        <path id="s01-hill-far" d="M-80,580 Q240,425 560,510 T1160,475 L1160,1060 L-80,1060 Z" fill="#D4845E"/>
        <path d="M180,468 Q370,458 560,510 L560,640 L180,640 Z" fill="#BC6A47" opacity="0.55"/>
        <!-- Faceted Mid Green Savana -->
        <g id="s01-hill-mid">
          <path d="M-100,665 Q260,500 620,585 T1180,545 L1180,1060 L-100,1060 Z" fill="#6AA161"/>
          <path d="M240,545 Q440,552 620,585 Q880,620 1120,570 L1120,790 L240,790 Z" fill="#51884E"/>
        </g>
        <!-- Lontar Palms (Sumba botanical signature) -->
        <g id="s01-palms">
          <g transform="translate(115,495)">
            <path d="M0,175 Q8,85 2,0 L12,0 Q20,85 12,175 Z" fill="#5C3B2B"/>
            <path d="M7,4 L-38,-22 L-10,-8 L-48,10 L-8,6 L-28,34 L7,10 L38,34 L18,6 L56,8 L18,-8 L48,-24 Z" fill="#2F5B3D"/>
            <path d="M7,4 L38,34 L18,6 L56,8 L18,-8 L48,-24 Z" fill="#22452E"/>
          </g>
          <g transform="translate(950,470) scale(1.08)">
            <path d="M0,185 Q-8,90 0,0 L10,0 Q2,90 12,185 Z" fill="#5C3B2B"/>
            <path d="M5,4 L-40,-20 L-12,-6 L-48,12 L-10,8 L-28,36 L5,12 L36,36 L16,8 L52,10 L16,-6 L44,-22 Z" fill="#2F5B3D"/>
            <path d="M5,4 L36,36 L16,8 L52,10 L16,-6 L44,-22 Z" fill="#22452E"/>
          </g>
        </g>
        <!-- Detailed Faceted Uma Mbatangu Stilt Houses -->
        <g id="s01-uma-group">
          <g transform="translate(270,470) scale(0.95)">
            <rect x="-52" y="176" width="8" height="32" fill="#46281A"/><rect x="44" y="176" width="8" height="32" fill="#46281A"/>
            <rect x="-18" y="176" width="8" height="32" fill="#3B2115"/><rect x="12" y="176" width="8" height="32" fill="#3B2115"/>
            <rect x="-56" y="132" width="112" height="48" fill="#8C5639"/>
            <rect x="0" y="132" width="56" height="48" fill="#6A3E27"/>
            <polygon points="0,-10 -42,82 -106,138 106,138 42,82" fill="#BA794C"/>
            <polygon points="0,-10 42,82 106,138 0,138" fill="#925634"/>
            <rect x="-10" y="-22" width="20" height="14" rx="2" fill="#6A3E27"/>
            <rect x="-64" y="136" width="128" height="8" fill="#522E1C"/>
          </g>
          <g transform="translate(755,448) scale(1.08)">
            <rect x="-56" y="180" width="9" height="34" fill="#46281A"/><rect x="47" y="180" width="9" height="34" fill="#46281A"/>
            <rect x="-20" y="180" width="9" height="34" fill="#3B2115"/><rect x="13" y="180" width="9" height="34" fill="#3B2115"/>
            <rect x="-62" y="134" width="124" height="52" fill="#8D583B"/>
            <rect x="0" y="134" width="62" height="52" fill="#683C26"/>
            <polygon points="0,-18 -46,82 -118,142 118,142 46,82" fill="#C68454"/>
            <polygon points="0,-18 46,82 118,142 0,142" fill="#9A5C37"/>
            <rect x="-12" y="-30" width="24" height="15" rx="2" fill="#6A3E27"/>
            <rect x="-18" y="148" width="36" height="38" fill="#2A1D1B"/>
            <rect x="-70" y="140" width="140" height="8" fill="#522E1C"/>
          </g>
        </g>
        <!-- Deep Foreground Savana Apron (clean dark cushion behind lower subtitles) -->
        <g id="s01-hill-fg">
          <path d="M-80,750 Q340,660 760,725 T1160,695 L1160,1060 L-80,1060 Z" fill="#366643"/>
          <path d="M-80,825 Q420,765 880,815 T1160,795 L1160,1060 L-80,1060 Z" fill="#264932"/>
          <path d="M-40,930 Q420,900 920,935 T1140,915 L1140,1050 L-40,1050 Z" fill="#1D3827"/>
        </g>
      </svg>
        """
        svg_h = 1140
    else:
        sky_svg = """
      <svg id="s01-sky-svg" viewBox="0 0 1920 840" preserveAspectRatio="xMidYMax slice" data-layout-allow-overflow>
        <circle id="s01-sun" cx="1480" cy="195" r="118" fill="#FFF3D6" opacity="0.9"/>
        <circle cx="1480" cy="195" r="172" fill="#FDE0B6" opacity="0.28"/>
        <g id="s01-clouds" fill="#FCECD5" opacity="0.86">
          <path d="M120,165 Q185,118 270,144 Q330,110 400,148 Q445,148 450,172 L110,172 Z"/>
          <path d="M900,122 Q980,80 1075,105 Q1145,76 1230,112 Q1275,116 1280,136 L890,136 Z"/>
          <path d="M1540,228 Q1605,190 1690,214 Q1745,192 1815,228 Z"/>
        </g>
        <g id="s01-birds" fill="#463532" opacity="0.72">
          <path d="M620,255 Q634,240 650,254 Q666,240 680,255 Q664,250 650,260 Q636,250 620,255 Z"/>
          <path d="M708,224 Q719,212 732,223 Q745,212 756,224 Q743,220 732,228 Q721,220 708,224 Z"/>
          <path d="M785,274 Q794,265 804,273 Q814,265 823,274 Q812,271 804,278 Q796,271 785,274 Z"/>
        </g>
        <path id="s01-hill-far" d="M-80,530 Q280,365 660,450 T1420,400 T2020,465 L2020,860 L-80,860 Z" fill="#D4845E"/>
        <path d="M240,425 Q450,415 660,450 L660,565 L240,565 Z" fill="#BC6A47" opacity="0.55"/>
        <g id="s01-hill-mid">
          <path d="M-100,600 Q310,420 760,525 T1650,480 T2050,560 L2050,860 L-100,860 Z" fill="#6AA161"/>
          <path d="M420,475 Q590,485 760,525 Q1120,570 1420,520 L1420,700 L420,700 Z" fill="#51884E"/>
        </g>
        <g id="s01-palms">
          <g transform="translate(150,425)">
            <path d="M0,195 Q10,95 2,0 L14,0 Q24,95 14,195 Z" fill="#5C3B2B"/>
            <path d="M8,4 L-44,-24 L-12,-8 L-56,12 L-10,8 L-32,40 L8,12 L44,40 L20,8 L64,10 L20,-8 L54,-26 Z" fill="#2F5B3D"/>
            <path d="M8,4 L44,40 L20,8 L64,10 L20,-8 L54,-26 Z" fill="#22452E"/>
          </g>
          <g transform="translate(1785,410) scale(1.06)">
            <path d="M0,195 Q-10,95 0,0 L12,0 Q2,95 14,195 Z" fill="#5C3B2B"/>
            <path d="M6,4 L-44,-22 L-12,-6 L-54,12 L-10,8 L-30,38 L6,12 L42,38 L18,8 L60,10 L18,-6 L52,-24 Z" fill="#2F5B3D"/>
            <path d="M6,4 L42,38 L18,8 L60,10 L18,-6 L52,-24 Z" fill="#22452E"/>
          </g>
        </g>
        <g id="s01-uma-group">
          <g transform="translate(390,378)">
            <rect x="-50" y="176" width="8" height="32" fill="#46281A"/><rect x="42" y="176" width="8" height="32" fill="#46281A"/>
            <rect x="-18" y="176" width="8" height="32" fill="#3B2115"/><rect x="12" y="176" width="8" height="32" fill="#3B2115"/>
            <rect x="-56" y="132" width="112" height="48" fill="#8C5639"/>
            <rect x="0" y="132" width="56" height="48" fill="#6A3E27"/>
            <polygon points="0,-10 -44,84 -108,140 108,140 44,84" fill="#BA794C"/>
            <polygon points="0,-10 44,84 108,140 0,140" fill="#925634"/>
            <rect x="-10" y="-22" width="20" height="14" rx="2" fill="#6A3E27"/>
            <rect x="-64" y="138" width="128" height="8" fill="#522E1C"/>
          </g>
          <g transform="translate(1310,330) scale(1.22)">
            <rect x="-56" y="180" width="9" height="34" fill="#46281A"/><rect x="47" y="180" width="9" height="34" fill="#46281A"/>
            <rect x="-20" y="180" width="9" height="34" fill="#3B2115"/><rect x="13" y="180" width="9" height="34" fill="#3B2115"/>
            <rect x="-62" y="134" width="124" height="52" fill="#8D583B"/>
            <rect x="0" y="134" width="62" height="52" fill="#683C26"/>
            <polygon points="0,-18 -46,82 -118,142 118,142 46,82" fill="#C68454"/>
            <polygon points="0,-18 46,82 118,142 0,142" fill="#9A5C37"/>
            <rect x="-12" y="-30" width="24" height="15" rx="2" fill="#6A3E27"/>
            <rect x="-18" y="148" width="36" height="38" fill="#2A1D1B"/>
            <rect x="-70" y="140" width="140" height="8" fill="#522E1C"/>
          </g>
          <g transform="translate(1625,405) scale(0.8)">
            <rect x="-50" y="130" width="100" height="50" fill="#7C4D34"/>
            <polygon points="0,-8 -42,82 -102,136 102,136 42,82" fill="#AC6E45"/>
            <polygon points="0,-8 42,82 102,136 0,136" fill="#844F30"/>
          </g>
        </g>
        <g id="s01-hill-fg">
          <path d="M-80,690 Q440,575 980,655 T2020,620 L2020,860 L-80,860 Z" fill="#366643"/>
          <path d="M-80,745 Q520,685 1120,745 T2020,720 L2020,860 L-80,860 Z" fill="#264932"/>
          <path d="M-40,800 Q580,765 1240,805 T1980,782 L1980,850 L-40,850 Z" fill="#1D3827"/>
        </g>
      </svg>
        """
        svg_h = 840

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: linear-gradient(180deg, #E28F62 0%, #F2BE91 40%, #FBE2C3 76%, #EFD1AD 100%);
      font-family: var(--font-sans);
    }}
    #s01-scene {{ position: absolute; inset: 0; }}
    #s01-sky-svg {{ position: absolute; left: 0; bottom: 0; width: 100%; height: {svg_h}px; }}
    #s01-tenun-top {{ position: absolute; left: 0; top: {"252px" if vert else "0"}; width: 100%; height: 24px; opacity: 0.94; }}
    #s01-hook-wrap {{
      position: absolute;
      left: {"196px" if vert else "130px"};
      right: {"196px" if vert else "620px"};
      top: {"320px" if vert else "112px"};
      text-align: {"center" if vert else "left"};
    }}
    #s01-hook-title {{
      font-family: var(--font-display);
      font-size: {"64px" if vert else "76px"};
      font-weight: 900;
      color: var(--ink);
      line-height: 1.08;
      letter-spacing: -0.02em;
      text-wrap: balance;
      opacity: 0;
    }}
    #s01-hook-sub {{
      margin-top: 18px;
      font-size: {"30px" if vert else "32px"};
      font-weight: 600;
      color: #462319;
      line-height: 1.38;
      text-wrap: balance;
      opacity: 0;
    }}
    #s01-title-wrap {{
      position: absolute;
      left: {"196px" if vert else "130px"};
      right: {"196px" if vert else "560px"};
      top: {"315px" if vert else "108px"};
      text-align: {"center" if vert else "left"};
    }}
    #s01-title {{
      font-family: var(--font-display);
      font-size: {"92px" if vert else "118px"};
      font-weight: 900;
      color: var(--ink);
      line-height: 1.02;
      letter-spacing: -0.025em;
      text-wrap: balance;
      opacity: 0;
    }}
    #s01-sub-tag {{
      display: inline-block;
      margin-top: 24px;
      background: var(--accent);
      color: #FFFBF4;
      font-family: var(--font-sans);
      font-size: {"30px" if vert else "32px"};
      font-weight: 800;
      padding: 13px 28px;
      border-radius: 10px;
      letter-spacing: 0.04em;
      opacity: 0;
    }}
  </style>
  <div id="root" data-composition-id="s01" data-width="{w}" data-height="{h}">
    <div id="s01-scene">
{sky_svg}
      <div id="s01-tenun-top" data-layout-ignore>{tenun}</div>
      <!-- Instant 0.9s opening editorial hook (F8), dissolves cleanly into Piti Rambang at 7.1s -->
      <div id="s01-hook-wrap">
        <h1 id="s01-hook-title">Pulau Sumba, NTT</h1>
        <p id="s01-hook-sub">Sebuah istilah lama yang memicu perdebatan besar di seluruh Indonesia.</p>
      </div>
      <!-- Main title beat locked to VO 7.6s -->
      <div id="s01-title-wrap">
        <h1 id="s01-title">Piti Rambang</h1>
        <div id="s01-sub-tag">Tradisi Kawin Tangkap</div>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s01-clouds", {{ x: -24 }}, {{ x: 72, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-birds", {{ x: -40, y: 12 }}, {{ x: 165, y: -24, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-hill-far", {{ x: -16 }}, {{ x: 18, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-hill-mid", {{ x: 16 }}, {{ x: -34, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-palms", {{ x: 18 }}, {{ x: -36, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-uma-group", {{ x: 20 }}, {{ x: -40, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-hill-fg", {{ x: 24 }}, {{ x: -54, duration: 13.0, ease: "none" }}, 0);
    tl.fromTo("#s01-sun", {{ y: 20, scale: 0.94 }}, {{ y: -12, scale: 1.05, duration: 13.0, ease: "power1.out" }}, 0);
    // Immediate 0.8s hook!
    tl.fromTo("#s01-hook-title", {{ opacity: 0, y: 22 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "expo.out" }}, 0.8);
    tl.fromTo("#s01-hook-sub", {{ opacity: 0, y: 14 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 3.5);
    tl.to("#s01-hook-wrap", {{ opacity: 0, y: -16, duration: 0.45, ease: "power2.in" }}, 6.95);
    // Title beat at 7.5s
    tl.fromTo("#s01-title", {{ opacity: 0, y: 30, filter: "blur(6px)" }}, {{ opacity: 1, y: 0, filter: "blur(0px)", duration: 0.55, ease: "expo.out" }}, 7.45);
    tl.fromTo("#s01-sub-tag", {{ opacity: 0, y: 16, scale: 0.94 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "back.out(1.3)" }}, 9.75);
    window.__timelines["s01"] = tl;
  </script>
</template>
"""


def make_s02(w: int, h: int, vert: bool) -> str:
    """S02 (13..25s, local 0..12s): Full-Bleed Savu Sea Archipelago Map + Borderless Editorial Definitions (F2, F6, F14, F16)."""
    if vert:
        map_svg = """
    <svg id="s02-sea-bg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <rect width="1080" height="1920" fill="#CFE2E6"/>
      <g id="s02-waves" stroke="#B7D2D9" stroke-width="5" fill="none">
        <path d="M-40,340 Q180,316 400,340 T840,340 T1140,340"/>
        <path d="M-40,780 Q210,756 460,780 T960,780 T1160,780"/>
        <path d="M-40,1260 Q180,1236 400,1260 T840,1260 T1140,1260"/>
        <path d="M-40,1640 Q210,1616 460,1640 T960,1640 T1160,1640"/>
      </g>
      <!-- Sculpted Full-Width Pulau Sumba centered around y=580 (All 4 Kabupaten clearly drawn!) -->
      <g id="s02-island" transform="translate(80, 415) scale(1.12)">
        <ellipse cx="410" cy="245" rx="375" ry="118" fill="#A9C7CE" opacity="0.52"/>
        <!-- Sumba Timur -->
        <path d="M445,130 L590,105 L710,170 L750,275 L665,330 L535,310 L445,235 Z" fill="#6F9D63"/>
        <path d="M535,215 L710,170 L750,275 L665,330 L535,310 Z" fill="#598550"/>
        <!-- Sumba Tengah -->
        <path d="M330,120 L445,130 L445,235 L345,245 L305,190 Z" fill="#89B374"/>
        <!-- Sumba Barat (Active Focus) -->
        <path d="M210,130 L330,120 L305,190 L345,245 L235,250 L185,190 Z" fill="#C25134"/>
        <!-- Sumba Barat Daya (Active Focus) -->
        <path d="M95,145 L210,130 L185,190 L235,250 L130,240 L72,190 Z" fill="#9E3A22"/>
        <g id="s02-pin-sw" transform="translate(150,183)">
          <circle r="30" fill="#E3B04B" opacity="0.45"/>
          <circle r="11" fill="#FFFBF4"/><circle r="6" fill="#1E2844"/>
        </g>
        <g id="s02-pin-w" transform="translate(262,181)">
          <circle r="30" fill="#E3B04B" opacity="0.45"/>
          <circle r="11" fill="#FFFBF4"/><circle r="6" fill="#1E2844"/>
        </g>
        <!-- Crisp high-contrast labels >= 28px visual equivalent -->
        <text x="155" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="25" fill="#7D2915">Sumba Barat Daya</text>
        <line x1="150" y1="108" x2="150" y2="160" stroke="#7D2915" stroke-width="3"/>
        <text x="275" y="302" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="25" fill="#7D2915">Sumba Barat</text>
        <line x1="268" y1="274" x2="262" y2="202" stroke="#7D2915" stroke-width="3"/>
        <text x="415" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#1D442B">Sumba Tengah</text>
        <line x1="395" y1="106" x2="385" y2="150" stroke="#1D442B" stroke-width="3"/>
        <text x="615" y="242" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="25" fill="#FFFBF4">Sumba Timur</text>
      </g>
    </svg>
        """
        layout_css = """
    #s02-head {
      position: absolute; left: 196px; right: 196px; top: 300px; text-align: center;
    }
    #s02-terms {
      position: absolute; left: 196px; right: 196px; top: 825px;
      display: flex; flex-direction: column; gap: 28px;
    }
        """
    else:
        map_svg = """
    <svg id="s02-sea-bg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <rect width="1920" height="1080" fill="#CFE2E6"/>
      <g id="s02-waves" stroke="#B7D2D9" stroke-width="5" fill="none">
        <path d="M-60,190 Q240,165 540,190 T1140,190 T1980,190"/>
        <path d="M-60,520 Q280,496 620,520 T1300,520 T1980,520"/>
        <path d="M-60,860 Q240,836 540,860 T1140,860 T1980,860"/>
      </g>
      <!-- Sculpted Editorial Pulau Sumba on Left Sea Horizon (Zero white card box!) -->
      <g id="s02-island" transform="translate(80, 260) scale(1.26)">
        <ellipse cx="415" cy="242" rx="380" ry="122" fill="#A9C7CE" opacity="0.52"/>
        <path d="M445,130 L590,105 L710,170 L750,275 L665,330 L535,310 L445,235 Z" fill="#6F9D63"/>
        <path d="M535,215 L710,170 L750,275 L665,330 L535,310 Z" fill="#598550"/>
        <path d="M330,120 L445,130 L445,235 L345,245 L305,190 Z" fill="#89B374"/>
        <path d="M210,130 L330,120 L305,190 L345,245 L235,250 L185,190 Z" fill="#C25134"/>
        <path d="M95,145 L210,130 L185,190 L235,250 L130,240 L72,190 Z" fill="#9E3A22"/>
        <g id="s02-pin-sw" transform="translate(150,183)">
          <circle r="28" fill="#E3B04B" opacity="0.45"/>
          <circle r="11" fill="#FFFBF4"/><circle r="6" fill="#1E2844"/>
        </g>
        <g id="s02-pin-w" transform="translate(262,181)">
          <circle r="28" fill="#E3B04B" opacity="0.45"/>
          <circle r="11" fill="#FFFBF4"/><circle r="6" fill="#1E2844"/>
        </g>
        <text x="155" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#7D2915">Sumba Barat Daya</text>
        <line x1="150" y1="108" x2="150" y2="160" stroke="#7D2915" stroke-width="3"/>
        <text x="275" y="302" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#7D2915">Sumba Barat</text>
        <line x1="268" y1="274" x2="262" y2="202" stroke="#7D2915" stroke-width="3"/>
        <text x="415" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="23" fill="#1D442B">Sumba Tengah</text>
        <line x1="395" y1="106" x2="385" y2="150" stroke="#1D442B" stroke-width="3"/>
        <text x="615" y="242" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Timur</text>
      </g>
    </svg>
        """
        layout_css = """
    #s02-head {
      position: absolute; left: 110px; top: 82px; text-align: left;
    }
    #s02-terms {
      position: absolute; left: 1140px; right: 110px; top: 200px;
      display: flex; flex-direction: column; gap: 44px;
    }
        """

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #CFE2E6;
      font-family: var(--font-sans);
    }}
    #s02-sea-bg {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
    {layout_css}
    #s02-title {{
      font-family: var(--font-display);
      font-size: {"56px" if vert else "62px"};
      font-weight: 900;
      color: var(--ink);
      line-height: 1.08;
      text-wrap: balance;
      opacity: 0;
    }}
    .s02-entry {{
      padding-top: 22px;
      border-top: 3px solid rgba(30, 40, 68, 0.28);
      opacity: 0;
    }}
    .s02-term {{
      font-family: var(--font-display);
      font-size: {"48px" if vert else "54px"};
      font-weight: 900;
      color: var(--accent);
      line-height: 1.08;
      margin-bottom: 10px;
    }}
    .s02-entry.alt .s02-term {{ color: var(--indigo); }}
    .s02-region {{
      font-size: 28px;
      font-weight: 700;
      color: #2B4250;
      margin-bottom: 8px;
    }}
    .s02-desc {{
      font-size: 30px;
      font-weight: 500;
      line-height: 1.38;
      color: var(--ink);
    }}
  </style>
  <div id="root" data-composition-id="s02" data-width="{w}" data-height="{h}">
{map_svg}
    <div id="s02-head" data-hold>
      <h2 id="s02-title">Pulau Sumba, NTT</h2>
    </div>
    <div id="s02-terms">
      <div id="s02-entry-1" class="s02-entry">
        <div class="s02-term">Piti Rambang</div>
        <div class="s02-region">Sumba Barat &amp; Sumba Barat Daya</div>
        <div class="s02-desc">Harfiah: <strong>mengambil</strong> atau <strong>menarik paksa</strong>.</div>
      </div>
      <div id="s02-entry-2" class="s02-entry alt">
        <div class="s02-term">Yappa Mawinne</div>
        <div class="s02-region">Wilayah Anakalang</div>
        <div class="s02-desc">Harfiah: <strong>menangkap perempuan</strong>.</div>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s02-title", {{ opacity: 0, y: 18 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "expo.out" }}, 0.25);
    tl.fromTo("#s02-head", {{ y: 4 }}, {{ y: -6, duration: 11.2, ease: "none" }}, 0.4);
    tl.fromTo("#s02-waves", {{ x: -20 }}, {{ x: 24, duration: 11.6, ease: "none" }}, 0.2);
    tl.fromTo("#s02-pin-sw", {{ scale: 0, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }}, 1.2);
    tl.fromTo("#s02-pin-w", {{ scale: 0, opacity: 0 }}, {{ scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.6)" }}, 1.8);
    tl.fromTo("#s02-entry-1", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "power4.out" }}, 3.8);
    tl.fromTo("#s02-entry-2", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "power4.out" }}, 8.3);
    window.__timelines["s02"] = tl;
  </script>
</template>
"""


def make_s03(w: int, h: int, vert: bool) -> str:
    """S03 (25..42.5s, local 0..17.5s): Full-Bleed Uma Mbatangu Veranda (4_ref Row 2 DNA!) + Sculpted Elders (F7, F15, F20)."""
    if vert:
        veranda_svg = """
    <svg id="s03-bg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <!-- Full-bleed warm terracotta veranda wall + lower editorial clay panel -->
      <rect width="1080" height="1920" fill="#B66B47"/>
      <rect width="1080" height="840" fill="#D48D64"/>
      <!-- Sunlit timber window looking onto Sumba hills -->
      <rect x="190" y="295" width="700" height="320" fill="#FBE0BC"/>
      <path d="M190,540 Q390,465 610,520 T890,490 L890,615 L190,615 Z" fill="#6AA161"/>
      <path d="M460,505 Q640,518 890,490 L890,615 L460,615 Z" fill="#4E854B"/>
      <rect x="190" y="295" width="700" height="20" fill="#633522"/>
      <rect x="530" y="295" width="16" height="320" fill="#633522"/>
      <rect x="190" y="600" width="700" height="20" fill="#522B1A"/>
      <!-- Diagonal golden sunbeam -->
      <polygon id="s03-sunbeam" points="190,620 890,620 1020,1080 60,1080" fill="#F9CE9C" opacity="0.24"/>
      <!-- Timber floor band -->
      <rect y="775" width="1080" height="1145" fill="#EED2B0"/>
      <rect y="775" width="1080" height="14" fill="#6B3A24"/>
      <!-- Left Faceted Sumba Elder (Sculpted profile with jaw, ear, nose plane, brows, calm expression) -->
      <g id="s03-fam-left" transform="translate(275,540)">
        <rect x="-62" y="145" width="118" height="100" rx="10" fill="#573120"/>
        <!-- Draped Tenun Indigo + Terracotta Shoulder -->
        <path d="M-58,82 Q-8,66 48,86 L62,215 L-66,215 Z" fill="#1E2844"/>
        <path d="M-12,78 L48,86 L56,174 L-8,174 Z" fill="#A84026"/>
        <rect x="-60" y="144" width="118" height="12" fill="#E3B04B"/>
        <!-- Neck + shadow triangle -->
        <rect x="-13" y="42" width="28" height="44" fill="#B97855"/>
        <polygon points="-13,42 15,42 15,68 -6,54" fill="#8E5438"/>
        <!-- Sculpted Head Three-Quarter Right -->
        <path d="M-32,-26 C-12,-40 22,-36 34,-12 C40,4 38,26 28,40 C16,54 -10,56 -26,42 C-38,28 -40,-8 -32,-26 Z" fill="#C98762"/>
        <!-- Cheek / jaw shadow facet -->
        <path d="M-32,-26 C-40,-8 -38,28 -26,42 C-14,52 4,54 14,48 C-6,44 -16,24 -16,-6 Z" fill="#AC6B4B"/>
        <!-- Nose bridge shadow -->
        <polygon points="16,-6 24,14 14,16" fill="#9E5E40"/>
        <!-- Ear -->
        <ellipse cx="-26" cy="10" rx="7" ry="12" fill="#B97855"/>
        <!-- Calm Brow, Eye & Dignified Closed Mouth -->
        <rect x="4" y="-4" width="18" height="4" rx="2" fill="#3B2B29"/>
        <ellipse cx="14" cy="6" rx="4.5" ry="3.5" fill="#1D2233"/>
        <path d="M8,28 Q16,31 24,27" stroke="#6E3926" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <!-- Traditional Sumba Indigo-Gold Headcloth -->
        <path d="M-36,-10 Q0,-30 38,-14 L34,-34 Q0,-48 -34,-32 Z" fill="#1E2844"/>
        <rect x="-34" y="-22" width="68" height="7" fill="#E3B04B"/>
        <!-- Natural bent forearm toward table -->
        <path d="M36,106 L125,134 L120,152 L28,130 Z" fill="#C4825E"/>
        <ellipse cx="128" cy="143" rx="14" ry="10" fill="#B97855"/>
      </g>
      <!-- Right Faceted Sumba Elder (Mirrored three-quarter left) -->
      <g id="s03-fam-right" transform="translate(805,540)">
        <rect x="-56" y="145" width="118" height="100" rx="10" fill="#573120"/>
        <path d="M-48,86 Q8,66 58,82 L66,215 L-62,215 Z" fill="#963924"/>
        <path d="M-48,86 L12,78 L8,174 L-56,174 Z" fill="#233252"/>
        <rect x="-58" y="144" width="118" height="12" fill="#E3B04B"/>
        <rect x="-15" y="42" width="28" height="44" fill="#B97855"/>
        <polygon points="-15,42 13,42 6,54 -15,68" fill="#8E5438"/>
        <path d="M32,-26 C12,-40 -22,-36 -34,-12 C-40,4 -38,26 -28,40 C-16,54 10,56 26,42 C38,28 40,-8 32,-26 Z" fill="#C98762"/>
        <path d="M32,-26 C40,-8 38,28 26,42 C14,52 -4,54 -14,48 C6,44 16,24 16,-6 Z" fill="#AC6B4B"/>
        <polygon points="-16,-6 -24,14 -14,16" fill="#9E5E40"/>
        <ellipse cx="26" cy="10" rx="7" ry="12" fill="#B97855"/>
        <rect x="-22" y="-4" width="18" height="4" rx="2" fill="#3B2B29"/>
        <ellipse cx="-14" cy="6" rx="4.5" ry="3.5" fill="#1D2233"/>
        <path d="M-8,28 Q-16,31 -24,27" stroke="#6E3926" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M-34,-14 Q0,-46 36,-10 L32,-30 Q0,-48 -32,-30 Z" fill="#2C2528"/>
        <path d="M-36,106 L-125,134 L-120,152 L-28,130 Z" fill="#C4825E"/>
        <ellipse cx="-128" cy="143" rx="14" ry="10" fill="#B97855"/>
      </g>
      <!-- Council Table with Sirih-Pinang & Golden Mamuli -->
      <g id="s03-table" transform="translate(540,680)">
        <rect x="-155" y="0" width="310" height="24" rx="6" fill="#5C3220"/>
        <rect x="-125" y="24" width="22" height="90" fill="#462517"/>
        <rect x="103" y="24" width="22" height="90" fill="#462517"/>
        <rect x="-108" y="-24" width="88" height="24" rx="4" fill="#1E2844"/>
        <rect x="-108" y="-14" width="88" height="5" fill="#E3B04B"/>
        <ellipse cx="6" cy="-7" rx="44" ry="11" fill="#D9A34A"/>
        <path d="M-22,-9 Q6,-34 34,-9 Z" fill="#4C824A"/>
        <g id="s03-mamuli" transform="translate(86,-40)">
          <circle r="28" fill="#E3B04B" opacity="0.24"/>
          <path d="M0,-20 C16,-20 22,-6 13,9 L5,18 L-5,18 L-13,9 C-22,-6 -16,-20 0,-20 Z" fill="#E3B04B"/>
          <circle cx="0" cy="-2" r="6" fill="#5C3220"/>
        </g>
      </g>
    </svg>
        """
        copy_css = """
    #s03-copy {
      position: absolute; left: 196px; right: 196px; top: 825px;
      display: flex; flex-direction: column; gap: 18px;
    }
        """
    else:
        veranda_svg = """
    <svg id="s03-bg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <!-- Full-bleed terracotta veranda left + sunlit warm-sand wall plane right -->
      <rect width="1920" height="1080" fill="#B86E4A"/>
      <rect width="1140" height="650" fill="#D48D64"/>
      <rect x="1120" y="0" width="800" height="1080" fill="#F2DEC1"/>
      <rect x="1116" y="0" width="12" height="1080" fill="#7D452B"/>
      <!-- Sunlit Window to Sumba Hills -->
      <rect x="160" y="88" width="760" height="365" fill="#FBE0BC"/>
      <path d="M160,368 Q390,285 620,348 T920,315 L920,453 L160,453 Z" fill="#6AA161"/>
      <path d="M460,328 Q660,340 920,315 L920,453 L460,453 Z" fill="#4E854B"/>
      <rect x="160" y="88" width="760" height="22" fill="#633522"/>
      <rect x="532" y="88" width="18" height="365" fill="#633522"/>
      <rect x="160" y="436" width="760" height="22" fill="#522B1A"/>
      <!-- Diagonal Golden Sunbeam -->
      <polygon id="s03-sunbeam" points="160,458 920,458 1080,1080 40,1080" fill="#F9CE9C" opacity="0.24"/>
      <!-- Warm Timber Floor -->
      <rect y="715" width="1120" height="365" fill="#824A30"/>
      <rect y="715" width="1120" height="16" fill="#633522"/>
      <!-- Left Sculpted Elder -->
      <g id="s03-fam-left" transform="translate(270,435) scale(1.18)">
        <rect x="-62" y="145" width="118" height="130" rx="10" fill="#573120"/>
        <path d="M-58,82 Q-8,66 48,86 L62,220 L-66,220 Z" fill="#1E2844"/>
        <path d="M-12,78 L48,86 L56,174 L-8,174 Z" fill="#A84026"/>
        <rect x="-60" y="144" width="118" height="12" fill="#E3B04B"/>
        <rect x="-13" y="42" width="28" height="44" fill="#B97855"/>
        <polygon points="-13,42 15,42 15,68 -6,54" fill="#8E5438"/>
        <path d="M-32,-26 C-12,-40 22,-36 34,-12 C40,4 38,26 28,40 C16,54 -10,56 -26,42 C-38,28 -40,-8 -32,-26 Z" fill="#C98762"/>
        <path d="M-32,-26 C-40,-8 -38,28 -26,42 C-14,52 4,54 14,48 C-6,44 -16,24 -16,-6 Z" fill="#AC6B4B"/>
        <polygon points="16,-6 24,14 14,16" fill="#9E5E40"/>
        <ellipse cx="-26" cy="10" rx="7" ry="12" fill="#B97855"/>
        <rect x="4" y="-4" width="18" height="4" rx="2" fill="#3B2B29"/>
        <ellipse cx="14" cy="6" rx="4.5" ry="3.5" fill="#1D2233"/>
        <path d="M8,28 Q16,31 24,27" stroke="#6E3926" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M-36,-10 Q0,-30 38,-14 L34,-34 Q0,-48 -34,-32 Z" fill="#1E2844"/>
        <rect x="-34" y="-22" width="68" height="7" fill="#E3B04B"/>
        <path d="M36,106 L128,134 L122,152 L28,130 Z" fill="#C4825E"/>
        <ellipse cx="130" cy="143" rx="14" ry="10" fill="#B97855"/>
      </g>
      <!-- Right Sculpted Elder -->
      <g id="s03-fam-right" transform="translate(835,435) scale(1.18)">
        <rect x="-56" y="145" width="118" height="130" rx="10" fill="#573120"/>
        <path d="M-48,86 Q8,66 58,82 L66,220 L-62,220 Z" fill="#963924"/>
        <path d="M-48,86 L12,78 L8,174 L-56,174 Z" fill="#233252"/>
        <rect x="-58" y="144" width="118" height="12" fill="#E3B04B"/>
        <rect x="-15" y="42" width="28" height="44" fill="#B97855"/>
        <polygon points="-15,42 13,42 6,54 -15,68" fill="#8E5438"/>
        <path d="M32,-26 C12,-40 -22,-36 -34,-12 C-40,4 -38,26 -28,40 C-16,54 10,56 26,42 C38,28 40,-8 32,-26 Z" fill="#C98762"/>
        <path d="M32,-26 C40,-8 38,28 26,42 C14,52 -4,54 -14,48 C6,44 16,24 16,-6 Z" fill="#AC6B4B"/>
        <polygon points="-16,-6 -24,14 -14,16" fill="#9E5E40"/>
        <ellipse cx="26" cy="10" rx="7" ry="12" fill="#B97855"/>
        <rect x="-22" y="-4" width="18" height="4" rx="2" fill="#3B2B29"/>
        <ellipse cx="-14" cy="6" rx="4.5" ry="3.5" fill="#1D2233"/>
        <path d="M-8,28 Q-16,31 -24,27" stroke="#6E3926" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        <path d="M-34,-14 Q0,-46 36,-10 L32,-30 Q0,-48 -32,-30 Z" fill="#2C2528"/>
        <path d="M-36,106 L-128,134 L-122,152 L-28,130 Z" fill="#C4825E"/>
        <ellipse cx="-130" cy="143" rx="14" ry="10" fill="#B97855"/>
      </g>
      <!-- Council Table -->
      <g id="s03-table" transform="translate(552,618) scale(1.12)">
        <rect x="-155" y="0" width="310" height="24" rx="6" fill="#5C3220"/>
        <rect x="-125" y="24" width="22" height="175" fill="#462517"/>
        <rect x="103" y="24" width="22" height="175" fill="#462517"/>
        <rect x="-108" y="-24" width="88" height="24" rx="4" fill="#1E2844"/>
        <rect x="-108" y="-14" width="88" height="5" fill="#E3B04B"/>
        <ellipse cx="6" cy="-7" rx="44" ry="11" fill="#D9A34A"/>
        <path d="M-22,-9 Q6,-34 34,-9 Z" fill="#4C824A"/>
        <g id="s03-mamuli" transform="translate(86,-40)">
          <circle r="28" fill="#E3B04B" opacity="0.24"/>
          <path d="M0,-20 C16,-20 22,-6 13,9 L5,18 L-5,18 L-13,9 C-22,-6 -16,-20 0,-20 Z" fill="#E3B04B"/>
          <circle cx="0" cy="-2" r="6" fill="#5C3220"/>
        </g>
      </g>
    </svg>
        """
        copy_css = """
    #s03-copy {
      position: absolute; left: 1185px; right: 95px; top: 115px;
      display: flex; flex-direction: column; gap: 22px;
    }
        """

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #B86E4A;
      font-family: var(--font-sans);
    }}
    #s03-bg {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
    {copy_css}
    #s03-heading {{
      font-family: var(--font-display);
      font-size: {"52px" if vert else "62px"};
      font-weight: 900;
      line-height: 1.06;
      color: var(--ink);
      text-wrap: balance;
      opacity: 0;
    }}
    #s03-lead {{
      font-size: {"28px" if vert else "30px"};
      font-weight: 500;
      line-height: 1.4;
      color: #3E271E;
      opacity: 0;
    }}
    .s03-row {{
      padding-top: {"14px" if vert else "18px"};
      border-top: 2px solid rgba(56, 30, 18, 0.22);
      opacity: 0;
    }}
    .s03-row strong {{
      display: block;
      font-family: var(--font-display);
      font-size: {"34px" if vert else "38px"};
      font-weight: 900;
      color: var(--accent);
      margin-bottom: 4px;
    }}
    .s03-row span {{
      font-size: 28px;
      font-weight: 500;
      color: var(--ink);
      line-height: 1.34;
    }}
  </style>
  <div id="root" data-composition-id="s03" data-width="{w}" data-height="{h}">
{veranda_svg}
    <div id="s03-copy" data-hold>
      <h2 id="s03-heading">Protokol Adat Asli</h2>
      <p id="s03-lead">Tradisi lama <em>Marapu</em> (kepercayaan leluhur Sumba) berdiri di atas musyawarah terhormat.</p>
      <div id="s03-p1" class="s03-row">
        <strong>Kesepakatan Keluarga</strong>
        <span>Restu kedua keluarga besar sebelum peminangan.</span>
      </div>
      <div id="s03-p2" class="s03-row">
        <strong>Tata Krama Marapu</strong>
        <span>Etika adat dan martabat perempuan dijaga.</span>
      </div>
      <div id="s03-p3" class="s03-row">
        <strong>Rencana Belis</strong>
        <span>Kesepakatan mahar adat secara terbuka.</span>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s03-sunbeam", {{ opacity: 0.16, x: -24 }}, {{ opacity: 0.34, x: 24, duration: 17.0, ease: "none" }}, 0.2);
    tl.fromTo("#s03-copy", {{ y: 6 }}, {{ y: -6, duration: 16.5, ease: "none" }}, 0.4);
    tl.fromTo("#s03-fam-left", {{ x: {245 if vert else 235} }}, {{ x: {275 if vert else 270}, duration: 0.9, ease: "power3.out" }}, 0.25);
    tl.fromTo("#s03-fam-right", {{ x: {835 if vert else 870} }}, {{ x: {805 if vert else 835}, duration: 0.9, ease: "power3.out" }}, 0.25);
    tl.fromTo("#s03-heading", {{ opacity: 0, y: 18 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }}, 0.45);
    tl.fromTo("#s03-lead", {{ opacity: 0, y: 14 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 1.15);
    tl.fromTo("#s03-p1", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 7.1);
    tl.fromTo("#s03-p2", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 10.1);
    tl.fromTo("#s03-p3", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 13.0);
    tl.fromTo("#s03-mamuli", {{ scale: 0.88 }}, {{ scale: 1.08, duration: 3.2, ease: "power2.inOut" }}, 13.2);
    window.__timelines["s03"] = tl;
  </script>
</template>
"""


def make_s04(w: int, h: int, vert: bool) -> str:
    """S04 (42.5..50.2s, local 0..7.7s): Monumental Apricot Cyclorama Pedestal — Gori & Pigang (F3 FIXED!)."""
    # ZERO text inside SVG; grounded floor shadows strictly below vessels; HTML labels >= 28-44px below shadows!
    stage_css = (
        """
    #s04-stage {
      position: absolute; left: 196px; right: 196px; top: 445px;
      display: flex; flex-direction: row; justify-content: space-between; gap: 36px;
    }
    .s04-col { flex: 1; display: flex; flex-direction: column; align-items: center; }
    .s04-art { width: 310px; height: 340px; }
        """
        if vert
        else """
    #s04-stage {
      position: absolute; left: 320px; right: 320px; top: 215px;
      display: flex; flex-direction: row; justify-content: space-around; gap: 90px;
    }
    .s04-col { flex: 1; display: flex; flex-direction: column; align-items: center; }
    .s04-art { width: 420px; height: 430px; }
        """
    )
    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: linear-gradient(180deg, #FBE7CB 0%, #F2CBA2 64%, #DFAB7D 64%, #D39666 100%);
      font-family: var(--font-sans);
    }}
    #s04-header {{
      position: absolute;
      left: {"196px" if vert else "220px"};
      right: {"196px" if vert else "220px"};
      top: {"305px" if vert else "76px"};
      text-align: center;
    }}
    #s04-title {{
      font-family: var(--font-display);
      font-size: {"68px" if vert else "78px"};
      font-weight: 900;
      color: var(--ink);
      line-height: 1.04;
      text-wrap: balance;
      opacity: 0;
    }}
    {stage_css}
    .s04-name {{
      margin-top: 12px;
      font-family: var(--font-display);
      font-size: {"42px" if vert else "46px"};
      font-weight: 900;
      color: var(--ink);
      text-align: center;
      opacity: 0;
    }}
    .s04-sub {{
      margin-top: 4px;
      font-size: 28px;
      font-weight: 600;
      color: #4D2A1C;
      text-align: center;
      opacity: 0;
    }}
    #s04-col-p .s04-sub {{ color: #194732; }}
    #s04-quote {{
      position: absolute;
      left: {"196px" if vert else "240px"};
      right: {"196px" if vert else "240px"};
      top: {"1045px" if vert else "835px"};
      text-align: center;
      font-family: var(--font-display);
      font-style: italic;
      font-size: {"34px" if vert else "36px"};
      font-weight: 700;
      color: #16402D;
      text-wrap: balance;
      opacity: 0;
    }}
  </style>
  <div id="root" data-composition-id="s04" data-width="{w}" data-height="{h}">
    <div id="s04-header">
      <h2 id="s04-title">Gori &amp; Pigang</h2>
    </div>

    <div id="s04-stage" data-hold>
      <div id="s04-col-g" class="s04-col">
        <div class="s04-art">
          <svg viewBox="0 0 400 420" style="width:100%;height:100%;display:block;" data-layout-ignore>
            <ellipse cx="200" cy="390" rx="135" ry="20" fill="#B2784F" opacity="0.52"/>
            <g id="s04-gori" transform="translate(200,205)">
              <circle r="142" fill="#FFF7EB" opacity="0.52"/>
              <path d="M-48,-132 L48,-132 L38,-96 C106,-52 112,62 72,148 L-72,148 C-112,62 -106,-52 -38,-96 Z" fill="#C45335"/>
              <path d="M0,-132 L48,-132 L38,-96 C106,-52 112,62 72,148 L0,148 Z" fill="#983A22"/>
              <ellipse cx="0" cy="-132" rx="48" ry="13" fill="#682414"/>
              <path d="M-96,-6 Q0,16 96,-6 L92,24 Q0,46 -92,24 Z" fill="#E3B04B"/>
              <path d="M0,5 Q48,16 96,-6 L92,24 Q46,44 0,34 Z" fill="#C59132"/>
              <path d="M-60,-54 Q-72,22 -48,100" stroke="#FCE2C6" stroke-width="12" stroke-linecap="round" fill="none" opacity="0.56"/>
            </g>
          </svg>
        </div>
        <div id="s04-gn" class="s04-name">Gori</div>
        <div id="s04-gs" class="s04-sub">Guci keramik mulia</div>
      </div>

      <div id="s04-col-p" class="s04-col">
        <div class="s04-art">
          <svg viewBox="0 0 400 420" style="width:100%;height:100%;display:block;" data-layout-ignore>
            <ellipse cx="200" cy="390" rx="135" ry="20" fill="#B2784F" opacity="0.52"/>
            <g id="s04-pigang" transform="translate(200,205)">
              <circle r="142" fill="#FFF7EB" opacity="0.52"/>
              <circle r="128" fill="#32825F"/>
              <path d="M0,-128 A128,128 0 0 1 0,128 Z" fill="#226046"/>
              <circle r="86" fill="#5CB088"/>
              <path d="M0,-86 A86,86 0 0 1 0,86 Z" fill="#41946E"/>
              <polygon points="0,-32 24,0 0,32 -24,0" fill="#E3B04B"/>
              <circle r="9" fill="#FFF7EB"/>
              <path d="M-84,-64 L-28,-108" stroke="#D8F7E6" stroke-width="11" stroke-linecap="round" opacity="0.65"/>
            </g>
          </svg>
        </div>
        <div id="s04-pn" class="s04-name">Pigang</div>
        <div id="s04-ps" class="s04-sub">Piring giok pusaka</div>
      </div>
    </div>

    <div id="s04-quote">Perempuan dijaga penuh hormat — bukan disakiti.</div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s04-title", {{ opacity: 0, y: 18 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }}, 0.35);
    tl.fromTo("#s04-stage", {{ y: 8 }}, {{ y: -8, duration: 7.0, ease: "power1.inOut" }}, 0.35);
    tl.fromTo("#s04-gori", {{ opacity: 0, y: 235, scale: 0.88 }}, {{ opacity: 1, y: 205, scale: 1, duration: 0.65, ease: "back.out(1.3)" }}, 1.25);
    tl.fromTo(["#s04-gn", "#s04-gs"], {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 1.45);
    tl.fromTo("#s04-pigang", {{ opacity: 0, y: 235, scale: 0.88 }}, {{ opacity: 1, y: 205, scale: 1, duration: 0.65, ease: "back.out(1.3)" }}, 2.25);
    tl.fromTo(["#s04-pn", "#s04-ps"], {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 2.45);
    tl.to("#s04-gori", {{ y: 193, duration: 3.8, ease: "power1.inOut" }}, 2.3);
    tl.to("#s04-pigang", {{ y: 193, duration: 3.8, ease: "power1.inOut" }}, 3.1);
    tl.fromTo("#s04-quote", {{ opacity: 0, y: 14 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 4.35);
    window.__timelines["s04"] = tl;
  </script>
</template>
"""


def make_s05(w: int, h: int, vert: bool) -> str:
    """S05 (50.2..66.2s, local 0..16s): Full-Bleed Starlit Sumba Dusk + Clean Editorial Timeline Rail (ZERO macOS/nested cards! F4, F13, F15, F24)."""
    if vert:
        bg_svg = """
    <svg id="s05-night-bg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <circle cx="875" cy="180" r="42" fill="#F8E7B9"/>
      <circle cx="892" cy="172" r="38" fill="#181A3D"/>
      <g id="s05-stars" fill="#F8E7B9" opacity="0.65">
        <circle cx="140" cy="170" r="4"/><circle cx="320" cy="120" r="3"/><circle cx="620" cy="145" r="3.5"/>
        <circle cx="960" cy="290" r="3"/><circle cx="95" cy="490" r="3.5"/><circle cx="980" cy="610" r="3"/>
      </g>
      <!-- Dusk Sumba Savana Silhouette + Lone Uma Mbatangu -->
      <path d="M-40,1580 Q280,1470 620,1540 T1120,1500 L1120,1920 L-40,1920 Z" fill="#18193B"/>
      <g transform="translate(835,1400) scale(0.75)">
        <rect x="-46" y="124" width="92" height="50" fill="#10112A"/>
        <polygon points="0,-10 -40,76 -96,130 96,130 40,76" fill="#121433"/>
      </g>
      <path d="M-40,1680 Q360,1610 780,1665 T1120,1645 L1120,1920 L-40,1920 Z" fill="#0F1028"/>
    </svg>
        """
        layout_css = """
    #s05-head { position: absolute; left: 196px; right: 196px; top: 300px; text-align: center; }
    #s05-rail-wrap {
      position: absolute; left: 298px; right: 298px; top: 530px;
      display: flex; flex-direction: column; gap: 24px; padding-left: 28px;
      border-left: 3px solid rgba(227, 176, 75, 0.45);
    }
    .s05-stop { position: relative; opacity: 0; }
    .s05-dot {
      position: absolute; left: -39px; top: 10px;
      width: 20px; height: 20px; border-radius: 50%; background: var(--gold);
      box-shadow: 0 0 18px rgba(227, 176, 75, 0.55);
    }
    .s05-stop.alert .s05-dot { background: #F07358; box-shadow: 0 0 22px rgba(240, 115, 88, 0.72); }
    #s05-takeaway {
      position: absolute; left: 298px; right: 298px; top: 1215px; text-align: center;
    }
        """
    else:
        bg_svg = """
    <svg id="s05-night-bg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <!-- Moon & stars strictly outside #s05-head bounding box (F13 FIXED!) -->
      <circle cx="1765" cy="118" r="44" fill="#F8E7B9"/>
      <circle cx="1782" cy="110" r="40" fill="#181A3D"/>
      <g id="s05-stars" fill="#F8E7B9" opacity="0.65">
        <circle cx="135" cy="110" r="4"/><circle cx="255" cy="220" r="3"/><circle cx="1635" cy="195" r="3.5"/>
        <circle cx="1825" cy="245" r="3"/><circle cx="185" cy="340" r="3.5"/><circle cx="1735" cy="360" r="3"/>
      </g>
      <path d="M-40,860 Q460,765 980,840 T1960,795 L1960,1080 L-40,1080 Z" fill="#17193A"/>
      <g transform="translate(1615,702) scale(0.84)">
        <rect x="-46" y="124" width="92" height="50" fill="#0E1026"/>
        <polygon points="0,-10 -40,76 -96,130 96,130 40,76" fill="#111330"/>
      </g>
      <path d="M-40,940 Q560,885 1180,938 T1960,915 L1960,1080 L-40,1080 Z" fill="#0F1028"/>
    </svg>
        """
        layout_css = """
    #s05-head { position: absolute; left: 260px; right: 260px; top: 88px; text-align: center; }
    #s05-rail-wrap {
      position: absolute; left: 130px; right: 130px; top: 345px;
      display: flex; flex-direction: row; gap: 54px; padding-top: 34px;
      border-top: 3px solid rgba(227, 176, 75, 0.45);
    }
    .s05-stop { flex: 1; position: relative; opacity: 0; }
    .s05-dot {
      position: absolute; left: 0; top: -46px;
      width: 22px; height: 22px; border-radius: 50%; background: var(--gold);
      box-shadow: 0 0 18px rgba(227, 176, 75, 0.55);
    }
    .s05-stop.alert .s05-dot { background: #F07358; box-shadow: 0 0 22px rgba(240, 115, 88, 0.72); }
    #s05-takeaway {
      position: absolute; left: 260px; right: 260px; top: 730px; text-align: center;
    }
        """

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: linear-gradient(180deg, #131533 0%, #212252 58%, #342B66 100%);
      font-family: var(--font-sans);
    }}
    #s05-night-bg {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
    {layout_css}
    #s05-title {{
      font-family: var(--font-display);
      font-size: {"54px" if vert else "68px"};
      font-weight: 900;
      color: #FFFBF4;
      line-height: 1.08;
      text-wrap: balance;
      opacity: 0;
    }}
    #s05-lead {{
      margin-top: 14px;
      font-size: {"28px" if vert else "30px"};
      font-weight: 500;
      color: #D5DCF2;
      line-height: 1.38;
      text-wrap: balance;
      opacity: 0;
    }}
    .s05-year {{
      font-family: var(--font-display);
      font-size: {"40px" if vert else "46px"};
      font-weight: 900;
      color: var(--gold);
      line-height: 1.06;
      margin-bottom: 8px;
    }}
    .s05-stop.alert .s05-year {{ color: #FF947A; }}
    .s05-label {{
      font-size: {"30px" if vert else "32px"};
      font-weight: 800;
      color: #FFFBF4;
      margin-bottom: 6px;
    }}
    .s05-desc {{
      font-size: 28px;
      font-weight: 400;
      color: #CED6EC;
      line-height: 1.38;
    }}
    #s05-takeaway {{
      padding-top: 20px;
      border-top: 2px solid rgba(255, 148, 122, 0.45);
      font-family: var(--font-display);
      font-style: italic;
      font-size: {"36px" if vert else "40px"};
      font-weight: 700;
      color: #FFB099;
      text-wrap: balance;
      opacity: 0;
    }}
  </style>
  <div id="root" data-composition-id="s05" data-width="{w}" data-height="{h}">
{bg_svg}
    <div id="s05-head" data-hold>
      <h2 id="s05-title">Ketika Adat Bergeser di Ruang Publik</h2>
      <p id="s05-lead">Praktik pemaksaan sepihak muncul berulang kali dan mencuat luas ke publik.</p>
    </div>

    <div id="s05-rail-wrap">
      <div id="s05-n1" class="s05-stop">
        <span class="s05-dot"></span>
        <div class="s05-year">Des 2019</div>
        <div class="s05-label">Rekaman Awal Viral</div>
        <div class="s05-desc">Pengambilan paksa di ruang publik tersiar luas.</div>
      </div>
      <div id="s05-n2" class="s05-stop">
        <span class="s05-dot"></span>
        <div class="s05-year">Jun 2020</div>
        <div class="s05-label">Gelombang Kecaman</div>
        <div class="s05-desc">Reaksi keras masyarakat adat, publik &amp; pemerintah.</div>
      </div>
      <div id="s05-n3" class="s05-stop alert">
        <span class="s05-dot"></span>
        <div class="s05-year">7 Sep 2023</div>
        <div class="s05-label">Sumba Barat Daya</div>
        <div class="s05-desc">Kasus terulang — pencegahan belum tuntas.</div>
      </div>
    </div>

    <div id="s05-takeaway">Memicu kegemparan dan kecaman nasional.</div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s05-stars", {{ opacity: 0.45 }}, {{ opacity: 0.92, duration: 15.5, ease: "none" }}, 0);
    tl.fromTo("#s05-head", {{ y: 6 }}, {{ y: -6, duration: 15.2, ease: "none" }}, 0.4);
    tl.fromTo("#s05-title", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }}, 0.35);
    tl.fromTo("#s05-lead", {{ opacity: 0, y: 14 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 1.1);
    tl.fromTo("#s05-n1", {{ opacity: 0, y: 22 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 4.1);
    tl.fromTo("#s05-n2", {{ opacity: 0, y: 22 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 6.1);
    tl.fromTo("#s05-n3", {{ opacity: 0, y: 22 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "back.out(1.3)" }}, 8.3);
    tl.fromTo("#s05-takeaway", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }}, 11.9);
    window.__timelines["s05"] = tl;
  </script>
</template>
"""


def make_s06(w: int, h: int, vert: bool) -> str:
    """S06 (66.2..87.8s, local 0..21.6s): Full-Bleed Split Horizon -> Dignified Marapu Elder Close-Up (4_ref Row 7! F2, F7, F11, F20)."""
    split_css = (
        """
    #s06-split { position: absolute; inset: 0; display: flex; flex-direction: column; }
    #s06-left { flex: 0 0 820px; padding: 300px 196px 36px; display: flex; flex-direction: column; justify-content: center; }
    #s06-right { flex: 1; padding: 36px 196px 560px; display: flex; flex-direction: column; justify-content: flex-start; }
    #s06-elder-box {
      position: absolute; left: 196px; right: 196px; top: 300px;
      display: flex; flex-direction: column; align-items: center; gap: 30px; opacity: 0;
    }
    #s06-portrait-wrap { width: 410px; height: 455px; }
        """
        if vert
        else """
    #s06-split { position: absolute; inset: 0; display: flex; flex-direction: row; }
    #s06-left { flex: 1; padding: 130px 90px 190px 130px; display: flex; flex-direction: column; justify-content: center; }
    #s06-right { flex: 1; padding: 130px 130px 190px 90px; display: flex; flex-direction: column; justify-content: center; }
    #s06-elder-box {
      position: absolute; left: 130px; right: 130px; top: 110px; bottom: 165px;
      display: flex; flex-direction: row; align-items: center; gap: 76px; opacity: 0;
    }
    #s06-portrait-wrap { width: 510px; height: 610px; flex: 0 0 510px; }
        """
    )
    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: #1B2038;
      font-family: var(--font-sans);
    }}
    {split_css}
    #s06-left {{ background: linear-gradient(160deg, #F5E5CC 0%, #EBD2B0 100%); color: var(--ink); opacity: 0; }}
    #s06-right {{ background: linear-gradient(160deg, #2D192B 0%, #442235 100%); color: #FFF8F0; opacity: 0; }}
    .s06-h {{
      font-family: var(--font-display);
      font-size: {"46px" if vert else "56px"};
      font-weight: 900;
      line-height: 1.06;
      margin-bottom: {"20px" if vert else "32px"};
      text-wrap: balance;
    }}
    #s06-left .s06-h {{ color: #194A34; }}
    #s06-right .s06-h {{ color: #FF947A; }}
    .s06-list {{ display: flex; flex-direction: column; gap: {"14px" if vert else "22px"}; }}
    .s06-item {{
      padding-top: {"12px" if vert else "18px"};
      border-top: 2px solid rgba(25, 74, 52, 0.22);
      font-size: {"30px" if vert else "32px"};
      font-weight: 600;
      line-height: 1.32;
      opacity: 0;
    }}
    #s06-right .s06-item {{ border-top-color: rgba(255, 148, 122, 0.28); color: #FFF3EC; }}

    #s06-elder-bg {{
      position: absolute;
      inset: 0;
      background: linear-gradient(155deg, #221E42 0%, #3E2334 100%);
      opacity: 0;
    }}
    #s06-portrait-wrap {{
      border-radius: 26px;
      overflow: hidden;
      background: linear-gradient(180deg, #F0BA8E 0%, #D98E62 100%);
      box-shadow: 0 28px 65px rgba(0, 0, 0, 0.36);
    }}
    #s06-quote-col {{
      flex: 1;
      text-align: {"center" if vert else "left"};
    }}
    #s06-q-text {{
      font-family: var(--font-display);
      font-size: {"48px" if vert else "66px"};
      font-weight: 900;
      line-height: 1.14;
      color: #FFFBF4;
      text-wrap: balance;
    }}
    #s06-q-text span {{ color: #FF947A; font-style: italic; }}
    #s06-q-attr {{
      margin-top: 24px;
      padding-top: 18px;
      border-top: 2px solid rgba(227, 176, 75, 0.45);
      font-size: {"28px" if vert else "30px"};
      font-weight: 600;
      color: #E3B04B;
    }}
    #s06-q-sub {{
      margin-top: 10px;
      font-size: 28px;
      font-weight: 400;
      color: #D7DDF0;
      line-height: 1.38;
    }}
  </style>
  <div id="root" data-composition-id="s06" data-width="{w}" data-height="{h}">
    <!-- Beat 1: Full-Bleed Split Horizon (Zero card clutter, concise 3 pairs) -->
    <div id="s06-split">
      <div id="s06-left">
        <h2 class="s06-h">Adat Asli</h2>
        <div class="s06-list">
          <div id="s06-l1" class="s06-item">Restu kedua keluarga besar</div>
          <div id="s06-l2" class="s06-item">Tata krama <em>Marapu</em> terjaga</div>
          <div id="s06-l3" class="s06-item">Dapat ditolak secara terhormat</div>
        </div>
      </div>

      <div id="s06-right">
        <h2 class="s06-h">Penyimpangan</h2>
        <div class="s06-list">
          <div id="s06-r1" class="s06-item">Tanpa persetujuan perempuan</div>
          <div id="s06-r2" class="s06-item">Memotong negosiasi <em>belis</em></div>
          <div id="s06-r3" class="s06-item">Tekanan rasa malu sosial</div>
        </div>
      </div>
    </div>

    <!-- Beat 2: Dignified 4_ref Row-7 Faceted Close-Up Portrait of Marapu Elder (F7 FIXED!) -->
    <div id="s06-elder-bg"></div>
    <div id="s06-elder-box" data-hold>
      <div id="s06-portrait-wrap">
        <svg viewBox="0 0 480 560" style="width:100%;height:100%;display:block;" data-layout-ignore>
          <!-- Warm sunlit horizon inside portrait frame -->
          <circle cx="240" cy="230" r="165" fill="#FDE7C6" opacity="0.52"/>
          <path d="M0,455 Q160,415 320,445 T480,430 L480,560 L0,560 Z" fill="#C97E54" opacity="0.45"/>
          <!-- Broad Draped Tenun Shoulders -->
          <path d="M22,560 L64,405 Q240,362 416,405 L458,560 Z" fill="#1E2844"/>
          <path d="M116,386 L364,386 L396,560 L84,560 Z" fill="#A63F26"/>
          <path d="M240,386 L364,386 L396,560 L240,560 Z" fill="#88311C"/>
          <rect x="64" y="454" width="352" height="20" fill="#E3B04B"/>
          <rect x="64" y="484" width="352" height="8" fill="#F6E6CF" opacity="0.75"/>
          <!-- Sculpted Neck + Cast Chin Shadow -->
          <rect x="198" y="314" width="84" height="84" fill="#AE6F4E"/>
          <polygon points="198,314 282,314 282,356 226,348" fill="#884F35"/>
          <!-- Ears with Inner Shadow -->
          <ellipse cx="146" cy="236" rx="14" ry="26" fill="#C4825D"/>
          <ellipse cx="148" cy="236" rx="6" ry="13" fill="#9E5E40"/>
          <ellipse cx="334" cy="236" rx="14" ry="26" fill="#A46445"/>
          <ellipse cx="332" cy="236" rx="6" ry="13" fill="#844B32"/>
          <!-- Sculpted Jaw & Cheekbones (4_ref faceted planar lighting) -->
          <path d="M150,180 C150,126 190,104 240,104 C290,104 330,126 330,180 L324,264 C320,308 282,340 240,344 C198,340 160,308 156,264 Z" fill="#C98762"/>
          <!-- Right-half shadow plane -->
          <path d="M240,104 C290,104 330,126 330,180 L324,264 C320,308 282,340 240,344 Z" fill="#AE6D4C"/>
          <!-- Cheekbone highlight plane left -->
          <polygon points="164,218 206,214 196,262 164,252" fill="#D59672" opacity="0.55"/>
          <!-- Faceted Nose Bridge & Shadow Under Nose -->
          <polygon points="240,192 254,252 240,256" fill="#925438"/>
          <polygon points="228,250 252,250 240,260" fill="#8A4D33"/>
          <!-- Dignified Silver-Grey Eyebrows -->
          <path d="M174,196 Q196,188 218,195 L216,204 Q196,198 175,204 Z" fill="#DDD6CA"/>
          <path d="M262,195 Q284,188 306,196 L305,204 Q284,198 264,204 Z" fill="#C4BDB1"/>
          <!-- Calm Serious Almond Eyes (ZERO cartoon dots!) -->
          <path d="M180,218 Q197,209 214,218 Q197,226 180,218 Z" fill="#FBF6EE"/>
          <circle cx="197" cy="218" r="6" fill="#1D2233"/>
          <path d="M178,216 Q197,207 216,216" stroke="#3D241C" stroke-width="3.5" fill="none"/>
          <path d="M266,218 Q283,209 300,218 Q283,226 266,218 Z" fill="#EFE7DC"/>
          <circle cx="283" cy="218" r="6" fill="#1D2233"/>
          <path d="M264,216 Q283,207 302,216" stroke="#3D241C" stroke-width="3.5" fill="none"/>
          <!-- Solemn Closed Mouth & Neat Silver Elder Mustache / Chin Beard -->
          <path d="M206,282 Q240,271 274,282 L270,290 Q240,282 210,290 Z" fill="#DDD6CA"/>
          <path d="M218,296 Q240,294 262,296" stroke="#6E3826" stroke-width="4" stroke-linecap="round" fill="none"/>
          <path d="M214,322 Q240,336 266,322 L258,342 Q240,348 222,342 Z" fill="#D2CBBF"/>
          <!-- Sumba Traditional Headcloth (Tera) with Layered Folds -->
          <path d="M138,184 Q240,140 342,184 L334,112 Q240,68 146,112 Z" fill="#1E2844"/>
          <path d="M240,74 Q292,80 334,112 L342,184 Q292,158 240,156 Z" fill="#151D34"/>
          <path d="M142,156 Q240,122 338,156 L336,138 Q240,104 144,138 Z" fill="#E3B04B"/>
          <path d="M144,130 Q240,98 336,130 L334,120 Q240,88 146,120 Z" fill="#A63F26"/>
        </svg>
      </div>
      <div id="s06-quote-col">
        <div id="s06-q-text">“Pemaksaan di jalanan <span>membajak</span> nilai leluhur.”</div>
        <div id="s06-q-attr">Sikap Tokoh Adat Marapu Sumba</div>
        <div id="s06-q-sub">Adat Sumba menjunjung martabat perempuan, bukan kekerasan.</div>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s06-left", {{ opacity: 0, x: -24 }}, {{ opacity: 1, x: 0, duration: 0.55, ease: "expo.out" }}, 0.15);
    tl.fromTo("#s06-right", {{ opacity: 0, x: 24 }}, {{ opacity: 1, x: 0, duration: 0.55, ease: "expo.out" }}, 0.35);
    tl.fromTo("#s06-l1", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }}, 0.7);
    tl.fromTo("#s06-l2", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }}, 0.95);
    tl.fromTo("#s06-l3", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.35, ease: "power3.out" }}, 1.2);
    tl.fromTo("#s06-r1", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.42, ease: "power3.out" }}, 0.9);
    tl.fromTo("#s06-r2", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.42, ease: "power3.out" }}, 5.0);
    tl.fromTo("#s06-r3", {{ opacity: 0, y: 12 }}, {{ opacity: 1, y: 0, duration: 0.42, ease: "power3.out" }}, 7.9);
    tl.to("#s06-split", {{ opacity: 0, scale: 0.97, duration: 0.45, ease: "power2.in" }}, 10.65);
    tl.fromTo("#s06-elder-bg", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.5, ease: "power2.out" }}, 10.85);
    tl.fromTo("#s06-elder-box", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: 0.6, ease: "expo.out" }}, 11.05);
    tl.fromTo("#s06-portrait-wrap", {{ scale: 0.95 }}, {{ scale: 1.02, duration: 9.8, ease: "power1.out" }}, 11.2);
    window.__timelines["s06"] = tl;
  </script>
</template>
"""


def make_s07(w: int, h: int, vert: bool) -> str:
    """S07 (87.8..116.5s, local 0..28.7s): Architectural Justice Hall + Gravity-Accurate Scales + Spotlight 1 Statute Per Beat (F2, F11, F14, F16, F18)."""
    layout_css = (
        """
    #s07-head { position: absolute; left: 196px; right: 196px; top: 300px; text-align: center; }
    #s07-scale-box { position: absolute; left: 320px; right: 320px; top: 435px; height: 340px; }
    #s07-dots { position: absolute; left: 196px; right: 196px; top: 805px; display: flex; justify-content: center; gap: 18px; }
    #s07-spotlight { position: absolute; left: 298px; right: 298px; top: 865px; height: 420px; }
    .s07-beat { position: absolute; inset: 0; text-align: center; opacity: 0; }
        """
        if vert
        else """
    #s07-head { position: absolute; left: 120px; top: 88px; text-align: left; }
    #s07-scale-box { position: absolute; left: 140px; top: 245px; width: 560px; height: 540px; }
    #s07-dots { position: absolute; left: 790px; top: 250px; display: flex; gap: 18px; }
    #s07-spotlight { position: absolute; left: 790px; right: 120px; top: 315px; height: 480px; }
    .s07-beat { position: absolute; inset: 0; text-align: left; opacity: 0; }
        """
    )
    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      background: linear-gradient(165deg, #131B31 0%, #1E2B4B 100%);
      font-family: var(--font-sans);
    }}
    #s07-hall-bg {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
    {layout_css}
    #s07-title {{
      font-family: var(--font-display);
      font-size: {"50px" if vert else "58px"};
      font-weight: 900;
      color: #FFFBF4;
      line-height: 1.08;
      text-wrap: balance;
      opacity: 0;
    }}
    .s07-pip {{
      width: 54px; height: 8px; border-radius: 99px;
      background: rgba(255, 255, 255, 0.22);
    }}
    .s07-statute {{
      font-family: var(--font-display);
      font-size: {"48px" if vert else "62px"};
      font-weight: 900;
      color: var(--gold);
      line-height: 1.08;
      text-wrap: balance;
      margin-bottom: 14px;
    }}
    #s07-b4 .s07-statute {{ color: #FFE194; }}
    .s07-ref {{
      font-size: {"28px" if vert else "30px"};
      font-weight: 700;
      color: #B9C7E4;
      margin-bottom: 18px;
    }}
    #s07-b4 .s07-ref {{ color: #FFB199; }}
    .s07-desc {{
      font-size: {"32px" if vert else "36px"};
      font-weight: 500;
      color: #FFFBF4;
      line-height: 1.38;
      text-wrap: balance;
    }}
    #s07-b4-rule {{
      margin: {"22px auto 0" if vert else "26px 0 0"};
      width: 140px; height: 5px; border-radius: 4px; background: var(--gold);
    }}
  </style>
  <div id="root" data-composition-id="s07" data-width="{w}" data-height="{h}">
    <!-- Architectural Justice Hall Backdrop -->
    <svg id="s07-hall-bg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <polygon points="360,0 780,0 920,1080 220,1080" fill="#2A3B66" opacity="0.24"/>
      <rect x="70" y="0" width="66" height="1080" fill="#182340" opacity="0.72"/>
      <rect x="1784" y="0" width="66" height="1080" fill="#182340" opacity="0.72"/>
      <rect x="0" y="920" width="1920" height="160" fill="#0F1629"/>
    </svg>

    <div id="s07-head" data-hold>
      <h2 id="s07-title">Garis Tegas Hukum Indonesia</h2>
    </div>

    <!-- Monumental Gravity-Accurate Counter-Rotated Scales (F18 FIXED!) -->
    <div id="s07-scale-box" data-hold>
      <svg viewBox="0 0 480 420" style="width:100%;height:100%;display:block;" data-layout-ignore>
        <circle id="s07-glow" cx="240" cy="210" r="168" fill="#2D406E" opacity="0.48"/>
        <rect x="140" y="352" width="200" height="26" rx="8" fill="#E3B04B"/>
        <rect x="240" y="352" width="100" height="26" rx="8" fill="#C49234"/>
        <rect x="226" y="96" width="28" height="256" rx="6" fill="#E3B04B"/>
        <rect x="240" y="96" width="14" height="256" fill="#C49234"/>
        <circle cx="240" cy="94" r="22" fill="#F6D17A"/>
        <g id="s07-beam">
          <rect x="82" y="96" width="316" height="16" rx="8" fill="#F6D17A"/>
          <g id="s07-pan-left">
            <line x1="106" y1="104" x2="72" y2="236" stroke="#E3B04B" stroke-width="5"/>
            <line x1="106" y1="104" x2="140" y2="236" stroke="#E3B04B" stroke-width="5"/>
            <path d="M56,236 L156,236 C150,276 62,276 56,236 Z" fill="#C25134"/>
          </g>
          <g id="s07-pan-right">
            <line x1="374" y1="104" x2="340" y2="236" stroke="#E3B04B" stroke-width="5"/>
            <line x1="374" y1="104" x2="408" y2="236" stroke="#E3B04B" stroke-width="5"/>
            <path d="M324,236 L424,236 C418,276 330,276 324,236 Z" fill="#4BA37B"/>
          </g>
        </g>
      </svg>
    </div>

    <!-- Clean 4-Step Progress Trail -->
    <div id="s07-dots" data-layout-ignore>
      <div id="s07-pip1" class="s07-pip"></div>
      <div id="s07-pip2" class="s07-pip"></div>
      <div id="s07-pip3" class="s07-pip"></div>
      <div id="s07-pip4" class="s07-pip"></div>
    </div>

    <!-- Spotlight 1 Active Statute Per Beat (<=3 text chunks at once! F11 & F16 FIXED!) -->
    <div id="s07-spotlight">
      <div id="s07-b0" class="s07-beat">
        <div class="s07-statute">Hak Asasi &amp; Hukum</div>
        <div class="s07-ref">Empat payung hukum utama Indonesia</div>
        <div class="s07-desc">Setiap warga negara dilindungi secara tegas dari pemaksaan perkawinan.</div>
      </div>

      <div id="s07-b1" class="s07-beat">
        <div class="s07-statute">UU Perkawinan</div>
        <div class="s07-ref">UU No. 1/1974 jo. UU No. 16 Tahun 2019</div>
        <div class="s07-desc">Mensyaratkan <strong>persetujuan sukarela</strong> kedua calon mempelai.</div>
      </div>

      <div id="s07-b2" class="s07-beat">
        <div class="s07-statute">UU Hak Asasi Manusia</div>
        <div class="s07-ref">UU No. 39 Tahun 1999</div>
        <div class="s07-desc">Menjamin <strong>kemerdekaan dan rasa aman</strong> setiap warga negara.</div>
      </div>

      <div id="s07-b3" class="s07-beat">
        <div class="s07-statute">KUHP · Penculikan</div>
        <div class="s07-ref">Pasal 328 &amp; Pasal 333 KUHP</div>
        <div class="s07-desc">Pelaku pemaksaan dapat dijerat pidana <strong>penculikan dan perampasan kemerdekaan</strong>.</div>
      </div>

      <div id="s07-b4" class="s07-beat">
        <div class="s07-statute">Pasal 10 · UU TPKS</div>
        <div class="s07-ref">UU No. 12 Tahun 2022 · Tindak Pidana Kekerasan Seksual</div>
        <div class="s07-desc"><strong>Pemaksaan perkawinan</strong> adalah tindak pidana yang dapat diproses hukum.</div>
        <div id="s07-b4-rule"></div>
      </div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s07-title", {{ opacity: 0, y: 18 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }}, 0.25);
    tl.fromTo("#s07-scale-box", {{ y: 8 }}, {{ y: -8, duration: 27.6, ease: "none" }}, 0.4);
    // Gravity-accurate counter-rotation on left & right scale pans!
    tl.fromTo("#s07-beam", {{ rotation: -9, svgOrigin: "240 104" }}, {{ rotation: 6, svgOrigin: "240 104", duration: 9.5, ease: "power1.inOut" }}, 0.4);
    tl.fromTo("#s07-pan-left", {{ rotation: 9, svgOrigin: "106 104" }}, {{ rotation: -6, svgOrigin: "106 104", duration: 9.5, ease: "power1.inOut" }}, 0.4);
    tl.fromTo("#s07-pan-right", {{ rotation: 9, svgOrigin: "374 104" }}, {{ rotation: -6, svgOrigin: "374 104", duration: 9.5, ease: "power1.inOut" }}, 0.4);
    tl.to("#s07-beam", {{ rotation: -4, svgOrigin: "240 104", duration: 10.5, ease: "power1.inOut" }}, 10.0);
    tl.to("#s07-pan-left", {{ rotation: 4, svgOrigin: "106 104", duration: 10.5, ease: "power1.inOut" }}, 10.0);
    tl.to("#s07-pan-right", {{ rotation: 4, svgOrigin: "374 104", duration: 10.5, ease: "power1.inOut" }}, 10.0);
    tl.to("#s07-beam", {{ rotation: 0, svgOrigin: "240 104", duration: 6.5, ease: "power2.out" }}, 20.6);
    tl.to("#s07-pan-left", {{ rotation: 0, svgOrigin: "106 104", duration: 6.5, ease: "power2.out" }}, 20.6);
    tl.to("#s07-pan-right", {{ rotation: 0, svgOrigin: "374 104", duration: 6.5, ease: "power2.out" }}, 20.6);

    // Beat 0: Intro (0.4..4.0)
    tl.fromTo("#s07-b0", {{ opacity: 0, y: 18 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 0.5);
    tl.to("#s07-b0", {{ opacity: 0, y: -14, duration: 0.35, ease: "power2.in" }}, 3.9);
    // Beat 1: UU Perkawinan (4.3..9.5)
    tl.to("#s07-pip1", {{ backgroundColor: "#E3B04B", duration: 0.3 }}, 4.25);
    tl.fromTo("#s07-b1", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }}, 4.25);
    tl.to("#s07-b1", {{ opacity: 0, y: -14, duration: 0.35, ease: "power2.in" }}, 9.4);
    // Beat 2: UU HAM (9.75..14.45)
    tl.to("#s07-pip2", {{ backgroundColor: "#E3B04B", duration: 0.3 }}, 9.75);
    tl.fromTo("#s07-b2", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }}, 9.75);
    tl.to("#s07-b2", {{ opacity: 0, y: -14, duration: 0.35, ease: "power2.in" }}, 14.4);
    // Beat 3: KUHP (14.75..20.4)
    tl.to("#s07-pip3", {{ backgroundColor: "#E3B04B", duration: 0.3 }}, 14.75);
    tl.fromTo("#s07-b3", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "expo.out" }}, 14.75);
    tl.to("#s07-b3", {{ opacity: 0, y: -14, duration: 0.35, ease: "power2.in" }}, 20.35);
    // Beat 4: Pasal 10 UU TPKS Climax (20.7..28.7)
    tl.to("#s07-pip4", {{ backgroundColor: "#FF947A", duration: 0.35 }}, 20.7);
    tl.fromTo("#s07-b4", {{ opacity: 0, y: 24, scale: 0.96 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.55, ease: "expo.out" }}, 20.7);
    window.__timelines["s07"] = tl;
  </script>
</template>
"""


def make_s08(w: int, h: int, vert: bool) -> str:
    """S08 (116.5..126.8s, local 0..10.3s): Warm Dawn Bridge + Illuminated 4-Kabupaten Sumba Map (ZERO 4px border, ZERO flash, ZERO caption duplication! F12, F16)."""
    if vert:
        map_svg = """
    <svg id="s08-map-bg" viewBox="0 0 1080 1920" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <g transform="translate(80, 440) scale(1.12)">
        <ellipse cx="415" cy="242" rx="385" ry="125" fill="#1C223D" opacity="0.34"/>
        <path id="s08-m4" d="M445,130 L590,105 L710,170 L750,275 L665,330 L535,310 L445,235 Z" fill="#4BA37B" opacity="0.35"/>
        <path id="s08-m3" d="M330,120 L445,130 L445,235 L345,245 L305,190 Z" fill="#5CB58A" opacity="0.35"/>
        <path id="s08-m2" d="M210,130 L330,120 L305,190 L345,245 L235,250 L185,190 Z" fill="#E3B04B" opacity="0.35"/>
        <path id="s08-m1" d="M95,145 L210,130 L185,190 L235,250 L130,240 L72,190 Z" fill="#F2C86E" opacity="0.35"/>
        <text x="155" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Barat Daya</text>
        <text x="275" y="302" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Barat</text>
        <text x="415" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Tengah</text>
        <text x="615" y="242" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#182233">Sumba Timur</text>
      </g>
    </svg>
        """
        layout_css = """
    #s08-head { position: absolute; left: 196px; right: 196px; top: 300px; text-align: center; }
    #s08-verdict-wrap { position: absolute; left: 196px; right: 196px; top: 880px; text-align: center; }
        """
    else:
        map_svg = """
    <svg id="s08-map-bg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" data-layout-ignore>
      <g transform="translate(80, 265) scale(1.24)">
        <ellipse cx="415" cy="242" rx="385" ry="125" fill="#181E38" opacity="0.34"/>
        <path id="s08-m4" d="M445,130 L590,105 L710,170 L750,275 L665,330 L535,310 L445,235 Z" fill="#4BA37B" opacity="0.35"/>
        <path id="s08-m3" d="M330,120 L445,130 L445,235 L345,245 L305,190 Z" fill="#5CB58A" opacity="0.35"/>
        <path id="s08-m2" d="M210,130 L330,120 L305,190 L345,245 L235,250 L185,190 Z" fill="#E3B04B" opacity="0.35"/>
        <path id="s08-m1" d="M95,145 L210,130 L185,190 L235,250 L130,240 L72,190 Z" fill="#F2C86E" opacity="0.35"/>
        <text x="155" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Barat Daya</text>
        <text x="275" y="302" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Barat</text>
        <text x="415" y="96" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#FFFBF4">Sumba Tengah</text>
        <text x="615" y="242" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-weight="800" font-size="24" fill="#182233">Sumba Timur</text>
      </g>
    </svg>
        """
        layout_css = """
    #s08-head { position: absolute; left: 110px; top: 88px; text-align: left; }
    #s08-verdict-wrap { position: absolute; left: 1130px; right: 110px; top: 275px; text-align: left; }
        """

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      /* Warm Dawn Bridge from s07 indigo toward s09 golden sunrise (ZERO jarring white flash! F12) */
      background: linear-gradient(160deg, #24304E 0%, #4E4A62 55%, #8E655A 100%);
      font-family: var(--font-sans);
    }}
    #s08-map-bg {{ position: absolute; inset: 0; width: 100%; height: 100%; }}
    {layout_css}
    #s08-title {{
      font-family: var(--font-display);
      font-size: {"48px" if vert else "56px"};
      font-weight: 900;
      color: #FFFBF4;
      line-height: 1.08;
      text-wrap: balance;
      opacity: 0;
    }}
    #s08-who {{
      font-size: {"28px" if vert else "30px"};
      font-weight: 700;
      color: var(--gold);
      margin-bottom: 16px;
      opacity: 0;
    }}
    #s08-headline {{
      font-family: var(--font-display);
      font-size: {"52px" if vert else "64px"};
      font-weight: 900;
      color: #FFFBF4;
      line-height: 1.08;
      text-wrap: balance;
      opacity: 0;
    }}
    #s08-sub {{
      margin-top: 20px;
      padding-top: 18px;
      border-top: 2px solid rgba(227, 176, 75, 0.5);
      font-size: 30px;
      font-weight: 500;
      color: #F4E9DA;
      line-height: 1.38;
      opacity: 0;
    }}
  </style>
  <div id="root" data-composition-id="s08" data-width="{w}" data-height="{h}">
{map_svg}
    <div id="s08-head" data-hold>
      <h2 id="s08-title">Komitmen 4 Kabupaten se-Sumba</h2>
    </div>

    <div id="s08-verdict-wrap" data-hold>
      <div id="s08-who">Komnas Perempuan · MoU &amp; Deklarasi Bersama</div>
      <div id="s08-headline">Tradisi Bukan Dalih Pemaksaan</div>
      <div id="s08-sub">Hukum negara dan martabat perempuan berdiri di atas segala bentuk paksaan.</div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s08-title", {{ opacity: 0, y: 18 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "expo.out" }}, 0.25);
    tl.fromTo("#s08-who", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 0.55);
    tl.to("#s08-m1", {{ opacity: 1, duration: 0.4 }}, 1.1);
    tl.to("#s08-m2", {{ opacity: 1, duration: 0.4 }}, 1.5);
    tl.to("#s08-m3", {{ opacity: 1, duration: 0.4 }}, 1.9);
    tl.to("#s08-m4", {{ opacity: 1, duration: 0.4 }}, 2.3);
    tl.fromTo("#s08-headline", {{ opacity: 0, y: 24 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "expo.out" }}, 4.8);
    tl.fromTo("#s08-sub", {{ opacity: 0, y: 16 }}, {{ opacity: 1, y: 0, duration: 0.5, ease: "power3.out" }}, 5.3);
    tl.to("#s08-verdict-wrap", {{ y: -8, duration: 4.5, ease: "power1.inOut" }}, 5.5);
    window.__timelines["s08"] = tl;
  </script>
</template>
"""


def make_s09(w: int, h: int, vert: bool) -> str:
    """S09 (126.8..154.0s, local 0..27.2s): Rich Coral-Golden Sunrise + Graceful Faceted Sumba Woman (1:1 9:16 viewBox! F7, F10, F15, F19)."""
    tenun = tenun_pattern_svg("s09-pat", w, 24)
    pillars_dir = "column" if vert else "row"
    if vert:
        # EXACT 1:1 viewBox="0 0 1080 760" inside height: 760px -> ZERO cropping; woman safely at x=695! (F10 FIXED!)
        bg_svg = """
    <svg id="s09-bg" viewBox="0 0 1080 760" preserveAspectRatio="xMidYMax slice" data-layout-allow-overflow>
      <g id="s09-sunbeams" opacity="0.24">
        <polygon points="540,420 120,0 320,0" fill="#FFF4D6"/>
        <polygon points="540,420 440,0 640,0" fill="#FFF4D6"/>
        <polygon points="540,420 760,0 960,0" fill="#FFF4D6"/>
      </g>
      <circle id="s09-sunrise" cx="540" cy="435" r="185" fill="#FFF7DF" opacity="0.95"/>
      <circle cx="540" cy="435" r="245" fill="#FDE0B2" opacity="0.28"/>
      <path d="M-40,560 Q260,445 540,510 T1120,485 L1120,760 L-40,760 Z" fill="#6AA161"/>
      <path d="M-40,635 Q320,555 660,610 T1120,585 L1120,760 L-40,760 Z" fill="#366643"/>
      <path d="M-40,700 Q360,665 780,702 T1120,685 L1120,760 L-40,760 Z" fill="#234830"/>
      <g transform="translate(225,385) scale(0.84)">
        <rect x="-48" y="130" width="96" height="52" fill="#7D4C33"/>
        <polygon points="0,-10 -40,80 -98,134 98,134 40,80" fill="#BA794C"/>
        <polygon points="0,-10 40,80 98,134 0,134" fill="#8F5432"/>
      </g>
      <!-- Graceful Faceted Sumba Woman facing sunrise (Safe x=700, arms/neck/profile/tenun drape! F7 & F10 FIXED!) -->
      <g id="s09-woman" transform="translate(700,398)">
        <ellipse cx="0" cy="272" rx="58" ry="11" fill="#1B3925" opacity="0.48"/>
        <!-- Flowing Tenun Lau Sarong -->
        <path d="M-28,118 L30,118 L48,268 L-44,268 Z" fill="#1E2844"/>
        <path d="M2,118 L30,118 L48,268 L8,268 Z" fill="#151D34"/>
        <rect x="-39" y="206" width="80" height="16" fill="#E3B04B"/>
        <rect x="-42" y="234" width="86" height="12" fill="#B84B32"/>
        <!-- Draped Kebaya & Woven Shoulder Sash + Graceful Arm -->
        <path d="M-36,56 Q0,44 36,56 L30,122 L-28,122 Z" fill="#B84B32"/>
        <path d="M-32,56 L12,122 L28,122 L-14,54 Z" fill="#E3B04B" opacity="0.88"/>
        <path d="M-36,60 L-46,116 L-28,124 L-20,78 Z" fill="#C4825E"/>
        <path d="M36,60 L44,114 L26,120 L20,78 Z" fill="#A66748"/>
        <!-- Neck & Three-Quarter Profile Head facing sunrise (left) -->
        <rect x="-10" y="28" width="20" height="28" fill="#B97855"/>
        <path d="M-22,-8 C-22,-30 -4,-40 14,-34 C28,-28 32,-10 26,10 C20,26 4,34 -12,28 C-24,22 -26,8 -22,-8 Z" fill="#C98762"/>
        <path d="M4,-34 C22,-30 32,-10 26,10 C20,26 8,32 -2,32 C10,22 14,4 10,-22 Z" fill="#AE6D4C"/>
        <!-- Hair + Traditional Sumba Bun (Konde) + Gold Haikara Comb -->
        <path d="M-18,-26 C-6,-42 22,-42 30,-18 C34,-4 30,12 18,16 C18,2 10,-14 -16,-14 Z" fill="#1D1A24"/>
        <circle cx="30" cy="-16" r="16" fill="#1D1A24"/>
        <path d="M18,-36 Q32,-44 40,-30" stroke="#E3B04B" stroke-width="5" stroke-linecap="round" fill="none"/>
      </g>
    </svg>
        """
    else:
        bg_svg = """
    <svg id="s09-bg" viewBox="0 0 1920 620" preserveAspectRatio="xMidYMax slice" data-layout-allow-overflow>
      <g id="s09-sunbeams" opacity="0.24">
        <polygon points="960,340 420,0 660,0" fill="#FFF4D6"/>
        <polygon points="960,340 840,0 1080,0" fill="#FFF4D6"/>
        <polygon points="960,340 1260,0 1500,0" fill="#FFF4D6"/>
      </g>
      <circle id="s09-sunrise" cx="960" cy="355" r="195" fill="#FFF7DF" opacity="0.95"/>
      <circle cx="960" cy="355" r="260" fill="#FDE0B2" opacity="0.28"/>
      <path d="M-60,445 Q420,310 960,390 T1980,355 L1980,640 L-60,640 Z" fill="#6AA161"/>
      <path d="M-60,520 Q520,430 1120,495 T1980,460 L1980,640 L-60,640 Z" fill="#366643"/>
      <path d="M-60,575 Q560,540 1240,580 T1980,560 L1980,640 L-60,640 Z" fill="#234830"/>
      <g transform="translate(290,262) scale(0.88)">
        <rect x="-48" y="130" width="96" height="52" fill="#7D4C33"/>
        <polygon points="0,-10 -40,80 -98,134 98,134 40,80" fill="#BA794C"/>
        <polygon points="0,-10 40,80 98,134 0,134" fill="#8F5432"/>
      </g>
      <g id="s09-woman" transform="translate(1545,250)">
        <ellipse cx="0" cy="272" rx="58" ry="11" fill="#1B3925" opacity="0.48"/>
        <path d="M-28,118 L30,118 L48,268 L-44,268 Z" fill="#1E2844"/>
        <path d="M2,118 L30,118 L48,268 L8,268 Z" fill="#151D34"/>
        <rect x="-39" y="206" width="80" height="16" fill="#E3B04B"/>
        <rect x="-42" y="234" width="86" height="12" fill="#B84B32"/>
        <path d="M-36,56 Q0,44 36,56 L30,122 L-28,122 Z" fill="#B84B32"/>
        <path d="M-32,56 L12,122 L28,122 L-14,54 Z" fill="#E3B04B" opacity="0.88"/>
        <path d="M-36,60 L-46,116 L-28,124 L-20,78 Z" fill="#C4825E"/>
        <path d="M36,60 L44,114 L26,120 L20,78 Z" fill="#A66748"/>
        <rect x="-10" y="28" width="20" height="28" fill="#B97855"/>
        <path d="M-22,-8 C-22,-30 -4,-40 14,-34 C28,-28 32,-10 26,10 C20,26 4,34 -12,28 C-24,22 -26,8 -22,-8 Z" fill="#C98762"/>
        <path d="M4,-34 C22,-30 32,-10 26,10 C20,26 8,32 -2,32 C10,22 14,4 10,-22 Z" fill="#AE6D4C"/>
        <path d="M-18,-26 C-6,-42 22,-42 30,-18 C34,-4 30,12 18,16 C18,2 10,-14 -16,-14 Z" fill="#1D1A24"/>
        <circle cx="30" cy="-16" r="16" fill="#1D1A24"/>
        <path d="M18,-36 Q32,-44 40,-30" stroke="#E3B04B" stroke-width="5" stroke-linecap="round" fill="none"/>
      </g>
    </svg>
        """

    return f"""<template>
  <style>
    #root {{
      position: absolute;
      inset: 0;
      overflow: hidden;
      /* Deeper coral-apricot sunrise so pale sun radiates with true depth (F19) */
      background: linear-gradient(180deg, #D57D53 0%, #EEAE78 44%, #FBE0BC 100%);
      font-family: var(--font-sans);
    }}
    #s09-bg {{ position: absolute; left: 0; bottom: 0; width: 100%; height: {"760px" if vert else "620px"}; }}
    #s09-tenun-top {{ position: absolute; left: 0; top: {"252px" if vert else "0"}; width: 100%; height: 24px; }}

    #s09-beat1 {{
      position: absolute;
      left: {"196px" if vert else "220px"};
      right: {"196px" if vert else "220px"};
      top: {"385px" if vert else "195px"};
      text-align: center;
    }}
    #s09-q1 {{
      font-family: var(--font-display);
      font-size: {"60px" if vert else "80px"};
      font-weight: 900;
      color: var(--ink);
      line-height: 1.08;
      text-wrap: balance;
      opacity: 0;
    }}
    #s09-verdict {{
      display: inline-block;
      margin-top: 28px;
      background: var(--indigo);
      color: #FCE29C;
      font-family: var(--font-sans);
      font-size: {"30px" if vert else "34px"};
      font-weight: 800;
      padding: 18px 34px;
      border-radius: 12px;
      opacity: 0;
    }}

    #s09-beat2 {{
      position: absolute;
      left: {"196px" if vert else "140px"};
      right: {"196px" if vert else "140px"};
      top: {"315px" if vert else "96px"};
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: {"24px" if vert else "34px"};
      opacity: 0;
    }}
    #s09-b2-title {{
      font-family: var(--font-display);
      font-size: {"48px" if vert else "62px"};
      font-weight: 900;
      color: var(--ink);
      text-align: center;
      line-height: 1.1;
      text-wrap: balance;
    }}
    #s09-pillars {{
      width: 100%;
      display: flex;
      flex-direction: {pillars_dir};
      gap: {"18px" if vert else "44px"};
    }}
    .s09-col {{
      flex: 1;
      padding-top: {"16px" if vert else "22px"};
      border-top: 3px solid rgba(24, 30, 48, 0.3);
      text-align: {"center" if vert else "left"};
      opacity: 0;
    }}
    .s09-c-title {{
      font-family: var(--font-display);
      font-size: {"36px" if vert else "40px"};
      font-weight: 900;
      color: var(--ink);
      margin-bottom: 6px;
    }}
    .s09-c-desc {{
      font-size: 28px;
      font-weight: 500;
      color: #362219;
      line-height: 1.34;
    }}

    /* Sky-Integrated Editorial Outro (ZERO heavy yellow-bordered modal box! F19) */
    #s09-outro {{
      position: absolute;
      left: {"196px" if vert else "260px"};
      right: {"196px" if vert else "260px"};
      top: {"390px" if vert else "150px"};
      background: rgba(24, 30, 48, 0.84);
      border-radius: 22px;
      padding: {"42px 34px" if vert else "48px 56px"};
      text-align: center;
      box-shadow: 0 26px 60px rgba(20, 18, 36, 0.28);
      opacity: 0;
    }}
    #s09-outro-q {{
      font-family: var(--font-display);
      font-size: {"44px" if vert else "56px"};
      font-weight: 900;
      line-height: 1.18;
      color: #FFFBF4;
      text-wrap: balance;
    }}
    #s09-outro-rule {{
      margin: 26px auto;
      width: 96px;
      height: 4px;
      border-radius: 4px;
      background: var(--gold);
    }}
    #s09-outro-cta {{
      font-size: {"28px" if vert else "30px"};
      font-weight: 600;
      color: #F6D88C;
      opacity: 0;
    }}
  </style>
  <div id="root" data-composition-id="s09" data-width="{w}" data-height="{h}">
    <div id="s09-tenun-top" data-layout-ignore>{tenun}</div>
{bg_svg}
    <div id="s09-beat1">
      <h2 id="s09-q1">Masih Relevan di Zaman Sekarang?</h2>
      <div id="s09-verdict">Tidak ada tempat untuk pemaksaan.</div>
    </div>

    <div id="s09-beat2">
      <h2 id="s09-b2-title">Budaya Kuat Tumbuh Bersama Kemanusiaan</h2>
      <div id="s09-pillars">
        <div id="s09-c1" class="s09-col">
          <div class="s09-c-title">Merawat Tenun</div>
          <div class="s09-c-desc">Jati diri agung tanah Sumba.</div>
        </div>
        <div id="s09-c2" class="s09-col">
          <div class="s09-c-title">Musyawarah</div>
          <div class="s09-c-desc">Dialog terbuka dan restu tulus.</div>
        </div>
        <div id="s09-c3" class="s09-col">
          <div class="s09-c-title">Kemerdekaan</div>
          <div class="s09-c-desc">Perempuan penentu masa depannya.</div>
        </div>
      </div>
    </div>

    <div id="s09-outro" data-hold>
      <div id="s09-outro-q">“Bagaimana cara terbaik menjaga tradisi sekaligus melindungi hak asasi manusia?”</div>
      <div id="s09-outro-rule"></div>
      <div id="s09-outro-cta">Bagikan pandanganmu di kolom komentar</div>
    </div>
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    tl.fromTo("#s09-sunrise", {{ y: 75, scale: 0.88 }}, {{ y: -35, scale: 1.1, duration: 26.8, ease: "power1.out" }}, 0);
    tl.fromTo("#s09-sunbeams", {{ opacity: 0.14 }}, {{ opacity: 0.34, duration: 26.8, ease: "power1.inOut" }}, 0);
    tl.fromTo("#s09-woman", {{ y: {430 if vert else 285}, opacity: 0 }}, {{ y: {398 if vert else 250}, opacity: 1, duration: 1.1, ease: "power3.out" }}, 7.4);
    tl.fromTo("#s09-q1", {{ opacity: 0, y: 22 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "expo.out" }}, 0.3);
    tl.fromTo("#s09-verdict", {{ opacity: 0, y: 16, scale: 0.94 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(1.3)" }}, 3.5);
    tl.to("#s09-beat1", {{ opacity: 0, y: -18, duration: 0.45, ease: "power2.in" }}, 7.2);
    tl.fromTo("#s09-beat2", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "expo.out" }}, 7.6);
    tl.fromTo("#s09-c1", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 11.1);
    tl.fromTo("#s09-c2", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 12.9);
    tl.fromTo("#s09-c3", {{ opacity: 0, y: 20 }}, {{ opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }}, 15.1);
    tl.to("#s09-beat2", {{ opacity: 0, y: -16, duration: 0.45, ease: "power2.in" }}, 19.2);
    tl.fromTo("#s09-outro", {{ opacity: 0, y: 22, scale: 0.96 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.65, ease: "expo.out" }}, 19.6);
    tl.fromTo("#s09-outro-cta", {{ opacity: 0, y: 10 }}, {{ opacity: 1, y: 0, duration: 0.55, ease: "power3.out" }}, 22.0);
    tl.to("#s09-outro", {{ y: -6, duration: 4.5, ease: "power1.inOut" }}, 22.5);
    window.__timelines["s09"] = tl;
  </script>
</template>
"""


def build_variant(dir_name: str, w: int, h: int, vert: bool):
    proj_dir = SRC_ROOT / dir_name
    comp_dir = proj_dir / "compositions"
    fonts_dst = proj_dir / "assets" / "fonts"
    comp_dir.mkdir(parents=True, exist_ok=True)
    fonts_dst.mkdir(parents=True, exist_ok=True)
    for wf in FONTS_SRC.glob("*.woff2"):
        shutil.copy2(wf, fonts_dst / wf.name)

    (proj_dir / "index.html").write_text(make_index_html(w, h), encoding="utf-8")
    (comp_dir / "captions.html").write_text(make_captions_html(w, h, vert), encoding="utf-8")

    builders = {
        "s01": make_s01,
        "s02": make_s02,
        "s03": make_s03,
        "s04": make_s04,
        "s05": make_s05,
        "s06": make_s06,
        "s07": make_s07,
        "s08": make_s08,
        "s09": make_s09,
    }
    for sid, fn in builders.items():
        (comp_dir / f"{sid}.html").write_text(fn(w, h, vert), encoding="utf-8")
    print(f"Generated v4 {dir_name} ({w}x{h}): index.html + captions.html + 9 full-bleed scenes + fonts")


if __name__ == "__main__":
    build_variant("hf_16x9", 1920, 1080, vert=False)
    build_variant("hf_9x16", 1080, 1920, vert=True)
