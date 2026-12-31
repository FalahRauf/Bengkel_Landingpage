import { oilSchedules, resolveVehicleModelLabel } from '../data/oilSchedule.js'

const MS_PER_DAY = 1000 * 60 * 60 * 24
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function clampFinite(value, min, max, fallback) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

// Reserve 0 and 100 for a reached limit and a brand-new interval.
function percentLeft(used, limit) {
  if (used >= limit) return 0
  if (used <= 0) return 100
  return Math.min(99, Math.max(1, Math.round(((limit - used) * 100) / limit)))
}

function getTodayWibDate() {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
    const parsed = parseLocalDate(parts)
    if (parsed) return parsed
  } catch {
    // Fallback to browser local date
  }
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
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
  wearBasis = 'both',
  intervalKm,
  intervalDays,
  note = '',
  lastChangeDate,
  usageMode = 'daily',
  dailyKm = 15,
  weeklyTrips = 5,
  kmPerTrip = 10,
  now,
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
  const today =
    now instanceof Date && !Number.isNaN(now.getTime())
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
      : getTodayWibDate()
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
  // Keep weekly trips as a fraction until the final display rounding.
  const periodDays = usageMode === 'weekly' ? 7 : 1
  const periodKm = usageMode === 'weekly' ? safeWeeklyTrips * safeKmPerTrip : safeDailyInput
  const safeDailyKm = periodKm / periodDays
  const distance = (daysElapsed * periodKm) / periodDays
  const resolvedBasis = wearBasis === 'distance' ? 'distance' : 'both'
  const odometerKm = Math.round(distance * 10) / 10
  const kmRatio = distance / resolvedKm
  const timeRatio = daysElapsed / resolvedDays
  const distanceLeftPercent = percentLeft(distance, resolvedKm)
  const timeLeftPercent = percentLeft(daysElapsed, resolvedDays)
  const distanceUsedPercent = 100 - distanceLeftPercent
  const timeUsedPercent = 100 - timeLeftPercent

  const cycleDaysByKm = Math.ceil((resolvedKm * periodDays) / periodKm)
  const remainingKm = Math.max(0, resolvedKm - distance)
  const remainingDaysByTime = Math.max(0, resolvedDays - daysElapsed)
  const overdueKm = Math.round(Math.max(0, distance - resolvedKm) * 10) / 10
  const overdueDays = Math.max(0, daysElapsed - resolvedDays)

  let wearRatio
  let remainingPercent
  let wearPercent
  let cycleDays
  let remainingDays
  let kmUntilService
  let limitingFactor
  let calendarCheckDue

  if (resolvedBasis === 'distance') {
    wearRatio = kmRatio
    remainingPercent = distanceLeftPercent
    wearPercent = distanceUsedPercent
    cycleDays = Math.max(1, cycleDaysByKm)
    remainingDays = Math.max(0, cycleDays - daysElapsed)
    kmUntilService = remainingKm
    limitingFactor = 'distance'
    calendarCheckDue = daysElapsed >= resolvedDays
  } else {
    wearRatio = Math.max(kmRatio, timeRatio)
    remainingPercent = Math.min(distanceLeftPercent, timeLeftPercent)
    wearPercent = 100 - remainingPercent
    cycleDays = Math.max(1, Math.min(resolvedDays, cycleDaysByKm))
    remainingDays = Math.max(0, cycleDays - daysElapsed)
    kmUntilService = Math.min(remainingKm, remainingDaysByTime * safeDailyKm)
    limitingFactor = resolvedKm * periodDays < resolvedDays * periodKm ? 'distance' : 'time'
    calendarCheckDue = false
  }

  const rawRecommendedDate = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + Math.min(remainingDays, 3650)
  )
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
    const windowText =
      remainingDays <= 7
        ? 'minggu ini'
        : remainingDays <= 14
          ? '1-2 minggu lagi'
          : remainingDays <= 35
            ? 'bulan ini'
            : `dalam ~${Math.max(1, Math.round(remainingDays / 30))} bulan`
    headline = isOil
      ? `Siap ganti oli ${windowText}`
      : `Siap cek ${componentName} ${windowText}`
    advice = isOil
      ? 'Oli mulai mendekati batas pakai. Siapkan waktu mampir bengkel atau konfirmasi stok oli via WhatsApp.'
      : `${componentName} mulai mendekati jadwal perawatan. Anda bisa memasukkannya ke Pesan WA agar sekalian dicek.`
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
    estimatedKm: Math.round(distance),
    odometerKm,
    remainingKm: Math.round(remainingKm * 10) / 10,
    remainingDaysByTime,
    kmUntilService: Math.round(kmUntilService * 10) / 10,
    remainingDays,
    overdueKm,
    overdueDays,
    wearBasis: resolvedBasis,
    limitingFactor,
    calendarCheckDue,
    distancePercent: Math.round(kmRatio * 1000) / 10,
    timePercent: Math.round(timeRatio * 100),
    distanceLeftPercent,
    timeLeftPercent,
    distanceUsedPercent,
    timeUsedPercent,
    rawWearPercent: Math.round(wearRatio * 100),
    wearPercent,
    remainingPercent,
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
    wearBasis: 'both',
    lastChangeDate,
    usageMode,
    dailyKm,
    weeklyTrips,
    kmPerTrip,
    now,
  })
}
