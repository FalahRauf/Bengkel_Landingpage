/**
 * SINGLE SOURCE OF TRUTH — Identitas & Data Operasional Bengkel
 *
 * Identitas, alamat, jam buka, kontak, & tautan lokasi mengikuti listing Google Maps resmi:
 * Berkah Jaya Motor Purwokerto (https://maps.app.goo.gl/AE18BunEBpW2HaMK8).
 * Catatan: kisaran tarif pada src/data/services.js tetap diberi label Estimasi Gambaran Umum
 * sampai dikonfirmasi langsung oleh mekanik/pemilik.
 */
export const workshop = {
  isSampleData: false,
  verificationStatus: 'TERVERIFIKASI', // 'GAMBARAN_UMUM' | 'TERVERIFIKASI'
  brandName: 'Berkah Jaya Motor Purwokerto',
  shortName: 'Berkah Jaya Motor',
  ownerName: 'Mas Febri Falantin',
  establishedYear: 2020,
  experienceSummary: '5 tahun pengalaman mekanik sepeda motor (termasuk 2–3 tahun di bengkel resmi Yamaha)',
  mostHandledNote: 'Menerima semua jenis motor (matic, bebek, maupun sport), dengan mayoritas servis harian motor matic.',
  get about() {
    return `${this.shortName} hadir sejak ${this.establishedYear} di ${this.area}, dengan pengalaman dan keahlian ${this.ownerName} di bidang mekanik. Berbekal pengalaman lebih dari 5 tahun, termasuk sebagai mekanik bengkel resmi Yamaha, kami siap memberikan layanan servis dan perawatan motor yang teliti, transparan, dan terpercaya. Kepuasan pelanggan serta kondisi motor Anda selalu menjadi prioritas kami.`
  },
  tagline: 'Servis kecil, tambal ban, hingga servis besar turun mesin untuk matic & manual — dikelola mekanik berpengalaman sejak 2020.',
  area: 'Arcawinangun, Purwokerto Timur',
  whatsappNumber: '62812959777',
  phoneDisplay: '0812-959-777',
  backupWhatsappNumber: '6287778683072',
  backupPhoneDisplay: '+62 877-7868-3072',
  whatsappContacts: [
    {
      id: 'business',
      label: 'WA Bisnis',
      sublabel: 'Nomor utama bengkel',
      whatsappNumber: '62812959777',
      phoneDisplay: '0812-959-777',
      isPrimary: true,
    },
    {
      id: 'owner',
      label: 'WA Pemilik (Cadangan)',
      sublabel: 'Kontak langsung Mas Febri',
      whatsappNumber: '6287778683072',
      phoneDisplay: '+62 877-7868-3072',
      isPrimary: false,
    },
  ],
  address: 'Jl. Senopati, Arcawinangun, Kec. Purwokerto Timur, Kab. Banyumas, Jawa Tengah 53113',
  landmark: 'Ruas Jl. Senopati (sekitar Jembatan Kali Pelus / arah Dukuhwaluh & UMP)',
  mapsUrl: 'https://maps.app.goo.gl/AE18BunEBpW2HaMK8',
  mapEmbedUrl: 'https://www.google.com/maps?q=-7.415301,109.264709&z=17&hl=id&output=embed',
  streetViewEmbedUrl: 'https://www.google.com/maps/embed?pb=!4v1798558720180!6m8!1m7!1sXOIxHQ5iBB-8Q7gL9RkFCw!2m2!1d-7.415142346623123!2d109.2646876124961!3f179.36490049436736!4f1.513911216614872!5f1.9587109090973311',
  instagramUrl: '',
  timezone: 'Asia/Jakarta',
  // Jadwal 0 = Minggu ... 6 = Sabtu (buka setiap hari 08.00 – 17.00 WIB)
  hours: {
    0: { open: '08:00', close: '17:00' },
    1: { open: '08:00', close: '17:00' },
    2: { open: '08:00', close: '17:00' },
    3: { open: '08:00', close: '17:00' },
    4: { open: '08:00', close: '17:00' },
    5: { open: '08:00', close: '17:00' },
    6: { open: '08:00', close: '17:00' },
  },
  hoursSummary: [
    { days: 'Setiap Hari (Senin – Minggu)', time: '08.00 – 17.00 WIB' },
  ],
  crowdPattern: [
    { window: '08.00 – 11.00', level: 'lengang', percent: 32, note: 'Waktu nyaman untuk servis rutin, cek injeksi, atau ganti oli tanpa antre panjang.' },
    { window: '11.00 – 14.00', level: 'sedang', percent: 60, note: 'Arus kedatangan stabil menjelang dan selepas jam makan siang.' },
    { window: '14.00 – 17.00', level: 'ramai', percent: 85, note: 'Cukup padat menjelang sore, disarankan kirim pesan WA terlebih dahulu.' },
  ],
  commitments: [
    {
      icon: 'shield-check',
      title: 'Konfirmasi Sebelum Ganti Part',
      description: 'Part tambahan hanya diganti setelah disetujui.',
    },
    {
      icon: 'receipt-text',
      title: 'Rincian Jelas & Nota Berstempel',
      description: 'Biaya jasa dan part dipisah sejak awal, dilengkapi nota berstempel resmi bengkel.',
    },
    {
      icon: 'package-check',
      title: 'Transparansi Komponen Bekas',
      description: 'Part lama bisa dilihat atau dibawa pulang.',
    },
    {
      icon: 'messages-square',
      title: 'Ramah untuk Pengguna Awam',
      description: 'Bebas tanya pakai bahasa sehari-hari.',
    },
  ],
  paymentMethods: ['Tunai (Cash)', 'Transfer Bank'],
  paymentNote: 'QRIS belum tersedia. Bayar di bengkel setelah servis selesai, lengkap dengan nota resmi berstempel.',
  faqs: [
    {
      category: 'Pengerjaan',
      question: 'Apakah harus booking dulu atau bisa langsung datang?',
      answer: 'Anda bisa langsung datang (walk-in) pukul 08.00 – 17.00 WIB, buka setiap hari. Untuk menghemat waktu saat jam ramai sore atau cek ketersediaan spare part tertentu, disarankan kirim ringkasan dari halaman ini ke WhatsApp terlebih dahulu.',
    },
    {
      category: 'Biaya & Bayar',
      question: 'Apakah estimasi biaya di website sudah harga final?',
      answer: 'Angka di website sekadar estimasi gambaran biaya supaya Anda bisa berjaga-jaga menyiapkan anggaran perawatan atau perbaikan. Harga akhir dapat berbeda menyesuaikan bagian yang diganti, jenis perbaikan, serta situasi dan kondisi motor setelah dicek mekanik, dan selalu dikonfirmasi terlebih dahulu sebelum dikerjakan.',
    },
    {
      category: 'Pengerjaan',
      question: 'Motor jenis apa saja yang bisa diservis?',
      answer: 'Melayani semua jenis motor (matic, bebek, maupun sport/manual), dengan mayoritas servis harian motor matic. Pengerjaan mencakup servis kecil (ganti oli, rem, CVT, shockbreaker, cek kelistrikan), tambal ban tubeless maupun ban dalam (tube-type) serta isi angin, diagnosa injeksi, hingga servis besar turun mesin.',
    },
    {
      category: 'Pengerjaan',
      question: 'Apa bedanya servis kecil dan servis besar (turun mesin), dan apakah bisa ditunggu?',
      answer: 'Servis kecil mencakup perawatan dan perbaikan komponen ringan seperti rem, CVT, shockbreaker, ganti oli, serta cek kelistrikan dengan kisaran mulai Rp50.000 – Rp100.000-an tergantung bagian yang dibenerin atau diganti — umumnya bisa ditunggu. Servis besar (turun mesin/overhaul) membongkar mesin secara menyeluruh untuk mengganti sparepart internal seperti piston, ring, klep, dan paking dengan estimasi bisa sampai Rp1.000.000+ tergantung kerusakan; kadang bisa ditunggu, tetapi rata-rata motor ditinggal agar pengerjaan lebih teliti.',
    },
    {
      category: 'Pengerjaan',
      question: 'Apakah melayani tambal ban dan isi angin?',
      answer: 'Ya, tersedia tambal ban tubeless (tambal cacing/luar) maupun tambal ban dalam (tube-type/ban biasa) mulai Rp15.000 – Rp20.000, serta layanan cek tekanan dan isi angin ban.',
    },
    {
      category: 'Biaya & Bayar',
      question: 'Metode pembayaran apa saja yang tersedia, dan apakah dapat nota?',
      answer: 'Pembayaran dilakukan di bengkel setelah pengerjaan selesai dan disetujui. Tersedia Tunai (Cash) dan Transfer Bank — untuk saat ini QRIS belum tersedia. Setiap servis dilengkapi nota resmi berstempel bengkel agar rincian biaya dan riwayat perawatan tercatat rapi.',
    },
    {
      category: 'Pengerjaan',
      question: 'Apakah hasil cek anatomi dan kalkulator oli bisa dijadikan patokan pasti?',
      answer: 'Kedua fitur tersebut adalah panduan edukasi dan perkiraan awal agar Anda lebih siap sebelum datang. Kondisi nyata komponen tetap dipastikan oleh mekanik di bengkel.',
    },
    {
      category: 'Pengerjaan',
      question: 'Apakah suku cadang bekas yang diganti boleh diminta?',
      answer: 'Boleh. Sampaikan ke mekanik sebelum pengerjaan dimulai agar part bekas disimpan dan dapat Anda lihat atau bawa pulang.',
    },
  ],
}
