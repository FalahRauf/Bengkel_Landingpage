import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BatteryCharging,
  Check,
  ChevronDown,
  CircleDot,
  Cog,
  Disc3,
  Droplets,
  Fuel,
  Thermometer,
  Wind,
  Wrench,
  X,
  Zap,
} from 'lucide-react'

import { lockPageScroll } from '../../utils/scrollLock.js'

const icons = {
  'Mesin & Pelumas': Droplets,
  Transmisi: Cog,
  Pendinginan: Thermometer,
  'Pengapian & Bahan Bakar': Zap,
  Rem: Disc3,
  Kelistrikan: BatteryCharging,
  'Kaki-Kaki & Kemudi': Wrench,
}

export default function ComponentPicker({ slides, active, saved, statusById = {}, onPick, onDismiss }) {
  const ref = useRef(null)
  const filterRef = useRef(null)
  const triggerRef = useRef(null)
  const optionRefs = useRef([])
  const [system, setSystem] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  const options = useMemo(() => {
    const systems = [...new Set(slides.map(s => s.system))]
    return [
      { value: '', label: 'Semua komponen', count: slides.length },
      ...systems.map(name => ({
        value: name,
        label: name,
        count: slides.filter(s => s.system === name).length,
      })),
    ]
  }, [slides])

  const activeOption = options.find(o => o.value === system) || options[0]
  const activeIndex = Math.max(0, options.findIndex(o => o.value === system))
  const visible = slides.filter(s => !system || s.system === system)

  useEffect(() => {
    const panel = ref.current
    panel.showModal()
    const unlock = lockPageScroll('.component-picker')
    triggerRef.current?.focus({ preventScroll: true })
    return () => {
      unlock()
      panel.close()
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const handlePointerDown = e => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [menuOpen])

  const selectOption = value => {
    setSystem(value)
    setMenuOpen(false)
    triggerRef.current?.focus({ preventScroll: true })
  }

  const moveFocus = index => {
    const next = (index + options.length) % options.length
    optionRefs.current[next]?.focus({ preventScroll: true })
  }

  const handleTriggerKeyDown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!menuOpen) {
        setMenuOpen(true)
        requestAnimationFrame(() => moveFocus(activeIndex))
      } else {
        moveFocus(e.key === 'ArrowDown' ? activeIndex + 1 : activeIndex - 1)
      }
    } else if (e.key === 'Escape' && menuOpen) {
      e.preventDefault()
      e.stopPropagation()
      setMenuOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
  }

  const handleOptionKeyDown = (e, index, value) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveFocus(index + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveFocus(index - 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      moveFocus(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      moveFocus(options.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      selectOption(value)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      setMenuOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    } else if (e.key === 'Tab') {
      setMenuOpen(false)
    }
  }

  const handleCancel = e => {
    if (menuOpen) {
      e.preventDefault()
      setMenuOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
      return
    }
    onDismiss()
  }

  const handleDialogKeyDown = e => {
    if (e.key === 'Escape' && menuOpen) {
      e.preventDefault()
      e.stopPropagation()
      setMenuOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
  }

  return (
    <dialog
      ref={ref}
      data-reveal="center"
      className="component-picker"
      aria-label="Komponen berkala"
      onCancel={handleCancel}
      onKeyDown={handleDialogKeyDown}
      onClick={e => {
        if (e.target === ref.current) onDismiss()
      }}
    >
      <div>
        <div className="component-tools">
          <div className="component-filter" ref={filterRef}>
            <button
              ref={triggerRef}
              type="button"
              className="component-filter-trigger"
              aria-label="Filter sistem motor"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              aria-controls="component-filter-listbox"
              onClick={() => setMenuOpen(o => !o)}
              onKeyDown={handleTriggerKeyDown}
            >
              <span className="component-filter-label">{activeOption.label}</span>
              <span className="component-filter-meta">
                <span className="component-filter-count">{activeOption.count}</span>
                <ChevronDown
                  className="component-filter-chevron"
                  size={15}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </span>
            </button>
            {menuOpen && (
              <div
                id="component-filter-listbox"
                role="listbox"
                aria-label="Pilih kategori komponen"
                data-reveal="top"
                className="component-filter-menu"
              >
                {options.map((opt, idx) => {
                  const selected = opt.value === system
                  return (
                    <button
                      key={opt.value || 'all'}
                      ref={el => {
                        optionRefs.current[idx] = el
                      }}
                      type="button"
                      role="option"
                      style={{ '--item-index': idx }}
                      aria-selected={selected}
                      className="component-filter-option"
                      onClick={() => selectOption(opt.value)}
                      onKeyDown={e => handleOptionKeyDown(e, idx, opt.value)}
                    >
                      <span className="component-filter-opt-label">{opt.label}</span>
                      <span className="component-filter-meta">
                        <span className="component-filter-opt-count">{opt.count}</span>
                        {selected && (
                          <Check
                            className="component-filter-opt-check"
                            size={14}
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            className="component-close-btn"
            aria-label="Tutup pilihan"
            onClick={onDismiss}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <div className="component-grid" key={system}>
          {visible.map((slide, i) => {
            const Icon = slide.id.startsWith('filter-udara')
              ? Wind
              : slide.id.startsWith('filter-bensin')
                ? Fuel
                : slide.id.startsWith('ban-')
                  ? CircleDot
                  : slide.id.startsWith('oli-') || slide.id.startsWith('minyak-')
                    ? Droplets
                    : icons[slide.system] || Wrench
            const statusKey = statusById[slide.id]
            return (
              <button
                className="component-item"
                type="button"
                key={slide.id}
                style={{ '--item-index': i }}
                aria-pressed={active === slide.id}
                onClick={() => onPick(slide.id)}
              >
                <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  <span className="component-item-title-row">
                    {slide.shortLabel}
                    {statusKey ? (
                      <i
                        className="component-status-dot"
                        data-status={statusKey}
                        aria-hidden="true"
                      />
                    ) : null}
                  </span>
                  <small>
                    {slide.intervalKm.toLocaleString('id-ID')} km
                    {saved(slide) && ' · Di brief'}
                  </small>
                </span>
                {active === slide.id && (
                  <Check
                    className="component-check"
                    size={16}
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}
