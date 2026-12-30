export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
export const WEEKDAYS = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN']

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export function toYmd(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseYmd(str) {
  if (typeof str !== 'string') return null
  const m = YMD_RE.exec(str.trim())
  if (!m) return null
  const year = Number(m[1])
  const month = Number(m[2]) - 1
  const day = Number(m[3])
  if (month < 0 || month > 11 || day < 1 || day > 31) return null
  const d = new Date(year, month, day)
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) return null
  return d
}

export function getTodayWibYmd(now = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now)
  } catch {
    return toYmd(now.getFullYear(), now.getMonth(), now.getDate())
  }
}

export function formatDisplayDate(ymd, placeholder = 'Pilih tanggal') {
  const d = parseYmd(ymd)
  if (!d) return placeholder
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`
}

export function buildDayCells(viewYear, viewMonth) {
  const firstDow = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7 // Monday = 0
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate()
  const cells = []

  for (let i = firstDow - 1; i >= 0; i--) {
    const day = prevMonthDays - i
    const prev = new Date(viewYear, viewMonth - 1, day)
    cells.push({ ymd: toYmd(prev.getFullYear(), prev.getMonth(), prev.getDate()), day, outside: true })
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ ymd: toYmd(viewYear, viewMonth, day), day, outside: false })
  }
  let nextDay = 1
  while (cells.length < 42) {
    const next = new Date(viewYear, viewMonth + 1, nextDay)
    cells.push({ ymd: toYmd(next.getFullYear(), next.getMonth(), next.getDate()), day: nextDay, outside: true })
    nextDay += 1
  }
  return cells
}

export function isDateDisabled(ymd, min = '', max = '') {
  if (!parseYmd(ymd)) return true
  if (min && ymd < min) return true
  if (max && ymd > max) return true
  return false
}

export function isMonthDisabled(year, month, min = '', max = '') {
  const first = toYmd(year, month, 1)
  const last = toYmd(year, month, new Date(year, month + 1, 0).getDate())
  if (min && last < min) return true
  if (max && first > max) return true
  return false
}

export function getYearBounds(min = '', max = '', todayYmd = getTodayWibYmd()) {
  const minDate = parseYmd(min)
  const maxDate = parseYmd(max)
  const todayDate = parseYmd(todayYmd) || new Date()
  const minYear = minDate ? minDate.getFullYear() : 1990
  const maxYear = maxDate ? maxDate.getFullYear() : todayDate.getFullYear() + 5
  return { minDate, maxDate, minYear, maxYear }
}

export function clampYearMonth(year, month, min = '', max = '', todayYmd = getTodayWibYmd()) {
  const { minDate, maxDate, minYear, maxYear } = getYearBounds(min, max, todayYmd)
  let y = Math.min(maxYear, Math.max(minYear, year))
  let m = Math.min(11, Math.max(0, month))

  if (minDate) {
    const minY = minDate.getFullYear()
    const minM = minDate.getMonth()
    if (y < minY || (y === minY && m < minM)) {
      y = minY
      m = minM
    }
  }
  if (maxDate) {
    const maxY = maxDate.getFullYear()
    const maxM = maxDate.getMonth()
    if (y > maxY || (y === maxY && m > maxM)) {
      y = maxY
      m = maxM
    }
  }
  return [y, m]
}

export function canStepCalendar(
  view,
  viewYear,
  viewMonth,
  dir,
  min = '',
  max = '',
  todayYmd = getTodayWibYmd(),
) {
  const { minYear, maxYear } = getYearBounds(min, max, todayYmd)
  const yearStart = Math.floor(viewYear / 12) * 12

  if (dir < 0) {
    if (view === 'days') {
      const prevY = viewMonth === 0 ? viewYear - 1 : viewYear
      const prevM = viewMonth === 0 ? 11 : viewMonth - 1
      if (prevY < minYear) return false
      if (min) {
        const lastOfPrev = toYmd(prevY, prevM, new Date(prevY, prevM + 1, 0).getDate())
        if (lastOfPrev < min) return false
      }
      return true
    }
    if (view === 'months') return viewYear - 1 >= minYear
    return yearStart - 1 >= minYear
  }

  if (dir > 0) {
    if (view === 'days') {
      const nextY = viewMonth === 11 ? viewYear + 1 : viewYear
      const nextM = viewMonth === 11 ? 0 : viewMonth + 1
      if (nextY > maxYear) return false
      if (max) {
        const firstOfNext = toYmd(nextY, nextM, 1)
        if (firstOfNext > max) return false
      }
      return true
    }
    if (view === 'months') return viewYear + 1 <= maxYear
    return yearStart + 12 <= maxYear
  }

  return false
}

export function stepCalendarView(
  view,
  viewYear,
  viewMonth,
  dir,
  min = '',
  max = '',
  todayYmd = getTodayWibYmd(),
) {
  if (!dir) return { viewYear, viewMonth }
  if (view === 'days') {
    const next = new Date(viewYear, viewMonth + dir, 1)
    const [cy, cm] = clampYearMonth(next.getFullYear(), next.getMonth(), min, max, todayYmd)
    return { viewYear: cy, viewMonth: cm }
  }
  if (view === 'months') {
    const [cy, cm] = clampYearMonth(viewYear + dir, viewMonth, min, max, todayYmd)
    return { viewYear: cy, viewMonth: cm }
  }
  const [cy, cm] = clampYearMonth(viewYear + dir * 12, viewMonth, min, max, todayYmd)
  return { viewYear: cy, viewMonth: cm }
}
