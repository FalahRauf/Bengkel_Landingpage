import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fallToSupport, restingSlope, rotorSupport, supportLevel, toolExit, toolSupport,
} from '../src/utils/benchMotion.js'

test('tools clear the viewport even when dropped on the rotor axis', () => {
  for (const [w, h] of [[3.05, 1.91], [1.56, 3.38]]) {
    for (const [x, y] of [[0, 0], [-0.02, 0.01], [0.4, -0.3], [-0.45, 0.76]]) {
      for (const home of [{ x: 0.81, y: 0.81 }, { x: -0.94, y: -0.7 }, { x: 0.26, y: -0.79 }]) {
        const end = toolExit(x, y, home, 1.84, w, h)
        assert.ok(Math.abs(end.x) > w + 1.64 || Math.abs(end.y) > h + 1.64)
      }
    }
  }
})

test('rotor supports a wrench end even when its centre is outside the disc', () => {
  const support = (x, angle) => rotorSupport(x, 0, angle, 1.32, 0.32, 1)
  assert.equal(support(2.5, Math.PI / 2), 1)
  assert.equal(support(2.5, 0), 0)
  assert.equal(support(-2.5, -Math.PI / 2), 1)
  assert.equal(support(3, Math.PI / 2), 0)
})

test('nuts rise smoothly at the rim and clear an expanding rotor', () => {
  const support = (x, scale = 1) => rotorSupport(x, 0, 0, 0, 0.17, scale)
  assert.equal(support(0), 1)
  assert.equal(support(1.17), 1)
  assert.ok(support(1.21) > support(1.27))
  assert.equal(support(1.36), 0)
  assert.equal(support(1.36, 1.22), 1)
})

test('crossed tools stack in either order and separate when clear', () => {
  const wrench = { x: 0, y: 0, c: 1, s: 0, width: 0.32, length: 1.64, scale: 1 }
  const driver = { x: 0.8, y: 1.2, c: 0, s: 1, width: 0.17, length: 1.27, scale: 1 }
  assert.equal(toolSupport(driver, wrench), 1)
  assert.equal(toolSupport(wrench, driver), 1)
  assert.equal(toolSupport({ ...driver, x: 2 }, wrench), 0)
  assert.equal(toolSupport({ ...driver, scale: 0.25 }, wrench), 0)
})

test('a nut under either end tips the free end of a wrench onto the table', () => {
  for (const side of [-1, 1]) {
    const slices = [-1.5, -1.3, -1.15, 0, 1.15, 1.3, 1.5].map(along => ({
      along, floor: along * side === 1.3 ? 0.18 : 0,
    }))
    const slope = restingSlope(slices, 0)
    const height = supportLevel(slices, slope)
    assert.ok(Math.abs(height - 1.5 * side * slope) < 0.001)
    assert.ok(Math.abs(height + 1.3 * side * slope - 0.18) < 0.001)
    for (const step of [0, 0.3, 0.7, 1]) {
      const tilt = step * slope
      const level = supportLevel(slices, tilt)
      for (const { along, floor } of slices) assert.ok(level + along * tilt >= floor - 1e-8)
    }
  }
})

test('a wrench lies level on the table or on two supports at the same height', () => {
  for (const floor of [0, 0.23]) {
    const slices = [{ along: -1.2, floor }, { along: 0, floor: 0 }, { along: 0.72, floor }]
    assert.equal(restingSlope(slices, 0), 0)
    assert.equal(supportLevel(slices, 0), floor)
  }
})

test('release accelerates downwards and stops at the support even on slow frames', () => {
  const first = fallToSupport(0.5, 0, 0.13, 16)
  const next = fallToSupport(first.height, first.speed, 0.13, 16)
  assert.ok(first.speed < next.speed && first.height > next.height)
  assert.deepEqual(fallToSupport(0.14, 1.7, 0.13, 64), { height: 0.13, speed: 0 })
  assert.deepEqual(fallToSupport(0.13, 0, 0.2, 16), { height: 0.2, speed: 0 })
})

test('a round nut just outside the jaw cannot hold the wrench up by a box corner', () => {
  const jaw = { x: 0, y: 0, c: 1, s: 0, width: 0.29, length: 0.27, scale: 1 }
  const nut = { x: 0.45, y: 0.43, width: 0.17, scale: 1, round: true }
  assert.equal(toolSupport(jaw, nut), 0)
  assert.equal(toolSupport({ ...nut, x: 0.1 }, jaw), 1)
})
