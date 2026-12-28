import { useEffect, useRef } from 'react'

// Rectangles in a 30 × 10 coordinate system. Neighbouring bars share the same
// warped edges so the counters stay open at every aspect ratio.
const bars = [
  [0,0,2,10], [2,0,8,2], [7,1,9,4.5], [2,4,8,6], [7,5.5,9,9], [2,8,8,10],
  [10,0,18,2], [16,2,18,9], [10,6,12,9], [11,8,17,10],
  [19,0,21,10], [21,0,23,3], [22,2,24,5], [23,4,26,7],
  [25,2,27,5], [26,0,28,3], [28,0,30,10],
]

function lens(edge, focus, strength) {
  const d = edge - focus
  return edge + strength * edge * (1 - edge) * d / (.024 + d * d)
}

export default function ModularMark() {
  const svg = useRef(null)
  useEffect(() => {
    const el = svg.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const parent = el.parentElement
    let frame, power = 0, x = .5, y = .5
    let goal = 0, tx = .5, ty = .5
    function draw() {
      frame = 0
      x += (tx - x) * .15
      y += (ty - y) * .15
      power += (goal - power) * .13
      if (reduce.matches) power = 0
      for (const [i, [left, top, right, bottom]] of bars.entries()) {
        const rect = el.children[i]
        const a = lens(left / 30, x, power * .056)
        const b = lens(top / 10, y, power * .054)
        rect.setAttribute('x', a * 30)
        rect.setAttribute('y', b * 10)
        rect.setAttribute('width', (lens(right / 30, x, power * .056) - a) * 30)
        rect.setAttribute('height', (lens(bottom / 10, y, power * .054) - b) * 10)
      }
      const moving = Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(goal - power) > .002
      if (!reduce.matches && moving) frame = requestAnimationFrame(draw)
    }
    function wake() {
      if (!frame && !reduce.matches) frame = requestAnimationFrame(draw)
    }
    function follow(e) {
      const r = el.getBoundingClientRect()
      tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
      ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
      goal = 1
      wake()
    }
    function reset() { goal = 0; wake() }
    parent.addEventListener('pointermove', follow)
    parent.addEventListener('pointerleave', reset)
    parent.addEventListener('pointercancel', reset)
    return () => {
      cancelAnimationFrame(frame)
      parent.removeEventListener('pointermove', follow)
      parent.removeEventListener('pointerleave', reset)
      parent.removeEventListener('pointercancel', reset)
    }
  }, [])

  return (
    <svg ref={svg} className="modular-mark" aria-hidden="true" viewBox="0 0 30 10" preserveAspectRatio="none" fill="currentColor" shapeRendering="crispEdges">
      {bars.map(([x,y,r,b], i) => <rect key={i} x={x} y={y} width={r-x} height={b-y} />)}
    </svg>
  )
}
