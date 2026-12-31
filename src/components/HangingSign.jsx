import { Fragment, useEffect, useId, useRef } from 'react'
import './hanging-sign.css'

export default function HangingSign({ children, liveStatus }) {
  const anchorRef = useRef(null)

  useEffect(() => {
    const anchor = anchorRef.current
    const heading = anchor?.closest('h1')
    if (!heading) return
    if (matchMedia('(hover: none), (pointer: coarse)').matches) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const glyphs = [...heading.querySelectorAll('.brand-glyph')]
    if (!glyphs.length) return

    let frame = 0
    let power = 0
    let goal = 0
    let fx = 0.5
    let fy = 0.5
    let tx = 0.5
    let ty = 0.5

    function clearGlyphs() {
      for (const g of glyphs) {
        g.style.transform = ''
      }
    }

    function draw() {
      frame = 0
      if (reduce.matches || heading.classList.contains('moving-name')) {
        power = 0
        goal = 0
        clearGlyphs()
        return
      }
      fx += (tx - fx) * 0.16
      fy += (ty - fy) * 0.16
      power += (goal - power) * 0.14

      if (power < 0.004 && goal === 0) {
        power = 0
        clearGlyphs()
        return
      }

      const hr = heading.getBoundingClientRect()
      const invW = hr.width ? 1 / hr.width : 1
      const invH = hr.height ? 1 / hr.height : 1

      for (const g of glyphs) {
        const gr = g.getBoundingClientRect()
        const cx = (gr.left + gr.width * 0.5 - hr.left) * invW
        const cy = (gr.top + gr.height * 0.5 - hr.top) * invH
        const dx = cx - fx
        const dy = cy - fy
        const dist2 = dx * dx + dy * dy * 0.35
        const spread = 0.018
        const falloff = spread / (spread + dist2)
        const sx = 1 + power * falloff * 0.18
        const sy = 1 + power * falloff * 0.24
        const shiftX = power * (dx / (0.045 + dist2)) * 0.008 * hr.width
        const shiftY = -power * falloff * 0.08 * gr.height
        g.style.transform = `translate3d(${shiftX.toFixed(2)}px,${shiftY.toFixed(2)}px,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`
      }

      const moving =
        Math.abs(tx - fx) + Math.abs(ty - fy) + Math.abs(goal - power) > 0.002
      if (moving) frame = requestAnimationFrame(draw)
    }

    function wake() {
      if (!frame && !reduce.matches) frame = requestAnimationFrame(draw)
    }

    function follow(e) {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      if (heading.classList.contains('moving-name')) return
      const r = heading.getBoundingClientRect()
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

    heading.addEventListener('pointermove', follow)
    heading.addEventListener('pointerleave', reset)
    heading.addEventListener('pointercancel', reset)
    return () => {
      cancelAnimationFrame(frame)
      heading.removeEventListener('pointermove', follow)
      heading.removeEventListener('pointerleave', reset)
      heading.removeEventListener('pointercancel', reset)
      clearGlyphs()
    }
  }, [children])

  return children.split(' ').map((word, i) => {
    const hasY = word.toLowerCase().includes('y')
    return (
      <Fragment key={i}>
        {i > 0 && ' '}
        <span
          ref={i === 0 ? anchorRef : undefined}
          className={hasY && liveStatus ? 'garage-word garage-word--sign' : 'garage-word'}
        >
          {Array.from(word, (ch, ci) => (
            <span key={ci} className="brand-glyph">
              {ch}
            </span>
          ))}
          {hasY && liveStatus ? <SignPlate {...liveStatus} /> : null}
        </span>
      </Fragment>
    )
  })
}

function SignPlate({ isOpen }) {
  const id = useId()
  return (
    <span className="shop-pin" aria-hidden="true">
      <svg viewBox="0 0 200 265" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id} x2="0.35" y2="1">
            <stop stopColor="#dedbd4" />
            <stop offset=".4" stopColor="#fffef8" />
            <stop offset="1" stopColor="#dad8d0" />
          </linearGradient>
          <path id={`${id}-chain`} d="M48 159 100 14 152 159" fill="none" />
        </defs>
        <g className="shop-pendulum">
          <rect x="4" y="151" width="192" height="110" rx="8" fill="#98958c" />
          <rect x="4" y="148" width="192" height="110" rx="8" fill={`url(#${id})`} />
          <g fill="#292720" stroke="#b0afa8" strokeWidth="2">
            <circle cx="48" cy="158" r="4" />
            <circle cx="152" cy="158" r="4" />
          </g>
          <use href={`#${id}-chain`} stroke="#706e69" strokeWidth="4" />
          <use href={`#${id}-chain`} stroke="#e5e2da" strokeWidth="3" strokeDasharray="5 2" />
          <rect x="23" y="207" width="154" height="3" fill={isOpen ? '#154731' : '#1e1c18'} />
          <foreignObject x="4" y="148" width="192" height="110">
            <span className="shop-plate-copy" data-open={isOpen} />
          </foreignObject>
        </g>
        <circle cx="100" cy="14" r="8" fill={`url(#${id})`} stroke="#807c74" />
        <circle cx="100" cy="14" r="3" fill="#57554f" />
      </svg>
    </span>
  )
}
