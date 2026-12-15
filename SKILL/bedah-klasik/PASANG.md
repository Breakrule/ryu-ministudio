# bedah-klasik: cara pasang

Skill Claude Code untuk membuat video penjelasan vertikal 9:16 berbahasa Indonesia, sekitar
40 detik: benda sehari-hari dibangun ulang dalam 3D, dibelah supaya cara
kerjanya terlihat, dengan narasi, caption per kata, angka yang bergerak, dan efek suara. Dua
contoh ikut di dalamnya: tangki kloset dan pentil ban.

Tampilannya gaya klasik: ruangan abu-abu hangat, garis tinta di setiap bagian, judul di kiri atas,
angka besar dengan grafik kecil dan label status, caption per kata dengan sorotan kuning.

## Yang dibutuhkan

- **Claude Code** (aplikasi desktop atau terminal). Skill ini tidak jalan di chat biasa claude.ai,
  karena perlu menjalankan program di komputermu.
- **Python 3.10+**, **ffmpeg**, **Node.js 20+**, dan koneksi internet.
- Paket Python: `pip install faster-whisper numpy edge-tts`

## Pasang

1. Ekstrak zip ini di mana saja, misalnya `Documents/bedah-klasik`.
2. Cek alat (memberi tahu apa yang belum ada dan cara memasangnya):

   ```
   python -I bedah-klasik/scripts/cek_alat.py
   ```

3. Pasang skill-nya ke Claude Code:

   ```
   python -I bedah-klasik/scripts/install.py
   ```

4. Buka sesi Claude Code **baru** di folder kerjamu, lalu bilang misalnya:
   *"bikin video bedah kompor gas"* atau *"bikin video kayak contoh pentil ban"*.

Windows: kalau muncul error huruf/encoding, jalankan `set PYTHONIOENCODING=utf-8` dulu
(PowerShell: `$env:PYTHONIOENCODING="utf-8"`).

## Yang perlu kamu tahu

- **Warna.** Kuning untuk sorotan caption, merah untuk kata penting di judul. Mau warna lain? Minta
  Claude mengubahnya di `template/compositions/`.
- **Suara.** Gratis lewat edge-tts. Kalau mau lebih natural, pakai ElevenLabs: generate di web
  ElevenLabs lalu kirim file mp3-nya ke Claude, atau isi `ELEVENLABS_API_KEY` supaya Claude yang
  generate (memakai kreditmu).
- **Render** satu video makan waktu sekitar 6–12 menit. Claude menjalankannya di belakang.
- Episode dibuat di folder `episodes/` di dalam folder kerjamu, bukan di dalam folder skill.
- Kamu tetap yang memutuskan: topik, naskah, suara, dan hasil akhir. Claude berhenti dan bertanya di
  setiap titik itu. Posting tetap kamu lakukan sendiri.

## Isi folder

| Folder | Isi |
|---|---|
| `SKILL.md` | Petunjuk untuk Claude: 10 tahap dari topik sampai posting |
| `references/` | Detail tiap tahap (naskah, beats, juri, suara, format, gaya 3D, API kit) |
| `scripts/` | Alat: episode baru, suara, timing kata, build, cek audio, cek alat |
| `kit/` | Tampilan 3D bersama (three.js) |
| `template/` | Template halaman, file awal episode, efek suara |
| `examples/` | Contoh kloset dan pentil ban, tanpa file suara (`sheet.jpg` = cuplikan hasilnya) |
