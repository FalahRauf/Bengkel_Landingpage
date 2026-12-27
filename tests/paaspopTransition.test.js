import test from 'node:test'
import assert from 'node:assert/strict'
import {
  WALL_COLUMNS_COMPACT,
  WALL_COLUMNS_DESKTOP,
  computePhotoWallColumnY,
  computePhotoWallFrame,
  createScallopClipper,
} from '../src/utils/paaspopTransition.js'

function parsePolygonPoints(clipPath) {
  const inner = clipPath.replace(/^polygon\(/, '').replace(/\)$/, '')
  return inner.split(',').map((pair) => {
    const [x, y] = pair.trim().split(/\s+/).map((tok) => parseFloat(tok))
    return { x, y }
  })
}

test('createScallopClipper returns none at 0, collapsed polygon at 1, and upward-bulging convex domes in between', () => {
  const clipper = createScallopClipper({ width: 1440, height: 900, folds: 8, drift: 0 })

  assert.equal(clipper(0), 'none')
  assert.equal(clipper(-0.5), 'none')
  assert.equal(clipper(1), 'polygon(0px 0px)')
  assert.equal(clipper(1.5), 'polygon(0px 0px)')

  const mid = clipper(0.32)
  assert.ok(mid.startsWith('polygon('))
  const pts = parsePolygonPoints(mid)
  // Last two points close along top edge
  assert.equal(pts[pts.length - 2].y, -1)
  assert.equal(pts[pts.length - 1].y, -1)

  const hemPoints = pts.slice(0, -2)
  assert.ok(hemPoints.length >= 60, `Expected smooth multi-dome curve, got ${hemPoints.length} points`)

  // Inside first dome [0..180px], center peak must be HIGHER (smaller y) than left/right valleys
  const firstDome = hemPoints.filter((pt) => pt.x >= -2 && pt.x <= 185)
  const leftValley = firstDome[0]
  const centerPeak = firstDome.reduce((best, pt) => (pt.y < best.y ? pt : best), firstDome[0])
  assert.ok(
    centerPeak.y < leftValley.y - 25,
    `Dome peak (${centerPeak.y}) should bulge significantly upward above valley (${leftValley.y})`
  )

  // As progress increases, average hem rises upward (smaller y)
  const late = parsePolygonPoints(clipper(0.7)).slice(0, -2)
  const avgMidY = hemPoints.reduce((s, pt) => s + pt.y, 0) / hemPoints.length
  const avgLateY = late.reduce((s, pt) => s + pt.y, 0) / late.length
  assert.ok(avgLateY < avgMidY - 250)
})

test('createScallopClipper supports compact 4-dome mobile drift without empty output', () => {
  const mobileClipper = createScallopClipper({ width: 390, height: 844, folds: 4, drift: 2 })
  const poly = mobileClipper(0.45)
  assert.ok(poly.startsWith('polygon('))
  const pts = parsePolygonPoints(poly).slice(0, -2)
  assert.ok(pts.length >= 24)
})

test('createScallopClipper with invert: true produces downward-hanging scallops facing down', () => {
  const clipper = createScallopClipper({ width: 1440, height: 900, folds: 8, drift: 0, invert: true })
  assert.equal(clipper(0), 'none')
  assert.equal(clipper(1), 'polygon(0px 0px)')

  const hemPoints = parsePolygonPoints(clipper(0.45)).slice(0, -2)
  const firstArch = hemPoints.filter((pt) => pt.x >= -2 && pt.x <= 185)
  const leftCusp = firstArch[0]
  const lowestBelly = firstArch.reduce((best, pt) => (pt.y > best.y ? pt : best), firstArch[0])
  assert.ok(
    lowestBelly.y > leftCusp.y + 25,
    `Inverted scallop belly (${lowestBelly.y}) must hang significantly downward below cusp (${leftCusp.y})`
  )
})

test('computePhotoWallColumnY sweeps odd columns DOWN and even columns UP with staggered paces', () => {
  assert.equal(WALL_COLUMNS_DESKTOP.length, 4)
  assert.equal(WALL_COLUMNS_COMPACT.length, 2)

  const downStart = computePhotoWallColumnY({ progress: 0, viewportH: 900, laneH: 1600, pace: 1, direction: 1 })
  const downMid = computePhotoWallColumnY({ progress: 0.5, viewportH: 900, laneH: 1600, pace: 1, direction: 1 })
  const downEnd = computePhotoWallColumnY({ progress: 1, viewportH: 900, laneH: 1600, pace: 1, direction: 1 })

  assert.equal(downStart, -1600)
  assert.equal(downEnd, 900)
  assert.ok(downStart < downMid && downMid < downEnd)

  const upStart = computePhotoWallColumnY({ progress: 0, viewportH: 900, laneH: 1600, cardH: 360, pace: 0.9, direction: -1 })
  const upMid = computePhotoWallColumnY({ progress: 0.5, viewportH: 900, laneH: 1600, cardH: 360, pace: 0.9, direction: -1 })
  const upEnd = computePhotoWallColumnY({ progress: 1, viewportH: 900, laneH: 1600, cardH: 360, pace: 0.9, direction: -1 })

  assert.ok(upStart > upMid && upMid > upEnd, 'UP column must move upward (decreasing Y)')
  assert.notEqual(downMid, upMid, 'Half-card stagger keeps adjacent columns offset at center')
})

test('computePhotoWallFrame sequences headline reveal, warm shift, opposing wall, and exit shutter cleanly', () => {
  const start = computePhotoWallFrame(0)
  assert.equal(start.wallProgress, 0)
  assert.equal(start.exitShutter, 0)

  const mid = computePhotoWallFrame(0.5)
  assert.ok(mid.wallProgress > 0.45 && mid.wallProgress < 0.6)
  assert.ok(mid.warmShift > 0.9)
  assert.equal(mid.exitShutter, 0)

  const end = computePhotoWallFrame(1)
  assert.equal(end.wallProgress, 1)
  assert.equal(end.exitShutter, 1)
})
