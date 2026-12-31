import { isPanelMoving } from '../utils/usePanelMotion.js'
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { parseMatrixAngleDeg } from '../utils/rotorGeometry.js'
import { createBenchDynamics } from '../utils/benchDynamics.js'
import { fallToSupport, restingSlope, rotorSupport, supportLevel, toolExit, toolSupport } from '../utils/benchMotion.js'
import { rotorMaterials } from './benchRotorMaterials.js'
import { makeToolMaterials } from './benchToolMaterials.js'

const tau = Math.PI * 2
const ease = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
const circle = (r, x = 0, y = 0) => new T.Path().absarc(x, y, r, 0, tau)
function ring(r, inner, sides = 0) {
  const shape = new T.Shape()
  if (sides) {
    for (let i = 0; i <= sides; i++) {
      const a = (i * tau) / sides
      shape[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a))
    }
  } else shape.absarc(0, 0, r, 0, tau)
  if (inner) shape.holes.push(circle(inner))
  return shape
}

function part(parent, shape, depth, material, bevel = 0.005, segments = 16) {
  const geometry = new T.ExtrudeGeometry(shape, {
    depth,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: segments,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function makeRotor(group, { steel, orange, rim, seat }, { chrome, satin }, lite) {
  const track = ring(1, 0.704)
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 3; j++) {
      const a = ((i + j * 0.24) * tau) / 24
      const radius = 0.78 + j * 0.077
      const vent = circle(0.023, radius * Math.cos(a), radius * Math.sin(a))
      track.holes.push(new T.Path(vent.getPoints(lite ? 5 : 8)))
    }
  }
  part(group, track, 0.038, steel, 0.004, lite ? 64 : 96)
  const carrier = ring(0.731, 0.26)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    const c = Math.cos(a),
      s = Math.sin(a)
    const point = (x, y) => [x * c - y * s, x * s + y * c]
    // Round triangular cutouts sit between adjacent mounting bolts.
    const slot = new T.Path()
    slot.moveTo(...point(0.39, 0.103))
    slot.quadraticCurveTo(...point(0.42, 0.064), ...point(0.61, 0.12))
    slot.quadraticCurveTo(...point(0.676, 0.138), ...point(0.61, 0.29))
    slot.quadraticCurveTo(...point(0.55, 0.423), ...point(0.43, 0.468))
    slot.quadraticCurveTo(...point(0.39, 0.487), ...point(0.294, 0.293))
    slot.quadraticCurveTo(...point(0.27, 0.25), ...point(0.39, 0.103))
    carrier.holes.push(slot, circle(0.038, 0.334 * c, 0.334 * s))
  }
  // The machined edges catch the window independently of the orange face.
  part(group, carrier, 0.032, [orange, rim], 0.009, lite ? 12 : 48).position.z = -0.012

  // Repeat each piece of hardware in a single draw call.
  function mount(geometry, material, radius, height) {
    const bolts = new T.InstancedMesh(geometry, material, 6)
    const matrix = new T.Matrix4()
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      matrix.makeRotationZ(a)
      matrix.setPosition(radius * Math.cos(a), radius * Math.sin(a), height)
      bolts.setMatrixAt(i, matrix)
    }
    bolts.castShadow = bolts.receiveShadow = true
    group.add(bolts)
  }
  const turned = (profile) => new T.LatheGeometry(
    profile.map(([r, z]) => new T.Vector2(r, z)), lite ? 20 : 40,
  ).rotateX(Math.PI / 2)
  // Recessed bolt holes in the hub, with a thin polished countersink.
  mount(turned([[.056,.028],[.052,.033],[.044,.033],[.033,.021]]), rim, .334, 0)
  mount(turned([[.083,.026],[.083,.046],[.078,.054],[.061,.054],[.055,.047],[0,.047]]), seat, .688, 0)
  mount(turned([[.079,.053],[.077,.058],[.073,.058],[.071,.054]]), satin, .688, 0)
  // Real hex recesses reveal the dark floor of each seat.
  const head = ring(.055)
  const socket = new T.Path()
  for (let i = 0; i <= 6; i++) {
    const angle = (i * tau) / 6
    socket[i ? 'lineTo' : 'moveTo'](.028 * Math.cos(angle), .028 * Math.sin(angle))
  }
  head.holes.push(socket)
  const cap = new T.ExtrudeGeometry(head, {
    depth: .027, bevelSize: .005, bevelThickness: .006, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 10 : 20,
  })
  // Very slight crown on the polished head, leaving the socket walls sharp.
  const { position, normal } = cap.attributes
  for (let i = 0; i < normal.count; i++) {
    if (normal.getZ(i) > 0.999) normal.setXYZ(i, position.getX(i) * 3.2, position.getY(i) * 3.2, 1)
  }
  cap.normalizeNormals()
  mount(cap, chrome, .688, .052)
}

function spanner(parent, { chrome, forged }, lite) {
  const shape = new T.Shape()
  shape.moveTo(-0.084, -1)
  shape.lineTo(-0.084, 0.83)
  shape.bezierCurveTo(-0.084, 1.05, -0.42, 1.09, -0.19, 1.47)
  shape.lineTo(-0.162, 1.208)
  shape.lineTo(0.13, 1.19)
  shape.lineTo(0.179, 1.46)
  shape.bezierCurveTo(0.448, 1.13, 0.084, 1.05, 0.084, 0.83)
  shape.lineTo(0.084, -1)
  shape.bezierCurveTo(0.084, -1.14, 0.234, -1.12, 0.234, -1.3)
  shape.absarc(0, -1.3, 0.234, 0, -Math.PI, true)
  shape.bezierCurveTo(-0.234, -1.12, -0.084, -1.14, -0.084, -1)
  const bore = new T.Path()
  for (let i = 0; i <= 24; i++) {
    const a = (i * tau) / 24,
      r = i % 2 ? 0.139 : 0.164
    bore[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a) - 1.3)
  }
  shape.holes.push(bore)
  part(parent, shape, 0.075, chrome, 0.018, lite ? 12 : 32)
  const ridge = new T.Shape()
  ridge.absarc(0, 0.78, 0.05, 0, Math.PI)
  ridge.absarc(0, -0.89, 0.05, Math.PI, tau)
  part(parent, ridge, 0.015, [forged, chrome], 0.01).position.z = 0.078
  return shape
}

function fastener(parent, height, { chrome, satin, oxide }) {
  const socket = height > 0.2
  part(parent, ring(0.146, 0.09, socket ? 0 : 6), height, satin, 0.014)
  // Turned shoulder, chamfer and ridges inside the bore.
  part(parent, ring(0.132, 0.08), 0.008, chrome, 0.005).position.z = height + 0.012
  const thread = new T.LatheGeometry(
    Array.from({ length: Math.ceil(height / 0.014) }, (_, i) =>
      new T.Vector2(i % 2 ? 0.075 : 0.065, height - i * 0.014)),
    32,
  )
  const bore = new T.Mesh(thread, oxide)
  bore.rotation.x = Math.PI / 2
  bore.receiveShadow = true
  parent.add(bore)
  if (socket) {
    part(parent, ring(0.16, 0.08), 0.045, oxide).position.z = 0.075
    part(parent, ring(0.158, 0.08), 0.014, chrome).position.z = 0.124
  }
}

function drawRoundRect(ctx, x, y, w, h, r) {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r)
    return
  }
  const rad = Math.min(r, w / 2, h / 2)
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

function createResilientBenchRenderer(preferAntialias) {
  const attempts = [
    { alpha: true, antialias: preferAntialias, powerPreference: 'default' },
    { alpha: true, antialias: false, powerPreference: 'default' },
    { alpha: true, antialias: false, powerPreference: 'low-power' },
  ]
  let lastErr = null
  for (const opts of attempts) {
    try {
      return new T.WebGLRenderer(opts)
    } catch (err) {
      lastErr = err
    }
  }
  throw lastErr || new Error('WebGLRenderer unavailable')
}

// Blur the actual wrench outline and the two widths of the screwdriver once.
// These stay under the tools while the key light casts longer, moving shadows.
function toolShadow(outline) {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  ctx.translate(64, 256)
  ctx.scale(144, -144)
  ctx.filter = 'blur(6px)'
  ctx.beginPath()
  if (outline) {
    for (const path of [outline, ...outline.holes]) {
      const [first, ...points] = path.getPoints(24)
      ctx.moveTo(first.x, first.y)
      for (const p of points) ctx.lineTo(p.x, p.y)
      ctx.closePath()
    }
  } else {
    drawRoundRect(ctx, -0.17, -1.13, 0.34, 1.1, 0.1)
    ctx.rect(-0.04, -0.03, 0.08, 1.28)
  }
  ctx.fill('evenodd')
  return new T.CanvasTexture(canvas)
}

// Compute bounded texture dimensions for the workbench mat so WebGL2 never exceeds GPU limits.
export function computeBenchTableDimensions(w, h, isCompact = false, maxTexSize = 2048) {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null
  const maxDim = Math.max(256, Math.min(Number(maxTexSize) || 2048, 2048))
  const maxDensity = isCompact ? 190 : 320
  const maxSpan = Math.max(w, h)
  const density = Math.min(
    maxDensity,
    (isCompact ? 760 : 1100) / maxSpan,
    maxDim / (2 * maxSpan),
  )
  return {
    width: Math.max(64, Math.min(maxDim, Math.ceil(2 * w * density))),
    height: Math.max(64, Math.min(maxDim, Math.ceil(2 * h * density))),
    density,
  }
}

// The mat is printed in world units, so ruler ticks stay square at any aspect ratio.
function printBench(canvas, paint, wood, w, h, maxTexSize = 2048) {
  const isCompact = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 700
  const dims = computeBenchTableDimensions(w, h, isCompact, maxTexSize)
  if (!dims) return false
  const { width: texW, height: texH, density } = dims
  canvas.width = texW
  canvas.height = texH
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const woodW = wood?.naturalWidth || wood?.width || 0
  const woodH = wood?.naturalHeight || wood?.height || 0
  let drewWood = false
  if (woodW && woodH) {
    try {
      const scale = Math.max(canvas.width / woodW, canvas.height / woodH)
      ctx.drawImage(wood, 0, 0, woodW * scale, woodH * scale)
      drewWood = true
    } catch {
      drewWood = false
    }
  }
  if (!drewWood) {
    ctx.fillStyle = '#251a12'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.scale(density, density)
  ctx.rotate(-0.112)
  const side = w < h ? 1.405 : 1.52
  ctx.beginPath()
  drawRoundRect(ctx, -side, -side, side * 2, side * 2, 0.075)
  ctx.shadowColor = 'rgba(12,7,3,.8)'
  ctx.shadowOffsetY = density * 0.035
  ctx.shadowOffsetX = -density * 0.03
  ctx.shadowBlur = density * 0.043
  ctx.fillStyle = '#10201f'
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.lineWidth = 0.009
  ctx.strokeStyle = '#666957'
  ctx.stroke()
  ctx.clip()
  const paintW = paint?.naturalWidth || paint?.width || 0
  const paintH = paint?.naturalHeight || paint?.height || 0
  if (paintW && paintH) {
    try {
      ctx.drawImage(
        paint,
        paintW * 0.265,
        paintH * 0.17,
        paintW * 0.426,
        paintH * 0.68,
        -side,
        -side,
        side * 2,
        side * 2,
      )
    } catch {
      // Keep the pine mat base and technical grid if the bitmap cannot be drawn.
    }
  }
  ctx.fillStyle = 'rgba(57,79,65,.60)'
  ctx.fillRect(-side, -side, side * 2, side * 2)
  ctx.lineWidth = 0.003
  for (let i = -14; i <= 14; i++) {
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(235,216,177,.46)' : 'rgba(235,216,177,.22)'
    ctx.beginPath()
    ctx.moveTo(i / 10, -1.4)
    ctx.lineTo(i / 10, 1.4)
    ctx.moveTo(-1.4, i / 10)
    ctx.lineTo(1.4, i / 10)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(244,221,182,.88)'
  ctx.font = 'bold .041px monospace'
  ctx.textAlign = 'center'
  for (let edge = 0; edge < 4; edge++) {
    for (let i = 0; i <= 140; i++) {
      const x = i / 50 - 1.4
      ctx.fillRect(x, -1.45, 0.003, i % 5 === 0 ? 0.05 : 0.023)
      if (i % 10 === 0) ctx.fillText(String(i / 5), x, -1.46)
    }
    ctx.rotate(Math.PI / 2)
  }
  return true
}

function screwdriver(parent, { chrome, satin, oxide, grip, rubber }) {
  const add = (geometry, material, y) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.set(0, y, 0.15)
    parent.add(mesh)
    return mesh
  }
  const cylinder = (r, len, y, material) => add(new T.CylinderGeometry(r, r, len, 32), material, y)
  cylinder(0.03, 1.08, 0.54, chrome)
  cylinder(0.051, 0.09, 0.01, satin)
  cylinder(0.053, 0.014, 0.045, chrome)
  cylinder(0.053, 0.01, 0.014, oxide)
  // The ground blade widens and flattens towards its hardened cutting edge.
  const blade = new T.CylinderGeometry(0.048, 0.03, 0.16, 24)
  const vertices = blade.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) > 0) vertices.setZ(i, vertices.getZ(i) * 0.14)
  }
  blade.computeVertexNormals()
  add(blade, satin, 1.15)
  add(new T.BoxGeometry(0.094, 0.026, 0.014), oxide, 1.234)
  const profile = [
    [0, -1.11],
    [0.086, -1.106],
    [0.124, -1.08],
    [0.143, -1.042],
    [0.15, -0.95],
    [0.15, -0.45],
    [0.144, -0.38],
    [0.128, -0.31],
    [0.102, -0.205],
    [0.107, -0.158],
    [0.145, -0.122],
    [0.144, -0.067],
    [0.096, -0.035],
    [0, -0.034],
  ]
  add(
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      48,
    ),
    grip,
    0,
  )
  const ribGeometry = new T.CapsuleGeometry(0.048, 0.51, 6, 16)
  for (let i = 0; i < 8; i++) {
    const angle = (tau * i) / 8
    const rib = add(ribGeometry, rubber, -0.69)
    rib.position.x = 0.13 * Math.sin(angle)
    rib.position.z += 0.13 * Math.cos(angle)
    rib.rotation.y = angle
    rib.scale.z = 0.72
  }
  for (const y of [-1.008, -0.365, -0.102]) cylinder(0.151, 0.036, y, rubber)
  for (const y of [-0.27, -0.245, -0.22]) cylinder(0.116 - (y + 0.22) * 0.28, 0.012, y, grip)
  cylinder(0.134, 0.013, -1.071, oxide)
  cylinder(0.092, 0.025, -1.111, rubber)
}

export function setupBench(host, texture, heroDriver, wood) {
  let benchTexture = texture
  let woodTexture = wood
  const isCompactMobile = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 700
  const lite = isCompactMobile || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4
  const renderer = createResilientBenchRenderer(true)
  const gl = renderer.getContext()
  if (!gl || gl.isContextLost()) {
    renderer.dispose()
    throw new Error('WebGL context unavailable')
  }
  if (!import.meta.env?.DEV) renderer.debug.checkShaderErrors = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  const maxTexSize = renderer.capabilities.maxTextureSize || 2048
  const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 60)
  camera.position.z = 8
  const buildEnvMap = () => {
    try {
      const env = new RoomEnvironment()
      const pm = new T.PMREMGenerator(renderer)
      const mapTarget = pm.fromScene(env, 0.04)
      env.dispose()
      pm.dispose()
      return mapTarget
    } catch (err) {
      console.warn('Bench envMap fallback', err)
      return null
    }
  }
  let lightMap = buildEnvMap()
  scene.environment = lightMap?.texture ?? null
  scene.environmentIntensity = 1.05
  const fallbackLight = new T.HemisphereLight(0xfff5e4, 0x1d3430, 1.35)
  fallbackLight.visible = !lightMap
  scene.add(fallbackLight)

  const finishes = rotorMaterials()
  const tools = makeToolMaterials()
  const items = []
  function item(x, y, angle, halfLength = 0, radius = 0.17) {
    const obj = new T.Group()
    items.push({
      obj,
      x,
      y,
      angle,
      halfLength,
      radius,
      home: { x, y },
      lift: 0,
      speed: 0,
      minZ: 0,
      tapLift: 0,
      tapLiftV: 0,
      tapX: 0,
      tapXV: 0,
      tapY: 0,
      tapYV: 0,
      tapRot: 0,
      tapRotV: 0,
    })
    scene.add(obj)
    return obj
  }
  const rotor = item(0, 0, 0)
  makeRotor(rotor, finishes, tools, lite)
  const right = item(0.81, 0.81, -0.87, 1.32, 0.32)
  const wrenchShape = spanner(right, tools, lite)
  const left = item(-0.94, -0.7, -1.12, 1.32, 0.32)
  // Both wrenches use the same geometry and materials, with independent transforms.
  for (const mesh of right.children) left.add(mesh.clone())
  for (const [x, y, h] of [
    [0.84, -0.65, 0.19],
    [0.68, -0.78, 0.14],
    [0.56, 0.85, 0.32],
    [-0.49, -0.72, 0.13],
  ]) {
    const nut = item(x, y, x * 6)
    fastener(nut, h, tools)
  }

  const driver = item(0.26, -0.79, -1.455, 1.1, 0.17)
  screwdriver(driver, tools)

  // Keep the fixed layout order for resize, and a separate bottom-to-top
  // order for objects that visitors have placed on one another.
  const stack = [...items]
  const dynamics = createBenchDynamics(items.slice(1))
  for (const entry of stack.slice(1)) {
    const bounds = new T.Box3().setFromObject(entry.obj)
    entry.minZ = bounds.min.z
    entry.slope = entry.fallSpeed = entry.roll = entry.tip = 0
    entry.massCentre = entry.obj === driver ? -0.46 : 0
    // Local centre, half-width and half-length. The shaft shouldn't pick up
    // a nearby wrench just because the handle at the other end is wider.
    const sections = entry.obj === driver
      ? [[-0.54, 0.17, 0.59], [0.64, 0.05, 0.61]]
      : entry.halfLength
        ? [[-1.3, 0.25, 0.26], [-0.04, 0.11, 1.06], [1.22, 0.29, 0.27]]
        : [[0, 0.17, 0.17]]
    entry.sections = sections.map(([offset, width, length]) => ({
      offset, width, length, round: !entry.halfLength,
      top: entry.obj === driver && offset > 0 ? 0.19 : bounds.max.z,
    }))
    entry.slices = entry.sections.flatMap(({ offset, width, length }) => {
      const count = entry.halfLength ? Math.ceil(length * 2 / 0.055) : 1
      const bottom = entry.obj === driver && offset > 0 ? 0.11 : bounds.min.z
      return Array.from({ length: count }, (_, i) => ({
        offset: offset + length * ((2 * i + 1) / count - 1),
        width, length: length / count, bottom, round: !entry.halfLength,
      }))
    })
  }

  // Pick the actual jaws, grip and shaft. Only bridge the small drilled holes
  // in the rotor and nuts, keeping the top surface first along the ray.
  const pickables = []
  const mask = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide })
  for (const { obj } of items) {
    if (obj === left || obj === right || obj === driver) {
      pickables.push(...obj.children)
      continue
    }
    const shape = obj === rotor ? new T.RingGeometry(0.23, 1, 64) : new T.CircleGeometry(0.16, 16)
    const proxy = new T.Mesh(shape, mask)
    proxy.position.z = 0.05
    if (obj !== rotor) pickables.push(...obj.children)
    obj.add(proxy)
    pickables.push(proxy)
  }

  // Soft contact darkening under each part supplements the moving directional shadows.
  const shade = document.createElement('canvas')
  shade.width = shade.height = 128
  const ctx = shade.getContext('2d')
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#000')
  gradient.addColorStop(0.65, '#0009')
  gradient.addColorStop(1, '#0000')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const shadeMap = new T.CanvasTexture(shade)
  const wrenchShadow = toolShadow(wrenchShape)
  const driverShadow = toolShadow()
  for (const entry of items) {
    const shadow = entry.obj === driver ? driverShadow : entry.halfLength ? wrenchShadow : shadeMap
    const size = entry.obj === rotor ? 2.5 : 0.55
    entry.contact = new T.Mesh(
      entry.halfLength ? new T.PlaneGeometry(128 / 144, 512 / 144) : new T.PlaneGeometry(size, size),
      new T.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }),
    )
    if (entry.halfLength) {
      // Ambient contact fades at the raised end. The directional light still
      // projects the entire tool onto the table, including the elevated end.
      entry.clearance = new T.Vector2()
      entry.contact.material.onBeforeCompile = (shader) => {
        shader.uniforms.clearance = { value: entry.clearance }
        shader.fragmentShader = 'uniform vec2 clearance;\n' + shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float gap = clearance.x + (vMapUv.y - .5) * clearance.y;
           diffuseColor.a *= 1. - smoothstep(.015, .20, gap);
           #include <opaque_fragment>`,
        )
      }
    }
    entry.contact.renderOrder = 1
    scene.add(entry.contact)
  }

  // Print the mat and wood into a single shadow-receiving surface.
  // Seed a non-empty opaque canvas first; syncTableTexture recreates the WebGL2
  // CanvasTexture whenever resize changes dimensions so immutable texStorage2D
  // never fails with GL_INVALID_VALUE on texSubImage2D.
  const table = document.createElement('canvas')
  table.width = 64
  table.height = 64
  const seedCtx = table.getContext('2d')
  if (seedCtx) {
    seedCtx.fillStyle = '#0f2323'
    seedCtx.fillRect(0, 0, 64, 64)
  }
  const createTableTexture = () => {
    const tex = new T.CanvasTexture(table)
    tex.anisotropy = maxAnisotropy
    tex.colorSpace = T.SRGBColorSpace
    tex.needsUpdate = true
    return tex
  }
  let map = createTableTexture()
  let mapWidth = table.width
  let mapHeight = table.height
  const surface = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshStandardMaterial({
      map,
      envMap: lightMap?.texture ?? null,
      envMapIntensity: 0.17,
      transparent: true,
      roughness: 1,
      bumpMap: map,
      bumpScale: 0.007,
      color: 0x92a4a4,
    }),
  )
  surface.material.customProgramCacheKey = () => 'bjm-bench-surface'
  function syncTableTexture() {
    if (!table.width || !table.height) return
    if (map && mapWidth === table.width && mapHeight === table.height) {
      map.needsUpdate = true
      return
    }
    const prevMap = map
    const nextMap = createTableTexture()
    map = nextMap
    mapWidth = table.width
    mapHeight = table.height
    surface.material.map = nextMap
    surface.material.bumpMap = nextMap
    prevMap?.dispose()
  }
  // A diagonal stripe of window light sweeps across the worn green workshop paint.
  const sunlight = { value: 0 }
  surface.material.onBeforeCompile = (shader) => {
    shader.uniforms.sunlight = sunlight
    shader.fragmentShader =
      'uniform float sunlight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float windowX = vMapUv.x*.44 - .29*vMapUv.y + .19 + sunlight;
      float beam = smoothstep(.195,.232,windowX)*(1.-smoothstep(.30,.33,windowX));
      outgoingLight *= vec3(.74,.82,.79) + beam*vec3(1.12,.91,.62);
      #include <opaque_fragment>
      `,
      )
  }
  surface.receiveShadow = true
  scene.add(surface)
  const key = new T.DirectionalLight(0xffdfad, 5.0)
  key.castShadow = true
  key.shadow.intensity = 0.82
  key.shadow.mapSize.setScalar(lite ? 512 : 1024)
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 24 })
  key.shadow.normalBias = 0.006
  key.shadow.bias = -0.00025
  scene.add(key)
  const lamp = new T.PointLight(0xffe6c3, 8.2)
  scene.add(lamp)

  const layer = host.parentElement
  const tour = host.closest('.tour')
  const copy = layer.querySelector('.bench-copy')
  const hours = layer.querySelector('.bench-hours')
  const canvas = renderer.domElement
  const suppressIntroTwist = document.documentElement.dataset.bjmLoading === 'true'
  let loader = suppressIntroTwist && (!location.hash || location.hash === '#beranda')
    ? document.getElementById('bjm-boot-loader') : null
  let blueprint = loader?.querySelector('.bjm-loader-rotor')
  let spin = blueprint?.getAnimations?.().find(animation => animation.animationName === 'bjm-rotor-spin')
  const timingDuration = spin?.effect?.getTiming?.().duration
  const blendAt = typeof timingDuration === 'number' ? timingDuration * 0.52 : 0
  host.append(canvas)
  const pointer = new T.Vector2(),
    ray = new T.Raycaster()
  let w,
    h,
    hostWidth = 0,
    hostHeight = 0,
    pixelRatio = 0,
    isMobileMode = false,
    hover,
    held,
    activePointerId = null,
    previous,
    frame,
    readyFrame = 0,
    resizeRetryFrame = 0,
    resizeRetries = 0,
    compileTimer = 0,
    disposed = false,
    contextLost = false,
    surfacePainted = false,
    needsRender = true,
    compiled = typeof renderer.compileAsync !== 'function',
    compiling = false,
    announcedReady = false,
    lastVisibility = '',
    lastBenchLift = '',
    lastLayerOpacity = '',
    lastScrimO = '',
    time = 0,
    last = 0,
    lastShadow = -Infinity,
    p = 0,
    target = 0,
    mx = 0,
    my = 0
  function ensureCompiled() {
    if (compiled || compiling || disposed || contextLost || !surfacePainted) return
    compiling = true
    const finishCompile = () => {
      if (!compiling) return
      clearTimeout(compileTimer)
      compileTimer = 0
      compiling = false
      if (disposed || contextLost) return
      compiled = true
      needsRender = true
      wake()
    }
    compileTimer = window.setTimeout(finishCompile, 2000)
    renderer.compileAsync(scene, camera).then(finishCompile, finishCompile)
  }
  function notifyReady() {
    if (announcedReady || disposed) return
    announcedReady = true
    window.dispatchEvent(new CustomEvent('bjm:bench-ready'))
  }
  function resize() {
    if (disposed) return
    const width = host.clientWidth,
      height = host.clientHeight
    if (!width || !height) {
      if (!resizeRetryFrame && resizeRetries < 12) {
        resizeRetries += 1
        resizeRetryFrame = requestAnimationFrame(() => {
          resizeRetryFrame = 0
          resize()
        })
      }
      return
    }
    if (resizeRetryFrame) {
      cancelAnimationFrame(resizeRetryFrame)
      resizeRetryFrame = 0
    }
    resizeRetries = 0
    // ResizeObserver also fires immediately after the initial explicit resize.
    const ratio = Math.min(devicePixelRatio || 1, lite ? 1.25 : 1.6, Math.sqrt((lite ? 1000000 : 2100000) / (width * height)))
    if (width === hostWidth && height === hostHeight && ratio === pixelRatio && surfacePainted) return
    lastShadow = -Infinity
    hostWidth = width
    hostHeight = height
    pixelRatio = ratio
    if (held) up()
    const mobile = width / height < 0.94
    isMobileMode = mobile || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)
    const radius = Math.min(width * (mobile ? 0.32 : 0.164), height * 0.276)
    for (const entry of items) {
      const isDriver = entry.obj === driver
      entry.obj.scale.setScalar(isDriver ? (mobile ? 0.49 : 0.9) : mobile ? 0.68 : 1)
      if (isDriver && !entry.moved) entry.angle = mobile ? -0.17 : -1.455
      if (!entry.moved && mobile) {
        const positions = [
          [0, 0],
          [0.99, 0.46],
          [-0.99, -0.46],
          [0.9, -0.59],
          [0.83, -0.7],
          [-0.8, 0.4],
          [-0.9, 0.31],
          [-0.815, -0.643],
        ]
        const [x, y] = positions[items.indexOf(entry)]
        Object.assign(entry, { x, y })
      } else if (!entry.moved) Object.assign(entry, entry.home)
    }
    w = width / (2 * radius)
    h = height / (2 * radius)
    dynamics.resize(w, h)
    for (const entry of items) updateExit(entry)
    camera.aspect = width / height
    camera.fov = (360 / Math.PI) * Math.atan(h / camera.position.z)
    camera.updateProjectionMatrix()
    surfacePainted = printBench(table, benchTexture, woodTexture || benchTexture, w, h, maxTexSize)
    if (surfacePainted) syncTableTexture()
    surface.scale.set(w * 2, h * 2, 1)
    renderer.setDrawingBufferSize(width, height, ratio)
    needsRender = true
    heroDriver?.measure()
    scroll()
    if (p < 1 && !compiled) ensureCompiled()
  }
  function updateExit(entry) {
    const { x, y, home, halfLength, radius, obj } = entry
    if (obj !== rotor) entry.exit = toolExit(x, y, home, (halfLength + radius) * obj.scale.x + 0.2, w, h)
  }
  const normal = new T.Vector3()
  const boltCentres = Array.from({ length: 6 }, () => new T.Vector3())
  function updateRotorSupports() {
    normal.set(0, 0, 1).applyQuaternion(rotor.quaternion)
    for (let i = 0; i < boltCentres.length; i++) {
      const a = (i * tau) / 6
      boltCentres[i].set(0.688 * Math.cos(a), 0.688 * Math.sin(a), 0.085)
        .multiplyScalar(rotor.scale.x).applyQuaternion(rotor.quaternion).add(rotor.position)
    }
  }
  function discHeight(slice) {
    const { x, y, width, length, scale } = slice
    const radius = (slice.round ? width : Math.hypot(width, length)) * scale
    const coverage = rotorSupport(x, y, 0, 0, radius, rotor.scale.x)
    if (!coverage) return 0
    // Project the actual tilted plane. Only the six bolt heads stand proud.
    const edge = radius * Math.hypot(normal.x, normal.y)
    let top = rotor.position.z + (0.042 * rotor.scale.x + edge - x * normal.x - y * normal.y) / normal.z
    for (const bolt of boltCentres) {
      const dx = bolt.x - x, dy = bolt.y - y
      const side = Math.max(0, Math.abs(dx * slice.c + dy * slice.s) - width * scale)
      const end = Math.max(0, Math.abs(dy * slice.c - dx * slice.s) - length * scale)
      if (Math.hypot(side, end) < 0.083 * rotor.scale.x) top = Math.max(top, bolt.z)
    }
    return coverage * Math.max(0, top)
  }
  function placeTool(entry, x, y, angle, dt) {
    const { obj, slices, lift: raised } = entry
    const scale = obj.scale.x
    const c = Math.cos(angle), s = Math.sin(angle)
    const supports = []
    for (const lower of stack) {
      if (lower === entry) break
      if (lower.obj !== rotor && dynamics.stacked(entry, lower)) supports.push(lower)
    }
    for (const slice of slices) {
      slice.c = c
      slice.s = s
      slice.scale = scale
      slice.along = slice.offset * scale
      slice.x = x - s * slice.along
      slice.y = y + c * slice.along
      let floor = discHeight(slice)
      for (const lower of supports) {
        if (lower.top <= floor) continue
        for (const other of lower.sections) {
          const overlap = toolSupport(slice, other)
          if (!overlap) continue
          // Query the height at the crossing, not the raised end of the lower tool.
          const along = (slice.y - other.y) * other.c - (slice.x - other.x) * other.s
          const reach = (slice.width * Math.abs(s * other.c - c * other.s)
            + slice.length * Math.abs(c * other.c + s * other.s)) * scale
          const extent = other.length * other.scale
          const at = T.MathUtils.clamp(along + Math.sign(lower.slope) * reach, -extent, extent)
          floor = Math.max(floor, (other.height + lower.slope * at) * overlap)
        }
      }
      slice.floor = floor + 0.002 - slice.bottom * scale
    }
    const targetSlope = restingSlope(slices, entry.massCentre * scale) * (1 - raised)
    entry.slope += (targetSlope - entry.slope) * (1 - Math.exp(-dt / 60))
    const roll = p === 0 ? entry.tip * (entry.halfLength ? 0.24 : 0.55) : 0
    entry.roll += (roll - entry.roll) * (1 - Math.exp(-dt / 65))
    const floor = supportLevel(slices, entry.slope) + Math.abs(Math.sin(entry.roll)) * entry.radius * scale
    const rest = fallToSupport(obj.position.z, entry.fallSpeed, floor + raised * 0.32, dt)
    entry.fallSpeed = rest.speed
    const perspective = 1 - rest.height / camera.position.z
    obj.position.set(x * perspective, y * perspective, rest.height)
    // Pitch about the local width axis, regardless of how the tool was turned.
    obj.rotation.set(Math.asin(T.MathUtils.clamp(entry.slope, -1, 1)), entry.roll, angle, 'ZXY')
    entry.top = 0
    for (const section of entry.sections) {
      section.c = c
      section.s = s
      section.scale = scale
      section.x = x - s * section.offset * scale
      section.y = y + c * section.offset * scale
      section.height = rest.height + (section.top + section.offset * entry.slope) * scale
      entry.top = Math.max(entry.top, section.height + Math.abs(entry.slope) * section.length * scale)
    }
  }
  function setCursor(value) {
    // The workshop's default SVG cursor is !important.
    canvas.style.setProperty('cursor', value, 'important')
  }
  function buttonBounds() {
    const rect = canvas.getBoundingClientRect()
    const x = px => ((px - rect.left) * 2 / rect.width - 1) * w
    const y = px => (1 - (px - rect.top) * 2 / rect.height) * h
    const buttons = document.querySelectorAll(
      '.bench-cta-wrap a, .bench-sign, .bjm-nav > .bjm-bar .bjm-toggle, .bjm-ai-launcher',
    )
    return Array.from(buttons, button => {
      const box = button.getBoundingClientRect()
      return { left: x(box.left), right: x(box.right), top: y(box.top), bottom: y(box.bottom) }
    }).filter(box => box.right > box.left && box.top > box.bottom)
  }
  function locate(e) {
    if (!w || !h) return
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    if (held || p > 0 || target > 0) return
    ray.setFromCamera(pointer, camera)
    const [hit] = ray.intersectObjects(pickables, false)
    hover = items.find((entry) => entry.obj === hit?.object.parent)
    setCursor(hover ? 'grab' : '')
  }
  function hasTapMotion() {
    for (const it of items) {
      if (
        it.tapLift > 0.002 ||
        Math.abs(it.tapLiftV) > 0.01 ||
        Math.abs(it.tapX) > 0.001 ||
        Math.abs(it.tapXV) > 0.01 ||
        Math.abs(it.tapY) > 0.001 ||
        Math.abs(it.tapYV) > 0.01 ||
        Math.abs(it.tapRot) > 0.002 ||
        Math.abs(it.tapRotV) > 0.01
      ) {
        return true
      }
    }
    return false
  }
  function stepTapSprings(dtSec) {
    const stiffness = 95
    const damping = 11
    const liftGravity = 18
    for (const it of items) {
      if (it.tapLift > 0 || it.tapLiftV !== 0) {
        it.tapLiftV -= liftGravity * dtSec
        it.tapLift += it.tapLiftV * dtSec
        if (it.tapLift <= 0) {
          it.tapLift = 0
          it.tapLiftV = Math.abs(it.tapLiftV) > 0.65 ? -it.tapLiftV * 0.26 : 0
        }
      }
      if (Math.abs(it.tapX) > 0.0005 || Math.abs(it.tapXV) > 0.005) {
        const ax = -stiffness * it.tapX - damping * it.tapXV
        it.tapXV += ax * dtSec
        it.tapX += it.tapXV * dtSec
      } else {
        it.tapX = it.tapXV = 0
      }
      if (Math.abs(it.tapY) > 0.0005 || Math.abs(it.tapYV) > 0.005) {
        const ay = -stiffness * it.tapY - damping * it.tapYV
        it.tapYV += ay * dtSec
        it.tapY += it.tapYV * dtSec
      } else {
        it.tapY = it.tapYV = 0
      }
      if (Math.abs(it.tapRot) > 0.001 || Math.abs(it.tapRotV) > 0.005) {
        const ar = -stiffness * it.tapRot - damping * it.tapRotV
        it.tapRotV += ar * dtSec
        it.tapRot += it.tapRotV * dtSec
      } else {
        it.tapRot = it.tapRotV = 0
      }
    }
  }
  function triggerMobileTap(entry) {
    if (entry.obj === rotor) {
      const dir = pointer.x * w >= 0 ? -1 : 1
      entry.speed = dir * 0.22
      entry.tapLiftV = Math.min(4.8, Math.max(entry.tapLiftV, 3.8))
    } else {
      const ex = entry.x * w
      const ey = entry.y * h
      const px = pointer.x * w
      const py = pointer.y * h
      const dx = ex - px
      const dy = ey - py
      const len = Math.hypot(dx, dy) || 1
      const kick = entry.halfLength ? 1.55 : 1.95
      entry.tapLiftV = Math.min(6.0, Math.max(entry.tapLiftV, entry.halfLength ? 4.8 : 5.4))
      entry.tapXV = T.MathUtils.clamp(entry.tapXV + (dx / len) * kick, -2.4, 2.4)
      entry.tapYV = T.MathUtils.clamp(entry.tapYV + (dy / len) * kick, -2.4, 2.4)
      entry.tapRotV = T.MathUtils.clamp(
        entry.tapRotV + (dx >= 0 ? 1 : -1) * (entry.halfLength ? 2.1 : 3.4),
        -4.2,
        4.2,
      )
    }
    wake()
  }
  function move(e) {
    if (e.pointerType === 'touch' || isMobileMode) return
    if (contextLost || !w || !h || (held && e.pointerId !== activePointerId)) return
    if (held && e.pointerType === 'mouse' && (e.buttons & 1) === 0) {
      up(e)
      return
    }
    locate(e)
    if (held) {
      const dx = (pointer.x - previous.x) * w
      if (held.obj === rotor) {
        const a = Math.atan2(pointer.y * h, pointer.x * w) - Math.atan2(previous.y * h, previous.x * w)
        held.speed = T.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.24, 0.24)
        held.angle += held.speed
      } else {
        // Rotate around the grabbed point so the shaft stays under the pointer.
        const ox = (held.x - previous.x) * w, oy = (held.y - previous.y) * h
        const dy = (pointer.y - previous.y) * h
        const turn = dx * 0.28 + (oy * dx - ox * dy) * 0.25
        const c = Math.cos(turn), s = Math.sin(turn)
        held.x = T.MathUtils.clamp(pointer.x + (ox * c - oy * s) / w, -0.96, 0.96)
        held.y = T.MathUtils.clamp(pointer.y + (ox * s + oy * c) / h, -0.96, 0.96)
        held.angle += turn
        dynamics.drag(e.timeStamp)
      }
      previous.copy(pointer)
    }
    wake()
  }
  function down(e) {
    if (contextLost || !w || !h || held || p > 0 || target > 0) return
    locate(e)
    if (!hover || e.button !== 0) return
    if (e.pointerType === 'touch' || isMobileMode) {
      const tapped = hover
      hover = null
      setCursor('')
      triggerMobileTap(tapped)
      return
    }
    try {
      canvas.setPointerCapture?.(e.pointerId)
    } catch {
      // Pointer leave still ends a drag when capture is unavailable.
    }
    activePointerId = e.pointerId
    held = hover
    if (held.obj !== rotor) {
      dynamics.grab(held, e.timeStamp, buttonBounds())
      stack.splice(stack.indexOf(held), 1)
      stack.push(held)
    }
    previous = pointer.clone()
    held.speed = held.obj === rotor ? 0.09 : 0
    setCursor('grabbing')
    wake()
  }
  function up(e) {
    if (activePointerId !== null) {
      if (e && e.pointerId !== activePointerId) return
      if (canvas.hasPointerCapture?.(activePointerId)) {
        try {
          canvas.releasePointerCapture(activePointerId)
        } catch {
          // Pointer capture may already be released on cancel/unmount.
        }
      }
      activePointerId = null
      dynamics.release(e?.type === 'pointerup' ? e.timeStamp : null)
    }
    held = null
    hover = null
    setCursor('')
    wake()
  }
  function scroll() {
    if (!w || !h) return
    const height = hostHeight || host.clientHeight
    if (!tour || !height) return
    const nextTarget = T.MathUtils.clamp(
      -tour.getBoundingClientRect().top / height / 1.55,
      0,
      1,
    )
    if (nextTarget === target && p === target && p === 1) return
    target = nextTarget
    if (target > 0 && p === 0) {
      if (hover || held) up()
      dynamics.halt()
      for (const entry of items) updateExit(entry)
    }
    if (!last) p = target
    wake()
  }
  function land() {
    if (disposed || !w || !h) return
    scroll()
    p = target
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
    draw(performance.now())
    last = 0
  }
  function onContextLost(e) {
    e.preventDefault()
    contextLost = true
    compiling = false
    clearTimeout(compileTimer)
    compileTimer = 0
    needsRender = true
    dynamics.halt()
    cancelAnimationFrame(frame)
    cancelAnimationFrame(readyFrame)
    frame = 0
    readyFrame = 0
    up()
    delete host.dataset.ready
    host.dataset.fallback = 'true'
    notifyReady()
    scroll()
  }
  function onContextRestored() {
    if (disposed) return
    contextLost = false
    compiled = true
    compiling = false
    clearTimeout(compileTimer)
    compileTimer = 0
    lightMap?.dispose()
    lightMap = buildEnvMap()
    scene.environment = lightMap?.texture ?? null
    fallbackLight.visible = !lightMap
    surface.material.envMap = lightMap?.texture ?? null
    surface.material.needsUpdate = true
    mapWidth = 0
    mapHeight = 0
    shadeMap.needsUpdate = true
    wrenchShadow.needsUpdate = true
    driverShadow.needsUpdate = true
    hostWidth = 0
    needsRender = true
    lastShadow = -Infinity
    resize()
    wake()
  }
  function onBlur() {
    if (held || activePointerId !== null) up()
  }
  function onVisibilityChange() {
    if (document.hidden) {
      if (held || activePointerId !== null) up()
      return
    }
    last = 0
    if (p < 1) needsRender = true
    wake()
  }
  function wake() {
    if (!disposed && !frame && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = 0
    if (disposed || !w || !h || !surfacePainted) return
    // Warm the renderer once, then give the compositor the full frame budget
    // while the opaque blueprint still covers the workbench.
    if (!contextLost && !needsRender && loader && host.dataset.ready === 'true' && typeof spin?.currentTime === 'number' &&
        spin.currentTime < blendAt && document.documentElement.dataset.bjmLoading) {
      wake()
      return
    }
    // Keep the ambient light alive at a lower cadence between interactions.
    const tapActive = hasTapMotion()
    const idleStep = lite ? 63 : isMobileMode ? 48 : 30
    const ambientOnly =
      !contextLost &&
      !needsRender &&
      !loader &&
      p < 1 &&
      !held &&
      !hover &&
      !tapActive &&
      (p > 0 || isMobileMode || !dynamics.active()) &&
      target === p &&
      Math.abs(mx - pointer.x) < 0.01 &&
      Math.abs(my - pointer.y) < 0.01 &&
      items.every((item) => Math.abs(item.speed) < 0.001 && item.lift < 0.01)
    if (ambientOnly && (now - last < idleStep || isPanelMoving())) {
      wake()
      return
    }
    const dt = last ? Math.min(64, Math.max(0, now - last)) : 16
    last = now
    const k = 1 - Math.exp(-dt / 90)
    time += dt * 0.00065
    p += (target - p) * k
    if (Math.abs(target - p) < 0.001) p = target

    const nextVisibility = p === 1 ? 'hidden' : 'visible'
    if (lastVisibility !== nextVisibility) {
      lastVisibility = nextVisibility
      layer.style.visibility = nextVisibility
    }
    if (p === 1) {
      if (!layer.inert) layer.inert = true
      heroDriver?.update(1)
      // Dismiss boot loader on deep links below the hero, but keep CSS fallback
      // intact until an actual WebGL frame paints if the visitor returns to top.
      notifyReady()
      return
    }
    if (layer.inert) layer.inert = false
    // CSS is already spinning before Three.js loads. Follow that live angle
    // while the metal comes through, then leave the very same mesh in place.
    let introAngle = 0
    if (loader) {
      if (!document.documentElement.dataset.bjmLoading || !spin) {
        loader = blueprint = spin = null
      } else if (spin.currentTime >= blendAt) {
        if (!loader.dataset.joining) loader.dataset.joining = 'true'
        introAngle = -T.MathUtils.degToRad(parseMatrixAngleDeg(getComputedStyle(blueprint).transform))
      }
    }
    mx += (pointer.x - mx) * k
    my += (pointer.y - my) * k
    const lift = ease(p, 0, 0.46),
      dive = ease(p, 0.4, 1)
    const fade = ease(p, 0.04, 0.32)
    const exit = ease(p, 0, 0.21)
    const nextBenchLift = lift.toFixed(4)
    if (lastBenchLift !== nextBenchLift) {
      lastBenchLift = nextBenchLift
      hours?.style.setProperty('--bench-lift', nextBenchLift)
    }
    const nextLayerOpacity = String(1 - ease(p, 0.89, 1))
    if (lastLayerOpacity !== nextLayerOpacity) {
      lastLayerOpacity = nextLayerOpacity
      layer.style.opacity = nextLayerOpacity
    }
    if (heroDriver) {
      heroDriver.update(p)
    } else {
      const nextScrimO = (1 - fade).toFixed(3)
      if (lastScrimO !== nextScrimO) {
        lastScrimO = nextScrimO
        copy?.style.setProperty('--scrim-o', nextScrimO)
      }
      if (copy && copy.inert !== fade > 0.85) copy.inert = fade > 0.85
    }
    if (hours && hours.inert !== lift > 0.65) hours.inert = lift > 0.65
    if (contextLost) {
      if (p !== target) wake()
      return
    }
    if (!compiled) {
      ensureCompiled()
      if (p !== target) wake()
      return
    }
    const swing = Math.sin(time)
    sunlight.value = swing * 0.018 + mx * 0.035
    key.position.set(5 + mx * 3 + swing, 4 + my * 2, 4.4)
    lamp.position.set(mx * w + 1 + swing, my * h + 0.5, 2.4)
    scene.environmentRotation.y = mx * 0.7 + swing * 0.24
    surface.material.color.setScalar(0.64 * (1 - fade * 0.965))
    if (!isMobileMode && p === 0 && target === 0) dynamics.step(dt)
    if (tapActive) stepTapSprings(dt / 1000)
    for (const entry of stack) {
      const { obj, x, y, contact } = entry
      const main = obj === rotor
      obj.visible = contact.visible = main || exit < 1
      if (!obj.visible) {
        entry.lift = 0
        continue
      }
      const liftTarget = held === entry ? (main ? 1 : 0.35) : hover === entry ? (main ? 0.48 : 0.12) : 0
      entry.lift += (liftTarget - entry.lift) * k
      if (main && held !== entry) {
        entry.angle += (entry.speed * dt) / 16
        entry.speed *= Math.exp(-dt / 310)
      }
      const z = Math.min(1, entry.lift + entry.tapLift * 0.45 * (1 - lift))
      if (main) {
        obj.position.z = 0.059 + z * 0.36 + lift * 1.15
        obj.rotation.set(
          (my * 0.33 * z + lift * 0.27) * (1 - dive),
          (-mx * 0.35 * z + lift * 0.52) * (1 - dive),
          entry.angle + (suppressIntroTwist ? introAngle : -0.46 * Math.exp(-time * 5)) + lift * 1.85 + dive * 2,
        )
        obj.scale.setScalar(1 + lift * 0.22 + Math.pow(dive, 3) * Math.hypot(w, h) * 4.2)
        if (!isMobileMode && exit < 1) updateRotorSupports()
      } else if (isMobileMode && !held) {
        const px = T.MathUtils.lerp(x * w + entry.tapX, entry.exit.x, exit)
        const py = T.MathUtils.lerp(y * h + entry.tapY, entry.exit.y, exit)
        const angle = entry.angle + entry.tapRot * (1 - exit) + exit * 0.32
        const scale = obj.scale.x
        const restZ = Math.max(0.002, 0.002 - entry.minZ * scale)
        const height = restZ + entry.tapLift * 0.42 * (1 - exit)
        const perspective = 1 - height / camera.position.z
        obj.position.set(px * perspective, py * perspective, height)
        obj.rotation.set(
          entry.tapLift * 0.22 * (1 - exit),
          entry.tapRot * 0.28 * (1 - exit),
          angle,
          'ZXY',
        )
        entry.clearance?.set(height, 0)
      } else {
        const px = T.MathUtils.lerp(x * w, entry.exit.x, exit)
        const py = T.MathUtils.lerp(y * h, entry.exit.y, exit)
        const angle = entry.angle + exit * 0.32
        placeTool(entry, px, py, angle, dt)
        entry.clearance?.set(obj.position.z, entry.slope * obj.scale.x * 512 / 144)
      }
      contact.position.set(obj.position.x, obj.position.y, 0.003)
      contact.rotation.z = obj.rotation.z
      contact.scale.copy(obj.scale)
      contact.material.opacity = (main ? 0.62 : 0.76) * (1 - z * 0.8) * (1 - lift)
    }

    surface.material.opacity = 1 - ease(p, 0.6, 0.81)
    surface.visible = p < 0.84
    // The ambient light drifts slowly. Refresh shadows immediately on interaction.
    renderer.shadowMap.autoUpdate = needsRender || !lite || !ambientOnly || now - lastShadow >= 180
    if (renderer.shadowMap.autoUpdate) lastShadow = now
    renderer.render(scene, camera)
    needsRender = false
    if (host.dataset.fallback) delete host.dataset.fallback
    if (host.dataset.ready !== 'true') {
      host.dataset.ready = 'true'
      readyFrame = requestAnimationFrame(() => {
        readyFrame = 0
        notifyReady()
      })
    }
    wake()
  }
  const observer = new ResizeObserver(resize)
  const hasFineHover =
    typeof matchMedia === 'function' ? matchMedia('(hover: hover) and (pointer: fine)').matches : true
  const events = {
    ...(hasFineHover ? { pointermove: move, pointerleave: up } : {}),
    pointerdown: down,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
    webglcontextlost: onContextLost,
    webglcontextrestored: onContextRestored,
  }
  function cleanup() {
    disposed = true
    clearTimeout(compileTimer)
    compileTimer = 0
    cancelAnimationFrame(frame)
    cancelAnimationFrame(readyFrame)
    cancelAnimationFrame(resizeRetryFrame)
    observer.disconnect()
    for (const [name, fn] of Object.entries(events)) canvas.removeEventListener(name, fn)
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('bjm:menu-landed', land)
    window.removeEventListener('blur', onBlur)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    heroDriver?.dispose()
    canvas.remove()
    delete host.dataset.ready
    delete host.dataset.fallback
    scene.traverse((o) => {
      o.geometry?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
    scene.environment = null
    shadeMap.dispose()
    wrenchShadow.dispose()
    driverShadow.dispose()
    mask.dispose()
    for (const entry of items) entry.contact.material.dispose()
    finishes.dispose()
    surface.material.dispose()
    tools.dispose()
    map?.dispose()
    lightMap?.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }
  cleanup.updateTextures = (nextPhoto, nextWood) => {
    if (nextPhoto) benchTexture = nextPhoto
    if (nextWood) woodTexture = nextWood
    if (disposed || contextLost || !w || !h) return
    if (printBench(table, benchTexture, woodTexture || benchTexture, w, h, maxTexSize)) {
      surfacePainted = true
      syncTableTexture()
      needsRender = true
      wake()
    }
  }
  try {
    observer.observe(host)
    for (const [name, fn] of Object.entries(events)) canvas.addEventListener(name, fn)
    window.addEventListener('scroll', scroll, { passive: true })
    window.addEventListener('bjm:menu-landed', land)
    window.addEventListener('blur', onBlur)
    document.addEventListener('visibilitychange', onVisibilityChange)
    resize()
    if (p < 1 && surfacePainted) ensureCompiled()
  } catch (err) {
    cleanup()
    throw err
  }
  return cleanup
}
