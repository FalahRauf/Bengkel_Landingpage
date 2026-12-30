import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const WEEKDAYS = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN']
const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function parseYmd(str) {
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

function toYmd(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function getTodayYmd() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
  } catch {
    const now = new Date()
    return toYmd(now.getFullYear(), now.getMonth(), now.getDate())
  }
}

function formatDisplay(ymd, placeholder) {
  const d = parseYmd(ymd)
  if (!d) return placeholder
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`
}

function buildDayCells(viewYear, viewMonth) {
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

export default function ObsidianDatePicker({
  id,
  value = '',
  onChange,
  min = '',
  max = '',
  ariaLabel,
  placeholder = 'Pilih tanggal',
  variant = 'dark',
  className = '',
}) {
  const todayYmd = useMemo(() => getTodayYmd(), [])
  const minDate = useMemo(() => parseYmd(min), [min])
  const maxDate = useMemo(() => parseYmd(max), [max])
  const minYear = minDate ? minDate.getFullYear() : 1990
  const maxYear = maxDate ? maxDate.getFullYear() : new Date().getFullYear() + 5

  const [open, setOpen] = useState(false)
  const [view, setView] = useState('days') // 'days' | 'months' | 'years'
  const [viewYear, setViewYear] = useState(() => (parseYmd(value) || parseYmd(todayYmd)).getFullYear())
  const [viewMonth, setViewMonth] = useState(() => (parseYmd(value) || parseYmd(todayYmd)).getMonth())
  const [pos, setPos] = useState({ top: 0, left: 0, isMobile: false })

  const triggerRef = useRef(null)
  const popoverRef = useRef(null)

  const syncPosition = () => {
    const btn = triggerRef.current
    if (!btn || typeof window === 'undefined') return
    const vw = window.innerWidth
    const vh = window.innerHeight
    if (vw <= 639 || vh <= 440) {
      setPos({ top: 0, left: 0, isMobile: true })
      return
    }
    const rect = btn.getBoundingClientRect()
    if (rect.bottom < 0 || rect.top > vh) {
      setOpen(false)
      return
    }
    const cardW = 308
    const cardH = 368
    const spaceBelow = vh - rect.bottom
    const openUp = spaceBelow < cardH + 16 && rect.top > cardH + 16
    const maxTop = Math.max(12, vh - cardH - 12)
    const rawTop = openUp ? rect.top - cardH - 8 : rect.bottom + 8
    const top = Math.max(12, Math.min(maxTop, rawTop))
    const left = Math.max(12, Math.min(vw - cardW - 12, rect.left))
    setPos({ top, left, isMobile: false })
  }

  const clampYearMonth = (year, month) => {
    let y = Math.min(maxYear, Math.max(minYear, year))
    let m = month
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

  const handleToggle = () => {
    if (!open) {
      const seed = parseYmd(value) || parseYmd(todayYmd)
      const [cy, cm] = clampYearMonth(seed.getFullYear(), seed.getMonth())
      setViewYear(cy)
      setViewMonth(cm)
      setView('days')
      syncPosition()
    }
    setOpen((v) => !v)
  }

  useEffect(() => {
    if (!open) return
    syncPosition()
    const focusRaf = requestAnimationFrame(() => {
      const firstFocusable = popoverRef.current?.querySelector(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
      firstFocusable?.focus({ preventScroll: true })
    })
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return
      if (popoverRef.current?.contains(e.target)) return
      setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setOpen(false)
        triggerRef.current?.focus({ preventScroll: true })
        return
      }
      if (e.key === 'Tab' && popoverRef.current) {
        const focusable = Array.from(
          popoverRef.current.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.getClientRects().length > 0)
        if (focusable.length === 0) return
        e.stopPropagation()
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        const active = document.activeElement
        if (e.shiftKey) {
          if (active === first || !popoverRef.current.contains(active)) {
            e.preventDefault()
            last.focus()
          }
        } else if (active === last || !popoverRef.current.contains(active)) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    const onViewportChange = () => syncPosition()
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      cancelAnimationFrame(focusRaf)
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [open, pos.isMobile])

  const cells = useMemo(() => buildDayCells(viewYear, viewMonth), [viewYear, viewMonth])
  const yearStart = Math.floor(viewYear / 12) * 12
  const years = useMemo(() => Array.from({ length: 12 }, (_, i) => yearStart + i), [yearStart])

  const isDayDisabled = (ymd) => {
    if (min && ymd < min) return true
    if (max && ymd > max) return true
    return false
  }

  const isMonthDisabled = (year, month) => {
    const first = toYmd(year, month, 1)
    const last = toYmd(year, month, new Date(year, month + 1, 0).getDate())
    if (min && last < min) return true
    if (max && first > max) return true
    return false
  }

  const canStepPrev = () => {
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

  const canStepNext = () => {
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

  const handleStep = (dir) => {
    if (view === 'days') {
      const next = new Date(viewYear, viewMonth + dir, 1)
      setViewYear(next.getFullYear())
      setViewMonth(next.getMonth())
    } else if (view === 'months') {
      setViewYear((y) => Math.min(maxYear, Math.max(minYear, y + dir)))
    } else {
      setViewYear((y) => Math.min(maxYear, Math.max(minYear, y + dir * 12)))
    }
  }

  const handleHeaderClick = () => {
    if (view === 'days') setView('months')
    else if (view === 'months') setView('years')
    else {
      const [cy, cm] = clampYearMonth(viewYear, viewMonth)
      setViewYear(cy)
      setViewMonth(cm)
      setView('days')
    }
  }

  const headerText =
    view === 'days'
      ? `${MONTHS_SHORT[viewMonth]} ${viewYear}`
      : view === 'months'
        ? String(viewYear)
        : `${years[0]} – ${years[years.length - 1]}`

  const selectedDate = parseYmd(value)

  const popover =
    open &&
    typeof document !== 'undefined' &&
    createPortal(
      <div
        className={pos.isMobile ? 'odp-backdrop' : 'odp-layer'}
        onClick={
          pos.isMobile
            ? () => {
                setOpen(false)
                triggerRef.current?.focus({ preventScroll: true })
              }
            : undefined
        }
      >
        <div
          ref={popoverRef}
          role="dialog"
          aria-modal={pos.isMobile ? 'true' : undefined}
          aria-label={ariaLabel || 'Pilih tanggal'}
          data-reveal={pos.isMobile ? 'bottom' : 'center'}
          className={pos.isMobile ? 'odp-card odp-card-mobile' : 'odp-card'}
          style={pos.isMobile ? undefined : { top: `${pos.top}px`, left: `${pos.left}px` }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="odp-head">
            <button
              type="button"
              className="odp-nav-btn"
              aria-label={view === 'days' ? 'Bulan sebelumnya' : view === 'months' ? 'Tahun sebelumnya' : '12 tahun sebelumnya'}
              disabled={!canStepPrev()}
              onClick={() => handleStep(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className="odp-title-btn"
              aria-label={
                view === 'days'
                  ? 'Pilih bulan dan tahun'
                  : view === 'months'
                    ? 'Pilih tahun'
                    : 'Kembali ke kalender tanggal'
              }
              onClick={handleHeaderClick}
            >
              {headerText}
            </button>
            <button
              type="button"
              className="odp-nav-btn"
              aria-label={view === 'days' ? 'Bulan berikutnya' : view === 'months' ? 'Tahun berikutnya' : '12 tahun berikutnya'}
              disabled={!canStepNext()}
              onClick={() => handleStep(1)}
            >
              <ChevronRight aria-hidden="true" />
            </button>
          </div>

          {view === 'days' && (
            <>
              <div className="odp-weekdays" aria-hidden="true">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="odp-grid" role="group" aria-label={headerText}>
                {cells.map((cell) => {
                  const disabled = isDayDisabled(cell.ymd)
                  const isSelected = value === cell.ymd
                  const isToday = todayYmd === cell.ymd
                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      disabled={disabled}
                      aria-pressed={isSelected}
                      aria-label={formatDisplay(cell.ymd, cell.ymd)}
                      data-outside={cell.outside || undefined}
                      data-selected={isSelected || undefined}
                      data-today={isToday || undefined}
                      className="odp-day"
                      onClick={() => {
                        onChange?.(cell.ymd)
                        setOpen(false)
                        triggerRef.current?.focus({ preventScroll: true })
                      }}
                    >
                      {cell.day}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          {view === 'months' && (
            <div className="odp-picker-grid">
              {MONTHS_SHORT.map((label, idx) => {
                const disabled = isMonthDisabled(viewYear, idx)
                const isSelected =
                  selectedDate &&
                  selectedDate.getFullYear() === viewYear &&
                  selectedDate.getMonth() === idx
                return (
                  <button
                    key={label}
                    type="button"
                    disabled={disabled}
                    data-selected={isSelected || undefined}
                    className="odp-picker-cell"
                    onClick={() => {
                      setViewMonth(idx)
                      setView('days')
                    }}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          )}

          {view === 'years' && (
            <div className="odp-picker-grid">
              {years.map((yr) => {
                const disabled = yr < minYear || yr > maxYear
                const isSelected = selectedDate && selectedDate.getFullYear() === yr
                return (
                  <button
                    key={yr}
                    type="button"
                    disabled={disabled}
                    data-selected={isSelected || undefined}
                    className="odp-picker-cell"
                    onClick={() => {
                      setViewYear(yr)
                      setView('months')
                    }}
                  >
                    {yr}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>,
      document.body,
    )

  const displayValue = formatDisplay(value, placeholder)

  return (
    <div className={className}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ? `${displayValue} — ${ariaLabel}` : undefined}
        data-empty={!value || undefined}
        className={variant === 'light' ? 'odp-trigger odp-trigger-light' : 'odp-trigger odp-trigger-dark'}
        onClick={handleToggle}
      >
        <Calendar className="odp-trigger-icon" strokeWidth={1.6} aria-hidden="true" />
        <span className="odp-trigger-text">{displayValue}</span>
      </button>
      {popover}
    </div>
  )
}
