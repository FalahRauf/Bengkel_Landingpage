import test from 'node:test'
import assert from 'node:assert/strict'
import { workshop } from '../src/data/workshop.js'
import { getLiveWorkshopStatus, getWeeklyHours } from '../src/utils/liveStatus.js'

test('getWeeklyHours returns Monday through Sunday formatted in WIB', () => {
  const rows = getWeeklyHours(workshop.hours)
  assert.equal(rows.length, 7)
  assert.equal(rows[0].name, 'Senin')
  assert.equal(rows[6].name, 'Minggu')
  for (const row of rows) {
    assert.match(row.time, /08\.00 – 17\.00 WIB/)
  }
})

test('BJM changes state at the exact WIB 08:00 opening and 17:00 closing boundaries', () => {
  for (const [time, label, isOpen] of [
    ['00:00:00', 'Belum Buka', false],
    ['07:59:59', 'Belum Buka', false],
    ['08:00:00', 'Sedang Buka', true],
    ['12:00:00', 'Sedang Buka', true],
    ['16:59:59', 'Sedang Buka', true],
    ['17:00:00', 'Sedang Tutup', false],
    ['19:50:00', 'Sedang Tutup', false],
  ]) {
    const status = getLiveWorkshopStatus(workshop, new Date(`2026-12-25T${time}+07:00`))
    assert.equal(status.label, label, time)
    assert.equal(status.isOpen, isOpen, time)
  }
})

test('BJM is open every day (Sunday–Saturday) from 08:00 to 17:00 WIB', () => {
  for (const day of [21, 22, 23, 24, 25, 26, 27]) {
    const before = getLiveWorkshopStatus(workshop, new Date(`2026-12-${day}T07:59:59+07:00`))
    const noon = getLiveWorkshopStatus(workshop, new Date(`2026-12-${day}T12:00:00+07:00`))
    const after = getLiveWorkshopStatus(workshop, new Date(`2026-12-${day}T17:00:00+07:00`))
    assert.equal(before.isOpen, false, `${before.dayName} before open`)
    assert.equal(noon.isOpen, true, `${noon.dayName} noon`)
    assert.equal(noon.detail, 'Tutup pukul 17.00 WIB', `${noon.dayName} detail`)
    assert.equal(after.isOpen, false, `${after.dayName} after close`)
    assert.equal(after.detail, 'Buka besok 08.00 WIB', `${after.dayName} next open`)
  }
})

test('getLiveWorkshopStatus computes timeline progressPct and WIB labels accurately', () => {
  const before = getLiveWorkshopStatus(workshop, new Date('2026-12-25T07:59:59+07:00'))
  const mid = getLiveWorkshopStatus(workshop, new Date('2026-12-25T12:30:00+07:00'))
  const close = getLiveWorkshopStatus(workshop, new Date('2026-12-25T17:00:00+07:00'))

  assert.equal(before.openLabel, '08.00')
  assert.equal(before.closeLabel, '17.00')
  assert.equal(before.currentTimeLabel, '07.59 WIB')
  assert.equal(before.progressPct, 0)

  assert.equal(mid.currentTimeLabel, '12.30 WIB')
  assert.equal(mid.progressPct, 50)

  assert.equal(close.currentTimeLabel, '17.00 WIB')
  assert.equal(close.progressPct, 100)
})
