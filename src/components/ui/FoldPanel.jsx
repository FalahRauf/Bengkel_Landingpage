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

// Mirror the assistant launcher from the bottom left, holding the pill
// height until its horizontal expansion is nearly complete.
const launch = {
  '--fold-x': { duration: .32, ease: [.65, 0, .3, 1] },
  '--fold-y': { duration: .46, delay: .29, ease: [.5, 0, .16, 1] },
}
const retract = {
  '--fold-y': { duration: .3, ease: [.6, 0, .3, 1] },
  '--fold-x': { duration: .26, delay: .27, ease: [.65, 0, .3, 1] },
}

// Reveal the final layout without scaling text. AnimatePresence retains the
// surface for the reverse fold even if the opening was interrupted.
export default function FoldPanel({ as = 'div', launcher = false, ...props }) {
  const Surface = as === 'dialog' ? motion.dialog : motion.div
  const collapsed = launcher ? { ...folded, opacity: 1 } : folded
  const present = useIsPresent()
  const reduced = useReducedMotion()
  return (
    <Surface
      {...props}
      inert={!present}
      initial={reduced ? false : collapsed}
      animate={{ ...expanded, transition: reduced ? { duration: 0 } : launcher ? launch : enter }}
      exit={{ ...collapsed, transition: reduced ? { duration: 0 } : launcher ? retract : leave }}
    />
  )
}
