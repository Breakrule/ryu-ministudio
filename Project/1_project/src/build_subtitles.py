#!/usr/bin/env python3
"""Generate exact VO-synced ASS subtitles (16:9 1920x1080 & 9:16 1080x1920)
locked to all 43 verified speech envelope segments of Project/1_project/assets/voiceover.mp3 (+0.50s offset).
"""
from pathlib import Path

PROJ = Path(r"d:\animation\Mini Studio\Project\1_project")
OUT_16 = PROJ / "build" / "subtitles_16x9.ass"
OUT_9 = PROJ / "build" / "subtitles_9x16.ass"
OFFSET = 0.50  # matches adelay=500|500 in build_audio.py

# Exact ground-truth cues: (t_audio_start, t_audio_end, text) <=48 chars per cue!
CUES = [
    (0.09,   2.31, "Di Pulau Sumba, Nusa Tenggara Timur,"),
    (2.70,   4.30, "ada istilah lama yang memicu"),
    (4.30,   6.01, "perdebatan besar di seluruh Indonesia."),
    (6.90,   8.46, "Orang menyebutnya Piti Rambang,"),
    (8.94,  11.15, "atau lebih dikenal sebagai kawin tangkap."),
    (13.39, 15.95, "Dalam bahasa lokal Sumba Barat dan Sumba Barat Daya,"),
    (16.35, 18.35, "Piti Rambang secara harfiah berarti"),
    (18.35, 20.35, "mengambil atau menarik secara paksa,"),
    (20.91, 23.84, "dikenal juga di sebagian wilayah sebagai Yappa Mawinne."),
    (24.43, 27.60, "Namun sesepuh adat Marapu dan kajian antropologi"),
    (27.60, 30.85, "mencatat perbedaan besar tradisi lama & praktik kini."),
    (31.56, 35.10, "Dulu, Piti Rambang bagian dari protokol perjodohan"),
    (35.10, 38.00, "yang sudah disepakati kedua keluarga besar"),
    (38.00, 40.86, "lengkap dengan tata krama adat & rencana belis."),
    (42.42, 46.16, "Bahkan pepatah Sumba mengibaratkan perempuan\\Nseperti gori dan pigang,"),
    (46.68, 48.85, "guci dan piring giok yang dijaga penuh hormat."),
    (49.61, 53.17, "Masalah muncul ketika praktik itu\\Nbergeser jauh dari akar adatnya."),
    (53.88, 55.35, "Sejak akhir 2019,"),
    (55.62, 56.85, "Juni 2020,"),
    (57.18, 60.97, "hingga terulang pada 7 September 2023\\Ndi Sumba Barat Daya,"),
    (61.38, 64.97, "rekaman pengambilan perempuan di ruang publik\\Nmemicu kegemparan nasional."),
    (65.50, 68.23, "Perempuan dibawa pergi tanpa persetujuan dirinya"),
    (68.46, 69.65, "maupun restu keluarga."),
    (70.19, 73.00, "Sebagian oknum memakainya untuk\\Nmemotong negosiasi belis"),
    (73.00, 75.86, "atau menekan keluarga korban lewat rasa malu sosial."),
    (76.35, 78.19, "Tokoh adat Marapu sendiri menegaskan,"),
    (78.55, 81.63, "pemaksaan di jalanan semacam itu\\Nmembajak nilai leluhur."),
    (82.11, 84.67, "Dari sisi hak asasi manusia dan hukum Indonesia,"),
    (84.90, 86.41, "garis batasnya sangat tegas."),
    (86.93, 90.89, "UU Perkawinan mensyaratkan persetujuan sukarela\\Nkedua calon mempelai,"),
    (91.33, 96.40, "sementara UU Hak Asasi Manusia menjamin\\Nkemerdekaan dan rasa aman setiap warga."),
    (96.80, 101.12, "Pelaku pemaksaan dapat dijerat pasal penculikan\\Ndalam Kitab Undang-Undang Hukum Pidana,"),
    (101.57, 103.91, "serta Pasal 10 UU Nomor 12 Tahun 2022"),
    (104.13, 109.21, "tentang Tindak Pidana Kekerasan Seksual\\Nmengenai pemaksaan perkawinan."),
    (109.65, 115.39, "Komnas Perempuan dan pemda se-Sumba melalui\\Nnota kesepahaman serta deklarasi bersama menegaskan,"),
    (115.84, 120.52, "dalih tradisi tidak bisa membenarkan pelanggaran\\Nhukum dan perampasan hak perempuan."),
    (121.06, 124.18, "Lalu, apakah kawin tangkap masih relevan\\Ndi zaman sekarang?"),
    (124.59, 128.85, "Jawabannya jelas: praktik pemaksaan sudah\\Ntidak memiliki tempat di masa kini."),
    (129.31, 132.72, "Budaya yang kuat selalu mampu\\Nbertumbuh bersama kemanusiaan."),
    (133.29, 136.54, "Menjaga keagungan adat Sumba berarti merawat tenun,"),
    (136.88, 137.89, "musyawarah keluarga,"),
    (138.24, 139.72, "dan penghormatan pada perempuan,"),
    (140.40, 144.80, "sekaligus memastikan setiap perempuan merdeka\\Nmenentukan hidup dan masa depannya sendiri."),
    (145.44, 150.76, "Menurutmu, bagaimana cara terbaik menjaga tradisi\\Nsekaligus melindungi hak asasi manusia?"),
]


def fmt_ass(sec: float) -> str:
    cs = int(round(max(0.0, sec) * 100))
    h = cs // 360000
    m = (cs % 360000) // 6000
    s = (cs % 6000) // 100
    c = cs % 100
    return f"{h}:{m:02d}:{s:02d}.{c:02d}"


def write_ass(path: Path, w: int, h: int, vert: bool):
    # Clean borderless opaque-box documentary subtitles inside safe zones:
    # 16:9: bottom margin 52px, font 34px; 9:16: bottom margin 465px (clears TikTok/Reels/Shorts!), font 38px
    fs = 38 if vert else 34
    mv = 470 if vert else 52
    ml = 130 if vert else 160
    mr = 130 if vert else 160
    header = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {w}
PlayResY: {h}
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: DocSub,Segoe UI,{fs},&H00F4FBFF,&H000000FF,&H4818120E,&H00000000,-1,0,0,0,100,100,0,0,3,12,0,2,{ml},{mr},{mv},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    lines = []
    for a, b, txt in CUES:
        t0 = fmt_ass(a + OFFSET)
        t1 = fmt_ass(b + OFFSET)
        # Subtle smooth fade (110ms in / 110ms out)
        lines.append(f"Dialogue: 0,{t0},{t1},DocSub,,0,0,0,,{{\\fad(110,110)}}{txt}")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(header + "\n".join(lines) + "\n", encoding="utf-8")
    print(f"Wrote {path.name} ({len(lines)} exact VO-synced cues)")


if __name__ == "__main__":
    write_ass(OUT_16, 1920, 1080, vert=False)
    write_ass(OUT_9, 1080, 1920, vert=True)
