import { useEffect, useRef } from 'react'

const FONT = '700 100px "Chakra Petch"'

// Rasterize once at one pixel per dot, independently of display density.
function sampleLetters(name, width, height, mobile) {
  const mask = document.createElement('canvas')
  mask.width = Math.min(480, Math.round(width / (mobile ? 2.6 : 3)))
  const pitch = width / mask.width
  mask.height = Math.round(height / pitch)
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  if (!ctx) return []
  const lines = mobile ? name.split(/\s+/) : [name]
  const row = mask.height / lines.length
  ctx.font = FONT
  const metrics = lines.map(line => ctx.measureText(line))
  const scale = (mask.width - 4) / Math.max(...metrics.map(m => m.width))
  lines.forEach((line, i) => {
    const m = metrics[i]
    const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
    ctx.setTransform(scale, 0, 0, row * .84 / h, (mask.width - m.width * scale) / 2, row * (i + .5))
    ctx.fillText(line, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  })
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data
  const dots = []
  for (let i = 0; i < pixels.length / 4; i++) {
    if (pixels[i * 4 + 3] < 110) continue
    const x = (i % mask.width + .5) * pitch
    const y = (Math.floor(i / mask.width) + .5) * pitch
    dots.push({ x, y, dx: 0, dy: 0, seed: Math.random() })
  }
  return { dots, pitch }
}

export default function ParticleName({ name }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const container = canvas.parentElement
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = matchMedia('(max-width: 640px)')
    let visible = false
    let loaded = false
    let disposed = false
    let entered = false
    let dots = []
    let pitch, width, height, frame, start, previous, tap
    let pointer = null

    function animate(now) {
      frame = 0
      start ??= now
      const intro = reduce.matches || entered ? 1 : Math.min(1, (now - start) / 950)
      entered = intro === 1
      const ease = 1 - Math.exp(-Math.min(64, now - previous || 16) / 80)
      previous = now
      if (pointer && now > pointer.until) pointer = null
      const radius = Math.min(86, width * .18)
      let moving = !entered
      // Fractional display scales can leave the last row or column outside CSS bounds.
      ctx.resetTransform()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      ctx.fillStyle = '#faf5ea'
      ctx.beginPath()
      const accents = []
      for (const dot of dots) {
        const { x, y, seed } = dot
        let dx = 0, dy = 0
        if (pointer) {
          const ax = x - pointer.x
          const ay = y - pointer.y
          const distance = Math.sqrt(ax * ax + ay * ay)
          if (distance < radius) {
            const force = (radius - distance) * (.35 + seed * .55) / Math.max(distance, 1)
            dx = ax * force
            dy = ay * force
          }
        }
        dot.dx += (dx - dot.dx) * ease
        dot.dy += (dy - dot.dy) * ease
        if (Math.abs(dx - dot.dx) + Math.abs(dy - dot.dy) > .1) moving = true
        const spread = entered ? 0 : Math.pow(1 - Math.min(1, intro * 1.4 / (1 + .4 * x / width)), 3)
        const px = x + dot.dx + spread * (seed - .5) * 180
        const py = y + dot.dy + spread * Math.sin(seed * 80) * 80
        if (Math.abs(dot.dx) + Math.abs(dot.dy) > 3) accents.push([px, py])
        else {
          ctx.moveTo(px + pitch * .41, py)
          ctx.arc(px, py, pitch * .41, 0, Math.PI * 2)
        }
      }
      ctx.fill()
      ctx.fillStyle = '#f06d2e'
      ctx.beginPath()
      for (const [x, y] of accents) {
        ctx.moveTo(x + pitch * .46, y)
        ctx.arc(x, y, pitch * .46, 0, Math.PI * 2)
      }
      ctx.fill()
      container.dataset.ready = 'true'
      if (moving || (pointer && Number.isFinite(pointer.until))) requestFrame()
    }

    function requestFrame() {
      if (visible && dots.length && !frame) frame = requestAnimationFrame(animate)
    }

    function layout() {
      if (!visible || !loaded || disposed) return
      width = canvas.clientWidth
      height = canvas.clientHeight
      if (!width || !height) return
      const sample = sampleLetters(name.toUpperCase(), width, height, mobile.matches)
      if (!sample.dots?.length) return
      dots = sample.dots
      pitch = sample.pitch
      const ratio = Math.min(devicePixelRatio, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      pointer = null
      requestFrame()
    }

    function point(e, until) {
      if (reduce.matches) return
      const rect = canvas.getBoundingClientRect()
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top, until }
      requestFrame()
    }
    function hover(e) {
      if (e.pointerType === 'mouse') point(e, Infinity)
    }
    function down(e) {
      if (e.isPrimary && e.pointerType !== 'mouse') tap = [e.clientX, e.clientY]
    }
    function up(e) {
      if (tap && e.isPrimary && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 10) {
        point(e, performance.now() + 220)
      }
      tap = null
    }
    function leave(e) {
      if (e.pointerType === 'mouse') pointer = null
      tap = null
      requestFrame()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) layout()
      else {
        cancelAnimationFrame(frame)
        frame = 0
        start = undefined
      }
    })
    observer.observe(canvas)
    const resize = new ResizeObserver(layout)
    resize.observe(canvas)
    reduce.addEventListener('change', layout)
    const events = { pointermove: hover, pointerleave: leave, pointerdown: down, pointerup: up, pointercancel: leave }
    for (const [type, listener] of Object.entries(events)) canvas.addEventListener(type, listener)
    document.fonts.load(FONT).then(() => {
      loaded = true
      layout()
    }).catch(() => { /* Keep the HTML lettering if the font is unavailable. */ })

    return () => {
      disposed = true
      observer.disconnect()
      resize.disconnect()
      reduce.removeEventListener('change', layout)
      for (const [type, listener] of Object.entries(events)) canvas.removeEventListener(type, listener)
      cancelAnimationFrame(frame)
    }
  }, [name])

  return (
    <div className="footer-signature" aria-hidden="true">
      <span>{name}</span>
      <canvas ref={canvasRef} />
    </div>
  )
}
