export function workArea(width, height, notesHeight, narrow) {
  if (narrow) {
    const top = Math.max(70, height * 0.088 + 44)
    const bottom = height * 0.9 - notesHeight - 12
    return { left: width * 0.035, top, width: width * 0.93, height: Math.max(100, bottom - top) }
  }
  const w = Math.min(width * 0.54, height * 1.04)
  return { left: width * 0.69 - w / 2, top: height * 0.13, width: w, height: height * 0.74 }
}

// Local translations in bike coordinates (rearward, up, left).
// Leave the mechanical assembly at the mount. Move the surrounding covers
// farther, together with neighbouring panels that form the same shell.
const moves = [
  {
    apron: [65, 38, 0],
    headlight: [30, 53, 0],
    mudguard: [-66, 80, -15],
    fork: [31, 19, 25],
    disc: [-39, -10, 58],
    caliper: [44, 8, 59],
    pads: [30, 2, 40],
    bearing: [42, 7, 43],
  },
  {
    apron: [-122, 45, 0],
    deck: [-72, -88, 0],
    saddle: [40, 145, 0],
    fairing: [145, 95, 0],
    tail: [145, 95, 0],
    tank: [104, 124, 0],
    battery: [-14, 15, 65],
    ecu: [-26, 50, 65],
    coil: [33, 9, 60],
    pegs: [70, -40, 0],
  },
  {
    apron: [-76, 36, 0],
    deck: [-135, -49, 0],
    pegs: [74, -77, 27],
    fairing: [84, 146, 0],
    saddle: [84, 146, 0],
    tail: [84, 146, 0],
    tank: [84, 146, 0],
    head: [-57, 12, 38],
    piston: [0, 0, 44],
    rod: [0, 0, 44],
    crank: [14, -6, 44],
    barrel: [-14, 87, 44],
    plug: [-60, 22, 42],
    throttle: [-31, 75, 55],
    injector: [39, 66, 54],
    radiator: [17, 88, 87],
    case: [66, -83, -34],
    pipe: [25, -73, 0],
    lid: [115, -56, 30],
    housing: [115, -56, 0],
    duct: [115, 18, 0],
    primary: [115, -56, 0],
    secondary: [115, -56, 0],
    belt: [115, -56, 0],
    roller: [115, -56, 0],
    clutch: [115, -56, 0],
  },
  {
    fairing: [35, 108, 0],
    saddle: [35, 108, 0],
    tail: [35, 108, 0],
    lid: [0, -126, 76],
    duct: [7, 123, 14],
    pegs: [-66, 68, 15],
    clutch: [59, 9, 36],
    roller: [-10, -58, 62],
    primary: [0, 0, 39],
    secondary: [0, 0, 30],
    belt: [0, 71, 46],
    rearGear: [0, 0, 24],
    frontGear: [0, 0, 24],
    chain: [0, -97, 47],
    gearbox: [-72, 76, 26],
    manual: [15, 67, 100],
    auto: [15, 67, 100],
  },
]
const manualFrame = {
  deck: [-92, 68, -10],
  tank: [-39, 77, 0],
  battery: [20, 49, 75],
  ecu: [-57, -5, 69],
  coil: [12, -33, 70],
}
const manualEngine = {
  deck: [-109, 115, -24],
  tank: [-65, 125, 0],
  apron: [-110, 48, 0],
  head: [-18, 46, 52],
  barrel: [70, 28, 52],
  plug: [-24, 57, 48],
  injector: [56, 60, 69],
  carb: [-98, 16, 62],
  radiator: [-74, -29, 35],
  case: [87, -64, -42],
  crank: [10, -20, 44],
}

export function offset(index, key, model) {
  if (index == null) return [0, 0, 0]
  if (model?.type !== 'matic') {
    if (index === 1 && manualFrame[key]) return manualFrame[key]
    if (index === 2) {
      if (model.id === '07' && key === 'head') return [-48, -6, 36]
      if (manualEngine[key]) return manualEngine[key]
    }
  } else if (index === 2) {
    const parts = model.zones[2].parts
    if (key === 'radiator' && parts.includes('barrel')) return [70, 49, 51]
    if (key === 'barrel' && !parts.includes(key)) return [-96, -76, -30]
    if ((key === 'throttle' || key === 'injector') && !parts.includes(key)) return [-109, 104, 0]
  }
  return moves[index]?.[key] ?? [0, 0, 0]
}
