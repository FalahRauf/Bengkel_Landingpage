import { assembly, around, circle, pi } from '../../../tools/anatomy/parts.mjs'
const pair = (fn) => [-1, 1].forEach(fn)

export function runningGear(w, part, model) {
  const { lite, box, oval, cyl, ring, tube, plate, annulus, curve, bolt, spring, panel } = w
  const isScoopy = model.id === '02',
    automatic = model.type === 'matic',
    trail = model.id === '12'
  const rimMat = isScoopy ? 'alloy' : model.id === '08' ? 'gold' : 'black'
  const fork = part('fork', 0),
    shock = part('shock', 3),
    swing = part('swing', 3),
    frame = part('chassis', 1)
  const fender = part('mudguard', 0)
  const axle = trail ? 124 : automatic ? 98 : 111
  const spokeCount = [5, 5, 5, 6, 6, 5, 5, 5, 6, 5, 5, 18][+model.id - 1]
  for (const front of [true, false]) {
    const x = front ? 243 : 757,
      r = front ? axle : trail ? 114 : axle
    const width = front ? (trail ? 17 : 21) : automatic ? 23 : 27
    const tyre = part(front ? 'tire' : 'rearTire', front ? 0 : 3)
    const rim = part(front ? 'rim' : 'rearRim', front ? 0 : 3)
    const circleAt = (a, rad, z) => circle(x, r, rad, a, z)
    const R = r - 31
    w.tyre(tyre, x, r, width)
    if (trail)
      around(lite ? 38 : 55, (a, i) => {
        for (const z of [-0.62, 0, 0.62])
          box(
            tyre,
            'rubber',
            circleAt(a + z * (i % 2 ? 0.04 : -0.04), r - (z ? 2 : 0), z * width),
            [5, 9, width * 0.54],
            a,
            0.15,
          )
      })
    pair((d) => {
      const z = width * d
      for (const rad of [r - 25, r - 23, r - 11]) ring(tyre, 'rubber', [x, r, z * 0.947], rad, 0.53)
      ring(rim, rimMat, [x, r, z * 0.82], R, 2.25)
      ring(rim, 'steel', [x, r, z * 0.86], R + 1, 0.66)
      ring(rim, rimMat, [x, r, z * 0.77], R - 4, 1.8)
      around(lite ? 28 : 44, (a, i) => {
        const tilt = d * (i % 2 ? 0.15 : 0.085)
        const coords = [
          [0.5, r - 0.65, 0],
          [0.61, r - 0.39, 0.51],
          [0.72, r - 2, 0.79],
          [1, r - 6, 0.92],
          [1.04, r - 10, 0.98],
        ]
        curve(
          tyre,
          'recess',
          coords.map(([k, rad, w]) => circleAt(a + k * tilt, rad, z * w)),
          i % 2 ? 0.93 : 0.7,
          7,
        )
        if (!lite && i % 2 === 0)
          curve(
            tyre,
            'recess',
            [
              circleAt(a - 0.05, r - 2, z * 0.74),
              circleAt(a - 0.07, r - 6, z * 0.92),
              circleAt(a - 0.07, r - 11, z * 0.97),
            ],
            0.56,
            5,
          )
      })
    })
    annulus(rim, rimMat, [x, r, 0], R, R - 5, width * 1.53)
    cyl(rim, rimMat, [x, r, 0], 16, 34)
    cyl(rim, 'dark', [x, r, 0], 11, 40)
    around(spokeCount, (a) => {
      const g = assembly(rim, '', [x, r, 0])
      g.rotation.z = a
      if (trail) pair((d) => tube(g, 'steel', [12, 0, d * 10], [R - 8, d * 19, -d * 8], 0.95))
      else {
        plate(
          g,
          rimMat,
          [
            [10, -9],
            [32, -7],
            [R - 10, -19],
            [R - 8, -13],
            [R - 28, -1],
            [R - 6, 12],
            [R - 7, 18],
            [30, 6],
            [10, 9],
          ],
          0,
          10,
          1.4,
        )
        tube(g, rimMat, [13, 1, 6], [R - 11, 11, 6], 1.25)
      }
    })
    const brake = part(front ? 'disc' : automatic && model.id !== '05' ? 'drum' : 'rearDisc', front ? 0 : 3)
    const z = front ? 23 : -23,
      rad = automatic ? 39 : 49
    if (brake.name === 'drum') {
      cyl(brake, 'alloy', [x, r, 0], 32, 55)
      ring(brake, 'dark', [x, r, -28], 29, 2)
      tube(brake, 'steel', [x - 18, r + 5, -29], [x - 25, r + 24, -31], 3)
    } else {
      annulus(brake, 'steel', [x, r, z], rad, rad - 11, 2, lite ? 10 : 21)
      ring(brake, 'chrome', [x, r, z + 1], rad - 0.8, 0.45)
      ring(brake, 'dark', [x, r, z], rad - 12, 1.8)
      annulus(brake, 'alloy', [x, r, z], 18, 10, 3)
      around(6, (a) => {
        tube(brake, 'alloy', circleAt(a, 15, z), circleAt(a + 0.37, rad - 12, z), 2.7)
        bolt(brake, circleAt(a, 13, z + 2), 2)
      })
    }
    if (front) {
      const bearing = part('bearing', 0)
      annulus(bearing, 'chrome', [x, r, 24], 11, 5, 5)
      const cal = part('caliper', 0),
        pads = part('pads', 0)
      box(cal, 'black', [x + rad - 7, r + 4, 30], [17, 32, 13], 0.18, 0.24)
      for (const h of [-7, 7]) {
        cyl(cal, 'dark', [x + rad - 7, r + 4 + h, 37], 6, 5)
        bolt(cal, [x + rad - 7, r + 4 + h, 40], 2.1)
        box(pads, 'copper', [x + rad - 6, r + 4, 23 + h * 0.41], [10, 27, 2], 0.18, 0.21)
      }
      curve(
        fork,
        'rubber',
        [
          [x + rad - 5, r + 9, 34],
          [x + rad - 2, r + 44, 36],
          [x + 48, r + 67, 33],
          [331, 298, 35],
          [380, 403, 38],
        ],
        1.4,
      )
    }
  }
  pair((d) => {
    const z = d * 35
    tube(fork, 'chrome', [243, axle, z], [366, 360, z], 6)
    tube(fork, trail ? 'gold' : 'alloy', [240, axle - 7, z], [284, axle + 87, z], 9)
    tube(fork, 'black', [283, axle + 85, z], [287, axle + 94, z], 9.6)
    cyl(fork, 'alloy', [243, axle, z], 10, 19)
    cyl(fork, 'chrome', [243, axle, z * 1.32], 6, 5, 'z', 6)
    const k = d * 48
    tube(swing, 'dark', [570, 100, k], [757, axle, k], 11)
    bolt(swing, [757, axle, k + 9], 5)
    if (model.type === 'sport' ? d === 1 : d === 1 || model.id === '05' || !automatic) {
      const mono = model.type === 'sport'
      const g = assembly(shock, '', mono ? [624, 115, 0] : [759, axle + 10, d * 48])
      g.rotation.z = mono ? 0.44 : 0.19
      cyl(g, 'chrome', [0, 60, 0], 4, 124, 'y')
      cyl(g, 'black', [0, 97, 0], 9, 56, 'y')
      spring(g, [0, 61, 0], 11, 93, 10, 2.35, automatic ? 'dark' : 'red')
      for (const y of [10, 110]) cyl(g, 'steel', [0, y, 0], 14, 5, 'y')
      for (const y of [0, 123]) bolt(g, [0, y, 3], 6)
    }
    if (automatic) {
      curve(
        frame,
        'dark',
        [
          [356, 322, 0],
          [346, 229, d * 18],
          [387, 94, k],
          [510, 91, k],
          [563, 138, k],
          [622, 215, d * 61],
          [791, 262, k],
        ],
        10,
        40,
      )
      curve(
        frame,
        'black',
        [
          [548, 119, k],
          [632, 196, k],
          [712, 217, k],
        ],
        7,
      )
    } else {
      tube(frame, 'dark', [352, 332, 0], [545, 120, k], 14)
      tube(frame, 'dark', [352, 332, 0], [569, 206, k], 17)
      tube(frame, 'black', [539, 156, k], [758, 293, k], 10)
    }
  })
  tube(frame, 'dark', [331, 287, 0], [392, 397, 0], 14)
  if (automatic) for (const x of [407, 504]) cyl(frame, 'black', [x, 96, 0], 9, 113)
  panel(
    fender,
    'paint',
    [
      [158, axle + 91, 0.5, 0.5],
      [170, axle + 99, 5, 20],
      [211, axle + 114, 13, 32],
      [252, axle + 118, 18, 34],
      [289, axle + 112, 16, 31],
      [316, axle + 91, 12, 25],
      [328, axle + 72, 0.5, 0.5],
    ],
    0.78,
  )
  if (trail) fender.children[0].position.set(-34, 39, 0)
  const flap = part('flap', 3)
  plate(
    flap,
    'black',
    [
      [781, 238],
      [845, 236],
      [888, 166],
      [910, 115],
      [827, 199],
    ],
    0,
    29,
    2,
  )
  box(flap, 'dark', [874, 169, 0], [5, 46, 91], 0.61, 0.1)
  box(flap, 'red', [886, 152, 0], [6, 7, 37], 0.61, 0.1)
  const pipe = part('pipe', 2),
    muffler = part('muffler', 3)
  curve(
    pipe,
    'steel',
    automatic
      ? [
          [527, 114, -27],
          [540, 60, -50],
          [604, 47, -64],
          [725, 75, -75],
        ]
      : [
          [440, model.type === 'bebek' ? 151 : 220, -15],
          [403, 115, -39],
          [480, 70, -50],
          [612, 71, -62],
          [730, trail ? 210 : 92, -75],
        ],
    7.5,
    32,
  )
  const m = assembly(muffler, '', [758, trail ? 221 : 99, -78])
  m.rotation.z = 0.21
  cyl(m, 'black', [0, 0, 0], 28, 169, 'x', 36, 0.79)
  cyl(m, 'steel', [84, 0, 0], 24, 7, 'x')
  cyl(m, 'recess', [89, 0, 0], 14, 6, 'x')
  panel(
    m,
    'alloy',
    [
      [-79, 2, 0.5, 1, -20],
      [-64, 1, 16, 6, -23],
      [-13, 2, 19, 8, -24],
      [41, 3, 20, 7, -24],
      [70, 4, 8, 4, -23],
      [75, 4, 0.5, 0.5, -23],
    ],
    0.65,
  )
  for (let i = 0; i < 3; i++) tube(m, 'dark', [-29, 8 - i * 6, -32], [24, 9 - i * 6, -32], 1.3)
  for (const x of [-49, 49]) cyl(m, 'dark', [x, 0, -30], 3, 3, 'z', 6)
  tube(swing, 'black', [591, 73, 34], [562, 56, 37], 5)
  tube(swing, 'steel', [556, 55, 35], [625, 58, 34], 3)
}
