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
  const p = [],
    uv = [],
    ix = []
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      const a = i / rows,
        b = j / cols,
        k = i * (cols + 1) + j
      p.push(...sample(a, b * tau))
      uv.push(a, b)
      if (i && j) ix.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (let i = 0; i <= rows; i++) {
    const a = i * (cols + 1),
      b = a + cols
    const v = new V().fromBufferAttribute(n, a).add(new V().fromBufferAttribute(n, b)).normalize()
    for (const k of [a, b]) n.setXYZ(k, v.x, v.y, v.z)
  }
  return g
}

// Tileable microrelief. Height derivatives and roughness share the same grain.
// Keep separate patterns for vinyl, cast metal, machined faces and rubber.
function grain(kind, lite) {
  const n = lite ? 96 : 192
  let seed = 40287
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const heights = new Float32Array(n * n),
    pixels = new Uint8Array(n * n * 4),
    finish = new Uint8Array(n * n * 4)
  const dots = Array.from({ length: 256 }, () => [random(), random()])
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let v = random()
      if (kind === 'vinyl') {
        const u = (x * 16) / n,
          w = (y * 16) / n
        let d = 2,
          f = 2
        for (let j = Math.floor(w) - 1; j <= Math.floor(w) + 1; j++)
          for (let i = Math.floor(u) - 1; i <= Math.floor(u) + 1; i++) {
            const [dx, dy] = dots[(j & 15) * 16 + (i & 15)]
            const h = (u - i - dx) ** 2 + (w - j - dy) ** 2
            if (h < d) {
              f = d
              d = h
            } else if (h < f) f = h
          }
        v = 0.13 * v + 0.86 * Math.min(1, Math.sqrt(f - d) * 2.25)
      } else if (kind === 'turned') v = 0.4 * v + 0.3 + 0.3 * Math.sin((tau * y * 37) / n)
      heights[y * n + x] = v
    }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = y * n + x,
        h = heights[k]
      const dx = h - heights[y * n + ((x + 1) % n)],
        dy = h - heights[((y + 1) % n) * n + x]
      pixels.set([128 + dx * 100, 128 + dy * 100, 255, 255], k * 4)
      finish.set([255, Math.floor(190 + 65 * h), 255, 255], k * 4)
    }
  const make = (bytes) => {
    const map = new T.DataTexture(bytes, n, n)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.generateMipmaps = true
    map.magFilter = T.LinearFilter
    map.minFilter = T.LinearMipmapLinearFilter
    map.repeat.set(...(kind === 'vinyl' ? [13, 9] : kind === 'turned' ? [2, 3] : [6, 6]))
    map.needsUpdate = true
    return map
  }
  return { normalMap: make(pixels), roughnessMap: make(finish) }
}

export function coachwork(lite, paint) {
  const w = workshop(lite, paint)
  const pool = new Map(),
    maps = new Map()
  function material(name, color, metalness, roughness, kind, depth = 0, coat = 0) {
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
        ? new T.MeshPhysicalMaterial({ ...options, clearcoat: coat, clearcoatRoughness: 0.14 })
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
  function finish(group) {
    const batches = new Map()
    group.updateWorldMatrix(true, true)
    const inv = group.matrixWorld.clone().invert()
    group.traverse((o) => {
      if (!o.isMesh) return
      const m = pool.get(o.material.name) || o.material
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      if (!g.attributes.uv || g.type === 'ExtrudeGeometry' || o.geometry.type === 'ExtrudeGeometry') {
        const p = g.attributes.position,
          uv = []
        for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 96, p.getY(i) / 96)
        g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      }
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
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
  return { ...w, panel, tyre, finish, pool, put, assembly }
}
