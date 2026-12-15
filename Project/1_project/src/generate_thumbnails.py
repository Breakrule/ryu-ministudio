import base64, os, subprocess
from playwright.sync_api import sync_playwright

ROOT = r"d:\animation\Mini Studio\Project\1_project"
BUILD = os.path.join(ROOT, "build")
FONTS = os.path.join(ROOT, "assets", "fonts")
os.makedirs(BUILD, exist_ok=True)

def extract_frame(mp4, ts, out_png):
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-ss", f"{ts:.2f}", "-i", mp4, "-frames:v", "1", out_png
    ], check=True)

def b64_file(path):
    with open(path, "rb") as f:
        return base64.b64encode(f.read()).decode("ascii")

bg16 = os.path.join(BUILD, "thumb_bg_16x9.png")
bg9 = os.path.join(BUILD, "thumb_bg_9x16.png")
# t=6.90s is inside silent gap (6.51s..7.40s): zero subtitles, Kampung Adat fully risen, villagers mid-stride!
extract_frame(os.path.join(ROOT, "Piti_Rambang_Sumba_16x9.mp4"), 6.90, bg16)
extract_frame(os.path.join(ROOT, "Piti_Rambang_Sumba_9x16.mp4"), 6.90, bg9)

pf_b64 = b64_file(os.path.join(FONTS, "playfair-display-latin.woff2"))
pj_b64 = b64_file(os.path.join(FONTS, "plus-jakarta-sans-latin.woff2"))
bg16_b64 = b64_file(bg16)
bg9_b64 = b64_file(bg9)

font_css = f"""
@font-face {{
  font-family: 'Playfair Display';
  font-weight: 700 900;
  src: url('data:font/woff2;base64,{pf_b64}') format('woff2');
}}
@font-face {{
  font-family: 'Plus Jakarta Sans';
  font-weight: 600 800;
  src: url('data:font/woff2;base64,{pj_b64}') format('woff2');
}}
"""

html_16x9 = f"""<!doctype html><html><head><meta charset="utf-8"><style>
{font_css}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1920px; height: 1080px; overflow: hidden; position: relative;
  background: #1a1410;
  font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
}}
.bg {{
  position: absolute; inset: 0;
  width: 100%; height: 100%; object-fit: cover;
  filter: contrast(1.06) saturate(1.08);
}}
.vignette {{
  position: absolute; inset: 0;
  background:
    linear-gradient(90deg, rgba(19,14,12,0.88) 0%, rgba(19,14,12,0.62) 40%, rgba(19,14,12,0.10) 68%, rgba(19,14,12,0.18) 100%),
    linear-gradient(180deg, rgba(19,14,12,0.22) 0%, rgba(19,14,12,0.0) 32%, rgba(19,14,12,0.48) 100%);
}}
.frame-rule {{
  position: absolute; inset: 34px;
  border: 2px solid rgba(243, 194, 98, 0.35);
  pointer-events: none;
}}
.content {{
  position: absolute; left: 82px; top: 50%; transform: translateY(-50%);
  max-width: 780px; display: flex; flex-direction: column; gap: 24px;
}}
.eyebrow {{
  display: inline-flex; align-items: center; gap: 14px; width: fit-content;
  padding: 12px 24px; border-radius: 999px;
  background: rgba(24, 34, 62, 0.88);
  border: 2px solid rgba(243, 194, 98, 0.72);
  color: #F8DFAA; font-size: 24px; font-weight: 800; letter-spacing: 0.16em;
  text-transform: uppercase;
  box-shadow: 0 10px 28px rgba(0,0,0,0.35);
}}
.dot {{ width: 10px; height: 10px; border-radius: 50%; background: #E36B42; }}
h1 {{
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 130px; font-weight: 900; line-height: 0.94; letter-spacing: -0.015em;
  color: #FFF8EC;
  text-shadow: 0 12px 36px rgba(0,0,0,0.68), 0 3px 0 rgba(48, 22, 10, 0.85);
}}
.sub-pill {{
  display: inline-flex; align-items: center; width: fit-content;
  padding: 18px 34px; border-radius: 12px;
  background: linear-gradient(135deg, #B84226 0%, #8E2C18 100%);
  border: 2.5px solid #F3C262;
  color: #FFF9EE; font-size: 56px; font-weight: 800; letter-spacing: 0.06em;
  box-shadow: 0 14px 36px rgba(0,0,0,0.48);
}}
.bar {{
  width: 140px; height: 6px; border-radius: 4px;
  background: linear-gradient(90deg, #F3C262, #E36B42);
}}
.meta {{
  color: #F4E7CE; font-size: 26px; font-weight: 700; letter-spacing: 0.08em;
  text-transform: uppercase; text-shadow: 0 4px 14px rgba(0,0,0,0.8);
}}
</style></head><body>
  <img class="bg" src="data:image/png;base64,{bg16_b64}">
  <div class="vignette"></div>
  <div class="frame-rule"></div>
  <div class="content">
    <div class="eyebrow"><span class="dot"></span>SUMBA · NUSA TENGGARA TIMUR</div>
    <h1>PITI<br>RAMBANG</h1>
    <div class="sub-pill">ADAT VS HUKUM?</div>
    <div class="bar"></div>
    <div class="meta">Tradisi Lama · Pergeseran · Hak Perempuan</div>
  </div>
</body></html>"""

html_9x16 = f"""<!doctype html><html><head><meta charset="utf-8"><style>
{font_css}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
body {{
  width: 1080px; height: 1920px; overflow: hidden; position: relative;
  background: #1a1410;
  font-family: 'Plus Jakarta Sans', 'Segoe UI', sans-serif;
}}
.bg {{
  position: absolute; inset: 0;
  width: 100%; height: 100%; object-fit: cover;
  filter: contrast(1.06) saturate(1.08);
}}
.vignette {{
  position: absolute; inset: 0;
  background:
    linear-gradient(180deg, rgba(18,13,11,0.86) 0%, rgba(18,13,11,0.58) 32%, rgba(18,13,11,0.08) 54%, rgba(18,13,11,0.22) 72%, rgba(18,13,11,0.88) 100%);
}}
.frame-rule {{
  position: absolute; inset: 32px;
  border: 2px solid rgba(243, 194, 98, 0.36);
  pointer-events: none;
}}
.top {{
  position: absolute; left: 68px; right: 68px; top: 155px;
  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 24px;
}}
.eyebrow {{
  display: inline-flex; align-items: center; gap: 12px;
  padding: 12px 26px; border-radius: 999px;
  background: rgba(24, 34, 62, 0.90);
  border: 2px solid rgba(243, 194, 98, 0.78);
  color: #F8DFAA; font-size: 24px; font-weight: 800; letter-spacing: 0.16em;
  text-transform: uppercase;
}}
.dot {{ width: 10px; height: 10px; border-radius: 50%; background: #E36B42; }}
h1 {{
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 142px; font-weight: 900; line-height: 0.94;
  color: #FFF8EC;
  text-shadow: 0 12px 36px rgba(0,0,0,0.75), 0 3px 0 rgba(48, 22, 10, 0.9);
}}
.bottom {{
  position: absolute; left: 68px; right: 68px; bottom: 260px;
  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 22px;
}}
.sub-pill {{
  display: inline-flex; align-items: center;
  padding: 20px 42px; border-radius: 14px;
  background: linear-gradient(135deg, #B84226 0%, #8E2C18 100%);
  border: 2.5px solid #F3C262;
  color: #FFF9EE; font-size: 56px; font-weight: 800; letter-spacing: 0.06em;
  box-shadow: 0 14px 38px rgba(0,0,0,0.55);
}}
.meta {{
  color: #F5E9D1; font-size: 27px; font-weight: 700; letter-spacing: 0.08em;
  text-transform: uppercase; text-shadow: 0 4px 16px rgba(0,0,0,0.85);
}}
</style></head><body>
  <img class="bg" src="data:image/png;base64,{bg9_b64}">
  <div class="vignette"></div>
  <div class="frame-rule"></div>
  <div class="top">
    <div class="eyebrow"><span class="dot"></span>SUMBA · NUSA TENGGARA TIMUR</div>
    <h1>PITI<br>RAMBANG</h1>
  </div>
  <div class="bottom">
    <div class="sub-pill">ADAT VS HUKUM?</div>
    <div class="meta">Tradisi Lama · Pergeseran · Hak Perempuan</div>
  </div>
</body></html>"""

h16 = os.path.join(BUILD, "_thumbnail_16x9.png.html")
h9 = os.path.join(BUILD, "_thumbnail_9x16.png.html")
with open(h16, "w", encoding="utf-8") as f: f.write(html_16x9)
with open(h9, "w", encoding="utf-8") as f: f.write(html_9x16)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1920, "height": 1080})
    pg.goto(f"file:///{h16.replace(os.sep, '/')}", wait_until="load")
    pg.evaluate("document.fonts.ready")
    pg.screenshot(path=os.path.join(ROOT, "thumbnail_16x9.png"))
    pg.set_viewport_size({"width": 1080, "height": 1920})
    pg.goto(f"file:///{h9.replace(os.sep, '/')}", wait_until="load")
    pg.evaluate("document.fonts.ready")
    pg.screenshot(path=os.path.join(ROOT, "thumbnail_9x16.png"))
    b.close()

print("THUMBNAILS_GENERATED_OK")
