import { useId } from 'react'

export const POROS_TRANSFORM = 'translate(32 32) rotate(-45)'

export const POROS_GEAR_PATH =
  'M-14.88 -7.8 L-21.64 -7.8 A23 23 0 0 1 -19.42 -12.32 L-23.92 -17.77 A29.8 29.8 0 0 1 -17.77 -23.92 L-12.32 -19.42 A23 23 0 0 1 -5.02 -22.45 L-4.35 -29.48 A29.8 29.8 0 0 1 4.35 -29.48 L5.02 -22.45 A23 23 0 0 1 12.32 -19.42 L17.77 -23.92 A29.8 29.8 0 0 1 23.92 -17.77 L19.42 -12.32 A23 23 0 0 1 22.45 -5.02 L29.48 -4.35 A29.8 29.8 0 0 1 29.48 4.35 L22.45 5.02 A23 23 0 0 1 19.42 12.32 L23.92 17.77 A29.8 29.8 0 0 1 17.77 23.92 L12.32 19.42 A23 23 0 0 1 5.02 22.45 L4.35 29.48 A29.8 29.8 0 0 1 -4.35 29.48 L-5.02 22.45 A23 23 0 0 1 -12.32 19.42 L-17.77 23.92 A29.8 29.8 0 0 1 -23.92 17.77 L-19.42 12.32 A23 23 0 0 1 -21.64 7.8 L-14.88 7.8 A16.8 16.8 0 1 0 -14.88 -7.8 Z'

export const POROS_WRENCH_FLUSH_PATH =
  'M-12.94 4.8 L-24.6 4.8 A4.8 4.8 0 0 1 -24.6 -4.8 L-12.94 -4.8 A13.8 13.8 0 0 1 11.68 -7.2 Q12.63 -6.3 11.08 -6.3 L-2.4 -6.3 L-6.8 -3.4 L-6.8 3.4 L-2.4 6.3 L11.08 6.3 Q12.63 6.3 11.68 7.2 A13.8 13.8 0 0 1 -12.94 4.8 Z'

export const POROS_WRENCH_PRO_PATH =
  'M-12.94 4.8 L-24.6 4.8 A4.8 4.8 0 0 1 -24.6 -4.8 L-12.94 -4.8 A13.8 13.8 0 0 1 11.68 -7.2 Q12.63 -6.3 11.08 -6.3 L-2.4 -6.3 L-6.8 -3.4 L-6.8 3.4 L-2.4 6.3 L11.08 6.3 Q12.63 6.3 11.68 7.2 A13.8 13.8 0 0 1 -12.94 4.8 Z M-24.6 -1.55 L-13.6 -1.55 A1.55 1.55 0 0 1 -13.6 1.55 L-24.6 1.55 A1.55 1.55 0 0 1 -24.6 -1.55 Z'

export const POROS_NUT_FLUSH_PATH =
  'M5.15 0 L2.58 4.46 L-2.57 4.46 L-5.15 0 L-2.58 -4.46 L2.58 -4.46 Z'

export const POROS_NUT_PRO_PATH =
  'M5.35 0 L2.68 4.63 L-2.67 4.63 L-5.35 0 L-2.68 -4.63 L2.68 -4.63 Z M2.25 0 A2.25 2.25 0 1 0 -2.25 0 A2.25 2.25 0 1 0 2.25 0 Z'

export function BrandStamp({
  name = 'Berkah Jaya Motor',
  year = 2020,
  subtext,
  className,
  ...props
}) {
  const uid = useId().replace(/:/g, '')
  const topArcId = `${uid}-stamp-top`
  const bottomArcId = `${uid}-stamp-bot`
  const topLabel = String(name).toUpperCase()
  const bottomLabel = (subtext || `EST. ${year} · PURWOKERTO`).toUpperCase()

  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      width="88"
      height="88"
      aria-hidden="true"
      fill="none"
      {...props}
    >
      <defs>
        <path id={topArcId} d="M 21.8 60 A 38.2 38.2 0 1 1 98.2 60" />
        <path id={bottomArcId} d="M 15.4 60 A 44.6 44.6 0 1 0 104.6 60" />
      </defs>
      <circle cx="60" cy="60" r="56" stroke="currentColor" strokeWidth="2.6" />
      <circle
        cx="60"
        cy="60"
        r="51.5"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeDasharray="2.2 2"
      />
      <circle cx="60" cy="60" r="29.5" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="19.5" cy="60" r="1.7" fill="currentColor" />
      <circle cx="100.5" cy="60" r="1.7" fill="currentColor" />

      <text
        fill="currentColor"
        fontSize="8.4"
        fontWeight="800"
        letterSpacing="1.35"
        style={{ fontFamily: 'var(--font-brand, system-ui, sans-serif)' }}
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          {topLabel}
        </textPath>
      </text>

      <text
        fill="currentColor"
        fontSize="7.4"
        fontWeight="700"
        letterSpacing="1.15"
        style={{ fontFamily: '"Sometype Mono Variable", ui-monospace, monospace' }}
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          {bottomLabel}
        </textPath>
      </text>

      <g transform="translate(60 60) scale(0.72) rotate(-45)" fill="currentColor">
        <path d={POROS_GEAR_PATH} />
        <path fillRule="evenodd" clipRule="evenodd" d={POROS_WRENCH_FLUSH_PATH} />
        <path d={POROS_NUT_FLUSH_PATH} />
      </g>
    </svg>
  )
}

export default function BrandMark({
  variant = 'pro',
  mono = false,
  className,
  ...props
}) {
  const isFlush = variant === 'flush'
  const accentFill = mono ? 'currentColor' : 'var(--brand-mark-accent, #f06d2e)'
  const wrenchPath = isFlush ? POROS_WRENCH_FLUSH_PATH : POROS_WRENCH_PRO_PATH
  const nutPath = isFlush ? POROS_NUT_FLUSH_PATH : POROS_NUT_PRO_PATH

  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      width="32"
      height="32"
      aria-hidden="true"
      fill="none"
      {...props}
    >
      <g transform={POROS_TRANSFORM}>
        <path fill={accentFill} d={POROS_GEAR_PATH} />
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d={wrenchPath}
        />
        <path
          fill={accentFill}
          fillRule="evenodd"
          clipRule="evenodd"
          d={nutPath}
        />
      </g>
    </svg>
  )
}
