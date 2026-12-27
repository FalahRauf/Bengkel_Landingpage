import * as T from 'three'
import { partsForModel } from '../../../data/anatomyCollection.js'
import { around, circle, pi, assembly } from '../../../../tools/anatomy/parts.mjs'

const pair = (fn) => [-1, 1].forEach(fn)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t

// Honda Vario 125 CBS-ISS SP (Metallic Blue + Burnt-Bronze Wheels, 2023-2024) PBR overrides.
export const VARIO125_MATERIALS = {
  paint: {
    color: 0x0078b4,
    metalness: 0.62,
    roughness: 0.24,
    kind: 'flake',
    depth: 0.024,
    coat: 0.92,
    coatRough: 0.09,
  },
  bronzeWheel: {
    color: 0x6b4f33,
    metalness: 0.72,
    roughness: 0.28,
    kind: 'grain',
    depth: 0.05,
    coat: 0.42,
    coatRough: 0.22,
  },
  cvtBlack: {
    color: 0x222327,
    metalness: 0.4,
    roughness: 0.46,
    kind: 'grain',
    depth: 0.18,
  },
  glossBlack: {
    color: 0x111216,
    metalness: 0.3,
    roughness: 0.22,
    kind: 'flake',
    depth: 0.015,
    coat: 0.85,
    coatRough: 0.1,
  },
  matteTrim: {
    color: 0x18191d,
    metalness: 0.07,
    roughness: 0.62,
    kind: 'grain',
    depth: 0.16,
  },
  seat: {
    color: 0x1c1d21,
    metalness: 0,
    roughness: 0.68,
    kind: 'vinyl',
    depth: 0.48,
  },
  thread: {
    color: 0x34363c,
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
    color: 0xdceefa,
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
    color: 0xb8080a,
    roughness: 0.08,
    metalness: 0.12,
    ior: 1.5,
    clearcoat: 0.98,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.84,
    emissive: 0x3a0000,
    depthWrite: false,
  },
  amberLens: {
    physical: true,
    color: 0xea850e,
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

// Measured fighter-jet front apron stations from 03_honda_vario_125.png.
// [y, xTip, xBack, halfW, xCheek]
const APRON_STATIONS = [
  [184, 306, 376, 86, 344],
  [218, 268, 376, 98, 336],
  [248, 232, 374, 108, 326],
  [272, 204, 374, 112, 314], // sharpest fighter-jet nose beak
  [304, 222, 380, 104, 324],
  [338, 256, 390, 86, 342],
  [368, 294, 400, 62, 360],
  [388, 318, 406, 44, 376],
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

function apronFrontPoint(y, s, outOffset = 0) {
  const st = sampleApron(y)
  const a = Math.abs(s)
  const x = st.xTip + a ** 1.32 * (st.xCheek - st.xTip) - outOffset
  const z = s * st.halfW * 0.96
  return [x, st.y, z]
}

function apronRing([y, xTip, xBack, halfW, xCheek]) {
  const xRear = lerp(xTip, xBack, 0.85)
  const xMid = lerp(xTip, xCheek, 0.45)
  return [
    [xTip, y, 0],
    [xMid, y + 1, halfW * 0.56],
    [xCheek, y + 3, halfW],
    [xRear, y, halfW * 0.84],
    [xBack, y, 0],
    [xRear, y, -halfW * 0.84],
    [xCheek, y + 3, -halfW],
    [xMid, y + 1, -halfW * 0.56],
  ]
}

// Build Honda Vario 125 authentic wavy/petal front brake rotor geometry.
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
  inner.absarc(0, 0, rad - 13, 0, pi * 2, true)
  outer.holes.push(inner)
  const holes = lite ? 10 : 20
  around(holes, (a) => {
    const h = new T.Path()
    const hr = rad - 6.5
    h.absarc(Math.cos(a) * hr, Math.sin(a) * hr, 1.9, 0, pi * 2, true)
    outer.holes.push(h)
  })
  const geo = new T.ExtrudeGeometry(outer, { depth: 2.4, bevelEnabled: false, curveSegments: 8 })
  const mesh = w.put(disc, 'steel', geo)
  mesh.position.set(x, y, z - 1.2)
  // Dark-bronze inner carrier spider + stainless bolts.
  w.annulus(disc, 'cvtBlack', [x, y, z], 20, 10, 3.2)
  w.ring(disc, 'chrome', [x, y, z + 1.3], rad - 1.2, 0.4)
  around(5, (a) => {
    w.tube(disc, 'cvtBlack', circle(x, y, 15, a, z), circle(x, y, rad - 13, a + 0.36, z), 2.8)
    w.bolt(disc, circle(x, y, 14, a, z + 2.2), 2.0)
  })
}

function buildWheelsAndBrakes(w, part) {
  const { lite, box, oval, cyl, ring, tube, plate, annulus, curve, bolt } = w
  for (const front of [true, false]) {
    const x = front ? 243 : 757
    const r = front ? 101 : 105
    const R = front ? 74 : 75
    const width = front ? 20 : 23.5
    const tyre = part(front ? 'tire' : 'rearTire', front ? 0 : 3)
    const rim = part(front ? 'rim' : 'rearRim', front ? 0 : 3)
    const circleAt = (a, rad, z) => circle(x, r, rad, a, z)

    // Wider sporty 14" tubeless tire profile (90/80-14 front, 100/80-14 rear).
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
        const rad = r - 15 + 15 * signed(Math.cos(t), 0.74)
        const k = i * (cols + 1) + j
        p.push(x + rad * Math.cos(a), r + rad * Math.sin(a), width * signed(Math.sin(t), 0.84))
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
      for (const rad of [R + 3, R + 9, r - 10]) {
        ring(tyre, 'rubber', [x, r, z * 0.94], rad, 0.48)
      }
      around(lite ? 28 : 44, (a, i) => {
        const tilt = d * (i % 2 ? 0.14 : 0.085)
        const pts = [
          [0.45, r - 0.5, 0.08],
          [0.64, r - 0.7, 0.5],
          [0.82, r - 2.2, 0.8],
          [1.02, r - 6.0, 0.94],
        ]
        curve(
          tyre,
          'recess',
          pts.map(([k, rad, wz]) => circleAt(a + k * tilt, rad, z * wz)),
          i % 2 ? 0.86 : 0.65,
          6,
        )
      })
      // Burnt-bronze cast alloy 14" rim flanges.
      ring(rim, 'bronzeWheel', [x, r, z * 0.8], R, 2.5)
      ring(rim, 'bronzeWheel', [x, r, z * 0.72], R - 4.2, 1.8)
    })
    cyl(rim, 'black', [x, r - R + 5.5, 2], 1.8, 7, 'y', 8)
    cyl(rim, 'gold', [x, r - R + 9.2, 2], 1.8, 2.0, 'y', 8)

    annulus(rim, 'bronzeWheel', [x, r, 0], R, R - 4.2, width * 1.44)
    cyl(rim, 'bronzeWheel', [x, r, 0], front ? 15 : 21, front ? 36 : 48)
    cyl(rim, 'dark', [x, r, 0], 10.5, front ? 42 : 52)

    // Authentic Honda Vario 125 curved 5 split-Y burnt-bronze cast spokes.
    around(5, (a) => {
      const g = assembly(rim, '', [x, r, 0])
      g.rotation.z = a
      plate(
        g,
        'bronzeWheel',
        [
          [10, -6.2],
          [26, -5.2],
          [R - 4, -20.5],
          [R - 3, -15.5],
          [34, 0],
          [R - 3, 15.5],
          [R - 4, 20.5],
          [26, 5.2],
          [10, 6.2],
        ],
        0,
        9.0,
        1.4,
      )
      for (const s of [-1, 1]) {
        tube(g, 'bronzeWheel', [20, s * 2.2, 4.4], [R - 5, s * 16.5, 4.1], 1.3)
        tube(g, 'bronzeWheel', [20, s * 2.2, -4.4], [R - 5, s * 16.5, -4.1], 1.3)
      }
    })

    if (front) {
      const rad = 44
      const z = 22
      const disc = part('disc', 0)
      buildWavyDisc(w, disc, x, r, z, rad, lite)

      const bearing = part('bearing', 0)
      annulus(bearing, 'chrome', [x, r, 23], 11, 5.5, 5)
      around(8, (a) => oval(bearing, 'steel', circleAt(a, 8.2, 23), [1.4, 1.4, 1.4]))

      const cal = part('caliper', 0)
      const cx = x + 36
      const cy = r - 6
      box(cal, 'cvtBlack', [cx, cy, 29], [16, 30, 12], -0.22, 0.2)
      box(cal, 'black', [cx - 5, cy + 12, 26], [14, 10, 10], -0.35, 0.16)
      for (const h of [-7, 7]) {
        cyl(cal, 'dark', [cx + 1, cy + h, 35.5], 5.5, 4.5)
        bolt(cal, [cx + 1, cy + h, 38], 2)
      }
      cyl(cal, 'chrome', [cx + 5, cy + 13, 31], 1.6, 5, 'y', 6)
      bolt(cal, [cx + 3, cy - 11, 35], 2.2)

      const pads = part('pads', 0)
      for (const h of [-1, 1]) {
        box(pads, 'copper', [cx - 1, cy, z + h * 2.8], [9.5, 24, 1.8], -0.22, 0.16)
        box(pads, 'steel', [cx - 1, cy, z + h * 4.2], [10.5, 25, 1.2], -0.22, 0.12)
      }
    } else {
      const drum = part('drum', 3)
      cyl(drum, 'cvtBlack', [x, r, -2], 28, 48)
      ring(drum, 'dark', [x, r, -26], 25, 1.6)
      tube(drum, 'steel', [x - 16, r + 4, -27], [x - 24, r + 24, -29], 2.6)
      cyl(drum, 'chrome', [x - 24, r + 24, -29], 3.0, 3.5, 'z', 6)
      tube(drum, 'steel', [x - 24, r + 24, -28], [x - 95, r + 15, -24], 1.1)
    }
  }
}

function buildFrontEnd(w, part) {
  const { box, oval, cyl, ring, tube, curve, bolt, sheetShell, loftRings, plate } = w
  const fork = part('fork', 0)
  const fender = part('mudguard', 0)
  const light = part('headlight', 0)
  const bars = part('bars', 0)

  // Telescopic forks: gloss-black sliders, dust seals, chrome stanchions, axle & brake hose.
  pair((d) => {
    const z = d * 34
    tube(fork, 'chrome', [243, 101, z], [358, 368, z], 5.6)
    tube(fork, 'glossBlack', [240, 94, z], [286, 194, z], 9.0)
    tube(fork, 'black', [284, 192, z], [289, 202, z], 9.6)
    cyl(fork, 'glossBlack', [243, 101, z], 10, 18)
    cyl(fork, 'chrome', [243, 101, z * 1.3], 5.5, 5, 'z', 6)
    if (d === 1) {
      box(fork, 'glossBlack', [268, 114, z], [16, 28, 7], -0.4, 0.14)
      bolt(fork, [276, 104, z + 5], 2.2)
      bolt(fork, [272, 122, z + 5], 2.2)
    }
  })
  box(fork, 'black', [308, 256, 0], [16, 14, 74], -0.42, 0.18)
  tube(fork, 'dark', [308, 256, 0], [364, 378, 0], 11)
  cyl(fork, 'steel', [243, 101, 0], 5.5, 88)
  curve(
    fork,
    'rubber',
    [
      [280, 104, 32],
      [290, 148, 36],
      [298, 198, 34],
      [320, 272, 30],
      [352, 356, 32],
      [378, 404, 48],
    ],
    1.35,
    24,
  )

  // Sharp metallic-blue arrow front fender with aggressive sculpted fork-guard skirts.
  sheetShell(
    fender,
    'paint',
    18,
    14,
    (u, v) => {
      const s = v * 2 - 1
      const x = 166 + u * 136 // 166 .. 302
      const crown =
        u < 0.58
          ? 198 + (u / 0.58) ** 0.72 * 40
          : 238 - ((u - 0.58) / 0.42) ** 1.38 * 50
      const halfW = (9 + Math.sin(u * pi) * 33) * (0.76 + 0.24 * u)
      const z = s * halfW
      const spine = (1 - Math.abs(s)) * 5.2 * (1 - u * 0.35)
      const skirtDepth = 5 + u ** 1.05 * 36
      const drop = Math.abs(s) ** 1.15 * skirtDepth
      return [x, crown + spine - drop, z]
    },
    3.0,
    [0, 1, 0],
  )
  pair((d) => {
    box(fender, 'paint', [270, 182, d * 35], [24, 28, 5], -0.42, 0.14)
    bolt(fender, [272, 178, d * 38.5], 1.8)
  })

  // --- AGGRESSIVE DUAL-LED HEADLIGHT + SWEPT UPPER DRL EYEBROWS (proud of apron face) ---
  const hlY = (u, sn) => lerp(250, 294 + Math.abs(sn) * 18, u)
  sheetShell(
    light,
    'black',
    8,
    14,
    (u, v) => {
      const sn = v * 2 - 1
      const s = sn * lerp(0.48, 0.86, u)
      return apronFrontPoint(hlY(u, sn), s, 3.2)
    },
    4.5,
    [-1, 0.45, 0],
  )
  pair((d) => {
    sheetShell(
      light,
      'chrome',
      6,
      8,
      (u, v) => {
        const sn = d * lerp(0.08, 0.78, v)
        return apronFrontPoint(hlY(lerp(0.12, 0.88, u), sn), sn * lerp(0.54, 0.88, u), 4.6)
      },
      1.8,
      [-1, 0.45, d * 0.2],
    )
    sheetShell(
      light,
      'white',
      2,
      6,
      (u, v) => {
        const sn = d * lerp(0.16, 0.68, v)
        return apronFrontPoint(hlY(lerp(0.32, 0.56, u), sn), sn * 0.82, 5.8)
      },
      1.5,
      [-1, 0.45, d * 0.2],
    )
  })
  sheetShell(
    light,
    'lens',
    10,
    14,
    (u, v) => {
      const sn = v * 2 - 1
      const s = sn * lerp(0.49, 0.87, u)
      return apronFrontPoint(hlY(u, sn), s, 7.6)
    },
    1.4,
    [-1, 0.45, 0],
  )
  // Aggressive swept-back upper LED DRL eyebrows + clean dark bezel turn signals.
  pair((d) => {
    const drlPt = (u, v, off) => {
      const y = lerp(296, 352, u)
      const sMin = lerp(0.3, 0.62, u)
      const sMax = lerp(0.6, 0.9, u ** 0.72)
      return apronFrontPoint(y, d * lerp(sMin, sMax, v), off)
    }
    sheetShell(light, 'black', 10, 6, (u, v) => drlPt(u, v, 2.8), 3.0, [-0.8, 0.5, d * 0.45])
    sheetShell(
      light,
      'white',
      10,
      4,
      (u, v) => drlPt(lerp(0.06, 0.94, u), lerp(0.14, 0.46, v), 4.8),
      1.6,
      [-0.8, 0.5, d * 0.45],
    )
    oval(light, 'amberLens', drlPt(0.54, 0.68, 5.2), [8.2, 4.5, 4.0], [0, -0.58 * d, 0.72])
    sheetShell(light, 'lens', 10, 6, (u, v) => drlPt(u, v, 6.4), 1.3, [-0.8, 0.5, d * 0.45])
  })

  // --- COMPACT SPORTY HANDLEBAR COWL & FULL-DIGITAL NEGATIVE LCD SPEEDOMETER ---
  loftRings(
    bars,
    'paint',
    [
      [
        [326, 408, 0],
        [334, 404, 24],
        [342, 394, 18],
        [338, 392, 0],
        [342, 394, -18],
        [334, 404, -24],
      ],
      [
        [350, 434, 0],
        [356, 426, 56],
        [364, 398, 58],
        [358, 392, 0],
        [364, 398, -58],
        [356, 426, -56],
      ],
      [
        [378, 438, 0],
        [384, 428, 76],
        [386, 398, 74],
        [378, 392, 0],
        [386, 398, -74],
        [384, 428, -76],
      ],
      [
        [394, 426, 0],
        [398, 418, 66],
        [398, 394, 58],
        [392, 390, 0],
        [398, 394, -58],
        [398, 418, -66],
      ],
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  loftRings(
    bars,
    'matteTrim',
    [
      [
        [378, 436, 0],
        [382, 428, 62],
        [384, 386, 54],
        [380, 382, 0],
        [384, 386, -54],
        [382, 428, -62],
      ],
      [
        [404, 432, 0],
        [408, 424, 54],
        [410, 386, 46],
        [406, 382, 0],
        [410, 386, -46],
        [408, 424, -54],
      ],
      [
        [420, 420, 0],
        [422, 414, 38],
        [422, 388, 32],
        [420, 384, 0],
        [422, 388, -32],
        [422, 414, -38],
      ],
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Full-digital negative blue LCD speedometer pod facing rider (+X).
  const pod = assembly(bars, '', [412, 422, 0])
  pod.rotation.z = -0.38
  box(pod, 'black', [0, 0, 0], [8, 24, 68], 0, 0.16)
  const varioGaugeMat = makeCanvasMaterial(
    'varioGauge',
    512,
    256,
    (ctx, W, H) => {
      ctx.fillStyle = '#07111e'
      ctx.beginPath()
      ctx.roundRect(10, 10, W - 20, H - 20, 30)
      ctx.fill()
      ctx.strokeStyle = '#1e3a5f'
      ctx.lineWidth = 6
      ctx.stroke()
      ctx.fillStyle = '#38bdf8'
      ctx.font = 'bold 124px monospace'
      ctx.textAlign = 'center'
      ctx.fillText('00', W * 0.42, 168)
      ctx.fillStyle = '#bae6fd'
      ctx.font = 'bold 26px Arial'
      ctx.fillText('km/h', W * 0.42, 204)
      // Right stats: clock & battery voltage.
      ctx.textAlign = 'right'
      ctx.font = 'bold 30px monospace'
      ctx.fillStyle = '#7dd3fc'
      ctx.fillText('12.6V', W - 36, 98)
      ctx.fillText('09:42', W - 36, 148)
      ctx.font = 'bold 20px Arial'
      ctx.fillStyle = '#22c55e'
      ctx.fillText('ECO', W - 110, 48)
      ctx.fillStyle = '#f59e0b'
      ctx.fillText('ISS', W - 36, 48)
      // Bottom fuel bar graph.
      ctx.fillStyle = '#38bdf8'
      for (let i = 0; i < 6; i++) ctx.fillRect(42 + i * 26, 206, 18, 22)
    },
    { roughness: 0.22, metalness: 0.1, emissive: 0x0b2540, emissiveIntensity: 0.55 },
  )
  addDecal(pod, varioGaugeMat, [4.6, 0, 0], [0, pi / 2, 0], [62, 21], 'YXZ')

  // Handlebars, grips, switches, silver brake levers & sharp angular Vario mirrors.
  pair((d) => {
    const h = [408, 404, 126 * d]
    curve(
      bars,
      'dark',
      [
        [378, 402, 0],
        [386, 410, 56 * d],
        [398, 406, 86 * d],
        h,
      ],
      4.6,
    )
    cyl(bars, 'rubber', h, 7.6, 48)
    cyl(bars, 'glossBlack', [408, 404, 152 * d], 7.2, 6)
    for (let i = 0; i < 10; i++) ring(bars, 'matteTrim', [408, 404, (108 + i * 4) * d], 7.7, 0.5)
    box(bars, 'matteTrim', [397, 404, 96 * d], [21, 25, 21], 0.22, 0.24)
    box(bars, d > 0 ? 'amber' : 'red', [403, 408, 108 * d], [7, 5, 3], 0, 0.14)
    if (d < 0) {
      box(bars, 'matteTrim', [384, 416, -88], [18, 13, 18], 0.18, 0.18)
      cyl(bars, 'chrome', [375, 417, -88], 3.0, 1.5, 'x')
    }
    curve(
      bars,
      'alloy',
      [
        [382, 398, 86 * d],
        [381, 399, 110 * d],
        [392, 397, 144 * d],
        [398, 395, 156 * d],
      ],
      2.2,
      18,
    )
    oval(bars, 'alloy', [398, 395, 156 * d], [2.9, 2.9, 2.9])
    if (d > 0) box(bars, 'steel', [382, 401, 98], [10, 4, 8], 0.1, 0.1)
    curve(
      bars,
      'black',
      [
        [376, 424, 72 * d],
        [378, 456, 78 * d],
        [386, 486, 114 * d],
        [390, 496, 126 * d],
      ],
      2.3,
      18,
    )
    tube(bars, 'matteTrim', [376, 422, 72 * d], [378, 444, 75 * d], 3.8)
    const mirrorPts = [
      [-23, -10],
      [16, -15],
      [28, -1],
      [21, 14],
      [-15, 16],
      [-26, 4],
    ]
    const mBack = plate(bars, 'matteTrim', mirrorPts, 0, 7.5, 1.6)
    mBack.position.set(390, 498, 128 * d)
    mBack.rotation.order = 'YXZ'
    mBack.rotation.set(0.05, pi / 2 - 0.2 * d, 0)
    const mGlass = plate(
      bars,
      'mirror',
      mirrorPts.map(([u, v]) => [u * 0.85, v * 0.83]),
      0,
      1.5,
      0.4,
    )
    mGlass.position.set(394.2, 498, 127.3 * d)
    mGlass.rotation.order = 'YXZ'
    mGlass.rotation.set(0.05, pi / 2 - 0.2 * d, 0)
  })
}

function buildBodyAndFrame(w, part) {
  const { box, oval, cyl, tube, curve, bolt, sheetShell, loftRings, plate } = w
  const apron = part('apron', 1)
  const deck = part('deck', 1)
  const tail = part('fairing', 2)
  const seat = part('saddle', 1)
  const rear = part('tail', 2)
  const frame = part('chassis', 1)

  // --- DUAL-LAYER FIGHTER-JET FRONT APRON (blue upper aero body + matte-black lower skirt) ---
  loftRings(apron, 'paint', APRON_STATIONS.map(apronRing), { closedCap: true, stepsPerSpan: 4 })
  // Matte-black lower legshield skirt underneath the blue nose chin.
  loftRings(
    apron,
    'matteTrim',
    [
      apronRing([62, 344, 396, 68, 376]),
      apronRing([126, 336, 394, 78, 374]),
      apronRing([194, 324, 388, 86, 366]),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Matte-black inner legshield enclosing steering column cleanly.
  loftRings(
    apron,
    'matteTrim',
    [
      apronRing([186, 346, 392, 82, 372]),
      apronRing([262, 344, 392, 84, 374]),
      apronRing([330, 362, 404, 74, 384]),
      apronRing([382, 378, 414, 52, 398]),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Signature matte-black vertical air-vent ducts & crisp white 'HONDA' cheek decals.
  const hondaCheekMat = makeCanvasMaterial(
    'varioHondaSide',
    256,
    64,
    (ctx) => {
      ctx.fillStyle = '#f8fafc'
      ctx.font = 'bold 42px Arial'
      ctx.fillText('HONDA', 16, 46)
    },
    { roughness: 0.28, metalness: 0.2 },
  )
  pair((d) => {
    box(apron, 'matteTrim', [314, 268, d * 104], [15, 64, 12], -0.32, 0.22)
    box(apron, 'recess', [312, 268, d * 109], [8, 52, 3.2], -0.32, 0.14)
    addDecal(
      apron,
      hondaCheekMat,
      [284, 272, d * 109],
      [0, d > 0 ? 0.18 : pi - 0.18, d * 0.22],
      [44, 11],
      'YXZ',
    )
  })
  // Matte-black upper nose brow cap & angled front license plate bracket.
  box(apron, 'matteTrim', [276, 362, 0], [5, 16, 46], 0.72, 0.14)
  pair((d) => bolt(apron, [272, 365, 14 * d], 1.4))
  // Inner pocket, smart-key knob bezel & bag hook.
  box(apron, 'recess', [394, 286, 38], [10, 42, 34], -0.18, 0.16)
  cyl(apron, 'chrome', [398, 294, -34], 9.5, 4, 'x')
  cyl(apron, 'recess', [400, 294, -34], 6, 3, 'x')
  box(apron, 'black', [404, 274, 0], [8, 13, 10], -0.2, 0.2)

  // --- FLAT MATTE-BLACK FLOORBOARD & 10-POINT ROUNDED HEEL COVER ---
  const floorCross = (x, yBot, yTop, halfW) => [
    [x, yBot, 0],
    [x, yBot, halfW * 0.84],
    [x, yBot + 14, halfW],
    [x, yTop - 6, halfW * 0.96],
    [x, yTop, halfW * 0.76],
    [x, yTop, 0],
    [x, yTop, -halfW * 0.76],
    [x, yTop - 6, -halfW * 0.96],
    [x, yBot + 14, -halfW],
    [x, yBot, -halfW * 0.84],
  ]
  loftRings(
    deck,
    'matteTrim',
    [
      floorCross(344, 56, 122, 76),
      floorCross(442, 55, 127, 89),
      floorCross(524, 56, 132, 89),
      floorCross(568, 76, 150, 82),
      floorCross(596, 94, 174, 72),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  for (let i = -6; i <= 6; i++) {
    tube(deck, 'rubber', [382, 127.5, i * 11], [504, 132.5, i * 11], 1.25)
  }
  const heelRing = (y, xFront, xBack, halfW) => [
    [xFront, y, 0],
    [xFront + 6, y, halfW * 0.54],
    [lerp(xFront, xBack, 0.35), y, halfW * 0.9],
    [lerp(xFront, xBack, 0.65), y, halfW],
    [lerp(xFront, xBack, 0.88), y, halfW * 0.82],
    [xBack, y, 0],
    [lerp(xFront, xBack, 0.88), y, -halfW * 0.82],
    [lerp(xFront, xBack, 0.65), y, -halfW],
    [lerp(xFront, xBack, 0.35), y, -halfW * 0.9],
    [xFront + 6, y, -halfW * 0.54],
  ]
  loftRings(
    deck,
    'matteTrim',
    [
      heelRing(126, 476, 578, 74),
      heelRing(196, 470, 582, 78),
      heelRing(264, 478, 580, 74),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )

  // --- UNDERBONE TUBULAR STEEL FRAME (NOT eSAF!) ---
  tube(frame, 'dark', [338, 294, 0], [386, 396, 0], 13.5)
  pair((d) => {
    const k = d * 48
    curve(
      frame,
      'dark',
      [
        [356, 322, 0],
        [346, 226, d * 20],
        [386, 90, k],
        [516, 88, k],
        [572, 138, k],
        [636, 226, d * 58],
        [802, 296, d * 46],
      ],
      10.5,
      42,
    )
    curve(
      frame,
      'black',
      [
        [554, 120, k],
        [642, 202, k],
        [726, 232, k],
      ],
      7.2,
    )
  })
  for (const x of [404, 498]) cyl(frame, 'black', [x, 94, 0], 8.8, 108)

  // --- ICONIC MULTI-FACETED METALLIC-BLUE REAR SIDE FAIRING (03_honda_vario_125.png) ---
  // Starts as a sharp forward-pointing blue spearhead at x=510, y=188..206!
  const VARIO_WEDGE = [
    // [x, yBot, yTop, halfW] — tighter front spearhead hugs matte-black heel cover cleanly.
    [508, 188, 206, 70],
    [540, 186, 222, 86],
    [580, 184, 253, 98],
    [618, 188, 290, 102],
    [654, 206, 306, 102],
    [690, 245, 321, 96],
    [728, 274, 326, 86],
    [762, 292, 329, 72],
    [798, 314, 340, 54],
    [832, 332, 350, 32],
  ]
  const sampleWedge = (u, v, widthOffset = 0) => {
    const f = clamp(u, 0, 1) * (VARIO_WEDGE.length - 1)
    const i = Math.min(VARIO_WEDGE.length - 2, Math.floor(f))
    const t = f - i
    const a = VARIO_WEDGE[i]
    const b = VARIO_WEDGE[i + 1]
    const x = lerp(a[0], b[0], t)
    const yBot = lerp(a[1], b[1], t)
    const yTop = lerp(a[2], b[2], t)
    const y = lerp(yBot, yTop, v)
    const wBase = lerp(a[3], b[3], t)
    const crease = Math.exp(-((v - 0.56) ** 2) / 0.04) * 9.5 * Math.sin(u * pi)
    const tuck = v < 0.25 ? -((0.25 - v) / 0.25) * 10 * (1 - u * 0.4) : 0
    return { x, y, halfW: wBase + crease + tuck + widthOffset }
  }
  pair((d) => {
    sheetShell(
      tail,
      'paint',
      24,
      14,
      (u, v) => {
        const s = sampleWedge(u, v)
        return [s.x, s.y, d * s.halfW]
      },
      4.0,
      [0, 0, d],
    )
    // Sharp rear black side vent slash recess behind VARIO emblem.
    sheetShell(
      tail,
      'matteTrim',
      6,
      4,
      (u, v) => {
        const bu = lerp(0.72, 0.86, u)
        const bv = lerp(0.28, 0.72, v)
        const s = sampleWedge(bu, bv, 1.4)
        return [s.x, s.y, d * s.halfW]
      },
      2.0,
      [0, 0, d],
    )
  })
  // Closed matte-black under-tail inner tray.
  loftRings(
    tail,
    'matteTrim',
    [
      heelRing(188, 520, 620, 72),
      heelRing(248, 560, 700, 74),
      heelRing(294, 660, 790, 56),
      heelRing(326, 760, 832, 32),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Bright 3D chrome 'VARIO' emblem on rear side fairing.
  const varioBadgeMat = makeCanvasMaterial(
    'varioEmblem',
    512,
    128,
    (ctx, W, H) => {
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.45, '#e2e8f0')
      grad.addColorStop(0.6, '#64748b')
      grad.addColorStop(1, '#f8fafc')
      ctx.fillStyle = grad
      ctx.font = 'italic 900 84px Arial'
      ctx.fillText('VARIO', 20, 92)
    },
    { roughness: 0.2, metalness: 0.88 },
  )
  pair((d) => {
    const s = sampleWedge(0.56, 0.72, 4.8)
    addDecal(
      tail,
      varioBadgeMat,
      [s.x, s.y, d * s.halfW],
      [0, d > 0 ? 0.1 : pi - 0.1, d * 0.16],
      [84, 21],
      'YXZ',
    )
  })

  // --- CONTOURED STEPPED BLACK SEAT (10-point smooth loft) ---
  const seatRing = (x, yBot, yTop, halfW) => [
    [x, yBot, 0],
    [x, yBot + 2, halfW * 0.62],
    [x, lerp(yBot, yTop, 0.38), halfW * 0.96],
    [x, lerp(yBot, yTop, 0.72), halfW],
    [x, yTop - 2, halfW * 0.72],
    [x, yTop, 0],
    [x, yTop - 2, -halfW * 0.72],
    [x, lerp(yBot, yTop, 0.72), -halfW],
    [x, lerp(yBot, yTop, 0.38), -halfW * 0.96],
    [x, yBot + 2, -halfW * 0.62],
  ]
  loftRings(
    seat,
    'seat',
    [
      seatRing(468, 268, 294, 28),
      seatRing(484, 262, 306, 54),
      seatRing(518, 258, 315, 72),
      seatRing(584, 270, 320, 82),
      seatRing(668, 294, 342, 82),
      seatRing(756, 316, 356, 62),
      seatRing(804, 338, 354, 32),
    ],
    { closedCap: true, stepsPerSpan: 4 },
  )
  pair((d) => {
    curve(
      seat,
      'thread',
      [
        [496, 302, 46 * d],
        [572, 316, 70 * d],
        [664, 336, 72 * d],
        [748, 350, 56 * d],
        [788, 353, 34 * d],
      ],
      0.62,
      28,
    )
  })

  // --- BOLD MATTE-BLACK GRAB RAIL & SHARP ANGULAR LED TAILLIGHT ---
  pair((d) => {
    curve(
      rear,
      'matteTrim',
      [
        [714, 332, 62 * d],
        [760, 346, 64 * d],
        [808, 362, 44 * d],
        [834, 369, 20 * d],
        [842, 370, 0],
      ],
      6.6,
      24,
    )
    bolt(rear, [722, 334, 68 * d], 2.2)
  })
  loftRings(
    rear,
    'black',
    [
      [
        [802, 350, 0],
        [806, 344, 42],
        [810, 328, 36],
        [806, 324, 0],
        [810, 328, -36],
        [806, 344, -42],
      ],
      [
        [838, 352, 0],
        [840, 346, 30],
        [842, 334, 24],
        [838, 330, 0],
        [842, 334, -24],
        [840, 346, -30],
      ],
    ],
    { closedCap: true, stepsPerSpan: 2 },
  )
  box(rear, 'red', [836, 340, 0], [10, 13, 42], -0.28, 0.2)
  box(rear, 'redLens', [842, 341, 0], [10, 17, 52], -0.3, 0.22)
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

  // --- LEFT SIDE: Smooth charcoal CVT cover (NO KICKSTARTER!), hollow rim & HONDA airbox ---
  const base = part('housing', 3)
  const lid = part('lid', 3)
  const duct = part('duct', 3)
  const perimeter = [
    [594, 98],
    [604, 120],
    [624, 130],
    [674, 128],
    [736, 129],
    [760, 120],
    [774, 100],
    [775, 81],
    [756, 65],
    [730, 58],
    [658, 60],
    [622, 64],
    [602, 74],
  ]
  for (const [g, z] of [
    [base, 44],
    [lid, 88],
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
        z1 = 86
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
      [596, 95, 0.2, 1, 93],
      [608, 95, 20, 6, 93],
      [626, 96, 31, 14, 93],
      [652, 97, 30, 15, 93],
      [694, 94, 25, 13, 93],
      [732, 95, 33, 15, 93],
      [759, 95, 22, 10, 93],
      [774, 95, 0.3, 1, 93],
    ],
    0.84,
  )
  plate(
    lid,
    'matteTrim',
    [
      [602, 106],
      [620, 119],
      [648, 115],
      [678, 99],
      [678, 90],
      [652, 72],
      [618, 74],
      [602, 82],
    ],
    107,
    5,
    2,
  )
  const hondaCvtMat = makeCanvasMaterial(
    'varioHondaCvt',
    256,
    64,
    (ctx, W) => {
      ctx.fillStyle = '#8b929c'
      ctx.font = 'bold 40px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('HONDA', W / 2, 46)
    },
    { roughness: 0.44, metalness: 0.58 },
  )
  addDecal(lid, hondaCvtMat, [720, 90, 112.2], [0, 0, 0], [42, 11])

  // Sculpted angular air filter box + rectangular white-on-black 'HONDA' badge.
  plate(
    duct,
    'matteTrim',
    [
      [616, 136],
      [624, 174],
      [670, 196],
      [734, 192],
      [754, 158],
      [750, 134],
    ],
    70,
    28,
    3,
  )
  for (const x of [634, 678, 722, 744]) bolt(duct, [x, 140, 86.5], 2.2)
  curve(
    duct,
    'rubber',
    [
      [622, 158, 62],
      [598, 154, 46],
      [580, 150, 18],
    ],
    7.8,
    16,
  )
  const airboxBadgeMat = makeCanvasMaterial(
    'varioAirboxBadge',
    256,
    64,
    (ctx, W, H) => {
      ctx.fillStyle = '#0e0f12'
      ctx.fillRect(10, 10, W - 20, H - 20)
      ctx.strokeStyle = '#d1d5db'
      ctx.lineWidth = 4
      ctx.strokeRect(10, 10, W - 20, H - 20)
      ctx.fillStyle = '#f3f4f6'
      ctx.font = 'bold 34px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('HONDA', W / 2, 44)
    },
    { roughness: 0.35, metalness: 0.3 },
  )
  addDecal(duct, airboxBadgeMat, [698, 162, 87.5], [0, 0, 0], [42, 11])

  // CVT internals: primary pulley, 6 rollers, secondary pulley, clutch & cogged V-belt.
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

  // --- 124.8cc LIQUID-COOLED eSP ENGINE + RIGHT-SIDE RADIATOR & COOLING SYSTEM ---
  const a = 1.22,
    dx = 632,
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

  // Right-side liquid-cooling radiator + protective louvered shroud grille + coolant hoses!
  const radNode = mount('radiator', 2, [622, 114, -66], 0.52)
  const radGroup = part('radiator', 2)
  if (radNode) radNode.rotateY(pi)
  box(radGroup, 'matteTrim', [622, 114, -77], [86, 62, 6], 0, 0.14)
  for (let i = -4; i <= 4; i++) {
    box(radGroup, 'black', [622, 114 + i * 5.8, -81], [76, 2.2, 2.6])
  }
  cyl(radGroup, 'steel', [654, 146, -68], 6.5, 5, 'y')
  curve(
    radGroup,
    'rubber',
    [
      [584, 130, -64],
      [564, 128, -48],
      [548, 120, -24],
    ],
    4.2,
    14,
  )
  curve(
    radGroup,
    'rubber',
    [
      [602, 92, -62],
      [588, 96, -42],
      [566, 102, -26],
    ],
    3.8,
    14,
  )

  // Crankcase + water pump housing boss on right side.
  const crankcase = part('case', 2)
  cyl(crankcase, 'dark', along(0), 37, 74)
  for (const z of [-38, 38]) {
    cyl(crankcase, 'cvtBlack', along(0, z), 32, 6)
    cyl(crankcase, 'steel', along(0, z * 1.1), 13, 3)
  }
  cyl(crankcase, 'alloy', [600, 106, -44], 16, 12)
  for (const a2 of [0, 2.1, 4.2]) bolt(crankcase, circle(600, 106, 12, a2, -51), 1.8)

  // --- REAR SUSPENSION, SWINGARM, STANDS, MUFFLER & SEPARATED SPORT REAR FENDER ---
  const shock = part('shock', 3)
  const swing = part('swing', 3)
  const flap = part('flap', 3)
  const pipe = part('pipe', 2)
  const muffler = part('muffler', 3)

  const sk = assembly(shock, '', [744, 114, 48])
  sk.rotation.z = 0.25
  cyl(sk, 'chrome', [0, 62, 0], 4, 126, 'y')
  cyl(sk, 'black', [0, 98, 0], 8.5, 52, 'y')
  w.spring(sk, [0, 62, 0], 11.4, 94, 12, 2.35, 'glossBlack')
  for (const y of [10, 110]) cyl(sk, 'steel', [0, y, 0], 13.5, 4.5, 'y')
  for (const y of [0, 124]) bolt(sk, [0, y, 3], 5.5)

  pair((d) => {
    tube(swing, 'dark', [572, 100, d * 48], [757, 105, d * 48], 10.5)
    bolt(swing, [757, 105, d * 56], 4.8)
  })
  tube(swing, 'black', [586, 70, 44], [520, 60, 48], 4.5)
  tube(swing, 'black', [572, 66, 32], [504, 56, 32], 4.6)
  tube(swing, 'steel', [514, 62, 33], [566, 62, 33], 1.8)
  for (let i = 0; i < 8; i++) ring(swing, 'chrome', [524 + i * 3, 62, 33], 2.7, 0.55, 'x')

  // Authentic separated floating sport rear fender with stalk LED turn signals!
  box(flap, 'matteTrim', [824, 304, 0], [38, 12, 26], 0.14, 0.2)
  // Horizontal T-bar & slim stalk rear turn signals.
  box(flap, 'matteTrim', [846, 294, 0], [12, 10, 86], 0, 0.18)
  pair((d) => {
    tube(flap, 'black', [848, 294, d * 42], [850, 292, d * 68], 3.2)
    box(flap, 'black', [850, 292, d * 78], [10, 9, 18], 0, 0.22)
    box(flap, 'amberLens', [855, 292, d * 79], [3.5, 5.5, 13], 0, 0.2)
  })
  // Downward tapered mudguard blade below T-bar.
  sheetShell(
    flap,
    'matteTrim',
    12,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const x = 838 + u * 64
      const y = 294 - u ** 0.94 * 150 - s * s * (8 * (1 - u * 0.5))
      const halfW = 30 * (1 - 0.65 * u)
      return [x, y, s * halfW]
    },
    2.8,
    [1, 0.5, 0],
  )
  box(flap, 'dark', [864, 240, 0], [5, 36, 68], 0.38, 0.1)
  box(flap, 'red', [876, 224, 0], [6, 6.5, 28], 0.38, 0.1)

  // Short sporty upswept right exhaust muffler with vented matte-black heat shield.
  curve(
    pipe,
    'steel',
    [
      [530, 114, -27],
      [544, 60, -50],
      [610, 48, -64],
      [716, 82, -76],
    ],
    7.2,
    28,
  )
  const m = assembly(muffler, '', [752, 108, -78])
  m.rotation.z = 0.26
  cyl(m, 'black', [0, 0, 0], 27, 148, 'x', 32, 0.84)
  cyl(m, 'dark', [72, 0, 0], 23, 14, 'x', 24, 0.7)
  cyl(m, 'recess', [80, 0, 0], 13, 6, 'x')
  panel(
    m,
    'matteTrim',
    [
      [-68, 2, 0.5, 1, -21],
      [-52, 2, 17, 6, -24],
      [-8, 3, 21, 8, -25],
      [38, 4, 21, 7, -25],
      [62, 4, 8, 4, -24],
      [67, 4, 0.5, 0.5, -24],
    ],
    0.66,
  )
  for (let i = 0; i < 3; i++) tube(m, 'dark', [-24, 8 - i * 6, -33], [20, 9 - i * 6, -33], 1.2)
  for (const x of [-40, 40]) bolt(m, [x, 0, -32], 2.5)

  // --- BATTERY (12V-5Ah), ECU, COIL, 5.5L UNDER-SEAT TANK & FOLDING PEGS ---
  const battery = part('battery', 1)
  box(battery, 'black', [448, 96, 0], [64, 38, 64], 0, 0.08)
  box(battery, 'dark', [448, 115, 0], [66, 6, 66], 0, 0.08)
  box(battery, 'stripe', [448, 96, 33], [44, 18, 0.5])
  for (const sign of [-1, 1]) {
    const x = 448 + sign * 23
    box(battery, sign > 0 ? 'red' : 'steel', [x, 119, 21], [12, 6, 12], 0, 0.2)
    bolt(battery, [x, 119, 28], 2)
    curve(
      battery,
      sign > 0 ? 'red' : 'black',
      [
        [x, 120, 25],
        [x + sign * 8, 124, 30],
        [x + sign * 24, 116, 31],
        [x + sign * 30, 110, 12],
      ],
      1.6,
    )
  }
  mount('ecu', 1, [554, 206, 34], 0.47)
  mount('coil', 1, [569, 180, 18], 0.47)
  const tank = part('tank', 1)
  box(tank, 'dark', [666, 254, 0], [126, 44, 98], 0.14, 0.34)
  cyl(tank, 'chrome', [690, 278, 0], 17, 7, 'y')
  const rest = part('pegs', 1)
  pair((d) => {
    tube(rest, 'black', [586, 118, 58 * d], [596, 138, 94 * d], 6.5)
    tube(rest, 'alloy', [595, 138, 96 * d], [618, 174, 96 * d], 5.5)
    tube(rest, 'rubber', [594, 143, 100.5 * d], [614, 172, 100.5 * d], 3.8)
  })
}

export function buildVario125(w, part, kit, model) {
  buildWheelsAndBrakes(w, part)
  buildFrontEnd(w, part)
  buildBodyAndFrame(w, part)
  buildEngineAndCVT(w, part, kit, model)
}
