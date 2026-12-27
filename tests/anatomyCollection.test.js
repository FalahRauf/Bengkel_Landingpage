import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { collection, partsForModel } from '../src/data/anatomyCollection.js'
import { makeKit } from '../tools/anatomy/collection.mjs'

test('Six automatic and six geared motorcycles have full and compact artwork', () => {
  assert.equal(collection.length, 12)
  assert.equal(new Set(collection.map((b) => b.name)).size, 12)
  assert.equal(collection.filter((b) => b.type === 'matic').length, 6)
  for (const bike of collection) {
    for (const width of [480, 1040, 1920]) {
      const asset = readFileSync(
        new URL('../public/anatomy/collection/' + bike.id + '-' + width + '.webp', import.meta.url),
      )
      assert.equal(asset.toString('ascii', 8, 12), 'WEBP')
    }
  }
})

for (const bike of collection)
  test(bike.name + ' has four distinct, explorable assemblies', () => {
    const kit = makeKit(bike, true)
    const parts = partsForModel(bike)
    assert.ok(parts.length >= 30)
    assert.equal(new Set(parts.map((p) => p.id)).size, parts.length)
    for (const p of parts) assert.ok(kit.getObjectByName(p.id)?.children.length, p.id)
    assert.ok(parts.some((p) => p.id === 'head'))
    assert.equal(
      parts.some((p) => p.id === 'radiator'),
      !['01', '02', '06', '07', '12'].includes(bike.id),
    )
    assert.equal(
      parts.some((p) => p.id === 'injector'),
      bike.id !== '12',
    )
    assert.equal(bike.zones.length, 4)
    assert.equal(new Set(bike.zones.map((z) => z.name)).size, 4)
    for (const zone of bike.zones) {
      assert.ok(zone.x > 0 && zone.x < 100 && zone.y > 0 && zone.y < 100)
      assert.equal(new Set(zone.parts).size, 4)
      assert.ok(zone.role.length > 30 && zone.symptom.length > 30)
      for (const key of zone.parts) {
        const part = parts.find((p) => p.id === key)
        assert.ok(part?.overview, key)
        assert.ok(kit.getObjectByName(key)?.children.length, key)
      }
    }
    if (bike.id === '12')
      assert.ok(!bike.zones.some((z) => z.parts.includes('radiator') || z.parts.includes('injector')))
  })

import { Box3, Vector3 } from 'three'
import { makeBike } from '../src/modules/anatomy/bike.js'
import { pose, offset } from '../src/modules/anatomy/studio.js'

for (const model of collection)
  test(model.name + ' has four physical 3D zones with textured, inspectable parts', () => {
    const bike = makeBike(model, !['01', '02', '03', '06', '09'].includes(model.id))
    assert.ok(
      bike.groups.get('headlight').children.some((c) => c.material.transparent && c.material.name === 'lens'),
    )
    // Raised seams, painted mouldings and headlamp lenses belong to every bike.
    const surfaces = ['saddle', 'fairing', 'apron', 'headlight']
    for (const id of surfaces) {
      const meshes = bike.groups.get(id).children
      assert.ok(
        meshes.some((o) => o.geometry.index?.count > 400),
        id,
      )
      assert.ok(
        meshes.every((o) => o.geometry.index.count % 3 === 0),
        id,
      )
    }
    const textures = new Set()
    const materials = new Set()
    bike.root.traverse((o) => {
      if (!o.isMesh) return
      assert.ok(o.material.name, o.parent.name + ' has a missing material')
      assert.ok(
        o.geometry.index?.array.every((i) => i < o.geometry.attributes.position.count),
        o.parent.name,
      )
      materials.add(o.material.name)
      const { position, normal, uv } = o.geometry.attributes
      assert.equal(position.count, normal.count)
      assert.equal(position.count, uv.count)
      for (const attr of [position, normal, uv]) assert.ok(attr.array.every(Number.isFinite), o.parent.name)
      if (o.material.normalMap && o.material.roughnessMap) textures.add(o.material.name)
    })
    for (const surface of ['paint', 'seat', 'rubber', 'alloy', 'chrome'])
      assert.ok(textures.has(surface), surface)
    if (model.id === '01') {
      for (const beatMat of ['cvtBlack', 'glossBlack', 'matteTrim', 'redLens', 'amberLens', 'mirror'])
        assert.ok(materials.has(beatMat), 'Honda BeAT missing PBR material: ' + beatMat)
      assert.ok(!bike.groups.has('radiator'), 'Honda BeAT is air-cooled and must not have radiator')
    }
    if (model.id === '03') {
      for (const vMat of ['bronzeWheel', 'cvtBlack', 'glossBlack', 'matteTrim', 'redLens', 'amberLens', 'mirror'])
        assert.ok(materials.has(vMat), 'Honda Vario 125 missing PBR material: ' + vMat)
      assert.equal(bike.groups.get('radiator')?.userData.zone, 2, 'Honda Vario 125 must have radiator in Zone 2')
    }
    if (model.id === '06') {
      for (const mMat of [
        'mioOrange',
        'mioIceBlue',
        'wheelBlack',
        'cvtBlack',
        'matteTrim',
        'redLens',
        'amberLens',
        'mirror',
      ])
        assert.ok(materials.has(mMat), 'Yamaha Mio M3 missing PBR material: ' + mMat)
      assert.ok(!bike.groups.has('radiator'), 'Yamaha Mio M3 is air-cooled and must not have radiator')
    }
    if (model.id === '09') {
      for (const cMat of [
        'shroudGrey',
        'usdGold',
        'bronzeWheel',
        'bronzeEngine',
        'matteTrim',
        'redLens',
        'lens',
        'mirror',
      ])
        assert.ok(materials.has(cMat), 'Honda CB150R missing PBR material: ' + cMat)
      assert.equal(bike.groups.get('radiator')?.userData.zone, 2, 'Honda CB150R must have radiator in Zone 2')
      assert.ok(bike.groups.has('chain'), 'Honda CB150R must have tangential drive chain')
    }
    for (const [zoneIndex, zone] of model.zones.entries()) {
      const [x, y, z, width, height] = pose(model, zoneIndex)
      const focus = new Vector3(x, y, z)
      for (const id of zone.parts) {
        const g = bike.groups.get(id)
        assert.equal(g?.userData.zone, zoneIndex, id)
        const p = g.userData.center.clone().add(new Vector3(...offset(zoneIndex, id, model)))
        assert.ok(p.distanceTo(focus) < Math.hypot(width, height) * 0.6, id)
      }
    }
    for (const p of partsForModel(model)) {
      const obj = bike.isolate(p.id)
      assert.ok(obj?.userData.size > 1, p.id)
      const bounds = new Box3().setFromObject(obj, true)
      assert.ok(bounds.getCenter(new Vector3()).length() < 0.01, p.id)
    }
    const automatic = model.type === 'matic'
    assert.equal(bike.groups.has('belt'), automatic)
    assert.equal(bike.groups.has('chain'), !automatic)
    assert.deepEqual(offset(2, 'rearRim', model), [0, 0, 0])
    assert.ok(offset(2, 'piston', model)[2] > 0)
    if (automatic) {
      const belt = new Box3().setFromObject(bike.groups.get('belt'), true)
      for (const id of ['primary', 'secondary']) {
        const c = bike.groups.get(id).userData.center
        assert.ok(belt.containsPoint(c), id)
      }
    }
  })
