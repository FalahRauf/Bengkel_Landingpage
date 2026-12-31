import test from 'node:test'
import assert from 'node:assert/strict'
import { rotorMarkup } from '../tools/rotorMarkup.js'
import {
  ROTOR_VIEWBOX_HALF,
  buildRotorBlueprintData,
  computeLockTargetAngle,
  computeRotorScreenDiameter,
  computeRotorSvgSize,
  parseMatrixAngleDeg,
} from '../src/utils/rotorGeometry.js'

test('the initial loading screen contains one complete, deterministic rotor', () => {
  const html = rotorMarkup()
  const { ventHoles, bobbins, ticks } = buildRotorBlueprintData()
  assert.equal(html, rotorMarkup())
  assert.equal(html.match(/class="bjm-loader-rotor"/g).length, 1)
  assert.equal(html.match(/class="bjm-stroke-vent"/g).length, ventHoles.length)
  assert.equal(html.match(/class="bjm-stroke-bobbin"/g).length, bobbins.length)
  assert.equal(html.match(/class="bjm-tick-/g).length, ticks.length)
  assert.doesNotMatch(html, /NaN|undefined/)
})

test('buildRotorBlueprintData returns exact rotor geometry counts within viewBox', () => {
  const data = buildRotorBlueprintData()
  assert.equal(data.ventHoles.length, 72)
  assert.equal(data.cutouts.length, 6)
  assert.equal(data.boltHoles.length, 6)
  assert.equal(data.bobbins.length, 6)
  assert.equal(data.ticks.length, 24)

  for (const hole of data.ventHoles) {
    assert.ok(Number.isFinite(hole.cx) && Number.isFinite(hole.cy))
    assert.ok(Math.hypot(hole.cx, hole.cy) + hole.r <= ROTOR_VIEWBOX_HALF)
  }

  for (const bolt of data.boltHoles) {
    assert.ok(Number.isFinite(bolt.cx) && Number.isFinite(bolt.cy))
    assert.equal(bolt.r, 0.038)
  }

  for (const bob of data.bobbins) {
    assert.ok(Math.hypot(bob.cx, bob.cy) + bob.outerR <= ROTOR_VIEWBOX_HALF)
    assert.equal(bob.outerR, 0.078)
    assert.equal(bob.midR, 0.054)
    assert.equal(bob.innerR, 0.03)
  }

  for (const cutout of data.cutouts) {
    assert.ok(cutout.d.startsWith('M ') && cutout.d.endsWith(' Z'))
    assert.equal(cutout.d.includes('NaN'), false)
  }

  for (const tick of data.ticks) {
    assert.ok(Math.hypot(tick.x2, tick.y2) <= ROTOR_VIEWBOX_HALF)
  }
})

test('computeRotorScreenDiameter matches desktop and mobile benchScene formulas', () => {
  const expectedFactor = 1.004 * (8 / (8 - 0.095))
  const desktop = computeRotorScreenDiameter(1440, 900)
  const expectedDesktop = 2 * Math.min(1440 * 0.164, 900 * 0.276) * expectedFactor
  assert.ok(Math.abs(desktop - expectedDesktop) < 1e-9)

  const mobile = computeRotorScreenDiameter(390, 844)
  const expectedMobile = 2 * Math.min(390 * 0.32, 844 * 0.276) * expectedFactor
  assert.ok(Math.abs(mobile - expectedMobile) < 1e-9)

  assert.ok(Math.abs(computeRotorSvgSize(1440, 900) - desktop * ROTOR_VIEWBOX_HALF) < 1e-9)
})

test('computeLockTargetAngle advances smoothly in [24, 84) deg and matches modulo 60', () => {
  const cases = [
    [0, 0],
    [135, -0.46],
    [358.2, 0.75],
    [720.5, -1.2],
    [41, Math.PI / 6],
    [-12, -Math.PI / 3],
  ]

  for (const [deg, rad] of cases) {
    const next = computeLockTargetAngle(deg, rad)
    const delta = next - deg
    assert.ok(delta >= 24 && delta < 84, `expected delta in [24, 84), got ${delta}`)

    const expectedMod = (((-rad * 180) / Math.PI) % 60 + 60) % 60
    const actualMod = ((next % 60) + 60) % 60
    const diff = Math.min(Math.abs(actualMod - expectedMod), 60 - Math.abs(actualMod - expectedMod))
    assert.ok(diff < 1e-9, `expected mod diff < 1e-9, got ${diff}`)
  }
})

test('parseMatrixAngleDeg parses CSS matrix transforms into [0, 360)', () => {
  assert.equal(parseMatrixAngleDeg('none'), 0)
  assert.equal(parseMatrixAngleDeg(''), 0)
  assert.equal(parseMatrixAngleDeg('invalid'), 0)
  assert.ok(Math.abs(parseMatrixAngleDeg('matrix(0, 1, -1, 0, 0, 0)') - 90) < 1e-6)
  assert.ok(Math.abs(parseMatrixAngleDeg('matrix(-1, 0, 0, -1, 0, 0)') - 180) < 1e-6)
  assert.ok(Math.abs(parseMatrixAngleDeg('matrix(0.5, -0.8660254, 0.8660254, 0.5, 0, 0)') - 300) < 1e-4)
  assert.ok(Math.abs(parseMatrixAngleDeg('matrix3d(0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)') - 90) < 1e-6)
})
