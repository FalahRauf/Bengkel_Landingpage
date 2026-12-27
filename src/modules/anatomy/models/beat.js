import * as T from 'three'
import { partsForModel } from '../../../data/anatomyCollection.js'
import { around, circle, pi, assembly } from '../../../../tools/anatomy/parts.mjs'

const pair = (fn) => [-1, 1].forEach(fn)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const lerp = (a, b, t) => a + (b - a) * t

// Honda BeAT 110 eSP (Deluxe Matte Brown, 2020-2023) PBR material overrides.
// Tuned to deep matte espresso brown matching 01_honda_beat.png.
export const BEAT_MATERIALS = {
  paint: {
    color: 0x3b332f,
    metalness: 0.34,
    roughness: 0.44,
    kind: 'flake',
    depth: 0.028,
    coat: 0.22,
    coatRough: 0.42,
  },
  seat: {
    color: 0x1d1e22,
    metalness: 0,
    roughness: 0.68,
    kind: 'vinyl',
    depth: 0.48,
  },
  thread: {
    color: 0x383a40,
    metalness: 0,
    roughness: 0.78,
  },
  black: {
    color: 0x141519,
    metalness: 0.14,
    roughness: 0.48,
    kind: 'grain',
    depth: 0.14,
  },
  stripe: {
    color: 0xcbd0d8,
    metalness: 0.78,
    roughness: 0.22,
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
  wheelBlack: {
    color: 0x0f1013,
    metalness: 0.18,
    roughness: 0.36,
    kind: 'grain',
    depth: 0.04,
    coat: 0.42,
    coatRough: 0.26,
  },
  matteTrim: {
    color: 0x191a1e,
    metalness: 0.07,
    roughness: 0.62,
    kind: 'grain',
    depth: 0.16,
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
    opacity: 0.28,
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

function addBeatDecal(parent, mat, pos, rot, size, order = 'XYZ') {
  if (!mat) return null
  const mesh = new T.Mesh(new T.PlaneGeometry(size[0], size[1]), mat)
  mesh.position.set(...pos)
  mesh.rotation.order = order
  mesh.rotation.set(...rot)
  parent.add(mesh)
  return mesh
}

// Measured front apron stations from 01_honda_beat.png (y, xTip, xBack, halfW, cheekXBack)
// Gives the signature forward-lunging hawk beak peaking at y=278, x=230!
const APRON_STATIONS = [
  [76, 342, 372, 66, 356],
  [140, 332, 376, 78, 356],
  [195, 302, 376, 88, 348],
  [248, 252, 372, 95, 326],
  [278, 230, 376, 96, 316],
  [308, 254, 382, 85, 330],
  [342, 286, 392, 68, 348],
  [376, 322, 398, 44, 368],
]

function sampleApronStation(y) {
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

// Parametric point on the sloped front apron face (s in -1..1 left-right).
function apronFrontPoint(y, s, outOffset = 0) {
  const st = sampleApronStation(y)
  const a = Math.abs(s)
  const x = st.xTip + a ** 1.35 * (st.xCheek - st.xTip) - outOffset
  const z = s * st.halfW * 0.96
  return [x, st.y, z]
}

function apronRingFromStation([y, xTip, xBack, halfW, xCheek]) {
  const xm = lerp(xTip, xBack, 0.56)
  const xRear = lerp(xTip, xBack, 0.84)
  return [
    [xTip, y, 0], // 0: sharp forward V-beak nose
    [lerp(xTip, xCheek, 0.48), y + 1, halfW * 0.58], // 1: sculpted front-left face
    [xCheek, y + 2, halfW * 0.98], // 2: widest sharp cheek crease
    [xRear, y, halfW * 0.82], // 3: rear-left fairing edge
    [xBack, y, 0], // 4: inner center spine
    [xRear, y, -halfW * 0.82], // 5: rear-right fairing edge
    [xm, y + 2, -halfW * 0.98], // 6: widest sharp cheek crease (right)
    [lerp(xTip, xCheek, 0.48), y + 1, -halfW * 0.58], // 7: sculpted front-right face
  ]
}

// Mirror symmetric right shoulder cleanly so left/right match exactly.
function symApronRing(st) {
  const r = apronRingFromStation(st)
  r[6] = [r[2][0], r[2][1], -r[2][2]]
  return r
}

function buildWheelsAndBrakes(w, part) {
  const { lite, box, oval, cyl, ring, tube, plate, annulus, curve, bolt } = w
  for (const front of [true, false]) {
    const x = front ? 243 : 757
    const r = front ? 102 : 104
    const R = front ? 74 : 75
    const width = front ? 17 : 19.5
    const tyre = part(front ? 'tire' : 'rearTire', front ? 0 : 3)
    const rim = part(front ? 'rim' : 'rearRim', front ? 0 : 3)
    const circleAt = (a, rad, z) => circle(x, r, rad, a, z)

    // Sporty narrower 14-inch tubeless tire profile (80/90-14 & 90/90-14).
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
        const rad = r - 14.5 + 14.5 * signed(Math.cos(t), 0.78)
        const k = i * (cols + 1) + j
        p.push(x + rad * Math.cos(a), r + rad * Math.sin(a), width * signed(Math.sin(t), 0.86))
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

    // Diagonal chevron tread grooves + sidewall ribs + pure satin-gloss black rims (NO silver pinstripe).
    pair((d) => {
      const z = width * d
      for (const rad of [R + 3, R + 9, r - 10]) {
        ring(tyre, 'rubber', [x, r, z * 0.94], rad, 0.48)
      }
      around(lite ? 26 : 42, (a, i) => {
        const tilt = d * (i % 2 ? 0.14 : 0.08)
        const pts = [
          [0.45, r - 0.5, 0.08],
          [0.64, r - 0.7, 0.48],
          [0.82, r - 2.2, 0.78],
          [1.02, r - 6.0, 0.94],
        ]
        curve(
          tyre,
          'recess',
          pts.map(([k, rad, wz]) => circleAt(a + k * tilt, rad, z * wz)),
          i % 2 ? 0.82 : 0.62,
          6,
        )
      })
      ring(rim, 'wheelBlack', [x, r, z * 0.8], R, 2.5)
      ring(rim, 'wheelBlack', [x, r, z * 0.83], R + 0.6, 0.45)
      ring(rim, 'wheelBlack', [x, r, z * 0.72], R - 4.0, 1.8)
    })
    cyl(rim, 'black', [x, r - R + 5.5, 2], 1.8, 7, 'y', 8)
    cyl(rim, 'dark', [x, r - R + 9.2, 2], 1.8, 2.0, 'y', 8)

    annulus(rim, 'wheelBlack', [x, r, 0], R, R - 4.2, width * 1.46)
    cyl(rim, 'wheelBlack', [x, r, 0], front ? 14 : 20, front ? 34 : 44)
    cyl(rim, 'dark', [x, r, 0], 10, front ? 40 : 48)

    // Slimmer authentic Honda BeAT 5 split-Y cast spokes.
    around(5, (a) => {
      const g = assembly(rim, '', [x, r, 0])
      g.rotation.z = a
      plate(
        g,
        'wheelBlack',
        [
          [10, -5.8],
          [24, -4.8],
          [R - 4, -17.5],
          [R - 3, -13.0],
          [32, 0],
          [R - 3, 13.0],
          [R - 4, 17.5],
          [24, 4.8],
          [10, 5.8],
        ],
        0,
        8.5,
        1.2,
      )
      for (const s of [-1, 1]) {
        tube(g, 'wheelBlack', [19, s * 2.0, 4.2], [R - 5, s * 14.5, 4.0], 1.2)
        tube(g, 'wheelBlack', [19, s * 2.0, -4.2], [R - 5, s * 14.5, -4.0], 1.2)
      }
    })

    if (front) {
      const rad = 41
      const z = 21
      const disc = part('disc', 0)
      annulus(disc, 'steel', [x, r, z], rad, rad - 11.5, 2.2, lite ? 12 : 24)
      ring(disc, 'chrome', [x, r, z + 1.15], rad - 0.8, 0.45)
      ring(disc, 'dark', [x, r, z], rad - 12.2, 1.5)
      annulus(disc, 'cvtBlack', [x, r, z], 18.5, 10, 3.2)
      around(5, (a) => {
        tube(disc, 'cvtBlack', circleAt(a, 14.5, z), circleAt(a + 0.34, rad - 12, z), 2.8)
        bolt(disc, circleAt(a, 13.5, z + 2.1), 2.0)
      })
      const bearing = part('bearing', 0)
      annulus(bearing, 'chrome', [x, r, 22], 11, 5.5, 5)
      around(8, (a) => oval(bearing, 'steel', circleAt(a, 8.2, 22), [1.4, 1.4, 1.4]))

      const cal = part('caliper', 0)
      const cx = x + 33
      const cy = r - 7
      box(cal, 'cvtBlack', [cx, cy, 28], [16, 30, 12], -0.22, 0.2)
      box(cal, 'black', [cx - 5, cy + 12, 25], [14, 10, 10], -0.35, 0.16)
      for (const h of [-7, 7]) {
        cyl(cal, 'dark', [cx + 1, cy + h, 34.5], 5.5, 4.5)
        bolt(cal, [cx + 1, cy + h, 37], 2)
      }
      cyl(cal, 'chrome', [cx + 5, cy + 13, 30], 1.6, 5, 'y', 6)
      bolt(cal, [cx + 3, cy - 11, 34], 2.2)

      const pads = part('pads', 0)
      for (const h of [-1, 1]) {
        box(pads, 'copper', [cx - 1, cy, z + h * 2.8], [9.5, 24, 1.8], -0.22, 0.16)
        box(pads, 'steel', [cx - 1, cy, z + h * 4.2], [10.5, 25, 1.2], -0.22, 0.12)
      }
    } else {
      // Compact dark rear drum brake tucked cleanly inside hub (no protruding silver cylinder).
      const drum = part('drum', 3)
      cyl(drum, 'cvtBlack', [x, r, -2], 27, 46)
      ring(drum, 'dark', [x, r, -25], 24, 1.6)
      tube(drum, 'steel', [x - 16, r + 4, -26], [x - 24, r + 24, -28], 2.6)
      cyl(drum, 'chrome', [x - 24, r + 24, -28], 3.0, 3.5, 'z', 6)
      tube(drum, 'steel', [x - 24, r + 24, -27], [x - 95, r + 15, -24], 1.1)
    }
  }
}

function buildFrontEnd(w, part) {
  const { box, oval, cyl, ring, tube, curve, bolt, sheetShell, loftRings, plate } = w
  const fork = part('fork', 0)
  const fender = part('mudguard', 0)
  const light = part('headlight', 0)
  const bars = part('bars', 0)

  // Telescopic forks: matte-black outer sliders, dust seals, chrome stanchions, brake hose.
  pair((d) => {
    const z = d * 32
    tube(fork, 'chrome', [243, 102, z], [356, 360, z], 5.5)
    tube(fork, 'glossBlack', [240, 95, z], [286, 192, z], 8.6)
    tube(fork, 'black', [284, 190, z], [289, 200, z], 9.2)
    cyl(fork, 'glossBlack', [243, 102, z], 9.6, 18)
    cyl(fork, 'chrome', [243, 102, z * 1.3], 5.4, 5, 'z', 6)
    if (d === 1) {
      box(fork, 'glossBlack', [266, 114, z], [16, 28, 7], -0.4, 0.14)
      bolt(fork, [274, 104, z + 5], 2.2)
      bolt(fork, [270, 122, z + 5], 2.2)
    }
  })
  box(fork, 'black', [308, 254, 0], [16, 14, 70], -0.42, 0.18)
  tube(fork, 'dark', [308, 254, 0], [362, 372, 0], 11)
  cyl(fork, 'steel', [243, 102, 0], 5.4, 84)
  curve(
    fork,
    'rubber',
    [
      [278, 104, 31],
      [288, 148, 35],
      [296, 198, 33],
      [320, 268, 30],
      [352, 352, 32],
      [378, 398, 46],
    ],
    1.3,
    24,
  )

  // Razor-sleek arrow-beak front fender matching 01_honda_beat.png exact low profile.
  sheetShell(
    fender,
    'paint',
    18,
    14,
    (u, v) => {
      const s = v * 2 - 1
      const x = 172 + u * 125 // 172 .. 297
      // Low arrow profile peaking at u=0.64 (x=252, y=241), only ~6-10u above tire!
      const crown =
        u < 0.64
          ? 205 + (u / 0.64) ** 0.72 * 36
          : 241 - ((u - 0.64) / 0.36) ** 1.45 * 46
      const halfW = (7 + Math.sin(u * pi) * 28) * (0.72 + 0.28 * u)
      const z = s * halfW
      // Crisp central V-ridge with flat sleek beveled skirts (no mushroom dome!).
      const spine = (1 - Math.abs(s)) * 4.2 * (1 - u * 0.4)
      const skirtDepth = 4 + u ** 1.2 * 24
      const drop = Math.abs(s) ** 1.25 * skirtDepth
      return [x, crown + spine - drop, z]
    },
    2.8,
    [0, 1, 0],
  )
  pair((d) => {
    box(fender, 'paint', [270, 184, d * 33], [22, 24, 4.5], -0.42, 0.14)
    bolt(fender, [272, 180, d * 36.5], 1.8)
  })

  // --- FLUSH SCULPTED V-SHIELD LED HEADLIGHT & SWEPT CLEAR TURN SIGNALS ---
  // Aggressive V-angled outer top corners matching Honda BeAT's iconic sharp face.
  const hlY = (u, sNorm) => lerp(253, 290 + Math.abs(sNorm) * 14, u)
  sheetShell(
    light,
    'black',
    8,
    12,
    (u, v) => {
      const sn = v * 2 - 1
      const s = sn * lerp(0.42, 0.76, u)
      return apronFrontPoint(hlY(u, sn), s, 1.0)
    },
    3.6,
    [-1, 0.5, 0],
  )
  sheetShell(
    light,
    'chrome',
    8,
    12,
    (u, v) => {
      const sn = v * 2 - 1
      const s = sn * lerp(0.36, 0.7, u)
      return apronFrontPoint(hlY(u, sn) + (1 - u) * 2 - u * 2, s, 2.2)
    },
    1.8,
    [-1, 0.5, 0],
  )
  for (const [uCenter, span] of [
    [0.34, 0.42],
    [0.74, 0.62],
  ]) {
    sheetShell(
      light,
      'white',
      2,
      10,
      (u, v) => {
        const sn = v * 2 - 1
        const s = sn * span
        return apronFrontPoint(hlY(uCenter, sn) + (u - 0.5) * 4.2, s, 3.2)
      },
      1.5,
      [-1, 0.5, 0],
    )
  }
  sheetShell(
    light,
    'matteTrim',
    2,
    10,
    (u, v) => {
      const sn = v * 2 - 1
      const s = sn * 0.64
      return apronFrontPoint(hlY(0.54, sn) + (u - 0.5) * 3.6, s, 3.8)
    },
    2.2,
    [-1, 0.5, 0],
  )
  sheetShell(
    light,
    'lens',
    10,
    12,
    (u, v) => {
      const sn = v * 2 - 1
      const s = sn * lerp(0.43, 0.78, u)
      return apronFrontPoint(hlY(u, sn), s, 4.8)
    },
    1.4,
    [-1, 0.5, 0],
  )

  // Swept crisp V-wing turn signals with dark surround bezel, stepped chrome reflector & amber bulb.
  pair((d) => {
    const wingPoint = (u, v, off) => {
      const y = lerp(288, 342, u)
      const sMin = lerp(0.36, 0.62, u)
      const sMax = lerp(0.58 + u * 0.24, 0.9, u ** 0.7)
      const s = d * lerp(sMin, sMax, v)
      return apronFrontPoint(y, s, off)
    }
    sheetShell(light, 'black', 10, 6, (u, v) => wingPoint(u, v, 0.9), 2.4, [-0.75, 0.5, d * 0.45])
    sheetShell(
      light,
      'chrome',
      10,
      6,
      (u, v) => wingPoint(lerp(0.06, 0.94, u), lerp(0.1, 0.9, v), 2.1),
      1.5,
      [-0.75, 0.5, d * 0.45],
    )
    oval(light, 'amberLens', wingPoint(0.48, 0.52, 3.2), [8.0, 4.5, 4.2], [0, -0.58 * d, 0.72])
    sheetShell(light, 'lens', 10, 6, (u, v) => wingPoint(u, v, 4.0), 1.3, [-0.75, 0.5, d * 0.45])
  })

  // --- COMPACT ANGULAR HANDLEBAR COWL (NO bulbous black top dome!) ---
  loftRings(
    bars,
    'paint',
    [
      [
        [342, 404, 0],
        [348, 398, 26],
        [354, 388, 18],
        [350, 386, 0],
        [354, 388, -18],
        [348, 398, -26],
      ],
      [
        [360, 422, 0],
        [366, 415, 56],
        [372, 393, 56],
        [366, 387, 0],
        [372, 393, -56],
        [366, 415, -56],
      ],
      [
        [384, 425, 0],
        [390, 417, 74],
        [392, 394, 72],
        [384, 388, 0],
        [392, 394, -72],
        [390, 417, -74],
      ],
      [
        [398, 418, 0],
        [402, 411, 64],
        [402, 390, 56],
        [396, 386, 0],
        [402, 390, -56],
        [402, 411, -64],
      ],
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Sleek low-profile matte-black inner/rear cowl housing speedometer pod.
  loftRings(
    bars,
    'matteTrim',
    [
      [
        [384, 424, 0],
        [388, 418, 60],
        [390, 382, 52],
        [386, 378, 0],
        [390, 382, -52],
        [388, 418, -60],
      ],
      [
        [408, 420, 0],
        [412, 414, 52],
        [414, 382, 44],
        [410, 378, 0],
        [414, 382, -44],
        [412, 414, -52],
      ],
      [
        [422, 410, 0],
        [424, 405, 36],
        [424, 384, 30],
        [422, 380, 0],
        [424, 384, -30],
        [424, 405, -36],
      ],
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Recessed gauge pod facing rearward (+X) with crisp hybrid dial.
  const pod = assembly(bars, '', [414, 412, 0])
  pod.rotation.z = -0.38
  box(pod, 'black', [0, 0, 0], [8, 22, 64], 0, 0.16)
  const gaugeMat = makeCanvasMaterial(
    'beatGauge',
    512,
    256,
    (ctx, W, H) => {
      ctx.fillStyle = '#0d1015'
      ctx.beginPath()
      ctx.roundRect(8, 8, W - 16, H - 16, 36)
      ctx.fill()
      ctx.strokeStyle = '#3f4654'
      ctx.lineWidth = 6
      ctx.stroke()
      const cx = 176,
        cy = 148,
        rad = 92
      ctx.strokeStyle = '#e6eaf0'
      for (let i = 0; i <= 14; i++) {
        const a = pi * (0.85 + (i / 14) * 1.3)
        ctx.lineWidth = i % 2 === 0 ? 5 : 2.5
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * (rad - 18), cy + Math.sin(a) * (rad - 18))
        ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)
        ctx.stroke()
      }
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 26px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('km/h', cx, cy + 44)
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx - 70, cy + 30)
      ctx.stroke()
      ctx.fillStyle = '#d1d5db'
      ctx.beginPath()
      ctx.arc(cx, cy, 10, 0, pi * 2)
      ctx.fill()
      ctx.fillStyle = '#18222c'
      ctx.fillRect(306, 62, 168, 128)
      ctx.strokeStyle = '#475569'
      ctx.lineWidth = 3
      ctx.strokeRect(306, 62, 168, 128)
      ctx.fillStyle = '#dbeafe'
      ctx.font = 'bold 24px monospace'
      ctx.textAlign = 'left'
      ctx.fillText('001254', 322, 114)
      ctx.fillText('F', 322, 166)
      for (let i = 0; i < 6; i++) ctx.fillRect(344 + i * 18, 146, 13, 20)
      ctx.fillStyle = '#22c55e'
      ctx.font = 'bold 20px Arial'
      ctx.fillText('ECO', 320, 44)
      ctx.fillStyle = '#f59e0b'
      ctx.fillText('ISS', 392, 44)
    },
    { roughness: 0.25, metalness: 0.1, emissive: 0x1a2028, emissiveIntensity: 0.5 },
  )
  addBeatDecal(pod, gaugeMat, [4.6, 0, 0], [0, pi / 2, 0], [58, 19], 'YXZ')

  // Handlebars, ribbed rubber grips, switch pods, brake levers, CBS tab & sleek mirrors.
  pair((d) => {
    const h = [408, 398, 122 * d]
    curve(
      bars,
      'dark',
      [
        [380, 396, 0],
        [388, 403, 56 * d],
        [398, 400, 86 * d],
        h,
      ],
      4.6,
    )
    cyl(bars, 'rubber', h, 7.4, 46)
    cyl(bars, 'glossBlack', [408, 398, 147 * d], 7.0, 5.5)
    for (let i = 0; i < 10; i++) ring(bars, 'matteTrim', [408, 398, (105 + i * 4) * d], 7.5, 0.5)
    box(bars, 'matteTrim', [397, 398, 95 * d], [21, 25, 21], 0.22, 0.24)
    box(bars, d > 0 ? 'amber' : 'red', [403, 402, 106 * d], [7, 5, 3], 0, 0.14)
    if (d < 0) {
      box(bars, 'matteTrim', [384, 410, -86], [17, 12, 17], 0.18, 0.18)
      cyl(bars, 'chrome', [375, 411, -86], 3.0, 1.5, 'x')
    }
    curve(
      bars,
      'alloy',
      [
        [382, 392, 84 * d],
        [381, 393, 108 * d],
        [392, 391, 142 * d],
        [398, 389, 154 * d],
      ],
      2.2,
      18,
    )
    oval(bars, 'alloy', [398, 389, 154 * d], [2.9, 2.9, 2.9])
    if (d > 0) box(bars, 'steel', [382, 395, 96], [10, 4, 8], 0.1, 0.1)
    // Compact upright polygonal mirrors matching 01_honda_beat.png.
    curve(
      bars,
      'black',
      [
        [378, 414, 70 * d],
        [380, 438, 76 * d],
        [386, 462, 112 * d],
        [388, 470, 122 * d],
      ],
      2.2,
      18,
    )
    tube(bars, 'matteTrim', [378, 413, 70 * d], [380, 430, 73 * d], 3.8)
    const mirrorPts = [
      [-19, -11],
      [12, -14],
      [23, -2],
      [19, 13],
      [-12, 16],
      [-22, 4],
    ]
    const mBack = plate(bars, 'matteTrim', mirrorPts, 0, 7.5, 1.6)
    mBack.position.set(388, 472, 124 * d)
    mBack.rotation.order = 'YXZ'
    mBack.rotation.set(0.05, pi / 2 - 0.18 * d, 0)
    const mGlass = plate(
      bars,
      'mirror',
      mirrorPts.map(([u, v]) => [u * 0.85, v * 0.83]),
      0,
      1.5,
      0.4,
    )
    mGlass.position.set(392.2, 472, 123.3 * d)
    mGlass.rotation.order = 'YXZ'
    mGlass.rotation.set(0.05, pi / 2 - 0.18 * d, 0)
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

  // --- FORWARD-LUNGING ANGULAR FRONT APRON (exact 01_honda_beat.png X-bounds) ---
  loftRings(apron, 'paint', APRON_STATIONS.map(symApronRing), {
    closedCap: true,
    stepsPerSpan: 4,
  })
  // Sleek matte-black inner legshield enclosing steering column cleanly.
  loftRings(
    apron,
    'matteTrim',
    [
      symApronRing([78, 360, 404, 64, 382]),
      symApronRing([148, 356, 400, 72, 378]),
      symApronRing([236, 352, 392, 78, 372]),
      symApronRing([312, 364, 404, 74, 384]),
      symApronRing([372, 376, 412, 54, 394]),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Matte-black front license plate bracket angled flush along the 42° upper nose.
  box(apron, 'matteTrim', [296, 349, 0], [4.5, 14, 44], 0.72, 0.14)
  pair((d) => bolt(apron, [292, 352, 14 * d], 1.4))

  // Left glovebox pocket, right shutter keyhole, center bag hook on inner legshield.
  box(apron, 'recess', [394, 286, 36], [10, 40, 32], -0.18, 0.16)
  cyl(apron, 'chrome', [398, 292, -32], 8, 4, 'x')
  cyl(apron, 'recess', [400, 292, -32], 5, 3, 'x')
  box(apron, 'black', [404, 274, 0], [8, 13, 9], -0.2, 0.2)

  // --- CRISP FLAT-BOTTOMED FLOORBOARD & BELLY SKIRT (NO puffy sausage!) ---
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
      floorCross(356, 56, 120, 74),
      floorCross(442, 55, 125, 86),
      floorCross(524, 56, 130, 86),
      floorCross(568, 76, 146, 80),
      floorCross(594, 92, 166, 70),
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )
  // Rubber anti-slip floorboard ribs.
  for (let i = -6; i <= 6; i++) {
    tube(deck, 'rubber', [384, 125.5, i * 10.5], [504, 130.5, i * 10.5], 1.25)
  }
  // Smooth 10-point rounded matte-black recessed under-seat front cover (no hexagonal faceting).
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
    [heelRing(126, 498, 566, 68), heelRing(186, 494, 570, 72), heelRing(244, 498, 570, 68)],
    { closedCap: true, stepsPerSpan: 3 },
  )

  // --- ICONIC DIAGONAL-WEDGE MATTE-BROWN REAR SIDE FAIRING (exact 01_honda_beat.png) ---
  const WEDGE = [
    // [x, yBot, yTop, halfW]
    [514, 132, 224, 56],
    [535, 141, 232, 74],
    [575, 150, 248, 86],
    [615, 169, 265, 92],
    [655, 190, 276, 94],
    [695, 226, 288, 88],
    [735, 254, 297, 78],
    [775, 283, 305, 64],
    [815, 310, 320, 44],
    [836, 308, 324, 28],
  ]
  const sampleWedge = (u, v, widthOffset = 0) => {
    const f = clamp(u, 0, 1) * (WEDGE.length - 1)
    const i = Math.min(WEDGE.length - 2, Math.floor(f))
    const t = f - i
    const a = WEDGE[i]
    const b = WEDGE[i + 1]
    const xBase = lerp(a[0], b[0], t)
    // Slope the front leading edge smoothly forward from lower tip up toward seat nose.
    const x = xBase + v * (1 - u) ** 2.6 * 18
    const yBot = lerp(a[1], b[1], t)
    const yTop = lerp(a[2], b[2], t)
    const y = lerp(yBot, yTop, v)
    const wBase = lerp(a[3], b[3], t)
    // Sculpt crisp longitudinal shoulder bevel along v=0.62 and sleek inward lower tuck.
    const crease = Math.exp(-((v - 0.62) ** 2) / 0.045) * 7.5 * Math.sin(u * pi)
    const tuck = v < 0.25 ? -((0.25 - v) / 0.25) * 9 * (1 - u * 0.5) : 0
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
      3.8,
      [0, 0, d],
    )
    // Subtle flush matte-black triangular shadow indent (Honda BeAT Deluxe flank accent).
    sheetShell(
      tail,
      'matteTrim',
      10,
      6,
      (u, v) => {
        const bu = 0.1 + u * 0.32
        const bv =
          u < 0.32
            ? 0.26 + (u / 0.32) * 0.44 + v * 0.11
            : 0.7 - ((u - 0.32) / 0.68) * 0.14 + v * (0.11 * (1 - (u - 0.32) * 0.85))
        const s = sampleWedge(bu, clamp(bv, 0.06, 0.94), 1.4)
        return [s.x, s.y, d * s.halfW]
      },
      1.8,
      [0, 0, d],
    )
  })
  // Closed matte-black under-tail inner tray matching slimmed-down wedge height.
  loftRings(
    tail,
    'matteTrim',
    [
      [
        [522, 138, 0],
        [522, 146, 52],
        [522, 224, 48],
        [522, 228, 0],
        [522, 224, -48],
        [522, 146, -52],
      ],
      [
        [600, 168, 0],
        [600, 174, 70],
        [600, 256, 66],
        [600, 260, 0],
        [600, 256, -66],
        [600, 174, -70],
      ],
      [
        [695, 228, 0],
        [695, 232, 66],
        [695, 282, 62],
        [695, 286, 0],
        [695, 282, -62],
        [695, 232, -66],
      ],
      [
        [785, 286, 0],
        [785, 290, 44],
        [785, 308, 42],
        [785, 310, 0],
        [785, 308, -42],
        [785, 290, -44],
      ],
      [
        [832, 308, 0],
        [832, 310, 22],
        [832, 320, 22],
        [832, 322, 0],
        [832, 320, -22],
        [832, 310, -22],
      ],
    ],
    { closedCap: true, stepsPerSpan: 3 },
  )

  // Bright chrome 'BeAT' emblem angled cleanly along upper rear flank (+23°).
  const beatBadgeMat = makeCanvasMaterial(
    'beatEmblem',
    512,
    128,
    (ctx, W, H) => {
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.45, '#e2e8f0')
      grad.addColorStop(0.6, '#94a3b8')
      grad.addColorStop(1, '#f8fafc')
      ctx.fillStyle = grad
      ctx.font = 'italic 900 94px Arial'
      ctx.fillText('BeAT', 20, 92)
      ctx.fillStyle = '#f1f5f9'
      ctx.fillRect(26, 102, 292, 5)
    },
    { roughness: 0.2, metalness: 0.85 },
  )
  pair((d) => {
    const s = sampleWedge(0.56, 0.72, 4.4)
    addBeatDecal(
      tail,
      beatBadgeMat,
      [s.x, s.y, d * s.halfW],
      [0, d > 0 ? 0.1 : pi - 0.1, d * 0.24],
      [82, 20],
      'YXZ',
    )
  })

  // --- PLUMP-NOSE CONTOURED BLACK SEAT (10-point smooth cross-sections) ---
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
      seatRing(482, 246, 278, 26),
      seatRing(494, 240, 290, 46),
      seatRing(520, 238, 298, 62),
      seatRing(580, 250, 303, 73),
      seatRing(670, 278, 320, 74),
      seatRing(756, 300, 330, 58),
      seatRing(798, 316, 328, 30),
    ],
    { closedCap: true, stepsPerSpan: 4 },
  )
  pair((d) => {
    curve(
      seat,
      'thread',
      [
        [504, 282, 42 * d],
        [568, 296, 62 * d],
        [656, 312, 66 * d],
        [742, 324, 54 * d],
        [784, 327, 34 * d],
      ],
      0.62,
      28,
    )
  })

  // --- eSAF PRESSED-STEEL FRAME ---
  tube(frame, 'dark', [338, 292, 0], [386, 390, 0], 13)
  pair((d) => {
    const k = d * 44
    plate(
      frame,
      'dark',
      [
        [356, 314],
        [342, 224],
        [384, 88],
        [516, 86],
        [568, 138],
        [554, 152],
        [508, 106],
        [398, 108],
        [362, 222],
        [374, 304],
      ],
      k,
      9,
      2,
    )
    plate(
      frame,
      'dark',
      [
        [556, 146],
        [626, 228],
        [786, 288],
        [788, 274],
        [636, 212],
        [568, 134],
      ],
      d * 52,
      8,
      2,
    )
    tube(frame, 'black', [566, 128, k], [642, 198, d * 52], 6.5)
  })
  for (const x of [404, 496]) cyl(frame, 'black', [x, 96, 0], 8.5, 98)

  // --- SLEEK HUGGING GRAB RAIL & WIDE SWEPT CLEAR/RUBY TAILLIGHT ---
  pair((d) => {
    curve(
      rear,
      'glossBlack',
      [
        [716, 318, 56 * d],
        [756, 330, 58 * d],
        [798, 342, 42 * d],
        [822, 347, 18 * d],
        [826, 348, 0],
      ],
      5.8,
      24,
    )
    bolt(rear, [724, 320, 62 * d], 2.0)
  })
  // Wraparound triangular taillight matching 01_honda_beat.png (wide clear side lenses + ruby tip).
  loftRings(
    rear,
    'black',
    [
      [
        [780, 320, 0],
        [784, 316, 50],
        [788, 298, 44],
        [784, 294, 0],
        [788, 298, -44],
        [784, 316, -50],
      ],
      [
        [832, 328, 0],
        [834, 322, 30],
        [836, 308, 22],
        [832, 304, 0],
        [836, 308, -22],
        [834, 322, -30],
      ],
    ],
    { closedCap: true, stepsPerSpan: 2 },
  )
  box(rear, 'red', [830, 316, 0], [10, 14, 34], -0.22, 0.2)
  box(rear, 'redLens', [836, 317, 0], [10, 18, 44], -0.24, 0.22)
  // Wide crystal-clear triangular side signal lenses sweeping forward along the tail.
  pair((d) => {
    sheetShell(
      rear,
      'chrome',
      8,
      6,
      (u, v) => {
        const x = lerp(778, 830, u)
        const yBot = lerp(298, 309, u)
        const yTop = lerp(310, 325, u)
        const y = lerp(yBot, yTop, v)
        const halfW = lerp(52, 26, u)
        return [x, y, d * halfW]
      },
      1.6,
      [0.3, 0.1, d],
    )
    oval(rear, 'amberLens', [804, 311, 41 * d], [8.5, 4.5, 3.6], [0, -0.35 * d, 0.25])
    sheetShell(
      rear,
      'lens',
      8,
      6,
      (u, v) => {
        const x = lerp(776, 832, u)
        const yBot = lerp(297, 308, u)
        const yTop = lerp(311, 326, u)
        const y = lerp(yBot, yTop, v)
        const halfW = lerp(55, 29, u)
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

  // --- LEFT SIDE: Matte charcoal-black CVT cover, kickstarter, hollow rim & angular eSP airbox ---
  const base = part('housing', 3)
  const lid = part('lid', 3)
  const duct = part('duct', 3)
  const perimeter = [
    [596, 98],
    [605, 118],
    [624, 128],
    [674, 126],
    [736, 127],
    [758, 118],
    [772, 100],
    [773, 81],
    [755, 65],
    [730, 58],
    [658, 60],
    [622, 64],
    [604, 73],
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
  // Hollow CVT perimeter rim wall closing rear/side view without blocking Zone 3 internals.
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
      [772, 95, 0.3, 1, 91],
    ],
    0.84,
  )
  plate(
    lid,
    'matteTrim',
    [
      [604, 105],
      [620, 118],
      [648, 114],
      [676, 99],
      [676, 90],
      [652, 72],
      [618, 74],
      [604, 82],
    ],
    105,
    5,
    2,
  )
  const hondaCvtMat = makeCanvasMaterial(
    'hondaCvtBadge',
    256,
    64,
    (ctx, W) => {
      ctx.fillStyle = '#9aa0aa'
      ctx.font = 'bold 42px Arial'
      ctx.textAlign = 'center'
      ctx.fillText('HONDA', W / 2, 46)
    },
    { roughness: 0.44, metalness: 0.58 },
  )
  addBeatDecal(lid, hondaCvtMat, [718, 90, 110.2], [0, 0, 0], [42, 11])

  // Authentic folding matte-black kickstarter lever.
  cyl(lid, 'cvtBlack', [654, 92, 109], 6.5, 6)
  bolt(lid, [654, 92, 112.5], 2.4)
  curve(
    lid,
    'black',
    [
      [654, 92, 112],
      [674, 91, 114],
      [708, 97, 113],
    ],
    3.6,
    14,
  )
  cyl(lid, 'rubber', [710, 99, 118], 4.6, 16)
  for (let i = 0; i < 4; i++) ring(lid, 'matteTrim', [710, 99, 112 + i * 3.5], 4.8, 0.55)

  // Angular matte-black air filter box + snorkel + eSP badge.
  plate(
    duct,
    'matteTrim',
    [
      [620, 134],
      [628, 168],
      [672, 186],
      [726, 182],
      [744, 152],
      [742, 132],
    ],
    68,
    26,
    3,
  )
  for (const x of [638, 678, 718, 736]) bolt(duct, [x, 137, 83.5], 2.2)
  curve(
    duct,
    'rubber',
    [
      [626, 154, 62],
      [602, 152, 46],
      [584, 148, 18],
    ],
    7.5,
    16,
  )
  const espMat = makeCanvasMaterial(
    'espBadge',
    256,
    64,
    (ctx) => {
      ctx.fillStyle = '#e5e7eb'
      ctx.font = 'italic bold 44px Arial'
      ctx.fillText('eSP', 26, 46)
      ctx.fillStyle = '#9ca3af'
      ctx.fillRect(26, 51, 90, 4)
    },
    { roughness: 0.3, metalness: 0.72 },
  )
  addBeatDecal(duct, espMat, [692, 155, 84.5], [0, 0, 0], [42, 11])

  // CVT internals: finned primary pulley, 6 rollers, secondary pulley, clutch & cogged V-belt.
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

  // --- HORIZONTAL 109.5cc AIR-COOLED eSP ENGINE (NO RADIATOR) ---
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
  cyl(crankcase, 'matteTrim', [634, 101, -54], 38, 22)
  annulus(crankcase, 'black', [634, 101, -67], 36, 20, 6)
  around(12, (ang) => {
    box(crankcase, 'dark', circle(634, 101, 14, ang, -62), [18, 2.2, 5], ang + 0.35)
  })
  for (let i = -3; i <= 3; i++) {
    box(crankcase, 'matteTrim', [634, 101 + i * 7, -69], [42, 2.4, 3])
  }
  box(crankcase, 'matteTrim', along(60, -14), [56, 54, 34], a, 0.16)

  // --- REAR SUSPENSION, SWINGARM, STANDS, SLIM REAR FENDER & UPSWEPT MUFFLER ---
  const shock = part('shock', 3)
  const swing = part('swing', 3)
  const flap = part('flap', 3)
  const pipe = part('pipe', 2)
  const muffler = part('muffler', 3)

  const sk = assembly(shock, '', [744, 112, 48])
  sk.rotation.z = 0.25
  cyl(sk, 'chrome', [0, 60, 0], 4, 122, 'y')
  cyl(sk, 'black', [0, 96, 0], 8.5, 52, 'y')
  w.spring(sk, [0, 60, 0], 11.2, 92, 12, 2.3, 'glossBlack')
  for (const y of [10, 108]) cyl(sk, 'steel', [0, y, 0], 13.5, 4.5, 'y')
  for (const y of [0, 120]) bolt(sk, [0, y, 3], 5.5)

  pair((d) => {
    tube(swing, 'dark', [572, 100, d * 46], [757, 104, d * 46], 10.5)
    bolt(swing, [757, 104, d * 54], 4.8)
  })
  tube(swing, 'black', [586, 70, 44], [520, 60, 48], 4.5)
  tube(swing, 'black', [572, 66, 32], [504, 56, 32], 4.6)
  tube(swing, 'steel', [514, 62, 33], [566, 62, 33], 1.8)
  for (let i = 0; i < 8; i++) ring(swing, 'chrome', [524 + i * 3, 62, 33], 2.7, 0.55, 'x')

  // Slim sharp arrow-blade rear mudguard matching 01_honda_beat.png.
  sheetShell(
    flap,
    'matteTrim',
    12,
    8,
    (u, v) => {
      const s = v * 2 - 1
      const x = 786 + u * 116
      const y = 282 - u ** 0.94 * 146 - s * s * (10 * (1 - u * 0.5))
      const halfW = 34 * (1 - 0.62 * u)
      return [x, y, s * halfW]
    },
    2.8,
    [1, 1, 0],
  )
  box(flap, 'dark', [860, 198, 0], [5, 40, 74], 0.58, 0.1)
  box(flap, 'red', [874, 180, 0], [6, 6.5, 30], 0.58, 0.1)

  curve(
    pipe,
    'steel',
    [
      [532, 114, -27],
      [544, 60, -50],
      [608, 48, -64],
      [718, 82, -74],
    ],
    7.2,
    28,
  )
  const m = assembly(muffler, '', [752, 104, -76])
  m.rotation.z = 0.24
  cyl(m, 'black', [0, 0, 0], 26, 162, 'x', 32, 0.82)
  cyl(m, 'dark', [80, 0, 0], 22, 14, 'x', 24, 0.72)
  cyl(m, 'recess', [88, 0, 0], 13, 6, 'x')
  panel(
    m,
    'matteTrim',
    [
      [-74, 2, 0.5, 1, -21],
      [-58, 2, 16, 6, -24],
      [-10, 3, 20, 8, -25],
      [42, 4, 20, 7, -25],
      [68, 4, 8, 4, -24],
      [73, 4, 0.5, 0.5, -24],
    ],
    0.66,
  )
  for (let i = 0; i < 3; i++) tube(m, 'dark', [-26, 8 - i * 6, -32.5], [22, 9 - i * 6, -32.5], 1.2)
  for (const x of [-44, 44]) bolt(m, [x, 0, -31.5], 2.5)

  // --- BATTERY, ECU, COIL, 4.2L UNDER-SEAT TANK & FOLDING PILLION PEGS ---
  const battery = part('battery', 1)
  box(battery, 'black', [450, 95, 0], [60, 36, 60], 0, 0.08)
  box(battery, 'dark', [450, 113, 0], [62, 6, 62], 0, 0.08)
  box(battery, 'stripe', [450, 95, 31], [40, 18, 0.5])
  for (const sign of [-1, 1]) {
    const x = 450 + sign * 22
    box(battery, sign > 0 ? 'red' : 'steel', [x, 117, 20], [12, 6, 12], 0, 0.2)
    bolt(battery, [x, 117, 27], 2)
    curve(
      battery,
      sign > 0 ? 'red' : 'black',
      [
        [x, 118, 24],
        [x + sign * 8, 122, 29],
        [x + sign * 24, 114, 30],
        [x + sign * 30, 108, 12],
      ],
      1.6,
    )
  }
  mount('ecu', 1, [554, 198, 34], 0.47)
  mount('coil', 1, [569, 174, 18], 0.47)
  const tank = part('tank', 1)
  box(tank, 'dark', [666, 242, 0], [116, 40, 94], 0.14, 0.34)
  cyl(tank, 'chrome', [688, 264, 0], 17, 7, 'y')
  const rest = part('pegs', 1)
  pair((d) => {
    tube(rest, 'black', [586, 116, 56 * d], [596, 134, 92 * d], 6.5)
    tube(rest, 'alloy', [595, 134, 94 * d], [618, 168, 94 * d], 5.5)
    tube(rest, 'rubber', [594, 139, 98.5 * d], [614, 166, 98.5 * d], 3.8)
  })
}

export function buildBeat(w, part, kit, model) {
  buildWheelsAndBrakes(w, part)
  buildFrontEnd(w, part)
  buildBodyAndFrame(w, part)
  buildEngineAndCVT(w, part, kit, model)
}
