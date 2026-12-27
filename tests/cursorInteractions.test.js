import test from 'node:test'
import assert from 'node:assert/strict'
import { computeLetterSquish, computeMagneticOffset } from '../src/utils/cursorInteractions.js'

test('computeLetterSquish peaks at distance 0 and drops smoothly to 0 at radius', () => {
  assert.equal(computeLetterSquish(0, 100), 1)
  assert.equal(computeLetterSquish(100, 100), 0)
  assert.equal(computeLetterSquish(140, 100), 0)
  const near = computeLetterSquish(25, 100)
  const far = computeLetterSquish(75, 100)
  assert.ok(near > far && far > 0 && near < 1)
})

test('computeMagneticOffset pulls smoothly toward cursor and clamps at maxPull', () => {
  const rect = { left: 100, top: 200, width: 120, height: 48 }
  // Dead center -> zero pull
  assert.deepEqual(computeMagneticOffset(160, 224, rect, 10), { x: 0, y: 0 })
  // Right edge -> +maxPull on X
  assert.deepEqual(computeMagneticOffset(220, 224, rect, 10), { x: 10, y: 0 })
  // Far beyond left/top -> clamped cleanly
  const clamped = computeMagneticOffset(0, 0, rect, 9)
  assert.equal(clamped.x, -9)
  assert.ok(clamped.y < 0 && Math.abs(clamped.y) <= 9)
})
