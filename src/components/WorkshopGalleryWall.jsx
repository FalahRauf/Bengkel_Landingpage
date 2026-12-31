import { useEffect, useRef, useState } from 'react'
import { isSmoothScrolling, smoothScrollToY } from '../utils/morphNavigate'
import './workshop-gallery-wall.css'

const SLIDES = [
  // Slide 0 crossfades smoothly from Tentang Bengkel Row 2's right-side photo (10.webp) into bjm-galeri-01-hub.webp during the desktop morph.
  { file: '/tur/story/bjm-galeri-01-hub.webp', caption: 'Komponen tromol, rantai & rem belakang', tag: 'Kaki-Kaki' },
  { file: '/tur/story/bjm-1782.webp', caption: 'Cek kelistrikan', tag: 'Diagnosa' },
  { file: '/tur/story/bjm-1777.webp', caption: 'Peralatan bengkel', tag: 'Workshop' },
  { file: '/tur/bjm-trail/01.webp', caption: 'Tampak depan bengkel', tag: 'Lokasi' },
  { file: '/tur/bjm-trail/11.webp', caption: 'Nota servis resmi', tag: 'Transparan' },
  { file: '/tur/story/bjm-1774.webp', caption: 'Di Jalan Senopati', tag: 'Purwokerto' },
  { file: '/tur/story/bjm-galeri-07-mesin.webp', caption: 'Bedah bak mesin & gigi transmisi', tag: 'Mesin' },
  { file: '/tur/story/bjm-1784.webp', caption: 'Di balik setang', tag: 'Servis' },
  // Final slot queues as a preview thumbnail on the right, then slides open directly into live 3D #anatomi.
  { file: '/anatomy/collection/02-1040.webp', caption: 'Anatomi motor', tag: 'Anatomi 3D', isPortal: true },
]

const TOTAL_SLOTS = SLIDES.length
const LAST_INDEX = TOTAL_SLOTS - 1
const GAP_SIZE = 7
const BORDER_SIZE = 1.25
const INNER_ROTATION_DEG = -10
const INNER_SCALE = 0.18
const MORPH_MIN_WIDTH = 900

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeSineInOut = (t) => -(Math.cos(Math.PI * t) - 1) / 2
const easeCubicIn = (t) => t * t * t
const easeCubicOut = (t) => 1 - Math.pow(1 - t, 3)
const easeCubicInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeBackOut = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2)
}
const easeBackIn = (t) => {
  const c1 = 1.70158
  const c3 = c1 + 1
  return c3 * t * t * t - c1 * t * t
}

const MAG_TITLE_CHARS = 'ANATOMI'.split('')
const BARCODE_BARS = [
  [0, 3], [6, 2], [11, 5], [19, 2], [24, 3], [31, 2], [36, 5], [44, 2],
  [50, 3], [57, 2], [62, 5], [71, 2], [77, 2], [83, 6], [93, 2], [99, 2],
  [105, 4], [113, 2], [119, 3], [126, 2], [132, 5], [141, 2], [147, 3],
  [154, 4], [162, 2], [168, 2], [174, 5], [183, 2], [189, 3], [196, 4],
  [204, 2], [210, 4], [218, 4],
]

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

function drawDashedFrame(ctx, w, h, dpr, borderW, borderH, drawProgress) {
  ctx.save()
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w + 1, h + 1)

  if (drawProgress > 0.002) {
    const x0 = (w - borderW) / 2
    const y0 = (h - borderH) / 2
    const perimeter = (borderW + borderH) * 2
    const activeLen = perimeter * clamp(drawProgress)

    ctx.lineWidth = BORDER_SIZE
    ctx.strokeStyle = 'rgba(250, 245, 234, 0.72)'
    ctx.setLineDash([4, 4])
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

  ctx.restore()
}

function PortalThumbCover({ liveModelThumb, liveModelName, liveModelEngine, liveZoneCount, brandLine }) {
  return (
    <>
      <img
        className="galeri-thumb-portal-bike"
        src={liveModelThumb}
        alt=""
        loading="lazy"
        decoding="async"
      />
      <span className="galeri-mag-inner galeri-thumb-portal-cover" aria-hidden="true">
        <span className="galeri-mag-title">
          {MAG_TITLE_CHARS.map((ch, cIdx) => (
            <span key={`${ch}-${cIdx}`} className="galeri-mag-char">
              {ch}
            </span>
          ))}
        </span>

        <span className="galeri-mag-issue">EDISI 3D · BJM 09</span>

        <span className="galeri-mag-idea">
          <span className="galeri-mag-idea-num">12</span>
          <span className="galeri-mag-idea-txt">
            MODEL MOTOR
            <br />
            MATIC &amp; MANUAL
          </span>
        </span>

        <span className="galeri-mag-main">
          <span className="galeri-mag-main-t1">Bedah Mesin</span>
          <span className="galeri-mag-main-t2">3D Interaktif</span>
          <span className="galeri-mag-main-desc">
            <span>4 ZONA UTAMA · RINCIAN KOMPONEN</span>
            <span>GEJALA UMUM &amp; PANDUAN RAWAT</span>
          </span>
        </span>

        <span className="galeri-mag-num">
          <span className="galeri-mag-num-label">ZONA</span>
          <strong>{liveZoneCount}</strong>
        </span>

        <span className="galeri-mag-corner">
          <span className="galeri-mag-corner-title">{liveModelName.toUpperCase()}</span>
          <span className="galeri-mag-corner-desc">
            <span>{liveModelEngine.toUpperCase()}</span>
            <span>{brandLine}</span>
          </span>
          <svg
            className="galeri-mag-barcode"
            viewBox="0 0 222 44"
            preserveAspectRatio="none"
          >
            {BARCODE_BARS.map(([x, w]) => (
              <rect key={x} x={x} y={0} width={w} height={44} fill="currentColor" />
            ))}
          </svg>
        </span>
      </span>
    </>
  )
}

export default function WorkshopGalleryWall({ workshop, anatomyModel, anatomySnapshot }) {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const backdropRef = useRef(null)
  const mainRef = useRef(null)
  const viewportRef = useRef(null)
  const canvasRef = useRef(null)
  const trackRef = useRef(null)
  const slideRefs = useRef([])
  const innerRefs = useRef([])
  const leftTrackRef = useRef(null)
  const rightTrackRef = useRef(null)
  const leftThumbsWrapRef = useRef(null)
  const rightThumbsWrapRef = useRef(null)
  const copyRef = useRef(null)
  const indicatorBarRef = useRef(null)
  const magInnerRef = useRef(null)
  const magCharRefs = useRef([])
  const magIssueRef = useRef(null)
  const magIdeaRef = useRef(null)
  const magIdeaRollRef = useRef(null)
  const magLeftRefs = useRef([])
  const magNumRef = useRef(null)
  const magRightRefs = useRef([])
  const magBarcodeRef = useRef(null)
  const morphCoverRef = useRef(null)
  const portalSlideRef = useRef(null)

  const [motionEnabled, setMotionEnabled] = useState(() =>
    typeof window !== 'undefined'
      ? true
      : true,
  )
  const activeSlotRef = useRef(0)
  const displayIndexRef = useRef(0)
  const rawIndexRef = useRef(0)
  const directGlideRef = useRef(null)
  const portalProgressRef = useRef(0)
  const wasSwipeRef = useRef(false)
  const phaseBoundsRef = useRef({ slideStart: 0.02, slideEnd: 0.72 })
  const autoScrollTimerRef = useRef(null)
  const isProgrammaticRef = useRef(false)
  const programmaticSeqRef = useRef(0)
  const imagesPreloadedRef = useRef(false)

  const liveModelName = anatomyModel?.name || 'Honda Scoopy'
  const liveModelEngine = anatomyModel?.engine || '109,5 cc · eSP · 2 klep'
  const liveZoneCount = String(anatomyModel?.zones?.length || 4).padStart(2, '0')
  const liveModelThumb =
    anatomySnapshot || `/anatomy/collection/${anatomyModel?.id || '02'}-480.webp`
  const cityLabel = (workshop?.area || 'Purwokerto').split(',').at(-1)?.trim() || 'Purwokerto'
  const brandLine = `${workshop?.shortName || 'Berkah Jaya Motor'} · ${cityLabel}`.toUpperCase()

  useEffect(() => {
    const mq = window.matchMedia('all')
    const onChange = () => setMotionEnabled(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  function clearAutoSnap() {
    if (autoScrollTimerRef.current) {
      clearTimeout(autoScrollTimerRef.current)
      autoScrollTimerRef.current = null
    }
  }

  function scrollToSlot(targetIdx, duration = null) {
    clearAutoSnap()
    const section = sectionRef.current
    if (!section) return
    const clamped = clamp(Math.round(targetIdx), 0, LAST_INDEX)
    const rect = section.getBoundingClientRect()
    const sectionTop = rect.top + window.scrollY
    const travel = Math.max(1, section.offsetHeight - window.innerHeight)
    const { slideStart, slideEnd } = phaseBoundsRef.current
    const actualP = clamp(-rect.top / travel)
    const fromRaw = fit(actualP, slideStart, slideEnd, 0, LAST_INDEX)
    const fromDisplay = displayIndexRef.current
    const steps = Math.abs(clamped - fromDisplay)
    if (steps < 0.002 && Math.abs(clamped - fromRaw) < 0.002) return
    const resolvedDuration =
      duration ?? Math.round(clamp(440 + Math.sqrt(Math.max(1, steps)) * 185, 520, 960))
    const pTarget = slideStart + (clamped / LAST_INDEX) * (slideEnd - slideStart)
    const seq = ++programmaticSeqRef.current
    isProgrammaticRef.current = true
    directGlideRef.current = {
      fromDisplay,
      fromRaw,
      targetIdx: clamped,
    }
    const endGlide = () => {
      if (programmaticSeqRef.current === seq) {
        isProgrammaticRef.current = false
        directGlideRef.current = null
      }
    }
    smoothScrollToY(Math.round(sectionTop + pTarget * travel), {
      duration: resolvedDuration,
      onDone: endGlide,
      onCancel: endGlide,
    }).then(endGlide)
  }

  function scrollToFullAnatomy() {
    clearAutoSnap()
    const section = sectionRef.current
    if (!section) return
    const sectionTop = section.getBoundingClientRect().top + window.scrollY
    const travel = Math.max(1, section.offsetHeight - window.innerHeight)
    // Land cleanly inside the interactive #anatomi plateau right after zoom completes (p = 0.965),
    // so 100% of the smooth duration drives the visible zoom instead of rushing past it.
    const targetY = Math.round(sectionTop + 0.965 * travel)
    const remaining = clamp(0.965 - portalProgressRef.current, 0, 0.3)
    const duration = Math.round(clamp(remaining * 5200, 740, 1280))
    const seq = ++programmaticSeqRef.current
    isProgrammaticRef.current = true
    smoothScrollToY(targetY, {
      duration,
      onDone: () => {
        if (programmaticSeqRef.current === seq) isProgrammaticRef.current = false
      },
    }).then(() => {
      if (programmaticSeqRef.current === seq) isProgrammaticRef.current = false
    })
  }

  function handleStageClick(e) {
    if (wasSwipeRef.current) {
      wasSwipeRef.current = false
      return
    }
    if (e.target.closest('button, a, [role="button"]')) return
    const clickFloor = phaseBoundsRef.current.slideEnd - 0.02
    if (portalProgressRef.current >= clickFloor && portalProgressRef.current < 0.94) {
      scrollToFullAnatomy()
    }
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
    let lastScrollY = window.scrollY
    let lastScrollDir = 1
    let lastMeasuredW = window.innerWidth
    let prevStageDone = false
    let isTouching = false
    const detectMobile = () =>
      window.innerWidth < 1024 || window.matchMedia('(pointer: coarse)').matches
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
      fitScale: 0.47,
      baseY: 0,
      dpr: 1,
      isMobile: detectMobile(),
      morphEnabled: false,
      slideStart: 0.02,
      slideEnd: 0.72,
      startLeft: 760,
      startTop: 220,
      startW: 680,
      startH: 594,
    }
    let lastSlideIndex = null
    let lastClip = ''
    let lastCanvasKey = ''
    let mainIsMorphed = false
    let cachedStoryPhotoEl = null
    let cachedAnatomyEl = null
    // Only the canvas and its 2D fallback consume these properties. Setting them
    // on the chapter would invalidate all descendants on every zoom frame.
    let portalLayers = []
    const clearPortal = () => {
      for (const layer of portalLayers) {
        for (const key of ['--portal-tx', '--portal-ty', '--portal-rot', '--portal-scale']) {
          layer.style.removeProperty(key)
        }
      }
      portalLayers = []
    }
    let lastBackdropOp = ''
    let lastStageVis = ''
    let lastStagePtr = ''
    let lastStageCursor = ''
    let lastViewportVis = ''
    let lastMorphCoverOp = ''
    let lastMorphCoverVis = ''
    let lastLeftOp = ''
    let lastLeftVis = ''
    let lastLeftPtr = ''
    let lastRightOp = ''
    let lastRightVis = ''
    let lastRightPtr = ''
    let lastCopyOp = ''
    let lastCopyVis = ''
    let lastCopyPtr = ''
    let lastCopyTf = ''
    let lastRailOp = ''
    let lastCanvasOp = ''
    let lastMagVis = ''
    const lastSlideVis = []

    const resetMainBox = () => {
      if (!mainIsMorphed) return
      mainIsMorphed = false
      main.style.left = ''
      main.style.top = ''
      main.style.width = ''
      main.style.height = ''
      main.style.transform = ''
      if (viewportRef.current) {
        viewportRef.current.style.borderRadius = ''
        viewportRef.current.style.boxShadow = ''
      }
    }

    const measure = () => {
      // Temporarily restore native CSS portrait frame so mainRect always reads the true centered target.
      const wasMorphed = mainIsMorphed
      if (wasMorphed) resetMainBox()

      const stageRect = stage.getBoundingClientRect()
      const mainRect = main.getBoundingClientRect()
      const visibleThumbs = rightTrackRef.current?.querySelectorAll('.galeri-thumb-item:not(:first-child)')
      const firstThumb = visibleThumbs?.[0]?.getBoundingClientRect()
      const secondThumb = visibleThumbs?.[1]?.getBoundingClientRect()
      const thumbW = firstThumb?.width || mainRect.width * 0.35
      const thumbGap =
        firstThumb?.width && secondThumb?.width
          ? Math.max(0, secondThumb.left - firstThumb.right)
          : thumbW * 0.085
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const canvasW = mainRect.width + (BORDER_SIZE + GAP_SIZE) * 2
      const canvasH = mainRect.height + (BORDER_SIZE + GAP_SIZE) * 2

      canvas.width = Math.ceil(canvasW * dpr)
      canvas.height = Math.ceil(canvasH * dpr)
      canvas.style.width = `${canvasW}px`
      canvas.style.height = `${canvasH}px`

      const stageW = stageRect.width || window.innerWidth
      const stageH = stageRect.height || window.innerHeight
      const mainLeft = mainRect.left - stageRect.left
      const mainTop = mainRect.top - stageRect.top
      const studioFull = Math.min(stageW / (stageW < 760 ? 822 : 964), stageH / 775)
      const bikeVisualW = 790 * studioFull
      const fitScale = clamp((mainRect.width * 0.84) / Math.max(1, bikeVisualW), 0.46, 0.88)
      const baseY = mainTop + mainRect.height / 2 - stageH * 0.52

      // Measure Tentang Bengkel Row 2 right-side photo at the exact handoff instant (story-stage bottom === stageH).
      let morphEnabled = false
      let startLeft = mainLeft
      let startTop = mainTop
      let startW = mainRect.width
      let startH = mainRect.height
      if (window.innerWidth >= MORPH_MIN_WIDTH) {
        const storySection = document.getElementById('tentang-bengkel')
        const storyStageEl = storySection?.querySelector('.story-stage')
        const storyPhotoEl = storySection?.querySelector('.story-photos--right')
        if (storyStageEl && storyPhotoEl) {
          const sRect = storyStageEl.getBoundingClientRect()
          const pRect = storyPhotoEl.getBoundingClientRect()
          if (pRect.width > 80 && pRect.height > 80) {
            morphEnabled = true
            startLeft = pRect.left
            startW = pRect.width
            startH = pRect.height
            startTop = stageH - (sRect.bottom - pRect.top)
          }
        }
      }

      const slideStart = morphEnabled ? 0.15 : 0.02
      const slideEnd = morphEnabled ? 0.74 : 0.72
      phaseBoundsRef.current = { slideStart, slideEnd }

      lastMeasuredW = window.innerWidth
      metrics = {
        stageW,
        stageH,
        mainLeft,
        mainTop,
        mainW: mainRect.width,
        mainH: mainRect.height,
        thumbStep: thumbW + thumbGap,
        canvasW,
        canvasH,
        borderW: mainRect.width + (BORDER_SIZE / 2 + GAP_SIZE) * 2,
        borderH: mainRect.height + (BORDER_SIZE / 2 + GAP_SIZE) * 2,
        fitScale,
        baseY,
        dpr,
        isMobile: detectMobile(),
        morphEnabled,
        slideStart,
        slideEnd,
        startLeft,
        startTop,
        startW,
        startH,
      }
      lastCanvasKey = ''
      lastSlideIndex = null
      lastClip = ''
    }

    const render = () => {
      const p = smoothP
      const { morphEnabled, slideStart, slideEnd } = metrics
      const rawIdx = fit(p, slideStart, slideEnd, 0, LAST_INDEX)
      rawIndexRef.current = rawIdx
      const glide = directGlideRef.current
      let index
      if (glide) {
        const span = glide.targetIdx - glide.fromRaw
        const u = Math.abs(span) > 1e-4 ? clamp((rawIdx - glide.fromRaw) / span) : 1
        index = lerp(glide.fromDisplay, glide.targetIdx, u)
      } else {
        index = steppedIndex(rawIdx)
      }
      displayIndexRef.current = index
      portalProgressRef.current = p
      // On the flat part of each mobile step all slide transforms are identical.
      // Keep the scroll position live for gestures, including during a reverse swipe.
      const dwell = metrics.isMobile && !morphEnabled && enterP === 1 && p < slideEnd && index < LAST_INDEX - 1
      const unchanged = dwell && index === lastSlideIndex && cachedAnatomyEl?.isConnected
      lastSlideIndex = dwell ? index : null
      if (unchanged) return

      const nearest = Math.min(LAST_INDEX, Math.round(index))
      if (nearest !== activeSlotRef.current) {
        activeSlotRef.current = nearest
        if (portalSlideRef.current) {
          portalSlideRef.current.tabIndex = nearest === LAST_INDEX ? 0 : -1
        }
      }

      // Desktop continuous morph from Tentang Bengkel Row 2 right-side photo (10.webp), crossfading into bjm-galeri-01-hub.webp.
      const morphHandover = morphEnabled && p > 0.0005 && targetP > 0
      const morphT = morphEnabled ? fit(p, 0, 0.135, 0, 1, easeCubicInOut) : 1
      if (morphCoverRef.current) {
        const nextOp = morphEnabled && morphT < 0.995 ? (1 - easeCubicOut(morphT)).toFixed(3) : '0'
        const nextVis = morphEnabled && morphT < 0.995 ? 'visible' : 'hidden'
        if (lastMorphCoverOp !== nextOp) {
          lastMorphCoverOp = nextOp
          morphCoverRef.current.style.opacity = nextOp
        }
        if (lastMorphCoverVis !== nextVis) {
          lastMorphCoverVis = nextVis
          morphCoverRef.current.style.visibility = nextVis
        }
      }
      const bgAlpha = morphEnabled ? fit(p, 0, 0.075, 0, 1, easeCubicOut) : 1
      const uiIn = morphEnabled ? fit(p, 0.075, 0.145, 0, 1, easeCubicOut) : clamp(enterP * 1.4)
      const borderEnter = morphEnabled
        ? fit(p, 0.085, 0.145, 0, 1, easeCubicOut)
        : fit(enterP, 0.15, 0.92, 0, 1, easeCubicOut)

      if (morphHandover && p < 0.28) {
        if (section.dataset.morphOver !== 'on') section.dataset.morphOver = 'on'
      } else if (section.dataset.morphOver) {
        delete section.dataset.morphOver
      }

      if (!cachedStoryPhotoEl?.isConnected) {
        cachedStoryPhotoEl = document.querySelector('#tentang-bengkel .story-photos--right')
      }
      const storyPhotoEl = cachedStoryPhotoEl
      if (storyPhotoEl) {
        if (morphEnabled && morphHandover) {
          if (storyPhotoEl.dataset.morphHandoff !== 'on') storyPhotoEl.dataset.morphHandoff = 'on'
        } else if (storyPhotoEl.dataset.morphHandoff) {
          delete storyPhotoEl.dataset.morphHandoff
        }
      }

      if (morphEnabled && morphT < 0.999) {
        mainIsMorphed = true
        const curL = lerp(metrics.startLeft, metrics.mainLeft, morphT)
        const curT = lerp(metrics.startTop, metrics.mainTop, morphT)
        const curW = lerp(metrics.startW, metrics.mainW, morphT)
        const curH = lerp(metrics.startH, metrics.mainH, morphT)
        const shadowA = lerp(0.24, 0, morphT)
        main.style.left = `${curL.toFixed(2)}px`
        main.style.top = `${curT.toFixed(2)}px`
        main.style.width = `${curW.toFixed(2)}px`
        main.style.height = `${curH.toFixed(2)}px`
        main.style.transform = 'none'
        if (viewportRef.current) {
          viewportRef.current.style.borderRadius = '0px'
          viewportRef.current.style.boxShadow =
            shadowA > 0.005 ? `0 20px 44px -20px rgba(18, 21, 25, ${shadowA.toFixed(3)})` : 'none'
        }
      } else {
        resetMainBox()
      }

      // Two-beat exit choreography:
      // 1) Brief editorial dwell on framed 3D motorcycle + magazine cover (slideEnd..magStart).
      // 2) Beat 1 — magazine typography & gallery chrome clear out completely FIRST (..0.852).
      // 3) Beat 2 — unobstructed portrait frame expands & live 3D motorcycle zooms fullscreen (0.855..0.94).
      // At p >= 0.94, gallery stage yields immediately so #anatomi is 100% clickable across the full plateau.
      const magStart = morphEnabled ? 0.77 : 0.76
      const fadeStart = morphEnabled ? 0.79 : 0.785
      const magExit = fit(p, magStart, 0.845, 0, 1)
      const fadeOut = fit(p, fadeStart, 0.852, 0, 1, easeCubicOut)
      const expand = fit(p, 0.855, 0.94, 0, 1, easeCubicInOut)
      const stageDone = p >= 0.94

      // On mobile, fade the backdrop smoothly via GPU opacity during Beat 2 instead of re-rasterizing clip-path.
      const backdropOpacity = (metrics.isMobile ? bgAlpha * (1 - expand) : bgAlpha).toFixed(3)
      if (lastBackdropOp !== backdropOpacity) {
        lastBackdropOp = backdropOpacity
        backdrop.style.opacity = backdropOpacity
      }

      // Hysteresis: avoid fluttering bjm:anatomy-home right around p = 0.94 on mobile momentum scroll.
      if (stageDone) {
        prevStageDone = true
      } else if (prevStageDone && p < 0.88) {
        prevStageDone = false
        window.dispatchEvent(new CustomEvent('bjm:anatomy-home'))
      }

      const hideStage = stageDone || (morphEnabled && !morphHandover)
      const nextStageVis = hideStage ? 'hidden' : 'visible'
      const nextStagePtr = hideStage ? 'none' : 'auto'
      const nextStageCursor = p >= slideEnd - 0.02 && !stageDone ? 'pointer' : ''
      if (lastStageVis !== nextStageVis) {
        lastStageVis = nextStageVis
        stage.style.visibility = nextStageVis
      }
      if (lastStagePtr !== nextStagePtr) {
        lastStagePtr = nextStagePtr
        stage.style.pointerEvents = nextStagePtr
      }
      if (lastStageCursor !== nextStageCursor) {
        lastStageCursor = nextStageCursor
        stage.style.cursor = nextStageCursor
      }

      // Horizontal main track + Oryzo per-card inner tilt (-10deg) and zoom (1.18x).
      const offsetX = index * metrics.mainW
      track.style.transform = `translate3d(${-offsetX.toFixed(2)}px, 0, 0)`

      if (viewportRef.current) {
        const nextViewportVis = expand > 0.001 || stageDone ? 'hidden' : 'visible'
        if (lastViewportVis !== nextViewportVis) {
          lastViewportVis = nextViewportVis
          viewportRef.current.style.visibility = nextViewportVis
        }
      }

      for (let i = 0; i < SLIDES.length; i++) {
        if (SLIDES[i].isPortal) continue
        const slideEl = slideRefs.current[i]
        const inner = innerRefs.current[i]
        if (!inner) continue
        const rel = index - i
        const visible = Math.abs(rel) < 0.992 && expand <= 0.001
        const nextVis = visible ? 'visible' : 'hidden'
        if (lastSlideVis[i] !== nextVis) {
          lastSlideVis[i] = nextVis
          if (slideEl) slideEl.style.visibility = nextVis
          inner.style.visibility = nextVis
        }
        if (!visible) continue
        const rot = clamp(rel, -1.2, 1.2) * INNER_ROTATION_DEG
        const sc = 1 + Math.abs(clamp(rel, -1.2, 1.2)) * INNER_SCALE
        inner.style.transform = `rotate(${rot.toFixed(3)}deg) scale(${sc.toFixed(4)})`
      }

      // Oryzo TableScene reveal: as the last photo glides left (index > LAST_INDEX - 1),
      // live 3D #anatomi slides into the center portrait frame directly from the right edge,
      // then after Beat 1 text clears, smoothly zooms up & expands to full screen.
      const portalN = clamp(metrics.mainW * LAST_INDEX - offsetX, 0, metrics.mainW)
      const enterFrac = clamp(index - (LAST_INDEX - 1), 0, 1)
      const portalOpening = enterFrac > 0.002 && !stageDone

      // Oryzo WearableMagazine editorial overlay over the live 3D portrait window.
      if (magInnerRef.current) {
        const magVisible = enterFrac > 0.01 && magExit < 0.995 && expand <= 0.001 && !stageDone
        const nextMagVis = magVisible ? 'visible' : 'hidden'
        if (lastMagVis !== nextMagVis) {
          lastMagVis = nextMagVis
          magInnerRef.current.style.visibility = nextMagVis
        }
        if (magVisible) {
          const pxUnit = metrics.mainW / 850
          const magEnterAlpha = fit(enterFrac, 0.12, 0.85, 0, 1, easeCubicOut)
          const magRot = (1 - enterFrac) * -INNER_ROTATION_DEG
          const magScale = 1 + (1 - enterFrac) * INNER_SCALE
          magInnerRef.current.style.transform = `rotate(${magRot.toFixed(3)}deg) scale(${magScale.toFixed(4)})`

          // Masthead letters rise staggered upward (Oryzo WearablesRise).
          for (let c = 0; c < MAG_TITLE_CHARS.length; c++) {
            const chEl = magCharRefs.current[c]
            if (!chEl) continue
            const ratio = c / Math.max(1, MAG_TITLE_CHARS.length - 1)
            const h = fit(magExit, ratio * 0.22, 0.72 + ratio * 0.28, 0, 1, easeCubicIn)
            chEl.style.transform = `translate3d(0, ${(-h * 135).toFixed(2)}%, 0)`
            chEl.style.opacity = (magEnterAlpha * (1 - fit(h, 0.35, 1, 0, 1))).toFixed(3)
          }

          // Top-right issue line & boxed stat callout glide right; rolling digit spins upward.
          const issueH = fit(magExit, 0, 0.75, 0, 1)
          if (magIssueRef.current) {
            magIssueRef.current.style.transform = `translate3d(${(issueH * 44 * pxUnit).toFixed(2)}px, 0, 0)`
            magIssueRef.current.style.opacity = (magEnterAlpha * fit(issueH, 0.4, 1, 1, 0)).toFixed(3)
          }
          const ideaH = fit(magExit, 0.08, 0.82, 0, 1)
          if (magIdeaRef.current) {
            magIdeaRef.current.style.transform = `translate3d(${(ideaH * 48 * pxUnit).toFixed(2)}px, 0, 0)`
            magIdeaRef.current.style.opacity = (magEnterAlpha * fit(ideaH, 0.4, 1, 1, 0)).toFixed(3)
          }
          if (magIdeaRollRef.current) {
            const roll = fit(magExit, 0.1, 0.75, 0, 1, easeCubicIn)
            magIdeaRollRef.current.style.transform = `translate3d(0, ${(-roll * 300).toFixed(2)}%, 0)`
          }

          // Bottom-left feature headline lines part staggered LEFT.
          const leftEls = magLeftRefs.current
          for (let l = 0; l < leftEls.length; l++) {
            const el = leftEls[l]
            if (!el) continue
            const ratio = l / Math.max(1, leftEls.length - 1)
            const h = fit(magExit, ratio * 0.2, 0.78 + ratio * 0.2, 0, 1)
            el.style.transform = `translate3d(${(-easeCubicIn(h) * 240 * pxUnit).toFixed(2)}px, 0, 0)`
            el.style.opacity = (magEnterAlpha * fit(h, 0.42, 1, 1, 0)).toFixed(3)
          }

          // Bottom-left circular badge pops down with backIn.
          if (magNumRef.current) {
            const h = fit(magExit, 0, 0.74, 0, 1)
            const s = Math.max(0.05, lerp(1, 0.08, easeBackIn(h)))
            magNumRef.current.style.transform = `scale(${s.toFixed(4)})`
            magNumRef.current.style.opacity = (magEnterAlpha * fit(h, 0.48, 1, 1, 0)).toFixed(3)
          }

          // Bottom-right corner copy parts staggered RIGHT; barcode collapses with backIn scaleY.
          const rightEls = magRightRefs.current
          for (let r = 0; r < rightEls.length; r++) {
            const el = rightEls[r]
            if (!el) continue
            const ratio = r / Math.max(1, rightEls.length - 1)
            const h = fit(magExit, ratio * 0.2, 0.78 + ratio * 0.2, 0, 1)
            el.style.transform = `translate3d(${(easeCubicIn(h) * 240 * pxUnit).toFixed(2)}px, 0, 0)`
            el.style.opacity = (magEnterAlpha * fit(h, 0.42, 1, 1, 0)).toFixed(3)
          }
          if (magBarcodeRef.current) {
            const h = fit(magExit, 0.14, 0.74, 0, 1)
            const sy = Math.max(0, lerp(1, 0, easeBackIn(h)))
            magBarcodeRef.current.style.transform = `scaleY(${sy.toFixed(4)})`
            magBarcodeRef.current.style.opacity = magEnterAlpha.toFixed(3)
          }
        }
      }

      if (!cachedAnatomyEl?.isConnected) {
        cachedAnatomyEl = document.getElementById('anatomi')
      }
      const anatomyEl = cachedAnatomyEl
      if (anatomyEl) {
        // Keep #anatomi visually concealed while browsing gallery slides 01..08 so iOS Safari's
        // collapsing bottom bar can NEVER expose #anatomi leaking underneath the bottom edge.
        const conceal = enterFrac <= 0.002 && !stageDone
        if (conceal) {
          if (anatomyEl.dataset.portalConceal !== 'on') anatomyEl.dataset.portalConceal = 'on'
        } else if (anatomyEl.dataset.portalConceal) {
          delete anatomyEl.dataset.portalConceal
        }

        const maskChrome = enterFrac > 0.002 && !stageDone
        if (maskChrome) {
          if (anatomyEl.dataset.portalMask !== 'on') anatomyEl.dataset.portalMask = 'on'
        } else if (anatomyEl.dataset.portalMask) {
          delete anatomyEl.dataset.portalMask
        }

        if (portalOpening && expand < 0.998) {
          if (anatomyEl.dataset.portalActive !== 'on') anatomyEl.dataset.portalActive = 'on'
          const tx = lerp(portalN, 0, expand)
          const ty = lerp(metrics.baseY, 0, expand)
          const rotDeg =
            metrics.isMobile && expand > 0.001
              ? 0
              : (1 - enterFrac) * -INNER_ROTATION_DEG * (1 - expand)
          const enterScale = metrics.fitScale * (1 + (1 - enterFrac) * INNER_SCALE)
          const sc = lerp(enterScale, 1, expand)
          if (portalLayers.length !== 2 || !portalLayers.every(layer => layer.isConnected)) {
            portalLayers = Array.from(anatomyEl.querySelectorAll('.orb-scene, .orb-image'))
          }
          for (const layer of portalLayers) {
            layer.style.setProperty('--portal-tx', `${tx.toFixed(2)}px`)
            layer.style.setProperty('--portal-ty', `${ty.toFixed(2)}px`)
            layer.style.setProperty('--portal-rot', `${rotDeg.toFixed(3)}deg`)
            layer.style.setProperty('--portal-scale', sc.toFixed(4))
          }
        } else if (anatomyEl.dataset.portalActive) {
          delete anatomyEl.dataset.portalActive
          clearPortal()
        }
      }

      // Lockstep left/right 35%-scale thumbnail tracks.
      const thumbShift = index * metrics.thumbStep
      const enterSlide = morphEnabled ? (1 - uiIn) * 64 : (1 - clamp(enterP)) * 42
      const exitSlide = fadeOut * 42
      const chromeAlpha = (1 - fadeOut) * uiIn
      const leftAlpha = chromeAlpha * fit(index, 0.01, 0.14, 0, 1)
      const rightAlpha = chromeAlpha * fit(index, LAST_INDEX - 0.14, LAST_INDEX - 0.01, 1, 0)
      if (leftTrackRef.current) {
        leftTrackRef.current.style.transform = `translate3d(${(-thumbShift - enterSlide - exitSlide).toFixed(2)}px, -50%, 0)`
      }
      if (rightTrackRef.current) {
        rightTrackRef.current.style.transform = `translate3d(${(-thumbShift + enterSlide).toFixed(2)}px, -50%, 0)`
      }
      if (leftThumbsWrapRef.current) {
        const op = leftAlpha.toFixed(3)
        const vis = leftAlpha > 0.004 ? 'visible' : 'hidden'
        const ptr = leftAlpha > 0.25 ? 'auto' : 'none'
        if (lastLeftOp !== op) {
          lastLeftOp = op
          leftThumbsWrapRef.current.style.opacity = op
        }
        if (lastLeftVis !== vis) {
          lastLeftVis = vis
          leftThumbsWrapRef.current.style.visibility = vis
        }
        if (lastLeftPtr !== ptr) {
          lastLeftPtr = ptr
          leftThumbsWrapRef.current.style.pointerEvents = ptr
        }
      }
      if (rightThumbsWrapRef.current) {
        const op = rightAlpha.toFixed(3)
        const vis = rightAlpha > 0.004 ? 'visible' : 'hidden'
        const ptr = rightAlpha > 0.25 ? 'auto' : 'none'
        if (lastRightOp !== op) {
          lastRightOp = op
          rightThumbsWrapRef.current.style.opacity = op
        }
        if (lastRightVis !== vis) {
          lastRightVis = vis
          rightThumbsWrapRef.current.style.visibility = vis
        }
        if (lastRightPtr !== ptr) {
          lastRightPtr = ptr
          rightThumbsWrapRef.current.style.pointerEvents = ptr
        }
      }

      // Left heading & progress indicator arrive smoothly as the morph settles and exit cleanly before zoom.
      if (copyRef.current) {
        const copyOffsetY = (1 - uiIn) * 22 - fadeOut * 20
        const op = chromeAlpha.toFixed(3)
        const vis = chromeAlpha <= 0.01 ? 'hidden' : 'visible'
        const ptr = chromeAlpha > 0.25 ? 'auto' : 'none'
        const tf = `translate3d(0, ${copyOffsetY.toFixed(2)}px, 0)`
        if (lastCopyOp !== op) {
          lastCopyOp = op
          copyRef.current.style.opacity = op
        }
        if (lastCopyVis !== vis) {
          lastCopyVis = vis
          copyRef.current.style.visibility = vis
        }
        if (lastCopyPtr !== ptr) {
          lastCopyPtr = ptr
          copyRef.current.style.pointerEvents = ptr
        }
        if (lastCopyTf !== tf) {
          lastCopyTf = tf
          copyRef.current.style.transform = tf
        }
      }
      if (indicatorBarRef.current) {
        const barPct = clamp(index / LAST_INDEX) * 100
        indicatorBarRef.current.style.transform = `scaleY(${(0.12 + 0.88 * (barPct / 100)).toFixed(4)})`
        const railOp = chromeAlpha.toFixed(3)
        if (lastRailOp !== railOp) {
          lastRailOp = railOp
          indicatorBarRef.current.parentElement.style.opacity = railOp
        }
      }

      // Animated crisp light-cream dashed focus frame.
      const borderProg = borderEnter
      const nextCanvasOp = (borderProg > 0.002 ? 1 - fadeOut : 0).toFixed(3)
      if (lastCanvasOp !== nextCanvasOp) {
        lastCanvasOp = nextCanvasOp
        canvas.style.opacity = nextCanvasOp
      }
      const canvasKey = borderProg.toFixed(3)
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
        )
      }

      // Punch the evenodd live 3D cutout immediately as the final photo exits left (portalN: mainW -> 0),
      // then expand from portrait frame to full viewport (expand: 0 -> 1) on desktop;
      // on mobile, freeze the cutout at the integer portrait frame and fade backdrop via GPU opacity.
      let nextClip = 'none'
      if (portalOpening) {
        const mL = Math.round(metrics.mainLeft)
        const mT = Math.round(metrics.mainTop)
        const mR = Math.round(metrics.mainLeft + metrics.mainW)
        const mB = Math.round(metrics.mainTop + metrics.mainH)
        const W = Math.round(metrics.stageW)
        const H = Math.round(metrics.stageH + 220)
        const slideLeft = Math.round(mL + (portalN > 0.5 ? Math.max(0, portalN - 2) : 0))
        const holeExpand = metrics.isMobile ? 0 : expand
        const holeL = Math.round(lerp(slideLeft, 0, holeExpand))
        const holeR = Math.round(lerp(mR, W, holeExpand))
        const holeT = Math.round(lerp(mT, 0, holeExpand))
        const holeB = Math.round(lerp(mB, H, holeExpand))
        nextClip = `polygon(evenodd, 0px 0px, ${W}px 0px, ${W}px ${H}px, 0px ${H}px, 0px 0px, ${holeL}px ${holeT}px, ${holeR}px ${holeT}px, ${holeR}px ${holeB}px, ${holeL}px ${holeB}px, ${holeL}px ${holeT}px)`
      }
      if (nextClip !== lastClip) {
        lastClip = nextClip
        backdrop.style.clipPath = nextClip
        backdrop.style.webkitClipPath = nextClip
      }
    }

    const tick = (now) => {
      rafId = 0
      if (metrics.isMobile) {
        smoothP = targetP
        enterP = targetEnterP
        render()
        return
      }
      const dt = lastTime ? Math.min(64, now - lastTime) : 16
      lastTime = now
      const tau = targetP >= 0.94 && smoothP >= 0.84 ? 42 : 76
      const k = 1 - Math.exp(-dt / tau)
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
      const curY = window.scrollY
      const deltaY = curY - lastScrollY
      lastScrollY = curY

      const rect = section.getBoundingClientRect()
      const vh = metrics.stageH || window.innerHeight || 900
      const travel = Math.max(1, section.offsetHeight - vh)
      targetP = clamp(-rect.top / travel)
      targetEnterP = clamp((vh - rect.top) / (vh * 0.85))

      // Smart auto-settle while preserving free continuous scrolling:
      // - Never interfere during the Row-2-to-Galeri morph (p < slideStart).
      // - When user stops halfway between gallery photos, glide smoothly onto the nearest slide.
      // - During Beat 1 (slideEnd..0.855), let the user scroll the magazine cover text away freely.
      // - Only AFTER the magazine text has finished exiting (p >= 0.855), smoothly auto-scroll
      //   to complete the zoom into full interactive #anatomi.
      if (!instant && !isProgrammaticRef.current && !metrics.isMobile && !isTouching) {
        clearAutoSnap()
        if (deltaY > 0.5) lastScrollDir = 1
        else if (deltaY < -0.5) lastScrollDir = -1

        if (targetP >= metrics.slideStart && targetP < 0.94) {
          autoScrollTimerRef.current = setTimeout(() => {
            autoScrollTimerRef.current = null
            if (isProgrammaticRef.current || isSmoothScrolling()) return
            const curP = portalProgressRef.current
            const { slideStart, slideEnd } = phaseBoundsRef.current
            if (curP < slideStart || curP >= 0.94) return

            if (curP <= slideEnd + 0.015) {
              const raw = fit(curP, slideStart, slideEnd, 0, LAST_INDEX)
              const floorIdx = Math.floor(raw)
              const frac = raw - floorIdx
              if (frac < 0.045 || frac > 0.955) return
              const snapIdx =
                lastScrollDir >= 0
                  ? (frac > 0.28 ? Math.min(LAST_INDEX, floorIdx + 1) : floorIdx)
                  : (frac < 0.72 ? floorIdx : Math.min(LAST_INDEX, floorIdx + 1))
              scrollToSlot(snapIdx, 560)
              return
            }

            if (lastScrollDir >= 0 && curP >= 0.855) {
              scrollToFullAnatomy()
            }
          }, 220)
        }
      }

      // Snap cleanly back to Tentang Bengkel the instant scroll moves above #galeri-bengkel,
      // and drive thumbnail click-glides in exact 1:1 lockstep with smoothScrollToY (zero lag or dead-zone).
      if (instant || directGlideRef.current || (metrics.morphEnabled && targetP === 0 && smoothP > 0)) {
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        smoothP = targetP
        enterP = targetEnterP
        render()
        return
      }
      if (targetP === smoothP && targetEnterP === enterP) return
      if (!rafId) {
        lastTime = 0
        rafId = requestAnimationFrame(tick)
      }
    }

    const onResize = () => {
      // Ignore iOS Safari toolbar height-only resizes during scroll so gallery & 3D stay rock-solid.
      if (window.innerWidth < 1024 && Math.abs(window.innerWidth - lastMeasuredW) < 2) return
      measure()
      syncScroll(true)
    }

    const onScroll = () => syncScroll(false)

    // Subtle horizontal swipe on the center frame steps cleanly to prev/next photo.
    let swipeStart = null
    const onPointerDown = (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return
      clearAutoSnap()
      wasSwipeRef.current = false
      swipeStart = { x: e.clientX, y: e.clientY }
    }
    const onPointerCancel = () => {
      swipeStart = null
      wasSwipeRef.current = false
    }
    const onPointerUp = (e) => {
      if (!swipeStart) return
      const dx = e.clientX - swipeStart.x
      const dy = e.clientY - swipeStart.y
      swipeStart = null
      if (Math.hypot(dx, dy) > 12) {
        wasSwipeRef.current = true
      }
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        const cur = Math.min(LAST_INDEX, activeSlotRef.current)
        if (dx < 0 && cur >= LAST_INDEX) scrollToFullAnatomy()
        else scrollToSlot(dx < 0 ? cur + 1 : cur - 1)
      }
    }

    measure()
    syncScroll(true)
    const preloadTimers = []
    const preloadObserver =
      !imagesPreloadedRef.current && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              if (!entry.isIntersecting) return
              preloadObserver.disconnect()
              if (imagesPreloadedRef.current) return
              imagesPreloadedRef.current = true
              const slideImgs = section.querySelectorAll('.galeri-slide img, .galeri-thumb-item img')
              // Slides and both thumbnail strips reuse the same sources.
              // Decode each unique photo once instead of scheduling three jobs.
              const photos = new Map()
              for (const img of slideImgs) {
                if (!photos.has(img.src)) photos.set(img.src, [])
                photos.get(img.src).push(img)
              }
              Array.from(photos.values()).forEach((images, idx) => {
                const timer = window.setTimeout(() => {
                  for (const img of images) img.loading = 'eager'
                  images[0].decode?.().catch(() => {})
                }, idx * 25)
                preloadTimers.push(timer)
              })
            },
            { rootMargin: '600px 0px 200px 0px' },
          )
        : null
    preloadObserver?.observe(section)
    const storyStageEl = document.querySelector('#tentang-bengkel .story-stage')
    let lastStoryW = storyStageEl ? Math.round(storyStageEl.clientWidth) : 0
    let lastStoryH = storyStageEl ? Math.round(storyStageEl.clientHeight) : 0
    const storyResizeObserver =
      storyStageEl && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(([entry]) => {
            if (window.innerWidth < MORPH_MIN_WIDTH) return
            const nextW = Math.round(entry?.contentRect?.width ?? storyStageEl.clientWidth)
            const nextH = Math.round(entry?.contentRect?.height ?? storyStageEl.clientHeight)
            if (nextW === lastStoryW && nextH === lastStoryH) return
            lastStoryW = nextW
            lastStoryH = nextH
            measure()
            syncScroll(true)
          })
        : null
    storyResizeObserver?.observe(storyStageEl)
    let alive = true
    document.fonts?.ready?.then(() => {
      if (!alive) return
      measure()
      syncScroll(true)
    })
    const onTouchStart = () => {
      isTouching = true
      clearAutoSnap()
    }
    const onTouchEnd = () => {
      isTouching = false
    }
    const onMenuLanded = () => syncScroll(true)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    window.addEventListener('touchcancel', onTouchEnd, { passive: true })
    window.addEventListener('bjm:menu-landed', onMenuLanded)
    main.addEventListener('pointerdown', onPointerDown, { passive: true })
    main.addEventListener('pointerup', onPointerUp, { passive: true })
    main.addEventListener('pointercancel', onPointerCancel, { passive: true })

    return () => {
      alive = false
      clearAutoSnap()
      preloadObserver?.disconnect()
      preloadTimers.forEach(clearTimeout)
      storyResizeObserver?.disconnect()
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      window.removeEventListener('bjm:menu-landed', onMenuLanded)
      main.removeEventListener('pointerdown', onPointerDown)
      main.removeEventListener('pointerup', onPointerUp)
      main.removeEventListener('pointercancel', onPointerCancel)
      resetMainBox()
      stage.removeAttribute('style')
      backdrop.removeAttribute('style')
      delete section.dataset.morphOver
      const storyPhotoEl = document.querySelector('#tentang-bengkel .story-photos--right')
      if (storyPhotoEl) delete storyPhotoEl.dataset.morphHandoff
      if (!cachedAnatomyEl?.isConnected) {
        cachedAnatomyEl = document.getElementById('anatomi')
      }
      const anatomyEl = cachedAnatomyEl
      if (anatomyEl) {
        delete anatomyEl.dataset.portalConceal
        delete anatomyEl.dataset.portalMask
        delete anatomyEl.dataset.portalActive
        clearPortal()
      }
    }
  }, [motionEnabled])

  if (!motionEnabled) {
    return (
      <section id="galeri-bengkel" className="galeri-static" aria-labelledby="gallery-title">
        <div className="galeri-static-inner">
          <header className="galeri-static-head">
            <h2 id="gallery-title">Galeri Bengkel</h2>
          </header>
          <div className="galeri-static-grid">
            {SLIDES.filter((s) => !s.isPortal).map((photo) => (
              <figure key={photo.file} className="galeri-static-card">
                <img src={photo.file} alt={photo.caption} loading="lazy" decoding="async" />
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
          e.stopPropagation()
          if (activeSlotRef.current >= LAST_INDEX) scrollToFullAnatomy()
          else scrollToSlot(activeSlotRef.current + 1)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          e.stopPropagation()
          scrollToSlot(activeSlotRef.current - 1)
        }
      }}
    >
      <div className="galeri-stage" ref={stageRef} onClick={handleStageClick}>
        {/* Clean light workshop backdrop with dynamic evenodd cutout directly onto #anatomi 3D */}
        <div className="galeri-backdrop" ref={backdropRef} aria-hidden="true" />

        {/* Minimal Oryzo-style left editorial title */}
        <div className="galeri-copy" ref={copyRef}>
          <h2 id="gallery-title">Galeri Bengkel</h2>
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
                  photo.isPortal
                    ? 'galeri-thumb-item galeri-thumb-item--portal'
                    : 'galeri-thumb-item'
                }
                onClick={() => scrollToSlot(idx)}
                aria-label={`Lihat ${photo.caption}`}
              >
                {photo.isPortal ? (
                  <PortalThumbCover
                    liveModelThumb={liveModelThumb}
                    liveModelName={liveModelName}
                    liveModelEngine={liveModelEngine}
                    liveZoneCount={liveZoneCount}
                    brandLine={brandLine}
                  />
                ) : (
                  <img src={photo.file} alt="" loading="lazy" decoding="async" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Right 35%-scale queued thumbnail track (upcoming photos, ending with exact miniature Magazine Cover) */}
        <div className="galeri-thumbs-wrapper is-right" ref={rightThumbsWrapRef} aria-hidden="true">
          <div className="galeri-thumbs-track" ref={rightTrackRef}>
            {SLIDES.map((photo, idx) => (
              <button
                key={photo.file}
                type="button"
                tabIndex={-1}
                className={
                  photo.isPortal
                    ? 'galeri-thumb-item galeri-thumb-item--portal'
                    : 'galeri-thumb-item'
                }
                onClick={() => scrollToSlot(idx)}
                aria-label={`Lihat ${photo.caption}`}
              >
                {photo.isPortal ? (
                  <PortalThumbCover
                    liveModelThumb={liveModelThumb}
                    liveModelName={liveModelName}
                    liveModelEngine={liveModelEngine}
                    liveZoneCount={liveZoneCount}
                    brandLine={brandLine}
                  />
                ) : (
                  <img src={photo.file} alt="" loading="lazy" decoding="async" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Center portrait focus stage + animated dashed canvas border & copper corner dot */}
        <div className="galeri-main" ref={mainRef}>
          <canvas className="galeri-main-canvas" ref={canvasRef} aria-hidden="true" />
          <div className="galeri-viewport" ref={viewportRef}>
            <div
              className="galeri-track"
              ref={trackRef}
              style={{ width: `${TOTAL_SLOTS * 100}%` }}
            >
              {SLIDES.map((photo, idx) =>
                photo.isPortal ? (
                  <div
                    key={photo.file}
                    ref={portalSlideRef}
                    className="galeri-slide galeri-slide--portal"
                    role="button"
                    tabIndex={-1}
                    aria-label="Buka Anatomi motor 3D layar penuh"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (wasSwipeRef.current) {
                        wasSwipeRef.current = false
                        return
                      }
                      if (activeSlotRef.current === LAST_INDEX) scrollToFullAnatomy()
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && activeSlotRef.current === LAST_INDEX) {
                        e.preventDefault()
                        e.stopPropagation()
                        scrollToFullAnatomy()
                      }
                    }}
                  >
                    <div className="galeri-mag-inner" ref={magInnerRef} aria-hidden="true">
                      <div className="galeri-mag-title">
                        {MAG_TITLE_CHARS.map((ch, cIdx) => (
                          <span
                            key={`${ch}-${cIdx}`}
                            className="galeri-mag-char"
                            ref={(el) => {
                              magCharRefs.current[cIdx] = el
                            }}
                          >
                            {ch}
                          </span>
                        ))}
                      </div>

                      <div className="galeri-mag-issue" ref={magIssueRef}>
                        EDISI 3D · BJM 09
                      </div>

                      <div className="galeri-mag-idea" ref={magIdeaRef}>
                        <div className="galeri-mag-idea-num">
                          <span className="galeri-mag-idea-num-inner">
                            <span>1</span>
                            <span className="galeri-mag-idea-spacer">2</span>
                            <span className="galeri-mag-idea-roll" ref={magIdeaRollRef}>
                              <span>2</span>
                              <span>3</span>
                              <span>4</span>
                              <span>5</span>
                            </span>
                          </span>
                        </div>
                        <div className="galeri-mag-idea-txt">
                          MODEL MOTOR
                          <br />
                          MATIC &amp; MANUAL
                        </div>
                      </div>

                      <div className="galeri-mag-main">
                        <div
                          className="galeri-mag-main-t1"
                          ref={(el) => {
                            magLeftRefs.current[0] = el
                          }}
                        >
                          Bedah Mesin
                        </div>
                        <div
                          className="galeri-mag-main-t2"
                          ref={(el) => {
                            magLeftRefs.current[1] = el
                          }}
                        >
                          3D Interaktif
                        </div>
                        <div className="galeri-mag-main-desc">
                          <span
                            ref={(el) => {
                              magLeftRefs.current[2] = el
                            }}
                          >
                            4 ZONA UTAMA · RINCIAN KOMPONEN
                          </span>
                          <span
                            ref={(el) => {
                              magLeftRefs.current[3] = el
                            }}
                          >
                            GEJALA UMUM &amp; PANDUAN RAWAT
                          </span>
                        </div>
                      </div>

                      <div className="galeri-mag-num" ref={magNumRef}>
                        <span className="galeri-mag-num-label">ZONA</span>
                        <strong>{liveZoneCount}</strong>
                      </div>

                      <div className="galeri-mag-corner">
                        <div
                          className="galeri-mag-corner-title"
                          ref={(el) => {
                            magRightRefs.current[0] = el
                          }}
                        >
                          {liveModelName.toUpperCase()}
                        </div>
                        <div className="galeri-mag-corner-desc">
                          <span
                            ref={(el) => {
                              magRightRefs.current[1] = el
                            }}
                          >
                            {liveModelEngine.toUpperCase()}
                          </span>
                          <span
                            ref={(el) => {
                              magRightRefs.current[2] = el
                            }}
                          >
                            {brandLine}
                          </span>
                        </div>
                        <svg
                          className="galeri-mag-barcode"
                          ref={magBarcodeRef}
                          viewBox="0 0 222 44"
                          preserveAspectRatio="none"
                        >
                          {BARCODE_BARS.map(([x, w]) => (
                            <rect key={x} x={x} y={0} width={w} height={44} fill="currentColor" />
                          ))}
                        </svg>
                      </div>
                    </div>
                  </div>
                ) : (
                  <figure
                    key={photo.file}
                    className="galeri-slide"
                    ref={(el) => {
                      slideRefs.current[idx] = el
                    }}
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
                        loading="lazy"
                        decoding="async"
                      />
                      {idx === 0 && (
                        <img
                          ref={morphCoverRef}
                          src="/tur/bjm-trail/10.webp"
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          loading="lazy"
                          decoding="async"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            pointerEvents: 'none',
                            opacity: 0,
                            visibility: 'hidden',
                          }}
                        />
                      )}
                    </div>
                  </figure>
                ),
              )}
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
