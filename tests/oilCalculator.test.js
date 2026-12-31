import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateComponentStatus, calculateOilStatus } from '../src/utils/oilCalculator.js'

test('calculateOilStatus returns valid status for a valid past date', () => {
  const now = new Date(2026, 11, 26)
  const res = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-11-11',
    dailyKm: 15,
    now,
  })
  assert.equal(res.valid, true)
  assert.equal(res.daysElapsed, 45)
  assert.equal(res.estimatedKm, 675)
  assert.equal(res.status, 'hijau')
})

test('calculateComponentStatus rejects empty string date', () => {
  const now = new Date(2026, 11, 26)
  const res = calculateComponentStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    componentName: 'Oli Mesin',
    lastChangeDate: '',
    dailyKm: 15,
    now,
  })
  assert.equal(res.valid, false)
  assert.ok(res.error)
})

test('calculateOilStatus rejects future dates (tomorrow and next year)', () => {
  const now = new Date(2026, 11, 26)
  for (const futureDate of ['2026-12-27', '2027-06-15']) {
    const res = calculateOilStatus({
      vehicleType: 'matic',
      modelId: 'beat',
      lastChangeDate: futureDate,
      dailyKm: 15,
      now,
    })
    assert.equal(res.valid, false, futureDate)
    assert.equal(res.error, 'Tanggal terakhir tidak boleh di masa depan.', futureDate)
  }
})

test('calculateOilStatus handles today date with 0 days elapsed and hijau status', () => {
  const now = new Date(2026, 11, 26)
  const res = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-12-26',
    dailyKm: 15,
    now,
  })
  assert.equal(res.valid, true)
  assert.equal(res.daysElapsed, 0)
  assert.equal(res.estimatedKm, 0)
  assert.equal(res.status, 'hijau')
})

test('distance varies while time sets the oil service date at 77%', () => {
  const params = { vehicleType: 'matic', modelId: 'beat', lastChangeDate: '2026-11-10', now: new Date(2026,11,26) }
  const low = calculateOilStatus({ ...params, dailyKm: 10 })
  const high = calculateOilStatus({ ...params, dailyKm: 30 })
  assert.equal(low.timePercent, 77)
  assert.equal(high.timePercent, 77)
  assert.equal(low.distancePercent, 23)
  assert.equal(high.distancePercent, 69)
  assert.equal(high.remainingDays, 14)
  const overdue = calculateOilStatus({ ...params, dailyKm: 50 })
  assert.equal(overdue.distancePercent, 115)
  assert.equal(overdue.status, 'merah')
  assert.equal(overdue.remainingDays, 0)
})

test('a single short weekly trip is not inflated by a daily minimum', () => {
  const result = calculateComponentStatus({
    lastChangeDate: '2026-11-01', now: new Date(2026,10,29),
    usageMode: 'weekly', weeklyTrips: 1, kmPerTrip: 1,
  })
  assert.equal(result.estimatedKm, 4)
})

test('the dial uses the smaller remaining share and service mileage stops at that limit', () => {
  const check = dailyKm => calculateOilStatus({
    vehicleType: 'matic', modelId: 'beat', dailyKm,
    lastChangeDate: '2026-11-15', now: new Date(2026, 11, 30),
  })
  const time = check(15)
  assert.equal(time.remainingKm, 1325)
  assert.equal(time.remainingDaysByTime, 15)
  assert.equal(time.distanceLeftPercent, 66)
  assert.equal(time.timeLeftPercent, 25)
  assert.equal(time.remainingPercent, 25)
  assert.equal(time.kmUntilService, 225)
  const distance = check(40)
  assert.equal(distance.remainingPercent, 10)
  assert.equal(distance.remainingDays, 5)
  assert.equal(distance.kmUntilService, 200)
  assert.equal(check(80).kmUntilService, 0)
  assert.equal(check(80).remainingPercent, 0)
})

test('the calendar can expire with mileage left, but no mileage left until service', () => {
  const result = calculateComponentStatus({
    intervalDays: 120, intervalKm: 4000, dailyKm: 10,
    lastChangeDate: '2026-09-01', now: new Date(2026, 11, 30),
  })
  assert.equal(result.remainingKm, 2800)
  assert.equal(result.distanceLeftPercent, 70)
  assert.equal(result.remainingPercent, 0)
  assert.equal(result.kmUntilService, 0)
})

test('weekly distance cannot round up to a completed interval early', () => {
  const result = calculateComponentStatus({
    intervalDays: 90, intervalKm: 250, usageMode: 'weekly', weeklyTrips: 3, kmPerTrip: 53,
    lastChangeDate: '2026-12-19', now: new Date(2026, 11, 30),
  })
  assert.equal(result.odometerKm, 249.9)
  assert.equal(result.remainingKm, 0.1)
  assert.equal(result.remainingDays, 1)
  assert.equal(result.remainingPercent, 1)
})

test('today date stays at 0% wearPercent and hijau while cycleDays & limitingFactor update', () => {
  const now = new Date(2026, 11, 29)
  const cases = [
    { dailyKm: 15, expectedCycle: 60, expectedLimiting: 'time' },
    { dailyKm: 100, expectedCycle: 20, expectedLimiting: 'distance' },
    { dailyKm: 200, expectedCycle: 10, expectedLimiting: 'distance' },
    { dailyKm: 2000, expectedCycle: 1, expectedLimiting: 'distance' },
  ]
  for (const c of cases) {
    const res = calculateOilStatus({
      vehicleType: 'matic',
      modelId: 'beat',
      lastChangeDate: '2026-12-29',
      dailyKm: c.dailyKm,
      now,
    })
    assert.equal(res.valid, true)
    assert.equal(res.daysElapsed, 0)
    assert.equal(res.wearPercent, 0, `dailyKm=${c.dailyKm}`)
    assert.equal(res.status, 'hijau', `dailyKm=${c.dailyKm}`)
    assert.equal(res.cycleDays, c.expectedCycle, `dailyKm=${c.dailyKm}`)
    assert.equal(res.remainingDays, c.expectedCycle, `dailyKm=${c.dailyKm}`)
    assert.equal(res.limitingFactor, c.expectedLimiting, `dailyKm=${c.dailyKm}`)
  }
})

test('low wear with remainingDays <= 14 does not prematurely trigger kuning', () => {
  const res = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-12-23',
    dailyKm: 100,
    now: new Date(2026, 11, 29),
  })
  assert.equal(res.estimatedKm, 600)
  assert.equal(res.wearPercent, 30)
  assert.equal(res.remainingDays, 14)
  assert.equal(res.status, 'hijau')
})

test('near-limit 99.6% rounds down to 99% while status remains kuning', () => {
  const res = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-12-21',
    dailyKm: 249,
    now: new Date(2026, 11, 29),
  })
  assert.equal(res.estimatedKm, 1992)
  assert.equal(res.wearPercent, 99)
  assert.equal(res.status, 'kuning')
})

test('overdue returns 100% wearPercent, merah status, and accurate overdueKm / overdueDays', () => {
  const byKm = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-11-14',
    dailyKm: 45,
    now: new Date(2026, 11, 29),
  })
  assert.equal(byKm.estimatedKm, 2025)
  assert.equal(byKm.wearPercent, 100)
  assert.equal(byKm.status, 'merah')
  assert.equal(byKm.overdueKm, 25)
  assert.equal(byKm.limitingFactor, 'distance')

  const byTime = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-10-25',
    dailyKm: 10,
    now: new Date(2026, 11, 29),
  })
  assert.equal(byTime.daysElapsed, 65)
  assert.equal(byTime.wearPercent, 100)
  assert.equal(byTime.status, 'merah')
  assert.equal(byTime.overdueDays, 5)
  assert.equal(byTime.limitingFactor, 'time')
})

test('user scenario: 20 Dec to 29 Dec at 5 km/day daily and 5x10 km weekly', () => {
  const now = new Date(2026, 11, 29)
  const daily = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-12-20',
    usageMode: 'daily',
    dailyKm: 5,
    now,
  })
  assert.equal(daily.valid, true)
  assert.equal(daily.daysElapsed, 9)
  assert.equal(daily.estimatedKm, 45)
  assert.equal(daily.wearPercent, 15)
  assert.equal(daily.limitingFactor, 'time')
  assert.equal(daily.remainingDays, 51)
  assert.equal(daily.remainingKm, 1955)
  assert.equal(daily.status, 'hijau')
  assert.equal(daily.recommendedDate.getFullYear(), 2027)
  assert.equal(daily.recommendedDate.getMonth(), 1)
  assert.equal(daily.recommendedDate.getDate(), 18)

  const weekly = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-12-20',
    usageMode: 'weekly',
    weeklyTrips: 5,
    kmPerTrip: 10,
    now,
  })
  assert.equal(weekly.dailyKmEstimate, 7.1)
  assert.equal(weekly.estimatedKm, 64)
  assert.equal(weekly.wearPercent, 15)
  assert.equal(weekly.status, 'hijau')
})

test('remaining service life follows the first limit reached and stays within 0–100%', () => {
  const calculate = (date, dailyKm) => calculateComponentStatus({
    now: new Date(2026, 11, 29),
    lastChangeDate: date,
    intervalDays: 60,
    intervalKm: 2000,
    dailyKm,
  })
  assert.equal(calculate('2026-12-29', 50).remainingPercent, 100)
  assert.equal(calculate('2026-12-20', 5).remainingPercent, 85)
  assert.equal(calculate('2026-12-09', 50).remainingPercent, 50)
  assert.equal(calculate('2026-12-09', 100).remainingPercent, 0)
  assert.equal(calculate('2026-12-09', 200).remainingPercent, 0)
  assert.equal(calculate('2026-10-15', 1).remainingPercent, 0)
})

test('long-interval kuning headline does not claim 1-2 minggu lagi when ~90 days remain and DST calendar math stays exact', () => {
  const longComp = calculateComponentStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    componentName: 'Filter Bensin',
    intervalKm: 48000,
    intervalDays: 730,
    lastChangeDate: '2025-04-01',
    dailyKm: 10,
    now: new Date(2026, 11, 30),
  })
  assert.equal(longComp.status, 'kuning')
  assert.ok(!longComp.headline.includes('1-2 minggu lagi'), `Unexpected headline: ${longComp.headline}`)

  const dstSafe = calculateComponentStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-10-01',
    dailyKm: 10,
    now: new Date(2026, 9, 1),
  })
  assert.equal(dstSafe.recommendedDate.getFullYear(), 2026)
  assert.equal(dstSafe.recommendedDate.getMonth(), 10)
  assert.equal(dstSafe.recommendedDate.getDate(), 30)
})

test('wearBasis distance tracks mileage only and flags overdue calendar checks as advisory', () => {
  const now = new Date(2026, 11, 31)
  const lowKm = calculateComponentStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    componentName: 'Kampas Rem (Depan & Belakang)',
    wearBasis: 'distance',
    intervalKm: 4000,
    intervalDays: 120,
    lastChangeDate: '2026-07-01',
    dailyKm: 3,
    now,
  })
  assert.equal(lowKm.valid, true)
  assert.equal(lowKm.wearBasis, 'distance')
  assert.equal(lowKm.limitingFactor, 'distance')
  assert.equal(lowKm.calendarCheckDue, true)
  assert.equal(lowKm.status, 'hijau')
  assert.equal(lowKm.wearPercent, lowKm.distanceUsedPercent)
  assert.equal(lowKm.remainingPercent, lowKm.distanceLeftPercent)
  assert.equal(lowKm.kmUntilService, lowKm.remainingKm)

  const highKm = calculateComponentStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    componentName: 'Kampas Rem (Depan & Belakang)',
    wearBasis: 'distance',
    intervalKm: 4000,
    intervalDays: 120,
    lastChangeDate: '2026-11-01',
    dailyKm: 80,
    now,
  })
  assert.equal(highKm.status, 'merah')
  assert.equal(highKm.calendarCheckDue, false)
  assert.equal(highKm.wearPercent, 100)
  assert.equal(highKm.distanceUsedPercent, 100)
  assert.equal(highKm.rawWearPercent, 120)
  assert.ok(highKm.overdueKm > 0)
})

test('distanceUsedPercent and timeUsedPercent complement left percentages while rawWearPercent exceeds 100 when overdue', () => {
  const overdue = calculateOilStatus({
    vehicleType: 'matic',
    modelId: 'beat',
    lastChangeDate: '2026-10-01',
    dailyKm: 1,
    now: new Date(2026, 11, 31),
  })
  assert.equal(overdue.wearBasis, 'both')
  assert.equal(overdue.limitingFactor, 'time')
  assert.equal(overdue.distanceUsedPercent + overdue.distanceLeftPercent, 100)
  assert.equal(overdue.timeUsedPercent + overdue.timeLeftPercent, 100)
  assert.equal(overdue.wearPercent, 100)
  assert.equal(overdue.remainingPercent, 0)
  assert.ok(overdue.rawWearPercent > 100)
  assert.equal(overdue.status, 'merah')
  assert.equal(overdue.statusLabel, 'Sudah Saatnya Ganti')

  const longDistance = calculateComponentStatus({
    wearBasis: 'distance',
    intervalKm: 24000,
    intervalDays: 730,
    lastChangeDate: '2026-12-30',
    dailyKm: 1,
    now: new Date(2026, 11, 31),
  })
  assert.ok(longDistance.recommendedDate.getFullYear() <= 2037)
})
