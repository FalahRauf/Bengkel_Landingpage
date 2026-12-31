import * as React from 'react'
import {
  POROS_GEAR_PATH,
  POROS_NUT_FLUSH_PATH,
  POROS_WRENCH_FLUSH_PATH,
} from '../BrandMark'
import {
  clampPointVelocities,
  computeCanvasBounds,
  integrate,
  solve,
  spinStep,
  swingAngle,
} from '../../utils/lanyardPhysics'

export {
  clampPointVelocities,
  computeCanvasBounds,
  integrate,
  solve,
  spinStep,
  swingAngle,
}

/**
 * LanyardBadge — interactive hanging ID badge with Verlet rope physics & CSS 3D flip.
 * Adapted from 21st.dev (@kedhareswer/lanyard-badge) for Berkah Jaya Motor:
 * - Grid Edition monochrome palette (zero backdrop-filter blur, zero shadowBlur)
 * - Cached canvas gradients + tuned Verlet solver (N=10, ITER=8, STEP=1/60)
 * - Unclipped viewport/stage-spanning canvas with tight dirty-rect clearing so dragging works in all directions
 * - Auto-pauses off-screen (IntersectionObserver) and when tab is hidden
 * - Mobile touch-scroll safe (touch-action: pan-y + horizontal swipe latch + auto-sleep)
 * - Scroll-triggered drop-in entrance + gentle scroll-velocity sway
 * - Click/tap (or Enter/Space) flips between front & back without an external button
 */

const SANS_FONT = '"Inter Tight Variable", "Inter Tight", "Geist Variable", system-ui, sans-serif'
const MONO_FONT = SANS_FONT

function drawRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r)
    return
  }
  const radii = Array.isArray(r) ? r : [r, r, r, r]
  const [tl, tr, br, bl] = radii.map((val) => Math.min(val || 0, Math.abs(w) / 2, Math.abs(h) / 2))
  ctx.moveTo(x + tl, y)
  ctx.lineTo(x + w - tr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr)
  ctx.lineTo(x + w, y + h - br)
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h)
  ctx.lineTo(x + bl, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl)
  ctx.lineTo(x, y + tl)
  ctx.quadraticCurveTo(x, y, x + tl, y)
  ctx.closePath()
}

let porosGearPath2D = null
let porosWrenchPath2D = null
let porosNutPath2D = null

/** Canonical Seri Poros Terkunci (Flush) mark for the woven lanyard strap. */
function drawWorkshopEmblem(ctx, cx, cy, r) {
  ctx.save()
  ctx.translate(cx, cy)
  const scale = r / 29.8
  ctx.scale(scale, scale)
  ctx.rotate(-Math.PI / 4)

  if (typeof Path2D !== 'undefined') {
    if (!porosGearPath2D) porosGearPath2D = new Path2D(POROS_GEAR_PATH)
    if (!porosWrenchPath2D) porosWrenchPath2D = new Path2D(POROS_WRENCH_FLUSH_PATH)
    if (!porosNutPath2D) porosNutPath2D = new Path2D(POROS_NUT_FLUSH_PATH)
    ctx.fill(porosGearPath2D)
    ctx.fill(porosWrenchPath2D, 'evenodd')
    ctx.fill(porosNutPath2D)
  } else {
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.arc(0, 0, 18, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
}

/**
 * Generates the woven strap texture once per resize/look change on an offscreen canvas.
 */
function makeStrap(length, width, dpr, opts) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(width * dpr))
  c.height = Math.max(1, Math.round(length * dpr))
  const ctx = c.getContext('2d')
  if (!ctx) return c

  // strap space: x runs down the strap, y runs across it
  ctx.setTransform(0, dpr, -dpr, 0, c.width, 0)
  ctx.fillStyle = opts.color
  ctx.fillRect(0, 0, length, width)
  ctx.strokeStyle = opts.ink
  ctx.fillStyle = opts.ink

  if (!opts.plain) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, length, width)
    ctx.clip()
    ctx.textBaseline = 'middle'

    const textFont = '600 ' + Math.round(width * 0.34) + 'px ' + SANS_FONT
    const labelFont = '500 ' + Math.round(width * 0.28) + 'px ' + MONO_FONT
    const gap = width * 0.65
    let x = width * 0.45

    while (x < length) {
      ctx.globalAlpha = 0.52
      drawWorkshopEmblem(ctx, x + width * 0.35, width * 0.5, width * 0.32)
      x += width * 0.95

      if (opts.text) {
        ctx.globalAlpha = 0.9
        ctx.font = textFont
        const txt = opts.text.toUpperCase()
        ctx.fillText(txt, x, width * 0.52)
        x += ctx.measureText(txt).width + gap
      }

      if (opts.label) {
        ctx.globalAlpha = 0.68
        ctx.font = labelFont
        const lbl = '— ' + opts.label + ' —'
        ctx.fillText(lbl, x, width * 0.52)
        x += ctx.measureText(lbl).width + gap
      }
    }
    ctx.restore()
  }

  // Subtle woven edge stitch highlights
  ctx.globalAlpha = 0.28
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(0, 1.5)
  ctx.lineTo(length, 1.5)
  ctx.moveTo(0, width - 1.5)
  ctx.lineTo(length, width - 1.5)
  ctx.stroke()

  return c
}

function useMediaQuery(query) {
  const [matches, setMatches] = React.useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  )
  React.useEffect(() => {
    const mq = window.matchMedia(query)
    setMatches(mq.matches)
    const onChange = (e) => setMatches(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export default function LanyardBadge({
  front,
  back,
  title = 'Berkah Jaya Motor',
  subtitle = 'Arcawinangun · Purwokerto Timur',
  name = 'Berkah Jaya Motor',
  role = 'Spesialis Injeksi & Matic',
  strapText = 'berkah jaya motor',
  strapLabel = 'ARCAWINANGUN · BJM',
  strapColor = '#111110',
  inkColor = '#dedfd9',
  cardColor = '#f4f4f0',
  flipButton = false,
  cardWidth = 256,
  height = '100%',
  className = '',
  scrollDrop = true,
}) {
  const rootRef = React.useRef(null)
  const canvasRef = React.useRef(null)
  const cardRef = React.useRef(null)
  const innerRef = React.useRef(null)
  const reduced = false
  const isCoarse = useMediaQuery('(pointer: coarse)')
  const flipRef = React.useRef(() => {})

  const [showBack, setShowBack] = React.useState(false)
  const [effCw, setEffCw] = React.useState(cardWidth)
  const backRef = React.useRef(showBack)
  backRef.current = showBack

  const look = React.useRef({ strapText, strapLabel, strapColor, inkColor })
  look.current = { strapText, strapLabel, strapColor, inkColor }
  const lookKey = [strapText, strapLabel, strapColor, inkColor].join('|')

  React.useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const card = cardRef.current
    const inner = innerRef.current
    const ctx = canvas?.getContext('2d')
    if (!root || !canvas || !card || !inner || !ctx) return

    let cw = cardWidth
    let ch = Math.round(cw * 1.46)
    let sw = Math.max(16, Math.round(cw * 0.1))
    let ringR = Math.max(7, Math.round(cw * 0.036))
    let clipH = Math.round(cw * 0.095)
    let lowLen = sw * 1.9
    let arm = ringR * 2 + clipH + ch * 0.55

    const N = 10
    const STEP = 1 / 60
    const GRAVITY = 2400
    const DAMPING = 0.984
    const ITER = 8
    const MAX_SUBSTEPS = 3

    let pts = []
    let links = []
    let left = []
    let right = []
    let low = []
    let iL = 0
    let iR = 0
    let iB = 0
    let iT = 0
    let iC = 0
    let strandRest = 1
    let anchorTopBase = 0
    let spread = 0
    let dpr = 1
    let canvasDpr = 1
    let padL = 0
    let padR = 0
    let padT = 0
    let padB = 0
    let canvasW = 1
    let canvasH = 1
    let prevDirty = null
    let W = 1
    let H = 1
    let strapTex = null
    let plainTex = null
    let buckleGrad = null
    let anchorGrad = null
    let ringGrad = null

    const spin = { a: backRef.current ? Math.PI : 0, v: 0 }
    let spinTarget = backRef.current ? Math.PI : 0

    let isVisible = false
    let isTabVisible = !document.hidden
    let hasDropped = !scrollDrop || reduced
    let dropStarted = hasDropped
    let prevScrollY = window.scrollY
    let drag = null
    let justStarted = false
    let resizeTimer = 0

    const add = (x, y, w) => {
      pts.push({ x, y, px: x, py: y, w })
      return pts.length - 1
    }

    const strand = (from, to, n, slack) => {
      const a = pts[from]
      const b = pts[to]
      const rest = (Math.hypot(b.x - a.x, b.y - a.y) * slack) / n
      const ids = [from]
      for (let i = 1; i < n; i++) {
        ids.push(add(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, 1))
      }
      ids.push(to)
      for (let i = 0; i < n; i++) links.push([ids[i], ids[i + 1], rest])
      return { ids, rest }
    }

    const buildMetalGradient = (x0, y0, x1, y1) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, '#f2f2ee')
      g.addColorStop(0.42, '#b8b8b2')
      g.addColorStop(0.58, '#787872')
      g.addColorStop(1, '#e6e6e0')
      return g
    }

    const measureBounds = () => {
      const stageEl = root.closest('.story-stage, section')
      const rootRect = root.getBoundingClientRect()
      const stageRect = stageEl ? stageEl.getBoundingClientRect() : null
      const docW = document.documentElement.clientWidth || window.innerWidth || root.clientWidth
      const vpH = window.innerHeight || 900
      return computeCanvasBounds({
        rootWidth: Math.max(1, root.clientWidth),
        rootHeight: Math.max(1, root.clientHeight),
        rootLeft: rootRect.left,
        viewportWidth: docW,
        viewportHeight: vpH,
        stageAbove: stageRect ? Math.max(0, rootRect.top - stageRect.top) : 0,
        stageBelow: stageRect ? Math.max(0, stageRect.bottom - rootRect.bottom) : 0,
        dpr: window.devicePixelRatio || 1,
      })
    }

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      W = Math.max(1, root.clientWidth)
      H = Math.max(1, root.clientHeight)

      const bounds = measureBounds()
      padL = bounds.padL
      padR = bounds.padR
      padT = bounds.padT
      padB = bounds.padB
      canvasW = bounds.canvasW
      canvasH = bounds.canvasH
      canvasDpr = bounds.canvasDpr
      prevDirty = null

      canvas.style.left = `${-padL}px`
      canvas.style.top = `${-padT}px`
      canvas.style.width = `${canvasW}px`
      canvas.style.height = `${canvasH}px`
      canvas.width = Math.max(1, Math.round(canvasW * canvasDpr))
      canvas.height = Math.max(1, Math.round(canvasH * canvasDpr))

      // Fit card cleanly inside BOTH width and height budgets (prevents clipping on mobile/short screens)
      const maxCwByW = Math.floor(W * 0.72)
      const maxCwByH = Math.floor((H * 0.8 - 22) / 1.84)
      cw = Math.max(176, Math.min(cardWidth, maxCwByW, maxCwByH))
      ch = Math.round(cw * 1.46)
      sw = Math.max(16, Math.round(cw * 0.1))
      ringR = Math.max(7, Math.round(cw * 0.036))
      clipH = Math.round(cw * 0.095)
      lowLen = sw * 1.9
      arm = ringR * 2 + clipH + ch * 0.55

      setEffCw(cw)

      // Pre-cache metal gradients once per resize instead of allocating every frame
      const u = sw / 20
      buckleGrad = buildMetalGradient(-16 * u, 0, 16 * u, 0)
      anchorGrad = buildMetalGradient(-11.5 * u, 0, 11.5 * u, 0)
      ringGrad = buildMetalGradient(-ringR, -ringR, ringR, ringR)

      pts = []
      links = []
      const cx = W / 2
      spread = Math.min(W * 0.19, cw * 0.52)
      anchorTopBase = 0

      // Hang buckle so card sits comfortably centered with clear breathing room at bottom
      const bY = Math.max(
        H * 0.16,
        Math.min(H * 0.34, H - (lowLen + ringR * 2 + clipH + ch) - 24)
      )

      iL = add(cx - spread, anchorTopBase, 0)
      iB = add(cx, bY, 1.35)
      const l = strand(iL, iB, N, 1.02)
      iR = add(cx + spread, anchorTopBase, 0)
      const r = strand(iR, iB, N, 1.02)
      iT = add(cx, bY + lowLen, 0.8)
      const lo = strand(iB, iT, 3, 1)
      iC = add(cx, bY + lowLen + arm, 0.28)
      links.push([iT, iC, arm])

      left = l.ids
      right = r.ids
      low = lo.ids
      strandRest = l.rest

      // Fast pre-settle pass so frame 1 has zero initial rope-stretch snap
      solve(pts, links, 24)

      // Tuck lanyard up slightly before initial scroll reveal so it unfolds downward cleanly from the anchors
      if (!hasDropped && !dropStarted) {
        const liftY = Math.min(H * 0.26, 130)
        for (const p of pts) {
          if (!p.w) continue
          p.y = Math.max(anchorTopBase + 8, p.y - liftY)
          p.py = p.y
        }
      }

      const c = look.current
      const opts = { color: c.strapColor, ink: c.inkColor, text: c.strapText, label: c.strapLabel }
      strapTex = makeStrap(strandRest * N + 4, sw, canvasDpr, opts)
      plainTex = makeStrap(lowLen + 4, sw * 0.8, canvasDpr, { ...opts, plain: true })

      if (reduced) {
        for (let i = 0; i < 420; i++) {
          integrate(pts, STEP, GRAVITY, 0.975)
          solve(pts, links, ITER)
        }
      }
    }

    const ribbon = (ids, tex, rest, light) => {
      const Wt = tex.width
      for (let i = 0; i < ids.length - 1; i++) {
        const a = pts[ids[i]]
        const b = pts[ids[i + 1]]
        const dx = (b.x - a.x) * canvasDpr
        const dy = (b.y - a.y) * canvasDpr
        const len = Math.hypot(dx, dy) || 1e-6
        const tx = dx / len
        const ty = dy / len
        const nx = ty
        const ny = -tx
        const v0 = i * rest * canvasDpr
        const dv = rest * canvasDpr
        const k = len / dv
        ctx.setTransform(
          nx,
          ny,
          tx * k,
          ty * k,
          (a.x + padL) * canvasDpr - (nx * Wt) / 2 - tx * k * v0,
          (a.y + padT) * canvasDpr - (ny * Wt) / 2 - ty * k * v0
        )
        const src = Math.min(dv + 1.5, tex.height - v0)
        if (src > 0) ctx.drawImage(tex, 0, v0, Wt, src, 0, v0, Wt, src)
        const shade = 0.2 * (1 - Math.max(0, nx * light))
        ctx.fillStyle = 'rgba(0,0,0,' + shade.toFixed(3) + ')'
        ctx.fillRect(0, v0, Wt, dv + 1)
      }
    }

    const drawAnchorMount = (anchorPt, nextPt) => {
      const ang = Math.atan2(nextPt.x - anchorPt.x, nextPt.y - anchorPt.y)
      const u = sw / 20
      const px = (anchorPt.x + padL) * canvasDpr
      const py = (anchorPt.y + padT) * canvasDpr

      // Swivel brushed-metal collar encapsulating the strap start edge cleanly at any 360deg drag angle
      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, px, py)
      ctx.rotate(-ang)

      ctx.fillStyle = 'rgba(0,0,0,0.14)'
      ctx.beginPath()
      drawRoundRect(ctx, -11.5 * u + 1 * u, -2.4 * u + 1.5 * u, 23 * u, 7.6 * u, 2.2 * u)
      ctx.fill()

      ctx.fillStyle = anchorGrad
      ctx.beginPath()
      drawRoundRect(ctx, -11.5 * u, -2.4 * u, 23 * u, 7.6 * u, 2.2 * u)
      ctx.fill()

      ctx.strokeStyle = 'rgba(15,35,35,0.34)'
      ctx.lineWidth = 0.8 * u
      ctx.stroke()

      ctx.strokeStyle = 'rgba(255,255,255,0.62)'
      ctx.lineWidth = 0.75 * u
      ctx.beginPath()
      ctx.moveTo(-9.5 * u, -1.1 * u)
      ctx.lineTo(9.5 * u, -1.1 * u)
      ctx.stroke()

      // Fixed workshop grommet pin mounted flush on the top anchor line
      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, px, py)
      ctx.fillStyle = 'rgba(0,0,0,0.14)'
      ctx.beginPath()
      ctx.arc(0.9 * u, 1.2 * u, 4.9 * u, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = ringGrad
      ctx.beginPath()
      ctx.arc(0, 0, 4.8 * u, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(15,35,35,0.38)'
      ctx.lineWidth = 0.8 * u
      ctx.stroke()

      ctx.fillStyle = '#0f2323'
      ctx.beginPath()
      ctx.arc(0, 0, 1.9 * u, 0, Math.PI * 2)
      ctx.fill()
    }

    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      if (prevDirty) {
        ctx.clearRect(prevDirty.x, prevDirty.y, prevDirty.w, prevDirty.h)
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
      }
      if (!strapTex || !plainTex || !pts.length) return

      // Compute tight dirty bounding box for next frame's clear
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const p of pts) {
        if (p.x < minX) minX = p.x
        if (p.y < minY) minY = p.y
        if (p.x > maxX) maxX = p.x
        if (p.y > maxY) maxY = p.y
      }
      const margin = sw * 2 + ringR * 3 + 20
      const bx0 = Math.max(0, Math.floor((minX + padL - margin) * canvasDpr))
      const by0 = Math.max(0, Math.floor((minY + padT - margin) * canvasDpr))
      const bx1 = Math.min(canvas.width, Math.ceil((maxX + padL + margin) * canvasDpr))
      const by1 = Math.min(canvas.height, Math.ceil((maxY + padT + margin) * canvasDpr))
      prevDirty = bx1 > bx0 && by1 > by0 ? { x: bx0, y: by0, w: bx1 - bx0, h: by1 - by0 } : null

      ctx.imageSmoothingEnabled = true
      ribbon(left, strapTex, strandRest, -1)
      ribbon(right, strapTex, strandRest, 1)
      ribbon(low, plainTex, lowLen / 3, 0)
      drawAnchorMount(pts[left[0]], pts[left[1]])
      drawAnchorMount(pts[right[0]], pts[right[1]])

      // Brushed side-release buckle (lightweight solid offset shadow — zero shadowBlur cost)
      const B = pts[iB]
      const T = pts[iT]
      const ang = Math.atan2(T.x - B.x, T.y - B.y)
      const u = sw / 20
      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, (B.x + padL) * canvasDpr, (B.y + padT) * canvasDpr)
      ctx.rotate(-ang)

      ctx.fillStyle = 'rgba(0,0,0,0.16)'
      ctx.beginPath()
      drawRoundRect(ctx, -15 * u + 1.5 * u, -14 * u + 2.2 * u, 30 * u, 17 * u, 2.5 * u)
      drawRoundRect(ctx, -11 * u + 1.5 * u, 1 * u + 2.2 * u, 22 * u, 15 * u, [2 * u, 2 * u, 5 * u, 5 * u])
      ctx.fill()

      ctx.fillStyle = buckleGrad
      ctx.beginPath()
      drawRoundRect(ctx, -15 * u, -14 * u, 30 * u, 17 * u, 2.5 * u)
      drawRoundRect(ctx, -11 * u, 1 * u, 22 * u, 15 * u, [2 * u, 2 * u, 5 * u, 5 * u])
      ctx.fill()

      ctx.fillStyle = 'rgba(20,20,18,0.62)'
      ctx.fillRect(-10 * u, -9 * u, 20 * u, 2.2 * u)
      ctx.fillRect(-5 * u, 6 * u, 10 * u, 3 * u)
      ctx.strokeStyle = 'rgba(255,255,255,0.58)'
      ctx.lineWidth = 0.8 * u
      ctx.beginPath()
      ctx.moveTo(-13 * u, -12.5 * u)
      ctx.lineTo(13 * u, -12.5 * u)
      ctx.stroke()

      // Split metal ring
      ctx.setTransform(canvasDpr, 0, 0, canvasDpr, (T.x + padL) * canvasDpr, (T.y + ringR * 0.8 + padT) * canvasDpr)
      ctx.lineWidth = Math.max(2.4, ringR * 0.36)
      ctx.strokeStyle = ringGrad
      ctx.beginPath()
      ctx.arc(0, 0, ringR, 0, Math.PI * 2)
      ctx.stroke()
    }

    const shades = inner.querySelectorAll('[data-lanyard-shade]')
    const place = () => {
      const T = pts[iT]
      const C = pts[iC]
      const swing = swingAngle(T, C)
      card.style.transform =
        'translate3d(' +
        (T.x - cw / 2).toFixed(2) +
        'px,' +
        (T.y + ringR).toFixed(2) +
        'px,0) rotate(' +
        (-swing).toFixed(4) +
        'rad)'
      inner.style.transform = 'perspective(1100px) rotateY(' + spin.a.toFixed(4) + 'rad)'
      const edge = 1 - Math.abs(Math.cos(spin.a))
      const dim = (edge * 0.42).toFixed(3)
      const shine = (50 + Math.sin(spin.a) * 65 + swing * 80).toFixed(1) + '%'
      for (const shade of shades) {
        shade.style.setProperty('--lyd-dim', dim)
        shade.style.setProperty('--lyd-shine', shine)
      }
    }

    // ---- Interaction ----
    const local = (e) => {
      const r = root.getBoundingClientRect()
      return [e.clientX - r.left, e.clientY - r.top]
    }
    const flip = () => {
      spinTarget = spinTarget === 0 ? Math.PI : 0
      setShowBack(spinTarget !== 0)
      if (reduced) {
        spin.a = spinTarget
        spin.v = 0
        place()
      } else {
        ensureLoop()
      }
    }
    flipRef.current = flip

    const latchDrag = (pointerId) => {
      if (!drag || drag.active) return
      drag.active = true
      pts[iT].w = 0
      try {
        card.setPointerCapture(pointerId)
      } catch {}
      card.style.cursor = 'grabbing'
      ensureLoop()
    }

    const onDown = (e) => {
      if (drag || e.button > 0) return
      const [x, y] = local(e)
      const T = pts[iT]
      drag = {
        id: e.pointerId,
        type: e.pointerType,
        ox: T.x - x,
        oy: T.y - y,
        tx: T.x,
        ty: T.y,
        sx: x,
        sy: y,
        moved: false,
        active: false,
      }
      // Desktop mouse latches immediately for instant tactile drag;
      // touch defers latch so vertical thumb scrolling never gets trapped.
      if (e.pointerType !== 'touch') {
        latchDrag(e.pointerId)
      }
    }

    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const [x, y] = local(e)
      const dx = x - drag.sx
      const dy = y - drag.sy

      if (!drag.active) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) {
          // Vertical scroll gesture won — release tracking so page scrolls smoothly
          drag = null
          return
        }
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          latchDrag(e.pointerId)
        } else {
          return
        }
      }

      drag.tx = x + drag.ox
      drag.ty = y + drag.oy
      if (Math.hypot(dx, dy) > 5) drag.moved = true
    }

    const releaseCapture = (pointerId) => {
      try {
        if (card.hasPointerCapture?.(pointerId)) {
          card.releasePointerCapture(pointerId)
        }
      } catch {}
    }

    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const shouldFlip = !drag.moved
      const wasActive = drag.active
      drag = null
      if (wasActive) {
        releaseCapture(e.pointerId)
        pts[iT].w = 0.8
        card.style.cursor = 'grab'
      }
      if (shouldFlip) flip()
    }

    const cancelActiveDrag = () => {
      if (!drag) return
      const { id, active } = drag
      drag = null
      if (active) {
        releaseCapture(id)
        if (pts[iT]) pts[iT].w = 0.8
        card.style.cursor = 'grab'
      }
    }

    const onCancel = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      cancelActiveDrag()
    }

    card.addEventListener('pointerdown', onDown)
    card.addEventListener('pointermove', onMove)
    card.addEventListener('pointerup', onUp)
    card.addEventListener('pointercancel', onCancel)
    card.addEventListener('lostpointercapture', onCancel)

    // ---- Scroll-velocity gentle sway (active only when visible) ----
    const onScroll = () => {
      const curY = window.scrollY
      const deltaY = curY - prevScrollY
      prevScrollY = curY
      if (!isVisible || !isTabVisible || reduced || drag?.active || Math.abs(deltaY) < 0.8) return
      const impulse = Math.max(-1, Math.min(1, deltaY / 90))
      const C = pts[iC]
      if (C) {
        C.px -= impulse * 1.15
        spin.v += impulse * 0.24
      }
      ensureLoop()
    }

    // ---- Animation loop (auto-pauses off-screen, hidden tab, or settled on mobile) ----
    let raf = 0
    let acc = 0
    let last = performance.now()
    let t = 0

    const maxPointMotion = () => {
      let m = 0
      for (const p of pts) {
        if (!p.w) continue
        const mv = Math.hypot(p.x - p.px, p.y - p.py)
        if (mv > m) m = mv
      }
      return m
    }

    const tick = (now) => {
      raf = 0
      if ((!isVisible && !drag?.active) || !isTabVisible) return

      const dtFrame = justStarted ? STEP : Math.min(0.05, (now - last) / 1000)
      justStarted = false
      last = now
      acc += dtFrame

      let steps = 0
      while (acc >= STEP && steps < MAX_SUBSTEPS) {
        acc -= STEP
        steps++
        t += STEP

        if (drag?.active) {
          const T = pts[iT]
          T.px = T.x
          T.py = T.y
          T.x += (drag.tx - T.x) * 0.36
          T.y += (drag.ty - T.y) * 0.36
        }

        const C = pts[iC]
        if (!reduced && !isCoarse && !drag?.active) {
          // Gentle ambient breeze on desktop only so mobile auto-sleeps to save battery
          C.x += (16 * Math.sin(t * 0.72) + 8 * Math.sin(t * 1.85)) * STEP * STEP
        }

        integrate(pts, STEP, GRAVITY, DAMPING)
        solve(pts, links, ITER)
        if (!drag?.active) {
          clampPointVelocities(pts, 34)
        }
        const vx = (C.x - C.px) / STEP
        spinStep(
          spin,
          spinTarget,
          STEP,
          vx * 0.028 + (reduced || isCoarse ? 0 : 0.4 * Math.sin(t * 0.55))
        )
      }

      draw()
      place()

      // Auto-sleep on touch devices & reduced motion once settled; wake on scroll/tap/drag/resize
      const canSleep = (isCoarse || reduced) && hasDropped && !drag?.active
      const settled =
        canSleep &&
        maxPointMotion() < 0.04 &&
        Math.abs(spin.v) < 0.015 &&
        Math.abs(spin.a - spinTarget) < 0.005

      if (!settled) {
        raf = requestAnimationFrame(tick)
      }
    }

    const ensureLoop = () => {
      if (!raf && (isVisible || drag?.active) && isTabVisible) {
        last = performance.now()
        acc = 0
        justStarted = true
        raf = requestAnimationFrame(tick)
      }
    }

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const triggerDrop = () => {
      if (hasDropped || reduced || dropStarted) return
      dropStarted = true
      hasDropped = true
      const C = pts[iC]
      if (C) {
        C.px = C.x - 4.8
        spin.v = 3.2
      }
    }

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden
      if (isTabVisible && isVisible) {
        ensureLoop()
      } else {
        stopLoop()
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    build()
    draw()
    place()

    // Start immediately on frame 1 if already visible on mount/refresh
    const initialRect = root.getBoundingClientRect()
    const inViewNow = initialRect.top < window.innerHeight + 80 && initialRect.bottom > -80
    if (inViewNow) {
      isVisible = true
      prevScrollY = window.scrollY
      triggerDrop()
      window.addEventListener('scroll', onScroll, { passive: true })
      ensureLoop()
    }

    const visObserver = new IntersectionObserver(
      ([entry]) => {
        const nextVis = Boolean(entry?.isIntersecting)
        if (nextVis && !isVisible) {
          isVisible = true
          prevScrollY = window.scrollY
          triggerDrop()
          window.addEventListener('scroll', onScroll, { passive: true })
          ensureLoop()
        } else if (!nextVis && isVisible) {
          isVisible = false
          window.removeEventListener('scroll', onScroll)
          if (!drag?.active) stopLoop()
        }
      },
      { threshold: 0.05, rootMargin: '80px 0px' }
    )
    visObserver.observe(root)

    const needsRebuild = () => {
      if (Math.abs(root.clientWidth - W) > 12 || Math.abs(root.clientHeight - H) > 24) return true
      const next = measureBounds()
      return (
        Math.abs(next.canvasW - canvasW) > 16 ||
        Math.abs(next.canvasH - canvasH) > 48 ||
        Math.abs(next.padL - padL) > 12
      )
    }

    const scheduleResize = () => {
      if (!needsRebuild()) return
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        resizeTimer = 0
        if (!needsRebuild()) return
        cancelActiveDrag()
        build()
        draw()
        place()
        ensureLoop()
      }, 120)
    }

    const resizeObserver = new ResizeObserver(scheduleResize)
    resizeObserver.observe(root)
    window.addEventListener('resize', scheduleResize, { passive: true })

    return () => {
      isVisible = false
      cancelActiveDrag()
      clearTimeout(resizeTimer)
      stopLoop()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', scheduleResize)
      visObserver.disconnect()
      resizeObserver.disconnect()
      card.removeEventListener('pointerdown', onDown)
      card.removeEventListener('pointermove', onMove)
      card.removeEventListener('pointerup', onUp)
      card.removeEventListener('pointercancel', onCancel)
      card.removeEventListener('lostpointercapture', onCancel)
    }
  }, [reduced, isCoarse, cardWidth, lookKey, scrollDrop])

  const effCh = Math.round(effCw * 1.46)
  const effRingR = Math.max(7, Math.round(effCw * 0.036))
  const effClipH = Math.round(effCw * 0.095)

  const face = {
    position: 'absolute',
    inset: 0,
    borderRadius: Math.max(10, Math.round(effCw * 0.045)),
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    boxShadow: '0 16px 34px -14px rgba(0,0,0,0.42), 0 2px 6px rgba(0,0,0,0.16)',
  }

  const shade = (
    <div data-lanyard-shade=""
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background:
          'linear-gradient(108deg, transparent 36%, rgba(255,255,255,0.22) 50%, transparent 64%) var(--lyd-shine, 50%) 0 / 250% 100% no-repeat, rgba(0,0,0,var(--lyd-dim, 0))',
      }}
    />
  )

  const slot = (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute',
        top: Math.round(effCw * 0.048),
        left: '50%',
        width: Math.round(effCw * 0.2),
        height: Math.max(7, Math.round(effCw * 0.034)),
        transform: 'translateX(-50%)',
        borderRadius: 999,
        background: 'rgba(0,0,0,0.34)',
        boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.55)',
        zIndex: 3,
      }}
    />
  )

  const defaultFront = (
    <div className="flex h-full w-full flex-col justify-between p-5" style={{ background: cardColor, color: strapColor }}>
      <div className="pt-4">
        <div style={{ fontFamily: SANS_FONT, fontWeight: 600, fontSize: 22, lineHeight: 1.05 }}>{title}</div>
        <div style={{ fontFamily: MONO_FONT, fontSize: 10, marginTop: 6, opacity: 0.7 }}>{subtitle}</div>
      </div>
    </div>
  )

  const defaultBack = (
    <div className="flex h-full w-full flex-col justify-between p-5" style={{ background: strapColor, color: cardColor }}>
      <div className="pt-4">
        <div style={{ fontFamily: SANS_FONT, fontWeight: 600, fontSize: 18 }}>{name}</div>
        <div style={{ fontFamily: MONO_FONT, fontSize: 10, marginTop: 4, opacity: 0.75 }}>{role}</div>
      </div>
    </div>
  )

  return (
    <div
      ref={rootRef}
      className={'relative w-full overflow-visible select-none ' + className}
      style={{ height, pointerEvents: 'none' }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: '100%',
          height: '100%',
          maxWidth: 'none',
          display: 'block',
          pointerEvents: 'none',
        }}
      />

      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={`Kartu identitas bengkel ${name || 'Berkah Jaya Motor'}. Tarik untuk mengayun, klik atau tekan Enter untuk membalik.`}
        aria-pressed={showBack}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            flipRef.current()
          }
        }}
        className="lanyard-card absolute left-0 top-0 outline-none focus-visible:ring-2 focus-visible:ring-[#111110]"
        style={{
          width: effCw,
          height: effCh + effRingR + effClipH,
          transformOrigin: '50% 0',
          cursor: 'grab',
          pointerEvents: 'auto',
          touchAction: isCoarse ? 'pan-y' : 'none',
          willChange: 'transform',
        }}
      >
        {/* Brushed monochrome metal clip */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: 0,
            width: Math.max(14, Math.round(effCw * 0.075)),
            height: effClipH + Math.round(effCw * 0.048),
            transform: 'translateX(-50%)',
            borderRadius: Math.max(3, Math.round(effCw * 0.018)),
            background: 'linear-gradient(90deg, #f2f2ee, #9c9c96 50%, #e4e4de)',
            boxShadow: '0 1px 3px rgba(0,0,0,0.35)',
            zIndex: 4,
          }}
        />

        <div
          ref={innerRef}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: effRingR + effClipH * 0.6,
            height: effCh,
            transformStyle: 'preserve-3d',
          }}
        >
          <div style={face}>
            {front ?? defaultFront}
            {slot}
            {shade}
          </div>
          <div style={{ ...face, transform: 'rotateY(180deg)' }}>
            {back ?? defaultBack}
            {slot}
            {shade}
          </div>
        </div>
      </div>

      {flipButton && (
        <button
          type="button"
          onClick={() => flipRef.current()}
          aria-pressed={showBack}
          style={{ pointerEvents: 'auto' }}
          className="absolute right-4 top-4 z-10 inline-flex items-center gap-2 border border-[#111110] bg-[#f4f4f0] px-3 py-1.5 text-xs font-semibold text-[#111110]"
        >
          {showBack ? 'Tampilkan depan' : 'Tampilkan belakang'}
        </button>
      )}
    </div>
  )
}
