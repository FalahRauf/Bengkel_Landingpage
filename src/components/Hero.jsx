import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, RotateCcw } from 'lucide-react'
import './tour.css'

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'
const TACH_CX = 300
const TACH_CY = 290
const TACH_R = 236
const START_DEG = 198
const END_DEG = 342
const SPAN_DEG = END_DEG - START_DEG // 144deg sweeping overhead arc

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function arcPath(cx, cy, r, fromDeg, toDeg) {
  const start = polar(cx, cy, r, fromDeg)
  const end = polar(cx, cy, r, toDeg)
  const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

const ARC_LEN = (SPAN_DEG / 360) * 2 * Math.PI * TACH_R
const FULL_TRACK_PATH = arcPath(TACH_CX, TACH_CY, TACH_R, START_DEG, END_DEG)
const REDLINE_PATH = arcPath(TACH_CX, TACH_CY, TACH_R, START_DEG + SPAN_DEG * 0.78, END_DEG)

const TACH_TICKS = Array.from({ length: 21 }, (_, idx) => {
  const frac = idx / 20
  const deg = START_DEG + frac * SPAN_DEG
  const major = idx % 2 === 0
  const inner = polar(TACH_CX, TACH_CY, TACH_R - (major ? 14 : 7), deg)
  const outer = polar(TACH_CX, TACH_CY, TACH_R + 2, deg)
  const labelPt = major ? polar(TACH_CX, TACH_CY, TACH_R - 29, deg) : null
  return {
    idx,
    major,
    redline: frac >= 0.78,
    x1: inner.x.toFixed(1),
    y1: inner.y.toFixed(1),
    x2: outer.x.toFixed(1),
    y2: outer.y.toFixed(1),
    lx: labelPt?.x.toFixed(1),
    ly: labelPt?.y.toFixed(1),
    num: major ? idx / 2 : null,
  }
})

const HERO_HOTSPOTS = [
  { id: 'rem-depan', label: 'REM CAKRAM', x: '22%', y: '75%', delay: '0.06s' },
  { id: 'injeksi', label: 'FI · INJEKSI', x: '56%', y: '56%', delay: '0.16s' },
  { id: 'cvt', label: 'CVT · eSP', x: '68%', y: '72%', delay: '0.26s' },
]

const HERO_ACTIONS = [
  { num: '01', label: 'Bedah Motor 3D', href: '#anatomi', primary: true },
  { num: '02', label: 'Jadwal Oli', href: '#cek-oli', primary: false },
  { num: '03', label: 'Estimasi Servis', href: '#estimasi', primary: false },
]

function jumpToSection(event) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  const { hash } = event.currentTarget
  if (!hash || !hash.startsWith('#')) return
  const target = document.getElementById(hash.slice(1))
  if (!target) return
  event.preventDefault()
  if (location.hash !== hash) history.pushState(null, '', hash)
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function Hero({ workshop, liveStatus }) {
  const sectionRef = useRef(null)
  const arcRef = useRef(null)
  const needleRef = useRef(null)
  const rpmTextRef = useRef(null)
  const rafRef = useRef(0)

  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' ? matchMedia(REDUCED_QUERY).matches : false
  )
  const [phase, setPhase] = useState(() => (reduced ? 'idle' : 'sweep'))
  const [sweepRun, setSweepRun] = useState(0)

  useEffect(() => {
    const mq = matchMedia(REDUCED_QUERY)
    const onChange = () => {
      setReduced(mq.matches)
      if (mq.matches) setPhase('idle')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const applyRpm = useCallback((rpm) => {
    const clamped = Math.max(0, Math.min(10000, rpm))
    const frac = clamped / 10000
    if (arcRef.current) {
      arcRef.current.style.strokeDashoffset = (ARC_LEN * (1 - frac)).toFixed(2)
    }
    if (needleRef.current) {
      const tip = polar(TACH_CX, TACH_CY, TACH_R, START_DEG + frac * SPAN_DEG)
      needleRef.current.setAttribute('cx', tip.x.toFixed(2))
      needleRef.current.setAttribute('cy', tip.y.toFixed(2))
    }
    if (rpmTextRef.current) {
      const rounded = Math.round(clamped / 10) * 10
      rpmTextRef.current.textContent = rounded.toLocaleString('id-ID')
    }
  }, [])

  // Ignition self-check sweep (0 -> 10,000 -> 1,400 RPM IDLE in 1.35s) + gentle living idle pulse
  useEffect(() => {
    cancelAnimationFrame(rafRef.current)

    if (reduced) {
      applyRpm(1400)
      setPhase('idle')
      return undefined
    }

    let inView = true
    const section = sectionRef.current
    const observer =
      typeof IntersectionObserver !== 'undefined' && section
        ? new IntersectionObserver(
            ([entry]) => {
              inView = entry.isIntersecting
            },
            { threshold: 0.05 }
          )
        : null
    if (observer && section) observer.observe(section)

    setPhase('sweep')
    const startTime = performance.now()
    const UP_MS = 640
    const HOLD_MS = 90
    const DOWN_MS = 620
    const TOTAL_MS = UP_MS + HOLD_MS + DOWN_MS
    let settled = false

    const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t))
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

    const step = (now) => {
      const elapsed = now - startTime
      if (elapsed < TOTAL_MS) {
        let rpm = 0
        if (elapsed < UP_MS) {
          rpm = easeOutExpo(elapsed / UP_MS) * 10000
        } else if (elapsed < UP_MS + HOLD_MS) {
          rpm = 10000
        } else {
          const t = (elapsed - UP_MS - HOLD_MS) / DOWN_MS
          rpm = 10000 - easeInOutCubic(t) * (10000 - 1400)
        }
        applyRpm(rpm)
      } else {
        if (!settled) {
          settled = true
          setPhase('idle')
        }
        if (inView) {
          // Living, calm FI engine idle oscillation (~1,380 - 1,430 RPM)
          const t = (elapsed - TOTAL_MS) / 1000
          const idleRpm = 1400 + Math.sin(t * 2.6) * 24 + Math.sin(t * 6.1) * 8
          applyRpm(idleRpm)
        }
      }
      rafRef.current = requestAnimationFrame(step)
    }

    rafRef.current = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(rafRef.current)
      observer?.disconnect()
    }
  }, [reduced, sweepRun, applyRpm])

  // Subtle diagnostic spotlight tracking the cursor on fine-pointer desktops
  const handlePointerMove = useCallback(
    (event) => {
      if (reduced || event.pointerType !== 'mouse') return
      const el = sectionRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const x = ((event.clientX - rect.left) / rect.width) * 100
      const y = ((event.clientY - rect.top) / rect.height) * 100
      el.style.setProperty('--spot-x', `${x.toFixed(1)}%`)
      el.style.setProperty('--spot-y', `${y.toFixed(1)}%`)
    },
    [reduced]
  )

  const handlePointerLeave = useCallback(() => {
    const el = sectionRef.current
    if (!el) return
    el.style.removeProperty('--spot-x')
    el.style.removeProperty('--spot-y')
  }, [])

  const handleReplay = () => {
    if (reduced) return
    setSweepRun((n) => n + 1)
  }

  const statusTone = liveStatus.isOpen
    ? 'open'
    : liveStatus.label === 'Sedang Istirahat'
      ? 'break'
      : 'closed'

  return (
    <section
      id="beranda"
      ref={sectionRef}
      className="ign-hero"
      data-phase={phase}
      data-reduced={reduced ? 'yes' : 'no'}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`Beranda ${workshop.brandName}`}
    >
      {/* Subtle darkened real workshop room depth + pointer diagnostic beam */}
      <div className="ign-backdrop" aria-hidden="true">
        <img
          src="/tur/ruang-bg.webp"
          width={1280}
          height={720}
          alt=""
          className="ign-room-echo"
          decoding="async"
          fetchPriority="low"
        />
        <div className="ign-vignette" />
        <div className="ign-spotlight" />
        <div className="ign-grid-floor" />
      </div>

      <div className="ign-shell">
        {/* Top Four-Corner Instrument Telemetry Strip */}
        <div className="ign-top-bar">
          <div className="ign-status" data-tone={statusTone}>
            <span className="ign-status-dot" aria-hidden="true" />
            <span className="ign-status-label">{liveStatus.label}</span>
            <span className="ign-status-sep" aria-hidden="true">·</span>
            <span className="ign-status-detail">{liveStatus.detail}</span>
          </div>

          <p className="ign-location">
            {workshop.area}
            {workshop.isSampleData && ' · Demo'}
          </p>
        </div>

        {/* Center Stage: Radial Tachometer + Editorial Title + Studio Scooter */}
        <div className="ign-stage">
          <svg
            className="ign-tach"
            viewBox="0 0 600 320"
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <linearGradient id="ign-rpm-grad" x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#e5b869" />
                <stop offset="68%" stopColor="#ef4444" />
                <stop offset="100%" stopColor="#dc2626" />
              </linearGradient>
            </defs>

            {/* Base instrument track */}
            <path d={FULL_TRACK_PATH} className="ign-tach-track" />
            {/* Crimson redline sector 8-10k */}
            <path d={REDLINE_PATH} className="ign-tach-redline" />

            {/* Live sweeping RPM progress arc */}
            <path
              ref={arcRef}
              d={FULL_TRACK_PATH}
              className="ign-tach-progress"
              stroke="url(#ign-rpm-grad)"
              strokeDasharray={ARC_LEN.toFixed(2)}
              strokeDashoffset={reduced ? (ARC_LEN * 0.86).toFixed(2) : ARC_LEN.toFixed(2)}
            />

            {/* Precision graduation ticks & numerals */}
            {TACH_TICKS.map((t) => (
              <g key={t.idx}>
                <line
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  className={
                    t.redline
                      ? 'ign-tick ign-tick--red'
                      : t.major
                        ? 'ign-tick ign-tick--major'
                        : 'ign-tick'
                  }
                />
                {t.major && (
                  <text
                    x={t.lx}
                    y={t.ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className={t.redline ? 'ign-tick-num ign-tick-num--red' : 'ign-tick-num'}
                  >
                    {t.num}
                  </text>
                )}
              </g>
            ))}

            {/* Glowing tip marker on the tachometer arc */}
            <circle
              ref={needleRef}
              cx={polar(TACH_CX, TACH_CY, TACH_R, START_DEG + 0.14 * SPAN_DEG).x.toFixed(1)}
              cy={polar(TACH_CX, TACH_CY, TACH_R, START_DEG + 0.14 * SPAN_DEG).y.toFixed(1)}
              r="4.5"
              className="ign-tach-tip"
            />
          </svg>

          {/* Monumental Brand Display Title */}
          <div className="ign-title-wrap">
            <h1 className="ign-title">{workshop.shortName}</h1>
          </div>

          {/* Transparent Studio Cutout Scooter with Diagnostic Reticles */}
          <div className="ign-bike-wrap">
            <div className="ign-bike-shadow" aria-hidden="true" />
            <img
              src="/anatomy/collection/02-1040.webp"
              srcSet="/anatomy/collection/02-480.webp 480w, /anatomy/collection/02-1040.webp 1040w"
              sizes="(max-width: 768px) 92vw, 680px"
              width={1040}
              height={585}
              alt="Honda Scoopy pada panggung diagnostik Berkah Jaya Motor Purwokerto"
              className="ign-bike-img"
              fetchPriority="high"
              decoding="sync"
            />

            {/* Subtle interactive diagnostic callout tags */}
            {HERO_HOTSPOTS.map((spot) => (
              <a
                key={spot.id}
                href="#anatomi"
                onClick={jumpToSection}
                className="ign-reticle"
                style={{ left: spot.x, top: spot.y, '--reticle-delay': spot.delay }}
                aria-label={`Lihat komponen ${spot.label} pada anatomi 3D`}
              >
                <span className="ign-reticle-dot" aria-hidden="true" />
                <span className="ign-reticle-tag">{spot.label}</span>
              </a>
            ))}
          </div>

          {/* FI Instrument Cluster Strip (FI / OIL / ECU + Live RPM + Replay Key-On) */}
          <div className="ign-cluster" aria-label="Panel indikator mesin injeksi">
            <div className="ign-lamps" aria-hidden="true">
              <span className="ign-lamp" data-lamp="fi">FI</span>
              <span className="ign-lamp" data-lamp="oil">OIL</span>
              <span className="ign-lamp" data-lamp="ecu">
                {phase === 'idle' ? 'SIAP' : 'CEK'}
              </span>
            </div>

            <div className="ign-rpm-readout" aria-hidden="true">
              <span ref={rpmTextRef} className="ign-rpm-num">1.400</span>
              <span className="ign-rpm-unit">RPM · {phase === 'idle' ? 'IDLE' : 'SWEEP'}</span>
            </div>

            {!reduced && (
              <button
                type="button"
                className="ign-replay-btn"
                onClick={handleReplay}
                aria-label="Putar ulang simulasi kunci kontak"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kontak</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Four-Corner Value Prop + 3 Direct Instrument Action Switches */}
        <div className="ign-bottom-bar">
          <p className="ign-pitch">
            Spesialis injeksi &amp; matic — bedah anatomi 12 motor 3D, hitung jadwal oli berkala,
            dan cek estimasi biaya servis transparan sebelum datang.
          </p>

          <nav className="ign-actions" aria-label="Pintasan layanan utama">
            {HERO_ACTIONS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={jumpToSection}
                className={item.primary ? 'ign-switch ign-switch--primary' : 'ign-switch'}
              >
                <span className="ign-switch-num" aria-hidden="true">{item.num}</span>
                <span className="ign-switch-label">{item.label}</span>
                <ArrowUpRight className="ign-switch-arrow" aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
      </div>
    </section>
  )
}
