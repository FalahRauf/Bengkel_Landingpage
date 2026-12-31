import { useEffect, useState } from 'react'
import { motion, useIsPresent, useReducedMotion } from 'motion/react'

const folded = { '--fold-x': 1, '--fold-y': 1, opacity: 0 }
const expanded = { '--fold-x': 0, '--fold-y': 0, opacity: 1 }
const enter = {
  '--fold-x': { duration: .65, ease: [.2, 0, 0, 1] },
  '--fold-y': { duration: .65, delay: .12, ease: [.3, .65, .05, 1] },
  opacity: { duration: .14 },
}
const leave = {
  '--fold-y': { duration: .24, ease: [.5, 0, .3, 1] },
  '--fold-x': { duration: .22, delay: .08, ease: [.5, 0, .3, 1] },
  opacity: { duration: .13, delay: .17 },
}

const touchHidden = { '--fold-x': 0, '--fold-y': 0, opacity: 0 }
const touchEnter = { opacity: { duration: .16, ease: [.2, 0, 0, 1] } }
const touchLeave = { opacity: { duration: .12, ease: [.4, 0, 1, 1] } }

function useCoarsePointer() {
  const [coarse, setCoarse] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
    return window.matchMedia('(hover: none), (pointer: coarse)').matches
  })
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia('(hover: none), (pointer: coarse)')
    const sync = () => setCoarse(mq.matches)
    sync()
    if (mq.addEventListener) {
      mq.addEventListener('change', sync)
      return () => mq.removeEventListener('change', sync)
    }
    mq.addListener?.(sync)
    return () => mq.removeListener?.(sync)
  }, [])
  return coarse
}

// Reveal the final layout without scaling text. AnimatePresence retains the
// surface for the reverse fold even if the opening was interrupted.
// On touch/coarse pointers, use a lightweight GPU-only opacity transition to
// prioritize mobile frame rates.
export default function FoldPanel({ as = 'div', ...props }) {
  const Surface = as === 'dialog' ? motion.dialog : motion.div
  const present = useIsPresent()
  const reduced = Boolean(useReducedMotion())
  const coarse = useCoarsePointer()

  const closedState = coarse ? touchHidden : folded
  const enterTransition = reduced ? { duration: 0 } : coarse ? touchEnter : enter
  const leaveTransition = reduced ? { duration: 0 } : coarse ? touchLeave : leave

  return (
    <Surface
      {...props}
      inert={!present}
      initial={reduced ? false : closedState}
      animate={{ ...expanded, transition: enterTransition }}
      exit={{ ...closedState, transition: leaveTransition }}
    />
  )
}
