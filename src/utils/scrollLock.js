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

const SPACE_ACTIVATABLE_SELECTOR =
  'button, [role="button"], [role="checkbox"], [role="radio"], [role="switch"], summary'

const lockStack = []
let savedOverscroll = ''
let lastTouchY = null
let listenersAttached = false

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

function isSpaceActivatable(el) {
  const node = toElement(el)
  if (!node) return false
  if (node.tagName === 'BUTTON' || node.tagName === 'SUMMARY') return true
  return Boolean(safeClosest(node, SPACE_ACTIVATABLE_SELECTOR))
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

function findAllowedScrollable(target) {
  for (let i = lockStack.length - 1; i >= 0; i -= 1) {
    const selector = lockStack[i].allowSelector
    if (!selector) continue
    const found = findScrollableAncestor(target, selector)
    if (found) return found
  }
  return null
}

function matchesAnyAllowSelector(target) {
  const node = toElement(target)
  for (let i = lockStack.length - 1; i >= 0; i -= 1) {
    const selector = lockStack[i].allowSelector
    if (selector && safeClosest(node, selector)) return true
  }
  return false
}

function onWheel(e) {
  const scrollable = findAllowedScrollable(e.target)
  if (scrollable) {
    const atTop = scrollable.scrollTop <= 0 && e.deltaY < 0
    const atBottom =
      scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 &&
      e.deltaY > 0
    if (!atTop && !atBottom) return
  }
  if (e.cancelable) e.preventDefault()
}

function onTouchStart(e) {
  if (e.touches.length === 1) {
    lastTouchY = e.touches[0].clientY
  } else {
    lastTouchY = null
  }
}

function onTouchMove(e) {
  if (e.touches.length !== 1) return
  const touchY = e.touches[0].clientY
  const dy = lastTouchY === null ? 0 : touchY - lastTouchY
  lastTouchY = touchY

  const scrollable = findAllowedScrollable(e.target)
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

function onKeyDown(e) {
  if (!SCROLL_KEYS.has(e.key)) return
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (isEditable(e.target)) return
  if ((e.key === ' ' || e.key === 'Spacebar') && isSpaceActivatable(e.target)) return
  if (matchesAnyAllowSelector(e.target)) return
  if (e.cancelable) e.preventDefault()
}

function detachSharedListeners() {
  if (!listenersAttached) return
  listenersAttached = false
  window.removeEventListener('wheel', onWheel)
  window.removeEventListener('touchstart', onTouchStart)
  window.removeEventListener('touchmove', onTouchMove)
  window.removeEventListener('keydown', onKeyDown)
  lastTouchY = null
}

export function lockPageScroll(allowSelector = '') {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {}
  }

  const root = document.documentElement
  const entry = { allowSelector }
  const wasEmpty = lockStack.length === 0
  lockStack.push(entry)

  if (wasEmpty) {
    savedOverscroll = root.style.overscrollBehavior
    root.style.overscrollBehavior = 'none'
    if (root.dataset) root.dataset.bjmModalOpen = 'true'
  }

  let released = false
  const release = () => {
    if (released) return
    released = true
    const idx = lockStack.indexOf(entry)
    if (idx !== -1) lockStack.splice(idx, 1)
    if (lockStack.length === 0) {
      detachSharedListeners()
      if (root.dataset) delete root.dataset.bjmModalOpen
      root.style.overscrollBehavior = savedOverscroll
      savedOverscroll = ''
    }
  }

  if (!listenersAttached) {
    try {
      window.addEventListener('wheel', onWheel, { passive: false })
      window.addEventListener('touchstart', onTouchStart, { passive: true })
      window.addEventListener('touchmove', onTouchMove, { passive: false })
      window.addEventListener('keydown', onKeyDown, { passive: false })
      listenersAttached = true
    } catch (err) {
      detachSharedListeners()
      release()
      throw err
    }
  }

  return release
}
