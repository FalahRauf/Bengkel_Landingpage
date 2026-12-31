import { MathUtils } from 'three'

// Coordinates are fractions of the viewport's half-width and half-height.
// A tool dropped on the axle still needs a destination outside the frame.
export function toolExit(x, y, home, extent, w, h) {
  const centered = Math.max(Math.abs(x), Math.abs(y)) < 0.12
  const dx = centered ? home.x : x
  const dy = centered ? home.y : y
  if (Math.abs(dx) > Math.abs(dy)) {
    return { x: Math.sign(dx) * (w + extent), y: y * h }
  }
  return { x: x * w, y: Math.sign(dy) * (h + extent) }
}

// Distance from the rotor axis to the nearest point along the tool, including
// its ends. Start raising it just before the silhouettes meet.
export function rotorSupport(x, y, angle, halfLength, radius, rotorScale) {
  const s = Math.sin(angle), c = Math.cos(angle)
  const along = MathUtils.clamp(y * c - x * s, -halfLength, halfLength)
  const distance = Math.hypot(x + along * s, y - along * c)
  const edge = 1.01 * rotorScale + radius
  return 1 - MathUtils.smoothstep(distance, edge, edge + 0.14)
}

// Separating axes of two oriented tool footprints. A small margin softens the
// change of height as the top tool slides off the edge of the lower one.
export function toolSupport(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y
  if (a.round || b.round) {
    const box = a.round ? b : a
    const nut = a.round ? a : b
    const side = Math.max(0, Math.abs(dx * box.c + dy * box.s) - box.width * box.scale)
    const end = Math.max(0, Math.abs(dy * box.c - dx * box.s) - box.length * box.scale)
    const gap = (box.round ? Math.hypot(dx, dy) - box.width * box.scale : Math.hypot(side, end))
      - nut.width * nut.scale
    return 1 - MathUtils.smoothstep(gap, 0, 0.025)
  }
  const c = Math.abs(a.c * b.c + a.s * b.s)
  const s = Math.abs(a.c * b.s - a.s * b.c)
  const gap = Math.max(
    Math.abs(dx * a.c + dy * a.s) - a.width * a.scale - (b.width * c + b.length * s) * b.scale,
    Math.abs(dy * a.c - dx * a.s) - a.length * a.scale - (b.length * c + b.width * s) * b.scale,
    Math.abs(dx * b.c + dy * b.s) - b.width * b.scale - (a.width * c + a.length * s) * a.scale,
    Math.abs(dy * b.c - dx * b.s) - b.length * b.scale - (a.length * c + a.width * s) * a.scale,
  )
  return 1 - MathUtils.smoothstep(gap, 0, 0.08)
}

// A rigid tool rests on the line that clears every support while putting
// its centre of mass as low as possible. Slices run from one end to the other.
export function restingSlope(slices, massCentre) {
  if (slices.length < 2) return 0
  let low = -0.45, high = 0.45
  for (let i = 0; i < 13; i++) {
    const slope = (low + high) / 2
    let highest = -Infinity, pivot = 0
    for (const { along, floor } of slices) {
      const height = floor - along * slope
      if (height > highest) {
        highest = height
        pivot = along
      }
    }
    if (pivot === massCentre) return slope
    if (pivot < massCentre) high = slope
    else low = slope
  }
  return Math.abs(low + high) < 0.0003 ? 0 : (low + high) / 2
}

// Even before the tool finishes tipping, its underside must clear every stop.
export function supportLevel(slices, slope) {
  let level = -Infinity
  for (const { along, floor } of slices) {
    level = Math.max(level, floor - slope * along)
  }
  return level
}

export function fallToSupport(height, speed, floor, dt) {
  const seconds = Math.max(0, Math.min(dt, 64)) / 1000
  const gravity = 18
  const next = height - seconds * (speed + 0.5 * gravity * seconds)
  if (next <= floor) return { height: floor, speed: 0 }
  return { height: next, speed: speed + gravity * seconds }
}
