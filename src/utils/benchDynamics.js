import { MathUtils } from 'three'

const { clamp } = MathUtils
const moving = b => b.vx !== 0 || b.vy !== 0 || b.spin !== 0
const stop = b => { b.vx = b.vy = b.spin = 0 }

// Reuse the support sections. A row of discs gives the shaft, grip and jaws
// separate collision widths and lets a glancing blow turn the tool.
function bodyFor(item) {
  const scale = item.obj.scale.x
  const mass = item.halfLength ? (item.halfLength / 1.32) ** 2 : 0.21
  const reach = (item.halfLength + item.radius) * scale
  const discs = []
  for (const { offset, width, length } of item.sections) {
    const end = Math.max(0, length - width)
    const count = Math.ceil(2 * end / width)
    for (let i = 0; i <= count; i++) {
      const along = offset - end + 2 * end * i / (count || 1)
      discs.push({ along: along * scale, radius: width * scale })
    }
  }
  return {
    item, discs, reach, vx: 0, vy: 0, spin: 0,
    invMass: 1 / mass, invInertia: 1 / (mass * reach * reach * (item.halfLength ? 0.38 : 0.5)),
  }
}

function contact(a, b, w, h) {
  const dx = (b.item.x - a.item.x) * w, dy = (b.item.y - a.item.y) * h
  if (dx * dx + dy * dy > (a.reach + b.reach) ** 2) return null
  const ax = -Math.sin(a.item.angle), ay = Math.cos(a.item.angle)
  const bx = -Math.sin(b.item.angle), by = Math.cos(b.item.angle)
  let hit = null
  for (const p of a.discs) {
    for (const q of b.discs) {
      const x = dx + bx * q.along - ax * p.along
      const y = dy + by * q.along - ay * p.along
      const r = p.radius + q.radius
      const d2 = x * x + y * y
      if (d2 >= r * r) continue
      const distance = Math.sqrt(d2)
      const depth = r - distance
      if (hit && depth <= hit.depth) continue
      const nx = distance ? x / distance : 1, ny = distance ? y / distance : 0
      // Signed lever arms from each centre to the line of impact.
      const armA = p.along * (ax * ny - ay * nx)
      const armB = q.along * (bx * ny - by * nx)
      const tangentA = p.along * (ax * nx + ay * ny) + p.radius
      const tangentB = q.along * (bx * nx + by * ny) - q.radius
      hit = { nx, ny, depth, armA, armB, tangentA, tangentB }
    }
  }
  return hit
}

// Find the short way off a support. Across a handle this is usually sideways,
// whereas two round parts separate along the line joining their centres.
function downhill(upper, lower, w, h, lastMotion) {
  const a = upper.item, b = lower.item
  const dx = (a.x - b.x) * w, dy = (a.y - b.y) * h
  const distance = Math.hypot(dx, dy)
  const axes = []
  for (const tool of [a, b]) {
    if (tool.halfLength) axes.push([Math.cos(tool.angle), Math.sin(tool.angle)])
  }
  if (distance > 0.001) axes.push([dx / distance, dy / distance])
  if (!axes.length) axes.push([Math.cos(lastMotion), Math.sin(lastMotion)])
  let best
  for (const [x, y] of axes) {
    const projection = dx * x + dy * y
    const extent = tool => tool.obj.scale.x * (tool.radius + tool.halfLength *
      Math.abs(y * Math.cos(tool.angle) - x * Math.sin(tool.angle)))
    const margin = extent(a) + extent(b) - Math.abs(projection)
    if (best && best.margin <= margin) continue
    const sign = Math.sign(projection || x * Math.cos(lastMotion) + y * Math.sin(lastMotion)) || 1
    best = { x: x * sign, y: y * sign, margin }
  }
  return best
}

// Planar motion uses world units / second. The 3D scene still owns height,
// tilt and the scroll animation. The rotor stays on its axle.
export function createBenchDynamics(items) {
  let w, h, bodies = [], pairs = [], grip = null, controls = []

  function resize(width, height) {
    w = width
    h = height
    grip = null
    controls = []
    bodies = items.map(bodyFor)
    pairs = []
    for (let i = 0; i < bodies.length; i++) {
      for (const b of bodies.slice(i + 1)) {
        const a = bodies[i]
        pairs.push({ a, b, stacked: !!contact(a, b, w, h) })
      }
    }
  }

  // Loose hardware can disappear entirely under a button. Deflect it off
  // the nearest edge, preserving the velocity parallel to that edge.
  function keepAccessible(body) {
    if (body.item.halfLength) return
    const { item, reach } = body
    for (const box of controls) {
      const x = item.x * w, y = item.y * h
      // Close narrow gaps between corner controls and the viewport edge.
      const left = box.left < -w + 2 * reach ? -Infinity : box.left
      const right = box.right > w - 2 * reach ? Infinity : box.right
      const bottom = box.bottom < -h + 2 * reach ? -Infinity : box.bottom
      const top = box.top > h - 2 * reach ? Infinity : box.top
      const dx = x - clamp(x, left, right), dy = y - clamp(y, bottom, top)
      const distance = Math.hypot(dx, dy)
      if (distance >= reach) continue
      let nx = dx / (distance || 1), ny = dy / (distance || 1)
      let shift = reach - distance
      if (!distance) {
        const nearest = Math.min(x - left, right - x, y - bottom, top - y)
        if (!Number.isFinite(nearest)) continue
        nx = nearest === x - left ? -1 : nearest === right - x ? 1 : 0
        ny = nx ? 0 : nearest === y - bottom ? -1 : 1
        shift += nearest
      }
      item.x += nx * shift / w
      item.y += ny * shift / h
      const impact = Math.min(0, nx * body.vx + ny * body.vy)
      body.vx -= 1.22 * nx * impact
      body.vy -= 1.22 * ny * impact
    }
  }

  function translate(body, dx, dy) {
    const item = body.item
    item.x += dx / w
    item.y += dy / h
    keepAccessible(body)
    const { x, y } = item
    const limitX = item.halfLength ? 0.96 : 1 - body.reach / w
    const limitY = item.halfLength ? 0.96 : 1 - body.reach / h
    item.x = clamp(x, -limitX, limitX)
    item.y = clamp(y, -limitY, limitY)
    // Keep a grip point in reach, including for long tools cropped at rest.
    if (item.x !== x && body.vx * x > 0) body.vx *= -0.25
    if (item.y !== y && body.vy * y > 0) body.vy *= -0.25
    item.moved = true
  }

  function collide(pair, placing = false) {
    const { a, b } = pair
    const hit = contact(a, b, w, h)
    // A tool being set down may overlap in plan view. Resolve its support
    // after release instead of applying an instantaneous separation impulse.
    if (!hit || placing) {
      pair.stacked = !!hit && hit.depth > 0.002
      pair.slide = null
      return
    }
    if (pair.stacked) return
    const { nx, ny, depth, armA, armB, tangentA, tangentB } = hit
    const ma = a === grip?.body ? 0 : a.invMass
    const mb = b === grip?.body ? 0 : b.invMass
    const ia = ma ? a.invInertia : 0, ib = mb ? b.invInertia : 0
    const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny + armA * a.spin - armB * b.spin
    const impulse = Math.max(0, closing) * 1.27 / (ma + mb + armA ** 2 * ia + armB ** 2 * ib)
    // Friction at the contact patch spins even a circular nut on a side hit.
    const slip = (a.vy - b.vy) * nx - (a.vx - b.vx) * ny + tangentA * a.spin - tangentB * b.spin
    const friction = clamp(slip / (ma + mb + tangentA ** 2 * ia + tangentB ** 2 * ib), -0.2 * impulse, 0.2 * impulse)
    const ix = nx * impulse - ny * friction, iy = ny * impulse + nx * friction
    const correction = depth / (ma + mb)
    if (ma) {
      a.vx -= ix * ma
      a.vy -= iy * ma
      a.spin = clamp(a.spin - (impulse * armA + friction * tangentA) * ia, -4, 4)
      translate(a, -nx * correction * ma, -ny * correction * ma)
    }
    if (mb) {
      b.vx += ix * mb
      b.vy += iy * mb
      b.spin = clamp(b.spin + (impulse * armB + friction * tangentB) * ib, -4, 4)
      translate(b, nx * correction * mb, ny * correction * mb)
    }
  }

  function grab(item, time, buttons = []) {
    controls = buttons
    const body = bodies.find(b => b.item === item)
    stop(body)
    for (const pair of pairs) {
      if (pair.a === body || pair.b === body) pair.slide = null
    }
    grip = { body, time, x: item.x, y: item.y, angle: item.angle, direction: item.angle }
  }

  function drag(time) {
    const { body, x, y, angle } = grip
    const { item } = body
    const dx = (item.x - x) * w, dy = (item.y - y) * h
    const turn = item.angle - angle
    if (dx || dy || turn) {
      item.moved = true
      grip.direction = Math.atan2(dy, dx)
    }
    const elapsed = Math.max(1, time - grip.time)
    const weight = 1 - Math.exp(-elapsed / 36)
    body.vx += (dx * 1000 / elapsed - body.vx) * weight
    body.vy += (dy * 1000 / elapsed - body.vy) * weight
    body.spin += (turn * 1000 / elapsed - body.spin) * weight
    const speed = Math.hypot(body.vx, body.vy)
    const cap = 6 / Math.max(6, speed)
    body.vx *= cap
    body.vy *= cap
    body.spin = clamp(body.spin, -3, 3)
    Object.assign(grip, { time, x: item.x, y: item.y, angle: item.angle })
    // Sweep between pointer events so a quick swing can't skip a small nut.
    const steps = Math.ceil((Math.hypot(dx, dy) + Math.abs(turn) * body.reach) / 0.06)
    for (let i = 1; i <= steps; i++) {
      item.x = x + (grip.x - x) * i / steps
      item.y = y + (grip.y - y) * i / steps
      item.angle = angle + turn * i / steps
      for (const pair of pairs) {
        if (pair.a === body || pair.b === body) collide(pair, speed < 1.6)
      }
    }
  }

  function settleStack(upper, direction) {
    const supports = pairs.filter(pair => pair.stacked && (pair.a === upper || pair.b === upper))
    for (const pair of supports) {
      const lower = pair.a === upper ? pair.b : pair.a
      const a = upper.item, b = lower.item
      const dx = (a.x - b.x) * w, dy = (a.y - b.y) * h
      const lever = dy * Math.cos(a.angle) - dx * Math.sin(a.angle)
      const braced = a.halfLength && !b.halfLength && Math.abs(lever) > upper.reach * 0.52
      const crowded = supports.length > 1 || pairs.some(other =>
        other !== pair && other.stacked && (other.a === lower || other.b === lower))
      // One end on a nut and the other on the bench is a stable bridge.
      if (braced && !crowded) continue
      const { x, y } = downhill(upper, lower, w, h, direction)
      pair.slide = { upper, lower, x, y, age: 0, lever }
    }
  }

  function slideOff(pair, dt) {
    const slide = pair.slide
    const { upper, lower, x, y, lever } = slide
    slide.age += dt
    // Let the part drop onto its support first, then tip and slip. Stop
    // applying force if wedged between two other tools or a table edge.
    if (slide.age > 1.25) {
      pair.slide = null
      return
    }
    const force = 10 * MathUtils.smoothstep(slide.age, 0.045, 0.16)
    const impulse = force * dt / (upper.invMass + lower.invMass * 0.36)
    const roll = x * Math.cos(upper.item.angle) + y * Math.sin(upper.item.angle)
    upper.vx += x * impulse * upper.invMass
    upper.vy += y * impulse * upper.invMass
    upper.spin += clamp(lever * roll, -1, 1) * force * dt * 0.65
    upper.item.tip = roll * MathUtils.smoothstep(slide.age, 0.045, 0.18)
    lower.vx -= x * impulse * lower.invMass * 0.36
    lower.vy -= y * impulse * lower.invMass * 0.36
  }

  function release(time) {
    if (!grip) return
    const { body, direction } = grip
    const freshness = time == null ? 0 : 1 - MathUtils.smoothstep(time - grip.time, 32, 125)
    grip = null
    if (body.item.moved) translate(body, 0, 0)
    settleStack(body, direction)
    const speed = Math.hypot(body.vx, body.vy)
    if (speed * freshness < 0.65) return stop(body)
    const carry = (0.86 - 0.4 / speed) * freshness
    body.vx *= carry
    body.vy *= carry
    body.spin = clamp(body.spin * carry * 0.7 + body.vy * 0.21, -1.9, 1.9)
  }

  function step(ms) {
    for (const body of bodies) body.item.tip = 0
    if (!active()) return
    const steps = Math.ceil(ms / (1000 / 120))
    const dt = ms / steps / 1000
    for (let i = 0; i < steps; i++) {
      for (const pair of pairs) {
        if (pair.slide) slideOff(pair, dt)
      }
      for (const b of bodies) {
        if (b === grip?.body || !moving(b)) continue
        const speed = Math.hypot(b.vx, b.vy)
        const drag = speed ? Math.max(0, Math.min(1, 7 / speed) * Math.exp(-2.7 * dt) - 1.6 * dt / speed) : 0
        b.vx *= drag
        b.vy *= drag
        b.spin = Math.sign(b.spin) * Math.max(0, Math.abs(b.spin) * Math.exp(-3.5 * dt) - 0.7 * dt)
        translate(b, b.vx * dt, b.vy * dt)
        b.item.angle += b.spin * dt
      }
      for (const pair of pairs) {
        if (pair.a === grip?.body || pair.b === grip?.body) continue
        if (pair.slide || moving(pair.a) || moving(pair.b)) collide(pair)
      }
    }
  }

  function active() {
    return pairs.some(pair => pair.slide) || bodies.some(b => b !== grip?.body && moving(b))
  }
  function halt() {
    grip = null
    // During scroll the scene skips step(). Preserve unsettled supports so
    // gravity resumes on return without relaunching a previously thrown tool.
    bodies.forEach(stop)
  }
  function stacked(a, b) {
    return pairs.some(pair => pair.stacked &&
      ((pair.a.item === a && pair.b.item === b) || (pair.b.item === a && pair.a.item === b)))
  }
  return { resize, grab, drag, release, step, active, halt, stacked }
}
