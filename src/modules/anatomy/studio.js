import * as T from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { makeBike } from './bike.js'
const V = T.Vector3
const poses = [
  // visual centre X,Y,Z, horizontal extent, vertical extent, yaw, pitch
  [260, 138, 20, 390, 321, -0.37, 0.13],
  [478, 157, 20, 426, 358, -0.32, 0.36],
  [560, 131, 10, 358, 253, -0.3, 0.23],
  [692, 101, 67, 343, 253, 0.19, 0.16],
]
const moves = [
  {
    mudguard: [0, 45, 0],
    fork: [16, 15, 55],
    disc: [-31, 5, 79],
    caliper: [35, 29, 70],
    pads: [24, 0, 54],
    bearing: [-8, -12, 41],
  },
  {
    deck: [-14, -44, 21],
    battery: [0, 61, 53],
    ecu: [29, 13, 84],
    apron: [-57, 26, 0],
    saddle: [0, 67, 0],
    fairing: [84, 50, 0],
  },
  {
    deck: [-65, -34, 0],
    pegs: [24, -48, 48],
    fairing: [60, 114, 0],
    saddle: [55, 111, 0],
    tail: [60, 105, 0],
    tank: [59, 69, 0],
    head: [-29, 28, 43],
    piston: [-11, 10, 106],
    rod: [-3, 4, 99],
    plug: [-32, 66, 45],
    throttle: [-34, 62, 56],
    injector: [-48, 78, 72],
    radiator: [18, 28, -32],
    barrel: [5, 74, 37],
    case: [53, -66, -62],
    crank: [11, -2, 94],
    lid: [82, -43, 20],
    housing: [80, -42, 0],
    duct: [52, 33, 0],
    primary: [81, -42, 0],
    secondary: [81, -42, 0],
    belt: [81, -42, 0],
    roller: [81, -42, 0],
    clutch: [81, -42, 0],
  },
  {
    lid: [0, -69, 69],
    duct: [-3, 58, 8],
    clutch: [52, 8, 63],
    roller: [14, 53, 90],
    primary: [0, 0, 12],
    secondary: [0, 0, 4],
    rearGear: [0, 0, 22],
    pegs: [-12, 62, 35],
    gearbox: [-37, 53, 46],
    manual: [-24, -37, 61],
    auto: [-24, -37, 61],
  },
]
export function pose(model, index, detail) {
  if (index === 0) {
    if (detail === 'bars' || detail === 'headlight') return [352, 379, 25, 442, 367, -0.76, 0.15]
    if (!detail && model.zones[0].parts.includes('bars')) return [303, 249, 15, 434, 560, -0.46, 0.12]
  }
  const p = [...poses[index]]
  if (model.type !== 'matic') {
    if (index === 1) return [560, 232, 30, 447, 365, -0.36, 0.22]
    if (index === 2) return [489, 182, 20, 369, 336, -0.39, 0.18]
    if (index === 3) return [653, 122, 30, 445, 287, 0.25, 0.18]
  }
  return p
}
const gearedEngine = {
  deck: [-69, 91, -24],
  tank: [-45, 84, 0],
  apron: [-61, 35, 0],
  head: [-41, 21, 113],
  barrel: [32, 37, 123],
  plug: [-73, 58, 109],
  radiator: [-56, -29, 36],
  case: [54, -38, -62],
}
export function offset(index, key, model) {
  if (model?.type === 'matic' && index === 3 && key === 'pegs') return [0, 0, 0]
  if (model?.type !== 'matic' && index === 2 && gearedEngine[key]) return gearedEngine[key]
  return moves[index]?.[key] ?? [0, 0, 0]
}
function contact(scene, x, z, sx, sz, strength) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 1, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,' + strength + ')')
  g.addColorStop(0.6, 'rgba(0,0,0,' + strength * 0.42 + ')')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(sx, sz),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }),
  )
  shadow.position.set(x, 0.4, z)
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)
  return shadow
}
export function createStudio(canvas, model, notify) {
  const lite =
    matchMedia('(max-width: 760px)').matches ||
    navigator.hardwareConcurrency <= 4 ||
    navigator.deviceMemory <= 4
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.45 : 1.8))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000)
  const { root, groups, kit, isolate } = makeBike(model, lite)
  scene.add(root)
  const shadows = [contact(scene, 513, 0, 936, 410, 0.69), contact(scene, 511, 0, 738, 207, 0.58)]
  for (const x of [243, 757])
    shadows.push(contact(scene, x, 0, 171, 109, 0.99), contact(scene, x, 0, 103, 58, 0.98))
  scene.add(new T.HemisphereLight(0xfffaff, 0xb9afa2, 0.55))
  const aim = new T.Object3D()
  aim.position.set(520, 150, 0)
  scene.add(aim)
  for (const [x, y, z, power] of [
    [-130, 760, 480, 1.55],
    [1030, 565, -490, 2.8],
    [645, 150, 820, 0.42],
  ]) {
    const lamp = new T.DirectionalLight(0xfff9f5, power)
    lamp.target = aim
    lamp.position.set(x, y, z)
    scene.add(lamp)
    if (!lite && x < 0) {
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = T.PCFSoftShadowMap
      lamp.castShadow = true
      Object.assign(lamp.shadow.camera, {
        left: -460,
        right: 460,
        top: 470,
        bottom: -470,
        near: 120,
        far: 1900,
      })
      lamp.shadow.camera.updateProjectionMatrix()
      lamp.shadow.normalBias = 1.3
      lamp.shadow.mapSize.set(1536, 1536)
    }
  }
  // Apply emphasis after tone mapping. Keep metal reflections and roughness intact.
  for (const group of groups.values()) {
    const gain = { value: 1 }
    group.userData.light = gain
    for (const mesh of group.children) {
      const m = (mesh.material = mesh.material.clone())
      m.onBeforeCompile = (shader) => {
        shader.uniforms.emphasis = gain
        shader.fragmentShader =
          'uniform float emphasis;\n' +
          shader.fragmentShader.replace(
            '#include <colorspace_fragment>',
            '#include <colorspace_fragment>\n gl_FragColor.rgb *= emphasis;',
          )
      }
    }
  }
  const plate = canvas.parentElement
  const pins = [...plate.querySelectorAll('.orb-pin')]
  const line = plate.querySelector('.orb-line')
  let width,
    height,
    frame = 0,
    last = 0,
    disposed = false,
    inView = true,
    hover = null,
    inspection = null,
    state = {}
  let yaw = -0.39,
    pitch = 0.105,
    turn = 0,
    tilt = 0,
    panX = 0.5,
    panY = 0.52,
    scale = 0,
    change = 0
  const center = new V(520, 247, 0)
  const target = new V()
  const ray = new T.Raycaster()
  const wake = () => {
    if (!frame && !disposed && inView) frame = requestAnimationFrame(draw)
  }
  const project = (p) => {
    const v = p.clone().project(camera)
    return [((v.x + 1) * width) / 2, ((1 - v.y) * height) / 2]
  }
  function layout() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (width && height) renderer.setSize(width, height, false)
    wake()
  }
  function draw(now) {
    frame = 0
    if (!width || !height || !inView || disposed) return
    const { selected, detail, zoom } = state
    const open = selected != null,
      focus = !!inspection
    const narrow = width < 760 || height > width * 1.12
    const dt = Math.min(60, now - last)
    last = now
    let moving = false
    const ease = (a, b, speed = 0.009) => {
      if (reduced.matches || Math.abs(a - b) < 0.0002) return b
      moving = true
      return T.MathUtils.lerp(a, b, 1 - Math.exp(-dt * speed))
    }
    const [x, y, z, w, h, az, el] = open
      ? pose(model, selected, detail)
      : [model.type === 'matic' ? 520 : 533, 245, 0, 935, 695, -0.28, 0.085]
    const span = focus ? inspection.userData.size : 0
    const availW = width * (narrow ? 0.96 : 0.6),
      availH = narrow ? Math.max(height * 0.38, height - 424) : height * 0.72
    const fit = focus ? (Math.min(availW, availH) * 0.79) / span : Math.min(availW / w, availH / h)
    // Long rear fenders and high trail mudguards need extra room in portrait.
    const portraitSpan = model.type === 'matic' ? 822 : 898
    const full = Math.min(width / (narrow ? portraitSpan : 964), height / 775)
    scale = ease(scale || full, open ? fit * zoom : full)
    panX = ease(panX, !open || narrow ? 0.5 : 0.671)
    panY = ease(panY, open ? (narrow ? 0.319 : 0.495) : narrow ? 0.52 : 0.52)
    yaw = ease(yaw, (focus ? -0.35 : az) + turn, 0.015)
    pitch = ease(pitch, (focus ? 0.19 : el) + tilt, 0.015)
    const activeGroup = groups.get(detail)
    target.set(x, y, z)
    if (activeGroup && !focus) {
      const dest = activeGroup.userData.center.clone().add(new V(...offset(selected, detail, model)))
      target.lerp(dest, 0.39)
    }
    center.set(ease(center.x, target.x), ease(center.y, target.y), ease(center.z, target.z))
    if (focus) inspection.position.copy(center)
    const viewWidth = width / scale,
      viewHeight = height / scale
    Object.assign(camera, {
      left: -panX * viewWidth,
      right: (1 - panX) * viewWidth,
      top: panY * viewHeight,
      bottom: (panY - 1) * viewHeight,
    })
    camera.updateProjectionMatrix()
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(2600)
      .add(center)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    root.visible = !focus
    shadows.forEach((s) => (s.visible = !focus))
    const deploy = open && (reduced.matches || now - change > 310)
    if (open && !deploy) moving = true
    for (const [key, group] of groups) {
      const [a, b, c] = offset(deploy ? selected : null, key, model)
      const pos = group.position
      pos.set(ease(pos.x, a), ease(pos.y, b), ease(pos.z, c))
      const level = group.userData.light
      const lit =
        group.userData.zone === selected &&
        !(selected === 2 && ['fairing', 'tail', 'pipe'].includes(key)) &&
        !(
          selected === 3 &&
          ['rearRim', 'rearTire', 'shock', 'swing', 'flap', 'drum', 'pipe', 'muffler'].includes(key)
        )
      const bright =
        hover === key || (!open && hover && groups.get(hover)?.userData.zone === group.userData.zone)
      level.value = ease(
        level.value,
        focus ? 1 : bright ? 1.15 : !open ? 1 : detail === key ? 1.14 : lit ? (detail ? 0.79 : 1) : 0.55,
      )
    }
    const guidePoints = [
      [248, 110, 42],
      [444, 106, 89],
      [550, 174, 105],
      [698, 99, 109],
    ]
    if (model.type !== 'matic') {
      guidePoints[1] = ['07', '08', '11'].includes(model.id) ? [547, 244, 91] : [523, 290, 91]
      guidePoints[2] = [490, 162, 75]
    }
    pins.forEach((pin, i) => {
      // At end-on angles the four anchors would otherwise stack over one another.
      pin.style.visibility = !open && Math.abs(Math.cos(yaw)) < 0.45 ? 'hidden' : ''
      const [px, py] = project(new V(...guidePoints[i].map((v, k) => (k === 2 ? v * Math.cos(yaw) : v))))
      pin.style.left = px + 'px'
      pin.style.top = py + 'px'
    })
    if (line) {
      const key = detail || model.zones[selected]?.parts[0]
      const dest = groups.get(key)
      const anchor = dest && !focus ? dest.userData.center.clone().add(dest.position) : target.copy(center)
      if (key === 'belt' && !focus) anchor.y += 28
      const [px, py] = project(anchor)
      line.setAttribute('x2', px)
      line.setAttribute('y2', py)
    }
    renderer.render(scene, camera)
    if (moving) wake()
  }
  function discard() {
    if (!inspection) return
    scene.remove(inspection)
    if (inspection.userData.ownsGeometry) inspection.traverse((o) => o.geometry?.dispose())
    inspection = null
  }
  function set(next) {
    if (next.selected !== state.selected) {
      change = performance.now()
      hover = null
    }
    if (state.selected != null && next.selected == null) turn = tilt = 0
    if (next.selected !== state.selected || next.detail !== state.detail || next.solo !== state.solo) {
      turn = tilt = 0
      discard()
      if (next.detail && (next.solo || !groups.has(next.detail))) {
        inspection = isolate(next.detail)
        if (inspection) {
          scene.add(inspection)
          scale = (Math.min(width, height) / inspection.userData.size) * 0.52
        }
      }
      if (!inspection && state.detail) scale = Math.min(scale, width / 490)
    }
    state = next
    wake()
  }
  function hit(x, y) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(((x - r.left) * 2) / width - 1, 1 - ((y - r.top) * 2) / height), camera)
    const [first] = ray.intersectObject(inspection || root)
    if (!first) return null
    if (inspection) return { key: state.detail, zone: state.selected, isolated: true }
    const group = first.object.parent
    return { key: group.name, zone: group.userData.zone }
  }
  const resize = new ResizeObserver(layout)
  resize.observe(canvas)
  const watch = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting
    wake()
  })
  watch.observe(canvas)
  const lost = (e) => {
    e.preventDefault()
    notify('error')
  }
  canvas.addEventListener('webglcontextlost', lost)
  layout()
  if (import.meta.env?.DEV) {
    canvas.__anatomyDebug = {
      setAngle(yawOffset, pitchOffset) {
        turn = yawOffset
        tilt = pitchOffset
        if (reduced.matches) wake()
        else {
          yaw =
            (inspection
              ? -0.35
              : state.selected != null
                ? pose(model, state.selected, state.detail)[5]
                : -0.28) + turn
          pitch =
            (inspection
              ? 0.19
              : state.selected != null
                ? pose(model, state.selected, state.detail)[6]
                : 0.085) + tilt
          wake()
        }
      },
      resetAngle() {
        turn = 0
        tilt = 0
        wake()
      },
      getState() {
        return {
          modelId: model.id,
          modelName: model.name,
          selected: state.selected,
          detail: state.detail,
          solo: state.solo,
          yaw,
          pitch,
        }
      },
    }
  }
  new RGBELoader().load(
    '/anatomy/' + (lite ? 'studio-lite' : 'studio') + '.hdr',
    (map) => {
      if (disposed) return map.dispose()
      map.mapping = T.EquirectangularReflectionMapping
      scene.environment = map
      scene.environmentIntensity = 0.87
      wake()
    },
    undefined,
    () => {},
  )
  return {
    set,
    hit,
    hover(key) {
      if (key !== hover) {
        hover = key
        wake()
      }
    },
    turn(dx, dy) {
      turn += dx
      tilt = T.MathUtils.clamp(tilt + dy, -0.61, 1.05)
      wake()
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', lost)
      if (import.meta.env?.DEV) delete canvas.__anatomyDebug
      resize.disconnect()
      watch.disconnect()
      const resources = new Set()
      for (const parent of [scene, kit])
        parent.traverse((o) => {
          if (o.geometry) resources.add(o.geometry)
          if (o.shadow) resources.add(o.shadow)
          if (o.material) {
            resources.add(o.material)
            for (const t of Object.values(o.material)) if (t?.isTexture) resources.add(t)
          }
        })
      resources.forEach((r) => r.dispose())
      scene.environment?.dispose()
      renderer.dispose()
      if (!canvas.isConnected) renderer.forceContextLoss()
    },
  }
}
