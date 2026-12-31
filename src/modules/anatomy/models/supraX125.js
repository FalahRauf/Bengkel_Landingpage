import * as T from 'three'
import { partsForModel } from '../../../data/anatomyCollection.js'
import { around, circle, pi, assembly } from '../../../../tools/anatomy/parts.mjs'
import { skin, slash, line, upholstery, sides } from './panels.js'

const pair = (fn) => [-1, 1].forEach(fn)
const lerp = (a, b, t) => a + (b - a) * t

// Honda Supra X 125 FI CW (Golden Matte Black)
// Blueprint datum matches bodyVariants.js profiles[7] & public/anatomy/collection/07-1920.webp:
//   Scale: 1 unit ≈ 2.4 mm (wheelbase 514 units = 1,235 mm; bar width ~296 units = 709 mm)
//   Axles: front (243, 111) | rear (757, 111) | wheelbase 514 units
//   Wheels: 17-inch CW 5-spoke directional cast aluminum (r = 111, R = 86)
//   Tires: 70/90-17 front (halfW 14.5) | 80/90-17 rear (halfW 17.5)
//   Engine: 124.89 cc SOHC air-cooled PGM-FI horizontal cylinder (NO radiator)
//   Brakes: Front disc (left +Z) | Rear CW disc (right -Z, NO drum)
export const SUPRAX125_MATERIALS = {
  paint: {
    color: 0x26282e,
    metalness: 0.42,
    roughness: 0.42,
    kind: 'mattePaint',
    depth: 0.03,
    coat: 0.3,
    coatRough: 0.34,
  },
  glossBlack: {
    color: 0x121418,
    metalness: 0.34,
    roughness: 0.16,
    kind: 'flake',
    depth: 0.014,
    coat: 0.9,
    coatRough: 0.08,
  },
  matteTrim: {
    color: 0x1b1d22,
    metalness: 0.06,
    roughness: 0.66,
    kind: 'stipplePP',
    depth: 0.24,
  },
  wheelBlack: {
    color: 0x16181c,
    metalness: 0.36,
    roughness: 0.3,
    kind: 'grain',
    depth: 0.05,
    coat: 0.4,
    coatRough: 0.22,
  },
  goldAccent: {
    color: 0xd89e36,
    metalness: 0.78,
    roughness: 0.22,
    kind: 'flake',
    depth: 0.02,
    coat: 0.66,
    coatRough: 0.16,
  },
  accent: {
    color: 0xd89e36,
    metalness: 0.72,
    roughness: 0.25,
    kind: 'flake',
    depth: 0.02,
    coat: 0.62,
  },
  silverTrim: {
    color: 0xc2c8d0,
    metalness: 0.84,
    roughness: 0.24,
    kind: 'brushedMetal',
    depth: 0.08,
    coat: 0.4,
    coatRough: 0.2,
  },
  heatChrome: {
    color: 0xf0f4f8,
    metalness: 0.98,
    roughness: 0.09,
    kind: 'brushedMetal',
    depth: 0.026,
    coat: 0.52,
    coatRough: 0.07,
  },
  engineCast: {
    color: 0x2e3036,
    metalness: 0.58,
    roughness: 0.42,
    kind: 'grain',
    depth: 0.16,
  },
  alloyFin: {
    color: 0xb6bac0,
    metalness: 0.82,
    roughness: 0.34,
    kind: 'grain',
    depth: 0.18,
  },
  seat: {
    color: 0x191a1e,
    metalness: 0,
    roughness: 0.68,
    kind: 'vinyl',
    depth: 0.52,
  },
  thread: {
    color: 0x3b3e46,
    metalness: 0,
    roughness: 0.78,
  },
  black: {
    color: 0x15171c,
    metalness: 0.16,
    roughness: 0.46,
    kind: 'grain',
    depth: 0.12,
  },
  mirror: {
    color: 0xf0f4f8,
    metalness: 1.0,
    roughness: 0.025,
  },
  lens: {
    physical: true,
    color: 0xe6f2fc,
    roughness: 0.05,
    metalness: 0,
    ior: 1.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  },
  redLens: {
    physical: true,
    color: 0xcc0c12,
    roughness: 0.08,
    metalness: 0.1,
    ior: 1.5,
    clearcoat: 0.98,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.88,
    emissive: 0x450202,
    depthWrite: false,
  },
  amberLens: {
    physical: true,
    color: 0xf08c14,
    roughness: 0.11,
    metalness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.9,
    emissive: 0x4d2200,
    depthWrite: false,
  },
  positionGlow: {
    color: 0xfff3d4,
    metalness: 0.1,
    roughness: 0.16,
    coat: 0.72,
    emissive: 0x9c8248,
  },
}

// Create paired Albedo + optional Roughness/Emissive CanvasTexture materials.
// Falls back cleanly to named MeshStandardMaterial inside Node unit tests.
function makeCanvasMaterial(
  name,
  width,
  height,
  drawColor,
  { drawRough = null, drawEmissive = null, matOpts = {}, fallbackColor = 0x26282e } = {},
) {
  if (typeof document === 'undefined') {
    return new T.MeshStandardMaterial({
      name,
      color: fallbackColor,
      metalness: matOpts.metalness ?? 0.35,
      roughness: matOpts.roughness ?? 0.42,
      transparent: !!matOpts.transparent,
      depthWrite: matOpts.depthWrite ?? true,
    })
  }
  const c = document.createElement('canvas')
  c.width = width
  c.height = height
  drawColor(c.getContext('2d'), width, height)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4

  const opts = {
    name,
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    ...matOpts,
  }
  if (drawRough) {
    const rc = document.createElement('canvas')
    rc.width = width
    rc.height = height
    drawRough(rc.getContext('2d'), width, height)
    const roughMap = new T.CanvasTexture(rc)
    roughMap.anisotropy = 4
    opts.roughnessMap = roughMap
  }
  if (drawEmissive) {
    const ec = document.createElement('canvas')
    ec.width = width
    ec.height = height
    drawEmissive(ec.getContext('2d'), width, height)
    const emMap = new T.CanvasTexture(ec)
    emMap.colorSpace = T.SRGBColorSpace
    emMap.anisotropy = 4
    opts.emissive = 0xffffff
    opts.emissiveMap = emMap
    opts.emissiveIntensity = matOpts.emissiveIntensity ?? 0.72
  }
  return new T.MeshStandardMaterial(opts)
}

function addDecal(parent, mat, pos, rot, size, order = 'XYZ') {
  if (!mat) return null
  const mesh = new T.Mesh(new T.PlaneGeometry(size[0], size[1]), mat)
  mesh.position.set(...pos)
  mesh.rotation.order = order
  mesh.rotation.set(...rot)
  parent.add(mesh)
  return mesh
}

// Sample a conformal graphic mesh directly on an existing `skin()` panel's
// exact mathematical surface `at(u, v, d, offset)` so it NEVER floats or clips.
// Guarantees outward triangle winding and readable left-to-right text on BOTH sides.
function addSkinDecal(parent, mat, at, u0, u1, v0, v1, d, offset = 2.4, rows = 20, cols = 8) {
  if (!mat) return null
  const pts = Array.from({ length: rows + 1 }, (_, i) => {
    const u = lerp(u0, u1, i / rows)
    return Array.from({ length: cols + 1 }, (_, j) => {
      const v = lerp(v0, v1, j / cols)
      return new T.Vector3(...at(u, v, d, offset))
    })
  })
  const hint = new T.Vector3(0, 0, d)
  let dotSum = 0
  const du = new T.Vector3(),
    dv = new T.Vector3(),
    fn = new T.Vector3()
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      du.subVectors(pts[i + 1][j], pts[i][j])
      dv.subVectors(pts[i][j + 1], pts[i][j])
      dotSum += fn.crossVectors(du, dv).dot(hint)
    }
  const flip = dotSum < 0
  const pos = [],
    uv = [],
    ix = []
  for (let i = 0; i <= rows; i++) {
    const tU = i / rows
    // On +Z (left side, bike facing left), front (u=0) is screen-LEFT and rear (u=1) is screen-RIGHT!
    // On -Z (right side, bike facing right), rear (u=1) is screen-LEFT and front (u=0) is screen-RIGHT!
    const texU = d > 0 ? tU : 1 - tU
    for (let j = 0; j <= cols; j++) {
      const tV = j / cols
      const pt = pts[i][j]
      pos.push(pt.x, pt.y, pt.z)
      uv.push(texU, 1 - tV)
      if (i && j) {
        const k = i * (cols + 1) + j
        if (!flip) ix.push(k - cols - 2, k, k - 1, k - cols - 2, k - cols - 1, k)
        else ix.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, mat)
  parent.add(mesh)
  return mesh
}

function drawHondaWing(ctx, cx, cy, scale, color = '#f0f2f4') {
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(scale, scale)
  ctx.fillStyle = color
  const feathers = [
    [-26, -18, 28, -2, 24, 5, -18, -9],
    [-21, -7, 24, 6, 18, 12, -13, 0],
    [-16, 4, 18, 13, 12, 18, -9, 9],
  ]
  for (const [x1, y1, x2, y2, x3, y3, x4, y4] of feathers) {
    ctx.beginPath()
    ctx.moveTo(x1, y1)
    ctx.lineTo(x2, y2)
    ctx.lineTo(x3, y3)
    ctx.lineTo(x4, y4)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

// ---------------------------------------------------------------------------
// 1. PROCEDURAL LIVERY, INSTRUMENT & BADGE TEXTURES (Golden Matte Black CW)
// ---------------------------------------------------------------------------
function makeSupraTextures() {
  // Tail fairing decal: texU=0 is FRONT (lower-left on +Z), texU=1 is REAR (upper-right on +Z).
  // Both left (+Z) and right (-Z) receive identical upright left-to-right typography!
  const drawTailGraphic = (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    // Halftone grey diagonal speed ribbon sweeping front-low to rear-high
    ctx.fillStyle = '#686e7a'
    ctx.beginPath()
    ctx.moveTo(w * 0.04, h * 0.86)
    ctx.lineTo(w * 0.96, h * 0.14)
    ctx.lineTo(w * 0.98, h * 0.25)
    ctx.lineTo(w * 0.12, h * 0.94)
    ctx.closePath()
    ctx.fill()

    // Crisp pearl-white diagonal slash
    const wg = ctx.createLinearGradient(0, h, w, 0)
    wg.addColorStop(0, '#eef1f4')
    wg.addColorStop(0.55, '#d2d7de')
    wg.addColorStop(1, '#f4f6f8')
    ctx.fillStyle = wg
    ctx.beginPath()
    ctx.moveTo(w * 0.12, h * 0.72)
    ctx.lineTo(w * 0.92, h * 0.18)
    ctx.lineTo(w * 0.95, h * 0.3)
    ctx.lineTo(w * 0.22, h * 0.8)
    ctx.closePath()
    ctx.fill()

    // Metallic gold main spear ribbon
    const gg = ctx.createLinearGradient(0, h * 0.85, w, h * 0.2)
    gg.addColorStop(0, '#b67b1f')
    gg.addColorStop(0.5, '#d89d34')
    gg.addColorStop(1, '#f0cb72')
    ctx.fillStyle = gg
    ctx.beginPath()
    ctx.moveTo(w * 0.06, h * 0.86)
    ctx.lineTo(w * 0.96, h * 0.28)
    ctx.lineTo(w * 0.98, h * 0.38)
    ctx.lineTo(w * 0.1, h * 0.95)
    ctx.closePath()
    ctx.fill()

    // Crisp italic "SUPRA X" typography centered cleanly on the visible rear flank
    ctx.save()
    ctx.translate(w * 0.64, h * 0.48)
    ctx.rotate(-0.14)
    ctx.transform(1, 0, -0.22, 1, 0, 0)
    ctx.font = 'italic 900 44px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 6
    ctx.strokeStyle = '#14161b'
    ctx.strokeText('SUPRA', -22, 0)
    ctx.fillStyle = '#f4f6f8'
    ctx.fillText('SUPRA', -22, 0)
    ctx.font = 'italic 900 58px Arial, sans-serif'
    ctx.strokeText('X', 74, 2)
    ctx.fillStyle = '#e2a93f'
    ctx.fillText('X', 74, 2)
    ctx.restore()

    // "PGM-FI" lower front badge
    ctx.save()
    ctx.translate(w * 0.16, h * 0.8)
    ctx.rotate(-0.12)
    ctx.font = 'italic 800 22px Arial, sans-serif'
    ctx.fillStyle = '#e7bb5a'
    ctx.fillText('PGM-FI', 0, 0)
    ctx.restore()
  }

  const tailRough = (ctx, w, h) => {
    ctx.fillStyle = 'rgb(196,196,196)'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = 'rgb(74,74,74)'
    ctx.fillRect(0, h * 0.14, w, h * 0.8)
  }

  const tailLiveryL = makeCanvasMaterial('supraTailLiveryL', 512, 200, drawTailGraphic, {
    drawRough: tailRough,
    matOpts: { metalness: 0.45, roughness: 0.52, side: T.DoubleSide },
    fallbackColor: 0xd89e36,
  })
  // On -Z (right side), canvas LEFT is REAR (u=1) and canvas RIGHT is FRONT (u=0), so mirror stripe sweep only!
  const tailLiveryR = makeCanvasMaterial(
    'supraTailLiveryR',
    512,
    200,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#686e7a'
      ctx.beginPath()
      ctx.moveTo(w * 0.96, h * 0.86)
      ctx.lineTo(w * 0.04, h * 0.14)
      ctx.lineTo(w * 0.02, h * 0.25)
      ctx.lineTo(w * 0.88, h * 0.94)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#eef1f4'
      ctx.beginPath()
      ctx.moveTo(w * 0.88, h * 0.72)
      ctx.lineTo(w * 0.08, h * 0.18)
      ctx.lineTo(w * 0.05, h * 0.3)
      ctx.lineTo(w * 0.78, h * 0.8)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#d89d34'
      ctx.beginPath()
      ctx.moveTo(w * 0.94, h * 0.86)
      ctx.lineTo(w * 0.04, h * 0.28)
      ctx.lineTo(w * 0.02, h * 0.38)
      ctx.lineTo(w * 0.9, h * 0.95)
      ctx.closePath()
      ctx.fill()
      ctx.save()
      ctx.translate(w * 0.36, h * 0.48)
      ctx.rotate(0.14)
      ctx.transform(1, 0, -0.22, 1, 0, 0)
      ctx.font = 'italic 900 44px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = 6
      ctx.strokeStyle = '#14161b'
      ctx.strokeText('SUPRA', -22, 0)
      ctx.fillStyle = '#f4f6f8'
      ctx.fillText('SUPRA', -22, 0)
      ctx.font = 'italic 900 58px Arial, sans-serif'
      ctx.strokeText('X', 74, 2)
      ctx.fillStyle = '#e2a93f'
      ctx.fillText('X', 74, 2)
      ctx.restore()
      ctx.save()
      ctx.translate(w * 0.72, h * 0.8)
      ctx.rotate(0.12)
      ctx.font = 'italic 800 22px Arial, sans-serif'
      ctx.fillStyle = '#e7bb5a'
      ctx.fillText('PGM-FI', 0, 0)
      ctx.restore()
    },
    {
      drawRough: tailRough,
      matOpts: { metalness: 0.45, roughness: 0.52, side: T.DoubleSide },
      fallbackColor: 0xd89e36,
    },
  )

  // Front apron cheek Honda Wing + "HONDA" + "125" emblem
  const drawFrontCheek = (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h)
    drawHondaWing(ctx, w * 0.5, h * 0.24, 1.55, '#f2f4f6')
    ctx.fillStyle = '#f2f4f6'
    ctx.font = 'bold 34px Arial, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('HONDA', w * 0.5, h * 0.45)
    ctx.font = 'italic 900 50px Arial, sans-serif'
    ctx.strokeStyle = '#14161b'
    ctx.lineWidth = 5
    ctx.strokeText('125', w * 0.52, h * 0.76)
    ctx.fillStyle = '#e2a93f'
    ctx.fillText('125', w * 0.52, h * 0.76)
  }
  const frontCheek = makeCanvasMaterial('supraFrontCheek', 256, 224, drawFrontCheek, {
    matOpts: { metalness: 0.42, roughness: 0.28, side: T.DoubleSide },
    fallbackColor: 0xf2f4f6,
  })

  // Modern Panel Meter cockpit dial (paired Albedo + Emissive)
  const panelDraw = (ctx, w, h, emissive = false) => {
    ctx.fillStyle = emissive ? '#000000' : '#0f1419'
    ctx.fillRect(0, 0, w, h)
    const cx = w * 0.5,
      cy = h * 0.55,
      R = h * 0.34
    if (!emissive) {
      ctx.fillStyle = '#181e26'
      ctx.beginPath()
      ctx.arc(cx, cy, R + 12, 0, pi * 2)
      ctx.fill()
    }
    ctx.strokeStyle = emissive ? '#2fa8c9' : '#35bde0'
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.arc(cx, cy, R * 0.74, pi * 0.8, pi * 2.2)
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let i = 0; i <= 8; i++) {
      const a = lerp(pi * 0.78, pi * 2.22, i / 8)
      ctx.strokeStyle = i >= 7 ? '#ee5a42' : '#eef5fa'
      ctx.lineWidth = 3.5
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(a) * R * 0.82, cy + Math.sin(a) * R * 0.82)
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R)
      ctx.stroke()
      ctx.fillStyle = i >= 7 ? '#ff6950' : '#f0f5f9'
      ctx.font = 'bold 21px Arial, sans-serif'
      ctx.fillText(String(i * 20), cx + Math.cos(a) * R * 0.61, cy + Math.sin(a) * R * 0.61)
    }
    if (!emissive) {
      ctx.fillStyle = '#070a0d'
      ctx.fillRect(cx - 46, cy - 42, 92, 24)
      ctx.strokeStyle = '#536270'
      ctx.lineWidth = 2
      ctx.strokeRect(cx - 46, cy - 42, 92, 24)
    }
    ctx.fillStyle = '#f6fbff'
    ctx.font = 'bold 17px monospace'
    ctx.fillText('00012', cx, cy - 29)
    ctx.fillStyle = '#8ccbe0'
    ctx.font = 'italic bold 16px Arial, sans-serif'
    ctx.fillText('PGM-FI', cx, cy + 44)
    ctx.fillStyle = '#d4dde4'
    ctx.font = 'bold 15px Arial, sans-serif'
    ctx.fillText('km/h', cx, cy + 68)
    ctx.strokeStyle = '#ff4b36'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx - R * 0.56, cy + R * 0.34)
    ctx.stroke()
    ctx.fillStyle = '#323840'
    ctx.beginPath()
    ctx.arc(cx, cy, 12, 0, pi * 2)
    ctx.fill()
    // Fuel gauge
    ctx.strokeStyle = '#eff5fa'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.arc(w * 0.27, cy + 4, 88, pi * 0.85, pi * 1.18)
    ctx.stroke()
    ctx.strokeStyle = '#ee3c2f'
    ctx.beginPath()
    ctx.arc(w * 0.27, cy + 4, 88, pi * 0.85, pi * 0.94)
    ctx.stroke()
    ctx.fillStyle = '#f2f6fa'
    ctx.font = 'bold 20px Arial, sans-serif'
    ctx.fillText('F', w * 0.13, cy - 56)
    ctx.fillStyle = '#ff4b36'
    ctx.fillText('E', w * 0.11, cy + 56)
    // Gear position stack 4-3-2-1-N
    const gears = [
      ['4', '#f2a222'],
      ['3', '#f2a222'],
      ['2', '#f2a222'],
      ['1', '#f2a222'],
      ['N', '#31cf65'],
    ]
    gears.forEach(([label, col], idx) => {
      const gy = cy - 78 + idx * 36
      const gx = w * 0.82 + idx * 2
      ctx.fillStyle = col
      ctx.beginPath()
      ctx.moveTo(gx - 20, gy - 12)
      ctx.lineTo(gx + 22, gy - 14)
      ctx.lineTo(gx + 18, gy + 12)
      ctx.lineTo(gx - 22, gy + 14)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#11161b'
      ctx.font = 'bold 20px Arial, sans-serif'
      ctx.fillText(label, gx, gy + 1)
    })
    ctx.fillStyle = '#29d164'
    for (const s of [-1, 1]) {
      const tx = cx + s * 102,
        ty = cy - 98
      ctx.beginPath()
      ctx.moveTo(tx + s * 18, ty)
      ctx.lineTo(tx - s * 4, ty - 14)
      ctx.lineTo(tx - s * 4, ty + 14)
      ctx.closePath()
      ctx.fill()
    }
    ctx.fillStyle = '#2b8cff'
    ctx.fillRect(cx - 58, cy + 92, 34, 22)
    ctx.fillStyle = '#f2b129'
    ctx.fillRect(cx + 24, cy + 92, 34, 22)
  }

  const panelMeter = makeCanvasMaterial(
    'supraPanelMeter',
    512,
    384,
    (ctx, w, h) => panelDraw(ctx, w, h, false),
    {
      drawEmissive: (ctx, w, h) => panelDraw(ctx, w, h, true),
      matOpts: { metalness: 0.12, roughness: 0.24, transparent: false, depthWrite: true, emissiveIntensity: 0.72 },
      fallbackColor: 0x18212b,
    },
  )

  const badgeHonda = makeCanvasMaterial(
    'supraHondaBadge',
    256,
    64,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      drawHondaWing(ctx, 44, h * 0.48, 0.95, '#f0f2f4')
      ctx.fillStyle = '#f0f2f4'
      ctx.font = 'bold 34px Arial, sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText('HONDA', 82, h * 0.52)
    },
    { matOpts: { metalness: 0.35, roughness: 0.32, side: T.DoubleSide }, fallbackColor: 0xeceef0 },
  )

  const badgeHondaText = makeCanvasMaterial(
    'supraHondaText',
    220,
    48,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#f0f2f4'
      ctx.font = 'bold 30px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('HONDA', w / 2, h / 2)
    },
    { matOpts: { metalness: 0.35, roughness: 0.32, side: T.DoubleSide }, fallbackColor: 0xeceef0 },
  )

  const crankcaseLogo = makeCanvasMaterial(
    'supraCaseLogo',
    192,
    64,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#9aa0aa'
      ctx.font = 'bold 34px Arial, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('HONDA', w / 2, h / 2)
    },
    { matOpts: { metalness: 0.65, roughness: 0.35, side: T.DoubleSide }, fallbackColor: 0x767c86 },
  )

  return { tailLiveryL, tailLiveryR, frontCheek, panelMeter, badgeHonda, badgeHondaText, crankcaseLogo }
}

// ---------------------------------------------------------------------------
// 2. WHEELS, 17" DIRECTIONAL 5-SPOKE CW RIMS, DRILLED FRONT/REAR DISCS & FORKS
// ---------------------------------------------------------------------------
function buildDrilledDisc(w, disc, x, y, z, rad, lite, carriers = 5) {
  const outer = new T.Shape()
  outer.absarc(0, 0, rad, 0, pi * 2, false)
  const inner = new T.Path()
  inner.absarc(0, 0, rad - 13, 0, pi * 2, true)
  outer.holes.push(inner)
  const holes = lite ? 12 : 20
  around(holes, (a, i) => {
    const h = new T.Path()
    const hr = i % 2 ? rad - 4.8 : rad - 8.6
    h.absarc(Math.cos(a) * hr, Math.sin(a) * hr, 1.85, 0, pi * 2, true)
    outer.holes.push(h)
  })
  const geo = new T.ExtrudeGeometry(outer, { depth: 2.5, bevelEnabled: false, curveSegments: lite ? 14 : 24 })
  const rotor = w.put(disc, 'steel', geo)
  rotor.position.set(x, y, z - 1.25)
  w.ring(disc, 'heatChrome', [x, y, z + (z >= 0 ? 1.3 : -1.3)], rad - 0.6, 0.38)
  w.annulus(disc, 'engineCast', [x, y, z], 20, 10, 3.4)
  around(carriers, (a) => {
    w.tube(disc, 'engineCast', circle(x, y, 14, a, z), circle(x, y, rad - 12.5, a + 0.34, z), 2.7)
    w.bolt(disc, circle(x, y, 13.5, a, z + (z >= 0 ? 2.1 : -2.1)), 1.9)
  })
}

function buildRunningGear(w, part) {
  const { lite, box, oval, cyl, ring, tube, plate, annulus, curve, bolt, panel } = w
  const axle = 111
  const R = 86 // 17" CW cast aluminum wheel (r=111 - 25 = 86)

  for (const front of [true, false]) {
    const x = front ? 243 : 757
    const r = axle
    const width = front ? 14.5 : 17.5
    const tyre = part(front ? 'tire' : 'rearTire', front ? 0 : 3)
    const rim = part(front ? 'rim' : 'rearRim', front ? 0 : 3)
    const circleAt = (a, rad, z) => circle(x, r, rad, a, z)

    w.tyre(tyre, x, r, width)
    pair((d) => {
      const z = width * d
      for (const rad of [r - 25, r - 23, r - 11]) ring(tyre, 'rubber', [x, r, z * 0.947], rad, 0.5)
      ring(rim, 'wheelBlack', [x, r, z * 0.82], R, 2.05)
      ring(rim, 'wheelBlack', [x, r, z * 0.77], R - 4, 1.65)
      around(lite ? 28 : 44, (a, i) => {
        const tilt = d * (i % 2 ? 0.15 : 0.085)
        const coords = [
          [0.5, r - 0.65, 0],
          [0.61, r - 0.39, 0.51],
          [0.72, r - 2, 0.79],
          [1, r - 6, 0.92],
          [1.04, r - 10, 0.98],
        ]
        curve(
          tyre,
          'recess',
          coords.map(([k, rad, wz]) => circleAt(a + k * tilt, rad, z * wz)),
          i % 2 ? 0.86 : 0.64,
          7,
        )
      })
    })
    cyl(rim, 'black', [x, r - R + 5.5, 2], 1.7, 6.5, 'y', 8)
    cyl(rim, 'heatChrome', [x, r - R + 9, 2], 1.7, 1.8, 'y', 8)
    annulus(rim, 'wheelBlack', [x, r, 0], R, R - 4.8, width * 1.48)
    cyl(rim, 'wheelBlack', [x, r, 0], 15, 26)
    cyl(rim, 'dark', [x, r, 0], 10, 32)

    // Iconic Supra X 125 CW directional 5-spoke blades with trailing offset rib
    around(5, (a) => {
      const g = assembly(rim, '', [x, r, 0])
      g.rotation.z = a
      plate(
        g,
        'wheelBlack',
        [
          [11, -6.2],
          [32, -4.4],
          [R - 4, 11.2],
          [R - 4, 18.2],
          [42, 4.2],
          [11, 6.0],
        ],
        0,
        7.4,
        1.15,
      )
      tube(g, 'matteTrim', [18, -2.5, 3.8], [R - 6, 13.0, 3.6], 1.35)
      tube(g, 'matteTrim', [18, -2.5, -3.8], [R - 6, 13.0, -3.6], 1.35)
    })

    if (front) {
      // Front disc brake on LEFT (+Z = 19) matching 07-1920.webp & Zone 0 explosion
      const rad = 49
      const z = 19
      const disc = part('disc', 0)
      buildDrilledDisc(w, disc, x, r, z, rad, lite, 5)

      const bearing = part('bearing', 0)
      annulus(bearing, 'chrome', [x, r, 20], 11, 5, 4.5)
      around(8, (a) => oval(bearing, 'steel', circleAt(a, 8.2, 20), [1.2, 1.2, 1.2]))

      const cal = part('caliper', 0),
        pads = part('pads', 0)
      box(cal, 'engineCast', [x + rad - 7, r + 4, 25], [16, 30, 11], 0.18, 0.24)
      for (const h of [-7, 7]) {
        cyl(cal, 'dark', [x + rad - 7, r + 4 + h, 31], 5.2, 4.4)
        bolt(cal, [x + rad - 7, r + 4 + h, 34], 1.9)
        box(pads, 'copper', [x + rad - 6, r + 4, 19 + h * 0.41], [10, 24, 2], 0.18, 0.2)
      }
      curve(
        part('fork', 0),
        'rubber',
        [
          [x + rad - 5, r + 9, 27],
          [x + rad - 2, r + 44, 28],
          [x + 48, r + 67, 25],
          [331, 298, 26],
          [380, 403, 28],
        ],
        1.35,
      )
    } else {
      // Rear CW disc brake strictly on RIGHT (-Z = -19), opposite left drive chain
      const rearDisc = part('rearDisc', 3)
      buildDrilledDisc(w, rearDisc, x, r, -19, 41, lite, 4)
      box(rearDisc, 'engineCast', [x - 22, r + 26, -24], [17, 21, 10], 0.42, 0.2)
      bolt(rearDisc, [x - 22, r + 26, -30], 1.9)
      box(rearDisc, 'copper', [x - 22, r + 25, -19], [10, 14, 2.8], 0.42, 0.06)
    }
  }

  // Telescopic front forks (tightly flanking slim 70/90-17 front wheel, ±25)
  const fork = part('fork', 0)
  pair((d) => {
    const z = d * 25
    tube(fork, 'heatChrome', [243, axle, z], [366, 360, z], 5.5)
    tube(fork, 'paint', [240, axle - 7, z], [284, axle + 87, z], 8.2)
    tube(fork, 'matteTrim', [283, axle + 85, z], [287, axle + 94, z], 8.8)
    cyl(fork, 'alloy', [243, axle, z], 9.2, 16)
    cyl(fork, 'chrome', [243, axle, z * 1.38], 5.5, 4.5, 'z', 6)
  })
  // Sleek tire-hugging aerodynamic beak front fender (max halfW 23)
  const fender = part('mudguard', 0)
  panel(
    fender,
    'paint',
    [
      [138, axle + 86, 0.5, 0.5],
      [168, axle + 100, 4.5, 14],
      [210, axle + 114, 11, 22],
      [252, axle + 118, 15, 23],
      [289, axle + 112, 13, 21],
      [316, axle + 91, 10, 18],
      [328, axle + 72, 0.5, 0.5],
    ],
    0.78,
  )
  pair((d) => {
    curve(
      fender,
      'goldAccent',
      [
        [154, axle + 93, d * 10],
        [206, axle + 110, d * 20],
        [264, axle + 113, d * 23.5],
      ],
      1.1,
      14,
    )
    curve(
      fender,
      'stripe',
      [
        [164, axle + 97, d * 12],
        [210, axle + 113, d * 21],
        [262, axle + 116, d * 24],
      ],
      0.7,
      14,
    )
  })

  // Underbone tubular backbone frame (Zone 1, slim ±38)
  const frame = part('chassis', 1)
  tube(frame, 'dark', [331, 287, 0], [392, 397, 0], 13)
  pair((d) => {
    const k = d * 38
    curve(
      frame,
      'black',
      [
        [352, 332, 0],
        [396, 238, k],
        [473, 202, k],
        [552, 194, k],
        [578, 125, k],
      ],
      11.5,
    )
    tube(frame, 'black', [565, 173, k], [745, 273, k], 8)
    tube(frame, 'black', [564, 219, k], [745, 273, k], 8)
    tube(frame, 'dark', [587, 122, k], [561, 204, k], 9.5)
    tube(frame, 'black', [566, 125, 0], [566, 125, k], 11)
    tube(frame, 'black', [568, 225, 0], [568, 225, 36 * d], 9.5)
  })
}

// ---------------------------------------------------------------------------
// 3. SLIM BLUEPRINT BODYWORK, HIGH OWL HEADLAMP, UNIFIED V-NOSE & SMOOTH SEAT
// ---------------------------------------------------------------------------
function buildBodywork(w, part, tex) {
  const { panel, loftRings, sheetShell, curve, tube, oval, box, cyl, ring } = w
  const t = 329,
    e = 838,
    barH = 400

  // --- A. SLIM REAR BODY WEDGE FAIRING (Zone 2) & CONFORMAL SUPRA X LIVERY ---
  // Inner matte-black liner trimmed STRICTLY ABOVE the outer side wedge lower edge (zero bulge!)
  const fairing = part('fairing', 2)
  panel(
    fairing,
    'matteTrim',
    [
      [482, 232, 1, 2],
      [500, 238, 16, 40],
      [552, 232, 20, 48],
      [623, 238, 20, 50],
      [712, 264, 17, 48],
      [781, 292, 14, 42],
      [808, 306, 11, 34],
      [832, 312, 2, 2],
    ],
    0.62,
  )
  const side = skin(
    w,
    fairing,
    'paint',
    [
      [464, 206, 44, 463, 192, 42],
      [514, 250, 54, 520, 198, 49],
      [594, 264, 59, 580, 206, 54],
      [702, 286, 58, 664, 230, 52],
      [786, 308, 48, 754, 266, 46],
      [825, 319, 34, 818, 298, 34],
    ],
    6,
  )
  // Signature Golden Matte Black CW taut diagonal speed slashes + recessed shutline
  slash(w, fairing, 'black', side, [
    [0.14, 0.56, 0.62],
    [0.54, 0.42, 0.78],
    [0.95, 0.08, 0.14],
  ])
  slash(
    w,
    fairing,
    'goldAccent',
    side,
    [
      [0.06, 0.50, 0.54],
      [0.52, 0.38, 0.48],
      [0.95, 0.09, 0.15],
    ],
    1.5,
  )
  slash(
    w,
    fairing,
    'stripe',
    side,
    [
      [0.09, 0.43, 0.46],
      [0.52, 0.31, 0.37],
      [0.92, 0.07, 0.11],
    ],
    1.35,
  )
  line(
    w,
    fairing,
    'black',
    side,
    [
      [0.08, 0.045],
      [0.35, 0.032],
      [0.65, 0.032],
      [0.96, 0.035],
    ],
    1.0,
  )
  // Conformal SUPRA X + PGM-FI graphics sampled on exact `side()` surface
  for (const d of sides) {
    addSkinDecal(
      fairing,
      d > 0 ? tex.tailLiveryL : tex.tailLiveryR,
      side,
      0.14,
      0.95,
      0.04,
      0.72,
      d,
      2.2,
      22,
      8,
    )
  }

  // --- B. SMOOTH MONOTONIC TWO-PERSON SEAT (Zone 1, flush onto fairing, zero camel-hump!) ---
  const seat = part('saddle', 1)
  panel(
    seat,
    'matteTrim',
    [
      [494, 254, 1, 2],
      [520, 258, 9, 44],
      [576, 261, 12, 54],
      [635, 268, 12, 56],
      [698, 280, 12, 56],
      [760, 294, 10, 50],
      [804, 304, 1, 2],
    ],
    0.7,
  )
  upholstery(
    w,
    seat,
    [
      [492, 266, 1, 1],
      [506, 272, 16, 36],
      [525, 275, 20, 50],
      [585, 277, 21, 56],
      [635, 284, 21.5, 58],
      [690, 296, 21, 57],
      [748, 309, 19.5, 52],
      [792, 316, 14.5, 42],
      [810, 314, 1, 2],
    ],
    null,
  )

  // --- C. AERODYNAMIC GRAB RAIL, SHARP LED TAILLIGHT & REAR MUDGUARD (Zone 3) ---
  const light = part('tail', 3)
  panel(
    light,
    'black',
    [
      [e - 90, t - 48, 1, 2],
      [e - 54, t - 36, 13, 44],
      [e - 8, t - 20, 11, 32],
      [e + 11, t - 16, 1, 2],
    ],
    0.64,
  )
  panel(
    light,
    'red',
    [
      [e - 42, t - 33, 1, 3],
      [e - 24, t - 27, 6.5, 41],
      [e + 6, t - 18, 8, 30],
      [e + 13, t - 14, 1, 2],
    ],
    0.68,
  )
  const flap = part('flap', 3)
  for (const d of sides) {
    // Central ruby LED tail lens
    curve(
      light,
      'redLens',
      [
        [e - 38, t - 33, 42 * d],
        [e - 12, t - 25, 40 * d],
        [e + 7, t - 17, 24 * d],
        [e + 9, t - 16, 0],
      ],
      3.8,
    )
    // Gloss-black aerodynamic rear grab rail hugging tightly above slim tail cowl
    curve(
      light,
      'glossBlack',
      [
        [e - 118, t - 24, 52 * d],
        [e - 58, t - 9, 53 * d],
        [e - 12, t + 1, 36 * d],
        [e - 3, t + 3, 0],
      ],
      5.0,
    )
    // Swept clear rear winker lens + amber bulb integrated into tail tip
    oval(light, 'lens', [e - 18, t - 21, 44 * d], [13, 6.8, 7.5], [0, d * 0.25, 0.22])
    oval(light, 'amberLens', [e - 16, t - 21, 44 * d], [8.5, 4.6, 5.5])
    // Fender brace + rear mudguard stay
    tube(flap, 'matteTrim', [e - 52, t - 46, d * 20], [e + 9, t - 88, d * 12], 5.2)
  }
  addDecal(light, tex.badgeHondaText, [e + 15, t - 42, 0], [0, pi / 2, -0.35], [26, 6.5], 'YXZ')
  panel(
    flap,
    'matteTrim',
    [
      [e - 80, t - 52, 0.5, 2],
      [e - 38, t - 56, 12, 24],
      [e + 8, t - 83, 12, 21],
      [e + 42, t - 136, 9, 21],
      [e + 70, t - 175, 1, 17],
    ],
    0.67,
  )
  box(flap, 'dark', [e + 41, t - 123, 0], [6.5, 48, 72], 0.62, 0.12)
  box(flap, 'red', [e + 56, t - 149, 0], [5.5, 7, 30], 0.62, 0.12)

  // --- D. SLEEK HANDLEBAR COWL ("BATOK STANG"), HIGH FLUSH OWL HEADLAMP & MIRRORS (Zone 0) ---
  const bar = part('bars', 0)
  tube(bar, 'black', [357, 344, 0], [385, barH - 2, 0], 11.5)
  // One unified slim matte-black rear/lower cowl housing (halfW <= 54)
  panel(
    bar,
    'matteTrim',
    [
      [320, barH - 2, 1, 4],
      [338, barH + 2, 13, 44],
      [362, barH + 5, 19, 54],
      [386, barH + 4, 20, 52],
      [406, barH, 14, 42],
      [414, barH - 5, 2, 4],
    ],
    0.68,
  )
  // Thin flush gloss-black top visor brow with HONDA micro-logo (no triple-stacked blobs!)
  panel(
    bar,
    'glossBlack',
    [
      [324, barH + 13, 1, 2],
      [344, barH + 21, 7, 34],
      [372, barH + 23, 8, 42],
      [394, barH + 18, 4, 32],
      [401, barH + 14, 1, 2],
    ],
    0.64,
  )
  addDecal(bar, tex.badgeHondaText, [336, barH + 21, 0], [-0.42, -pi / 2, 0], [26, 6.2], 'YXZ')

  // Integrated matte-silver V-bezel cockpit & emissive Modern Panel Meter
  const gauge = w.assembly(bar, '', [392, barH + 13, 0])
  gauge.rotation.z = -0.62
  oval(gauge, 'silverTrim', [0, 0, 0], [28, 9, 44])
  oval(gauge, 'black', [0, 4, 0], [24, 7, 40])
  addDecal(gauge, tex.panelMeter, [0, 12.2, 0], [-pi / 2, 0, -pi / 2], [68, 38], 'YXZ')

  // Slimmed handlebars extending cleanly past cowl (bar width ±134–144, mirrors ±125)
  for (const d of sides) {
    curve(
      bar,
      'dark',
      [
        [380, barH - 8, 0],
        [379, barH - 6, 46 * d],
        [394, barH, 84 * d],
        [410, barH, 136 * d],
      ],
      4.6,
    )
    cyl(bar, 'rubber', [410, barH, 120 * d], 7.4, 48)
    for (let i = 0; i < 11; i++)
      ring(bar, 'black', [410, barH, (101 + 4 * i) * d], 7.4, 0.54, 'z', w.lite ? 12 : 22)
    cyl(bar, 'dark', [410, barH, 146 * d], 7.2, 6.5)
    box(bar, 'matteTrim', [397, barH, 84 * d], [22, 24, 20], 0.3, 0.24)
    box(bar, d === 1 ? 'dark' : 'red', [407, barH + 4.5, 86 * d], [5.5, 8, 11], 0.3, 0.12)
    curve(
      bar,
      'heatChrome',
      [
        [380, barH - 6, 78 * d],
        [379, barH - 6, 94 * d],
        [391, barH - 8, 124 * d],
        [397, barH - 9, 140 * d],
      ],
      2.3,
    )
    oval(bar, 'alloy', [397, barH - 9, 140 * d], [2.8, 2.8, 2.8])
    curve(
      bar,
      'black',
      [
        [387, barH + 3, 78 * d],
        [388, barH + 26, 86 * d],
        [396, barH + 54, 110 * d],
        [400, barH + 68, 124 * d],
      ],
      2.35,
    )
    tube(bar, 'dark', [387, barH + 3, 78 * d], [388, barH + 23, 84 * d], 3.6)
    // Compact angular-teardrop mirror housing with true mirror glass
    const mirror = w.assembly(bar, '', [400, barH + 73, 125 * d])
    mirror.rotation.order = 'YXZ'
    mirror.rotation.set(0.04, pi / 2 - 0.26 * d, -0.22 * d)
    const outline = [
      [-23, -7],
      [-15, -12.5],
      [13, -13.5],
      [22, -2.5],
      [18, 10.5],
      [-7, 14],
      [-21, 9.5],
    ]
    w.plate(mirror, 'matteTrim', outline, 0, 5.8, 2.2)
    w.plate(
      mirror,
      'mirror',
      outline.map(([x, y]) => [x * 0.92, y * 0.9]),
      4.6,
      1.0,
      0.5,
    )
    curve(
      bar,
      'rubber',
      [
        [384, barH - 8, 80 * d],
        [358, barH - 26, 62 * d],
        [349, 337, 22 * d],
        [362, 279, 22 * d],
      ],
      1.6,
    )
  }

  // --- E. UNIFIED SLIM V-NOSE APRON, HIGH OWL HEADLAMP, FLUSH CHEEK WINKERS & LEGSHIELD ---
  const apron = part('apron', 1)
  const deck = part('deck', 1)
  const lamp = part('headlight', 0)

  // Solid matte-black inner steering-stem shroud (tucked behind painted nose, no gap!)
  panel(
    apron,
    'matteTrim',
    [
      [330, 248, 1, 2],
      [338, 274, 24, 38],
      [348, 308, 28, 44],
      [360, 344, 26, 43],
      [372, 376, 20, 38],
      [382, 396, 1, 2],
    ],
    0.66,
    true,
  )

  // ONE unified continuous painted V-profile front apron (loftRings, zero stacked shells!)
  const apronSection = (y, xFront, xMid, xRear, wMid, wRear, wIn = 0) => [
    [xFront, y, 0],
    [xFront + 6, y, wMid * 0.34],
    [xMid, y, wMid * 0.8],
    [xMid + 7, y, wMid],
    [xRear - 6, y, wRear],
    [xRear, y, wIn],
    [xRear, y, -wIn],
    [xRear - 6, y, -wRear],
    [xMid + 7, y, -wMid],
    [xMid, y, -wMid * 0.8],
    [xFront + 6, y, -wMid * 0.34],
  ]
  loftRings(
    apron,
    'paint',
    [
      apronSection(266, 262, 278, 326, 16, 18, 8),
      apronSection(286, 270, 294, 344, 36, 42, 22),
      apronSection(308, 284, 314, 362, 50, 54, 32),
      apronSection(332, 304, 330, 376, 51, 52, 30),
      apronSection(354, 328, 346, 384, 42, 44, 24),
      apronSection(374, 350, 362, 390, 32, 36, 18),
    ],
    { closedCap: true, stepsPerSpan: 5, arcUV: true },
  )
  // Clean crisp V-beak gold + pearl-white accent lines snapped strictly onto apron loft surface
  for (const d of sides) {
    curve(
      apron,
      'goldAccent',
      [
        [294, 286, 29.4 * d],
        [314, 308, 40.6 * d],
        [330, 332, 41.4 * d],
        [346, 354, 34.2 * d],
      ],
      0.85,
      16,
    )
    curve(
      apron,
      'stripe',
      [
        [299, 286, 34.2 * d],
        [319, 308, 47.0 * d],
        [335, 332, 47.8 * d],
      ],
      0.58,
      14,
    )
  }
  // Front license plate bracket + white HONDA wing emblem flush on upper nose slope
  box(apron, 'matteTrim', [304, 326, 0], [4.5, 17, 46], 0.68, 0.14)
  addDecal(apron, tex.badgeHonda, [299.5, 328.5, 0], [-0.72, -pi / 2, 0], [38, 9.5], 'YXZ')

  // --- SINGLE HIGH-MOUNTED FLUSH OWL HEADLAMP (Zone 0, cleanly inside cowl front!) ---
  const owlAt = (u, v, xOff = 0) => {
    const au = Math.abs(u)
    const halfH = lerp(11.5, 2.2, au ** 1.35)
    const cx = 313 + 31 * au ** 1.28 + xOff
    const cy = 401.5 + 8.5 * au ** 1.1 + v * halfH
    const cz = u * 43
    return [cx + 2.8 * v * v, cy, cz]
  }
  // Recessed dark backing cavity sealing the cowl
  sheetShell(lamp, 'matteTrim', 20, 8, (u, v) => owlAt(u * 2 - 1, v * 2 - 1, 5.5), 4, [-1, 0, 0])
  // Smooth parabolic chrome reflector bowl (twin chambers separated cleanly by central V-rib)
  sheetShell(
    lamp,
    'chrome',
    24,
    10,
    (u, v) => {
      const su = u * 2 - 1
      const sv = v * 2 - 1
      const bowl = Math.sin(Math.abs(su) * pi) * Math.cos(sv * pi * 0.5)
      return owlAt(su * 0.94, sv * 0.88, 2.6 + bowl * 3.8)
    },
    1.2,
    [-1, 0, 0],
  )
  // Crisp center divider fin + two clean halogen/LED bulb assemblies (left + right chamber)
  curve(
    lamp,
    'matteTrim',
    Array.from({ length: 7 }, (_, i) => owlAt(0, (i / 6) * 2 - 1, 1.4)),
    1.25,
    10,
  )
  for (const d of sides) {
    const bp = owlAt(d * 0.36, 0.0, 2.8)
    const bulb = w.assembly(lamp, '', bp)
    bulb.rotation.y = d * 0.32
    bulb.rotation.z = -0.14
    cyl(bulb, 'black', [1.2, 0, 0], 4.2, 3.0, 'x', 12)
    cyl(bulb, 'chrome', [-0.6, 0, 0], 3.4, 1.4, 'x', 12)
    oval(bulb, 'positionGlow', [-1.4, 0, 0], [1.4, 2.4, 2.4])
  }
  // Single smooth contoured clear polycarbonate outer lens (flush with cowl!)
  sheetShell(
    lamp,
    'lens',
    26,
    12,
    (u, v) => {
      const su = u * 2 - 1
      const sv = v * 2 - 1
      return owlAt(su, sv, -0.8 + 1.4 * (sv * sv))
    },
    1.1,
    [-1, 0, 0],
  )

  // --- DUAL KEEN WINKER & POSITION LIGHTS (Zone 0, 100% flush on V-nose cheeks!) ---
  for (const d of sides) {
    const winkerAt = (u, v, out = 0) => {
      const x = lerp(278, 326, u)
      const y = lerp(282, 310, u) + v * lerp(4.5, 7.5, Math.sin(u * pi))
      const z = d * (lerp(17, 50, u) + out)
      return [x - out * 0.85, y, z]
    }
    sheetShell(lamp, 'matteTrim', 10, 4, (u, v) => winkerAt(u, v * 2 - 1, -1.8), 2, [-0.5, 0.2, d])
    sheetShell(lamp, 'chrome', 10, 4, (u, v) => winkerAt(u, v * 1.6 - 0.8, -0.4), 1, [-0.5, 0.2, d])
    oval(lamp, 'positionGlow', winkerAt(0.24, 0, 0.2), [3.8, 2.4, 2.4], [0, d * 0.35, 0.44])
    oval(lamp, 'amberLens', winkerAt(0.74, 0, 0.4), [5.2, 3.2, 3.0], [0, d * 0.35, 0.44])
    sheetShell(lamp, 'lens', 12, 6, (u, v) => winkerAt(u, v * 2 - 1, 1.3), 0.9, [-0.5, 0.2, d])
  }

  // --- SWEEPING SLIM LEGSHIELD ("sayap samping") & CRISP STRAIGHT STRIPES ---
  panel(
    deck,
    'matteTrim',
    [
      [308, 266, 2, 4],
      [348, 254, 34, 52],
      [402, 224, 36, 48],
      [466, 200, 24, 44],
      [518, 220, 32, 48],
      [576, 244, 1, 1],
    ],
    0.62,
  )
  const shield = skin(
    w,
    deck,
    'paint',
    [
      [296, 266, 44, 296, 262, 45],
      [336, 280, 56, 356, 134, 49],
      [382, 248, 53, 374, 96, 44],
      [438, 206, 51, 424, 152, 47],
      [498, 202, 45, 464, 184, 47],
    ],
    6,
  )
  // Crisp taut diagonal stripes (zero U-dip waviness!)
  slash(w, deck, 'matteTrim', shield, [
    [0.08, 0.48, 0.90],
    [0.48, 0.56, 0.92],
    [0.92, 0.68, 0.90],
  ])
  slash(
    w,
    deck,
    'goldAccent',
    shield,
    [
      [0.08, 0.22, 0.27],
      [0.48, 0.39, 0.44],
      [0.88, 0.56, 0.62],
    ],
    1.6,
  )
  slash(
    w,
    deck,
    'stripe',
    shield,
    [
      [0.12, 0.17, 0.20],
      [0.48, 0.33, 0.37],
      [0.84, 0.50, 0.54],
    ],
    1.45,
  )
  // Conformal HONDA wing + "125" badge mounted flush on upper legshield cheek
  for (const d of sides) {
    addSkinDecal(deck, tex.frontCheek, shield, 0.12, 0.44, 0.08, 0.46, d, 2.2, 10, 8)
  }
  // Rider-facing Functional Fold-Out D-Ring Hook
  box(deck, 'black', [392, 256, 0], [8, 17, 16], 0.28, 0.2)
  curve(
    deck,
    'matteTrim',
    [
      [396, 260, -6],
      [407, 258, -6],
      [409, 246, 0],
      [407, 258, 6],
      [396, 260, 6],
    ],
    1.9,
    10,
  )
  // Auto Secure Key Shutter (circular silver bezel on RIGHT upper-inner legshield)
  cyl(deck, 'silverTrim', [384, 306, -26], 9, 4.0, 'x', 20)
  cyl(deck, 'recess', [386.2, 306, -26], 5.5, 2.2, 'x', 16)
  box(deck, 'silverTrim', [386.8, 306, -26], [2, 7, 2])
}

// ---------------------------------------------------------------------------
// 4. HORIZONTAL AIR-COOLED ENGINE, CHAIN, DUAL SHOCKS, HANGERS & EXHAUST
// ---------------------------------------------------------------------------
function buildPowerAndDrivetrain(w, part, kit, tex, model) {
  const { box, oval, cyl, ring, tube, curve, bolt, plate, spring, annulus, panel } = w
  const allowed = new Set(partsForModel(model).map((p) => p.id))
  function mount(id, zone, at, scale, rot = 0) {
    if (!allowed.has(id)) return null
    const child = kit.getObjectByName(id)
    if (!child) return null
    const g = part(id, zone)
    const holder = assembly(g, '', at)
    child.position.set(0, 0, 0)
    child.rotation.set(0, 0, 0)
    holder.add(child)
    holder.scale.setScalar(scale)
    holder.rotation.z = rot
    return child
  }

  // Horizontal 124.89 cc SOHC air-cooled PGM-FI cylinder tucked cleanly behind lower legshield
  const a = 1.24,
    dx = 498,
    dy = 130
  const along = (dist, z = 0) => [dx - dist * Math.sin(a), dy + dist * Math.cos(a), z]
  mount('crank', 2, along(0), 0.58)
  mount('rod', 2, along(37), 0.54, a)
  mount('piston', 2, along(66), 0.54, a)
  const barrel = mount('barrel', 2, along(67), 0.57, a)
  if (barrel) barrel.rotation.x = -pi / 2
  mount('head', 2, along(93), 0.41, a)
  mount('plug', 2, along(103, 26), 0.6, a - 0.55)
  mount('throttle', 2, along(105, -28), 0.38, a)
  mount('injector', 2, along(115, -18), 0.48, a)

  // Matte gunmetal crankcase + aluminum cooling fins + embossed HONDA domes (NO radiator!)
  const crankcase = part('case', 2)
  cyl(crankcase, 'engineCast', along(0), 36, 62)
  for (const z of [-31, 31]) {
    cyl(crankcase, 'black', along(0, z), 30, 5.5)
    cyl(crankcase, 'steel', along(0, z * 1.1), 12, 3)
    around(10, (ang) => box(crankcase, 'engineCast', circle(dx, dy, 21, ang, z * 1.1), [13, 2, 3.8], ang + 0.2))
  }
  for (let i = 0; i < 4; i++) box(crankcase, 'alloyFin', along(16 + i * 7), [2.6, 48, 56], a)
  pair((d) => {
    const cover = assembly(crankcase, '', [498, 130, d * 31])
    cover.rotation.y = d === 1 ? 0 : pi
    cyl(cover, 'engineCast', [0, 0, 0], 41, 16)
    cyl(cover, 'engineCast', [0, 0, 10], 35, 10, 'z', 48, 0.88)
    ring(cover, 'black', [0, 0, 15], 26, 0.88)
    cyl(cover, 'engineCast', [0, 0, 16], 23, 3)
    ring(cover, 'steel', [0, 0, 18], 19, 0.82)
    cyl(cover, 'black', [0, 0, 18], 13, 1)
    cyl(cover, 'steel', [0, 0, 18], 7.5, 3, 'z', 6)
    around(9, (ang) => {
      const p = circle(0, 0, 37, ang, 8.5)
      cyl(cover, 'engineCast', p, 3.6, 5.5)
      bolt(cover, [p[0], p[1], 12], 2.1)
    })
    addDecal(cover, tex.crankcaseLogo, [0, 0, 19.8], [0, 0, 0], [28, 9.5])
    plate(
      crankcase,
      'engineCast',
      [
        [473, 117],
        [472, 151],
        [518, 174],
        [558, 160],
        [570, 132],
        [574, 105],
        [538, 85],
        [489, 88],
      ],
      d * 24,
      14,
      2.6,
    )
  })

  // --- ZONE 3: 4-SPEED ROTARY GEARBOX, CENTRIFUGAL CLUTCH, SPROCKETS & TANGENTIAL CHAIN ---
  mount('gearbox', 3, [553, 136, 0], 0.43)
  mount('auto', 3, [548, 131, -32], 0.52)

  const rearY = 111,
    rearRadius = 94 * 0.43,
    frontRadius = 18,
    depth = 48
  for (const [name, x, y, r] of [
    ['frontGear', 558, 119, frontRadius],
    ['rearGear', 757, rearY, rearRadius],
  ]) {
    const gear = part(name, 3)
    const rear = name === 'rearGear'
    const hub = rear ? 15 : 8
    const count = Math.round((pi * 2 * r) / 6)
    annulus(gear, 'steel', [x, y, depth], r - 1, r - (rear ? 9 : 6), 4)
    annulus(gear, 'dark', [x, y, depth], hub, hub * 0.4, 8)
    ring(gear, 'heatChrome', [x, y, depth + 2], r - 3, 0.45)
    around(count, (ang) => box(gear, 'steel', circle(x, y, r - 1, ang, depth), [4, 2.75, 4], ang))
    around(6, (ang) => {
      tube(gear, 'steel', circle(x, y, hub - 2, ang, depth), circle(x, y, r - 6, ang + 0.22, depth), rear ? 4 : 2.4)
      bolt(gear, circle(x, y, hub - 2, ang, depth + 4), rear ? 2.7 : 1.6)
    })
    cyl(gear, 'alloy', [x, y, depth + 6], hub * 0.58, 6, 'z', 6)
  }

  // True tangential roller drive chain
  const chain = part('chain', 3)
  const angle = Math.atan2(rearY - 119, 199),
    delta = Math.acos((frontRadius - rearRadius) / Math.hypot(199, rearY - 119))
  const path = []
  for (const [x, y, r, begin, end] of [
    [757, rearY, rearRadius, -delta, delta],
    [558, 119, frontRadius, delta, 2 * pi - delta],
  ]) {
    for (let i = 0; i <= 42; i++)
      path.push(new T.Vector3(...circle(x, y, r, angle + begin + ((end - begin) * i) / 42, depth)))
  }
  const loop = new T.CurvePath()
  path.forEach((p, i) => loop.add(new T.LineCurve3(p, path[(i + 1) % path.length])))
  const links = Math.round(loop.getLength() / 6)
  for (let i = 0; i < links; i++) {
    const p = loop.getPoint(i / links),
      q = loop.getPoint((i + 1) / links)
    const middle = p.clone().lerp(q, 0.5)
    box(chain, 'dark', middle.toArray(), [p.distanceTo(q) + 1, 4.2, 6], Math.atan2(q.y - p.y, q.x - p.x), 0)
    cyl(chain, 'steel', [p.x, p.y, depth + 3], 1.45, 1, 'z', 8)
  }

  // Box-section matte-black swingarm + sleek upper half-chainguard (LEFT +Z, slim ±38)
  const swing = part('swing', 3)
  pair((d) => {
    const k = d * 38
    tube(swing, 'matteTrim', [570, 100, k], [757, 111, k], 9.5)
    tube(swing, 'dark', [624, 115, 0], [624, 115, k], 8)
    plate(
      swing,
      'matteTrim',
      [
        [551, 141],
        [590, 132],
        [746, 119],
        [769, 116],
        [771, 101],
        [753, 96],
        [572, 94],
        [553, 101],
      ],
      k,
      15,
      2,
    )
    tube(swing, 'steel', [570, 121, 46 * d], [730, 111, 46 * d], 1.25)
    bolt(swing, [568, 117, 50 * d], 5.2)
    bolt(swing, [757, 111, k + 8], 4.5)
    if (d > 0) {
      panel(
        swing,
        'matteTrim',
        [
          [568, 150, 1, 2, 48],
          [591, 154, 5.5, 9.5, 48],
          [718, 165, 5.5, 9.5, 48],
          [761, 159, 1, 4.5, 48],
        ],
        0.52,
      )
    }
  })

  // Dual all-black rear shock absorbers (LEFT +38 & RIGHT -38)
  const shock = part('shock', 3)
  pair((d) => {
    const g = assembly(shock, '', [759, 121, d * 38])
    g.rotation.z = 0.19
    cyl(g, 'chrome', [0, 60, 0], 3.8, 124, 'y')
    cyl(g, 'matteTrim', [0, 97, 0], 8.2, 56, 'y')
    spring(g, [0, 61, 0], 10, 93, 10, 2.2, 'black')
    for (const y of [10, 110]) cyl(g, 'dark', [0, y, 0], 12.5, 5, 'y')
    for (const y of [0, 123]) bolt(g, [0, y, 3], 5.2)
  })

  // Swept black header (`pipe`, Zone 2) joining smoothly into upswept silencer + chrome heat shield (`muffler`, Zone 3)
  const pipe = part('pipe', 2)
  curve(
    pipe,
    'black',
    [
      [440, 151, -13],
      [403, 115, -31],
      [480, 86, -40],
      [612, 83, -49],
      [710, 108, -60],
    ],
    6.8,
    32,
  )
  const muffler = part('muffler', 3)
  const m = assembly(muffler, '', [758, 121, -62])
  m.rotation.z = 0.285
  cyl(m, 'dark', [-80, 0, 0], 21, 20, 'x', 24, 0.4)
  cyl(m, 'paint', [0, 0, 0], 25, 169, 'x', 36, 0.79)
  cyl(m, 'matteTrim', [84, 0, 0], 21, 7, 'x')
  cyl(m, 'recess', [89, 0, 0], 12.5, 6, 'x')
  // Contoured mirror-brushed chrome heat shield matching official Supra X 125 FI CW photo
  panel(
    m,
    'heatChrome',
    [
      [-79, 2, 0.5, 1, -17],
      [-64, 1, 15, 6, -21],
      [-13, 2, 18, 7.5, -22],
      [41, 3, 19, 6.8, -22],
      [70, 4, 8, 4, -21],
      [75, 4, 0.5, 0.5, -21],
    ],
    0.65,
  )
  for (const x of [-49, 49]) cyl(m, 'dark', [x, 0, -27.5], 3.1, 3, 'z', 10)

  // Under-seat 4L tank, 7L box, 12V battery, ECU & coil (Zone 1, slim)
  const battery = part('battery', 1)
  box(battery, 'black', [594, 222, 0], [58, 35, 52], 0, 0.07)
  box(battery, 'dark', [594, 240, 0], [60, 6, 54], 0, 0.07)
  box(battery, 'stripe', [594, 222, 27], [40, 17, 0.5])
  for (const sign of [-1, 1]) {
    const bx = 594 + sign * 21
    box(battery, sign > 0 ? 'red' : 'steel', [bx, 244, 17], [12, 6, 12], 0, 0.2)
    bolt(battery, [bx, 244, 23], 1.9)
  }
  mount('ecu', 1, [556, 233, 28], 0.44)
  mount('coil', 1, [571, 209, 14], 0.44)
  const tank = part('tank', 1)
  box(tank, 'dark', [669, 242, 0], [112, 36, 72], 0.13, 0.36)
  cyl(tank, 'chrome', [691, 262, 0], 16, 7, 'y')

  // Iconic forked brushed-silver cast-aluminum pillion hangers + rider foot controls (Zone 1, slim ±58)
  const rest = part('pegs', 1)
  pair((d) => {
    plate(
      rest,
      'silverTrim',
      [
        [546, 86],
        [558, 124],
        [583, 152],
        [599, 154],
        [583, 134],
        [562, 103],
      ],
      58 * d,
      5.5,
      1.8,
    )
    tube(rest, 'rubber', [554, 101, 56 * d], [554, 101, 98 * d], 5.2)
    tube(rest, 'silverTrim', [581, 149, 54 * d], [648, 178, 66 * d], 3.8)
    tube(rest, 'silverTrim', [618, 205, 54 * d], [648, 178, 66 * d], 3.8)
    tube(rest, 'rubber', [648, 179, 66 * d], [648, 179, 96 * d], 4.8)
  })
  // LEFT (+Z): chrome heel-and-toe seesaw gear shifter + black sidestand
  curve(
    rest,
    'heatChrome',
    [
      [486, 112, 60],
      [518, 106, 60],
      [554, 101, 62],
      [584, 116, 64],
    ],
    2.4,
    14,
  )
  cyl(rest, 'rubber', [486, 112, 69], 3.6, 15)
  cyl(rest, 'rubber', [584, 116, 73], 3.6, 13)
  tube(rest, 'black', [566, 94, 46], [612, 42, 58], 3.8)
  // RIGHT (-Z): chrome rear brake pedal + tucked black kickstarter
  curve(
    rest,
    'heatChrome',
    [
      [554, 101, -52],
      [524, 92, -62],
      [488, 106, -68],
    ],
    2.6,
    12,
  )
  box(rest, 'heatChrome', [486, 108, -75], [10, 4.5, 10], 0.2, 0.2)
  curve(
    rest,
    'black',
    [
      [556, 122, -48],
      [564, 144, -58],
      [560, 174, -58],
      [560, 174, -74],
    ],
    3.2,
    12,
  )
}

export function buildSupraX125(w, part, kit, model) {
  const tex = makeSupraTextures()
  buildRunningGear(w, part)
  buildBodywork(w, part, tex)
  buildPowerAndDrivetrain(w, part, kit, tex, model)
}
