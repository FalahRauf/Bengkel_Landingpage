/**
 * Continuous enamel color interpolation for the #cek-oli radial gauge.
 * Transitions smoothly from forest green (0%) through leaf green, golden olive,
 * amber, and vermilion into crimson red (100%) with zero abrupt jumps.
 */

const STOPS = [
  { t: 0.0, colors: ['#166534', '#22864d', '#74c69d'] },
  { t: 0.35, colors: ['#2f7a2d', '#4b9637', '#95cf7c'] },
  { t: 0.62, colors: ['#857b17', '#a6961f', '#d8cc6a'] },
  { t: 0.8, colors: ['#b45309', '#d97706', '#f0c475'] },
  { t: 0.92, colors: ['#c2410c', '#dc4f1e', '#f0a384'] },
  { t: 1.0, colors: ['#b91c1c', '#dc2626', '#f09a9a'] },
]

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function lerpHex(a, b, f) {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  return rgbToHex(ar + (br - ar) * f, ag + (bg - ag) * f, ab + (bb - ab) * f)
}

export function getWearRingColors(ratio) {
  const clamped = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0

  let lo = STOPS[0]
  let hi = STOPS[STOPS.length - 1]
  for (let i = 0; i < STOPS.length - 1; i++) {
    if (clamped >= STOPS[i].t && clamped <= STOPS[i + 1].t) {
      lo = STOPS[i]
      hi = STOPS[i + 1]
      break
    }
  }

  const span = hi.t - lo.t
  const f = span > 0 ? (clamped - lo.t) / span : 0
  return {
    top: lerpHex(lo.colors[0], hi.colors[0], f),
    mid: lerpHex(lo.colors[1], hi.colors[1], f),
    tail: lerpHex(lo.colors[2], hi.colors[2], f),
  }
}
