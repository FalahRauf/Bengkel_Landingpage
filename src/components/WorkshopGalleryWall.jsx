import { useEffect, useRef, useState } from 'react'
import { motion, useDragControls, useMotionValue, useReducedMotion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import './workshop-gallery-wall.css'

const chapters = [
  ['anatomi', 'Anatomi motor'],
  ['cek-oli', 'Jadwal ganti oli'],
  ['estimasi', 'Estimasi servis'],
  ['info-bengkel', 'Jam & lokasi'],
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
      if (reduce.matches || event.buttons) return
      // Local coordinates keep the grid under the pointer on tilted prints.
      const { clientWidth: width, clientHeight: height } = el
      if (!width || !height) return
      if (!ink || el.width !== width || el.height !== height) {
        el.width = width
        el.height = height
        dots = []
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
      const x = event.offsetX
      const y = event.offsetY
      const last = dots.at(-1)
      if (last && Math.hypot(last.x - x, last.y - y) < 9) return
      dots.push({ x, y, time: performance.now() })
      if (dots.length > 16) dots.shift()
      if (!frame) frame = requestAnimationFrame(draw)
    }
    el.addEventListener('pointermove', add, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('pointermove', add)
    }
  }, [])
  return (
    <span className="index-photo">
      <img draggable={false} src={src} alt="" loading="lazy" decoding="async" />
      <canvas ref={canvas} aria-hidden="true" />
    </span>
  )
}

const photos = [
  ['story/bjm-1782', 'Cek kelistrikan'],
  ['bjm-trail/05', 'Sakelar setang'],
  ['story/bjm-1777', 'Peralatan bengkel'],
  ['bjm-trail/01', 'Tampak depan bengkel'],
  ['bjm-trail/11', 'Nota servis'],
  ['story/bjm-1774', 'Di Jalan Senopati'],
  ['bjm-trail/06', 'Pemeriksaan kabel'],
  ['story/bjm-1784', 'Di balik setang'],
]

const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

function Print({ file, caption, board, layer, reset }) {
  const reduced = useReducedMotion()
  const controls = useDragControls()
  const printRef = useRef(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const tilt = useMotionValue(0)

  useEffect(() => {
    printRef.current.style.zIndex = ''
    x.jump(0)
    y.jump(0)
    tilt.jump(0)
  }, [reset, x, y, tilt])

  function raise(event) {
    event.currentTarget.style.zIndex = ++layer.current
  }

  function move(event) {
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    const step = event.shiftKey ? 48 : 12
    const frame = board.current.getBoundingClientRect()
    const print = event.currentTarget.getBoundingClientRect()
    const dx = Math.max(frame.left - print.left, Math.min(frame.right - print.right, direction[0] * step))
    const dy = Math.max(frame.top - print.top, Math.min(frame.bottom - print.bottom, direction[1] * step))
    x.jump(x.get() + dx)
    y.jump(y.get() + dy)
  }

  return (
    <motion.div
      className="album-print"
      role="group"
      aria-label={caption + '. Geser dengan tombol panah.'}
      tabIndex={0}
      ref={printRef}
      drag
      dragListener={false}
      dragControls={controls}
      dragConstraints={board}
      dragElastic={reduced ? 0 : 0.08}
      dragMomentum={!reduced}
      dragTransition={{ power: 0.22, timeConstant: 290, bounceStiffness: 380, bounceDamping: 26 }}
      style={{ x, y, rotate: tilt }}
      whileDrag={reduced ? undefined : { scale: 1.05 }}
      onPointerDown={event => {
        if (event.button !== 0) return
        if (event.pointerType === 'touch' && !event.target.closest('.index-photo')) return
        raise(event)
        controls.start(event)
      }}
      onFocus={raise}
      onKeyDown={move}
      onDrag={(_, { offset }) => {
        if (!reduced) tilt.set(Math.max(-9, Math.min(9, offset.x * .045)))
      }}
    >
      <figure>
        <PaperPhoto src={`/tur/${file}.webp`} />
        <figcaption>{caption}</figcaption>
      </figure>
    </motion.div>
  )
}

export default function WorkshopGalleryWall({ workshop }) {
  const board = useRef(null)
  const layer = useRef(0)
  const [reset, setReset] = useState(0)
  return (
    <section id="galeri-bengkel" aria-labelledby="gallery-title">
      <div className="album">
        <div className="album-heading">
          <h2 id="gallery-title">Di balik pintu bengkel</h2>
          <p>{workshop.shortName}<br />{workshop.area}</p>
        </div>
        <div className="album-tools">
          <span>Geser atau lempar fotonya</span>
          <button type="button" onClick={() => setReset(n => n + 1)}>
            <RotateCcw size={15} aria-hidden="true" /> Rapikan foto
          </button>
        </div>
        <div className="album-prints" ref={board}>
          {photos.map(([file, caption]) => (
            <Print key={file} file={file} caption={caption} board={board} layer={layer} reset={reset} />
          ))}
        </div>
        <nav aria-label="Pilih layanan">
          {chapters.map(([id, title]) => (
            <a key={id} href={'#' + id} onClick={handleMorphAnchorClick}>
              {title} <span aria-hidden="true">↗</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  )
}
