import * as T from 'three'

export const sides = [-1, 1]
const mix = T.MathUtils.lerp
const V = T.Vector3
const spline = (points) =>
  new T.CatmullRomCurve3(
    points.map((p) => new V(...p)),
    false,
    'catmullrom',
    0.34,
  )

// Each station supplies the upper and lower edge of one side of the mould.
// Lift the shoulder between them, then roll the lip back toward the inner liner.
// Return the exact sampling function for paint masks, gaps and emblems.
export function skin(w, g, mat, stations, crown = 12, thickness = 3) {
  const top = spline(stations.map((p) => p.slice(0, 3)))
  const bottom = spline(stations.map((p) => p.slice(3)))
  const at = (u, v, d, offset = 0) => {
    const a = top.getPoint(u),
      b = bottom.getPoint(u)
    const edge = Math.min(1, a.distanceTo(b) / 35)
    const ridge = Math.sqrt((v - 0.37) ** 2 + 0.001)
    const lift = (0.5 - 0.26 * v - ridge) * 1.4 + 0.35 * Math.sin(Math.PI * v)
    const lip = Math.max(0, 1 - Math.min(v, 1 - v) * 9)
    const z = mix(a.z, b.z, v) + edge * (lift * crown - lip * lip * 2.6)
    return [mix(a.x, b.x, v), mix(a.y, b.y, v), d * (z + offset)]
  }
  for (const d of sides)
    w.sheetShell(g, mat, (stations.length - 1) * 6, 22, (u, v) => at(u, v, d), thickness, [0, 0, d])
  return at
}

export function line(w, g, mat, at, coords, r = 0.76, offset = 0.3) {
  for (const d of sides)
    w.curve(
      g,
      mat,
      coords.map(([u, v]) => at(u, v, d, offset)),
      r,
      Math.max(18, coords.length * 4),
    )
}

// The narrow graphic follows the crease rather than sitting on a flat plane.
export function slash(w, g, m, at, points, offset = 0.95) {
  const profile = spline(points)
  for (const d of sides)
    w.sheetShell(
      g,
      m,
      26,
      4,
      (u, v) => {
        const p = profile.getPoint(u)
        return at(p.x, mix(p.y, p.z, v), d, offset)
      },
      0.38,
      [0, 0, d],
    )
}
export function emblem(g, at, text, u0, u1, v, height, color = '#f1f2f4') {
  if (typeof document === 'undefined') return
  const canvas = document.createElement('canvas')
  canvas.width = 640
  canvas.height = 124
  const ctx = canvas.getContext('2d')
  ctx.font = 'italic 900 93px Arial'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#151519'
  ctx.fillText(text, 323, 103, 592)
  const ink = ctx.createLinearGradient(0, 18, 0, 108)
  ink.addColorStop(0, '#fff')
  ink.addColorStop(0.5, color)
  ink.addColorStop(0.56, '#91959b')
  ink.addColorStop(1, color)
  ctx.fillStyle = ink
  ctx.fillText(text, 320, 97, 592)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshStandardMaterial({
    name: 'badge-' + text,
    map,
    metalness: 0.38,
    roughness: 0.3,
    transparent: true,
    depthWrite: false,
  })
  for (const d of sides) {
    const grid = new T.PlaneGeometry(1, 1, 26, 6)
    const { position, uv } = grid.attributes
    for (let i = 0; i < position.count; i++) {
      const u = mix(u0, u1, d === 1 ? uv.getX(i) : 1 - uv.getX(i))
      const span = new V(...at(u, 0, d)).distanceTo(new V(...at(u, 1, d)))
      const t = v + ((0.5 - uv.getY(i)) * height) / Math.max(span, height * 1.9)
      position.setXYZ(i, ...at(u, t, d, 2))
    }
    grid.computeVertexNormals()
    g.add(new T.Mesh(grid, material))
  }
}

export function upholstery(w, g, stations, split = 0.64) {
  const pad = w.panel(g, 'seat', stations, 0.68)
  const at = (u, v, d) => pad.userData.at(u, -d * v)
  const run = Array.from({ length: 30 }, (_, i) => [0.055 + (0.89 * i) / 29, 1.17])
  line(w, g, 'seat', at, run, 1.08)
  line(
    w,
    g,
    'black',
    at,
    Array.from({ length: 21 }, (_, i) => [0.05 + (0.9 * i) / 20, 2.16]),
    1,
  )
  if (split)
    line(
      w,
      g,
      'black',
      at,
      Array.from({ length: 14 }, (_, i) => [split - 0.025 * (i / 13) ** 2, (2.18 * i) / 13]),
      0.69,
    )
  if (!w.lite)
    for (const d of sides)
      for (let i = 0; i < 62; i++) {
        const t = 0.089 + 0.0134 * i
        w.tube(g, 'thread', at(t, 1.108, d), at(t + 0.0082, 1.108, d), 0.51)
      }
}

// Section coordinates below sweep out from the centreline toward the indicators.
// Stacked dark carrier, reflector, light guide and lens share a curved boundary.
export function optics(w, g, points, daylight = true) {
  const profile = spline(points.map(([x, y, z]) => [x, y, z]))
  const radius = spline(points.map((p, i) => [i, p[3], 0]))
  for (const d of sides) {
    const face = (u, v, lift = 0) => {
      const a = profile.getPoint(u),
        r = radius.getPoint(u).y
      return [a.x + v * r * 0.36 - lift - 3.8 * (1 - v * v), a.y + v * r + lift * 0.21, a.z * d]
    }
    for (const [mat, extent, z, depth] of [
      ['black', 1.16, 0, 9],
      ['chrome', 0.94, 1.5, 1.6],
      ['dark', 0.8, 2.2, 1],
      ['lens', 1, 6.2, 1.3],
    ]) {
      w.sheetShell(g, mat, 26, 10, (u, v) => face(u, (v * 2 - 1) * extent, z), depth, [-1, 0.25, d * 0.45])
    }
    const run = (m, v, lift, r) =>
      w.curve(
        g,
        m,
        Array.from({ length: 18 }, (_, i) => face(0.025 + i * 0.055, v, lift)),
        r,
        32,
      )
    run('chrome', -0.91, 3.4, 1.25)
    run('white', daylight ? 0.59 : -0.42, 3.5, daylight ? 2.15 : 1.6)
    for (let i = 1; i <= 11; i++) {
      const u = i / 13
      w.tube(g, 'dark', face(u, -0.64, 2.4), face(u, 0.35, 2.4), 0.82)
    }
    for (const t of [0.27, 0.58]) {
      const bulb = w.assembly(g, '', face(t, -0.13, 3.8))
      bulb.rotation.y = d * (0.21 + t * 0.78)
      bulb.rotation.z = -0.21
      w.cyl(bulb, 'black', [0, 0, 0], 7, 4, 'x', 16)
      w.cyl(bulb, 'chrome', [-1.7, 0, 0], 5.8, 1.6, 'x', 16)
      w.cyl(bulb, 'dark', [-2.6, 0, 0], 5.1, 1.1, 'x', 16)
      w.box(bulb, 'white', [-3.1, 1.4, 0], [1, 2.6, 8], 0, 0.26)
    }
    w.oval(g, 'amberLens', face(0.85, 0.02, 3.6), [2, 3, 4])
  }
}

export function cockpit(w, part, h, kind) {
  const { curve, cyl, tube, oval, box, ring, panel } = w
  const bar = part('bars', 0)
  const wide = kind === 'trail' || kind === 'naked'
  const enclosed = kind === 'step' || kind === 'scooter'
  tube(bar, 'black', [357, 338, 0], [385, h - 2, 0], 13)
  if (enclosed) {
    panel(
      bar,
      'black',
      [
        [310, h - 3, 1, 4],
        [328, h + 1, 14, 51],
        [355, h + 4, 26, 81],
        [382, h + 3, 30, 90],
        [406, h, 21, 70],
        [419, h - 6, 2, 4],
      ],
      0.68,
    )
    panel(
      bar,
      'paint',
      [
        [313, h + 2, 1, 2],
        [335, h + 12, 14, 53],
        [364, h + 16, 20, 80],
        [386, h + 14, 18, 85],
        [403, h + 8, 4, 57],
        [407, h + 10, 1, 2],
      ],
      0.66,
    )
    for (const d of sides)
      curve(
        bar,
        'black',
        [
          [321, h, 33 * d],
          [348, h + 4, 72 * d],
          [378, h + 3, 86 * d],
          [398, h + 1, 76 * d],
        ],
        1,
      )
  }
  const gauge = w.assembly(bar, '', [enclosed ? 391 : 342, h + (wide ? -9 : 17), 0])
  gauge.rotation.z = -0.61
  oval(gauge, 'black', [0, 0, 0], [32, 12, 57])
  oval(gauge, 'steel', [0, 6, 0], [28, 8, 53])
  oval(gauge, 'recess', [0, 9, 0], [27, 7, 52])
  box(gauge, 'dark', [0, 15, 9], [28, 2, 43], 0, 0.12)
  for (const x of [-9, 0, 9]) cyl(gauge, x === 0 ? 'amber' : 'chrome', [x, 15, -22], 2, 2, 'y')
  for (const d of sides) {
    const rise = wide ? 16 : 0
    curve(
      bar,
      'dark',
      [
        [380, h - 11, 0],
        [379, h - 8, 58 * d],
        [395, h + rise, 102 * d],
        [411, h + rise, 151 * d],
      ],
      5,
    )
    const y = h + rise
    cyl(bar, 'rubber', [411, y, 135 * d], 8, 54)
    for (let i = 0; i < 12; i++)
      ring(bar, 'black', [411, y, (115 + 4 * i) * d], 8, 0.58, 'z', w.lite ? 12 : 22)
    cyl(bar, 'dark', [411, y, 164 * d], 7.8, 7)
    box(bar, 'black', [398, y, 102 * d], [24, 27, 22], 0.3, 0.24)
    box(bar, d === 1 ? 'dark' : 'red', [409, y + 5, 104 * d], [6, 9, 12], 0.3, 0.12)
    curve(
      bar,
      'steel',
      [
        [380, y - 6, 94 * d],
        [379, y - 6, 111 * d],
        [391, y - 8, 145 * d],
        [397, y - 9, 161 * d],
      ],
      2.5,
    )
    oval(bar, 'alloy', [397, y - 9, 161 * d], [3, 3, 3])
    curve(
      bar,
      'black',
      [
        [387, y + 3, 94 * d],
        [388, y + 27, 99 * d],
        [396, y + 55, 122 * d],
        [400, y + 69, 137 * d],
      ],
      2.55,
    )
    tube(bar, 'dark', [387, y + 3, 94 * d], [388, y + 24, 99 * d], 4)
    if (kind === 'trail' || kind === 'step') {
      const shape = [0, d * 0.3, -0.38]
      oval(bar, 'black', [400, y + 76, 139 * d], [10, 22, 34], shape)
      oval(bar, 'mirror', [405, y + 76, 138 * d], [7, 20, 32], shape)
    } else {
      const mirror = w.assembly(bar, '', [400, y + 76, 139 * d])
      mirror.rotation.order = 'YXZ'
      mirror.rotation.set(0.03, Math.PI / 2 - 0.28 * d, -0.24 * d)
      const outline = [
        [-28, -9],
        [-19, -15],
        [15, -16],
        [28, -4],
        [23, 12],
        [-9, 17],
        [-26, 12],
      ]
      w.plate(mirror, 'black', outline, 0, 7, 2.8)
      w.plate(
        mirror,
        'mirror',
        outline.map(([x, y]) => [x * 0.94, y * 0.92]),
        5.4,
        1.2,
        0.7,
      )
    }
    curve(
      bar,
      'rubber',
      [
        [384, y - 8, 97 * d],
        [358, y - 26, 80 * d],
        [349, 337, 27 * d],
        [362, 279, 28 * d],
      ],
      1.75,
    )
  }
}
