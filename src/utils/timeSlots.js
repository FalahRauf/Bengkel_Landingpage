const TIME_RE = /^(\d{2}):(\d{2})$/

export function parseTimeToMinutes(hhmm) {
  if (typeof hhmm !== 'string') return null
  const match = TIME_RE.exec(hhmm.trim())
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null
  }
  return h * 60 + m
}

export function parseTimeParts(hhmm) {
  const minutes = parseTimeToMinutes(hhmm)
  if (minutes === null) return null
  return {
    hour: Math.floor(minutes / 60),
    minute: minutes % 60,
  }
}

export function formatTimeParts(hour, minute) {
  const h = Math.max(0, Math.min(23, Math.round(Number(hour) || 0)))
  const m = Math.max(0, Math.min(59, Math.round(Number(minute) || 0)))
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function formatTimeShort(hhmm) {
  const parts = parseTimeParts(hhmm)
  if (!parts) return ''
  return `${String(parts.hour).padStart(2, '0')}.${String(parts.minute).padStart(2, '0')}`
}

export function formatTimeDisplay(hhmm, placeholder = 'Pilih jam') {
  const short = formatTimeShort(hhmm)
  return short ? `${short} WIB` : placeholder
}

export function getDefaultTimeParts(value, min = '08:00', max = '17:00') {
  const parsed = parseTimeParts(value)
  if (parsed) return parsed
  const minMins = parseTimeToMinutes(min)
  const maxMins = parseTimeToMinutes(max)
  const nineAm = 9 * 60
  if (
    minMins !== null &&
    maxMins !== null &&
    nineAm >= minMins &&
    nineAm < maxMins
  ) {
    return { hour: 9, minute: 0 }
  }
  const minParts = parseTimeParts(min)
  if (minParts) return minParts
  return { hour: 9, minute: 0 }
}

export function isHourOutsideBounds(hour, min = '08:00', max = '17:00') {
  const h = Number(hour)
  if (!Number.isInteger(h) || h < 0 || h > 23) return true
  const minMins = parseTimeToMinutes(min)
  const maxMins = parseTimeToMinutes(max)
  if (minMins === null || maxMins === null || maxMins <= minMins) return false
  const hourStart = h * 60
  const hourEnd = hourStart + 59
  return hourEnd < minMins || hourStart >= maxMins
}

export function isIosDevice(nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (!nav) return false
  const ua = typeof nav.userAgent === 'string' ? nav.userAgent : ''
  if (/iPhone|iPad|iPod/i.test(ua)) return true
  const platform = typeof nav.platform === 'string' ? nav.platform : ''
  const maxTouchPoints = Number(nav.maxTouchPoints || 0)
  return platform === 'MacIntel' && maxTouchPoints > 1
}
