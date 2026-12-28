// Side view, centred on the axle so rotation follows the distance travelled.
export function MotorcycleWheel() {
  return (
    <button type="button" className="rolling-wheel" aria-label="Lempar ban motor">
    <svg viewBox="-100 -100 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="sidewall">
          <stop offset=".7" stopColor="#090909" />
          <stop offset=".84" stopColor="#242424" />
          <stop offset=".96" stopColor="#101010" />
          <stop offset="1" stopColor="#292929" />
        </radialGradient>
      </defs>
      <circle r="83" fill="none" stroke="url(#sidewall)" strokeWidth="32" />
      <circle r="97" fill="none" stroke="#060606" strokeWidth="6" strokeDasharray="7 2" />
      <circle r="88" fill="none" stroke="#454545" />
      <circle r="69" fill="none" stroke="#090909" strokeWidth="9" />
      <circle r="68" fill="none" stroke="#aeaeab" strokeWidth="2" />
      {Array.from({length:6}, (_,i) => (
        <g key={i} transform={'rotate(' + i*60 + ')'}>
          <path d="M-8 -12 L-7 -68 H1 L3 -34 L22 -63 L29 -60 L7 -13 Z" fill="#111" />
          <path d="M-5 -63 L-4 -18 L23 -59" stroke="#777" strokeWidth="1.5" fill="none" />
        </g>
      ))}
      <circle r="36" fill="none" stroke="#222" strokeWidth="15" />
      <circle r="36" fill="none" stroke="#bbbcb9" strokeWidth="12" />
      <circle r="36" fill="none" stroke="#252525" strokeWidth="4" strokeDasharray="3 5.08" />
      <circle r="18" fill="#111" stroke="#aaa" strokeWidth="2" />
      <circle r="9" fill="#ccc" /><circle r="5" />
      <rect x="78" y="-4" width="6" height="8" fill="#ddd" />
    </svg>
    </button>
  )
}

export function FallingParts() {
  return (
    <div className="falling-parts">
      {[0,1,2,1,0,2,1].map((kind,i) => (
        <button key={i} type="button" className={'part-' + kind} aria-label={'Lempar ' + ['kunci pas','mur','baut'][kind]}>
          <svg viewBox="0 0 64 128" aria-hidden="true">
          {kind === 0 ? (
            <path fillRule="evenodd" d="M22 3 A26 26 0 1 0 42 3 L42 25 32 32 22 25Z M24 50H40V94H24Z M32 90 A18 18 0 1 0 32 126 A18 18 0 1 0 32 90 M32 97 L42 103 42 114 32 120 22 114 22 103Z" />
          ) : kind === 1 ? (
            <path fillRule="evenodd" d="M3 48 32 31 61 48V81L32 98 3 81Z M32 49 A15 15 0 1 0 32 79 A15 15 0 1 0 32 49" />
          ) : (
            <g>
              <path d="M6 21L14 12H50L58 21V41H6Z M19 41H45V109L38 116H26L19 109Z" />
              <path stroke="#ccc" strokeWidth="3" d="M18 70L46 62M18 80L46 72M18 90L46 82M18 100L46 92M18 110L46 102" />
            </g>
          )}
          </svg>
        </button>
      ))}
    </div>
  )
}
