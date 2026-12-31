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

// Reveal the final layout without scaling text. AnimatePresence retains the
// surface for the reverse fold even if the opening was interrupted.
export default function FoldPanel({ as = 'div', ...props }) {
  const Surface = as === 'dialog' ? motion.dialog : motion.div
  const present = useIsPresent()
  const reduced = useReducedMotion()
  return (
    <Surface
      {...props}
      inert={!present}
      initial={reduced ? false : folded}
      animate={{ ...expanded, transition: reduced ? { duration: 0 } : enter }}
      exit={{ ...folded, transition: reduced ? { duration: 0 } : leave }}
    />
  )
}
