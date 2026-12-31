export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

export const smoothstep = (v) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}

/**
 * Computes normalized animation channels for the Collage Slide-In + Center Zoom stage.
 * @param {number} progress - Scroll progress in [0, 1]
 */
export function computeCollageFrame(progress) {
  const p = clamp(progress)
  const enter = smoothstep(p / 0.34)
  const zoom = smoothstep((p - 0.36) / 0.48)
  const titleOut = smoothstep((p - 0.58) / 0.14)
  const subtitleIn = smoothstep((p - 0.68) / 0.16)
  return { p, enter, zoom, titleOut, subtitleIn }
}

// Keep the opening words visible and leave a pause before the scooter arrives.
export function revealedWords(progress, count) {
  const first = Math.min(5, count + 2)
  return first + (count + 2 - first) * clamp(progress / 0.88)
}

/**
 * Damped harmonic spring oscillator for scroll-velocity jelly ("jiggly") frame motion.
 * Anchored cleanly at 0 when idle; oscillates and settles smoothly after scroll impulses.
 */
export function stepJiggleSpring(pos, vel, dtSec, stiffness = 210, damping = 11.5) {
  const dt = Math.min(0.033, Math.max(0.001, dtSec))
  const accel = -stiffness * pos - damping * vel
  const nextVel = vel + accel * dt
  const nextPos = pos + nextVel * dt
  if (Math.abs(nextPos) < 0.0006 && Math.abs(nextVel) < 0.0006) {
    return { pos: 0, vel: 0, settled: true }
  }
  return {
    pos: Math.max(-1.35, Math.min(1.35, nextPos)),
    vel: Math.max(-18, Math.min(18, nextVel)),
    settled: false,
  }
}
