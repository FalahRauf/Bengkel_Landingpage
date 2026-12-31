/**
 * Hydraulic Bay & Piston Gate — Mechanical slide transition kinematics
 * for Berkah Jaya Motor Purwokerto.
 *
 * Motion verb: clamp, shear & lock.
 * Pure GPU clip-path + transform math (zero layout reads, zero blur paint).
 */

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

/** Weighty hydraulic ease-in-out cubic */
export function easeHydraulic(raw) {
  const t = clamp(raw)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/** Crisp mechanical deceleration for locking trims */
export function easeMechanicalOut(raw) {
  const t = clamp(raw)
  return 1 - Math.pow(1 - t, 3)
}

/**
 * Transition 1 (Slogan -> Workshop Gallery Wall):
 * Staggered vertical steel shutter louvers lifting left-to-right.
 * Produces a single non-self-intersecting CSS polygon (2*N + 2 vertices)
 * plus per-blade lip positions for razor-thin crimson mechanical seams.
 */
export function createSteelLouversClipper({
  width = 1440,
  height = 900,
  blades = 6,
  stagger = 0.36,
} = {}) {
  const safeW = Math.max(1, Number(width) || 1440)
  const safeH = Math.max(1, Number(height) || 900)
  const count = Math.max(2, Math.round(blades))
  const span = clamp(Number(stagger) || 0.36, 0.05, 0.72)
  const travel = 1 - span

  function getBladeStates(rawProgress) {
    const p = clamp(rawProgress)
    const states = []
    for (let i = 0; i < count; i++) {
      const delay = count > 1 ? (i / (count - 1)) * span : 0
      const localP = clamp((p - delay) / travel)
      const lift = easeHydraulic(localP)
      const yPx = safeH * (1 - lift)
      const active = lift > 0.004 && lift < 0.996
      states.push({
        index: i,
        lift,
        yPx,
        active,
        seamOpacity: active
          ? clamp(Math.min(lift / 0.08, (1 - lift) / 0.1, 1))
          : 0,
      })
    }
    return states
  }

  function getClipPath(rawProgress) {
    const p = clamp(rawProgress)
    if (p <= 0.0005) return 'none'
    if (p >= 0.9995) return 'polygon(0px 0px)'

    const states = getBladeStates(p)
    const pts = [`-1.0px -1.0px`, `${(safeW + 1).toFixed(1)}px -1.0px`]

    for (let i = count - 1; i >= 0; i--) {
      const xRight = i === count - 1 ? safeW + 1 : ((i + 1) / count) * safeW
      const xLeft = i === 0 ? -1 : (i / count) * safeW
      const y = states[i].lift >= 0.999 ? -1 : states[i].lift <= 0.001 ? safeH + 1 : states[i].yPx
      pts.push(`${xRight.toFixed(1)}px ${y.toFixed(1)}px`)
      pts.push(`${xLeft.toFixed(1)}px ${y.toFixed(1)}px`)
    }

    return `polygon(${pts.join(', ')})`
  }

  return { count, getClipPath, getBladeStates }
}

/**
 * Transition 2 (Workshop Gallery Wall -> Workshop Story):
 * 14-degree diagonal mechanic shear wipe slicing upward from bottom-right
 * to top-left with exact angle preservation at every corner intersection.
 */
export function createDiagonalShearClipper({
  width = 1440,
  height = 900,
  angleDeg = 14,
} = {}) {
  const safeW = Math.max(1, Number(width) || 1440)
  const safeH = Math.max(1, Number(height) || 900)
  const rad = (clamp(Number(angleDeg) || 14, 4, 32) * Math.PI) / 180
  const slantPx = Math.min(safeH * 0.42, Math.tan(rad) * safeW)
  const effectiveAngleDeg = (Math.atan2(slantPx, safeW) * 180) / Math.PI
  const travel = safeH + slantPx
  const diagLen = Math.hypot(safeW, slantPx)

  function getEdgeState(rawProgress) {
    const p = clamp(rawProgress)
    const eased = easeHydraulic(p)
    const yR = safeH - eased * travel
    const yL = yR + slantPx
    const active = p > 0.002 && p < 0.996
    const opacity = active ? clamp(Math.min(p / 0.06, (1 - p) / 0.08, 1)) : 0
    return {
      active,
      yL,
      yR,
      centerX: safeW * 0.5,
      centerY: (yL + yR) * 0.5,
      angleDeg: -effectiveAngleDeg,
      lengthPx: diagLen + 24,
      opacity,
    }
  }

  function getClipPath(rawProgress) {
    const p = clamp(rawProgress)
    if (p <= 0.0005) return 'none'
    if (p >= 0.9995) return 'polygon(0px 0px)'

    const { yL, yR } = getEdgeState(p)
    const pts = [`-1.0px -1.0px`]

    if (yR <= -1) {
      // Line crosses top edge (y = -1)
      const xTop = clamp((yL + 1) / slantPx, 0, 1) * safeW
      pts.push(`${xTop.toFixed(1)}px -1.0px`)
    } else {
      pts.push(`${(safeW + 1).toFixed(1)}px -1.0px`)
      pts.push(`${(safeW + 1).toFixed(1)}px ${Math.min(safeH + 1, yR).toFixed(1)}px`)
    }

    if (yL >= safeH + 1) {
      // Line crosses bottom edge (y = safeH + 1)
      const xBot = clamp((yL - (safeH + 1)) / slantPx, 0, 1) * safeW
      pts.push(`${xBot.toFixed(1)}px ${(safeH + 1).toFixed(1)}px`)
      pts.push(`-1.0px ${(safeH + 1).toFixed(1)}px`)
    } else {
      pts.push(`-1.0px ${Math.max(-1, yL).toFixed(1)}px`)
    }

    return `polygon(${pts.join(', ')})`
  }

  return { effectiveAngleDeg, getClipPath, getEdgeState }
}

/**
 * Transition 3 (Workshop Story -> 3D Motorcycle Anatomy):
 * Dual hydraulic bay doors parting symmetrically from the vertical center
 * using percentage `polygon(evenodd, ...)`, zero layout reads, 100% height-independent.
 */
export function createHydraulicBayDoors() {
  function getDoorState(rawProgress) {
    const p = clamp(rawProgress)
    if (p <= 0.0005) {
      return { open: 0, leftPct: 50, rightPct: 50, active: false, seamOpacity: 0 }
    }
    if (p >= 0.9995) {
      return { open: 1, leftPct: 0, rightPct: 100, active: false, seamOpacity: 0 }
    }
    // Crisp mechanical unlatch snap (first 8% cracks open 2.5%) then weighty hydraulic slide
    const crack = 0.025 * clamp(p / 0.08)
    const open = clamp(crack + 0.975 * easeHydraulic(p))
    const leftPct = (0.5 - 0.5 * open) * 100
    const rightPct = (0.5 + 0.5 * open) * 100
    const seamOpacity = clamp(Math.min(p / 0.04, (1 - p) / 0.09, 1))
    return {
      open,
      leftPct,
      rightPct,
      active: true,
      seamOpacity,
    }
  }

  function getClipPath(rawProgress) {
    const p = clamp(rawProgress)
    if (p <= 0.0005) return 'none'
    if (p >= 0.9995) return 'polygon(0px 0px)'

    const { leftPct, rightPct } = getDoorState(p)
    const l = leftPct.toFixed(3)
    const r = rightPct.toFixed(3)
    return `polygon(evenodd, 0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ${l}% 0%, ${l}% 100%, ${r}% 100%, ${r}% 0%, ${l}% 0%)`
  }

  return { getClipPath, getDoorState }
}

/**
 * Transition 4 (Anatomy -> Oil -> Estimator -> Info):
 * Scroll-linked chapter deck entry & hydraulic recession metrics.
 */
export function computeChapterDeckMetrics({ rectTop, rectBottom, viewportH }) {
  const vh = Math.max(1, Number(viewportH) || 900)
  // Top caliper rail draws across as section enters bottom of viewport up to upper quarter
  const enterProgress = easeMechanicalOut(clamp((vh * 0.96 - rectTop) / (vh * 0.72)))
  // Departing chapter dims subtly as its bottom rises through the viewport
  const recedeProgress = easeHydraulic(clamp((vh * 0.92 - rectBottom) / (vh * 0.78)))
  return { enterProgress, recedeProgress }
}
