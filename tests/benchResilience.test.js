import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { computeBenchTableDimensions } from '../src/components/benchScene.js'

test('computeBenchTableDimensions stays bounded within GPU maxTextureSize across viewports', () => {
  assert.equal(computeBenchTableDimensions(0, 2), null)
  assert.equal(computeBenchTableDimensions(2, NaN), null)
  assert.equal(computeBenchTableDimensions(-1, 2), null)

  // Desktop 1440x900 before and after scrollbar appearance (1440 -> 1423px)
  const radiusBefore = Math.min(1440 * 0.164, 900 * 0.276)
  const before = computeBenchTableDimensions(1440 / (2 * radiusBefore), 900 / (2 * radiusBefore), false, 4096)
  const radiusAfter = Math.min(1423 * 0.164, 900 * 0.276)
  const after = computeBenchTableDimensions(1423 / (2 * radiusAfter), 900 / (2 * radiusAfter), false, 4096)

  assert.ok(before && after)
  assert.ok(before.width <= 2048 && before.height <= 2048)
  assert.ok(after.width <= 2048 && after.height <= 2048)
  // Scrollbar narrowing increases height on width-limited 16:10 viewports, requiring texture reallocation in WebGL2.
  assert.ok(after.height > before.height)

  // Mobile 360x740 & 390x844
  for (const [vw, vh] of [[360, 740], [390, 844]]) {
    const r = Math.min(vw * 0.32, vh * 0.276)
    const dims = computeBenchTableDimensions(vw / (2 * r), vh / (2 * r), true, 2048)
    assert.ok(dims.width >= 64 && dims.width <= 2048)
    assert.ok(dims.height >= 64 && dims.height <= 2048)
  }

  // Constrained low-end GPU maxTextureSize (1024)
  const constrained = computeBenchTableDimensions(5.5, 2.2, false, 1024)
  assert.ok(constrained.width <= 1024 && constrained.height <= 1024)
})

test('workbench.css provides an instant fallback background and hides unready WebGL canvas', () => {
  const css = readFileSync(new URL('../src/components/workbench.css', import.meta.url), 'utf8')
  assert.match(css, /\.bench-render\s*\{[^}]*url\(\/tur\/bench\.webp\)/)
  assert.match(css, /\.bench-render:not\(\[data-ready='true'\]\)\s+canvas/)
  assert.match(css, /\.bench-render\[data-fallback='true'\]\s+canvas/)
  assert.match(css, /\.bench-render\[data-ready='true'\]\s*\{[^}]*background:\s*none/)
})

test('benchScene.js recreates WebGL2 CanvasTexture on resize and guards compileAsync + RoomEnvironment', () => {
  const src = readFileSync(new URL('../src/components/benchScene.js', import.meta.url), 'utf8')
  assert.match(src, /function syncTableTexture\(\)/)
  assert.match(src, /prevMap\?\.dispose\(\)/)
  assert.match(src, /compileTimer = window\.setTimeout\(finishCompile, 2000\)/)
  assert.match(src, /Bench envMap fallback/)
  assert.match(src, /host\.dataset\.ready !== 'true'/)
})

test('vercel.json keeps strict script-src without unused wasm-unsafe-eval', () => {
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
  const csp = vercel.headers[0].headers.find((h) => h.key === 'Content-Security-Policy')?.value || ''
  assert.ok(csp.includes("script-src 'self'"))
  assert.equal(csp.includes('wasm-unsafe-eval'), false)
})

test('mobile footer uses compact uniform hours and skips ParticleName canvas on touch/mobile', () => {
  const footerJsx = readFileSync(new URL('../src/components/Footer.jsx', import.meta.url), 'utf8')
  const footerCss = readFileSync(new URL('../src/components/footer.css', import.meta.url), 'utf8')
  const particleJsx = readFileSync(new URL('../src/components/ParticleName.jsx', import.meta.url), 'utf8')

  assert.match(footerJsx, /footer-hours-compact/)
  assert.match(footerJsx, /data-uniform=/)
  assert.match(footerCss, /\.footer-hours\[data-uniform='true'\]\s*\{\s*display:\s*none/)
  assert.match(footerCss, /\.footer-signature\s*\{[^}]*aspect-ratio:\s*auto/)
  assert.match(particleJsx, /\(hover: none\), \(pointer: coarse\)/)
  assert.match(particleJsx, /if \(staticOnly\)/)
})

