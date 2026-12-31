import { useEffect, useId, useRef } from 'react'
import {
  POROS_GEAR_PATH,
  POROS_NUT_PRO_PATH,
  POROS_TRANSFORM,
  POROS_WRENCH_PRO_PATH,
} from './BrandMark'

const VIEW_W = 120
const VIEW_H = 120
const STRIPS = 16
const STRIP_W = VIEW_W / STRIPS

function lens(edge, focus, strength) {
  const d = edge - focus
  return edge + (strength * edge * (1 - edge) * d) / (0.024 + d * d)
}

export default function ModularMark({ className = '', interactive = true }) {
  const svg = useRef(null)
  const stripRefs = useRef([])
  const uid = useId().replace(/:/g, '')
  const markId = `${uid}-wrench-hex`
  const clipPrefix = `${uid}-bjm-clip`

  useEffect(() => {
    if (!interactive) return
    const el = svg.current
    const parent = el?.parentElement
    if (!el || !parent) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let power = 0
    let x = 0.5
    let y = 0.5
    let goal = 0
    let tx = 0.5
    let ty = 0.5

    function clearTransforms() {
      for (let i = 0; i < STRIPS; i += 1) {
        stripRefs.current[i]?.removeAttribute('transform')
      }
    }

    function draw() {
      frame = 0
      if (reduce.matches) {
        power = 0
        goal = 0
        clearTransforms()
        return
      }
      x += (tx - x) * 0.15
      y += (ty - y) * 0.15
      power += (goal - power) * 0.13

      if (goal === 0 && power < 0.002) {
        power = 0
        clearTransforms()
        return
      }

      for (let i = 0; i < STRIPS; i += 1) {
        const group = stripRefs.current[i]
        if (!group) continue
        const u0 = i / STRIPS
        const u1 = (i + 1) / STRIPS
        const x0 = u0 * VIEW_W
        const a = lens(u0, x, power * 0.062) * VIEW_W
        const b = lens(u1, x, power * 0.062) * VIEW_W
        const sx = (b - a) / STRIP_W
        const mid = (u0 + u1) * 0.5
        const dx = mid - x
        const bell = 0.028 / (0.028 + dx * dx)
        const sy = 1 + power * bell * 0.09
        const tyPx = -(sy - 1) * (y * VIEW_H)
        group.setAttribute(
          'transform',
          `translate(${a.toFixed(2)},${tyPx.toFixed(2)}) scale(${sx.toFixed(4)},${sy.toFixed(4)}) translate(${(-x0).toFixed(2)},0)`
        )
      }

      const moving =
        Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(goal - power) > 0.002
      if (moving) frame = requestAnimationFrame(draw)
    }

    function wake() {
      if (!frame && !reduce.matches) frame = requestAnimationFrame(draw)
    }

    function follow(e) {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return
      tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
      ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
      goal = 1
      wake()
    }

    function reset() {
      goal = 0
      wake()
    }

    parent.addEventListener('pointermove', follow)
    parent.addEventListener('pointerleave', reset)
    parent.addEventListener('pointercancel', reset)
    return () => {
      cancelAnimationFrame(frame)
      parent.removeEventListener('pointermove', follow)
      parent.removeEventListener('pointerleave', reset)
      parent.removeEventListener('pointercancel', reset)
      clearTransforms()
    }
  }, [interactive])

  return (
    <svg
      ref={svg}
      className={className ? `modular-mark ${className}` : 'modular-mark'}
      aria-hidden="true"
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="xMidYMid meet"
      fill="currentColor"
    >
      <defs>
        <g id={markId} transform="scale(1.875)">
          <g transform={POROS_TRANSFORM}>
            <path fill="var(--brand-mark-accent, #f06d2e)" d={POROS_GEAR_PATH} />
            <path fillRule="evenodd" clipRule="evenodd" d={POROS_WRENCH_PRO_PATH} />
            <path fill="var(--brand-mark-accent, #f06d2e)" fillRule="evenodd" clipRule="evenodd" d={POROS_NUT_PRO_PATH} />
          </g>
        </g>
        {Array.from({ length: STRIPS }, (_, i) => (
          <clipPath key={i} id={`${clipPrefix}-${i}`}>
            <rect
              x={(i * STRIP_W - 0.45).toFixed(2)}
              y="-12"
              width={(STRIP_W + 0.9).toFixed(2)}
              height={VIEW_H + 24}
            />
          </clipPath>
        ))}
      </defs>
      {Array.from({ length: STRIPS }, (_, i) => (
        <g
          key={i}
          ref={(el) => {
            stripRefs.current[i] = el
          }}
        >
          <g clipPath={`url(#${clipPrefix}-${i})`}>
            <use href={`#${markId}`} />
          </g>
        </g>
      ))}
    </svg>
  )
}
