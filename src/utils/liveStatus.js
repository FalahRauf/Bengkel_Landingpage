const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number)
  return h * 60 + m
}

function normalizeSessions(entry) {
  if (!entry) return []
  const list = Array.isArray(entry) ? entry : [entry]
  return list
    .filter((s) => s && typeof s.open === 'string' && typeof s.close === 'string')
    .sort((a, b) => toMinutes(a.open) - toMinutes(b.open))
}

function formatSessions(sessions) {
  if (!sessions.length) return 'Libur'
  return `${sessions.map((s) => `${s.open.replace(':', '.')} – ${s.close.replace(':', '.')}`).join(' & ')} WIB`
}

export function getWeeklyHours(hours) {
  return [1, 2, 3, 4, 5, 6, 0].map((day) => ({
    name: DAY_NAMES[day],
    time: formatSessions(normalizeSessions(hours[day])),
  }))
}

/**
 * Menghitung status buka/tutup bengkel saat ini dalam zona waktu WIB (Asia/Jakarta).
 * Mendukung jadwal satu sesi maupun multi-sesi per hari (misal jeda istirahat Jumat).
 */
export function getLiveWorkshopStatus(workshop, now = new Date()) {
  const tz = workshop?.timezone || 'Asia/Jakarta'
  let dayIndex, hour, minute
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: tz,
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now)
    const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }
    const dayKey = parts.find((p) => p.type === 'weekday')?.value || 'Mon'
    dayIndex = weekdayMap[dayKey] ?? now.getDay()
    hour = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours())
    minute = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes())
  } catch {
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000)
    dayIndex = wib.getUTCDay()
    hour = wib.getUTCHours()
    minute = wib.getUTCMinutes()
  }
  const currentMins = hour * 60 + minute
  const currentTimeLabel = `${String(hour).padStart(2, '0')}.${String(minute).padStart(2, '0')} WIB`

  const todaySessions = normalizeSessions(workshop?.hours?.[dayIndex])
  const todayWindow = formatSessions(todaySessions)
  const openLabel = todaySessions.length ? todaySessions[0].open.replace(':', '.') : ''
  const closeLabel = todaySessions.length
    ? todaySessions[todaySessions.length - 1].close.replace(':', '.')
    : ''
  const dayStartMins = todaySessions.length ? toMinutes(todaySessions[0].open) : 0
  const dayEndMins = todaySessions.length
    ? toMinutes(todaySessions[todaySessions.length - 1].close)
    : 0
  const progressPct = todaySessions.length
    ? Math.round(
        Math.min(100, Math.max(0, ((currentMins - dayStartMins) / Math.max(1, dayEndMins - dayStartMins)) * 100))
      )
    : 0
  const timelineMeta = { openLabel, closeLabel, currentTimeLabel, progressPct }

  for (let i = 0; i < todaySessions.length; i += 1) {
    const session = todaySessions[i]
    const openMins = toMinutes(session.open)
    const closeMins = toMinutes(session.close)

    if (currentMins >= openMins && currentMins < closeMins) {
      const hasNextSession = i < todaySessions.length - 1
      return {
        isOpen: true,
        label: 'Sedang Buka',
        detail: hasNextSession
          ? `Istirahat pukul ${session.close.replace(':', '.')} WIB`
          : `Tutup pukul ${session.close.replace(':', '.')} WIB`,
        todayWindow,
        dayName: DAY_NAMES[dayIndex],
        ...timelineMeta,
      }
    }

    if (currentMins < openMins) {
      const isBreak = i > 0
      return {
        isOpen: false,
        label: isBreak ? 'Sedang Istirahat' : 'Belum Buka',
        detail: isBreak
          ? `Buka kembali ${session.open.replace(':', '.')} WIB`
          : `Buka hari ini ${session.open.replace(':', '.')} WIB`,
        todayWindow,
        dayName: DAY_NAMES[dayIndex],
        ...timelineMeta,
      }
    }
  }

  // Cari hari buka berikutnya
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextIdx = (dayIndex + offset) % 7
    const nextSessions = normalizeSessions(workshop?.hours?.[nextIdx])
    if (nextSessions.length) {
      return {
        isOpen: false,
        label: 'Sedang Tutup',
        detail: `Buka ${offset === 1 ? 'besok' : DAY_NAMES[nextIdx]} ${nextSessions[0].open.replace(':', '.')} WIB`,
        todayWindow,
        dayName: DAY_NAMES[dayIndex],
        ...timelineMeta,
      }
    }
  }

  return {
    isOpen: false,
    label: 'Tutup',
    detail: 'Cek jadwal operasional',
    todayWindow: '-',
    dayName: DAY_NAMES[dayIndex],
    ...timelineMeta,
  }
}
