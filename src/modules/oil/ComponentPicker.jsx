import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import FoldPanel from '../../components/ui/FoldPanel'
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

const GRID_ENTER_EASE = [0.19, 1, 0.22, 1]
const GRID_EXIT_EASE = [0.4, 0, 1, 1]

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(hover: none), (pointer: coarse)').matches
  })
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia('(hover: none), (pointer: coarse)')
    const sync = () => setCoarse(mq.matches)
    sync()
    if (mq.addEventListener) {
      mq.addEventListener('change', sync)
      return () => mq.removeEventListener('change', sync)
    }
    mq.addListener?.(sync)
    return () => mq.removeListener?.(sync)
  }, [])
  return coarse
}

export default function ComponentPicker({ slides, active, saved, onPick, onDismiss }) {
  const ref = useRef(null)
  const filterRef = useRef(null)
  const triggerRef = useRef(null)
  const optionRefs = useRef([])
  const [system, setSystem] = useState('')
  const [hasFiltered, setHasFiltered] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const reducedMotion = Boolean(useReducedMotion())
  const coarsePointer = useCoarsePointer()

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
  const visible = useMemo(
    () => slides.filter(s => !system || s.system === system),
    [slides, system],
  )

  useEffect(() => {
    const panel = ref.current
    if (!panel) return undefined
    if (!panel.open) {
      try {
        panel.showModal()
      } catch {
        // Fallback if already open in another layer
      }
    }
    const unlock = lockPageScroll('.component-picker')
    triggerRef.current?.focus({ preventScroll: true })
    return () => {
      unlock()
      if (panel.open) panel.close()
    }
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined
    const handlePointerDown = e => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [menuOpen])

  const selectOption = value => {
    if (value !== system) {
      setHasFiltered(true)
      setSystem(value)
    }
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
    e.preventDefault()
    if (menuOpen) {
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
    <FoldPanel
      as="dialog"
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
            <AnimatePresence>
              {menuOpen && (
                <FoldPanel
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
                </FoldPanel>
              )}
            </AnimatePresence>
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
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            className="component-grid"
            key={system || 'all'}
            data-filtered={hasFiltered ? 'true' : undefined}
            initial={
              reducedMotion || !hasFiltered
                ? false
                : coarsePointer
                  ? { opacity: 0 }
                  : { opacity: 0, y: 6 }
            }
            animate={{
              opacity: 1,
              y: 0,
              transition: reducedMotion
                ? { duration: 0 }
                : coarsePointer
                  ? { duration: 0.14, ease: [0.2, 0, 0, 1] }
                  : { duration: 0.24, ease: GRID_ENTER_EASE },
            }}
            exit={
              reducedMotion
                ? { opacity: 0, transition: { duration: 0 } }
                : coarsePointer
                  ? { opacity: 0, transition: { duration: 0.09, ease: GRID_EXIT_EASE } }
                  : { opacity: 0, y: -4, transition: { duration: 0.12, ease: GRID_EXIT_EASE } }
            }
          >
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
              const isSelected = active === slide.id
              return (
                <button
                  className="component-item"
                  type="button"
                  key={slide.id}
                  style={{ '--item-index': i }}
                  aria-pressed={isSelected}
                  onClick={() => onPick(slide.id)}
                >
                  <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    {slide.shortLabel}
                    <small>
                      {slide.intervalKm.toLocaleString('id-ID')} km
                      {saved(slide) && ' · Di brief'}
                    </small>
                  </span>
                  {isSelected && (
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
          </motion.div>
        </AnimatePresence>
      </div>
    </FoldPanel>
  )
}
