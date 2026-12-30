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

let activeLocks = 0
let savedOverscroll = ''

function toElement(target) {
  if (!target) return null
  if (typeof Element !== 'undefined' && target instanceof Element) return target
  if (target.parentElement && typeof Element !== 'undefined' && target.parentElement instanceof Element) {
    return target.parentElement
  }
  return typeof target.closest === 'function' ? target : null
}

function safeClosest(el, selector) {
  if (!el || !selector || typeof el.closest !== 'function') return null
  try {
    return el.closest(selector)
  } catch {
    return null
  }
}

function isEditable(el) {
  const node = toElement(el)
  if (!node) return false
  const tag = node.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  if (node.isContentEditable) return true
  return Boolean(safeClosest(node, '[contenteditable="true"]'))
}

function findScrollableAncestor(target, allowSelector) {
  const startEl = toElement(target)
  const node = safeClosest(startEl, allowSelector)
  if (!node) return null

  let current = startEl || node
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
  if (activeLocks === 0) {
    savedOverscroll = root.style.overscrollBehavior
    root.style.overscrollBehavior = 'none'
    if (root.dataset) root.dataset.bjmModalOpen = 'true'
  }
  activeLocks += 1

  const onWheel = (e) => {
    const scrollable = findScrollableAncestor(e.target, allowSelector)
    if (scrollable) {
      const atTop = scrollable.scrollTop <= 0 && e.deltaY < 0
      const atBottom =
        scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 &&
        e.deltaY > 0
      if (!atTop && !atBottom) return
    }
    if (e.cancelable) e.preventDefault()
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
      if ((atTop || atBottom) && e.cancelable) {
        e.preventDefault()
      }
      return
    }
    if (e.cancelable) e.preventDefault()
  }

  const onKeyDown = (e) => {
    if (!SCROLL_KEYS.has(e.key)) return
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (isEditable(e.target)) return
    if (safeClosest(toElement(e.target), allowSelector)) return
    if (e.cancelable) e.preventDefault()
  }

  let released = false
  const release = () => {
    if (released) return
    released = true
    window.removeEventListener('wheel', onWheel)
    window.removeEventListener('touchstart', onTouchStart)
    window.removeEventListener('touchmove', onTouchMove)
    window.removeEventListener('keydown', onKeyDown)
    activeLocks = Math.max(0, activeLocks - 1)
    if (activeLocks === 0) {
      if (root.dataset) delete root.dataset.bjmModalOpen
      root.style.overscrollBehavior = savedOverscroll
      savedOverscroll = ''
    }
  }

  try {
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKeyDown, { passive: false })
  } catch (err) {
    release()
    throw err
  }

  return release
}
