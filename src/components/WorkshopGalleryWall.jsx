import { useEffect, useRef } from 'react'
import { FallingParts, MotorcycleWheel } from './WorkshopParts'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import './workshop-gallery-wall.css'

const chapters = [
  ['anatomi', 'Anatomi motor', '/tur/story/bjm-1784.webp'],
  ['cek-oli', 'Jadwal ganti oli', '/tur/story/bjm-1777.webp'],
  ['estimasi', 'Estimasi servis', '/tur/story/bjm-1782.webp'],
  ['info-bengkel', 'Jam & lokasi', '/tur/story/bjm-1774.webp'],
]

const ramp = (value, from, to) => {
  const u = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return u * u * (3 - 2 * u)
}

// A transparent canvas masks graph paper into the photograph only while the
// pointer moves. Coordinates are relative to the image, including on resize.
function PaperPhoto({ src }) {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let frame, ink, paper
    let dots = []
    function draw(now) {
      frame = 0
      const { width, height } = el
      ink.clearRect(0, 0, width, height)
      dots = dots.filter(d => now - d.time < 1050)
      if (!dots.length || reduce.matches) return
      ink.beginPath()
      for (const { x, y, time } of dots) {
        const age = now - time
        const radius = Math.min(64, width / 5) * (.42 + .58 * ramp(age, 0, 165)) * (1 - ramp(age, 220, 1050))
        for (let i = 0; i <= 48; i++) {
          const angle = i * Math.PI / 24
          const size = radius * (1 + .13 * Math.sin(angle * 4 + now / 220) + .08 * Math.cos(angle * 7 + x / 67))
          const px = x + Math.cos(angle) * size
          const py = y + Math.sin(angle) * size
          if (i === 0) ink.moveTo(px, py)
          else ink.lineTo(px, py)
        }
        ink.closePath()
      }
      ink.fillStyle = paper
      ink.fill()
      frame = requestAnimationFrame(draw)
    }
    function add(event) {
      if (reduce.matches) return
      const rect = el.getBoundingClientRect()
      if (!ink || el.width !== Math.round(rect.width) || el.height !== Math.round(rect.height)) {
        el.width = Math.round(rect.width)
        el.height = Math.round(rect.height)
        ink = el.getContext('2d')
        const tile = document.createElement('canvas')
        tile.width = tile.height = 18
        const grid = tile.getContext('2d')
        grid.fillStyle = '#fff'
        grid.fillRect(0,0,18,18)
        grid.fillStyle = '#dedfd9'
        grid.fillRect(0,0,1,18)
        grid.fillRect(0,0,18,1)
        paper = ink.createPattern(tile, 'repeat')
      }
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const last = dots.at(-1)
      if (last && Math.hypot(last.x - x, last.y - y) < 9) return
      dots.push({ x, y, time: performance.now() })
      if (dots.length > 16) dots.shift()
      if (!frame) frame = requestAnimationFrame(draw)
    }
    el.addEventListener('pointermove', add, { passive: true })
    el.addEventListener('pointerdown', add, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', add)
      el.removeEventListener('pointerdown', add)
    }
  }, [])
  return (
    <span className="index-photo">
      <img src={src} alt="" loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  )
}

export default function WorkshopGalleryWall({ workshop }) {
  const section = useRef(null)
  useEffect(() => {
    const root = section.current
    let dispose, cancelled = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      import('../utils/workshopPhysics').then(({ mountWorkshopPhysics }) => {
        if (!cancelled) dispose = mountWorkshopPhysics(root)
      })
    }, { rootMargin:'100% 0px' })
    observer.observe(root)
    return () => {
      cancelled = true
      observer.disconnect()
      dispose?.()
    }
  }, [])

  return (
    <section ref={section} id="galeri-bengkel" aria-label={'Galeri ' + workshop.shortName}>
      <div className="index-stage">
        <nav className="index-columns" aria-label="Pilih layanan">
          {chapters.map(([id, title, src]) => (
            <a className="index-entry" href={'#' + id} key={id} aria-label={title} onClick={handleMorphAnchorClick}>
              <PaperPhoto src={src} />
            </a>
          ))}
        </nav>
        <FallingParts />
        <MotorcycleWheel />
      </div>
    </section>
  )
}
