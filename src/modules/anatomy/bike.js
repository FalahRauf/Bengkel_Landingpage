import { scooterBody } from './models/scooters.js'
import { variantBody } from './bodyVariants.js'
import * as T from 'three'
import { coachwork } from './surfaces.js'
import { scoopyBody } from './scoopy.js'
import { buildBeatSteps, BEAT_MATERIALS } from './models/beat.js'
import { runningGear } from './runningGear.js'
import { powerUnit } from './powerUnit.js'
import { makeKitSteps } from '../../../tools/anatomy/collection.mjs'
import { assembly } from '../../../tools/anatomy/parts.mjs'

const colors = [
  0x5d524c, 0xbec0c6, 0x007bb6, 0x8b8c92, 0x193033, 0xcc300b, 0x353333, 0x172ca4, 0xc30913, 0x242427,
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
// Prepare the initial bike in short tasks while the gallery is approaching.
// Model swaps keep the synchronous API so their animation timing stays unchanged.
export async function prepareBike(model, lite, cancelled) {
  const steps = makeBikeSteps(model, lite)
  while (!cancelled()) {
    const deadline = performance.now() + 5
    do {
      const step = steps.next()
      if (step.done) return { model, lite, bike: step.value }
    } while (performance.now() < deadline)
    if (globalThis.scheduler?.yield) await globalThis.scheduler.yield()
    else await new Promise(resolve => setTimeout(resolve, 0))
  }
}

export function makeBike(model, lite) {
  const steps = makeBikeSteps(model, lite)
  let step = steps.next()
  while (!step.done) step = steps.next()
  return step.value
}

export function* makeBikeSteps(model, lite) {
  const root = new T.Group()
  const kit = yield* makeKitSteps(model, lite)
  yield
  const w = coachwork(lite, colors[+model.id - 1], finishes(+model.id))
  yield
  const groups = new Map()
  function part(id, zone) {
    if (groups.has(id)) return groups.get(id)
    const g = assembly(root, id)
    g.userData.zone = id === 'tail' ? 3 : zone
    groups.set(id, g)
    return g
  }
  if (model.id === '01') {
    yield* buildBeatSteps(w, part, kit, model)
    yield
    scooterBody(w, part, 1)
  } else {
    runningGear(w, part, model)
    yield
    if (model.id === '02') scoopyBody(w, part)
    else if (model.type === 'matic') scooterBody(w, part, +model.id)
    else variantBody(w, part, model)
    yield
    powerUnit(w, part, kit, model)
  }
  for (const g of groups.values()) {
    yield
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
