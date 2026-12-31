# ARCHITECTURE.md — Peta Teknis, Arsitektur 3D & Alur Sistem

Dokumen ini menjelaskan struktur teknis proyek **Berkah Jaya Motor Purwokerto** (**React 19 + Vite 6 + Tailwind CSS v4 + Three.js + Motion**), alur modul interaktif, ketahanan WebGL mobile, serta konfigurasi deploy di Vercel.

---

## 1. Struktur Folder Proyek

```text
Bengkel_Landingpage/
├── AGENTS.md                           # Aturan kerja AI & guardrail proyek
├── README.md                           # Pengantar & referensi repo publik GitHub
├── THIRD_PARTY_NOTICES.md              # Atribusi lisensi kode, font, paket & media
├── index.html                          # Entry HTML + SEO/JSON-LD + preload aset
├── package.json                        # Dependency & script (dev, build, test, models)
├── vite.config.js                      # Vite + React + Tailwind v4 + HTML loader plugin + chunking
├── vercel.json                         # Security headers (CSP, Permissions-Policy) & cache rules
├── api/                                # Vercel Serverless Functions
│   ├── chat.js                         # Proxy Gemini API (rotasi kunci, validasi origin, rate-limit)
│   └── transcribe.js                   # Transkripsi suara ke teks berbasis Gemini
├── design-system/berkah-jaya-motor/    # Master panduan desain & design tokens (CSS/JSON)
├── docs/
│   ├── PRD.md                          # Spesifikasi produk & sumber data
│   ├── ARCHITECTURE.md                 # Dokumen arsitektur teknis ini
│   ├── VIBECODING_LOG.md               # Riwayat iterasi & validasi manusia
│   └── Spesifikasi-Fitur-Landing-Page-Bengkel.pdf
├── public/                             # Aset statis (hero-boot.js, berkah.svg, 404.html, tur/, anatomy/)
├── src/
│   ├── index.css                       # Tailwind v4 + token warna Warm-Pine & Bright Orange (#f06d2e)
│   ├── main.jsx                        # React root mount
│   ├── App.jsx                         # Orkestrator state global + MotionConfig + ErrorBoundary + Suspense
│   ├── data/                           # Single Source of Truth
│   │   ├── workshop.js                 # Identitas terverifikasi, kontak WA ganda, jam buka, FAQ
│   │   ├── anatomy.js                  # Panduan gejala, tanda cek & perawatan komponen
│   │   ├── anatomyCollection.js        # Konfigurasi 12 model motor & 4 zona fisik per model
│   │   ├── motorcycleEncyclopedia.js   # Ringkasan profil teknis & kode diagnostik motor Indonesia
│   │   ├── oilSchedule.js              # Acuan interval oli & tipe pendingin per model motor
│   │   ├── maintenanceSchedule.js      # 13–16 komponen perawatan berkala + wearBasis per komponen
│   │   ├── services.js                 # 12 layanan servis (estimasi gambaran biaya) & katalog spare part
│   │   └── vehicleCatalog.js           # Pemetaan grup Matic / Manual & label tampilan aktif
│   ├── components/
│   │   ├── Hero.jsx & Workbench.jsx    # Hero 3D Meja Kerja, slogan dot-matrix & steel shutter
│   │   ├── benchScene.js               # Engine Three.js cakram rem, kunci pas, obeng & mur berfisika
│   │   ├── HeroLoader.jsx              # Sinkronisasi rotor loading SVG dengan mesh WebGL
│   │   ├── Navbar.jsx                  # Navigasi kapsul desktop (ban bergulir) & panel mobile
│   │   ├── BrandMark.jsx               # Logo vektor Seri Poros Terkunci + stempel bulat BrandStamp
│   │   ├── WorkshopStory.jsx           # Profil bengkel + LanyardBadge 3D interaktif
│   │   ├── WorkshopGalleryWall.jsx     # Galeri scroll-scrubbed + portal sampul majalah ke 3D Anatomi
│   │   ├── WorkshopInfoSection.jsx     # Peta Maps/Street View, jam buka, pola ramai, komitmen & FAQ
│   │   ├── BriefBar.jsx                # Tombol & modal Pesan WA (date picker + time wheel picker)
│   │   ├── ObsidianDatePicker.jsx      # Pemilih tanggal kustom tema Warm-Paper
│   │   ├── WarmTimePicker.jsx          # Pemilih jam kunjungan roda gulir WIB
│   │   ├── AssistantShell.jsx          # UI Asisten AI (teks, suara, TTS & quick starters)
│   │   ├── Footer.jsx                  # Signature lockup, jadwal 7 hari WIB & disclaimer
│   │   ├── ErrorBoundary.jsx           # Pelindung crash per seksi 3D/lazy
│   │   └── ui/                         # LanyardBadge, FilterGrid, FoldPanel, RollingNumber
│   ├── modules/
│   │   ├── anatomy/                    # MotorcycleAnatomy.jsx, studio.js, bike.js, surfaces.js, models/
│   │   ├── oil/                        # OilCalculatorSection.jsx & ComponentPicker.jsx
│   │   ├── estimator/                  # ServiceEstimator.jsx (nota estimasi & stempel)
│   │   └── assistant/                  # chat.js & knowledge.js (klien API + panduan lokal fallback)
│   ├── styles/                         # assistant.css, garage-transitions.css, grid-edition.css, staged-motion.css, workshop-services.css
│   └── utils/                          # oilCalculator, icsGenerator, waBrief, liveStatus, morphNavigate, benchDynamics, lanyardPhysics, useChapterTransitions, usePanelMotion, dll.
├── tools/                              # Generator geometri 3D anatomi & markup rotor loader
└── tests/                              # 177+ unit test Node (geometri 3D, fisika, oli, WA, API, keamanan)
```

---

## 2. Hero Meja Kerja 3D & Galeri Portal

1. **`HeroLoader.jsx` + `public/hero-boot.js`:** Merender blueprint SVG cakram sejak HTML awal agar *First Paint* cepat, lalu menyinkronkan sudut rotasi dengan mesh WebGL 3D begitu `benchScene.js` siap.
2. **`Workbench.jsx` + `benchScene.js`:** Membangun cakram rem, dua kunci pas, obeng, dan empat mur secara prosedural di Three.js dengan simulasi tumpuan, gravitasi, momentum seret, serta benturan (`benchDynamics.js` & `benchMotion.js`). Dilengkapi *safe image decoding*, fallback `roundRect` kanvas untuk browser mobile lama, fallback pembuatan `WebGLRenderer` (`antialias: false`), serta penghematan VRAM shadow map (`512px`) di layar mobile kecil.
3. **`WorkshopGalleryWall.jsx`:** Menampilkan dokumentasi foto asli bengkel dalam bingkai potret *scroll-scrubbed* dengan rel thumbnail kiri-kanan 35%. Slot terakhir membuka jendela portal *evenodd clip-path* langsung menuju panggung 3D `#anatomi`.

---

## 3. Anatomi Motor 3D Interaktif (12 Model)

1. **Dasar Data:** Daftar 12 model (6 matic & 6 manual) di `anatomyCollection.js` dan ringkasan teknis di `motorcycleEncyclopedia.js` disusun mengacu pada data populasi motor Indonesia (**AISI 2024–2025** & **BPS/Polri**), jurnal otomotif Indonesia (*Globe*, *JREM* Itenas, *MOTIVECTION*), buku pedoman pabrikan (AHM, YIMM, SIS, KMI), dan pengalaman praktik mekanik.
2. **`MotorcycleAnatomy.jsx`:** Memungkinkan pergantian 12 model melalui `ModelPicker`, klik langsung pada bagian 3D atau pin zona, navigasi antar-komponen dalam zona aktif, mode putar **360°** terisolasi, katalog daftar bagian, panduan perawatan (gejala, tanda cek, perawatan), serta sinkronisasi dengan **Pesan WA** dan kalkulator perawatan.
3. **`bike.js`, `scoopy.js`, `models/beat.js`, `models/scooters.js`, `bodyVariants.js`, `surfaces.js`:** Membentuk bodi dan geometri mekanis secara prosedural (`loftRings`, `sheetShell`, normal/roughness tekstur deterministik PBR) dengan normalisasi as roda agar seluruh model berbagi sistem kamera dan pembongkaran zona (`exploded.js`).
4. **`studio.js`:** Menggunakan kamera ortografis, pembongkaran bertahap (panel luar membuka terlebih dahulu, objek sekitar meredup ke 55%), kompilasi shader asinkron (`compileAsync`), *raycasting* prioritas komponen aktif, jeda render otomatis saat di luar viewport/tertutup seksi bawah, fallback `RoomEnvironment` bila HDR studio gagal dimuat di mobile GPU terbatas, serta mode 2D interaktif cadangan bila WebGL benar-benar tidak tersedia.

---

## 4. Algoritma Kalkulator Perawatan Berkala (`src/utils/oilCalculator.js`)

* **Input:** `vehicleType`, `modelId`, `componentId` (13–16 komponen dari `maintenanceSchedule.js`), `lastChangeDate`, `usageMode` (`daily` / `weekly`), `dailyKm` (atau `weeklyTrips × kmPerTrip`).
* **Pemisahan `wearBasis`:**
  * **`both` (fluida & komponen menua seiring waktu):** oli mesin, oli gardan, coolant radiator, minyak rem, oli shock, aki, ban, rantai terbuka → `wearRatio = max(estimatedKm / intervalKm, daysElapsed / intervalDays)`.
  * **`distance` (keausan dominan jarak tempuh):** kampas rem, CVT/V-belt, busi, filter udara/oli/bensin, throttle body, komstir, kopling, celah klep → `wearRatio = estimatedKm / intervalKm`, sementara `intervalDays` menjadi penanda cek visual berkala (`calendarCheckDue`).
* **Tampilan Gauge 0% → 100% Redline:**
  * `wearRatio >= 1` → **`merah` (`Sudah Saatnya Ganti`)**
  * `wearRatio >= 0.8 || remainingDays <= 14` → **`kuning` (`Persiapan Ganti`)**
  * Lainnya → **`hijau` (`Aman`)**
* **Output Pendukung:** Tanggal rekomendasi (`recommendedDate`) yang dipakai `icsGenerator.js` untuk mengunduh file `.ics` (RFC 5545) maupun membuka tautan Google Calendar tanpa backend.

---

## 5. Kontrak Integrasi Asisten AI (`AssistantShell.jsx` & `/api/*`)

* **Lokasi file:** `src/components/AssistantShell.jsx`, `src/modules/assistant/chat.js`, `src/modules/assistant/knowledge.js`, `api/chat.js`, `api/transcribe.js`.
* **Props yang diberikan `App.jsx`:**
  ```jsx
  <AssistantShell
    workshop={workshop}
    activeContext={{
      vehicleType,     // 'matic' | 'bebek' | 'sport'
      modelId,         // id model motor aktif
      selectedPart,    // objek hotspot aktif atau null
      oilStatus,       // hasil calculateOilStatus() atau null
    }}
    onApplySuggestion={(payload) => {
      // payload opsional: { vehicleType?, partId?, sectionId? }
    }}
  />
  ```
* **Keamanan & Ketahanan:** Validasi origin & `Content-Type` eksak, sanitasi karakter kontrol/bidi, rate-limit per-IP, rotasi kunci cadangan `GEMINI_API_KEY_2..N`, tidak ada API key di `src/`, serta fallback panduan bengkel lokal otomatis bila API gagal atau timeout.

---

## 6. Deploy & Pengujian

* **Unit Test Lokal:** `npm test` menjalankan seluruh suite pengujian Node (`tests/*.test.js` — 177+ tes mencakup geometri 3D, fisika Hero & Lanyard, kalkulator perawatan, format tanggal/jam & Pesan WA, keamanan API/CSP/ICS, serta fallback Asisten AI).
* **Build & Pratinjau:** `npm run build` → `npm run preview`.
* **Deploy Vercel:** Terhubung ke repositori GitHub publik dengan `vercel.json` (Vite static output `dist/` + serverless functions `/api/chat.js` & `/api/transcribe.js` + header keamanan `CSP`, `Permissions-Policy: microphone=(self)`, `X-Frame-Options`, `HSTS`).
