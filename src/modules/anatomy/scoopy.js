import * as T from 'three'
import { assembly } from '../../../tools/anatomy/parts.mjs'

// Measured landmarks on 02_honda_scoopy at 1040 px. Sections are
// [longitudinal position, height above road, half height, half breadth].
// Depth and hidden attachment points are illustrative, not workshop dimensions.
export function scoopyBody(w, part) {
  const { panel, box, cyl, oval, curve, tube, ring } = w
  const cowl = part('apron', 1),
    deck = part('deck', 1),
    tail = part('fairing', 2)
  const seat = part('saddle', 1),
    bars = part('bars', 0),
    light = part('headlight', 0)
  const rear = part('tail', 2)
  panel(
    tail,
    'black',
    [
      [486, 214, 1, 1],
      [510, 181, 55, 80],
      [544, 172, 72, 93],
      [592, 183, 91, 103],
      [644, 213, 63, 108],
      [762, 253, 38, 86],
      [861, 239, 8, 24],
      [872, 235, 1, 1],
    ],
    0.61,
  )
  const flank = panel(
    tail,
    'paint',
    [
      [484, 223, 1, 1],
      [490, 205, 34, 61],
      [497, 184, 60, 79],
      [519, 179, 68, 92],
      [545, 185, 67, 104],
      [580, 203, 60, 113],
      [620, 224, 58, 121],
      [683, 244, 50, 126],
      [750, 252, 48, 119],
      [792, 253, 45, 98],
      [826, 250, 38, 78],
      [854, 240, 21, 54],
      [868, 234, 8, 30],
      [870, 232, 0.5, 1],
    ],
    0.65,
  )
  panel(
    tail,
    'black',
    [
      [484, 138, 1, 1],
      [492, 127, 21, 76],
      [527, 127, 24, 88],
      [561, 126, 26, 86],
      [596, 147, 18, 78],
      [620, 147, 1, 1],
    ],
    0.65,
  )
  panel(
    seat,
    'recess',
    [
      [486, 234, 0.4, 5],
      [515, 247, 14, 87],
      [557, 252, 14, 105],
      [607, 276, 11, 114],
      [692, 295, 16, 115],
      [780, 305, 12, 92],
      [811, 310, 1, 3],
    ],
    0.66,
  )
  const cushion = panel(
    seat,
    'seat',
    [
      [485, 239, 0.2, 1],
      [488, 247, 12, 40],
      [499, 263, 25, 67],
      [515, 271, 30, 80],
      [536, 277, 28, 88],
      [558, 280, 25, 93],
      [576, 285, 21, 96],
      [603, 291, 17, 101],
      [642, 300, 14, 111],
      [686, 306, 19, 113],
      [733, 309, 19, 109],
      [774, 312, 16, 92],
      [798, 313, 11, 65],
      [808, 312, 0.2, 1],
    ],
    0.66,
  )
  // Front leg shield and inner moulding.
  const front = panel(
    cowl,
    'paint',
    [
      [388, 78, 1, 3],
      [383, 97, 31, 72],
      [368, 134, 45, 86],
      [345, 189, 54, 95],
      [326, 246, 62, 102],
      [330, 283, 64, 109],
      [341, 318, 65, 109],
      [353, 345, 58, 102],
      [364, 368, 50, 86],
      [366, 384, 33, 61],
      [364, 393, 1, 2],
    ],
    0.72,
    true,
  )
  panel(
    cowl,
    'black',
    [
      [404, 100, 1, 2],
      [405, 134, 13, 61],
      [387, 194, 18, 72],
      [373, 246, 17, 71],
      [391, 304, 14, 82],
      [402, 338, 14, 74],
      [409, 351, 1, 2],
    ],
    0.71,
    true,
  )
  panel(
    deck,
    'black',
    [
      [359, 121, 1, 1],
      [376, 92, 24, 58],
      [397, 79, 26, 77],
      [490, 86, 32, 78],
      [572, 111, 40, 80],
      [607, 137, 23, 70],
      [624, 154, 1, 1],
    ],
    0.53,
  )
  panel(
    deck,
    'paint',
    [
      [324, 170, 0.5, 1],
      [345, 134, 24, 77],
      [368, 95, 19, 88],
      [390, 81, 16, 92],
      [439, 83, 15, 93],
      [518, 96, 17, 97],
      [568, 109, 17, 102],
      [594, 127, 25, 99],
      [610, 150, 18, 93],
      [624, 173, 11, 80],
      [634, 185, 0.5, 5],
    ],
    0.65,
  )
  panel(
    deck,
    'rubber',
    [
      [352, 143, 1, 6],
      [377, 116, 12, 84],
      [405, 107, 11, 90],
      [461, 111, 10, 91],
      [517, 119, 10, 92],
      [550, 134, 14, 88],
      [585, 173, 1, 1],
    ],
    0.48,
  )
  for (let i = -7; i <= 7; i++)
    curve(
      deck,
      'black',
      [
        [392, 118, 11 * i],
        [422, 118, 11 * i],
        [481, 125, 11 * i],
        [506, 128, 11 * i],
      ],
      1.3,
      7,
    )
  for (const d of [-1, 1]) {
    const path = (group, mat, points, r) =>
      curve(
        group,
        mat,
        points.map(([x, y, z]) => [x, y, z * d]),
        r,
        32,
      )
    // Evaluate the same surface as the stamped panel so piping never floats.
    function seam(g, object, mat, coords, r = 0.62) {
      const at = object.userData.at
      curve(
        g,
        mat,
        coords.map(([a, t]) => at(a, t * d)),
        r,
        42,
      )
    }
    seam(
      cowl,
      front,
      'dark',
      [
        [0.12, 1.58],
        [0.2, 1.53],
        [0.3, 1.45],
        [0.4, 1.47],
        [0.5, 1.58],
        [0.6, 1.68],
        [0.7, 1.67],
        [0.8, 1.65],
        [0.88, 1.76],
      ],
      0.63,
    )
    seam(
      cowl,
      front,
      'stripe',
      [
        [0.35, 1.53],
        [0.45, 1.54],
        [0.55, 1.66],
        [0.65, 1.76],
        [0.75, 1.71],
        [0.82, 1.78],
      ],
      1.1,
    )
    seam(
      cowl,
      front,
      'black',
      [
        [0.68, 0.64],
        [0.67, 0.92],
        [0.61, 1.14],
        [0.52, 1.17],
        [0.46, 1.09],
        [0.44, 0.87],
        [0.46, 0.64],
      ],
      0.87,
    )
    seam(tail, flank, 'dark', [
      [0.245, -0.38],
      [0.25, -0.8],
      [0.265, -1.2],
      [0.28, -1.55],
      [0.315, -1.86],
      [0.35, -2.04],
      [0.38, -2.38],
      [0.39, -2.8],
    ])
    seam(
      seat,
      cushion,
      'seat',
      Array.from({ length: 25 }, (_, i) => [0.07 + i * 0.036, -1.06]),
      1.08,
    )
    if (!w.lite) {
      const at = cushion.userData.at
      for (let i = 0; i < 61; i++) {
        const u = 0.115 + i * 0.0132
        tube(seat, 'seat', at(u, -1.01 * d), at(u + 0.0088, -1.01 * d), 0.46).material = w.pool.get('thread')
      }
    }
    seam(
      seat,
      cushion,
      'dark',
      Array.from({ length: 15 }, (_, i) => [0.694 - i * 0.002, -i * 0.141]),
      0.46,
    )
    path(
      rear,
      'black',
      [
        [737, 269, 97],
        [770, 285, 102],
        [813, 307, 84],
        [828, 317, 44],
        [832, 318, 0],
      ],
      7.5,
    )
    path(
      rear,
      'steel',
      [
        [740, 272, 99],
        [773, 290, 103],
        [815, 310, 84],
        [831, 321, 44],
        [833, 321, 0],
      ],
      2.4,
    )
    oval(rear, 'chrome', [827, 256, 71 * d], [25, 13, 9], -0.42)
    oval(rear, 'white', [829, 257, 77 * d], [21, 10, 5], -0.42)
    oval(rear, 'amber', [822, 255, 82 * d], [3, 3, 1.5])
    path(
      rear,
      'red',
      [
        [824, 285, 64],
        [855, 255, 55],
        [865, 239, 30],
        [868, 238, 0],
      ],
      5.7,
    )
    // The side stripe follows the changing width of the fairing.
    const stripe = [
      [594, 212, 112],
      [626, 218, 121],
      [680, 226, 125],
      [738, 234, 120],
      [785, 240, 101],
      [807, 244, 89],
    ]
    path(tail, 'stripe', stripe, 3.5)
    path(
      tail,
      'steel',
      stripe.map(([x, y, z]) => [x, y - 6, z]),
      0.75,
    )
    for (let i = 0; i < 4; i++) box(tail, 'steel', [602 + i * 6, 213 + i, 117 * d], [3, 3, 1], 0.2)
    // Handlebar furniture, cables, controls and mirror stalk.
    const h = [424, 406, 136 * d]
    curve(bars, 'dark', [[385, 395, 0], [389, 413, 58 * d], [409, 408, 91 * d], h], 5)
    cyl(bars, 'rubber', h, 8.2, 51)
    cyl(bars, 'steel', [424, 406, 163 * d], 7.5, 5)
    for (let i = 0; i < 11; i++) ring(bars, 'black', [424, 406, (117 + i * 4) * d], 8.2, 0.55)
    box(bars, 'black', [412, 405, 104 * d], [23, 28, 24], 0.25, 0.28)
    box(bars, 'red', [419, 408, 116 * d], [9, 6, 3], 0, 0.16)
    path(
      bars,
      'chrome',
      [
        [394, 393, 94],
        [394, 397, 117],
        [405, 395, 150],
        [410, 393, 163],
      ],
      2.4,
    )
    oval(bars, 'chrome', [410, 393, 163 * d], [3.1, 3.1, 3.1])
    path(
      bars,
      'black',
      [
        [404, 422, 83],
        [407, 450, 89],
        [415, 477, 123],
        [420, 487, 136],
      ],
      2.9,
    )
    tube(bars, 'dark', [404, 420, 83 * d], [407, 444, 87 * d], 4.8)
    oval(bars, 'black', [419, 486, 137 * d], [8.6, 26, 30], [0, 0.23 * d, -0.13])
    oval(bars, 'chrome', [424, 487, 136 * d], [5.9, 26, 28], [0, 0.23 * d, -0.13])
    oval(bars, 'steel', [426, 487, 136 * d], [5.4, 24, 26], [0, 0.23 * d, -0.13])
    // Front indicators set into a chrome lip.
    for (const [m, x, y, z, a, b] of [
      ['dark', 283, 273, 87, 11, 27],
      ['chrome', 282, 273, 90, 10, 26],
      ['white', 282, 273, 92, 8, 24],
      ['amber', 281, 273, 96, 3, 9],
    ])
      oval(light, m, [x, y, z * d], [a, b, 5], [0, -0.45 * d, -0.22])
  }
  panel(
    bars,
    'paint',
    [
      [352, 406, 0.5, 2],
      [358, 410, 12, 43],
      [377, 407, 23, 74],
      [402, 394, 32, 79],
      [427, 393, 18, 55],
      [438, 398, 1, 2],
    ],
    0.75,
  )
  oval(bars, 'black', [396, 427, 0], [26, 9, 39], -0.12)
  oval(bars, 'chrome', [399, 430, 0], [24, 8, 36], -0.14)
  oval(bars, 'dark', [401, 432, 0], [23, 7, 35], -0.16)
  // Recessed central LED reflector.
  const lamp = assembly(light, '', [282, 302, 0])
  lamp.rotation.z = -0.31
  for (const [x, m, r, depth] of [
    [0, 'black', 52, 27],
    [-6, 'chrome', 49, 11],
    [-11, 'dark', 45, 6],
    [-14, 'steel', 40, 4],
  ]) {
    cyl(lamp, m, [x, 0, 0], r, depth, 'x', 64)
  }
  oval(lamp, 'white', [-18, 0, 0], [12, 45, 45]).material = w.pool.get('lens')
  ring(lamp, 'white', [-17, 0, 0], 41, 2.5, 'x')
  ring(lamp, 'chrome', [-16, 0, 0], 46, 1, 'x')
  oval(lamp, 'dark', [-17, 0, 0], [5, 38, 38])
  ring(lamp, 'chrome', [-21, 0, 0], 33, 1.5, 'x')
  for (let i = -4; i <= 4; i++) tube(lamp, 'steel', [-22, -16, i * 6], [-22, 16, i * 6], 0.88)
  for (const y of [-13, 13]) {
    box(lamp, 'chrome', [-22, y, 0], [4, 14, 49], 0, 0.35)
    box(lamp, 'white', [-24, y, 0], [2, 5, 39], 0, 0.32)
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const pen = canvas.getContext('2d')
    pen.fillStyle = '#222328'
    pen.font = 'italic 600 70px Arial'
    pen.fillText('S C O O P Y', 12, 75)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    const badge = new T.MeshStandardMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      roughness: 0.35,
      metalness: 0.6,
    })
    for (const d of [-1, 1]) {
      const mesh = new T.Mesh(new T.PlaneGeometry(61, 11), badge)
      mesh.position.set(728, 233, d * 127)
      mesh.rotation.set(0, d > 0 ? 0.17 : Math.PI - 0.17, d * 0.135)
      tail.add(mesh)
    }
  }
}
