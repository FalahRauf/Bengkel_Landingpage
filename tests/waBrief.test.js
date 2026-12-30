import test from 'node:test'
import assert from 'node:assert/strict'
import { workshop } from '../src/data/workshop.js'
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  formatPreferredVisitTime,
  getVisitScheduleNotice,
} from '../src/utils/waBrief.js'

test('formatPreferredVisitTime formats valid date and time combinations in Indonesian', () => {
  assert.equal(
    formatPreferredVisitTime('2026-12-26', '09:30'),
    'Sabtu, 26 Desember 2026 pukul 09.30 WIB'
  )
  assert.equal(
    formatPreferredVisitTime('2026-12-26', ''),
    'Sabtu, 26 Desember 2026'
  )
  assert.equal(
    formatPreferredVisitTime('', '14:05'),
    'Pukul 14.05 WIB'
  )
  assert.equal(formatPreferredVisitTime('', ''), '')
})

test('formatPreferredVisitTime rejects invalid dates and times safely', () => {
  assert.equal(formatPreferredVisitTime('2026-02-31', ''), '')
  assert.equal(formatPreferredVisitTime('not-a-date', ''), '')
  assert.equal(formatPreferredVisitTime('', '25:99'), '')
  assert.equal(formatPreferredVisitTime('', '9:30'), '')
  assert.equal(formatPreferredVisitTime('2026-02-31', '09:30'), 'Pukul 09.30 WIB')
  assert.equal(
    formatPreferredVisitTime('2026-12-26', '25:99'),
    'Sabtu, 26 Desember 2026'
  )
})

test('getVisitScheduleNotice returns null for valid operating hours and notices for break/closed', () => {
  assert.equal(getVisitScheduleNotice(workshop, '2026-12-26', '10:00'), null)
  assert.equal(getVisitScheduleNotice(workshop, '', '15:00'), null)
  assert.equal(getVisitScheduleNotice(workshop, '2026-12-25', '09:30'), null)
  assert.equal(getVisitScheduleNotice(workshop, '2026-12-25', '12:00'), null)
  assert.equal(getVisitScheduleNotice(workshop, '2026-12-26', ''), null)

  const afterClose = getVisitScheduleNotice(workshop, '2026-12-26', '18:00')
  assert.ok(afterClose)
  assert.match(afterClose, /di luar jam buka/i)
  assert.ok(afterClose.includes('08.00'))
  assert.ok(afterClose.includes('17.00'))

  const beforeOpen = getVisitScheduleNotice(workshop, '2026-12-26', '07:00')
  assert.ok(beforeOpen)
  assert.match(beforeOpen, /di luar jam buka/i)
  assert.ok(beforeOpen.includes('08.00'))
  assert.ok(beforeOpen.includes('17.00'))

  // Split-session break support remains verified with an explicit mock schedule
  const fridayBreak = getVisitScheduleNotice(
    {
      hours: {
        5: [
          { open: '08:00', close: '11:30' },
          { open: '12:30', close: '17:00' },
        ],
      },
    },
    '2026-12-25',
    '12:00'
  )
  assert.ok(fridayBreak)
  assert.match(fridayBreak, /Jumat/i)
  assert.match(fridayBreak, /istirahat/i)
  assert.ok(fridayBreak.includes('11.30'))
  assert.ok(fridayBreak.includes('12.30'))
  assert.ok(!fridayBreak.includes('—'))

  const closedDay = getVisitScheduleNotice(
    { hours: { 0: null, 1: { open: '08:00', close: '17:00' } } },
    '2026-12-27',
    '10:00'
  )
  assert.ok(closedDay)
  assert.match(closedDay, /Minggu/i)
  assert.match(closedDay, /tutup/i)

  assert.equal(getVisitScheduleNotice({}, '2026-12-26', '21:00'), null)
})

test('buildWhatsAppMessage includes formatted Rencana Datang line', () => {
  const preferredVisitTime = formatPreferredVisitTime('2026-12-26', '09:30')
  const msg = buildWhatsAppMessage({
    workshop,
    vehicleLabel: 'Honda Beat',
    preferredVisitTime,
  })
  assert.ok(msg.includes('• Rencana Datang: Sabtu, 26 Desember 2026 pukul 09.30 WIB'))
})

test('workshop exposes both primary business and backup owner WhatsApp contacts', () => {
  assert.ok(Array.isArray(workshop.whatsappContacts))
  const numbers = workshop.whatsappContacts.map((c) => c.whatsappNumber)
  assert.ok(numbers.includes('62812959777'))
  assert.ok(numbers.includes('6287778683072'))
  assert.equal(workshop.backupWhatsappNumber, '6287778683072')
  assert.equal(workshop.backupPhoneDisplay, '+62 877-7868-3072')

  const url = buildWhatsAppUrl(workshop.backupWhatsappNumber, 'Halo Mas Febri')
  assert.ok(url.startsWith('https://wa.me/6287778683072?text='))
})
