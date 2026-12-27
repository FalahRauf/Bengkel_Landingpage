import { useEffect, useRef } from 'react'
import { initCursorInteractions } from '../utils/cursorInteractions.js'
import './workshop-cursor.css'

export default function WorkshopCursor() {
  const cursor = useRef(null)

  useEffect(() => {
    const tool = cursor.current
    if (!tool) return undefined
    const root = document.documentElement
    const mouse = matchMedia('(any-hover: hover) and (any-pointer: fine)')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const supportsPopover = typeof tool.showPopover === 'function'
    let x, y, targetX, targetY, lastTime
    let frame = 0
    let visible = false

    const stopInteractions = initCursorInteractions()

    function showLayer() {
      if (supportsPopover) {
        if (!tool.matches(':popover-open')) {
          try {
            tool.showPopover()
          } catch {}
        }
      } else {
        tool.classList.add('is-fallback-open')
      }
      visible = true
      root.classList.add('wrench-active')
    }

    function hide() {
      cancelAnimationFrame(frame)
      frame = 0
      visible = false
      root.classList.remove('wrench-active')
      if (supportsPopover) {
        if (tool.matches(':popover-open')) {
          try {
            tool.hidePopover()
          } catch {}
        }
      } else {
        tool.classList.remove('is-fallback-open')
      }
      tool.classList.remove('pressed', 'interactive', 'text-field', 'squish-hover')
      x = undefined
    }

    function draw() {
      tool.style.transform = `translate3d(${x - 5}px, ${y - 5}px, 0)`
    }

    function follow(time) {
      frame = 0
      const amount = 1 - Math.exp(-Math.max(0, time - lastTime) / 58)
      lastTime = time
      const distance = Math.hypot(targetX - x, targetY - y)
      // Limit the gap during fast sweeps so the tool stays close to the hit point.
      const step = distance < 0.4 ? 1 : Math.max(amount, 1 - 40 / distance)
      x += (targetX - x) * step
      y += (targetY - y) * step
      draw()
      if (step < 1) frame = requestAnimationFrame(follow)
    }

    function move(event) {
      if (!mouse.matches || event.pointerType !== 'mouse') return hide()
      targetX = event.clientX
      targetY = event.clientY
      const first = x === undefined
      if (first || reduced.matches || event.type !== 'pointermove') {
        cancelAnimationFrame(frame)
        frame = 0
        x = targetX
        y = targetY
        draw()
      } else if (!frame) {
        lastTime = performance.now()
        frame = requestAnimationFrame(follow)
      }
      if (first || !visible) {
        showLayer()
      }

      const target = event.target
      const isTextField = Boolean(target?.closest?.('input:not([type="range"]):not([type="checkbox"]):not([type="radio"]), textarea'))
      const isInteractive = Boolean(target?.closest?.('a,button,label,summary,select,[role="button"],[role="tab"]'))
      const isSquish = Boolean(target?.closest?.('.squish-heading'))

      tool.classList.toggle('pressed', Boolean(event.buttons))
      tool.classList.toggle('interactive', isInteractive && !isTextField)
      tool.classList.toggle('text-field', isTextField)
      tool.classList.toggle('squish-hover', isSquish && !isInteractive)
    }

    // Ensure the cursor popover always stays above any modal <dialog> opened via showModal().
    function raiseAboveDialogs() {
      if (!supportsPopover || !visible) return
      try {
        if (tool.matches(':popover-open')) tool.hidePopover()
        tool.showPopover()
      } catch {}
    }

    const dialogObserver = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.target?.tagName === 'DIALOG' && m.target.hasAttribute('open')) {
          raiseAboveDialogs()
          break
        }
      }
    })
    dialogObserver.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    })

    const onToggle = (event) => {
      if (event.target?.matches?.('dialog[open]')) raiseAboveDialogs()
    }

    const events = ['pointermove', 'pointerdown', 'pointerup']
    events.forEach((type) => window.addEventListener(type, move, true))
    document.addEventListener('toggle', onToggle, true)
    root.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    mouse.addEventListener('change', hide)

    return () => {
      stopInteractions()
      dialogObserver.disconnect()
      hide()
      events.forEach((type) => window.removeEventListener(type, move, true))
      document.removeEventListener('toggle', onToggle, true)
      root.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
      mouse.removeEventListener('change', hide)
    }
  }, [])

  return (
    <div ref={cursor} popover="manual" className="workshop-cursor" aria-hidden="true">
      <svg viewBox="0 0 36 36" width="34" height="34">
        <path
          fillRule="evenodd"
          d="M3 6.5 9 12.5 13 12 13.5 8 7.5 2A9.5 9.5 0 0 1 20 14L32 26A4.5 4.5 0 0 1 26 32L14 20A9.5 9.5 0 0 1 3 6.5ZM27 29a2 2 0 1 0 4 0 2 2 0 1 0-4 0Z"
        />
      </svg>
    </div>
  )
}
