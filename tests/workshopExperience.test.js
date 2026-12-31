import test from 'node:test'
import assert from 'node:assert/strict'
import { services, isServiceAvailableForVehicle } from '../src/data/services.js'
import { getMaintenanceSlides } from '../src/data/maintenanceSchedule.js'
import {
  GAUGE_END_DEG,
  GAUGE_START_DEG,
  computeGaugeNeedleAngle,
  describeGaugeArc,
  getBayDurationMetrics,
  getComponentVisualMode,
  getFluidSightState,
  getSymptomPresets,
} from '../src/utils/workshopExperience.js'

function hexToRgb(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/)
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

test('computeGaugeNeedleAngle maps [0, 1] onto the speedometer arc and clamps out-of-range inputs', () => {
  assert.equal(computeGaugeNeedleAngle(-0.5), GAUGE_START_DEG)
  assert.equal(computeGaugeNeedleAngle(0), GAUGE_START_DEG)
  assert.equal(computeGaugeNeedleAngle(0.5), 0)
  assert.equal(computeGaugeNeedleAngle(1), GAUGE_END_DEG)
  assert.equal(computeGaugeNeedleAngle(1.8), GAUGE_END_DEG)
  assert.equal(computeGaugeNeedleAngle(NaN), GAUGE_START_DEG)
})

test('describeGaugeArc produces valid SVG arc path commands', () => {
  const shortArc = describeGaugeArc(110, 110, 82, -126, 0)
  assert.match(shortArc, /^M [\d.-]+ [\d.-]+ A 82 82 0 0 1 [\d.-]+ [\d.-]+$/)

  const fullArc = describeGaugeArc(110, 110, 82, -126, 126)
  assert.match(fullArc, /^M [\d.-]+ [\d.-]+ A 82 82 0 1 1 [\d.-]+ [\d.-]+$/)
})

test('getComponentVisualMode routes oil, coolant, and mechanical wear parts cleanly', () => {
  assert.equal(getComponentVisualMode('oli-mesin'), 'oil')
  assert.equal(getComponentVisualMode('oli-gardan'), 'oil')
  assert.equal(getComponentVisualMode('oli-shock-matic'), 'oil')
  assert.equal(getComponentVisualMode('minyak-rem-matic'), 'oil')
  assert.equal(getComponentVisualMode('coolant-matic'), 'coolant')
  assert.equal(getComponentVisualMode('coolant-sport'), 'coolant')
  assert.equal(getComponentVisualMode('kampas-rem-matic'), 'caliper')
  assert.equal(getComponentVisualMode('cvt-vbelt'), 'caliper')
  assert.equal(getComponentVisualMode('busi-matic'), 'caliper')
})

test('getFluidSightState transitions smoothly across oil and coolant stops', () => {
  const freshOil = getFluidSightState(0, 'oil')
  const overdueOil = getFluidSightState(1, 'oil')
  assert.equal(freshOil.levelPct, 74)
  assert.equal(overdueOil.levelPct, 46)
  assert.equal(freshOil.clarityLabel, 'Jernih keemasan')
  assert.equal(overdueOil.clarityLabel, 'Keruh pekat · ganti')
  assert.equal(freshOil.conditionTone, 'hijau')
  assert.equal(overdueOil.conditionTone, 'merah')

  const freshCoolant = getFluidSightState(0, 'coolant')
  const overdueCoolant = getFluidSightState(1, 'coolant')
  assert.equal(freshCoolant.clarityLabel, 'Stabil & bersih')
  assert.equal(overdueCoolant.clarityLabel, 'Jadwal kuras coolant')

  for (const mode of ['oil', 'coolant']) {
    let prev = getFluidSightState(0, mode)
    for (let i = 1; i <= 100; i++) {
      const curr = getFluidSightState(i / 100, mode)
      for (const key of ['colorTop', 'colorBottom', 'meniscusColor']) {
        const p = hexToRgb(prev[key])
        const c = hexToRgb(curr[key])
        for (let ch = 0; ch < 3; ch++) {
          assert.ok(Math.abs(c[ch] - p[ch]) <= 12, `${mode} jump at ${i}% for ${key}[${ch}]`)
        }
      }
      prev = curr
    }
  }
})

test('getSymptomPresets only returns available services for each vehicle type and model', () => {
  const cases = [
    ['matic', 'beat'],
    ['matic', 'vario-160'],
    ['bebek', 'supra-x'],
    ['sport', 'cb150r'],
  ]

  for (const [vehicleType, modelId] of cases) {
    const available = services.filter((svc) => isServiceAvailableForVehicle(svc, vehicleType, modelId))
    const availIds = new Set(available.map((s) => s.id))
    const presets = getSymptomPresets(vehicleType, modelId, available)

    assert.equal(presets.length, 5)
    for (const preset of presets) {
      assert.ok(preset.serviceIds.length > 0)
      for (const id of preset.serviceIds) {
        assert.ok(availIds.has(id), `${id} should be available for ${vehicleType}/${modelId}`)
      }
    }

    const tarikan = presets.find((p) => p.id === 'tarikan')
    if (vehicleType === 'matic') {
      assert.deepEqual(tarikan.serviceIds, ['paket-cvt-anti-gredek'])
    } else {
      assert.ok(!tarikan.serviceIds.includes('paket-cvt-anti-gredek'))
      assert.deepEqual(tarikan.serviceIds, ['servis-injeksi-tb'])
    }
  }
})

test('getBayDurationMetrics classifies idle, wait, medium, and multi-day leave jobs', () => {
  assert.deepEqual(getBayDurationMetrics({ itemCount: 0 }), {
    fillPct: 0,
    tone: 'idle',
    label: 'Belum dihitung',
    badge: 'Pilih layanan',
  })

  const quick = getBayDurationMetrics({ sameDayMinutes: 45, hasMultiDay: false, itemCount: 1 })
  assert.equal(quick.tone, 'wait')
  assert.equal(quick.badge, 'Bisa ditunggu')
  assert.ok(quick.fillPct >= 18 && quick.fillPct <= 50)

  const longSameDay = getBayDurationMetrics({ sameDayMinutes: 140, hasMultiDay: false, itemCount: 3 })
  assert.equal(longSameDay.tone, 'medium')
  assert.equal(longSameDay.badge, 'Siapkan waktu')

  const leave = getBayDurationMetrics({ sameDayMinutes: 30, hasMultiDay: true, itemCount: 2 })
  assert.equal(leave.tone, 'leave')
  assert.equal(leave.fillPct, 100)
  assert.equal(leave.badge, 'Inap / Turun Mesin')
})

test('getFluidSightState reports oxidation-based labels when oil is time-driven', () => {
  assert.equal(getFluidSightState(0.1, 'oil', 'time').clarityLabel, 'Jernih keemasan')
  assert.equal(getFluidSightState(0.5, 'oil', 'time').clarityLabel, 'Mulai menua')
  assert.equal(getFluidSightState(0.85, 'oil', 'time').clarityLabel, 'Usia mendekati batas')
  assert.equal(getFluidSightState(0.98, 'oil', 'time').clarityLabel, 'Oksidasi usia · ganti')
})

test('every maintenance slide across all vehicle types defines wearBasis as both or distance', () => {
  for (const [vehicleType, modelId] of [
    ['matic', 'beat'],
    ['matic', 'vario-160'],
    ['bebek', 'supra-x'],
    ['sport', 'cb150r'],
  ]) {
    const { slides } = getMaintenanceSlides(vehicleType, modelId)
    assert.ok(slides.length > 0)
    for (const slide of slides) {
      assert.ok(
        slide.wearBasis === 'both' || slide.wearBasis === 'distance',
        `${vehicleType}/${modelId}/${slide.id} missing valid wearBasis: ${slide.wearBasis}`
      )
    }
  }
})
