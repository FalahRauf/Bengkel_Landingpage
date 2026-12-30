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

let activeLocks = 0

export function lockPageScroll(allowSelector = '') {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const root = document.documentElement
  const prevOverscroll = root.style.overscrollBehavior
  root.style.overscrollBehavior = 'none'
  activeLocks += 1
  root.dataset.bjmModalOpen = 'true'
  let released = false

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

  let lastTouchY = null

  const onTouchStart = (e) => {
    if (e.touches.length === 1) {
      lastTouchY = e.touches[0].clientY
    } else {
      lastTouchY = null
    }
  }

  const onTouchMove = (e) => {
    if (e.touches.length !== 1) return
    const touchY = e.touches[0].clientY
    const dy = lastTouchY === null ? 0 : touchY - lastTouchY
    lastTouchY = touchY

    const scrollable = findScrollableAncestor(e.target, allowSelector)
    if (scrollable) {
      const atTop = scrollable.scrollTop <= 0 && dy > 0
      const atBottom =
        scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 &&
        dy < 0
      if (atTop || atBottom) {
        e.preventDefault()
      }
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
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('keydown', onKeyDown, { passive: false })

  return () => {
    if (released) return
    released = true
    activeLocks = Math.max(0, activeLocks - 1)
    if (activeLocks === 0) {
      delete root.dataset.bjmModalOpen
    }
    root.style.overscrollBehavior = prevOverscroll
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('keydown', onKeyDown)
  }
}
