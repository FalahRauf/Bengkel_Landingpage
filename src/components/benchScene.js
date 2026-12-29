import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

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
    typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 600
      ? 512
      : 1024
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
  part(group, carrier, 0.045, orange, 0.009, 48).position.z = -0.012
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

export function setupBench(host, texture, heroDriver) {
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
    color: 0xed5809,
    metalness: 0.84,
    roughness: 0.34,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
  })
  const black = metal(0x353231, 0.34),
    chrome = metal(0x979593, 0.19)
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

  // Lightweight picking geometry keeps the tiny drilled holes from interrupting a drag.
  const pickables = []
  const mask = new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide })
  for (const { obj } of items) {
    const wrench = obj === left || obj === right
    const shape =
      obj === rotor
        ? new T.RingGeometry(0.23, 1, 48)
        : wrench
          ? new T.BoxGeometry(0.34, 3, 0.12)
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
    const wrench = entry.obj === right || entry.obj === left
    const size = entry.obj === rotor ? 2.5 : 0.55
    entry.contact = new T.Mesh(
      new T.PlaneGeometry(size, wrench ? 3.85 : size),
      new T.MeshBasicMaterial({ map: shadeMap, transparent: true, depthWrite: false }),
    )
    entry.contact.renderOrder = 1
    scene.add(entry.contact)
  }

  // Only the unoccupied middle of the photo is sampled for the painted tabletop.
  const map = new T.Texture(texture)
  map.colorSpace = T.SRGBColorSpace
  map.repeat.set(0.44, 0.67)
  map.offset.set(0.26, 0.16)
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
      float windowX = vMapUv.x - .43*vMapUv.y + sunlight;
      float beam = smoothstep(.195,.232,windowX)*(1.-smoothstep(.30,.33,windowX));
      outgoingLight *= vec3(.43,.56,.55) + beam*vec3(.92,.68,.38);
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
  host.append(canvas)
  const pointer = new T.Vector2(),
    ray = new T.Raycaster()
  let w,
    h,
    hover,
    held,
    previous,
    frame,
    readyFrame = 0,
    disposed = false,
    time = 0,
    last = 0,
    p = 0,
    target = 0,
    mx = 0,
    my = 0
  function resize() {
    const width = host.clientWidth,
      height = host.clientHeight
    const mobile = width / height < 0.94
    const radius = Math.min(width * (mobile ? 0.32 : 0.164), height * 0.276)
    for (const entry of items) {
      entry.obj.scale.setScalar(mobile ? 0.68 : 1)
      if (!entry.moved && mobile) {
        const positions = [
          [0, 0],
          [0.99, 0.46],
          [-0.99, -0.46],
          [0.9, -0.59],
          [0.83, -0.7],
          [-0.8, 0.4],
          [-0.9, 0.31],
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
    surface.scale.set(w * 2, h * 2, 1)
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2100000 / (width * height))))
    renderer.setSize(width, height, false)
    heroDriver?.measure()
    scroll()
  }
  function locate(e) {
    const rect = canvas.getBoundingClientRect()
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
    locate(e)
    if (!hover || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    held = hover
    previous = pointer.clone()
    held.speed = 0.09
    canvas.style.cursor = 'grabbing'
    wake()
  }
  function up() {
    held = null
    hover = null
    canvas.style.cursor = ''
    wake()
  }
  function scroll() {
    target = T.MathUtils.clamp(
      -host.closest('.tour').getBoundingClientRect().top / host.clientHeight / 1.55,
      0,
      1,
    )
    if (!last) p = target
    wake()
  }
  function wake() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(now) {
    frame = 0
    // Keep the ambient light alive at a lower cadence between interactions.
    if (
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
    mx += (pointer.x - mx) * k
    my += (pointer.y - my) * k
    const lift = ease(p, 0, 0.46),
      dive = ease(p, 0.40, 1)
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
          entry.angle - (suppressIntroTwist ? 0 : 0.46 * Math.exp(-time * 5)) + lift * 1.85 + dive * 2,
        )
        if (p < 0.08) window.__bjmRotorAngle = obj.rotation.z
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

    surface.material.opacity = 1 - ease(p, 0.60, 0.81)
    surface.visible = p < 0.84
    renderer.render(scene, camera)
    if (!host.dataset.ready) {
      host.dataset.ready = 'true'
      readyFrame = requestAnimationFrame(() => {
        readyFrame = 0
        if (!disposed) window.dispatchEvent(new CustomEvent('bjm:bench-ready'))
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
  }
  for (const [name, fn] of Object.entries(events)) canvas.addEventListener(name, fn)
  window.addEventListener('scroll', scroll, { passive: true })
  document.addEventListener('visibilitychange', wake)
  resize()
  return () => {
    disposed = true
    cancelAnimationFrame(frame)
    cancelAnimationFrame(readyFrame)
    observer.disconnect()
    window.removeEventListener('scroll', scroll)
    document.removeEventListener('visibilitychange', wake)
    heroDriver?.dispose()
    canvas.remove()
    delete host.dataset.ready
    delete window.__bjmRotorAngle
    scene.traverse((o) => o.geometry?.dispose())
    shadeMap.dispose()
    mask.dispose()
    for (const entry of items) entry.contact.material.dispose()
    disc.material.map.dispose()
    for (const mat of [steel, orange, black, chrome, surface.material]) mat.dispose()
    map.dispose()
    lightMap.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }
}
