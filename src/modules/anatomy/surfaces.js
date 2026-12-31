import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { workshop, assembly, tau } from '../../../tools/anatomy/parts.mjs'

// The reference frame is 1040 px wide. Coordinates run from the left front
// wheel towards the rear, with height measured up from the contact patch.
const V = T.Vector3
const signed = (n, e) => Math.sign(n) * Math.abs(n) ** e

// A swept panel uses two independent splines for its silhouette and one for
// its width. Duplicate seam vertices for UVs, then weld only their normals.
function surface(rows, cols, sample) {
  const vertCount = (rows + 1) * (cols + 1)
  const p = new Float32Array(vertCount * 3)
  const uv = new Float32Array(vertCount * 2)
  const ix = vertCount > 65535 ? new Uint32Array(rows * cols * 6) : new Uint16Array(rows * cols * 6)
  let pOff = 0
  let uvOff = 0
  let ixOff = 0
  for (let i = 0; i <= rows; i++) {
    const a = i / rows
    for (let j = 0; j <= cols; j++) {
      const b = j / cols
      const k = i * (cols + 1) + j
      const pt = sample(a, b * tau)
      p[pOff++] = pt[0]
      p[pOff++] = pt[1]
      p[pOff++] = pt[2]
      uv[uvOff++] = a
      uv[uvOff++] = b
      if (i && j) {
        ix[ixOff++] = k - cols - 2
        ix[ixOff++] = k - 1
        ix[ixOff++] = k
        ix[ixOff++] = k - cols - 2
        ix[ixOff++] = k
        ix[ixOff++] = k - cols - 1
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(new T.BufferAttribute(ix, 1))
  g.computeVertexNormals()
  const n = g.attributes.normal
  const v = new V()
  const v2 = new V()
  for (let i = 0; i <= rows; i++) {
    const a = i * (cols + 1),
      b = a + cols
    v.fromBufferAttribute(n, a).add(v2.fromBufferAttribute(n, b)).normalize()
    n.setXYZ(a, v.x, v.y, v.z)
    n.setXYZ(b, v.x, v.y, v.z)
  }
  return g
}

// Tileable microrelief. Height derivatives and roughness share the same grain.
// Keep separate patterns for vinyl, cast metal, machined faces and rubber.
const GRAIN_CACHE = new Map()

function grain(kind, lite) {
  const key = `${kind}:${lite ? 1 : 0}`
  const cached = GRAIN_CACHE.get(key)
  if (cached) return cached
  const n = lite ? 64 : 128
  let seed = 40287
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const heights = new Float32Array(n * n),
    pixels = new Uint8Array(n * n * 4),
    finish = new Uint8Array(n * n * 4)
  const dotX = new Float32Array(256)
  const dotY = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    dotX[i] = random()
    dotY[i] = random()
  }
  const isVinyl = kind === 'vinyl'
  const isTurned = kind === 'turned'
  const invN16 = 16 / n
  const turnedFreq = (tau * 37) / n
  for (let y = 0; y < n; y++) {
    const rowOff = y * n
    const turnedWave = isTurned ? 0.3 + 0.3 * Math.sin(turnedFreq * y) : 0
    const w = y * invN16
    const wFloor = Math.floor(w)
    for (let x = 0; x < n; x++) {
      let v = random()
      if (isVinyl) {
        const u = x * invN16
        const uFloor = Math.floor(u)
        let d = 2,
          f = 2
        for (let j = wFloor - 1; j <= wFloor + 1; j++) {
          const jRow = (j & 15) * 16
          const dyBase = w - j
          for (let i = uFloor - 1; i <= uFloor + 1; i++) {
            const idx = jRow + (i & 15)
            const ox = u - i - dotX[idx]
            const oy = dyBase - dotY[idx]
            const h = ox * ox + oy * oy
            if (h < d) {
              f = d
              d = h
            } else if (h < f) f = h
          }
        }
        const edge = Math.sqrt(f - d) * 2.25
        v = 0.13 * v + 0.86 * (edge < 1 ? edge : 1)
      } else if (isTurned) {
        v = 0.4 * v + turnedWave
      }
      heights[rowOff + x] = v
    }
  }
  for (let y = 0; y < n; y++) {
    const rowOff = y * n
    const nextRowOff = ((y + 1) % n) * n
    for (let x = 0; x < n; x++) {
      const k = rowOff + x,
        h = heights[k]
      const dx = h - heights[rowOff + ((x + 1) % n)],
        dy = h - heights[nextRowOff + x]
      const o = k * 4
      pixels[o] = 128 + dx * 100
      pixels[o + 1] = 128 + dy * 100
      pixels[o + 2] = 255
      pixels[o + 3] = 255
      finish[o] = 255
      finish[o + 1] = (190 + 65 * h) | 0
      finish[o + 2] = 255
      finish[o + 3] = 255
    }
  }
  const make = (bytes) => {
    const map = new T.DataTexture(bytes, n, n)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.repeat.set(...(kind === 'vinyl' ? [13, 9] : kind === 'turned' ? [2, 3] : [6, 6]))
    map.userData.shared = true
    map.needsUpdate = true
    return map
  }
  const result = { normalMap: make(pixels), roughnessMap: make(finish) }
  GRAIN_CACHE.set(key, result)
  return result
}

export function warmGrainCache(lite) {
  const kinds = ['flake', 'grain', 'turned', 'vinyl']
  let idx = 0
  const step = () => {
    if (idx >= kinds.length) return
    grain(kinds[idx++], lite)
    if (idx < kinds.length) {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(step, { timeout: 1500 })
      else window.setTimeout(step, 40)
    }
  }
  if (typeof requestIdleCallback === 'function') requestIdleCallback(step, { timeout: 1500 })
  else window.setTimeout(step, 40)
}

export function coachwork(lite, paint, overrides = null) {
  const w = workshop(lite, paint)
  const pool = new Map(),
    maps = new Map()
  function material(name, color, metalness, roughness, kind, depth = 0, coat = 0, coatRough = 0.14) {
    if (kind && !maps.has(kind)) maps.set(kind, grain(kind, lite))
    const options = {
      name,
      color,
      metalness,
      roughness,
      normalScale: new T.Vector2(depth, depth),
      ...maps.get(kind),
    }
    pool.set(
      name,
      coat
        ? new T.MeshPhysicalMaterial({ ...options, clearcoat: coat, clearcoatRoughness: coatRough })
        : new T.MeshStandardMaterial(options),
    )
  }
  material('paint', paint, 0.63, 0.29, 'flake', 0.026, 0.82)
  material('seat', 0x6c311a, 0, 0.61, 'vinyl', 0.46)
  material('thread', 0x985735, 0, 0.73)
  pool.set(
    'lens',
    new T.MeshPhysicalMaterial({
      name: 'lens',
      color: 0xc7e1f2,
      roughness: 0.07,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    }),
  )
  material('black', 0x17191e, 0.19, 0.42, 'grain', 0.1)
  material('rubber', 0x151517, 0, 0.88, 'grain', 0.2)
  material('dark', 0x39383a, 0.5, 0.46, 'grain', 0.1)
  material('steel', 0x88898e, 0.85, 0.36, 'turned', 0.1)
  material('alloy', 0x97989b, 0.76, 0.44, 'grain', 0.22)
  material('chrome', 0xe8e7e6, 0.97, 0.135, 'turned', 0.028)
  material('recess', 0x09090b, 0.12, 0.71)
  material('stripe', 0xe7e6e6, 0.52, 0.29)
  material('gold', 0xc79754, 0.8, 0.28)
  material('copper', 0xad613d, 0.78, 0.32)
  material('red', 0xbf0a08, 0.35, 0.19, null, 0, 0.93)
  material('amber', 0xe67910, 0.35, 0.23)
  material('white', 0xe5efff, 0.41, 0.13, null, 0, 0.82)
  pool.get('white').emissive.setHex(0x464e5c)
  pool.get('red').emissive.setHex(0x360000)
  if (overrides) {
    for (const [name, cfg] of Object.entries(overrides)) {
      if (cfg?.isMaterial) {
        cfg.name = name
        pool.set(name, cfg)
      } else if (cfg?.physical) {
        const { physical: _, kind, depth = 0, ...rest } = cfg
        if (kind && !maps.has(kind)) maps.set(kind, grain(kind, lite))
        const opts = {
          name,
          ...rest,
          ...(kind ? { ...maps.get(kind), normalScale: new T.Vector2(depth, depth) } : {}),
        }
        pool.set(name, new T.MeshPhysicalMaterial(opts))
      } else if (cfg) {
        material(
          name,
          cfg.color,
          cfg.metalness ?? 0,
          cfg.roughness ?? 0.5,
          cfg.kind ?? null,
          cfg.depth ?? 0,
          cfg.coat ?? 0,
          cfg.coatRough ?? 0.14,
        )
        if (cfg.emissive != null) pool.get(name).emissive.setHex(cfg.emissive)
      }
    }
  }
  // Sync workshop's internal material table so custom PBR finishes work in spring/plate/tube/etc.
  if (w.mats) {
    for (const [name, mat] of pool) w.mats[name] = mat
  }
  const put = (g, m, geom) => {
    const o = new T.Mesh(geom, pool.get(m))
    g.add(o)
    return o
  }

  function panel(g, m, sections, power = 0.78, vertical = false) {
    const spline = (key) =>
      new T.CatmullRomCurve3(
        sections.map(([x, y, r, w, z = 0]) => new V(x, y, key ? w : r)),
        false,
        'catmullrom',
        0.38,
      )
    const side = spline(false),
      plan = spline(true)
    const off = new T.CatmullRomCurve3(
      sections.map((s, i) => new V(i, s[4] || 0, 0)),
      false,
      'catmullrom',
      0.4,
    )
    const at = (a, t) => {
      const v = side.getPoint(a),
        w = plan.getPoint(a).z
      const c = Math.max(0.01, v.z) * signed(Math.cos(t), power),
        s = Math.max(0.01, w) * signed(Math.sin(t), power)
      // horizontal profiles run toward the rear, vertical profiles from bottom to top
      return vertical ? [v.x + c, v.y, off.getPoint(a).y + s] : [v.x, v.y + c, off.getPoint(a).y - s]
    }
    const mesh = put(g, m, surface((sections.length - 1) * (lite ? 4 : 7), lite ? 32 : 64, at))
    mesh.userData.at = at
    return mesh
  }

  // Loft across arbitrary closed cross-section vertex rings with Catmull-Rom
  // longitudinal interpolation, guaranteed outward-facing winding, seam-welded
  // normals, and optional flat end caps.
  function loftRings(g, m, rings, { closedCap = true, stepsPerSpan = null } = {}) {
    const n = rings[0].length
    const spans = rings.length - 1
    const steps = stepsPerSpan ?? (lite ? 3 : 5)
    const rows = spans * steps
    const splines = Array.from(
      { length: n },
      (_, j) =>
        new T.CatmullRomCurve3(
          rings.map((ring) => new V(...ring[j])),
          false,
          'catmullrom',
          0.38,
        ),
    )
    const p = [],
      uv = [],
      ix = []
    for (let i = 0; i <= rows; i++) {
      const u = i / rows
      for (let j = 0; j <= n; j++) {
        const pt = splines[j % n].getPoint(u)
        const k = i * (n + 1) + j
        p.push(pt.x, pt.y, pt.z)
        uv.push(u, j / n)
        if (i && j) ix.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
      }
    }
    // Check average signed dot product against overall loft centroid; flip winding if inside-out.
    const ctrAll = new V()
    const vCount = (rows + 1) * n
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j < n; j++) {
        const k = (i * (n + 1) + j) * 3
        ctrAll.x += p[k]
        ctrAll.y += p[k + 1]
        ctrAll.z += p[k + 2]
      }
    ctrAll.divideScalar(vCount)
    let orientSum = 0
    const va = new V(),
      vb = new V(),
      vc = new V(),
      e1 = new V(),
      e2 = new V(),
      fn = new V(),
      fc = new V()
    for (let t = 0; t < ix.length; t += 3) {
      const ia = ix[t] * 3,
        ib = ix[t + 1] * 3,
        ic = ix[t + 2] * 3
      va.set(p[ia], p[ia + 1], p[ia + 2])
      vb.set(p[ib], p[ib + 1], p[ib + 2])
      vc.set(p[ic], p[ic + 1], p[ic + 2])
      e1.subVectors(vb, va)
      e2.subVectors(vc, va)
      fn.crossVectors(e1, e2)
      fc.copy(va)
        .add(vb)
        .add(vc)
        .multiplyScalar(1 / 3)
        .sub(ctrAll)
      orientSum += fn.dot(fc)
    }
    const flipped = orientSum < 0
    if (flipped) {
      for (let t = 0; t < ix.length; t += 3) {
        const tmp = ix[t + 1]
        ix[t + 1] = ix[t + 2]
        ix[t + 2] = tmp
      }
    }
    const side = new T.BufferGeometry()
    side.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    side.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    side.setIndex(ix)
    side.computeVertexNormals()
    const nor = side.attributes.normal
    for (let i = 0; i <= rows; i++) {
      const a = i * (n + 1),
        b = a + n
      const v = new V().fromBufferAttribute(nor, a).add(new V().fromBufferAttribute(nor, b))
      if (v.lengthSq() > 1e-8) {
        v.normalize()
        nor.setXYZ(a, v.x, v.y, v.z)
        nor.setXYZ(b, v.x, v.y, v.z)
      }
    }
    if (!closedCap) return put(g, m, side)
    const nonIdx = side.toNonIndexed()
    side.dispose()
    const capP = [],
      capU = []
    for (const end of [0, rows]) {
      const u = end / rows
      const pts = splines.map((sp) => sp.getPoint(u))
      const ctr = pts.reduce((acc, pt) => acc.add(pt), new V()).divideScalar(n)
      const outDir = ctr.clone().sub(ctrAll)
      // Pick winding per cap so its face normal points strictly away from the loft interior.
      e1.subVectors(pts[0], ctr)
      e2.subVectors(pts[1], ctr)
      const flipCap = fn.crossVectors(e1, e2).dot(outDir) < 0
      for (let j = 0; j < n; j++) {
        const a = pts[j],
          b = pts[(j + 1) % n]
        if (flipCap) {
          capP.push(ctr.x, ctr.y, ctr.z, b.x, b.y, b.z, a.x, a.y, a.z)
        } else {
          capP.push(ctr.x, ctr.y, ctr.z, a.x, a.y, a.z, b.x, b.y, b.z)
        }
        capU.push(0.5, 0.5, u, j / n, u, (j + 1) / n)
      }
    }
    const capGeo = new T.BufferGeometry()
    capGeo.setAttribute('position', new T.Float32BufferAttribute(capP, 3))
    capGeo.setAttribute('uv', new T.Float32BufferAttribute(capU, 2))
    capGeo.computeVertexNormals()
    const merged = mergeGeometries([nonIdx, capGeo])
    nonIdx.dispose()
    capGeo.dispose()
    return put(g, m, merged)
  }

  // Build a solid double-sided thick shell with perimeter rim walls from a
  // parametric outer surface (u, v) -> [x, y, z]. Pass `outward` vector [x,y,z]
  // to guarantee the outer face normal always points the intended direction.
  function sheetShell(g, m, rows, cols, sampleOuter, thickness, outward = null) {
    const r = Math.max(2, lite ? Math.ceil(rows * 0.65) : rows)
    const c = Math.max(2, lite ? Math.ceil(cols * 0.65) : cols)
    const outer = Array.from({ length: r + 1 }, (_, i) =>
      Array.from({ length: c + 1 }, (_, j) => new V(...sampleOuter(i / r, j / c))),
    )
    const nrms = Array.from({ length: r + 1 }, (_, i) =>
      Array.from({ length: c + 1 }, (_, j) => {
        const i0 = Math.max(0, i - 1),
          i1 = Math.min(r, i + 1)
        const j0 = Math.max(0, j - 1),
          j1 = Math.min(c, j + 1)
        const du = new V().subVectors(outer[i1][j], outer[i0][j])
        const dv = new V().subVectors(outer[i][j1], outer[i][j0])
        const n = new V().crossVectors(du, dv)
        return n.lengthSq() > 1e-8 ? n.normalize() : new V(0, 0, 1)
      }),
    )
    let flip = false
    if (outward) {
      const hint = new V(...outward)
      let dotSum = 0
      for (let i = 0; i <= r; i++) for (let j = 0; j <= c; j++) dotSum += nrms[i][j].dot(hint)
      if (dotSum < 0) {
        flip = true
        for (let i = 0; i <= r; i++) for (let j = 0; j <= c; j++) nrms[i][j].negate()
      }
    }
    const inner = outer.map((row, i) =>
      row.map((pt, j) => pt.clone().addScaledVector(nrms[i][j], -thickness)),
    )
    const pos = [],
      nor = [],
      uv = []
    const tri = (a, b, d, na, nb, nd, ua, ub, ud) => {
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z)
      nor.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nd.x, nd.y, nd.z)
      uv.push(ua[0], ua[1], ub[0], ub[1], ud[0], ud[1])
    }
    const flatQuad = (a, b, d, e, ua, ub, ud, ue) => {
      const n = new V().subVectors(b, a).cross(new V().subVectors(d, a))
      if (n.lengthSq() < 1e-10) return
      n.normalize()
      tri(a, b, d, n, n, n, ua, ub, ud)
      tri(a, d, e, n, n, n, ua, ud, ue)
    }
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < c; j++) {
        const u0 = i / r,
          u1 = (i + 1) / r,
          v0 = j / c,
          v1 = (j + 1) / c
        const o00 = outer[i][j],
          o10 = outer[i + 1][j],
          o11 = outer[i + 1][j + 1],
          o01 = outer[i][j + 1]
        const n00 = nrms[i][j],
          n10 = nrms[i + 1][j],
          n11 = nrms[i + 1][j + 1],
          n01 = nrms[i][j + 1]
        const q00 = inner[i][j],
          q10 = inner[i + 1][j],
          q11 = inner[i + 1][j + 1],
          q01 = inner[i][j + 1]
        const m00 = n00.clone().negate(),
          m10 = n10.clone().negate(),
          m11 = n11.clone().negate(),
          m01 = n01.clone().negate()
        if (!flip) {
          tri(o00, o10, o11, n00, n10, n11, [u0, v0], [u1, v0], [u1, v1])
          tri(o00, o11, o01, n00, n11, n01, [u0, v0], [u1, v1], [u0, v1])
          tri(q00, q11, q10, m00, m11, m10, [u0, v0], [u1, v1], [u1, v0])
          tri(q00, q01, q11, m00, m01, m11, [u0, v0], [u0, v1], [u1, v1])
        } else {
          tri(o00, o11, o10, n00, n11, n10, [u0, v0], [u1, v1], [u1, v0])
          tri(o00, o01, o11, n00, n01, n11, [u0, v0], [u0, v1], [u1, v1])
          tri(q00, q10, q11, m00, m10, m11, [u0, v0], [u1, v0], [u1, v1])
          tri(q00, q11, q01, m00, m11, m01, [u0, v0], [u1, v1], [u0, v1])
        }
      }
    }
    for (let j = 0; j < c; j++) {
      const v0 = j / c,
        v1 = (j + 1) / c
      if (!flip) {
        flatQuad(
          outer[0][j],
          outer[0][j + 1],
          inner[0][j + 1],
          inner[0][j],
          [0, v0],
          [0, v1],
          [0, v1],
          [0, v0],
        )
        flatQuad(
          outer[r][j + 1],
          outer[r][j],
          inner[r][j],
          inner[r][j + 1],
          [1, v1],
          [1, v0],
          [1, v0],
          [1, v1],
        )
      } else {
        flatQuad(
          outer[0][j + 1],
          outer[0][j],
          inner[0][j],
          inner[0][j + 1],
          [0, v1],
          [0, v0],
          [0, v0],
          [0, v1],
        )
        flatQuad(
          outer[r][j],
          outer[r][j + 1],
          inner[r][j + 1],
          inner[r][j],
          [1, v0],
          [1, v1],
          [1, v1],
          [1, v0],
        )
      }
    }
    for (let i = 0; i < r; i++) {
      const u0 = i / r,
        u1 = (i + 1) / r
      if (!flip) {
        flatQuad(
          outer[i + 1][0],
          outer[i][0],
          inner[i][0],
          inner[i + 1][0],
          [u1, 0],
          [u0, 0],
          [u0, 0],
          [u1, 0],
        )
        flatQuad(
          outer[i][c],
          outer[i + 1][c],
          inner[i + 1][c],
          inner[i][c],
          [u0, 1],
          [u1, 1],
          [u1, 1],
          [u0, 1],
        )
      } else {
        flatQuad(
          outer[i][0],
          outer[i + 1][0],
          inner[i + 1][0],
          inner[i][0],
          [u0, 0],
          [u1, 0],
          [u1, 0],
          [u0, 0],
        )
        flatQuad(
          outer[i + 1][c],
          outer[i][c],
          inner[i][c],
          inner[i + 1][c],
          [u1, 1],
          [u0, 1],
          [u0, 1],
          [u1, 1],
        )
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    return put(g, m, geo)
  }

  function tyre(g, x, r, width) {
    const geo = surface(lite ? 64 : 112, lite ? 20 : 36, (a, t) => {
      const radius = r - 16 + 16 * signed(Math.cos(t), 0.73)
      return [
        x + radius * Math.cos(a * tau),
        r + radius * Math.sin(a * tau),
        width * signed(Math.sin(t), 0.8),
      ]
    })
    return put(g, 'rubber', geo)
  }
  // Batch per moving assembly and finish. Preserve UVs and smooth normals.
  const tmpMat = new T.Matrix4()
  function finish(group) {
    const batches = new Map()
    group.updateWorldMatrix(true, true)
    const inv = group.matrixWorld.clone().invert()
    group.traverse((o) => {
      if (!o.isMesh) return
      const m = (o.material.name && pool.get(o.material.name)) || o.material
      // Keep shared vertices of the swept panels and lathed parts. Expanding
      // everything to triangle soup multiplies the GPU cost of UVs and normals.
      // Copy the attributes directly. Subclass clone() first constructs another
      // procedural shape, then immediately overwrites it with the source buffers.
      const g = new T.BufferGeometry().copy(o.geometry)
      if (!g.index) {
        const count = g.attributes.position.count
        const indices = count > 65535 ? new Uint32Array(count) : new Uint16Array(count)
        for (let i = 0; i < count; i++) indices[i] = i
        g.setIndex(new T.BufferAttribute(indices, 1))
      }
      if (!g.attributes.normal) g.computeVertexNormals()
      if (!g.attributes.uv || g.type === 'ExtrudeGeometry' || o.geometry.type === 'ExtrudeGeometry') {
        const p = g.attributes.position
        const uv = new Float32Array(p.count * 2)
        for (let i = 0; i < p.count; i++) {
          uv[i * 2] = p.getX(i) / 96
          uv[i * 2 + 1] = p.getY(i) / 96
        }
        g.setAttribute('uv', new T.BufferAttribute(uv, 2))
      }
      for (const attr of Object.keys(g.attributes)) {
        if (!['position', 'normal', 'uv'].includes(attr)) g.deleteAttribute(attr)
      }
      g.applyMatrix4(tmpMat.multiplyMatrices(inv, o.matrixWorld))
      if (!batches.has(m)) batches.set(m, [])
      batches.get(m).push(g)
    })
    group.clear()
    for (const [mat, list] of batches) {
      const geom = mergeGeometries(list)
      const mesh = new T.Mesh(geom, mat)
      mesh.castShadow = !mat.transparent
      mesh.receiveShadow = true
      group.add(mesh)
      list.forEach((g) => g.dispose())
    }
  }
  return { ...w, panel, loftRings, sheetShell, tyre, finish, pool, put, assembly }
}
