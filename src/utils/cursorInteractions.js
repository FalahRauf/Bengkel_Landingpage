/**
 * Desktop pointer micro-interactions:
 * 1. Elastic downward letter-squish wave on major display headings when swept by the cursor.
 * 2. Magnetic pull-toward-cursor physics on interactive buttons & pills.
 *
 * Automatically skipped on touch/coarse-pointer devices and when prefers-reduced-motion is set.
 */

const SQUISH_SELECTOR = [
  'main .workshop-chapter h2.font-display',
  '.story-chapter-card h2',
  '.gallery-wall-heading',
  '.collage-title-primary h2',
  '.footer-signature',
].join(', ')

const MAGNETIC_SELECTOR = [
  '.lg-bubble',
  '.lg-chip',
  '.tour-foot button',
  '.tour-foot a',
  '.story-rail-btn',
  '#anatomi .orb-stage .orb-actions button',
  '#anatomi .orb-stage .orb-adjust button',
  'main .workshop-chapter button:not([disabled])',
  'main .workshop-chapter a[href]',
  'footer .footer-chat',
].join(', ')

/**
 * Smooth downward squish factor in [0, 1] as cursor approaches a letter center.
 */
export function computeLetterSquish(distance, radius) {
  if (!Number.isFinite(distance) || !Number.isFinite(radius) || radius <= 0) return 0
  if (distance >= radius) return 0
  const norm = Math.max(0, 1 - distance / radius)
  return Math.pow(norm, 1.55)
}

/**
 * Computes bounded magnetic pull offset { x, y } in px toward the pointer.
 */
export function computeMagneticOffset(pointerX, pointerY, rect, maxPull = 9) {
  if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 }
  const cx = rect.left + rect.width * 0.5
  const cy = rect.top + rect.height * 0.5
  const dx = (pointerX - cx) / (rect.width * 0.5)
  const dy = (pointerY - cy) / (rect.height * 0.5)
  const clampedX = Math.max(-1, Math.min(1, dx))
  const clampedY = Math.max(-1, Math.min(1, dy))
  return {
    x: +(clampedX * maxPull).toFixed(2),
    y: +(clampedY * maxPull * 0.78).toFixed(2),
  }
}

/** Splits a plain-text heading into accessible word/char spans for elastic letter squish. */
function enhanceSquishHeading(el) {
  if (!el || el.dataset.squishReady === '1') return
  // Only enhance elements whose content is purely text nodes (never clobber React sub-trees)
  if (el.childElementCount > 0) return
  const raw = el.textContent
  if (!raw || !raw.trim()) return

  el.dataset.squishReady = '1'
  el.classList.add('squish-heading')
  if (!el.getAttribute('aria-label') && el.getAttribute('aria-hidden') !== 'true') {
    el.setAttribute('aria-label', raw.trim())
  }

  const frag = document.createDocumentFragment()
  const tokens = raw.split(/(\s+)/)
  let order = 0
  for (const token of tokens) {
    if (!token) continue
    if (/^\s+$/.test(token)) {
      frag.appendChild(document.createTextNode(token))
      continue
    }
    const wordSpan = document.createElement('span')
    wordSpan.className = 'squish-word'
    wordSpan.setAttribute('aria-hidden', 'true')
    for (const ch of Array.from(token)) {
      const charSpan = document.createElement('span')
      charSpan.className = 'squish-char'
      charSpan.style.setProperty('--order', order++)
      charSpan.textContent = ch
      wordSpan.appendChild(charSpan)
    }
    frag.appendChild(wordSpan)
  }
  el.replaceChildren(frag)
}

export function initCursorInteractions() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  const finePointer = window.matchMedia?.('(any-hover: hover) and (any-pointer: fine)')
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
  if (!finePointer?.matches || reducedMotion?.matches) return () => {}

  // 1. Enhance initial & dynamically added display headings
  const scanHeadings = () => {
    document.querySelectorAll(SQUISH_SELECTOR).forEach(enhanceSquishHeading)
  }
  scanHeadings()

  let scanTimer = 0
  const observer = new MutationObserver(() => {
    if (scanTimer) return
    scanTimer = window.setTimeout(() => {
      scanTimer = 0
      scanHeadings()
    }, 180)
  })
  const observeTargets = [document.getElementById('main'), document.querySelector('.workshop-footer')].filter(Boolean)
  if (observeTargets.length) {
    observeTargets.forEach((el) => observer.observe(el, { childList: true, subtree: true }))
  } else {
    observer.observe(document.body, { childList: true, subtree: true })
  }

  // 2. Elastic Letter Squish tracking
  let activeHeading = null
  let cachedChars = []
  let activeRadius = 110
  let squishRaf = 0
  let lastSquishX = 0
  let lastSquishY = 0

  const resetHeading = (heading) => {
    if (!heading) return
    heading.querySelectorAll('.squish-char').forEach((ch) => {
      if (ch.style.getPropertyValue('--squish')) {
        ch.style.removeProperty('--squish')
      }
    })
  }

  const cacheHeadingGeometry = (heading) => {
    const chars = Array.from(heading.querySelectorAll('.squish-char'))
    const fontSize = parseFloat(getComputedStyle(heading).fontSize) || 56
    activeRadius = Math.max(64, Math.min(180, fontSize * 1.55))
    cachedChars = chars.map((el) => {
      const r = el.getBoundingClientRect()
      return { el, cx: r.left + r.width * 0.5, cy: r.top + r.height * 0.5 }
    })
  }

  const paintSquish = () => {
    squishRaf = 0
    if (!activeHeading) return
    for (const item of cachedChars) {
      const dist = Math.hypot(lastSquishX - item.cx, lastSquishY - item.cy)
      const s = computeLetterSquish(dist, activeRadius)
      if (s > 0.005) {
        item.el.style.setProperty('--squish', s.toFixed(3))
      } else if (item.el.style.getPropertyValue('--squish')) {
        item.el.style.removeProperty('--squish')
      }
    }
  }

  // 3. Magnetic Button Pull tracking
  let activeMagnetic = null
  let activeMagRect = null

  const releaseMagnetic = () => {
    if (!activeMagnetic) return
    activeMagnetic.classList.remove('is-magnetic-pull')
    activeMagnetic.style.removeProperty('translate')
    activeMagnetic = null
    activeMagRect = null
  }

  const isMagneticEligible = (el) => {
    if (!el || el.disabled) return false
    if (el.closest('[inert], #cek-oli, #estimasi, #info-bengkel')) return false
    const rect = el.getBoundingClientRect()
    // Keep magnetic pull on crisp buttons/pills, never wobble giant cards or full-width panels
    return rect.width >= 32 && rect.width <= 340 && rect.height >= 28 && rect.height <= 120
  }

  const onPointerMove = (event) => {
    if (event.pointerType !== 'mouse') {
      releaseMagnetic()
      if (activeHeading) {
        resetHeading(activeHeading)
        activeHeading = null
        cachedChars = []
      }
      return
    }

    const target = event.target

    // Handle letter squish
    const heading = target?.closest?.('.squish-heading') || null
    if (heading !== activeHeading) {
      resetHeading(activeHeading)
      activeHeading = heading
      cachedChars = []
      if (activeHeading) cacheHeadingGeometry(activeHeading)
    }
    if (activeHeading) {
      lastSquishX = event.clientX
      lastSquishY = event.clientY
      if (!squishRaf) squishRaf = requestAnimationFrame(paintSquish)
    }

    // Handle magnetic pull
    const mag = target?.closest?.(MAGNETIC_SELECTOR) || null
    if (activeMagnetic && !isMagneticEligible(activeMagnetic)) {
      releaseMagnetic()
    }
    if (mag !== activeMagnetic) {
      releaseMagnetic()
      if (mag && isMagneticEligible(mag)) {
        activeMagnetic = mag
        activeMagRect = mag.getBoundingClientRect()
        mag.classList.add('is-magnetic', 'is-magnetic-pull')
      }
    }
    if (activeMagnetic && activeMagRect) {
      const pullStrength = activeMagnetic.classList.contains('lg-bubble') ? 5 : 3.5
      const { x, y } = computeMagneticOffset(event.clientX, event.clientY, activeMagRect, pullStrength)
      activeMagnetic.style.translate = `${x}px ${y}px`
    }
  }

  const clearAll = () => {
    releaseMagnetic()
    if (squishRaf) {
      cancelAnimationFrame(squishRaf)
      squishRaf = 0
    }
    if (activeHeading) {
      resetHeading(activeHeading)
      activeHeading = null
      cachedChars = []
    }
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('pointerdown', releaseMagnetic, { passive: true })
  window.addEventListener('click', releaseMagnetic, { passive: true })
  window.addEventListener('scroll', clearAll, { passive: true })
  window.addEventListener('resize', clearAll, { passive: true })
  window.addEventListener('blur', clearAll)
  document.documentElement.addEventListener('pointerleave', clearAll)

  return () => {
    observer.disconnect()
    if (scanTimer) clearTimeout(scanTimer)
    clearAll()
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerdown', releaseMagnetic)
    window.removeEventListener('click', releaseMagnetic)
    window.removeEventListener('scroll', clearAll)
    window.removeEventListener('resize', clearAll)
    window.removeEventListener('blur', clearAll)
    document.documentElement.removeEventListener('pointerleave', clearAll)
  }
}
