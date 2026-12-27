import { useEffect, useMemo, useRef, useState } from 'react'
import {
  WALL_COLUMNS_COMPACT,
  WALL_COLUMNS_DESKTOP,
  clamp,
  computePhotoWallColumnY,
  computePhotoWallFrame,
} from '../utils/paaspopTransition'
import { createDiagonalShearClipper } from '../utils/garageTransitions'
import './workshop-gallery-wall.css'

const GALLERY_ITEMS = [
  { id: 'g-01', src: '/tur/trail/01.webp', label: 'Servis Berkala', tone: 'coral', alt: 'Pengerjaan servis berkala motor harian di bengkel' },
  { id: 'g-02', src: '/tur/trail/02.webp', label: 'Cek Injeksi', tone: 'amber', alt: 'Pemeriksaan sistem injeksi dan throttle body motor' },
  { id: 'g-03', src: '/tur/trail/03.webp', label: 'CVT & Roller', tone: 'berry', alt: 'Servis dan pembersihan area CVT motor matic' },
  { id: 'g-04', src: '/tur/trail/04.webp', label: 'Setel Klep', tone: 'coral', alt: 'Penyetelan celah klep dan detail blok mesin' },
  { id: 'g-05', src: '/tur/trail/05.webp', label: 'Ganti Oli', tone: 'amber', alt: 'Penggantian oli mesin dan gardan sesuai spesifikasi' },
  { id: 'g-06', src: '/tur/trail/06.webp', label: 'Rem Cakram', tone: 'berry', alt: 'Pemeriksaan kampas rem cakram dan minyak rem' },
  { id: 'g-07', src: '/tur/trail/07.webp', label: 'Kelistrikan', tone: 'coral', alt: 'Pengecekan kabel bodi, aki, dan pengisian' },
  { id: 'g-08', src: '/tur/trail/08.webp', label: 'Tune-Up Harian', tone: 'amber', alt: 'Tune-up ringan agar tarikan motor tetap halus' },
  { id: 'g-09', src: '/tur/trail/09.webp', label: 'Kaki-Kaki', tone: 'berry', alt: 'Pengecekan suspensi depan, shock, dan roda' },
  { id: 'g-10', src: '/tur/trail/10.webp', label: 'Filter Udara', tone: 'coral', alt: 'Pembersihan dan penggantian filter udara' },
  { id: 'g-11', src: '/tur/trail/11.webp', label: 'Busi & Koil', tone: 'amber', alt: 'Pengecekan pengapian busi dan koil motor' },
  { id: 'g-12', src: '/tur/trail/12.webp', label: 'Rantai & Gir', tone: 'berry', alt: 'Penyetelan dan pelumasan rantai serta gir' },
  { id: 'g-13', src: '/tur/trail/13.webp', label: 'Komstir Halus', tone: 'coral', alt: 'Penyetelan komstir agar stang stabil dan ringan' },
  { id: 'g-14', src: '/tur/trail/14.webp', label: 'Radiator & Coolant', tone: 'amber', alt: 'Pemeriksaan sistem pendingin dan air radiator' },
  { id: 'g-15', src: '/tur/trail/15.webp', label: 'Aki & Pengisian', tone: 'berry', alt: 'Pengukuran tegangan aki dan sistem starter' },
  { id: 'g-16', src: '/tur/trail/16.webp', label: 'Inspeksi Akhir', tone: 'coral', alt: 'Pengecekan akhir mekanik sebelum motor diserahkan' },
]

const motionQuery = '(min-width: 768px) and (prefers-reduced-motion: no-preference)'
const desktopQuery = '(min-width: 992px)'

function handleCardPointerMove(event) {
  if (event.pointerType !== 'mouse') return
  const card = event.currentTarget
  const rect = card.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const nx = clamp((event.clientX - rect.left) / rect.width) * 2 - 1
  const ny = clamp((event.clientY - rect.top) / rect.height) * 2 - 1
  card.style.setProperty('--tilt-x', `${(-ny * 3.2).toFixed(2)}deg`)
  card.style.setProperty('--tilt-y', `${(nx * 3.2).toFixed(2)}deg`)
  card.style.setProperty('--img-tx', `${(-nx * 2.2).toFixed(2)}%`)
  card.style.setProperty('--img-ty', `${(-ny * 2.2).toFixed(2)}%`)
}

function handleCardPointerLeave(event) {
  const card = event.currentTarget
  card.style.removeProperty('--tilt-x')
  card.style.removeProperty('--tilt-y')
  card.style.removeProperty('--img-tx')
  card.style.removeProperty('--img-ty')
}

export default function WorkshopGalleryWall({ workshop }) {
  const sectionRef = useRef(null)
  const curtainRef = useRef(null)
  const shearEdgeRef = useRef(null)
  const laneRefs = useRef([])

  const [motion, setMotion] = useState(() => matchMedia(motionQuery).matches)
  const [isDesktop, setIsDesktop] = useState(() => matchMedia(desktopQuery).matches)

  useEffect(() => {
    const mqMotion = matchMedia(motionQuery)
    const mqDesktop = matchMedia(desktopQuery)
    const sync = () => {
      setMotion(mqMotion.matches)
      setIsDesktop(mqDesktop.matches)
    }
    mqMotion.addEventListener('change', sync)
    mqDesktop.addEventListener('change', sync)
    return () => {
      mqMotion.removeEventListener('change', sync)
      mqDesktop.removeEventListener('change', sync)
    }
  }, [])

  const columns = useMemo(() => {
    const specs = isDesktop ? WALL_COLUMNS_DESKTOP : WALL_COLUMNS_COMPACT
    const perCol = isDesktop ? 4 : (motion ? 5 : 3)
    return specs.map((spec, colIdx) => ({
      ...spec,
      items: GALLERY_ITEMS.slice(colIdx * perCol, colIdx * perCol + perCol),
    }))
  }, [isDesktop, motion])

  useEffect(() => {
    if (!motion) return
    const section = sectionRef.current
    const curtain = curtainRef.current
    if (!section || !curtain) return

    let width = window.innerWidth
    let height = window.innerHeight
    let scrollRange = 1
    let laneHeights = columns.map(() => height * 1.8)
    let cardHeight = 360
    let exitClipper = createDiagonalShearClipper({
      width,
      height,
      angleDeg: 14,
    })

    let targetP = 0
    let smoothP = 0
    let targetSway = 0
    let smoothSway = 0
    let initialized = false
    let rafId = 0
    let lastFrame = null
    let lastClip = ''

    const measure = () => {
      const stage = section.firstElementChild
      width = stage?.clientWidth || window.innerWidth
      height = stage?.clientHeight || window.innerHeight
      scrollRange = Math.max(1, section.offsetHeight - height)
      laneHeights = columns.map((_, idx) => {
        const lane = laneRefs.current[idx]
        return lane?.offsetHeight || height * 1.8
      })
      const firstCard = laneRefs.current[0]?.firstElementChild
      cardHeight = firstCard?.offsetHeight || 360
      exitClipper = createDiagonalShearClipper({
        width,
        height,
        angleDeg: 14,
      })
    }

    const applyFrame = (p, swayNorm) => {
      const f = computePhotoWallFrame(p)
      section.style.setProperty('--wall-warm', f.warmShift.toFixed(4))
      section.style.setProperty('--wall-title-opacity', f.headlineOpacity.toFixed(4))
      section.style.setProperty('--wall-title-scale', f.headlineScale.toFixed(4))
      section.style.setProperty('--wall-exit', f.exitShutter.toFixed(4))

      const maxSwayPx = isDesktop ? 32 : 0
      columns.forEach((col, idx) => {
        const lane = laneRefs.current[idx]
        if (!lane) return
        // Mirror paaspop.nl subtle opposite pointer sway per column index
        const colSway = swayNorm * maxSwayPx * f.swayEnvelope * (col.direction > 0 ? 1 : -1)
        const y = computePhotoWallColumnY({
          progress: f.wallProgress,
          viewportH: height,
          laneH: laneHeights[idx] || height * 1.8,
          cardH: cardHeight,
          pace: col.pace,
          direction: col.direction,
          swayPx: colSway,
        })
        lane.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
      })

      const clip = f.exitShutter > 0.001 ? exitClipper.getClipPath(f.exitShutter) : 'none'
      if (clip !== lastClip) {
        lastClip = clip
        curtain.style.clipPath = clip
        curtain.style.webkitClipPath = clip
      }
      const edgeEl = shearEdgeRef.current
      if (edgeEl) {
        const edge = exitClipper.getEdgeState(f.exitShutter)
        if (edge.active) {
          edgeEl.style.width = `${edge.lengthPx.toFixed(1)}px`
          edgeEl.style.opacity = edge.opacity.toFixed(3)
          edgeEl.style.transform = `translate3d(${(edge.centerX - edge.lengthPx * 0.5).toFixed(1)}px, ${(edge.centerY - 1).toFixed(1)}px, 0) rotate(${edge.angleDeg.toFixed(3)}deg)`
        } else if (edgeEl.style.opacity !== '0') {
          edgeEl.style.opacity = '0'
        }
      }
      curtain.style.pointerEvents = f.exitShutter > 0.85 ? 'none' : ''
      section.dataset.exitActive = f.exitShutter > 0.002 ? 'yes' : 'no'
    }

    const tick = (now) => {
      const dt = lastFrame == null ? 16.67 : Math.min(50, now - lastFrame)
      lastFrame = now
      rafId = 0

      const damp = 1 - Math.exp(-dt / 72)
      let keepRunning = false

      const diffP = targetP - smoothP
      if (Math.abs(diffP) < 0.0003) {
        smoothP = targetP
      } else {
        smoothP += diffP * damp
        keepRunning = true
      }

      const diffSway = targetSway - smoothSway
      if (Math.abs(diffSway) < 0.001) {
        smoothSway = targetSway
      } else {
        smoothSway += diffSway * (1 - Math.exp(-dt / 140))
        keepRunning = true
      }

      applyFrame(smoothP, smoothSway)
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
      const rect = section.getBoundingClientRect()
      const nextP = clamp(-rect.top / scrollRange)
      if (initialized && nextP === targetP) return
      targetP = nextP
      if (!initialized) {
        initialized = true
        smoothP = targetP
      }
      kick()
    }

    const onPointerMove = (event) => {
      if (event.pointerType !== 'mouse' || !isDesktop) return
      const ny = clamp(event.clientY / Math.max(1, window.innerHeight)) * 2 - 1
      targetSway = ny
      kick()
    }

    const onResize = () => {
      measure()
      syncScroll()
      kick()
    }

    measure()
    syncScroll()
    window.addEventListener('scroll', syncScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const ro = new ResizeObserver(() => {
      measure()
      applyFrame(smoothP, smoothSway)
    })
    if (laneRefs.current[0]) ro.observe(laneRefs.current[0])

    return () => {
      cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointerMove)
      curtain.style.removeProperty('clip-path')
      curtain.style.removeProperty('-webkit-clip-path')
    }
  }, [motion, isDesktop, columns])

  return (
    <section
      id="galeri-bengkel"
      ref={sectionRef}
      className={`gallery-wall-section${motion ? ' gallery-wall-animated' : ' gallery-wall-static'}`}
      aria-label={`Galeri ruang kerja ${workshop.brandName}`}
    >
      <div className="gallery-wall-stage">
        <div className="gallery-wall-curtain" ref={curtainRef}>
          {/* Solid olive backdrop smoothly shifting to sage sand */}
          <div className="gallery-wall-backdrop" aria-hidden="true" />

          {/* Paaspop-inspired opposing UP & DOWN multi-column workshop photo wall */}
          <div className="gallery-wall-grid" aria-hidden="true">
            {columns.map((col, colIdx) => (
              <div className="gallery-wall-col" key={col.id}>
                <div
                  className="gallery-wall-lane"
                  ref={(el) => {
                    laneRefs.current[colIdx] = el
                  }}
                >
                  {col.items.map((item) => (
                    <figure
                      key={item.id}
                      className="gallery-card"
                      onPointerMove={motion ? handleCardPointerMove : undefined}
                      onPointerLeave={motion ? handleCardPointerLeave : undefined}
                    >
                      <img
                        src={item.src}
                        alt={item.alt}
                        loading="lazy"
                        decoding="async"
                        draggable="false"
                      />
                    </figure>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="gallery-wall-exit-shade" aria-hidden="true" />
        </div>
        {motion && <div className="gallery-shear-edge" ref={shearEdgeRef} aria-hidden="true" />}
      </div>
    </section>
  )
}
