/**
 * Smooth Eased Navigation Engine (Ardanprem-inspired) for Berkah Jaya Motor.
 *
 * Replaces abrupt `scrollIntoView({ behavior: 'instant' })` jumps with silky
 * quintic/cubic eased vertical scrolling (~0.7s–1.2s scaled by distance),
 * coordinating with the Navbar scrollspy so the active pill springs cleanly
 * straight to the selected destination without intermediate flicker.
 */

let activeScrollRaf = 0
let programmaticUntil = 0
let activeScrollListeners = new Set()

export function isProgrammaticScroll() {
  return performance.now() < programmaticUntil
}

export function cancelSmoothScroll() {
  if (activeScrollRaf) {
    cancelAnimationFrame(activeScrollRaf)
    activeScrollRaf = 0
  }
  programmaticUntil = 0
}

export function onMorphNavigate(listener) {
  activeScrollListeners.add(listener)
  return () => activeScrollListeners.delete(listener)
}

function easeInOutQuint(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2
}

export function computeTargetTop(target, id) {
  if (id === 'beranda') return 0
  const rect = target.getBoundingClientRect()
  const absTop = rect.top + window.scrollY
  if (id === 'anatomi' || id === 'galeri-bengkel' || id === 'tentang-bengkel') {
    return Math.max(0, Math.round(absTop))
  }
  const navOffset = window.innerWidth < 1024 ? 58 : 72
  return Math.max(0, Math.round(absTop - navOffset))
}

function focusTarget(target) {
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1
  target.focus({ preventScroll: true })
}

export function smoothScrollToY(targetY, { duration = null, onDone = null } = {}) {
  cancelSmoothScroll()
  const reduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const startY = window.scrollY
  const clampedTarget = Math.max(
    0,
    Math.min(targetY, Math.max(0, document.documentElement.scrollHeight - window.innerHeight))
  )
  const delta = clampedTarget - startY

  if (reduced || Math.abs(delta) < 3) {
    window.scrollTo({ top: clampedTarget, behavior: 'instant' })
    onDone?.()
    return Promise.resolve()
  }

  // Distance-adaptive duration (680ms for nearby sections up to 1180ms for full-page sweeps)
  const dist = Math.abs(delta)
  const totalMs =
    duration ?? Math.round(Math.min(1180, Math.max(660, 560 + dist * 0.085)))

  programmaticUntil = performance.now() + totalMs + 120

  const abortOnUserInput = () => {
    cancelSmoothScroll()
    cleanupInput()
  }
  const cleanupInput = () => {
    window.removeEventListener('wheel', abortOnUserInput)
    window.removeEventListener('touchstart', abortOnUserInput)
  }
  window.addEventListener('wheel', abortOnUserInput, { passive: true, once: true })
  window.addEventListener('touchstart', abortOnUserInput, { passive: true, once: true })

  return new Promise((resolve) => {
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / totalMs)
      const eased = easeInOutQuint(t)
      window.scrollTo({ top: Math.round(startY + delta * eased), behavior: 'instant' })
      if (t < 1 && activeScrollRaf) {
        activeScrollRaf = requestAnimationFrame(step)
      } else {
        activeScrollRaf = 0
        programmaticUntil = 0
        cleanupInput()
        onDone?.()
        resolve()
      }
    }
    activeScrollRaf = requestAnimationFrame(step)
  })
}

export function smoothScrollToElement(el, offsetPx = 0) {
  if (!el) return Promise.resolve()
  const targetY = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - offsetPx))
  return smoothScrollToY(targetY, { duration: 540 })
}

/**
 * Smoothly glide to the destination section while notifying Navbar to spring
 * its active pill directly onto the chosen link.
 */
export function morphNavigate(
  rawHash,
  { onBeforeCommit = null, onAfterCommit = null, updateHash = false } = {}
) {
  if (!rawHash) return false
  const hash = rawHash.startsWith('#') ? rawHash : '#' + rawHash
  const id = hash.slice(1)
  const target = document.getElementById(id)
  if (!target) return false

  if (updateHash && location.hash !== hash) {
    history.pushState(null, '', hash)
  }

  onBeforeCommit?.()

  // Notify Navbar pill to immediately spring to destination link
  for (const fn of activeScrollListeners) {
    try {
      fn(id)
    } catch {}
  }

  // Ensure lazy chapter header is revealed cleanly upon arrival
  if (target.classList.contains('workshop-chapter')) {
    target.dataset.entered = 'true'
  }

  const targetTop = computeTargetTop(target, id)
  smoothScrollToY(targetTop, {
    onDone: () => {
      const liveTarget = document.getElementById(id) || target
      if (liveTarget.classList.contains('workshop-chapter')) {
        liveTarget.dataset.entered = 'true'
      }
      focusTarget(liveTarget)
      onAfterCommit?.()
    },
  })
  return true
}

/**
 * Convenience click handler for any in-page `<a href="#section">` link.
 */
export function handleMorphAnchorClick(event, options = {}) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return
  }
  const el = event.currentTarget
  const hash = el?.getAttribute?.('href') || el?.hash
  if (!hash || !hash.startsWith('#') || hash.length < 2) return
  if (!document.getElementById(hash.slice(1))) return
  event.preventDefault()
  morphNavigate(hash, options)
}
