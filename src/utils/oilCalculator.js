import { oilSchedules, resolveVehicleModelLabel } from '../data/oilSchedule.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function clampFinite(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function parseLocalDate(value) {
  if (typeof value === 'string') {
    const match = DATE_ONLY_RE.exec(value.trim())
    if (!match) return null
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const parsed = new Date(year, month - 1, day)
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.getFullYear() !== year ||
      parsed.getMonth() !== month - 1 ||
      parsed.getDate() !== day
    ) {
      return null
    }
    return parsed
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate())
  }
  return null
}

/**
 * Menghitung perkiraan jarak tempuh, sisa waktu, dan status ganti oli (Hijau / Kuning / Merah).
 *
 * @param {Object} params
 * @param {'matic'|'bebek'|'sport'} params.vehicleType
 * @param {string} params.modelId
 * @param {string} [params.customModelName='']
 * @param {string} params.lastChangeDate - Format YYYY-MM-DD
 * @param {'daily'|'weekly'} [params.usageMode='daily']
 * @param {number} [params.dailyKm=15]
 * @param {number} [params.weeklyTrips=5]
 * @param {number} [params.kmPerTrip=10]
 * @param {Date} [params.now=new Date()]
 */
export function calculateComponentStatus({
  vehicleType = 'matic',
  modelId = '',
  customModelName = '',
  componentName = 'Oli Mesin',
  intervalKm,
  intervalDays,
  note = '',
  lastChangeDate,
  usageMode = 'daily',
  dailyKm = 15,
  weeklyTrips = 5,
  kmPerTrip = 10,
  now = new Date(),
}) {
  const schedule = oilSchedules[vehicleType] || oilSchedules.matic
  const model = schedule.models.find((m) => m.id === modelId)
  const resolvedKm = clampFinite(
    intervalKm ?? model?.intervalKm ?? schedule.defaultIntervalKm,
    250,
    100000,
    schedule.defaultIntervalKm
  )
  const resolvedDays = clampFinite(
    intervalDays ?? model?.intervalDays ?? schedule.defaultIntervalDays,
    7,
    1095,
    schedule.defaultIntervalDays
  )
  const isOil = componentName === 'Oli Mesin'

  const start = parseLocalDate(lastChangeDate)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (!start || start.getFullYear() < 2000) {
    return { valid: false, error: `Tanggal terakhir ${isOil ? 'ganti oli' : 'cek ' + componentName} belum valid.` }
  }
  if (start > today) {
    return { valid: false, error: 'Tanggal terakhir tidak boleh di masa depan.' }
  }

  const daysElapsed = Math.max(0, Math.round((today - start) / MS_PER_DAY))

  const safeWeeklyTrips = clampFinite(weeklyTrips, 1, 30, 5)
  const safeKmPerTrip = clampFinite(kmPerTrip, 1, 10000, 10)
  const safeDailyInput = clampFinite(dailyKm, 0.5, 100000, 15)
  const safeDailyKm =
    usageMode === 'weekly'
      ? (safeWeeklyTrips * safeKmPerTrip) / 7
      : safeDailyInput

  const estimatedKm = Math.round(daysElapsed * safeDailyKm)
  const kmRatio = estimatedKm / resolvedKm
  const timeRatio = daysElapsed / resolvedDays
  const wearRatio = Math.max(kmRatio, timeRatio)
  const wearPercent =
    wearRatio >= 1
      ? 100
      : wearRatio === 0
        ? 0
        : Math.min(99, Math.max(1, Math.round(wearRatio * 100)))

  const cycleDaysByKm = Math.ceil(resolvedKm / safeDailyKm)
  const cycleDays = Math.max(1, Math.min(resolvedDays, cycleDaysByKm))
  const remainingKm = Math.max(0, resolvedKm - estimatedKm)
  const remainingDaysByKm = Math.ceil(remainingKm / safeDailyKm)
  const remainingDaysByTime = Math.max(0, resolvedDays - daysElapsed)
  const remainingDays = Math.min(remainingDaysByKm, remainingDaysByTime)
  const overdueKm = Math.max(0, estimatedKm - resolvedKm)
  const overdueDays = Math.max(0, daysElapsed - resolvedDays)
  const limitingFactor =
    daysElapsed === 0
      ? cycleDaysByKm < resolvedDays
        ? 'distance'
        : 'time'
      : kmRatio > timeRatio
        ? 'distance'
        : 'time'

  const rawRecommendedDate = new Date(today.getTime() + remainingDays * MS_PER_DAY)
  const recommendedDate = Number.isNaN(rawRecommendedDate.getTime()) ? today : rawRecommendedDate

  let status = 'hijau'
  let statusLabel = 'Aman'
  let headline =
    daysElapsed === 0
      ? isOil
        ? 'Oli mesin baru diganti'
        : `${componentName} baru dicek`
      : isOil
        ? 'Oli mesin masih aman'
        : `${componentName} masih aman`
  let advice = isOil
    ? 'Tetap pantau suara mesin dan cek ulang secara berkala.'
    : 'Tetap pantau tanda gejala dan cek ulang secara berkala.'

  if (wearRatio >= 1) {
    status = 'merah'
    statusLabel = isOil ? 'Sudah Saatnya Ganti' : 'Sudah Saatnya Cek / Ganti'
    headline = isOil ? 'Waktunya ganti oli mesin' : `Waktunya cek / ganti ${componentName}`
    advice = isOil
      ? 'Disarankan segera ganti oli agar pelumasan mesin tetap optimal dan tidak merembet ke komponen lain.'
      : `Disarankan menjadwalkan pemeriksaan ${componentName} agar performa motor tetap aman dan nyaman.`
  } else if (wearRatio >= 0.8 || (wearRatio >= 0.5 && remainingDays <= 14)) {
    status = 'kuning'
    statusLabel = isOil ? 'Persiapan Ganti' : 'Persiapan Cek'
    const windowText = remainingDays <= 7 ? 'minggu ini' : '1-2 minggu lagi'
    headline = isOil
      ? `Siap ganti oli ${windowText}`
      : `Siap cek ${componentName} ${windowText}`
    advice = isOil
      ? 'Oli mulai mendekati batas pakai. Siapkan waktu mampir bengkel atau konfirmasi stok oli via WhatsApp.'
      : `${componentName} mulai mendekati jadwal perawatan. Anda bisa memasukkannya ke Brief WA agar sekalian dicek.`
  }

  return {
    valid: true,
    componentName,
    vehicleType,
    vehicleTypeLabel: schedule.typeLabel,
    modelName: resolveVehicleModelLabel(vehicleType, modelId, customModelName),
    intervalKm: resolvedKm,
    intervalDays: resolvedDays,
    daysElapsed,
    cycleDays,
    dailyKmEstimate: Number(safeDailyKm.toFixed(1)),
    estimatedKm,
    remainingKm,
    remainingDays,
    overdueKm,
    overdueDays,
    limitingFactor,
    distancePercent: Math.round(kmRatio * 1000) / 10,
    timePercent: Math.round(timeRatio * 100),
    wearPercent,
    remainingPercent: 100 - wearPercent,
    recommendedDate,
    status,
    statusLabel,
    headline,
    advice,
    note: note || schedule.note,
  }
}

export function calculateOilStatus({
  vehicleType = 'matic',
  modelId = '',
  customModelName = '',
  lastChangeDate,
  usageMode = 'daily',
  dailyKm = 15,
  weeklyTrips = 5,
  kmPerTrip = 10,
  now = new Date(),
}) {
  return calculateComponentStatus({
    vehicleType,
    modelId,
    customModelName,
    componentName: 'Oli Mesin',
    lastChangeDate,
    usageMode,
    dailyKm,
    weeklyTrips,
    kmPerTrip,
    now,
  })
}
