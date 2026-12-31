import { scooterBody } from './models/scooters.js'
import { variantBody } from './bodyVariants.js'
import * as T from 'three'
import { coachwork } from './surfaces.js'
import { scoopyBody } from './scoopy.js'
import { buildBeat, BEAT_MATERIALS } from './models/beat.js'
import { buildVario125, VARIO125_MATERIALS } from './models/vario125.js'
import { buildMioM3, MIOM3_MATERIALS } from './models/mioM3.js'
import { buildSupraX125, SUPRAX125_MATERIALS } from './models/supraX125.js'
import { buildCb150r, CB150R_MATERIALS } from './models/cb150r.js'
import { runningGear } from './runningGear.js'
import { powerUnit } from './powerUnit.js'
import { makeKit } from '../../../tools/anatomy/collection.mjs'
import { assembly } from '../../../tools/anatomy/parts.mjs'

const colors = [
  0x5d524c, 0xbec0c6, 0x0078b4, 0x8b8c92, 0x193033, 0xcc300b, 0x353333, 0x172ca4, 0xc30913, 0x242427,
  0x145fca, 0x949b98,
]

function finishes(id) {
  if (id === 2) return null
  const { paint, ...trim } = BEAT_MATERIALS
  const accent = [
    0, 0xdad7d3, 0, 0x7be7ff, 0xd4ef00, 0xdaa168, 0x7bcaff, 0xed9e33, 0xd22235, 0xc5bfba, 0x84868c, 0xdbdfed,
    0xdeae34,
  ]
  return {
    ...trim,
    paint:
      id === 1
        ? { ...paint, color: 0x544941, metalness: 0.46, roughness: 0.37, coat: 0.48, coatRough: 0.21 }
        : {
            color: colors[id - 1],
            metalness: id === 4 ? 0.66 : 0.49,
            roughness: id === 10 ? 0.39 : 0.285,
            kind: 'flake',
            depth: 0.04,
            coat: id === 10 ? 0.5 : 0.8,
          },
    accent: { color: accent[id], metalness: 0.26, roughness: 0.3, coat: 0.67 },
    bronze: { color: 0x865833, metalness: 0.7, roughness: 0.37, kind: 'turned', depth: 0.1 },
    tint: {
      physical: true,
      color: 0x171d23,
      metalness: 0.1,
      roughness: 0.14,
      clearcoat: 1,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    },
  }
}
export function makeBike(model, lite) {
  const root = new T.Group()
  const kit = makeKit(model, lite)
  const overrides =
    model.id === '03'
      ? VARIO125_MATERIALS
      : model.id === '06'
        ? MIOM3_MATERIALS
        : model.id === '07'
          ? SUPRAX125_MATERIALS
          : model.id === '09'
            ? CB150R_MATERIALS
            : finishes(+model.id)
  const w = coachwork(lite, colors[+model.id - 1], overrides)
  const groups = new Map()
  function part(id, zone) {
    if (groups.has(id)) return groups.get(id)
    const g = assembly(root, id)
    g.userData.zone = id === 'tail' ? 3 : zone
    groups.set(id, g)
    return g
  }
  if (model.id === '01') {
    buildBeat(w, part, kit, model)
    scooterBody(w, part, 1)
  } else if (model.id === '03') {
    buildVario125(w, part, kit, model)
  } else if (model.id === '06') {
    buildMioM3(w, part, kit, model)
  } else if (model.id === '07') {
    buildSupraX125(w, part, kit, model)
  } else if (model.id === '09') {
    buildCb150r(w, part, kit, model)
  } else {
    runningGear(w, part, model)
    if (model.id === '02') scoopyBody(w, part)
    else if (model.type === 'matic') scooterBody(w, part, +model.id)
    else variantBody(w, part, model)
    powerUnit(w, part, kit, model)
  }
  for (const g of groups.values()) {
    w.finish(g)
    g.userData.center = new T.Box3().setFromObject(g, true).getCenter(new T.Vector3())
  }
  // Individual inspection uses the very same finish and dimensions as the installed part.
  function isolate(id) {
    let source = groups.get(id)
    if (!source) {
      const original = kit.getObjectByName(id)
      if (!original) return null
      source = new T.Group()
      source.add(original.clone())
      w.finish(source)
    }
    const copy = source.clone()
    const bounds = new T.Box3().setFromObject(copy, true),
      size = bounds.getSize(new T.Vector3())
    copy.position.sub(bounds.getCenter(new T.Vector3()))
    const pivot = new T.Group()
    pivot.add(copy)
    pivot.userData.size = Math.max(...size.toArray(), 0.1)
    pivot.userData.ownsGeometry = !groups.has(id)
    return pivot
  }
  return { root, groups, isolate, kit }
}
