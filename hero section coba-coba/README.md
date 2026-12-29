# Hero section coba-coba

Prototipe hero Berkah Jaya Motor dengan latar metal putih, stiker perkakas, dan transisi roda gigi menuju Studio Anatomi. Stiker jatuh saat halaman terbuka, bisa ditarik atau dilempar, lalu kembali ke susunan awal.

## Jalankan demo

```sh
cd "hero section coba-coba"
npm ci
npm run dev
```

`npm run build` menghasilkan build produksi. Demo memakai pratinjau Studio Anatomi serta titik tujuan tombol servis dan info bengkel.

## Pakai di halaman utama

`src/components/Hero.jsx`, `stickerMotion.js`, dan `stickerHero.css` berisi implementasi hero. Direktori `stiker` berisi 16 PNG perkakas transparan dan latar brushed metal. Pertahankan susunan direktori saat memindahkan file agar seluruh impor aset tetap berfungsi.

Hero menerima `workshop` dan `liveStatus` dari halaman utama. Letakkan section `#anatomi` tepat sesudah hero dan sediakan section `#estimasi` serta `#info-bengkel`. Untuk integrasi, gunakan dependensi Matter.js dan Bricolage Grotesque dari `package.json`. Kecualikan `.tool-hero` dari aturan global padding section agar bagian sticky menempel di atas viewport. Jika tab Perawatan otomatis menarik halaman ke bawah saat dimuat, gulirkan daftar tab secara horizontal melalui container tab.
