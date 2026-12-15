---
name: robmotion
description: Pembuat video cerita 3D vertikal 9:16 bergaya "game showcase" & viral story ("In this town, ..." / sejarah / kisah tokoh) dengan avatar balok plastik (MP4 H.264+AAC, pratinjau 540x960@30, final 1080x1920@60) dari VOICEOVER, ditenagai Remotion + React Three Fiber (tanpa Roblox Studio/MCP). Menggabungkan mesin 3D R3F (avatar balok berwajah stiker, set 3D per cerita, kerumunan, bendera, FX, caption sinkron VO) dengan referensi penceritaan viral terukur (`viral_patterns.md`, `story.md`, `directing.md`, `camera_and_shots.md`, `styles.md`, `craft.md`). Gunakan setiap kali user ingin video gaya Roblox/avatar balok, cerita "In this town", video sejarah/kisah/tokoh dengan karakter blocky 3D, atau melampirkan VO untuk dijadikan film avatar balok. Mendukung Bahasa Indonesia maupun English sesuai bahasa user.
---

# RobMotion (Blocky 3D Story & Showcase Engine)

Film pendek 3D vertikal (`9:16`) bergaya avatar balok plastik: tokoh blocky berwajah stiker beraksi di
dunia 3D Remotion + React Three Fiber (offline, deterministik, tanpa Roblox Studio/MCP), dipotong atau
digerakkan mengikuti VO, dengan struktur cerita viral terukur dan caption sinkron VO.

`SKILL_DIR` = folder tempat file ini berada. Jangan pernah mengubah isi `SKILL_DIR` saat membuat proyek;
catatan khusus proyek ditulis di `NOTES.md` proyek.

## Cara bicara dengan user

- Ikuti bahasa user (**Bahasa Indonesia** atau **English**; default Bahasa Indonesia yang ramah dan sederhana).
  Jangan tampilkan perintah terminal, nama file internal, atau istilah teknis kecuali user bertanya.
- Satu pertanyaan per giliran, lewati yang sudah terjawab.
- Karakter, tempat, dan bendera **orisinal**: avatar balok generik, tanpa logo, nama, UI, atau aset game
  bermerek. Jika user minta "gaya Roblox", buat gaya avatar balok yang mirip nuansanya, bukan salinan aset.
- Tokoh suci yang tidak boleh digambarkan (mis. Nabi) divisualkan secara simbolik (cahaya, buku bersinar, kaligrafi abstrak).

## Dua Mode Kamera & Gaya (pilih sesuai cerita)

1. **Mode Game Showcase (Hard-Cut Cepat):** Potongan keras 1,2–3,5 dtk dengan goyang handheld, punch-in zoom, low-angle, aerial, dan caption kuning satu kata — cocok untuk kisah sejarah, epik, atau tempo viral cepat (`references/gaya-visual.md`).
2. **Mode Story / "In This Town" (Player-Camera & Tempat Hidup):** Sedikit tempat yang dikunjungi ulang (49–83% potongan di tempat sama), kamera lebar bergaya player-camera di atas tinggi kepala, 2+ karakter dalam frame, wajah terbaca <= 1,5 dtk pertama, kerumunan latar hidup, dan eskalasi cerita beraturan + twist (`references/viral_patterns.md`, `references/story.md`, `references/directing.md`, `references/camera_and_shots.md`, `references/styles.md`).

## Alur kerja

1. **Brief & Naskah.** Tangkap: ide cerita/topik, bahasa VO/caption, VO (file audio atau dibuat), dan mode gaya (`references/styles.md`).
   - Untuk cerita naratif / *"In this town"*, gunakan struktur 8-beat + hook check <= 1,5 dtk dari [references/story.md](references/story.md) dan baseline [references/viral_patterns.md](references/viral_patterns.md).
   - Default: 9:16, durasi = panjang VO. Rangkum dalam 3–4 baris + 2–3 detail yang ditanam, minta satu konfirmasi.
2. **Siapkan proyek** (minta izin dulu; pemasangan pertama mengunduh ±400 MB paket + ±170 MB Chrome headless):
   `node SKILL_DIR/new-project.mjs <folder> [--with-example]` → `npm install` → `npm run check-env` →
   `npm run smoke`, lalu **lihat** `out/smoke/_sheet.jpg`. Jangan menjanjikan render sebelum still smoke benar.
   Tanpa GPU: set env `GL=swangle` (sangat lambat — beri tahu user sekali).
3. **VO & Timestamp Kata.** Gunakan `Tools/pipeline/audio/vo_pipeline.py` via `Tools/runtimes/playwright/pw_python.cmd` (atau `pw_python.cmd scripts/transcribe.py ...`) untuk menghasilkan `vo.wav` + `words.json`. **Aturan Zero-Trademark:** jangan sebut merek "Roblox" di judul/deskripsi/visual — beri nama gaya *Blocky 3D Showcase* / *Stylized Low-Poly Drama*, dan manfaatkan `Tools/upgrades/modern_props_and_cast.js` untuk properti/karakter modern non-historis.
4. **Arahkan (Staging & Shot List).** Baca [references/gaya-visual.md](references/gaya-visual.md) dan [references/directing.md](references/directing.md) (serta [references/camera_and_shots.md](references/camera_and_shots.md) untuk komposisi & rute kamera; [references/craft.md](references/craft.md) bila butuh referensi sinematografi mendalam).
   - Tulis daftar shot per frasa VO (setiap event terikat kata/detik VO), daftar pemeran (1 hero konsisten + 1–2 rekan + figuran hidup), daftar set/tempat, dan momen efek (*"Show it, then top it"* — tanpa menambah cerita di luar naskah).
   - Untuk cerita multi-tempat, rencanakan dan uji **Tempat 1 dulu** (5–15 dtk) sebelum membangun semua tempat.
5. **Bangun.** Baca [references/membangun-film.md](references/membangun-film.md). Buat
   `src/films/<id>/` (sets, shots, captions, film.ts), daftarkan di `src/Root.tsx`. Pelajari film contoh
   `src/films/konstantinopel/` (bila disalin dengan `--with-example`) sebagai pola lengkap 45 shot.
6. **Cek still.** `npm run typecheck`, lalu `node scripts/stills.mjs <Id>Preview <detik,...> out/qa`
   di tengah setiap shot (dan strip 0,25 dtk untuk 3 dtk pertama agar hook langsung terbaca). Periksa memakai [references/qa-dan-masalah.md](references/qa-dan-masalah.md); perbaiki semua temuan dalam satu putaran sampai lolos.
7. **Pratinjau.** `npx remotion render <Id>Preview out/preview.mp4` (VO ikut). Cek sinkron VO, lalu
   tunjukkan ke user dan minta persetujuan (biasanya ada 1–2 putaran revisi; sampaikan sekali saja).
8. **Final.** `npm run render:final -- --comp=<Id>Final --out=out/<id>_1080x1920_60fps.mp4 --vo=public/audio/<vo> --offset=<offset>`
   (opsional `--music=… --musicDb=-20`, `--sfx=…`). Jalankan dengan timeout panjang; bila terhenti,
   jalankan ulang perintah yang sama — segmen yang sudah jadi dilewati.
9. **Verifikasi & laporkan.** ffprobe (1080x1920, 60 fps, h264+aac), kenyaringan ±−14 LUFS,
   `silencedetect` membandingkan jeda VO asli vs hasil (selisih ≈ offset), dan ekstrak 4–6 frame dari MP4 lalu lihat.
   Laporkan jujur apa yang sudah dan belum dicek, beserta lokasi file.

## Aturan teknis wajib

- Semua animasi dihitung dari waktu (`T`, `tl`) — tidak ada `useFrame` untuk animasi, jam dinding, atau acak tanpa seed (`mulberry32`).
- Edit file kode dengan tool Edit/Write, bukan PowerShell `Set-Content` (merusak karakter UTF-8).
- Satu proyek per film; jangan salin cerita, pemeran, atau set film contoh ke film baru tanpa diubah.

## Referensi

- `references/gaya-visual.md` — palet, proporsi avatar, ekspresi wajah, caption & tempo RobMotion
- `references/membangun-film.md` — arsitektur kode R3F/Remotion (`Avatar`, `Panggung`, `sets`, `shots`, `fx`)
- `references/qa-dan-masalah.md` — daftar cek visual still & pemecahan masalah render
- `references/viral_patterns.md` — baseline terukur video viral vs lemah (hook 1,5 dtk, tempat, kamera, wajah, suara)
- `references/story.md` — struktur 8-beat cerita viral (*"In this town, ..."*), aturan penulisan & cek hook
- `references/directing.md` — staging per kalimat (*"Show it, then top it"*), toolbox mood (Funny/Exciting/Mysterious/Eerie/Warm)
- `references/camera_and_shots.md` — ukuran shot per kalimat, player-camera, rute, jarak & framing 9:16
- `references/styles.md` — menu variasi gaya (dunia warna, cast, wajah, kamera, caption, cahaya)
- `references/craft.md` — riset sinematografi & penyuntingan (baca sesuai kebutuhan)
