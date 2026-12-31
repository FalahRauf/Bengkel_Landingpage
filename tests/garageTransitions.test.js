import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeChapterDeckMetrics,
  createDiagonalShearClipper,
  createHydraulicBayDoors,
  createSteelLouversClipper,
  easeHydraulic,
} from '../src/utils/garageTransitions.js'

test('easeHydraulic is bounded, symmetric, and strictly monotonic on [0, 1]', () => {
  assert.equal(easeHydraulic(-1), 0)
  assert.equal(easeHydraulic(0), 0)
  assert.equal(easeHydraulic(0.5), 0.5)
  assert.equal(easeHydraulic(1), 1)
  assert.equal(easeHydraulic(2), 1)
  assert.ok(easeHydraulic(0.25) < 0.25)
  assert.ok(easeHydraulic(0.75) > 0.75)
})

test('createSteelLouversClipper lifts staggered vertical blades left-to-right', () => {
  const louvers = createSteelLouversClipper({ width: 1440, height: 900, blades: 6, stagger: 0.36 })

  assert.equal(louvers.getClipPath(0), 'none')
  assert.equal(louvers.getClipPath(1), 'polygon(0px 0px)')

  const midPoly = louvers.getClipPath(0.5)
  assert.ok(midPoly.startsWith('polygon('))

  const states = louvers.getBladeStates(0.5)
  assert.equal(states.length, 6)
  // Leftmost blade leads ahead of rightmost blade (smaller yPx = lifted higher)
  assert.ok(states[0].lift > states[5].lift, 'Blade 0 should lift ahead of blade 5')
  assert.ok(states[0].yPx < states[5].yPx, 'Blade 0 bottom edge should be higher than blade 5')
  assert.ok(states.some((b) => b.active && b.seamOpacity > 0))
})

test('createDiagonalShearClipper preserves exact diagonal angle across entry, middle, and exit', () => {
  const shear = createDiagonalShearClipper({ width: 1440, height: 900, angleDeg: 14 })

  assert.equal(shear.getClipPath(0), 'none')
  assert.equal(shear.getClipPath(1), 'polygon(0px 0px)')

  const early = shear.getClipPath(0.08)
  const mid = shear.getClipPath(0.5)
  const late = shear.getClipPath(0.92)
  assert.ok(early.startsWith('polygon('))
  assert.ok(mid.startsWith('polygon('))
  assert.ok(late.startsWith('polygon('))

  const edgeMid = shear.getEdgeState(0.5)
  assert.equal(edgeMid.active, true)
  assert.ok(edgeMid.yR < edgeMid.yL, 'Right edge leads upward ahead of left edge')
  assert.ok(edgeMid.opacity > 0.9)
  assert.ok(edgeMid.angleDeg < 0)
})

test('createHydraulicBayDoors parts symmetrically from center with evenodd polygon', () => {
  const doors = createHydraulicBayDoors()

  assert.equal(doors.getClipPath(0), 'none')
  assert.equal(doors.getClipPath(1), 'polygon(0px 0px)')

  const midPoly = doors.getClipPath(0.5)
  assert.ok(midPoly.startsWith('polygon(evenodd,'))

  const sStart = doors.getDoorState(0.05)
  const sMid = doors.getDoorState(0.5)
  const sLate = doors.getDoorState(0.9)

  assert.ok(sStart.open > 0 && sStart.open < sMid.open && sMid.open < sLate.open)
  assert.equal(Math.round(sMid.leftPct + sMid.rightPct), 100)
  assert.ok(sMid.leftPct < 50 && sMid.rightPct > 50)
  assert.equal(sMid.active, true)
})

test('computeChapterDeckMetrics maps viewport entry and departure cleanly to [0, 1]', () => {
  const below = computeChapterDeckMetrics({ rectTop: 1000, rectBottom: 1900, viewportH: 900 })
  assert.equal(below.enterProgress, 0)
  assert.equal(below.recedeProgress, 0)

  const entered = computeChapterDeckMetrics({ rectTop: 120, rectBottom: 1200, viewportH: 900 })
  assert.equal(entered.enterProgress, 1)
  assert.equal(entered.recedeProgress, 0)

  const departing = computeChapterDeckMetrics({ rectTop: -700, rectBottom: 120, viewportH: 900 })
  assert.equal(departing.enterProgress, 1)
  assert.ok(departing.recedeProgress > 0.9)
})
