import { useReducedMotion } from 'motion/react'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * Lightweight mechanical odometer digit roller.
 * Uses pure CSS GPU transforms (no rAF loop) and gracefully renders static text
 * under `prefers-reduced-motion: reduce`.
 */
export default function RollingNumber({ value, className = '', prefix = '', suffix = '' }) {
  const reduced = useReducedMotion()
  const text = String(value ?? '')

  if (reduced) {
    return (
      <span className={className}>
        {prefix}
        {text}
        {suffix}
      </span>
    )
  }

  const tokens = text.split(/(\s+)/).filter(Boolean)

  return (
    <span className={`roll-num ${className}`.trim()}>
      <span className="sr-only">
        {prefix}
        {text}
        {suffix}
      </span>
      {prefix ? <span aria-hidden="true">{prefix}</span> : null}
      <span className="roll-num-chars" aria-hidden="true">
        {tokens.map((token, tokenIdx) => {
          if (/^\s+$/.test(token)) {
            return (
              <span key={`sp-${tokenIdx}`} className="roll-space">
                {' '}
              </span>
            )
          }
          return (
            <span key={`tok-${tokenIdx}`} className="roll-num-token">
              {Array.from(token).map((ch, idx) => {
                if (ch >= '0' && ch <= '9') {
                  return (
                    <span key={idx} className="roll-digit-window">
                      <span className="roll-digit-strip" style={{ '--digit': Number(ch) }}>
                        {DIGITS.map((d) => (
                          <span key={d} className="roll-digit-cell">
                            {d}
                          </span>
                        ))}
                      </span>
                    </span>
                  )
                }
                return (
                  <span key={idx} className="roll-static-char">
                    {ch}
                  </span>
                )
              })}
            </span>
          )
        })}
      </span>
      {suffix ? <span aria-hidden="true">{suffix}</span> : null}
    </span>
  )
}
