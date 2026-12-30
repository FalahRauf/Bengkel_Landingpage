import test from 'node:test'
import assert from 'node:assert/strict'
import handler, { normalizeAudioMime } from '../api/transcribe.js'

function createMockRes() {
  const headers = {}
  return {
    statusCode: 200,
    headers,
    body: undefined,
    setHeader(name, value) {
      headers[name] = value
    },
    status(code) {
      this.statusCode = code
      return this
    },
    json(data) {
      this.body = data
      return this
    },
    end() {
      return this
    },
  }
}

test('normalizeAudioMime strips codec params and rejects non-audio MIME types', () => {
  assert.equal(normalizeAudioMime('audio/webm;codecs=opus'), 'audio/webm')
  assert.equal(normalizeAudioMime('AUDIO/MP4; codecs="mp4a.40.2"'), 'audio/mp4')
  assert.equal(normalizeAudioMime('audio/ogg;codecs=opus'), 'audio/ogg')
  assert.equal(normalizeAudioMime('text/html'), null)
  assert.equal(normalizeAudioMime('image/png'), null)
  assert.equal(normalizeAudioMime(''), null)
  assert.equal(normalizeAudioMime(null), null)
})

test('transcribe handler rejects non-POST methods with 405', async () => {
  const res = createMockRes()
  await handler({ method: 'GET', headers: {} }, res)
  assert.equal(res.statusCode, 405)
})

test('transcribe handler rejects unsupported MIME with 400 and oversized payload with 413', async () => {
  const badMimeRes = createMockRes()
  await handler(
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { audioBase64: 'AAAA', mimeType: 'text/plain' },
    },
    badMimeRes
  )
  assert.equal(badMimeRes.statusCode, 400)

  const bigRes = createMockRes()
  await handler(
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: { audioBase64: 'A'.repeat(2_000_005), mimeType: 'audio/webm' },
    },
    bigRes
  )
  assert.equal(bigRes.statusCode, 413)
})

test('transcribe handler returns 503 when no Gemini API key is configured', async () => {
  const savedKeys = {}
  for (const key of Object.keys(process.env)) {
    if (/^GEMINI_API_KEY/.test(key)) {
      savedKeys[key] = process.env[key]
      delete process.env[key]
    }
  }
  try {
    const res = createMockRes()
    await handler(
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { audioBase64: 'UklGRg==', mimeType: 'audio/webm;codecs=opus' },
      },
      res
    )
    assert.equal(res.statusCode, 503)
  } finally {
    Object.assign(process.env, savedKeys)
  }
})

test('transcribe handler returns cleaned transcript when Gemini responds 200', async () => {
  const prevKey = process.env.GEMINI_API_KEY
  const prevFetch = global.fetch
  process.env.GEMINI_API_KEY = 'test-key'
  global.fetch = async (url, init) => {
    assert.match(String(url), /generativelanguage\.googleapis\.com/)
    assert.equal(init.headers['x-goog-api-key'], 'test-key')
    const parsed = JSON.parse(init.body)
    assert.equal(parsed.contents[0].parts[1].inline_data.mime_type, 'audio/webm')
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          candidates: [
            {
              content: {
                parts: [
                  { thought: true, text: 'Internal reasoning should not leak.' },
                  { text: '"Motor matic saya gredek saat tarikan awal."' },
                ],
              },
            },
          ],
        }
      },
    }
  }
  try {
    const res = createMockRes()
    await handler(
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { audioBase64: 'UklGRg==', mimeType: 'audio/webm;codecs=opus' },
      },
      res
    )
    assert.equal(res.statusCode, 200)
    assert.equal(res.body?.transcript, 'Motor matic saya gredek saat tarikan awal.')
  } finally {
    global.fetch = prevFetch
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = prevKey
  }
})
