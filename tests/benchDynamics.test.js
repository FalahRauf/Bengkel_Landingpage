import test from 'node:test'
import assert from 'node:assert/strict'
import { createBenchDynamics } from '../src/utils/benchDynamics.js'

const nut = (x, y = 0) => ({
  x: x / 3, y: y / 2, angle: 0, obj: { scale: { x: 1 } },
  halfLength: 0, radius: 0.17, sections: [{ offset: 0, length: 0.17, width: 0.17 }],
})
const wrench = (x, y) => ({
  ...nut(x, y), halfLength: 1.32, radius: 0.32,
  sections: [
    { offset: -1.3, width: 0.25, length: 0.26 },
    { offset: -0.04, width: 0.11, length: 1.06 },
    { offset: 1.22, width: 0.29, length: 0.27 },
  ],
})

function table(...parts) {
  const sim = createBenchDynamics(parts)
  sim.resize(3, 2)
  return sim
}

function flick(sim, part, x, pause = 0) {
  sim.grab(part, 0)
  part.x = x / 3
  part.angle += 0.27
  part.moved = true
  sim.drag(150)
  sim.release(150 + pause)
}

function settle(sim, ms = 16) {
  for (let t = 0; t < 2500 && sim.active(); t += ms) sim.step(ms)
  assert.equal(sim.active(), false)
}

test('a flick carries and turns, slows down and stops independently of frame rate', () => {
  const end = [8, 16, 50].map(ms => {
    const part = nut(-1.8), sim = table(part)
    flick(sim, part, -0.9)
    assert.ok(sim.active())
    settle(sim, ms)
    assert.ok(part.x > 0 && part.angle > 0.27 && part.angle < 0.7)
    return part.x
  })
  assert.ok(Math.max(...end) - Math.min(...end) < 0.01)
})

test('a pause, pointer cancellation or scroll prevents an unwanted throw', () => {
  const part = nut(-1), sim = table(part)
  flick(sim, part, 0, 160)
  assert.equal(sim.active(), false)
  sim.grab(part, 500)
  part.x = 0.4
  sim.drag(550)
  sim.release(null)
  assert.equal(sim.active(), false)
  flick(sim, part, 0)
  sim.halt()
  sim.step(50)
  assert.equal(part.x, 0)
})

test('momentum transfers through two loose nuts without overlap', () => {
  const a = nut(-1.8), b = nut(0), c = nut(0.5), sim = table(a, b, c)
  flick(sim, a, -0.9)
  settle(sim)
  assert.ok(b.x > 0 && c.x > 0.5 / 3)
  assert.ok((b.x - a.x) * 3 >= 0.339 && (c.x - b.x) * 3 >= 0.339)
})

test('an impact near the jaw turns the wrench and moves it less than a loose nut', () => {
  const a = nut(-1.8), b = wrench(0, -1.1), sim = table(a, b)
  flick(sim, a, -0.9)
  settle(sim)
  assert.ok(b.angle < -0.02 && b.x > 0 && b.x < 0.06)
})

test('a fast drag sweeps the gap between events', () => {
  const a = wrench(-1, 0), b = nut(0), sim = table(a, b)
  sim.grab(a, 0)
  a.x = 1 / 3
  sim.drag(70)
  assert.ok(b.x > 1 / 3)
  sim.release(70)
  settle(sim)
  assert.ok(b.x <= 1 - b.radius / 3)

})

test('a wrench supported at one end by a nut and the other by the table is stable', () => {
  const c = wrench(-0.5, 0), d = nut(0, -1.3), still = table(c, d)
  still.grab(c, 0)
  c.x = 0
  still.drag(900)
  still.release(900)
  assert.equal(still.active(), false)
  assert.ok(still.stacked(c, d))
  assert.equal(d.x, 0)
})

test('even a slow release over a central nut tips and slides off the narrow support', () => {
  const tool = wrench(-0.6, 0), base = nut(0), sim = table(tool, base)
  sim.grab(tool, 0)
  tool.x = 0
  sim.drag(800)
  sim.release(1100)
  sim.step(120)
  assert.ok(Math.abs(tool.tip) > 0)
  assert.ok(base.x !== 0)
  sim.halt()
  settle(sim)
  assert.equal(sim.stacked(tool, base), false)
})

test('a pile of crossed wrenches, a driver and four nuts falls apart and settles', () => {
  const driver = {
    ...nut(0.5, 0.12), angle: -1.465, halfLength: 1.1, radius: 0.17,
    sections: [{ offset: -0.54, width: 0.17, length: 0.59 }, { offset: 0.64, width: 0.05, length: 0.61 }],
  }
  const parts = [
    { ...wrench(0, 0.74), angle: 3.11 }, driver, { ...wrench(0.66, -0.89), angle: 0.55 },
    ...[0.2, 1.1, -2, 1.6].map(angle => ({ ...nut(1.29, 1.05), angle })),
  ]
  const sim = table(...parts)
  assert.ok(sim.stacked(parts[0], driver))
  for (const part of parts) {
    sim.grab(part, 0)
    sim.release(300)
  }
  settle(sim)
  for (const part of parts) {
    for (const other of parts) {
      if (part !== other) assert.equal(sim.stacked(part, other), false)
    }
  }
})

test('a nut cannot land under an overlaid button', () => {
  const part = nut(-1), sim = table(part)
  sim.grab(part, 0, [{ left: -0.4, right: 0.4, top: 0.2, bottom: -0.2 }])
  part.x = -0.7 / 3
  part.moved = true
  sim.drag(60)
  sim.release(61)
  settle(sim)
  assert.ok(part.x * 3 <= -0.4 - part.radius)
})
