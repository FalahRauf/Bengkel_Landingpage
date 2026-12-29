/**
 * Sticky-safe page scroll lock.
 *
 * Never sets `overflow: hidden` on <html> or <body>, which breaks `position: sticky`
 * ancestors (e.g. .workshop-main, .anatomy-sheet, #cek-oli, .est-receipt).
 */

const SCROLL_KEYS = new Set([
  ' ',
  'Spacebar',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  'ArrowUp',
  'ArrowDown',
])

function isEditable(el) {
  if (!el || typeof el.closest !== 'function') return false
  const tag = el.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (el.isContentEditable) return true
  return Boolean(el.closest('[contenteditable="true"]'))
}

function findScrollableAncestor(target, allowSelector) {
  if (!allowSelector || !target || typeof target.closest !== 'function') return null
  let node = target.closest(allowSelector)
  if (!node) return null

  let current = target instanceof Element ? target : node
  while (current) {
    if (current.scrollHeight > current.clientHeight + 1) {
      const style = window.getComputedStyle(current)
      const oy = style.overflowY
      if (oy === 'auto' || oy === 'scroll' || oy === 'overlay') {
        return current
      }
    }
    if (current === node) break
    current = current.parentElement
  }

  return node.scrollHeight > node.clientHeight + 1 ? node : null
}

export function lockPageScroll(allowSelector = '') {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const root = document.documentElement
  const prevOverscroll = root.style.overscrollBehavior
  root.style.overscrollBehavior = 'none'

  const onWheel = (e) => {
    const scrollable = findScrollableAncestor(e.target, allowSelector)
    if (scrollable) {
      const atTop = scrollable.scrollTop <= 0 && e.deltaY < 0
      const atBottom =
        scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 &&
        e.deltaY > 0
      if (!atTop && !atBottom) return
    }
    e.preventDefault()
  }

  const onTouchMove = (e) => {
    const scrollable = findScrollableAncestor(e.target, allowSelector)
    if (scrollable) return
    if (allowSelector && e.target?.closest?.(allowSelector)) {
      e.preventDefault()
      return
    }
    e.preventDefault()
  }

  const onKeyDown = (e) => {
    if (!SCROLL_KEYS.has(e.key)) return
    if (isEditable(e.target)) return
    if (allowSelector && e.target?.closest?.(allowSelector)) return
    e.preventDefault()
  }

  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('keydown', onKeyDown, { passive: false })

  return () => {
    root.style.overscrollBehavior = prevOverscroll
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('keydown', onKeyDown)
  }
}
