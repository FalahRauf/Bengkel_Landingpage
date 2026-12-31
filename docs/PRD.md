# PRD — Landing Page Interaktif Berkah Jaya Motor Purwokerto

> **Status Dokumen:** `FINAL v2.0` — 31 Desember 2026
> **Objek UMKM:** **Berkah Jaya Motor Purwokerto** (`TERVERIFIKASI` — Jl. Senopati, Arcawinangun, Kec. Purwokerto Timur, Kab. Banyumas, Jawa Tengah 53113 · Pemilik & Mekanik: **Mas Febri Falantin**).
> **Tim:** Zhangg bebas katanya — SMK Telkom Purwokerto
> **Ajang:** VIBEIT 2026 — Vibe Coding Landing Page UMKM (UII Yogyakarta)
> **Deadline:** Kamis, 31 Desember 2026, pukul 23.00 WIB

---

## 1. Tujuan & Pemetaan Bobot Penilaian

Membangun landing page interaktif tanpa database/server berbayar yang memberi identitas digital profesional bagi **Berkah Jaya Motor Purwokerto**, sekaligus **menghilangkan kebingungan pelanggan awam sebelum datang ke bengkel** dan **meringankan beban penjelasan berulang pemilik/mekanik**.

| Aspek Penilaian | Bobot | Strategi Karya |
| :--- | :-: | :--- |
| Kesesuaian Tema & Ide | **15%** | Mengatasi masalah nyata bengkel independen (belum punya media digital lengkap, asimetri pengetahuan komponen, kecemasan biaya servis, lupa jadwal perawatan berkala). |
| Fungsionalitas | **25%** | Hero Meja Kerja 3D, LanyardBadge interaktif, Anatomi Motor 3D (12 model), Kalkulator Perawatan Berkala (0–100% Redline + `.ics`/Google Calendar), Estimasi Servis & Nota Berstempel, Pesan WA terstruktur, Asisten AI (teks & suara), Live Status WIB, dan Google Maps/Street View. |
| UI/UX Design | **15%** | Sistem desain *Warm-Pine & Bright Orange* (`#0f2323` / `#f06d2e` / `#faf5ea`), logo orisinal **Seri Poros Terkunci**, tipografi `Inter Tight Variable` + `Chakra Petch`, ramah sentuh mobile, dan bebas jargon membingungkan. |
| Kreativitas & Inovasi | **25%** | Hero meja kerja 3D berfisika (cakram, kunci pas, obeng, mur), Galeri Bengkel dengan portal langsung ke Anatomi Motor 3D 12 model yang membongkar 4 zona secara interaktif, serta gauge redline perawatan berkala berbasis jarak vs waktu. |
| Implementasi VibeCoding | **20%** | Workflow terstruktur (`AGENTS.md`, `PRD.md`, `ARCHITECTURE.md`, `VIBECODING_LOG.md`), 177+ unit test otomatis, audit keamanan & performa, serta validasi data langsung dengan pemilik bengkel. |

---

## 2. Studi Kasus: Masalah Nyata → Solusi Digital

| Kode | Masalah Nyata | Dampak | Solusi di Landing Page |
| :-: | :--- | :--- | :--- |
| **P-01** | Pengguna awam tidak mengenal bagian motor & sulit menjelaskan keluhan (*"bunyi aneh / gredek"*). | Pelanggan canggung (*mechanic anxiety*); mekanik butuh waktu lama menggali kronologi. | **Anatomi Motor 3D Interaktif** (12 model populer Indonesia, 4 zona bongkar pasang, inspeksi 360°, gejala umum, & panduan perawatan). |
| **P-02** | Lupa jadwal ganti oli & tidak sadar beda interval antar komponen maupun antar jenis motor (*matic, bebek, sport*, radiator vs udara). | Perawatan terlambat, komponen aus merembet mahal; bengkel kehilangan servis berkala. | **Kalkulator Perawatan Berkala** (gauge 0–100% redline, pemisahan `wearBasis` jarak vs waktu/jarak, kaca intip fluida/kaliper aus, + pengingat `.ics` & Google Calendar). |
| **P-03** | Cemas biaya & stigma *"getok harga"*, bingung layanan dan suku cadang apa saja yang tersedia. | Menunda ke bengkel atau ragu terhadap rekomendasi mekanik. | **Estimasi Servis, Nota Berstempel & Katalog Spare Part** (gambaran awal biaya agar user bisa berjaga-jaga, durasi pengerjaan, serta konfirmasi sebelum ganti part). |
| **P-04** | Pertanyaan dasar berulang di WhatsApp & tidak ada media konsultasi awal yang cepat. | Pemilik/mekanik kewalahan membalas chat hal dasar di tengah jam sibuk. | **Asisten AI (Teks & Suara)** berbasis Gemini (`/api/chat` & `/api/transcribe`) dengan fallback panduan lokal otomatis + 8 FAQ terstruktur. |
| **P-05** | Informasi bengkel kecil kurang lengkap secara digital; jam buka & patokan lokasi sering membingungkan pelanggan baru. | Sulit menjangkau pelanggan baru & rawan datang saat bengkel tutup. | **Branding Bengkel Terpadu** (Live Status buka/tutup WIB, jadwal 7 hari, pola jam lengang/ramai, patokan Jl. Senopati, Google Maps + Street View, & 2 jalur kontak WA). |

---

## 3. Spesifikasi Modul Fitur Utama

### Modul 1 — Hero Meja Kerja 3D, Profil Lanyard & Galeri Portal
* **Hero Meja Kerja 3D:** Cakram rem, dua kunci pas, obeng, dan empat mur dimodelkan 3D di Three.js dengan simulasi momentum, gravitasi tumpuan, dan benturan; dilengkapi transisi loading rotor tersinkronisasi, plakat Live Status WIB (`OPEN/CLOSED`), CTA cepat ke estimasi, dan slogan *dot-matrix* dengan jejak foto bengkel.
* **Tentang Bengkel & LanyardBadge:** Profil resmi Berkah Jaya Motor Purwokerto (Mas Febri Falantin, 5 tahun pengalaman termasuk 2–3 tahun di bengkel resmi Yamaha) dengan kartu identitas lanyard berbasis fisika Verlet yang dapat ditarik bebas dan dibalik 3D.
* **Galeri Bengkel:** Foto dokumentasi asli bengkel dengan tampilan fokus potret *scroll-scrubbed*, rel thumbnail kiri-kanan, dan sampul editorial yang membuka langsung ke panggung 3D `#anatomi`.

### Modul 2 — Eksplorasi Anatomi Motor 3D (12 Model Populer Indonesia)
* Menyediakan **12 model motor** (6 matic: Honda BeAT, Scoopy, Vario 125, Vario 160, Yamaha NMAX 155, Mio M3; 6 manual/bebek/sport/trail: Honda Supra X 125 FI, Yamaha MX King 150, Honda CB150R, Yamaha Vixion, Suzuki Satria F150, Kawasaki KLX 150) yang dipilih berdasarkan data populasi motor di Indonesia (AISI & BPS).
* Setiap model memiliki **4 zona fisik** yang terbuka bertahap (panel luar membuka lebih dulu, komponen inti disorot, area sekitar diredupkan ke 55%), disertai garis penunjuk presisi ke kartu penjelasan, kontrol zoom, mode putar **360°** per komponen, katalog daftar bagian, panduan perawatan (gejala, tanda perlu diperiksa, perawatan), tombol **Simpan ke WA**, serta fallback 2D apabila WebGL gagal.

### Modul 3 — Kalkulator Perawatan Berkala (Gauge 0–100% Redline)
* **Input pengguna:** Jenis & model motor (termasuk opsi `Lainnya (Other)`), komponen perawatan (13–16 komponen sesuai tipe motor & sistem pendingin udara/radiator), tanggal terakhir servis (`ObsidianDatePicker`), dan pemakaian **Harian** (`km/hari` + slider *velocity tilt*) atau **Mingguan** (`trip/minggu × km/trip`).
* **Logika & Visual:**
  * Memisahkan **`wearBasis: 'both'`** (oli mesin, oli gardan, coolant, minyak rem, oli shock, aki, ban, rantai — dihitung dari mana tercapai lebih dulu antara km atau hari) dan **`wearBasis: 'distance'`** (kampas rem, CVT/V-belt, busi, filter, throttle body, komstir, kopling, celah klep, filter oli — acuan utama jarak tempuh dengan batas hari sebagai pengingat cek visual).
  * **Gauge 0% → 100% Redline:** Status **Hijau (`Aman`)**, **Kuning (`Persiapan Ganti`)**, dan **Merah (`Sudah Saatnya Ganti`)**, dilengkapi kaca intip fluida (oli/coolant) atau kaliper aus mekanis.
  * Ekspor pengingat lokal **`.ics`** dan tautan **Google Calendar**, penyimpanan otomatis di `localStorage`, serta sinkronisasi ke **Pesan WA**.

### Modul 4 — Estimasi Servis, Nota Berstempel & Pesan WA
* Katalog 12 layanan dalam 4 kategori (*Servis Ringan*, *Ban & Kaki*, *Mesin & Kelistrikan*, *Semua*), terfilter otomatis berdasarkan tipe motor & pendinginan (termasuk servis kecil, CVT anti-gredek, servis injeksi, tambal ban tubeless/ban dalam, shock depan, komstir/laher, kelistrikan, overheat/water pump, hingga turun mesin).
* Dilengkapi pintasan keluhan cepat, pilihan opsi suku cadang, estimasi durasi pengerjaan (*bisa ditunggu* vs *inap*), **Nota Estimasi** real-time dengan stempel bulat resmi (`BrandStamp`), katalog kategori spare part, dan panel **Pesan WA** dengan pemilih tanggal & jam kunjungan (*Warm-Paper wheel picker*) serta pilihan kontak **WA Bisnis** (`0812-959-777`) atau **WA Pemilik** (`+62 877-7868-3072`).
* **Disclaimer Estimasi Biaya:** Menegaskan bahwa angka di website hanyalah **estimasi gambaran biaya** agar pengguna bisa berjaga-jaga menyiapkan anggaran perawatan/perbaikan; harga akhir dapat berbeda menyesuaikan bagian yang diganti, jenis perbaikan, serta situasi dan kondisi motor setelah dicek mekanik.

### Modul 5 — Asisten AI (Teks & Suara) & Informasi Kunjungan
* **Asisten AI (`AssistantShell.jsx`):** Terhubung ke Vercel Serverless Functions `/api/chat.js` (Gemini + rotasi kunci cadangan + rate-limit) dan `/api/transcribe.js` (input suara ke teks + Web Speech API), dukungan pembacaan jawaban suara (TTS), pilihan keluhan cepat & FAQ langsung tanpa blok sapaan berlebih, serta fallback panduan lokal otomatis bila offline/kuota habis.
* **Lokasi & Info Bengkel (`WorkshopInfoSection.jsx`):** Peta Google Maps & Street View interaktif, alamat & patokan lengkap, status operasional real-time WIB, jadwal 7 hari, pola keramaian, 4 komitmen bengkel, metode pembayaran (*Tunai & Transfer Bank*, nota berstempel), dan 8 FAQ akordeon.

---

## 4. Sumber Data & Referensi

* **AISI (Asosiasi Industri Sepeda Motor Indonesia):** Statistik distribusi domestik sepeda motor Indonesia 2024 (**6.333.310 unit**) & 2025 (**6.412.769 unit**), dengan pangsa skutik **~91,7%–92%**, bebek **~3,3%–4,46%**, dan sport **~2,89%–3,51%**.
* **BPS (Badan Pusat Statistik) / Polri:** Populasi sepeda motor Indonesia mencapai **139,45 juta unit (2024)** dan **~145,59 juta unit (2025)** (**~83,96%** total kendaraan bermotor), termasuk **~19,84 juta unit di Jawa Tengah**.
* **Jurnal Ilmiah Otomotif Indonesia:** Faadhilah et al. (2025, *Globe*), Yeni, Supriyatna, & Haryana (2024, *JREM* Itenas), *MOTIVECTION* (2021), serta studi perawatan berkala CVT & injeksi Politeknik Negeri Bali dan Universitas Ivet.
* **Buku Pedoman Pabrikan & Validasi Bengkel:** Buku servis resmi AHM, YIMM, SIS, KMI serta konfirmasi layanan harian bersama Mas Febri Falantin (Berkah Jaya Motor Purwokerto).

---

## 5. Status Verifikasi Data Bengkel

* [x] Nama resmi bengkel (**Berkah Jaya Motor Purwokerto**), tahun berdiri (**2020**), pemilik (**Mas Febri Falantin**), & izin dokumentasi.
* [x] Alamat lengkap (**Jl. Senopati, Arcawinangun, Purwokerto Timur**), patokan lokasi, titik Google Maps + Street View, & 2 nomor WhatsApp resmi.
* [x] Jam buka harian (**Senin–Minggu, 08.00–17.00 WIB**) & pola jam ramai/lengang.
* [x] Jenis motor yang dilayani (semua tipe matic/bebek/sport) & layanan utama (servis kecil, tambal ban tubeless & ban dalam, isi angin, injeksi, CVT, kaki-kaki, kelistrikan, hingga turun mesin) beserta estimasi gambaran biaya.
* [x] Dokumentasi foto asli bengkel, area kerja, komponen, dan nota servis resmi berstempel.
* [x] Metode pembayaran (**Tunai & Transfer Bank**, tanpa QRIS), kebijakan part bekas, dan 8 jawaban FAQ resmi.
