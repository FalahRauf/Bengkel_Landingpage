import * as T from 'three'
import { partsForModel } from '../../../data/anatomyCollection.js'
import { around, circle, pi, assembly } from '../../../../tools/anatomy/parts.mjs'

const pair = (fn) => [-1, 1].forEach(fn)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t

// Honda CB150R StreetFire SE (2023-2024 Fury Matte Red + Titanium Shrouds + Showa Gold USD).
export const CB150R_MATERIALS = {
  paint: {
    color: 0xc8161c,
    metalness: 0.44,
    roughness: 0.3,
    kind: 'flake',
    depth: 0.024,
    coat: 0.56,
    coatRough: 0.22,
  },
  shroudGrey: {
    color: 0x626770,
    metalness: 0.54,
    roughness: 0.3,
    kind: 'flake',
    depth: 0.022,
    coat: 0.62,
    coatRough: 0.18,
  },
  usdGold: {
    color: 0xcc9720,
    metalness: 0.88,
    roughness: 0.2,
    kind: 'turned',
    depth: 0.04,
    coat: 0.55,
    coatRough: 0.16,
  },
  bronzeWheel: {
    color: 0x6c4e34,
    metalness: 0.72,
    roughness: 0.28,
    kind: 'grain',
    depth: 0.05,
    coat: 0.42,
    coatRough: 0.22,
  },
  bronzeEngine: {
    color: 0x916c46,
    metalness: 0.68,
    roughness: 0.34,
    kind: 'grain',
    depth: 0.14,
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
    color: 0x1a1b20,
    metalness: 0.08,
    roughness: 0.6,
    kind: 'grain',
    depth: 0.18,
  },
  seat: {
    color: 0x18191d,
    metalness: 0,
    roughness: 0.68,
    kind: 'vinyl',
    depth: 0.5,
  },
  thread: {
    color: 0x3a3c44,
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
    color: 0xe6f2fc,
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
    color: 0xc80a0e,
    roughness: 0.08,
    metalness: 0.12,
    ior: 1.5,
    clearcoat: 0.98,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.88,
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
        if (!flip) ix.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
        else ix.push(k - cols - 2, k, k - 1, k - cols - 2, k - cols - 1, k)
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

function buildWavyDisc(w, disc, x, y, z, rad, lite) {
  const outer = new T.Shape()
  const segs = lite ? 60 : 96
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * pi * 2
    const wave = rad + Math.sin(a * 10) * 2.4
    const px = Math.cos(a) * wave
    const py = Math.sin(a) * wave
    if (i === 0) outer.moveTo(px, py)
    else outer.lineTo(px, py)
  }
  const inner = new T.Path()
  inner.absarc(0, 0, rad - 14.5, 0, pi * 2, true)
  outer.holes.push(inner)
  const count = lite ? 10 : 20
  around(count, (a) => {
    const h = new T.Path()
    const hr = rad - 7.5
    h.absarc(Math.cos(a) * hr, Math.sin(a) * hr, 1.9, 0, pi * 2, true)
    outer.holes.push(h)
  })
  const geo = new T.ExtrudeGeometry(outer, { depth: 2.6, bevelEnabled: false, curveSegments: 8 })
  const mesh = w.put(disc, 'steel', geo)
  mesh.position.set(x, y, z - 1.3)
  w.annulus(disc, 'dark', [x, y, z], 24, 11, 3.2)
  around(5, (a) => {
    w.tube(disc, 'dark', circle(x, y, 16, a, z), circle(x, y, rad - 14.5, a + 0.36, z), 3.0)
    w.bolt(disc, circle(x, y, 15, a, z + 2.2), 2.1)
  })
}

function buildWheelsAndBrakes(w, part) {
  const { lite, box, oval, cyl, ring, tube, plate, annulus, curve, bolt } = w
  for (const front of [true, false]) {
    const x = front ? 243 : 757
    const r = front ? 118 : 120
    const R = 88
    const width = front ? 20 : 26
    const tyre = part(front ? 'tire' : 'rearTire', front ? 0 : 3)
    const rim = part(front ? 'rim' : 'rearRim', front ? 0 : 3)
    const circleAt = (a, rad, z) => circle(x, r, rad, a, z)

    const rows = lite ? 64 : 104
    const cols = lite ? 20 : 30
    const p = [],
      uv = [],
      ix = []
    const signed = (n, e) => Math.sign(n) * Math.abs(n) ** e
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const a = (i / rows) * pi * 2
        const t = (j / cols) * pi * 2
        const rad = r - 16 + 16 * signed(Math.cos(t), 0.72)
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
      for (const rad of [R + 4, R + 11, r - 10]) {
        ring(tyre, 'rubber', [x, r, z * 0.94], rad, 0.45)
      }
      around(lite ? 28 : 44, (a, i) => {
        const tilt = d * (i % 2 ? 0.14 : 0.09)
        const pts = [
          [0.45, r - 0.5, 0.08],
          [0.64, r - 0.7, 0.5],
          [0.82, r - 2.2, 0.8],
          [1.0, r - 6.0, 0.94],
        ]
        curve(
          tyre,
          'recess',
          pts.map(([k, rad, wz]) => circleAt(a + k * tilt, rad, z * wz)),
          i % 2 ? 0.82 : 0.62,
          6,
        )
      })
      ring(rim, 'bronzeWheel', [x, r, z * 0.82], R, 2.5)
      ring(rim, 'bronzeWheel', [x, r, z * 0.74], R - 4.4, 1.8)
    })
    cyl(rim, 'black', [x, r - R + 5.5, 2], 1.8, 7, 'y', 8)
    cyl(rim, 'gold', [x, r - R + 9.2, 2], 1.8, 2.0, 'y', 8)

    annulus(rim, 'bronzeWheel', [x, r, 0], R, R - 4.6, width * 1.44)
    cyl(rim, 'bronzeWheel', [x, r, 0], front ? 17 : 22, front ? 40 : 52)
    cyl(rim, 'dark', [x, r, 0], 11, front ? 46 : 58)

    // 17" Burnt-Bronze 5 split-Y cast sport spokes.
    around(5, (a) => {
      const g = assembly(rim, '', [x, r, 0])
      g.rotation.z = a
      plate(
        g,
        'bronzeWheel',
        [
          [12, -5.8],
          [29, -4.6],
          [R - 4, -22.5],
          [R - 3, -17.5],
          [38, 0],
          [R - 3, 17.5],
          [R - 4, 22.5],
          [29, 4.6],
          [12, 5.8],
        ],
        0,
        9.0,
        1.4,
      )
      for (const s of [-1, 1]) {
        tube(g, 'bronzeWheel', [22, s * 2.0, 4.4], [R - 5, s * 18.5, 4.0], 1.2)
        tube(g, 'bronzeWheel', [22, s * 2.0, -4.4], [R - 5, s * 18.5, -4.0], 1.2)
      }
    })

    if (front) {
      const rad = 54
      const z = 25
      const disc = part('disc', 0)
      buildWavyDisc(w, disc, x, r, z, rad, lite)

      const bearing = part('bearing', 0)
      annulus(bearing, 'chrome', [x, r, 26], 12, 6, 5.5)
      around(8, (a) => oval(bearing, 'steel', circleAt(a, 9, 26), [1.4, 1.4, 1.4]))

      const cal = part('caliper', 0)
      const cx = x + 44
      const cy = r - 6
      box(cal, 'matteTrim', [cx, cy, 32], [18, 36, 13], -0.2, 0.22)
      box(cal, 'black', [cx - 6, cy + 14, 28], [15, 11, 10], -0.35, 0.16)
      for (const h of [-9, 9]) {
        cyl(cal, 'dark', [cx + 1, cy + h, 38.5], 6.0, 4.5)
        bolt(cal, [cx + 1, cy + h, 41], 2.1)
      }
      cyl(cal, 'chrome', [cx + 5, cy + 16, 34], 1.6, 5, 'y', 6)

      const pads = part('pads', 0)
      for (const s of [-1, 1]) {
        box(pads, 'copper', [cx - 2, cy - 1, z + s * 4.6], [13, 19, 2.6], -0.2, 0.08)
        box(pads, 'steel', [cx - 2, cy - 1, z + s * 6.2], [14, 20, 1.2], -0.2, 0.06)
      }
      curve(
        cal,
        'rubber',
        [
          [cx + 12, cy + 18, 34],
          [x + 58, 210, 38],
          [x + 86, 310, 34],
          [x + 114, 384, 28],
        ],
        2.1,
        18,
      )
    } else {
      // Rear wavy disc brake on the right (-Z) side!
      buildWavyDisc(w, rim, x, r, -29, 42, lite)
      box(rim, 'matteTrim', [x + 26, r + 26, -34], [24, 18, 12], 0.4, 0.2)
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

  // --- SHOWA 37mm GOLD INVERTED USD FORKS ---
  pair((d) => {
    const z = 34 * d
    // Massive bright anodized gold upper outer slider tubes
    tube(fork, 'usdGold', [276, 204, z], [344, 382, z], 11.8)
    // Fork seals & polished chrome lower inner stanchions
    const seal = assembly(fork, '', [276, 204, z])
    seal.rotation.z = -0.36
    cyl(seal, 'rubber', [0, 0, 0], 12.2, 6.5, 'y')
    ring(seal, 'black', [0, 3.2, 0], 11.8, 0.8, 'y')
    tube(fork, 'chrome', [243, 118, z], [276, 204, z], 8.2)
    // Cast silver lower axle clamp lugs
    box(fork, 'alloy', [248, 126, z], [22, 34, 16], -0.36, 0.2)
    cyl(fork, 'alloy', [243, 118, z + d * 8], 6.8, 8)
    bolt(fork, [243, 118, z + d * 12], 3.4)
  })
  cyl(fork, 'steel', [243, 118, 0], 5.2, 82)
  // Upper & lower black triple clamps
  for (const [cx, cy] of [
    [326, 336],
    [342, 378],
  ]) {
    box(fork, 'black', [cx, cy, 0], [26, 11, 86], -0.36, 0.18)
  }
  tube(fork, 'steel', [326, 336, 0], [348, 392, 0], 9.8)
  for (const [x, y] of [
    [328, 344],
    [342, 382],
  ]) {
    annulus(bearing, 'chrome', [x, y, 0], 14, 9.5, 6.5, 16, 'y')
    around(10, (a) => oval(bearing, 'steel', [x + Math.cos(a) * 11.5, y, Math.sin(a) * 11.5], [1.6, 1.6, 1.6]))
  }

  // --- AGGRESSIVE FURY MATTE RED FRONT FENDER ---
  sheetShell(
    fender,
    'paint',
    18,
    12,
    (u, v) => {
      const s = v * 2 - 1
      const a = 2.28 - u * 1.64
      const rad = 128 + (u < 0.2 ? (0.2 - u) * 14 : 0) - s * s * 14
      const halfW = 28 + Math.sin(u * pi) * 12
      return [243 + Math.cos(a) * rad, 118 + Math.sin(a) * rad, s * halfW]
    },
    3.6,
    [0, 1, 0],
  )
  pair((d) => {
    box(fender, 'paint', [266, 184, d * 36], [26, 56, 5.5], -0.36, 0.18)
    box(fender, 'matteTrim', [278, 174, d * 36], [14, 34, 4.5], -0.36, 0.14)
    bolt(fender, [264, 164, d * 39], 2.0)
  })

  // --- COMPACT STREETFIGHTER LED HEADLIGHT MASK (`headlight`, sleek swept angle) ---
  loftRings(
    lamp,
    'matteTrim',
    [
      [
        [312, 376, 0],
        [316, 370, 32],
        [319, 338, 36],
        [316, 308, 28],
        [310, 298, 0],
        [316, 308, -28],
        [319, 338, -36],
        [316, 370, -32],
      ],
      [
        [286, 362, 0],
        [290, 356, 26],
        [294, 330, 28],
        [290, 306, 20],
        [284, 300, 0],
        [290, 306, -20],
        [294, 330, -28],
        [290, 356, -26],
      ],
    ],
    { closedCap: true, stepsPerSpan: 2 },
  )
  // Titanium grey side headlight cheeks
  pair((d) => {
    sheetShell(
      lamp,
      'shroudGrey',
      8,
      6,
      (u, v) => {
        const y = lerp(304, 366, u)
        const x = lerp(290, 318, v)
        return [x, y, d * (lerp(26, 37, v) + Math.sin(u * pi) * 3)]
      },
      2.2,
      [0, 0.2, d],
    )
    // Slim stalk LED front turn signals
    tube(lamp, 'black', [312, 364, d * 34], [312, 366, d * 52], 2.2)
    box(lamp, 'amberLens', [310, 366, d * 60], [6, 5, 16], 0, 0.2)
  })
  // Multi-tier chrome LED reflector + clear curved physical lens
  sheetShell(
    lamp,
    'chrome',
    8,
    10,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(304, 360, u)
      const x = lerp(290, 286, u) + s * s * 13
      const z = s * lerp(18, 27, Math.sin(u * pi))
      return [x, y, z]
    },
    2.2,
    [-1, 0.15, 0],
  )
  box(lamp, 'mirror', [285, 340, 0], [5, 5, 32], 0, 0.18)
  box(lamp, 'mirror', [288, 322, 0], [5, 5, 24], 0, 0.18)
  sheetShell(
    lamp,
    'lens',
    10,
    12,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(300, 364, u)
      const x = lerp(282, 278, u) + s * s * 15 - 3
      const z = s * lerp(20, 30, Math.sin(u * pi * 0.9))
      return [x, y, z]
    },
    1.8,
    [-1, 0.2, 0],
  )
  // Small angled front plate bracket under headlight
  box(lamp, 'matteTrim', [280, 292, 0], [26, 3.0, 20], -0.25, 0.12)

  // --- NAKED TAPERED HANDLEBAR, FULL-DIGITAL LCD SPEEDOMETER & SPORT MIRRORS ---
  pair((d) => {
    cyl(bar, 'alloy', [342, 392, d * 20], 6.5, 20, 'y')
  })
  curve(
    bar,
    'black',
    [
      [346, 402, -138],
      [340, 404, -76],
      [342, 398, -28],
      [342, 398, 28],
      [340, 404, 76],
      [346, 402, 138],
    ],
    5.8,
    26,
  )
  pair((d) => {
    tube(bar, 'rubber', [342, 402, d * 94], [346, 402, d * 138], 8.2)
    cyl(bar, 'black', [346, 402, d * 141], 8.6, 5)
    box(bar, 'matteTrim', [341, 403, d * 80], [20, 22, 18], 0, 0.18)
    // Clutch (+Z) & brake (-Z) levers
    curve(
      bar,
      'alloy',
      [
        [330, 401, d * 80],
        [322, 400, d * 106],
        [332, 399, d * 132],
      ],
      2.6,
      10,
    )
    oval(bar, 'alloy', [333, 399, d * 134], [3.6, 3.6, 3.6])
    if (d === -1) box(bar, 'black', [338, 418, d * 78], [14, 13, 18], 0, 0.16)
    // Angular sport mirrors
    curve(
      bar,
      'black',
      [
        [340, 416, d * 74],
        [344, 456, d * 88],
        [348, 488, d * 106],
      ],
      2.5,
      14,
    )
    const mirrorHousing = assembly(bar, '', [350, 492, d * 110])
    mirrorHousing.rotation.set(0.08 * d, 0.24 * d, -0.14)
    box(mirrorHousing, 'matteTrim', [-3, 0, 0], [8, 22, 32], 0, 0.28)
    box(mirrorHousing, 'mirror', [1.8, 0, 0], [2, 18, 28], 0, 0.2)
  })
  // Full-digital negative LCD speedometer pod facing rider (+X)
  const pod = assembly(bar, '', [322, 386, 0])
  pod.rotation.order = 'YXZ'
  pod.rotation.set(0.45, pi / 2, 0)
  box(pod, 'matteTrim', [0, 0, -3], [58, 28, 8], 0, 0.2)
  const gaugeMat = makeCanvasMaterial(
    'cbGauge',
    256,
    128,
    (ctx, W, H) => {
      ctx.fillStyle = '#090d14'
      ctx.beginPath()
      ctx.roundRect(4, 4, W - 8, H - 8, 16)
      ctx.fill()
      ctx.strokeStyle = '#334155'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fillStyle = '#38bdf8'
      for (let i = 0; i < 16; i++) {
        ctx.fillRect(20 + i * 13, 22, 9, i < 10 ? 14 : 20)
      }
      ctx.fillStyle = '#f8fafc'
      ctx.font = 'bold 48px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('00', 102, 92)
      ctx.font = 'bold 16px Arial'
      ctx.fillStyle = '#94a3b8'
      ctx.fillText('km/h', 102, 112)
      ctx.fillStyle = '#22c55e'
      ctx.font = 'bold 28px monospace'
      ctx.fillText('N', 194, 86)
    },
    { roughness: 0.16, metalness: 0.1, emissive: 0x0a1c2e, emissiveIntensity: 0.55 },
  )
  addDecal(pod, gaugeMat, [0, 0, 1.5], [0, 0, 0], [52, 24])
}

function tankSurfacePoint(u, v, d, out = 0) {
  const x = lerp(388, 578, u)
  const yBot = lerp(304, 272, u ** 1.08)
  const yTop = lerp(346, 326, u) + Math.sin(u * pi) * 78 + (u > 0.2 && u < 0.72 ? 12 : 0)
  const y = lerp(yBot, yTop, v)
  const wMax = lerp(46, 62, Math.sin(clamp(u / 0.42, 0, 1) * pi * 0.5)) * (1 - u ** 2 * 0.44)
  const bulge = Math.sin(v * pi * 0.9) * 0.25 + 0.75
  return [x, y, d * (wMax * bulge + out)]
}

function rearTailPoint(u, v, d, out = 0) {
  const x = lerp(562, 816, u)
  const yBot = lerp(272, 344, u ** 0.95)
  const yTop = lerp(304, 376, u ** 0.85)
  const y = lerp(yBot, yTop, v)
  const halfW = lerp(48, 16, u ** 1.15) + Math.sin(v * pi) * lerp(8, 2, u)
  return [x, y, d * (halfW + out)]
}

function buildBodyAndFrame(w, part) {
  const { box, cyl, tube, curve, bolt, sheetShell, loftRings } = w
  const frame = part('chassis', 1)
  const tank = part('tank', 1)
  const apron = part('apron', 1)
  const deck = part('deck', 1)
  const saddle = part('saddle', 1)
  const rear = part('fairing', 2)
  const tail = part('tail', 2)

  // --- DIAMOND TRUSS / TRELLIS STEEL FRAME (`chassis`) ---
  tube(frame, 'black', [342, 378, 0], [362, 304, 0], 12.5)
  pair((d) => {
    const z = d * 36
    // Main upper trellis chords + triangulation
    curve(
      frame,
      'black',
      [
        [356, 356, d * 18],
        [436, 312, z],
        [520, 272, z],
        [572, 224, z * 0.95],
      ],
      6.4,
      20,
    )
    tube(frame, 'black', [358, 314, d * 20], [454, 242, z * 0.92], 5.6)
    tube(frame, 'black', [436, 312, z], [454, 242, z * 0.92], 4.8)
    tube(frame, 'black', [454, 242, z * 0.92], [520, 272, z], 4.8)
    tube(frame, 'black', [454, 242, z * 0.92], [568, 174, z * 0.92], 5.4)
    // Lower cradle down-tube
    tube(frame, 'black', [358, 314, d * 20], [412, 166, d * 28], 5.8)
    tube(frame, 'black', [412, 166, d * 28], [568, 146, d * 32], 5.6)
    // Rear subframe struts
    tube(frame, 'black', [572, 224, z * 0.95], [768, 336, d * 22], 5.4)
    tube(frame, 'black', [574, 198, z * 0.92], [692, 294, d * 26], 4.8)
    // Iconic silver cast-aluminum swingarm pivot heel-plates!
    box(frame, 'alloy', [584, 176, d * 38], [32, 68, 8], -0.22, 0.22)
    bolt(frame, [582, 154, d * 43], 3.4)
    bolt(frame, [588, 196, d * 43], 2.4)
  })
  tube(frame, 'black', [572, 148, -36], [572, 148, 36], 6.4)

  // --- MUSCULAR SLIM 12L FUEL TANK (broader rounded big-bike crown matching 09_honda_cb150r.png) ---
  const tankStations = [
    [388, 304, 348, 34],
    [418, 298, 396, 54],
    [458, 292, 418, 62],
    [498, 286, 418, 60],
    [536, 280, 392, 48],
    [578, 272, 326, 36],
  ]
  loftRings(
    tank,
    'paint',
    tankStations.map(([x, yBot, yTop, hw]) => {
      const ym = (yBot + yTop) * 0.5
      const hy = (yTop - yBot) * 0.5
      return Array.from({ length: 10 }, (_, i) => {
        const ang = (i / 10) * pi * 2
        return [x, ym + Math.sin(ang) * hy, Math.cos(ang) * hw]
      })
    }),
    { closedCap: true, stepsPerSpan: 2 },
  )
  // Matte-black center tank trim + aircraft-style silver fuel cap
  cyl(tank, 'alloy', [468, 419, 0], 17, 5, 'y')
  cyl(tank, 'black', [468, 422, 0], 9.5, 4, 'y')
  const hondaWingMat = makeCanvasMaterial(
    'cbHondaWing',
    256,
    128,
    (ctx, W, H) => {
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = '#f8fafc'
      // Stylized crisp wing blades
      ctx.beginPath()
      ctx.moveTo(42, 46)
      ctx.lineTo(188, 22)
      ctx.lineTo(164, 48)
      ctx.lineTo(54, 62)
      ctx.closePath()
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(64, 66)
      ctx.lineTo(156, 54)
      ctx.lineTo(140, 74)
      ctx.lineTo(74, 80)
      ctx.closePath()
      ctx.fill()
      ctx.font = 'bold 34px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('HONDA', W / 2, H - 14)
    },
    { roughness: 0.25, metalness: 0.25 },
  )
  pair((d) => {
    addConformalDecal(
      tank,
      hondaWingMat,
      6,
      4,
      (u, v) => tankSurfacePoint(lerp(0.18, 0.56, d === 1 ? u : 1 - u), lerp(0.56, 0.88, v), d, 3.2),
      false,
    )
  })

  // --- TITANIUM GUNMETAL SHROUDS + UNDERCOWL (`apron` group, >400 indices!) ---
  const cbShroudMat = makeCanvasMaterial(
    'cbShroudBadge',
    256,
    64,
    (ctx, W) => {
      ctx.clearRect(0, 0, W, H_SAFE(ctx))
      ctx.fillStyle = '#f8fafc'
      ctx.font = 'italic 900 44px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('CB150R', W / 2, 46)
    },
    { roughness: 0.25, metalness: 0.35 },
  )
  function H_SAFE(ctx) {
    return ctx.canvas.height
  }
  pair((d) => {
    // Sleek forward-hooked Titanium Gunmetal boomerang shroud matching 09_honda_cb150r.png!
    sheetShell(
      apron,
      'shroudGrey',
      14,
      10,
      (u, v) => {
        const x = lerp(336, 514, u)
        const yBot = u < 0.3 ? lerp(278, 232, u / 0.3) : lerp(232, 266, (u - 0.3) / 0.7)
        const yTop = u < 0.38 ? lerp(322, 342, u / 0.38) : lerp(342, 294, (u - 0.38) / 0.62)
        const y = lerp(yBot, yTop, v)
        const halfW = lerp(48, 60, Math.sin(u * pi * 0.85)) + Math.sin(v * pi) * 6
        return [x, y, d * halfW]
      },
      3.8,
      [0, 0.15, d],
    )
    // Conformal matte-black air intake recess tucked cleanly along shroud contour
    sheetShell(
      apron,
      'matteTrim',
      8,
      6,
      (u, v) => {
        const x = lerp(392, 474, u)
        const y = lerp(266, 298, v) - u * 4
        const halfW = lerp(58, 62, Math.sin(u * pi * 0.85)) + 1.4
        return [x, y, d * halfW]
      },
      2.2,
      [0, 0.1, d],
    )
    addConformalDecal(
      apron,
      cbShroudMat,
      6,
      4,
      (u, v) => {
        const x = lerp(352, 408, d === 1 ? u : 1 - u)
        const y = lerp(298, 318, v)
        return [x, y, d * 65.5]
      },
      false,
    )
    // Tapered sport chin spoiler / belly pan sweeping sharply forward & up
    sheetShell(
      apron,
      'matteTrim',
      10,
      6,
      (u, v) => {
        const x = lerp(406, 536, u)
        const yBot = lerp(114, 118, u)
        const yTop = u < 0.38 ? lerp(128, 160, u / 0.38) : lerp(160, 144, (u - 0.38) / 0.62)
        const y = lerp(yBot, yTop, v)
        const halfW = lerp(30, 44, u) + (1 - v) * -6
        return [x, y, d * halfW]
      },
      3.0,
      [0, -0.35, d],
    )
  })

  // --- SLEEK TRIANGULAR MID SIDE PANELS + SILVER BOOMERANG FOOTPEG BRACKETS ---
  pair((d) => {
    sheetShell(
      deck,
      'matteTrim',
      10,
      6,
      (u, v) => {
        const x = lerp(522, 610, u)
        const yBot = lerp(230, 266, u)
        const yTop = lerp(272, 294, u)
        const y = lerp(yBot, yTop, v)
        return [x, y, d * lerp(44, 38, u)]
      },
      2.6,
      [0, 0.1, d],
    )
  })
  const rest = part('pegs', 1)
  pair((d) => {
    // Rider footpeg + heel guard
    tube(rest, 'alloy', [584, 154, d * 42], [588, 150, d * 78], 4.8)
    tube(rest, 'rubber', [588, 150, d * 58], [588, 150, d * 82], 3.8)
    // Boomerang silver cast-aluminum pillion footpeg hanger!
    curve(
      rest,
      'alloy',
      [
        [604, 212, d * 36],
        [648, 224, d * 46],
        [682, 232, d * 48],
      ],
      4.8,
      14,
    )
    curve(
      rest,
      'alloy',
      [
        [628, 256, d * 34],
        [664, 240, d * 45],
        [682, 232, d * 48],
      ],
      4.4,
      14,
    )
    tube(rest, 'alloy', [682, 232, d * 48], [682, 232, d * 76], 4.2)
  })

  // --- SPLIT 2-TIER SPORT SEAT (`saddle`, razor-slim halfW 48 → 36!) ---
  const seatStations = [
    [548, 294, 326, 36],
    [594, 286, 314, 46],
    [642, 292, 320, 48],
    [678, 308, 344, 44],
    [734, 336, 368, 40],
    [786, 356, 378, 26],
  ]
  loftRings(
    saddle,
    'seat',
    seatStations.map(([x, yBot, yTop, hw]) => {
      const ym = (yBot + yTop) * 0.5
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
        [562, 316, d * 38],
        [624, 314, d * 46],
        [680, 338, d * 42],
        [756, 362, d * 34],
      ],
      1.1,
      18,
    )
  })

  // --- RAZOR-SLIM FURY MATTE RED TAIL FAIRING (`fairing`) + LED TAILLIGHT (`tail`) ---
  const cbTailMat = makeCanvasMaterial(
    'cbTailDecal',
    256,
    64,
    (ctx, W) => {
      ctx.clearRect(0, 0, W, 64)
      ctx.fillStyle = '#f8fafc'
      ctx.font = 'italic bold 34px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('STREETFIRE', W / 2, 44)
    },
    { roughness: 0.25, metalness: 0.25 },
  )
  pair((d) => {
    sheetShell(rear, 'paint', 14, 10, (u, v) => rearTailPoint(u, v, d, 0), 3.6, [0, 0.2, d])
    addConformalDecal(
      rear,
      cbTailMat,
      6,
      4,
      (u, v) => rearTailPoint(lerp(0.46, 0.9, d === 1 ? u : 1 - u), lerp(0.32, 0.72, v), d, 2.8),
      false,
    )
    // Split matte-black sport grab rails
    curve(
      rear,
      'matteTrim',
      [
        [712, 356, d * 36],
        [756, 370, d * 34],
        [798, 382, d * 20],
      ],
      4.4,
      16,
    )
  })
  // Compact sharp LED taillight
  box(tail, 'black', [802, 362, 0], [26, 18, 36], -0.22, 0.2)
  box(tail, 'redLens', [816, 364, 0], [10, 14, 30], -0.24, 0.22)
  sheetShell(
    tail,
    'lens',
    6,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const y = lerp(354, 372, u)
      const x = 820 - s * s * 8
      return [x, y, s * 17]
    },
    1.5,
    [1, 0.2, 0],
  )
}

function buildEngineAndDrivetrain(w, part, kit, model) {
  const { box, oval, bolt, tube, cyl, curve, ring, sheetShell } = w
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

  // --- 149.16cc DOHC 4-VALVE LIQUID-COOLED UPRIGHT ENGINE (Zone 2) ---
  const a = 0.22 // slight sport forward tilt
  const dx = 486,
    dy = 178
  const along = (dist, z = 0) => [dx - dist * Math.sin(a), dy + dist * Math.cos(a), z]
  mount('crank', 2, along(0), 0.62)
  mount('rod', 2, along(40), 0.56, a)
  mount('piston', 2, along(68), 0.56, a)
  const barrel = mount('barrel', 2, along(68), 0.58, a)
  if (barrel) barrel.rotation.x = -pi / 2
  mount('head', 2, along(92), 0.48, a)
  mount('plug', 2, along(104, 24), 0.6, a - 0.4)
  mount('throttle', 2, along(98, -24), 0.38, a)
  mount('injector', 2, along(106, -16), 0.48, a)
  mount('stator', 2, along(0, -40), 0.46)

  // Crankcase + iconic BURNT-BRONZE left stator cover & right clutch cover!
  const crankcase = part('case', 2)
  cyl(crankcase, 'dark', [498, 178, 0], 42, 74)
  box(crankcase, 'dark', [532, 180, 0], [56, 56, 68], 0, 0.2)
  pair((d) => {
    cyl(crankcase, 'bronzeEngine', [482, 178, d * 41], 31, 9)
    ring(crankcase, 'alloy', [482, 178, d * 46], 29, 0.9)
    around(6, (ang) => bolt(crankcase, circle(482, 178, 25, ang, d * 46.5), 1.9))
    cyl(crankcase, 'bronzeEngine', [482, 178, d * 46], 11, 3)
  })

  // Front-mounted liquid-cooling radiator + fan + coolant hoses (Zone 2)
  const radNode = mount('radiator', 2, [398, 206, 0], 0.56)
  const radGroup = part('radiator', 2)
  if (radNode) radNode.rotation.y = pi / 2
  box(radGroup, 'matteTrim', [398, 206, 0], [10, 62, 78], 0.2, 0.14)
  for (let i = -3; i <= 3; i++) {
    box(radGroup, 'black', [392, 206 + i * 7.2, 0], [3, 2.2, 68])
  }
  cyl(radGroup, 'steel', [398, 240, -34], 6, 4.5, 'y')
  curve(
    radGroup,
    'rubber',
    [
      [404, 224, -30],
      [434, 228, -32],
      [462, 226, -24],
    ],
    4.0,
    12,
  )

  // --- ZONE 3: 6-SPEED MANUAL CLUTCH, GEARBOX, SPROCKETS & TANGENTIAL DRIVE CHAIN ---
  mount('manual', 3, [536, 176, -42], 0.44)
  mount('gearbox', 3, [538, 182, 0], 0.46)
  const fg = mount('frontGear', 3, [558, 168, 42], 0.48)
  const rg = mount('rearGear', 3, [757, 120, 42], 0.52)
  if (fg) fg.rotation.y = 0
  if (rg) rg.rotation.y = 0

  // Continuous tangential drive chain wrapping front sprocket (558, 168, r=16) & rear sprocket (757, 120, r=32)
  const chain = part('chain', 3)
  const x1 = 558,
    y1 = 168,
    r1 = 16,
    x2 = 757,
    y2 = 120,
    r2 = 32
  const chainPts = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    chainPts.push([lerp(x1, x2, t), lerp(y1 + r1, y2 + r2, t), 44])
  }
  for (let i = 0; i <= 14; i++) {
    const ang = pi / 2 - (i / 14) * pi
    chainPts.push([x2 + Math.cos(ang) * r2, y2 + Math.sin(ang) * r2, 44])
  }
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    chainPts.push([lerp(x2, x1, t), lerp(y2 - r2, y1 - r1, t), 44])
  }
  for (let i = 0; i <= 14; i++) {
    const ang = -pi / 2 - (i / 14) * pi
    chainPts.push([x1 + Math.cos(ang) * r1, y1 + Math.sin(ang) * r1, 44])
  }
  curve(chain, 'steel', chainPts, 3.0, 64, true)
  for (let i = 0; i < chainPts.length; i += 2) {
    const [cx, cy, cz] = chainPts[i]
    oval(chain, 'dark', [cx, cy, cz + 2.4], [2.4, 2.4, 1.2])
    oval(chain, 'dark', [cx, cy, cz - 2.4], [2.4, 2.4, 1.2])
  }

  // Box-section matte-black swingarm + Pro-Link monoshock + side stand
  const swing = part('swing', 3)
  pair((d) => {
    tube(swing, 'matteTrim', [584, 154, d * 40], [757, 120, d * 42], 9.2)
    box(swing, 'alloy', [750, 120, d * 49], [18, 12, 4], 0, 0.14)
    bolt(swing, [757, 120, d * 52], 4.8)
  })
  tube(swing, 'black', [582, 134, 42], [534, 62, 54], 4.2)

  const shock = part('shock', 3)
  const sk = assembly(shock, '', [626, 158, 0])
  sk.rotation.z = -0.34
  cyl(sk, 'chrome', [0, 56, 0], 4.5, 112, 'y')
  w.spring(sk, [0, 56, 0], 13.0, 86, 10, 2.6, 'paint')
  for (const y of [10, 102]) cyl(sk, 'steel', [0, y, 0], 14, 5, 'y')

  // Floating sport rear mudguard (`flap`) + LED rear turn signals
  const flap = part('flap', 3)
  box(flap, 'matteTrim', [786, 336, 0], [38, 10, 24], 0.35, 0.2)
  box(flap, 'matteTrim', [804, 326, 0], [10, 10, 66], 0, 0.18)
  pair((d) => {
    tube(flap, 'black', [804, 326, d * 32], [806, 324, d * 52], 2.6)
    box(flap, 'amberLens', [808, 324, d * 58], [6, 5.5, 14], 0, 0.2)
  })
  sheetShell(
    flap,
    'matteTrim',
    12,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const x = 804 + u * 54
      const y = 326 - u ** 0.96 * 124 - s * s * 6
      const halfW = 24 * (1 - 0.65 * u)
      return [x, y, s * halfW]
    },
    2.6,
    [1, 0.55, 0],
  )
  box(flap, 'red', [832, 266, 0], [5, 6, 22], 0.45, 0.1)

  // Swept stainless header (`pipe`, Zone 2) + short sport exhaust muffler (`muffler`, Zone 3)
  const pipe = part('pipe', 2)
  curve(
    pipe,
    'steel',
    [
      [452, 212, -16],
      [428, 166, -24],
      [444, 114, -36],
      [564, 112, -48],
      [682, 134, -64],
    ],
    7.2,
    28,
  )
  const muffler = part('muffler', 3)
  const m = assembly(muffler, '', [732, 152, -68])
  m.rotation.z = 0.34
  cyl(m, 'black', [0, 0, 0], 24, 128, 'x', 28, 0.86)
  cyl(m, 'alloy', [62, 0, 0], 20, 14, 'x', 24, 0.72)
  cyl(m, 'recess', [70, 0, 0], 11.5, 6, 'x')
  box(m, 'matteTrim', [-8, 2, -23], [88, 26, 4.5], 0, 0.24)
  for (const x of [-38, 22]) bolt(m, [x, 2, -26], 2.2)

  // --- BATTERY, ECU & COIL (Zone 1) ---
  const battery = part('battery', 1)
  box(battery, 'black', [602, 268, 0], [54, 34, 48], 0, 0.08)
  box(battery, 'dark', [602, 286, 0], [56, 5, 50], 0, 0.08)
  for (const sign of [-1, 1]) {
    box(battery, sign > 0 ? 'red' : 'steel', [602 + sign * 18, 290, 14], [10, 5, 10], 0, 0.2)
  }
  mount('ecu', 1, [660, 290, 18], 0.44)
  mount('coil', 1, [494, 296, 16], 0.44)
}

export function buildCb150r(w, part, kit, model) {
  buildWheelsAndBrakes(w, part)
  buildFrontEnd(w, part)
  buildBodyAndFrame(w, part)
  buildEngineAndDrivetrain(w, part, kit, model)
}
