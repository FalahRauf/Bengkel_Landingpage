const RATE_WINDOW_MS = 60_000
const RATE_LIMIT = 12
const MAX_RATE_ENTRIES = 1000
const MAX_AUDIO_BASE64_LEN = 2_000_000
const MAX_RAW_AUDIO_BASE64_LEN = Math.ceil(MAX_AUDIO_BASE64_LEN * 1.15)
const MODEL_NAME_RE = /^[a-zA-Z0-9._-]+$/
const DEFAULT_AUDIO_MODEL = 'gemini-3.5-flash-lite'
const CONTROL_BIDI_RE = /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/wav',
  'audio/aac',
])
const BASE64_RE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/
const rateMap = new Map()

export function normalizeAudioMime(raw) {
  if (typeof raw !== 'string') return null
  const base = raw.split(';')[0].trim().toLowerCase()
  return ALLOWED_AUDIO_MIMES.has(base) ? base : null
}

function clientIp(req) {
  const vercelIp = String(req.headers?.['x-vercel-forwarded-for'] || '').split(',')[0].trim()
  const realIp = String(req.headers?.['x-real-ip'] || '').trim()
  const remoteIp = String(req.socket?.remoteAddress || '').trim()
  return vercelIp || realIp || remoteIp || 'unknown'
}

function isRateLimited(ip, now = Date.now()) {
  const key = ip || 'unknown'
  if (rateMap.size >= MAX_RATE_ENTRIES) {
    for (const [entryKey, entry] of rateMap) {
      if (now >= entry.resetAt) rateMap.delete(entryKey)
    }
  }
  const current = rateMap.get(key)
  if (!current || now >= current.resetAt) {
    if (current) rateMap.delete(key)
    while (rateMap.size >= MAX_RATE_ENTRIES) {
      const oldestKey = rateMap.keys().next().value
      if (oldestKey === undefined) break
      rateMap.delete(oldestKey)
    }
    rateMap.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS })
    return false
  }
  current.count += 1
  return current.count > RATE_LIMIT
}

function sleepAbortable(ms, signal) {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve()
      return
    }
    const onAbort = () => {
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort)
      resolve()
    }, ms)
    signal?.addEventListener?.('abort', onAbort, { once: true })
  })
}

function cancelBody(response) {
  try {
    response?.body?.cancel?.().catch(() => {})
  } catch {
    // Ignore cancel errors
  }
}

function configuredKeys() {
  const keyNumber = (name) => Number(name.match(/\d+$/)?.[0] || 0)
  const names = Object.keys(process.env)
    .filter((name) => /^GEMINI_API_KEY(?:_?[1-9]\d*)?$/.test(name))
    .sort((a, b) => keyNumber(a) - keyNumber(b))
  return [...new Set(names.map((name) => process.env[name].trim()).filter(Boolean))]
}

function cleanTranscript(raw) {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_`#]+/g, '')
    .replace(CONTROL_BIDI_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .slice(0, 600)
}

async function requestGeminiTranscribe(keys, model, body) {
  const signal = AbortSignal.timeout(12000)
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`

  const send = (key) =>
    fetch(endpoint, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': key,
      },
      body,
    })

  for (const key of keys) {
    let response = await send(key)
    if (response.status === 429) {
      const delay = Number(response.headers?.get?.('retry-after'))
      if (delay > 0 && delay <= 2) {
        cancelBody(response)
        await sleepAbortable(delay * 1000, signal)
        if (signal.aborted) return null
        response = await send(key)
      }
    }
    if ([401, 403].includes(response.status)) {
      cancelBody(response)
      continue
    }
    if (response.status === 400) {
      const errText = await response.text()
      if (/API_KEY_(INVALID|EXPIRED)|api key (not valid|expired|is invalid)/i.test(errText)) {
        continue
      }
      return { ok: false, status: 400 }
    }
    return response
  }
  return null
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).end()
  }
  if (req.headers?.['sec-fetch-site'] === 'cross-site') return res.status(403).end()
  if (req.headers?.origin) {
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host
    const host = String(rawHost || '').split(',')[0].trim().toLowerCase()
    if (!host) return res.status(403).end()
    let originUrl
    try {
      originUrl = new URL(req.headers.origin)
    } catch {
      return res.status(403).end()
    }
    const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase()
    const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host)
    const allowedProto =
      originUrl.protocol === 'https:' ||
      (originUrl.protocol === 'http:' && (proto === 'http' || isLocalHost))
    if (!allowedProto || originUrl.host.toLowerCase() !== host) return res.status(403).end()
  }
  const contentType = String(req.headers?.['content-type'] || '').split(';')[0].trim().toLowerCase()
  if (contentType !== 'application/json') {
    return res.status(415).end()
  }
  if (isRateLimited(clientIp(req))) {
    res.setHeader('Retry-After', '60')
    return res.status(429).end()
  }
  let bodyData
  try {
    bodyData = req.body
  } catch {
    return res.status(400).end()
  }
  if (!bodyData || typeof bodyData !== 'object' || Array.isArray(bodyData)) {
    return res.status(400).end()
  }

  const { audioBase64, mimeType } = bodyData
  const cleanMime = normalizeAudioMime(mimeType)
  if (!cleanMime) return res.status(400).json({ error: 'Format audio tidak didukung.' })
  if (typeof audioBase64 !== 'string') return res.status(400).json({ error: 'Data audio kosong.' })
  if (audioBase64.length > MAX_RAW_AUDIO_BASE64_LEN) {
    return res.status(413).json({ error: 'Ukuran rekaman audio terlalu besar.' })
  }

  const compact = audioBase64.replace(/\s+/g, '')
  if (!compact) return res.status(400).json({ error: 'Data audio kosong.' })
  if (compact.length > MAX_AUDIO_BASE64_LEN) {
    return res.status(413).json({ error: 'Ukuran rekaman audio terlalu besar.' })
  }
  if (compact.length < 4 || compact.length % 4 !== 0 || !BASE64_RE.test(compact)) {
    return res.status(400).json({ error: 'Format base64 audio tidak valid.' })
  }

  const keys = configuredKeys()
  if (!keys.length) return res.status(503).end()

  const rawModel = String(process.env.GEMINI_AUDIO_MODEL || '').trim()
  const model = MODEL_NAME_RE.test(rawModel) ? rawModel : DEFAULT_AUDIO_MODEL
  const body = JSON.stringify({
    contents: [
      {
        parts: [
          {
            text:
              'Transkripsikan ucapan berikut ke teks bahasa Indonesia biasa yang rapi dan ringkas. Pertahankan istilah bengkel motor seperti gredek, CVT, komstir, injeksi, oli gardan, turun mesin, tambal ban tubeless, dan merek motor. Jangan tambah komentar, tanda kutip, atau Markdown. Jika tidak ada ucapan jelas, kembalikan string kosong.',
          },
          {
            inline_data: {
              mime_type: cleanMime,
              data: compact,
            },
          },
        ],
      },
    ],
    generationConfig: {
      maxOutputTokens: 512,
      thinkingConfig: { thinkingLevel: 'minimal' },
    },
  })

  try {
    const response = await requestGeminiTranscribe(keys, model, body)
    if (!response?.ok) {
      cancelBody(response)
      return res.status(502).end()
    }
    const payload = await response.json()
    const parts = payload?.candidates?.[0]?.content?.parts
    const rawText = Array.isArray(parts)
      ? parts
          .filter((p) => !p?.thought && typeof p?.text === 'string')
          .map((p) => p.text)
          .join(' ')
      : ''
    const transcript = cleanTranscript(rawText)
    return res.status(200).json({ transcript })
  } catch {
    return res.status(502).end()
  }
}
