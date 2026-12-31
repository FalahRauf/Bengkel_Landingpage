# VIBECODING_LOG.md — Catatan Iterasi AI & Validasi Manusia

Dokumen ini menjadi bukti proses untuk aspek **Implementasi VibeCoding (20%)** di **VIBEIT 2026 (UII Yogyakarta)** sekaligus bahan narasi pada Video Demo 3–5 menit.

Tujuannya mencatat **bagaimana tim mengarahkan AI secara terstruktur untuk memecahkan masalah nyata UMKM**, dilengkapi **keputusan & verifikasi manusia**.

---

## Riwayat Iterasi

### [2026-12-25] Tahap 1 — Problem Discovery, Setup Repo Baru, Workflow & Spesifikasi PDF
- **PIC:** Tim *Zhangg bebas katanya* (Arbany & tim, AI-assisted)
- **Masalah / Target:** Mengalihkan eksplorasi ke proyek **UMKM Bengkel Motor Independen** dalam repositori baru terpisah dari proyek florist sebelumnya. Perlu fondasi proyek, aturan AI, spesifikasi fitur rinci, dan pembagian kerja chatbot sebelum mulai coding UI penuh.
- **Strategi AI / Ringkasan Keputusan:**
  - Melakukan *problem mapping* dua arah (Pemilik Bengkel vs Pelanggan Awam), *5 Whys*, *Cross-Stakeholder Mapping*, dan *Prioritization Matrix*.
  - Memilih **React + Vite + Tailwind CSS v4** (100% *frontend-only*, tanpa backend/database/payment gateway) agar bebas biaya server bagi bengkel kecil dan minim risiko error saat dijuri.
  - Memilih **SVG Side-View 2D Zoom-In** daripada 3D berat agar ringan di HP dan teks edukasi tetap tajam.
  - Memisahkan data ke `src/data/workshop.js`, `anatomy.js`, `oilSchedule.js`, dan `services.js` (*brand-agnostic*, nol data palsu).
  - Menyiapkan kontrak *plug-and-play* `AssistantShell.jsx` agar fitur chatbot dapat dikerjakan paralel oleh rekan tim.
- **Output Tahap 1:**
  - Repositori `Bengkel_Landingpage` (`npm run build` lolos)
  - `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/VIBECODING_LOG.md`, `README.md`
  - Skema data & utilitas murni (`oilCalculator.js`, `icsGenerator.js`, `waBrief.js`)
  - PDF spesifikasi lengkap: `docs/Spesifikasi-Fitur-Landing-Page-Bengkel.pdf`
- **Validasi & Koreksi Manusia:**
  - Memastikan seluruh nama bengkel, alamat, nomor WA, harga jasa/part, dan testimoni dibiarkan placeholder (`MENUNGGU_KONFIRMASI`) sampai pemilik bengkel memberikan konfirmasi resmi.
  - Memastikan *safety disclaimer* wajib tampil pada seluruh fitur diagnosa/perawatan motor.

---

## Template Entri Berikutnya *(Salin & Isi Setiap Selesai Sprint)*

### [2026-12-25] Tahap 2 — Implementasi Landing Page Penuh (Data Gambaran Umum)
- **PIC:** Tim *Zhangg bebas katanya* (Arbany & tim, AI-assisted)
- **Masalah / Target:** Mewujudkan seluruh fitur analisis P-01 s.d. P-05 menjadi landing page interaktif nyata yang siap didemokan dan diuji langsung di Chrome.
- **Strategi AI / Prompt Utama:** Membangun UI *utilitarian workshop craft* (cream `#f6f4ef`, steel `#20373c`, terracotta `#c4512d`, font *Fraunces* + *Plus Jakarta Sans*) tanpa gradien AI generik, lengkap dengan:
  - `src/utils/liveStatus.js`: status buka/tutup otomatis WIB (`Asia/Jakarta`).
  - `src/modules/anatomy/MotorcycleSVG.jsx` & `MotorcycleAnatomy.jsx`: 3 ilustrasi SVG *side-view* (`matic`, `bebek`, `sport`), 6 titik interaktif, *zoom-in* presisi CSS transform (`translate(50 - x*s, 50 - y*s) scale(s)`) dengan *edge clamping*, garis penunjuk (*callout leader line*), dan panel edukasi di luar zoom agar teks tetap tajam.
  - `src/modules/oil/OilCalculatorSection.jsx`: kalkulator status ganti oli Hijau/Kuning/Merah (mode harian/mingguan), `localStorage`, dan unduhan pengingat kalender `.ics`.
  - `src/modules/estimator/ServiceEstimator.jsx`: filter layanan, pilihan opsi part, estimasi rentang rupiah & durasi *real-time*, serta katalog kategori spare part.
  - `src/components/WorkshopInfoSection.jsx`, `Navbar.jsx`, `Hero.jsx`, `Footer.jsx`, dan `BriefBar.jsx` (ringkasan WA terstruktur yang diposisikan di kiri bawah agar tidak bertabrakan dengan tombol Chatbot `AssistantShell.jsx` di kanan bawah).
- **Validasi & Koreksi Manusia:**
  - Seluruh data identitas, nomor WA, alamat, dan tarif sementara diberi label jujur **`GAMBARAN_UMUM`** agar siap diganti satu pintu di `src/data/workshop.js` & `src/data/services.js` begitu konfirmasi pemilik bengkel turun.
  - Kontrak `AssistantShell.jsx` untuk rekan tim tetap dipertahankan dan kini dapat melompat langsung ke tipe motor / bagian anatomi / seksi halaman.
  - Diuji dengan `npm run build` dan verifikasi langsung di browser (`http://127.0.0.1:5173/`).

```markdown
### [YYYY-MM-DD] Tahap X — Nama Fitur / Perbaikan
- **PIC:** [Nama anggota]
- **Masalah / Target:** [Problem P-XX yang diselesaikan]
- **Strategi AI / Prompt Utama:** [Ringkasan arahan ke AI]
- **Hasil Teknis:** [File berubah & fungsi yang berjalan]
- **Validasi & Koreksi Manusia:** [Apa yang dicek manual di HP/Desktop atau dikonfirmasi ke pemilik bengkel]
```

### [2026-12-25] Tahap 3 — Tanya Motor
- Mengaktifkan percakapan dan topik cepat dengan konteks motor, tautan ke fitur terkait, serta panduan lokal saat Nibie gagal.
- Menambahkan Vercel Function api/chat.js untuk validasi pesan dan akses Nibie dengan rahasia sisi server.
- Build berhasil. Uji Chrome 360×740, 390×844 dan 1440×900 tanpa luapan horizontal. Uji respons AI simulasi, fallback lokal dan navigasi oli berhasil. Uji langsung dengan kunci Vercel dan validasi mekanik masih diperlukan.

### [2026-12-25] Tahap 4 — Google Gemini
- Mengganti penyedia AI dengan Gemini 3.1 Flash-Lite via endpoint kompatibel OpenAI Google dan GEMINI_API_KEY di Vercel.
- Build dan simulasi respons sukses, kuota habis serta kunci kosong lulus. Pengujian langsung menunggu kunci Google.

### [2026-12-25] Tahap 5 — Kunci cadangan Gemini
- Membaca kunci bernomor dari environment Vercel dan menangani penolakan akses serta limit sementara. Mempertahankan Flash-Lite 3.1 dengan opsi Free Tier.
- Build berhasil dan tujuh uji simulasi lulus. Belum diuji dengan kredensial produksi.

### [2026-12-25] Tahap 6 — Gemini 3.5 Flash-Lite
- Mengubah model bawaan ke Gemini 3.5 Flash-Lite dan memeriksa ID model dalam simulasi permintaan. Build dan tujuh uji lulus. Kualitas respons langsung belum diuji.

### [2026-12-25] Tahap 7 — Kompatibilitas nama kunci
- Mendukung nomor kunci dengan dan tanpa garis bawah agar sesuai konfigurasi produksi. Uji simulasi lulus.

### [2026-12-25] Tahap 8 — Percakapan konsultasi
- Memilih materi anatomi dan interval oli sesuai topik percakapan, menambahkan penjelasan layanan, serta mengatur jawaban singkat tanpa emoji. Sumber edukasi tetap perlu ditinjau mekanik.
- Menambah uji konteks lanjutan, respons lokal dan penyaringan emoji. Sepuluh pengujian serta build lulus.

### Tur bengkel berbasis foto dan video

- Menggunakan aset pengguna dari download.zip untuk area interaktif motor dan terminal servis. Video tanpa audio hanya diputar setelah klik komputer di desktop, dengan zoom CSS menuju menu CRT. HP memakai gambar ringan dan tautan langsung.
- Pemeriksaan Chrome pada 360×740, 390×844, dan 1440×900. Data bengkel dan ilustrasi perlu ditinjau sebelum publikasi.

### Adaptasi visual Forge Automotive

- Tipografi serif, navigasi ringkas, pengaturan ulang formulir dan video desktop sesuai progres gulir. Foto dan video tetap dari pengguna. Mode pengurangan gerak dan HP tanpa unduhan video.
- Chrome 360×740, 390×844, 1440×900. Cek lebar, navigasi antarmodul dan arah gulir. Belum diuji di HP fisik.

### [2026-12-26] Audit & Hardening Keamanan Minimal (Branch `security/hardening-audit`)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Menindaklanjuti daftar 8 kategori potensi serangan siber pada landing page dan `/api/chat.js` tanpa mengubah arsitektur utama maupun kontrak `AssistantShell.jsx`.
- **Hasil Teknis:**
  - `api/chat.js`: allowlist status `oil`, guard `req.body` non-objek, cek `Sec-Fetch-Site` / `Origin` vs `Host`, rate limit in-memory per-IP (*best-effort* per instance Vercel), dan pengetatan instruksi sistem terhadap prompt injection / luar topik.
  - `src/utils/icsGenerator.js`: sanitasi CRLF (`\r\n`/`\r`), karakter kontrol ASCII, validasi `recommendedDate`, dan sanitasi nama file `.ics`.
  - `src/utils/oilCalculator.js` & `src/modules/oil/OilCalculatorSection.jsx`: validasi tahun & clamp angka (`NaN`, negatif, `1e308`), validasi skema `localStorage`, serta batas `min`/`max` input.
  - `src/utils/waBrief.js`, `src/components/BriefBar.jsx`, & `src/components/WorkshopInfoSection.jsx`: penghapusan karakter bidi/RTLO & kontrol, batas panjang input, disclaimer estimasi awal pada penutup brief WA, dan `rel="noopener noreferrer"`.
  - `src/App.jsx` & `src/modules/estimator/ServiceEstimator.jsx`: filter layanan aktif agar selaras dengan `vehicleType`.
  - `src/utils/liveStatus.js`: fallback `UTC+7` saat `Intl.DateTimeFormat` melempar error zona waktu.
  - `vercel.json`: header keamanan (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`) dan cache jangka panjang `immutable` untuk aset `/tur/*`.
- **Validasi & Koreksi Manusia:**
  - Ditambahkan `tests/security.test.js` untuk menguji kasus guard API, CRLF `.ics`, clamping oli, sanitasi RTLO WA, dan fallback zona waktu.
  - Rate limit terdistribusi (Upstash Redis / Vercel Firewall) dan optimasi ukuran/hosting `masuk.mp4` (5,1 MB) tetap direkomendasikan di sisi infrastruktur produksi.

### [2026-12-26] Dropdown Jenis & Merek/Model Motor + Input Lainnya (Other)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Memudahkan pelanggan memilih jenis transmisi dan merek/model motor langsung di seksi `03 / Biaya servis` (serta tersinkron dengan `02 / Perawatan` dan Brief WA), termasuk opsi `Lainnya (Other)` untuk motor di luar daftar.
- **Hasil Teknis:**
  - `src/data/oilSchedule.js`: memperbarui daftar model populer Indonesia per kategori transmisi (matic, bebek/manual tanpa kopling, sport/kopling), menandai opsi `Lainnya (Other)` (`isOther: true`), dan menambah helper `resolveVehicleModelLabel()`.
  - `src/App.jsx`, `src/modules/estimator/ServiceEstimator.jsx`, `src/modules/oil/OilCalculatorSection.jsx`, & `src/utils/oilCalculator.js`: mengangkat state `modelId` dan `customModelName` ke `App.jsx` agar pilihan motor tersinkron di semua seksi dan ringkasan Brief WA, serta menampilkan kolom ketik manual (maks 60 karakter) saat memilih `Lainnya (Other)`.
  - `src/modules/assistant/knowledge.js`: mengecualikan entri `isOther` dari referensi interval oli asisten.
- **Validasi & Koreksi Manusia:**
  - Menambah unit test pengelompokan model & perilaku `isOther` di `tests/security.test.js`.

### [2026-12-26] Perbaikan Offset Autoscroll Anchor Seksi
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Saat menekan tautan/tombol dari Hero menuju seksi (`#anatomi`, `#cek-oli`, `#estimasi`, `#info-bengkel`), `scroll-padding-top` berhenti di tepi atas `padding-block` seksi sehingga menyisakan ruang kosong terlalu besar di bawah navbar.
- **Hasil Teknis:** Mengatur `--section-pad-y` dan `scroll-margin-top: calc(28px - var(--section-pad-y))` (desktop) serta `calc(20px - var(--section-pad-y))` (mobile) pada `main > section:not(.tour)` di `src/index.css` tanpa mengurangi jarak visual antar-seksi saat scroll normal.

### [2026-12-26] Hero Rolling Door Auto-Buka & Auto-Tutup (Zero-Jitter GPU Composited)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Mengganti intro awal hero ke visual bengkel baru dengan pintu rolling door tertutup yang otomatis terbuka saat di-scroll sedikit (tanpa harus terus-terusan menggeser scroll) dan otomatis menutup kembali saat kembali ke paling atas, sekaligus mengatasi getaran horizontal 1–2px dari video AI hasil upscale 1080p.
- **Hasil Teknis:**
  - `public/tur/`: menggunakan foto asli 2000×1125 bebas geter (`ruang.webp` untuk interior terbuka, `pintu.webp` untuk tirai rolling door yang dipotong presisi mengikuti rel baja `x: 122..1878`, dan `motor.webp` untuk fallback mobile *reduced motion*), memangkas ukuran aset hero dari >5 MB menjadi ~800 KB.
  - `src/components/Hero.jsx` & `src/components/tour.css`: menerapkan panggung rasio 16:9 terkunci (`.tour-scene`) dengan animasi `translate3d` GPU 60/120fps untuk menaik-turunkan tirai rolling door lengkap dengan bayangan jatuh dinamis dan transisi pencahayaan ruangan; ambang scroll ringan (`>16px` auto-buka, `<=8px` auto-tutup) dengan pembalikan mulus di tengah animasi, zoom klik `Komputer servis` ke layar monitor depan (`76.5% 58%`), dan dukungan `prefers-reduced-motion`.
- **Validasi & Koreksi Manusia:**
  - Mengonfirmasi penyebab geter pada video hasil upscale 1080p melalui analisis *phase correlation* (pergeseran 1–2px pada frame 60–95) lalu menggantinya dengan komposit GPU foto asli agar 0px geter.
  - Diuji `npm run build`, 21 unit test (`chat.test.js` & `security.test.js`), dan verifikasi browser pada `1440×900`, `390×844`, dan `360×740`.

### [2026-12-26] Pembaruan Identitas Bengkel Resmi — Berkah Jaya Motor Purwokerto
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Menyesuaikan identitas, alamat, patokan lokasi, tautan Google Maps, nomor telepon/WA, jam operasional (termasuk sesi jeda Jumat), monogram navbar, dan judul halaman agar sesuai dengan listing Google Maps resmi **Berkah Jaya Motor Purwokerto**.
- **Hasil Teknis:**
  - `src/data/workshop.js`: mengganti data gambaran umum menjadi data **Berkah Jaya Motor Purwokerto** (`Jl. Prof. Dr. HR Boenyamin No. 117, Bancarkembar, Purwokerto Utara`, `0812-959-777`, `https://maps.app.goo.gl/wQEaHJAi3Vb8DFCb6`, jam buka `08.00–20.00 WIB` & Jumat `08.00–11.30 / 12.30–20.00 WIB`).
  - `src/utils/liveStatus.js`: menambah dukungan jadwal multi-sesi per hari (status `Sedang Istirahat` saat jeda Jumat) beserta unit test di `tests/security.test.js`.
  - `src/components/Navbar.jsx`, `src/components/tour.css`, & `index.html`: memperbarui monogram SVG menjadi `BJM`, menyesuaikan skala tipografi judul hero, dan memperbarui metadata `<title>`/`<meta description>`.

### [2026-12-26] Tata Letak Bengkel Bersih (Tanpa Troli Menghalangi) + Zoom Eksponensial 0% Halusinasi
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Memperbarui foto hero bengkel agar meja komputer bersih tanpa troli merah yang menghalangi (serta posisi mouse normal di kanan keyboard), sekaligus mengganti video AI dolly-in yang masih berhalusinasi dengan zoom GPU eksponensial mulus langsung dari foto asli 2000×1125 menuju tengah layar monitor.
- **Hasil Teknis:**
  - `public/tur/`: memperbarui `ruang.webp`, `pintu.webp`, dan `motor.webp` dari pasangan foto bengkel bersih terbaru, serta menghapus `masuk.mp4` (`4,72 MB`) sehingga beban aset hero kembali super ringan (~800 KB).
  - `src/components/Hero.jsx` & `src/components/tour.css`: menerapkan zoom optik eksponensial (`scale = 15.2^dive`) dengan perataan pusat linear (`MON_OFFSET_X = 26.55%`, `MON_OFFSET_Y = 9.51%`) pada `.tour-scene-zoom` yang dikendalikan penuh oleh scroll + `lerp`, disambung efek monitor menyala putih-krem `#f5f4f0` berisi menu layanan interaktif.
  - `src/components/Navbar.jsx`: memantau atribut `data-screen` via `MutationObserver` agar navbar otomatis berubah solid gelap saat layar putih monitor menyala.


### [2026-12-26] Hero Scroll-Scrubbed Walk-In + Layar Monitor Interaktif Di Dalam Bezel (Gaya CRT-Dive)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Mengintegrasikan video Google Flow dolly-in bebas halusinasi (`masuk.mp4`) yang disinkronkan mulus dengan scroll, lalu saat berhenti di depan meja komputer, bezel monitor hitam asli tetap terlihat sementara layar di tengah monitor menyala dan berubah (terinspirasi `crt-dive.html` serta pola scrub engine dari skill `scroll-world` & `motionsites-web-builder`).
- **Hasil Teknis:**
  - `public/tur/masuk.mp4` (`4,68 MB`, 1080p, 24fps, `-g 2 -bf 0 +faststart`) & `public/tur/monitor.webp` (`121 KB`, frame akhir 95): di-encode dengan keyframe tiap 2 frame agar scrub maju/mundur instan tanpa tersendat, plus still frame akhir tajam saat kamera berhenti di depan monitor.
  - `src/components/Hero.jsx` & `src/components/tour.css`:
    - Memuat `masuk.mp4` sebagai in-memory `Blob` URL di desktop (`>=1024px`, mobile tetap ringan tanpa unduh video) dengan *seek coalescing* & `lerp` (`0.16`) yang terus sinkron lewat event `seeked`.
    - Memasang `.monitor-glass` terkunci sub-piksel di dalam bezel hitam `monitor.webp` (`left: 29.08%, top: 13.89%, width: 41.85%, height: 42.87%, skewX(1.7deg)`) dengan `container-type: size` (`cqw`), LED power hijau bezel, dan bias cahaya meja/keyboard.
    - 3 tampilan layar di dalam bezel mengikuti palet resmi website (`#f5f4f0`, `#ffffff`, `#191915`, `#5e5c57`, `#e2ddd3`, `#773f28`, `#232422`, `#1f6f4a`) sesuai progres scroll atau klik tab `01 Boot` / `02 Sistem` / `03 Menu`: (1) terminal boot mengetik dengan status hijau `OK`/`SIAP`, (2) ringkasan sistem bengkel dengan status buka/istirahat live, dan (3) menu layanan berisi 4 kartu interaktif menuju `#anatomi`, `#cek-oli`, `#estimasi`, dan `#info-bengkel`, dilanjutkan dive mulus masuk ke seksi `01 / Anatomi motor`.
  - `src/App.jsx` & `vercel.json`: meneruskan `liveStatus` ke `Hero` dan menambahkan `blob:` pada directive `media-src` CSP (`media-src 'self' blob:;`).
- **Validasi & Koreksi Manusia:**
  - Mengukur keempat sudut kaca dalam monitor pada `monitor.webp` (`y=150..613`, kemiringan perspektif `1.7°`) agar layar menyatu presisi di dalam bingkai plastik monitor, serta menyinkronkan pemudaran `.shutter-mask` agar rel rolling door atas tidak tertinggal menimpa video dolly-in.
  - Build `vite build` & 22 unit test (`tests/chat.test.js`, `tests/security.test.js`) lulus; dilanjutkan verifikasi browser desktop & mobile.

### [2026-12-26] Transisi monitor ke menu layar penuh
- **Masalah** — Konten dan interaksi menu menghilang saat kamera mendekati layar. HP sebelumnya melewati seluruh urutan monitor.
- **Perubahan** — Pintu, kamera, Boot, Sistem, dan Menu mengikuti progres gulir dua arah dengan peredaman berbasis waktu. Panel HTML tumbuh terpisah dari gambar monitor sehingga empat tautan layanan tetap terlihat dan aktif. HP dan jalur cadangan video memakai gambar WebP.
- **Validasi otomatis** — Build Vite dan 22 tes Node lulus. Chrome lokal diuji pada 1440×900, 1366×768, 768×1024, 390×844, 360×740, dan 844×390. Pemeriksaan mencakup gulir maju/mundur, batas panel, tautan layanan, keyboard, lewati intro, video gagal dimuat, serta mode minim gerakan. Ukuran HP disimulasikan di browser, belum diuji di perangkat fisik.

### [2026-12-26] Referensi ensiklopedia untuk chatbot dan panduan lokal
- Chatbot menerima konteks model motor. Panduan lokal menggunakan data profil motor, kode diagnostik, dan daftar perawatan berkala dari ringkasan ensiklopedia.
- Validasi otomatis sebelum push ke main mencakup 23 tes Node yang lulus dan build produksi Vite yang berhasil. Tes baru memeriksa respons lokal untuk kode 12 NMAX, perubahan warna oli, dan bunyi mesin CB150R.

### [2026-12-26] Pemulihan gerbang otomatis dan versi aset intro
- Gerbang kembali terbuka penuh setelah scroll melewati 16 px dan menutup ketika kembali ke 8 px atau kurang. Gerakan kamera dan panel monitor tetap mengikuti progres gulir.
- Foto dan video intro diimpor dari src/assets/tur agar Vite memberi nama berdasarkan isi file. Browser tidak lagi meminta foto lama dari URL tetap /tur/ yang disimpan selama satu tahun.
- Chrome 360×720 dan 1280×720 berhasil membuka penuh setelah satu guliran 22 px, menutup di posisi awal, dan membuka lewat tombol. Build produksi menghasilkan URL baru untuk kelima aset dan 23 tes Node lulus.

### [2026-12-26] Papan jam operasional, monitor putih dan navigasi
- Papan BUKA/TUTUP berayun dari huruf y pada Jaya. Papan, menu dan monitor memakai status WIB dari workshop.js yang disegarkan saat menit berganti atau tab dibuka kembali.
- Monitor menampilkan logo, status dan lima baris pemeriksaan. Guliran berikutnya menampilkan “Motor terawat. Perjalanan tenang.” Tautan layanan tersedia di navigasi layar penuh.
- Referensi gerak dan komposisi halaman menjadi acuan titik pusat transformasi, urutan kata, pembesaran, blur, serta animasi menu. Identitas dan konten menggunakan BJM.
- Build Vite dan 25 tes Node lulus. Chrome lokal pada simulasi 360×740, 390×844 dan 1440×900 diuji maju/mundur tanpa luapan horizontal. Saat simulasi Jumat 11.35 WIB, papan menunjukkan TUTUP dan layar menunjukkan Sedang Istirahat. Jam mengikuti jadwal terverifikasi yang tersimpan di proyek.

### [2026-12-26] Transisi halaman saat navigasi dibuka
- View Transitions API mengecilkan tampilan aktif ke tengah saat menu dibuka dan membesarkannya kembali saat ditutup. Memilih tautan memperbesar bagian tujuan. Mode minim gerakan melewati zoom.
- Chrome desktop dan simulasi HP berhasil membuka dan menutup menu, mempertahankan posisi gulir saat kembali, membuka #cek-oli dan menutup lewat Escape. Build produksi serta 25 tes Node lulus.

### [2026-12-26] Transisi skuter ke Anatomi Motor
- Slogan tetap tampil sampai tertutup halaman Anatomi. Posisi vertikal halaman dikunci dengan CSS sticky selama transisi. Getaran dan kemiringan diterapkan pada bodi SVG, dengan efek knalpot dan tekstur jalan. Sudut kedua roda dalam radian dihitung dari jarak tempuh dibagi radius ban pada ukuran tampil.
- Chrome pada 360×740, 390×844 dan 1440×900 menunjukkan perubahan posisi vertikal slide 0 px sepanjang 89 sampel gerak per ukuran. Uji mencakup putaran kedua roda, scroll balik, tautan navigasi dan tombol jenis motor. Build produksi dan 27 tes Node lulus.

### [2026-12-26] Palet warna BJM
- Warna utama mengikuti lima nilai brand dari CSS publik Forge Automotive (#0C0C0C, #161616, #410306, #C5A064, #F2F1ED). Warna diterapkan pada navigasi, slogan, skuter, anatomi, kontrol layanan, ikon dan footer. Boot tetap putih dan warna status dibedakan.
- Chrome pada 360×740, 390×844 dan 1440×900 menampilkan transisi motor, anatomi, footer dan navigasi tanpa luapan horizontal. Build produksi dan 27 tes Node lulus.

### [2026-12-26] Monitor gelap dan tur enam komponen
- Mengikuti referensi komposisi visual untuk efek pengisian teks per baris. Monitor menggunakan tekstur SVG lokal, warna hitam dan teks gading. Area kerja oli, estimasi dan informasi memakai tema gelap.
- Anatomi memperlihatkan model, enam titik, penjelasan yang berubah saat digulir, zoom dan panel gejala/perawatan. Komponen yang dipilih untuk brief tetap tersimpan selama pengunjung membaca bagian lain. Saat mode minim gerak aktif atau layar terlalu pendek, pengunjung berpindah memakai panah atau titik dan teks langsung terang.
- Build produksi dan 27 tes Node lulus. Simulasi Chrome pada 360×740, 390×844, 768×1024 dan 1440×900 menampilkan urutan enam komponen maju dan mundur. Uji tambahan mencakup 844×390, mode minim gerak, zoom, jenis motor, panel, brief lokal, pilihan pemakaian oli, serta estimasi. Tidak mengirim pesan ke WhatsApp.

### [2026-12-26] Navbar transparan
- Menghapus pergantian latar dan penyembunyian logo serta kontak saat menggulir. WhatsApp dan Maps selalu di kiri, logo BJM di tengah dan tombol menu di kanan. Tombol chat HP pindah ke sebelah tombol menu.
- Chrome pada lebar 320, 360, 390 dan 1440 px menunjukkan latar transparan, logo terpusat dan tombol dapat diakses di semua bagian serta menu. Build produksi dan 27 tes Node lulus.

### [2026-12-26] Perawatan Berkala Lengkap per Tipe Motor & Sistem Pendingin
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, `antislop` during)
- **Masalah / Target:** Seksi `02 / Perawatan` sebelumnya hanya menghitung ganti oli mesin, padahal kebutuhan perawatan berkala berbeda antara matic, bebek, dan sport (serta model berpendingin cairan vs udara).
- **Hasil Teknis:**
  - `src/data/oilSchedule.js`: menambah flag `liquidCooled` (`true` / `false` / `null`) pada setiap model motor.
  - `src/data/maintenanceSchedule.js`: sumber data tunggal jadwal perawatan berkala berdasarkan acuan pabrikan Indonesia (oli gardan, CVT/V-belt/roller, busi, filter udara, rem, coolant radiator kondisional, rantai & gir, filter oli, kopling, celah klep, ban & aki), fungsi `getMaintenanceItems()` dan `evaluateMaintenanceByOdometer()`.
  - `src/modules/oil/OilCalculatorSection.jsx`, `src/App.jsx`, `src/components/BriefBar.jsx`, `src/utils/waBrief.js`, & `src/components/Navbar.jsx`: menampilkan daftar perawatan berkala di bawah kalkulator oli dengan cek odometer opsional, tombol `Tambahkan ke Brief WA` (`>=44px`), dan penyelarasan label navigasi.
- **Validasi & Koreksi Manusia:**
  - Menambah unit test filter tipe motor/radiator, clamping odometer, dan sanitasi Brief WA di `tests/security.test.js`.
  - Berdasarkan review pengguna, daftar panjang di bawah kartu diubah menjadi **slider komponen interaktif langsung di dalam kartu 2 kolom** dengan navigasi pill + tombol `< / >` di bawah kartu, sehingga tiap komponen (oli mesin, oli gardan, CVT, rantai & gir, filter oli, kopling, busi, filter udara, rem, air radiator, ban & aki) memiliki input tanggal, status warna, file `.ics`, dan tombol Brief WA sendiri di tempat yang ringkas.

### [2026-12-26] Polish Detail UI/UX, Ikon Komitmen, & Picker Tanggal/Jam Brief WA
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, 3 subagent paralel + verifikasi browser lokal)
- **Masalah / Target:** Memperbaiki detail yang terlihat saat review: keempat kartu komitmen pada seksi `04 / Info bengkel` memakai ikon kembar (`ShieldCheck`), kolom `Rencana jam datang` pada modal Brief WA masih berupa teks biasa, alignment footer kartu `ServiceEstimator` terganggu oleh class `mt-4` ganda, format durasi panjang hanya menampilkan menit, konversi tanggal default kalkulator oli masih memakai UTC, dan copy disclaimer footer belum menyebut perawatan berkala.
- **Hasil Teknis:**
  - `src/data/workshop.js` & `src/components/WorkshopInfoSection.jsx`: memberi ikon unik pada tiap kartu komitmen (`ShieldCheck`, `ReceiptText`, `PackageCheck`, `MessagesSquare`), menambah warna badge amber untuk status `Sedang Istirahat`, `min-h-[44px]` pada tombol aksi lokasi/estimasi, serta `aria-hidden="true"` pada ikon dekoratif.
  - `src/utils/waBrief.js`, `src/components/BriefBar.jsx`, & `tests/waBrief.test.js`: mengganti input teks jam datang dengan picker `Tanggal` (`date`, min hari ini WIB) dan `Jam (WIB)` (`time`), tombol `Reset`, catatan jadwal non-blocking otomatis berbasis `workshop.hours` (termasuk jeda istirahat Jumat), backdrop modal yang bisa diklik, penutupan dengan tombol `Escape`, `max-h-[90dvh]` dengan scroll internal, dan 4 unit test baru.
  - `src/modules/estimator/ServiceEstimator.jsx`, `src/modules/oil/OilCalculatorSection.jsx`, & `src/components/Footer.jsx`: menghapus `mt-4` ganda pada footer kartu layanan agar sejajar rata bawah, memformat durasi `>= 60` menit menjadi `~X jam Y menit`, menambah `aria-pressed` dan empty-state filter, memperbaiki tanggal default/maksimum WIB pada `#oil-date`, mengganti clamping paksa di `#daily-km`, `#weekly-trips`, dan `#km-per-trip` dengan state string + validasi inline (`role="alert"`) agar pengguna bebas menghapus/mengetik ulang angka tanpa loncat ke `1`, dan memperbarui disclaimer footer menjadi `panduan perawatan berkala`.
- **Validasi & Koreksi Manusia:**
  - Menjalankan seluruh suite unit test Node (`chat`, `liveStatus`, `scooterPose`, `security`, `waBrief`), build produksi Vite, dan verifikasi langsung di browser lokal pada desktop (`1440×900`) dan mobile (`390×844`).

### [2026-12-26] Pembaruan Jadwal Perawatan Berkala Berdasarkan Riset Resmi Indonesia
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, riset web AHM Honda / Yamaha / Kawasaki / Wahana Honda / Daya Auto / GridOto + `motorcycleEncyclopedia.js`)
- **Masalah / Target:** Daftar komponen di slider `02 / Perawatan` sebelumnya menggabungkan komponen yang beda subsistem (misalnya `Ban & Aki`, `Kampas & Minyak Rem`, `Busi & Filter Udara`, serta `Klep & Kopling`) dan belum mencakup komponen penting motor harian di Indonesia (`Throttle Body/Injektor`, `Filter Bensin`, `Celah Klep`, `Komstir`, `Oli Shock Depan`).
- **Hasil Teknis:**
  - `src/data/maintenanceSchedule.js`: memisahkan semua komponen yang beda subsistem, menambah `Throttle Body/Injektor`, `Filter Bensin (Fuel Pump)`, `Celah Klep`, `Komstir`, `Oli Shock Depan`, dan `Air Radiator` kondisional untuk bebek `Lainnya`, serta mengelompokkan setiap item dengan label `system` konsisten (`Mesin & Pelumas`, `Transmisi`, `Pengapian & Bahan Bakar`, `Pendinginan`, `Rem`, `Kelistrikan`, `Kaki-Kaki & Kemudi`). Total slide kini: Matic **13** (pendingin udara) / **14** (radiator), Bebek **14** / **15** (`Lainnya`), Sport **15** (pendingin udara) / **16** (radiator).
  - `src/modules/oil/OilCalculatorSection.jsx`: menampilkan label subsistem (`activeSlide.system`) tepat di samping nomor urut komponen di header kartu.
  - `tests/security.test.js`: memperbarui asersi untuk memverifikasi tidak ada lagi ID gabungan lama (`ban-aki-*`, `rem-*`, `busi-filter-sport`, `klep-kopling-bebek`), seluruh item memiliki `system`, dan jumlah slide mengikuti jenis motor serta pendinginan.
- **Validasi & Koreksi Manusia:**
  - Menjalankan seluruh 5 suite unit test Node, build produksi Vite, dan uji visual/interaktif di browser lokal pada desktop (`1440×900`) dan mobile (`390×844`).

### [2026-12-26] Pemisahan Peran Seksi 03 (Opsi A): Paket Servis, Spesialis Injeksi & Perbaikan
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, riset web bengkel motor Indonesia)
- **Masalah / Target:** Setelah Seksi `02 / Perawatan` mencakup seluruh jadwal perawatan berkala rutin, Seksi `03 / Biaya servis` lama masih berisi 6 layanan ganti part rutin yang tumpang tindih dan belum menampilkan keunggulan asli Berkah Jaya Motor (spesialis injeksi & matic hingga turun mesin).
- **Hasil Teknis:**
  - `src/data/services.js`: mengganti katalog lama dengan **16 layanan bernilai tambah** dalam 5 kategori (`Paket Servis`, `Injeksi & ECU`, `Mesin & Pendingin`, `Kaki-Kaki & Kelistrikan`, `Inspeksi & Khusus`), menambah `symptomHint`, dukungan `durationLabel`/`isMultiDay`, flag `requiresLiquidCooling`, dan helper `isServiceAvailableForVehicle()`. Seluruh harga berlabel `GAMBARAN_UMUM` dan kontrak `{ name, description, durationMinutes }` untuk `api/chat.js` tetap dipertahankan.
  - `src/modules/estimator/ServiceEstimator.jsx` & `src/App.jsx`: memperbarui heading menjadi `03 / Paket & perbaikan` (`Pilih paket servis & perbaikan`), memfilter kartu & `briefServices` berdasarkan tipe motor serta sistem pendingin, menampilkan baris `Cocok untuk:`, dan memformat gabungan durasi harian + pengerjaan inap (`2-4 hari kerja`).
  - `tests/security.test.js`: menambah unit test katalog layanan, filter motor/radiator, kelengkapan `symptomHint`, status `GAMBARAN_UMUM`, dan larangan em dash.
- **Validasi & Koreksi Manusia:**
  - Menjalankan seluruh 5 suite unit test Node, build produksi Vite, dan verifikasi langsung di browser lokal pada desktop (`1440×900`) dan mobile (`390×844`).

### [2026-12-26] Penyederhanaan Input Angka Pemakaian Motor (Tanpa Warning Merah)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, koreksi UX pengguna)
- **Masalah / Target:** Banner warning merah `role="alert"` pada input `Harian`/`Mingguan` (`#daily-km`, `#weekly-trips`, `#km-per-trip`) membuat tampilan & pengalaman mengetik terasa kaku.
- **Hasil Teknis:** Mengembalikan ketiga input di `src/modules/oil/OilCalculatorSection.jsx` ke native `type="number"` (`min=1`, `step=1`, `inputMode="numeric"`) dengan `updateBoundedInput`, `commitBoundedInput`, dan `handleNumericKeyDown`: bebas dikosongkan saat mengedit, batas atas langsung dibatasi (`300`/`30`/`200`), otomatis rapi ke `>= 1` saat `blur`/`Enter`, dan kartu hasil menampilkan pesan netral selama nilai sementara kosong/`0`.
- **Validasi & Koreksi Manusia:**
  - Menguji ulang 5 suite unit test Node, build produksi Vite, dan interaksi langsung di browser lokal (`http://localhost:5173/#cek-oli`).

### [2026-12-26] Koreografi Scroll 3D Anatomi Motor (Body Hilang, Part Menjauh, Putar 360°, & Teks Nyala per Kata)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Menyempurnakan tampilan 3D anatomi motor agar sejalan dengan alur scroll-story halaman: saat digulir pada 6 komponen utama (`Mesin`, `CVT/Penggerak`, `Sistem Rem`, `Ban & Pelek`, `Kelistrikan`, `Suspensi`), bodi langsung menghilang, semua komponen lain menjauh dari motor, komponen fokus berputar 360° sambil penjelasan di kanan menyala kata demi kata lalu memudar (gaya Forge) saat seluruh komponen kembali menyatu sebelum masuk komponen berikutnya, sambil tetap mempertahankan klik & inspeksi 360° untuk seluruh 36–37 komponen.
- **Hasil Teknis:**
  - `src/data/anatomy.js`: menambahkan katalog 6 komponen utama `mainTourFor(type)` dengan pemetaan langsung ke node GLB masing-masing motor (`BeAT 110 eSP`, `Supra X 125 FI`, `CB150R StreetFire`) beserta panduan gejala & perawatan suspensi.
  - `src/modules/anatomy/tourTimeline.js`: fungsi murni `computeTourFrame()`, `scrollProgressForStep()`, dan `wordLightProgress()` yang mengatur fase hilang bodi, dispersi radial komponen non-fokus, putaran 360° mulus (`0 → 2π`), pencahayaan teks kata demi kata, efek fade-out blur+scale antar-bab, serta penyatuan ulang sebelum lanjut ke komponen berikutnya dan seksi `02 / Perawatan`.
  - `src/modules/anatomy/studio.js`: menambahkan transisi transparansi panel bodi tanpa artefak z-buffer, dispersi radial 3D komponen lain menjauh dari pusat komponen fokus, pemusatan & pembesaran otomatis komponen fokus dengan rotasi 360° berbasis scroll, serta tetap mendukung klik langsung pada part 3D mana saja.
  - `src/modules/anatomy/MotorcycleAnatomy.jsx` & `src/modules/anatomy/anatomy.css`: sinkronisasi 60fps tanpa re-render React per piksel scroll untuk teks nyala kata demi kata, tombol lompat bab `01`–`06`, tombol `Bedah` & `Gejala`, akses penuh `Daftar bagian` (36–37 komponen 360°), serta fallback otomatis untuk `prefers-reduced-motion` dan layar pendek.
- **Validasi & Koreksi Manusia:**
  - Menambah 4 unit test baru di `tests/anatomy.test.js` (total 49/49 tes lulus) dan memverifikasi `vite build` serta uji visual Chrome lokal di desktop (`1440×900`) dan mobile (`390×844`) tanpa error maupun luapan horizontal.

### [2026-12-26] Perampingan Teks & Progressive Disclosure (Seksi 02, 03, & 04)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, branch lokal `refactor/copy-scannability`)
- **Masalah / Target:** Terlalu banyak teks terbuka rata di Seksi 02, 03, dan 04 (default 16 kartu di estimator, box penjelasan panjang di kalkulator oli, paragraf berulang di info bengkel) sehingga halaman terasa penuh meski fiturnya sudah jelas.
- **Hasil Teknis:**
  - `src/utils/oilCalculator.js` & `src/modules/oil/OilCalculatorSection.jsx`: memendekkan headline status jadi 3-5 kata, menghapus subjudul pengulang di kartu hasil, melipat `Info & tanda cek` menjadi toggle interaktif per komponen (reset otomatis saat ganti slide), merangkum acuan & disclaimer menjadi 1 baris mikro, dan memperingkas keterangan slider.
  - `src/modules/estimator/ServiceEstimator.jsx`: mengubah kategori default dari `Semua` ke `Paket Servis` (3 kartu) lengkap dengan jumlah layanan di tiap pill kategori, menampilkan 1 baris gejala utama dengan toggle `Detail pengerjaan` untuk deskripsi teknis, merangkum sidebar `Ringkasan Estimasi`, dan melipat `Stok Spare Part Umum` secara default.
  - Perbaikan ruang kosong kartu `ServiceEstimator.jsx`: menambah `items-start` pada grid kartu agar membuka `Detail` tidak menarik tinggi kartu sebelah, mengubah tombol opsi menjadi grid 2 kolom penuh beserta selisih harga, dan menggabung toggle `Detail`/`Tutup` sejajar dengan durasi di footer kartu.
  - Perbaikan kontras dark-mode & surface kartu (`OilCalculatorSection.jsx`, `ServiceEstimator.jsx`, `WorkshopInfoSection.jsx`, `index.css`): mengganti sisa `bg-white`/`text-white` yang bentrok dengan tema gelap `.workshop-chapter` (slider komponen, panah `<`/`>`, badge aksi, empty state), menyembunyikan scrollbar abu-abu slider, serta mengembalikan fill solid & border penuh pada 4 kartu komitmen dan 6 item FAQ di `#info-bengkel`.
  - `src/data/workshop.js` & `src/components/WorkshopInfoSection.jsx`: memendekkan deskripsi 4 komitmen menjadi 1 baris padat tanpa kicker `Komitmen 0X`, merapikan bar `Pola Keramaian` tanpa paragraf catatan panjang, memendekkan catatan pembayaran, menutup seluruh FAQ secara default (`openFaq = -1`), dan menghapus kicker kategori di tiap baris FAQ.
- **Validasi & Koreksi Manusia:**
  - Menjalankan seluruh 6 suite unit test Node (`anatomy`, `chat`, `liveStatus`, `scooterPose`, `security`, `waBrief`), build produksi Vite, dan uji visual/interaktif di browser lokal pada desktop (`1440×900`) dan mobile (`390×844`).

### [2026-12-26] Audit & Perbaikan Bug Kecil UI/UX Desktop & Mobile (`fix/ui-ux-bug-audit`)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, 5 subagent paralel — 1 orchestrator + 4 executor CDP desktop/mobile)
- **Masalah / Target:** Mengaudit dan memperbaiki bug kecil fungsional, responsivitas, aksesibilitas, dan overlay pada `1440×900`, `1280×800`, `390×844`, dan `360×740` (termasuk `prefers-reduced-motion: reduce`) tanpa menambah backend, data UMKM fiktif, atau `!important` CSS.
- **Hasil Teknis:**
  - `src/modules/oil/OilCalculatorSection.jsx` & `src/utils/oilCalculator.js`: menghapus `scrollIntoView` saat mount/pindah tab (diganti scroll horizontal murni pada `[role="tablist"]` sesuai `prefers-reduced-motion`), memakai `??` agar `#oil-date` dapat dikosongkan ke status netral, menolak tanggal masa depan dengan parser lokal `YYYY-MM-DD` dan `role="alert"` (tidak disimpan ke `localStorage`), menunda simpan `localStorage` hingga hidrasi awal selesai (aman React `StrictMode`), menumpuk tombol aksi hasil di mobile, merapikan teks pendinginan, placeholder model kustom, dan jarak scrollbar tab.
  - `src/App.jsx`, `src/modules/estimator/ServiceEstimator.jsx`, & `src/data/services.js`: memangkas item layanan/perawatan yang tidak kompatibel saat ganti tipe/model motor (mencegah reaktivasi diam-diam layanan radiator), mencegah pemenggalan baris tepat setelah `-` pada `Estimasi Total`, menghapus tanda kurung bersarang ganda pada label opsi part (tanpa em dash), dan menambah `shrink-0` pada ikon katalog spare part.
  - `src/modules/anatomy/MotorcycleSVG.jsx` & `src/modules/anatomy/MotorcycleAnatomy.jsx`: membatasi posisi kotak callout SVG di dalam `visibleBounds` zoom (18/18 kombinasi bebas terpotong), menambah ring `:focus-visible`, handler `Escape`, `aria-label` dinamis, `aria-pressed`, area sentuh transparan `r="44"`, `min-w-0` pada grid column `lg:col-span-7`/`lg:col-span-5` serta hint responsif `"Ketuk 1–6"` (menghilangkan clipping tepi kanan di `360px`), dan menumpuk CTA `Oli Mesin` di mobile.
  - `src/components/Navbar.jsx`, `src/components/navbar.css`, `src/components/Hero.jsx`, `src/components/tour.css`, & `src/components/HangingSign.jsx`: mengalihkan navbar ke `solid` segera saat `.anatomy-sheet` mapan di `#anatomi`, mengganti `mix-blend-mode: difference` pada `.bjm-toggle` mode `screen` menjadi pil gelap kontras tinggi, memperbesar target sentuh minimal `44px` dan tipografi kecil mobile ke `>= 11px`, menyatukan promise fetch `masuk.mp4` agar bebas double-fetch `StrictMode`, dan memindahkan teks `BUKA/OPEN` ke `<foreignObject>` CSS agar `h1.textContent` bersih `"Berkah Jaya Motor"`.
  - `src/components/BriefBar.jsx`, `src/components/AssistantShell.jsx`, & `src/components/WorkshopInfoSection.jsx`: menaikkan modal Brief WA ke `z-[70]` dengan manajemen fokus buka/tutup, menaikkan input modal mobile ke `16px` (`text-base sm:text-xs`), melebarkan pil `BriefBar` mobile, memperluas pratinjau `<pre>` desktop (`max-h-56 sm:max-h-64`), memberi kontras pil gelap pada tombol mobile `Tanya Motor`, memperbesar seluruh tombol/chip/tautan asisten ke `>= 44×44px`, menonaktifkan auto-focus keyboard di layar sentuh, merapikan badge konteks sapaan, melengkapi ARIA akordeon FAQ, dan mencegah tabrakan baris jam buka `Jumat` di `360px`.
  - `tests/oilCalculator.test.js`: menambah 4 unit test validasi tanggal masa lalu, kosong, masa depan, dan hari ini.
- **Validasi & Koreksi Manusia:**
  - `node --test tests/*.test.js` lulus **42/42**, `npm run build` lulus, dan verifikasi ulang CDP desktop (`1440×900`, `1280×800`) + mobile (`390×844`, `360×740`) mengonfirmasi 0 error konsol, 0 exception, 0 permintaan gagal, 0 horizontal overflow, serta inspeksi visual screenshot sebelum & sesudah perbaikan (termasuk menangkap dan memperbaiki regresi `min-w-0` kartu `#anatomi` di `360px` saat verifikasi).
  - Catatan jujur: `POST /api/chat` mengembalikan `404` saat diuji lewat Vite dev lokal (normal karena fungsi serverless Vercel tidak berjalan di dev server) dan otomatis memakai fallback `Panduan lokal`.

### [2026-12-26] Bedah interaktif untuk 12 motor

- Merombak slide anatomi agar langsung menampilkan motor. Tombol gelembung membuka enam pilihan matic dan enam manual. Gambar acuan dan latar studio tersedia sebagai 37 WebP dengan ukuran total 3,64 MB.
- Menyusun empat zona per model dari matriks bedah dan ensiklopedia lokal. Saat dipilih, empat lapisan gambar berpisah dan empat kelompok komponen muncul. Pengunjung dapat beralih kelompok, membaca gelembung penjelasan, serta membuka 36–43 komponen per model untuk diputar atau diperbesar.
- Menyesuaikan geometri ilustratif untuk beberapa konfigurasi mesin, roda, rangka dan penggerak. Model utuh memakai gambar tampak samping. Bentuk 3D memakai geometri bersama dengan beberapa variasi per model. Dimensi, bentuk dan penjelasan membutuhkan validasi mekanik.
- Menyimpan nama motor bersama bagian yang dipilih untuk konsultasi. Membatasi gulir tab kalkulator ke arah horizontal agar tautan langsung ke slide tetap pada tempatnya.
- Pengujian otomatis mencakup 68 tes Node dan build Vite. Peringatan ukuran modul studio 544 kB sebelum gzip masih ada. Modul dimuat dinamis. Uji Chrome meliputi desktop 1440×900, simulasi sentuh 390×844, 48 zona dengan gerak dikurangi pada 360×740, dan kegagalan WebGL. Pengujian di HP fisik belum dilakukan.

### [2026-12-27] Scoopy 3D dan pembongkaran lokal

- Membangun Scoopy perak dengan jok cokelat memakai acuan samping 02 di 12_referensi_motor. Membentuk panel dengan kurva penampang, menambahkan alur ban, jahitan, lampu, CVT serta tekstur normal dan kekasaran untuk material PBR. Pencahayaan menggunakan HDR studio yang sudah tersedia.
- Menggunakan empat lokasi fisik dengan kamera yang mendekat sebelum komponen terbuka, konteks 55%, dan gelembung responsif. Scoopy memiliki 40 komponen katalog. Komponen kecil di dalam rakitan tertutup dapat diperiksa sendiri. Mode gambar dipertahankan bila WebGL gagal.
- Menambahkan profil bodi untuk sebelas pilihan lain, menyesuaikan konfigurasi mesin, roda, sabuk dan rantai. Sebagian geometri dipakai bersama. Tahun varian, lebar, bentuk internal dan data edukasi masih perlu validasi mekanik. Hasil ini model ilustratif.
- Menguji 48 zona di Chrome simulasi sentuh 390×844, rincian di 360×740, desktop 1440×900, pengurangan gerak, mode tanpa WebGL, katalog, rotasi dan perakitan ulang. Belum diuji di HP fisik. Seluruh 82 tes Node lulus termasuk validasi geometri, material, zona dan katalog. Build Vite berhasil dengan peringatan modul studio 577 kB (160 kB gzip), dimuat dinamis.

### [2026-12-27] Model 3D Prosedural Honda BeAT 110 eSP (Deluxe Matte Brown) — v5 Final
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Meningkatkan kualitas Honda BeAT (`model.id === '01'`) menggunakan modul geometri prosedural khusus berdasarkan referensi `01_honda_beat.png` (2020–2023 Deluxe Matte Brown), termasuk perombakan siluet menyeluruh (v4/v5) setelah umpan balik visual pengguna agar semirip mungkin dengan motor asli.
- **Hasil Teknis:**
  - `src/modules/anatomy/surfaces.js` & `tools/anatomy/parts.mjs`: menambah dukungan *override* material PBR pada `coachwork()`, menyinkronkan `w.mats` dengan `pool`, serta menambah helper geometri *hard-surface* `loftRings` (koreksi otomatis arah normal keluar pada sisi & tutup) dan `sheetShell` (cangkang tebal dua sisi dengan vektor arah normal `outward`).
  - `src/modules/anatomy/models/beat.js`: modul prosedural khusus Honda BeAT berbasis koordinat terukur `01_honda_beat.png`: cat *matte espresso brown* (`0x3b332f`), pelek 14 inci 5 palang split-Y hitam satin (`wheelBlack`, tanpa lis perak), rem cakram depan berlubang + kaliper Nissin & kampas tembaga, garpu teleskopik hitam, spakbor depan tipis meruncing (*arrow-beak*), *apron* depan menyatu V-beak, lampu utama LED V-ganda rata dengan lensa transparan + sein sayap atas berbingkai gelap (*flush*, tanpa batang mencuat), batok stang ringkas dengan spidometer hibrida analog-digital (`CanvasTexture` orientasi `YXZ`, indikator `ECO`/`ISS`), spion poligonal, dek bawah rata tajam dengan rusuk karet anti-selip, *heel cover* bawah jok 10 titik melengkung halus, rangka eSAF *pressed-steel*, jok hitam 10 titik berjahitan, bodi samping belakang *wedge* diagonal dengan aksen *boomerang* & emblem krom `BeAT`, *grab rail* hitam mengilap, lampu belakang rubi lebar & sein bening menyapu ke samping, spakbor belakang *arrow-blade*, *cover* CVT hitam arang (`cvtBlack`) berlogo `HONDA` + *kickstarter* + *rim* keliling *housing* berongga, boks filter udara `eSP`, kipas pendingin udara kanan + *shroud* kisi-kisi (tanpa radiator), standar samping/tengah, serta knalpot dengan pelindung panas & ujung gelap.
  - `src/modules/anatomy/bike.js` & `src/modules/anatomy/studio.js`: menghubungkan `buildBeat` & `BEAT_MATERIALS` untuk ID `01`, menambah *offset* pembongkaran lokal `throttle` dan `injector` pada Zona 2, serta *handle* debug dev-only (`import.meta.env.DEV`). `scoopy.js`, `runningGear.js`, dan `powerUnit.js` tidak diubah (0 baris berubah).
  - `tests/anatomyCollection.test.js`: pengujian penuh (non-lite) dan verifikasi material PBR khusus serta ketiadaan radiator pada Honda BeAT.
- **Validasi & Koreksi Manusia:**
  - Lima iterasi penyempurnaan & inspeksi visual browser (`1440×900`, `390×844`, `360×740`) meliputi seluruh sudut utama, 4 zona pembongkaran, katalog 40 bagian, komponen solo 360°, serta *sanity check* Honda Scoopy: 0 error konsol/WebGL, 0 luapan horizontal.
  - `node --test`: **91/91 lulus**. `npm.cmd run build`: berhasil (`dist/assets/studio-ChMwcXSF.js` 603,69 kB / 170,46 kB gzip, dimuat dinamis).
  - Dipush ke branch bersama **`feat/Anatomi-3d-models`** untuk seluruh pengembangan model anatomi 3D berikutnya.

### [2026-12-27] Penyelarasan 11 model dengan Scoopy

- Membandingkan tampilan hasil pull dengan koleksi 12_referensi_motor. Mempertahankan desain Scoopy serta roda, penggerak, instrumen, dan rangka BeAT. Mengganti panel rata dengan penampang melengkung berketebalan, garis sambungan, grafis dan emblem yang mengikuti permukaan.
- Membedakan profil skuter, bebek, motor sport dan trail, termasuk rumah lampu, jok, tangki, pelek, penggerak rantai dan penutup mesin. Menyesuaikan material PBR, kamera potret dan posisi pin. Mempertahankan indeks vertex saat menggabungkan mesh.
- Memeriksa render 12 motor di Chrome 1440×900, 48 zona pada simulasi sentuh 390×844, dan tampilan BeAT, CB150R, KLX serta inspeksi komponen pada 360×740. Seluruh 86 tes Node lulus. Build Vite berhasil dengan peringatan ukuran modul studio 620 kB (178 kB gzip), dimuat dinamis.
- Bentuk tetap ilustratif dengan sebagian geometri bersama, khususnya bagian dalam. Dimensi dan kecocokan tahun varian membutuhkan validasi mekanik. Belum ada pengujian pada HP fisik.
### [2026-12-27] Koreksi Tautan Google Maps & Alamat Asli Bengkel
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Memperbarui seluruh tautan Google Maps dan teks lokasi (termasuk teks area di Hero, menu Navbar, Info Bengkel, Workshop Story, dan meta description) agar sesuai pin lokasi asli yang dikirim pengguna (`https://maps.app.goo.gl/AE18BunEBpW2HaMK8`).
- **Hasil Teknis:**
  - `src/data/workshop.js`: memperbarui `mapsUrl`, `area` (`Arcawinangun, Purwokerto Timur` — otomatis dipakai oleh Hero & Navbar), `address` (`Jl. Senopati, Arcawinangun, Kec. Purwokerto Timur, Kab. Banyumas, Jawa Tengah 53113`), dan `landmark` (`Ruas Jl. Senopati (sekitar Jembatan Kali Pelus / arah Dukuhwaluh & UMP)`).
  - `src/components/WorkshopStory.jsx`: menghapus teks hardcoded area lama dan membaca `workshop.shortName` serta `workshop.area` untuk bab `01`.
  - `index.html`: memperbarui meta description lokasi.
- **Validasi & Koreksi Manusia:**
  - Koordinat diverifikasi dari redirect Google Maps (`-7.415301, 109.264709`, Plus Code `H7M7+VVH Arcawinangun, Kabupaten Banyumas, Jawa Tengah`) dan reverse geocode OpenStreetMap (`Jalan Senopati, Dukuhwaluh / Arcawinangun`). Tidak mencantumkan nomor bangunan yang belum terverifikasi.

### [2026-12-27] Visibilitas komponen dan pembatasan pilihan per zona

- Menanggapi laporan komponen saling menutupi dan klik yang memindahkan zona. Empat komponen bergerak dari posisi terpasang ke depan bodi yang diredupkan. Susunan 2×2 menyesuaikan orientasi kamera dan ruang di luar penjelasan. Skala tiap komponen disesuaikan agar mudah dilihat.
- Membatasi klik objek, label, navigasi dan daftar komponen ke zona aktif. Klik pada bodi redup diabaikan. Klik ruang kosong atau tombol Pasang kembali mengembalikan tampilan utuh.
- Menguji batas proyeksi 192 komponen di beberapa sudut kamera. Memeriksa 48 zona dalam simulasi sentuh Chrome 390×844, Scoopy pada 360×740 dan 1440×900 tanpa luapan horizontal, serta klik objek, bodi redup, katalog dan perakitan ulang pada 1280×800. Belum diuji di HP fisik.
- Seluruh 86 tes Node lulus. Build Vite berhasil dengan peringatan ukuran modul studio yang dimuat dinamis (630 kB, 180 kB gzip).

### [2026-12-27] Pembongkaran di sekitar dudukan asli

- Pengguna menginginkan bodi yang menjauh agar lokasi komponen tetap terbaca. Menghapus susunan 2×2 pada tampilan 3D. Panel membuka lebih dahulu, lalu komponen bergerak sedikit di sekitar dudukannya dengan skala model tetap. Menyesuaikan perpindahan untuk skuter dan motor bergigi.
- Mempertahankan kunci zona, menambahkan sorotan tepi dan memprioritaskan komponen aktif saat menggambar dan membaca klik. Nama muncul saat kursor diarahkan atau tombol mendapat fokus. Pada sudut pandang segaris, sesama komponen aktif masih bisa bertumpuk secara alami.
- Menguji keterpilihan 192 komponen lewat raycasting dari sudut awal tiap zona. Seluruh 86 tes Node lulus. Memeriksa klik, rotasi dan zoom di Chrome desktop dan simulasi sentuh, termasuk 360×740, 390×844, 1280×800 dan 1440×900. Belum diuji di HP fisik. Build Vite berhasil dengan peringatan ukuran modul studio (622 kB, 179 kB gzip).

### [2026-12-27] Pintasan layanan di beranda

- Memakai Freight Scroll Hero dari MotionSites sebagai referensi tata letak. Mempertahankan pintu gulung dan papan status, memperjelas tombol masuk, serta menampilkan pintasan Anatomi, Cek oli dan Estimasi.
- Mengatasi pintasan Cek oli yang sempat berhenti satu layar terlalu awal dengan melewati animasi gulir saat memilih layanan.
- Memeriksa Chrome pada 360×740, 390×844 dan 1440×900 termasuk mode pengurangan gerak. Ketiga pintasan mencapai tujuan. Seluruh 86 tes Node lulus dan build berhasil dengan peringatan ukuran modul studio. Belum diuji di HP fisik.

### [2026-12-27] Beranda minimal

- Menghapus tombol masuk dan tiga pintasan di bawah papan sesuai permintaan pengguna. Garis progres baru muncul setelah pintu terbuka. Build berhasil dan lebar halaman sesuai viewport pada 360×740, 390×844 serta 1440×900.

### [2026-12-27] Boot monitor bergaya Command Prompt

- Logo BJM muncul di tengah sebelum teks terminal diketik mengikuti guliran. Menghapus status buka dari monitor dan mempertahankannya pada papan gantung.
- Memeriksa logo, terminal dan transisi slogan di Chrome pada 360×740, 390×844 dan 1440×900. Build berhasil dengan peringatan ukuran modul studio. Semua 86 tes Node lulus.

### [2026-12-27] Latar polos

- Mengganti tekstur karbon pada monitor, galeri, cerita dan bagian layanan dengan warna #0c0c0c. Menaikkan petunjuk galeri agar tidak tertutup tombol Tanya AI di layar kecil.
- Memeriksa tampilan slogan dan galeri pada 360×740, 390×844 dan 1440×900. Build berhasil dengan peringatan ukuran modul studio.

### [2026-12-27] Tentang bengkel dalam satu paragraf

- Mengganti empat bab dan navigasinya dengan paragraf berukuran seragam yang makin terang mengikuti guliran. Foto memenuhi sisi kiri dan teks mengalir ke bawah foto. Di HP, paragraf berada di bawah foto. Garis tipis menggantikan efek pemindai.
- Menguji perubahan urutan kata dan memeriksa tampilan di Chrome pada 360×740, 390×844, 844×390 dan 1440×900 serta mode pengurangan gerak di 375×667. Seluruh 86 tes lulus. Build berhasil dengan peringatan ukuran modul studio.

### [2026-12-27] Tipografi Tentang

- Menggunakan EB Garamond pada satu paragraf, menyesuaikan tinggi foto dan jarak baris agar teks mengisi bagian bawah. Memeriksa efek gulir di Chrome desktop dan simulasi HP. Build berhasil dengan peringatan ukuran modul studio.

### [2026-12-27] Footer di ujung halaman

- Panel marun naik mengikuti guliran setelah FAQ, dengan tinggi mengikuti isi. Menampilkan tautan lokasi, jadwal, WhatsApp dan nama bengkel besar tanpa menu tambahan. Mode pengurangan gerak menampilkan footer statis.
- Memeriksa posisi saat masuk dan di akhir halaman pada Chrome 360×740, 390×844, 768×1024, 1024×768 dan 1440×900.

### [2026-12-27] Footer naik menutupi FAQ

- Menahan posisi konten terakhir selama footer naik. Isi Info Bengkel menjadi makin gelap dan buram (0–10 px) mengikuti posisi footer. Saat guliran dibalik, tampilan kembali jelas. Mode pengurangan gerak mempertahankan alur statis.
- Mengukur posisi FAQ dan footer saat bergulir dua arah di Chrome. Build berhasil dengan peringatan ukuran modul studio dan 86 tes lulus.

### [2026-12-27] Penerapan UI/UX Pro Max (Dark Automotive System) & Sinkronisasi Teks Pembuka dengan Pintu Garasi
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Menerapkan sistem desain dari `nextlevelbuilder/ui-ux-pro-max-skill` dalam tema gelap (*Dark Automotive OLED*) ke seluruh halaman, memperbaiki konsistensi kontras & aksesibilitas WCAG AA, serta menyinkronkan gerakan teks pembuka hero agar ikut naik bersama pintu garasi pada kecepatan yang persis sama.
- **Hasil Teknis:**
  - `design-system/berkah-jaya-motor/` (`MASTER.md`, `tokens.json`, `tokens.css`): menghasilkan dan menyimpan sumber kebenaran sistem desain gelap melalui `search.py --design-system --persist --tokens css`.
  - `index.html`, `src/index.css`, `src/components/tour.css`, `src/components/Hero.jsx`, `src/components/workshop-gallery-wall.css`, `src/components/workshop-story.css`, `src/components/navbar.css`, `src/components/Navbar.jsx`, `src/components/liquid-glass.css`, `src/components/footer.css`, `src/components/workshop-cursor.css`, `src/components/WorkshopInfoSection.jsx`, `src/modules/estimator/ServiceEstimator.jsx`, `src/components/BriefBar.jsx`, & `src/components/AssistantShell.jsx`: menerapkan palet gelap terpadu (`#0B0D11` latar, `#131720`/`#161C28` permukaan kartu, `#F8FAFC` teks utama, `#A3B1C6` teks sekunder, `#DC2626`/`#EF4444` aksen aksi, `#E5B869` penanda hangat), kontras `>= 4.5:1`, indikator fokus `:focus-visible`, permukaan kaca gelap, serta tombol & badge semantik gelap (tetap mempertahankan kontrak props `AssistantShell.jsx`).
  - `src/components/tour.css` & `src/components/Hero.jsx`: menyinkronkan `.tour-head` dengan `.shutter-moving` melalui variabel bersama `--shutter-duration: 1.7s`, `--shutter-ease: cubic-bezier(.32,.04,.22,1)`, dan `--shutter-travel-y: calc(-0.840004 * var(--scene-h, max(100svh, 56.25vw)))` (`-87.02% × 96.53%` tinggi panggung) sehingga teks pembuka dan papan `BUKA/TUTUP` naik dan turun 1:1 tepat bersama pintu garasi tanpa efek zoom/blur keluar.
  - `src/index.css` & `src/modules/oil/OilCalculatorSection.jsx`: memperbaiki luapan horizontal mobile pada kartu `#cek-oli` dengan `min-w-0` dan pembungkusan judul responsif pada layar `360px` & `390px`.
- **Validasi & Koreksi Manusia:**
  - `npm run build` lulus, `node --test tests/*.test.js` lulus **98/98**.
  - Verifikasi langsung di Chrome pada `1440×900`, `390×844`, dan `360×740`: **0 error konsol**, **0 px luapan horizontal**, dan pengukuran `getBoundingClientRect().top` antara `.shutter-moving` dan `.tour-head` saat pintu terbuka menunjukkan selisih **`0.00 px`** di desktop (`-150.40 px` vs `-150.40 px`) maupun mobile (`-159.35 px` vs `-159.35 px`).

### [2026-12-27] Audit Independen `/jury` (Ronde 1 & 2) + Perbaikan SEO, Aksesibilitas, 404, & WPO
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, audit blind critic `/jury`)
- **Masalah / Target:** Menjalankan audit standar Awwwards (`/jury` dari `juliobsz/skills`) dengan Playwright + `axe-core` + kritikus independen buta pada build produksi, lalu menindaklanjuti daftar perbaikan prioritas dan mengaudit ulang dengan kritikus baru.
- **Hasil Teknis:**
  - **SEO, Metadata & 404:** Memperbarui `index.html` (preload responsif `/tur/pintu-mobile.webp` 11,8 KB & `/tur/pintu-desktop.webp` 55,3 KB, `<title>` <=65 karakter, `<meta description>` 150 karakter, `canonical`, Open Graph & Twitter Card, JSON-LD `AutoRepair`, dan shell semantik `<main>` + `<h1>` pra-render); menambahkan `public/og.png` (1200×630), `public/robots.txt`, `public/sitemap.xml`, dan `public/404.html` bertema terminal bengkel `C:\BJM>`.
  - **Aksesibilitas & Fokus Keyboard:** Menambahkan *skip link* (`Lewati ke konten utama`) di `src/App.jsx`, menghilangkan `scroll-behavior: smooth` global agar navigasi Tab tidak tertinggal, menambahkan `:focus-visible` tegas pada `#daily-km`, membetulkan 3 temuan kontras `axe` (`.oil-dial-notes`, label `Tanya Jawab`, `.footer-signature`), menyelaraskan `aria-label` dengan teks terlihat pada `Navigasi`, `#oil-date` (`ObsidianDatePicker.jsx`), dan `Tanya AI` (`AssistantShell.jsx`), serta memperbaiki `HangingSign.jsx` agar `Jaya` tidak terbelah di DOM.
  - **UI/UX, Kursor & Performa:** Mengembalikan kursor asli (`WorkshopCursor.jsx`), menambah pil/scrim gelap pada logo `BJM` saat digulir (`navbar.css`), meringkas tombol `Tanya AI` menjadi ikon melingkar 48×48 px di mobile, menghapus `backdrop-filter: blur` berat pada elemen *fixed* (`liquid-glass.css`), menghilangkan *layout thrashing* `getBoundingClientRect` di `WorkshopStory.jsx`, menunda preload `masuk.mp4` sampai scroll pertama, memecah chunk JS (`React.lazy` di `App.jsx`: JS awal turun dari 148 KB → 119 KB gz), menambah subjudul & tombol `Buka bengkel ↓` di hero, menyeimbangkan grid ganjil di `ServiceEstimator.jsx`, menyelaraskan `"Honda BeAT"`, dan memindahkan kredit tim ke colophon footer.
- **Validasi & Koreksi Manusia (Ronde 1 → Ronde 2, 2 kritikus independen berbeda):**
  - `audit.mjs`: **2 FAIL, 12 WARN → 0 FAIL, 0 WARN**.
  - `axe-core` serius: **2 (`/`) & 2 (`/404`) → 0 & 0** (`noVisibleFocus: 0`, `invisibleFocus: 0`).
  - Performa: Desktop LCP **964 ms → 512 ms**, Desktop Scroll FPS **49 → 69 fps**, Mobile LCP *throttled* **8484 ms → 4900 ms**.
  - Skor kritikus independen: **Semantics/SEO 3.0 → 8.0 (+5.0)**, **Markup/Meta-data 4.0 → 8.0 (+4.0)**, **Accessibility 4.5 → 7.0 (+2.5)**, **Content 6.5 → 7.0 (+0.5)**, `colorOnly: 0`, `noHoverChange: 0`, `axeSerious: 0`.
  - **Poles Akhir Ronde 3:** Menampilkan foto 2D studio instan saat 3D sedang memuat di jaringan lambat (`MotorcycleAnatomy.jsx`), meringankan alur scroll mobile `<768px` (mode statis ringan untuk galeri/cerita + header mobile solid `#0b0d11`), memperbaiki pemotongan kartu `404.html` mobile + *skip link* (`public/404.html`), merapikan spasi descender footer `y` (`footer.css`), melepas pill kaku subjudul hero & menyesuaikan posisi rantai papan (`tour.css`, `hanging-sign.css`), meningkatkan hover tombol model `Honda BeAT` (`src/index.css`), menyejajarkan opsi paket servis (`mt-auto` + 1 kolom di HP pada `ServiceEstimator.jsx`), mengganti preload `blob:` video menjadi streaming byte-range langsung (`Hero.jsx`), serta menghapus `@view-transition` yang memicu `pageerror` di navigasi 404.
  - Build produksi Vite, `audit.mjs` (**0 FAIL, 0 WARN**), dan seluruh **98/98** unit test Node lulus.

### [2026-12-27] Perombakan Transisi Slide "Hydraulic Bay & Piston Gate" (`/awwwards`, Slogan → Footer)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, panduan `/awwwards`)
- **Masalah / Target:** Mengganti tiga transisi tirai gelombang *scallop* `paaspop.nl` (Slogan → Galeri → Tentang → Bedah Motor 3D) yang kurang selaras dengan tema bengkel motor, mengisi kekosongan transisi antar-bab layanan (`#anatomi` → `#cek-oli` → `#estimasi` → `#info-bengkel`), serta menghilangkan `filter: blur(10px)` berat pada transisi menuju Footer.
- **Hasil Teknis:**
  - `src/utils/garageTransitions.js`, `src/utils/useChapterTransitions.js`, & `src/styles/garage-transitions.css`: membangun mesin transisi mekanik murni GPU (`clip-path` + `transform` + `opacity`, tanpa baca layout berulang dan tanpa `blur()`) dengan bahasa gerak *"clamp, shear & lock"* serta aksen garis las merah-emas (`#dc2626 → #e5b869`).
  - `src/components/Hero.jsx`: mengganti tirai kubah keluar Slogan menjadi **6-Blade Staggered Steel Shutter Louvers** (4 bilah di tablet) yang terangkat berurutan kiri→kanan dengan bibir merah menyala menyingkap galeri foto.
  - `src/components/WorkshopGalleryWall.jsx`: mengganti keluar Galeri menjadi **14° Diagonal Mechanic Shear Wipe** yang menyapu miring tajam ke kiri-atas disertai garis bilah pemotong 1:1 dan *pullback parallax* grid foto.
  - `src/components/WorkshopStory.jsx`: mengganti keluar Tentang Bengkel menjadi **Dual Hydraulic Bay Doors** (`polygon(evenodd, ...)` berbasis persentase) yang membelah simetris dari tengah ke kiri-kanan dengan dua rel hidrolik vertikal membuka panggung 3D motor tepat di tengah layar.
  - `src/App.jsx` & `src/components/footer.css`: menambahkan **Hydraulic Lift Decking** (rel kaliber atas merah-emas, judul bab *masked reveal*, dan *recession veil* pada seksi yang ditinggalkan tanpa merusak `position: sticky`) untuk `#anatomi` → `#cek-oli` → `#estimasi` → `#info-bengkel`, serta mengganti `footer-defocus` blur menjadi **Garage Roll-Down Closing Gate** (`scale(0.955)` + rel penutup atas + *stamp rise* pada wordmark `Berkah Jaya Motor`).
  - `tests/garageTransitions.test.js`: menambahkan 5 unit test baru untuk kurva `easeHydraulic`, louver baja, bilah diagonal 14°, pintu bay `evenodd`, dan metrik dek bab.
- **Validasi & Koreksi Manusia:**
  - `vite build` lulus, `node --test tests/*.test.js` lulus **103/103**, `audit.mjs` lulus **0 FAIL, 0 WARN**.
  - Inspeksi visual 9 tangkapan layar Playwright Chrome (mid-transisi semua 5 sambungan slide desktop `1440×900`, mobile `390×844`, dan *reduced motion*): **0 error konsol/halaman**, **0 px overflow**, dan **`axeSerious: 0`**.


### [2026-12-28] Beranda interaktif, tur gulir, dan akses layanan
- **Tujuan** Memudahkan pengunjung mengenali bengkel, memilih servis, dan mencoba anatomi motor dari layar pertama.
- **Perubahan** Beranda memakai Anton dan Geist, latar arang, serta aksen oranye. Tiga titik pada motor membuka deskripsi dari katalog dan meneruskan pilihan ke mode 360°. Gerak pembuka mengikuti posisi gulir dua arah. Tautan layanan tetap dapat dipakai tanpa animasi. Navigasi menandai bagian aktif, tombol asisten berpindah ke header saat menggulir di HP, dan informasi lokasi tampil sebelum komitmen bengkel.
- **Aset** Foto di bagian Tentang bersumber dari dokumentasi asli bengkel (IMG_1774, IMG_1777, IMG_1782, dan IMG_1784). Data kontak, jadwal, dan harga tidak berubah.
- **Koreksi saat pengujian** Klik pembuka detail komponen sempat memicu penutupan oleh listener dokumen. Propagasi klik dihentikan pada tombol tersebut. Padding khusus layanan sempat menggeser panggung anatomi pada HP dan kini dibatasi pada .workshop-chapter.
- **Validasi otomatis** Build Vite dan 103 uji Node lulus. Playwright Chrome memeriksa tiga pintasan lewat keyboard, navigasi HP, estimasi, kalkulator oli, FAQ, mode pengurangan gerak, dan lebar halaman dari 320 sampai 1920 px termasuk 360×740, 390×844 dan 1440×900. Tidak ada luapan horizontal pada 10 ukuran uji. Axe WCAG A/AA pada tampilan estimasi HP tidak menemukan pelanggaran. Vite masih mengingatkan ukuran chunk studio 3D yang dimuat sesuai kebutuhan.

### [2026-12-28] Pemulihan beranda dan navigasi
- Sesuai masukan pengguna, hero pintu garasi, papan jam operasional, navbar, dan palet gelap merah-emas kembali ke versi sebelum desain ulang. Ilustrasi pembuka dan tiga pintasan pada gambar dilepas. Foto asli di bagian Tentang dan penataan layanan dipertahankan.
- Build Vite dan 103 uji Node lulus. Chrome memuat pintu garasi dan membuka menu tanpa luapan horizontal pada 360×740, 390×844, dan 1440×900.

### [2026-12-28] Adaptasi Grids S03 untuk Berkah Jaya Motor
- Gerak dan tema kisi diadaptasi dari studi referensi tata letak editorial interaktif. Durasi dan jarak gulir disesuaikan dengan tur bengkel.
- Hero pintu garasi, papan status, dan susunan navbar tetap dipakai. Pembuka huruf BJM modular, menu bernomor, kisi foto hitam putih, dan judul yang muncul per huruf memakai palet hitam, putih, dan abu-abu hangat. Warna status perawatan dan tingkat keramaian tetap dibedakan.
- Empat kolom berfungsi sebagai tautan ke anatomi, oli, estimasi, dan lokasi. Di desktop, posisi gulir mengatur bukaan kolom dan bentuk huruf. Kursor memperlihatkan jejak kertas berkisi di foto. Di HP, tautan disusun dua kolom dengan animasi foto yang mengikuti gulir jika didukung browser. Mode pengurangan gerak menampilkan konten langsung.
- Saat pengujian, latar estimasi lama mengurangi kontras teks, tombol kontak di menu kurang terlihat, dan tombol asisten menutup keterangan foto terakhir. Warna komponen disesuaikan dan ruang bawah ditambah pada kisi desktop.
- Validasi otomatis mencakup build Vite, 103/103 uji Node, pemeriksaan keyboard untuk pintasan dan ringkasan estimasi, serta Chrome pada 360×740 dengan gerak dikurangi, 390×844, 768×1024, 844×390, dan 1440×900. Tidak ditemukan luapan horizontal. Axe WCAG A/AA tidak menemukan pelanggaran pada halaman yang diuji di lebar 360, 390, dan 1440 px. Vite masih memberi peringatan ukuran modul studio 3D yang dimuat sesuai kebutuhan.

### [2026-12-28] Penyelarasan titik dan huruf pada slogan
- Pola titik mengikuti garis dasar masing-masing baris teks yang diukur saat tata letak berubah dan font selesai dimuat. Posisi teks akhir dan waktu transisi tetap sama.
- Perbandingan piksel di Chrome pada 1440×900, 1366×768, dan 768×1024 menunjukkan pergeseran vertikal terbaik dari 12, 9, dan 6 px menjadi 0 px di ketiga ukuran. Diperiksa juga cuplikan transisi kedua baris dan lebar halaman pada 360×740 serta 390×844. Build Vite dan 103 tes Node lulus.

### [2026-12-28] Benturan ban dan foto mengikuti gulir
- Mengikuti contoh visual pengguna, pembuka memakai huruf BJM hitam pada bidang putih. Inter Tight Regular dari Fontsource dipakai sebagai pendekatan untuk Obys Sans. Pintu, papan status, susunan navbar, dan slogan tetap ada.
- Galeri pertama menampilkan empat tautan foto tanpa teks visual. Label aksesibilitas dipertahankan. Ban jatuh dari atas, foto tengah terpental lebih dulu lalu foto luar ikut miring. Kunci, mur dan baut jatuh bertahap. Animasi mengikuti arah gulir dan dinonaktifkan ketika pengguna memilih pengurangan gerak.
- Build Vite dan 103 tes Node lulus. Chrome memeriksa gerak maju dan balik di 1440×900 dan 390×844, tampilan statis 360×740, serta lebar halaman pada tablet dan lanskap. Axe tidak melaporkan pelanggaran dalam pemeriksaan di tiga ukuran utama. Perbandingan pola titik dan huruf setelah perubahan font menunjukkan selisih maksimal satu piksel pada tiga ukuran uji.

### [2026-12-28] Nama bengkel ke navbar dan galeri yang bisa dimainkan
- Logo pembuka dilepas. Huruf awal nama bengkel bergerak dari posisi judul hero ke tengah navbar saat digulir, membentuk BJM tanpa bingkai. Dalam mode pengurangan gerak, perpindahan terjadi langsung.
- Ban masuk dari kiri mengikuti guliran dan mengangkat setiap foto saat melintas. Ban, kunci pas, mur, dan baut dapat ditangkap, diseret, dilempar berulang kali, atau dilontarkan dengan tombol keyboard. Matter.js dimuat mendekati galeri untuk gravitasi, tumbukan, dan pantulan. Gerakan berhenti saat benda diam. Adegan diatur ulang setelah ditinggalkan.
- Build Vite dan 103 tes Node lulus. Pengujian Chrome pada 1440×900, 390×844 dan 360×740 mencakup perubahan nama, arah ban, foto yang terpental, dan lemparan dengan pointer. Simulasi sentuhan 390×844 berhasil melempar ban dua kali dan baut sekali tanpa menggulir halaman. Mode pengurangan gerak menyembunyikan simulasi dan menyisakan empat foto yang bisa dipilih.

### [2026-12-28] Gerak balik galeri
- Saat pengunjung menggulir ke atas, ban kembali ke kiri dari posisi terakhirnya dan perkakas naik bertahap. Gerak balik juga berlaku setelah benda dilempar. Menggulir turun atau mengambil benda kembali mengaktifkan simulasi.
- Build Vite dan 103 tes Node lulus. Playwright Chrome memeriksa posisi ban dan perkakas setelah lemparan, pergantian arah gulir, serta kembalinya judul lengkap di beranda pada 1440×900, 390×844 dan 360×740.

### [2026-12-28] Foto terpental keluar saat menggulir ke atas
- Saat guliran berbalik, keempat foto terlontar bergantian melewati batas atas galeri. Tautan foto dinonaktifkan selama di luar layar dan aktif kembali saat pengunjung menggulir turun.
- Build dan 103 tes Node lulus. Chrome pada 1440×900, 390×844, dan 360×740 memverifikasi tepi bawah seluruh foto berada di atas layar setelah guliran bertahap maupun cepat, lalu kembali saat arah dibalik.

### [2026-12-28] Navbar transparan
- Latar navbar dan kapsul tombol dihapus pada halaman utama. Warna teks dan ikon mengikuti latar melalui mix-blend-mode difference. Menu layar penuh tetap memiliki latar.
- Build Vite berhasil. Chrome memverifikasi transparansi sebelum dan sesudah menggulir, lebar halaman, dan pembukaan menu di 1440×900, 390×844, dan 360×740.

### [2026-12-28] Indikator jarak dan kontrol pemakaian
- Angka 77% berasal dari 46 hari terhadap batas 60 hari. Dial sekarang memperlihatkan persentase jarak dan baris waktu menunjukkan persentase hari. Status dan tanggal mengikuti batas pertama yang tercapai. Pemakaian mingguan yang sangat kecil dihitung sesuai input.
- Slider jarak harian, frekuensi mingguan dan jarak per perjalanan disertai input angka langsung. Pilihan Matic/Manual dan Harian/Mingguan memakai indikator putih bergeser. Tarikan magnet dihapus di kalkulator dan diperhalus di bagian lain.
- Build Vite dan 105 uji Node lulus. Perhitungan harian dan mingguan dibandingkan pada 417 kombinasi model dan komponen. Chrome menguji 13 tab BeAT dan 14 tab Supra X serta mode harian dan mingguan pada 1440×900, 390×844 dan 360×740.

### [2026-12-28] Pemilihan komponen, estimasi dan lokasi
- Panduan UI UX Pro Max digunakan untuk ukuran kontrol sentuh dan keterbacaan. Pemilih komponen mengikuti animasi pemilih motor 3D dengan dialog dua kolom, ikon per sistem, filter dan penanda pilihan. Tombol sebelumnya dan berikutnya tetap tersedia.
- Estimasi menampilkan harga serta durasi per layanan, pilihan suku cadang saat detail dibuka dan ringkasan dengan tombol hapus. Bagian kunjungan menampilkan foto papan nama, status operasional, jadwal, keramaian, pembayaran dan pintasan Maps. Data bengkel dan alur pesan tidak diubah.
- Build Vite dan 105 uji Node lulus. Chrome menguji pemilihan komponen, Escape, pilihan paket, penghapusan dan FAQ pada 1440×900, 390×844, 360×740 tanpa luapan horizontal atau temuan Axe di halaman yang diuji. Filter Rem menampilkan dua pilihan pada uji desktop dan HP. Modul studio 3D tetap memicu peringatan ukuran Vite.

### [2026-12-28] Gerak komponen dan pintu garasi
- Kartu perawatan bergeser dengan lengkungan SVG mengikuti urutan pilihan atau arah panah. Isi berganti ketika kartu di luar layar. Dialog memotong luapan animasi horizontal dan tetap dapat digulir vertikal.
- Hero menempatkan nama lebih rendah, menghapus pintasan, subjudul dan tombol buka. Morph memakai progres transisi pintu dan kembali sesudah pintu tertutup.
- Build berhasil. Chrome pada 360×740, 390×844 dan 1440×900 menguji buka-tutup dengan scroll 70 px, arah pilihan dan panah, lebar dialog serta mode pengurangan gerakan.
- Penyempurnaan transisi komponen memakai kurva S dan dua tampilan berdampingan selama 880 ms. Arah bolak-balik dan pembersihan salinan diuji pada tiga ukuran layar. Uji klik cepat dan pengurangan gerak di 390×844 menghasilkan nomor pilihan yang sesuai.

### [2026-12-28] Kelancaran transisi dan kursor bengkel
- Filter perpindahan piksel diganti transformasi kartu dan tepi lengkung statis yang bergerak bersama selama 900 ms. Studio 3D tidak lagi dimuat ketika kanvas hanya menyentuh batas atas layar saat masuk langsung ke kalkulator.
- Ikon kunci inggris dari versi awal menjadi kursor CSS desktop dengan warna terbalik pada kontrol interaktif. Hover tombol komponen dan opsi servis mengikuti warna monokrom.
- Chrome menguji arah gerak, waktu antar-frame, perubahan warna serta pemuatan dua aset kursor. Kunjungan langsung ke kalkulator tidak meminta modul studio hingga bagian anatomi dibuka. Build berhasil dan 105 tes lulus.

### [2026-12-29] Revisi Masukan Bu Firda (Tanpa OilPour) + Animasi Morph Seleksi ala Ardanprem & Perbaikan Animasi Anatomi
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Menerapkan seluruh revisi tampilan dari masukan Bu Firda di atas pembaruan terbaru `main` (tanpa memasukkan `OilPour` dan tetap mempertahankan `LanyardBadge`, `FilterGrid`, Voice AI, dan pembaruan terbaru), memperbaiki animasi perpindahan seleksi UI agar bermorfosis elastis seperti referensi `ardanprem.space` sambil menjaga animasi buka/tutup asli menu `Navigasi`, serta merapikan animasi di `#anatomi` dan bab layanan lainnya.
- **Hasil Teknis:**
  - **Masukan Bu Firda (`public/berkah.svg`, `index.html`, `src/components/Navbar.jsx`, `src/components/navbar.css`, `src/components/Hero.jsx`, `src/components/tour.css`, `src/data/workshop.js`, `src/utils/liveStatus.js`, `src/components/WorkshopInfoSection.jsx`, `src/styles/workshop-services.css`, `src/components/Footer.jsx`, `src/components/footer.css`, `src/styles/grid-edition.css`, `vercel.json`):**
    - Menambahkan emblem SVG mur bersayap berhuruf **B** (`public/berkah.svg`, `80×52`) untuk favicon, kiri atas Navbar bersama nama bengkel, dan Footer; header menggelap halus saat digulir (`data-scrolled`).
    - Menambahkan pembuka keluhan pengendara + CTA `Cek perkiraan biaya servis ↓` pada Hero dengan gulir halus berkurva (`src/utils/morphNavigate.js`).
    - Menyematkan peta Google Maps (`mapEmbedUrl` + `frame-src https://www.google.com` di CSP `vercel.json`) dan jadwal lengkap Senin–Minggu (`getWeeklyHours`) yang menandai hari ini sesuai WIB.
    - Merapikan Footer berisi tautan layanan, alamat, jam buka, WhatsApp, dan hak cipta bersih (menghapus wordmark raksasa `BJM` dan identitas kelas).
  - **Animasi Seleksi Spring-Overshoot & Perbaikan `#anatomi` (`Navbar.jsx`, `FilterGrid.jsx`, `OilCalculatorSection.jsx`, `ServiceEstimator.jsx`, `MotorcycleAnatomy.jsx`, `anatomy.css`, `studio.js`, `useChapterTransitions.js`):**
    - Mempertahankan animasi asli buka/tutup menu `Navigasi` (`data-menu-zoom`) sambil menambahkan sorotan teks baris bermorfosis elastis (`layoutId="bjm-menu-highlight"`, spring overshoot `stiffness: 380, damping: 24, mass: 0.68`).
    - Menerapkan pil seleksi bermorfosis spring elastis pada `Matic/Manual` & `Harian/Mingguan` di `#cek-oli`, kategori `FilterGrid` + `Matic/Manual` + opsi paket di `#estimasi`, serta `Matic/Manual` di `ModelPicker` `#anatomi`, disertai `AnimatePresence` untuk popover, dropdown, modal, kartu zona ↔ detail, pergantian komponen `< / >`, dan gulir halus `alignStage()` tanpa lompatan mendadak.
    - Memperbaiki referensi DOM `#cek-oli`/`#estimasi`/`#info-bengkel` pasca-hidrasi `Suspense` di `useChapterTransitions.js` agar judul bab selalu tampil penuh saat lompat navigasi, serta menghentikan render WebGL 3D saat `#anatomi` tertutup cerita (`studio.js`).
- **Validasi & Koreksi Manusia:**
  - `npm run build` lulus, `node --test tests/*.test.js` lulus **112/112** (termasuk uji baru `getWeeklyHours`).
  - Uji Chrome Playwright (`1440×900`, `1366×768`, `390×844`, `360×740`): **0 error konsol/halaman**, **0 px overflow**, peta & jadwal 7 hari tampil rapi, menu `Navigasi`, Hero CTA, `ModelPicker`, `FilterGrid`, dan `OilCalculator` bekerja mulus.

### [2026-12-29] Polish Morph `#anatomi`, Garis Penghubung Kartu Presisi, & Transisi Swap Motor 3D
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Memperbaiki flash scrollbar vertikal sepersekian detik di `ModelPicker`, mengubah UI kartu penjelasan & kontrol `#anatomi` menjadi rounded (tanpa sudut kotak), membuat kartu penjelasan bermorfosis kontinu langsung dari koordinat tombol bulat `+` yang diklik dengan durasi halus, menempelkan ujung kiri garis putus-putus (`orb-leader`) tepat ke tepi kanan kartu beserta titik target komponen 3D, membuat `ModelPicker` buka-tutup bermorfosis mulus dari tombol bulat kiri (termasuk saat klik pilih motor), dan menghilangkan patah saat mengganti model motor 3D.
- **Hasil Teknis:**
  - `src/modules/anatomy/anatomy.css` & `src/modules/anatomy/MotorcycleAnatomy.jsx`:
    - Menghilangkan flash scrollbar di `ModelPicker` (`overflow: visible; max-height: none; scrollbar-width: none`) dan menerapkan morph kontinu dari tombol bulat `.orb-switch` (dengan `data-menu`, highlight konfirmasi singkat saat pilih motor, serta `onDismissRef` agar timer tutup tidak ter-reset oleh re-render).
    - Membuat kartu penjelasan zona, detail, tombol tutup/navigasi, chip komponen, CTA, toolbar 3D, dan modal panduan perawatan tampil rounded (`28px` / `26px` / `999px` pill) dengan morph kontinu satu tarikan napas (`orb-pin-morph-in` `0.74s` & `orb-pin-morph-out` `0.56s`) langsung dari koordinat tombol `+` yang diklik (`--dx`, `--dy`), tanpa memicu ulang animasi terbang saat menekan tombol Kembali dari detail ke zona.
  - `src/modules/anatomy/studio.js`:
    - Menyinkronkan titik awal garis `.orb-line` (`x1, y1`) dan `.orb-card-anchor` tepat ke tepi kanan kartu (`notes.offsetLeft + notes.offsetWidth`) serta titik `.orb-anchor-ring`/`.orb-anchor-dot` ke proyeksi 3D komponen aktif (`px, py`) di setiap ukuran layar.
    - Memperbaiki swap motor 3D dengan fase 1 frame GPU pre-warm off-screen (`phase: 'prime'`) agar pembangunan mesh & kompilasi shader tidak memotong durasi animasi, lalu meluncurkan motor lama keluar penuh ke kiri dan motor baru masuk mulus dari kanan layar bersama bayangan kontaknya (`SWAP_OUT_MS = 260`, `SWAP_IN_MS = 680`).
- **Validasi & Koreksi Manusia:**
  - `npm.cmd run build` lulus, `node --test tests/*.test.js` lulus **112/112**.
  - Uji Chrome CDP (`1440×900`, `1920×1080`, `390×844`): **0 px** celah garis penghubung ke kartu di desktop standar & lebar, **0 px** overflow/scrollbar flash pada `ModelPicker`, morph tutup pas pilih motor bersih di desktop & mobile, dan **0 error** konsol/halaman.

### [2026-12-29] Redesign `#estimasi` & Penyelarasan Skala Tipografi Lintas Seksi
- **Masalah / Target:** Judul `h2` di seksi utama (`#cek-oli`, `#estimasi`, `#info-bengkel`) terlalu besar (`clamp(38px, 6vw, 106px)`), kartu gelap `Nota estimasi` terasa kopong karena lebar `lg:col-span-5` + tinggi paksa `502px`, ada ruang kosong putih di atas kartu Nota, scrollbar sempit terjepit di `Semua (12)`, box kosong raksasa di `Servis Besar (2)`, radius sudut campur-aduk, tombol `Detail & opsi` terlalu berat di tiap kartu, judul kartu tidak bisa diklik, dan referensi `selectedModel` tidak terdefinisi pada modal `Overheat & Radiator`.
- **Hasil Teknis:**
  - `src/index.css`, `src/styles/grid-edition.css`, `src/components/workshop-story.css`, `src/components/footer.css`, `src/modules/anatomy/anatomy.css`, dan `src/styles/workshop-services.css`: menurunkan skala `h2.font-display` dan `.chapter-title h2` ke `clamp(28px, 3.1vw, 44px)` (`font-weight: 500`), subjudul `h2 + p` ke `clamp(14px, 1.02vw, 16px)`, serta merapikan proporsi `.story-copy`, `.footer-panel`, `.footer-intro p`, `.drop-surface h2`, dan `.visit-layout h3`.
  - `src/components/ui/FilterGrid.jsx`: mengekspor `FilterGridChips` agar tab kategori dapat duduk di toolbar penuh bersama pill motor, mengganti bentuk tab menjadi `rounded-[8px]` selaras Grid Edition, serta menambah prop `hideChips`, `gridId`, dan `autoHeight` (menghapus tinggi paksa dan scrollbar internal bersarang).
  - `src/modules/estimator/ServiceEstimator.jsx` & `src/styles/workshop-services.css`: menyatukan toolbar 1 baris (tab kategori kiri + pill motor kanan), menghapus teks jargon *"Kotak centang masuk nota · Detail & opsi baca-saja"*, mengubah split menjadi `lg:col-span-8` + `lg:col-span-4` (`lg:items-start`) dengan kartu Nota sticky matte obsidian tanpa efek glow kursor, merangkum motor & durasi menjadi 1 strip 2 kolom kompak, meratakan harga item di kanan sejajar tombol hapus, mengganti total kosong `'—'` menjadi `'Belum ada layanan'`, menjadikan seluruh baris atas kartu (judul + checkbox) dapat diklik, mengubah `Detail & opsi` menjadi link ghost bersih, menyamakan radius sudut (`8px`/`10px`/`12px`), menghapus ~300 baris CSS lama tak terpakai, mengganti panah teks `→` dengan `ChevronRight`, dan memperbaiki bug `selectedModel` pada layanan `Overheat & Radiator`.
- **Validasi & Koreksi Manusia:**
  - Digabungkan bersih dengan pembaruan `origin/main` (`3f1f4de`), mempertahankan seluruh animasi spring morph `motion/react` dan embed Google Maps + jadwal 7 hari.


### [2026-12-29] Audit Hak Cipta & Kepatuhan E-Guidebook VIBEIT 2026
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Memastikan seluruh kode, aset media, font, dependensi, dan dokumentasi publik memenuhi ketentuan hak cipta serta transparansi aset pada E-Guidebook VIBEIT 2026 sebelum publikasi repositori.
- **Hasil Teknis:**
  - Menghapus kode mati `paaspopTransition.js` beserta unit test dan komentar sisa terkait.
  - Mengganti foto trail dan lanyard dengan foto asli Berkah Jaya Motor dari `foto-bengkel-tambahan/` tanpa menyertakan foto toko tetangga.
  - Mengecualikan folder referensi, aset mentah, dan file usang ke `.gitignore` agar repositori publik tetap bersih.
  - Menambahkan [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md) yang merangkum lisensi MIT (kode adaptasi UI & utilitas), `OFL-1.1` (font aktif maupun cadangan), paket NPM, asal-usul foto asli bengkel serta mesh 3D prosedural/SVG, dan sumber data referensi teknis.
  - Memperbarui [README.md](../README.md) agar selaras dengan kondisi situs Berkah Jaya Motor Purwokerto saat ini (Arcawinangun, Purwokerto Timur; hero pintu garasi & live status WIB; galeri interaktif; Tentang + `LanyardBadge`; Anatomi Motor 3D 12 model; kalkulator oli & perawatan berkala + `.ics`; estimasi servis + nota + Brief WA; peta Google Maps embed, jadwal 7 hari, pola keramaian, FAQ; Asisten Tanya Motor) serta menambah tautan ke `THIRD_PARTY_NOTICES.md`.
- **Validasi & Koreksi Manusia:**
  - Memeriksa kembali bahwa informasi identitas bengkel, kontak, dan catatan `studio.hdr` tetap jujur dan sesuai fakta di repositori.

### [2026-12-29] Penyesuaian Proporsi `#info-bengkel` (`Lokasi & jam buka`) agar Fit di Layar Laptop
- **Masalah / Target:** Blok `Lokasi & jam buka` terlalu tinggi di layar laptop (~`1366×700`) sehingga iframe peta, kartu alamat gelap, daftar 7 hari jam operasional, pola keramaian, dan catatan pembayaran tidak muat dalam satu viewport serta bagian bawahnya terpotong.
- **Hasil Teknis:**
  - `src/components/WorkshopInfoSection.jsx`: merapikan ukuran ikon `lucide-react` dan membungkus bagian `Pembayaran di bengkel` ke dalam blok `.visit-payment` yang ringkas, serta menyesuaikan jarak sebelum `Cara kerja kami` dan `Pertanyaan umum` (`mt-10 lg:mt-12`).
  - `src/styles/workshop-services.css`: merampingkan padding atas `#info-bengkel`, menyelaraskan radius kartu (`12px` / `8px` / `6px` Grid Edition), menurunkan tinggi iframe peta ke `clamp(210px, 21vw, 265px)`, mengubah jadwal 7 hari menjadi grid 2 kolom di desktop (otomatis 1 kolom di `<= 560px`), memadatkan baris `.crowd-list` dan kartu `.visit-live`, serta memastikan kartu kanan dan kiri seimbang.
- **Validasi & Koreksi Manusia:**
  - Menjalankan `node --test tests/*.test.js`, `npm run build`, dan inspeksi visual browser pada `1366×700`, `1440×900`, `390×844`, dan `360×740`.

### [2026-12-29] Desain & Integrasi Brand Logo `Wrench Hex` (Grid Edition Monochrome)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Mengganti sistem tanda merek yang sebelumnya terpisah-pisah (`wheel.svg`, teks `<text>BJM</text>`, `berkah.svg`, dan sproket generik lanyard) dengan satu logo vektor orisinal yang kuat nuansa bengkelnya, selaras dengan tema aktif *Grid Edition* (`#090909` / `#dedfd9` / `#ffffff`, tanpa aksen merah).
- **Strategi AI / Iterasi Desain:**
  - Menyusun *Master Brand Sheet* interaktif (`design/brand-sheet.html`) berisi 6 opsi vektor pure `<path>` (3 simbol bengkel non-tipografi: `Wrench Hex`, `Piston Crown`, `Disc Caliper`; plus 3 ligatur `BJM` menyatu: `Cradle Ligature`, `Monolith Block`, `Tubular Ribbon`) dengan uji kontras 4 permukaan *Grid Edition*, tab favicon `16px`, avatar chatbot, navbar dark/light, dan nota berstempel 3 warna tinta.
  - Memilih **`Wrench Hex`** (kunci pas `45°` mengunci mur heksagonal mengambang + lubang hex di gagang) untuk integrasi penuh monokrom `currentColor`.
- **Hasil Teknis:**
  - `src/components/BrandMark.jsx`: mengganti `<text>BJM</text>` dengan komponen SVG `Wrench Hex` murni (`viewBox="0 0 64 64"`) dan mengekspor konstanta path tunggal (`WRENCH_HEX_TRANSFORM`, `WRENCH_HEX_BODY_PATH`, `WRENCH_HEX_NUT_PATH`).
  - `public/berkah.svg` & `public/404.html`: mengganti ikon dengan `Wrench Hex` adaptif light/dark (`prefers-color-scheme`) dan menyelaraskan favicon `404.html` dari `wheel.svg` ke `berkah.svg`.
  - `src/components/navbar.css` & `src/components/tour.css`: menyesuaikan rasio `.workshop-emblem` (`1.55em`, `1 / 1`) untuk `Navbar` + `Footer` dan proporsi `.monitor-mark` (`min(22cqw, 40cqh)`).
  - `src/components/AssistantShell.jsx` & `src/styles/assistant.css`: menampilkan `BrandMark` `20×20px` di dalam `.bjm-ai-mark` (`34×34px`) tanpa mengubah kontrak props `{ workshop, activeContext, onApplySuggestion }`.
  - `src/components/WorkshopStory.jsx`, `src/components/workshop-story.css`, & `src/components/ui/LanyardBadge.jsx`: menampilkan `Wrench Hex` di sisi belakang kartu ID (`bjm-badge-mono`) dan pada pola sablon tali lanyard melalui `Path2D`.
  - `src/components/ModularMark.jsx`: mengganti sumber `<text>BJM</text>` dengan path `Wrench Hex` tunggal (`120×120`).
  - `public/og.png`: merender ulang kartu *Open Graph* `1200×630` selaras dengan estetika *Grid Edition* dan logo `Wrench Hex`.
- **Validasi & Koreksi Manusia:**
  - Akan diverifikasi lewat `node --test tests/*.test.js`, `npm run build`, serta uji visual browser desktop (`1440×900`) dan mobile (`390×844`, `360×740`).

### [2026-12-29] Galeri setelah slogan
- Mengadaptasi referensi tata letak kartu foto miring dengan delapan cetakan statis yang menggantikan animasi roda dan komponen jatuh. Efek kertas kotak-kotak mengikuti kursor pada foto miring.
- Uji Chrome 360×740, 390×844, 820×900 dan 1440×900 tanpa overflow horizontal. Build terpisah berhasil dan 117 tes lulus.

### [2026-12-29] Penyelarasan animasi antarmuka
- Sorotan navigasi mengikuti ukuran baris. Perpindahan bagian menunggu pengganti sementara React Suspense dan dapat dihentikan dengan input pengguna.
- Kartu anatomi bergerak dari titik yang dipilih ke posisi kartu hasil pengukuran layar. Waktu pergantian model 3D, panel motor, filter estimasi dan kalkulator diselaraskan. Pergantian komponen memakai pergeseran pendek tanpa memiringkan teks.
- Chrome 360×740 (gerakan dikurangi), 390×844 dan 1440×900. Tujuan estimasi dan oli berada tepat di bawah header, selisih di bawah 1 px. Uji kartu, pilihan model, filter dan pergantian komponen berulang. Build berhasil dan 117 tes lulus.

### [2026-12-29] Animasi pembukaan footer
- Saat digulir, sisi kanan bagian FAQ terangkat bertahap hingga 5 derajat dan membuka footer lama. Warna, isi dan tata letak footer dipertahankan.
- Chrome 360×740, 390×844, 1440×900 dan 1920×960. Build berhasil dan 117 tes lulus.
- Revisi lanjutan atas permintaan pengguna mengembalikan animasi footer sebelumnya dan menghapus efek miring pada FAQ.

### [2026-12-29] Foto galeri bisa digeser
- Foto mengikuti mouse, sentuhan, atau tombol panah. Foto aktif naik ke depan dan meluncur saat dilepas, dengan batas area galeri dan opsi Rapikan foto. Efek hover kertas tetap aktif.
- Chrome 360×740, 390×844, 820×900 dan 1440×900. Uji geser, susun ulang, gulir dari keterangan foto dan hover. Build berhasil, 117 tes lulus.

### [2026-12-29] Navbar membulat dan animasi menu
- Bingkai menu membuka dari tombol navigasi selama 620 ms dan menutup ke tombol selama 460 ms. Logo dan nama tetap di posisi yang sama. Teks tombol berganti langsung dan ikon garis berubah menjadi silang.
- Chrome 1440×900 dan 390×844 memperlihatkan perubahan bingkai di tengah transisi. Mode pengurangan gerak 360×740 membuka dan menutup langsung.

### [2026-12-29] Sinkronisasi dengan main e9f12e2
- Menggabungkan desain estimasi dan filter terbaru dengan transisi lokal. Empat foto galeri memakai aset pengganti dari tur/bjm-trail.
- Chrome 360×740, 390×844 dan 1440×900 memuat delapan foto, mendukung geser, dan berhasil membuka estimasi melalui navbar serta berpindah kategori. Build berhasil, 112 tes lulus.

### [2026-12-29] Pisahkan logo dan tombol navigasi
- Logo dan nama di kiri, kontrol menu di kanan, masing-masing dengan bingkai sendiri. Chrome 360×740, 390×844 dan 1440×900 menunjukkan posisi kedua kontrol tetap saat menu dibuka, ditutup, dan berpindah ke info bengkel.

### [2026-12-29] Transisi ke anatomi
- Menghapus efek belah tengah. Bagian Tentang bengkel bergulir ke atas dan memperlihatkan motor dari bawah. Uji Chrome 1440×900, 390×844 dan 360×740 tanpa celah di pertemuan bagian. Kartu motor dapat dibuka, build berhasil dan 112 tes lulus.

### [2026-12-29] Hero meja kerja 3D
- Mengadaptasi pola fokus objek dan transisi gulir Oryzo untuk cakram rem, kunci pas, mur dan soket yang dimodelkan di Three.js. Cahaya, pantulan dan bayangan berubah saat benda diputar atau digeser. Gulir melewati lubang cakram menuju tur bengkel.
- Tekstur meja dan ilustrasi cadangan dibuat dengan ImageGen. Mode reduced motion dan perangkat tanpa WebGL mendapat komposisi statis. Status operasional dan tautan estimasi tetap tersedia.
- Chrome Playwright 1440×900, 390×844 dan 360×740 tanpa overflow horizontal. Uji drag desktop, gulir dua arah, mode reduced motion dan tautan estimasi. Build berhasil dengan peringatan ukuran chunk. Seluruh 112 tes lulus. Performa di HP fisik belum diukur.

### [2026-12-29] Transisi langsung ke slogan
- Menghapus video masuk.mp4, adegan monitor, teks perantara dan petunjuk putar di bawah hero. Cakram tetap interaktif dan langsung menampilkan animasi slogan saat digulir.
- Uji Chrome 1440×900, 390×844 dan 360×740 mencakup hero, slogan dan galeri. Build berhasil.

### [2026-12-30] Meja ukur, transisi dan sisa pakai
- Menyesuaikan palet dengan sampel pengguna. Permukaan baca memakai krem terang dan indikator kondisi mempertahankan warna semantik. Meja kayu (tekstur ImageGen) diberi alas ukur, guratan logam dan obeng 3D beralur yang bisa diseret.
- Memperhalus peralihan dari gambar teknik ke cakram, menyelaraskan pusat putar, mengarahkan judul ke lambang navigasi dan menutup menu ke tengah. Mengganti garis atas bab layanan dengan gelombang.
- Menyamakan angka, jarum, busur, dan indikator komponen dengan sisa interval menurut batas waktu atau jarak yang tercapai lebih dulu.
- Chrome 1440×900, 390×844, 360×740 tanpa luapan mendatar. Uji input 15 → 40 → 80 → 15 km/hari menghasilkan sisa 25 → 10 → 0 → 25 persen pada contoh BeAT dengan 45 hari sejak ganti oli. Uji kampas rem menunjukkan 37% pada kedua indikator. Navigasi HP diuji dengan emulasi sentuh. Build berhasil dengan peringatan ukuran chunk dan 125 tes lulus.

### [2026-12-30] Bingkai logo, navigasi dan konsistensi loading
- Menghasilkan satu ilustrasi cakram sejak HTML pertama dari geometri bersama. React menunggu putaran selesai dan sinyal siap hero, dengan batas waktu cadangan. Mengubah kedalaman dudukan cakram untuk menghilangkan bintik pada sambungan baja dan tembaga.
- Menggerakkan tiga kata judul ke satu baris sebelum masuk ke bingkai yang meluncur dari kiri. Di HP judul sudah satu baris sejak awal. Saat menu dibuka, tampilan aktif mengecil ke tengah dan menu masuk dari tepi. Tujuan yang dipilih membesar dari tengah. Mode gerakan minimal dan browser tanpa View Transition berpindah langsung.
- Menyatukan palet dari hero hingga footer, termasuk galeri, navigasi, kalkulator, estimasi dan asisten. Warna indikator kondisi dipertahankan.
- Uji Chrome pada 1440×900, 390×844 dan 360×740. Dua pemuatan pada server pengembangan dan dua pada hasil build masing-masing memakai satu elemen rotor dengan posisi dan ukuran tetap sampai hero siap. Verifikasi animasi buka dan tutup, kembali ke beranda, Escape serta mode gerakan minimal. Build berhasil dengan peringatan ukuran chunk di atas 500 kB. Semua 126 tes lulus.

### [2026-12-30] Penyatuan cakram dan pembacaan indikator servis
- Menyelaraskan rotasi cakram WebGL dengan ilustrasi yang sedang berputar. Logam mulai terlihat sebelum putaran berakhir. Lapisan di sekitar cakram tetap menutup peralatan sampai garis ilustrasi selesai memudar. Tekstur kayu dimuat lebih awal pada mode animasi.
- Menghilangkan jeda terpisah pada jarum, angka jarak, dan pengukur komponen. Busur, jarum dan persentase memakai sisa interval terkecil dari batas waktu dan jarak. Ringkasan memisahkan sisa kedua batas dari estimasi jarak hingga servis. Perhitungan mingguan mempertahankan pecahan jarak sebelum pembulatan.
- Chrome 1440×900, 390×844 dan 360×740 tanpa luapan horizontal, termasuk simulasi penundaan tekstur 2,7 detik. Sudut jarum diverifikasi langsung setelah perubahan input. Contoh BeAT 45 hari, 15 km/hari menghasilkan sisa jarak 66%, sisa waktu 25% dan estimasi 225 km sampai jadwal. Pada 40 km/hari batas jarak menentukan sisa 10% atau 200 km. Semua 129 tes lulus. Build berhasil dengan peringatan ukuran chunk.

### [2026-12-30] Loading pada tautan bagian
- Memperbaiki loading yang terlewat saat memuat ulang tautan bagian. Setelah putaran selesai, navigasi mengarahkan pengguna ke bagian tujuan tanpa menunggu renderer hero di luar layar. Preferensi pengurangan gerakan tetap dihormati.
- Uji refresh Chrome pada beranda 1440×900, #cek-oli 390×844 dan #estimasi 360×740. Loader muncul lalu hilang dan posisi tujuan sesuai, tanpa luapan mendatar.

### [2026-12-30] Refresh kembali ke hero
- Saat refresh, hapus fragmen bagian dan nonaktifkan pemulihan posisi gulir sebelum hero dimuat. Tautan yang baru dibuka tetap menuju bagian tujuan.
- Uji Chrome dari perawatan (390×844), estimasi (360×740) dan lokasi (1440×900). Ketiganya menampilkan loading, menyatukan cakram dengan hero 3D dan berhenti di posisi gulir nol. Parameter URL tetap ada. Build berhasil.

### [2026-12-30] Loading di Vercel
- Uji Chrome sentuh pada situs produksi menunjukkan skrip pembuka inline diblokir oleh CSP. Memindahkannya ke /hero-boot.js di origin situs agar loading dan reset posisi berjalan tanpa mengubah CSP. Build berhasil.

### [2026-12-30] Identitas Logo Seri Poros Terkunci (Brand Sheet & Implementasi Penuh)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, sinkron dengan `e92381a`)
- **Masalah / Target:** Mengembangkan referensi logo **Seri Poros Terkunci** (Konsep 01 `CNC Flush Fit` & Konsep 02 `Chrome Groove Pro`) menjadi Brand Sheet responsif 4 tingkat yang selaras dengan palet **Pine & Copper** (`e92381a`), lalu menerapkannya di seluruh permukaan website.
- **Hasil Teknis:**
  - `design/brand-sheet.html`: Brand Sheet lengkap memuat perbandingan #01/#02, blueprint konsentris `64×64` (celah seragam `3.0u`), hierarki responsif 4 tingkat (favicon, badge AI/lanyard, lockup navbar/footer, stempel 1-warna), palet terkalibrasi (`#f06d2e`, `#c44d18`, `#0f2323`, `#db9f75`, `#faf5ea`, `#eae4d5`), dan tombol unduh `.svg`.
  - `src/components/BrandMark.jsx`: path SVG kanonik (`POROS_GEAR_PATH`, `POROS_WRENCH_FLUSH_PATH`, `POROS_WRENCH_PRO_PATH`, `POROS_NUT_FLUSH_PATH`, `POROS_NUT_PRO_PATH`) dengan mode dua warna (`--brand-mark-accent` + `currentColor`) serta mode `mono`.
  - `src/components/Navbar.jsx`, `src/components/navbar.css`, & `src/components/Footer.jsx`: mengganti `<span className="workshop-emblem" />` berbasis CSS `mask` (sebelumnya hanya 1 warna) menjadi inline `<BrandMark variant="pro" className="workshop-emblem" />` tanpa mengubah `.bjm-brand-word` maupun `transform: translateX(var(--frame-x, 0px))`.
  - `public/berkah.svg`: favicon adaptif 2 warna (`CNC Flush Fit`) untuk tab terang (`#c44d18` + `#0f2323`) dan gelap (`#f06d2e` + `#faf5ea`).
  - `src/components/AssistantShell.jsx` & `src/styles/assistant.css`: ikon asisten 34px memakai `variant="flush"` dua warna (kontrak props tidak diubah).
  - `src/components/WorkshopStory.jsx`, `src/components/workshop-story.css`, `src/components/ui/LanyardBadge.jsx`, & `src/components/ModularMark.jsx`: memperbarui kartu belakang lanyard (`variant="pro"`), stempel tali tenun `Path2D` (`flush` 1-warna), dan modul animasi lensa.
  - `public/404.html` & `public/og.png`: diselaraskan ke tema Pine `#0f2323` + Oranye `#f06d2e` / `#db9f75` dengan logo `Chrome Groove Pro`.
- **Validasi & Koreksi Manusia:**
  - `git pull --ff-only origin main` menyinkronkan 32 file dari `e92381a` terlebih dahulu sehingga palet logo dikalibrasi ulang ke `--pine` `#0f2323` dan `--paper` `#faf5ea` (footer kini gelap, bukan krem).
  - Menjalankan `node --test tests/*.test.js`, `npm run build`, serta verifikasi screenshot Chrome untuk Brand Sheet, `og.png`, `404.html`, dan hasil build produksi.
- **Follow-up Koreksi Arsitektur Logo Kontekstual (Footer Signature Lockup & Stempel Bulat Nota):**
  - `src/components/BrandMark.jsx`: menambah komponen `BrandStamp` (stempel karet bulat resmi `120×120` dengan `<textPath>` melingkar `BERKAH JAYA MOTOR` & `EST. 2020 · PURWOKERTO` + emblem `Flush` 1-warna di tengah, ID `<defs>` unik via `useId()`).
  - `src/components/Footer.jsx`, `src/components/footer.css`, & `src/components/navbar.css`: mengganti lockup polos footer menjadi **Full Signature Lockup** (plinth gelap `54×54px` dengan `BrandMark variant="pro"` `36px` + wordmark `Chakra Petch` + subline `EST. 2020 · PURWOKERTO`), dan melepas `.footer-brand` dari selector bersama `.bjm-home`.
  - `src/modules/estimator/ServiceEstimator.jsx` & `src/styles/workshop-services.css`: menambah mark cetak monokrom `BrandMark variant="flush" mono` pada Kop Nota Estimasi dan mengganti kotak stempel teks dengan **`BrandStamp` bulat resmi** berwarna tinta `#9a3e14` (`padding-right: 90px` saat terstempel agar bebas tabrakan dengan nominal total).
  - `design/brand-sheet.html`: diperbarui 1-ke-1 menampilkan Signature Lockup Footer, Stempel Bulat 3 tinta + pratinjau Nota, serta tombol unduh `bjm-stempel-bulat.svg`.

### [2026-12-30] Audit & Hardening Keamanan, UI/UX, Aksesibilitas & Anatomi 3D (`fix/ui-ux-security-audit`)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, worktree terisolasi di atas `origin/main` `e2e39b1` — 3 spesialis paralel ringan)
- **Masalah / Target:** Mengaudit dan memperbaiki celah keamanan (termasuk `Permissions-Policy: microphone=()` yang memblokir Voice AI di produksi), bug UI/UX, aksesibilitas (kontras WCAG AA, `44px` target sentuh, `16px` input mobile, focus trap & `Escape` bertingkat), serta kebocoran/recovery WebGL pada kode terbaru `e2e39b1` tanpa mengganggu working tree lokal `main`.
- **Hasil Teknis:**
  - **Keamanan & Stabilitas (`vercel.json`, `api/chat.js`, `api/transcribe.js`, `src/utils/icsGenerator.js`, `src/utils/waBrief.js`, `src/utils/liquidGlass.js`, `src/components/benchScene.js`, `src/components/Workbench.jsx`, `src/components/HeroLoader.jsx`, `src/components/WorkshopGalleryWall.jsx`, `src/utils/scrollLock.js`, `tests/security.test.js`):** mengubah `Permissions-Policy` menjadi `microphone=(self)`, menutup bypass rate-limit IP kosong + eviksi FIFO `MAX_RATE_ENTRIES`, menambah `nosniff`/`Allow: POST`/validasi `Content-Type` eksak & comma-split `x-forwarded-host`, sanitasi karakter kontrol/bidi/zero-width & batas payload raw base64, pembatalan sleep `429` & response body, pelipatan baris RFC 5545 UTF-8 75-oktet + `crypto.randomUUID()` `.ics`, sanitasi & batas panjang pesan/nomor WA, menghapus dead code `innerHTML` di `liquidGlass.js`, menambah `webglcontextlost`/`restored` + pelepasan listener di `benchScene.js`, guard boot `HeroLoader.jsx`, `pointercancel` di `WorkshopGalleryWall.jsx`, ref-counting `scrollLock.js`, dan unit test keamanan baru.
  - **UI/UX & A11y (`OilCalculatorSection.jsx`, `AssistantShell.jsx`, `ObsidianDatePicker.jsx`, `BriefBar.jsx`, `ServiceEstimator.jsx`, `LanyardBadge.jsx`, `Navbar.jsx`, `morphNavigate.js`, `WorkshopStory.jsx`, `index.css`, `assistant.css`, `workshop-services.css`, `footer.css`):** guard `isHydratedRef` & validasi ketat `localStorage` (`SEC-06`), `??` agar tanggal kosong tidak kembali ke default, `role="alert"` + pesan error tanggal masa depan, guard race `getUserMedia` + `rec.abort()` + sanitasi transkrip suara & batas 600 karakter (`SEC-07`), `Escape` global + focus trap dialog (`AssistantShell`, `ObsidianDatePicker`, `ServiceEstimator`, `ModelPicker`/overlay `#anatomi`), `inert` pada drawer tertutup, `lostpointercapture` di `LanyardBadge`, guard `showModal()`/`close()` + offset `.workshop-chapter`, sumber jam tunggal dari `workshop.hoursSummary`, input mobile `16px`, target sentuh `>= 44px`, kontras WCAG AA, placeholder singkat mobile di `AssistantShell`, dan penghapusan `!important` non-reduced-motion di CSS layanan.
  - **Anatomi 3D (`App.jsx`, `MotorcycleAnatomy.jsx`, `studio.js`, `anatomy.css`, `liquid-glass.css`, `anatomyCollection.js`):** sinkronisasi `vehicleType`/`modelId` (`beat` default & dua arah), deduplikasi nama motor di Brief WA, `stopPropagation()` backdrop overlay katalog, pin 2D fallback di dalam `.orb-image` + sembunyi `.orb-leader`, poster eager & pill loading 3D, disposisi material asli `origMaterials` + `webglcontextlost`/`restored` + guard `label` di `studio.js`, sticky header & chip grid katalog, `Escape` bertingkat, `>= 44px` target sentuh, dan `0` `!important` di `anatomy.css` / `liquid-glass.css`.
- **Validasi & Koreksi Manusia:**
  - Pemeriksaan Chrome headless ringan berurutan (`1440×900` & `360×740`): **0 error konsol**, **0 exception**, **0 error HTTP**, **0 px overflow**, **0 input `< 16px` mobile**, `videoCount: 0` di mobile, `#anatomi` mode `3d` aktif dengan poster siap, `estDrawerInert: true`, seluruh `target="_blank"` memiliki `rel="noopener"`, serta inspeksi visual screenshot hero, kalkulator oli, estimasi servis, anatomi 3D, dan asisten AI.
  - `node --test tests/*.test.js` dan `npm run build` dijalankan di worktree sebelum commit & push ke `origin/fix/ui-ux-security-audit`.

### [2026-12-30] Animasi staged UI, frosted glass Asisten AI & velocity tilt slider
- Menerapkan animasi `staged-ui-motion` (lebar 650 ms `cubic-bezier(0.2, 0, 0, 1)`, tinggi +120 ms selama 650 ms `cubic-bezier(0.3, 0.65, 0.05, 1)`, dan item/tautan 1 dtk selisih 6 ms `cubic-bezier(0.19, 1, 0.22, 1)`) ke Asisten AI (termasuk seluruh tombol saran & FAQ) serta seluruh menu/dropdown/sheet/modal (`BriefBar`, `ObsidianDatePicker`, `ComponentPicker`, `OilCalculatorSection`, `ServiceEstimator`, `MotorcycleAnatomy`), sambil mempertahankan animasi khusus hero dan navigasi utama.
- Menambahkan tampilan *almost-white frosted glass* (`backdrop-filter: blur(26px) saturate(145%)`) khusus panel Asisten AI dengan fallback opak pada mode pengurangan transparansi, dan menyalin skill `staged-ui-motion` ke Antigravity.
- Menambahkan animasi **velocity tilt** berbasis pegas (`±24°`, 60fps `requestAnimationFrame`) pada slider jarak pakai (`UsageSlider`) di bagian Perawatan berkala.
- Menyatukan transisi View Transition zoom-center (`data-section-jump`) ke semua tombol/tautan lintas section (plakat `OPEN/CLOSED` dan tombol `Cek biaya servis` di Hero, logo Beranda di Navbar, tombol `Lihat estimasi servis` di Lokasi bengkel, tautan layanan & `Kembali ke atas` di Footer, serta tombol aksi Asisten AI) agar berpindah halus tanpa fast-scroll mendadak.
- Menghaluskan pergantian komponen pada bagian Perawatan berkala: mengganti efek kloning kartu penuh dengan indikator tab spring geser (`layoutId`), animasi jarum/busur/persentase/indikator komponen tersinkronisasi lewat satu pegas 60fps `requestAnimationFrame` (tetap instan saat slider digeser), serta transisi arah konten dan telemetri (`AnimatePresence`) tanpa kilatan bingkai.
- Memperbaiki animasi pemilih motor & modal pada Estimasi servis (`#estimasi`), Anatomi motor (`#anatomi`), dan Navigasi (`#bjm-menu`): mengganti drawer pemilih motor berbasis reflow menjadi popover mengambang 60fps bertahap dua arah (`staged-ui-motion`), menghapus konflik animasi CSS `both` pada backdrop modal (`est-backdrop`, `orb-overlay`, `orb-guide-portal`) agar bayangan belakang tidak berkedip saat ditutup, menyelaraskan `ModelPicker` & perpindahan bagian Anatomi dengan `staged-ui-motion`, serta memperlambat dan menghaluskan perpindahan hover bar/warna teks/titik aktif di menu Navigasi (`620 ms` / `480 ms`).
- Merapikan tampilan minimalis pada Galeri Bengkel (judul besar `GALERI BENGKEL` saja tanpa eyebrow, counter `01/09`, maupun keterangan di foto/samping, sudut foto tajam `0px`, dan garis tepi putus-putus krem kontras tinggi), menghapus subjudul panjang pada Perawatan berkala, Estimasi servis, dan Lokasi bengkel, serta meluruskan perataan teks lead hero (`Motor susah hidup / atau rem mulai berdecit?`) dengan memperbaiki spasi `inline-block` dan `text-wrap: balance`.

### [2026-12-30] Perkakas dan animasi cakram di hero
- Memperjelas pantulan baja, guratan dan cap kunci pas, bibir dan ulir mur, ujung pipih obeng serta tekstur karetnya. Bayangan kontak mengikuti bentuk perkakas dan bayangan bergerak juga jatuh di permukaan cakram.
- Memperbaiki deteksi hover dan titik pegang. Perkakas yang bertumpuk memakai urutan seret dan perkiraan tinggi tiap benda. Saat menggulir, interaksi dilepas dan tiap perkakas bergerak keluar layar, termasuk yang ditaruh tepat di poros. Saat kembali ke atas, posisi terakhir dipertahankan.
- Chrome pada 1440×900, 390×844 dan 360×740 tanpa luapan horizontal. Uji tumpukan kunci pas, mur dan obeng di atas cakram, gulir saat menyeret, serta pembalikan arah. Uji build pada emulasi sentuh 390×844 mencakup seret horizontal, gulir vertikal dan mode pengurangan gerak. Sebanyak 143 tes Node lulus. Build berhasil dengan peringatan ukuran berkas Three.js dan indeks utama di atas 500 kB.

### [2026-12-30] Finishing cakram dan titik tumpu perkakas di hero
- Menambahkan guratan bubut serta pantulan pada baja dan dudukan oranye, tepi poles pada lubang, serta enam kepala baut berkunci segi enam. Geometri yang berulang menggunakan instancing.
- Menghitung tinggi dan kemiringan perkakas dari tumpuan di sepanjang badan, posisi pusat massa, permukaan cakram yang miring dan kepala baut. Saat dilepas, ujung bebas turun ke meja dengan percepatan gravitasi dan bayangan menyesuaikan ketinggian setempat. Benturan memakai pendekatan penampang untuk menjaga simulasi tetap ringan.
- Uji Chrome pada 1440×900, 390×844 dan 360×740. Ujung bebas menyentuh meja saat mur berada di kiri maupun kanan. Pemeriksaan 348 titik pada tumpukan kunci, mur dan obeng menunjukkan jarak positif antarpermukaan. Uji pembalikan gulir, drag, hover dan putaran cakram pada build berhasil. Sebanyak 147 tes Node lulus. Vite masih memperingatkan ukuran berkas utama dan Three.js di atas 500 kB.

### [2026-12-30] Momentum, benturan dan tumpukan perkakas
- Menggunakan kecepatan dan arah seretan terakhir untuk menentukan luncuran dan putaran. Gesekan memperlambat gerak, sedangkan benturan meneruskan dorongan sesuai massa dan letak benturan. Mur dibatasi supaya tetap bisa diambil di tepi layar dan di sekitar tombol.
- Mengganti perilaku tumpukan yang sebelumnya terkunci saat dilepas pelan. Perkakas yang bertumpu pada bagian sempit dapat miring, melorot dan mendorong benda di bawahnya. Ujung kunci yang ditopang mur dengan ujung lain di meja tetap stabil. Simulasi menggunakan pendekatan bidang kontak, tinggi, kemiringan dan arah lepas.
- Uji Chrome dengan susunan dua kunci, obeng dan empat mur seperti tangkapan layar pengguna pada 1920×960, 390×844 dan 360×740. Tumpukan terurai dan berhenti. Uji seret langsung pada 1440×900 juga menunjukkan dua mur yang bertumpuk terpisah setelah dilepas. Uji lempar sentuh, gulir dan kembali ke hero. Sebanyak 156 tes Node lulus dan build berhasil dengan peringatan ukuran berkas utama dan Three.js di atas 500 kB.

### [2026-12-30] Audit Bug 10 Subagent Paralel, Perbaikan Menyeluruh & Breakdown Jadwal Harian Footer
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, 10 subagent spesialis paralel)
- **Masalah / Target:** Menemukan dan memperbaiki bug tersembunyi di seluruh lapisan aplikasi (API serverless, Asisten AI, Kalkulator Oli, Estimator Servis, DatePicker, 3D Workbench, 3D Anatomi, Shell/Navigasi, Galeri, CSS/A11y, dan integritas data), serta memecah jadwal buka di Footer menjadi rincian per hari Senin–Minggu berbasis `workshop.hours`.
- **Hasil Teknis:**
  - **API & Asisten AI (`api/chat.js`, `api/transcribe.js`, `src/components/AssistantShell.jsx`, `src/modules/assistant/*`):** memperbaiki stop manual rekaman suara `MediaRecorder` agar tidak membuang audio, pembaruan model transkripsi ke `gemini-3.5-flash-lite` dengan `thinkingConfig` & filter thought, urutan validasi origin sebelum rate-limiter, `try/catch` `req.body`, regex gejala yang tidak membajak keluhan umum, konteks 50 part 3D & alias `vario-125`/`vario-160`.
  - **Brief WA, Kalkulator Oli & Estimator (`BriefBar.jsx`, `ObsidianDatePicker.jsx`, `OilCalculatorSection.jsx`, `ServiceEstimator.jsx`, `waBrief.js`, `oilCalculator.js`, `icsGenerator.js`, `App.jsx`, `ErrorBoundary.jsx`):** menambahkan tombol melayang `Brief WA` untuk pengguna Anatomi/Oli, proteksi *lone surrogate* agar `encodeURIComponent` bebas `URIError`, perbaikan focus trap & deadlock kalender, konsistensi WIB & kalender aman DST, safety disclaimer wajib selalu tampil, update tipe+model atomik, dan `ErrorBoundary` pada seksi lazy/3D.
  - **3D Workbench, 3D Anatomi, Navigasi, Galeri & CSS/A11y (`benchScene.js`, `benchDynamics.js`, `benchMotion.js`, `studio.js`, `MotorcycleAnatomy.jsx`, `scrollLock.js`, `morphNavigate.js`, `HeroLoader.jsx`, `Navbar.jsx`, `WorkshopGalleryWall.jsx`, `LanyardBadge.jsx`, `RollingNumber.jsx`, `Footer.jsx`, `footer.css`, `anatomy.css`, `index.css`, `grid-edition.css`, `assistant.css`, `workshop-services.css`, `workshop-cursor.css`):** perbaikan `try/catch` rAF fallback 2D & `<canvas>` pointer-events, rebuild PMREM saat context restored, clamp `dt >= 0`, portal modal `.fleet-shade`/`.orb-overlay` ke `document.body`, stack tunggal `scrollLock`, perbaikan unhandled rejection ViewTransition, navigasi keyboard & swipe galeri, kontras `:focus-visible` WCAG AA, rincian jadwal **Senin–Minggu** (dengan penanda `Hari ini` WIB) di Footer, serta penambahan script `"test"` di `package.json`.
- **Validasi & Koreksi Manusia:**
  - `npm test` lulus **161/161** (termasuk 5 test regresi baru), uji DST `TZ=America/New_York` lulus **16/16**, dan `npm run build` sukses tanpa error.

### [2026-12-30] Perbaikan Clipping Kartu Lanyard Saat Ditarik (`Tentang Bengkel`)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Kartu identitas lanyard pada seksi `#tentang-bengkel` terpotong (*clipped*) oleh batas kontainer dan `<canvas>` saat ditarik ke kanan, bawah, atas, maupun kiri.
- **Hasil Teknis:**
  - `src/utils/lanyardPhysics.js`: mengekstrak fisika Verlet (`integrate`, `solve`, `spinStep`, `swingAngle`) serta menambahkan `computeCanvasBounds` (kalkulasi kanvas penuh selebar viewport + ruang vertikal atas/bawah dengan batas tekstur GPU `4096px`) dan `clampPointVelocities` (penjaga kecepatan pantulan saat dilepas dari tarikan jauh).
  - `src/components/ui/LanyardBadge.jsx`: melepas `overflow-hidden`, memperluas `<canvas>` melampaui batas slot dengan *dirty-rect clearing* agar ringan, menggambar dudukan pin & kerah logam putar 360° pada pangkal tali, dan mengatur `pointer-events: none` pada wadah agar area sekitar tidak memblokir interaksi halaman.
  - `src/components/workshop-story.css`: menambahkan `overflow-x: clip; overflow-y: visible;` pada `.story-section` (aman untuk `position: sticky` dan bebas *horizontal scroll*), mengangkat `.story-lanyard-slot` tepat ke garis pembatas `.story-heading` dengan `z-index: 5` agar kartu melayang bersih di atas teks maupun foto baris kedua.
  - `tests/lanyardPhysics.test.js`: menambahkan 3 uji unit untuk batas kanvas, *velocity clamp*, dan stabilitas pantulan Verlet.
- **Validasi & Koreksi Manusia:**
  - Verifikasi visual Chrome pada `1440×900` (tarik kanan-bawah, kanan jauh, atas melewati judul, bawah melewati foto baris 2, kiri, klik balik kartu, serta morph ke `#galeri-bengkel`), `390×844` (sentuh/mobile), dan `360×740` (`prefers-reduced-motion: reduce`) tanpa clipping dan **0 px overflow horizontal**.
  - `npm test` lulus **164/164** dan `npm run build` sukses tanpa error.

### [2026-12-30] Perbaikan Stutter Saat Ganti Matic ke Manual di Estimasi Servis & Perawatan Berkala
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Perpindahan jenis motor Matic ↔ Manual pada `#estimasi` maupun `#cek-oli` terasa patah-patah (*stutter*) dan memicu loncatan layout vertikal sesaat.
- **Hasil Teknis:**
  - `src/modules/anatomy/studio.js`, `src/modules/anatomy/MotorcycleAnatomy.jsx`, & `src/modules/anatomy/anatomy.css`: menambahkan deteksi oklusi berbasis `--lip-height` & cakupan area motor 3D serta penanda `deferUntilFocused` untuk perubahan eksternal dari `#cek-oli`/`#estimasi` (memakai cache `inView`/`lowerActive` agar bebas *forced reflow* di `useLayoutEffect`), menonaktifkan readback `toDataURL` saat seksi bawah aktif, menunda rebuild geometri Three.js & kompilasi shader sampai `#anatomi` kembali menjadi fokus layar, menonaktifkan fetch gambar fallback `1040px` saat mode 3D aktif, dan menjeda animasi CSS dekoratif saat studio *paused*.
  - `src/modules/oil/OilCalculatorSection.jsx` & `src/index.css`: menyeragamkan catatan disclaimer oli untuk Matic/Manual (`min-height: 2.9em` pada `.oil-meter-note--disclaimer`), menstabilkan tinggi label kondisi kaca intip (`.oil-inspect-value` `min-height: 2.5em`) agar kartu tidak melompat 17 px saat ganti model beda interval, menambahkan `decoding="async"` pada thumbnail motor, serta melewati loop spring `displayPct` ketika `#cek-oli` tertutup.
  - `src/App.jsx`: membungkus seksi yang tidak terdampak dengan `React.memo`, menstabilkan callback (`useCallback`), dan menggabungkan pembaruan `anatomyModel` secara atomik untuk menghindari re-render beruntun lintas halaman.
  - `src/modules/estimator/ServiceEstimator.jsx` & `src/styles/workshop-services.css`: mengganti `filter: drop-shadow` + `clip-path` popover pemilih motor ke `box-shadow` standar setelah animasi buka selesai (`data-settled="true"`) agar animasi tab & tombol di dalamnya tidak me-raster ulang drop-shadow setiap frame.
- **Validasi & Koreksi Manusia:**
  - Profiling Chrome produksi pada `1440×900`, `1024×980`, `390×844`, dan `360×740`: di `#estimasi` `FireAnimationFrame` turun dari **762 ms → 3,8 ms** (0 long task), di `#cek-oli` (termasuk posisi gulir `oilTop = +40/+60/+200 px`) `FireAnimationFrame` turun dari **1.185–1.368 ms → 1,7 ms** (**0 long task**, 103–104 frame lancar, dan loncatan 17 px saat ganti `NMAX → Manual` hilang total). Sinkronisasi 3D saat gulir balik ke `#anatomi` maupun ganti motor langsung di `#anatomi` tetap berjalan normal.
  - `npm test` lulus **177/177** dan `npm run build` sukses tanpa error.

### [2026-12-31] Pembalikan Gauge Perawatan Berkala (0%→100% Redline) & `wearBasis` per Komponen
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Pada kalkulator `#cek-oli`, tampilan `Sisa pakai (100%→0%)` membuat busur merah hampir hilang saat kondisi paling darurat dan arah jarum berlawanan dengan slider jarak. Selain itu, komponen mekanis ikut terkunci oleh batas hari padahal keausannya dominan jarak tempuh, dan label kaca intip oli tetap bertuliskan *"Keruh pekat"* meski pemicunya usia waktu.
- **Strategi AI / Keputusan:**
  - **Opsi A (`wearBasis`):** Memisahkan komponen menjadi `both` (cairan, oli, coolant, minyak rem, oli shock, aki, ban, rantai terbuka — mana tercapai lebih dulu antara km atau hari) dan `distance` (kampas rem, CVT/V-belt, busi, filter, throttle body/karbu, komstir, kopling, celah klep, filter oli — acuan utama jarak tempuh dengan batas hari sebagai pengingat cek visual berkala).
  - **Psikologi Gauge (0% Baru → 100% Redline Merah di kanan):** Membalik jarum, busur, tick redline, dan indikator caliper agar searah dengan slider jarak serta menonjolkan urgensi merah di 80–100%.
  - **Label & Kaca Intip Jujur:** Menampilkan caption kontekstual (`Terpakai` / `Usia pakai` + `Batas jarak` / `Batas hari` / `Acuan jarak`), label oksidasi usia (`Oksidasi usia · ganti`) saat oli dipicu waktu, serta catatan penjelasan mekanis yang jujur.
- **Hasil Teknis:**
  - `src/data/maintenanceSchedule.js`, `src/utils/oilCalculator.js`, `src/utils/workshopExperience.js`, `src/modules/oil/OilCalculatorSection.jsx`, `src/index.css`.
  - Menambah unit test baru di `tests/oilCalculator.test.js` dan `tests/workshopExperience.test.js`.
  - Mempertahankan string status `ALLOWED_OIL_STATUS` (`Aman`, `Persiapan Ganti`, `Sudah Saatnya Ganti`) dan kontrak `AssistantShell.jsx`.
- **Validasi & Koreksi Manusia:**
  - Menjalankan `npm test` dan `npm run build` setelah perubahan.

### [2026-12-31] Navbar kapsul dan indikator ban
- Tujuh tautan langsung menggantikan dialog navigasi. Pil memakai warna peach di atas hijau pinus. Ban berputar sesuai jarak dan arah ketika bagian aktif, hover atau fokus berubah. Mode reduced motion memindahkan penanda seketika.
- Referensi durasi 550 ms dan kurva spring diadaptasi ke CSS. Ban SVG dibuat khusus untuk bengkel.
- Validasi Chrome 360×740, 390×844 dan 1440×900. Ketujuh hash cocok dengan aria-current, tanpa overflow horizontal. npm test lulus 177/177 dan build sukses dengan peringatan ukuran chunk.

### [2026-12-31] Gulir halus dan akselerasi ban navbar
- Klik menu menggulir selama 960–1510 ms sesuai jarak antarmenu. Hover memindahkan pil saja. Ban menunggu 110 ms sebelum berakselerasi dan mengerem di tujuan.
- Mencegah timer Galeri mengambil alih navigasi. Input manual membatalkan perjalanan dan mengembalikan penanda ke bagian yang terlihat.
- Uji Chrome pada build produksi lebar 390 dan 1440 px dari Beranda ke Lokasi serta interupsi saat kembali. Keduanya sampai di tujuan dan penanda mengikuti posisi setelah interupsi.

### [2026-12-31] Penanda navbar tetap saat kursor lewat
- Pil dan ban memakai satu tujuan yang berubah saat aktivasi tautan atau gulir. Fokus keyboard tetap terlihat melalui outline.

### [2026-12-31] Optimasi Performa Menyeluruh (Zero Perubahan Desain, UI, Fitur & Animasi)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Mempercepat waktu muat awal, menurunkan beban CPU/GPU saat idle & scroll, dan memperkecil bundel awal tanpa mengubah satu pun tampilan visual, fitur, tata letak, maupun animasi.
- **Hasil Teknis:**
  - **Kompilasi Shader WebGL Asinkron & Bebas Stall (`src/components/benchScene.js`, `src/modules/anatomy/studio.js`):** Menonaktifkan `renderer.debug.checkShaderErrors` pada build produksi, memanfaatkan `renderer.compileAsync(scene, camera)` (paralel di latar belakang) pada Hero Workbench maupun 3D Anatomi, menunggu HDR studio (`studio.hdr`/`studio-lite.hdr` dengan fallback 650 ms) sebelum kompilasi pertama agar shader PBR tidak dikompilasi dua kali, serta menunda readback `toDataURL` saat transisi portal galeri aktif.
  - **Eliminasi DOM Thrashing Idle & Scroll (`src/components/benchScene.js`, `src/modules/anatomy/studio.js`, `src/components/WorkshopGalleryWall.jsx`):** Meng-cache penulisan `--bench-lift`, `opacity`, `visibility`, dan `--scrim-o` di Hero (berhenti memicu `UpdateLayoutTree`/`Layerize` tiap frame idle), melewati `wake()` Hero saat scroll di bawah Hero (`p === 1`), menyatukan pembacaan oklusi `studio.js` ke satu `requestAnimationFrame`, dan melewati `render()` `WorkshopGalleryWall` ketika seksi di luar layar (`targetP === smoothP && targetEnterP === enterP`).
  - **Code Splitting, Lazy Media & Pemangkasan DOM Mati (`src/App.jsx`, `src/utils/morphNavigate.js`, `vite.config.js`, `src/modules/anatomy/MotorcycleAnatomy.jsx`, `src/components/WorkshopGalleryWall.jsx`):** Mengubah `MotorcycleAnatomy` ke `React.lazy` dengan placeholder `<div id="anatomi">` berdimensi identik dan stagger idle preload agar `vendor-motion` (165 kB) + `MotorcycleAnatomy` (27 kB JS + 49 kB CSS) keluar dari jalur kritis awal; memecah `vendor-react`, `vendor-motion`, dan `vendor-three` di `vite.config.js`; mengubah gambar offscreen galeri & fallback 3D ke `loading="lazy"`; serta menghapus render `<Scooter />` yang tersembunyi permanen (`display: none !important`, memangkas ~300–470 simpul SVG DOM mati).
  - **Jeda Animasi Offscreen, Penundaan Scan Slogan & Optimasi Geometri 3D (`src/modules/anatomy/MotorcycleAnatomy.jsx`, `src/modules/oil/OilCalculatorSection.jsx`, `src/index.css`, `src/components/Hero.jsx`, `src/modules/anatomy/surfaces.js`):** Memulai `#anatomi` dengan `data-studio-paused="true"` dan menambah `IntersectionObserver` `data-oil-paused` untuk menjeda ombak oli di luar layar, menunda `dotRenderer.resample()` hingga idle/saat slogan mendekat, serta mengganti alokasi array sementara di `grain()`/`surface()`/`finish()` `surfaces.js` dengan `TypedArray` + `warmGrainCache()` bertahap saat idle.
- **Validasi & Koreksi Manusia:**
  - Benchmark Chrome CDP produksi (`1440×900`, uncached): FCP turun **516 ms → 316 ms** (-39%), TBT awal turun **2.054 ms → 598 ms** (-71%, *freeze* 1.655 ms hilang total), transfer awal turun **1.413,8 KB → 1.105,4 KB** (-308 KB), bundel entri utama `index-*.js` turun **589,2 KB → 232,9 KB** + `index-*.css` **245,4 KB → 202,3 KB**, idle Hero `UpdateLayoutTree` turun **152 → 0** & `Paint` **192 → 0**, idle `#estimasi` **0 ms**, dan *max frame freeze* scroll turun **1.437,6 ms → 768,3 ms** (total long task scroll -61%).
  - Verifikasi lintas viewport (`1440×900`, `390×844`, `360×740`, dan `prefers-reduced-motion: reduce`): **0 error konsol**, **0 px overflow horizontal**, dot-matrix slogan, 3D Anatomi, serta toggle Matic ↔ Manual di `#cek-oli` dan `#estimasi` berjalan normal.
  - `npm test` lulus **177/177** dan `npm run build` sukses tanpa error.

### [2026-12-31] Ukuran logo dan transisi dari hero
- Kapsul logo desktop setinggi 44 px, ikon 24 px dan teks 16 px. Pusat kapsul sejajar dengan navbar. Judul merapat ke posisi akhir saat bingkai dan ikon muncul bertahap.
- Pada layar tanpa kapsul logo, judul memudar setelah tersusun sebaris agar tidak meluncur ke posisi kosong.
- Build berhasil. Pemeriksaan visual Chrome pada 1440×900 termasuk gulir balik, 390×844 dan 360×740 menunjukkan posisi logo sesuai serta tidak ada overflow horizontal.

### [2026-12-31] Navigasi bulat di HP dan transisi ke logo
- Pada lebar hingga 700 px, logo bengkel di kiri menggantikan ikon rumah dan menjadi tujuan animasi judul hero. Tombol menu bulat kanan membuka tujuh tautan dan ban mengikuti pilihan di atas tombol.
- Pengujian Chrome produksi 360×740 dan 390×844 mencakup buka menu, Escape, pilih Lokasi dan kembali lewat logo. Posisi gulir akhir 0, tanpa overflow horizontal. Navbar horizontal tetap tampil pada 1440×900. Build berhasil.

### [2026-12-31] Panel menu HP dan lompatan ban
- Tombol 46 px melebar ke kiri lalu memanjang ke bawah dalam satu panel. Saat menutup, urutannya terbalik. Ban muncul di sisi teks aktif dan melompat ke baris pilihan sebelum panel dilipat. Pengaturan reduced motion menonaktifkan animasi dan jeda.
- Validasi Chrome produksi lebar 360 dan 390 px. Lebar mencapai 221 px saat tinggi masih 46 px, lalu panel terbuka penuh hingga 224 × 362 px. Pemilihan Lokasi dan Escape menutup panel kembali menjadi lingkaran. Desktop tetap memakai navbar horizontal.

### [2026-12-31] Gerak panel dan pilihan lintas fitur
- FoldPanel menyatukan 13 permukaan di Anatomi, Perawatan, Estimasi, pilihan tanggal/jam dan ringkasan WA. Lebar dibuka sebelum tinggi, isi masuk berurutan, dan penutupan membalik urutan tanpa meregangkan teks. Mode reduced motion melewati gerakan.
- Kartu Anatomi membuka dari titik yang dipilih. Pil filter dan pengalih tampilan lokasi memakai pegas yang sama. Iframe Street View tetap punya ukuran saat tertutup panel untuk mencegah zoom NaN.

### [2026-12-31] Perbaikan Stutter Klik Thumbnail Galeri Bengkel (Samping & Jauh)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Saat mengklik thumbnail foto di samping maupun yang jauh pada `#galeri-bengkel`, pergerakan terasa tersendat (*stutter*) dan berhenti-berhenti di tiap slide perantara.
- **Hasil Teknis:**
  - `src/components/WorkshopGalleryWall.jsx`: menambahkan mode *direct glide* terkalibrasi (`fromDisplay → targetIdx`) dengan durasi adaptif jarak saat klik thumbnail/swipe/panah agar meluncur kontinu mengikuti kurva C2 `smoothScrollToY` 1:1 tanpa dead-zone `steppedIndex` dan tanpa *double-lag* `tau=76ms` (scroll manual tetap memakai `steppedIndex` + inersia yang sama); menghapus re-render React `setActiveSlot` dengan pembaruan `tabIndex` langsung via ref; meng-cache penulisan style DOM di `render()`; serta menaikkan `loading="eager"` + `img.decode()` pada elemen `<img>` galeri saat pengguna mendekati `#galeri-bengkel`.
  - `src/utils/morphNavigate.js`, `src/modules/anatomy/MotorcycleAnatomy.jsx`, & `src/modules/anatomy/studio.js`: memancarkan event `bjm:smooth-scroll-end` saat `smoothScrollToY` selesai/dibatalkan dan menunda konstruksi mesh `createStudio()` serta kompilasi/render 3D tersembunyi (`data-portal-conceal="on"`) selama *smooth scroll* berlangsung agar tidak memblokir transisi klik thumbnail jauh.
- **Validasi & Koreksi Manusia:**
  - Profiling Chrome CDP produksi (`1440×900`): klik samping `Slide 0 → 1` respons awal terpangkas **319 ms → 158 ms** (0 long task), klik jauh balik `Slide 7 → 1` turun dari **maxDt 169,6 ms + 5 jeda berhenti → maxDt 10,4 ms (0 slow frame, 0 long task, 0 jeda berhenti)**, dan klik jauh `Slide 1 → 7` / `1 → 8` tidak lagi membeku `1.313 ms` / `294 ms` di tengah transisi.
  - `npm test` lulus **177/177** dan `npm run build` sukses tanpa error.
- Chrome produksi pada 390×844 dan 1440×900 serta reduced motion pada 360×740. Uji mencakup pemilih komponen, filter, panel spare part, perpindahan peta dan Escape. Uji 390 px juga mencakup pembalikan cepat dropdown motor, kartu pin dan kalender. Tidak ada error zoom pada pengujian ulang. 177/177 tes lulus dan build berhasil dengan peringatan ukuran chunk.

### [2026-12-31] Transisi tombol Asisten AI
- Tombol hijau beserta label melebar ke kiri selama 320 ms, lalu panel naik mulai 290 ms. Penutupan biasa membalik urutan. Gestur geser tutup dan mode reduced motion dipertahankan.
- Uji Chrome produksi 390×844 dan 1440×900 menunjukkan tinggi tetap hingga 280 ms. Buka ulang saat menutup dan mode reduced motion di 360×740 berfungsi. Build berhasil dengan peringatan ukuran chunk.

### [2026-12-31] Transisi Pesan WA dari kiri bawah dan ukuran lambang
- Tombol Pesan WA mempertahankan ikon, label, dan jumlah item sambil melebar ke kanan selama 320 ms. Panel mulai naik setelah 290 ms dan menyusut dalam urutan sebaliknya. Lebar awal mengikuti pengukuran tombol dan posisi mengikuti safe area.
- Lambang navbar menjadi 34 px di HP dan 30 px di desktop, dengan bingkai tetap. Transisi hero mengukur ukuran lambang dari CSS. Lambang di header asisten menjadi 26 px.
- Uji Chrome build produksi 390×844 dan 1440×900 menunjukkan jarak kiri 16 px dan bawah 18 px tetap sama dengan tombol. Escape mengembalikan tombol. Reduced motion 360×740 langsung terbuka. Tidak ada pesan yang dikirim.

### [2026-12-31] Profiling dan optimasi tanpa menurunkan kualitas visual
- Estimasi dan Lokasi memakai placeholder yang sudah ada sampai mendekati Galeri dan menunggu akhir gulir bila masih jauh. Tautan langsung, hash, dan bagian yang mendekati layar memicu pemuatan segera. Persiapan tekstur studio dimulai mendekati galeri. Font Inter Tight Latin diprioritaskan sejak HTML.
- Membatasi pembaruan CSS hero, teks profil dan kilau tanda pengenal ke elemen pemakai. Melewati penggambaran slogan yang tidak berubah dan menggabungkan permintaan decode foto yang sama. Resolusi, aset, durasi dan kurva animasi dipertahankan.
- Sampel Chrome headless build produksi lokal, satu kali sebelum dan sesudah per profil. Gulir 0–3400 px selama 3,3 detik dengan requestAnimationFrame. Pada 390×844 DPR 2 CPU 4× lebih lambat, jumlah callback 52 → 90, waktu hitung ulang gaya 873 → 540 ms, total durasi long task ketika gulir 2626 → 694 ms. Masih ada long task 407 ms setelah gulir berhenti. Pada 1440×900 DPR 1 tanpa perlambatan, callback 266 → 277, waktu hitung ulang gaya 911 → 352 ms, durasi kerja main thread 2151 → 1619 ms. Sampel ini bukan pengukuran perangkat fisik atau jaminan FPS.
- Cek navigasi Beranda ke Lokasi dan kembali ke Galeri pada kedua ukuran, tautan langsung #estimasi pada 360×740, tanpa overflow horizontal. 177 tes lulus dan build sukses. Vite memperingatkan ukuran vendor-three sekitar 531 kB sebelum gzip.

### [2026-12-31] Tepi transisi Asisten AI
- Warna tepi dan latar panel mengikuti tinggi bukaan agar garis putih tidak terlihat di sisi kanan dan bawah saat tombol masih berbentuk pil. Tampilan panel terbuka tetap sama.
- Build berhasil. Frame buka dan tutup diuji di Chrome desktop 1440×900 dengan transisi dijeda. Tepi dan latar sama-sama hijau saat terlipat.


### [2026-12-31] Transisi panel di HP
- Navbar HP, Asisten AI dan Pesan WA memakai Web Animations API untuk membuka area panel dua tahap dengan ukuran konten tetap. Animasi dapat berbalik ketika diketuk lagi. Perhitungan ban desktop dilewati di HP dan efek cahaya idle di meja 3D menunggu transisi selesai saat meja diam.
- Asisten AI mulai membuka tanpa menunggu dua frame. Lapisan gelap di belakang panel memakai opacity. Bingkai WA mengikuti warna pil dan kontrol WA menjadi inert saat ditutup.
- Chrome lokal 390×844 DPR 2, CPU diperlambat 4×. Jumlah callback requestAnimationFrame dalam sampel 960 ms saat membuka navbar 34 menjadi 43 dan AI 15 menjadi 42. Jumlah layout saat membuka navbar 17 menjadi 3. WA mencatat 44 callback saat dibuka dan 67 saat ditutup. Sampel awal WA tidak valid karena tombol masih tersembunyi di hero. Masih ada jeda hingga 157 ms pada sampel akhir. Ini simulasi, bukan FPS perangkat fisik.
- Uji ketuk berulang, reduced motion, dan overflow pada 360×740, 390×844 dan 1440×900. Build sukses dengan peringatan ukuran vendor-three, 177 tes lulus.

### [2026-12-31] Penyeragaman Oranye Cerah & Logo, Pembersihan Asisten AI, Stabilitas Animasi/3D Mobile & Pembaruan Dokumentasi
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:**
  1. Warna logo navbar dan aksen oranye (`--peach: #db9f75`) tampak pudar dibanding logo Asisten AI & Footer (`#f06d2e`).
  2. Tampilan kosong Asisten AI terlalu penuh oleh ikon kunci pas dan teks pembuka *"Motormu lagi terasa aneh?..."*.
  3. Di beberapa HP saat dibuka lewat Vercel, seluruh animasi/transisi menghilang dan tampilan 3D jatuh ke gambar statis (dipicu oleh pengaturan OS hemat baterai / *Reduce Motion* / *Animator scale 0x* yang mengaktifkan kill-switch `prefers-reduced-motion: reduce`, ditambah kerentanan WebGL mobile seperti `photo.decode()` tanpa `.catch()`, `ctx.roundRect()` di browser lama, shadow map 1024px VRAM tinggi, dan `pow(0, 2)` di GLSL ES).
  4. Seluruh dokumentasi proyek (`.md` & `design-system/`) perlu disinkronkan dengan kondisi terbaru, merapikan catatan referensi desain, memperjelas disclaimer estimasi gambaran biaya, serta melengkapi sumber data & jurnal referensi Anatomi 3D (AISI, BPS, jurnal otomotif Indonesia, dan pedoman pabrikan).
- **Hasil Teknis:**
  - **Penyeragaman Warna Oranye Cerah & Logo (`src/index.css`, `src/components/navbar.css`, `src/components/hero-loader.css`, `src/components/footer.css`, `src/components/workbench.css`, `src/styles/grid-edition.css`, `src/modules/anatomy/anatomy.css`, `src/styles/workshop-services.css`, `src/components/BriefBar.jsx`, `public/404.html`):** Mengubah `--peach` dan seluruh `--brand-mark-accent` menjadi oranye cerah `#f06d2e` (dengan teks gelap `--pine` `#0f2323`, rasio kontras WCAG AA `5,40:1`) agar seluruh logo dan elemen aksen seragam cerah.
  - **Penyederhanaan Asisten AI (`src/components/AssistantShell.jsx`, `src/styles/assistant.css`):** Menghapus blok ikon kunci pas, judul *"Motormu lagi terasa aneh?"*, dan paragraf pengantar di state awal sehingga pengguna langsung melihat konteks motor, keluhan cepat, dan daftar FAQ dengan rapi.
  - **Ketahanan Animasi, Transisi & 3D di Seluruh HP (`src/App.jsx`, `src/components/Hero.jsx`, `src/components/Workbench.jsx`, `src/components/benchScene.js`, `src/modules/anatomy/studio.js`, `src/modules/anatomy/MotorcycleAnatomy.jsx`, `src/components/WorkshopGalleryWall.jsx`, `src/components/WorkshopStory.jsx`, `src/components/ui/LanyardBadge.jsx`, `src/utils/useChapterTransitions.js`, `src/utils/usePanelMotion.js`, `src/utils/morphNavigate.js`, `public/hero-boot.js`, CSS terkait):** Menambahkan `<MotionConfig reducedMotion="never">`, memisahkan WebGL fallback murni dari preferensi animasi OS agar HP dengan *Battery Saver* / *Reduce Motion* / *Animator 0x* tidak lagi kehilangan 3D maupun transisi, menambahkan `loadImageSafe()`, polifil `drawRoundRect()`, fallback pembuatan `WebGLRenderer` (`antialias: false`), penyesuaian shadow map mobile `512px` & density kanvas, perbaikan shader NaN-safe `edge * edge`, serta fallback `RoomEnvironment` di `studio.js`.
  - **Disclaimer Estimasi Biaya & Sinkronisasi Dokumentasi (`src/data/workshop.js`, `src/modules/estimator/ServiceEstimator.jsx`, `src/components/Footer.jsx`, `README.md`, `THIRD_PARTY_NOTICES.md`, `AGENTS.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/VIBECODING_LOG.md`, `design-system/berkah-jaya-motor/*`):** Memperjelas bahwa harga di website sekadar estimasi gambaran biaya untuk berjaga-jaga, merapikan daftar atribusi & catatan referensi dokumentasi, menyinkronkan seluruh file `.md` & token desain, dan menambahkan rujukan resmi AISI, BPS, jurnal ilmiah otomotif Indonesia, serta pedoman pabrikan.
- **Validasi & Koreksi Manusia:**
  - Diverifikasi melalui `npm test` (177/177 lulus), `npm run build` sukses, dan pemeriksaan visual browser lokal pada desktop (`1440×900`) serta mobile (`390×844`) termasuk simulasi `prefers-reduced-motion: reduce`.

### [2026-12-31] Poles Logo Footer/AI, Penyeragaman Tipografi Judul Seksi, Anti-Lag Lokasi & Tap Ringan Hero Mobile
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Perubahan:**
  - **Logo Footer & Asisten AI (`src/components/footer.css`, `src/styles/assistant.css`):** Menghapus bingkai kotak gelap di sekeliling logo footer agar tampil bersih, dan mengubah bingkai logo header Asisten AI menjadi lingkaran penuh (`border-radius: 999px`).
  - **Penyeragaman Judul Seksi (`src/index.css`, `src/components/workshop-story.css`, `src/components/workshop-gallery-wall.css`, `src/components/WorkshopGalleryWall.jsx`, `src/modules/anatomy/anatomy.css`, `src/modules/anatomy/MotorcycleAnatomy.jsx`, `src/modules/oil/OilCalculatorSection.jsx`, `src/modules/estimator/ServiceEstimator.jsx`, `src/components/WorkshopInfoSection.jsx`, `src/components/Footer.jsx`):** Menyelaraskan seluruh judul seksi (`Tentang Bengkel`, `Galeri Bengkel`, `Anatomi Motor`, `Perawatan Berkala`, `Estimasi Servis`, `Lokasi Bengkel`) ke gaya bold `700` `Inter Tight` rapat (`-0.03em`) dengan kapitalisasi huruf awal per kata (menghapus `ALL CAPS` pada Galeri Bengkel).
  - **Anti-Resize Google Maps saat Footer Naik (`src/styles/workshop-services.css`, `src/utils/useChapterTransitions.js`):** Mempertahankan efek *slide-up* footer menimpa `#info-bengkel`, namun menghapus `clip-path: inset(...)` dan efek *scale/recede* pada kartu Google Maps/Street View agar kartu peta tidak mengecil/terpotong membulat maupun menyebabkan lag saat footer naik (iframe cukup disembunyikan dengan menjaga dimensinya tepat saat tertimpa footer agar tidak tembus ke atas footer).
  - **Interaksi Tap Ringan Hero 3D di HP (`src/components/benchScene.js`):** Menonaktifkan drag bebas dan simulasi benturan berat di perangkat mobile/sentuh agar ringan dan tidak mengganggu gulir, digantikan mikro-interaksi pegas ringan saat diketuk (perkakas mengangkat, bergeser/miring sedikit, lalu kembali mulus ke posisi semula; cakram berputar halus). Fisika drag & tumpukan penuh tetap dipertahankan di desktop.
- **Validasi:** `npm test` (177/177 lulus), `npm run build` sukses, serta verifikasi visual browser mobile & desktop.

### [2026-12-31] Footer dan nama bengkel dari partikel

- Pemilik proyek memilih tulisan satu baris di desktop dan tiga baris di HP. Kontak, tautan, jadwal WIB, pembayaran, catatan edukasi dan kredit tetap tersedia.
- Footer memakai empat kolom di desktop. Di HP, kontak dan jam buka mendahului navigasi. Nama diambil dari workshop.shortName dan digambar dengan Canvas 2D setelah font lokal siap.
- Partikel merespons kursor dan ketukan. Usapan vertikal tetap menggulir halaman. Animasi berhenti saat diam atau di luar layar dan menghormati pengaturan pengurangan gerakan.
- Verifikasi otomatis di Chromium pada 1440×900, 360×740 dan 390×844 tanpa gulir horizontal. Respons kursor, simulasi ketukan dan usapan, serta mode pengurangan gerakan diuji. Belum diuji di HP fisik.

### [2026-12-31] Tepi kanvas partikel footer

- Bersihkan seluruh permukaan kanvas dalam piksel fisik sebelum menggambar ulang. Skala gambar mengikuti ukuran kanvas setelah pembulatan.
- Garis dari tangkapan layar belum muncul saat pengujian awal. Pada skala 125% setelah perubahan, baris terbawah dan kolom paling kanan transparan setelah animasi masuk dan setelah kursor menjauh.

### 31 Desember 2026 — Kalkulator perawatan dengan ilustrasi clay putih
- Mengganti dial dengan angka sisa jarak, status, indikator 0–100% dan detail lipat. Rumus interval tetap memakai oilCalculator.js.
- Ilustrasi statis WebP berganti sesuai pilihan komponen. Pada HP hasil berada di atas dan mengikuti scroll, dengan gestur geser pada gambar.
- Validasi lokal berhasil untuk 177 tes dan build Vite. Lebar halaman sesuai viewport 360×740, 390×844 dan 1440×900. Uji interaksi terisolasi tanpa WebGL/video memeriksa pemilihan busi, detail dan perubahan hasil pada preset 60 km/hari.

### 31 Desember 2026 — Revisi tata letak sesuai referensi kalkulator
- Satu bidang putih, formulir 26%, ilustrasi di tengah area hasil, tombol hitam, pilihan Jarak/Waktu dan skala persentase. Kalender dan info komponen tersedia di Detail perhitungan & pengingat.
- Verifikasi Chromium pada 360×740, 390×844, 1440×900 dengan WebGL dan video dinonaktifkan untuk mengisolasi UI. Pergantian satuan, mode mingguan, menu kalender dan pilihan busi berhasil. Semua 177 tes lulus dan build berhasil.

### 31 Desember 2026 — Beban render beranda di HP
- Menyederhanakan geometri meja 3D untuk layar kecil atau perangkat dengan maksimal 4 inti logis atau RAM terlapor hingga 4 GB. Membatasi resolusi, memakai ulang bayangan saat diam dan berbagi geometri kedua kunci pas.
- Menghindari pengukuran dan pembuatan ulang tekstur saat ukuran tetap. Animasi slogan menyimpan koordinat titik dan melewati titik di luar layar.
- Chrome lokal 390×844 DPR 2, satu frame dengan bayangan penuh turun dari 160.266 ke 89.514 segitiga WebGL. Sampel scroll 0–3400 px selama 3,3 detik dengan CPU 4× lebih lambat menghasilkan 32 callback animasi sebelum perubahan dan 108 pada build akhir. Angka simulasi bervariasi dan belum diuji pada HP fisik.
- 177 tes lulus, build berhasil dengan peringatan ukuran chunk Three.js. Lebar halaman sesuai viewport 360×740, 390×844 dan 1440×900. Uji scroll bolak-balik, rotasi layar dan pemulihan konteks WebGL berhasil.

### 31 Desember 2026 — Estimasi servis interaktif dan speedometer perawatan
- Tata letak putih dengan kategori, pilihan paket, rincian biaya, durasi dan nota. Model Three.js dari Anatomi dimuat saat mendekati layar. Material putih dan sorotan oranye mengikuti pilihan layanan, termasuk beberapa pilihan sekaligus. Konsultasi umum tidak menunjuk komponen tertentu.
- Speedometer kembali menggantikan ilustrasi di Perawatan. Perhitungan dan pilihan Jarak/Waktu tetap digunakan.
- Validasi Chromium desktop dan simulasi HP 390×844 serta 360×740. Cek perubahan harga dan sorotan CVT, rem dan ban, nota HP, putar model dengan tombol panah, serta perubahan BeAT ke Scoopy di halaman penuh. Build produksi berhasil dengan peringatan ukuran vendor Three.js dan 178 tes lulus.

### 31 Desember 2026 — Scroll galeri dan Anatomi Motor 3D
- Menyiapkan motor lebih awal secara bertahap, membagi konstruksi geometri dan menyalin buffer tanpa membuat bentuk sementara. Model estimasi servis juga memakai proses bertahap untuk menghindari jeda tambahan setelah anatomi.
- Menghindari pembaruan berulang saat foto diam, membatasi variabel transformasi ke dua lapisan portal, serta mengukur posisi label sebelum menulis ke DOM. Resolusi, geometri, material dan kurva animasi dipertahankan.
- Chrome lokal 390×844 DPR 2 CPU 4× lebih lambat, jeda maksimum antar-callback animasi selama scroll galeri 4 detik dari 3033 ms (satu sampel awal) menjadi 784 dan 250 ms (dua sampel akhir). Transisi ke motor 317 ms menjadi 233 dan 100 ms. Jumlah frame bervariasi, belum diuji di HP fisik. Modul estimasi juga sedang berubah selama pengujian.
- Perbandingan tangkapan galeri dan portal pada 45%, 72%, 81%, 90% sama di area konten. Perbedaan kecil di tombol navigasi dan animasi pin pada 100%. Uji lebar 360, 390, 1440 px tanpa overflow. Putar motor, buka/tutup zona dan putar ilustrasi estimasi berhasil. 178 tes lulus dan build berhasil dengan peringatan ukuran Three.js.

### 31 Desember 2026 — Transisi dan performa motor di Estimasi Servis
- Menyiapkan 12 GLB terkompresi dari geometri Anatomi dengan npm run models:service. Jalankan ulang bila mesh Anatomi berubah. Setiap bagian tetap bisa disorot. Model berukuran 492–699 kB per berkas dan hanya diminta sesuai pilihan.
- Satu renderer, simpan satu motor sebelumnya, batalkan permintaan yang kedaluwarsa, pertahankan sudut putar dan batasi render per frame. Menu dan motor memakai easing panel, transform dan opacity. Ikuti preferensi pengurangan gerak.
- Referensi panduan dari secondsky/claude-skills, bagian motion dan react-best-practices.
- Validasi build produksi dan 190 tes lulus, termasuk pembacaan seluruh GLB. Uji Chromium lokal 390×844 DPR 2 dengan perlambatan CPU 3×, seluruh halaman aktif. Waktu dari pemilihan hingga perintah gambar WebGL pertama untuk Scoopy, Vario 125, Scoopy dan BeAT masing-masing 712, 456, 256 dan 404 ms. Ini simulasi, bukan hasil HP fisik atau waktu hingga animasi selesai. Uji tambahan menyimulasikan respons terlambat, pilihan cepat, mode pengurangan gerak dan layar 360 px.

### Estimasi servis — pemuatan model di Vercel
- Reproduksi di Chromium 390×844 dengan header CSP dari vercel.json menunjukkan WebAssembly Meshopt diblokir. Tambahkan izin wasm-unsafe-eval pada script-src. Uji ulang dengan header baru menunjukkan motor BeAT 3D dan sorotan CVT tampil.

### [2026-12-31] Perbaikan Hero Background Render, 12 Motor 2D Estimasi Servis, Animasi Perawatan Berkala, Footer Mobile Ringkas & Optimasi Performa HP
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted, audit & perbaikan paralel terverifikasi)
- **Masalah / Target:** Memperbaiki bug latar belakang Hero yang kadang gagal ter-render, melepas indikator status Perawatan Berkala yang menempel saat digulir serta memperhalus seluruh kontrolnya, mengganti tampilan 3D Estimasi Servis menjadi 12 foto motor 2D tampak samping asli dengan outline komponen yang diservis + label penjelasan bersih & animasi Kategori Servis, memperbaiki bug tumpukan `z-index` bar total mobile terhadap pemilih motor, meringkas tinggi Footer di HP, dan mematikan interaksi hover/animasi dekoratif kontinyu pada perangkat sentuh demi performa HP.
- **Hasil Teknis:**
  - **Hero Background, Footer Mobile Ringkas & Audit Performa (`src/components/benchScene.js`, `src/components/Workbench.jsx`, `src/components/workbench.css`, `src/components/Hero.jsx`, `src/components/Footer.jsx`, `src/components/footer.css`, `src/components/ParticleName.jsx`, `src/components/WorkshopGalleryWall.jsx`, `src/components/HangingSign.jsx`, `src/components/hanging-sign.css`, `src/components/liquid-glass.css`, `src/components/tour.css`, `src/components/workshop-gallery-wall.css`, `src/components/workshop-cursor.css`, `src/utils/cursorInteractions.js`, `src/modules/anatomy/studio.js`, `src/modules/anatomy/MotorcycleAnatomy.jsx`, `src/modules/anatomy/anatomy.css`, `src/App.jsx`, `src/utils/useChapterTransitions.js`, `src/utils/dotMatrixSlogan.js`, `src/styles/grid-edition.css`, `src/styles/staged-motion.css`, `src/index.css`, `vite.config.js`, `vercel.json`, `tests/benchResilience.test.js`):**
    - Memperbaiki kegagalan tekstur WebGL2 `texStorage2D` (`GL_INVALID_VALUE` saat ukuran kanvas meja berubah akibat munculnya scrollbar/resize) dengan membuat ulang & mendisposisi `CanvasTexture` secara bersih lewat `syncTableTexture()` serta batas dimensi `computeBenchTableDimensions`, fallback `RoomEnvironment` ke `HemisphereLight`, batas waktu 2 dtk pada `compileAsync`, flag `needsRender` setelah clear/resize/context-restore, batas waktu 4 dtk + pembaruan tekstur terlambat (`updateTextures`) di `Workbench.jsx`, serta fallback instan `/tur/bench.webp` + `/tur/disc.webp` di `workbench.css` (kanvas disembunyikan sebelum frame WebGL pertama benar-benar tergambar).
    - Meringkas Footer mobile (`<= 640px`, tinggi turun dari ~1.400 px menjadi ~880 px di `390×844` dan ~900 px di `360×740`): merangkum jadwal 7 hari seragam secara dinamis dari `workshop.hours` menjadi 1 baris (`Setiap hari · <Hari ini> · 08.00 – 17.00 WIB`), mengganti wordmark 3 baris menjadi satu baris horizontal ringkas, dan melewati pemasangan kanvas/rAF `ParticleName` sepenuhnya pada perangkat sentuh atau `<= 768px` (desktop tetap mempertahankan kanvas partikel interaktif + cache rasterisasi + filter jarak kuadrat tanpa GC per-dot).
    - Membatasi seluruh aturan CSS `:hover` ke `@media (hover: hover) and (pointer: fine)` (0 aturan `:hover` tak terjaga), mematikan animasi dekoratif kontinyu pada `@media (hover: none), (pointer: coarse)` (riak pin/switch Anatomi, ayunan papan, pulse/gelombang), dan menonaktifkan listener hover-only (`pointermove`/`pointerleave`/`onPointerEnter`) pada perangkat sentuh sambil mempertahankan interaksi sentuh yang disengaja.
    - Menambah timeout `compileAsync` + pemulihan `webglcontextrestored` + `disposePreparedBike` di Anatomi 3D, deduplikasi `ResizeObserver` di Galeri/`App.jsx`/`useChapterTransitions.js`, mememoisasi konteks `AssistantShell`, menghapus chunk mati `service-loader` di `vite.config.js`, dan mengembalikan CSP ketat `script-src 'self'` tanpa `'wasm-unsafe-eval'` di `vercel.json`.
  - **Perawatan Berkala (`src/modules/oil/OilCalculatorSection.jsx`, `src/modules/oil/clay.css`, `src/modules/oil/ComponentPicker.jsx`, `src/components/ui/FoldPanel.jsx`):**
    - Menghapus `position: sticky` pada `.clay-head` di layar `<= 820px` agar indikator sisa jarak/status mengalir natural saat digulir.
    - Menambahkan animasi `staged-ui-motion` pada toggle `Jarak ↔ Waktu` (`layoutId`), kontainer `SmoothHeight` Harian/Mingguan, pengungkapan terkontrol `StagedCollapse` pada Profil Pemakaian & Detail Perhitungan/Pengingat, penempatan disclaimer edukasi di luar lipatan agar selalu tampak, pemulihan `prefers-reduced-motion`, perbaikan spesifisitas CSS pil aktif Warm-Pine pada chip profil pemakaian, serta mode transisi cepat khusus perangkat sentuh (`useCoarsePointer()`).
  - **Estimasi Servis 12 Motor 2D Side-Angle, Animasi Kategori & Fix Z-Index Mobile (`src/modules/estimator/serviceBikeDiagram.js`, `src/modules/estimator/ServiceBike.jsx`, `src/modules/estimator/serviceBikeScene.js`, `src/modules/estimator/ServiceEstimator.jsx`, `src/modules/estimator/serviceStudio.css`, `src/components/ui/FilterGrid.jsx`, `src/styles/workshop-services.css`, `tests/serviceBike.test.js`):**
    - Mengganti viewer 3D/GLB dengan seluruh **12 foto studio 2D tampak samping asli** (`01`–`12` WebP lewat `findAnatomyModel`, nol WebGL/GLB/WASM) di atas panggung Warm-Paper bersih tanpa bar teks atas/bawah, lengkap dengan outline oranye (`#f06d2e`) terkalibrasi per model untuk seluruh 12 layanan / 13 zona anatomi dan label penjelasan *callout* di dalam SVG yang kontras tinggi.
    - Mengganti `<select>` Kategori Servis dengan `FilterGridChips` beranimasi pil geser `layoutId`, transisi kartu `FilterGrid` responsif, pengungkapan gejala beranimasi, `RollingNumber` total estimasi, gating hover-preview & animasi SVG kontinyu pada perangkat sentuh, menjaga disclaimer gambaran estimasi biaya tetap jelas, serta memperbaiki tumpukan `z-index` mobile (`.service-mobile-total` `z-index: 20` melintas di atas `.service-vehicle` tertutup `z-index: 4`, sementara popover `.service-vehicle[data-open='true']` naik ke `z-index: 30`).
- **Validasi & Koreksi Manusia:**
  - `npm test` lulus **190/190**, `npm run build` lulus **0 error** (`ServiceEstimator` 64,60 kB / 19,04 kB gzip tanpa beban 3D/GLB/WASM).
  - QA browser langsung pada preview produksi (`1440×900`, `390×844` sentuh, `360×740` sentuh): Hero lulus pemuatan awal + 3× hard reload + scroll bolak-balik (0 frame kosong), Perawatan Berkala non-sticky & kontras pil aktif terverifikasi, Estimasi 2D memverifikasi perpindahan model asli (`BeAT 01`, `Scoopy 02`, `NMAX 05`, `Supra X 07`, `CB150R 09`, `KLX 150 12`) + outline & callout bersih + bar total mobile berada di atas pemilih motor (`elementFromPoint` & visual), Footer mobile ringkas (`880 px` @390px, `900 px` @360px, 0 kanvas partikel mobile), **0 overflow horizontal**, **0 animasi SVG tak terbatas di HP**, dan **0 error konsol/jaringan**.

### [2026-12-31] Perbaikan Angka Sisa Jarak pada Kalkulator Perawatan Berkala (Seluruh Komponen `wearBasis: 'both'`)
- **PIC:** Tim *Zhangg bebas katanya* (AI-assisted)
- **Masalah / Target:** Pada tab `Jarak` di Kalkulator Perawatan Berkala, headline dan baris `Hingga servis` sebelumnya memakai `activeResult.kmUntilService` (`Math.min(remainingKm, remainingDaysByTime * dailyKm)`). Saat `limitingFactor === 'time'` pada komponen `wearBasis: 'both'` (Oli Mesin, Oli Gardan, Rantai & Gir, Air Radiator, Minyak Rem, Aki, Ban, Oli Shockbreaker Depan), angka yang tampil mengecil (mis. `21 km lagi` padahal `Jarak terpakai` baru `39 / 2.000 km`).
- **Hasil Teknis (`src/modules/oil/OilCalculatorSection.jsx`):**
  - Mengubah `targetMetric` pada mode `Jarak` dari `activeResult.kmUntilService` menjadi `activeResult.remainingKm`.
  - Memperjelas subjudul headline saat `resultUnit === 'km' && isTimeDriven` menjadi `Batas waktu ${remainingDaysDisplay} (${formattedRecDate})`.
  - Mengubah baris detail `Hingga servis` menjadi `<strong>{remainingDaysDisplay}</strong>{isTimeDriven ? ' (batas waktu)' : ''} · sisa {activeResult.remainingKm.toLocaleString('id-ID')} km`.
  - Rumus `oilCalculator.js` dan kontrak `kmUntilService` tidak diubah agar seluruh unit test tetap lulus.
- **Validasi:** `npm test` dan `npm run build` dijalankan sebelum push ke `main`.
