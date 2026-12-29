import Matter from 'matter-js'

const { Bodies, Body, Composite, Engine } = Matter

// Name, desktop x/y (%), scale, rotation, mobile x/y (%).
export const tools = [
  ['mur', 5, 29, .42, 14, 6, 22],
  ['kunci-kombinasi', 3, 44, 1.16, 12, 3, 67],
  ['baut', 10, 54, .44, 76, 12, 75],
  ['ratchet', 6, 69, 1.35, 4, 8, 86],
  ['obeng-plus', 15, 82, 1.22, -10, 21, 91],
  ['mata-sok', 23, 75, .52, 20, 26, 80],
  ['tang-kombinasi', 28, 94, 1.13, -19, 29, 97],
  ['bearing', 38, 86, .68, 9, 4, 35],
  ['pelat-penghubung', 62, 88, .67, -70, 94, 24],
  ['jangka-sorong', 72, 92, 1.27, -78, 71, 96],
  ['braket', 75, 71, .56, 20, 74, 80],
  ['tang-potong', 86, 86, 1.17, -91, 83, 92],
  ['extension-bar', 94, 70, 1.28, -103, 92, 83],
  ['kunci-inggris', 96, 49, 1.19, -93, 97, 69],
  ['kunci-l', 94, 30, .67, -68, 97, 35],
]

const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, x))

function smooth(value) {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}

function setupField(field, reduced) {
  const { clientWidth: width, clientHeight: height } = field
  const mobile = width <= 700
  const size = mobile ? Math.min(width * .21, height * .112) : Math.min(width * .135, height * .225)
  const engine = Engine.create()
  const pieces = [...field.children].map((element, index) => {
    const [, x, y, scale, rotation, mx, my] = tools[index]
    const home = { x: width * (mobile ? mx : x) / 100, y: height * (mobile ? my : y) / 100 }
    const diameter = size * scale
    const angle = rotation * Math.PI / 180
    element.style.width = diameter + 'px'
    const body = Bodies.circle(home.x, -diameter - (index % 4) * height * .22, diameter * .32, {
      restitution: .43, frictionAir: .013, angle: angle + (index % 3 - 1) * .75,
    })
    Composite.add(engine.world, body)
    return { body, home, angle, element, diameter, elapsed: 0 }
  })
  const wall = { isStatic: true }
  Composite.add(engine.world, [
    Bodies.rectangle(width / 2, height + 50, width + 200, 100, wall),
    Bodies.rectangle(-50, 0, 100, height * 6, wall),
    Bodies.rectangle(width + 50, 0, 100, height * 6, wall),
  ])

  let held = null
  let frame = 0

  let previous = performance.now()
  function paint() {
    const now = performance.now()
    const dt = Math.min(33, now - previous)
    previous = now
    let active = false

    if (!reduced && dt > 0) {
      Engine.update(engine, dt / 2)
      Engine.update(engine, dt / 2)
    }
    for (const piece of pieces) {
      const { element, body, diameter, home, angle } = piece
      if (body.isStatic && piece !== held) continue
      piece.elapsed += dt
      const settle = reduced ? 1 : clamp((piece.elapsed - 850) / 1280)
      const blend = piece === held ? 0 : smooth(settle)
      if (piece !== held && settle < 1) active = true
      const x = body.position.x * (1 - blend) + home.x * blend
      const y = body.position.y * (1 - blend) + home.y * blend
      const turn = body.angle * (1 - blend) + angle * blend
      piece.visible = { x, y, turn }
      element.style.transform = 'translate3d(' + (x - diameter / 2) + 'px,' + (y - diameter / 2) + 'px,0) rotate(' + turn + 'rad)'
      if (blend === 1 && !body.isStatic) {
        Body.setPosition(body, home)
        Body.setAngle(body, angle)
        Body.setStatic(body, true)
      }
    }
    frame = active ? requestAnimationFrame(paint) : 0
  }
  paint()

  const events = new AbortController()
  for (const piece of pieces) {
    const { element, body } = piece
    let last, velocity
    function start(event) {
      if (held || event.button !== 0) return
      held = piece
      element.setPointerCapture(event.pointerId)
      Body.setStatic(body, true)
      Body.setPosition(body, piece.visible)
      Body.setAngle(body, piece.visible.turn)
      last = event
      velocity = { x: 0, y: 0 }
    }
    function move(event) {
      if (held !== piece || event.pointerId !== last.pointerId) return
      const dx = event.clientX - last.clientX
      const dy = event.clientY - last.clientY
      const factor = 16 / Math.max(8, event.timeStamp - last.timeStamp)
      velocity = { x: clamp(dx * factor, -24, 24), y: clamp(dy * factor, -24, 24) }
      Body.setPosition(body, {
        x: clamp(body.position.x + dx, 0, width),
        y: clamp(body.position.y + dy, 0, height),
      })
      last = event
      if (!frame) frame = requestAnimationFrame(paint)
    }
    function release(event) {
      if (held !== piece || event.pointerId !== last.pointerId) return
      held = null
      Body.setStatic(body, false)
      if (!reduced) {
        if (event.timeStamp - last.timeStamp > 90) velocity = { x: 0, y: 0 }
        Body.setVelocity(body, velocity)
        Body.setAngularVelocity(body, velocity.x * .008)
        piece.elapsed = 0
      }
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const options = { signal: events.signal }
    element.addEventListener('pointerdown', start, options)
    element.addEventListener('pointermove', move, options)
    element.addEventListener('lostpointercapture', release, options)
  }
  return () => {
    events.abort()
    cancelAnimationFrame(frame)
    Engine.clear(engine)
  }
}

export function mountStickers(section) {
  const stage = section.querySelector('.tool-stage')
  const field = stage.querySelector('.tool-field')
  const copy = stage.querySelector('.tool-copy')
  const gear = stage.querySelector('.tool-gear')
  const studio = document.getElementById('anatomi')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let dispose
  let frame = 0
  let lastTime = 0
  let progress = 0
  let travel, width, height, gearWidth, maxRadius

  function render(now) {
    const top = section.getBoundingClientRect().top
    const target = motion.matches ? 0 : clamp(-top / travel)
    // Follow wheel steps continuously, but never delay a jump to another section.
    const dt = Math.min(48, now - lastTime)
    lastTime = now
    if (motion.matches || Math.abs(target - progress) > .8 || -top > travel + height * .15 || Math.abs(target - progress) < .001) {
      progress = target
    } else {
      progress += (target - progress) * (1 - Math.exp(-dt / 92))
    }
    frame = progress === target ? 0 : requestAnimationFrame(render)

    const focus = smooth((progress - .09) / .72)
    const zoom = smooth((progress - .29) / .67)
    const scale = 1 + zoom * 5
    const opening = smooth((progress - .56) / .43)
    const center = height * (.96 - .46 * focus)
    const radius = gearWidth * .11 * scale + maxRadius * opening
    const light = motion.matches ? top + height > 40 : radius < Math.hypot(width / 2 - 45, center - 34)
    stage.classList.toggle('is-light', light)
    stage.classList.toggle('dark-center', light && !motion.matches && radius > center - 35)
    copy.style.opacity = 1 - smooth(progress / .38)
    copy.style.transform = 'translateY(' + (-42 * focus) + 'px)'
    copy.inert = progress > .35
    field.inert = progress > .55
    field.style.transform = 'translate3d(0,' + smooth(progress / .78) * 55 + '%,0)'
    field.style.opacity = 1 - smooth((progress - .18) / .46)
    gear.style.transform = 'translateY(' + (center - height * .96) + 'px) scale(' + scale + ')'
    gear.style.setProperty('--turn', focus * 115 + 'deg')
    gear.style.setProperty('--iris', radius / (gearWidth * .12 * scale))

    if (motion.matches || progress === 1) {
      studio.style.clipPath = ''
    } else {
      const centerY = center - Math.max(0, travel + top)
      const reveal = radius * smooth((progress - .36) / .2)
      studio.style.clipPath = 'circle(' + reveal + 'px at 50% ' + centerY + 'px)'
    }
  }
  function scroll() {
    if (frame) return
    lastTime = performance.now() - 16
    frame = requestAnimationFrame(render)
  }
  function reset() {
    dispose?.()
    cancelAnimationFrame(frame)
    dispose = setupField(field, motion.matches)
    width = stage.clientWidth
    height = stage.clientHeight
    travel = Math.max(1, section.offsetHeight - height)
    gearWidth = gear.offsetWidth
    maxRadius = Math.hypot(stage.clientWidth, height) / 2
    progress = motion.matches ? 0 : clamp(-section.getBoundingClientRect().top / travel)
    render(performance.now())
  }
  const observer = new ResizeObserver(reset)
  observer.observe(stage)
  motion.addEventListener('change', reset)
  window.addEventListener('scroll', scroll, { passive: true })
  return () => {
    dispose?.()
    studio.style.clipPath = ''
    cancelAnimationFrame(frame)
    observer.disconnect()
    motion.removeEventListener('change', reset)
    window.removeEventListener('scroll', scroll)
  }
}
