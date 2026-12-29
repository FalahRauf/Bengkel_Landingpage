import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ROTOR_VIEWBOX_HALF,
  buildRotorBlueprintData,
  computeLockTargetAngle,
  computeRotorScreenDiameter,
  computeRotorSvgSize,
  parseMatrixAngleDeg,
} from '../utils/rotorGeometry.js'
import './hero-loader.css'

const PROGRESS_RADIUS = 1.07
const PROGRESS_CIRCUMFERENCE = 2 * Math.PI * PROGRESS_RADIUS
const SPIN_PERIOD_SEC = 2.8
const MIN_SHOWCASE_MS = 900
const MIN_POST_MOUNT_MS = 450
const SAFETY_TIMEOUT_MS = 4200
const LOCK_DURATION_MS = 420
const REVEAL_DURATION_MS = 480

function removeBootShell() {
  if (typeof window === 'undefined') return
  if (window.__bjmBootFailsafe) {
    clearTimeout(window.__bjmBootFailsafe)
    delete window.__bjmBootFailsafe
  }
  document.getElementById('bjm-boot-loader')?.remove()
  document.getElementById('bjm-boot-style')?.remove()
  const root = document.documentElement
  root.style.removeProperty('--rotor-r')
  root.style.removeProperty('--rotor-svg-size')
  delete root.dataset.bjmSkipBoot
}

function shouldSkipLoader() {
  if (typeof window === 'undefined') return true
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true
  if (window.location.hash && window.location.hash !== '#beranda') return true
  return false
}

export default function HeroLoader() {
  const [phase, setPhase] = useState(() => (shouldSkipLoader() ? 'done' : 'spinning'))
  const rootRef = useRef(null)
  const rotorGroupRef = useRef(null)
  const progressArcRef = useRef(null)

  const blueprint = useMemo(() => buildRotorBlueprintData(), [])

  useEffect(() => {
    if (phase === 'done') {
      removeBootShell()
      delete document.documentElement.dataset.bjmLoading
      return
    }
    if (phase === 'spinning' || phase === 'locking') {
      document.documentElement.dataset.bjmLoading = 'true'
    } else {
      delete document.documentElement.dataset.bjmLoading
    }
  }, [phase])

  useEffect(() => {
    if (phase === 'done') {
      removeBootShell()
      return
    }

    const root = rootRef.current
    const rotorGroup = rotorGroupRef.current
    if (!root || !rotorGroup) return

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
    window.scrollTo(0, 0)

    const measure = () => {
      const stage = document.querySelector('#beranda .tour-stage')
      const rect = stage
        ? stage.getBoundingClientRect()
        : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
      const width = rect.width || window.innerWidth
      const height = rect.height || window.innerHeight
      const cx = rect.left + width / 2
      const cy = rect.top + height / 2
      const diameter = computeRotorScreenDiameter(width, height)
      const svgSize = computeRotorSvgSize(width, height)
      root.style.setProperty('--rotor-cx', `${cx.toFixed(2)}px`)
      root.style.setProperty('--rotor-cy', `${cy.toFixed(2)}px`)
      root.style.setProperty('--rotor-r', `${(diameter / 2).toFixed(2)}px`)
      root.style.setProperty('--rotor-svg-size', `${svgSize.toFixed(2)}px`)
    }

    measure()
    window.addEventListener('resize', measure)

    const nowInit = performance.now()
    const startTime = typeof window.__bjmBootStart === 'number' ? window.__bjmBootStart : nowInit
    const phaseOffsetSec = (((nowInit - startTime) / 1000) % SPIN_PERIOD_SEC + SPIN_PERIOD_SEC) % SPIN_PERIOD_SEC
    rotorGroup.style.animationDelay = `-${phaseOffsetSec.toFixed(4)}s`

    let cancelled = false
    let locked = false
    let bootRaf = 0
    let showcaseTimer = 0
    let safetyTimer = 0
    let lockFallbackTimer = 0
    let revealTimer = 0
    let lockAnim = null

    let benchReady = Boolean(document.querySelector('.bench-render[data-ready="true"]'))
    let photoReady = false
    let fontsReady = false

    const setProgressVisual = (p) => {
      const clamped = Math.min(1, Math.max(0, p))
      if (progressArcRef.current) {
        progressArcRef.current.style.strokeDashoffset = (
          PROGRESS_CIRCUMFERENCE *
          (1 - clamped)
        ).toFixed(4)
      }
    }

    const syncProgress = () => {
      if (locked) return
      if (benchReady && fontsReady) {
        setProgressVisual(1)
      } else if (fontsReady && photoReady) {
        setProgressVisual(0.84)
      } else if (fontsReady || photoReady) {
        setProgressVisual(0.52)
      } else {
        setProgressVisual(0.22)
      }
    }

    const startReveal = (finalDeg) => {
      if (cancelled) return
      rotorGroup.style.transform = `rotate(${finalDeg.toFixed(3)}deg)`
      delete document.documentElement.dataset.bjmLoading
      setPhase('revealing')
      revealTimer = window.setTimeout(() => {
        if (!cancelled) setPhase('done')
      }, REVEAL_DURATION_MS)
    }

    const beginLock = () => {
      if (cancelled || locked) return
      locked = true
      clearTimeout(showcaseTimer)
      clearTimeout(safetyTimer)
      removeBootShell()

      const currentDeg = parseMatrixAngleDeg(window.getComputedStyle(rotorGroup).transform)
      const targetDeg = computeLockTargetAngle(currentDeg, window.__bjmRotorAngle ?? 0)
      setProgressVisual(1)
      setPhase('locking')
      rotorGroup.style.animationDelay = ''

      if (typeof rotorGroup.animate === 'function') {
        lockAnim = rotorGroup.animate(
          [
            { transform: `rotate(${currentDeg.toFixed(3)}deg)` },
            { transform: `rotate(${targetDeg.toFixed(3)}deg)` },
          ],
          {
            duration: LOCK_DURATION_MS,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards',
          },
        )
        let revealed = false
        const finishLock = () => {
          if (revealed || cancelled) return
          revealed = true
          clearTimeout(lockFallbackTimer)
          startReveal(targetDeg)
        }
        lockAnim.onfinish = finishLock
        lockFallbackTimer = window.setTimeout(finishLock, LOCK_DURATION_MS + 90)
      } else {
        rotorGroup.style.transform = `rotate(${targetDeg.toFixed(3)}deg)`
        lockFallbackTimer = window.setTimeout(() => startReveal(targetDeg), LOCK_DURATION_MS)
      }
    }

    const checkReady = () => {
      syncProgress()
      if (locked || !benchReady || !fontsReady) return
      const now = performance.now()
      const waitBoot = MIN_SHOWCASE_MS - (now - startTime)
      const waitMount = MIN_POST_MOUNT_MS - (now - nowInit)
      const remaining = Math.max(waitBoot, waitMount)
      if (remaining <= 0) {
        beginLock()
      } else if (!showcaseTimer) {
        showcaseTimer = window.setTimeout(beginLock, remaining)
      }
    }

    const onBenchReady = () => {
      benchReady = true
      photoReady = true
      checkReady()
    }
    const onBenchPhoto = () => {
      photoReady = true
      checkReady()
    }

    window.addEventListener('bjm:bench-ready', onBenchReady, { once: true })
    window.addEventListener('bjm:bench-photo', onBenchPhoto, { once: true })

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return
        fontsReady = true
        checkReady()
      })
    } else {
      fontsReady = true
    }

    // Remove the pre-React inline boot shell after our first painted frame on top (z-index: 91).
    bootRaf = requestAnimationFrame(() => {
      if (!cancelled) {
        removeBootShell()
        syncProgress()
      }
    })

    safetyTimer = window.setTimeout(beginLock, SAFETY_TIMEOUT_MS)
    checkReady()

    return () => {
      cancelled = true
      cancelAnimationFrame(bootRaf)
      clearTimeout(showcaseTimer)
      clearTimeout(safetyTimer)
      clearTimeout(lockFallbackTimer)
      clearTimeout(revealTimer)
      lockAnim?.cancel()
      window.removeEventListener('resize', measure)
      window.removeEventListener('bjm:bench-ready', onBenchReady)
      window.removeEventListener('bjm:bench-photo', onBenchPhoto)
      removeBootShell()
      delete document.documentElement.dataset.bjmLoading
    }
    // Run the loader timeline once on initial mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (phase === 'done') return null

  const vb = `${-ROTOR_VIEWBOX_HALF} ${-ROTOR_VIEWBOX_HALF} ${ROTOR_VIEWBOX_HALF * 2} ${ROTOR_VIEWBOX_HALF * 2}`

  return (
    <div
      ref={rootRef}
      className="bjm-loader"
      data-phase={phase}
      role="status"
      aria-live="polite"
      aria-label="Memuat Berkah Jaya Motor"
    >
      <div className="bjm-loader-backdrop" aria-hidden="true">
        <div className="bjm-loader-grid" />
        <div className="bjm-loader-crosshair" />
      </div>

      <div className="bjm-loader-stage" aria-hidden="true">
        <svg className="bjm-loader-svg" viewBox={vb} fill="none">
          <g className="bjm-loader-calibration">
            <circle
              cx="0"
              cy="0"
              r={PROGRESS_RADIUS}
              className="bjm-stroke-calibration-track"
            />
            <circle
              ref={progressArcRef}
              cx="0"
              cy="0"
              r={PROGRESS_RADIUS}
              transform="rotate(-90)"
              className="bjm-stroke-progress"
              strokeDasharray={PROGRESS_CIRCUMFERENCE.toFixed(4)}
              strokeDashoffset={(PROGRESS_CIRCUMFERENCE * 0.78).toFixed(4)}
            />
            {blueprint.ticks.map((tick) => (
              <line
                key={tick.id}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                className={tick.major ? 'bjm-tick-major' : 'bjm-tick-minor'}
              />
            ))}
          </g>

          <g ref={rotorGroupRef} className="bjm-loader-rotor">
            {/* Outer steel braking track */}
            <circle cx="0" cy="0" r="1" className="bjm-stroke-outer" />
            <circle cx="0" cy="0" r="0.857" className="bjm-stroke-lathe" />
            <circle cx="0" cy="0" r="0.704" className="bjm-stroke-outer-inner" />

            {/* 72 drilled cooling vents matching benchScene.js */}
            <g className="bjm-loader-vents">
              {blueprint.ventHoles.map((hole) => (
                <circle
                  key={hole.id}
                  cx={hole.cx}
                  cy={hole.cy}
                  r={hole.r}
                  className="bjm-stroke-vent"
                />
              ))}
            </g>

            {/* Inner anodized orange carrier */}
            <circle cx="0" cy="0" r="0.731" className="bjm-stroke-carrier" />
            <circle cx="0" cy="0" r="0.26" className="bjm-stroke-carrier" />
            {blueprint.cutouts.map((cutout) => (
              <path key={cutout.id} d={cutout.d} className="bjm-stroke-carrier" />
            ))}
            {blueprint.boltHoles.map((bolt) => (
              <circle
                key={bolt.id}
                cx={bolt.cx}
                cy={bolt.cy}
                r={bolt.r}
                className="bjm-stroke-carrier"
              />
            ))}

            {/* 6 floating rotor bobbins */}
            {blueprint.bobbins.map((bob) => (
              <g key={bob.id}>
                <circle cx={bob.cx} cy={bob.cy} r={bob.outerR} className="bjm-stroke-bobbin" />
                <circle cx={bob.cx} cy={bob.cy} r={bob.midR} className="bjm-stroke-bobbin-mid" />
                <circle cx={bob.cx} cy={bob.cy} r={bob.innerR} className="bjm-stroke-bobbin-in" />
              </g>
            ))}

            {/* Subtle hub center cross */}
            <line x1="-0.09" y1="0" x2="0.09" y2="0" className="bjm-stroke-center" />
            <line x1="0" y1="-0.09" x2="0" y2="0.09" className="bjm-stroke-center" />
          </g>
        </svg>
      </div>
    </div>
  )
}
