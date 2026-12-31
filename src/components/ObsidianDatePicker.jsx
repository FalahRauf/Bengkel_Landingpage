import { AnimatePresence } from 'motion/react'
import FoldPanel from './ui/FoldPanel'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import {
  MONTHS_SHORT,
  WEEKDAYS,
  buildDayCells,
  canStepCalendar,
  clampYearMonth,
  formatDisplayDate,
  getTodayWibYmd,
  getYearBounds,
  isDateDisabled,
  isMonthDisabled,
  parseYmd,
  stepCalendarView,
} from '../utils/calendarDate.js'

export default function ObsidianDatePicker({
  id,
  value = '',
  onChange,
  min = '',
  max = '',
  ariaLabel,
  placeholder = 'Pilih tanggal',
  variant = 'dark',
  clearable = false,
  className = '',
}) {
  const todayYmd = getTodayWibYmd()
  const { minYear, maxYear } = useMemo(
    () => getYearBounds(min, max, todayYmd),
    [min, max, todayYmd],
  )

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
    const cardH = 412
    const spaceBelow = vh - rect.bottom
    const openUp = spaceBelow < cardH + 16 && rect.top > cardH + 16
    const maxTop = Math.max(12, vh - cardH - 12)
    const rawTop = openUp ? rect.top - cardH - 8 : rect.bottom + 8
    const top = Math.max(12, Math.min(maxTop, rawTop))
    const left = Math.max(12, Math.min(vw - cardW - 12, rect.left))
    const originX = Math.min(1, Math.max(0, (rect.left + rect.width / 2 - left) / cardW))
    setPos({ top, left, isMobile: false, openUp, originX, triggerWidth: rect.width })
  }

  const handleToggle = () => {
    if (!open) {
      const seed = parseYmd(value) || parseYmd(todayYmd)
      const [cy, cm] = clampYearMonth(seed.getFullYear(), seed.getMonth(), min, max, todayYmd)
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
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      firstFocusable?.focus({ preventScroll: true })
    })
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return
      if (popoverRef.current?.contains(e.target)) return
      // On mobile, let .odp-backdrop onClick handle dismissal cleanly without leaking to parent modal.
      if (pos.isMobile && e.target?.closest?.('.odp-backdrop')) return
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
            'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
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

  const canPrev = canStepCalendar(view, viewYear, viewMonth, -1, min, max, todayYmd)
  const canNext = canStepCalendar(view, viewYear, viewMonth, 1, min, max, todayYmd)
  const todayDisabled = isDateDisabled(todayYmd, min, max)

  const handleStep = (dir) => {
    const next = stepCalendarView(view, viewYear, viewMonth, dir, min, max, todayYmd)
    setViewYear(next.viewYear)
    setViewMonth(next.viewMonth)
  }

  const handleHeaderClick = () => {
    if (view === 'days') setView('months')
    else if (view === 'months') setView('years')
    else {
      const [cy, cm] = clampYearMonth(viewYear, viewMonth, min, max, todayYmd)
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
  const isLight = variant === 'light'

  const popover =
    typeof document !== 'undefined' &&
    createPortal(
      <AnimatePresence>
      {open && <div
        data-variant={isLight ? 'light' : 'dark'}
        className={pos.isMobile ? 'odp-backdrop' : 'odp-layer'}
        onClick={
          pos.isMobile
            ? (e) => {
                e.stopPropagation()
                setOpen(false)
                triggerRef.current?.focus({ preventScroll: true })
              }
            : undefined
        }
      >
        <FoldPanel
          ref={popoverRef}
          role="dialog"
          aria-modal={pos.isMobile ? 'true' : undefined}
          aria-label={ariaLabel || 'Pilih tanggal'}
          data-reveal={pos.isMobile || pos.openUp ? 'bottom' : 'top'}
          className={`odp-card ${isLight ? 'odp-card-light' : 'odp-card-dark'}${pos.isMobile ? ' odp-card-mobile' : ''}`}
          style={pos.isMobile ? undefined : {
            top: pos.top, left: pos.left, '--origin-x': pos.originX,
            '--trigger-width': Math.min(164, pos.triggerWidth) + 'px',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="odp-head">
            <button
              type="button"
              className="odp-nav-btn"
              aria-label={view === 'days' ? 'Bulan sebelumnya' : view === 'months' ? 'Tahun sebelumnya' : '12 tahun sebelumnya'}
              disabled={!canPrev}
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
              disabled={!canNext}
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
                  const disabled = isDateDisabled(cell.ymd, min, max)
                  const isSelected = value === cell.ymd
                  const isToday = todayYmd === cell.ymd
                  return (
                    <button
                      key={cell.ymd}
                      type="button"
                      disabled={disabled}
                      aria-pressed={isSelected}
                      aria-label={formatDisplayDate(cell.ymd, cell.ymd)}
                      data-outside={cell.outside || undefined}
                      data-selected={isSelected || undefined}
                      data-today={isToday || undefined}
                      className="odp-day"
                      onClick={() => {
                        if (disabled) return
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
                const disabled = isMonthDisabled(viewYear, idx, min, max)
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
                      if (disabled) return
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
                      if (disabled) return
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

          <div className="odp-foot">
            <button
              type="button"
              className="odp-foot-btn"
              disabled={todayDisabled}
              onClick={() => {
                if (todayDisabled) return
                onChange?.(todayYmd)
                setOpen(false)
                triggerRef.current?.focus({ preventScroll: true })
              }}
            >
              Hari ini
            </button>
            {clearable && value ? (
              <button
                type="button"
                className="odp-foot-btn odp-foot-btn-clear"
                onClick={() => {
                  onChange?.('')
                  setOpen(false)
                  triggerRef.current?.focus({ preventScroll: true })
                }}
              >
                Hapus
              </button>
            ) : (
              <span aria-hidden="true" />
            )}
          </div>
        </FoldPanel>
      </div>}
      </AnimatePresence>,
      document.body,
    )

  const displayValue = formatDisplayDate(value, placeholder)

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
        className={isLight ? 'odp-trigger odp-trigger-light' : 'odp-trigger odp-trigger-dark'}
        onClick={handleToggle}
      >
        <Calendar className="odp-trigger-icon" strokeWidth={1.6} aria-hidden="true" />
        <span className="odp-trigger-text">{displayValue}</span>
      </button>
      {popover}
    </div>
  )
}
