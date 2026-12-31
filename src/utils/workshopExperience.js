/**
 * Pure domain helpers for the #cek-oli Cockpit Instrument Cluster
 * and #estimasi Workshop Job Board & Stamped Receipt experience.
 */

export const OIL_DAILY_PRESETS = [
  { id: 'dekat', label: 'Dekat / Kampus', km: 10 },
  { id: 'harian', label: 'Kerja Harian', km: 25 },
  { id: 'keliling', label: 'Keliling / Ojek', km: 60 },
]

export const OIL_WEEKLY_PRESETS = [
  { id: 'santai', label: 'Santai', trips: 3, kmPerTrip: 10 },
  { id: 'rutin', label: 'Rutin', trips: 6, kmPerTrip: 15 },
  { id: 'aktif', label: 'Aktif', trips: 10, kmPerTrip: 25 },
]

export const GAUGE_START_DEG = -126
export const GAUGE_END_DEG = 126

const clamp01 = (v) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0)

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function lerpHex(a, b, f) {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  return rgbToHex(ar + (br - ar) * f, ag + (bg - ag) * f, ab + (bb - ab) * f)
}

function interpolateStops(stops, ratio) {
  const t = clamp01(ratio)
  let lo = stops[0]
  let hi = stops[stops.length - 1]
  for (let i = 0; i < stops.length - 1; i++) {
    if (t >= stops[i].t && t <= stops[i + 1].t) {
      lo = stops[i]
      hi = stops[i + 1]
      break
    }
  }
  const span = hi.t - lo.t
  const f = span > 0 ? (t - lo.t) / span : 0
  return {
    colorTop: lerpHex(lo.colors[0], hi.colors[0], f),
    colorBottom: lerpHex(lo.colors[1], hi.colors[1], f),
    meniscusColor: lerpHex(lo.colors[2], hi.colors[2], f),
  }
}

const OIL_FLUID_STOPS = [
  { t: 0.0, colors: ['#f4c44e', '#c78412', '#fde68a'] },
  { t: 0.5, colors: ['#d97706', '#92400e', '#fbbf24'] },
  { t: 0.82, colors: ['#9a3412', '#541b0b', '#ea580c'] },
  { t: 1.0, colors: ['#7f1d1d', '#2b0c0c', '#ef4444'] },
]

const COOLANT_FLUID_STOPS = [
  { t: 0.0, colors: ['#2dd4bf', '#0f766e', '#99f6e4'] },
  { t: 0.6, colors: ['#65a30d', '#365314', '#bef264'] },
  { t: 1.0, colors: ['#dc2626', '#7f1d1d', '#fca5a5'] },
]

export function computeGaugeNeedleAngle(ratio, startDeg = GAUGE_START_DEG, endDeg = GAUGE_END_DEG) {
  const clamped = clamp01(ratio)
  return Number((startDeg + clamped * (endDeg - startDeg)).toFixed(2))
}

export function describeGaugeArc(cx, cy, r, startDeg, endDeg) {
  const toXY = (deg) => {
    const rad = ((deg - 90) * Math.PI) / 180
    return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r]
  }
  const [x1, y1] = toXY(startDeg)
  const [x2, y2] = toXY(endDeg)
  const sweep = Math.abs(endDeg - startDeg)
  const largeArc = sweep > 180 ? 1 : 0
  const sweepFlag = endDeg >= startDeg ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

export function getComponentVisualMode(slideId = '') {
  const id = String(slideId || '')
  if (id.startsWith('coolant')) return 'coolant'
  if (
    id === 'oli-mesin' ||
    id === 'oli-gardan' ||
    id.startsWith('oli-shock') ||
    id.startsWith('minyak-rem')
  ) {
    return 'oil'
  }
  return 'caliper'
}

export function getFluidSightState(ratio, mode = 'oil', driver = 'distance') {
  const clamped = clamp01(ratio)
  const stops = mode === 'coolant' ? COOLANT_FLUID_STOPS : OIL_FLUID_STOPS
  const colors = interpolateStops(stops, clamped)
  const levelPct = Math.round(74 - clamped * 28)

  let clarityLabel
  if (mode === 'coolant') {
    if (clamped < 0.35) clarityLabel = 'Stabil & bersih'
    else if (clamped < 0.72) clarityLabel = 'Perlu pantau level'
    else if (clamped < 0.95) clarityLabel = 'Mendekati kuras'
    else clarityLabel = 'Jadwal kuras coolant'
  } else if (driver === 'time') {
    if (clamped < 0.35) clarityLabel = 'Jernih keemasan'
    else if (clamped < 0.72) clarityLabel = 'Mulai menua'
    else if (clamped < 0.95) clarityLabel = 'Usia mendekati batas'
    else clarityLabel = 'Oksidasi usia · ganti'
  } else {
    if (clamped < 0.35) clarityLabel = 'Jernih keemasan'
    else if (clamped < 0.72) clarityLabel = 'Mulai pekat'
    else if (clamped < 0.95) clarityLabel = 'Gelap · siap jadwal'
    else clarityLabel = 'Keruh pekat · ganti'
  }

  const conditionTone = clamped < 0.72 ? 'hijau' : clamped < 0.95 ? 'kuning' : 'merah'

  return {
    ...colors,
    levelPct,
    clarityLabel,
    conditionTone,
  }
}

export function getSymptomPresets(vehicleType, modelId, availableServices = []) {
  const availIds = new Set(availableServices.map((s) => s.id))
  const isMatic = vehicleType === 'matic'
  const raw = [
    { id: 'rutin', label: 'Servis Rutin', serviceIds: ['paket-tune-up'] },
    {
      id: 'tarikan',
      label: isMatic ? 'Tarikan Gredek' : 'Tarikan Brebet',
      serviceIds: [isMatic ? 'paket-cvt-anti-gredek' : 'servis-injeksi-tb'],
    },
    { id: 'rem', label: 'Rem Kurang Pakem', serviceIds: ['servis-rem-ganti-kampas'] },
    { id: 'ban', label: 'Ban Bocor / Angin', serviceIds: ['tambal-ban-isi-angin'] },
    { id: 'cek', label: 'Cek Keluhan Dulu', serviceIds: ['konsultasi-cek-keluhan'] },
  ]
  return raw
    .map((preset) => ({
      ...preset,
      serviceIds: preset.serviceIds.filter((id) => availIds.has(id)),
    }))
    .filter((preset) => preset.serviceIds.length > 0)
}

export function getBayDurationMetrics({ sameDayMinutes = 0, hasMultiDay = false, itemCount = 0 } = {}) {
  if (!itemCount || itemCount <= 0) {
    return {
      fillPct: 0,
      tone: 'idle',
      label: 'Belum dihitung',
      badge: 'Pilih layanan',
    }
  }
  if (hasMultiDay) {
    return {
      fillPct: 100,
      tone: 'leave',
      label: 'Disarankan ditinggal',
      badge: 'Inap / Turun Mesin',
    }
  }
  if (sameDayMinutes <= 90) {
    return {
      fillPct: Math.max(18, Math.round((sameDayMinutes / 180) * 100)),
      tone: 'wait',
      label: 'Bisa ditunggu di bengkel',
      badge: 'Bisa ditunggu',
    }
  }
  return {
    fillPct: Math.min(88, Math.round((sameDayMinutes / 200) * 100)),
    tone: 'medium',
    label: 'Estimasi pengerjaan cukup panjang',
    badge: 'Siapkan waktu',
  }
}
