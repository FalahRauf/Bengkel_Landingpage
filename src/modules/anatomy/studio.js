import * as T from 'three'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { isSmoothScrolling } from '../../utils/morphNavigate.js'
import { workArea, offset } from './exploded.js'
import { makeBike, prepareBike as prepareModel } from './bike.js'
import { warmGrainCache } from './surfaces.js'
export { offset }

function isLiteDevice() {
  return (
    matchMedia('(max-width: 760px)').matches ||
    navigator.hardwareConcurrency <= 4 ||
    navigator.deviceMemory <= 4
  )
}

export function warmStudioCache() {
  warmGrainCache(isLiteDevice())
}
const V = T.Vector3
const poses = [
  // visual centre X,Y,Z, horizontal extent, vertical extent, yaw, pitch
  [289, 204, 20, 416, 458, -0.37, 0.13],
  [548, 221, 20, 571, 430, -0.32, 0.36],
  [569, 148, 35, 352, 266, -0.3, 0.23],
  [699, 112, 67, 350, 246, 0.19, 0.16],
]
export function pose(model, index, detail) {
  if (index === 0) {
    if (detail === 'bars' || detail === 'headlight') return [352, 379, 25, 442, 367, -0.76, 0.15]
    if (!detail && model.zones[0].parts.includes('bars')) return [323, 282, 15, 470, 608, -0.46, 0.12]
  }
  const p = [...poses[index]]
  if (model.type !== 'matic') {
    if (index === 1) return [550, 268, 30, 579, 438, -0.36, 0.22]
    if (index === 2) return [477, 200, 33, 408, 318, -0.39, 0.18]
    if (index === 3) return [653, 122, 30, 445, 287, 0.25, 0.18]
  }
  return p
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
function createResilientStudioRenderer(canvas) {
  const attempts = [
    { canvas, alpha: true, antialias: true, powerPreference: 'default' },
    { canvas, alpha: true, antialias: false, powerPreference: 'default' },
    { canvas, alpha: true, antialias: false, powerPreference: 'low-power' },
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

export function prepareBike(model, cancelled) {
  return prepareModel(model, isLiteDevice(), cancelled)
}

export function disposePreparedBike(prepared) {
  const bike = prepared?.bike
  if (!bike) return
  const resources = new Set()
  for (const parent of [bike.root, bike.kit]) {
    parent?.traverse((o) => {
      if (o.geometry) resources.add(o.geometry)
      if (o.material) {
        resources.add(o.material)
        for (const t of Object.values(o.material)) if (t?.isTexture && !t.userData?.shared) resources.add(t)
      }
    })
  }
  resources.forEach((r) => r.dispose())
}

export function createStudio(canvas, initialModel, notify, onSnapshot = null, prepared = null) {
  let model = initialModel
  const lite = isLiteDevice()
  const renderer = createResilientStudioRenderer(canvas)
  if (!import.meta.env?.DEV) renderer.debug.checkShaderErrors = false
  renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 1.5))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 6000)
  // Apply emphasis after tone mapping. Keep metal reflections and roughness intact.
  function mountBike(nextModel, built = makeBike(nextModel, lite)) {
    const originals = new Set()
    for (const group of built.groups.values()) {
      const gain = { value: 1 }
      group.userData.light = gain
      const reveal = { value: 0 }
      group.userData.reveal = reveal
      for (const mesh of group.children) {
        if (mesh.material) originals.add(mesh.material)
        const m = (mesh.material = mesh.material.clone())
        m.customProgramCacheKey = () => 'bjm-anatomy-part'
        m.onBeforeCompile = (shader) => {
          shader.uniforms.emphasis = gain
          // Orthographic depth priority keeps the opened parts visible through
          // the far side of the bike on orbit, without changing their XYZ mounts.
          shader.uniforms.reveal = reveal
          shader.vertexShader =
            'uniform float reveal;\n' +
            shader.vertexShader.replace(
              '#include <project_vertex>',
              '#include <project_vertex>\n gl_Position.z -= 0.36 * reveal * gl_Position.w;',
            )
          shader.fragmentShader =
            'uniform float emphasis, reveal;\n' +
            shader.fragmentShader.replace(
              '#include <colorspace_fragment>',
              `#include <colorspace_fragment>
               gl_FragColor.rgb *= emphasis;
               // A faint rim separates dark rubber and wiring from the frame.
               float edge = 1.0 - min(abs(normal.z), 1.0);
               float edgeLight = edge * edge;
               gl_FragColor.rgb += (1.0 - gl_FragColor.rgb) * reveal * (0.048 + 0.28 * edgeLight);`,
            )
        }
      }
    }
    scene.add(built.root)
    return { ...built, originals }
  }
  function disposeBike(oldRoot, oldKit, oldOriginals) {
    scene.remove(oldRoot)
    const resources = new Set()
    for (const parent of [oldRoot, oldKit]) {
      parent.traverse((o) => {
        if (o.geometry) resources.add(o.geometry)
        if (o.material) {
          resources.add(o.material)
          for (const t of Object.values(o.material)) if (t?.isTexture && !t.userData?.shared) resources.add(t)
        }
      })
    }
    if (oldOriginals) {
      for (const m of oldOriginals) {
        resources.add(m)
        for (const t of Object.values(m)) if (t?.isTexture && !t.userData?.shared) resources.add(t)
      }
    }
    resources.forEach((r) => r.dispose())
  }
  const initialBike = prepared?.model.id === model.id && prepared.lite === lite ? prepared.bike : undefined
  if (prepared && !initialBike) disposePreparedBike(prepared)
  let { root, groups, kit, isolate, originals } = mountBike(model, initialBike)
  const shadows = [contact(scene, 513, 0, 936, 410, 0.69), contact(scene, 511, 0, 738, 207, 0.58)]
  for (const x of [243, 757])
    shadows.push(contact(scene, x, 0, 171, 109, 0.99), contact(scene, x, 0, 103, 58, 0.98))
  shadows.forEach((sh) => {
    sh.userData.baseX = sh.position.x
  })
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
      lamp.shadow.mapSize.set(1024, 1024)
    }
  }
  const plate = canvas.parentElement
  const pins = [...plate.querySelectorAll('.orb-pin')]
  const labels = [...plate.querySelectorAll('.orb-part')]
  let notes = null,
    notesCard = null,
    notesHeight = 0
  function measureNotes() {
    notesHeight = notes?.offsetHeight ?? 0
    const last = notes?.lastElementChild
    // Offset sizes ignore the transient translations of the entrance animation.
    if (last) notes.classList.toggle('orb-scroll', last.offsetTop + last.offsetHeight > notesHeight + 1)
  }
  const notesResize = new ResizeObserver(() => {
    measureNotes()
    wake()
  })
  const compact = matchMedia('(max-width: 759px), (max-aspect-ratio: 25/28)')
  let spread = 0
  const line = plate.querySelector('.orb-line')
  const anchorRing = plate.querySelector('.orb-anchor-ring')
  const anchorDot = plate.querySelector('.orb-anchor-dot')
  const cardAnchor = plate.querySelector('.orb-card-anchor')
  let width,
    height,
    frame = 0,
    viewportRaf = 0,
    hdrTimer = 0,
    compileTimer = 0,
    last = 0,
    disposed = false,
    contextLost = false,
    compiled = false,
    compileStarted = false,
    hdrDone = false,
    ioVisible = false,
    inView = false,
    lowerActive = false,
    deferredModel = null,
    stateDirty = false,
    hover = null,
    inspection = null,
    state = {},
    wantSnapshot = false
  let yaw = -0.39,
    pitch = 0.105,
    turn = 0,
    tilt = 0,
    panX = 0.5,
    panY = 0.52,
    scale = 0,
    change = 0
  const center = new V(520, 247, 0)
  const tmpTarget = new V()
  const tmpPoint = new V()
  const tmpPin = new V()
  const ray = new T.Raycaster()
  const wake = () => {
    if (!frame && !disposed && inView && !contextLost && compiled) frame = requestAnimationFrame(draw)
  }
  function startCompile() {
    if (compileStarted || disposed || contextLost) return
    if (anatomyRoot?.dataset.portalConceal === 'on' && isSmoothScrolling()) return
    compileStarted = true
    clearTimeout(hdrTimer)
    hdrTimer = 0
    let finished = false
    const finish = () => {
      if (finished) return
      finished = true
      clearTimeout(compileTimer)
      compileTimer = 0
      if (disposed || contextLost) return
      compiled = true
      wantSnapshot = true
      notify('ready')
      wake()
    }
    if (typeof renderer.compileAsync === 'function') {
      compileTimer = window.setTimeout(finish, 2500)
      renderer.compileAsync(scene, camera).then(finish, finish)
    } else {
      finish()
    }
  }
  function layout() {
    const nextW = canvas.clientWidth
    const nextH = canvas.clientHeight
    if (!nextW || !nextH) return
    // Guard against iOS Safari address-bar height-only twitches that reallocate the WebGL buffer and jitter.
    if (
      width &&
      height &&
      Math.abs(nextW - width) < 2 &&
      (Math.abs(nextH - height) < 2 || (lite && Math.abs(nextH - height) < 150))
    ) {
      return
    }
    width = nextW
    height = nextH
    renderer.setSize(width, height, false)
    wake()
  }
  const SWAP_OUT_MS = 310
  const SWAP_IN_MS = 490
  const PIVOT_X = 520
  const swap = { phase: 'idle', start: 0, pending: null, dim: 1, span: 1040 }
  function applyBikeTransform(rollX, rotY, s, rotZ = 0, shadowOpacity = 1) {
    const cos = Math.cos(rotY)
    const sin = Math.sin(rotY)
    root.scale.setScalar(s)
    root.rotation.set(0, rotY, rotZ)
    root.position.set(PIVOT_X + rollX - s * (PIVOT_X * cos), 0, s * (PIVOT_X * sin))
    shadows.forEach((sh) => {
      sh.position.x = sh.userData.baseX + rollX
      sh.material.opacity = shadowOpacity
    })
  }
  function resetBikeTransform() {
    root.position.set(0, 0, 0)
    root.rotation.set(0, 0, 0)
    root.scale.setScalar(1)
    shadows.forEach((sh) => {
      sh.position.x = sh.userData.baseX
      sh.material.opacity = 1
    })
  }
  function commitSwap(nextModel, initialDim = 1) {
    discard()
    disposeBike(root, kit, originals)
    model = nextModel
    ;({ root, groups, kit, isolate, originals } = mountBike(model))
    for (const group of groups.values()) group.userData.light.value = initialDim
    turn = 0
    tilt = 0
    hover = null
    spread = 0
  }
  function setModel(nextModel, immediate = false, options = {}) {
    if (!nextModel || disposed) return
    const deferUntilFocused = Boolean(options?.deferUntilFocused)
    if (!inView || (deferUntilFocused && lowerActive)) {
      swap.phase = 'idle'
      swap.pending = null
      swap.dim = 1
      deferredModel = nextModel.id === model.id ? null : nextModel
      return
    }
    deferredModel = null
    if (swap.phase === 'idle' && nextModel.id === model.id) return
    if (immediate) {
      swap.phase = 'idle'
      swap.pending = null
      swap.dim = 1
      if (nextModel.id !== model.id) {
        commitSwap(nextModel, 1)
      }
      resetBikeTransform()
      wantSnapshot = true
      wake()
      return
    }
    if (swap.phase !== 'idle' && swap.pending?.id === nextModel.id) return
    swap.pending = nextModel
    const activeScale = scale || Math.min((width || 1280) / 964, (height || 720) / 775)
    swap.span = Math.max(980, ((width || 1280) / Math.max(0.2, activeScale)) * 0.5 + 460)
    // Finish the current approach before changing direction on a rapid re-selection.
    if (swap.phase === 'idle') {
      swap.phase = 'out'
      swap.start = performance.now()
      hover = null
      discard()
    }
    wake()
  }
  function draw(now) {
    frame = 0
    if (!width || !height || !inView || disposed || contextLost || !compiled) return
    if (anatomyRoot?.dataset.portalConceal === 'on' && isSmoothScrolling()) return
    const { selected, detail, zoom } = state
    const open = selected != null,
      focus = !!inspection
    const narrow = compact.matches
    const area = workArea(width, height, notesHeight, narrow)
    const zone = model.zones[selected]
    const dt = Math.min(60, now - last)
    last = now
    let moving = false
    if (swap.phase === 'out') {
      const p = Math.min(1, (now - swap.start) / SWAP_OUT_MS)
      const e = p * p
      applyBikeTransform(-swap.span * e, 0.09 * e, 1 - 0.03 * e, 0, Math.max(0, 1 - p * 1.15))
      swap.dim = 1
      moving = true
      if (p >= 1) {
        const next = swap.pending
        swap.pending = null
        if (next) commitSwap(next, 1)
        // Park the new bike cleanly off-screen on the right and render 1 GPU pre-warm frame
        // so mesh creation / shader upload never eats the start of the entrance animation.
        applyBikeTransform(swap.span, -0.09, 0.985, 0, 0)
        swap.phase = 'prime'
        swap.dim = 1
      }
    } else if (swap.phase === 'prime') {
      if (swap.pending) {
        const next = swap.pending
        swap.pending = null
        commitSwap(next, 1)
        applyBikeTransform(swap.span, -0.09, 0.985, 0, 0)
        moving = true
      } else {
        // Previous frame finished uploading GPU buffers while off-screen; start clock fresh now.
        applyBikeTransform(swap.span, -0.09, 0.985, 0, 0)
        swap.phase = 'in'
        swap.start = now
        swap.dim = 1
        moving = true
      }
    } else if (swap.phase === 'in') {
      const p = Math.min(1, (now - swap.start) / SWAP_IN_MS)
      const e = 1 - Math.pow(1 - p, 3)
      // Gentle studio brake-stop nose settle near the end of arrival.
      const brakeDip = Math.sin(Math.min(1, Math.max(0, (p - 0.42) / 0.58)) * Math.PI) * 0.004
      const shadowAlpha = Math.min(1, Math.pow(p, 0.7) * 1.15)
      applyBikeTransform(swap.span * (1 - e), -0.09 * (1 - e), 0.985 + 0.015 * e, brakeDip, shadowAlpha)
      swap.dim = 1
      if (p >= 1) {
        swap.phase = 'idle'
        swap.dim = 1
        resetBikeTransform()
        if (swap.pending && swap.pending.id !== model.id) {
          swap.phase = 'out'
          swap.start = now
          moving = true
        } else {
          swap.pending = null
          wantSnapshot = true
        }
      } else {
        moving = true
      }
    }
    const ease = (a, b, speed = 0.009) => {
      if (Math.abs(a - b) < 0.0002) return b
      moving = true
      return T.MathUtils.lerp(a, b, 1 - Math.exp(-dt * speed))
    }
    const [x, y, z, w, h, az, el] = open
      ? pose(model, selected, detail)
      : [model.type === 'matic' ? 520 : 533, 245, 0, 935, 695, -0.28, 0.085]
    const span = focus ? inspection.userData.size : 0
    const availW = area.width,
      availH = area.height
    const fit = focus ? (Math.min(availW, availH) * 0.79) / span : Math.min(availW / w, availH / h)
    // Long rear fenders and high trail mudguards need extra room in portrait.
    const portraitSpan = model.type === 'matic' ? 822 : 898
    const full = Math.min(width / (narrow ? portraitSpan : 964), height / 775)
    scale = ease(scale || full, open ? fit * zoom : full)
    panX = ease(panX, open ? (area.left + area.width / 2) / width : 0.5)
    panY = ease(panY, open ? (area.top + area.height / 2) / height : 0.52)
    yaw = ease(yaw, (focus ? -0.35 : az) + turn, 0.015)
    pitch = ease(pitch, (focus ? 0.19 : el) + tilt, 0.015)
    tmpTarget.set(x, y, z)
    if (detail && !focus && groups.has(detail)) {
      const [ox, oy, oz] = offset(selected, detail, model)
      tmpPoint.copy(groups.get(detail).userData.center)
      tmpPoint.x += ox
      tmpPoint.y += oy
      tmpPoint.z += oz
      tmpTarget.lerp(tmpPoint, 0.13 + Math.max(0, zoom - 1) * 0.86)
    }
    center.set(ease(center.x, tmpTarget.x), ease(center.y, tmpTarget.y), ease(center.z, tmpTarget.z))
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
    // Read layout once before placing any pins or labels. Mobile toolbar changes
    // can change CSS height without reallocating the WebGL drawing buffer.
    const viewW = canvas.clientWidth || width
    const viewH = canvas.clientHeight || height
    const project = point => {
      point.project(camera)
      return [((point.x + 1) * viewW) / 2, ((1 - point.y) * viewH) / 2]
    }
    let x1 = width * 0.3
    let y1 = height * 0.5
    if (open && !focus && line && notes && notes.offsetWidth > 0) {
      x1 = notes.offsetLeft + notes.offsetWidth
      if (!notesCard?.isConnected) notesCard = notes.querySelector('.orb-card')
      const notesTop = notes.offsetTop - notes.offsetHeight * 0.5
      y1 = notesCard ? notesTop + notesCard.offsetTop + notesCard.offsetHeight * 0.5 : notes.offsetTop
    }
    // Open the surrounding bodywork before moving the internal assembly.
    const uncover = open && now - change > 230
    const deploy = open && now - change > 415
    if (open && !deploy) moving = true
    spread = ease(spread, deploy ? 1 : 0, 0.013)
    for (const [key, group] of groups) {
      const index = zone?.parts.indexOf(key) ?? -1
      const lit = index >= 0
      const pos = group.position
      const move = lit ? deploy : uncover
      const [a, b, c] = offset(move ? selected : null, key, model)
      pos.set(ease(pos.x, a), ease(pos.y, b), ease(pos.z, c))
      const reveal = group.userData.reveal
      reveal.value = lit && !focus ? spread : ease(reveal.value, 0, 0.02)
      if (lit && !focus) {
        tmpPoint.copy(group.userData.center).add(pos)
        const [px, py] = project(tmpPoint)
        const label = labels[index]
        if (label) {
          label.style.left = px + 'px'
          label.style.top = py - 34 + 'px'
          label.classList.toggle('is-hover', hover === key)
        }
        if (key === (detail || zone.parts[0]) && line) {
          line.setAttribute('x1', x1)
          line.setAttribute('y1', y1)
          line.setAttribute('x2', px)
          line.setAttribute('y2', py)
          if (cardAnchor) {
            cardAnchor.setAttribute('cx', x1)
            cardAnchor.setAttribute('cy', y1)
          }
          if (anchorRing) {
            anchorRing.setAttribute('cx', px)
            anchorRing.setAttribute('cy', py)
          }
          if (anchorDot) {
            anchorDot.setAttribute('cx', px)
            anchorDot.setAttribute('cy', py)
          }
        }
      }
      const level = group.userData.light
      if (swap.phase !== 'idle') {
        level.value = swap.dim
      } else {
        const bright =
          hover === key || (!open && hover && groups.get(hover)?.userData.zone === group.userData.zone)
        level.value = ease(
          level.value,
          focus ? 1 : bright ? 1.3 : !open ? 1 : detail === key ? 1.14 : lit ? (detail ? 0.9 : 1.05) : 0.55,
        )
      }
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
      pin.style.visibility =
        swap.phase !== 'idle' || (!open && Math.abs(Math.cos(yaw)) < 0.45) ? 'hidden' : ''
      const gp = guidePoints[i]
      tmpPin.set(gp[0], gp[1], gp[2] * Math.cos(yaw))
      const [px, py] = project(tmpPin)
      pin.style.left = Math.round(px) + 'px'
      pin.style.top = Math.round(py) + 'px'
    })
    renderer.render(scene, camera)
    const portalTransitioning = Boolean(
      anatomyRoot && (anatomyRoot.dataset.portalActive === 'on' || anatomyRoot.dataset.portalConceal === 'on'),
    )
    if (wantSnapshot && onSnapshot && !moving && swap.phase === 'idle' && !lowerActive && !portalTransitioning) {
      wantSnapshot = false
      if (state.selected == null && !inspection) {
        try {
          const outW = 480
          const outH = 270
          const snap = document.createElement('canvas')
          snap.width = outW
          snap.height = outH
          const sctx = snap.getContext('2d')
          if (sctx && scale > 0) {
            const dprX = canvas.width / width
            const dprY = canvas.height / height
            const cropW = 1020 * scale
            const cropH = (cropW * outH) / outW
            const x0 = width * panX - cropW / 2
            const y0 = height * panY - cropH / 2
            const sx0 = Math.max(0, x0)
            const sy0 = Math.max(0, y0)
            const sx1 = Math.min(width, x0 + cropW)
            const sy1 = Math.min(height, y0 + cropH)
            if (sx1 > sx0 && sy1 > sy0) {
              const dx = ((sx0 - x0) / cropW) * outW
              const dy = ((sy0 - y0) / cropH) * outH
              const dw = ((sx1 - sx0) / cropW) * outW
              const dh = ((sy1 - sy0) / cropH) * outH
              sctx.drawImage(
                canvas,
                sx0 * dprX,
                sy0 * dprY,
                (sx1 - sx0) * dprX,
                (sy1 - sy0) * dprY,
                dx,
                dy,
                dw,
                dh,
              )
            }
            const url = snap.toDataURL('image/webp', 0.85)
            if (url && url.startsWith('data:image/')) onSnapshot(url)
          }
        } catch {
          // Ignore snapshot failures on restricted WebGL contexts
        }
      }
    }
    if (moving) wake()
  }
  function discard() {
    if (!inspection) return
    scene.remove(inspection)
    if (inspection.userData.ownsGeometry) inspection.traverse((o) => o.geometry?.dispose())
    inspection = null
  }
  function applyState(next, forceRebuild = false) {
    const changed =
      forceRebuild ||
      next.selected !== state.selected ||
      next.detail !== state.detail ||
      next.solo !== state.solo ||
      next.zoom !== state.zoom
    if (!changed && !stateDirty) return
    const panel = plate.querySelector('.orb-notes,.orb-details')
    if (panel !== notes) {
      notesResize.disconnect()
      notes = panel
      notesCard = notes ? notes.querySelector('.orb-card') : null
      if (notes) notesResize.observe(notes)
    }
    measureNotes()
    if (next.detail !== state.detail || next.solo !== state.solo) hover = null
    if (next.selected !== state.selected) {
      spread = 0
      change = performance.now()
      hover = null
    }
    if (
      forceRebuild ||
      next.selected !== state.selected ||
      next.detail !== state.detail ||
      next.solo !== state.solo
    ) {
      if (next.selected !== state.selected || state.solo || next.solo) turn = tilt = 0
      const wasIsolated = !!inspection
      discard()
      if (next.detail && (next.solo || !groups.has(next.detail))) {
        inspection = isolate(next.detail)
        if (inspection) {
          scene.add(inspection)
          scale = (Math.min(width, height) / inspection.userData.size) * 0.52
        }
      }
      if (!inspection && wasIsolated) scale = Math.min(scale, width / 490)
    }
    state = next
    stateDirty = false
    wantSnapshot = true
    wake()
  }
  function set(next) {
    if (!inView || deferredModel) {
      if (
        next.selected !== state.selected ||
        next.detail !== state.detail ||
        next.solo !== state.solo ||
        next.zoom !== state.zoom
      ) {
        state = next
        stateDirty = true
        wantSnapshot = true
      }
      return
    }
    applyState(next)
  }
  function hit(x, y) {
    if (deferredModel) {
      const swapped = flushDeferredModel()
      if (swapped || stateDirty) applyState(state, swapped)
    }
    if (swap.phase !== 'idle') return null
    const r = canvas.getBoundingClientRect()
    if (!r.width || !r.height) return null
    ray.setFromCamera(new T.Vector2(((x - r.left) * 2) / r.width - 1, 1 - ((y - r.top) * 2) / r.height), camera)
    const hits = ray.intersectObject(inspection || root)
    if (!hits.length) return null
    if (inspection) return { key: state.detail, zone: state.selected, isolated: true }
    const zone = model.zones[state.selected]
    const hit = zone ? hits.find((h) => zone.parts.includes(h.object.parent.name)) : hits[0]
    if (!hit || (zone && spread < 0.8)) return { blocked: true }
    const group = hit.object.parent
    return { key: group.name, zone: group.userData.zone }
  }
  const resize = new ResizeObserver(layout)
  resize.observe(canvas)
  // Observe .ride-track so WebGL renders as soon as #galeri-bengkel's portal window opens over #anatomi.
  const chapter = canvas.closest('.ride-track') ?? canvas.closest('#anatomi')
  const anatomyRoot = canvas.closest('#anatomi')
  const visible = new Set()
  let cachedOilEl = null
  let cachedEstEl = null
  function readViewportFlags() {
    const vh = window.innerHeight || 900
    if (!cachedOilEl?.isConnected) cachedOilEl = document.getElementById('cek-oli')
    if (!cachedEstEl?.isConnected) cachedEstEl = document.getElementById('estimasi')
    const oilEl = cachedOilEl
    const estEl = cachedEstEl
    const oilRect = oilEl ? oilEl.getBoundingClientRect() : null
    const estRect = estEl ? estEl.getBoundingClientRect() : null
    const nextLowerActive =
      (oilRect !== null && oilRect.top < vh * 0.72) ||
      (estRect !== null && estRect.top < vh * 0.72)
    if (!ioVisible) return { occluded: true, nextLowerActive }
    const cRect = canvas.getBoundingClientRect()
    const visTop = Math.max(0, cRect.top)
    const visBottom = Math.min(vh, cRect.bottom)
    if (visBottom <= visTop) return { occluded: true, nextLowerActive }
    // Account for the wavy ::before top lip (~56px) and the lower/center band where the 3D bike renders.
    const bikeCoverThreshold = Math.max(visTop + 60, vh * 0.45)
    let occluded = false
    if (oilRect && oilRect.top <= bikeCoverThreshold) {
      if (oilRect.bottom >= visBottom - 2 || (estRect && estRect.bottom >= visBottom - 2)) {
        occluded = true
      }
    }
    if (!occluded && estRect && estRect.top <= bikeCoverThreshold && estRect.bottom >= visBottom - 2) {
      occluded = true
    }
    return { occluded, nextLowerActive }
  }
  function flushDeferredModel() {
    if (!deferredModel) return false
    const next = deferredModel
    deferredModel = null
    if (next.id !== model.id) {
      swap.phase = 'idle'
      swap.pending = null
      swap.dim = 1
      commitSwap(next, 1)
      resetBikeTransform()
      return true
    }
    return false
  }
  function syncInView() {
    if (disposed) return
    const { occluded, nextLowerActive } = readViewportFlags()
    const nextInView = ioVisible && !occluded
    lowerActive = nextLowerActive
    if (anatomyRoot) {
      const paused = nextInView ? 'false' : 'true'
      if (anatomyRoot.dataset.studioPaused !== paused) {
        anatomyRoot.dataset.studioPaused = paused
      }
    }
    if (nextInView === inView) {
      if (inView && !lowerActive && deferredModel) {
        const swapped = flushDeferredModel()
        if (swapped || stateDirty) applyState(state, swapped)
      }
      return
    }
    inView = nextInView
    if (!inView) {
      if (frame) {
        cancelAnimationFrame(frame)
        frame = 0
      }
      return
    }
    const swapped = !lowerActive ? flushDeferredModel() : false
    if (swapped || stateDirty) {
      applyState(state, swapped)
    } else {
      wake()
    }
  }
  const onViewportChange = () => {
    if (!ioVisible || viewportRaf || disposed) return
    viewportRaf = requestAnimationFrame(() => {
      viewportRaf = 0
      if (ioVisible) syncInView()
    })
  }
  const onMenuLanded = () => {
    if (viewportRaf) {
      cancelAnimationFrame(viewportRaf)
      viewportRaf = 0
    }
    if (ioVisible) syncInView()
  }
  const onSmoothScrollEnd = () => {
    if (disposed || contextLost) return
    if (!compileStarted && hdrDone) startCompile()
    if (ioVisible) syncInView()
    if (inView && compiled) wake()
  }
  const watch = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRect.height > 0) visible.add(entry.target)
      else visible.delete(entry.target)
    }
    ioVisible = visible.has(canvas) && (!chapter || visible.has(chapter))
    syncInView()
  }, { threshold: [0, 0.001] })
  watch.observe(canvas)
  if (chapter) watch.observe(chapter)
  lowerActive = readViewportFlags().nextLowerActive
  window.addEventListener('scroll', onViewportChange, { passive: true })
  window.addEventListener('resize', onViewportChange, { passive: true })
  window.addEventListener('bjm:menu-landed', onMenuLanded)
  window.addEventListener('bjm:smooth-scroll-end', onSmoothScrollEnd)
  const lost = (e) => {
    e.preventDefault()
    contextLost = true
    clearTimeout(compileTimer)
    compileTimer = 0
    if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
    notify('error')
  }
  const restored = () => {
    contextLost = false
    compiled = true
    compileStarted = true
    if (disposed) return
    if (fallbackEnvTarget) {
      fallbackEnvTarget.dispose()
      fallbackEnvTarget = null
      scene.environment = null
      ensureFallbackEnv()
    } else if (scene.environment) {
      scene.environment.needsUpdate = true
    } else {
      ensureFallbackEnv()
    }
    for (const sh of shadows) {
      if (sh.material?.map) sh.material.map.needsUpdate = true
    }
    if (width && height) renderer.setSize(width, height, false)
    wantSnapshot = true
    notify('ready')
    wake()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', restored)
  layout()
  if (import.meta.env?.DEV) {
    canvas.__anatomyDebug = {
      setAngle(yawOffset, pitchOffset) {
        turn = yawOffset
        tilt = pitchOffset
        yaw = (inspection ? -0.35 : state.selected != null ? pose(model, state.selected, state.detail)[5] : -0.28) + turn
        pitch = (inspection ? 0.19 : state.selected != null ? pose(model, state.selected, state.detail)[6] : 0.085) + tilt
        wake()
      },
      resetAngle() {
        turn = 0
        tilt = 0
        wake()
      },
      getState() {
        const activeModel = deferredModel || model
        return {
          modelId: activeModel.id,
          modelName: activeModel.name,
          selected: state.selected,
          detail: state.detail,
          solo: state.solo,
          yaw,
          pitch,
        }
      },
    }
  }
  let fallbackEnvTarget = null
  function ensureFallbackEnv() {
    if (disposed || scene.environment || fallbackEnvTarget) return
    try {
      const env = new RoomEnvironment()
      const pm = new T.PMREMGenerator(renderer)
      fallbackEnvTarget = pm.fromScene(env, 0.04)
      env.dispose()
      pm.dispose()
      scene.environment = fallbackEnvTarget.texture
      scene.environmentIntensity = 0.85
    } catch {
      // Proceed with directional/hemisphere lights if PMREM fails.
    }
  }
  hdrTimer = window.setTimeout(() => {
    hdrDone = true
    ensureFallbackEnv()
    startCompile()
  }, 650)
  new RGBELoader().load(
    '/anatomy/' + (lite ? 'studio-lite' : 'studio') + '.hdr',
    (map) => {
      if (disposed) return map.dispose()
      map.mapping = T.EquirectangularReflectionMapping
      if (fallbackEnvTarget) {
        fallbackEnvTarget.dispose()
        fallbackEnvTarget = null
      }
      scene.environment = map
      scene.environmentIntensity = 0.87
      hdrDone = true
      if (!compileStarted) {
        startCompile()
      } else {
        wantSnapshot = true
        wake()
      }
    },
    undefined,
    () => {
      hdrDone = true
      ensureFallbackEnv()
      startCompile()
    },
  )
  return {
    set,
    setModel,
    resetView() {
      if (deferredModel) {
        const swapped = flushDeferredModel()
        if (swapped || stateDirty) applyState(state, swapped)
      }
      turn = 0
      tilt = 0
      hover = null
      wantSnapshot = true
      wake()
    },
    captureSnapshot() {
      wantSnapshot = true
      wake()
    },
    hit,
    hover(key) {
      if (key !== hover) {
        hover = key
        wake()
      }
    },
    turn(dx, dy) {
      if (deferredModel) {
        const swapped = flushDeferredModel()
        if (swapped || stateDirty) applyState(state, swapped)
      }
      turn += dx
      tilt = T.MathUtils.clamp(tilt + dy, -0.61, 1.05)
      wake()
    },
    dispose() {
      disposed = true
      clearTimeout(hdrTimer)
      clearTimeout(compileTimer)
      cancelAnimationFrame(frame)
      cancelAnimationFrame(viewportRaf)
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      if (import.meta.env?.DEV) delete canvas.__anatomyDebug
      notesResize.disconnect()
      resize.disconnect()
      watch.disconnect()
      window.removeEventListener('scroll', onViewportChange)
      window.removeEventListener('resize', onViewportChange)
      window.removeEventListener('bjm:menu-landed', onMenuLanded)
      window.removeEventListener('bjm:smooth-scroll-end', onSmoothScrollEnd)
      if (anatomyRoot) delete anatomyRoot.dataset.studioPaused
      const resources = new Set()
      for (const parent of [scene, kit])
        parent.traverse((o) => {
          if (o.geometry) resources.add(o.geometry)
          if (o.shadow) resources.add(o.shadow)
          if (o.material) {
            resources.add(o.material)
            for (const t of Object.values(o.material)) if (t?.isTexture && !t.userData?.shared) resources.add(t)
          }
        })
      for (const m of originals) {
        resources.add(m)
        for (const t of Object.values(m)) if (t?.isTexture && !t.userData?.shared) resources.add(t)
      }
      resources.forEach((r) => r.dispose())
      if (fallbackEnvTarget) {
        fallbackEnvTarget.dispose()
        fallbackEnvTarget = null
      } else {
        scene.environment?.dispose()
      }
      renderer.dispose()
      if (!canvas.isConnected) renderer.forceContextLoss()
    },
  }
}
