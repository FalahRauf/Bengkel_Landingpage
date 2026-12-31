import { useEffect, useRef, useState } from 'react'

const FONT = '700 100px "Chakra Petch"'
const TAU = Math.PI * 2
const TOUCH_MEDIA = '(hover: none), (pointer: coarse)'
const COMPACT_MEDIA = '(max-width: 768px)'

function shouldUseStaticSignature() {
  if (typeof window === 'undefined') return true
  return (
    window.matchMedia(TOUCH_MEDIA).matches ||
    window.matchMedia(COMPACT_MEDIA).matches ||
    window.innerWidth <= 768
  )
}

// Rasterize once at one pixel per dot, independently of display density.
function sampleLetters(name, width, height, mobile) {
  if (!name || width < 16 || height < 16) return { dots: [], pitch: 1 }
  const mask = document.createElement('canvas')
  mask.width = Math.max(8, Math.min(480, Math.round(width / (mobile ? 2.6 : 3))))
  const pitch = width / mask.width
  mask.height = Math.max(8, Math.round(height / pitch))
  const ctx = mask.getContext('2d', { willReadFrequently: true })
  if (!ctx) return { dots: [], pitch: 1 }
  const lines = mobile ? name.split(/\s+/).filter(Boolean) : [name]
  if (!lines.length) return { dots: [], pitch: 1 }
  const row = mask.height / lines.length
  ctx.font = FONT
  const metrics = lines.map((line) => ctx.measureText(line))
  const maxWidth = Math.max(1, ...metrics.map((m) => m.width))
  const scale = Math.max(0.01, (mask.width - 4) / maxWidth)
  lines.forEach((line, i) => {
    const m = metrics[i]
    const h = Math.max(1, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)
    ctx.setTransform(scale, 0, 0, (row * 0.84) / h, (mask.width - m.width * scale) / 2, row * (i + 0.5))
    ctx.fillText(line, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  })
  const pixels = ctx.getImageData(0, 0, mask.width, mask.height).data
  const dots = []
  const count = mask.width * mask.height
  for (let i = 0; i < count; i++) {
    if (pixels[i * 4 + 3] < 110) continue
    const x = ((i % mask.width) + 0.5) * pitch
    const y = (Math.floor(i / mask.width) + 0.5) * pitch
    dots.push({ x, y, dx: 0, dy: 0, seed: Math.random() })
  }
  return { dots, pitch }
}

export default function ParticleName({ name }) {
  const canvasRef = useRef(null)
  const [staticOnly, setStaticOnly] = useState(shouldUseStaticSignature)

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const touchMq = window.matchMedia(TOUCH_MEDIA)
    const compactMq = window.matchMedia(COMPACT_MEDIA)
    const sync = () => setStaticOnly(shouldUseStaticSignature())
    sync()
    touchMq.addEventListener('change', sync)
    compactMq.addEventListener('change', sync)
    return () => {
      touchMq.removeEventListener('change', sync)
      compactMq.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    if (staticOnly) return undefined
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return undefined
    const container = canvas.parentElement
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const mobile = matchMedia('(max-width: 640px)')
    let visible = false
    let loaded = false
    let disposed = false
    let entered = false
    let dots = []
    let pitch = 1
    let width = 0
    let height = 0
    let sampledWidth = 0
    let sampledHeight = 0
    let sampledRatio = 0
    let sampledMobile = null
    let frame = 0
    let start
    let previous
    let tap = null
    let pointer = null
    const accents = []

    function animate(now) {
      frame = 0
      if (disposed || !visible || document.hidden || !dots.length || !width || !height) return
      start ??= now
      const intro = reduce.matches || entered ? 1 : Math.min(1, (now - start) / 950)
      entered = intro === 1
      const dt = previous != null ? Math.min(64, Math.max(0, now - previous)) : 16
      const ease = 1 - Math.exp(-dt / 80)
      previous = now
      if (pointer && now > pointer.until) pointer = null
      const radius = Math.min(86, width * 0.18)
      const radiusSq = radius * radius
      const baseR = pitch * 0.41
      const accentR = pitch * 0.46
      let moving = !entered
      // Fractional display scales can leave the last row or column outside CSS bounds.
      ctx.resetTransform()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      ctx.fillStyle = '#faf5ea'
      ctx.beginPath()
      accents.length = 0
      for (let i = 0; i < dots.length; i++) {
        const dot = dots[i]
        const { x, y, seed } = dot
        let dx = 0
        let dy = 0
        if (pointer) {
          const ax = x - pointer.x
          const ay = y - pointer.y
          const distSq = ax * ax + ay * ay
          if (distSq < radiusSq) {
            const distance = Math.sqrt(distSq)
            const force = ((radius - distance) * (0.35 + seed * 0.55)) / Math.max(distance, 1)
            dx = ax * force
            dy = ay * force
          }
        }
        dot.dx += (dx - dot.dx) * ease
        dot.dy += (dy - dot.dy) * ease
        if (Math.abs(dx - dot.dx) + Math.abs(dy - dot.dy) > 0.1) moving = true
        const spread = entered ? 0 : Math.pow(1 - Math.min(1, (intro * 1.4) / (1 + (0.4 * x) / width)), 3)
        const px = x + dot.dx + spread * (seed - 0.5) * 180
        const py = y + dot.dy + spread * Math.sin(seed * 80) * 80
        if (Math.abs(dot.dx) + Math.abs(dot.dy) > 3) {
          accents.push(px, py)
        } else {
          ctx.moveTo(px + baseR, py)
          ctx.arc(px, py, baseR, 0, TAU)
        }
      }
      ctx.fill()
      if (accents.length) {
        ctx.fillStyle = '#f06d2e'
        ctx.beginPath()
        for (let i = 0; i < accents.length; i += 2) {
          const ax = accents[i]
          const ay = accents[i + 1]
          ctx.moveTo(ax + accentR, ay)
          ctx.arc(ax, ay, accentR, 0, TAU)
        }
        ctx.fill()
      }
      if (container.dataset.ready !== 'true') container.dataset.ready = 'true'
      if (moving || (pointer && Number.isFinite(pointer.until))) requestFrame()
    }

    function requestFrame() {
      if (visible && !document.hidden && dots.length && !frame && !disposed) {
        frame = requestAnimationFrame(animate)
      }
    }

    function layout() {
      if (!visible || !loaded || disposed) return
      const nextW = canvas.clientWidth
      const nextH = canvas.clientHeight
      if (nextW < 16 || nextH < 16) return
      const isMobile = mobile.matches
      const ratio = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2)
      // Skip expensive offscreen rasterization + getImageData when geometry hasn't changed.
      if (
        dots.length &&
        nextW === sampledWidth &&
        nextH === sampledHeight &&
        ratio === sampledRatio &&
        isMobile === sampledMobile
      ) {
        requestFrame()
        return
      }
      const sample = sampleLetters(String(name || '').toUpperCase(), nextW, nextH, isMobile)
      if (!sample.dots?.length) return
      width = nextW
      height = nextH
      sampledWidth = nextW
      sampledHeight = nextH
      sampledRatio = ratio
      sampledMobile = isMobile
      dots = sample.dots
      pitch = sample.pitch
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      pointer = null
      previous = undefined
      requestFrame()
    }

    function point(e, until) {
      if (reduce.matches || !visible) return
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
    function onVisibilityChange() {
      if (document.hidden) {
        cancelAnimationFrame(frame)
        frame = 0
        previous = undefined
        return
      }
      if (visible) requestFrame()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) {
        layout()
      } else {
        cancelAnimationFrame(frame)
        frame = 0
        start = undefined
        previous = undefined
        pointer = null
        tap = null
      }
    })
    observer.observe(canvas)
    const resize = new ResizeObserver(layout)
    resize.observe(canvas)
    reduce.addEventListener('change', layout)
    mobile.addEventListener('change', layout)
    document.addEventListener('visibilitychange', onVisibilityChange)
    const events = { pointermove: hover, pointerleave: leave, pointerdown: down, pointerup: up, pointercancel: leave }
    for (const [type, listener] of Object.entries(events)) canvas.addEventListener(type, listener)
    const fontLoad = document.fonts?.load ? document.fonts.load(FONT) : Promise.resolve()
    fontLoad
      .then(() => {
        if (disposed) return
        loaded = true
        layout()
      })
      .catch(() => {
        /* Keep the HTML lettering if the font is unavailable. */
      })

    return () => {
      disposed = true
      observer.disconnect()
      resize.disconnect()
      reduce.removeEventListener('change', layout)
      mobile.removeEventListener('change', layout)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      for (const [type, listener] of Object.entries(events)) canvas.removeEventListener(type, listener)
      cancelAnimationFrame(frame)
      delete container.dataset.ready
    }
  }, [name, staticOnly])

  if (staticOnly) {
    return (
      <div className="footer-signature" data-static="true" aria-hidden="true">
        <span>{name}</span>
      </div>
    )
  }

  return (
    <div className="footer-signature" aria-hidden="true">
      <span>{name}</span>
      <canvas ref={canvasRef} />
    </div>
  )
}
