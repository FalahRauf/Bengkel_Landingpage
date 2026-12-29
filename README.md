# Landing Page Interaktif Berkah Jaya Motor Purwokerto

Proyek landing page interaktif berbasis **100% frontend** untuk **Berkah Jaya Motor Purwokerto** (Arcawinangun, Purwokerto Timur). Dirancang untuk memperkuat identitas digital bengkel sekaligus membantu pelanggan memahami kondisi motor dan perkiraan biaya servis sebelum datang langsung.

Dikembangkan oleh **Tim Zhangg bebas katanya** (SMK Telkom Purwokerto) untuk kompetisi **VIBEIT 2026: Vibe Coding Landing Page UMKM - Informatics Expo Universitas Islam Indonesia (UII)**.

> Panduan workflow AI & tim: baca [AGENTS.md](AGENTS.md), [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), dan [docs/VIBECODING_LOG.md](docs/VIBECODING_LOG.md).  
> Ringkasan spesifikasi fitur (format PDF ramah HP): [docs/Spesifikasi-Fitur-Landing-Page-Bengkel.pdf](docs/Spesifikasi-Fitur-Landing-Page-Bengkel.pdf).

## Ringkasan Situs & Fitur Utama

1. **Hero Pintu Garasi & Live Status WIB:** Animasi pintu garasi interaktif dengan papan status operasional real-time zona WIB (`Asia/Jakarta`), pembuka keluhan pengendara, dan navigasi cepat ke layanan utama.
2. **Galeri Interaktif:** Dokumentasi visual aktivitas bengkel dengan efek fisika ringan berbasis `matter-js` (mendukung fallback statis untuk mode pengurangan gerak).
3. **Tentang Bengkel & LanyardBadge:** Profil singkat Berkah Jaya Motor Purwokerto dilengkapi kartu identitas interaktif (`LanyardBadge`) yang dapat dibalik dan digerakkan.
4. **Anatomi Motor 3D (12 Model):** Eksplorasi 3D interaktif untuk 12 model motor (matic dan manual/sport/trail) lengkap dengan pembongkaran 4 zona fisik, inspeksi komponen 360 derajat, serta panduan gejala dan perawatan.
5. **Kalkulator Jadwal Oli & Perawatan Berkala + `.ics`:** Perhitungan perkiraan interval oli dan komponen perawatan berkala sesuai tipe motor, sistem pendingin, serta intensitas pemakaian (harian/mingguan), lengkap dengan unduhan pengingat kalender lokal `.ics`.
6. **Estimasi Servis, Nota & Brief WA:** Katalog layanan dan perbaikan terkelompok dengan filter kategori, pilihan opsi suku cadang, panel nota estimasi real-time, serta generator pesan WhatsApp terstruktur.
7. **Lokasi, Jadwal 7 Hari & Informasi Kunjungan:** Peta Google Maps embed (`Arcawinangun, Purwokerto Timur`), jadwal operasional Senin sampai Minggu dengan penanda hari aktif WIB, pola keramaian, komitmen bengkel, dan FAQ.
8. **Asisten Tanya Motor:** Chatbot konsultasi perawatan motor (`src/components/AssistantShell.jsx` & `src/modules/assistant/`) dengan dukungan `/api/chat` berbasis Gemini dan fallback panduan lokal otomatis.

## Tech Stack

* **React 19** + **Vite 6**
* **Tailwind CSS v4** (`@tailwindcss/vite`)
* **Three.js** (visualisasi 3D Anatomi Motor), **Matter.js** (fisika galeri), **Motion** (animasi UI)
* **Lucide React** (ikon berlisensi ISC)
* Target Deploy: **Vercel** (statis `dist/` + serverless function `/api/chat.js`)

## Menjalankan Secara Lokal

```bash
npm install      # install dependency
npm run dev      # jalankan server development
npm run build    # build produksi ke folder dist/
npm run preview  # pratinjau hasil build produksi
```

## Disclaimer Keselamatan & Data

Seluruh panduan teknis, tanda kerusakan, dan interval ganti oli di website bersifat **edukasi & estimasi awal**, bukan pengganti diagnosa fisik oleh mekanik profesional.

## Lisensi, Hak Cipta & Disclaimer Merek Dagang

Daftar lengkap atribusi kode pihak ketiga (MIT), lisensi font (`OFL-1.1`), paket NPM (MIT/ISC), asal-usul foto asli maupun aset visual berbantuan AI, serta catatan verifikasi file HDR tersedia di [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Merek dagang sepeda motor seperti Honda, Yamaha, Suzuki, Kawasaki, serta nama model yang tercantum di situs ini merupakan milik masing-masing pemegang merek dan hanya digunakan untuk keperluan edukasi perawatan motor.

## Tanya Motor di Vercel

Buat kunci di [Google AI Studio](https://aistudio.google.com/apikey) pada proyek Free Tier. Di Vercel → Settings → Environment Variables, simpan sebagai `GEMINI_API_KEY` untuk Production (dan Preview jika diperlukan), lalu deploy ulang. Jangan gunakan awalan VITE_. Model bawaan `gemini-3.5-flash-lite` bisa diganti melalui `GEMINI_MODEL`. Jika kuota habis, chatbot menggunakan panduan lokal.

`npm run dev` hanya menjalankan antarmuka dengan panduan lokal. Untuk menguji function gunakan Vercel Dev atau deployment Preview. Buka Tanya Motor, kirim pertanyaan dan cek label Asisten AI. Panduan lokal muncul jika kunci belum tersedia, permintaan gagal atau waktu tunggu habis.

Hingga tujuh pesan terakhir dan pilihan motor, komponen serta status oli dikirim ke Google Gemini untuk menjawab pertanyaan. Hindari data pribadi. Sebelum publikasi, verifikasi data contoh di src/data/workshop.js dan atur pembatasan permintaan untuk /api/chat di Vercel agar pemakaian API terkendali.

### Kunci cadangan

Tambahkan `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` dan seterusnya di Vercel lalu deploy ulang. Server mencoba kunci utama dahulu, lalu nomor terkecil berikutnya jika kunci ditolak (401, 403 atau 400 karena kunci tidak valid). Nomor boleh terlewat. Nilai kosong dan duplikat diabaikan.

Kuota Gemini berlaku per proyek. Saat menerima 429 dengan Retry-After dalam detik hingga dua detik, server mencoba sekali lagi dengan kunci yang sama. Jika tetap gagal atau waktu tunggu tidak tersedia atau terlalu lama, chatbot menggunakan panduan lokal. Semua percobaan berbagi batas 12 detik. Untuk biaya nol, gunakan hanya proyek Free Tier. Jalankan `node --test tests/chat.test.js` untuk menguji tanpa menghubungi Google.
