let cancelActive = null

function interruptOnInput(cancel) {
  const events = new AbortController()
  for (const type of ['wheel', 'touchstart', 'touchmove', 'pointerdown', 'keydown']) {
    window.addEventListener(type, cancel, { passive: true, signal: events.signal })
  }
  return () => events.abort()
}

export function isSmoothScrolling() {
  return cancelActive !== null
}

export function cancelSmoothScroll() {
  cancelActive?.()
}

export function computeTargetTop(target, id) {
  if (id === 'beranda') return 0
  const main = target.closest('main')
  const mainTop = main ? main.getBoundingClientRect().top : -window.scrollY
  let absTop = target.getBoundingClientRect().top - mainTop
  if (id === 'cek-oli') {
    const est = document.getElementById('estimasi')
    if (est) {
      absTop = est.getBoundingClientRect().top - mainTop - target.offsetHeight
    }
  }
  if (id === 'tentang-bengkel') {
    const shutterUnderlay =
      window.innerWidth >= 768 &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    return Math.max(0, Math.round(absTop + (shutterUnderlay ? window.innerHeight : 0)))
  }
  if (id === 'galeri-bengkel') {
    const desktopMorph =
      window.innerWidth >= 900 &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches &&
      target.classList.contains('galeri-oryzo')
    const morphOffset = desktopMorph
      ? Math.round(0.15 * Math.max(1, target.offsetHeight - window.innerHeight))
      : 0
    return Math.max(0, Math.round(absTop + morphOffset))
  }
  if (id === 'anatomi' || target.classList.contains('workshop-chapter')) {
    return Math.max(0, Math.round(absTop))
  }
  const navOffset = document.querySelector('.bjm-nav > .bjm-bar')?.offsetHeight ?? 0
  return Math.max(0, Math.round(absTop - navOffset))
}

function focusTarget(target) {
  if (!target) return
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1
  target.focus({ preventScroll: true })
}

export function smoothScrollToY(targetY, { duration = null, onDone = null, onCancel = null } = {}) {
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

  if (reduced || duration === 0 || Math.abs(delta) < 3) {
    window.scrollTo({ top: clampedTarget, behavior: 'instant' })
    onDone?.()
    return Promise.resolve()
  }

  const totalMs = duration ?? Math.min(950, 290 + 7 * Math.sqrt(Math.abs(delta)))
  return new Promise((resolve) => {
    let frame
    let finished = false
    let cleanup = () => {}
    function finish(completed) {
      if (finished) return
      finished = true
      cancelAnimationFrame(frame)
      cleanup()
      cancelActive = null
      if (completed) onDone?.()
      else onCancel?.()
      window.dispatchEvent(new Event('bjm:smooth-scroll-end'))
      resolve()
    }
    const cancel = () => finish(false)
    cancelActive = cancel
    // Defer listener attachment so the initiating keydown/click event finishes bubbling first.
    queueMicrotask(() => {
      if (!finished) cleanup = interruptOnInput(cancel)
    })
    const start = performance.now()
    function step(now) {
      const t = Math.max(0, Math.min(1, (now - start) / totalMs))
      // C2-continuous smootherstep for gentle acceleration and landing.
      const progress = t * t * t * (t * (t * 6 - 15) + 10)
      window.scrollTo({ top: Math.round(startY + delta * progress), behavior: 'instant' })
      if (t < 1) frame = requestAnimationFrame(step)
      else finish(true)
    }
    frame = requestAnimationFrame(step)
  })
}

export function smoothScrollToElement(el, offsetPx = 0) {
  if (!el) return Promise.resolve()
  const targetY = Math.max(0, Math.round(el.getBoundingClientRect().top + window.scrollY - offsetPx))
  return smoothScrollToY(targetY, { duration: 360 })
}

export function morphNavigate(
  rawHash,
  {
    onBeforeCommit = null,
    onAfterCommit = null,
    onCancel = null,
    updateHash = false,
    duration = null,
    viewTransition = false,
  } = {}
) {
  if (!rawHash) return false
  const hash = rawHash.startsWith('#') ? rawHash : '#' + rawHash
  const id = hash.slice(1)
  const target = document.getElementById(id)
  if (!target) return false

  if (id === 'estimasi' || id === 'info-bengkel') window.dispatchEvent(new Event('bjm:load-services'))

  if (updateHash && location.hash !== hash) {
    history.pushState(null, '', hash)
  }

  // Suspense replaces each placeholder with a section. Earlier placeholders
  // also change the destination's position, even when the target is ready.
  cancelSmoothScroll()
  onBeforeCommit?.()
  const main = target.closest('main')
  function pending() {
    const current = document.getElementById(id)
    return main && current && [...main.querySelectorAll(':scope > div:is(#anatomi, #cek-oli, #estimasi, #info-bengkel)')].some(
      el => el === current || (el.compareDocumentPosition(current) & Node.DOCUMENT_POSITION_FOLLOWING)
    )
  }
  function navigate() {
    const section = document.getElementById(id)
    if (!section) return onCancel?.()
    if (section.classList.contains('workshop-chapter')) section.dataset.entered = 'true'
    const targetTop = computeTargetTop(section, id)
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const root = document.documentElement
    const canViewTransition =
      viewTransition &&
      !reduced &&
      typeof document.startViewTransition === 'function' &&
      !root.dataset.menuMotion &&
      Math.abs(targetTop - window.scrollY) >= 40

    if (canViewTransition) {
      const jumpToken = String((Number(root.dataset.sectionJumpToken || 0) || 0) + 1)
      root.dataset.sectionJumpToken = jumpToken
      root.dataset.sectionJump = 'on'
      const transition = document.startViewTransition(() => {
        const liveTarget = document.getElementById(id)
        if (!liveTarget) return
        if (liveTarget.classList.contains('workshop-chapter')) liveTarget.dataset.entered = 'true'
        const top = computeTargetTop(liveTarget, id)
        window.scrollTo({ top, behavior: 'instant' })
        window.dispatchEvent(new Event('scroll'))
        window.dispatchEvent(new Event('bjm:menu-landed'))
        focusTarget(liveTarget)
        onAfterCommit?.()
      })
      const clearJump = () => {
        if (root.dataset.sectionJumpToken === jumpToken) {
          delete root.dataset.sectionJump
          delete root.dataset.sectionJumpToken
        }
      }
      transition.finished.then(clearJump, clearJump)
      return
    }

    smoothScrollToY(targetTop, {
      duration,
      onCancel,
      onDone: () => {
        const liveTarget = document.getElementById(id)
        if (!liveTarget) return onCancel?.()
        const top = computeTargetTop(liveTarget, id)
        if (Math.abs(top - window.scrollY) > 1) window.scrollTo({ top, behavior: 'instant' })
        if (reduced || duration === 0) {
          window.dispatchEvent(new Event('bjm:menu-landed'))
        }
        focusTarget(liveTarget)
        onAfterCommit?.()
      },
    })
  }
  if (!pending()) {
    navigate()
    return true
  }

  const observer = new MutationObserver(() => {
    if (!pending()) resume()
  })
  const cleanup = interruptOnInput(cancel)
  const timeout = setTimeout(resume, 2500)
  function clearPending() {
    observer.disconnect()
    clearTimeout(timeout)
    cleanup()
    cancelActive = null
  }
  function cancel() {
    clearPending()
    onCancel?.()
  }
  function resume() {
    clearPending()
    navigate()
  }
  cancelActive = cancel
  observer.observe(main, { childList: true })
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
  morphNavigate(hash, { viewTransition: true, ...options })
}
