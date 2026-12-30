import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDayCells,
  canStepCalendar,
  clampYearMonth,
  formatDisplayDate,
  getYearBounds,
  isDateDisabled,
  isMonthDisabled,
  parseYmd,
  stepCalendarView,
  toYmd,
} from '../src/utils/calendarDate.js'

test('parseYmd validates real dates, leap days, and rejects impossible or malformed dates', () => {
  const leap = parseYmd('2028-02-29')
  assert.ok(leap)
  assert.equal(leap.getFullYear(), 2028)
  assert.equal(leap.getMonth(), 1)
  assert.equal(leap.getDate(), 29)

  assert.equal(parseYmd('2026-02-29'), null)
  assert.equal(parseYmd('2026-04-31'), null)
  assert.equal(parseYmd('2026-13-01'), null)
  assert.equal(parseYmd('2026-1-5'), null)
  assert.equal(parseYmd('not-a-date'), null)
  assert.equal(parseYmd(''), null)
  assert.equal(parseYmd(null), null)

  assert.equal(toYmd(2026, 11, 31), '2026-12-31')
  assert.equal(formatDisplayDate('2026-12-31'), '31 Des 2026')
  assert.equal(formatDisplayDate('invalid', 'Pilih tanggal'), 'Pilih tanggal')
})

test('buildDayCells always produces 42 Monday-first cells with proper year rollovers and leap Feb', () => {
  // Dec 2026: starts Tuesday (Dec 1) -> cell 0 is Mon Nov 30; ends Thu Dec 31 -> rolls into Jan 2027
  const dec = buildDayCells(2026, 11)
  assert.equal(dec.length, 42)
  assert.deepEqual(dec[0], { ymd: '2026-11-30', day: 30, outside: true })
  assert.deepEqual(dec[1], { ymd: '2026-12-01', day: 1, outside: false })
  assert.deepEqual(dec[31], { ymd: '2026-12-31', day: 31, outside: false })
  assert.deepEqual(dec[32], { ymd: '2027-01-01', day: 1, outside: true })

  // Jan 2027: starts Friday -> rolls back into Dec 2026
  const jan = buildDayCells(2027, 0)
  assert.equal(jan.length, 42)
  assert.deepEqual(jan[0], { ymd: '2026-12-28', day: 28, outside: true })
  assert.deepEqual(jan[4], { ymd: '2027-01-01', day: 1, outside: false })

  // Leap February 2028 includes Feb 29 as inside month
  const febLeap = buildDayCells(2028, 1)
  assert.equal(febLeap.length, 42)
  assert.ok(febLeap.some((c) => c.ymd === '2028-02-29' && c.outside === false))
})

test('isDateDisabled and isMonthDisabled respect min-only, max-only, and bounded ranges', () => {
  // min only (BriefBar)
  assert.equal(isDateDisabled('2026-12-30', '2026-12-31', ''), true)
  assert.equal(isDateDisabled('2026-12-31', '2026-12-31', ''), false)
  assert.equal(isDateDisabled('2027-01-02', '2026-12-31', ''), false)
  assert.equal(isMonthDisabled(2026, 10, '2026-12-31', ''), true)
  assert.equal(isMonthDisabled(2026, 11, '2026-12-31', ''), false)

  // max only (past date picker)
  assert.equal(isDateDisabled('2026-12-31', '', '2026-12-31'), false)
  assert.equal(isDateDisabled('2027-01-01', '', '2026-12-31'), true)
  assert.equal(isMonthDisabled(2027, 0, '', '2026-12-31'), true)
  assert.equal(isMonthDisabled(2026, 11, '', '2026-12-31'), false)

  // both bounds
  assert.equal(isDateDisabled('2026-05-01', '2026-05-10', '2026-05-20'), true)
  assert.equal(isDateDisabled('2026-05-15', '2026-05-10', '2026-05-20'), false)
  assert.equal(isDateDisabled('2026-05-21', '2026-05-10', '2026-05-20'), true)
  assert.equal(isDateDisabled('bad-date', '2026-05-10', '2026-05-20'), true)
})

test('getYearBounds, clampYearMonth, canStepCalendar, and stepCalendarView clamp cleanly', () => {
  const bounds = getYearBounds('2026-12-31', '', '2026-12-31')
  assert.equal(bounds.minYear, 2026)
  assert.equal(bounds.maxYear, 2031)

  assert.deepEqual(clampYearMonth(2025, 4, '2026-12-31', '', '2026-12-31'), [2026, 11])
  assert.deepEqual(clampYearMonth(2035, 2, '2026-12-31', '', '2026-12-31'), [2031, 2])
  assert.deepEqual(clampYearMonth(2027, 5, '2026-03-10', '2026-09-20', '2026-05-01'), [2026, 5])
  assert.deepEqual(clampYearMonth(2027, 10, '2026-03-10', '2026-09-20', '2026-05-01'), [2026, 8])

  assert.equal(canStepCalendar('days', 2026, 11, -1, '2026-12-31', '', '2026-12-31'), false)
  assert.equal(canStepCalendar('days', 2026, 11, 1, '2026-12-31', '', '2026-12-31'), true)
  assert.equal(canStepCalendar('months', 2026, 11, -1, '2026-12-31', '', '2026-12-31'), false)
  assert.equal(canStepCalendar('months', 2031, 0, 1, '2026-12-31', '', '2026-12-31'), false)
  assert.equal(canStepCalendar('years', 2026, 11, -1, '2026-12-31', '', '2026-12-31'), false)
  // 2026 sits in the 2016–2027 block, so stepping +12 reaches 2028–2039 (overlaps maxYear 2031)
  assert.equal(canStepCalendar('years', 2026, 11, 1, '2026-12-31', '', '2026-12-31'), true)
  assert.equal(canStepCalendar('years', 2028, 11, 1, '2026-12-31', '', '2026-12-31'), false)

  assert.deepEqual(stepCalendarView('days', 2026, 11, 1, '2026-12-31', '', '2026-12-31'), {
    viewYear: 2027,
    viewMonth: 0,
  })
  assert.deepEqual(stepCalendarView('days', 2026, 11, -1, '2026-12-31', '', '2026-12-31'), {
    viewYear: 2026,
    viewMonth: 11,
  })
  assert.deepEqual(stepCalendarView('months', 2026, 11, 1, '2026-12-31', '', '2026-12-31'), {
    viewYear: 2027,
    viewMonth: 11,
  })
  assert.deepEqual(stepCalendarView('years', 2026, 11, 1, '2026-12-31', '', '2026-12-31'), {
    viewYear: 2031,
    viewMonth: 11,
  })
})
