# THIRD_PARTY_NOTICES.md

Dokumen ini mencatat atribusi lisensi perangkat lunak, kode antarmuka hasil adaptasi, font, paket NPM, asal-usul aset media, serta disclaimer merek dagang yang digunakan pada situs **Berkah Jaya Motor Purwokerto** (Tim Zhangg bebas katanya, VIBEIT 2026 UII).

## 1. Kode UI & Utilitas Hasil Adaptasi (MIT License)

| File di Repositori | Asal / Referensi | Lisensi | Keterangan Adaptasi |
| --- | --- | --- | --- |
| `src/components/ui/LanyardBadge.jsx` | `@kedhareswer/lanyard-badge` (21st.dev) | MIT | Disesuaikan ke palet monokrom Grid Edition, optimasi fisika Verlet, jeda otomatis di luar layar, dan dukungan interaksi sentuh mobile. |
| `src/components/ui/FilterGrid.jsx` | `@ddoemonn` / `interior.dev` `filter-grid` (21st.dev) | MIT | Disesuaikan ke palet monokrom, chip spring `layoutId`, ekspor `FilterGridChips`, opsi `hideChips`/`autoHeight`, dan dukungan `prefers-reduced-motion`. |
| `src/utils/liquidGlass.js` | `ybouane/liquidglass` | MIT | Terinspirasi dari efek refraksi *liquid glass*, dioptimalkan ke filter SVG 2-node tunggal dengan fallback CSS ringan otomatis. |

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
| `@fontsource-variable/inter-tight` | `6.0.1` (`^6.0.1`) | Aktif |
| `@fontsource-variable/sometype-mono` | `6.0.0` (`^6.0.0`) | Aktif |
| `@fontsource/chakra-petch` | `6.0.1` (`^6.0.1`) | Aktif |
| `@fontsource-variable/eb-garamond` | `6.0.0` (`^6.0.0`) | Terpasang di `package.json` (saat ini tidak digunakan) |
| `@fontsource-variable/geist` | `6.0.0` (`^6.0.0`) | Terpasang di `package.json` (saat ini tidak digunakan) |
| `@fontsource/silkscreen` | `6.0.0` (`^6.0.0`) | Terpasang di `package.json` (saat ini tidak digunakan) |

## 3. Paket NPM (Dependencies & DevDependencies)

| Paket | Versi (`package.json`) | Lisensi | Fungsi |
| --- | --- | --- | --- |
| `react` | `^19.1.0` | MIT | Pustaka antarmuka pengguna |
| `react-dom` | `^19.1.0` | MIT | Renderer DOM React |
| `three` | `^0.174.0` | MIT | Engine WebGL / 3D untuk Anatomi Motor |
| `matter-js` | `^0.20.0` | MIT | Simulasi fisika 2D interaktif pada galeri |
| `motion` | `^15.0.3` | MIT | Animasi UI dan transisi spring |
| `lucide-react` | `^0.511.0` | ISC | Ikon antarmuka |
| `tailwindcss` | `^4.1.7` | MIT | Utilitas styling CSS |
| `@tailwindcss/vite` | `^4.1.7` | MIT | Integrasi Tailwind CSS v4 untuk Vite |
| `vite` | `^6.3.5` | MIT | Dev server dan bundler produksi |
| `@vitejs/plugin-react` | `^4.4.1` | MIT | Plugin React untuk Vite |

## 4. Asal-Usul Media & Aset Visual

| Kategori | Daftar / Lokasi Aset | Sumber & Lisensi |
| --- | --- | --- |
| Foto asli bengkel | `public/tur/story/bjm-1774.webp`, `public/tur/story/bjm-1777.webp`, `public/tur/story/bjm-1782.webp`, `public/tur/story/bjm-1784.webp`, `public/tur/story/bjm-lanyard-real.webp`, `public/tur/bjm-trail/01.webp` s.d. `11.webp` | Didokumentasikan langsung di Berkah Jaya Motor Purwokerto atas izin pemilik (Mas Febri Falantin). |
| Ilustrasi visual berbantuan AI | `src/assets/tur/*`, `public/tur/story/bjm-story-service.webp`, `public/tur/story/bjm-story-parts.webp`, `public/tur/bjm-trail/12.webp`, `public/anatomy/collection/*` | Dibuat menggunakan alat bantu AI (Google Flow / Nano Banana / ImageGen) sesuai ketentuan VIBEIT 2026 Guidebook Bagian 04 #3. |
| Mesh 3D prosedural & SVG kustom | `src/modules/anatomy/*`, `tools/anatomy/*`, `public/berkah.svg`, `public/wheel.svg`, `public/wrench.svg`, `public/wrench-hover.svg` | Dibuat dan ditulis langsung di dalam repositori ini oleh tim. |
| Environment HDR *(menunggu verifikasi)* | `public/anatomy/studio.hdr`, `public/anatomy/studio-lite.hdr` | Asal file HDR sedang diverifikasi. Disiapkan opsi penggantian ke `RoomEnvironment` prosedural bawaan Three.js bila sumber tidak dapat dibuktikan berlisensi terbuka. |

## 5. Disclaimer Merek Dagang (Trademark Disclaimer)

Nama merek dan model sepeda motor yang disebutkan di situs ini (termasuk namun tidak terbatas pada **Honda**, **Yamaha**, **Suzuki**, **Kawasaki**, **BeAT**, **Scoopy**, **Vario**, **NMAX**, **Mio**, **Supra X**, **MX King**, **CB150R**, **Vixion**, **Satria F150**, **KLX 150**, dan nama produk terkait lainnya) adalah merek dagang milik masing-masing pemilik merek. Seluruh penyebutan hanya digunakan untuk tujuan **identifikasi referensi dan edukasi perawatan sepeda motor** serta tidak menyatakan afiliasi resmi maupun dukungan dari produsen terkait.
