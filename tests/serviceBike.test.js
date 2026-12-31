import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import test from 'node:test'
import { collection } from '../src/data/anatomyCollection.js'
import { services, isServiceAvailableForVehicle } from '../src/data/services.js'
import { VEHICLE_MODELS } from '../src/data/vehicleCatalog.js'
import {
  BIKE_PROFILE_META,
  BIKE_VIEWBOX,
  MODEL_GEOMETRY,
  PART_ZONES,
  SERVICE_PART_MAP,
  STAGE_CALLOUT_POSITIONS,
  getPartZoneMeta,
  projectPhotoPoint,
  resolveBikeAsset,
  resolveBikeProfile,
  resolveHighlightedParts,
} from '../src/modules/estimator/serviceBikeDiagram.js'

const ALL_ZONE_IDS = Object.keys(PART_ZONES)

test('all 12 named vehicle catalog models resolve to 12 distinct real 2D studio photo assets on disk', async () => {
  const namedModels = [...VEHICLE_MODELS.matic, ...VEHICLE_MODELS.manual].filter((m) => !m.isOther)
  assert.equal(namedModels.length, 12)

  const seenAssetIds = new Set()
  for (const model of namedModels) {
    const asset = resolveBikeAsset(model, model.type === 'matic' ? 'matic' : 'manual')
    assert.ok(!seenAssetIds.has(asset.id), `Duplicate studio photo id ${asset.id} for ${model.id}`)
    seenAssetIds.add(asset.id)
    assert.ok(MODEL_GEOMETRY[asset.id], `Missing calibrated geometry for model ${asset.id}`)

    // Confirm both 480w and 1040w WebP studio assets exist on disk
    await access(new URL(`../public${asset.src480}`, import.meta.url))
    await access(new URL(`../public${asset.src1040}`, import.meta.url))
  }

  assert.equal(seenAssetIds.size, 12)

  // Custom "lainnya" models still resolve cleanly to valid studio reference assets
  const customMatic = resolveBikeAsset(
    VEHICLE_MODELS.matic.find((m) => m.isOther),
    'matic'
  )
  const customManual = resolveBikeAsset(
    VEHICLE_MODELS.manual.find((m) => m.isOther),
    'manual'
  )
  assert.equal(customMatic.collectionModel.type, 'matic')
  assert.ok(customManual.collectionModel.type === 'sport' || customManual.collectionModel.type === 'bebek')
})

test('resolveBikeProfile maps every vehicle catalog entry to the right bike profile', () => {
  for (const model of VEHICLE_MODELS.matic) {
    assert.equal(resolveBikeProfile(model, 'matic'), 'matic', model.id)
  }

  for (const model of VEHICLE_MODELS.manual) {
    const profile = resolveBikeProfile(model, 'manual')
    if (model.id === 'supra-x') {
      assert.equal(profile, 'bebek')
    } else if (model.id === 'klx150') {
      assert.equal(profile, 'trail')
    } else {
      assert.equal(profile, 'sport', model.id)
    }
  }

  assert.equal(resolveBikeProfile(null, 'matic'), 'matic')
  assert.equal(resolveBikeProfile(null, 'manual'), 'sport')
})

test('every service maps to valid anatomical zones with in-bounds projected pins and callout slots across all 12 models', () => {
  assert.ok(services.length > 0)
  for (const svc of services) {
    const zones = SERVICE_PART_MAP[svc.id]
    assert.ok(Array.isArray(zones) && zones.length > 0, `Service ${svc.id} must map to at least one zone`)
    for (const zoneId of zones) {
      assert.ok(PART_ZONES[zoneId], `Zone ${zoneId} (from ${svc.id}) must exist in PART_ZONES`)
    }
  }

  const namedModels = [...VEHICLE_MODELS.matic, ...VEHICLE_MODELS.manual].filter((m) => !m.isOther)
  assert.equal(namedModels.length, collection.length)

  for (const model of namedModels) {
    const asset = resolveBikeAsset(model, model.type === 'matic' ? 'matic' : 'manual')
    const geom = MODEL_GEOMETRY[asset.id]
    assert.ok(geom, `Geometry missing for collection ${asset.id} (${model.id})`)

    for (const zoneId of ALL_ZONE_IDS) {
      assert.ok(geom[zoneId], `Geometry zone ${zoneId} missing for ${asset.id}`)
      const pin = geom[zoneId].pin
      assert.ok(pin && Number.isFinite(pin.x) && Number.isFinite(pin.y), `Invalid pin for ${asset.id}/${zoneId}`)
      const stagePt = projectPhotoPoint(pin.x, pin.y, asset)
      assert.ok(
        stagePt.x > 40 && stagePt.x < BIKE_VIEWBOX.width - 40,
        `${asset.id}/${zoneId} projected x=${stagePt.x} out of stage bounds`
      )
      assert.ok(
        stagePt.y > 40 && stagePt.y < BIKE_VIEWBOX.height - 40,
        `${asset.id}/${zoneId} projected y=${stagePt.y} out of stage bounds`
      )
    }
  }

  for (const groupKey of ['matic', 'manual']) {
    for (const zoneId of ALL_ZONE_IDS) {
      const slot = STAGE_CALLOUT_POSITIONS[groupKey][zoneId]
      assert.ok(slot, `Callout slot missing for ${groupKey}/${zoneId}`)
      assert.ok(slot.lx > 0 && slot.lx < BIKE_VIEWBOX.width)
      assert.ok(slot.ly > 0 && slot.ly < BIKE_VIEWBOX.height)
    }
  }
})

test('part zone labels adapt cleanly to matic CVT vs manual chain & trail carburetor', () => {
  assert.ok(BIKE_PROFILE_META.matic && BIKE_PROFILE_META.bebek && BIKE_PROFILE_META.sport && BIKE_PROFILE_META.trail)
  assert.equal(getPartZoneMeta('drivetrain', 'matic').label, 'Transmisi CVT')
  assert.equal(getPartZoneMeta('drivetrain', 'bebek').label, 'Rantai & Gir')
  assert.equal(getPartZoneMeta('drivetrain', 'sport').label, 'Rantai & Gir Terbuka')
  assert.equal(getPartZoneMeta('drivetrain', 'trail').label, 'Rantai & Gir Besar')

  assert.equal(getPartZoneMeta('intake', 'matic').label, 'Injeksi & Throttle Body')
  assert.equal(getPartZoneMeta('intake', 'trail').label, 'Karburator & Filter Udara')
  assert.equal(getPartZoneMeta('non-existent', 'matic'), null)
})

test('resolveHighlightedParts handles empty, multi-select, hover preview, and emphasized states with distinct assets', () => {
  const beat = VEHICLE_MODELS.matic.find((m) => m.id === 'beat')
  const nmax = VEHICLE_MODELS.matic.find((m) => m.id === 'nmax')
  const cb150r = VEHICLE_MODELS.manual.find((m) => m.id === 'cb150r')

  const idle = resolveHighlightedParts({ selectedServiceIds: [], previewServiceIds: [], model: beat, group: 'matic' })
  assert.equal(idle.activeParts.length, 0)
  assert.equal(idle.callouts.length, 0)
  assert.equal(idle.asset.id, '01')

  const nmaxHover = resolveHighlightedParts({
    selectedServiceIds: [],
    previewServiceIds: ['paket-cvt-anti-gredek'],
    model: nmax,
    group: 'matic',
  })
  assert.equal(nmaxHover.asset.id, '05')
  assert.equal(nmaxHover.selectedZones.size, 0)
  assert.ok(nmaxHover.previewZones.has('drivetrain'))
  assert.equal(nmaxHover.activeParts[0].state, 'preview')
  assert.equal(nmaxHover.callouts[0].id, 'drivetrain')

  const multi = resolveHighlightedParts({
    selectedServiceIds: [
      'paket-tune-up',
      'tambal-ban-isi-angin',
      'rebuild-shock-depan',
      'atasi-overheat-waterpump',
    ],
    previewServiceIds: ['tambal-ban-isi-angin'],
    model: cb150r,
    group: 'manual',
  })

  assert.equal(multi.asset.id, '09')
  for (const expected of ['engine', 'drivetrain', 'brakes', 'electrical', 'tires', 'front-suspension', 'cooling']) {
    assert.ok(multi.selectedZones.has(expected), `Expected zone ${expected} to be selected`)
  }
  assert.equal(multi.activeParts.length, 7)
  assert.ok(multi.callouts.length <= 4, 'On-diagram callouts should stay capped at 4')
  assert.equal(multi.callouts[0].id, 'tires')
  assert.equal(multi.callouts[0].state, 'emphasized')
})

test('every vehicle catalog model has available services that highlight valid calibrated zones', () => {
  const allModels = [...VEHICLE_MODELS.matic, ...VEHICLE_MODELS.manual]
  for (const model of allModels) {
    const group = model.type === 'matic' ? 'matic' : 'manual'
    const avail = services.filter((svc) => isServiceAvailableForVehicle(svc, model.type, model.id))
    assert.ok(avail.length >= 9, `Model ${model.id} should have available services`)
    const res = resolveHighlightedParts({
      selectedServiceIds: avail.map((s) => s.id),
      model,
      group,
    })
    assert.ok(res.selectedZones.size >= 8, `Model ${model.id} should highlight multiple distinct zones`)
  }
})

test('2D ServiceBike uses real WebP studio photos + pure SVG outlines with zero Three.js/GLB/header/legend chrome', async () => {
  const files = [
    '../src/modules/estimator/ServiceBike.jsx',
    '../src/modules/estimator/serviceBikeDiagram.js',
    '../src/modules/estimator/serviceBikeScene.js',
  ]
  for (const rel of files) {
    const src = await readFile(new URL(rel, import.meta.url), 'utf8')
    assert.ok(!src.includes("from 'three'") && !src.includes('from "three"'), `${rel} must not import three`)
    assert.ok(!src.includes('GLTFLoader'), `${rel} must not reference GLTFLoader`)
    assert.ok(!src.includes('.glb'), `${rel} must not fetch .glb files`)
    assert.ok(!src.includes('\uFFFD'), `${rel} must not contain replacement characters`)
  }

  const bikeSrc = await readFile(new URL('../src/modules/estimator/ServiceBike.jsx', import.meta.url), 'utf8')
  assert.ok(bikeSrc.includes('<img') && bikeSrc.includes('srcSet'), 'ServiceBike.jsx must render responsive studio WebP motorcycle photos')
  assert.ok(bikeSrc.includes('<svg') && bikeSrc.includes('BikePartOutlines'), 'ServiceBike.jsx must overlay calibrated 2D SVG outlines')
  assert.ok(!bikeSrc.includes('sb-stage-header'), 'ServiceBike.jsx must not render top header text bar')
  assert.ok(!bikeSrc.includes('sb-legend'), 'ServiceBike.jsx must not render bottom legend text bar')
  assert.ok(bikeSrc.includes('CalloutBadge') && bikeSrc.includes('sb-callouts-layer'), 'ServiceBike.jsx must render in-SVG explanation callout labels')
  assert.ok(bikeSrc.includes('role="img"') && bikeSrc.includes('aria-label={ariaLabel}'), 'ServiceBike.jsx must keep accessible SVG role and aria-label')
})
