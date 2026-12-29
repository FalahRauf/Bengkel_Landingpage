import test from 'node:test'
import assert from 'node:assert/strict'
import { getWearRingColors } from '../src/utils/oilGaugeColor.js'

function hexToRgb(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/)
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

test('getWearRingColors hits exact green, amber, and crimson anchor stops and clamps out-of-range ratios', () => {
  assert.deepEqual(getWearRingColors(-0.5), { top: '#166534', mid: '#22864d', tail: '#74c69d' })
  assert.deepEqual(getWearRingColors(0), { top: '#166534', mid: '#22864d', tail: '#74c69d' })
  assert.deepEqual(getWearRingColors(0.8), { top: '#b45309', mid: '#d97706', tail: '#f0c475' })
  assert.deepEqual(getWearRingColors(1), { top: '#b91c1c', mid: '#dc2626', tail: '#f09a9a' })
  assert.deepEqual(getWearRingColors(1.8), { top: '#b91c1c', mid: '#dc2626', tail: '#f09a9a' })
})

test('getWearRingColors transitions continuously across 100 steps with zero abrupt RGB jumps', () => {
  let prev = getWearRingColors(0)
  for (let i = 1; i <= 100; i++) {
    const curr = getWearRingColors(i / 100)
    for (const key of ['top', 'mid', 'tail']) {
      const p = hexToRgb(prev[key])
      const c = hexToRgb(curr[key])
      for (let ch = 0; ch < 3; ch++) {
        const diff = Math.abs(c[ch] - p[ch])
        assert.ok(
          diff <= 12,
          `abrupt jump of ${diff} at step ${i}% (${key}[${ch}]): ${prev[key]} -> ${curr[key]}`
        )
      }
    }
    prev = curr
  }
})
