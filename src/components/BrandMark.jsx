export const WRENCH_HEX_TRANSFORM = 'translate(29.2 34.8) rotate(-45)'

export const WRENCH_HEX_BODY_PATH =
  'M-22 -5.8 H3 L11 -14 H23 L27 -7 H16 L11.5 -3.5 V3.5 L16 7 H27 L23 14 H11 L3 5.8 H-22 L-26.8 2 V-2 Z M-21.5 0 L-20 -2.6 H-17 L-15.5 0 L-17 2.6 H-20 Z'

export const WRENCH_HEX_NUT_PATH =
  'M25.1 0 L22.8 -4 H18.2 L15.9 0 L18.2 4 H22.8 Z M22.2 0 A1.7 1.7 0 1 0 18.8 0 A1.7 1.7 0 1 0 22.2 0 Z'

export default function BrandMark({ className, ...props }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      width="32"
      height="32"
      aria-hidden="true"
      fill="currentColor"
      {...props}
    >
      <g transform={WRENCH_HEX_TRANSFORM}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={WRENCH_HEX_BODY_PATH}
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d={WRENCH_HEX_NUT_PATH}
        />
      </g>
    </svg>
  )
}
