import { topic } from './knowledge.js'
import { anatomyHotspots, guideForPart } from '../../data/anatomy.js'
import { findAnyAnatomyPart } from '../../data/anatomyCollection.js'
import {
  findDiagnosticCode,
  findMotorcycleProfile,
  maintenanceChecklist,
} from '../../data/motorcycleEncyclopedia.js'

const PROFILE_STOP_WORDS = new Set([
  'motor', 'honda', 'yamaha', 'suzuki', 'kawasaki', 'matic', 'matik', 'bebek', 'sport',
  'manual', 'saya', 'punya', 'yang', 'bisa', 'tidak', 'nggak', 'gak', 'kenapa', 'gimana',
  'bagaimana', 'tolong', 'tanya', 'mau', 'lagi', 'kalau', 'saat', 'waktu', 'pada', 'dari',
  'untuk', 'dengan', 'depan', 'belakang', 'kanan', 'kiri', 'atas', 'bawah', 'lama', 'baru',
  'sering', 'cepat', 'pelan', 'kecil', 'besar', 'mati', 'rusak', 'bunyi', 'suara', 'mas',
  'bang', 'pak', 'kak', 'halo', 'hai', 'beat', 'scoopy', 'vario', 'nmax', 'aerox', 'mio',
  'supra', 'king', 'cb150r', 'vixion', 'satria', 'klx', '110', '125', '150', '155', '160',
])

const OWNER_INTENT_RE =
  /(?:\bpemilik\b|\bowner\b|\bfebri\b|\bpengalaman\b|\bberdiri\b|\bsejak\s*(?:kapan|tahun|\d{4})\b|\bsiapa\s+(?:mekanik|montir|pemilik)\b)/i
const TIRE_REPAIR_RE =
  /(?:\btambal\b|\bisi\s*angin\b|\btubeless\b|\bban\s*dalam\b|\bban\b[^.?!]{0,24}\bbocor\b|\bbocor\b[^.?!]{0,16}\bban\b)/i
const HOURS_INTENT_RE =
  /(?:\bjam\s*(?:buka|tutup|operasional|kerja|bengkel)\b|\b(?:buka|tutup)\s*(?:jam|hari|kapan|sampai|nggak|gak|ga|tidak)\b|\bkapan\s*(?:buka|tutup)\b|\bjadwal\s*bengkel\b|\bhari\s*(?:senin|selasa|rabu|kamis|jumat|sabtu|minggu)\s*(?:buka|tutup)\b|^\s*(?:jam\s*buka|buka|tutup)\s*\??\s*$)/i

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function localAnswer(rawText, workshop = {}, context = {}, history = []) {
  const text = String(rawText ?? '')
  const ws = workshop || {}
  const ctx = context || {}
  const previous = history.at(-1)
  const plain = content => ({ content })
  if (/^(makasih|terima kasih|thanks|oke|sip)\b/i.test(text.trim()) && text.trim().split(/\s+/).length <= 2)
    return plain(previous?.content === 'Sama-sama.' ? 'Semoga membantu.' : 'Sama-sama.')
  if (/^(hai|halo|hi|pagi|siang|malam)[!. ]*$/i.test(text.trim()))
    return plain(previous ? 'Ada yang mau kamu tanyakan lagi?' : 'Hai, motornya lagi kenapa?')
  const link = (content, label, sectionId, extra) => ({
    content, label, suggestion: { sectionId, ...extra },
  })
  const unverified = ws.verificationStatus === 'MENUNGGU_KONFIRMASI'
  const sample = Boolean(ws.isSampleData) || (ws.verificationStatus !== undefined && ws.verificationStatus !== 'TERVERIFIKASI')
  const info = answer => link((sample ? 'Data contoh, perlu konfirmasi bengkel. ' : '') + answer,
    'Info bengkel & WhatsApp', 'info-bengkel')

  const diag = findDiagnosticCode(text)
  if (diag) {
    return link(
      `${diag.label}: ${diag.meaning} ${diag.action}`,
      'Info bengkel & WhatsApp',
      'info-bengkel'
    )
  }

  if (/jadwal servis|servis berkala|perawatan berkala/i.test(text)) {
    const isManual = /bebek|sport|manual|kopling/i.test(text) || (ctx.vehicleType && ctx.vehicleType !== 'matic')
    return link(
      (isManual ? 'Panduan servis berkala motor manual: ' + maintenanceChecklist.manual : 'Panduan servis berkala motor matic: ' + maintenanceChecklist.matic),
      'Cek estimasi',
      'estimasi'
    )
  }

  if (OWNER_INTENT_RE.test(text)) {
    if (unverified) {
      return info('Profil pemilik dan detail bengkel masih menunggu konfirmasi resmi via WhatsApp.')
    }
    const exp = ws.experienceSummary || '5 tahun di bidang mekanik sepeda motor, termasuk 2–3 tahun di bengkel resmi Yamaha'
    return info(
      `${ws.shortName || 'Berkah Jaya Motor'} berdiri sejak ${ws.establishedYear || 2020} dan dikelola langsung oleh ${ws.ownerName || 'Mas Febri Falantin'} dengan pengalaman ${exp}.`
    )
  }
  if (TIRE_REPAIR_RE.test(text)) {
    if (unverified) {
      return link(
        'Tersedia layanan tambal ban tubeless, tambal ban dalam (tube-type), dan isi angin ban. Biaya konfirmasi via WA.',
        'Cek estimasi',
        'estimasi'
      )
    }
    return link(
      'Tersedia layanan tambal ban tubeless maupun tambal ban dalam (tube-type) mulai Rp15.000 – Rp20.000, serta isi angin ban. Bisa langsung datang dan ditunggu.',
      'Cek estimasi',
      'estimasi'
    )
  }
  if (/servis besar|turun mesin|overhaul|servis kecil|servis ringan|ditunggu|ditinggal/i.test(text)) {
    if (unverified) {
      return link(
        'Servis kecil mencakup komponen ringan (rem, CVT, shockbreaker, ganti oli, cek kelistrikan) dan umumnya bisa ditunggu. Servis besar (turun mesin/overhaul) membongkar mesin total sehingga rata-rata ditinggal; estimasi biaya konfirmasi via WA.',
        'Cek estimasi',
        'estimasi'
      )
    }
    return link(
      'Servis kecil mencakup komponen ringan (rem, CVT, shockbreaker, ganti oli, cek kelistrikan) kisaran Rp50.000 – Rp100.000-an dan umumnya bisa ditunggu. Servis besar (turun mesin/overhaul) membongkar mesin total dan mengganti sparepart internal dengan estimasi bisa sampai Rp1.000.000+; kadang bisa ditunggu, tapi rata-rata ditinggal agar teliti.',
      'Cek estimasi',
      'estimasi'
    )
  }
  if (/qris|tunai|cash|transfer|nota|stempel|bayar/i.test(text)) {
    const methods = Array.isArray(ws.paymentMethods) && ws.paymentMethods.length
      ? ws.paymentMethods.join(' dan ')
      : 'Tunai (Cash) dan Transfer Bank'
    const paymentText = ws.paymentNote
      ? `Pembayaran di bengkel melayani ${methods} (QRIS belum tersedia). ${ws.paymentNote}`
      : `Pembayaran di bengkel melayani ${methods} (QRIS belum tersedia), dilakukan setelah pengerjaan selesai, lengkap dengan nota resmi berstempel bengkel.`
    return info(paymentText)
  }
  if (HOURS_INTENT_RE.test(text)) {
    const hoursText = Array.isArray(ws.hoursSummary) && ws.hoursSummary.length
      ? ws.hoursSummary.map(h => h.days + ' ' + h.time).join('\n')
      : 'Setiap hari 08.00 – 17.00 WIB'
    return info(hoursText)
  }
  if (/alamat|lokasi|kontak|whatsapp|\bwa\b/i.test(text))
    return info(
      sample || !ws.address
        ? (ws.area || 'Area bengkel') + '. Alamat dan kontak resmi belum tersedia.'
        : ws.address + (ws.phoneDisplay ? ' · ' + ws.phoneDisplay : '')
    )
  if (/harga|biaya|ongkos|tarif/i.test(text))
    return link(ws.faqs?.find(f => f.question?.includes('estimasi biaya'))?.answer || 'Konfirmasi biaya ke bengkel.', 'Cek estimasi', 'estimasi')
  if (/booking|servis apa/i.test(text)) {
    const faq = ws.faqs?.find(f => /booking/i.test(text) ? /booking/i.test(f.question) : /jenis apa/i.test(f.question))
    const fallbackHours = ws.hoursSummary?.[0]?.time || '08.00 – 17.00 WIB'
    return info(faq?.answer || `Bisa langsung datang pukul ${fallbackHours}, buka setiap hari.`)
  }
  if (/bekas|bawa pulang|part lama/i.test(text)) {
    const faq = ws.faqs?.find(f => /bekas/i.test(f.question))
    if (faq) return info(faq.answer)
  }
  if (/patokan|akurat|pasti.*anatomi|anatomi.*pasti/i.test(text)) {
    const faq = ws.faqs?.find(f => /patokan/i.test(f.question))
    if (faq) return link(faq.answer, 'Lihat Anatomi motor', 'anatomi')
  }
  if (/\boli\b/i.test(text) && !/kopi\s*susu|radiator|coolant|water\s*pump/i.test(text))
    return link((ctx.oilStatus?.valid ? 'Hasil kalkulator: ' + ctx.oilStatus.statusLabel + '. ' : '') +
      'Cek jadwal berdasarkan model, kilometer dan waktu sejak ganti oli terakhir. Ikuti buku manual motor untuk interval resminya.', 'Cek jadwal oli', 'cek-oli')

  const detectedTopic = topic(text)
  const profile = findMotorcycleProfile(text)
  if (profile) {
    const words = text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !PROFILE_STOP_WORDS.has(w))
    const matchedIssue = words.length
      ? profile.issues.find((issue) =>
          words.some((w) => new RegExp(`\\b${escapeRegex(w)}\\b`, 'i').test(issue)),
        )
      : null
    if (matchedIssue || !detectedTopic) {
      const summary = matchedIssue || profile.issues[0]
      return link(
        `Pada ${profile.name}: ${summary} Jika motor terasa tidak aman, jangan dikendarai dan minta mekanik memeriksanya.`,
        'Cek estimasi',
        'estimasi',
        { vehicleType: profile.category }
      )
    }
  }

  const id = detectedTopic || (/ini|tadi|cuma|pas |waktu|kadang|kalau|rawat|merawat|perawatan|bagian/i.test(text) &&
    (previous?.suggestion?.partId || ctx.selectedPart?.id))
  const vehicleType = /ma[tt]?ic|matik|cvt/i.test(text)
    ? 'matic'
    : /bebek/i.test(text)
      ? 'bebek'
      : /sport/i.test(text)
        ? 'sport'
        : profile?.category || previous?.suggestion?.vehicleType || ctx.vehicleType || 'matic'

  const base = anatomyHotspots.find(p => p.id === id)
  if (base) {
    const part = base.byVehicleType?.[vehicleType] || base
    const followUp = previous?.suggestion?.partId === id && !previous.ai
    const detail = followUp
      ? 'Yang juga perlu diperhatikan pada ' + part.label + ': ' + part.replacementSigns.slice(0, 2).join(' ')
      : part.commonIssues.slice(0, 2).join(' ')
    return link(detail +
      ' Jika motor terasa tidak aman, jangan dikendarai. Minta mekanik memeriksanya.',
      'Lihat ' + part.label, 'anatomi', { partId: id, vehicleType })
  }

  if (id) {
    const detailPart = findAnyAnatomyPart(id, vehicleType)
    const guide = detailPart ? guideForPart(detailPart, vehicleType) : null
    if (detailPart) {
      const followUp = previous?.suggestion?.partId === id && !previous.ai
      const detail = guide
        ? (followUp
            ? 'Yang perlu diperhatikan pada ' + detailPart.label + ': ' + guide.replacementSigns.slice(0, 2).join(' ')
            : guide.commonIssues.slice(0, 2).join(' '))
        : detailPart.overview
      return link(
        detail + ' Jika motor terasa tidak aman, jangan dikendarai. Minta mekanik memeriksanya.',
        'Lihat ' + detailPart.label,
        'anatomi',
        { partId: id, vehicleType }
      )
    }
  }

  if (previous) return plain('Aku belum bisa memastikan dari panduan lokal. Coba sebut bagian yang bermasalah, misalnya rem, aki, atau tarikan motor.')
  return plain('Aku bisa bantu soal rem, ban, aki, lampu, tarikan, oli, kode error, biaya atau jam buka. Untuk keluhan lain, konsultasikan langsung dengan mekanik.')
}

export async function ask(messages, context = {}, { signal } = {}) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)
  const onExternalAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onExternalAbort, { once: true })
  }
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        messages: messages.slice(-7).map(({ role, content }) => ({ role, content })),
        vehicle: context.vehicleType,
        model: context.modelId,
        part: context.selectedPart?.id,
        oil: context.oilStatus?.valid ? context.oilStatus.statusLabel : undefined,
      }),
    })
    if (!response.ok) throw new Error('Asisten tidak tersedia')
    const { reply } = await response.json()
    if (!reply?.trim()) throw new Error('Jawaban kosong')
    return reply
  } finally {
    clearTimeout(timeoutId)
    signal?.removeEventListener?.('abort', onExternalAbort)
  }
}
