const CONTROL_BIDI_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g
const utf8Encoder = new TextEncoder()

function formatDateICS(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

function escapeICS(text = '') {
  return String(text)
    .replace(/\r\n|\r/g, '\n')
    .replace(CONTROL_BIDI_RE, '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

function sanitizeText(text = '') {
  return String(text)
    .replace(CONTROL_BIDI_RE, '')
    .replace(/\r\n|\r/g, '\n')
    .trim()
}

function normalizeKm(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(1_000_000, Math.round(n))
}

function foldICSLine(line) {
  if (utf8Encoder.encode(line).length <= 75) return line
  const parts = []
  let current = ''
  let bytes = 0
  let limit = 75
  for (const ch of line) {
    const chBytes = utf8Encoder.encode(ch).length
    if (bytes + chBytes > limit && current) {
      parts.push(current)
      current = ch
      bytes = chBytes
      limit = 74
    } else {
      current += ch
      bytes += chBytes
    }
  }
  if (current) parts.push(current)
  return parts.join('\r\n ')
}

function createUID(dayStr) {
  const unique =
    globalThis.crypto?.randomUUID?.() ||
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  return `rawat-${dayStr}-${unique}@bengkel-landingpage`
}

function resolveReminderCopy({ brandName, modelName, componentName = 'Ganti Oli', estimatedKm, intervalKm }) {
  const safeEstimatedKm = normalizeKm(estimatedKm)
  const safeIntervalKm = normalizeKm(intervalKm)
  const isOil = componentName === 'Ganti Oli' || componentName === 'Oli Mesin'
  const summary = isOil
    ? `Pengingat Ganti Oli - ${modelName}`
    : `Pengingat Perawatan ${componentName} - ${modelName}`
  const description = [
    isOil
      ? `Perkiraan jadwal ganti oli berikutnya untuk ${modelName}.`
      : `Perkiraan jadwal cek/perawatan ${componentName} berikutnya untuk ${modelName}.`,
    `Estimasi pemakaian saat dicek: ~${safeEstimatedKm} km dari acuan ${safeIntervalKm} km.`,
    `Bengkel rujukan: ${brandName}.`,
    'Catatan: ini pengingat perkiraan, tetap sesuaikan dengan kondisi nyata motor.',
  ].join('\n')
  return { summary, description }
}

/**
 * Menghasilkan file .ics pengingat perawatan motor (09:00–09:30 WIB + alarm H-1 & hari H)
 * untuk Apple Calendar, Outlook, maupun Google Calendar. 100% client-side.
 */
export function buildOilReminderICS({
  brandName,
  location = '',
  modelName,
  componentName = 'Ganti Oli',
  recommendedDate,
  estimatedKm,
  intervalKm,
}) {
  const safeDate =
    recommendedDate instanceof Date && !Number.isNaN(recommendedDate.getTime())
      ? recommendedDate
      : new Date()
  const dayStr = formatDateICS(safeDate)
  // 09:00–09:30 WIB = 02:00:00Z–02:30:00Z (UTC)
  const startUtc = `${dayStr}T020000Z`
  const endUtc = `${dayStr}T023000Z`
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const uid = createUID(dayStr)

  const { summary, description } = resolveReminderCopy({
    brandName,
    modelName,
    componentName,
    estimatedKm,
    intervalKm,
  })

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//VIBEIT2026//Bengkel UMKM Reminder//ID',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${startUtc}`,
    `DTEND:${endUtc}`,
    `SUMMARY:${escapeICS(summary)}`,
    `DESCRIPTION:${escapeICS(description)}`,
  ]
  if (location && String(location).trim()) {
    lines.push(`LOCATION:${escapeICS(location)}`)
  }
  lines.push(
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeICS(`Besok: ${summary}`)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'TRIGGER:PT0M',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeICS(summary)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  )
  return lines.map(foldICSLine).join('\r\n') + '\r\n'
}

/**
 * Menghasilkan tautan langsung Google Calendar (Android & Desktop)
 * dengan jam 09:00–09:30 WIB, detail estimasi, dan lokasi bengkel terisi otomatis.
 */
export function buildGoogleCalendarUrl({
  brandName,
  location = '',
  modelName,
  componentName = 'Ganti Oli',
  recommendedDate,
  estimatedKm,
  intervalKm,
}) {
  const safeDate =
    recommendedDate instanceof Date && !Number.isNaN(recommendedDate.getTime())
      ? recommendedDate
      : new Date()
  const dayStr = formatDateICS(safeDate)
  const { summary, description } = resolveReminderCopy({
    brandName,
    modelName,
    componentName,
    estimatedKm,
    intervalKm,
  })
  const url = new URL('https://calendar.google.com/calendar/render')
  url.searchParams.set('action', 'TEMPLATE')
  url.searchParams.set('text', sanitizeText(summary))
  url.searchParams.set('dates', `${dayStr}T020000Z/${dayStr}T023000Z`)
  url.searchParams.set('details', sanitizeText(description))
  if (location && String(location).trim()) {
    url.searchParams.set('location', sanitizeText(location))
  }
  url.searchParams.set('ctz', 'Asia/Jakarta')
  return url.toString()
}

export function downloadOilReminderICS(params) {
  const content = buildOilReminderICS(params)
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.style.display = 'none'
  const modelSlug =
    String(params.modelName || 'motor')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'motor'
  const compName = params.componentName || 'Ganti Oli'
  const isOil = compName === 'Ganti Oli' || compName === 'Oli Mesin'
  const compSlug = isOil
    ? 'ganti-oli'
    : String(compName)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'perawatan'
  a.download = `pengingat-${compSlug}-${modelSlug}.ics`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
