import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeDotSample,
  computeDotSloganState,
  dotHash,
} from '../src/utils/dotMatrixSlogan.js'

test('computeDotSloganState starts scaled up in pure dot-matrix mode then diagonally wipes line-by-line', () => {
  const initial = computeDotSloganState(0, 2)
  assert.ok(initial.scale > 1.4)
  assert.equal(initial.showDomText, false)
  assert.equal(initial.dotsActive, false)
  assert.deepEqual(initial.lineWipes, [0, 0])

  const dotsOnly = computeDotSloganState(0.35, 2)
  assert.equal(dotsOnly.showDomText, false)
  assert.equal(dotsOnly.dotsActive, true)
  assert.ok(dotsOnly.dotProgress > 0.5)
  assert.ok(dotsOnly.scale < initial.scale && dotsOnly.scale > 1)

  const lineOneMidWipe = computeDotSloganState(0.65, 2)
  assert.equal(lineOneMidWipe.showDomText, true)
  assert.equal(lineOneMidWipe.dotsActive, true)
  assert.ok(lineOneMidWipe.lineWipes[0] > 0.35 && lineOneMidWipe.lineWipes[0] < 0.7)
  assert.equal(lineOneMidWipe.lineWipes[1], 0)
  assert.ok(lineOneMidWipe.lineClipPaths[0].startsWith('polygon(0 -15%'))

  const done = computeDotSloganState(1, 2)
  assert.equal(done.scale, 1)
  assert.equal(done.showDomText, true)
  assert.equal(done.dotsActive, false)
  assert.deepEqual(done.lineClipPaths, ['none', 'none'])
  assert.equal(done.subtitleOpacity, 1)
})

test('computeDotSample emerges right-to-left and fades out ahead of the slanted solid wipe', () => {
  const rightDot = computeDotSample(0.25, 0.08, 0.2, 0, 0.92)
  const leftDot = computeDotSample(0.25, 0.88, 0.2, 0, 0.12)
  assert.ok(rightDot.alpha > leftDot.alpha, 'Right-side dots (smaller base) must appear before left-side dots')

  const aheadOfWipe = computeDotSample(1, 0.2, 0.5, 0.4, 0.7)
  const behindWipe = computeDotSample(1, 0.2, 0.5, 0.4, 0.2)
  assert.equal(aheadOfWipe.alpha, 1)
  assert.equal(behindWipe.alpha, 0)
})

test('dotHash is deterministic and bounded in [0, 1)', () => {
  const a = dotHash(12, 34, 0)
  const b = dotHash(12, 34, 0)
  assert.equal(a, b)
  assert.ok(a >= 0 && a < 1)
})
