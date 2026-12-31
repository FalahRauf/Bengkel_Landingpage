import { AnimatePresence } from 'motion/react'
import FoldPanel from './ui/FoldPanel'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Clock } from 'lucide-react'
import {
  formatTimeDisplay,
  formatTimeParts,
  formatTimeShort,
  getDefaultTimeParts,
  isHourOutsideBounds,
  isIosDevice,
} from '../utils/timeSlots.js'

const ITEM_H = 40
const HOURS = Array.from({ length: 24 }, (_, i) => i)
const MINUTES = Array.from({ length: 60 }, (_, i) => i)

const pad2 = (n) => String(n).padStart(2, '0')
const clampIdx = (v, max) => Math.max(0, Math.min(max, v))

export default function WarmTimePicker({
  id,
  value = '',
  onChange,
  min = '08:00',
  max = '17:00',
  ariaLabel = 'Pilih jam rencana datang',
  placeholder = 'Pilih jam',
  clearable = false,
  className = '',
}) {
  const useNativeIos = useMemo(() => isIosDevice(), [])
  const [open, setOpen] = useState(false)
  const [draftHour, setDraftHour] = useState(() => getDefaultTimeParts(value, min, max).hour)
  const [draftMinute, setDraftMinute] = useState(() => getDefaultTimeParts(value, min, max).minute)
  const [pos, setPos] = useState({ top: 0, left: 0, isMobile: false })

  const triggerRef = useRef(null)
  const popoverRef = useRef(null)
  const hourColRef = useRef(null)
  const minColRef = useRef(null)
  const lockUntilRef = useRef({ hour: 0, minute: 0 })
  const scrollRafRef = useRef({ hour: 0, minute: 0 })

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
    const cardW = 272
    const cardH = 348
    const spaceBelow = vh - rect.bottom
    const openUp = spaceBelow < cardH + 16 && rect.top > cardH + 16
    const maxTop = Math.max(12, vh - cardH - 12)
    const rawTop = openUp ? rect.top - cardH - 8 : rect.bottom + 8
    const top = Math.max(12, Math.min(maxTop, rawTop))
    const left = Math.max(12, Math.min(vw - cardW - 12, rect.right - cardW))
    const originX = Math.min(1, Math.max(0, (rect.left + rect.width / 2 - left) / cardW))
    setPos({ top, left, isMobile: false, openUp, originX, triggerWidth: rect.width })
  }

  const handleToggle = () => {
    if (!open) {
      const seed = getDefaultTimeParts(value, min, max)
      setDraftHour(seed.hour)
      setDraftMinute(seed.minute)
      syncPosition()
    }
    setOpen((v) => !v)
  }

  const closeAndFocus = () => {
    setOpen(false)
    triggerRef.current?.focus({ preventScroll: true })
  }

  const commitTime = (h = draftHour, m = draftMinute) => {
    onChange?.(formatTimeParts(h, m))
    closeAndFocus()
  }

  const scrollColTo = (kind, idx, smooth = true) => {
    const col = kind === 'hour' ? hourColRef.current : minColRef.current
    const maxIdx = kind === 'hour' ? 23 : 59
    const clamped = clampIdx(idx, maxIdx)
    if (kind === 'hour') setDraftHour(clamped)
    else setDraftMinute(clamped)
    if (!col) return
    lockUntilRef.current[kind] = smooth ? performance.now() + 280 : 0
    col.scrollTo({ top: clamped * ITEM_H, behavior: smooth ? 'smooth' : 'auto' })
  }

  const handleColScroll = (kind) => {
    if (performance.now() < lockUntilRef.current[kind]) return
    if (scrollRafRef.current[kind]) return
    scrollRafRef.current[kind] = requestAnimationFrame(() => {
      scrollRafRef.current[kind] = 0
      const col = kind === 'hour' ? hourColRef.current : minColRef.current
      if (!col) return
      const maxIdx = kind === 'hour' ? 23 : 59
      const idx = clampIdx(Math.round(col.scrollTop / ITEM_H), maxIdx)
      if (kind === 'hour') setDraftHour((prev) => (prev === idx ? prev : idx))
      else setDraftMinute((prev) => (prev === idx ? prev : idx))
    })
  }

  const handleColKeyDown = (kind, e) => {
    const current = kind === 'hour' ? draftHour : draftMinute
    const maxIdx = kind === 'hour' ? 23 : 59
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      scrollColTo(kind, current + 1, true)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      scrollColTo(kind, current - 1, true)
    } else if (e.key === 'Home') {
      e.preventDefault()
      scrollColTo(kind, 0, true)
    } else if (e.key === 'End') {
      e.preventDefault()
      scrollColTo(kind, maxIdx, true)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      commitTime()
    }
  }

  useEffect(() => {
    if (useNativeIos || !open) return undefined
    syncPosition()
    const seed = getDefaultTimeParts(value, min, max)
    lockUntilRef.current = { hour: 0, minute: 0 }
    if (hourColRef.current) hourColRef.current.scrollTop = seed.hour * ITEM_H
    if (minColRef.current) minColRef.current.scrollTop = seed.minute * ITEM_H

    const focusRaf = requestAnimationFrame(() => {
      hourColRef.current?.focus({ preventScroll: true })
    })
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target)) return
      if (popoverRef.current?.contains(e.target)) return
      if (pos.isMobile && e.target?.closest?.('.odp-backdrop')) return
      setOpen(false)
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeAndFocus()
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
    const onViewportChange = (e) => {
      if (e?.type === 'scroll' && popoverRef.current?.contains(e.target)) return
      syncPosition()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown, true)
    window.addEventListener('resize', onViewportChange)
    window.addEventListener('scroll', onViewportChange, true)
    return () => {
      cancelAnimationFrame(focusRaf)
      cancelAnimationFrame(scrollRafRef.current.hour)
      cancelAnimationFrame(scrollRafRef.current.minute)
      scrollRafRef.current = { hour: 0, minute: 0 }
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown, true)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('scroll', onViewportChange, true)
    }
  }, [useNativeIos, open, pos.isMobile, value, min, max])

  const displayValue = formatTimeDisplay(value, placeholder)
  const draftDisplay = formatTimeDisplay(formatTimeParts(draftHour, draftMinute))
  const hoursBadge =
    formatTimeShort(min) && formatTimeShort(max)
      ? `${formatTimeShort(min)}–${formatTimeShort(max)} WIB`
      : ''

  if (useNativeIos) {
    return (
      <div className={className}>
        <div
          className="odp-trigger odp-trigger-light wtp-ios-wrap"
          data-empty={!value || undefined}
        >
          <Clock className="odp-trigger-icon" strokeWidth={1.6} aria-hidden="true" />
          <span className="odp-trigger-text">{displayValue}</span>
          <input
            id={id}
            type="time"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange?.(e.target.value)}
            aria-label={ariaLabel}
            className="wtp-ios-native"
          />
        </div>
      </div>
    )
  }

  const popover =
    typeof document !== 'undefined' &&
    createPortal(
      <AnimatePresence>
      {open && <div
        data-variant="light"
        className={pos.isMobile ? 'odp-backdrop' : 'odp-layer'}
        onClick={
          pos.isMobile
            ? (e) => {
                e.stopPropagation()
                closeAndFocus()
              }
            : undefined
        }
      >
        <FoldPanel
          ref={popoverRef}
          role="dialog"
          aria-modal={pos.isMobile ? 'true' : undefined}
          aria-label={ariaLabel}
          data-reveal={pos.isMobile || pos.openUp ? 'bottom' : 'top'}
          className={`odp-card odp-card-light wtp-card${pos.isMobile ? ' odp-card-mobile' : ''}`}
          style={pos.isMobile ? undefined : {
            top: pos.top, left: pos.left, '--origin-x': pos.originX,
            '--trigger-width': Math.min(164, pos.triggerWidth) + 'px',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="wtp-head">
            <p className="wtp-preview" aria-live="polite">{draftDisplay}</p>
            {hoursBadge && <span className="wtp-hours-pill">{hoursBadge}</span>}
          </div>

          <div className="wtp-col-heads" aria-hidden="true">
            <span>JAM</span>
            <span>MENIT</span>
          </div>

          <div className="wtp-wheel-stage">
            <div className="wtp-wheel-band" aria-hidden="true">
              <span className="wtp-wheel-sep">.</span>
            </div>

            <div
              ref={hourColRef}
              role="listbox"
              tabIndex={0}
              aria-label="Jam"
              className="wtp-col"
              onScroll={() => handleColScroll('hour')}
              onKeyDown={(e) => handleColKeyDown('hour', e)}
            >
              <div className="wtp-spacer" aria-hidden="true" />
              {HOURS.map((h) => {
                const active = h === draftHour
                const outside = isHourOutsideBounds(h, min, max)
                return (
                  <button
                    key={h}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={active}
                    data-active={active || undefined}
                    data-outside={outside || undefined}
                    className="wtp-item"
                    onClick={() => scrollColTo('hour', h, true)}
                  >
                    {pad2(h)}
                  </button>
                )
              })}
              <div className="wtp-spacer" aria-hidden="true" />
            </div>

            <div
              ref={minColRef}
              role="listbox"
              tabIndex={0}
              aria-label="Menit"
              className="wtp-col"
              onScroll={() => handleColScroll('minute')}
              onKeyDown={(e) => handleColKeyDown('minute', e)}
            >
              <div className="wtp-spacer" aria-hidden="true" />
              {MINUTES.map((m) => {
                const active = m === draftMinute
                return (
                  <button
                    key={m}
                    type="button"
                    role="option"
                    tabIndex={-1}
                    aria-selected={active}
                    data-active={active || undefined}
                    className="wtp-item"
                    onClick={() => scrollColTo('minute', m, true)}
                  >
                    {pad2(m)}
                  </button>
                )
              })}
              <div className="wtp-spacer" aria-hidden="true" />
            </div>
          </div>

          <div className="odp-foot">
            {clearable && value ? (
              <button
                type="button"
                className="odp-foot-btn odp-foot-btn-clear"
                onClick={() => {
                  onChange?.('')
                  closeAndFocus()
                }}
              >
                Hapus
              </button>
            ) : (
              <button
                type="button"
                className="odp-foot-btn"
                onClick={closeAndFocus}
              >
                Batal
              </button>
            )}
            <button
              type="button"
              className="wtp-confirm-btn"
              onClick={() => commitTime()}
            >
              Pilih
            </button>
          </div>
        </FoldPanel>
      </div>}
      </AnimatePresence>,
      document.body,
    )

  return (
    <div className={className}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${displayValue} — ${ariaLabel}`}
        data-empty={!value || undefined}
        className="odp-trigger odp-trigger-light"
        onClick={handleToggle}
      >
        <Clock className="odp-trigger-icon" strokeWidth={1.6} aria-hidden="true" />
        <span className="odp-trigger-text">{displayValue}</span>
      </button>
      {popover}
    </div>
  )
}
