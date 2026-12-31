import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { panelEase } from '../../utils/motion'
import {
  BIKE_VIEWBOX,
  STAGE_FIT,
  resolveBikeProfile,
  resolveHighlightedParts,
} from './serviceBikeDiagram.js'

function isCoarseTouchPointer() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: none), (pointer: coarse)').matches
  )
}

function ZoneHighlight({ state, children }) {
  if (!state) return null
  const isEmphasized = state === 'emphasized'
  const isPreview = state === 'preview'
  return (
    <g
      className={`sb-zone sb-zone--${state}`}
      data-zone-state={state}
      style={{ pointerEvents: 'none' }}
    >
      {/* Outer luminous bright-orange halo */}
      <g className="sb-outline-halo" opacity={isEmphasized ? 0.42 : isPreview ? 0.24 : 0.3}>
        {children({
          mode: 'halo',
          stroke: isEmphasized ? '#ff8942' : '#f06d2e',
          fill: 'none',
          strokeWidth: isEmphasized ? 24 : 20,
        })}
      </g>
      {/* High-contrast dark-pine edge separator so orange pops on red, white & dark fairings */}
      <g className="sb-outline-edge" opacity={isPreview ? 0.42 : 0.62}>
        {children({
          mode: 'edge',
          stroke: '#0f2323',
          fill: 'none',
          strokeWidth: isEmphasized ? 11.5 : 10,
          strokeDasharray: isPreview ? '14 10' : undefined,
        })}
      </g>
      {/* Translucent warm-orange tint + razor-sharp bright-orange outline */}
      <g className="sb-outline-core">
        {children({
          mode: 'core',
          stroke: isEmphasized ? '#ff9452' : '#f06d2e',
          fill: isEmphasized
            ? 'rgba(240, 109, 46, 0.32)'
            : isPreview
              ? 'rgba(240, 109, 46, 0.14)'
              : 'rgba(240, 109, 46, 0.22)',
          strokeWidth: isEmphasized ? 7.4 : 6.2,
          strokeDasharray: isPreview ? '14 10' : undefined,
        })}
      </g>
    </g>
  )
}

function BikePartOutlines({ geometry, getZoneState }) {
  return (
    <>
      <ZoneHighlight state={getZoneState('inspection')}>
        {(p) => (
          <path
            d={geometry.inspection.path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.mode === 'core' || p.mode === 'edge' ? '22 14' : undefined}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('tires')}>
        {(p) => (
          <>
            <circle
              cx={geometry.tires.front.cx}
              cy={geometry.tires.front.cy}
              r={geometry.tires.front.r}
              fill="none"
              stroke={p.stroke}
              strokeWidth={p.mode === 'halo' ? 26 : p.mode === 'edge' ? 14 : 10}
              strokeDasharray={p.strokeDasharray}
              pathLength="100"
            />
            <circle
              cx={geometry.tires.rear.cx}
              cy={geometry.tires.rear.cy}
              r={geometry.tires.rear.r}
              fill="none"
              stroke={p.stroke}
              strokeWidth={p.mode === 'halo' ? 26 : p.mode === 'edge' ? 14 : 10}
              strokeDasharray={p.strokeDasharray}
              pathLength="100"
            />
          </>
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('brakes')}>
        {(p) => (
          <>
            <circle
              cx={geometry.brakes.frontDisc.cx}
              cy={geometry.brakes.frontDisc.cy}
              r={geometry.brakes.frontDisc.r}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              pathLength="100"
            />
            <path
              d={geometry.brakes.frontCaliper}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              strokeLinejoin="round"
              pathLength="100"
            />
            <circle
              cx={geometry.brakes.rearDisc.cx}
              cy={geometry.brakes.rearDisc.cy}
              r={geometry.brakes.rearDisc.r}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              pathLength="100"
            />
          </>
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('front-suspension')}>
        {(p) => (
          <path
            d={geometry['front-suspension'].path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('steering')}>
        {(p) => (
          <>
            <path
              d={geometry.steering.headPath}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              strokeLinejoin="round"
              pathLength="100"
            />
            <circle
              cx={geometry.steering.frontHub.cx}
              cy={geometry.steering.frontHub.cy}
              r={geometry.steering.frontHub.r}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              pathLength="100"
            />
            <circle
              cx={geometry.steering.rearHub.cx}
              cy={geometry.steering.rearHub.cy}
              r={geometry.steering.rearHub.r}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              pathLength="100"
            />
          </>
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('headlight')}>
        {(p) => (
          <path
            d={geometry.headlight.path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('electrical')}>
        {(p) => (
          <>
            <path
              d={geometry.electrical.path}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              strokeLinejoin="round"
              pathLength="100"
            />
            {geometry.electrical.stator && (
              <circle
                cx={geometry.electrical.stator.cx}
                cy={geometry.electrical.stator.cy}
                r={geometry.electrical.stator.r}
                fill={p.fill}
                stroke={p.stroke}
                strokeWidth={p.strokeWidth}
                strokeDasharray={p.strokeDasharray}
                pathLength="100"
              />
            )}
          </>
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('intake')}>
        {(p) => (
          <path
            d={geometry.intake.path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('engine-top')}>
        {(p) => (
          <path
            d={geometry['engine-top'].path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('engine')}>
        {(p) => (
          <path
            d={geometry.engine.path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('cooling')}>
        {(p) => (
          <path
            d={geometry.cooling.path}
            fill={p.fill}
            stroke={p.stroke}
            strokeWidth={p.strokeWidth}
            strokeDasharray={p.strokeDasharray}
            strokeLinejoin="round"
            pathLength="100"
          />
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('drivetrain')}>
        {(p) => (
          <>
            <path
              d={geometry.drivetrain.path}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              strokeLinejoin="round"
              pathLength="100"
            />
            {p.mode === 'core' && geometry.drivetrain.circle && (
              <circle
                cx={geometry.drivetrain.circle.cx}
                cy={geometry.drivetrain.circle.cy}
                r={geometry.drivetrain.circle.r}
                fill="none"
                stroke={p.stroke}
                strokeWidth="4"
                strokeDasharray="10 8"
              />
            )}
          </>
        )}
      </ZoneHighlight>

      <ZoneHighlight state={getZoneState('rear-suspension')}>
        {(p) => (
          <>
            <path
              d={geometry['rear-suspension'].shockPath}
              fill={p.fill}
              stroke={p.stroke}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              strokeLinejoin="round"
              pathLength="100"
            />
            {geometry['rear-suspension'].swingarmPath && (
              <path
                d={geometry['rear-suspension'].swingarmPath}
                fill={p.fill}
                stroke={p.stroke}
                strokeWidth={p.strokeWidth}
                strokeDasharray={p.strokeDasharray}
                strokeLinejoin="round"
                pathLength="100"
              />
            )}
          </>
        )}
      </ZoneHighlight>
    </>
  )
}

function CalloutBadge({ item }) {
  const { anchor, shortLabel, state } = item
  const isStrong = state === 'emphasized'
  const isPreview = state === 'preview'
  const textLen = shortLabel.length
  const boxW = Math.max(176, Math.round(textLen * 13.8 + 46))
  const boxH = 48

  let rawX = anchor.lx - boxW / 2
  if (anchor.align === 'start') rawX = anchor.lx
  else if (anchor.align === 'end') rawX = anchor.lx - boxW

  const bx = Math.max(22, Math.min(BIKE_VIEWBOX.width - 22 - boxW, rawX))
  const by = Math.max(20, Math.min(BIKE_VIEWBOX.height - 20 - boxH, anchor.ly - boxH / 2))
  const attachX =
    anchor.x < bx ? bx : anchor.x > bx + boxW ? bx + boxW : bx + boxW / 2
  const attachY = anchor.y > by + boxH ? by + boxH : anchor.y < by ? by : by + boxH / 2
  const elbowX = anchor.x + (attachX - anchor.x) * 0.44
  const points = `${anchor.x},${anchor.y} ${elbowX.toFixed(1)},${attachY.toFixed(1)} ${attachX.toFixed(1)},${attachY.toFixed(1)}`

  return (
    <g className={`sb-callout sb-callout--${state}`} pointerEvents="none">
      {/* Paper halo behind leader line for crisp readability over dark & light motorcycle areas */}
      <polyline
        points={points}
        fill="none"
        stroke="#faf5ea"
        strokeWidth={isStrong ? 7.2 : 6}
        strokeOpacity="0.88"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={points}
        fill="none"
        stroke={isStrong ? '#ff7d38' : '#f06d2e'}
        strokeWidth={isStrong ? 3.8 : 3.2}
        strokeDasharray={isPreview ? '8 6' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={anchor.x}
        cy={anchor.y}
        r={isStrong ? 18 : 15}
        fill="rgba(240, 109, 46, 0.32)"
        className="sb-pin-ring"
      />
      <circle
        cx={anchor.x}
        cy={anchor.y}
        r="7.6"
        fill="#f06d2e"
        stroke="#faf5ea"
        strokeWidth="3"
      />
      <rect
        x={bx}
        y={by}
        width={boxW}
        height={boxH}
        rx="24"
        fill={isStrong ? '#f06d2e' : '#0f2323'}
        stroke={isStrong ? '#0f2323' : '#f06d2e'}
        strokeWidth={isStrong ? 3 : 2.6}
        strokeDasharray={isPreview ? '8 5' : undefined}
      />
      <text
        x={bx + boxW / 2}
        y={by + boxH / 2 + 8}
        textAnchor="middle"
        fill={isStrong ? '#0f2323' : '#faf5ea'}
        fontSize="22"
        fontWeight={isStrong ? '700' : '600'}
        fontFamily="var(--font-sans)"
      >
        {shortLabel}
      </text>
    </g>
  )
}

export default function ServiceBike({
  model,
  group = 'matic',
  entries = [],
  previewServiceIds = [],
}) {
  const reducedMotion = useReducedMotion()
  const [coarsePointer, setCoarsePointer] = useState(isCoarseTouchPointer)

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(hover: none), (pointer: coarse)')
    const sync = () => setCoarsePointer(mq.matches)
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  const profile = useMemo(() => resolveBikeProfile(model, group), [model, group])

  const selectedServiceIds = useMemo(
    () => entries.map((entry) => entry?.svc?.id).filter(Boolean),
    [entries]
  )

  const diagram = useMemo(
    () =>
      resolveHighlightedParts({
        selectedServiceIds,
        previewServiceIds,
        profile,
        model,
        group,
      }),
    [selectedServiceIds, previewServiceIds, profile, model, group]
  )

  const { asset } = diagram
  const hasAnyActive = diagram.allActiveZoneIds.size > 0

  const getZoneState = (zoneId) => {
    const isSelected = diagram.selectedZones.has(zoneId)
    const isPreview = diagram.previewZones.has(zoneId)
    if (isPreview) return isSelected ? 'emphasized' : 'preview'
    if (isSelected) return 'selected'
    return null
  }

  const vehicleName = model?.isOther
    ? `Motor ${group === 'matic' ? 'Matic' : 'Manual'}`
    : model?.label || asset.name

  const ariaLabel = hasAnyActive
    ? `Ilustrasi tampak samping 2D ${vehicleName}. Area servis ditandai: ${diagram.activeParts
        .map((p) => p.label)
        .join(', ')}.`
    : `Ilustrasi tampak samping 2D ${vehicleName}. Pilih layanan untuk menyorot bagian yang diservis.`

  const swapTransition = reducedMotion
    ? { duration: 0 }
    : coarsePointer
      ? { duration: 0.14, ease: 'easeOut' }
      : { duration: 0.24, ease: panelEase }

  const photoTransform = `translate(${STAGE_FIT.centerX} ${STAGE_FIT.floorY}) scale(${asset.effectiveScale}) translate(${-STAGE_FIT.centerX} ${-asset.baselineY})`

  return (
    <div
      className="service-bike"
      data-bike-id={asset.id}
      data-has-active={hasAnyActive || undefined}
    >
      <div className="sb-canvas-wrap">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={asset.id}
            className="sb-bike-stage"
            initial={reducedMotion ? false : coarsePointer ? { opacity: 0 } : { opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reducedMotion ? { opacity: 0 } : coarsePointer ? { opacity: 0 } : { opacity: 0, x: -10 }}
            transition={swapTransition}
          >
            <img
              className="sb-photo"
              src={asset.src1040}
              srcSet={`${asset.src480} 480w, ${asset.src1040} 1040w`}
              sizes="(max-width: 820px) 92vw, 680px"
              alt=""
              decoding="async"
              draggable={false}
              style={{
                width: `${(asset.effectiveScale * 100).toFixed(2)}%`,
                top: `${((STAGE_FIT.floorY / BIKE_VIEWBOX.height) * 100).toFixed(3)}%`,
                transform: `translate(-50%, -${asset.baseline}%)`,
              }}
            />

            <svg
              className="sb-svg"
              viewBox={`0 0 ${BIKE_VIEWBOX.width} ${BIKE_VIEWBOX.height}`}
              role="img"
              aria-label={ariaLabel}
            >
              {/* Subtle studio groundline & soft tire contact shadow */}
              <line
                x1="140"
                y1={STAGE_FIT.floorY}
                x2="1460"
                y2={STAGE_FIT.floorY}
                stroke="rgba(15, 35, 35, 0.1)"
                strokeWidth="2"
                strokeDasharray="8 10"
              />
              <ellipse
                cx={STAGE_FIT.centerX}
                cy={STAGE_FIT.floorY + 3}
                rx="490"
                ry="13"
                fill="rgba(15, 35, 35, 0.13)"
              />

              {/* Photo-locked anatomical serviced-part outlines */}
              <g transform={photoTransform}>
                <BikePartOutlines geometry={asset.geometry} getZoneState={getZoneState} />
              </g>

              {/* Uniform stage-space explanation callout badges */}
              <g className="sb-callouts-layer">
                {diagram.callouts.map((item) => (
                  <CalloutBadge key={`${asset.id}-${item.id}`} item={item} />
                ))}
              </g>
            </svg>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
