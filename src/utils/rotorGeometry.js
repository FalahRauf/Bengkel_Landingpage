const TAU = Math.PI * 2

export const ROTOR_VIEWBOX_HALF = 1.14
export const ROTOR_PERSPECTIVE_FACTOR = 1.004 * (8 / (8 - 0.095))

/**
 * Computes the rendered screen diameter (in CSS px) of the 3D brake rotor
 * in `src/components/benchScene.js` at rest (`lift = 0`, `dive = 0`, `scale = 1`).
 */
export function computeRotorScreenDiameter(width, height) {
  const safeW = Math.max(1, Number(width) || 1)
  const safeH = Math.max(1, Number(height) || 1)
  const mobile = safeW / safeH < 0.94
  const radius = Math.min(safeW * (mobile ? 0.32 : 0.164), safeH * 0.276)
  return 2 * radius * ROTOR_PERSPECTIVE_FACTOR
}

/**
 * Computes the CSS px width/height of the square SVG element whose viewBox is
 * `[-ROTOR_VIEWBOX_HALF, -ROTOR_VIEWBOX_HALF, 2*ROTOR_VIEWBOX_HALF, 2*ROTOR_VIEWBOX_HALF]`.
 */
export function computeRotorSvgSize(width, height) {
  return computeRotorScreenDiameter(width, height) * ROTOR_VIEWBOX_HALF
}

function fmt(n) {
  return Number(n.toFixed(5))
}

/**
 * Generates deterministic SVG blueprint geometry matching `makeRotor()` in
 * `src/components/benchScene.js`, with Y negated to map Three.js Y-up to SVG Y-down.
 */
export function buildRotorBlueprintData() {
  const ventHoles = []
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 3; j++) {
      const a = ((i + j * 0.24) * TAU) / 24
      const rad = 0.78 + j * 0.077
      ventHoles.push({
        id: `vent-${i}-${j}`,
        cx: fmt(rad * Math.cos(a)),
        cy: fmt(-rad * Math.sin(a)),
        r: 0.023,
      })
    }
  }

  const cutouts = []
  const boltHoles = []
  const bobbins = []
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    const c = Math.cos(a)
    const s = Math.sin(a)
    const rot = (x, y) => `${fmt(x * c - y * s)} ${fmt(-(x * s + y * c))}`

    cutouts.push({
      id: `cutout-${i}`,
      d: [
        `M ${rot(0.39, 0.103)}`,
        `Q ${rot(0.42, 0.064)} ${rot(0.61, 0.12)}`,
        `Q ${rot(0.676, 0.138)} ${rot(0.61, 0.29)}`,
        `Q ${rot(0.55, 0.423)} ${rot(0.43, 0.468)}`,
        `Q ${rot(0.39, 0.487)} ${rot(0.294, 0.293)}`,
        `Q ${rot(0.27, 0.25)} ${rot(0.39, 0.103)}`,
        'Z',
      ].join(' '),
    })

    boltHoles.push({
      id: `bolt-${i}`,
      cx: fmt(0.334 * c),
      cy: fmt(-0.334 * s),
      r: 0.038,
    })

    bobbins.push({
      id: `bobbin-${i}`,
      cx: fmt(0.688 * c),
      cy: fmt(-0.688 * s),
      outerR: 0.078,
      midR: 0.054,
      innerR: 0.03,
    })
  }

  const ticks = []
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    const major = i % 4 === 0
    const r1 = 1.045
    const r2 = major ? 1.095 : 1.072
    ticks.push({
      id: `tick-${i}`,
      x1: fmt(r1 * Math.cos(a)),
      y1: fmt(-r1 * Math.sin(a)),
      x2: fmt(r2 * Math.cos(a)),
      y2: fmt(-r2 * Math.sin(a)),
      major,
    })
  }

  return {
    ventHoles,
    cutouts,
    boltHoles,
    bobbins,
    ticks,
  }
}

/**
 * Computes the next forward CSS clockwise rotation target (in degrees) that locks
 * the 6-fold symmetric SVG rotor blueprint onto the live 3D rotor's Z angle (radians CCW).
 */
export function computeLockTargetAngle(currentDeg, threeRotorZRad = 0) {
  const safeCurrent = Number.isFinite(currentDeg) ? currentDeg : 0
  const safeRad = Number.isFinite(threeRotorZRad) ? threeRotorZRad : 0
  const targetMod = (((-safeRad * 180) / Math.PI) % 60 + 60) % 60
  const currentMod = ((safeCurrent % 60) + 60) % 60
  let delta = targetMod - currentMod
  while (delta < 24) delta += 60
  return safeCurrent + delta
}

/**
 * Parses the 2D rotation angle in degrees [0, 360) from a computed CSS transform string
 * (`matrix(a, b, c, d, tx, ty)` or `matrix3d(...)`).
 */
export function parseMatrixAngleDeg(transformStr) {
  if (!transformStr || transformStr === 'none') return 0
  const match2d = transformStr.match(/^matrix\(([^)]+)\)$/)
  if (match2d) {
    const parts = match2d[1].split(',').map((s) => Number(s.trim()))
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return (((Math.atan2(parts[1], parts[0]) * 180) / Math.PI) % 360 + 360) % 360
    }
  }
  const match3d = transformStr.match(/^matrix3d\(([^)]+)\)$/)
  if (match3d) {
    const parts = match3d[1].split(',').map((s) => Number(s.trim()))
    if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
      return (((Math.atan2(parts[1], parts[0]) * 180) / Math.PI) % 360 + 360) % 360
    }
  }
  return 0
}
