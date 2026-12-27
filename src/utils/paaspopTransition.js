/**
 * Reverse-engineered scroll kinematics from paaspop.nl:
 * 1. Multi-arch convex scalloped curtain (`shutter-scroll-transition.js` / `Ts()`):
 *    Dynamic `clip-path: polygon(...)` rising from bottom to top with 8 domes on
 *    desktop (4 + lateral drift on mobile), per-fold bounce lag, uneven arch
 *    widths, and a traveling sine sway.
 * 2. Opposing vertical photo wall (`line-up.js`):
 *    Alternating DOWN / UP columns at staggered paces (`1.00 / 0.90 / 0.84 / 0.94`)
 *    with half-card vertical stagger on UP lanes and smooth pointer vertical sway.
 */

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

export const smoothstep = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}

export const SCALLOP_DEFAULTS = {
  uneven: 0.02,
  depth: 0.34,
  bounce: 0.4,
  swings: 1.75,
  lag: 0.12,
  sway: 0.035,
  step: 10,
}

export const WALL_COLUMNS_DESKTOP = [
  { id: 'col-1', pace: 1.0, direction: 1 },
  { id: 'col-2', pace: 0.9, direction: -1 },
  { id: 'col-3', pace: 0.84, direction: 1 },
  { id: 'col-4', pace: 0.94, direction: -1 },
]

export const WALL_COLUMNS_COMPACT = [
  { id: 'col-1', pace: 0.96, direction: 1 },
  { id: 'col-2', pace: 0.86, direction: -1 },
]

/**
 * Creates a reusable scalloped-curtain clip-path generator matching paaspop.nl's
 * `shutter-scroll-transition` geometry.
 *
 * The returned polygon keeps the upper portion of the outgoing slide visible and
 * carves rising upward-bulging convex circular domes along its bottom hem,
 * revealing the incoming bright slide rising underneath.
 */
export function createScallopClipper({
  width,
  height,
  folds = 8,
  drift = 0,
  invert = false,
  uneven = SCALLOP_DEFAULTS.uneven,
  depth = SCALLOP_DEFAULTS.depth,
  bounce = SCALLOP_DEFAULTS.bounce,
  swings = SCALLOP_DEFAULTS.swings,
  lag = SCALLOP_DEFAULTS.lag,
  sway = SCALLOP_DEFAULTS.sway,
  step = SCALLOP_DEFAULTS.step,
} = {}) {
  const safeW = Math.max(1, Number(width) || 1440)
  const safeH = Math.max(1, Number(height) || 900)
  const safeFolds = Math.max(2, Math.round(folds))
  const safeDrift = Number(drift) || 0

  const baseDepth = (depth * safeW) / safeFolds / safeH
  const maxDepth = baseDepth * (1 + bounce)
  const samples = Math.max(8, Math.min(26, Math.ceil(safeW / safeFolds / Math.max(3, step))))

  // Precompute cosine-spaced T in [-1, 1] and circular dome profile sqrt(1 - T^2)
  const archT = new Float64Array(samples + 1)
  const archProfile = new Float64Array(samples + 1)
  for (let u = 0; u <= samples; u++) {
    const t = -Math.cos((Math.PI * u) / samples)
    archT[u] = t
    archProfile[u] = Math.sqrt(Math.max(0, 1 - t * t))
  }

  const warpEdge = (c) => c + uneven * Math.sin(2 * Math.PI * 1.5 * c)

  return function getScallopClipPath(rawProgress, offsetY = 0) {
    const p = clamp(rawProgress)
    if (p <= 0.0005) return 'none'
    if (p >= 0.9995) return 'polygon(0px 0px)'

    const points = []
    const shift = safeDrift * p
    const startFold = Math.floor(-shift) - 1
    const endFold = Math.ceil(safeFolds - shift) + 1
    const baseHem = invert ? (1 + maxDepth) * p : (1 + maxDepth) * p - maxDepth
    const swayEnvelope = sway * Math.sin(Math.PI * p)

    for (let fold = startFold; fold <= endFold; fold++) {
      const leftNorm = warpEdge((fold + shift) / safeFolds)
      const rightNorm = warpEdge((fold + 1 + shift) / safeFolds)
      if (rightNorm < -0.02 || leftNorm > 1.02) continue

      const bounceFactor = 1 + bounce * Math.sin(2 * Math.PI * (swings * p - lag * fold))
      const foldDepth = baseDepth * bounceFactor
      const span = rightNorm - leftNorm

      const startU = points.length > 0 ? 1 : 0
      for (let u = startU; u <= samples; u++) {
        const frac = (archT[u] + 1) * 0.5
        const s = leftNorm + span * frac
        if (s < -0.04 || s > 1.04) continue

        const dome = foldDepth * archProfile[u]
        const swayWave = swayEnvelope * Math.sin(2 * Math.PI * (0.6 * s - 0.5 * p))
        const hem = invert ? baseHem + swayWave - dome : baseHem + swayWave + dome
        const x = s * (safeW + 2) - 1
        const y = offsetY + safeH * (1 - hem)
        points.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`)
      }
    }

    if (points.length < 2) return 'none'
    return `polygon(${points.join(', ')}, ${(safeW + 1).toFixed(1)}px -1px, -1px -1px)`
  }
}

/**
 * Exact paaspop.nl opposing photo-wall lane offset calculation.
 * Odd columns (`direction = +1`) sweep DOWN from above the viewport;
 * Even columns (`direction = -1`) sweep UP from below with a half-card stagger.
 */
export function computePhotoWallColumnY({
  progress,
  viewportH,
  laneH,
  cardH = 360,
  pace = 1,
  direction = 1,
  swayPx = 0,
}) {
  const safePace = Math.max(0.2, pace)
  const way = 0.5 + (clamp(progress) - 0.5) / safePace
  const centered = (viewportH - laneH) * 0.5
  if (direction >= 0) {
    return centered + (way - 0.5) * (viewportH + laneH) + swayPx
  }
  const stagger = cardH * 0.5
  return centered + stagger * 0.5 - (way - 0.5) * (viewportH + laneH + stagger) + swayPx
}

/**
 * Computes normalized stage channels for the WorkshopGalleryWall section.
 * Section scroll span `p` in [0, 1]:
 * - [0.00, 0.22]: Revealed behind Hero's rising Scalloped Curtain #1 (title arrives)
 * - [0.14, 0.84]: 4-column opposing UP/DOWN workshop photo parade
 * - [0.24, 0.52]: Bright coral-rose backdrop warms into sunlit apricot-ivory (`warmShift`)
 * - [0.80, 1.00]: Closing Scalloped Curtain #2 rises cleanly into #tentang-bengkel
 */
export function computePhotoWallFrame(scrollProgress) {
  const p = clamp(scrollProgress)
  const titleIn = smoothstep((p - 0.04) / 0.14)
  const titleRecede = smoothstep((p - 0.22) / 0.13)
  const headlineOpacity = clamp(titleIn * (1 - titleRecede))
  const headlineScale = 0.94 + 0.06 * titleIn - 0.05 * titleRecede
  const wallProgress = clamp((p - 0.08) / 0.74)
  const warmShift = smoothstep((p - 0.24) / 0.28)
  const exitShutter = p >= 0.9999 ? 1 : clamp((p - 0.75) / 0.25)
  const swayEnvelope = smoothstep((wallProgress - 0.05) / 0.12) * (1 - smoothstep((wallProgress - 0.88) / 0.12))

  return {
    p,
    titleIn,
    headlineOpacity,
    headlineScale,
    wallProgress,
    warmShift,
    exitShutter,
    swayEnvelope,
  }
}
