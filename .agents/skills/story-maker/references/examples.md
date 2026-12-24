# Story Maker — Worked Indonesian Reference Examples (Lazy Reference)

> Load only when needing concrete tone, TTS cadence, or Green-Dollar packaging examples. All wording obeys `Tools/pipeline/compliance/GREEN_DOLLAR_GUIDE.md` and `Tools/standalone/humanizer/CHEATSHEET.md`.

---

## Example A — Shorts (`9:16`, `55s`) | `Spot the Liar — Pos Jaga Gedung Brankas`
- **Style Fit:** `pastel-stickman-story` (`SKILL/stikman-cerita`) or `handdrawn-cinema`
- **Psychology Stack:** `Loewenstein Information Gap + Zeigarnik Mission + Cognitive Dissonance (TAPI/PADAHAL)`
- **Premise:** Seorang satpam bersumpah tidak pernah meninggalkan pos saat brankas dikosongkan, tapi satu benda kecil di mejanya membongkar alibinya.
- **3 A/B Titles (Green-Dollar Clean):**
  1. *(Curiosity/Gap)* **Coba Perhatikan Meja Pos Satpam Ini—Ada Satu Kebohongan Besar**
  2. *(Contradiction)* **Rekaman CCTV Bersih, Tapi Detektif Langsung Memborgol Penjaganya**
  3. *(Logic Challenge)* **Bisa Tebak Kenapa Alibi "Sempurna" Satpam Ini Langsung Runtuh?**
- **Faceless Thumbnail:** Meja pos jaga remang dengan sorot lampu pada cangkir kopi mengepul di sebelah jam dinding pukul `03:00` | **COVER_TEXT (`3` words, zero overlap):** `"BOHONG DI GELASNYA"`
- **Hook (`2–3s`):** `"Coba deh perhatiin cangkir kopi yang masih hangat di meja satpam ini... Rekaman kamera bersih, tapi gara-gara gelas itu, ia langsung diborgol."`
- **Retention Map:**
  - **Red Herring:** Penonton curiga ada sidik jari asing atau sobekan kunci di dekat cangkir.
  - **Rewatch Clue (0–5s):** Detik pertama menyebut santai kopinya `"masih hangat"` sambil uap tipis naik di meja.
  - **Payoff (`TAPI / PADAHAL`):** Jam dinding sudah pukul tiga pagi, **TAPI** saat detektif pegang cangkirnya masih panas mengepul—**PADAHAL** satpam mengaku menyeduhnya jam dua belas malam, artinya ia baru menyeduh lima menit lalu setelah lari balik dari ruang brankas.
  - **Comment Trigger:** Jeda tebak (`"Tunggu dulu... kamu sudah ketemu celahnya?"`) + tantangan cek ulang detik pertama.

### `[TTS BUBBLE — READY TO COPY]` (ElevenLabs v3 / External TTS)
*(Strip `[emotion]` tags when feeding local `vo_pipeline.py` `edge-tts`/`sapi`.)*
```text
[curious] Coba deh perhatiin cangkir kopi yang masih hangat di meja satpam ini...
[serious] Rekaman kamera bersih.
Pintu brankas juga tidak rusak.
[tense] Anehnya, begitu detektif melirik gelas itu...
satpamnya langsung diborgol.
[calm] Masalahnya begini.
Satpam ini bersumpah tidak pernah beranjak dari pos sejak jam dua belas malam.
Katanya, ia bikin kopi itu tepat tengah malam, lalu duduk manis tiga jam penuh.
Kelihatannya sih aman.
Banyak yang curiga ada sidik jari asing di gagang cangkirnya.
[firm] Bukan itu.
[curious] Tunggu dulu... kamu sudah ketemu celahnya?
Nah, logikanya gini.
Sekarang sudah jam tiga pagi.
[tense] Tapi pas detektif pegang cangkirnya... [whispers] kopi itu masih panas mengepul.
[surprised] Padahal kopi mana mungkin tahan sepanas itu selama tiga jam.
[serious] Artinya, ia baru nyeduh kopi itu lima menit lalu,
tepat habis lari balik dari ruang brankas.
[chuckles] Coba putar ulang detik pertama... siapa yang dari awal udah ngeh soal kopi hangatnya? Tulis di komentar!
```

---

## Example B — Long-Form (`16:9`, `10 min`) | `Mini Whodunit — Vila Salju Terisolasi`
- **Style Fit:** `editorial-collage` or `handdrawn-cinema`
- **Hook (`15s` Ready for TTS):**
  - *(0–3s Click Confirmation)* `"Tiga ahli waris terkunci di vila salju bareng satu surat wasiat yang baru saja hangus di perapian..."`
  - *(4–10s Context & Stakes)* `"Anehnya, semua bersumpah tidur sejak jam sepuluh malam. Tidak ada jejak sepatu di salju luar, dan kalau penyabotnya tidak ketemu sebelum badai reda, seluruh warisan langsung jatuh ke tangan yang salah."`
  - *(11–15s Zeigarnik Mission)* `"Coba deh catat baik-baik satu kalimat salah ucap di meja sarapan nanti... Jawabannya sudah terselip di situ—bisa kamu tangkap sebelum menit kelima?"`
