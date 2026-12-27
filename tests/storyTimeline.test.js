import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeCollageFrame,
  revealedWords,
  stepJiggleSpring,
} from '../src/utils/storyTimeline.js'

test('computeCollageFrame slides tiles in first, then zooms and swaps headline smoothly', () => {
  const start = computeCollageFrame(0)
  assert.equal(start.enter, 0)
  assert.equal(start.zoom, 0)

  const entered = computeCollageFrame(0.35)
  assert.equal(entered.enter, 1)
  assert.equal(entered.zoom, 0)
  assert.equal(entered.titleOut, 0)

  const midZoom = computeCollageFrame(0.6)
  assert.ok(midZoom.zoom > 0.4 && midZoom.zoom < 0.6)

  const end = computeCollageFrame(0.95)
  assert.equal(end.zoom, 1)
  assert.equal(end.titleOut, 1)
  assert.equal(end.subtitleIn, 1)
})

test('the paragraph reveals progressively in either scroll direction', () => {
  assert.equal(revealedWords(-1, 45), 5)
  assert.equal(revealedWords(0.44, 45), 26)
  assert.equal(revealedWords(0.22, 45), 15.5)
})

test('the last word finishes fading in before the scooter arrives', () => {
  assert.equal(revealedWords(0.88, 45), 47)
  assert.equal(revealedWords(1, 45), 47)
})

test('stepJiggleSpring oscillates elastically after a scroll impulse and settles back to rest', () => {
  let state = { pos: 0, vel: 8, settled: false }
  let peakPos = 0
  let crossedNegative = false

  for (let i = 0; i < 180; i++) {
    state = stepJiggleSpring(state.pos, state.vel, 1 / 60)
    if (state.pos > peakPos) peakPos = state.pos
    if (state.pos < -0.02) crossedNegative = true
  }

  assert.ok(peakPos > 0.25, `Expected lively elastic excursion, got ${peakPos}`)
  assert.equal(crossedNegative, true, 'Expected underdamped jelly rebound past zero')
  assert.equal(state.settled, true, 'Expected spring to settle cleanly at rest')
  assert.equal(state.pos, 0)
})
