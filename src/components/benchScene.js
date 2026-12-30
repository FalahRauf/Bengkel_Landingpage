import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { parseMatrixAngleDeg } from '../utils/rotorGeometry.js'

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

function makeRotor(group, steel, orange, black) {
  const track = ring(1, 0.704)
  for (let i = 0; i < 24; i++) {
    for (let j = 0; j < 3; j++) {
      const a = ((i + j * 0.24) * tau) / 24
      const radius = 0.78 + j * 0.077
      const vent = circle(0.023, radius * Math.cos(a), radius * Math.sin(a))
      track.holes.push(new T.Path(vent.getPoints(8)))
    }
  }
  const disc = part(group, track, 0.038, steel, 0.004, 96)
  // Lathe marks follow the surface as it turns.
  const texSize =
    typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600 ? 512 : 1024
  const pixels = document.createElement('canvas')
  pixels.width = pixels.height = texSize
  const pen = pixels.getContext('2d')
  pen.fillStyle = '#ccc'
  pen.fillRect(0, 0, texSize, texSize)
  const center = texSize / 2
  const rStart = texSize * 0.332
  const rEnd = texSize * 0.5
  const rStep = texSize === 512 ? 0.65 : 0.55
  for (let i = rStart; i < rEnd; i += rStep) {
    pen.strokeStyle = 'rgba(0,0,0,' + (0.03 + Math.random() * 0.22) + ')'
    pen.beginPath()
    pen.arc(center, center, i, 0, tau)
    pen.stroke()
  }
  const grain = new T.CanvasTexture(pixels)
  grain.repeat.set(0.49, 0.49)
  grain.offset.set(0.5, 0.5)
  // Brushed metal scatters reflections across the circular machining grooves.
  steel.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 localXY;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localXY = position.xy;',
      )
    shader.fragmentShader =
      'varying vec2 localXY;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 grainDir = normalize(localXY);
        vec3 lampDir = normalize(directionalLights[0].direction + normalize(vViewPosition));
        vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
        vec3 tx = normalize(dx*dFdy(localXY.y)-dy*dFdx(localXY.y));
        vec3 ty = normalize(dy*dFdx(localXY.x)-dx*dFdy(localXY.x));
        vec3 radial = normalize(tx * grainDir.x + ty * grainDir.y);
        float sheen = abs(dot(radial, lampDir));
        outgoingLight *= 0.18 + 1.6 * pow(1.0 - sheen, 3.0) + .4 * pow(sheen,3.);
        #include <opaque_fragment>
      `,
      )
  }
  steel.map = grain
  steel.bumpMap = grain
  steel.bumpScale = 0.0006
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
    part(group, ring(0.078, 0.028), 0.039, black).position.set(0.688 * c, 0.688 * s, 0.034)
    part(group, ring(0.054, 0.032), 0.012, steel, 0.002).position.set(0.688 * c, 0.688 * s, 0.074)
  }
  // Recess the carrier. Its bevel used to end at z=.042, exactly on the steel face.
  part(group, carrier, 0.032, orange, 0.009, 48).position.z = -0.012
  return disc
}

function spanner(parent, chrome) {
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
  part(parent, shape, 0.075, chrome, 0.018)
  const ridge = new T.Shape()
  ridge.absarc(0, 0.78, 0.05, 0, Math.PI)
  ridge.absarc(0, -0.89, 0.05, Math.PI, tau)
  part(parent, ridge, 0.012, chrome, 0.009).position.z = 0.074
}

// The mat is printed in world units, so ruler ticks stay square at any aspect ratio.
function printBench(canvas, paint, wood, w, h) {
  if (!wood?.width || !wood?.height || !paint?.width || !paint?.height || !w || !h) return
  const density = Math.min(320, 1100 / Math.max(w, h))
  canvas.width = Math.ceil(2 * w * density)
  canvas.height = Math.ceil(2 * h * density)
  const ctx = canvas.getContext('2d')
  const scale = Math.max(canvas.width / wood.width, canvas.height / wood.height)
  ctx.drawImage(wood, 0, 0, wood.width * scale, wood.height * scale)
  ctx.translate(canvas.width / 2, canvas.height / 2)
  ctx.scale(density, density)
  ctx.rotate(-0.112)
  const side = w < h ? 1.405 : 1.52
  ctx.beginPath()
  ctx.roundRect(-side, -side, side * 2, side * 2, 0.075)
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
  ctx.drawImage(
    paint,
    paint.width * 0.265,
    paint.height * 0.17,
    paint.width * 0.426,
    paint.height * 0.68,
    -side,
    -side,
    side * 2,
    side * 2,
  )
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
}

function screwdriver(parent, chrome, grip, rubber) {
  const add = (geometry, material, y) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.set(0, y, 0.127)
    parent.add(mesh)
    return mesh
  }
  const cylinder = (r, len, y, material) => add(new T.CylinderGeometry(r, r, len, 32), material, y)
  cylinder(0.031, 1.12, 0.54, chrome)
  cylinder(0.043, 0.07, 0.02, chrome)
  const bit = add(new T.CylinderGeometry(0.043, 0.032, 0.14, 16), chrome, 1.16)
  bit.scale.z = 0.32
  const profile = [
    [0, -1.11],
    [0.089, -1.105],
    [0.134, -1.056],
    [0.15, -0.97],
    [0.15, -0.38],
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
  for (let i = 0; i < 10; i++) {
    const angle = (tau * i) / 10
    const rib = add(new T.CapsuleGeometry(0.025, 0.51, 6, 10), rubber, -0.68)
    rib.position.x = 0.133 * Math.sin(angle)
    rib.position.z += 0.133 * Math.cos(angle)
  }
  for (const y of [-0.99, -0.34, -0.102]) cylinder(y === -0.34 ? 0.144 : 0.15, 0.022, y, rubber)
}

export function setupBench(host, texture, heroDriver, wood) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.05, 60)
  camera.position.z = 8
  const env = new RoomEnvironment()
  const pm = new T.PMREMGenerator(renderer)
  const lightMap = pm.fromScene(env, 0.04)
  env.dispose()
  pm.dispose()
  scene.environment = lightMap.texture
  scene.environmentIntensity = 1.05

  const metal = (color, roughness) => new T.MeshStandardMaterial({ color, metalness: 0.89, roughness })
  const steel = metal(0xe4ded4, 0.32)
  const orange = new T.MeshPhysicalMaterial({
    color: 0xb86933,
    metalness: 0.84,
    roughness: 0.34,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
  })
  const black = metal(0x353231, 0.34),
    chrome = metal(0xb9b4a4, 0.24)
  const grip = new T.MeshPhysicalMaterial({ color: 0xb65f24, roughness: 0.34, clearcoat: 0.5 })
  const rubber = new T.MeshStandardMaterial({ color: 0x182422, roughness: 0.83 })
  // Fine directional filing marks on forged steel, with occasional cross scratches.
  const swatch = document.createElement('canvas')
  swatch.width = swatch.height = 512
  const brush = swatch.getContext('2d')
  brush.fillStyle = '#cacaca'
  brush.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * 512,
      y = Math.random() * 512
    brush.strokeStyle = i % 2 ? '#ffffff3b' : '#120e0b35'
    brush.lineWidth = 0.3 + Math.random() * 0.7
    brush.beginPath()
    brush.moveTo(x, y)
    brush.lineTo(x + (i % 26 === 0 ? 18 : 1), y + Math.random() * 135)
    brush.stroke()
  }
  const scratches = new T.CanvasTexture(swatch)
  scratches.wrapS = scratches.wrapT = T.RepeatWrapping
  for (const material of [chrome, black, grip, rubber]) {
    material.roughnessMap = scratches
    material.bumpMap = scratches
    material.bumpScale = 0.0009
  }
  const items = []
  function item(x, y, angle) {
    const obj = new T.Group()
    items.push({ obj, x, y, angle, home: { x, y }, lift: 0, speed: 0 })
    scene.add(obj)
    return obj
  }
  const rotor = item(0, 0, 0)
  const disc = makeRotor(rotor, steel, orange, black)
  const right = item(0.81, 0.81, -0.87)
  spanner(right, chrome)
  const left = item(-0.94, -0.7, -1.12)
  spanner(left, chrome)
  for (const [x, y, h] of [
    [0.84, -0.65, 0.19],
    [0.68, -0.78, 0.14],
    [0.56, 0.85, 0.32],
    [-0.49, -0.72, 0.13],
  ]) {
    const nut = item(x, y, x * 6)
    part(nut, ring(0.152, 0.079, h > 0.2 ? 0 : 6), h, chrome, 0.011)
    if (h > 0.2) part(nut, ring(0.155, 0.08), 0.04, black).position.z = 0.08
  }

  const driver = item(0.26, -0.79, -1.455)
  screwdriver(driver, chrome, grip, rubber)

  // Lightweight picking geometry keeps the tiny drilled holes from interrupting a drag.
  const pickables = []
  const mask = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide })
  for (const { obj } of items) {
    const wrench = obj === left || obj === right || obj === driver
    const shape =
      obj === rotor
        ? new T.RingGeometry(0.23, 1, 48)
        : wrench
          ? new T.BoxGeometry(0.34, obj === driver ? 2.36 : 3, 0.12)
          : new T.CylinderGeometry(0.17, 0.17, 0.22, 10)
    const proxy = new T.Mesh(shape, mask)
    proxy.position.z = 0.05
    if (!wrench && obj !== rotor) proxy.rotation.x = Math.PI / 2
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
  for (const entry of items) {
    const wrench = entry.obj === right || entry.obj === left || entry.obj === driver
    const size = entry.obj === rotor ? 2.5 : 0.55
    entry.contact = new T.Mesh(
      new T.PlaneGeometry(size, wrench ? 3.85 : size),
      new T.MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false }),
    )
    entry.contact.renderOrder = 1
    scene.add(entry.contact)
  }

  // Print the mat and wood into a single shadow-receiving surface.
  const table = document.createElement('canvas')
  const map = new T.CanvasTexture(table)
  map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  map.colorSpace = T.SRGBColorSpace

  map.needsUpdate = true
  const surface = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshStandardMaterial({
      map,
      envMap: lightMap.texture,
      envMapIntensity: 0.17,
      transparent: true,
      roughness: 1,
      bumpMap: map,
      bumpScale: 0.007,
      color: 0x92a4a4,
    }),
  )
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
  key.shadow.mapSize.setScalar(1024)
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 24 })
  key.shadow.normalBias = 0.006
  key.shadow.bias = -0.00025
  scene.add(key)
  const lamp = new T.PointLight(0xffe6c3, 8.2)
  scene.add(lamp)

  const layer = host.parentElement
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
    hover,
    held,
    activePointerId = null,
    previous,
    frame,
    readyFrame = 0,
    disposed = false,
    contextLost = false,
    announcedReady = false,
    time = 0,
    last = 0,
    p = 0,
    target = 0,
    mx = 0,
    my = 0
  function notifyReady() {
    if (announcedReady || disposed) return
    announcedReady = true
    window.dispatchEvent(new CustomEvent('bjm:bench-ready'))
  }
  function resize() {
    if (disposed) return
    const width = host.clientWidth,
      height = host.clientHeight
    if (!width || !height) return
    const mobile = width / height < 0.94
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
    camera.aspect = width / height
    camera.fov = (360 / Math.PI) * Math.atan(h / camera.position.z)
    camera.updateProjectionMatrix()
    printBench(table, texture, wood || texture, w, h)
    map.needsUpdate = true
    surface.scale.set(w * 2, h * 2, 1)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2100000 / (width * height))))
    renderer.setSize(width, height, false)
    heroDriver?.measure()
    scroll()
  }
  function locate(e) {
    const rect = canvas.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      1 - ((e.clientY - rect.top) / rect.height) * 2,
    )
    ray.setFromCamera(pointer, camera)
    if (held) {
      canvas.style.cursor = 'grabbing'
      return
    }
    const [hit] = ray.intersectObjects(pickables, false)
    hover = items.find((entry) => entry.obj === hit?.object.parent)
    canvas.style.cursor = held ? 'grabbing' : hover ? 'grab' : ''
  }
  function move(e) {
    if (contextLost) return
    locate(e)
    if (held) {
      const dx = (pointer.x - previous.x) * w,
        dy = (pointer.y - previous.y) * h
      if (held.obj === rotor) {
        const a = Math.atan2(pointer.y * h, pointer.x * w) - Math.atan2(previous.y * h, previous.x * w)
        held.speed = T.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -0.24, 0.24)
        held.angle += held.speed
      } else {
        held.moved = true
        held.x = T.MathUtils.clamp(held.x + dx / w, -0.96, 0.96)
        held.y = T.MathUtils.clamp(held.y + dy / h, -0.96, 0.96)
        held.angle += dx * 0.65
      }
      previous.copy(pointer)
    }
    wake()
  }
  function down(e) {
    if (contextLost) return
    locate(e)
    if (!hover || e.button !== 0) return
    try {
      canvas.setPointerCapture?.(e.pointerId)
      activePointerId = e.pointerId
    } catch {
      activePointerId = null
    }
    held = hover
    previous = pointer.clone()
    held.speed = 0.09
    canvas.style.cursor = 'grabbing'
    wake()
  }
  function up(e) {
    if (activePointerId !== null && (!e || e.pointerId === undefined || e.pointerId === activePointerId)) {
      if (canvas.hasPointerCapture?.(activePointerId)) {
        try {
          canvas.releasePointerCapture(activePointerId)
        } catch {
          // Pointer capture may already be released on cancel/unmount.
        }
      }
      activePointerId = null
    }
    held = null
    hover = null
    canvas.style.cursor = ''
    wake()
  }
  function scroll() {
    const tour = host.closest('.tour')
    const height = host.clientHeight
    if (!tour || !height) return
    target = T.MathUtils.clamp(
      -tour.getBoundingClientRect().top / height / 1.55,
      0,
      1,
    )
    if (!last) p = target
    wake()
  }
  function land() {
    if (disposed) return
    scroll()
    p = target
    cancelAnimationFrame(frame)
    frame = 0
    last = 0
    draw(performance.now())
  }
  function onContextLost(e) {
    e.preventDefault()
    contextLost = true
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
    delete host.dataset.fallback
    map.needsUpdate = true
    scratches.needsUpdate = true
    shadeMap.needsUpdate = true
    if (disc.material.map) disc.material.map.needsUpdate = true
    resize()
    wake()
  }
  function wake() {
    if (!disposed && !frame && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = 0
    if (disposed) return
    // Warm the renderer once, then give the compositor the full frame budget
    // while the opaque blueprint still covers the workbench.
    if (!contextLost && loader && host.dataset.ready && typeof spin?.currentTime === 'number' &&
        spin.currentTime < blendAt && document.documentElement.dataset.bjmLoading) {
      wake()
      return
    }
    // Keep the ambient light alive at a lower cadence between interactions.
    if (
      !contextLost &&
      !loader &&
      p < 1 &&
      !held &&
      !hover &&
      target === p &&
      now - last < 30 &&
      Math.abs(mx - pointer.x) < 0.01 &&
      Math.abs(my - pointer.y) < 0.01 &&
      items.every((item) => Math.abs(item.speed) < 0.001 && item.lift < 0.01)
    ) {
      wake()
      return
    }
    const dt = Math.min(64, now - last || 16)
    last = now
    const k = 1 - Math.exp(-dt / 90)
    time += dt * 0.00065
    p += (target - p) * k
    if (Math.abs(target - p) < 0.001) p = target

    layer.style.visibility = p === 1 ? 'hidden' : 'visible'
    if (p === 1) {
      layer.inert = true
      heroDriver?.update(1)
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
    layer.style.setProperty('--bench-lift', lift.toFixed(4))
    layer.style.opacity = 1 - ease(p, 0.89, 1)
    if (heroDriver) {
      heroDriver.update(p)
    } else {
      layer.style.setProperty('--scrim-o', (1 - fade).toFixed(3))
      if (copy && copy.inert !== fade > 0.85) copy.inert = fade > 0.85
    }
    if (hours && hours.inert !== lift > 0.65) hours.inert = lift > 0.65
    if (contextLost) {
      if (p !== target) wake()
      return
    }
    const swing = Math.sin(time)
    sunlight.value = swing * 0.018 + mx * 0.035
    key.position.set(6 + mx * 4 + swing, 5 + my * 2, 2.9)
    lamp.position.set(mx * w + 1 + swing, my * h + 0.5, 2.4)
    scene.environmentRotation.y = mx * 0.7 + swing * 0.24
    surface.material.color.setScalar(0.64 * (1 - fade * 0.965))
    for (const entry of items) {
      const { obj, x, y, contact } = entry
      const main = obj === rotor
      entry.lift += ((held === entry ? 1 : hover === entry ? 0.48 : 0) - entry.lift) * k
      if (held !== entry) {
        entry.angle += (entry.speed * dt) / 16
        entry.speed *= Math.exp(-dt / 310)
      }
      const z = entry.lift
      if (main) {
        obj.position.z = 0.059 + z * 0.34 + lift * 1.15
        obj.rotation.set(
          (my * 0.33 * z + lift * 0.27) * (1 - dive),
          (-mx * 0.35 * z + lift * 0.52) * (1 - dive),
          entry.angle + (suppressIntroTwist ? introAngle : -0.46 * Math.exp(-time * 5)) + lift * 1.85 + dive * 2,
        )
        obj.scale.setScalar(1 + lift * 0.22 + Math.pow(dive, 3) * Math.hypot(w, h) * 4.2)
      } else {
        obj.position.set(x * w * (1 + lift * 2), y * h * (1 + lift * 2), 0.024 + z * 0.32)
        obj.rotation.set(z * 0.095, z * 0.09, entry.angle + lift * 0.7)
      }
      contact.position.set(obj.position.x, obj.position.y, 0.003)
      contact.rotation.z = obj.rotation.z
      contact.scale.copy(obj.scale)
      contact.material.opacity = (main ? 0.62 : 0.88) * (1 - z * 0.8) * (1 - lift)
    }

    surface.material.opacity = 1 - ease(p, 0.6, 0.81)
    surface.visible = p < 0.84
    renderer.render(scene, camera)
    if (!host.dataset.ready) {
      host.dataset.ready = 'true'
      readyFrame = requestAnimationFrame(() => {
        readyFrame = 0
        notifyReady()
      })
    }
    wake()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  const events = {
    pointermove: move,
    pointerdown: down,
    pointerup: up,
    pointercancel: up,
    pointerleave: up,
    lostpointercapture: up,
    webglcontextlost: onContextLost,
    webglcontextrestored: onContextRestored,
  }
  for (const [name, fn] of Object.entries(events)) canvas.addEventListener(name, fn)
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('bjm:menu-landed', land)
  document.addEventListener('visibilitychange', wake)
  resize()
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    cancelAnimationFrame(readyFrame)
    observer.disconnect()
    for (const [name, fn] of Object.entries(events)) canvas.removeEventListener(name, fn)
    window.removeEventListener('scroll', scroll)
    window.removeEventListener('bjm:menu-landed', land)
    document.removeEventListener('visibilitychange', wake)
    heroDriver?.dispose()
    canvas.remove()
    delete host.dataset.ready
    delete host.dataset.fallback
    scene.traverse((o) => o.geometry?.dispose())
    scene.environment = null
    shadeMap.dispose()
    mask.dispose()
    for (const entry of items) entry.contact.material.dispose()
    disc.material.map?.dispose()
    for (const mat of [steel, orange, black, chrome, surface.material]) mat.dispose()
    scratches.dispose()
    grip.dispose()
    rubber.dispose()
    map.dispose()
    lightMap.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }
}
