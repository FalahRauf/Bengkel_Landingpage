import test from 'node:test'
import assert from 'node:assert/strict'
import {
  clampPointVelocities,
  computeCanvasBounds,
  integrate,
  solve,
  spinStep,
  swingAngle,
} from '../src/utils/lanyardPhysics.js'

test('computeCanvasBounds spans full viewport width without horizontal overflow and caps GPU backing dimensions', () => {
  const desktop = computeCanvasBounds({
    rootWidth: 677,
    rootHeight: 612,
    rootLeft: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
    stageAbove: 189,
    stageBelow: 747,
    dpr: 2,
  })
  assert.equal(desktop.padL, 0)
  assert.equal(desktop.padR, 763)
  assert.equal(desktop.canvasW, 1440)
  assert.ok(desktop.padT >= 810)
  assert.ok(desktop.padB >= 810)
  assert.equal(desktop.canvasDpr, 1.5)
  assert.ok(Math.round(desktop.canvasW * desktop.canvasDpr) <= 4096)
  assert.ok(Math.round(desktop.canvasH * desktop.canvasDpr) <= 4096)

  const ultrawide = computeCanvasBounds({
    rootWidth: 900,
    rootHeight: 700,
    rootLeft: 200,
    viewportWidth: 3840,
    viewportHeight: 2160,
    stageAbove: 220,
    stageBelow: 1400,
    dpr: 2,
  })
  assert.equal(ultrawide.canvasW, 3840)
  assert.ok(Math.round(ultrawide.canvasW * ultrawide.canvasDpr) <= 4096)
  assert.ok(Math.round(ultrawide.canvasH * ultrawide.canvasDpr) <= 4096)
})

test('clampPointVelocities caps extreme rebound velocity while leaving anchors and gentle swings untouched', () => {
  const pts = [
    { x: 100, y: 0, px: 0, py: 0, w: 0 }, // pinned anchor
    { x: 500, y: 300, px: 100, py: 0, w: 1 }, // speed = 500 -> capped to 34
    { x: 20, y: 15, px: 10, py: 10, w: 1 }, // speed = ~11.18 -> untouched
  ]
  clampPointVelocities(pts, 34)

  assert.equal(pts[0].px, 0)
  assert.equal(pts[0].py, 0)

  const cappedSpeed = Math.hypot(pts[1].x - pts[1].px, pts[1].y - pts[1].py)
  assert.ok(Math.abs(cappedSpeed - 34) < 1e-6)
  assert.equal(pts[1].x, 500)
  assert.equal(pts[1].y, 300)

  assert.equal(pts[2].px, 10)
  assert.equal(pts[2].py, 10)
})

test('Verlet integrate + solve + spinStep remain bounded after an extreme cross-screen drag release', () => {
  const pts = [
    { x: 200, y: 0, px: 200, py: 0, w: 0 },
    { x: 1200, y: 500, px: 1200, py: 500, w: 0.8 },
    { x: 1200, y: 760, px: 1200, py: 760, w: 0.28 },
  ]
  const links = [
    [0, 1, 180],
    [1, 2, 260],
  ]
  const spin = { a: 0, v: 0 }

  for (let i = 0; i < 120; i++) {
    integrate(pts, 1 / 60, 2400, 0.984)
    solve(pts, links, 8)
    clampPointVelocities(pts, 34)
    const vx = (pts[2].x - pts[2].px) * 60
    spinStep(spin, 0, 1 / 60, vx * 0.028)
    assert.ok(Number.isFinite(pts[1].x) && Number.isFinite(pts[1].y))
    assert.ok(Number.isFinite(spin.a) && Number.isFinite(spin.v))
  }

  assert.ok(Math.abs(swingAngle(pts[1], pts[2])) <= Math.PI)
})
