# THIRD_PARTY_NOTICES.md

Dokumen ini mencatat atribusi lisensi perangkat lunak, kode antarmuka hasil adaptasi, font, paket NPM, asal-usul media & aset visual, serta sumber data referensi yang digunakan pada situs **Berkah Jaya Motor Purwokerto** (Tim Zhangg bebas katanya, VIBEIT 2026 UII).

## 1. Kode UI & Utilitas Hasil Adaptasi (MIT License)

| File di Repositori | Asal / Referensi | Lisensi | Keterangan Adaptasi |
| --- | --- | --- | --- |
| `src/components/ui/LanyardBadge.jsx` | `@kedhareswer/lanyard-badge` (21st.dev) | MIT | Disesuaikan ke palet Warm-Pine & Bright Orange (`#0f2323` / `#f06d2e`), fisika Verlet unclipped (`src/utils/lanyardPhysics.js`), jeda otomatis di luar layar, dan dukungan interaksi sentuh mobile. |
| `src/components/ui/FilterGrid.jsx` | `@ddoemonn` / `interior.dev` `filter-grid` (21st.dev) | MIT | Disesuaikan ke palet bengkel, chip spring `layoutId`, ekspor `FilterGridChips`, serta opsi `hideChips`/`autoHeight`. |
| `src/utils/liquidGlass.js` | `ybouane/liquidglass` | MIT | Terinspirasi dari efek refraksi *liquid glass*, dioptimalkan ke filter SVG ringan dengan fallback CSS otomatis. |

### Teks Lisensi MIT

```text
MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 2. Font (SIL Open Font License 1.1)

Seluruh font dibundel secara lokal melalui Fontsource dan berlisensi **SIL Open Font License 1.1 (`OFL-1.1`)**, sehingga bebas digunakan untuk kebutuhan komersial maupun repositori publik.

| Paket | Versi Terpasang | Status |
| --- | --- | --- |
| `@fontsource-variable/inter-tight` | `^6.0.1` | Aktif (tipografi utama UI & heading) |
| `@fontsource/chakra-petch` | `^6.0.1` | Aktif (display brand & plakat status) |
| `@fontsource-variable/sometype-mono` | `^6.0.0` | Terpasang di `package.json` |
| `@fontsource-variable/eb-garamond` | `^6.0.0` | Terpasang di `package.json` (cadangan) |
| `@fontsource-variable/geist` | `^6.0.0` | Terpasang di `package.json` (cadangan) |
| `@fontsource/silkscreen` | `^6.0.0` | Terpasang di `package.json` (cadangan) |

## 3. Paket NPM (Dependencies & DevDependencies)

| Paket | Versi (`package.json`) | Lisensi | Fungsi |
| --- | --- | --- | --- |
| `react` | `^19.1.0` | MIT | Pustaka antarmuka pengguna |
| `react-dom` | `^19.1.0` | MIT | Renderer DOM React |
| `three` | `^0.174.0` | MIT | Engine WebGL / 3D untuk Hero Meja Kerja & Anatomi Motor |
| `motion` | `^15.0.3` | MIT | Animasi UI, transisi spring, dan `AnimatePresence` |
| `matter-js` | `^0.20.0` | MIT | Utilitas simulasi fisika 2D (`src/utils/workshopPhysics.js`) |
| `lucide-react` | `^0.511.0` | ISC | Ikon antarmuka vektor |
| `tailwindcss` | `^4.1.7` | MIT | Utilitas styling CSS |
| `@tailwindcss/vite` | `^4.1.7` | MIT | Integrasi Tailwind CSS v4 untuk Vite |
| `vite` | `^6.3.5` | MIT | Dev server dan bundler produksi |
| `@vitejs/plugin-react` | `^4.4.1` | MIT | Plugin React untuk Vite |

## 4. Asal-Usul Media & Aset Visual

| Kategori | Daftar / Lokasi Aset | Sumber & Keterangan |
| --- | --- | --- |
| Foto asli bengkel | `public/tur/story/bjm-1774.webp`, `bjm-1777.webp`, `bjm-1782.webp`, `bjm-1784.webp`, `bjm-galeri-01-hub.webp`, `bjm-galeri-07-mesin.webp`, `bjm-lanyard-real.webp`, `public/tur/bjm-trail/01.webp` s.d. `11.webp` | Didokumentasikan langsung di **Berkah Jaya Motor Purwokerto** atas izin pemilik (**Mas Febri Falantin**). |
| Mesh 3D prosedural, tekstur kanvas & SVG kustom | `src/modules/anatomy/*`, `tools/anatomy/*`, `src/components/benchScene.js`, `src/components/BrandMark.jsx`, `public/berkah.svg`, `public/wheel.svg`, `public/wrench.svg`, `public/wrench-hover.svg`, `public/anatomy/collection/*`, `public/tur/bench.webp`, `public/tur/walnut.webp`, `public/tur/disc.webp` | Geometri 3D prosedural, sistem logo **Seri Poros Terkunci**, aset pratinjau 2D/thumbnail anatomi, serta tekstur meja kerja yang dibangun langsung di dalam proyek oleh tim. |
| Pencahayaan studio 3D | `public/anatomy/studio.hdr`, `public/anatomy/studio-lite.hdr`, dan `RoomEnvironment` bawaan Three.js | Pencahayaan lingkungan studio untuk pantulan PBR 3D, dilengkapi fallback otomatis `RoomEnvironment` bawaan Three.js (MIT). |

## 5. Sumber Data & Literatur Teknis

Data pemilihan 12 model motor populer Indonesia, informasi komponen anatomi, dan jadwal perawatan berkala disusun dengan mengacu pada:

* **Asosiasi Industri Sepeda Motor Indonesia (AISI)** — Statistik distribusi domestik sepeda motor Indonesia (2024–2025).
* **Badan Pusat Statistik (BPS) / Polri** — Data perkembangan jumlah kendaraan bermotor menurut jenis di Indonesia (2024–2025).
* **Jurnal Ilmiah Teknik Otomotif Indonesia** — *Globe: Publikasi Ilmu Teknik, Teknologi Kebumian, Ilmu Perkapalan* (Faadhilah et al., 2025); *Jurnal Rekayasa Energi dan Mekanika (JREM)* Itenas (Yeni, Supriyatna, & Haryana, 2024); *MOTIVECTION: Journal of Mechanical, Electrical and Industrial Engineering* (2021); serta karya ilmiah perawatan berkala CVT & injeksi (Politeknik Negeri Bali; Universitas Ivet).
* **Buku Pedoman Pemilik & Servis Resmi Pabrikan** (AHM, YIMM, SIS, KMI) serta validasi lapangan mekanik **Berkah Jaya Motor Purwokerto**.
