# Landing Page Interaktif Berkah Jaya Motor Purwokerto

**Judul Proyek:** Digitalisasi UMKM melalui Pengembangan Landing Page sebagai Media Informasi, Edukasi, dan Pendukung Layanan Bengkel Berkah Jaya Motor.

Landing page interaktif untuk **Berkah Jaya Motor Purwokerto** (*Jl. Senopati, Arcawinangun, Purwokerto Timur*, dikelola **Mas Febri Falantin** sejak 2020). Dirancang untuk memperkuat identitas digital bengkel sekaligus membantu pengendara awam memahami komponen motor, jadwal perawatan berkala, dan perkiraan biaya servis sebelum datang langsung ke bengkel.

Dikembangkan oleh **Tim Zhangg bebas katanya** (SMK Telkom Purwokerto) untuk kompetisi **VIBEIT 2026: Vibe Coding Landing Page UMKM — Informatics Expo Universitas Islam Indonesia (UII)**.

> Panduan tim & dokumentasi proyek: [AGENTS.md](AGENTS.md), [docs/PRD.md](docs/PRD.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/VIBECODING_LOG.md](docs/VIBECODING_LOG.md), dan [design-system/berkah-jaya-motor/MASTER.md](design-system/berkah-jaya-motor/MASTER.md).  
> Ringkasan spesifikasi fitur awal (format PDF ramah HP): [docs/Spesifikasi-Fitur-Landing-Page-Bengkel.pdf](docs/Spesifikasi-Fitur-Landing-Page-Bengkel.pdf).

## Ringkasan Situs & Fitur Utama

1. **Hero Meja Kerja 3D Interaktif & Live Status WIB:** Visualisasi 3D Three.js cakram rem, kunci pas, obeng, dan mur dengan fisika sentuh/seret, momentum, serta benturan, dilengkapi transisi loading tersinkronisasi, papan status operasional real-time zona WIB (`Asia/Jakarta`), slogan *dot-matrix* dengan jejak foto bengkel, dan navigasi kapsul dengan indikator ban berputar.
2. **Tentang Bengkel & LanyardBadge 3D:** Profil terverifikasi Berkah Jaya Motor Purwokerto dilengkapi kartu identitas interaktif berbasis fisika tali Verlet (`LanyardBadge`) yang dapat ditarik bebas dan dibalik 3D.
3. **Galeri Bengkel & Portal Anatomi:** Dokumentasi foto asli aktivitas bengkel dalam tampilan *scroll-scrubbed* dengan rel thumbnail kiri-kanan serta sampul editorial yang membuka langsung ke panggung 3D Anatomi Motor.
4. **Anatomi Motor 3D (12 Model Populer Indonesia):** Eksplorasi 3D prosedural interaktif untuk **12 model motor** (6 matic dan 6 manual/bebek/sport/trail) yang dipilih berdasarkan data populasi motor terbanyak di Indonesia, lengkap dengan pembongkaran 4 zona fisik, inspeksi komponen 360°, katalog suku cadang, panduan gejala & perawatan, serta opsi simpan komponen ke Pesan WA.
5. **Kalkulator Perawatan Berkala (Gauge 0–100% Redline) + Pengingat Kalender:** Perhitungan keausan dan jadwal perawatan berkala (oli mesin, oli gardan, CVT/V-belt, rantai & gir, busi, filter udara, rem, coolant radiator kondisional, aki, ban, dll.) dengan pembedaan basis keausan jarak vs jarak/waktu (`wearBasis`), kaca intip fluida/kaliper aus, serta ekspor pengingat kalender `.ics` dan tautan Google Calendar.
6. **Estimasi Servis, Nota Berstempel & Pesan WA:** Katalog layanan terkelompok (*Servis Ringan*, *Ban & Kaki*, *Mesin & Kelistrikan*, *Semua*) dilengkapi pintasan keluhan cepat, opsi suku cadang, Nota Estimasi real-time dengan stempel bulat resmi (`BrandStamp`), serta generator **Pesan WA** terstruktur dengan pemilih tanggal & jam kunjungan dan dua jalur kontak WhatsApp bengkel.
7. **Lokasi, Street View, Jadwal 7 Hari & FAQ:** Peta Google Maps & Street View interaktif (`Jl. Senopati, Arcawinangun, Purwokerto Timur`), jadwal operasional Senin–Minggu (`08.00–17.00 WIB`) dengan penanda hari aktif WIB, pola keramaian, komitmen bengkel, dan 8 FAQ.
8. **Asisten AI (Teks & Suara):** Chatbot konsultasi perawatan motor (`src/components/AssistantShell.jsx` & `src/modules/assistant/`) dengan dukungan `/api/chat.js` (Gemini), input suara ke teks (`/api/transcribe.js` & Web Speech API), pembacaan jawaban suara (TTS), serta fallback panduan lokal otomatis.

## Tech Stack

* **React 19** + **Vite 6**
* **Tailwind CSS v4** (`@tailwindcss/vite`)
* **Three.js** (Hero Meja Kerja 3D & 12 model Anatomi Motor 3D prosedural)
* **Motion** (`motion/react` — animasi UI, spring tab, dan panel)
* **Lucide React** (ikon berlisensi ISC)
* **Fontsource Lokal:** `@fontsource-variable/inter-tight` & `@fontsource/chakra-petch` (`OFL-1.1`)
* Target Deploy: **Vercel** (statis `dist/` + serverless functions `/api/chat.js` & `/api/transcribe.js`)

## Menjalankan Secara Lokal

```bash
npm install      # install dependency
npm run dev      # jalankan server development
npm test         # jalankan seluruh unit test Node (177+ tes)
npm run build    # build produksi ke folder dist/
npm run preview  # pratinjau hasil build produksi
```

## Disclaimer Keselamatan & Estimasi Biaya

* Seluruh panduan teknis, anatomi 3D, tanda kerusakan, dan interval perawatan berkala di website bersifat **edukasi & perkiraan awal**, bukan pengganti pemeriksaan fisik oleh mekanik profesional.
* Seluruh kisaran harga pada fitur **Estimasi Servis** hanyalah **estimasi gambaran biaya** agar pengendara dapat berjaga-jaga menyiapkan anggaran perawatan atau perbaikan. **Biaya akhir dapat berbeda** karena memerlukan penyesuaian langsung dari mekanik tergantung bagian yang diganti, jenis perbaikan yang dilakukan, serta situasi dan kondisi fisik motor saat diperiksa di bengkel.

## Sumber Data & Referensi (Anatomi 3D & Perawatan Berkala)

Pemilihan 12 model motor pada fitur **Anatomi Motor 3D**, peta gejala kerusakan umum, serta acuan interval **Perawatan Berkala** disusun berdasarkan data populasi kendaraan di Indonesia, literatur teknik otomotif, buku pedoman pabrikan, dan pengalaman praktik bengkel:

1. **Data Populasi & Pangsa Pasar Sepeda Motor Indonesia:**
   * **Asosiasi Industri Sepeda Motor Indonesia (AISI)** — *Statistik Distribusi Domestik Sepeda Motor Indonesia (2024–2025)* (`https://www.aisi.or.id/statistic/`): mencatat penjualan domestik sebesar **6.333.310 unit (2024)** dan **6.412.769 unit (2025)** dengan dominasi segmen skutik/matic **~91,7%–92%**, bebek (*underbone*) **~3,3%–4,46%**, dan sport **~2,89%–3,51%**.
   * **Badan Pusat Statistik (BPS) — Statistik Transportasi (bersumber dari Polri)** — *Perkembangan Jumlah Kendaraan Bermotor Menurut Jenis (2024–2025)* (`https://www.bps.go.id/`): mencatat populasi sepeda motor nasional mencapai **139,45 juta unit (2024)** hingga **~145,59 juta unit (2025)** (**~83,96%** dari seluruh kendaraan bermotor di Indonesia), termasuk **~19,84 juta unit di Jawa Tengah**.
2. **Referensi Jurnal Ilmiah & Literatur Teknik Otomotif Indonesia:**
   * Faadhilah, F., Hadi, S., Pratama, F. A., Sugiharto, F., Setiawan, A. D., & Rohman, F. T. (2025). *"Perencanaan Penggantian Komponen CVT pada Sepeda Motor Matik 160 cm³."* **Globe: Publikasi Ilmu Teknik, Teknologi Kebumian, Ilmu Perkapalan**.
   * Yeni, Supriyatna, D., & Haryana, J. (2024). *"Analisis Troubleshooting pada CVT (Continuously Variable Transmission) Sepeda Motor Vario 125."* **Jurnal Rekayasa Energi dan Mekanika (JREM)**, Institut Teknologi Nasional (Itenas).
   * *MOTIVECTION: Journal of Mechanical, Electrical and Industrial Engineering* (2021). *"Troubleshooting Analysis of CVT (Continuously Variable Transmission) System on Honda Beat Motorcycles."*
   * Studi kasus & laporan akademik teknik mesin/otomotif (Politeknik Negeri Bali; Jurnal Pengabdian Manggali Universitas Ivet) mengenai perawatan berkala, pemeriksaan keausan CVT (*roller, V-belt, kampas ganda*), serta pembersihan sistem injeksi motor harian.
3. **Pedoman Teknis Pabrikan & Validasi Praktik Lapangan:**
   * Buku Pedoman Pemilik & Buku Servis Resmi **PT Astra Honda Motor (AHM)**, **PT Yamaha Indonesia Motor Manufacturing (YIMM)**, **PT Suzuki Indomobil Sales (SIS)**, dan **PT Kawasaki Motor Indonesia (KMI)** terkait interval pelumasan, CVT, injeksi, rem, dan pendingin radiator.
   * Validasi pola keluhan harian serta layanan bengkel bersama pemilik & mekanik **Berkah Jaya Motor Purwokerto** (**Mas Febri Falantin**, 5 tahun pengalaman termasuk 2–3 tahun mekanik bengkel resmi Yamaha).

## Lisensi & Atribusi Pihak Ketiga

Daftar lengkap atribusi kode pihak ketiga (MIT), lisensi font (`OFL-1.1`), paket NPM (MIT/ISC), serta keterangan asal-usul media & aset visual tersedia di [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Asisten AI di Vercel (`/api/chat` & `/api/transcribe`)

Buat kunci di [Google AI Studio](https://aistudio.google.com/apikey) pada proyek Free Tier. Di Vercel → Settings → Environment Variables, simpan sebagai `GEMINI_API_KEY` untuk Production (dan Preview jika diperlukan), lalu deploy ulang. Jangan gunakan awalan `VITE_`. Model bawaan `gemini-3.5-flash-lite` bisa diganti melalui `GEMINI_MODEL`. Jika kunci belum tersedia, kuota habis, atau koneksi gagal, Asisten AI otomatis beralih ke panduan bengkel lokal.

`npm run dev` menjalankan antarmuka dengan panduan lokal. Untuk menguji serverless function secara langsung, gunakan Vercel Dev atau deployment Preview. Hingga tujuh pesan terakhir beserta konteks motor, komponen aktif, dan status perawatan dikirim ke Google Gemini untuk menghasilkan jawaban singkat dan relevan.

### Kunci Cadangan

Tambahkan `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, dan seterusnya di Vercel lalu deploy ulang. Server mencoba kunci utama terlebih dahulu, lalu nomor terkecil berikutnya jika kunci ditolak (`401`, `403`, atau `400` karena kunci tidak valid). Nilai kosong dan duplikat diabaikan. Jalankan `npm test` untuk menguji seluruh logika chatbot, transkripsi, keamanan, kalkulator, dan geometri 3D secara lokal tanpa menghubungi Google.
