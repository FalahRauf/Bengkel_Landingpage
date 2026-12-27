// Silhouette controls from the matching left-side references. All models share
// the axle coordinate system so kit parts keep their mount points during zoom.
// visor height, nose X, rider seat height, tail height, tail X, underseat depth, trim
const profiles = {
  '01': [414, 233, 307, 343, 846, 98, 0xb7b4ad],
  '03': [407, 207, 308, 354, 862, 114, 0x9ce8f9],
  '04': [421, 214, 318, 365, 869, 123, 0xf0eb29],
  '05': [471, 196, 287, 334, 855, 85, 0x889993],
  '06': [403, 227, 302, 330, 843, 119, 0xf3f2eb],
  '07': [405, 221, 296, 331, 830, 74, 0xe1aa47],
  '08': [431, 201, 307, 361, 860, 76, 0xd3d7e8],
  '09': [391, 256, 302, 361, 858, 67, 0xa5a5a3],
  10: [388, 249, 305, 360, 872, 70, 0xa3a2a0],
  11: [415, 248, 302, 346, 851, 65, 0xa7deff],
  12: [451, 256, 325, 353, 858, 54, 0xe4af20],
}
export function variantBody(w, part, model) {
  const { plate, box, ring, cyl, oval, curve, tube, panel, pool } = w
  const id = +model.id
  const [top, nose, s, t, end, depth, trim] = profiles[model.id]
  const scooter = id <= 6,
    maxi = id === 5,
    step = id === 7 || id === 8 || id === 11,
    trail = id === 12
  const shroud = part('apron', 1),
    tail = part('fairing', 2),
    deck = part('deck', 1),
    lamp = part('headlight', 0)
  const rear = part('tail', 2),
    saddle = part('saddle', 1),
    handle = part('bars', 0)
  pool.get('seat').color.setHex(0x212025)
  pool.get('stripe').color.setHex(trim)
  const sn = maxi ? 443 : scooter ? 472 : step ? 501 : trail ? 459 : 538
  const girth = maxi ? 113 : trail ? 63 : 91
  const headY = scooter ? (maxi ? 325 : 304) : step ? 324 : 315
  const center = scooter ? 'black' : 'paint'
  panel(
    saddle,
    'seat',
    [
      [sn, s - 18, 1, 1],
      [sn + 19, s - 22, 20, 60],
      [sn + 83, s - 21, 21, girth],
      [618, s - 14, 18, girth],
      [663, t - 39, 23, girth + 5],
      [743, t - 19, 18, girth],
      [end - 52, t - 10, 11, 55],
      [end - 31, t - 8, 1, 3],
    ],
    0.69,
  )
  panel(
    tail,
    center,
    [
      [sn - 21, s - 40, 1, 3],
      [sn + 14, s - 60, 42, 64],
      [sn + 63, s - depth * 0.68, depth * 0.47, girth],
      [646, s - 54, 48, girth + 13],
      [744, t - 52, 37, girth],
      [end - 51, t - 23, 23, 67],
      [end, t - 8, 1, 3],
    ],
    0.58,
  )
  panel(
    rear,
    'black',
    [
      [end - 134, t - 56, 1, 1],
      [end - 62, t - 36, 27, 64],
      [end - 6, t - 13, 9, 43],
      [end + 12, t - 5, 1, 1],
    ],
    0.68,
  )
  panel(
    rear,
    'red',
    [
      [end - 48, t - 41, 1, 2],
      [end - 13, t - 27, 9, 54],
      [end + 3, t - 19, 4, 32],
      [end + 5, t - 17, 1, 2],
    ],
    0.66,
  )
  const coverZ = scooter ? 96 : step ? 79 : 69
  if (scooter) {
    panel(
      deck,
      'black',
      [
        [313, 168, 2, 5],
        [358, 113, 49, 65],
        [394, 93, 34, 91],
        [458, 93, 32, 93],
        [526, 136, 77, 84],
        [544, 177, 62, 86],
        [621, 174, 7, 5],
      ],
      0.63,
    )
    panel(
      deck,
      'rubber',
      [
        [361, 147, 2, 1],
        [387, 128, 7, 89],
        [495, 125, 6, 91],
        [554, 161, 4, 2],
      ],
      0.53,
    )
    for (let i = -6; i <= 6; i++) tube(deck, 'dark', [386, 134, i * 12], [496, 130, i * 12], 1.1)
    if (maxi) {
      panel(
        deck,
        'dark',
        [
          [301, 254, 1, 2],
          [368, 206, 37, 47],
          [435, 175, 33, 55],
          [511, 201, 26, 45],
          [544, 210, 1, 1],
        ],
        0.72,
      )
      panel(
        shroud,
        'black',
        [
          [210, 300, 1, 2],
          [232, 338, 31, 62],
          [256, 376, 42, 83],
          [298, 425, 40, 74],
          [335, 466, 9, 45],
          [341, top, 1, 1],
        ],
        0.55,
      )
    }
  } else if (step) {
    panel(
      deck,
      'dark',
      [
        [323, 303, 1, 1],
        [366, 257, 42, 60],
        [450, 211, 33, 61],
        [524, 218, 58, 76],
        [609, 231, 1, 1],
      ],
      0.65,
    )
  } else {
    panel(
      deck,
      'paint',
      [
        [348, 316, 1, 1],
        [376, 333, 42, 61],
        [430, 348, trail ? 34 : 56, trail ? 65 : 106],
        [493, 343, trail ? 27 : 56, trail ? 58 : 101],
        [543, 314, 42, 72],
        [576, 289, 2, 5],
      ],
      0.8,
    )
    cyl(deck, 'black', [449, trail ? 382 : 404, 0], 17, 5, 'y')
    cyl(deck, 'steel', [449, trail ? 385 : 407, 0], 13, 3, 'y')
    if (!trail)
      panel(
        deck,
        'black',
        [
          [367, 132, 1, 1],
          [406, 108, 22, 62],
          [506, 93, 24, 60],
          [563, 86, 1, 2],
        ],
        0.54,
      )
  }
  if (scooter || (step && id !== 11)) {
    panel(
      shroud,
      'black',
      [
        [scooter ? 377 : 365, 111, 2, 2],
        [344, 198, 35, 73],
        [315, 258, 53, 96],
        [298, headY, 71, 92],
        [341, 358, 51, 66],
        [382, 393, 26, 58],
        [394, 405, 1, 1],
      ],
      0.65,
      true,
    )
    panel(
      shroud,
      'paint',
      [
        [nose, headY - 39, 1, 3],
        [nose + 22, headY - 25, 21, 51],
        [296, headY, 45, 99],
        [357, headY + 17, 44, 88],
        [392, headY + 35, 1, 1],
      ],
      0.69,
    )
  } else {
    panel(
      shroud,
      'black',
      [
        [nose, 305, 1, 1],
        [nose + 28, 319, 41, 51],
        [324, 337, 53, 52],
        [351, 340, 12, 31],
        [363, 343, 2, 1],
      ],
      0.6,
    )
    panel(
      shroud,
      trail ? 'paint' : 'dark',
      [
        [nose + 3, 342, 2, 1],
        [nose + 27, 364, 11, 57],
        [322, 377, 22, 55],
        [348, 399, 4, 3],
      ],
      0.7,
    )
  }
  const handleTop = trail ? 443 : 402
  tube(handle, 'black', [367, 357, 0], [382, handleTop, 0], 13)
  if ((scooter && !maxi) || (step && id !== 11)) {
    panel(
      handle,
      id === 8 ? 'paint' : 'black',
      [
        [295, 375, 2, 1],
        [321, 384, 25, 56],
        [357, 389, 26, 87],
        [390, 393, 12, 66],
        [401, 395, 1, 1],
      ],
      0.62,
    )
    if (id === 7 || id === 8)
      panel(
        lamp,
        'white',
        [
          [292, 371, 1, 1],
          [308, 375, 12, 53],
          [333, 382, 9, 62],
          [348, 383, 0.1, 5],
        ],
        0.55,
      )
  }
  for (const d of [-1, 1]) {
    const shell = (g, m, pts, z, thick = 4, bevel = 2) => plate(g, m, pts, d * z, thick, bevel)
    const run = (g, m, pts, r) =>
      curve(
        g,
        m,
        pts.map(([x, y, z]) => [x, y, z * d]),
        r,
      )
    const z = girth + 8
    shell(
      tail,
      'black',
      [
        [sn, s - 37],
        [611, s - 26],
        [end - 51, t - 18],
        [end - 22, t - 17],
        [730, t - 86],
        [575, s - depth - 14],
        [scooter ? 493 : 532, s - depth + 5],
      ],
      z - 14,
      13,
      4,
    )
    shell(
      tail,
      'paint',
      [
        [sn + 27, s - 40],
        [614, s - 30],
        [end - 29, t - 13],
        [end - 50, t - 37],
        [702, t - 84],
        [569, s - depth],
      ],
      z,
      6,
      3,
    )
    const blade = id === 4 || id === 6 || id === 8
    shell(
      tail,
      'stripe',
      [
        [588, s - 54],
        [end - 76, t - 34],
        [708, t - 59],
        [623, s - 61],
      ],
      z + 5,
      1,
      0.45,
    )
    if (blade)
      shell(
        tail,
        'dark',
        [
          [646, s - 40],
          [end - 59, t - 22],
          [734, t - 45],
          [651, s - 48],
        ],
        z + 7,
        2,
        0.55,
      )
    run(
      rear,
      'black',
      [
        [698, t - 28, girth],
        [782, t - 7, girth - 8],
        [end - 10, t + 4, 36],
        [end, t + 4, 1],
      ],
      5,
    )
    if (scooter) {
      shell(
        deck,
        'black',
        [
          [325, 220],
          [387, 115],
          [497, 119],
          [550, 198],
          [628, 222],
          [581, 130],
          [516, 78],
          [367, 65],
        ],
        78,
        21,
      )
      shell(
        deck,
        id === 4 ? 'stripe' : 'paint',
        [
          [322, 217],
          [378, 108],
          [515, 89],
          [591, 142],
          [537, 90],
          [497, 75],
          [366, 70],
        ],
        95,
        5,
      )
      shell(
        shroud,
        id === 6 ? 'stripe' : 'paint',
        [
          [nose + 11, headY - 23],
          [307, 338],
          [373, 314],
          [389, 139],
          [344, 181],
          [314, 268],
        ],
        coverZ,
        5,
        2,
      )
      shell(
        shroud,
        'black',
        [
          [nose + 29, 275],
          [302, 319],
          [348, 313],
          [315, 291],
        ],
        coverZ + 6,
      )
      run(
        shroud,
        'stripe',
        [
          [nose + 35, 275, coverZ + 9],
          [301, 303, coverZ + 10],
          [351, 304, coverZ + 8],
        ],
        1.4,
      )
      shell(
        shroud,
        'black',
        [
          [342, 203],
          [368, 275],
          [392, 158],
          [381, 128],
        ],
        coverZ + 4,
      )
      if (maxi)
        shell(
          shroud,
          'paint',
          [
            [221, 320],
            [287, 387],
            [340, 353],
            [269, 242],
            [233, 266],
          ],
          99,
        )
    } else if (step) {
      shell(
        deck,
        'paint',
        [
          [309, 300],
          [435, 228],
          [562, 239],
          [519, 189],
          [403, 151],
          [365, 77],
          [358, 189],
        ],
        77,
        8,
      )
      shell(
        deck,
        'black',
        [
          [330, 283],
          [448, 229],
          [548, 230],
          [386, 199],
        ],
        85,
      )
      shell(
        deck,
        'stripe',
        [
          [365, 213],
          [465, 197],
          [498, 216],
          [416, 187],
          [380, 130],
        ],
        89,
        2,
      )
      if (id === 8)
        shell(
          deck,
          'red',
          [
            [403, 147],
            [456, 181],
            [413, 130],
            [384, 102],
          ],
          88,
        )
    } else {
      shell(
        deck,
        'black',
        [
          [331, 301],
          [434, 332],
          [566, 281],
          [509, 237],
          [406, 265],
        ],
        83,
        9,
      )
      shell(
        deck,
        'paint',
        [
          [347, 302],
          [434, 321],
          [536, 287],
          [421, 284],
          [390, 237],
        ],
        94,
        4,
      )
      shell(
        deck,
        'stripe',
        [
          [350, 298],
          [478, 299],
          [405, 286],
          [398, 257],
        ],
        99,
        2,
      )
      if (id === 10) tube(deck, 'dark', [370, 325, d * 83], [584, 187, d * 78], 16)
      if (trail)
        run(
          deck,
          'dark',
          [
            [360, 306, 65],
            [395, 98, 63],
            [554, 83, 66],
            [578, 174, 66],
          ],
          9,
        )
    }
    if (id !== 7 && id !== 8) {
      const tip = scooter ? nose + 8 : nose
      const high = scooter ? headY - 22 : 299
      const width = scooter ? 91 : 49
      run(
        lamp,
        'black',
        [
          [tip, high, 1],
          [tip + 12, high + 5, width * 0.6],
          [tip + 56, high + 28, width],
        ],
        14,
      )
      run(
        lamp,
        'white',
        [
          [tip - 7, high, 1],
          [tip + 4, high + 6, width * 0.6],
          [tip + 51, high + 31, width + 5],
        ],
        7,
      )
      run(
        lamp,
        'chrome',
        [
          [tip - 4, high - 6, 0],
          [tip + 9, high - 3, width * 0.6],
          [tip + 55, high + 23, width + 5],
        ],
        2.1,
      )
      oval(lamp, 'amber', [tip + 58, high + 29, (width + 9) * d], [7, 3, 4], 0.3)
    }
    run(
      handle,
      'dark',
      [
        [378, handleTop - 10, 0],
        [375, handleTop - 7, 51],
        [394, handleTop, 103],
        [410, handleTop, 143],
      ],
      5,
    )
    cyl(handle, 'rubber', [410, handleTop, 137 * d], 8, 56)
    for (let k = 0; k < 9; k++) ring(handle, 'black', [410, handleTop, (122 + k * 4) * d], 8, 0.64)
    box(handle, 'black', [393, handleTop, 99 * d], [23, 27, 22], 0.32, 0.2)
    run(
      handle,
      'steel',
      [
        [381, handleTop - 8, 97],
        [383, handleTop - 6, 121],
        [399, handleTop - 8, 158],
      ],
      2.4,
    )
    run(
      handle,
      'black',
      [
        [387, handleTop + 3, 90],
        [379, handleTop + 46, 109],
        [390, handleTop + 72, 130],
      ],
      2.7,
    )
    oval(handle, 'black', [393, handleTop + 81, d * 136], [11, 26, 37], [0, 0.29 * d, -0.52])
    oval(handle, 'steel', [399, handleTop + 83, d * 135], [8, 23, 35], [0, 0.29 * d, -0.52])
  }
}
