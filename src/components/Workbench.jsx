import { Fragment, useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import './workbench.css'

const COPY_LINES = ['Motor susah hidup', 'atau rem mulai berdecit?']

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const lerp = (a, b, t) => a + (b - a) * t
const fit = (v, inMin, inMax, outMin = 0, outMax = 1) => {
  if (inMax === inMin) return v >= inMax ? outMax : outMin
  return lerp(outMin, outMax, clamp((v - inMin) / (inMax - inMin), 0, 1))
}
const cubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const cubicOut = (t) => 1 - Math.pow(1 - t, 3)

function createOryzoHeroDriver(layer) {
  const copyEl = layer.querySelector('.bench-copy')
  const titleEl = layer.querySelector('.bench-brand-title')
  const eyebrowWords = Array.from(layer.querySelectorAll('.oryzo-word'))
  const copyLines = Array.from(layer.querySelectorAll('.oryzo-copy-line'))
  const copyChars = Array.from(layer.querySelectorAll('.oryzo-char'))
  const ctaWrap = layer.querySelector('.bench-cta-wrap')
  const finePointerQuery = matchMedia('(pointer: fine)')

  const getNavHome = () => document.querySelector('.bjm-nav > .bjm-bar .bjm-home')

  const mobileMark = document.querySelector('.bjm-mobile-mark')
  const masks = Array.from(titleEl.querySelectorAll('.bench-word-mask'))
  let metrics = null
  let isFineDesktop = false
  let isMobileLayout = false
  let lastP = null
  let disposed = false

  function measure() {
    if (disposed) return
    const stageRect = layer.getBoundingClientRect()
    const stageW = stageRect.width || window.innerWidth || 1
    const stageH = stageRect.height || window.innerHeight || 1
    isFineDesktop = window.innerWidth >= 768 && finePointerQuery.matches
    isMobileLayout = stageW / stageH < 0.94

    const navHome = getNavHome()
    if (!navHome) return
    const labels = Array.from(navHome.querySelectorAll('.bjm-brand-word'))
    if (labels.length !== masks.length) return
    for (const word of [...masks, ...labels]) word.style.transform = ''
    const nav = navHome.getBoundingClientRect()
    const lineEl = navHome.querySelector('.bjm-brand-label')
    if (!lineEl) return
    const line = lineEl.getBoundingClientRect()
    const titleSize = parseFloat(getComputedStyle(titleEl).fontSize)
    const navSize = parseFloat(getComputedStyle(navHome).fontSize)
    if (!line.width || !titleSize || !navSize) return
    const showLogo = getComputedStyle(navHome).visibility === 'visible'
    // Measure the link, since the gear itself rotates while the title moves into it.
    const home = mobileMark?.parentElement.getBoundingClientRect()
    const toMark = !showLogo && mobileMark?.getClientRects().length > 0
    const markScale = toMark ? parseFloat(getComputedStyle(mobileMark).width) / line.width : 1
    const lineWidth = Math.min(stageW * (isMobileLayout ? .68 : .24), line.width * 2)
    const rowScale = lineWidth / line.width
    const rowLeft = isMobileLayout ? (stageW - lineWidth) / 2 : stageW * .04
    const rowY = Math.max(nav.bottom + navSize * rowScale * .8, stageH * .165)
    metrics = {
      showLogo, toMark,
      words: masks.map((mask, i) => {
        const start = mask.getBoundingClientRect()
        const end = labels[i].getBoundingClientRect()
        const inner = mask.firstElementChild
        const ox = inner.offsetLeft
        const oy = inner.offsetTop + inner.offsetHeight / 2
        mask.style.transformOrigin = `${ox}px ${oy}px`
        return {
          mask, label: labels[i],
          // The sticky stage may be offscreen when fonts finish or the window resizes.
          x: start.left - stageRect.left + ox, y: start.top - stageRect.top + oy,
          tx: toMark ? home.left + home.width / 2 + (end.left - line.left - line.width / 2) * markScale : end.left,
          ty: toMark ? home.top + home.height / 2 : end.top + end.height / 2,
          endScale: toMark ? markScale : showLogo ? 1 : rowScale,
          rowX: rowLeft + (end.left - line.left) * rowScale,
          rowY, rowScale, ratio: navSize / titleSize,
        }
      }),
    }

    if (lastP !== null) update(lastP, true)
  }

  function update(rawP, force = false) {
    if (disposed) return
    const p = clamp(rawP, 0, 1)
    if (!metrics) measure()
    if (!force && lastP !== null && Math.abs(p - lastP) < 0.00005) return
    lastP = p

    // Fade only the edge scrim, keeping per-element Oryzo scroll choreography intact.
    const scrimO = 1 - cubicOut(fit(p, 0.06, 0.36, 0, 1))
    copyEl?.style.setProperty('--scrim-o', scrimO.toFixed(3))

    const copyInert = p > 0.34
    if (copyEl && copyEl.inert !== copyInert) copyEl.inert = copyInert

    // 1. Eyebrow words: reverse-staggered (right-to-left) upward slide inside clip mask.
    const wordCount = eyebrowWords.length
    for (let i = 0; i < wordCount; i++) {
      const el = eyebrowWords[i]
      const inv = 1 - i / Math.max(1, wordCount - 1)
      const k = cubicOut(fit(p, 0.02 + inv * 0.08, 0.20 + inv * 0.08, 0, 1))
      if (k <= 0.0001) {
        if (el.style.transform) el.style.transform = ''
        if (el.style.opacity) el.style.opacity = ''
      } else {
        el.style.transform = `translate3d(0, ${(-k * 1.15).toFixed(3)}em, 0)`
        el.style.opacity = k > 0.85 ? (1 - fit(k, 0.85, 1, 0, 1)).toFixed(3) : ''
      }
    }

    // 2. Right-side copy characters: reverse-staggered opacity + desktop-only blur fade.
    const charCount = copyChars.length
    for (let i = 0; i < charCount; i++) {
      const el = copyChars[i]
      if (p <= 0.001) {
        if (el.style.opacity) el.style.opacity = ''
        if (el.style.filter) el.style.filter = ''
        continue
      }
      const inv = 1 - i / Math.max(1, charCount - 1)
      const k = fit(p, 0.02 + inv * 0.09, 0.21 + inv * 0.09, 0, 1)
      el.style.opacity = (1 - k).toFixed(3)
      if (isFineDesktop && k > 0.2) {
        el.style.filter = `blur(${((k - 0.2) * 0.34).toFixed(3)}em)`
      } else if (el.style.filter) {
        el.style.filter = ''
      }
    }

    // 3. Right-side copy lines: reverse-staggered slide right (desktop) or up (mobile).
    const lineCount = copyLines.length
    for (let i = 0; i < lineCount; i++) {
      const el = copyLines[i]
      const inv = 1 - i / Math.max(1, lineCount - 1)
      const n = cubicOut(fit(p, 0.02 + inv * 0.06, 0.24 + inv * 0.06, 0, 1))
      if (n <= 0.0001) {
        if (el.style.transform) el.style.transform = ''
      } else if (isMobileLayout) {
        el.style.transform = `translate3d(0, ${(-n * 1.4).toFixed(3)}em, 0)`
      } else {
        el.style.transform = `translate3d(${(n * 2.2).toFixed(3)}em, 0, 0)`
      }
    }

    // 4. CTA button: Phase 2 glide right (desktop) or down (mobile) + fade.
    if (ctaWrap) {
      if (p <= 0.001) {
        if (ctaWrap.style.transform) ctaWrap.style.transform = ''
        if (ctaWrap.style.opacity) ctaWrap.style.opacity = ''
        if (ctaWrap.style.pointerEvents) ctaWrap.style.pointerEvents = ''
      } else {
        const c = cubicOut(fit(p, 0.14, 0.36, 0, 1))
        ctaWrap.style.transform = isMobileLayout
          ? `translate3d(0, ${(c * 1.2).toFixed(3)}em, 0)`
          : `translate3d(${(c * 2.4).toFixed(3)}em, 0, 0)`
        ctaWrap.style.opacity = (1 - c).toFixed(3)
        ctaWrap.style.pointerEvents = c > 0.65 ? 'none' : ''
      }
    }

    // Bring the title into one line before revealing the badge behind it.
    // The two text layers share coordinates during the handoff, including in reverse.
    const navHome = getNavHome()
    if (!metrics || !navHome) return
    const align = cubicInOut(fit(p, .045, .225))
    const rise = cubicInOut(fit(p, .126, .318))
    const dock = cubicInOut(fit(p, .265, .575))
    const reveal = cubicInOut(fit(p, .405, .575))
    const handoff = cubicInOut(fit(p, .30, .39))
    const { showLogo, toMark } = metrics
    const fade = toMark ? cubicInOut(fit(p, .425, .53)) : cubicInOut(fit(p, .28, .455))
    titleEl.style.opacity = 1 - (showLogo ? handoff : fade)
    if (toMark) {
      const pulse = cubicOut(fit(p, .445, .53)) - cubicInOut(fit(p, .53, .62))
      mobileMark.style.setProperty('--mark-angle', (pulse * 35) + 'deg')
      mobileMark.style.setProperty('--mark-scale', 1 + pulse * .10)
    }
    titleEl.style.setProperty('--period-opacity', 1 - fit(p,.04,.18))
    navHome.style.setProperty('--dock-reveal', reveal)
    navHome.style.opacity = handoff
    navHome.style.pointerEvents = dock > .93 ? 'auto' : 'none'
    // Keep the shrinking title below the menu until it is aligned with the gear.
    const lift = toMark ? cubicInOut(fit(p, .36, .565)) : dock
    for (const { mask, label, x, y, tx, ty, rowX, rowY, rowScale, ratio, endScale } of metrics.words) {
      const px = lerp(lerp(x, rowX, align), showLogo || toMark ? tx : rowX, dock)
      const py = lerp(lerp(y, rowY, rise), showLogo || toMark ? ty : rowY - 18, lift)
      const scale = lerp(lerp(1, rowScale * ratio, align), endScale * ratio, dock)
      mask.style.transform = align === 0 ? '' : `translate3d(${px-x}px,${py-y}px,0) scale(${scale})`
      label.style.transform = dock === 1 ? '' : `translate3d(${px-tx}px,${py-ty}px,0) scale(${scale / ratio})`
    }
  }

  function dispose() {
    if (disposed) return
    disposed = true
    mobileMark?.style.removeProperty('--mark-angle')
    mobileMark?.style.removeProperty('--mark-scale')
    copyEl?.style.removeProperty('--scrim-o')
    if (titleEl) {
      titleEl.style.removeProperty('--period-opacity')
      for (const mask of masks) {
        mask.style.transform = ''
        mask.style.transformOrigin = ''
      }
      titleEl.style.opacity = ''
    }
    for (const el of eyebrowWords) {
      el.style.transform = ''
      el.style.opacity = ''
    }
    for (const el of copyLines) {
      el.style.transform = ''
    }
    for (const el of copyChars) {
      el.style.opacity = ''
      el.style.filter = ''
    }
    if (ctaWrap) {
      ctaWrap.style.transform = ''
      ctaWrap.style.opacity = ''
      ctaWrap.style.pointerEvents = ''
    }
    const navHome = getNavHome()
    if (navHome) {
      navHome.style.opacity = ''
      navHome.style.removeProperty('--dock-reveal')
      for (const word of navHome.querySelectorAll('.bjm-brand-word')) word.style.transform = ''
      navHome.style.transform = ''
      navHome.style.pointerEvents = ''
    }
  }

  return { measure, update, dispose }
}

function loadImageSafe(src, { timeoutMs = 4000, onLateLoad } = {}) {
  return new Promise((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    let settled = false
    let timer = 0
    const finish = (ok) => {
      if (settled) {
        if (ok && img.naturalWidth > 0) onLateLoad?.(img)
        return
      }
      settled = true
      clearTimeout(timer)
      resolve(ok && img.naturalWidth > 0 ? img : null)
    }
    const decodeAndFinish = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => finish(true), () => finish(true))
      } else {
        finish(true)
      }
    }
    img.onload = decodeAndFinish
    img.onerror = () => finish(false)
    timer = window.setTimeout(() => finish(false), timeoutMs)
    img.src = src
    if (img.complete && img.naturalWidth > 0) decodeAndFinish()
  })
}

export default function Workbench({ workshop, status, motion = true }) {
  const mount = useRef(null)
  useEffect(() => {
    const host = mount.current
    const layer = host?.parentElement
    if (!host || !layer) return
    let cancelled = false,
      dispose
    let latestPhoto = null
    let latestWood = null
    layer.removeAttribute('style')
    delete host.dataset.fallback
    delete host.dataset.ready
    layer.inert = false
    const copy = layer.querySelector('.bench-copy')
    if (copy) copy.inert = false
    const hours = layer.querySelector('.bench-hours')
    if (hours) hours.inert = false
    const heroDriver = createOryzoHeroDriver(layer)
    heroDriver.measure()

    const photoReady = loadImageSafe('/tur/bench.webp', {
      onLateLoad(img) {
        if (cancelled) return
        latestPhoto = img
        window.dispatchEvent(new CustomEvent('bjm:bench-photo'))
        dispose?.updateTextures?.(latestPhoto, latestWood)
      },
    }).then((img) => {
      if (!cancelled && img) {
        latestPhoto = img
        window.dispatchEvent(new CustomEvent('bjm:bench-photo'))
      }
      return img
    })
    const woodReady = loadImageSafe('/tur/walnut.webp', {
      onLateLoad(img) {
        if (cancelled) return
        latestWood = img
        dispose?.updateTextures?.(latestPhoto, latestWood)
      },
    }).then((img) => {
      if (!cancelled && img) latestWood = img
      return img
    })

    const fallback = () => {
      const tour = layer.closest('.tour')
      const h = host.clientHeight || window.innerHeight || 1
      const travel = tour ? -tour.getBoundingClientRect().top / h : 0
      const p = clamp(travel / 1.55, 0, 1)
      const lift = cubicInOut(fit(p, 0, 0.46, 0, 1))
      const fadeOut = fit(p, 0.72, 1, 0, 1)
      layer.style.opacity = (1 - fadeOut).toFixed(3)
      hours?.style.setProperty('--bench-lift', lift.toFixed(4))
      if (hours) hours.inert = lift > 0.65
      layer.inert = p >= 1
      layer.style.visibility = p >= 1 ? 'hidden' : 'visible'
      heroDriver.update(p)
    }

    const onResize = () => {
      heroDriver.measure()
      fallback()
    }

    fallback()
    window.addEventListener('scroll', fallback, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    document.fonts?.ready?.then(() => {
      if (!cancelled) heroDriver.measure()
    })

    Promise.all([import('./benchScene'), photoReady, woodReady])
      .then(([{ setupBench }, photoImg, woodImg]) => {
        if (cancelled) return
        dispose = setupBench(host, latestPhoto || photoImg, heroDriver, latestWood || woodImg)
        window.removeEventListener('scroll', fallback)
        window.removeEventListener('resize', onResize)
      })
      .catch((error) => {
        console.warn('WebGL fallback', error)
        if (!cancelled) {
          host.replaceChildren()
          delete host.dataset.ready
          host.dataset.fallback = 'true'
          window.dispatchEvent(new CustomEvent('bjm:bench-ready'))
        }
      })

    return () => {
      cancelled = true
      window.removeEventListener('scroll', fallback)
      window.removeEventListener('resize', onResize)
      hours?.style.removeProperty('--bench-lift')
      dispose?.()
      heroDriver.dispose()
    }
  }, [motion])

  const handleSignMove = (e) => {
    if (
      !motion ||
      e.pointerType === 'touch' ||
      (typeof matchMedia === 'function' && matchMedia('(hover: none), (pointer: coarse)').matches)
    ) {
      return
    }
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-rx', `${(-ny * 20).toFixed(2)}deg`)
    el.style.setProperty('--tilt-ry', `${(nx * 24).toFixed(2)}deg`)
    el.style.setProperty('--glare-x', `${((nx + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-y', `${((ny + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-o', '1')
    el.dataset.tilting = 'true'
  }

  const handleSignLeave = (e) => {
    const el = e.currentTarget
    el.style.setProperty('--tilt-rx', '0deg')
    el.style.setProperty('--tilt-ry', '0deg')
    el.style.setProperty('--glare-o', '0')
    delete el.dataset.tilting
  }

  const eyebrowText = `${workshop.area}${workshop.isSampleData ? ' / Demo' : ''}`
  const eyebrowWords = eyebrowText.split(/\s+/).filter(Boolean)
  const brandWords = workshop.shortName.split(/\s+/).filter(Boolean)

  let charCursor = 0
  const tokenizedCopyLines = COPY_LINES.map((line) =>
    line.split(' ').map((word, wordIdx, arr) => ({
      word,
      chars: Array.from(word, (ch) => ({ ch, index: charCursor++ })),
      spaceIndex: wordIdx < arr.length - 1 ? charCursor++ : null,
    })),
  )

  return (
    <div className="bench">
      <div className="bench-render" ref={mount} aria-hidden="true" />
      <div className="bench-copy">
        <div className="bench-name">
          <p className="bench-eyebrow">
            <span className="sr-only">{eyebrowText}</span>
            <span aria-hidden="true">
              {eyebrowWords.map((word, idx) => (
                <Fragment key={`${word}-${idx}`}>
                  <span className="oryzo-word-mask">
                    <span className="oryzo-word" style={{ '--oryzo-i': idx }}>
                      {word}
                    </span>
                  </span>
                  {idx < eyebrowWords.length - 1 ? ' ' : ''}
                </Fragment>
              ))}
            </span>
          </p>
          <h1 className="bench-brand-title" aria-label={workshop.shortName}>
            {brandWords.map((word, idx) => (
              <Fragment key={`${word}-${idx}`}>
                <span
                  className="bench-word-mask"
                  data-last={idx === brandWords.length - 1 ? 'true' : undefined}
                  aria-hidden="true"
                >
                  <span className="bench-word-inner" style={{ '--word-i': idx }}>
                    {word}
                  </span>
                </span>
                {idx < brandWords.length - 1 ? ' ' : ''}
              </Fragment>
            ))}
          </h1>
        </div>
        <div className="bench-action">
          <p className="bench-copy-lead">
            <span className="sr-only">{COPY_LINES.join(' ')}</span>
            {tokenizedCopyLines.map((words, lineIdx) => (
              <span key={lineIdx} className="oryzo-copy-line" aria-hidden="true">
                {words.map((token, wordIdx) => (
                  <Fragment key={wordIdx}>
                    <span className="oryzo-word-group">
                      {token.chars.map((item) => (
                        <span
                          key={item.index}
                          className="oryzo-char"
                          style={{ '--char-i': item.index }}
                        >
                          {item.ch}
                        </span>
                      ))}
                    </span>
                    {token.spaceIndex !== null && (
                      <span
                        className="oryzo-char oryzo-space"
                        style={{ '--char-i': token.spaceIndex }}
                      >
                        {' '}
                      </span>
                    )}
                  </Fragment>
                ))}
              </span>
            ))}
          </p>
          <div className="bench-cta-wrap">
            <a href="#estimasi" onClick={handleMorphAnchorClick}>
              Cek biaya servis <ArrowUpRight />
            </a>
          </div>
        </div>
      </div>
      <div className="bench-hours">
        <a
          href="#info-bengkel"
          onClick={handleMorphAnchorClick}
          onPointerMove={handleSignMove}
          onPointerLeave={handleSignLeave}
          onPointerCancel={handleSignLeave}
          className="bench-sign"
          data-open={status.isOpen}
          aria-label={`${status.label}. ${status.detail}. Lihat jam buka dan lokasi bengkel.`}
        >
          <span className="bench-sign-face">
            <span className="bench-sign-rivets" aria-hidden="true" />
            <strong className="bench-sign-word">
              <span className="bench-sign-dot" aria-hidden="true" />
              {status.isOpen ? 'OPEN' : 'CLOSED'}
            </strong>
            <span className="bench-sign-detail">{status.detail}</span>
          </span>
        </a>
      </div>
    </div>
  )
}
