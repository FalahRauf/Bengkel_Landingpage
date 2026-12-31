import { oilSchedules } from './oilSchedule.js'

/**
 * Katalog Paket Servis, Layanan Spesialis Injeksi & Perbaikan (Data Gambaran Umum)
 *
 * Pemisahan peran:
 * - Seksi 02 (`maintenanceSchedule.js`): jadwal perawatan berkala preventif per komponen.
 * - Seksi 03 (`services.js`): paket servis komplet, spesialis injeksi/ECU, perbaikan mesin,
 *   kaki-kaki, kelistrikan, serta inspeksi & penanganan khusus.
 *
 * STATUS: GAMBARAN_UMUM - estimasi gambaran biaya untuk membantu pengguna berjaga-jaga
 * menyiapkan anggaran perawatan/perbaikan. Biaya akhir menyesuaikan bagian yang diganti,
 * jenis perbaikan, serta kondisi fisik motor setelah diperiksa mekanik.
 */
export const serviceCategories = [
  { id: 'harian', label: 'Servis Ringan' },
  { id: 'ban-kaki', label: 'Ban & Kaki' },
  { id: 'mesin-listrik', label: 'Mesin & Kelistrikan' },
  { id: 'all', label: 'Semua' },
]

export const services = [
  {
    id: 'paket-tune-up',
    category: 'harian',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Servis Kecil / Ringan',
    name: 'Servis Kecil / Ringan (Oli, Rem, CVT & Kelistrikan)',
    durationMinutes: 45,
    durationLabel: '~30-60 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 50000,
    serviceFeeMax: 100000,
    description: 'Perawatan rutin dan perbaikan ringan harian seperti ganti oli, setel rem, cek CVT atau rantai, cek shockbreaker, busi, filter udara, dan kelistrikan dasar. Tidak perlu pilih jasa rem/CVT terpisah kecuali ada keluhan khusus.',
    symptomHint: 'Perawatan rutin harian agar motor tetap enteng, aman, dan nyaman dipakai.',
    partOptions: [
      { id: 'jasa-saja', label: 'Jasa Servis Kecil / Ringan', priceMin: 0, priceMax: 0 },
      { id: 'plus-oli-ringan', label: 'Servis Kecil + Oli / Part Ringan', priceMin: 50000, priceMax: 150000 },
    ],
  },
  {
    id: 'paket-cvt-anti-gredek',
    category: 'harian',
    vehicleTypes: ['matic'],
    shortName: 'Servis CVT Matic',
    name: 'Servis CVT & Atasi Gredek (Khusus Matic)',
    durationMinutes: 45,
    durationLabel: '~45 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 40000,
    serviceFeeMax: 80000,
    description: 'Bongkar dan pembersihan total area CVT, pemeriksaan roller, V-belt, rumah roller, dan kampas ganda untuk mengatasi tarikan awal bergetar.',
    symptomHint: 'Tarikan awal bergetar (gredek), selip di tanjakan, atau bunyi decit dari box CVT.',
    partOptions: [
      { id: 'bersih-setting', label: 'Bersih Total & Setting CVT', priceMin: 0, priceMax: 0 },
      { id: 'plus-anti-gredek', label: 'Plus Ganti Part Aus (Roller / V-Belt / Kampas)', priceMin: 150000, priceMax: 450000 },
    ],
  },
  {
    id: 'servis-injeksi-tb',
    category: 'harian',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Servis Injeksi & Throttle Body',
    name: 'Servis Injeksi & Bersih Throttle Body',
    durationMinutes: 50,
    durationLabel: '~45-60 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 60000,
    serviceFeeMax: 125000,
    description: 'Pembersihan throttle body, semprotan injektor, pengecekan busi dan filter udara, serta pemeriksaan indikator injeksi agar pembakaran kembali bersih.',
    symptomHint: 'Tarikan berat, brebet saat buka gas, susah hidup pagi hari, atau BBM terasa boros.',
    partOptions: [
      { id: 'bersih-tb-injeksi', label: 'Bersih Throttle Body & Cek Injeksi', priceMin: 0, priceMax: 0 },
      { id: 'plus-busi-filter', label: 'Plus Infus Injektor & Busi / Filter Udara', priceMin: 65000, priceMax: 140000 },
    ],
  },
  {
    id: 'servis-rem-ganti-kampas',
    category: 'harian',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Servis Rem & Kampas',
    name: 'Servis Rem, Bersih Kaliper & Ganti Kampas',
    durationMinutes: 30,
    durationLabel: '~20-35 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 20000,
    serviceFeeMax: 50000,
    description: 'Pembersihan kaliper atau tromol, pelumasan pin rem, penyetelan jarak main tuas/pedal, serta penggantian kampas atau minyak rem bila sudah aus.',
    symptomHint: 'Rem berdecit, tuas rem terasa dalam, kurang pakem, atau roda terasa seret.',
    partOptions: [
      { id: 'bersih-setel-rem', label: 'Jasa Bersih & Setel Rem', priceMin: 0, priceMax: 0 },
      { id: 'plus-kampas-minyak', label: 'Plus Ganti Kampas / Minyak Rem', priceMin: 35000, priceMax: 95000 },
    ],
  },
  {
    id: 'tambal-ban-isi-angin',
    category: 'ban-kaki',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Tambal Ban & Isi Angin',
    name: 'Tambal Ban (Tubeless & Ban Dalam) + Isi Angin',
    durationMinutes: 15,
    durationLabel: '~10-20 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 15000,
    serviceFeeMax: 20000,
    description: 'Tambal ban tubeless (tambal luar/cacing) maupun tambal ban dalam (tube-type / ban biasa) untuk semua jenis motor, plus cek tekanan dan isi angin ban.',
    symptomHint: 'Ban kempes, tertusuk paku, bocor halus, atau butuh cek dan tambah angin ban.',
    partOptions: [
      { id: 'tambal-tubeless', label: 'Tambal Ban Tubeless + Isi Angin', priceMin: 0, priceMax: 0 },
      { id: 'tambal-ban-dalam', label: 'Tambal Ban Dalam (Tube-Type) + Isi Angin', priceMin: 0, priceMax: 0 },
      { id: 'ganti-ban-dalam', label: 'Ganti Ban Dalam Baru + Pasang', priceMin: 25000, priceMax: 60000 },
    ],
  },
  {
    id: 'rebuild-shock-depan',
    category: 'ban-kaki',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Servis Shockbreaker Depan',
    name: 'Servis Shockbreaker Depan (Seal & Oli Shock)',
    durationMinutes: 60,
    durationLabel: '~60 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 50000,
    serviceFeeMax: 120000,
    description: 'Pembongkaran tabung shock depan, pembersihan komponen dalam, penggantian seal bocor, serta kuras dan takar ulang oli shock sepasang.',
    symptomHint: 'Shock depan rembes oli, bantingan terlalu keras, atau sering mentok di jalan rusak.',
    partOptions: [
      { id: 'kuras-oli-shock', label: 'Kuras & Ganti Oli Shock Saja', priceMin: 25000, priceMax: 50000 },
      { id: 'seal-oli-shock', label: 'Ganti Seal + Oli Shock Sepasang', priceMin: 65000, priceMax: 130000 },
    ],
  },
  {
    id: 'kaki-kaki-handling',
    category: 'ban-kaki',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Komstir, Laher & Bushing',
    name: 'Perbaikan Komstir, Laher Roda & Bushing',
    durationMinutes: 60,
    durationLabel: '~60 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 35000,
    serviceFeeMax: 85000,
    description: 'Penyetelan atau penggantian komstir, laher (bearing) roda, serta bushing swing arm atau engine mounting agar pengendalian motor kembali stabil.',
    symptomHint: 'Setang terasa kaku/bunyi tek-tek, roda oleng, atau bagian belakang geol saat menikung.',
    partOptions: [
      { id: 'setel-laher', label: 'Setel Komstir / Ganti Laher Roda', priceMin: 35000, priceMax: 95000 },
      { id: 'komstir-bushing', label: 'Ganti Komstir Set / Bushing Mounting', priceMin: 90000, priceMax: 210000 },
    ],
  },
  {
    id: 'perbaikan-kelistrikan-spul',
    category: 'mesin-listrik',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Kelistrikan, Aki & Starter',
    name: 'Cek & Perbaikan Kelistrikan, Aki, Spul & Starter',
    durationMinutes: 60,
    durationLabel: '~45-90 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 35000,
    serviceFeeMax: 100000,
    description: 'Pelacakan kabel korsleting, pengecekan aki dan sistem pengisian spul/kiprok, perbaikan soket spul, hingga servis dinamo dan arang starter.',
    symptomHint: 'Aki cepat tekor, starter hanya bunyi cetek, lampu mati, atau muncul kode error kelistrikan.',
    partOptions: [
      { id: 'cek-starter', label: 'Cek Kelistrikan / Ganti Arang Starter', priceMin: 25000, priceMax: 75000 },
      { id: 'soket-kiprok', label: 'Perbaikan Soket Spul / Urut Kabel / Kiprok', priceMin: 80000, priceMax: 300000 },
    ],
  },
  {
    id: 'atasi-overheat-waterpump',
    category: 'mesin-listrik',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    requiresLiquidCooling: true,
    shortName: 'Overheat & Radiator',
    name: 'Atasi Overheat, Radiator & Seal Water Pump',
    durationMinutes: 120,
    durationLabel: '~2 jam',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 100000,
    serviceFeeMax: 200000,
    description: 'Pemeriksaan sistem pendingin radiator, penggantian mechanical seal water pump yang bocor, serta kuras dan isi ulang cairan coolant.',
    symptomHint: 'Suhu mesin cepat naik, air radiator cepat habis, atau oli berubah keruh seperti kopi susu.',
    partOptions: [
      { id: 'cek-kuras-coolant', label: 'Cek Radiator & Kuras Coolant', priceMin: 45000, priceMax: 90000 },
      { id: 'ganti-seal-wp', label: 'Ganti Seal Water Pump + Coolant & Oli', priceMin: 150000, priceMax: 320000 },
    ],
  },
  {
    id: 'konsultasi-cek-keluhan',
    category: 'mesin-listrik',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    isConsultation: true,
    shortName: 'Cek Keluhan di Bengkel',
    name: 'Cek Keluhan Langsung di Bengkel (Belum Yakin Rusaknya)',
    durationMinutes: 20,
    durationLabel: '~15-30 menit',
    waitTag: 'Bisa ditunggu',
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 0,
    serviceFeeMax: 0,
    description: 'Pemeriksaan fisik awal langsung bersama mekanik untuk motor yang gejalanya belum jelas, atau pengecekan menyeluruh sebelum perjalanan jauh.',
    symptomHint: 'Motor terasa tidak beres tapi belum tahu komponen mana yang perlu diperbaiki.',
    partOptions: [
      { id: 'cek-awal', label: 'Pemeriksaan Awal Bersama Mekanik', priceMin: 0, priceMax: 0 },
      { id: 'checkup-perjalanan', label: 'General Check-Up Sebelum Perjalanan Jauh', priceMin: 50000, priceMax: 100000 },
    ],
  },
  {
    id: 'top-overhaul',
    category: 'mesin-listrik',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Turun Mesin Atas',
    name: 'Servis Besar Ringan / Turun Mesin Atas (Top Overhaul)',
    durationMinutes: 300,
    durationLabel: '4-8 jam',
    waitTag: 'Umumnya ditinggal',
    isMultiDay: true,
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 200000,
    serviceFeeMax: 350000,
    description: 'Pembongkaran kepala silinder untuk pembersihan kerak tebal, skir klep, ganti seal klep, dan paking atas tanpa membelah mesin bawah.',
    symptomHint: 'Kompresi lemah, susah hidup, suara mesin atas kasar, atau keluar asap tipis saat pagi.',
    partOptions: [
      { id: 'paking-seal-klep', label: 'Jasa + Paking & Seal Klep', priceMin: 150000, priceMax: 350000 },
      { id: 'plus-keteng', label: 'Dengan Ganti Rantai Keteng / Tensioner', priceMin: 300000, priceMax: 550000 },
    ],
  },
  {
    id: 'full-overhaul',
    category: 'mesin-listrik',
    vehicleTypes: ['matic', 'bebek', 'sport'],
    shortName: 'Turun Mesin Total',
    name: 'Servis Besar / Turun Mesin Total (Full Overhaul)',
    durationMinutes: 0,
    durationLabel: '1-3 hari',
    waitTag: 'Rata-rata ditinggal',
    isMultiDay: true,
    priceStatus: 'GAMBARAN_UMUM',
    serviceFeeMin: 350000,
    serviceFeeMax: 600000,
    description: 'Pembongkaran mesin menyeluruh (turun mesin) untuk penggantian sparepart internal seperti piston set, ring seher, stang seher, klep, laher kruk as, dan paking lengkap. Melayani matic maupun manual; rata-rata motor ditinggal agar pengerjaan teliti.',
    symptomHint: 'Asap putih pekat, bunyi ketukan keras di mesin bawah, atau mesin macet akibat telat oli.',
    partOptions: [
      { id: 'overhaul-110-125', label: 'Motor Matic / Bebek (Estimasi Total ~Rp1 Jt+)', priceMin: 450000, priceMax: 850000 },
      { id: 'overhaul-150-160', label: 'Motor 150cc+ / Kerusakan Berat', priceMin: 800000, priceMax: 1800000 },
    ],
  },
]

export function isServiceAvailableForVehicle(svc, vehicleType, modelId) {
  if (!svc || !Array.isArray(svc.vehicleTypes) || !svc.vehicleTypes.includes(vehicleType)) {
    return false
  }
  if (svc.requiresLiquidCooling) {
    const schedule = oilSchedules[vehicleType] || oilSchedules.matic
    const model = schedule.models.find((m) => m.id === modelId) || schedule.models[0]
    if (model?.liquidCooled === false) return false
  }
  return true
}

export const sparePartCatalog = [
  { id: 'part-oli', category: 'Oli & Cairan', name: 'Oli Mesin (Matic / Bebek / Sport)', note: 'Beragam tingkat kekentalan' },
  { id: 'part-coolant', category: 'Oli & Cairan', name: 'Coolant & Seal Water Pump', note: 'Motor berpendingin cairan' },
  { id: 'part-kampas', category: 'Rem & Kaki-kaki', name: 'Kampas & Minyak Rem DOT 3/4', note: 'Cakram & tromol' },
  { id: 'part-kaki', category: 'Rem & Kaki-kaki', name: 'Bearing, Komstir & Seal Shock', note: 'Konfirmasi tipe motor' },
  { id: 'part-ban', category: 'Rem & Kaki-kaki', name: 'Ban Luar, Ban Dalam & Pentil (Tubeless / Tube-Type)', note: 'Tersedia tambal & isi angin' },
  { id: 'part-mesin', category: 'Mesin', name: 'Piston, Ring Seher, Klep & Paking Turun Mesin', note: 'Sesuai tipe motor' },
  { id: 'part-cvt', category: 'Penggerak', name: 'V-Belt, Roller & Kampas Ganda', note: 'Tersedia tipe populer' },
  { id: 'part-rantai', category: 'Penggerak', name: 'Rantai & Paket Gir', note: 'Motor bebek & sport' },
  { id: 'part-aki-lampu', category: 'Kelistrikan', name: 'Aki Kering, Busi, Soket & Kiprok', note: 'Cek stok via WA' },
]

export function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatRupiahRange(min, max) {
  if (min === 0 && max === 0) return 'Rp0 (hanya jasa)'
  if (min === max) return formatRupiah(min)
  return `${formatRupiah(min)} - ${formatRupiah(max)}`
}
