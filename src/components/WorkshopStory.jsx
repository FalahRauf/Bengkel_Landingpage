import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCw } from 'lucide-react'
import { createHydraulicBayDoors } from '../utils/garageTransitions'
import {
  clamp,
  revealedWords,
  stepJiggleSpring,
} from '../utils/storyTimeline'
import LanyardBadge from './ui/LanyardBadge'
import BrandMark from './BrandMark'
import './workshop-story.css'

const ROW_PAIRS = [
  {
    id: 'left-row',
    side: 'left',
    photos: [
      { src: '/tur/story/bjm-1774.webp', alt: 'Papan nama bengkel di Jl. Senopati' },
      { src: '/tur/story/bjm-1782.webp', alt: 'Mekanik memeriksa kelistrikan di balik setang motor' },
    ],
  },
  {
    id: 'right-row',
    side: 'right',
    photos: [
      {
        src: '/tur/story/bjm-story-service.webp',
        alt: 'Mekanik memeriksa CVT, rem, dan shockbreaker motor matic harian di bengkel',
      },
      {
        src: '/tur/story/bjm-story-parts.webp',
        alt: 'Pemeriksaan kondisi suku cadang seperti V-belt, kampas rem, busi, dan oli sebelum pemasangan',
      },
    ],
  },
]

const motionQuery = '(min-width: 768px) and (prefers-reduced-motion: no-preference)'

function splitAboutIntoTwo(aboutText) {
  const sentences = aboutText
    .split(/(?<=\.)\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (sentences.length <= 1) return [aboutText, '']
  const splitAt = Math.max(1, Math.floor(sentences.length / 2))
  return [
    sentences.slice(0, splitAt).join(' '),
    sentences.slice(splitAt).join(' '),
  ]
}

export default function WorkshopStory({ workshop }) {
  const sectionRef = useRef(null)
  const stageRef = useRef(null)
  const baySeamsRef = useRef(null)
  const leftRailRef = useRef(null)
  const rightRailRef = useRef(null)
  const rowRefs = useRef([])
  const frameRefs = useRef([])
  const [motion, setMotion] = useState(() => matchMedia(motionQuery).matches)

  const [partOne, partTwo] = useMemo(() => splitAboutIntoTwo(workshop.about), [workshop.about])
  const rowWords = useMemo(
    () => [partOne.split(' ').filter(Boolean), partTwo.split(' ').filter(Boolean)],
    [partOne, partTwo]
  )

  const badgeFront = useMemo(
    () => (
      <div className="bjm-badge-front">
        <div className="bjm-badge-head">
          <span>BJM · 01</span>
          <span>PURWOKERTO</span>
        </div>
        <div className="bjm-badge-photo">
          <img
            src="/tur/story/bjm-lanyard-real.webp"
            alt="Mas Febri menyetel setang dan kelistrikan motor di Berkah Jaya Motor"
            loading="lazy"
            draggable={false}
          />
        </div>
        <div className="bjm-badge-foot">
          <span className="bjm-badge-caption">Servis &amp; Diagnosa</span>
          <span className="bjm-badge-flip-cue" aria-hidden="true">
            <RotateCw size={11} strokeWidth={2} />
            Balik
          </span>
        </div>
      </div>
    ),
    []
  )

  const badgeBack = useMemo(
    () => (
      <div className="bjm-badge-back">
        <div className="bjm-badge-back-top">
          <div className="bjm-badge-mono">
            <BrandMark className="bjm-badge-mark" />
            <span>BJM</span>
          </div>
          <p className="bjm-badge-brand">{workshop.shortName}</p>
          <p className="bjm-badge-role">Sejak {workshop.establishedYear || 2020} · Matic &amp; Manual</p>
        </div>

        <dl className="bjm-badge-meta">
          <div>
            <dt>Pemilik &amp; Mekanik</dt>
            <dd>{workshop.ownerName || 'Mas Febri Falantin'} · 5 thn (eks Yamaha)</dd>
          </div>
          <div>
            <dt>Jam Buka</dt>
            <dd>08.00 – 17.00 WIB · Setiap Hari</dd>
          </div>
          <div>
            <dt>Lokasi</dt>
            <dd>Jl. Senopati, Arcawinangun, Purwokerto</dd>
          </div>
        </dl>

        <div className="bjm-badge-note">
          Servis kecil, tambal ban &amp; turun mesin
        </div>
      </div>
    ),
    [workshop.shortName, workshop.ownerName, workshop.establishedYear]
  )

  useEffect(() => {
    const mq = matchMedia(motionQuery)
    const onChange = () => setMotion(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!motion) return
    const section = sectionRef.current
    if (!section) return

    const getAnatomy = () => document.getElementById('anatomi')
    const getSheet = () => getAnatomy()?.querySelector('.anatomy-sheet') || null

    let width = window.innerWidth
    let height = window.innerHeight
    let exitDistance = height
    const bayDoors = createHydraulicBayDoors()

    let targetRowP = [0, 0]
    let smoothRowP = [0, 0]
    let targetExit = 0
    let smoothExit = 0
    let jigglePos = 0
    let jiggleVel = 0
    let initialized = false
    let storyInView = true
    let rafId = 0
    let lastFrame = null
    let lastClip = ''
    let prevScrollY = window.scrollY

    const measure = () => {
      width = section.clientWidth || window.innerWidth
      height = window.innerHeight
      exitDistance = height
    }
    measure()

    const lastRowVars = [[], []]
    const lastFrameVars = [[], []]

    const applyVisuals = () => {
      rowRefs.current.forEach((rowEl, idx) => {
        if (!rowEl) return
        const p = smoothRowP[idx]
        const count = rowWords[idx]?.length || 1
        const rev = String(revealedWords(p, count))
        const pho = clamp((p - 0.16) / 0.68).toFixed(4)
        if (lastRowVars[idx][0] !== rev) {
          lastRowVars[idx][0] = rev
          rowEl.style.setProperty('--revealed', rev)
        }
        if (lastRowVars[idx][1] !== pho) {
          lastRowVars[idx][1] = pho
          rowEl.style.setProperty('--photo', pho)
        }
      })

      frameRefs.current.forEach((frameEl, idx) => {
        if (!frameEl) return
        const sign = idx === 0 ? 1 : -1
        const j = (jigglePos * sign).toFixed(4)
        const ja = Math.abs(jigglePos).toFixed(4)
        if (lastFrameVars[idx][0] !== j) {
          lastFrameVars[idx][0] = j
          frameEl.style.setProperty('--jiggle', j)
        }
        if (lastFrameVars[idx][1] !== ja) {
          lastFrameVars[idx][1] = ja
          frameEl.style.setProperty('--jiggle-abs', ja)
        }
      })

      const clip = smoothExit > 0.001 ? bayDoors.getClipPath(smoothExit) : 'none'
      if (clip !== lastClip) {
        lastClip = clip
        section.style.clipPath = clip
        section.style.webkitClipPath = clip
      }

      const bayOpen = smoothExit > 0.08 ? 'yes' : 'no'
      if (section.dataset.bayOpen !== bayOpen) section.dataset.bayOpen = bayOpen

      if (stageRef.current) {
        const nextStageVis = smoothExit >= 0.995 ? 'hidden' : ''
        if (stageRef.current.style.visibility !== nextStageVis) {
          stageRef.current.style.visibility = nextStageVis
        }
      }

      const seamsEl = baySeamsRef.current
      if (seamsEl) {
        const door = bayDoors.getDoorState(smoothExit)
        if (door.active) {
          seamsEl.style.opacity = door.seamOpacity.toFixed(3)
          const leftX = (door.leftPct / 100) * width - 2
          const rightX = (door.rightPct / 100) * width
          if (leftRailRef.current) {
            leftRailRef.current.style.transform = `translate3d(${Math.max(0, leftX).toFixed(1)}px, 0, 0)`
          }
          if (rightRailRef.current) {
            rightRailRef.current.style.transform = `translate3d(${Math.min(width - 2, rightX).toFixed(1)}px, 0, 0)`
          }
        } else if (seamsEl.style.opacity !== '0') {
          seamsEl.style.opacity = '0'
        }
      }

      section.style.pointerEvents = smoothExit > 0.85 ? 'none' : ''

      const sheet = getSheet()
      if (sheet) {
        sheet.inert = smoothExit < 0.85
      }
    }

    const tick = (now) => {
      const dt = lastFrame == null ? 16.67 : Math.min(50, now - lastFrame)
      lastFrame = now
      rafId = 0

      const damp = 1 - Math.exp(-dt / 72)
      let keepRunning = false

      const step = (cur, target) => {
        const diff = target - cur
        if (Math.abs(diff) < 0.00035) return target
        keepRunning = true
        return cur + diff * damp
      }

      smoothRowP[0] = step(smoothRowP[0], targetRowP[0])
      smoothRowP[1] = step(smoothRowP[1], targetRowP[1])
      smoothExit = step(smoothExit, targetExit)

      if (jigglePos !== 0 || jiggleVel !== 0) {
        const nextJiggle = stepJiggleSpring(jigglePos, jiggleVel, dt / 1000, 185, 16)
        jigglePos = Math.max(-0.6, Math.min(0.6, nextJiggle.pos))
        jiggleVel = nextJiggle.vel
        if (!nextJiggle.settled) keepRunning = true
      }

      applyVisuals()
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
      if (!storyInView && initialized) return
      const y = window.scrollY
      const deltaY = y - prevScrollY
      prevScrollY = y

      const sRect = section.getBoundingClientRect()

      // Subtle scroll-velocity jelly spring on photo frames
      if (initialized && Math.abs(deltaY) > 0.5 && sRect.top < height && sRect.bottom > 0) {
        const impulse = Math.max(-1, Math.min(1, deltaY / 95))
        jiggleVel = Math.max(-6, Math.min(6, jiggleVel + impulse * 2.2))
      }

      const nextRowP = rowRefs.current.map((rowEl) => {
        if (!rowEl) return 0
        const r = rowEl.getBoundingClientRect()
        return clamp((height * 0.88 - r.top) / Math.max(1, height * 0.62 + r.height * 0.35))
      })

      const anatomyEl = getAnatomy()
      const remaining = anatomyEl?.isConnected
        ? anatomyEl.getBoundingClientRect().top
        : sRect.bottom - height
      const nextExit = remaining <= 2 ? 1 : clamp(1 - remaining / Math.max(1, exitDistance))

      if (
        initialized &&
        nextRowP[0] === targetRowP[0] &&
        nextRowP[1] === targetRowP[1] &&
        nextExit === targetExit &&
        jigglePos === 0 &&
        jiggleVel === 0
      ) {
        return
      }

      targetRowP = nextRowP
      targetExit = nextExit

      if (!initialized) {
        initialized = true
        smoothRowP = [...targetRowP]
        smoothExit = targetExit
      }

      kick()
    }

    const resize = () => {
      measure()
      syncScroll()
      kick()
    }

    const visObserver = new IntersectionObserver(
      ([entry]) => {
        storyInView = entry.isIntersecting
        if (!storyInView && rafId) {
          cancelAnimationFrame(rafId)
          rafId = 0
        } else if (storyInView && initialized) {
          syncScroll()
        }
      },
      { rootMargin: '200px 0px 200px 0px' }
    )
    visObserver.observe(section)

    syncScroll()
    window.addEventListener('scroll', syncScroll, { passive: true })
    window.addEventListener('resize', resize)

    return () => {
      visObserver.disconnect()
      cancelAnimationFrame(rafId)
      section.style.removeProperty('clip-path')
      section.style.removeProperty('-webkit-clip-path')
      section.style.removeProperty('pointer-events')
      stageRef.current?.style.removeProperty('visibility')
      delete section.dataset.bayOpen
      rowRefs.current.forEach((rowEl) => {
        rowEl?.style.removeProperty('--revealed')
        rowEl?.style.removeProperty('--photo')
      })
      frameRefs.current.forEach((frameEl) => {
        frameEl?.style.removeProperty('--jiggle')
        frameEl?.style.removeProperty('--jiggle-abs')
      })
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', resize)
      const sheet = getSheet()
      if (sheet) {
        sheet.inert = false
      }
    }
  }, [motion, rowWords])

  return (
    <section
      id="tentang-bengkel"
      ref={sectionRef}
      className={`story-section${motion ? ' story-animated' : ''}`}
      aria-label={`Tentang ${workshop.brandName}`}
    >
      <div className="story-stage" ref={stageRef}>
        {ROW_PAIRS.map((row, rowIdx) => (
          <div
            key={row.id}
            ref={(el) => {
              rowRefs.current[rowIdx] = el
            }}
            className={`story-row story-row--${row.side}`}
          >
            {rowIdx === 0 ? (
              <div className="story-lanyard-slot">
                <LanyardBadge
                  front={badgeFront}
                  back={badgeBack}
                  strapText={workshop.shortName.toLowerCase()}
                  strapLabel="ARCAWINANGUN · BJM"
                  strapColor="#111110"
                  inkColor="#dedfd9"
                  cardColor="#f4f4f0"
                  flipButton={false}
                  cardWidth={256}
                  height="100%"
                  scrollDrop
                />
              </div>
            ) : (
              <div
                ref={(el) => {
                  frameRefs.current[rowIdx] = el
                }}
                className={`story-photos story-photos--${row.side}`}
              >
                {row.photos.map((photo, index) => (
                  <figure key={photo.src} style={{ '--index': index }}>
                    <img src={photo.src} alt={photo.alt} loading="lazy" />
                  </figure>
                ))}
              </div>
            )}

            <p className="story-copy">
              {rowWords[rowIdx].map((word, index) => (
                <span key={index} style={{ '--word': index }}>
                  {index ? ' ' : ''}
                  {word}
                </span>
              ))}
            </p>
          </div>
        ))}
      </div>
      {motion && (
        <div className="story-bay-seams" ref={baySeamsRef} aria-hidden="true">
          <span className="story-bay-rail story-bay-rail--left" ref={leftRailRef} />
          <span className="story-bay-rail story-bay-rail--right" ref={rightRailRef} />
        </div>
      )}
    </section>
  )
}
