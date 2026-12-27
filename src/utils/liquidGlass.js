/**
 * GPU-optimized Liquid Glass optical refraction engine (inspired by ybouane/liquidglass, MIT).
 *
 * Crystal preset:
 *   blurAmount: 0, refraction: 0.69, chromAberration: 0.05, edgeHighlight: 0.05,
 *   specular: 0, fresnel: 1, distortion: 0, cornerRadius: 40, zRadius: 40,
 *   opacity: 1, saturation: 0, brightness: 0, shadowOpacity: 0.3, shadowSpread: 10, bevelMode: 0
 *
 * Performance strategy:
 *   - Uses a single-pass 2-node SVG filter (feImage + feDisplacementMap) on a tiny 96x40
 *     precomputed map instead of 9-node per-channel RGB splits (8x+ less GPU work).
 *   - Automatically selects "lite" CSS-only crystal glass on mobile/touch, narrow viewports,
 *     low-core/low-RAM devices, Save-Data, or reduced motion (zero backdrop readback cost).
 *   - Monitors frame timing lightly on "full" devices and auto-falls back to "lite" if
 *     sustained frame drops occur on integrated/low-end laptop GPUs.
 */

const SVG_ID = 'bjm-liquid-glass-defs'

export const LIQUID_GLASS_PRESET = Object.freeze({
  blurAmount: 0,
  refraction: 0.69,
  chromAberration: 0.05,
  edgeHighlight: 0.05,
  specular: 0,
  fresnel: 1,
  distortion: 0,
  cornerRadius: 40,
  zRadius: 40,
  opacity: 1,
  saturation: 0,
  brightness: 0,
  shadowOpacity: 0.3,
  shadowSpread: 10,
  bevelMode: 0,
})

/** Signed distance to a rounded rectangle centered at origin (half-extents bx, by, corner radius r). */
export function rrSDF(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r
  const qy = Math.abs(py) - by + r
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
  return Math.min(Math.max(qx, qy), 0) + outside - r
}

/** Biconvex pill bevel height field from ybouane/liquidglass/src/shaders.ts. */
export function bevelHeight(d, zR) {
  if (d <= 0) return 0
  if (d >= zR) return zR
  return Math.sqrt(d * (2 * zR - d))
}

/**
 * Compute biconvex dual-surface refraction vector matching ybouane/liquidglass FS_GLASS (bevelMode = 0).
 * Returns { gx, gy } normalized in [-1, 1] suitable for encoding into RG displacement channels.
 */
export function computeBevelGradient(
  px,
  py,
  halfW,
  halfH,
  radius = LIQUID_GLASS_PRESET.cornerRadius,
  zRadius = LIQUID_GLASS_PRESET.zRadius,
  eps = 1.5
) {
  const inside = -rrSDF(px, py, halfW, halfH, radius)
  if (inside <= 0) return { gx: 0, gy: 0 }

  const hC = bevelHeight(inside, zRadius)
  const dR = -rrSDF(px + eps, py, halfW, halfH, radius)
  const dL = -rrSDF(px - eps, py, halfW, halfH, radius)
  const dU = -rrSDF(px, py + eps, halfW, halfH, radius)
  const dD = -rrSDF(px, py - eps, halfW, halfH, radius)

  const hR = bevelHeight(dR, zRadius)
  const hL = bevelHeight(dL, zRadius)
  const hU = bevelHeight(dU, zRadius)
  const hD = bevelHeight(dD, zRadius)

  const gradX = (hR - hL) / (2 * eps)
  const gradY = (hU - hD) / (2 * eps)

  const refrPow = 1 - 1 / 1.5
  const thickNorm = (hC * 2) / Math.max(zRadius * 2, 1)
  const biconvexMult = refrPow * (2 + 0.5 * thickNorm)

  const depth = Math.min(1, inside / Math.max(zRadius, 1))
  const smoothDepth = depth * depth * (3 - 2 * depth)
  const centerX = -px / Math.max(halfW, 1)
  const centerY = -py / Math.max(halfH, 1)

  const rx = gradX * biconvexMult + centerX * 0.13 * smoothDepth
  const ry = gradY * biconvexMult + centerY * 0.13 * smoothDepth

  const mag = Math.hypot(rx, ry)
  const scale = mag > 1 ? 1 / mag : 1
  return { gx: rx * scale, gy: ry * scale }
}

/**
 * Decides whether the current device should run full SVG backdrop refraction ("full")
 * or zero-readback CSS-only crystal glass ("lite").
 */
export function selectGlassTier(env = {}) {
  const {
    reducedMotion = false,
    coarsePointer = false,
    viewportWidth = 1440,
    hardwareConcurrency = 8,
    deviceMemory = 8,
    saveData = false,
  } = env

  if (reducedMotion || coarsePointer || saveData) return 'lite'
  if (viewportWidth < 1024) return 'lite'
  if (Number.isFinite(hardwareConcurrency) && hardwareConcurrency <= 4) return 'lite'
  if (Number.isFinite(deviceMemory) && deviceMemory <= 4) return 'lite'
  return 'full'
}

/** Renders a compact 96x40 biconvex pill displacement map (GPU bilinear interpolation keeps it smooth). */
function buildDisplacementDataUrl(width = 96, height = 40) {
  if (typeof document === 'undefined') return ''
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  const img = ctx.createImageData(width, height)
  const data = img.data
  const halfW = width * 0.5
  const halfH = height * 0.5
  // Keep cornerRadius/zRadius proportional to the 40/40 preset
  const r = Math.min(halfW, halfH) * 0.92
  const zR = r

  for (let y = 0; y < height; y++) {
    const py = y + 0.5 - halfH
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - halfW
      const { gx, gy } = computeBevelGradient(px, py, halfW, halfH, r, zR, 1.0)
      const idx = (y * width + x) * 4
      data[idx] = Math.round(128 + gx * 127)
      data[idx + 1] = Math.round(128 + gy * 127)
      data[idx + 2] = 128
      data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

function removeSvgFilter() {
  document.getElementById(SVG_ID)?.remove()
}

function mountSvgFilter() {
  if (typeof document === 'undefined' || document.getElementById(SVG_ID)) return
  const pillMap = buildDisplacementDataUrl(96, 40)
  if (!pillMap) return

  // Single-pass displacement (zero multi-channel feColorMatrix/feBlend overhead)
  const pillScale = +(LIQUID_GLASS_PRESET.refraction * 36).toFixed(1) // ~24.8 px crisp bevel bend
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.id = SVG_ID
  svg.setAttribute('aria-hidden', 'true')
  svg.style.cssText =
    'position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;opacity:0'

  svg.innerHTML = `
    <defs>
      <filter id="lg-refract-pill" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feImage href="${pillMap}" preserveAspectRatio="none" result="dispMap" />
        <feDisplacementMap in="SourceGraphic" in2="dispMap" scale="${pillScale}" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </defs>
  `
  document.body.appendChild(svg)
}

let mounted = false

/**
 * Initializes adaptive Liquid Glass:
 * - "lite" on mobile/low-spec devices (pure CSS crystal glass, ~0% GPU overhead)
 * - "full" on capable desktops (single-pass SVG displacement + automatic lag fallback)
 */
export function initLiquidGlass() {
  if (mounted || typeof document === 'undefined' || typeof window === 'undefined') return
  mounted = true

  const root = document.documentElement
  const tier = selectGlassTier({
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false,
    coarsePointer: window.matchMedia?.('(pointer: coarse)')?.matches ?? false,
    viewportWidth: window.innerWidth,
    hardwareConcurrency: navigator.hardwareConcurrency,
    deviceMemory: navigator.deviceMemory,
    saveData: navigator.connection?.saveData ?? false,
  })

  root.dataset.glassTier = tier
  if (tier !== 'full') return

  mountSvgFilter()

  // Lightweight runtime safeguard: if sustained slow frames happen during scrolling on a weak
  // integrated GPU, automatically switch to "lite" mode once so the page stays smooth.
  let slowStreak = 0
  let sampling = false
  let lastTs = 0
  let frames = 0

  const downgrade = () => {
    root.dataset.glassTier = 'lite'
    removeSvgFilter()
    window.removeEventListener('scroll', startSample)
  }

  const probe = (now) => {
    if (root.dataset.glassTier !== 'full') {
      sampling = false
      return
    }
    if (lastTs) {
      const dt = now - lastTs
      if (dt > 34) {
        // < ~29fps frame
        slowStreak += 1
        if (slowStreak >= 5) {
          sampling = false
          downgrade()
          return
        }
      } else if (dt < 22) {
        slowStreak = Math.max(0, slowStreak - 1)
      }
    }
    lastTs = now
    frames += 1
    if (frames < 18) {
      requestAnimationFrame(probe)
    } else {
      sampling = false
    }
  }

  const startSample = () => {
    if (sampling || root.dataset.glassTier !== 'full') return
    sampling = true
    lastTs = 0
    frames = 0
    requestAnimationFrame(probe)
  }

  window.addEventListener('scroll', startSample, { passive: true })
}
