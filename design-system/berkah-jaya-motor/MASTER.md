# Design System Master File — Berkah Jaya Motor Purwokerto

> **Project:** Berkah Jaya Motor Purwokerto (Landing Page UMKM — VIBEIT 2026 UII)
> **Updated:** 2026-12-31
> **Category:** Independent Motorcycle Workshop (UMKM Bengkel Motor)
> **Token files:** `tokens.json` (W3C Design Tokens JSON) & `tokens.css` (`:root` CSS custom properties, sinkron dengan `src/index.css`).

---

## Global Rules

### Color Palette (*Warm-Pine & Bright Orange*)

| Role | Hex | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| Pine (Primary Dark) | `#0f2323` | `--pine` | Hero, Navbar, Footer, kartu gelap, teks di atas permukaan terang & aksen oranye (`5.40:1` kontras) |
| Pine Deep | `#0b1c1b` | `--pine-deep` | Lapisan gelap terdalam / border gelap |
| Pine Elevated | `#18302e` | `--pine-elevated` | Hover permukaan gelap |
| Moss (Secondary Dark) | `#2f3a32` | `--moss` | Seksi `#cek-oli`, Galeri Bengkel, tombol sekunder |
| Olive (Muted Ink) | `#545748` | `--olive` | Teks sekunder di atas permukaan terang |
| Bright Orange (Brand Accent / CTA) | `#f06d2e` | `--peach` / `--brand-mark-accent` | Logo **Seri Poros Terkunci**, tombol CTA utama, pil aktif navbar, titik aksen, penanda hari aktif |
| Copper (Warm Accent Dark) | `#804012` | `--copper` | Aksen tembaga pada permukaan kertas terang (`#faf5ea`), slider fill, badge |
| Walnut (Deep Warm Ink) | `#3f2412` | `--walnut` | Aksen gelap hangat & border sekunder |
| Warm Paper (Primary Light) | `#faf5ea` | `--paper` | Seksi `#info-bengkel`, permukaan kartu baca utama, teks terang di atas gelap |
| Paper Bright | `#fffcf5` | `--paper-bright` | Kartu interaktif (Kalkulator Oli, Asisten AI, Nota Estimasi) |
| Warm Sheet (Secondary Light) | `#eae4d5` | `--sheet` | Seksi `#tentang-bengkel`, `#anatomi`, `#estimasi` |
| Rule / Border | `#c9c0ac` | `--rule` | Garis pemisah & border kartu pada permukaan terang |
| Status Safe | `#3ecf8e` | `--color-status-safe` | Indikator aman perawatan berkala / status buka |
| Status Danger | `#ef4444` | `--color-status-danger` | Indikator redline / sudah saatnya ganti |

### Typography

- **Primary / UI & Heading Font:** `Inter Tight Variable` (`@fontsource-variable/inter-tight`, lisensi `OFL-1.1`, dibundel lokal)
- **Brand / Plaque Display Font:** `Chakra Petch` (`@fontsource/chakra-petch`, lisensi `OFL-1.1`, dibundel lokal — digunakan pada lockup footer dan plakat status `OPEN/CLOSED`)
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` pada angka kilometer, persentase gauge, durasi, dan estimasi rupiah.

### Brand Mark System (**Seri Poros Terkunci**)

- **Komponen:** `src/components/BrandMark.jsx` (`BrandMark` varian `pro` & `flush`, serta `BrandStamp` stempel karet bulat untuk Nota Estimasi).
- **Warna Terpadu:** Seluruh gear & mur aksen pada Navbar (desktop & mobile), Footer, Lanyard, Asisten AI, dan Favicon memakai oranye cerah seragam **`#f06d2e`** dipadukan dengan kunci pas `#faf5ea` di latar gelap `--pine` (`#0f2323`).

### Spacing & Radius Tokens

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--space-xs` | `4px` | Jarak ikon ketat |
| `--space-sm` | `8px` | Celah chip & tombol |
| `--space-md` | `16px` | Padding standar kartu mobile |
| `--space-lg` | `24px` | Padding kartu & seksi |
| `--space-xl` | `32px` | Jarak antar-blok |
| `--space-2xl` | `48px` | Margin seksi |
| `--radius-card` | `12px` | Kartu utama Grid Edition |
| `--radius-control` | `8px` | Input, tab, & tombol kotak |
| `--radius-pill` | `999px` | Navbar kapsul, CTA utama, & chip aksi |

---

## Motion & Mobile Resilience Guidelines

- **GPU-Composited Motion:** Animasi transisi panel (Navbar mobile, Asisten AI, Pesan WA, `FoldPanel`) dan *scroll choreography* menggunakan `transform`, `opacity`, dan `clip-path` tanpa mengubah layout.
- **Resilient 3D Rendering:** Hero Meja Kerja 3D (`benchScene.js`) dan Anatomi Motor 3D (`studio.js`) memakai pemuatan gambar aman, polifil `roundRect`, fallback pembuatan `WebGLRenderer` (`antialias: false`), penyesuaian shadow map di layar mobile, serta fallback `RoomEnvironment` apabila HDR gagal dimuat.
- **Konsistensi Pengalaman Mobile:** Animasi inti, transisi panel, dan 3D tetap aktif di seluruh perangkat mobile yang mendukung WebGL sehingga pengguna (termasuk perangkat dengan mode hemat baterai / pengaturan animasi OS berbeda) tetap menerima pengalaman interaktif penuh, dengan fallback 2D otomatis khusus bila WebGL benar-benar tidak didukung.

---

## Pre-Delivery Checklist

- [x] Logo & seluruh aksen oranye seragam cerah (`#f06d2e`) dengan rasio kontras WCAG AA (`>= 4.5:1`)
- [x] Ikon konsisten dari `lucide-react` & SVG kustom `BrandMark` (tanpa emoji sebagai ikon)
- [x] Target sentuh mobile minimal `44×44px` & ukuran input mobile minimal `16px`
- [x] Fokus keyboard `:focus-visible` jelas pada semua tombol & tautan
- [x] Responsif bebas *horizontal scroll* pada `360×740`, `390×844`, `768×1024`, dan `1440×900`
- [x] Disclaimer edukasi & estimasi gambaran biaya tampil jelas pada Anatomi, Perawatan, Estimasi, dan Footer
