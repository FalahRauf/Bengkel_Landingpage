import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatTimeDisplay,
  formatTimeParts,
  formatTimeShort,
  getDefaultTimeParts,
  isHourOutsideBounds,
  isIosDevice,
  parseTimeParts,
  parseTimeToMinutes,
} from '../src/utils/timeSlots.js'

test('parseTimeToMinutes and parseTimeParts validate HH:MM including exact minutes', () => {
  assert.equal(parseTimeToMinutes('00:00'), 0)
  assert.equal(parseTimeToMinutes('08:22'), 502)
  assert.equal(parseTimeToMinutes('23:59'), 1439)
  assert.equal(parseTimeToMinutes('24:00'), null)
  assert.equal(parseTimeToMinutes('12:60'), null)
  assert.equal(parseTimeToMinutes('8:30'), null)
  assert.equal(parseTimeToMinutes(''), null)
  assert.equal(parseTimeToMinutes(null), null)

  assert.deepEqual(parseTimeParts('08:22'), { hour: 8, minute: 22 })
  assert.equal(parseTimeParts('invalid'), null)
})

test('formatTimeParts, formatTimeDisplay, and formatTimeShort format cleanly and clamp bounds', () => {
  assert.equal(formatTimeParts(8, 22), '08:22')
  assert.equal(formatTimeParts(-3, 75), '00:59')
  assert.equal(formatTimeParts(29, -2), '23:00')
  assert.equal(formatTimeShort('08:22'), '08.22')
  assert.equal(formatTimeShort('invalid'), '')
  assert.equal(formatTimeDisplay('08:22'), '08.22 WIB')
  assert.equal(formatTimeDisplay(''), 'Pilih jam')
  assert.equal(formatTimeDisplay('99:99', 'Kosong'), 'Kosong')
})

test('getDefaultTimeParts preserves valid value, prefers 09:00 in range, else uses min', () => {
  assert.deepEqual(getDefaultTimeParts('08:22', '08:00', '17:00'), { hour: 8, minute: 22 })
  assert.deepEqual(getDefaultTimeParts('', '08:00', '17:00'), { hour: 9, minute: 0 })
  assert.deepEqual(getDefaultTimeParts('', '10:30', '17:00'), { hour: 10, minute: 30 })
  assert.deepEqual(getDefaultTimeParts('', 'bad', 'bad'), { hour: 9, minute: 0 })
})

test('isHourOutsideBounds marks hours outside operating range', () => {
  assert.equal(isHourOutsideBounds(7, '08:00', '17:00'), true)
  assert.equal(isHourOutsideBounds(8, '08:00', '17:00'), false)
  assert.equal(isHourOutsideBounds(16, '08:00', '17:00'), false)
  assert.equal(isHourOutsideBounds(17, '08:00', '17:00'), true)
  assert.equal(isHourOutsideBounds(23, '08:00', '17:00'), true)
})

test('isIosDevice detects iPhone, iPad, and iPadOS desktop UA without matching Android or Windows', () => {
  assert.equal(
    isIosDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', platform: 'iPhone', maxTouchPoints: 5 }),
    true,
  )
  assert.equal(
    isIosDevice({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X)', platform: 'iPad', maxTouchPoints: 5 }),
    true,
  )
  assert.equal(
    isIosDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }),
    true,
  )
  assert.equal(
    isIosDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0', platform: 'Linux armv8l', maxTouchPoints: 5 }),
    false,
  )
  assert.equal(
    isIosDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0', platform: 'Win32', maxTouchPoints: 0 }),
    false,
  )
  assert.equal(isIosDevice(null), false)
})
