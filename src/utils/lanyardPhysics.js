/**
 * Pure physics & viewport-canvas layout helpers for LanyardBadge.
 */

export function integrate(pts, dt, gravity, damping) {
  for (const p of pts) {
    if (!p.w) continue
    const vx = (p.x - p.px) * damping
    const vy = (p.y - p.py) * damping
    p.px = p.x
    p.py = p.y
    p.x += vx
    p.y += vy + gravity * dt * dt
  }
}

export function solve(pts, links, iterations) {
  for (let k = 0; k < iterations; k++) {
    for (const [i, j, rest] of links) {
      const a = pts[i]
      const b = pts[j]
      const ws = a.w + b.w
      if (!ws) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1e-6
      const f = (d - rest) / (d * ws)
      a.x += dx * f * a.w
      a.y += dy * f * a.w
      b.x -= dx * f * b.w
      b.y -= dy * f * b.w
    }
  }
}

export function spinStep(s, target, dt, drive) {
  const clampedDrive = Math.max(-28, Math.min(28, drive))
  s.v += (-(s.a - target) * 18 - s.v * 3.2 + clampedDrive) * dt
  s.a += s.v * dt
}

export function clampPointVelocities(pts, maxStepSpeed) {
  if (!Number.isFinite(maxStepSpeed) || maxStepSpeed <= 0) return
  for (const p of pts) {
    if (!p.w) continue
    const dx = p.x - p.px
    const dy = p.y - p.py
    const spd = Math.hypot(dx, dy)
    if (spd > maxStepSpeed) {
      const s = maxStepSpeed / spd
      p.px = p.x - dx * s
      p.py = p.y - dy * s
    }
  }
}

export function computeCanvasBounds({
  rootWidth,
  rootHeight,
  rootLeft,
  viewportWidth,
  viewportHeight,
  stageAbove = 0,
  stageBelow = 0,
  dpr = 1,
  maxBackingDim = 4096,
}) {
  const W = Math.max(1, Math.round(rootWidth))
  const H = Math.max(1, Math.round(rootHeight))
  const docW = Math.max(W, Math.round(viewportWidth || W))
  const vpH = Math.max(H, Math.round(viewportHeight || H))

  const padL = Math.max(0, Math.floor(rootLeft || 0))
  const padR = Math.max(0, Math.floor(docW - padL - W))
  const padT = Math.max(Math.ceil(stageAbove) + 40, Math.ceil(vpH * 0.9), 360)
  const padB = Math.max(Math.ceil(stageBelow) + 40, Math.ceil(vpH * 0.9), 520)

  const canvasW = padL + W + padR
  const canvasH = padT + H + padB
  const baseDpr = Math.min(Math.max(1, dpr || 1), 1.5)
  const canvasDpr = Math.min(baseDpr, maxBackingDim / Math.max(1, canvasW, canvasH))

  return { padL, padR, padT, padB, canvasW, canvasH, canvasDpr }
}

export function swingAngle(top, bottom) {
  return Math.atan2(bottom.x - top.x, bottom.y - top.y)
}
