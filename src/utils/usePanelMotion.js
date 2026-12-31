import { useLayoutEffect, useRef } from 'react'

const active = new Set()
export const isPanelMoving = () => active.size > 0

// One native animation per surface. The browser interpolates the aperture
// without resizing the contents or updating inherited CSS variables per frame.
export function usePanelMotion(ref, open, menu = false) {
  const running = useRef(null)
  const previous = useRef(false)
  useLayoutEffect(() => {
    const node = ref.current
    const changed = previous.current !== open
    previous.current = open
    if (!changed) return
    if (!node?.animate || node.dataset.dismissed === 'drag' ||
        matchMedia('(prefers-reduced-motion: reduce)').matches ||
        (menu && !matchMedia('(max-width: 700px)').matches)) {
      running.current?.cancel()
      return
    }

    const duration = menu ? (open ? 630 : 520) : (open ? 750 : 530)
    const current = running.current
    if (current?.playState === 'running') {
      // Reverse in place on rapid taps. Keep the exit within the unmount timer.
      current.updatePlaybackRate(-Math.sign(current.playbackRate) * current.effect.getTiming().duration / duration)
      return
    }
    // Resolve safe-area and launcher metrics once instead of sampling CSS
    // variables for every intermediate frame.
    const style = getComputedStyle(node)
    const closed = style.getPropertyValue('--panel-closed')
    const wide = style.getPropertyValue('--panel-wide')
    const full = style.getPropertyValue('--panel-open')
    const horizontal = 'cubic-bezier(.65,0,.3,1)'
    const vertical = open ? 'cubic-bezier(.5,0,.16,1)' : 'cubic-bezier(.6,0,.3,1)'
    const animation = node.animate([
      { clipPath: open ? closed : full, easing: open ? horizontal : vertical },
      { clipPath: wide, offset: (open ? (menu ? 265 : 305) : 280) / duration,
        easing: open ? vertical : horizontal },
      { clipPath: open ? full : closed },
    ], { duration })
    running.current = animation
    active.add(animation)
    animation.oncancel = animation.onfinish = () => active.delete(animation)
  }, [ref, open, menu])

  useLayoutEffect(() => () => {
    const animation = running.current
    active.delete(animation)
    animation?.cancel()
    running.current = null
    previous.current = false
  }, [])
}
