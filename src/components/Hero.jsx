import { useCallback, useEffect, useRef, useState } from 'react'
import filmUrl from '../assets/tur/masuk.mp4'
import monitorUrl from '../assets/tur/monitor.webp'
import mobileUrl from '../assets/tur/motor.webp'
const SHUTTER_MOBILE_URL = '/tur/pintu-mobile.webp'
const SHUTTER_DESKTOP_URL = '/tur/pintu-desktop.webp'
import roomUrl from '../assets/tur/ruang.webp'
import { createSteelLouversClipper } from '../utils/garageTransitions'
import { computeDotSloganState, createDotMatrixSloganRenderer } from '../utils/dotMatrixSlogan'
import { ArrowUpRight } from 'lucide-react'
import './tour.css'
import HangingSign from './HangingSign'
import BrandMark from './BrandMark'

const motionQuery = '(prefers-reduced-motion: no-preference)'
const fullScrollQuery = '(min-width: 768px) and (prefers-reduced-motion: no-preference)'
const desktopQuery =
  '(min-width: 1024px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)'

// Cache the preloaded film Blob URL across React StrictMode remounts to avoid aborted double-fetches.
let cachedFilmPromise = null
function loadFilmBlobUrl() {
  if (!cachedFilmPromise) {
    cachedFilmPromise = fetch(filmUrl)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
      .then((blob) => URL.createObjectURL(blob))
      .catch((err) => {
        cachedFilmPromise = null
        throw err
      })
  }
  return cachedFilmPromise
}

// Skip the scroll-driven tour entirely when jumping to a service.
function jumpToService(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const { hash } = event.currentTarget
  const target = document.getElementById(hash.slice(1))
  if (!target) return
  event.preventDefault()
  if (location.hash !== hash) history.pushState(null, '', hash)
  target.scrollIntoView({ behavior: 'instant' })
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1
  target.focus({ preventScroll: true })
}

const SLOGAN_LINES = ['Motor terawat.', 'Perjalanan tenang.']
const BOOT_TEXT = String.raw`C:\BJM> boot.exe
[OK] Anatomi motor
[OK] Jadwal ganti oli
[OK] Estimasi servis
Sistem siap.

C:\BJM>`

const OPEN_SCROLL_Y = 36
const CLOSE_SCROLL_Y = 12
const DOLLY_START = 0.08
const DOLLY_END = 0.32
const POWER_START = 0.32
const POWER_END = 0.355
const BOOT_START = 0.42
const BOOT_TYPE_END = 0.54
const DIVE_START = 0.56
const DIVE_END = 0.7
const SLOGAN_START = 0.71
const SLOGAN_END = 0.96

// Exact inner glass seam measurements on src/assets/tur/monitor.webp (1920x1080)
const GLASS_W_RATIO = 807 / 1920
const GLASS_H_RATIO = 466.5 / 1080
const GLASS_CY_RATIO = -158.25 / 1080
const GLASS_SKEW_DEG = 1.3
const GLASS_SKEW_TAN = Math.tan((GLASS_SKEW_DEG * Math.PI) / 180)

// Auto-dive finishes entering the monitor screen FIRST (never skipping boot), landing as dots fade in
const AUTO_DIVE_MIN_P = 0.59
const AUTO_DIVE_MAX_P = 0.698
const AUTO_DIVE_TARGET_P = 0.735
const AUTO_DIVE_IDLE_MS = 170

const TRAIL_PHOTOS = Array.from(
  { length: 16 },
  (_, index) => `/tur/trail/${String(index + 1).padStart(2, '0')}.webp`
)
const TRAIL_MAX_CARDS = 14

const mix = (a, b, t) => a + (b - a) * t
const clamp = (v) => Math.min(1, Math.max(0, v))
const smoothstep = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}

// Position each word's origin at the centre of the entire heading, even across lines.
function alignOrigins(heading) {
  const x = heading.clientWidth / 2
  const y = heading.clientHeight / 2
  for (const word of heading.querySelectorAll('.garage-word')) {
    word.style.transformOrigin = `${x - word.offsetLeft}px ${y - word.offsetTop}px`
  }
}

export default function Hero({ workshop, liveStatus }) {
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const videoRef = useRef(null)
  const safeRef = useRef(null)
  const trailRef = useRef(null)
  const sloganCanvasRef = useRef(null)
  const sloganHeadingRef = useRef(null)
  const louverRimsWrapRef = useRef(null)
  const louverRimRefs = useRef([])

  const [motion, setMotion] = useState(() => matchMedia(motionQuery).matches)
  const [fullScroll, setFullScroll] = useState(() => matchMedia(fullScrollQuery).matches)
  const [desktopZoom, setDesktopZoom] = useState(() => matchMedia(desktopQuery).matches)

  const [isClosed, setClosed] = useState(true)
  const [hasOpened, setHasOpened] = useState(false)
  const [activeSlide, setActiveSlide] = useState(0)
  const [typedChars, setTypedChars] = useState(0)
  const [showSkip, setShowSkip] = useState(false)
  const [trailHintVisible, setTrailHintVisible] = useState(true)

  const activeSlideRef = useRef(0)
  const typedCharsRef = useRef(0)
  const showSkipRef = useRef(false)
  const videoReadyRef = useRef(false)
  const trailActiveRef = useRef(false)
  const trailPreloadedRef = useRef(false)

  const scrollToProgress = useCallback((targetP) => {
    const section = rootRef.current
    const stage = stageRef.current
    if (!section || !stage) return
    const h = stage.clientHeight
    const shutterDist = h
    const sectionTop = section.getBoundingClientRect().top + window.scrollY
    const maxScroll = Math.max(1, section.offsetHeight - h - shutterDist)
    window.scrollTo({
      top: Math.round(sectionTop + clamp(targetP) * maxScroll),
      behavior: 'smooth',
    })
  }, [])

  useEffect(() => {
    const mMotion = matchMedia(motionQuery)
    const mFull = matchMedia(fullScrollQuery)
    const mDesktop = matchMedia(desktopQuery)
    const onChange = () => {
      setMotion(mMotion.matches)
      setFullScroll(mFull.matches)
      setDesktopZoom(mDesktop.matches)
      activeSlideRef.current = 0
      setActiveSlide(0)
      typedCharsRef.current = 0
      setTypedChars(0)
      showSkipRef.current = false
      setShowSkip(false)
      videoReadyRef.current = false
    }
    mMotion.addEventListener('change', onChange)
    mFull.addEventListener('change', onChange)
    mDesktop.addEventListener('change', onChange)
    return () => {
      mMotion.removeEventListener('change', onChange)
      mFull.removeEventListener('change', onChange)
      mDesktop.removeEventListener('change', onChange)
    }
  }, [])

  // Attach masuk.mp4 directly via byte-range URL on desktop once the garage opens
  // (avoids Blob URL net::ERR_ABORTED noise while preserving instant byte-range scrubbing)
  useEffect(() => {
    if (!motion || !desktopZoom || !hasOpened) return
    const video = videoRef.current
    if (!video) return

    let cancelled = false

    const markReady = () => {
      if (cancelled) return
      try {
        video.pause()
      } catch {}
      videoReadyRef.current = true
    }

    const markFailed = () => {
      videoReadyRef.current = false
    }
    video.addEventListener('error', markFailed)
    video.addEventListener('loadeddata', markReady)
    video.addEventListener('canplay', markReady)

    if (video.getAttribute('src') !== filmUrl) {
      video.src = filmUrl
    }

    return () => {
      cancelled = true
      video.removeEventListener('error', markFailed)
      video.removeEventListener('loadeddata', markReady)
      video.removeEventListener('canplay', markReady)
      try {
        video.pause()
      } catch {}
    }
  }, [motion, desktopZoom, hasOpened])

  // Lightweight mobile shutter open/close listener (< 768px) — zero rAF or clip-path overhead for 60fps mobile scroll
  useEffect(() => {
    if (!motion || fullScroll) return
    const section = rootRef.current
    if (!section) return

    const syncMobile = () => {
      const sceneEl = section.querySelector('.tour-scene')
      const stage = stageRef.current
      if (stage) {
        const sceneH = sceneEl?.clientHeight || Math.max(stage.clientHeight, (stage.clientWidth * 9) / 16)
        section.style.setProperty('--scene-h', sceneH + 'px')
      }
      const openNow = window.scrollY > OPEN_SCROLL_Y
      setClosed((prev) => {
        if (prev && openNow) return false
        if (!prev && window.scrollY <= CLOSE_SCROLL_Y) return true
        return prev
      })
    }

    syncMobile()
    window.addEventListener('scroll', syncMobile, { passive: true })
    window.addEventListener('resize', syncMobile, { passive: true })
    return () => {
      window.removeEventListener('scroll', syncMobile)
      window.removeEventListener('resize', syncMobile)
    }
  }, [motion, fullScroll])

  useEffect(() => {
    if (!motion || !fullScroll) return
    const section = rootRef.current
    const stage = stageRef.current
    const safe = safeRef.current
    const heading = sloganHeadingRef.current
    const canvas = sloganCanvasRef.current
    if (!section || !stage || !safe || !heading || !canvas) return

    let rafId = 0
    let targetP = 0
    let smoothP = 0
    let initialized = false
    let closed = window.scrollY <= OPEN_SCROLL_Y
    setClosed(closed)
    let lastFrame
    let useFilm = false
    let width, height, sceneWidth, sceneHeight, tourDistance, shutterDistance
    let prevScrollY = window.scrollY
    let scrollingDown = false
    let snapTimer = 0
    let autoSnapping = false
    let autoSnapResetTimer = 0
    let lastClip = ''
    let louverClipper = createSteelLouversClipper({
      width: window.innerWidth,
      height: window.innerHeight,
      blades: window.innerWidth >= 992 ? 6 : 4,
      stagger: 0.36,
    })

    const sceneEl = section.querySelector('.tour-scene')
    const title = section.querySelector('h1')
    const lineEls = Array.from(heading.querySelectorAll('[data-slogan-line]'))
    const dotRenderer = createDotMatrixSloganRenderer(canvas, safe, lineEls, {
      color: 'rgb(222, 223, 217)',
    })

    const observer = new ResizeObserver(() => {
      alignOrigins(title)
    })
    observer.observe(title)
    for (const word of title.querySelectorAll('.garage-word')) observer.observe(word)

    const measure = () => {
      width = stage.clientWidth
      height = stage.clientHeight
      shutterDistance = height
      tourDistance = Math.max(1, section.offsetHeight - height - shutterDistance)
      sceneWidth = sceneEl?.clientWidth || Math.max(width, (height * 16) / 9)
      sceneHeight = sceneEl?.clientHeight || Math.max(height, (width * 9) / 16)
      section.style.setProperty('--stage-w', width + 'px')
      section.style.setProperty('--stage-h', height + 'px')
      section.style.setProperty('--scene-h', sceneHeight + 'px')
      const bladeCount = width >= 992 ? 6 : 4
      louverClipper = createSteelLouversClipper({
        width,
        height,
        blades: bladeCount,
        stagger: 0.36,
      })
      if (louverRimsWrapRef.current) {
        louverRimsWrapRef.current.style.setProperty('--louver-count', String(bladeCount))
      }
      louverRimRefs.current.forEach((rim, idx) => {
        if (rim) rim.style.display = idx < bladeCount ? '' : 'none'
      })
      dotRenderer.resample()
    }
    measure()

    let fontsCancelled = false
    document.fonts?.ready?.then(() => {
      if (fontsCancelled) return
      dotRenderer.resample()
      applyVisuals(smoothP)
    })

    const cancelAutoDive = () => {
      if (snapTimer) {
        clearTimeout(snapTimer)
        snapTimer = 0
      }
      if (autoSnapResetTimer) {
        clearTimeout(autoSnapResetTimer)
        autoSnapResetTimer = 0
      }
      autoSnapping = false
    }

    const readProgress = () => {
      const rect = section.getBoundingClientRect()
      const scrolled = -rect.top
      if (scrolled <= tourDistance) return clamp(scrolled / tourDistance)
      return 1 + clamp((scrolled - tourDistance) / Math.max(1, shutterDistance))
    }

    const applyVisuals = (progress) => {
      const p = clamp(progress)
      const shutterP = clamp(progress - 1)
      section.style.setProperty('--progress', p.toFixed(4))

      const dolly = smoothstep((p - DOLLY_START) / (DOLLY_END - DOLLY_START))
      const power = smoothstep((p - POWER_START) / (POWER_END - POWER_START))
      if (dolly < 0.055 || dolly === 1 || !videoReadyRef.current) useFilm = videoReadyRef.current
      const videoAlpha = useFilm ? smoothstep(dolly / 0.055) : 0
      const parkedStillAlpha = useFilm
        ? smoothstep((dolly - 0.94) / 0.06)
        : smoothstep((dolly - 0.48) / 0.16)

      const logoExit = smoothstep((p - 0.39) / (BOOT_START - 0.39))
      const bootExit = smoothstep((p - 0.57) / 0.03)

      // Smoothly transition monitor glass into deep carbon canvas (#0B0D11) as camera dives into screen
      const screenBright = smoothstep((p - 0.59) / 0.11)

      // JJettas dot-matrix fades in strictly AFTER entering full screen (p >= SLOGAN_START > DIVE_END)
      const sloganP = clamp((p - SLOGAN_START) / (SLOGAN_END - SLOGAN_START))
      const sloganState = computeDotSloganState(sloganP, lineEls.length)

      const dive = smoothstep((p - DIVE_START) / (DIVE_END - DIVE_START))
      // Lock the screen glass to the exact inner monitor bezel at every frame of dive
      const glassWidth = sceneWidth * GLASS_W_RATIO
      const glassHeight = sceneHeight * GLASS_H_RATIO
      const naturalY = sceneHeight * GLASS_CY_RATIO
      const navSafeTop = width < 1024 ? 72 : 84
      const offset = Math.max(naturalY, navSafeTop + glassHeight / 2 - height / 2)
      const lift = offset - naturalY
      const maxScale =
        Math.max(
          width / Math.max(1, glassWidth - glassHeight * GLASS_SKEW_TAN * 2),
          height / glassHeight
        ) * 1.04
      const scale = mix(1, maxScale, dive)
      const panelWidth = glassWidth * scale
      const panelHeight = glassHeight * scale
      const panelY = offset * (1 - dive)
      const safeScale = Math.min(1, panelWidth / Math.max(1, width), panelHeight / Math.max(1, height))
      const ty = ((lift * dolly + offset * ((1 - dive) / scale - 1)) / sceneHeight) * 100
      const glassSkew = GLASS_SKEW_DEG * (1 - smoothstep((dive - 0.94) / 0.06))

      section.style.setProperty('--panel-w', panelWidth.toFixed(2) + 'px')
      section.style.setProperty('--panel-h', panelHeight.toFixed(2) + 'px')
      section.style.setProperty('--panel-y', panelY.toFixed(2) + 'px')
      section.style.setProperty('--safe-scale', safeScale.toFixed(4))
      section.style.setProperty('--approach', useFilm ? 0 : dolly)
      section.style.setProperty('--shutter-alpha', 1 - smoothstep(dolly / 0.12))

      section.style.setProperty('--dolly', dolly.toFixed(4))
      section.style.setProperty('--video-alpha', videoAlpha.toFixed(4))
      section.style.setProperty('--parked-alpha', parkedStillAlpha.toFixed(4))
      section.style.setProperty('--power', power.toFixed(4))
      section.style.setProperty('--logo-exit', logoExit)
      section.style.setProperty('--boot-exit', bootExit)
      section.style.setProperty('--screen-bright', screenBright.toFixed(4))
      section.style.setProperty('--dive', dive.toFixed(4))
      section.style.setProperty('--scene-scale', scale.toFixed(4))
      section.style.setProperty('--scene-ty', `${ty.toFixed(4)}%`)
      section.style.setProperty('--glass-skew', `${glassSkew.toFixed(3)}deg`)
      section.style.setProperty('--slogan-quote-alpha', sloganState.quoteMarkOpacity.toFixed(4))
      section.style.setProperty('--slogan-sub-alpha', sloganState.subtitleOpacity.toFixed(4))
      section.style.setProperty('--shutter-pass', shutterP.toFixed(4))

      // Apply JJettas scale + per-line slanted diagonal clip-path to solid DOM slogan
      heading.style.visibility = sloganState.showDomText ? 'visible' : 'hidden'
      heading.style.transform = `scale(${sloganState.scale.toFixed(4)})`
      lineEls.forEach((lineEl, idx) => {
        const cp = sloganState.lineClipPaths[idx] || 'none'
        lineEl.style.clipPath = cp
        lineEl.style.webkitClipPath = cp
      })

      // Render batched Canvas 2D crimson dots on deep dark carbon canvas once inside screen
      if (power > 0 && sloganP > 0.002 && shutterP < 0.995) {
        dotRenderer.render(sloganState)
      } else {
        dotRenderer.clear()
      }

      // Apply 6-blade (4-blade tablet) staggered steel shutter louvers to `.tour-stage`
      const clip = shutterP > 0.001 ? louverClipper.getClipPath(shutterP) : 'none'
      if (clip !== lastClip) {
        lastClip = clip
        stage.style.clipPath = clip
        stage.style.webkitClipPath = clip
      }
      if (shutterP > 0.001 && shutterP < 0.999) {
        const bladeStates = louverClipper.getBladeStates(shutterP)
        for (let i = 0; i < bladeStates.length; i++) {
          const rim = louverRimRefs.current[i]
          if (!rim) continue
          const st = bladeStates[i]
          rim.style.opacity = st.seamOpacity.toFixed(3)
          rim.style.transform = `translate3d(0, ${(-st.lift * 100).toFixed(3)}%, 0)`
        }
      } else {
        for (let i = 0; i < louverRimRefs.current.length; i++) {
          const rim = louverRimRefs.current[i]
          if (rim && rim.style.opacity !== '0') {
            rim.style.opacity = '0'
          }
        }
      }
      stage.style.pointerEvents = shutterP > 0.85 ? 'none' : ''

      section.dataset.parked = dolly > 0.94 ? 'yes' : 'no'
      const screen = power > 0 ? 'on' : 'off'
      if (section.dataset.screen !== screen) section.dataset.screen = screen
      section.dataset.bright = screenBright > 0.55 ? 'yes' : 'no'
      section.dataset.shutter = shutterP > 0.002 ? 'on' : 'off'

      const trailOn = dive >= 0.98 && sloganP >= 0.88 && shutterP < 0.04
      if (trailActiveRef.current !== trailOn) {
        trailActiveRef.current = trailOn
        section.dataset.trail = trailOn ? 'on' : 'off'
        if (!trailOn && trailRef.current) {
          trailRef.current.replaceChildren()
        }
      }

      if (power > 0 && !trailPreloadedRef.current) {
        trailPreloadedRef.current = true
        for (const src of TRAIL_PHOTOS) {
          const img = new Image()
          img.decoding = 'async'
          img.src = src
        }
      }

      // Progressive boot typing driven directly by scroll
      const bootProgress = clamp((p - BOOT_START) / (BOOT_TYPE_END - BOOT_START))
      const nextChars = Math.round(bootProgress * BOOT_TEXT.length)
      if (nextChars !== typedCharsRef.current) {
        typedCharsRef.current = nextChars
        setTypedChars(nextChars)
      }

      const nextSlide = power < 0.3 || shutterP > 0.2 ? 0 : bootExit < 0.9 ? 1 : 2
      if (nextSlide !== activeSlideRef.current) {
        activeSlideRef.current = nextSlide
        setActiveSlide(nextSlide)
      }

      const nextSkip = !closed && power === 0
      if (nextSkip !== showSkipRef.current) {
        showSkipRef.current = nextSkip
        setShowSkip(nextSkip)
      }

      // Scrub masuk.mp4 with seek coalescing
      const video = videoRef.current
      if (
        video &&
        useFilm &&
        Number.isFinite(video.duration) &&
        video.duration > 0 &&
        dolly > 0 &&
        dolly < 0.995
      ) {
        const targetTime = dolly * Math.max(0, video.duration - 0.04)
        const deltaT = Math.abs(video.currentTime - targetTime)
        if (deltaT > 0.008 && !video.seeking) {
          try {
            video.currentTime = targetTime
          } catch {}
        }
      }
    }

    const tick = (now) => {
      const dt = lastFrame == null ? 16.67 : Math.min(50, now - lastFrame)
      lastFrame = now
      rafId = 0
      const diff = targetP - smoothP
      let keepRunning = false
      if (Math.abs(diff) < 0.00035) {
        smoothP = targetP
      } else {
        smoothP += diff * (1 - Math.exp(-dt / (desktopZoom ? 90 : 65)))
        keepRunning = true
      }
      applyVisuals(smoothP)
      if (keepRunning) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const kick = () => {
      if (!rafId) {
        lastFrame = null
        rafId = requestAnimationFrame(tick)
      }
    }

    const syncScroll = () => {
      const y = window.scrollY
      const deltaY = y - prevScrollY
      prevScrollY = y
      if (Math.abs(deltaY) > 0.5) scrollingDown = deltaY > 0

      if ((closed && y > OPEN_SCROLL_Y) || (!closed && y <= CLOSE_SCROLL_Y)) {
        closed = y <= CLOSE_SCROLL_Y
        setClosed(closed)
        if (!closed) setHasOpened(true)
      }
      const progress = readProgress()

      if (initialized && !autoSnapping) {
        if (snapTimer) clearTimeout(snapTimer)
        if (progress >= AUTO_DIVE_MIN_P && progress < AUTO_DIVE_MAX_P && (scrollingDown || progress >= 0.64)) {
          snapTimer = setTimeout(() => {
            snapTimer = 0
            const currentP = readProgress()
            if (currentP >= AUTO_DIVE_MIN_P && currentP < AUTO_DIVE_MAX_P) {
              autoSnapping = true
              scrollToProgress(AUTO_DIVE_TARGET_P)
              autoSnapResetTimer = setTimeout(() => {
                autoSnapping = false
                autoSnapResetTimer = 0
              }, 850)
            }
          }, AUTO_DIVE_IDLE_MS)
        }
      }

      if (initialized && progress === targetP) return
      targetP = progress

      if (!initialized) {
        initialized = true
        smoothP = targetP
      }

      kick()
    }

    const resize = () => {
      measure()
      syncScroll()
      kick()
    }
    const video = videoRef.current
    video?.addEventListener('error', kick)
    video?.addEventListener('seeked', kick)
    video?.addEventListener('loadeddata', kick)
    video?.addEventListener('canplay', kick)

    syncScroll()
    window.addEventListener('scroll', syncScroll, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('wheel', cancelAutoDive, { passive: true })
    window.addEventListener('touchstart', cancelAutoDive, { passive: true })
    window.addEventListener('keydown', cancelAutoDive, { passive: true })

    return () => {
      fontsCancelled = true
      cancelAutoDive()
      observer.disconnect()
      cancelAnimationFrame(rafId)
      dotRenderer.clear()
      video?.removeEventListener('error', kick)
      video?.removeEventListener('seeked', kick)
      video?.removeEventListener('loadeddata', kick)
      video?.removeEventListener('canplay', kick)
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', resize)
      window.removeEventListener('wheel', cancelAutoDive)
      window.removeEventListener('touchstart', cancelAutoDive)
      window.removeEventListener('keydown', cancelAutoDive)
      stage.style.removeProperty('clip-path')
      stage.style.removeProperty('-webkit-clip-path')
      stage.style.removeProperty('pointer-events')
      section.removeAttribute('style')
      delete section.dataset.screen
      delete section.dataset.parked
      delete section.dataset.trail
      delete section.dataset.bright
      delete section.dataset.shutter
      trailActiveRef.current = false
    }
  }, [motion, fullScroll, desktopZoom, scrollToProgress])

  // Cursor-driven workshop photo trail on the full-screen slogan view
  useEffect(() => {
    if (!motion) return
    let lastX = null
    let lastY = null
    let photoIndex = 0
    let zCounter = 1
    let spawnCount = 0

    const spawnCard = (x, y, dx, dy) => {
      const container = trailRef.current
      if (!container) return

      const card = document.createElement('figure')
      card.className = 'trail-card'
      card.style.left = `${x}px`
      card.style.top = `${y}px`
      card.style.zIndex = String(zCounter++)

      const img = document.createElement('img')
      img.src = TRAIL_PHOTOS[photoIndex % TRAIL_PHOTOS.length]
      img.alt = ''
      img.decoding = 'async'
      img.draggable = false
      card.appendChild(img)
      photoIndex += 1

      container.appendChild(card)
      while (container.childElementCount > TRAIL_MAX_CARDS) {
        container.firstElementChild?.remove()
      }

      const dist = Math.hypot(dx, dy) || 1
      const driftX = Math.max(-28, Math.min(28, (dx / dist) * 20))
      const driftY = Math.max(-22, Math.min(22, (dy / dist) * 14))

      if (card.animate) {
        const anim = card.animate(
          [
            {
              opacity: 0,
              transform: 'translate3d(-50%, -50%, 0) scale(0.84)',
            },
            {
              opacity: 1,
              transform: `translate3d(calc(-50% + ${(driftX * 0.45).toFixed(1)}px), calc(-50% + ${(driftY * 0.45).toFixed(1)}px), 0) scale(1)`,
              offset: 0.16,
            },
            {
              opacity: 0.98,
              transform: `translate3d(calc(-50% + ${(driftX * 0.78).toFixed(1)}px), calc(-50% + ${(driftY * 0.78).toFixed(1)}px), 0) scale(0.97)`,
              offset: 0.56,
            },
            {
              opacity: 0,
              transform: `translate3d(calc(-50% + ${driftX.toFixed(1)}px), calc(-50% + ${driftY.toFixed(1)}px), 0) scale(0.76)`,
            },
          ],
          {
            duration: 1450,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards',
          }
        )
        anim.onfinish = () => card.remove()
      } else {
        setTimeout(() => card.remove(), 1100)
      }

      spawnCount += 1
      if (spawnCount === 3) {
        setTrailHintVisible(false)
      }
    }

    const handlePointer = (event, forceSpawn = false) => {
      if (!trailActiveRef.current) return
      if (document.querySelector('#bjm-menu[open]')) return
      if (event.target?.closest?.('button, a, input, select, textarea, [role="dialog"]')) return

      const safe = safeRef.current
      if (!safe) return
      const rect = safe.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return

      const threshold = event.pointerType === 'touch' ? 56 : 76
      if (!forceSpawn && lastX !== null && lastY !== null) {
        const dx = x - lastX
        const dy = y - lastY
        if (Math.hypot(dx, dy) < threshold) return
        lastX = x
        lastY = y
        spawnCard(x, y, dx, dy)
        return
      }

      const dx = lastX !== null ? x - lastX : 18
      const dy = lastY !== null ? y - lastY : -6
      lastX = x
      lastY = y
      spawnCard(x, y, dx, dy)
    }

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return
      handlePointer(e, false)
    }

    const onPointerDown = (e) => {
      if (e.pointerType !== 'touch') return
      handlePointer(e, true)
    }

    const onPointerLeave = () => {
      lastX = null
      lastY = null
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('pointerdown', onPointerDown, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)

    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointerleave', onPointerLeave)
    }
  }, [motion])

  return (
    <section
      id="beranda"
      className={`tour${motion ? (fullScroll ? ' tour-animated' : ' tour-compact') : ' tour-static'}${desktopZoom ? ' tour-zoom' : ''}${!isClosed ? ' is-open' : ''}`}
      data-screen="off"
      data-parked="no"
      data-trail="off"
      data-bright="no"
      data-shutter="off"
      data-slide={activeSlide}
      ref={rootRef}
    >
      <div className="tour-stage" ref={stageRef}>
        <div className="tour-film">
          {motion ? (
            <>
              <div className="tour-scene">
                <div className="tour-scene-zoom">
                  {/* Base open workshop still */}
                  <img
                    className="scene-bg"
                    src={roomUrl}
                    alt=""
                    aria-hidden="true"
                    fetchPriority="low"
                    decoding="async"
                  />

                  {/* Smooth scroll-scrubbed camera glide from doorway straight to the desk monitor */}
                  {desktopZoom && (
                    <video
                      ref={videoRef}
                      className="scene-dolly-video"
                      muted
                      playsInline
                      preload="metadata"
                      aria-hidden="true"
                    />
                  )}
                  <img
                    className="scene-monitor-still"
                    src={monitorUrl}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    fetchPriority="low"
                    decoding="async"
                  />

                  {/* Subtle warm screen glow cast onto the desk & keyboard below the monitor */}
                  <div className="monitor-desk-glow" aria-hidden="true" />
                  {/* Tiny glowing power LED on the bottom-right black bezel */}
                  <span className="monitor-led" aria-hidden="true" />

                  {/* Zero-jitter GPU corrugated rolling shutter */}
                  <div className="shutter-mask" aria-hidden="true">
                    <div className="shutter-dim" />
                    <div className="shutter-moving">
                      <img
                        className="shutter-panel"
                        src={SHUTTER_DESKTOP_URL}
                        srcSet={`${SHUTTER_MOBILE_URL} 780w, ${SHUTTER_DESKTOP_URL} 1600w`}
                        sizes="100vw"
                        width={1600}
                        height={990}
                        alt=""
                        fetchPriority="high"
                        decoding="sync"
                      />
                      <div className="shutter-cast-shadow" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Live display locked directly INSIDE the monitor's black bezel */}
              <div
                className="monitor-glass"
                role="region"
                aria-label={`Layar komputer layanan ${workshop.shortName}`}
              >
                <div className="monitor-bright-wash" aria-hidden="true" />
                <div className="monitor-power-flash" aria-hidden="true" />

                {/* Dedicated container-sized boot layer so BJM logo & C:\BJM> boot.exe fill the bezel cleanly on all screens */}
                <div className="monitor-boot-layer" aria-hidden={activeSlide !== 1}>
                  <div className="monitor-id" inert={activeSlide !== 1}>
                    <BrandMark className="monitor-mark" />
                  </div>
                  <pre className="monitor-boot" aria-hidden="true">{BOOT_TEXT.slice(0, typedChars)}</pre>
                </div>

                {/* Full-screen 1:1 stage for post-dive JJettas dot-matrix slogan & cursor trail */}
                <div className="monitor-safe" ref={safeRef}>
                  <div className="slogan-trail" ref={trailRef} aria-hidden="true" />

                  {/* JJettas-inspired Canvas 2D dot-matrix + diagonal solid text reveal */}
                  <div className="slogan-stage" inert={activeSlide !== 2}>
                    <canvas
                      ref={sloganCanvasRef}
                      className="slogan-dot-canvas"
                      aria-hidden="true"
                    />
                    <h2 className="monitor-slogan" ref={sloganHeadingRef}>
                      {SLOGAN_LINES.map((line) => (
                        <span key={line} data-slogan-line="true" className="slogan-line">
                          <span aria-hidden="true" className="slogan-baseline" />
                          {line}
                        </span>
                      ))}
                    </h2>
                  </div>

                  {trailHintVisible && (
                    <p className="trail-hint" aria-hidden="true">
                      <span className="trail-hint-desktop">Gerakkan kursor untuk melihat galeri bengkel</span>
                      <span className="trail-hint-touch">Sentuh layar untuk melihat galeri bengkel</span>
                    </p>
                  )}
                </div>

                {/* Subtle Paaspop shutter-shade darkening as scalloped domes wipe upward */}
                <div className="hero-shutter-shade" aria-hidden="true" />
              </div>
            </>
          ) : (
            <picture>
              <source media="(max-width: 1023px)" srcSet={mobileUrl} />
              <img
                className="scene-static"
                src={roomUrl}
                alt=""
                aria-hidden="true"
                fetchPriority="high"
              />
            </picture>
          )}
        </div>

        <div className={`tour-head${motion && !isClosed ? ' is-hidden' : ''}`}>
          <p className="tour-eyebrow">
            {workshop.area}
            {workshop.isSampleData && '  /  Demo'}
          </p>
          <h1 aria-label={workshop.shortName}>
            <HangingSign liveStatus={motion ? liveStatus : null}>{workshop.shortName}</HangingSign>
          </h1>
          <p className="tour-subline">
            Spesialis injeksi &amp; matic
          </p>
          {motion ? (
            <button
              type="button"
              className="tour-open-cue"
              tabIndex={isClosed ? 0 : -1}
              onClick={() =>
                window.scrollTo({
                  top: fullScroll ? Math.max(48, Math.round(window.innerHeight * 0.35)) : Math.round(window.innerHeight * 0.65),
                  behavior: 'smooth',
                })
              }
            >
              Buka bengkel <span aria-hidden="true">↓</span>
            </button>
          ) : (
            <a className="tour-open-cue" href="#anatomi">
              Jelajahi bengkel <span aria-hidden="true">↓</span>
            </a>
          )}
          <span className="sr-only">
            {liveStatus.label}. {liveStatus.detail}
          </span>
        </div>

        <nav className="door-index" aria-label="Pintasan layanan" inert={motion && !isClosed}>
          {[
            ['anatomi', 'Anatomi 3D'],
            ['cek-oli', 'Cek oli'],
            ['estimasi', 'Estimasi servis'],
            ['info-bengkel', 'Lokasi & jam'],
          ].map(([id, name], index) => (
            <a key={id} href={'#' + id} onClick={jumpToService}>
              <span>0{index + 1}</span> {name} <ArrowUpRight aria-hidden="true" />
            </a>
          ))}
        </nav>

        {motion && fullScroll && (
          <>
            <div className="hero-louver-rims" ref={louverRimsWrapRef} aria-hidden="true">
              {Array.from({ length: 6 }, (_, idx) => (
                <span
                  key={idx}
                  className="hero-louver-rim"
                  ref={(el) => {
                    louverRimRefs.current[idx] = el
                  }}
                >
                  <span className="hero-louver-lip" />
                </span>
              ))}
            </div>
            {showSkip && (
              <a className="skip-tour lg-bubble" data-liquid-glass="" href="#anatomi" onClick={jumpToService}>
                Lewati intro ↓
              </a>
            )}
            <div className="track" />
          </>
        )}
      </div>
    </section>
  )
}
