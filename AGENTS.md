# AGENTS.md — Panduan Kerja AI & Tim (Landing Page UMKM Bengkel Motor)

File ini adalah **sumber kebenaran aturan proyek** agar setiap anggota **Tim Zhangg bebas katanya** (SMK Telkom Purwokerto) dan setiap AI coding agent bekerja dengan konteks yang sama, rapi, dan patuh pada ketentuan **VIBEIT 2026 (Informatics Expo UII)**.

## 1. Urutan Baca Wajib Sebelum Mengubah Kode

1. `docs/PRD.md` — Masalah nyata UMKM bengkel, spesifikasi fitur terverifikasi, dan sumber referensi data.
2. `docs/ARCHITECTURE.md` — Struktur folder lengkap, arsitektur 3D Hero & Anatomi 12 model, algoritma Perawatan Berkala 0–100% Redline, dan kontrak Asisten AI.
3. `docs/VIBECODING_LOG.md` — Log iterasi AI & validasi manusia (bukti penilaian **Implementasi VibeCoding 20%** dan materi Video Demo 3–5 menit).
4. `design-system/berkah-jaya-motor/MASTER.md` — Panduan palet Warm-Pine & Bright Orange (`#f06d2e`), tipografi, dan komponen.

## 2. Konteks Proyek & Bobot Penilaian VIBEIT 2026

* **Ajang:** VIBEIT 2026 — Vibe Coding Landing Page UMKM (Universitas Islam Indonesia).
* **Objek UMKM (Terverifikasi):** **Berkah Jaya Motor Purwokerto** — Jl. Senopati, Arcawinangun, Kec. Purwokerto Timur, Kab. Banyumas, Jawa Tengah 53113 (pemilik & mekanik: **Mas Febri Falantin**, berdiri sejak 2020, buka setiap hari `08.00–17.00 WIB`).
* **Batas Pengumpulan:** **Kamis, 31 Desember 2026, pukul 23.00 WIB**.
* **Expo Wajib:** Kamis, 7 Januari 2027, UII Yogyakarta.
* **Tech Stack:** React 19 + Vite 6 + Tailwind CSS v4 + Three.js + Motion (`motion/react`) + `lucide-react` (frontend statis + serverless `/api/chat.js` & `/api/transcribe.js` di Vercel).
* **Bobot Penilaian Resmi:**
  * Fungsionalitas: **25%**
  * Kreativitas & Inovasi: **25%**
  * Implementasi VibeCoding: **20%**
  * Kesesuaian Tema & Ide: **15%**
  * UI/UX Design: **15%**

## 3. Aturan Wajib (*Hard Guardrails*)

1. **Tanpa Database / Payment Gateway:**
   Jangan membangun login, dashboard inventori/restock, database server, atau pembayaran QRIS langsung. Seluruh alur konversi berakhir di **Pesan WA terstruktur** (`src/utils/waBrief.js`) dan **pengingat kalender lokal `.ics` / Google Calendar**.
2. **Satu Sumber Data (*Single Source of Truth*):**
   * Identitas, alamat, jam buka, pola keramaian, komitmen kerja, FAQ, dan kedua nomor WA **wajib** dibaca dari `src/data/workshop.js`.
   * Data 12 model anatomi 3D & edukasi komponen berada di `src/data/anatomy.js`, `src/data/anatomyCollection.js`, dan `src/data/motorcycleEncyclopedia.js`.
   * Acuan interval perawatan di `src/data/oilSchedule.js` & `src/data/maintenanceSchedule.js`, serta katalog layanan/estimasi di `src/data/services.js`.
   * **Dilarang** melakukan *hardcode* nama/harga/nomor WA bengkel di dalam komponen JSX.
3. **Kejujuran Estimasi Biaya & Data UMKM:**
   * Identitas bengkel sudah terverifikasi (`verificationStatus: 'TERVERIFIKASI'`).
   * Seluruh angka tarif pada `src/data/services.js` (`priceStatus: 'GAMBARAN_UMUM'`) **wajib** disertai keterangan jelas bahwa nominal di website sekadar **estimasi gambaran biaya** agar pengguna bisa berjaga-jaga, dan biaya akhir menyesuaikan bagian yang diganti, perbaikan, serta situasi dan kondisi fisik motor setelah dicek mekanik.
4. **Safety Disclaimer Wajib:**
   Fitur **Anatomi Motor 3D** dan **Perawatan Berkala** wajib menyertakan keterangan singkat bahwa hasilnya adalah **panduan edukasi & estimasi awal**, bukan pengganti diagnosa fisik mekanik.
5. **Batas Kontrak Fitur Asisten AI:**
   Logika Asisten AI berada di **`src/components/AssistantShell.jsx`**, **`src/modules/assistant/`**, **`api/chat.js`**, dan **`api/transcribe.js`**. Pertahankan props kontrak `{ workshop, activeContext, onApplySuggestion }`.
6. **Keamanan Repo GitHub Publik:**
   Repositori ini **wajib `public`** saat penilaian. **DILARANG** menyimpan API key/secret di frontend atau commit `.env`. Akses Gemini wajib melalui Vercel Serverless Function (`/api/chat.js` & `/api/transcribe.js`) dengan fallback panduan lokal otomatis.
7. **Kualitas Visual, Konsistensi Brand & Ketahanan Mobile:**
   * Pertahankan estetika *Warm-Pine & Bright Orange* (`--pine: #0f2323`, `--moss: #2f3a32`, `--peach: #f06d2e`, `--paper: #faf5ea`, `--sheet: #eae4d5`, logo **Seri Poros Terkunci** `#f06d2e`) dan font `Inter Tight Variable` + `Chakra Petch`.
   * Uji di ukuran **360×740**, **390×844**, dan **1440×900** tanpa horizontal scroll.
   * Pastikan WebGL 3D (Hero & Anatomi) memiliki inisialisasi tangguh di perangkat mobile (safe image loading, fallback `antialias`, fallback `RoomEnvironment`) agar tidak mudah jatuh ke gambar statis, serta jalankan `npm test` dan `npm run build` sebelum commit.
8. **Catat Setiap Iterasi Penting:**
   Setiap selesai fitur/perbaikan, tambahkan entri baru di `docs/VIBECODING_LOG.md` sebelum *commit*.
