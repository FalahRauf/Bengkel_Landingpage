/**
 * Dot-matrix-to-solid slogan reveal using an offscreen Canvas 2D glyph
 * rasterizer and slanted diagonal `clip-path` wipe.
 *
 * Progression (`progress` in [0, 1]):
 * 1. [0.00 -> dotEnd]: Offscreen-rasterized Canvas 2D circular dots emerge from
 *    right to left with deterministic organic jitter while smoothly scaling down
 *    toward 1x (`easeOutQuad`).
 * 2. [wipeStart -> wipeEnd]: Solid DOM heading lines sweep left-to-right behind
 *    a slanted diagonal `clip-path: polygon(...)`, while underlying Canvas 2D
 *    dots fade out in a crisp 5% band right ahead of the wipe edge.
 */

export const DOT_SLOGAN_DEFAULTS = {
  startScale: 1.55,
  easePower: 2,
  dotSize: 0.27,
  dotEnd: 0.58,
  wipeStart: 0.56,
  wipeEnd: 0.94,
  dotJitter: 0.1,
  fadeBand: 0.055,
  slantPct: 18,
  desktopStep: 5.2,
  mobileStep: 6.4,
  normHeight: 200,
  normPadY: 56,
  alphaBuckets: 14,
}

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const easeOutQuad = (t) => {
  const c = clamp(t)
  return 1 - (1 - c) * (1 - c)
}

/** Deterministic pseudo-random scatter hash for organic dot reveal timing. */
export function dotHash(x, y, lineIndex) {
  const raw = 43758.5453 * Math.sin(12.9898 * x + 78.233 * y + 37 * lineIndex)
  return ((raw % 1) + 1) % 1
}

/**
 * Pure frame state for the dot-matrix slogan reveal.
 * @param {number} rawProgress - Normalized slogan reveal progress in [0, 1]
 * @param {number} lineCount - Number of `[data-slogan-line]` spans (default 2)
 * @param {object} [config] - Optional overrides for DOT_SLOGAN_DEFAULTS
 */
export function computeDotSloganState(rawProgress, lineCount = 2, config = DOT_SLOGAN_DEFAULTS) {
  const cfg = { ...DOT_SLOGAN_DEFAULTS, ...config }
  const p = clamp(rawProgress)
  const count = Math.max(1, Math.round(lineCount))

  const easedZoom = 1 - Math.pow(1 - p, cfg.easePower)
  const scale = cfg.startScale - (cfg.startScale - 1) * easedZoom
  const dotProgress = clamp(p / cfg.dotEnd)

  const wipeSpan = Math.max(0.01, cfg.wipeEnd - cfg.wipeStart)
  const perLine = wipeSpan / count
  const lineWipes = []
  const lineClipPaths = []

  for (let i = 0; i < count; i++) {
    const start = cfg.wipeStart + i * perLine
    const w = clamp((p - start) / perLine)
    lineWipes.push(w)
    if (w <= 0) {
      lineClipPaths.push('polygon(0 -15%, 0% -15%, -18% 115%, 0 115%)')
    } else if (w >= 1) {
      lineClipPaths.push('none')
    } else {
      const lead = (100 + cfg.slantPct) * w
      const trail = lead - cfg.slantPct
      lineClipPaths.push(`polygon(0 -15%, ${lead.toFixed(2)}% -15%, ${trail.toFixed(2)}% 115%, 0 115%)`)
    }
  }

  const showDomText = p > cfg.wipeStart
  const dotsActive = p > 0.002 && lineWipes.some((w) => w < 0.999)
  const quoteMarkOpacity = clamp(p / 0.28)
  const subtitleOpacity = clamp((p - cfg.wipeStart) / Math.max(0.01, 1 - cfg.wipeStart))

  return {
    p,
    scale,
    dotProgress,
    lineWipes,
    lineClipPaths,
    showDomText,
    dotsActive,
    quoteMarkOpacity,
    subtitleOpacity,
  }
}

/**
 * Computes individual dot reveal strength & opacity in [0, 1].
 * Dots emerge right-to-left (`base = 1 - globalX`) with `dotJitter`, then
 * fade cleanly right ahead of the slanted solid wipe.
 */
export function computeDotSample(dotProgress, base, rnd, lineWipe, nx, config = DOT_SLOGAN_DEFAULTS) {
  const jitter = config.dotJitter ?? DOT_SLOGAN_DEFAULTS.dotJitter
  const fadeBand = config.fadeBand ?? DOT_SLOGAN_DEFAULTS.fadeBand
  const globalFade = clamp(dotProgress / 0.26)
  const smoothFade = globalFade * globalFade * (3 - 2 * globalFade)
  const threshold = (base * (1 - jitter) + rnd * jitter) * 0.91
  const reveal = easeOutQuad((dotProgress - threshold) / 0.12)
  if (reveal <= 0.001 || smoothFade <= 0.001) return { reveal: 0, alpha: 0 }

  const wipeFade = lineWipe > 0 ? 1 - clamp((lineWipe - nx) / fadeBand) : 1
  const alpha = reveal * smoothFade * wipeFade
  return { reveal, alpha }
}

/**
 * Computes untransformed CSS layout coordinates of `el` relative to `ancestor`,
 * completely immune to CSS `transform: scale(...)` or `skewX(...)` on ancestors.
 */
function layoutBoxRelativeTo(el, ancestor) {
  let left = 0
  let top = 0
  let cur = el
  while (cur && cur !== ancestor) {
    left += cur.offsetLeft
    top += cur.offsetTop
    cur = cur.offsetParent
  }
  return {
    left,
    top,
    width: Math.max(1, el.offsetWidth),
    height: Math.max(1, el.offsetHeight),
  }
}

/**
 * Creates a live Canvas 2D offscreen glyph sampler & batched Path2D renderer
 * for a DOM heading with `[data-slogan-line]` children.
 */
export function createDotMatrixSloganRenderer(canvas, containerEl, lineEls, options = {}) {
  if (!canvas || !containerEl || !lineEls?.length) {
    return { resample() {}, render() {}, clear() {} }
  }

  const cfg = { ...DOT_SLOGAN_DEFAULTS, ...options }
  const ctx = canvas.getContext('2d')
  if (!ctx) return { resample() {}, render() {}, clear() {} }

  const offscreen = document.createElement('canvas')
  const offCtx = offscreen.getContext('2d', { willReadFrequently: true })
  if (!offCtx) return { resample() {}, render() {}, clear() {} }
  let dpr = 1
  let viewW = 1
  let viewH = 1
  let originX = 0
  let originY = 0
  let dots = []
  let lineMetrics = []
  let lastProgress = -1
  let dotColor = options.color || 'rgb(216, 30, 70)'

  const clear = () => {
    if (lastProgress === -1) return
    lastProgress = -1
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
  }

  const resample = () => {
    const w = containerEl.clientWidth
    const h = containerEl.clientHeight
    if (w < 16 || h < 16) return

    dpr = Math.min(2, window.devicePixelRatio || 1)
    viewW = w
    viewH = h
    canvas.width = Math.round(viewW * dpr)
    canvas.height = Math.round(viewH * dpr)
    canvas.style.width = '100%'
    canvas.style.height = '100%'

    const step = viewW < 768 ? cfg.mobileStep : cfg.desktopStep
    const normH = cfg.normHeight
    const padY = cfg.normPadY
    const canvasH = normH + padY * 2

    const headingEl = lineEls[0].parentElement
    const headingBox = headingEl ? layoutBoxRelativeTo(headingEl, containerEl) : { left: 0, top: 0, width: viewW, height: viewH }
    originX = headingBox.left + headingBox.width * 0.5
    originY = headingBox.top + headingBox.height * 0.5

    const measured = lineEls.map((el) => {
      const box = layoutBoxRelativeTo(el, containerEl)
      const cs = getComputedStyle(el)
      return {
        baseline: el.querySelector('.slogan-baseline')?.offsetTop,
        text: el.textContent || '',
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        fontWeight: cs.fontWeight || '400',
        fontFamily: cs.fontFamily || 'Georgia, serif',
        fontSize: parseFloat(cs.fontSize) || 64,
        letterSpacing: cs.letterSpacing || 'normal',
      }
    })

    const minLeft = Math.min(...measured.map((m) => m.left))
    const maxRight = Math.max(...measured.map((m) => m.left + m.width))
    const totalW = Math.max(1, maxRight - minLeft)

    const nextDots = []
    lineMetrics = measured.map((m, lineIndex) => {
      const scaleToNorm = normH / m.height
      const normW = Math.max(40, Math.ceil(m.width * scaleToNorm) + 40)
      offscreen.width = normW
      offscreen.height = canvasH

      offCtx.clearRect(0, 0, normW, canvasH)
      offCtx.fillStyle = '#ffffff'
      offCtx.textAlign = 'center'
      offCtx.textBaseline = m.baseline == null ? 'middle' : 'alphabetic'
      offCtx.font = `${m.fontWeight} ${(m.fontSize * scaleToNorm).toFixed(1)}px ${m.fontFamily}`
      if ('letterSpacing' in offCtx && m.letterSpacing && m.letterSpacing !== 'normal') {
        try {
          offCtx.letterSpacing = `${(parseFloat(m.letterSpacing) * scaleToNorm).toFixed(2)}px`
        } catch {}
      }
      // Map the DOM baseline into the padded sampling canvas before zooming.
      const textY = m.baseline == null ? canvasH * 0.5 : padY + m.baseline * scaleToNorm
      offCtx.fillText(m.text.trim(), normW * 0.5, textY)

      const img = offCtx.getImageData(0, 0, normW, canvasH).data
      const lineLeftFrac = (m.left - minLeft) / totalW
      const lineWidthFrac = m.width / totalW
      const padX = (normW - m.width * scaleToNorm) * 0.5

      for (let y = padY * 0.35; y < canvasH - padY * 0.35; y += step) {
        const py = Math.round(y)
        for (let x = 0; x < normW; x += step) {
          const px = Math.round(x)
          const alpha = img[(py * normW + px) * 4 + 3]
          if (alpha > 110) {
            const nx = (px - padX) / (m.width * scaleToNorm)
            const ny = (py - padY) / normH
            const globalX = clamp(lineLeftFrac + nx * lineWidthFrac)
            nextDots.push({
              line: lineIndex,
              nx,
              ny,
              base: 1 - globalX,
              rnd: dotHash(px, py, lineIndex),
            })
          }
        }
      }

      return {
        left: m.left,
        top: m.top,
        width: m.width,
        height: m.height,
        step,
      }
    })

    dots = nextDots
    lastProgress = -1
  }

  const render = (state, overrideColor) => {
    if (overrideColor) dotColor = overrideColor
    if (!state.dotsActive || !dots.length || !lineMetrics.length) {
      if (lastProgress !== 0) {
        clear()
        lastProgress = 0
      }
      return
    }
    if (!overrideColor && lastProgress >= 0 && Math.abs(state.p - lastProgress) < 0.0005) {
      return
    }

    lastProgress = state.p
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, viewW, viewH)

    const scale = state.scale
    const bucketCount = cfg.alphaBuckets
    const buckets = Array.from({ length: bucketCount }, () => new Path2D())
    const bucketHas = new Uint8Array(bucketCount)

    for (let i = 0; i < dots.length; i++) {
      const d = dots[i]
      const m = lineMetrics[d.line]
      const lineWipe = state.lineWipes[d.line] ?? 0
      // Match the exact slanted clip-path polygon edge at this dot's vertical position
      const wipeEdge = lineWipe > 0
        ? ((100 + cfg.slantPct) * lineWipe - cfg.slantPct * ((d.ny + 0.15) / 1.3)) / 100
        : 0
      const sample = computeDotSample(state.dotProgress, d.base, d.rnd, wipeEdge, d.nx, cfg)
      if (sample.alpha <= 0.02) continue

      const baseX = m.left + d.nx * m.width
      const baseY = m.top + d.ny * m.height
      const sx = originX + (baseX - originX) * scale
      const sy = originY + (baseY - originY) * scale

      // Cull offscreen dots during oversized entrance
      if (sx < -24 || sx > viewW + 24 || sy < -24 || sy > viewH + 24) continue

      const radius = Math.max(0.85, (m.height / cfg.normHeight) * m.step * cfg.dotSize * scale * (0.45 + 0.55 * sample.reveal))
      const bIdx = Math.min(bucketCount - 1, Math.max(0, Math.round(sample.alpha * bucketCount) - 1))
      const path = buckets[bIdx]
      path.moveTo(sx + radius, sy)
      path.arc(sx, sy, radius, 0, Math.PI * 2)
      bucketHas[bIdx] = 1
    }

    ctx.fillStyle = dotColor
    for (let b = 0; b < bucketCount; b++) {
      if (!bucketHas[b]) continue
      ctx.globalAlpha = (b + 1) / bucketCount
      ctx.fill(buckets[b])
    }
    ctx.globalAlpha = 1
  }

  return { resample, render, clear }
}
