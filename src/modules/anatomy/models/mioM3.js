import * as T from 'three'
import { partsForModel } from '../../../data/anatomyCollection.js'
import { around, circle, pi, assembly } from '../../../../tools/anatomy/parts.mjs'

const pair = (fn) => [-1, 1].forEach(fn)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t

// Yamaha Mio M3 125 Blue Core (2023-2024 Matte Black / Red-Orange / Ice-Blue) PBR overrides.
export const MIOM3_MATERIALS = {
  paint: {
    color: 0x1b1d22,
    metalness: 0.22,
    roughness: 0.4,
    kind: 'flake',
    depth: 0.022,
    coat: 0.46,
    coatRough: 0.24,
  },
  mioOrange: {
    color: 0xf03a17,
    metalness: 0.28,
    roughness: 0.2,
    kind: 'flake',
    depth: 0.02,
    coat: 0.94,
    coatRough: 0.07,
  },
  mioIceBlue: {
    color: 0x8cc6ea,
    metalness: 0.32,
    roughness: 0.22,
    kind: 'flake',
    depth: 0.018,
    coat: 0.88,
    coatRough: 0.09,
  },
  wheelBlack: {
    color: 0x17181c,
    metalness: 0.18,
    roughness: 0.36,
    kind: 'grain',
    depth: 0.06,
    coat: 0.4,
    coatRough: 0.24,
  },
  cvtBlack: {
    color: 0x212327,
    metalness: 0.38,
    roughness: 0.48,
    kind: 'grain',
    depth: 0.18,
  },
  glossBlack: {
    color: 0x111216,
    metalness: 0.28,
    roughness: 0.22,
    kind: 'flake',
    depth: 0.015,
    coat: 0.85,
    coatRough: 0.1,
  },
  matteTrim: {
    color: 0x191a1f,
    metalness: 0.06,
    roughness: 0.64,
    kind: 'grain',
    depth: 0.18,
  },
  seat: {
    color: 0x1a1b1f,
    metalness: 0,
    roughness: 0.68,
    kind: 'vinyl',
    depth: 0.5,
  },
  thread: {
    color: 0x363840,
    metalness: 0,
    roughness: 0.78,
  },
  black: {
    color: 0x131418,
    metalness: 0.14,
    roughness: 0.48,
    kind: 'grain',
    depth: 0.14,
  },
  mirror: {
    color: 0xedf1f6,
    metalness: 1.0,
    roughness: 0.03,
  },
  lens: {
    physical: true,
    color: 0xebf4fc,
    roughness: 0.05,
    metalness: 0,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  },
  redLens: {
    physical: true,
    color: 0xc20a0e,
    roughness: 0.08,
    metalness: 0.12,
    ior: 1.5,
    clearcoat: 0.98,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.86,
    emissive: 0x3b0000,
    depthWrite: false,
  },
  amberLens: {
    physical: true,
    color: 0xee8a12,
    roughness: 0.12,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.9,
    emissive: 0x451b00,
    depthWrite: false,
  },
}

function makeCanvasMaterial(name, w, h, draw, matOpts = {}) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  draw(ctx, w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return new T.MeshStandardMaterial({
    name,
    map: tex,
    transparent: true,
    depthWrite: false,
    ...matOpts,
  })
}

function addDecal(parent, mat, pos, rot, size, order = 'XYZ') {
  if (!mat) return null
  const mesh = new T.Mesh(new T.PlaneGeometry(size[0], size[1]), mat)
  mesh.position.set(...pos)
  mesh.rotation.order = order
  mesh.rotation.set(...rot)
  parent.add(mesh)
  return mesh
}

// Build a surface-conforming single-sided curved decal grid mapped cleanly 0..1 UV.
function addConformalDecal(parent, mat, rows, cols, sampleFn, flip = false) {
  if (!mat) return null
  const pos = [],
    uv = [],
    ix = []
  for (let i = 0; i <= rows; i++) {
    const u = i / rows
    for (let j = 0; j <= cols; j++) {
      const v = j / cols
      const pt = sampleFn(u, v)
      pos.push(pt[0], pt[1], pt[2])
      uv.push(u, v)
      if (i && j) {
        const k = i * (cols + 1) + j
        if (!flip) {
          ix.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
        } else {
          ix.push(k - cols - 2, k, k - 1, k - cols - 2, k - cols - 1, k)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, mat)
  parent.add(mesh)
  return mesh
}

// Slim, angular M-shape front apron stations traced directly from 06_yamaha_mio_m3.png.
// [y, xTip, xBack, halfW, xCheek]
const APRON_STATIONS = [
  [124, 344, 392, 46, 366], // tucked cleanly into floorboard neck (slim real-world width)
  [162, 336, 390, 52, 360],
  [198, 314, 386, 58, 348],
  [234, 274, 382, 62, 332],
  [264, 232, 380, 64, 316], // forward M-shape apron beak tip
  [292, 240, 384, 60, 316], // swept nose slope above headlight
  [324, 268, 392, 50, 334],
  [354, 302, 400, 38, 356],
  [378, 334, 410, 26, 376],
]

function sampleApron(y) {
  const yc = clamp(y, APRON_STATIONS[0][0], APRON_STATIONS[APRON_STATIONS.length - 1][0])
  for (let i = 0; i < APRON_STATIONS.length - 1; i++) {
    const a = APRON_STATIONS[i]
    const b = APRON_STATIONS[i + 1]
    if (yc >= a[0] && yc <= b[0]) {
      const t = (yc - a[0]) / (b[0] - a[0])
      return {
        y: yc,
        xTip: lerp(a[1], b[1], t),
        xBack: lerp(a[2], b[2], t),
        halfW: lerp(a[3], b[3], t),
        xCheek: lerp(a[4], b[4], t),
      }
    }
  }
  const last = APRON_STATIONS[APRON_STATIONS.length - 1]
  return { y: last[0], xTip: last[1], xBack: last[2], halfW: last[3], xCheek: last[4] }
}

// Compute exact front outer surface point of the sculpted apron (with outward normal clearance).
function apronSurfacePoint(y, s, out = 0) {
  const st = sampleApron(y)
  const a = Math.abs(s)
  const x = st.xTip + a ** 1.15 * (st.xCheek - st.xTip) - out * (1 - a * 0.45)
  const z = s * st.halfW + Math.sign(s) * out * (0.28 + 0.72 * a)
  return [x, st.y, z]
}

function apronRing([y, xTip, xBack, halfW, xCheek]) {
  const xRear = lerp(xTip, xBack, 0.86)
  const xMid = lerp(xTip, xCheek, 0.48)
  return [
    [xTip, y, 0],
    [xMid, y + 1, halfW * 0.56],
    [xCheek, y + 1.5, halfW],
    [xRear, y, halfW * 0.82],
    [xBack, y, 0],
    [xRear, y, -halfW * 0.82],
    [xCheek, y + 1.5, -halfW],
    [xMid, y + 1, -halfW * 0.56],
  ]
}

// Exact parametric coordinate helper for the slim sculpted rear side fairing (Mio M3).
function rearFlankPoint(u, v, d, out = 0) {
  const x = lerp(508, 840, u)
  const yBot = u < 0.24 ? lerp(128, 178, u / 0.24) : lerp(178, 298, (u - 0.24) / 0.76)
  const yTop = lerp(258, 336, u ** 0.78)
  const y = lerp(yBot, yTop, v)
  const taperFront = Math.sin(clamp(u / 0.18, 0, 1) * pi * 0.5)
  const halfW = lerp(54, 20, u ** 1.25) * (0.76 + 0.24 * taperFront) + Math.sin(v * pi) * lerp(10, 3, u)
  return [x, y, d * (halfW + out)]
}

// Round drilled stainless front brake rotor matching Yamaha Mio M3.
function buildRoundDisc(w, disc, x, y, z, rad, lite) {
  const outer = new T.Shape()
  outer.absarc(0, 0, rad, 0, pi * 2, false)
  const inner = new T.Path()
  inner.absarc(0, 0, rad - 13.5, 0, pi * 2, true)
  outer.holes.push(inner)
  const count = lite ? 12 : 24
  around(count, (a, i) => {
    const h = new T.Path()
    const hr = i % 2 === 0 ? rad - 4.8 : rad - 9.0
    h.absarc(Math.cos(a) * hr, Math.sin(a) * hr, 1.85, 0, pi * 2, true)
    outer.holes.push(h)
  })
  const geo = new T.ExtrudeGeometry(outer, { depth: 2.4, bevelEnabled: false, curveSegments: 16 })
  const mesh = w.put(disc, 'steel', geo)
  mesh.position.set(x, y, z - 1.2)
  w.annulus(disc, 'cvtBlack', [x, y, z], 20, 10, 3.2)
  w.ring(disc, 'chrome', [x, y, z + 1.3], rad - 0.8, 0.42)
  around(3, (a) => {
    w.tube(disc, 'cvtBlack', circle(x, y, 14, a, z), circle(x, y, rad - 13.5, a + 0.4, z), 3.1)
    w.bolt(disc, circle(x, y, 13.5, a, z + 2.2), 2.1)
  })
}

function buildWheelsAndBrakes(w, part) {
  const { lite, box, oval, cyl, ring, tube, annulus, curve, bolt } = w
  for (const front of [true, false]) {
    const x = front ? 243 : 757
    const r = front ? 101 : 103
    const R = 74
    const width = front ? 15.5 : 17.5
    const tyre = part(front ? 'tire' : 'rearTire', front ? 0 : 3)
    const rim = part(front ? 'rim' : 'rearRim', front ? 0 : 3)
    const circleAt = (a, rad, z) => circle(x, r, rad, a, z)

    const rows = lite ? 64 : 104
    const cols = lite ? 20 : 32
    const p = [],
      uv = [],
      ix = []
    const signed = (n, e) => Math.sign(n) * Math.abs(n) ** e
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const a = (i / rows) * pi * 2
        const t = (j / cols) * pi * 2
        const rad = r - 14 + 14 * signed(Math.cos(t), 0.74)
        const k = i * (cols + 1) + j
        p.push(x + rad * Math.cos(a), r + rad * Math.sin(a), width * signed(Math.sin(t), 0.85))
        uv.push((i / rows) * 6, j / cols)
        if (i && j) ix.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      }
    }
    const tGeo = new T.BufferGeometry()
    tGeo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    tGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    tGeo.setIndex(ix)
    tGeo.computeVertexNormals()
    w.put(tyre, 'rubber', tGeo)

    pair((d) => {
      const z = width * d
      for (const rad of [R + 3.5, R + 9, r - 9]) {
        ring(tyre, 'rubber', [x, r, z * 0.94], rad, 0.45)
      }
      around(lite ? 28 : 44, (a, i) => {
        const tilt = d * (i % 2 ? 0.14 : 0.09)
        const pts = [
          [0.45, r - 0.4, 0.08],
          [0.64, r - 0.6, 0.5],
          [0.82, r - 2.0, 0.8],
          [1.0, r - 5.6, 0.94],
        ]
        curve(
          tyre,
          'recess',
          pts.map(([k, rad, wz]) => circleAt(a + k * tilt, rad, z * wz)),
          i % 2 ? 0.78 : 0.6,
          6,
        )
      })
      ring(rim, 'wheelBlack', [x, r, z * 0.8], R, 2.3)
      ring(rim, 'wheelBlack', [x, r, z * 0.72], R - 4.0, 1.7)
    })
    cyl(rim, 'black', [x, r - R + 5.5, 2], 1.7, 7, 'y', 8)
    cyl(rim, 'steel', [x, r - R + 9.2, 2], 1.7, 1.8, 'y', 8)

    annulus(rim, 'wheelBlack', [x, r, 0], R, R - 4.2, width * 1.44)
    cyl(rim, 'wheelBlack', [x, r, 0], front ? 14 : 21, front ? 34 : 46)
    cyl(rim, 'dark', [x, r, 0], 10, front ? 40 : 50)

    // Iconic Yamaha Mio M3 5 single swept/curved black cast spokes.
    around(5, (a) => {
      const g = assembly(rim, '', [x, r, 0])
      g.rotation.z = a
      curve(
        g,
        'wheelBlack',
        [
          [12, 0, 0],
          [26, 6.5, 0],
          [44, 9.8, 0],
          [60, 7.2, 0],
          [R - 3.5, 0, 0],
        ],
        5.0,
        16,
      )
      curve(
        g,
        'wheelBlack',
        [
          [56, 8.2, 0],
          [65, 9.5, 0],
          [R - 3, 12.5, 0],
        ],
        3.2,
        10,
      )
      curve(
        g,
        'wheelBlack',
        [
          [56, 6.0, 0],
          [65, 2.0, 0],
          [R - 3, -9.5, 0],
        ],
        3.2,
        10,
      )
      for (const s of [-1, 1]) {
        curve(
          g,
          'cvtBlack',
          [
            [20, 4.0, s * 4.2],
            [42, 9.5, s * 3.8],
            [64, 5.2, s * 3.4],
          ],
          1.1,
          12,
        )
      }
    })

    if (front) {
      const rad = 40
      const z = 20
      const disc = part('disc', 0)
      buildRoundDisc(w, disc, x, r, z, rad, lite)

      const bearing = part('bearing', 0)
      annulus(bearing, 'chrome', [x, r, 21], 10.5, 5.5, 5)
      around(8, (a) => oval(bearing, 'steel', circleAt(a, 8, 21), [1.3, 1.3, 1.3]))

      const cal = part('caliper', 0)
      const cx = x + 34
      const cy = r - 5
      box(cal, 'matteTrim', [cx, cy, 27], [15, 28, 11.5], -0.22, 0.2)
      box(cal, 'black', [cx - 5, cy + 11, 24], [13, 9.5, 9.5], -0.35, 0.16)
      cyl(cal, 'dark', [cx + 1, cy, 33.2], 6.0, 4.4)
      bolt(cal, [cx + 1, cy, 35.8], 2.0)
      cyl(cal, 'chrome', [cx + 5, cy + 12, 29], 1.5, 5, 'y', 6)
      bolt(cal, [cx + 3, cy - 10, 33], 2.1)

      const pads = part('pads', 0)
      for (const s of [-1, 1]) {
        box(pads, 'copper', [cx - 2, cy - 1, z + s * 4.4], [11, 16, 2.5], -0.22, 0.08)
        box(pads, 'steel', [cx - 2, cy - 1, z + s * 6.0], [12, 17, 1.2], -0.22, 0.06)
      }
      curve(
        cal,
        'rubber',
        [
          [cx + 10, cy + 13, 30],
          [x + 48, 164, 34],
          [x + 62, 250, 30],
          [x + 76, 334, 24],
        ],
        2.1,
        18,
      )
    } else {
      box(rim, 'alloy', [x - 4, r - 12, 24], [8, 28, 4.5], 0.35, 0.12)
      bolt(rim, [x - 8, r - 24, 26.5], 2.2)
    }
  }
}

function buildFrontEnd(w, part) {
  const { box, oval, cyl, ring, tube, curve, bolt, annulus, sheetShell, loftRings } = w
  const fork = part('fork', 0)
  const bearing = part('bearing', 0)
  const fender = part('mudguard', 0)
  const lamp = part('headlight', 0)
  const bar = part('bars', 0)

  // --- TELESCOPIC FORKS ---
  pair((d) => {
    const z = 25 * d
    tube(fork, 'chrome', [243, 101, z], [344, 326, z], 6.4)
    tube(fork, 'matteTrim', [243, 98, z], [282, 184, z], 11.4)
    const seal = assembly(fork, '', [282, 184, z])
    seal.rotation.z = -0.43
    cyl(seal, 'rubber', [0, 0, 0], 11.9, 6.2, 'y')
    ring(seal, 'steel', [0, 3.2, 0], 11.4, 0.8, 'y')
    cyl(fork, 'alloy', [243, 101, z + d * 8], 5.8, 8)
    bolt(fork, [243, 101, z + d * 12], 3.1)
  })
  cyl(fork, 'steel', [243, 101, 0], 4.8, 66)
  box(fork, 'dark', [308, 232, 0], [22, 12, 68], -0.43, 0.16)
  cyl(fork, 'dark', [308, 232, 0], 10, 44, 'y')
  tube(fork, 'steel', [318, 250, 0], [362, 344, 0], 9.2)
  for (const [x, y] of [
    [326, 266],
    [348, 314],
  ]) {
    annulus(bearing, 'chrome', [x, y, 0], 14, 9.2, 6.5, 16, 'y')
    around(10, (a) => oval(bearing, 'steel', [x + Math.cos(a) * 11.5, y, Math.sin(a) * 11.5], [1.6, 1.6, 1.6]))
  }

  // --- SHARP FRONT FENDER (matte/satin black with red-orange racing stripe) ---
  sheetShell(
    fender,
    'paint',
    18,
    12,
    (u, v) => {
      const s = v * 2 - 1
      const a = 2.48 - u * 1.48
      const rad = 115 + (u < 0.25 ? (0.25 - u) * 20 : 0) - s * s * (16 - u * 3)
      const halfW = 28 + Math.sin(u * pi) * 14 - (1 - u) * 8
      return [243 + Math.cos(a) * rad, 101 + Math.sin(a) * rad, s * halfW]
    },
    3.6,
    [0, 1, 0],
  )
  pair((d) => {
    sheetShell(
      fender,
      'mioOrange',
      10,
      4,
      (u, v) => {
        const a = lerp(2.44, 1.72, u)
        const drop = lerp(0.84, 0.99, v)
        const rad = 116 + (u < 0.35 ? (0.35 - u) * 18 : 0) - drop * drop * 15
        const halfW = 28 + Math.sin(u * pi * 0.72) * 14 - (1 - u) * 7
        return [243 + Math.cos(a) * rad, 101 + Math.sin(a) * rad, d * (halfW * drop + 1.4)]
      },
      1.6,
      [0, 0.25, d],
    )
    box(fender, 'paint', [262, 168, d * 32], [20, 44, 5], -0.42, 0.16)
    bolt(fender, [262, 152, d * 35], 2.0)
  })

  // --- SHIELD-MOUNTED HALOGEN HEADLIGHT + SWEPT CLEAR TURN-SIGNAL WINGS ---
  // Housing flush with the sculpted M-shape apron beak.
  loftRings(
    lamp,
    'black',
    [
      [
        [244, 294, 0],
        [249, 290, 38],
        [254, 266, 36],
        [248, 246, 24],
        [246, 242, 0],
        [248, 246, -24],
        [254, 266, -36],
        [249, 290, -38],
      ],
      [
        [224, 288, 0],
        [229, 284, 34],
        [235, 264, 32],
        [230, 248, 20],
        [226, 245, 0],
        [230, 248, -20],
        [235, 264, -32],
        [229, 284, -34],
      ],
    ],
    { closedCap: true, stepsPerSpan: 2 },
  )
  // Faceted chrome reflector bowl + H4 bulb + curved clear lens.
  sheetShell(
    lamp,
    'chrome',
    8,
    10,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(246, 290, u)
      const xBase = lerp(236, 232, u) + Math.abs(s) ** 1.3 * 16 + (u - 0.5) ** 2 * 12
      const z = s * lerp(22, 35, Math.sin(u * pi * 0.85))
      return [xBase, y, z]
    },
    2.2,
    [-1, 0.3, 0],
  )
  oval(lamp, 'mirror', [236, 268, 0], [5.2, 5.8, 5.8])
  sheetShell(
    lamp,
    'lens',
    10,
    12,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(244, 294, u)
      const [ax, ay, az] = apronSurfacePoint(y, s * 0.44, 8.5)
      return [ax, ay, az]
    },
    1.8,
    [-1, 0.38, 0],
  )

  // Swept-back clear triangular turn-signal wings conforming flush onto the apron cheeks!
  pair((d) => {
    sheetShell(
      lamp,
      'chrome',
      8,
      6,
      (u, v) => {
        const yBot = lerp(262, 296, u)
        const yTop = lerp(286, 314, u)
        const y = lerp(yBot, yTop, v)
        const s = d * lerp(0.42, 0.96, u)
        return apronSurfacePoint(y, s, 4.5)
      },
      1.6,
      [-0.4, 0.3, d],
    )
    const bulbPt = apronSurfacePoint(282, d * 0.72, 6.2)
    oval(lamp, 'amberLens', bulbPt, [6.5, 4.2, 3.8], [0, -0.35 * d, 0.4])
    sheetShell(
      lamp,
      'lens',
      8,
      6,
      (u, v) => {
        const yBot = lerp(260, 295, u)
        const yTop = lerp(288, 316, u)
        const y = lerp(yBot, yTop, v)
        const s = d * lerp(0.4, 0.98, u)
        return apronSurfacePoint(y, s, 7.6)
      },
      1.5,
      [-0.4, 0.3, d],
    )
  })

  // --- COMPACT ANGULAR MATTE-BLACK HANDLEBAR COWL + ANALOG ECO SPEEDOMETER + MIRRORS ---
  loftRings(
    bar,
    'matteTrim',
    [
      [
        [324, 404, 0],
        [330, 412, 24],
        [342, 414, 42],
        [356, 398, 40],
        [348, 384, 18],
        [344, 380, 0],
        [348, 384, -18],
        [356, 398, -40],
        [342, 414, -42],
        [330, 412, -24],
      ],
      [
        [368, 428, 0],
        [374, 430, 30],
        [384, 422, 48],
        [398, 402, 46],
        [394, 388, 22],
        [392, 386, 0],
        [394, 388, -22],
        [398, 402, -46],
        [384, 422, -48],
        [374, 430, -30],
      ],
      [
        [412, 424, 0],
        [416, 420, 28],
        [418, 408, 46],
        [416, 392, 42],
        [412, 388, 20],
        [410, 386, 0],
        [412, 388, -20],
        [416, 392, -42],
        [418, 408, -46],
        [416, 420, -28],
      ],
    ],
    { closedCap: true, stepsPerSpan: 2 },
  )
  sheetShell(
    bar,
    'glossBlack',
    6,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(398, 432, u)
      const x = lerp(322, 358, u) + s * s * 18
      const z = s * lerp(28, 17, u)
      return [x, y, z]
    },
    2.4,
    [-1, 0.5, 0],
  )
  const visorLogoMat = makeCanvasMaterial(
    'mioVisorBadge',
    128,
    32,
    (ctx, W, H) => {
      ctx.fillStyle = '#d1d5db'
      ctx.font = 'bold 18px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('YAMAHA', W / 2, H / 2 + 6)
    },
    { roughness: 0.25, metalness: 0.6 },
  )
  addDecal(bar, visorLogoMat, [332, 412, 0], [0, -pi / 2, -0.68], [26, 7], 'YXZ')

  // Analog Trendy Speedometer + Green ECO Indicator (YXZ orientation facing rider!).
  const gaugeMat = makeCanvasMaterial(
    'mioGauge',
    256,
    128,
    (ctx, W, H) => {
      ctx.fillStyle = '#101218'
      ctx.beginPath()
      ctx.roundRect(4, 4, W - 8, H - 8, 22)
      ctx.fill()
      ctx.strokeStyle = '#3d4554'
      ctx.lineWidth = 4
      ctx.stroke()

      const cx = 104,
        cy = 72,
        rad = 48
      ctx.strokeStyle = '#1f2937'
      ctx.lineWidth = 10
      ctx.beginPath()
      ctx.arc(cx, cy, rad - 8, Math.PI * 0.78, Math.PI * 2.22)
      ctx.stroke()
      for (let i = 0; i <= 12; i++) {
        const ang = Math.PI * (0.78 + (i / 12) * 1.44)
        const r1 = rad - 13,
          r2 = i % 2 === 0 ? rad - 2 : rad - 7
        ctx.strokeStyle = i >= 10 ? '#ef4444' : '#e5e7eb'
        ctx.lineWidth = i % 2 === 0 ? 3 : 1.5
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1)
        ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2)
        ctx.stroke()
      }
      ctx.fillStyle = '#e5e7eb'
      ctx.font = 'bold 12px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('0', 68, 92)
      ctx.fillText('40', 66, 56)
      ctx.fillText('60', 104, 40)
      ctx.fillText('80', 136, 56)
      ctx.fillText('120', 138, 92)
      ctx.strokeStyle = '#f97316'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx - 26, cy - 18)
      ctx.stroke()
      ctx.fillStyle = '#d1d5db'
      ctx.beginPath()
      ctx.arc(cx, cy, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#9ca3af'
      ctx.font = 'bold 9px Arial'
      ctx.fillText('km/h', cx, cy + 28)

      ctx.fillStyle = '#22c55e'
      ctx.beginPath()
      ctx.roundRect(172, 24, 52, 20, 6)
      ctx.fill()
      ctx.fillStyle = '#052e16'
      ctx.font = 'bold 13px Arial'
      ctx.fillText('ECO', 198, 39)

      ctx.strokeStyle = '#d1d5db'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(198, 86, 24, Math.PI * 1.1, Math.PI * 1.9)
      ctx.stroke()
      ctx.strokeStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(198, 86, 24, Math.PI * 1.1, Math.PI * 1.32)
      ctx.stroke()
      ctx.fillStyle = '#e5e7eb'
      ctx.font = 'bold 11px Arial'
      ctx.fillText('E', 172, 92)
      ctx.fillText('F', 224, 92)
      ctx.strokeStyle = '#f97316'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(198, 86)
      ctx.lineTo(212, 70)
      ctx.stroke()
    },
    { roughness: 0.16, metalness: 0.1, emissive: 0x0b1710, emissiveIntensity: 0.45 },
  )
  const pod = assembly(bar, '', [413, 412, 0])
  pod.rotation.order = 'YXZ'
  pod.rotation.set(0.32, pi / 2, 0)
  box(pod, 'matteTrim', [0, 0, -2], [54, 28, 6], 0, 0.25)
  addDecal(pod, gaugeMat, [0, 0, 1.5], [0, 0, 0], [48, 24])

  pair((d) => {
    tube(bar, 'black', [378, 404, d * 42], [404, 404, d * 112], 5.4)
    tube(bar, 'rubber', [390, 404, d * 68], [404, 404, d * 114], 7.8)
    for (let i = 0; i < 6; i++) {
      ring(bar, 'matteTrim', [392 + i * 2, 404, d * (74 + i * 6.0)], 8.1, 0.52, 'z')
    }
    cyl(bar, 'black', [405, 404, d * 116], 8.2, 5)
    box(bar, 'matteTrim', [384, 404, d * 56], [20, 20, 16], 0, 0.18)
    curve(
      bar,
      'alloy',
      [
        [374, 402, d * 58],
        [366, 401, d * 82],
        [376, 400, d * 106],
      ],
      2.5,
      10,
    )
    oval(bar, 'alloy', [377, 400, d * 108], [3.5, 3.5, 3.5])
    if (d === 1) {
      box(bar, 'dark', [371, 408, d * 70], [6.5, 7.5, 5], 0, 0.14)
      tube(bar, 'alloy', [369, 412, d * 70], [368, 418, d * 70], 1.5)
    }
    if (d === -1) box(bar, 'black', [382, 420, d * 56], [14, 13, 16], 0, 0.16)
    curve(
      bar,
      'black',
      [
        [384, 418, d * 50],
        [394, 454, d * 72],
        [396, 480, d * 94],
      ],
      2.5,
      14,
    )
    const mirrorHousing = assembly(bar, '', [398, 486, d * 98])
    mirrorHousing.rotation.set(0.1 * d, 0.28 * d, -0.14)
    oval(mirrorHousing, 'matteTrim', [-3, 0, 0], [8, 22, 18])
    oval(mirrorHousing, 'mirror', [3.2, 0, 0], [2.4, 18.5, 15])
  })
}

function buildBodyAndFrame(w, part) {
  const { box, cyl, ring, tube, curve, bolt, sheetShell, loftRings, panel } = w
  const apron = part('apron', 1)
  const deck = part('deck', 1)
  const frame = part('chassis', 1)
  const saddle = part('saddle', 1)
  const rear = part('fairing', 2)
  const tail = part('tail', 2)

  // --- UNDERBONE TUBULAR STEEL PIPE FRAME ---
  tube(frame, 'dark', [342, 336, 0], [366, 206, 0], 11.0)
  tube(frame, 'dark', [366, 206, 0], [396, 98, 0], 10.0)
  pair((d) => {
    curve(
      frame,
      'dark',
      [
        [392, 98, d * 14],
        [446, 92, d * 34],
        [520, 96, d * 36],
        [568, 128, d * 36],
        [636, 238, d * 34],
        [756, 272, d * 30],
        [798, 282, d * 20],
      ],
      6.4,
      28,
    )
    tube(frame, 'dark', [578, 152, d * 35], [692, 166, d * 34], 4.6)
  })
  tube(frame, 'dark', [554, 128, -36], [554, 128, 36], 5.6)
  tube(frame, 'dark', [724, 266, -32], [724, 266, 32], 5.0)

  // --- FRONT APRON: CONFORMAL RED-ORANGE UPPER NOSE + FLUSH ICE-BLUE L-FRAME + 125 CHEEKS ---
  loftRings(apron, 'paint', APRON_STATIONS.map(apronRing), { closedCap: true, stepsPerSpan: 2 })

  // Vivid red-orange upper nose cowl cleanly raised OUTWARD (zero z-fighting!).
  sheetShell(
    apron,
    'mioOrange',
    12,
    12,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(290, 376, u)
      return apronSurfacePoint(y, s * 0.99, 4.2)
    },
    3.0,
    [-1, 0.35, 0],
  )
  // Matte-black center brow / license plate mount raised cleanly ABOVE the red-orange nose!
  sheetShell(
    apron,
    'matteTrim',
    8,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(318, 376, u)
      return apronSurfacePoint(y, s * 0.36, 8.2)
    },
    2.4,
    [-1, 0.35, 0],
  )
  bolt(apron, apronSurfacePoint(346, -0.22, 10.6), 2.0)
  bolt(apron, apronSurfacePoint(346, 0.22, 10.6), 2.0)

  // Conformal `YAMAHA` black decals sitting flush on both sides of the red-orange upper nose!
  const yamahaNoseMat = makeCanvasMaterial(
    'mioYamahaNose',
    256,
    64,
    (ctx, W, H) => {
      ctx.fillStyle = '#111216'
      ctx.font = 'italic bold 48px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('YAMAHA', W / 2, H - 14)
    },
    { roughness: 0.28, metalness: 0.18 },
  )
  pair((d) => {
    addConformalDecal(
      apron,
      yamahaNoseMat,
      6,
      4,
      (u, v) => {
        const uu = d === 1 ? u : 1 - u
        const y = lerp(318, 356, v)
        const s = d * lerp(0.56, 0.98, uu)
        return apronSurfacePoint(y, s, 6.2)
      },
      false,
    )
  })

  // Flush Ice-Blue L-shaped cheek border ribbon hugging the apron edge cleanly (slim racing stripe!).
  pair((d) => {
    sheetShell(
      apron,
      'mioIceBlue',
      10,
      3,
      (u, v) => {
        const yTop = lerp(262, 286, u)
        const y = lerp(yTop - 10, yTop, v)
        const s = d * lerp(0.32, 1.0, u)
        return apronSurfacePoint(y, s, 3.8)
      },
      2.0,
      [-0.3, 0.2, d],
    )
    sheetShell(
      apron,
      'mioIceBlue',
      12,
      3,
      (u, v) => {
        const y = lerp(136, 284, u)
        const st = sampleApron(y)
        const x = st.xCheek + lerp(-2, 11, v)
        const z = d * (lerp(st.halfW + 1.2, st.halfW * 0.94 + 1.2, v) + 1.2)
        return [x, y, z]
      },
      2.0,
      [0.2, 0, d],
    )

    // Conformal `125` racing graphic on the lower cheek directly inside the Ice-Blue L-border!
    const frontGraphicMat = makeCanvasMaterial(
      'mioFrontGraphic',
      256,
      192,
      (ctx) => {
        ctx.clearRect(0, 0, 256, 192)
        ctx.fillStyle = '#f03a17'
        ctx.beginPath()
        ctx.moveTo(22, 42)
        ctx.lineTo(234, 18)
        ctx.lineTo(212, 126)
        ctx.lineTo(54, 148)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#181a1f'
        ctx.beginPath()
        ctx.moveTo(38, 60)
        ctx.lineTo(206, 72)
        ctx.lineTo(196, 114)
        ctx.lineTo(28, 102)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = '#8cc6ea'
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.moveTo(18, 70)
        ctx.lineTo(132, 80)
        ctx.moveTo(28, 114)
        ctx.lineTo(156, 124)
        ctx.stroke()
        ctx.font = 'italic 900 76px Arial'
        ctx.lineWidth = 7
        ctx.strokeStyle = '#8cc6ea'
        ctx.strokeText('125', 44, 116)
        ctx.fillStyle = '#14161b'
        ctx.fillText('125', 44, 116)
      },
      { roughness: 0.28, metalness: 0.18 },
    )
    addConformalDecal(
      apron,
      frontGraphicMat,
      8,
      6,
      (u, v) => {
        const uu = d === 1 ? u : 1 - u
        const y = lerp(196, 268, v)
        const st = sampleApron(y)
        const x = lerp(st.xTip + 24, st.xCheek - 2, uu)
        const z = d * (lerp(st.halfW * 0.64, st.halfW, uu) + 2.6)
        return [x, y, z]
      },
      false,
    )
  })

  // Inner legshield (matte-black slim shield with Multifunction 3-in-1 key & storage pocket).
  sheetShell(
    apron,
    'matteTrim',
    12,
    10,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(118, 372, u)
      const x = lerp(380, 410, u) + s * s * 6
      const halfW = lerp(48, 36, u)
      return [x, y, s * halfW]
    },
    5.0,
    [1, 0, 0],
  )
  cyl(apron, 'dark', [404, 294, -18], 9.0, 6, 'x')
  cyl(apron, 'chrome', [407, 294, -18], 5.0, 4, 'x')
  box(apron, 'matteTrim', [404, 272, 0], [8, 16, 10], 0, 0.2)
  box(apron, 'black', [394, 236, 20], [16, 36, 22], 0.1, 0.16)

  // --- FLAT FLOORBOARD (`deck`) + CLEAN 10-POINT HEEL COVER (slim & capped below seat!) ---
  box(deck, 'matteTrim', [458, 108, 0], [156, 15, 122], 0, 0.18)
  for (let i = -2; i <= 2; i++) {
    box(deck, 'black', [458, 116.8, i * 20], [126, 2.2, 5.5], 0, 0.12)
  }
  pair((d) => {
    box(deck, 'matteTrim', [458, 94, d * 60], [162, 22, 12], 0, 0.22)
    sheetShell(
      deck,
      'matteTrim',
      6,
      4,
      (u, v) => {
        const y = lerp(104, 158, u)
        const x = lerp(396, 376, u) + v * 28
        return [x, y, d * lerp(58, 50, u)]
      },
      4.0,
      [0, 0.1, d],
    )
  })
  loftRings(
    deck,
    'matteTrim',
    [
      [526, 116, 50],
      [532, 166, 52],
      [530, 218, 54],
      [524, 268, 50],
    ].map(([x, y, hw]) =>
      Array.from({ length: 10 }, (_, i) => {
        const ang = (i / 10) * pi * 2
        return [x + Math.cos(ang) * 24, y, Math.sin(ang) * hw]
      }),
    ),
    { closedCap: true, stepsPerSpan: 2 },
  )

  // --- SLIM 2-TIER SEAT (`saddle`, 10-point smooth cross-section) ---
  const seatStations = [
    [494, 294, 270, 46],
    [546, 310, 276, 54],
    [614, 316, 280, 56],
    [682, 328, 288, 52],
    [744, 332, 296, 44],
    [788, 336, 308, 32],
  ]
  loftRings(
    saddle,
    'seat',
    seatStations.map(([x, yTop, yBot, hw]) => {
      const ym = (yTop + yBot) * 0.5
      const hy = (yTop - yBot) * 0.5
      return Array.from({ length: 10 }, (_, i) => {
        const ang = (i / 10) * pi * 2
        return [x, ym + Math.sin(ang) * hy, Math.cos(ang) * hw]
      })
    }),
    { closedCap: true, stepsPerSpan: 2 },
  )
  pair((d) => {
    curve(
      saddle,
      'thread',
      [
        [504, 292, d * 42],
        [562, 306, d * 52],
        [632, 310, d * 54],
        [702, 320, d * 49],
        [766, 324, d * 36],
      ],
      1.3,
      20,
    )
  })

  // --- SCULPTED REAR SIDE FAIRINGS (seamless swept curve + conformal MIO M3 125 livery!) ---
  const mioSideLiveryMat = makeCanvasMaterial(
    'mioSideLivery',
    512,
    256,
    (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H)
      // Diagonal vivid red-orange racing slash sweeping upward
      ctx.fillStyle = '#f03a17'
      ctx.beginPath()
      ctx.moveTo(28, H - 40)
      ctx.lineTo(156, 72)
      ctx.lineTo(294, 42)
      ctx.lineTo(132, H - 28)
      ctx.closePath()
      ctx.fill()

      // Fine matte-black horizontal speed stripes cutting across red-orange
      ctx.fillStyle = '#1b1d22'
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(46 + i * 8, 118 + i * 16, 134, 5)
      }

      // Ice-blue dynamic diagonal wedge
      ctx.fillStyle = '#8cc6ea'
      ctx.beginPath()
      ctx.moveTo(192, 162)
      ctx.lineTo(428, 36)
      ctx.lineTo(466, 52)
      ctx.lineTo(226, 182)
      ctx.closePath()
      ctx.fill()

      // Stylized outlined "M3" graphic
      ctx.save()
      ctx.translate(212, 168)
      ctx.rotate(-0.34)
      ctx.font = 'italic 900 108px Arial'
      ctx.lineWidth = 7
      ctx.strokeStyle = '#8cc6ea'
      ctx.strokeText('M3', 0, 0)
      ctx.fillStyle = '#16181d'
      ctx.fillText('M3', 0, 0)
      ctx.restore()

      // Small yellow/lime "MIO 125" & "MULTI" accents
      ctx.save()
      ctx.translate(320, 74)
      ctx.rotate(-0.3)
      ctx.fillStyle = '#d9f99d'
      ctx.font = 'italic bold 22px Arial'
      ctx.fillText('MIO 125', 0, 0)
      ctx.restore()

      ctx.save()
      ctx.translate(260, 198)
      ctx.rotate(-0.32)
      ctx.fillStyle = '#e4f046'
      ctx.font = 'italic bold 24px Arial'
      ctx.fillText('MULTI', 0, 0)
      ctx.restore()
    },
    { roughness: 0.28, metalness: 0.2 },
  )

  pair((d) => {
    // Main sculpted matte charcoal-black rear side fairing sweeping smoothly to tail tip!
    sheetShell(
      rear,
      'paint',
      16,
      10,
      (u, v) => rearFlankPoint(u, v, d, 0),
      4.2,
      [0, 0.2, d],
    )
    // Conformal curved MIO M3 125 decal (readable left-to-right on BOTH sides!).
    addConformalDecal(
      rear,
      mioSideLiveryMat,
      10,
      6,
      (u, v) => {
        const uu = lerp(0.14, 0.88, d === 1 ? u : 1 - u)
        const vv = lerp(0.16, 0.92, v)
        return rearFlankPoint(uu, vv, d, 2.8)
      },
      false,
    )
    // Crisp forward side intake crease hugging flank contour.
    panel(
      rear,
      'matteTrim',
      [
        [534, 168, 0.4, 2, d * 56],
        [574, 200, 14, 4, d * 60],
        [612, 224, 16, 4, d * 59],
        [632, 232, 0.4, 1, d * 55],
      ],
      0.7,
    )
    bolt(rear, [626, 286, d * 58], 2.0)
  })
  // Solid enclosed forward inner panel closing the rear fairing cavity cleanly against the heel riser!
  sheetShell(
    rear,
    'matteTrim',
    8,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(136, 266, u)
      const x = lerp(522, 506, u) + s * s * 8
      const hw = lerp(48, 54, u)
      return [x, y, s * hw]
    },
    4.0,
    [-1, 0, 0],
  )

  // Sleek matte-black grab rail.
  pair((d) => {
    curve(
      rear,
      'matteTrim',
      [
        [714, 322, d * 40],
        [758, 336, d * 42],
        [804, 348, d * 28],
        [824, 353, d * 12],
        [826, 353, 0],
      ],
      5.2,
      24,
    )
    bolt(rear, [724, 324, d * 45], 2.0)
  })

  // --- SHARP M-MOTIF CLEAR/RUBY TAILLIGHT (`tail`) ---
  loftRings(
    tail,
    'black',
    [
      [
        [794, 326, 0],
        [798, 322, 32],
        [802, 306, 27],
        [798, 300, 0],
        [802, 306, -27],
        [798, 322, -32],
      ],
      [
        [842, 334, 0],
        [844, 328, 18],
        [846, 314, 14],
        [842, 310, 0],
        [846, 314, -14],
        [844, 328, -18],
      ],
    ],
    { closedCap: true, stepsPerSpan: 2 },
  )
  box(tail, 'red', [839, 322, 0], [10, 14, 22], -0.22, 0.2)
  box(tail, 'redLens', [845, 322, 0], [10, 18, 28], -0.24, 0.22)
  pair((d) => {
    sheetShell(
      tail,
      'chrome',
      8,
      6,
      (u, v) => {
        const x = lerp(792, 840, u)
        const yBot = lerp(304, 314, u)
        const yTop = lerp(318, 330, u)
        const y = lerp(yBot, yTop, v)
        const halfW = lerp(33, 17, u)
        return [x, y, d * halfW]
      },
      1.6,
      [0.3, 0.1, d],
    )
    box(tail, 'amberLens', [816, 316, d * 25], [10, 6, 4.2], -0.2, 0.15)
    sheetShell(
      tail,
      'lens',
      8,
      6,
      (u, v) => {
        const x = lerp(790, 842, u)
        const yBot = lerp(303, 313, u)
        const yTop = lerp(319, 331, u)
        const y = lerp(yBot, yTop, v)
        const halfW = lerp(36, 19, u)
        return [x, y, d * halfW]
      },
      1.4,
      [0.3, 0.1, d],
    )
  })
}

function buildEngineAndCVT(w, part, kit, model) {
  const { box, bolt, tube, cyl, curve, ring, annulus, plate, panel, sheetShell } = w
  const allowed = new Set(partsForModel(model).map((p) => p.id))
  function mount(id, zone, at, scale, rot = 0) {
    if (!allowed.has(id)) return null
    const child = kit.getObjectByName(id)
    if (!child) return null
    const g = part(id, zone)
    const holder = assembly(g, '', at)
    child.position.set(0, 0, 0)
    child.rotation.set(0, 0, 0)
    holder.add(child)
    holder.scale.setScalar(scale)
    holder.rotation.z = rot
    return child
  }

  // --- LEFT SIDE: YAMAHA BLUE CORE CVT, KICKSTARTER, EXPOSED SILVER GEARBOX & COMPACT AIRBOX ---
  const base = part('housing', 3)
  const lid = part('lid', 3)
  const duct = part('duct', 3)
  const perimeter = [
    [594, 96],
    [604, 118],
    [624, 128],
    [674, 126],
    [734, 126],
    [756, 116],
    [770, 98],
    [770, 80],
    [752, 64],
    [726, 58],
    [658, 60],
    [620, 64],
    [602, 74],
  ]
  for (const [g, z] of [
    [base, 44],
    [lid, 86],
  ]) {
    plate(g, 'cvtBlack', perimeter, z, 8, 2.8)
    curve(
      g,
      'steel',
      perimeter.map(([x, y]) => [x, y, z + 4.2]),
      1.1,
      48,
      true,
    )
    for (let i = 0; i < perimeter.length; i += 2) {
      const [x, y] = perimeter[i]
      cyl(g, 'alloy', [x, y, z + 4], 3.8, 5.5)
      bolt(g, [x, y, z + 6.8], 2.2)
    }
  }
  {
    const rimP = [],
      rimU = []
    for (let i = 0; i < perimeter.length; i++) {
      const [x0, y0] = perimeter[i]
      const [x1, y1] = perimeter[(i + 1) % perimeter.length]
      const z0 = 44,
        z1 = 84
      rimP.push(x0, y0, z0, x1, y1, z0, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y0, z1)
      rimU.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
    }
    const rimGeo = new T.BufferGeometry()
    rimGeo.setAttribute('position', new T.Float32BufferAttribute(rimP, 3))
    rimGeo.setAttribute('uv', new T.Float32BufferAttribute(rimU, 2))
    rimGeo.computeVertexNormals()
    w.put(base, 'cvtBlack', rimGeo)
  }
  panel(
    lid,
    'cvtBlack',
    [
      [598, 95, 0.2, 1, 91],
      [608, 95, 19, 6, 91],
      [626, 96, 30, 14, 91],
      [652, 97, 29, 15, 91],
      [694, 94, 24, 13, 91],
      [732, 95, 32, 15, 91],
      [757, 95, 22, 10, 91],
      [770, 95, 0.3, 1, 91],
    ],
    0.84,
  )
  // Embossed `YAMAHA` shifted cleanly right so kickstarter never obscures it!
  const yamahaCvtMat = makeCanvasMaterial(
    'mioYamahaCvt',
    256,
    64,
    (ctx, W) => {
      ctx.fillStyle = '#9aa1ad'
      ctx.font = 'bold 40px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('YAMAHA', W / 2, 46)
    },
    { roughness: 0.44, metalness: 0.58 },
  )
  addDecal(lid, yamahaCvtMat, [728, 86, 108.5], [0, 0, 0], [44, 11])

  // Compact folding black kickstarter lever clearing YAMAHA badge.
  cyl(lid, 'cvtBlack', [652, 94, 109], 6.5, 6)
  bolt(lid, [652, 94, 112.5], 2.4)
  curve(
    lid,
    'black',
    [
      [652, 94, 112],
      [672, 96, 114],
      [698, 104, 113],
    ],
    3.6,
    14,
  )
  cyl(lid, 'rubber', [700, 106, 118], 4.6, 16)
  for (let i = 0; i < 4; i++) ring(lid, 'matteTrim', [700, 106, 112 + i * 3.5], 4.8, 0.55)

  // Exposed silver cast-aluminum final-drive gearbox housing behind CVT cover.
  cyl(base, 'alloy', [758, 104, 62], 24, 34)
  cyl(base, 'alloy', [774, 114, 64], 15, 28)
  for (const [bx, by] of [
    [746, 122],
    [772, 128],
    [784, 102],
    [758, 82],
  ]) {
    bolt(base, [bx, by, 79], 2.2)
  }

  // Compact angular matte-black airbox (`duct`) + intake hose.
  plate(
    duct,
    'matteTrim',
    [
      [618, 134],
      [626, 166],
      [668, 184],
      [724, 180],
      [742, 150],
      [738, 132],
    ],
    68,
    24,
    3,
  )
  for (const x of [636, 676, 716, 734]) bolt(duct, [x, 138, 82.5], 2.2)
  curve(
    duct,
    'rubber',
    [
      [624, 154, 62],
      [600, 152, 46],
      [584, 148, 18],
    ],
    7.2,
    16,
  )

  for (const [id, x, r] of [
    ['primary', 636, 27],
    ['secondary', 735, 30],
  ]) {
    const g = part(id, 3)
    for (const d of [-1, 1]) {
      cyl(g, 'alloy', [x, 96, 62 + d * 7.5], d < 0 ? r : 13, 7, 'z', 48, d < 0 ? 13 / r : r / 13)
      ring(g, 'chrome', [x, 96, 62 + d * 11], r - 1, 0.65)
    }
    cyl(g, 'chrome', [x, 96, 64], 6, 36)
    if (id === 'primary') {
      around(15, (a) => box(g, 'alloy', circle(x, 96, 17, a, 74), [16, 1.1, 3], a + 0.28, 0.08))
      cyl(g, 'dark', [x, 96, 82], 7, 4, 'z', 6)
      const roller = part('roller', 3)
      around(6, (a) => {
        const p = circle(x, 96, 17, a, 49)
        cyl(roller, 'rubber', p, 4.3, 6)
        annulus(roller, 'gold', [...p.slice(0, 2), 52], 3, 1.65, 1)
      })
    }
  }
  const clutch = mount('clutch', 3, [735, 96, 80], 0.404)
  if (clutch) {
    const bell = assembly(clutch, '')
    annulus(bell, 'dark', [0, 0, 17], 59, 56, 23)
    annulus(bell, 'steel', [0, 0, 30], 58, 18, 4, 10)
    ring(bell, 'chrome', [0, 0, 32], 51, 1.6)
    cyl(bell, 'dark', [0, 0, 35], 13, 9, 'z', 6)
  }
  const belt = part('belt', 3)
  const pos = [],
    uv = [],
    indices = [],
    outline = []
  for (const side of [1, -1]) {
    for (let i = 0; i <= 36; i++) {
      const a = (pi * i) / 36 - (side * pi) / 2
      outline.push([side === 1 ? 735 : 636, Math.cos(a), Math.sin(a)])
    }
  }
  outline.push(outline[0])
  const profile = [
    [26, -3],
    [30, -4],
    [30, 4],
    [26, 3],
    [26, -3],
  ]
  let distance = 0
  for (let i = 0; i < outline.length; i++) {
    const [x, dx, dy] = outline[i]
    if (i) distance += x === outline[i - 1][0] ? (28 * pi) / 36 : 99
    for (let j = 0; j < 4; j++) {
      const k = pos.length / 3
      for (let edge = 0; edge < 2; edge++) {
        const [r, z] = profile[j + edge]
        pos.push(x + dx * r, 96 + dy * r, 62 + z)
        uv.push(distance / 48, edge * 0.15)
      }
      if (i) indices.push(k - 8, k, k + 1, k - 8, k + 1, k - 7)
    }
  }
  const bGeo = new T.BufferGeometry()
  bGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  bGeo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  bGeo.setIndex(indices)
  bGeo.computeVertexNormals()
  w.put(belt, 'rubber', bGeo)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 20; i++) box(belt, 'dark', [638 + 5 * i, 96 + d * 25, 62], [2.8, 2.5, 7])
    around(30, (a) => {
      if (d * Math.cos(a) > 0) box(belt, 'dark', circle(d === 1 ? 735 : 636, 96, 25, a, 62), [2.5, 2.8, 7], a)
    })
  }

  // --- 124.9cc AIR-COOLED BLUE CORE ENGINE (NO RADIATOR) ---
  const a = 1.22,
    dx = 634,
    dy = 101
  const along = (dist, z = 0) => [dx - dist * Math.sin(a), dy + dist * Math.cos(a), z]
  mount('crank', 2, along(0), 0.58)
  mount('rod', 2, along(37), 0.54, a)
  mount('piston', 2, along(64), 0.54, a)
  const barrel = mount('barrel', 2, along(65), 0.57, a)
  if (barrel) barrel.rotation.x = -pi / 2
  mount('head', 2, along(88), 0.41, a)
  mount('plug', 2, along(98, 30), 0.6, a - 0.55)
  mount('throttle', 2, along(96, -28), 0.36, a)
  mount('injector', 2, along(104, -18), 0.46, a)
  mount('stator', 2, along(0, -40), 0.42)

  const crankcase = part('case', 2)
  cyl(crankcase, 'dark', along(0), 37, 74)
  for (const z of [-38, 38]) {
    cyl(crankcase, 'cvtBlack', along(0, z), 32, 6)
    cyl(crankcase, 'steel', along(0, z * 1.1), 13, 3)
  }
  cyl(crankcase, 'matteTrim', [628, 106, -54], 34, 16)
  annulus(crankcase, 'black', [628, 106, -63], 30, 12, 4)
  around(10, (ang) => {
    box(crankcase, 'alloy', circle(628, 106, 20, ang, -60), [14, 2.2, 3], ang + 0.35, 0.08)
  })
  for (let i = -3; i <= 3; i++) {
    box(crankcase, 'black', [628, 106 + i * 6.5, -66], [42, 2.0, 2.2])
  }

  // --- REAR MONOSHOCK, SWINGARM, STANDS, LONG SLIM REAR MUDGUARD & 2PH MUFFLER ---
  const shock = part('shock', 3)
  const swing = part('swing', 3)
  const flap = part('flap', 3)
  const pipe = part('pipe', 2)
  const muffler = part('muffler', 3)

  const sk = assembly(shock, '', [748, 122, 48])
  sk.rotation.z = 0.25
  cyl(sk, 'chrome', [0, 68, 0], 4, 138, 'y')
  cyl(sk, 'black', [0, 108, 0], 8.5, 56, 'y')
  w.spring(sk, [0, 68, 0], 11.4, 106, 13, 2.35, 'glossBlack')
  for (const y of [10, 122]) cyl(sk, 'steel', [0, y, 0], 13.5, 4.5, 'y')
  for (const y of [0, 136]) bolt(sk, [0, y, 3], 5.5)

  pair((d) => {
    tube(swing, 'dark', [572, 100, d * 48], [757, 103, d * 48], 10.5)
    bolt(swing, [757, 103, d * 56], 4.8)
  })
  tube(swing, 'black', [586, 70, 44], [520, 60, 48], 4.5)
  tube(swing, 'black', [572, 66, 32], [504, 56, 32], 4.6)
  tube(swing, 'steel', [514, 62, 33], [566, 62, 33], 1.8)
  for (let i = 0; i < 8; i++) ring(swing, 'chrome', [524 + i * 3, 62, 33], 2.7, 0.55, 'x')

  sheetShell(
    flap,
    'matteTrim',
    12,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const x = 824 + u * 64
      const y = 294 - u ** 0.96 * 132 - s * s * (8 * (1 - u * 0.5))
      const halfW = 32 * (1 - 0.62 * u)
      return [x, y, s * halfW]
    },
    3.0,
    [1, 0.55, 0],
  )
  box(flap, 'dark', [854, 240, 0], [5, 34, 66], 0.36, 0.1)
  box(flap, 'red', [866, 224, 0], [6, 6.5, 28], 0.36, 0.1)

  curve(
    pipe,
    'steel',
    [
      [530, 114, -27],
      [546, 58, -50],
      [612, 48, -64],
      [718, 82, -74],
    ],
    7.0,
    28,
  )
  const m = assembly(muffler, '', [754, 108, -76])
  m.rotation.z = 0.28
  cyl(m, 'black', [0, 0, 0], 26, 152, 'x', 32, 0.84)
  cyl(m, 'dark', [74, 0, 0], 22, 14, 'x', 24, 0.7)
  cyl(m, 'recess', [82, 0, 0], 12.5, 6, 'x')
  panel(
    m,
    'matteTrim',
    [
      [-70, 2, 0.5, 1, -20],
      [-52, 2, 16, 6, -23],
      [-6, 3, 20, 8, -24],
      [40, 4, 20, 7, -24],
      [64, 4, 8, 4, -23],
      [69, 4, 0.5, 0.5, -23],
    ],
    0.66,
  )
  for (let i = 0; i < 3; i++) tube(m, 'dark', [-24, 8 - i * 6, -32], [20, 9 - i * 6, -32], 1.2)
  for (const x of [-40, 40]) bolt(m, [x, 0, -31], 2.5)

  // --- BATTERY, ECU, COIL, 4.2L TANK & EXPOSED FOLDING SILVER PILLION PEGS ---
  const battery = part('battery', 1)
  box(battery, 'black', [448, 96, 0], [64, 38, 50], 0, 0.08)
  box(battery, 'dark', [448, 115, 0], [66, 6, 52], 0, 0.08)
  box(battery, 'stripe', [448, 96, 26], [44, 18, 0.5])
  for (const sign of [-1, 1]) {
    const x = 448 + sign * 23
    box(battery, sign > 0 ? 'red' : 'steel', [x, 119, 16], [12, 6, 12], 0, 0.2)
    bolt(battery, [x, 119, 23], 2)
    curve(
      battery,
      sign > 0 ? 'red' : 'black',
      [
        [x, 120, 20],
        [x + sign * 8, 124, 24],
        [x + sign * 24, 116, 25],
        [x + sign * 30, 110, 10],
      ],
      1.6,
    )
  }
  mount('ecu', 1, [554, 206, 24], 0.44)
  mount('coil', 1, [569, 180, 14], 0.44)
  const tank = part('tank', 1)
  box(tank, 'dark', [666, 254, 0], [116, 40, 72], 0.14, 0.34)
  cyl(tank, 'chrome', [688, 276, 0], 15, 7, 'y')
  const rest = part('pegs', 1)
  pair((d) => {
    tube(rest, 'black', [576, 122, 42 * d], [584, 144, 68 * d], 5.6)
    tube(rest, 'alloy', [584, 144, 70 * d], [608, 174, 70 * d], 5.2)
    tube(rest, 'rubber', [582, 148, 74 * d], [604, 172, 74 * d], 3.5)
  })
}

export function buildMioM3(w, part, kit, model) {
  buildWheelsAndBrakes(w, part)
  buildFrontEnd(w, part)
  buildBodyAndFrame(w, part)
  buildEngineAndCVT(w, part, kit, model)
}
