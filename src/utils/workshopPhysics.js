import Matter from 'matter-js'

const { Engine, Bodies, Body, Composite, Sleeping } = Matter
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const desktopStep = 1000 / 90
const mobileStep = 1000 / 60

// The first pass follows the scroll. Grabbing the wheel transfers it to
// the same gravity and collision simulation as the loose tools.
export function mountWorkshopPhysics(root) {
  const stage = root.querySelector('.index-stage')
  const wheel = stage.querySelector('.rolling-wheel')
  const parts = [...stage.querySelectorAll('.falling-parts button')]
  const photos = [...stage.querySelectorAll('.index-entry')]
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const engine = Engine.create({ enableSleeping:true })
  const items = new Map()
  const events = new AbortController()
  const anims = new Map()
  const exits = new Map()
  const shots = new Map()
  const spawnX = [.14,.73,.35,.88,.58,.23,.46]
  let lastP = 0, rewind, wheelReturn
  let step = desktopStep, near = true
  let w, h, r, top, track, lanes, frame, last, remainder, elapsed, active, free, previousX, progress

  function draw(el, x, y, angle) {
    el.style.visibility = 'visible'
    el.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}rad)`
  }

  function create(el,x,y,angle=0) {
    const size = el.offsetWidth
    const options = { restitution:.56, friction:.52, frictionAir:.007, angle }
    let body
    if (el === wheel) {
      body = Bodies.circle(x,y,r,{...options, density:.00045, restitution:.42})
      free = true
    } else if (el.classList.contains('part-1')) {
      body = Bodies.polygon(x,y,6,size*.39,options)
    } else {
      body = Bodies.rectangle(x,y,size*.71,el.offsetHeight*.88,{...options,chamfer:{radius:6}})
    }
    items.set(el,body)
    Composite.add(engine.world,body)
    return body
  }

  function tossPhoto(i, direction) {
    if (exits.has(i)) return
    const now = performance.now()
    if (now - (shots.get(i) ?? -1000) < 420) return
    shots.set(i,now)
    const height = Math.min(h*.23, lanes[i].top-top-12)
    const lift = Math.max(22,height) * (i%2 ? .86 : 1)
    const angle = direction * (i%2 ? 13 : -11)
    anims.get(i)?.cancel()
    anims.set(i,photos[i].animate([
      { transform:'none', easing:'cubic-bezier(.15,.67,.4,1)' },
      { transform:`translate(${direction*7}%, -${lift}px) rotate(${angle}deg)`, offset:.39, easing:'cubic-bezier(.55,0,.85,.43)' },
      { transform:'none', offset:.78, easing:'ease-out' },
      { transform:`translateY(-${lift*.08}px) rotate(${-angle*.1}deg)`, offset:.88 },
      { transform:'none' }
    ],{duration:850,delay:lanes[i].top<lanes.at(-1).top ? 85 : 0}))
  }

  function launchPhotos(fraction) {
    // Follow the returning tyre from right to left, even after it was thrown.
    let delay = 0
    for (let i=photos.length-1; i>=0; i--) {
      if (exits.has(i) || fraction < .04 + (photos.length-1-i)*.24) continue
      const photo = photos[i]
      const from = getComputedStyle(photo).transform
      anims.get(i)?.cancel()
      const angle = i%2 ? 24 : -19
      // Allow for the rotated corners so the entire image clears the stage.
      const rise = lanes[i].bottom + photo.offsetWidth*.5 + 36
      const to = `translate3d(${i%2 ? 12 : -15}%, -${rise}px, 0) rotate(${angle}deg)`
      const flight = photo.animate([{transform:from},{transform:to}], {
        delay, duration:570, easing:'cubic-bezier(.18,.59,.43,.88)', fill:'both'
      })
      photo.inert = true
      exits.set(i,flight)
      delay += 65
    }
  }

  function restorePhotos(animate) {
    exits.forEach((flight,i)=>{
      const photo = photos[i]
      const from = getComputedStyle(photo).transform
      flight.cancel()
      photo.inert = false
      if (animate) {
        anims.set(i,photo.animate([
          {transform:from}, {transform:'translateY(3%)',offset:.8}, {transform:'none'}
        ],{duration:470, easing:'ease-out'}))
      }
    })
    exits.clear()
  }

  function hitPhotos(x,y) {
    const direction = Math.sign(x-previousX)
    for (const [i,lane] of lanes.entries()) {
      const edge = direction>0 ? lane.left-r : lane.right+r
      if ((previousX-edge)*direction < 0 && (x-edge)*direction >= 0 &&
          (free ? y+r>lane.top && y-r<lane.bottom : true)) tossPhoto(i,direction)
    }
    previousX = x
  }

  function tick(now) {
    frame = 0
    if (!active) return
    const delta = Math.min(50,now-last)
    last = now
    elapsed += delta
    parts.forEach((el,i) => {
      if (items.has(el) || elapsed < i*245) return
      const x = w*spawnX[i]
      const body = create(el,x,top+el.offsetHeight/2,i*.82)
      Body.setVelocity(body,{x:(i%2 ? -1 : 1)*1.75,y:1})
      Body.setAngularVelocity(body,(i%2 ? -1 : 1)*.105)
    })
    remainder += delta
    while (remainder>=step) {
      Engine.update(engine,step)
      remainder -= step
    }
    let moving = false
    items.forEach((body,el) => {
      const { x,y } = body.position
      draw(el,x,y,body.angle)
      if (el===wheel && !body.isStatic) hitPhotos(x,y)
      if (!body.isSleeping && !body.isStatic) moving = true
    })
    if (moving || items.size < parts.length+Number(free)) frame = requestAnimationFrame(tick)
  }

  function wake() {
    if (!frame && active && !rewind) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  function reset(keepExits = false) {
    active = free = false
    lastP = 0
    rewind = wheelReturn = null
    cancelAnimationFrame(frame)
    frame = remainder = elapsed = 0
    previousX = -r
    items.clear()
    Composite.clear(engine.world,false)
    Engine.clear(engine)
    shots.clear()
    anims.forEach(a=>a.cancel())
    anims.clear()
    if (!keepExits) restorePhotos(false)
    for (const el of [wheel,...parts]) el.style.visibility='hidden'
  }

  // Return from the actual landing positions, including any user throws.
  function beginReturn() {
    cancelAnimationFrame(frame)
    frame = 0
    rewind = { from:lastP, poses:new Map() }
    const tyre = items.get(wheel)
    if (tyre) {
      wheelReturn = { from:lastP, ...tyre.position, angle:tyre.angle }
      Composite.remove(engine.world,tyre)
      items.delete(wheel)
      free = false
    }
    items.forEach((body,el)=>{
      rewind.poses.set(el,{...body.position,angle:body.angle})
    })
  }

  function returnParts(p) {
    const t = 1-p/rewind.from
    launchPhotos(t)
    parts.forEach((el,i)=>{
      const pose = rewind.poses.get(el)
      if (!pose) return
      const u = clamp(t*(1+i*.065),0,1)
      const x = pose.x+(w*spawnX[i]-pose.x)*u
      const y = pose.y-(pose.y+el.offsetHeight)*u
      const angle = pose.angle+(i%2 ? -1 : 1)*u*Math.PI
      const body = items.get(el)
      Body.setPosition(body,{x,y})
      Body.setAngle(body,angle)
      draw(el,x,y,angle)
      if (u===1) el.style.visibility='hidden'
    })
  }

  function resumePhysics() {
    if (!rewind) return
    rewind = null
    items.forEach((body,el)=>{
      if (body.position.y<top) {
        Composite.remove(engine.world,body)
        items.delete(el)
        el.style.visibility='hidden'
        return
      }
      Body.setVelocity(body,{x:0,y:0})
      Body.setAngularVelocity(body,0)
      Sleeping.set(body,false)
    })
    wake()
  }

  function scroll() {
    if (reduce.matches) return
    if (!near && !active) return
    const rect = root.getBoundingClientRect()
    const distance = h*1.55
    const start = rect.height-h-distance
    const p = (-rect.top-start)/distance
    if (p<=0) {
      if (active) {
        launchPhotos(1)
        reset(true)
      }
      if (rect.top>=h) restorePhotos(false)
      return
    }
    if (rect.bottom<0) return
    if (!active) {
      active = true
      const wall = (x,y,width,height) => Bodies.rectangle(x,y,width,height,{isStatic:true})
      Composite.add(engine.world,[
        wall(-50,h/2,100,h),wall(w+50,h/2,100,h),
        wall(w/2,h+38,w+200,100),wall(w/2,top-50,w+200,100),
        wall(w-25,h-12,w<768 ? 110 : 264,120)
      ])
      wake()
    }
    const next = Math.min(1,p)
    if (next<lastP && !rewind && ![...items.values()].some(body=>body.isStatic)) beginReturn()
    if (next>lastP) {
      restorePhotos(true)
      resumePhysics()
    }
    lastP = next
    if (rewind) returnParts(next)
    if (free) return
    progress = clamp(p/.81,0,1)
    let x = -r + (w-8)*progress
    let y = track
    let angle = (x+r)/r
    if (wheelReturn) {
      const start = wheelReturn
      if (next<=start.from) {
        x = -r+(start.x+r)*next/start.from
      } else {
        const forward = clamp((next-start.from)/Math.max(.01,.81-start.from),0,1)
        x = start.x+(w-8-r-start.x)*forward
      }
      const mix = clamp(Math.abs(start.from-next)/.23,0,1)
      y = start.y+(track-start.y)*mix
      angle = start.angle+(x-start.x)/r
    }
    if (rewind) previousX = x
    else hitPhotos(x,y)
    draw(wheel,x,y,angle)
    if (rewind) return
    if (progress===1) {
      const body = create(wheel,x,y,angle)
      wheelReturn = null
      Body.setVelocity(body,{x:4,y:1})
      Body.setAngularVelocity(body,4/r)
      wake()
    }
  }

  function measure() {
    w = stage.clientWidth
    h = stage.clientHeight
    step = w < 768 ? mobileStep : desktopStep
    r = wheel.offsetWidth/2
    top = w<768 ? 62 : 78
    lanes = photos.map(el=>({left:el.offsetLeft,right:el.offsetLeft+el.offsetWidth,
      top:el.offsetTop,bottom:el.offsetTop+el.offsetHeight}))
    track = Math.min(lanes.at(-1).bottom+r*.16,h-r-82)
    reset()
    scroll()
  }

  function take(el) {
    const position = el.getBoundingClientRect()
    resumePhysics()
    const body = items.get(el) || create(el,position.x+position.width/2,
      position.y+position.height/2-stage.getBoundingClientRect().top,(previousX+r)/r)
    if (el===wheel) wheelReturn = null
    Sleeping.set(body,false)
    return body
  }

  for (const el of [wheel,...parts]) {
    const options = { signal:events.signal }
    let drag
    el.addEventListener('pointerdown', e=>{
      if (!active || e.button!==0 || drag) return
      e.preventDefault()
      const body = take(el)
      el.setPointerCapture(e.pointerId)
      Body.setStatic(body,true)
      drag = { id:e.pointerId, x:e.clientX, y:e.clientY, time:e.timeStamp, vx:0, vy:0 }
    },options)
    el.addEventListener('pointermove',e=>{
      if (drag?.id!==e.pointerId) return
      const body = items.get(el)
      if (!body) return
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y
      const dt = Math.max(5,e.timeStamp-drag.time)
      const pad = el===wheel ? r : el.offsetHeight/2
      const x = clamp(body.position.x+dx,pad,w-pad)
      const y = clamp(body.position.y+dy,top+pad,h-pad-12)
      Body.setPosition(body,{x,y})
      if (el===wheel) {
        Body.rotate(body,dx/r)
        hitPhotos(x,y)
      }
      const blend = Math.min(1,dt/24)
      drag.vx += (dx*16.67/dt-drag.vx)*blend
      drag.vy += (dy*16.67/dt-drag.vy)*blend
      drag.x=e.clientX
      drag.y=e.clientY
      drag.time=e.timeStamp
      draw(el,x,y,body.angle)
      wake()
    },options)
    function release(e) {
      if (drag?.id!==e.pointerId) return
      const body = items.get(el)
      const scale = e.type==='pointerup' ? clamp(1-(e.timeStamp-drag.time-35)/90,0,1) : 0
      const vx = clamp(drag.vx*scale,-32,32)
      const vy = clamp(drag.vy*scale,-32,32)
      drag = null
      if (!body) return
      Body.setStatic(body,false)
      Sleeping.set(body,false)
      Body.setVelocity(body,{x:vx,y:vy})
      Body.setAngularVelocity(body,clamp(vx/(el===wheel ? r : 48),-.36,.36))
      wake()
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) el.addEventListener(type,release,options)
    el.addEventListener('click',e=>{
      if (!active || drag || e.detail!==0) return
      const body=take(el)
      const vx = body.position.x>w/2 ? -9 : 9
      Body.setVelocity(body,{x:vx,y:-Math.min(18,h/42)})
      Body.setAngularVelocity(body,vx/75)
      wake()
    },options)
  }

  const observer = new ResizeObserver(measure)
  observer.observe(stage)
  const visObserver = new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting
    if (!near && frame) {
      cancelAnimationFrame(frame)
      frame = 0
    } else if (near && active && !rewind) {
      wake()
    }
  }, { rootMargin: '180px 0px 180px 0px' })
  visObserver.observe(root)
  measure()
  window.addEventListener('scroll',scroll,{passive:true,signal:events.signal})
  reduce.addEventListener('change',measure,{signal:events.signal})
  return () => {
    events.abort()
    observer.disconnect()
    visObserver.disconnect()
    reset()
  }
}
