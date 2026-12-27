import * as T from 'three'
import { partsForModel } from '../../data/anatomyCollection.js'
import { around, circle, pi, assembly } from '../../../tools/anatomy/parts.mjs'

function transmission(w, part, mount, model) {
  const { tube, cyl, ring, bolt, curve, box, annulus, panel, plate } = w
  const base = part('housing', 3),
    lid = part('lid', 3),
    duct = part('duct', 3)
  const perimeter = [
    [598, 99],
    [605, 119],
    [624, 130],
    [672, 127],
    [736, 128],
    [759, 119],
    [773, 101],
    [774, 82],
    [756, 65],
    [731, 58],
    [660, 61],
    [623, 64],
    [605, 73],
  ]
  for (const [g, z] of [
    [base, 44],
    [lid, 88],
  ]) {
    plate(g, 'dark', perimeter, z, 8, 3)
    curve(
      g,
      'steel',
      perimeter.map(([x, y]) => [x, y, z + 4]),
      1.4,
      48,
      true,
    )
    for (let i = 0; i < perimeter.length; i += 2) {
      const [x, y] = perimeter[i]
      cyl(g, 'alloy', [x, y, z + 4], 4.3, 6)
      bolt(g, [x, y, z + 7], 2.6)
    }
  }
  panel(
    lid,
    model.id === '02' ? 'alloy' : 'cvtBlack',
    [
      [599, 96, 0.2, 1, 93],
      [607, 95, 19, 6, 93],
      [626, 96, 31, 14, 93],
      [651, 97, 29, 16, 93],
      [694, 94, 24, 13, 93],
      [732, 95, 33, 16, 93],
      [758, 95, 23, 11, 93],
      [773, 95, 0.3, 1, 93],
    ],
    0.85,
  )
  plate(
    lid,
    'black',
    [
      [605, 106],
      [620, 120],
      [648, 115],
      [678, 99],
      [678, 91],
      [652, 72],
      [618, 74],
      [605, 82],
    ],
    108,
    5,
    2,
  )
  cyl(lid, 'recess', [638, 96, 112], 13, 4)
  cyl(lid, 'dark', [644, 96, 116], 9, 4)
  for (const x of [694, 760]) cyl(lid, 'recess', [x, 94, 108], 3, 4)
  if (model.id === '02') {
    cyl(lid, 'dark', [713, 79, 113], 5, 6)
    tube(lid, 'dark', [713, 79, 116], [700, 53, 118], 3.6)
    tube(lid, 'black', [700, 53, 118], [679, 58, 117], 4.3)
    for (let i = 0; i < 7; i++) ring(lid, 'rubber', [681 + i * 2.6, 57.5 - i * 0.6, 117], 4.3, 0.68, 'x')
  }
  for (let i = 0; i < 5; i++)
    tube(lid, model.id === '02' ? 'alloy' : 'dark', [711, 89 + i * 2, 109], [742, 87 + i * 2, 109], 0.58)
  panel(
    duct,
    'black',
    [
      [616, 140, 1, 1, 58],
      [641, 148, 22, 20, 58],
      [683, 155, 29, 24, 58],
      [730, 152, 28, 23, 58],
      [753, 141, 4, 3, 58],
    ],
    0.54,
  )
  curve(
    duct,
    'dark',
    [
      [633, 145, 78],
      [660, 166, 82],
      [698, 171, 82],
      [731, 170, 79],
      [747, 145, 69],
    ],
    2,
  )
  box(duct, 'steel', [720, 150, 82], [23, 4, 1])
  for (const x of [644, 679, 714, 740]) bolt(duct, [x, 133, 77], 2.5)
  for (const [id, x, r] of [
    ['primary', 636, 27],
    ['secondary', 735, 30],
  ]) {
    const g = part(id, 3)
    for (const d of [-1, 1]) {
      cyl(g, 'alloy', [x, 96, 62 + d * 7.5], d < 0 ? r : 13, 7, 'z', 56, d < 0 ? 13 / r : r / 13)
      ring(g, 'chrome', [x, 96, 62 + d * 11], r - 1, 0.7)
    }
    cyl(g, 'chrome', [x, 96, 64], 6, 36)
    if (id === 'primary') {
      around(15, (a) => box(g, 'alloy', circle(x, 96, 17, a, 74), [17, 1.1, 3], a + 0.28, 0.09))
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
  const bell = assembly(clutch, '')
  annulus(bell, 'dark', [0, 0, 17], 59, 56, 23)
  annulus(bell, 'steel', [0, 0, 30], 58, 18, 4, 10)
  ring(bell, 'chrome', [0, 0, 32], 51, 1.6)
  cyl(bell, 'dark', [0, 0, 35], 13, 9, 'z', 6)
  // A continuous trapezoid follows two semicircles and their tangent runs.
  const belt = part('belt', 3)
  const pos = [],
    uv = [],
    indices = []
  const outline = []
  for (const side of [1, -1]) {
    for (let i = 0; i <= 40; i++) {
      const a = (pi * i) / 40 - (side * pi) / 2
      outline.push([side === 1 ? 735 : 636, Math.cos(a), Math.sin(a)])
    }
  }
  outline.push(outline[0])
  // Duplicate each corner so the angled belt walls retain crisp normals.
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
    if (i) distance += x === outline[i - 1][0] ? (28 * pi) / 40 : 99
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
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(indices)
  body.computeVertexNormals()
  w.put(belt, 'rubber', body)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 20; i++) box(belt, 'dark', [638 + 5 * i, 96 + d * 25, 62], [2.8, 2.5, 7])
    around(34, (a) => {
      if (d * Math.cos(a) > 0) box(belt, 'dark', circle(d === 1 ? 735 : 636, 96, 25, a, 62), [2.5, 2.8, 7], a)
    })
  }
}

export function powerUnit(w, part, kit, model) {
  const { box, bolt, tube, cyl, curve } = w
  const allowed = new Set(partsForModel(model).map((p) => p.id))
  function mount(id, zone, at, scale, rot = 0) {
    if (!allowed.has(id)) return
    const child = kit.getObjectByName(id)
    if (!child) return
    const g = part(id, zone)
    const holder = assembly(g, '', at)
    child.position.set(0, 0, 0)
    child.rotation.set(0, 0, 0)
    holder.add(child)
    holder.scale.setScalar(scale)
    holder.rotation.z = rot
    return child
  }
  const automatic = model.type === 'matic'
  if (automatic) transmission(w, part, mount, model)
  else {
    // The two straight chain runs must be tangent to both pitch circles.
    const trail = model.id === '12',
      rearY = trail ? 114 : 111,
      rearScale = trail ? 0.52 : 0.43
    const rearRadius = 94 * rearScale,
      frontRadius = 18,
      depth = 63
    // Machined sprockets with an open carrier and teeth at the chain pitch.
    for (const [name, x, y, r] of [
      ['frontGear', 558, 119, frontRadius],
      ['rearGear', 757, rearY, rearRadius],
    ]) {
      const gear = part(name, 3)
      const rear = name === 'rearGear'
      const hub = rear ? 15 : 8
      const count = Math.round((Math.PI * 2 * r) / 6)
      w.annulus(gear, 'steel', [x, y, depth], r - 1, r - (rear ? 9 : 6), 4)
      w.annulus(gear, 'dark', [x, y, depth], hub, hub * 0.4, 8)
      w.ring(gear, 'chrome', [x, y, depth + 2], r - 3, 0.45)
      around(count, (a) => box(gear, 'steel', circle(x, y, r - 1, a, depth), [4, 2.75, 4], a))
      around(6, (a) => {
        tube(
          gear,
          'dark',
          circle(x, y, hub - 2, a, depth),
          circle(x, y, r - 6, a + 0.22, depth),
          rear ? 4 : 2.4,
        )
        bolt(gear, circle(x, y, hub - 2, a, depth + 4), rear ? 2.7 : 1.6)
      })
      cyl(gear, 'alloy', [x, y, depth + 6], hub * 0.58, 6, 'z', 6)
      cyl(gear, 'recess', [x, y, depth + 9], hub * 0.3, 1, 'z', 12)
    }
    const chain = part('chain', 3)
    const angle = Math.atan2(rearY - 119, 199),
      delta = Math.acos((frontRadius - rearRadius) / Math.hypot(199, rearY - 119))
    const path = []
    for (const [x, y, r, begin, end] of [
      [757, rearY, rearRadius, -delta, delta],
      [558, 119, frontRadius, delta, 2 * pi - delta],
    ]) {
      for (let i = 0; i <= 42; i++)
        path.push(new T.Vector3(...circle(x, y, r, angle + begin + ((end - begin) * i) / 42, depth)))
    }
    const loop = new T.CurvePath()
    path.forEach((p, i) => loop.add(new T.LineCurve3(p, path[(i + 1) % path.length])))
    const links = Math.round(loop.getLength() / 6)
    for (let i = 0; i < links; i++) {
      const p = loop.getPoint(i / links),
        q = loop.getPoint((i + 1) / links)
      const middle = p.clone().lerp(q, 0.5)
      box(chain, 'dark', middle.toArray(), [p.distanceTo(q) + 1, 4.2, 6], Math.atan2(q.y - p.y, q.x - p.x), 0)
      cyl(chain, 'steel', [p.x, p.y, depth + 3], 1.45, 1, 'z', 8)
    }
    mount('gearbox', 3, [553, 136, 0], 0.45)
    mount(model.type === 'sport' ? 'manual' : 'auto', 3, [548, 131, -39], 0.56)
  }
  const a = automatic ? 1.22 : model.type === 'bebek' ? 1.24 : 0.28,
    dx = automatic ? 627 : 498,
    dy = automatic ? 101 : 130
  const along = (distance, z = 0) => [dx - distance * Math.sin(a), dy + distance * Math.cos(a), z]
  mount('crank', 2, along(0), 0.58)
  mount('rod', 2, along(37), 0.54, a)
  mount('piston', 2, along(66), 0.54, a)
  const barrel = mount('barrel', 2, along(67), 0.57, a)
  barrel.rotation.x = -pi / 2
  mount('head', 2, along(93), 0.41, a)
  mount('plug', 2, along(103, 32), 0.62, a - 0.55)
  mount('throttle', 2, along(105, -35), 0.38, a)
  mount('injector', 2, along(115, -22), 0.5, a)
  mount('carb', 2, along(98, -31), 0.55, a)
  mount('stator', 2, along(0, -40), 0.42)
  const crankcase = part('case', 2)
  cyl(crankcase, 'dark', along(0), 38, 75)
  for (const z of [-38, 38]) {
    cyl(crankcase, 'black', along(0, z), 32, 6)
    cyl(crankcase, 'steel', along(0, z * 1.1), 13, 3)
    around(10, (t) => box(crankcase, 'dark', circle(dx, dy, 22, t, z * 1.1), [14, 2, 4], t + 0.2))
  }
  for (let i = 0; i < 3; i++) box(crankcase, 'steel', along(12 + i * 6), [2, 56, 78], a)
  if (!automatic) {
    const finish = model.id === '12' ? 'alloy' : 'dark'
    const cover = part('case', 2)
    for (const d of [-1, 1]) {
      const skin = w.assembly(cover, '', [498, 130, d * 39])
      skin.rotation.y = d === 1 ? 0 : pi
      cyl(skin, finish, [0, 0, 0], 43, 19)
      cyl(skin, model.id === '09' ? 'bronze' : finish, [0, 0, 12], 37, 11, 'z', 48, 0.88)
      w.ring(skin, 'black', [0, 0, 17], 28, 0.92)
      cyl(skin, finish, [0, 0, 18], 25, 3)
      w.ring(skin, 'steel', [0, 0, 20], 21, 0.86)
      cyl(skin, 'black', [0, 0, 20], 14, 1)
      cyl(skin, 'steel', [0, 0, 20], 8, 3, 'z', 6)
      around(9, (t) => {
        const a = circle(0, 0, 39, t, 10)
        cyl(skin, finish, a, 4, 6)
        bolt(skin, [a[0], a[1], 14], 2.3)
      })
      w.plate(
        cover,
        finish,
        [
          [473, 117],
          [472, 151],
          [518, 174],
          [558, 160],
          [570, 132],
          [574, 105],
          [538, 85],
          [489, 88],
        ],
        d * 30,
        17,
        3,
      )
      const frame = part('chassis', 1)
      tube(frame, 'black', [548, 117, 48 * d], [566, 120, 80 * d], 6)
      tube(frame, 'black', [581, 149, 45 * d], [581, 149, 78 * d], 5)
      curve(
        frame,
        'rubber',
        [
          [537, 163, 47 * d],
          [547, 212, 41 * d],
          [515, 237, 39 * d],
          [463, 228, 45 * d],
        ],
        3,
      )
      if (model.id !== '07') {
        for (let i = 0; i < 5; i++)
          box(cover, finish, [478 - i * 1.5, 184 + i * 5, 37 * d], [53, 2, 8], 0.28, 0.16)
        curve(
          frame,
          'dark',
          [
            [551, 231, 42 * d],
            [517, 217, 51 * d],
            [525, 180, 41 * d],
            [539, 170, 46 * d],
          ],
          3.5,
        )
      }
    }
  }
  const battery = part('battery', 1)
  const bx = automatic ? 452 : 594,
    by = automatic ? 95 : 222
  box(battery, 'black', [bx, by, 0], [61, 37, 62], 0, 0.07)
  box(battery, 'dark', [bx, by + 19, 0], [63, 6, 64], 0, 0.07)
  box(battery, 'stripe', [bx, by, 32], [43, 19, 0.5])
  for (let i = 0; i < 4; i++) box(battery, 'black', [bx, by + 4 - i * 2, 33], [33, 0.75, 0.3])
  for (const sign of [-1, 1]) {
    const x = bx + sign * 22
    box(battery, sign > 0 ? 'red' : 'steel', [x, by + 23, 21], [13, 6, 13], 0, 0.2)
    bolt(battery, [x, by + 23, 28], 2)
    curve(
      battery,
      sign > 0 ? 'red' : 'black',
      [
        [x, by + 24, 25],
        [x + sign * 8, by + 28, 30],
        [x + sign * 24, by + 19, 31],
        [x + sign * 32, by + 12, 12],
      ],
      1.7,
    )
  }
  mount('ecu', 1, [556, automatic ? 199 : 233, 35], 0.47)
  mount('coil', 1, [571, automatic ? 173 : 209, 18], 0.47)
  const tank = part('tank', 1)
  const underSeat = automatic || ['07', '08', '11'].includes(model.id)
  box(tank, 'dark', [underSeat ? 669 : 466, underSeat ? 242 : 338, 0], [117, 40, 96], 0.13, 0.36)
  cyl(tank, 'chrome', [underSeat ? 691 : 472, underSeat ? 264 : 361, 0], 18, 8, 'y')
  if (automatic) {
    mount('radiator', 2, [620, 113, -67], 0.52)?.rotateY(pi)
  } else if (model.id !== '12' && model.id !== '07') {
    mount('radiator', 2, [396, 222, 0], 0.59, -0.3)?.rotateY(-pi / 2)
    const rad = part('radiator', 2)
    for (const d of [-1, 1]) {
      curve(
        rad,
        'rubber',
        [
          [409, 207, d * 46],
          [415, 189, d * 54],
          [432, 185, d * 48],
          [461, 204, d * 31],
        ],
        4,
      )
      box(rad, 'black', [396, 222, d * 51], [27, 72, 6], -0.3, 0.13)
      for (const y of [-24, 24]) bolt(rad, [396 + y * 0.29, 222 + y, d * 55], 3)
    }
  }
  const rest = part('pegs', 1)
  for (const d of [-1, 1]) {
    if (!automatic) {
      w.plate(
        rest,
        'alloy',
        [
          [546, 86],
          [558, 124],
          [583, 152],
          [599, 154],
          [583, 134],
          [562, 103],
        ],
        76 * d,
        6,
        2,
      )
      tube(rest, 'rubber', [554, 101, 74 * d], [554, 101, 117 * d], 5.6)
      tube(rest, 'dark', [554, 101, 80 * d], [503, 106, 86 * d], 3)
      tube(rest, 'black', [503, 106, 86 * d], [503, 106, 109 * d], 4)
      tube(rest, 'alloy', [581, 149, 70 * d], [648, 178, 85 * d], 4)
      tube(rest, 'alloy', [618, 205, 70 * d], [648, 178, 85 * d], 4)
      tube(rest, 'rubber', [648, 179, 86 * d], [648, 179, 118 * d], 5)
      continue
    }
    tube(rest, 'black', [597, 108, 57 * d], [610, 130, 97 * d], 7)
    tube(rest, 'alloy', [609, 130, 99 * d], [631, 167, 99 * d], 6)
    tube(rest, 'rubber', [607, 135, 104 * d], [626, 165, 104 * d], 4)
  }
}
