import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

/**
 * FilterGrid — adapted from 21st.dev `filter-grid` for Berkah Jaya Motor (Grid Edition monochrome).
 * - Fixed-height grid container (`rows * rowHeight + (rows - 1) * gap`) so filtering never stretches the page
 * - Spring-animated sliding active chip (`layoutId`) with full keyboard radiogroup navigation
 * - `AnimatePresence mode="popLayout"` + `layout="position"` smooth card reflow
 * - Respects `prefers-reduced-motion`
 */

const CELL = {
  type: 'spring',
  stiffness: 380,
  damping: 24,
  mass: 0.68,
}
const MOVE = {
  type: 'spring',
  stiffness: 260,
  damping: 34,
  mass: 0.8,
}
const EASE = [0.23, 1, 0.32, 1]
const LEAVE = { duration: 0.14, ease: [0.4, 0, 1, 1] }
const INSTANT = { duration: 0 }

export function useFilterGrid({
  items,
  filters,
  value,
  defaultValue,
  onValueChange,
}) {
  const fallback = filters[0]?.id ?? ''
  const [internal, setInternal] = useState(() => defaultValue ?? fallback)

  const requested = value ?? internal
  const current = filters.find((f) => f.id === requested) ?? filters[0]
  const active = current?.id ?? fallback

  const emit = useRef(onValueChange)
  emit.current = onValueChange

  const counts = useMemo(() => {
    const next = {}
    for (const filter of filters) {
      let n = 0
      for (const item of items) if (filter.match(item)) n += 1
      next[filter.id] = n
    }
    return next
  }, [filters, items])

  const visible = useMemo(() => {
    const filter = filters.find((f) => f.id === active)
    if (!filter) return [...items]
    return items.filter((item) => filter.match(item))
  }, [filters, items, active])

  const select = useCallback(
    (id) => {
      if (value === undefined) setInternal(id)
      if (id !== active) emit.current?.(id)
    },
    [value, active]
  )

  return {
    active,
    activeLabel: current?.label ?? '',
    select,
    visible,
    counts,
    total: items.length,
  }
}

export function FilterGrid({
  items,
  filters,
  getKey,
  renderItem,
  getItemClassName,
  label,
  value,
  defaultValue,
  onValueChange,
  columns = 2,
  rowHeight = 118,
  maxRows = 4,
  gap = 10,
  emptyLabel = 'Tidak ada layanan yang cocok.',
  className = '',
  gridFooter = null,
}) {
  const uid = useId()
  const gridId = `${uid}-grid`
  const reduced = useReducedMotion()

  const { active, activeLabel, select, visible, counts, total } = useFilterGrid({
    items,
    filters,
    value,
    defaultValue,
    onValueChange,
  })

  const gridRef = useRef(null)
  const chips = useRef([])
  const heldFocus = useRef(false)

  const cols = Math.max(1, Math.floor(columns))
  const rows = Math.min(Math.max(1, Math.ceil(total / cols)), Math.max(1, maxRows))
  const box = rows * rowHeight + (rows - 1) * gap

  const index = Math.max(
    0,
    filters.findIndex((f) => f.id === active)
  )

  const choose = useCallback(
    (id, chipEl) => {
      const grid = gridRef.current
      heldFocus.current =
        Boolean(grid) &&
        grid.contains(document.activeElement) &&
        grid !== document.activeElement
      select(id)
      chipEl?.scrollIntoView({
        behavior: reduced ? 'auto' : 'smooth',
        inline: 'nearest',
        block: 'nearest',
      })
    },
    [select, reduced]
  )

  const settle = useCallback(() => {
    if (!heldFocus.current) return
    heldFocus.current = false
    const grid = gridRef.current
    if (grid && !grid.contains(document.activeElement)) grid.focus()
  }, [])

  const go = useCallback(
    (i) => {
      const targetIdx = (i + filters.length) % filters.length
      const next = filters[targetIdx]
      if (!next) return
      const chipEl = chips.current[targetIdx]
      chipEl?.focus()
      choose(next.id, chipEl)
    },
    [filters, choose]
  )

  const onKeyDown = (e, i) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      go(i + 1)
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      go(i - 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      go(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      go(filters.length - 1)
    }
  }

  const swap = reduced ? INSTANT : CELL
  const step = reduced ? INSTANT : { layout: MOVE, duration: 0.22, ease: EASE }
  const leave = reduced ? INSTANT : LEAVE

  const capped = Math.ceil(visible.length / cols) > Math.max(1, maxRows)

  return (
    <div className={`w-full min-w-0 max-w-full ${className}`}>
      <div
        role="radiogroup"
        aria-label={label}
        aria-controls={gridId}
        className="est-fg-chips"
      >
        {filters.map((filter, i) => {
          const on = i === index
          return (
            <button
              key={filter.id}
              ref={(node) => {
                chips.current[i] = node
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={(e) => choose(filter.id, e.currentTarget)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className="est-fg-chip group relative inline-grid h-9 select-none place-items-center rounded-full px-3.5 outline-none"
              style={{ touchAction: 'manipulation' }}
            >
              {on ? (
                <motion.span
                  aria-hidden="true"
                  layoutId={reduced ? undefined : `${uid}-thumb`}
                  transition={CELL}
                  className="absolute inset-0 rounded-full bg-[#151515]"
                />
              ) : null}

              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 rounded-full border transition-colors ${
                  on
                    ? 'border-transparent'
                    : 'border-[#d6d6d0] bg-[#ededeb] group-hover:bg-[#e1e1db]'
                }`}
              />

              <span className="relative z-[1] col-start-1 row-start-1 inline-grid">
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: on ? 0 : 1 }}
                  transition={swap}
                  className="col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-[#1d1d1b]"
                >
                  {filter.label}
                  <span className="text-[11px] tabular-nums text-[#5c5c57]">
                    {counts[filter.id]}
                  </span>
                </motion.span>
                <motion.span
                  aria-hidden="true"
                  initial={false}
                  animate={{ opacity: on ? 1 : 0 }}
                  transition={swap}
                  className="col-start-1 row-start-1 inline-flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium text-[#f4f4f0]"
                >
                  {filter.label}
                  <span className="text-[11px] tabular-nums opacity-75">
                    {counts[filter.id]}
                  </span>
                </motion.span>
                <span className="sr-only">
                  {filter.label}, {counts[filter.id]} dari {total}
                </span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="est-fg-viewport relative mt-3" data-scrollable={capped || undefined}>
        <ul
          id={gridId}
          ref={gridRef}
          tabIndex={-1}
          className={`est-fg-grid relative outline-none ${
            capped ? 'overflow-y-auto overscroll-auto est-fg-grid--capped' : 'overflow-y-hidden'
          }`}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridAutoRows: `${rowHeight}px`,
            gap: `${gap}px`,
            height: `${box}px`,
          }}
        >
          <AnimatePresence
            initial={false}
            mode="popLayout"
            onExitComplete={settle}
          >
            {visible.map((item) => {
              const extraClass = getItemClassName?.(item) ?? ''
              return (
                <motion.li
                  key={getKey(item)}
                  layout={reduced ? false : 'position'}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97, transition: leave }}
                  transition={step}
                  className={`est-fg-card min-w-0 overflow-hidden ${extraClass}`}
                >
                  {renderItem(item)}
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>

        <AnimatePresence initial={false}>
          {visible.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: leave }}
              transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
              className="pointer-events-none absolute inset-0 grid place-items-center"
            >
              <span className="text-[13px] text-[#5c5c57]">{emptyLabel}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {gridFooter}
      </div>

      <p aria-live="polite" className="sr-only">
        {activeLabel}: {visible.length} dari {total} layanan ditampilkan
      </p>
    </div>
  )
}

export default FilterGrid
