import { variantBody } from './bodyVariants.js'
import * as T from 'three'
import { coachwork } from './surfaces.js'
import { scoopyBody } from './scoopy.js'
import { buildBeat, BEAT_MATERIALS } from './models/beat.js'
import { buildVario125, VARIO125_MATERIALS } from './models/vario125.js'
import { runningGear } from './runningGear.js'
import { powerUnit } from './powerUnit.js'
import { makeKit } from '../../../tools/anatomy/collection.mjs'
import { assembly } from '../../../tools/anatomy/parts.mjs'

const colors = [
  0x3b332f, 0xbec0c6, 0x0078b4, 0xc4d626, 0x35454a, 0xe9340a, 0x343334, 0x2023b0, 0xe81e1e, 0x363536,
  0x145fca, 0x949b98,
]

export function makeBike(model, lite) {
  const root = new T.Group()
  const kit = makeKit(model, lite)
  const overrides =
    model.id === '01' ? BEAT_MATERIALS : model.id === '03' ? VARIO125_MATERIALS : null
  const w = coachwork(lite, colors[+model.id - 1], overrides)
  const groups = new Map()
  function part(id, zone) {
    if (groups.has(id)) return groups.get(id)
    const g = assembly(root, id)
    g.userData.zone = zone
    groups.set(id, g)
    return g
  }
  if (model.id === '01') {
    buildBeat(w, part, kit, model)
  } else if (model.id === '03') {
    buildVario125(w, part, kit, model)
  } else {
    runningGear(w, part, model)
    if (model.id === '02') scoopyBody(w, part)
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
