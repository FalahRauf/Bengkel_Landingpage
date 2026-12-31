import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/chat.js'

const keys = {
  GEMINI_API_KEY_10: 'ten', GEMINI_API_KEY2: 'two', GEMINI_API_KEY: 'one',
  GEMINI_API_KEY_3: ' two ', GEMINI_API_KEY_4: ' ', GEMINI_API_KEY_OTHER: 'ignored',
}

for (const [name, statuses, expected, code] of [
  ['primary', [200], ['one'], 200],
  ['numeric order and deduplication', [401, 403, 200], ['one', 'two', 'ten'], 200],
  ['invalid key', [400, 200], ['one', 'two'], 200],
  ['all rejected', [401, 401, 401], ['one', 'two', 'ten'], 502],
  ['quota exhausted', [429], ['one'], 502],
  ['short retry', [429, 200], ['one', 'one'], 200],
  ['no credentials', [], [], 503],
]) {
  test(name, async t => {
    const original = process.env
    t.after(() => { process.env = original })
    process.env = code === 503 ? {} : { ...keys }
    const calls = []
    t.mock.method(globalThis, 'fetch', async (_, options) => {
      calls.push(options.headers.Authorization.slice(7))
      assert.equal(JSON.parse(options.body).model, 'gemini-3.5-flash-lite')
      const status = statuses.shift()
      const headers = status === 429 && statuses.length ? { 'Retry-After': '1' } : {}
      return Response.json(status === 400 ? { error: 'API_KEY_INVALID' } :
        { choices: [{ message: { content: 'OK' } }] }, { status, headers })
    })
    const res = {
      setHeader() {}, status(n) { this.code = n; return this }, end() {},
      json(data) { this.data = data },
    }
    await handler({
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: { messages: [{ role: 'user', content: 'Cek oli' }] },
    }, res)
    assert.deepEqual(calls, expected)
    assert.equal(res.code, code)
    assert.deepEqual(res.data, code === 200 ? { reply: 'OK' } : undefined)
  })
}

import { cleanReply, material } from '../src/modules/assistant/knowledge.js'
import { localAnswer } from '../src/modules/assistant/chat.js'

test('remove emoji sequences without changing mileage', () => {
  assert.equal(cleanReply('**2.000 km** \u{1F44D}\u{1F3FD} \u{1F1EE}\u{1F1E9}'), '2.000 km')
})

test('short follow-up retains the oil topic and model reference', () => {
  const data = material([{role:'user',content:'oli NMAX'}, {role:'assistant',content:'Berapa km?'}, {role:'user',content:'2500'}])
  assert.ok(data.oil.some(([model]) => model.includes('NMAX')))
  assert.ok(!material([{role:'user',content:'rem bunyi'}]).oil)
})

test('local follow-up adds signs instead of repeating the first response', () => {
  const first = localAnswer('matic getar', {}, {})
  const next = localAnswer('cuma pas awal', {}, {}, [first])
  assert.equal(next.suggestion.partId, 'penggerak')
  assert.notEqual(next.content, first.content)
  assert.equal(localAnswer('makasih', {}, {}).content, 'Sama-sama.')
})

test('encyclopedia material and localAnswer handle diagnostic codes and model-specific issues', () => {
  const nmaxMat = material([{ role: 'user', content: 'NMAX muncul kode 12' }])
  assert.equal(nmaxMat.motor.name, 'Yamaha NMAX 155 & Aerox 155 VVA')
  assert.equal(nmaxMat.code.label, 'Yamaha Kode 12')

  const codeReply = localAnswer('NMAX muncul kode 12', {}, {})
  assert.ok(codeReply.content.includes('soket 3-fase spul SMG'))

  const oilMilk = localAnswer('oli mesin jadi kopi susu', {}, {})
  assert.ok(oilMilk.content.includes('water pump'))

  const cbReply = localAnswer('CB150R bunyi klotok di mesin', {}, {})
  assert.ok(cbReply.content.includes('CB150R'))
  assert.ok(cbReply.content.includes('tensioner'))
})

test('localAnswer answers owner profile, tire repair, and servis besar vs servis kecil', () => {
  const ownerReply = localAnswer('siapa pemilik bengkelnya?', {}, {})
  assert.ok(ownerReply.content.includes('Mas Febri Falantin'))
  assert.ok(ownerReply.content.includes('2020'))
  assert.ok(ownerReply.content.includes('Yamaha'))

  const tireReply = localAnswer('bisa tambal ban tubeless atau ban dalam?', {}, {})
  assert.ok(tireReply.content.includes('tubeless'))
  assert.ok(tireReply.content.includes('tube-type'))
  assert.ok(tireReply.content.includes('15.000'))

  const serviceReply = localAnswer('bedanya servis besar turun mesin sama servis kecil?', {}, {})
  assert.ok(serviceReply.content.includes('50.000'))
  assert.ok(serviceReply.content.includes('1.000.000'))
  assert.ok(serviceReply.content.includes('ditinggal'))

  const paymentReply = localAnswer('bisa bayar qris atau dapat nota?', {}, {})
  assert.ok(paymentReply.content.includes('Tunai'))
  assert.ok(paymentReply.content.includes('Transfer Bank'))
  assert.ok(paymentReply.content.includes('QRIS belum tersedia'))
  assert.ok(paymentReply.content.includes('nota'))
  assert.ok(paymentReply.content.includes('berstempel'))
})

import { findAnatomyModel } from '../src/data/anatomyCollection.js'
import { anatomyHotspots } from '../src/data/anatomy.js'
import { services } from '../src/data/services.js'
import { resolveVehicleModel } from '../src/data/vehicleCatalog.js'
import { findMotorcycleProfile } from '../src/data/motorcycleEncyclopedia.js'

test('assistant regression: regexes do not hijack unrelated symptoms, vario-125/160 & 3D parts resolve cleanly', () => {
  // Vario 125 & 160 profile lookup
  assert.equal(findMotorcycleProfile('', 'vario-125')?.id, 'vario')
  assert.equal(findMotorcycleProfile('', 'vario-160')?.id, 'vario')
  assert.ok(material([{ role: 'user', content: 'kenapa overheat?' }], null, 'vario-160').motor)

  // Unbounded regexes no longer hijack common symptoms
  const oilLeak = localAnswer('Oli mesin bocor di bagian bawah', {}, {})
  assert.ok(!oilLeak.content.includes('tambal ban'))

  const shockRembes = localAnswer('Shock depan rembes oli', {}, {})
  assert.notEqual(shockRembes.suggestion?.partId, 'rem')

  const tutupOli = localAnswer('Tutup oli mesin rembes', {}, {})
  assert.notEqual(tutupOli.suggestion?.sectionId, 'info-bengkel')

  const beatLamp = localAnswer('Honda BeAT lampu sein mati', {}, {})
  assert.equal(beatLamp.suggestion?.partId, 'lampu')

  const nmaxTire = localAnswer('Yamaha NMAX ban gundul', {}, {})
  assert.equal(nmaxTire.suggestion?.partId, 'ban')

  // 3D part context preserved when selectedPart is a non-hotspot 3D part like piston
  const pistonMat = material([{ role: 'user', content: 'bagian ini cara rawatnya gimana?' }], 'piston', 'beat')
  assert.ok(pistonMat.parts.some((p) => p.label === 'Piston'))
  const pistonLocal = localAnswer('bagian ini cara rawatnya gimana?', {}, { vehicleType: 'matic', selectedPart: { id: 'piston', label: 'Piston' } })
  assert.equal(pistonLocal.suggestion?.partId, 'piston')

  // Missing workshop fields never throw
  assert.ok(localAnswer('jam buka', {}, {}).content)
  assert.ok(localAnswer('harga servis', {}, {}).content)

  // Cross-type findAnatomyModel respects vehicleType
  assert.equal(findAnatomyModel('sport', 'beat').type, 'sport')
  assert.equal(findAnatomyModel('bebek', 'beat').type, 'bebek')

  // bebek-lainnya resolves to Other model, not supra-x
  assert.equal(resolveVehicleModel('bebek', 'bebek-lainnya').activeModelMeta.isOther, true)

  // All anatomyHotspots suggestedServiceId exist in services catalog
  const serviceIds = new Set(services.map((s) => s.id))
  for (const hotspot of anatomyHotspots) {
    assert.ok(serviceIds.has(hotspot.suggestedServiceId), `Unknown service ID: ${hotspot.suggestedServiceId}`)
  }
})
