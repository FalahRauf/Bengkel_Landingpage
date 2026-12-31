import { useEffect, useRef, useState } from 'react'
import { createSteelLouversClipper } from '../utils/garageTransitions'
import { computeDotSloganState, createDotMatrixSloganRenderer } from '../utils/dotMatrixSlogan'
import './tour.css'
import Workbench from './Workbench'
const motionQuery = 'all'
const SLOGAN_LINES = ['Motor terawat.', 'Perjalanan tenang.']
const TRAIL_PHOTOS = Array.from(
  { length: 11 },
  (_, index) => `/tur/bjm-trail/${String(index + 1).padStart(2, '0')}.webp`,
)
const TRAIL_MAX_CARDS = 14

const clamp = (v) => Math.min(1, Math.max(0, v))
export default function Hero({ workshop, liveStatus }) {
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const safeRef = useRef(null)
  const trailRef = useRef(null)
  const sloganCanvasRef = useRef(null)
  const sloganHeadingRef = useRef(null)
  const louverRimsWrapRef = useRef(null)
  const louverRimRefs = useRef([])
  const [motion, setMotion] = useState(() => matchMedia(motionQuery).matches)

  const trailActiveRef = useRef(false)
  const trailPreloadedRef = useRef(false)

  useEffect(() => {
    const query = matchMedia(motionQuery)
    const update = () => setMotion(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (!motion) return
    const section = rootRef.current
    const stage = stageRef.current
    const safe = safeRef.current
    const heading = sloganHeadingRef.current
    const canvas = sloganCanvasRef.current
    if (!section || !stage || !safe || !heading || !canvas) return

    const sloganStage = canvas.parentElement
    let stageWidth, stageDpr
    let wideStage = false
    let lastSlogan = -1, lastShutter = -1
    let frame = 0,
      height,
      louverClipper
    let progress = 0,
      target = 0,
      lastTime = 0
    let lastClip = '',
      lastHeadingVis = '',
      lastHeadingTransform = ''
    const lastLineClips = []
    const trailTimers = []
    const lineEls = Array.from(heading.querySelectorAll('[data-slogan-line]'))
    const dotRenderer = createDotMatrixSloganRenderer(canvas, safe, lineEls, {
      color: getComputedStyle(section).getPropertyValue('--peach').trim(),
    })
    let sloganSampled = false
    let idleSampleCancel = null
    const ensureSloganSampled = () => {
      if (sloganSampled) return
      dotRenderer.resample()
      sloganSampled = true
    }
    const scheduleIdleSample = () => {
      if (fontsCancelled || sloganSampled || idleSampleCancel) return
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(
          () => {
            idleSampleCancel = null
            if (!fontsCancelled) ensureSloganSampled()
          },
          { timeout: 2500 },
        )
        idleSampleCancel = () => cancelIdleCallback(id)
      } else {
        const id = window.setTimeout(() => {
          idleSampleCancel = null
          if (!fontsCancelled) ensureSloganSampled()
        }, 1400)
        idleSampleCancel = () => clearTimeout(id)
      }
    }

    const measure = (immediateSample = false) => {
      const width = stage.clientWidth || window.innerWidth || 1
      height = stage.clientHeight || window.innerHeight || 1
      stageWidth = width
      stageDpr = window.devicePixelRatio
      wideStage = width >= 768
      lastSlogan = lastShutter = -1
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
      sloganSampled = false
      if (immediateSample || progress > 0.7) {
        ensureSloganSampled()
      }
    }

    const draw = () => {
      const sloganP = clamp((progress - 1.1) / 0.92)
      const shutterP = louverClipper && wideStage ? clamp(progress - 2.45) : 0
      // The bench and slogan share the scroll driver but move in separate intervals.
      if (sloganP === lastSlogan && shutterP === lastShutter) return
      lastSlogan = sloganP
      lastShutter = shutterP
      const sloganState = computeDotSloganState(sloganP, lineEls.length)
      sloganStage.style.setProperty('--shutter-pass', shutterP)
      // Apply scale + per-line slanted diagonal clip-path to solid DOM slogan
      const nextHeadingVis = sloganState.showDomText ? 'visible' : 'hidden'
      if (lastHeadingVis !== nextHeadingVis) {
        lastHeadingVis = nextHeadingVis
        heading.style.visibility = nextHeadingVis
      }
      const nextHeadingTransform = `scale(${sloganState.scale.toFixed(4)})`
      if (lastHeadingTransform !== nextHeadingTransform) {
        lastHeadingTransform = nextHeadingTransform
        heading.style.transform = nextHeadingTransform
      }
      lineEls.forEach((lineEl, idx) => {
        const cp = sloganState.lineClipPaths[idx] || 'none'
        if (lastLineClips[idx] !== cp) {
          lastLineClips[idx] = cp
          lineEl.style.clipPath = cp
          lineEl.style.webkitClipPath = cp
        }
      })

      // Render batched Canvas 2D crimson dots on deep dark carbon canvas once inside screen
      if (sloganP > 0.002 && shutterP < 0.995) {
        ensureSloganSampled()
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
      const nextStagePtr = shutterP > 0.85 ? 'none' : ''
      if (stage.style.pointerEvents !== nextStagePtr) stage.style.pointerEvents = nextStagePtr
      const nextStageVis = shutterP >= 0.995 ? 'hidden' : ''
      if (stage.style.visibility !== nextStageVis) stage.style.visibility = nextStageVis

      const shutter = shutterP > 0.002 ? 'on' : 'off'
      if (section.dataset.shutter !== shutter) section.dataset.shutter = shutter
      const shutterClear = shutterP > 0.82 ? 'yes' : 'no'
      if (section.dataset.shutterClear !== shutterClear) section.dataset.shutterClear = shutterClear

      const trailOn = sloganP >= 0.88 && shutterP < 0.04
      if (trailActiveRef.current !== trailOn) {
        trailActiveRef.current = trailOn
        section.dataset.trail = trailOn ? 'on' : 'off'
        if (!trailOn && trailRef.current) {
          trailRef.current.replaceChildren()
        }
      }

      if (sloganP > 0.2 && !trailPreloadedRef.current) {
        trailPreloadedRef.current = true
        for (let i = 0; i < TRAIL_PHOTOS.length; i += 4) {
          const batch = TRAIL_PHOTOS.slice(i, i + 4)
          const timer = window.setTimeout(
            () => {
              if (fontsCancelled) return
              for (const src of batch) {
                const img = new Image()
                img.decoding = 'async'
                img.src = src
              }
            },
            (i / 4) * 120,
          )
          trailTimers.push(timer)
        }
      }
    }

    const tick = (now) => {
      frame = 0
      const dt = lastTime ? Math.min(64, now - lastTime) : 16
      lastTime = now
      progress += (target - progress) * (1 - Math.exp(-dt / 90))
      if (Math.abs(target - progress) < 0.001) progress = target
      else frame = requestAnimationFrame(tick)
      draw()
    }
    const sync = () => {
      if (!height) return
      const next = Math.max(0, Math.min(3.45, -section.getBoundingClientRect().top / height))
      if (!Number.isFinite(next) || next === target) return
      target = next
      if (!frame) {
        lastTime = 0
        frame = requestAnimationFrame(tick)
      }
    }
    const resize = () => {
      measure(false)
      sync()
      progress = target
      draw()
    }
    const land = () => {
      sync()
      progress = target
      draw()
    }
    window.addEventListener('bjm:menu-landed', land)
    let fontsCancelled = false
    resize()
    document.fonts.ready.then(() => {
      if (fontsCancelled) return
      resize()
      scheduleIdleSample()
    })
    // Mobile browser controls can resize the viewport without changing the 100svh stage.
    const onResize = () => {
      if (stage.clientWidth === stageWidth && stage.clientHeight === height && window.devicePixelRatio === stageDpr) return
      resize()
      scheduleIdleSample()
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', sync, { passive: true })
    return () => {
      fontsCancelled = true
      idleSampleCancel?.()
      idleSampleCancel = null
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', sync)
      window.removeEventListener('bjm:menu-landed', land)
      cancelAnimationFrame(frame)
      trailTimers.forEach(clearTimeout)
      sloganStage.style.removeProperty('--shutter-pass')
      stage.removeAttribute('style')
      delete section.dataset.shutterClear
      delete section.dataset.shutter
      delete section.dataset.trail
      trailActiveRef.current = false
    }
  }, [motion])

  // Cursor-driven workshop photo trail on the full-screen slogan view
  useEffect(() => {
    if (!motion) return
    let lastX = null
    let lastY = null
    let photoIndex = 0
    let zCounter = 1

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
          },
        )
        anim.onfinish = () => card.remove()
      } else {
        setTimeout(() => card.remove(), 1100)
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

    const hasFineHover =
      typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches

    if (hasFineHover) {
      window.addEventListener('pointermove', onPointerMove, { passive: true })
      document.addEventListener('pointerleave', onPointerLeave)
    }
    window.addEventListener('pointerdown', onPointerDown, { passive: true })

    return () => {
      if (hasFineHover) {
        window.removeEventListener('pointermove', onPointerMove)
        document.removeEventListener('pointerleave', onPointerLeave)
      }
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [motion])

  return (
    <section id="beranda" className={motion ? 'tour tour-animated' : 'tour tour-static'} ref={rootRef}>
      <div className="tour-stage" ref={stageRef}>
        <Workbench workshop={workshop} status={liveStatus} motion={motion} />
        {motion && (
          <>
            <div className="monitor-safe" ref={safeRef}>
              <div className="slogan-trail" ref={trailRef} aria-hidden="true" />

              {/* Canvas 2D dot-matrix + diagonal solid text reveal */}
              <div className="slogan-stage">
                <canvas ref={sloganCanvasRef} className="slogan-dot-canvas" aria-hidden="true" />
                <h2 className="monitor-slogan" ref={sloganHeadingRef}>
                  {SLOGAN_LINES.map((line) => (
                    <span key={line} data-slogan-line="true" className="slogan-line">
                      <span aria-hidden="true" className="slogan-baseline" />
                      {line}
                    </span>
                  ))}
                </h2>
              </div>
            </div>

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
          </>
        )}
      </div>
      {!motion && <h2 className="static-slogan">{SLOGAN_LINES.join(' ')}</h2>}
    </section>
  )
}
