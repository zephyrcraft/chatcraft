# ChatCraft

[English](./README.md) | **Bahasa Indonesia**

ChatCraft adalah editor CSS berbasis browser untuk mendesain tampilan YouTube Live Chat di OBS Studio. Semuanya berjalan langsung di browser tanpa backend atau akun, dan setiap perubahan langsung terlihat di live preview.

Coba langsung: [trychatcraft.vercel.app](https://trychatcraft.vercel.app/)

<p align="center">
  <img src="./public/readme-presets-styled.jpg" alt="ChatCraft — Pratinjau Preset Cozy Talk" width="100%" />
</p>

<table width="100%">
  <tr>
    <td width="33%"><img src="./public/readme-presets-default.jpg" alt="ChatCraft — Galeri Preset (YouTube Default)" width="100%" /></td>
    <td width="33%"><img src="./public/readme-component.jpg" alt="ChatCraft — Freeform Card Composer (Split View)" width="100%" /></td>
    <td width="33%"><img src="./public/readme-layout.jpg" alt="ChatCraft — Pengaturan Tata Letak & Permukaan Kartu" width="100%" /></td>
  </tr>
</table>

## Apa yang bisa dilakukan

- Mulai dari 12 preset bawaan yang kontrasnya sudah lolos cek WCAG AA (mulai dari YouTube Default, Cozy Talk, Risograph Zine, Anime Pop, Carbon Apex, sampai Cyber Ticker), atau unggah gambar apa saja untuk mengambil palet warnanya otomatis lengkap dengan tombol Undo. Kamu bisa mencari preset, menyaring per kategori, menandai favorit, menyimpan preset sendiri, memperbarui atau mengembalikan preset bawaan secara lokal, mengganti nama tema tersimpan langsung di tempat, serta impor dan ekspor cadangan JSON.
- Buka tab `Component` untuk memakai Split View yang lebarnya bisa digeser (`30%–70%`) bagi kedelapan jenis kartu chat. Geser, ubah ukuran, putar, miringkan, dan atur urutan layer sesukamu, pilih 4 Layout Recipes sekali klik (`Nameplate`, `RPG Box`, `Cyber HUD`, `Clean Bubble`), ratakan posisi lewat Quick Align, atau tempelkan satu elemen ke elemen lain memakai CSS Anchor Positioning (`Side`, `Align`, dan `Gap`).
- Pilih tampilan 1 baris inline, 2 baris stacked, atau bar horizontal di bawah layar, dengan arah aliran dari atas ke bawah maupun bawah ke atas. Pengaturan Card Surface dibagi ke dalam Fill & Texture, Border & Shape, dan FX & Ornaments yang mencakup gradien, sampai 6 warna baris bergantian, pola permukaan, gambar kartu lokal, backdrop blur, bayangan, garis aksen, pudar tepi, ornamen sudut, kilau holografik, hingga border animasi (`Rainbow`, `Pulse`, atau `Shimmer` dengan warna pilihan sendiri).
- Pakai Google Fonts (dengan `@import` otomatis) atau font lokal di komputermu, bedakan font nama penulis dari isi pesan, lalu tambahkan outline, glow, atau teks gradien. Color picker warna teks menampilkan rasio kontras WCAG (`AAA`, `AA`, atau `Low`) langsung di dalam popover. Atur gaya peran Regular, Member, Moderator, dan Owner secara terpisah, sesuaikan jarak/glow badge dan gerak emote, serta kustomisasi kartu Super Chat, Super Sticker, Membership, dan Gift / Jewels.
- Gabungkan animasi masuk dan animasi keluar otomatis berbasis `@keyframes` yang aman di OBS bersama editor Custom CSS bawaan yang menyediakan 6 selector YouTube siap sisip, 6 snippet siap pakai, indentasi `Tab`, tombol format sekali klik, dan pemeriksa sintaks langsung.
- Lihat hasil edit di dalam `iframe` terisolasi yang meniru struktur DOM YouTube Live Chat (`yt-live-chat-*` dan `yt-gift-message-view-model`). Nyalakan Side-by-Side Compare untuk membandingkan temamu berdampingan dengan YouTube Default, coba mockup layar OBS 16:9 atau 9:16, zoom dan pan, simpan tangkapan layar PNG, jalankan Auto-Stream (`1x`, `2x`, `Raid`) atau Hype Burst, kirim pesan tes buatan sendiri, atau tampilkan Onyx si maskot studio opsional.
- Salin CSS dalam format Pretty atau Minified sekali klik maupun unduh file `.css`, cek status OBS Ready, lalu lompat ke bagian CSS tertentu atau salin per bagian saja. Tersedia juga Command Palette dwibahasa (`Ctrl+K`), Undo/Redo (`Ctrl+Z` / `Ctrl+Y`) yang ikut menyinkronkan preset aktif, tautan berbagi berbasis URL hash dengan konfirmasi impor, panduan OBS di dalam aplikasi, Quick Tour 7 langkah (`Alt+G`), dan tombol ganti bahasa Inggris/Indonesia (`Alt+L`).

## Tech stack

- React 19, TypeScript, dan Vite 6
- Tailwind CSS v4 dan Lucide React
- Vitest dan React Testing Library

## Menjalankan secara lokal

```bash
# Pasang dependensi
npm install

# Jalankan server pengembangan
npm run dev

# Cek tipe TypeScript
npm run typecheck

# Jalankan unit test dan integration test
npm test

# Build untuk produksi
npm run build
```

## Cara memasang CSS di OBS Studio

1. Buka YouTube Studio Live Control Room, klik menu titik tiga di jendela chat, pilih **Pop out chat**, lalu salin tautannya (`https://www.youtube.com/live_chat?is_popout=1&v=YOUR_VIDEO_ID`).
2. Di OBS Studio, tambahkan **Browser Source**, tempel tautan pop-out tadi, dan atur ukurannya ke `400 × 600` (standar), `420 × 1080` (tinggi penuh), atau `960 × 120` / `1920 × 120` untuk tata letak bar horizontal.
3. Klik **Copy CSS** di ChatCraft lalu tempel ke kolom **Custom CSS** di properti Browser Source.
4. Klik **OK**. Jika font atau warna belum langsung berubah, klik **Refresh cache of current page** di bagian bawah properti Browser Source.
