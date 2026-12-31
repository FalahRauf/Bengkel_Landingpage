# ARCHITECTURE.md — Peta Teknis, Mekanisme Fitur & Kontrak Tim

Dokumen ini menjelaskan struktur proyek **React + Vite + Tailwind CSS v4** agar pengerjaan antara anggota tim (halaman utama vs. chatbot/asisten) tetap bersih, modular, dan mudah di-deploy ke Vercel.

---

## 1. Struktur Folder Proyek

```text
Bengkel_Landingpage/
├── AGENTS.md                         # Aturan kerja AI & guardrail proyek
├── README.md                         # Pengantar repo publik GitHub
├── index.html                        # Entry HTML
├── package.json                      # Dependency & script Vite
├── vite.config.js                    # Vite + @vitejs/plugin-react + @tailwindcss/vite
├── vercel.json                       # Konfigurasi deploy statis Vercel (dist/)
├── docs/
│   ├── PRD.md                        # Spesifikasi produk & masalah -> solusi
│   ├── ARCHITECTURE.md               # Dokumen ini
│   ├── VIBECODING_LOG.md             # Bukti proses VibeCoding (20%)
│   └── Spesifikasi-Fitur-Landing-Page-Bengkel.pdf
└── src/
    ├── index.css                     # Tailwind v4 + CSS design tokens
    ├── main.jsx                      # React root mount
    ├── App.jsx                       # Orkestrator state global (ringan via useState)
    ├── data/                         # Single Source of Truth (brand-agnostic)
    │   ├── workshop.js               # Identitas, WA, jam buka, FAQ, komitmen
    │   ├── anatomy.js                # Katalog dasar dan panduan perawatan
    │   ├── oilSchedule.js            # Acuan interval oli per tipe & model populer
    │   └── services.js               # Layanan, durasi, harga (null bila belum konfirmasi)
    ├── utils/                        # Fungsi murni 100% client-side
    │   ├── oilCalculator.js          # Rumus status ganti oli (hijau/kuning/merah)
    │   ├── icsGenerator.js           # Generator pengingat kalender .ics
    │   └── waBrief.js                # Generator pesan & URL WhatsApp terstruktur
    ├── components/
    │   └── AssistantShell.jsx        # Kerangka UI Chatbot (kontrak integrasi tim)
    └── modules/                      # (Akan ditambah saat Sprint Tahap 2)
        ├── anatomy/                  # Tampilan motor, pilihan zona, dan detail Three.js
        ├── oil/                      # Form & hasil Kalkulator Ganti Oli
        ├── estimator/                # Filter & kalkulator Estimasi Servis/Spare Part
        └── assistant/                # Area implementasi Chatbot oleh rekan tim
```

---

## 2. Anatomi interaktif

1. `anatomyCollection.js` mengurutkan zona dari depan, rangka, mesin hingga penggerak belakang. Ringkasan mengacu pada ensiklopedia dan matriks bedah lokal. Persentase posisi pin dipakai untuk tampilan WebP cadangan.
2. `MotorcycleAnatomy.jsx` membuka Scoopy sebagai model awal. Klik objek atau pin untuk masuk zona. Setelah dibuka, hanya empat objek utama dan labelnya yang dapat dipilih di motor. Navigasi bagian dan katalog menggunakan `partsForZone` agar pilihan tetap dalam zona aktif. Bagian tambahan dibuka dalam mode 360°. Gelembung muncul di samping model pada desktop dan di bawahnya pada layar kecil. Klik ruang kosong merakit ulang. Nama motor dan bagian bisa disimpan ke draf WhatsApp terpisah dari pilihan kalkulator oli.
3. `bike.js` merakit objek per kelompok bergerak. `scoopy.js` menangani Scoopy. `models/vario125.js` menangani Honda Vario 125 CBS-ISS SP. `models/mioM3.js` menangani Yamaha Mio M3 125 Blue Core. `models/supraX125.js` menangani Honda Supra X 125 FI CW (Golden Matte Black, dibangun pada datum blueprint `profiles[7]` dengan permukaan mulus `panels.js`). `models/cb150r.js` menangani Honda CB150R StreetFire SE. `models/scooters.js` membentuk bodi BeAT, Vario 160, dan NMAX. BeAT juga memakai roda, setang, rangka, dan mesin dari `models/beat.js`. `bodyVariants.js` menangani empat model bergigi lainnya. `models/panels.js` menyediakan permukaan melengkung, garis panel, emblem, lampu, jok dan setang. Geometri mekanis memakai `runningGear.js`, `powerUnit.js` dan pustaka komponen `tools/anatomy/collection.mjs`. Koordinat mengacu pada gambar referensi dengan sumbu X ke belakang, Y ke atas, Z ke sisi kiri. Posisi kedua as roda dinormalisasi agar setiap model bisa memakai sistem kamera yang sama. Lebar, sambungan, dan posisi internal merupakan pendekatan ilustratif yang belum divalidasi mekanik.
4. `surfaces.js` membentuk penampang panel, `loftRings` (dengan koreksi arah normal otomatis keluar), dan `sheetShell` (cangkang tebal dua sisi dengan arah normal opsional), keduanya mendukung parameterisasi UV panjang busur (`arcUV`) konformal, menyatukan normal sepanjang sambungan UV dan membangkitkan tekstur normal serta kekasaran secara deterministik (termasuk `mattePaint`, `brushedMetal`, dan `stipplePP` ber-cache via `GRAIN_CACHE`), serta mendukung *override* material PBR khusus per model (seperti `cvtBlack`, `glossBlack`, `matteTrim`, `goldAccent`, `silverTrim`, `heatChrome`, `engineCast`, `alloyFin`, `mirror`, `redLens`, `amberLens`). Geometri digabung per material dalam setiap kelompok dengan mempertahankan indeks vertex agar setiap bagian bisa digerakkan sendiri.
5. `studio.js` dimuat saat mendekati slide. Kamera ortografis membingkai zona sebelum perpindahan lokal. Objek sekitar diredupkan ke 55% setelah pemetaan warna. Setiap kelompok pada motor bergerak dari posisi terpasang dengan perpindahan lokal di `exploded.js`. Panel luar membuka lebih dahulu. Komponen inti tetap mengikuti dudukan dan skala asli model saat kamera berputar. Pengaturan kedalaman pada shader dan prioritas raycasting yang sama menjaga komponen aktif tetap terlihat dan bisa dipilih saat ada bodi di depannya. Klik pada bagian redup diabaikan. Klik ruang kosong merakit ulang. Mode overlay **CAD Wireframe & Crease Edges** (`.orb-wireframe`, non-raycastable) menampilkan topologi segitiga dan garis lipatan tajam mengikuti posisi pembongkaran, pergantian motor, maupun mode 360°. Mode 360° memakai salinan komponen. Render berhenti saat diam atau di luar area tampilan.
6. Perangkat terbatas memakai geometri dan HDR lebih ringan dengan rasio piksel dibatasi. Jika WebGL gagal, gambar dan penjelasan tetap tersedia. Pengaturan pengurangan gerak meniadakan transisi kamera dan efek ketik.

---

## 3. Algoritma Kalkulator Status Ganti Oli (`src/utils/oilCalculator.js`)

* **Input:** `vehicleType`, `modelId`, `lastChangeDate`, `usageMode` (`daily` / `weekly`), `dailyKm` (atau `weeklyTrips` × `kmPerTrip`).
* **Rumus:**
  * `daysElapsed = max(0, floor((today - lastDate) / 1 hari))`
  * `safeDailyKm = usageMode === 'weekly' ? (weeklyTrips * kmPerTrip) / 7 : dailyKm`
  * `estimatedKm = round(daysElapsed * safeDailyKm)`
  * `wearRatio = max(estimatedKm / intervalKm, daysElapsed / intervalDays)`
  * `remainingDays = min(ceil((intervalKm - estimatedKm) / safeDailyKm), max(0, intervalDays - daysElapsed))`
* **Kategori Status:**
  * `wearRatio >= 1` → **`merah` (`Sudah Saatnya Ganti`)**
  * `wearRatio >= 0.8 || remainingDays <= 14` → **`kuning` (`Persiapan Ganti`)**
  * Lainnya → **`hijau` (`Aman`)**
* **Output Pendukung:** Tanggal rekomendasi (`recommendedDate`) yang langsung dipakai `icsGenerator.js` untuk mengunduh file `.ics` ke kalender HP tanpa server.

---

## 4. Kontrak Integrasi Chatbot / Asisten *(Untuk Rekan Tim)*

Agar pengerjaan UI utama dan fitur chatbot berjalan **paralel tanpa bentrok**:

* **Lokasi file milik rekan tim:**
  * UI trigger & drawer: `src/components/AssistantShell.jsx`
  * Logika / data tanya-jawab: buat folder `src/modules/assistant/`
* **Props yang diberikan `App.jsx`:**
  ```jsx
  <AssistantShell
    workshop={workshop}               // objek dari src/data/workshop.js
    activeContext={{
      vehicleType,                    // 'matic' | 'bebek' | 'sport'
      selectedPart,                   // objek hotspot aktif atau null
      oilStatus,                      // hasil calculateOilStatus() atau null
    }}
    onApplySuggestion={(payload) => {
      // payload opsional: { vehicleType?, partId?, serviceIds? }
    }}
  />
  ```
* **Aturan Keamanan & Stabilitas:**
  1. **Opsi Direkomendasikan (100% Lokal):** Basis data gejala/FAQ terstruktur + pencocokan kata kunci lokal → nol API key, nol biaya, nol error saat penjurian.
  2. **Opsi Hybrid (Opsional):** Jika memakai AI LLM eksternal, simpan API key di *Environment Variables* Vercel, akses lewat `/api/chat.js`, dan **wajib fallback ke mode lokal** bila gagal/timeout.
  3. **Dilarang keras** menaruh API key di dalam `src/` atau commit `.env`.

---

## 5. Deploy & Pengujian

* **Build Lokal:** `npm install` → `npm run dev` (development) → `npm run build` & `npm run preview` (uji hasil produksi).
* **Deploy Vercel:** Hubungkan repo publik `https://github.com/arbanyvolt/Bengkel_Landingpage` (otomatis terdeteksi Vite lewat `vercel.json`, output `dist/`).
