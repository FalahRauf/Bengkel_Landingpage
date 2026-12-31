import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { panelEase } from '../../utils/motion'

const areas = {
  'paket-tune-up': 'case head plug caliper',
  'paket-cvt-anti-gredek': 'lid housing primary secondary belt',
  'servis-injeksi-tb': 'throttle injector duct carb',
  'servis-rem-ganti-kampas': 'disc caliper pads drum rearDisc',
  'tambal-ban-isi-angin': 'tire rearTire',
  'rebuild-shock-depan': 'fork',
  'kaki-kaki-handling': 'bearing fork swing',
  'perbaikan-kelistrikan-spul': 'battery coil ecu stator',
  'atasi-overheat-waterpump': 'radiator barrel',
  'top-overhaul': 'head plug',
  'full-overhaul': 'head case barrel piston crank gearbox',
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const easing = 'cubic-bezier(' + panelEase.join(',') + ')'

function disposeModel(bike) {
  for (const {mesh} of bike.parts) mesh.geometry.dispose()
}

export function createServiceBike(canvas) {
  const mobile = matchMedia('(max-width: 820px)').matches ||
    navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true, stencil:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 2))
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1,1,1,-1,1,6000)
  const clay = new T.MeshStandardMaterial({color:0xf3f3f4, roughness:0.88, side:T.DoubleSide})
  const orange = new T.MeshStandardMaterial({color:0xf06d2e, emissive:0x652300, roughness:0.8, side:T.DoubleSide})
  // Stencil prevents overlapping internal parts from stacking orange opacity.
  const inside = new T.MeshBasicMaterial({
    color:0xff792e, transparent:true, opacity:0.47, depthWrite:false,
    depthFunc:T.GreaterDepth, stencilWrite:true, stencilRef:0,
    stencilFunc:T.EqualStencilFunc, stencilZPass:T.IncrementStencilOp,
  })
  const key = new T.DirectionalLight(0xffffff,1.38)
  key.position.set(-3,6,4)
  const rim = new T.DirectionalLight(0xffffff,0.82)
  rim.position.set(3,4,-4)
  scene.add(key, rim, new T.HemisphereLight(0xffffff,0xc3c3c6,1.38))

  let current, previous, animation
  let active = new Set()
  let yaw = -0.47, frame = 0, lastWidth = 0, lastHeight = 0
  let visible = true
  function draw() {
    frame = 0
    if (!visible || !current) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    if (w !== lastWidth || h !== lastHeight) {
      renderer.setSize(w,h,false)
      lastWidth = w
      lastHeight = h
    }
    const {center, size} = current
    const half = Math.max(size.y * .59, size.x * .57 * h/w)
    Object.assign(camera,{left:-half*w/h,right:half*w/h,top:half,bottom:-half})
    camera.position.set(Math.sin(yaw),.13,Math.cos(yaw)).multiplyScalar(2200).add(center)
    camera.lookAt(center)
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function invalidate() {
    if (!frame && visible && current) frame = requestAnimationFrame(draw)
  }
  function highlight() {
    for (const {mesh, hidden} of current.parts) {
      const on = active.has(mesh.name)
      mesh.material = on ? orange : clay
      hidden.visible = on
    }
  }
  async function load(code, signal) {
    const res = await fetch('/service-bikes/' + code + '.glb', {signal})
    if (!res.ok) throw new Error('Model unavailable')
    const buffer = await res.arrayBuffer()
    if (signal.aborted) return
    const {scene:root} = await loader.parseAsync(buffer, '')
    const parts = []
    const bounds = new T.Box3().setFromObject(root)
    // Each glTF node has a quantization transform. Children inherit it.
    for (const mesh of root.children) {
      mesh.material = clay
      const hidden = new T.Mesh(mesh.geometry,inside)
      mesh.add(hidden)
      parts.push({mesh, hidden})
    }
    return {code, root, parts, center:bounds.getCenter(new T.Vector3()), size:bounds.getSize(new T.Vector3())}
  }
  canvas.addEventListener('webglcontextrestored', invalidate)
  const resize = new ResizeObserver(invalidate)
  resize.observe(canvas)
  return {
    async change(code, signal) {
      if (current?.code === code) return
      const cached = previous?.code === code
      const next = cached ? previous : await load(code, signal)
      if (!next) return
      if (signal.aborted) {
        if (!cached) disposeModel(next)
        return
      }
      const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches && canvas.animate
      animation?.cancel()
      if (current && motion && visible) {
        animation = canvas.animate([{opacity:1}, {opacity:.3, transform:'translateX(-8px) scale(.97)'}],
          {duration:100, easing, fill:'forwards'})
        await animation.finished.catch(() => {})
        if (signal.aborted) {
          if (!cached) disposeModel(next)
          return
        }
      }
      if (previous && !cached) disposeModel(previous)
      if (current) scene.remove(current.root)
      previous = current
      current = next
      scene.add(current.root)
      highlight()
      cancelAnimationFrame(frame)
      draw()
      animation?.cancel()
      if (motion && visible) {
        animation = canvas.animate([
          {opacity:.3, transform:'translateX(10px) scale(.97)'},
          {opacity:1, transform:'translateX(0) scale(1)'},
        ], {duration:260, easing})
      }
    },
    cancelTransition() { animation?.cancel() },
    select(ids) {
      active = new Set(ids.flatMap(id => areas[id]?.split(' ') || []))
      if (current) {
        highlight()
        invalidate()
      }
    },
    setVisible(value) {
      visible = value
      if (visible) invalidate()
    },
    rotate(delta) { yaw += delta; invalidate() },
    dispose() {
      canvas.removeEventListener('webglcontextrestored', invalidate)
      resize.disconnect()
      animation?.cancel()
      cancelAnimationFrame(frame)
      if (current) disposeModel(current)
      if (previous) disposeModel(previous)
      clay.dispose()
      orange.dispose()
      inside.dispose()
      renderer.dispose()
    },
  }
}
