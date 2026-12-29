import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { smoothScrollToY } from '../utils/morphNavigate'
import './workshop-gallery-wall.css'

const SLIDES = [
  { file: '/tur/story/bjm-1782.webp', caption: 'Cek kelistrikan', tag: 'Diagnosa' },
  { file: '/tur/bjm-trail/05.webp', caption: 'Sakelar setang', tag: 'Kontrol' },
  { file: '/tur/story/bjm-1777.webp', caption: 'Peralatan bengkel', tag: 'Workshop' },
  { file: '/tur/bjm-trail/01.webp', caption: 'Tampak depan bengkel', tag: 'Lokasi' },
  { file: '/tur/bjm-trail/11.webp', caption: 'Nota servis resmi', tag: 'Transparan' },
  { file: '/tur/story/bjm-1774.webp', caption: 'Di Jalan Senopati', tag: 'Purwokerto' },
  { file: '/tur/bjm-trail/06.webp', caption: 'Pemeriksaan kabel', tag: 'Kelistrikan' },
  { file: '/tur/story/bjm-1784.webp', caption: 'Di balik setang', tag: 'Servis' },
  // Final slide starts as a clean framed studio photo before expanding into live 3D #anatomi.
  { file: '/anatomy/collection/02-1040.webp', caption: 'Anatomi motor', tag: 'Anatomi 3D', isAnatomyPhoto: true },
]

const TOTAL_SLOTS = SLIDES.length
const LAST_INDEX = TOTAL_SLOTS - 1
const GAP_SIZE = 6
const BORDER_SIZE = 1
const DOT_MAX_RADIUS = 4.5
const DOT_INSET = 13
const INNER_ROTATION_DEG = -10
const INNER_SCALE = 0.18
const SLIDE_START = 0.02
const SLIDE_END = 0.80

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeSineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2
const easeCubicOut = (t) => 1 - Math.pow(1 - t, 3)
const easeCubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeBackOut = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}

function fit(v, inMin, inMax, outMin = 0, outMax = 1, ease = null) {
  const t = clamp((v - inMin) / (inMax - inMin))
  const e = ease ? ease(t) : t
  return outMin + (outMax - outMin) * e
}

// Oryzo stepped dwell + sineInOut glide between consecutive gallery cards.
function steppedIndex(raw) {
  const clamped = clamp(raw, 0, LAST_INDEX)
  const step = Math.floor(clamped)
  if (step >= LAST_INDEX) return LAST_INDEX
  const frac = clamped - step
  return step + fit(frac, 0.1, 0.9, 0, 1, easeSineInOut)
}

function drawDashedFrame(ctx, w, h, dpr, borderW, borderH, drawProgress, dotScale) {
  ctx.save()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w + 1, h + 1)

  if (drawProgress > 0.002) {
    const x0 = (w - borderW) / 2
    const y0 = (h - borderH) / 2
    const perimeter = (borderW + borderH) * 2
    const activeLen = perimeter * clamp(drawProgress)

    ctx.lineWidth = BORDER_SIZE
    ctx.strokeStyle = 'rgba(20, 22, 26, 0.42)'
    ctx.setLineDash([3, 3])
    ctx.beginPath()

    // Draw clockwise from top-left matching Oryzo's WearableSectionCanvas.
    let rem = activeLen
    const segs = [
      [x0, y0, x0 + borderW, y0, borderW],
      [x0 + borderW, y0, x0 + borderW, y0 + borderH, borderH],
      [x0 + borderW, y0 + borderH, x0, y0 + borderH, borderW],
      [x0, y0 + borderH, x0, y0, borderH],
    ]
    ctx.moveTo(x0, y0)
    for (const [sx, sy, ex, ey, len] of segs) {
      if (rem <= 0) break
      const ratio = Math.min(1, rem / len)
      ctx.lineTo(lerp(sx, ex, ratio), lerp(sy, ey, ratio))
      rem -= len
    }
    ctx.stroke()
    ctx.setLineDash([])
  }

  if (dotScale > 0.002) {
    const cx = (w + borderW) / 2 - DOT_INSET
    const cy = (h - borderH) / 2 + DOT_INSET
    ctx.fillStyle = '#c94c14'
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0, DOT_MAX_RADIUS * dotScale), 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

export default function WorkshopGalleryWall({ workshop }) {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const backdropRef = useRef(null)
  const mainRef = useRef(null)
  const canvasRef = useRef(null)
  const trackRef = useRef(null)
  const innerRefs = useRef([])
  const leftTrackRef = useRef(null)
  const rightTrackRef = useRef(null)
  const leftThumbsWrapRef = useRef(null)
  const rightThumbsWrapRef = useRef(null)
  const copyRef = useRef(null)
  const indicatorBarRef = useRef(null)

  const [motionEnabled, setMotionEnabled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: no-preference)').matches
      : true,
  )
  const [activeSlot, setActiveSlot] = useState(0)
  const activeSlotRef = useRef(0)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: no-preference)')
    const onChange = () => setMotionEnabled(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  function scrollToSlot(targetIdx) {
    const section = sectionRef.current
    if (!section) return
    const clamped = clamp(Math.round(targetIdx), 0, LAST_INDEX)
    const sectionTop = section.getBoundingClientRect().top + window.scrollY
    const travel = Math.max(1, section.offsetHeight - window.innerHeight)
    const pTarget = SLIDE_START + (clamped / LAST_INDEX) * (SLIDE_END - SLIDE_START)
    smoothScrollToY(Math.round(sectionTop + pTarget * travel), { duration: 480 })
  }

  useEffect(() => {
    if (!motionEnabled) return
    const section = sectionRef.current
    const stage = stageRef.current
    const backdrop = backdropRef.current
    const main = mainRef.current
    const canvas = canvasRef.current
    const track = trackRef.current
    if (!section || !stage || !backdrop || !main || !canvas || !track) return

    const ctx = canvas.getContext('2d')
    let rafId = 0
    let lastTime = 0
    let targetP = 0
    let smoothP = 0
    let enterP = 1
    let targetEnterP = 1
    let metrics = {
      stageW: 1440,
      stageH: 900,
      mainLeft: 440,
      mainTop: 100,
      mainW: 560,
      mainH: 700,
      thumbStep: 210,
      canvasW: 574,
      canvasH: 714,
      borderW: 573,
      borderH: 713,
      dpr: 1,
    }
    let lastClip = ''
    let lastCanvasKey = ''

    const measure = () => {
      const stageRect = stage.getBoundingClientRect()
      const mainRect = main.getBoundingClientRect()
      const sampleThumb = rightTrackRef.current?.querySelector('.galeri-thumb-item')
      const thumbRect = sampleThumb?.getBoundingClientRect()
      const thumbW = thumbRect?.width || mainRect.width * 0.35
      const thumbGap = thumbW * 0.085
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const canvasW = mainRect.width + (BORDER_SIZE + GAP_SIZE) * 2
      const canvasH = mainRect.height + (BORDER_SIZE + GAP_SIZE) * 2

      canvas.width = Math.ceil(canvasW * dpr)
      canvas.height = Math.ceil(canvasH * dpr)
      canvas.style.width = `${canvasW}px`
      canvas.style.height = `${canvasH}px`

      metrics = {
        stageW: stageRect.width || window.innerWidth,
        stageH: stageRect.height || window.innerHeight,
        mainLeft: mainRect.left - stageRect.left,
        mainTop: mainRect.top - stageRect.top,
        mainW: mainRect.width,
        mainH: mainRect.height,
        thumbStep: thumbW + thumbGap,
        canvasW,
        canvasH,
        borderW: mainRect.width + (BORDER_SIZE / 2 + GAP_SIZE) * 2,
        borderH: mainRect.height + (BORDER_SIZE / 2 + GAP_SIZE) * 2,
        dpr,
      }
      lastCanvasKey = ''
      lastClip = ''
    }

    const render = () => {
      const p = smoothP
      const rawIdx = fit(p, SLIDE_START, SLIDE_END, 0, LAST_INDEX)
      const index = steppedIndex(rawIdx)

      const nearest = Math.min(LAST_INDEX, Math.round(index))
      if (nearest !== activeSlotRef.current) {
        activeSlotRef.current = nearest
        setActiveSlot(nearest)
      }

      // Brief dwell on the framed Anatomy photo (0.80..0.84), then dissolve photo & expand portal (0.84..0.985).
      const fadeOut = fit(p, 0.83, 0.90, 0, 1, easeCubicOut)
      const photoDissolve = fit(p, 0.84, 0.915, 0, 1, easeCubicInOut)
      const expand = fit(p, 0.84, 0.985, 0, 1, easeCubicInOut)
      const stageDone = p >= 0.992

      stage.style.visibility = stageDone ? 'hidden' : 'visible'
      stage.style.pointerEvents = stageDone ? 'none' : ''

      // Keep #anatomi's + pins, switcher, and heading quiet while the photo dissolves & portal expands.
      const anatomyEl = document.getElementById('anatomi')
      if (anatomyEl) {
        const maskChrome = p > 0.72 && p < 0.945
        if (maskChrome) {
          if (anatomyEl.dataset.portalMask !== 'on') anatomyEl.dataset.portalMask = 'on'
        } else if (anatomyEl.dataset.portalMask) {
          delete anatomyEl.dataset.portalMask
        }
      }

      // Horizontal main track + Oryzo per-card inner tilt (-10deg) and zoom (1.18x).
      const offsetX = index * metrics.mainW
      track.style.transform = `translate3d(${-offsetX.toFixed(2)}px, 0, 0)`

      for (let i = 0; i < SLIDES.length; i++) {
        const inner = innerRefs.current[i]
        if (!inner) continue
        const isLast = i === LAST_INDEX
        const rel = clamp(index - i, -1.2, 1.2)
        const visible = isLast
          ? Math.abs(rel) < 1.18 && photoDissolve < 0.995
          : Math.abs(rel) < 1.18 && expand < 0.08
        inner.style.visibility = visible ? 'visible' : 'hidden'
        if (!visible) continue
        const rot = rel * INNER_ROTATION_DEG
        const sc = 1 + Math.abs(rel) * INNER_SCALE + (isLast ? photoDissolve * 0.14 : 0)
        inner.style.transform = `rotate(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`
        if (isLast) {
          inner.style.opacity = (1 - photoDissolve).toFixed(3)
        } else if (inner.style.opacity) {
          inner.style.opacity = ''
        }
      }

      // Lockstep left/right 35%-scale thumbnail tracks.
      const thumbShift = index * metrics.thumbStep
      const thumbAlpha = (1 - fadeOut) * clamp(enterP * 1.4)
      const thumbOffset = (1 - clamp(enterP)) * 42 + fadeOut * 42
      if (leftTrackRef.current) {
        leftTrackRef.current.style.transform = `translate3d(${(-thumbShift - thumbOffset).toFixed(2)}px, -50%, 0)`
      }
      if (rightTrackRef.current) {
        rightTrackRef.current.style.transform = `translate3d(${(-thumbShift + thumbOffset).toFixed(2)}px, -50%, 0)`
      }
      if (leftThumbsWrapRef.current) {
        leftThumbsWrapRef.current.style.opacity = thumbAlpha.toFixed(3)
        leftThumbsWrapRef.current.style.pointerEvents = thumbAlpha > 0.25 ? 'auto' : 'none'
      }
      if (rightThumbsWrapRef.current) {
        rightThumbsWrapRef.current.style.opacity = thumbAlpha.toFixed(3)
        rightThumbsWrapRef.current.style.pointerEvents = thumbAlpha > 0.25 ? 'auto' : 'none'
      }

      // Left heading & progress indicator fade out cleanly before full portal expansion.
      if (copyRef.current) {
        copyRef.current.style.opacity = (1 - fadeOut).toFixed(3)
        copyRef.current.style.transform = `translate3d(0, ${(-fadeOut * 20).toFixed(2)}px, 0)`
      }
      if (indicatorBarRef.current) {
        const barPct = clamp(index / LAST_INDEX) * 100
        indicatorBarRef.current.style.transform = `scaleY(${(0.12 + 0.88 * (barPct / 100)).toFixed(4)})`
        indicatorBarRef.current.parentElement.style.opacity = (1 - fadeOut).toFixed(3)
      }

      // Animated dashed focus frame + top-right copper corner dot.
      const borderProg = fit(enterP, 0.15, 0.92, 0, 1, easeCubicOut) * (1 - fadeOut)
      const dotScale = fit(enterP, 0.3, 1, 0, 1, easeBackOut) * (1 - fadeOut)
      const canvasKey = `${borderProg.toFixed(3)}|${dotScale.toFixed(3)}`
      if (canvasKey !== lastCanvasKey && ctx) {
        lastCanvasKey = canvasKey
        drawDashedFrame(
          ctx,
          metrics.canvasW,
          metrics.canvasH,
          metrics.dpr,
          metrics.borderW,
          metrics.borderH,
          borderProg,
          dotScale,
        )
      }

      // Punch & expand the evenodd live 3D portal cutout ONLY once the Anatomy photo starts dissolving.
      let nextClip = 'none'
      if (expand > 0.001 && !stageDone) {
        const mL = metrics.mainLeft
        const mT = metrics.mainTop
        const mR = mL + metrics.mainW
        const mB = mT + metrics.mainH
        const holeL = lerp(mL, 0, expand)
        const holeR = lerp(mR, metrics.stageW, expand)
        const holeT = lerp(mT, 0, expand)
        const holeB = lerp(mB, metrics.stageH, expand)
        const W = metrics.stageW
        const H = metrics.stageH
        nextClip = `polygon(evenodd, 0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px, 0px 0px, ${holeL.toFixed(1)}px ${holeT.toFixed(1)}px, ${holeR.toFixed(1)}px ${holeT.toFixed(1)}px, ${holeR.toFixed(1)}px ${holeB.toFixed(1)}px, ${holeL.toFixed(1)}px ${holeB.toFixed(1)}px, ${holeL.toFixed(1)}px ${holeT.toFixed(1)}px)`
      }
      if (nextClip !== lastClip) {
        lastClip = nextClip
        backdrop.style.clipPath = nextClip
        backdrop.style.webkitClipPath = nextClip
      }
    }

    const tick = (now) => {
      rafId = 0
      const dt = lastTime ? Math.min(64, now - lastTime) : 16
      lastTime = now
      const k = 1 - Math.exp(-dt / 76)
      smoothP += (targetP - smoothP) * k
      enterP += (targetEnterP - enterP) * k
      if (Math.abs(targetP - smoothP) < 0.00035) smoothP = targetP
      if (Math.abs(targetEnterP - enterP) < 0.001) enterP = targetEnterP
      render()
      if (smoothP !== targetP || enterP !== targetEnterP) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const syncScroll = (instant = false) => {
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight || 900
      const travel = Math.max(1, section.offsetHeight - vh)
      targetP = clamp(-rect.top / travel)
      targetEnterP = clamp((vh - rect.top) / (vh * 0.85))
      if (instant) {
        smoothP = targetP
        enterP = targetEnterP
        render()
        return
      }
      if (!rafId) {
        lastTime = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    const onResize = () => {
      measure()
      syncScroll(true)
    }

    const onScroll = () => syncScroll(false)

    // Subtle horizontal swipe on the center frame steps cleanly to prev/next photo.
    let swipeStart = null
    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      swipeStart = { x: e.clientX, y: e.clientY }
    }
    const onPointerUp = (e) => {
      if (!swipeStart) return
      const dx = e.clientX - swipeStart.x
      const dy = e.clientY - swipeStart.y
      swipeStart = null
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const cur = Math.min(LAST_INDEX, activeSlotRef.current)
        scrollToSlot(dx < 0 ? cur + 1 : cur - 1)
      }
    }

    measure()
    syncScroll(true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    main.addEventListener('pointerdown', onPointerDown, { passive: true })
    main.addEventListener('pointerup', onPointerUp, { passive: true })

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      main.removeEventListener('pointerdown', onPointerDown)
      main.removeEventListener('pointerup', onPointerUp)
      stage.removeAttribute('style')
      backdrop.removeAttribute('style')
      const anatomyEl = document.getElementById('anatomi')
      if (anatomyEl) delete anatomyEl.dataset.portalMask
    }
  }, [motionEnabled])

  const activePhoto = SLIDES[Math.min(activeSlot, LAST_INDEX)]

  if (!motionEnabled) {
    return (
      <section id="galeri-bengkel" className="galeri-static" aria-labelledby="gallery-title">
        <div className="galeri-static-inner">
          <header className="galeri-static-head">
            <span className="galeri-eyebrow">{workshop.shortName}</span>
            <h2 id="gallery-title">Galeri Bengkel</h2>
            <p>{workshop.area}</p>
          </header>
          <div className="galeri-static-grid">
            {SLIDES.filter((s) => !s.isAnatomyPhoto).map((photo, idx) => (
              <figure key={photo.file} className="galeri-static-card">
                <img src={photo.file} alt={photo.caption} loading="lazy" decoding="async" />
                <figcaption>
                  <span>{String(idx + 1).padStart(2, '0')}</span>
                  {photo.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section
      id="galeri-bengkel"
      ref={sectionRef}
      className="galeri-oryzo"
      aria-labelledby="gallery-title"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          scrollToSlot(activeSlotRef.current + 1)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          scrollToSlot(activeSlotRef.current - 1)
        }
      }}
    >
      <div className="galeri-stage" ref={stageRef}>
        {/* Clean light workshop backdrop with dynamic evenodd cutout directly onto #anatomi 3D */}
        <div className="galeri-backdrop" ref={backdropRef} aria-hidden="true" />

        {/* Left-side Oryzo editorial heading + active photo caption */}
        <div className="galeri-copy" ref={copyRef}>
          <span className="galeri-eyebrow">{workshop.shortName}</span>
          <h2 id="gallery-title">Galeri Bengkel</h2>
          <div className="galeri-meta" aria-live="polite">
            <span className="galeri-counter">
              {String(activeSlot + 1).padStart(2, '0')} / {String(TOTAL_SLOTS).padStart(2, '0')}
            </span>
            <span className="galeri-caption">{activePhoto.caption}</span>
          </div>
          <div className="galeri-controls">
            <button
              type="button"
              aria-label="Foto sebelumnya"
              disabled={activeSlot <= 0}
              onClick={() => scrollToSlot(activeSlot - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Foto berikutnya"
              disabled={activeSlot >= LAST_INDEX}
              onClick={() => scrollToSlot(activeSlot + 1)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Left 35%-scale queued thumbnail track (past photos) */}
        <div className="galeri-thumbs-wrapper is-left" ref={leftThumbsWrapRef} aria-hidden="true">
          <div className="galeri-thumbs-track" ref={leftTrackRef}>
            {SLIDES.map((photo, idx) => (
              <button
                key={photo.file}
                type="button"
                tabIndex={-1}
                className={
                  photo.isAnatomyPhoto
                    ? 'galeri-thumb-item galeri-thumb-item--anatomy'
                    : 'galeri-thumb-item'
                }
                onClick={() => scrollToSlot(idx)}
                aria-label={`Lihat ${photo.caption}`}
              >
                <img src={photo.file} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </div>

        {/* Right 35%-scale queued thumbnail track (upcoming photos, ending with framed Anatomy photo) */}
        <div className="galeri-thumbs-wrapper is-right" ref={rightThumbsWrapRef}>
          <div className="galeri-thumbs-track" ref={rightTrackRef}>
            {SLIDES.map((photo, idx) => (
              <button
                key={photo.file}
                type="button"
                className={
                  photo.isAnatomyPhoto
                    ? 'galeri-thumb-item galeri-thumb-item--anatomy'
                    : 'galeri-thumb-item'
                }
                onClick={() => scrollToSlot(idx)}
                aria-label={`Lihat ${photo.caption}`}
              >
                <img src={photo.file} alt="" loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </div>

        {/* Center portrait focus stage + animated dashed canvas border & copper corner dot */}
        <div className="galeri-main" ref={mainRef}>
          <canvas className="galeri-main-canvas" ref={canvasRef} aria-hidden="true" />
          <div className="galeri-viewport">
            <div
              className="galeri-track"
              ref={trackRef}
              style={{ width: `${TOTAL_SLOTS * 100}%` }}
            >
              {SLIDES.map((photo, idx) => (
                <figure
                  key={photo.file}
                  className={
                    photo.isAnatomyPhoto ? 'galeri-slide galeri-slide--anatomy' : 'galeri-slide'
                  }
                >
                  <div
                    className="galeri-slide-inner"
                    ref={(el) => {
                      innerRefs.current[idx] = el
                    }}
                  >
                    <img
                      src={photo.file}
                      alt={photo.caption}
                      draggable={false}
                      loading={idx < 2 || photo.isAnatomyPhoto ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                    <figcaption className="galeri-slide-bar">
                      <span className="galeri-slide-tag">{photo.tag}</span>
                      <strong>{photo.caption}</strong>
                    </figcaption>
                  </div>
                </figure>
              ))}
            </div>
          </div>
        </div>

        {/* Right-edge progress rail */}
        <div className="galeri-rail" aria-hidden="true">
          <div className="galeri-rail-fill" ref={indicatorBarRef} />
        </div>
      </div>
    </section>
  )
}
