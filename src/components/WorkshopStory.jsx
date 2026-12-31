import { useEffect, useMemo, useRef, useState } from 'react'
import {
  clamp,
  revealedWords,
} from '../utils/storyTimeline'
import LanyardBadge from './ui/LanyardBadge'
import BrandMark from './BrandMark'
import './workshop-story.css'

const ROW_PAIRS = [
  {
    id: 'left-row',
    side: 'left',
  },
  {
    id: 'right-row',
    side: 'right',
    photo: {
      src: '/tur/bjm-trail/10.webp',
      alt: 'Mas Febri memeriksa setang dan sistem pengereman motor secara teliti',
    },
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
  const rowRefs = useRef([])
  const [motion, setMotion] = useState(() =>
    typeof window !== 'undefined' ? matchMedia(motionQuery).matches : true
  )

  const [partOne, partTwo] = useMemo(() => splitAboutIntoTwo(workshop.about), [workshop.about])
  const rowWords = useMemo(
    () => [partOne.split(' ').filter(Boolean), partTwo.split(' ').filter(Boolean)],
    [partOne, partTwo]
  )

  const cityLabel = (workshop?.area || 'Purwokerto').split(',').at(-1)?.trim() || 'Purwokerto'
  const districtLabel = (workshop?.area || 'Arcawinangun').split(',')[0]?.trim() || 'Arcawinangun'
  const shortAddress = (workshop?.address || workshop?.area || 'Purwokerto')
    .split(',')
    .slice(0, 3)
    .join(', ')

  const badgeFront = useMemo(
    () => (
      <div className="bjm-badge-front">
        <div className="bjm-badge-head">
          <span>BJM · 01</span>
          <span>{cityLabel.toUpperCase()}</span>
        </div>
        <div className="bjm-badge-photo">
          <img
            src="/tur/story/bjm-1774.webp"
            alt={`Spanduk ${workshop.brandName || 'Bengkel Motor'} di ${workshop.area || 'Purwokerto'}`}
            loading="lazy"
            draggable={false}
          />
        </div>
        <div className="bjm-badge-foot">
          <span className="bjm-badge-caption">Servis &amp; Diagnosa</span>
        </div>
      </div>
    ),
    [cityLabel, workshop.brandName, workshop.area]
  )

  const primaryHours = workshop?.hoursSummary?.[0]

  const badgeBack = useMemo(
    () => (
      <div className="bjm-badge-back">
        <div className="bjm-badge-back-top">
          <div className="bjm-badge-mono">
            <BrandMark variant="pro" className="bjm-badge-mark" />
            <span>BJM</span>
          </div>
          <p className="bjm-badge-brand">{workshop.shortName}</p>
          <p className="bjm-badge-role">Sejak {workshop.establishedYear || 2020} · Matic &amp; Manual</p>
        </div>

        <dl className="bjm-badge-meta">
          <div>
            <dt>Pemilik &amp; Mekanik</dt>
            <dd>
              {workshop.ownerName || 'Pemilik Bengkel'}
              {workshop.experienceSummary ? ` · ${workshop.experienceSummary}` : ''}
            </dd>
          </div>
          <div>
            <dt>Jam Buka</dt>
            <dd>
              {primaryHours
                ? `${primaryHours.time} · ${primaryHours.days}`
                : 'Konfirmasi via WA'}
            </dd>
          </div>
          <div>
            <dt>Lokasi</dt>
            <dd>{shortAddress}</dd>
          </div>
        </dl>

        <div className="bjm-badge-note">
          Servis kecil, tambal ban &amp; turun mesin
        </div>
      </div>
    ),
    [
      workshop.shortName,
      workshop.ownerName,
      workshop.establishedYear,
      workshop.experienceSummary,
      primaryHours,
      shortAddress,
    ]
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

    let height = window.innerHeight
    let targetRowP = [0, 0]
    let smoothRowP = [0, 0]
    let initialized = false
    let storyInView = true
    let rafId = 0
    let lastFrame = null

    const copies = rowRefs.current.map(row => row?.querySelector('.story-copy'))
    const lastRevealed = ['', '']

    const applyVisuals = () => {
      rowRefs.current.forEach((rowEl, idx) => {
        if (!rowEl) return
        const p = smoothRowP[idx]
        const count = rowWords[idx]?.length || 1
        const rev = String(revealedWords(p, count))
        if (lastRevealed[idx] !== rev) {
          lastRevealed[idx] = rev
          copies[idx]?.style.setProperty('--revealed', rev)
        }
      })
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

      const nextRowP = rowRefs.current.map((rowEl, idx) => {
        if (!rowEl) return 0
        const r = rowEl.getBoundingClientRect()
        const denom = idx === 1 ? Math.max(1, height * 0.58) : Math.max(1, height * 0.62 + r.height * 0.35)
        return clamp((height * 0.9 - r.top) / denom)
      })

      if (
        initialized &&
        nextRowP[0] === targetRowP[0] &&
        nextRowP[1] === targetRowP[1] &&
        smoothRowP[0] === targetRowP[0] &&
        smoothRowP[1] === targetRowP[1]
      ) {
        return
      }

      targetRowP = nextRowP

      if (!initialized) {
        initialized = true
        smoothRowP = [...targetRowP]
      }

      kick()
    }

    const resize = () => {
      height = window.innerHeight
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
      rowRefs.current.forEach((rowEl) => {
        rowEl?.querySelector('.story-copy')?.style.removeProperty('--revealed')
      })
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', resize)
    }
  }, [motion, rowWords])

  return (
    <section
      id="tentang-bengkel"
      ref={sectionRef}
      className={`story-section${motion ? ' story-animated' : ''}`}
      aria-labelledby="tentang-title"
    >
      <div className="story-stage">
        <header className="story-heading">
          <h2 id="tentang-title">Tentang Bengkel</h2>
          <p>{workshop.shortName} · Sejak {workshop.establishedYear || 2020}</p>
        </header>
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
                  name={workshop.shortName}
                  strapText={workshop.shortName.toLowerCase()}
                  strapLabel={`${districtLabel.toUpperCase()} · BJM`}
                  strapColor="#0f2323"
                  inkColor="#faf5ea"
                  cardColor="#eae4d5"
                  flipButton={false}
                  cardWidth={256}
                  height="100%"
                  scrollDrop
                />
              </div>
            ) : (
              <div className={`story-photos story-photos--${row.side}`}>
                <figure>
                  <img src={row.photo.src} alt={row.photo.alt} loading="lazy" />
                </figure>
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
    </section>
  )
}
