# Kidsjoy

App game edukatif dua bahasa (Indonesia/Inggris) untuk iPad. HTML, CSS, dan JavaScript biasa; tidak perlu proses build.

## Menjalankan di komputer

    python -m http.server 8420

Buka http://localhost:8420. File `index.html` tidak bisa dibuka langsung dengan klik dua kali.

## Memasang di iPad

1. Unggah isi folder ini ke hosting statis HTTPS (misalnya Netlify, Cloudflare Pages, atau GitHub Pages).
2. Buka alamatnya di Safari iPad, tunggu sampai halaman utama tampil lengkap.
3. Bagikan > Tambah ke Layar Utama. Buka dari ikon itu sekali saat online; setelahnya bisa dimainkan offline.

Mode offline hanya aktif lewat HTTPS. Lewat alamat WiFi rumah (`http://192.168...`) app tetap bisa dicoba, tetapi harus tersambung.

## Mengubah isi

| Ingin mengubah | File |
|---|---|
| Nama anak, bahasa awal | `shared/config.js` |
| Kosakata | `shared/words.js` |
| Daftar dan warna game | `games/registry.js` |
| Satu game | `games/<nama>/` (`game.js`, `style.css`, `thumb.svg`) |
| Gambar Mewarnai dan Jigsaw | `shared/scenes.js` |
| Bentuk dan benda di Jejak Bentuk | `games/shapes/shapes.js` |
| Gambar Sambung Titik | `games/dots/pictures.js` |
| Maskot | `shared/dino.js` |
| Kalimat yang diucapkan | `shared/phrases.js` |
| Musik latar (file, titik loop) | `assets/musik/index.json` |
| Volume musik | `shared/music.js` |
| Ejaan klip suara | `tools/suara/daftar.mjs` |

Klip suara dibuat di komputer dengan `node tools/suara/buat-suara.mjs` (petunjuk ada di awal file itu) dan diperiksa lewat `tools/suara/dengar.html`.

Setelah mengubah file apa pun, naikkan `VERSION` di `sw.js` sebelum mengunggah, supaya iPad mengambil versi baru.

Foto yang ditambahkan di Jigsaw hanya disimpan di perangkat (IndexedDB) dan tidak ikut diunggah.

three.js 0.180 (lisensi MIT) ada di `shared/vendor/`.
