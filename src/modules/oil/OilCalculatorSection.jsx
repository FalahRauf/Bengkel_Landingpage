import FoldPanel from '../../components/ui/FoldPanel'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { selectionSpring, panelEase } from '../../utils/motion'
import {
  Bike,
  CalendarPlus,
  Check,
  Download,
  ExternalLink,
  Plus,
  Info,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  PenLine,
  X,
} from 'lucide-react'
import ComponentPicker from './ComponentPicker'
import ObsidianDatePicker from '../../components/ObsidianDatePicker.jsx'
import { oilSchedules } from '../../data/oilSchedule.js'
import { VEHICLE_MODELS, resolveVehicleModel } from '../../data/vehicleCatalog.js'
import { getMaintenanceSlides } from '../../data/maintenanceSchedule.js'
import { calculateOilStatus, calculateComponentStatus } from '../../utils/oilCalculator.js'
import { getWearRingColors } from '../../utils/oilGaugeColor.js'
import { buildGoogleCalendarUrl, downloadOilReminderICS } from '../../utils/icsGenerator.js'
import {
  GAUGE_END_DEG,
  GAUGE_START_DEG,
  OIL_DAILY_PRESETS,
  OIL_WEEKLY_PRESETS,
  computeGaugeNeedleAngle,
  describeGaugeArc,
  getComponentVisualMode,
  getFluidSightState,
} from '../../utils/workshopExperience.js'

const DIAL_CX = 110
const DIAL_CY = 110
const DIAL_RADIUS = 82
const DIAL_TICK_COUNT = 21
const DIAL_TICKS = Array.from({ length: DIAL_TICK_COUNT }, (_, i) => {
  const frac = i / (DIAL_TICK_COUNT - 1)
  const deg = GAUGE_START_DEG + frac * (GAUGE_END_DEG - GAUGE_START_DEG)
  const rad = ((deg - 90) * Math.PI) / 180
  const major = i % 5 === 0
  const redline = i >= DIAL_TICK_COUNT - 4
  const r1 = major ? 61 : 65
  const r2 = 71
  return {
    major,
    redline,
    x1: Number((DIAL_CX + Math.cos(rad) * r1).toFixed(2)),
    y1: Number((DIAL_CY + Math.sin(rad) * r1).toFixed(2)),
    x2: Number((DIAL_CX + Math.cos(rad) * r2).toFixed(2)),
    y2: Number((DIAL_CY + Math.sin(rad) * r2).toFixed(2)),
  }
})
const DIAL_TRACK_PATH = describeGaugeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, GAUGE_START_DEG, GAUGE_END_DEG)
const CALIPER_TICKS = Array.from({ length: 11 }, (_, i) => i)

const QUICK_JUMP_MATCHERS = [
  (s) => s.id === 'oli-mesin',
  (s) => s.id === 'cvt-vbelt' || s.id.startsWith('rantai-gir'),
  (s) => s.id.startsWith('kampas-rem'),
  (s) => s.id.startsWith('busi'),
  (s) => s.id.startsWith('ban-'),
]

const STORAGE_KEY = 'bengkel_oil_draft_v1'
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_DAILY_KM = 100000
const MAX_KM_PER_TRIP = 10000

function defaultDateAgo(daysAgo = 45) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d)
  } catch {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
}

function updateBoundedInput(raw, max, setRaw, setVal) {
  if (raw === '') {
    setRaw('')
    return
  }
  const digits = raw.replace(/\D/g, '')
  if (digits === '') {
    setRaw('')
    return
  }
  const n = Number(digits)
  if (n > max) {
    setRaw(String(max))
    setVal(max)
  } else if (n >= 1) {
    setRaw(digits)
    setVal(n)
  } else {
    setRaw(digits)
  }
}

function commitBoundedInput(raw, min, max, setRaw, setVal) {
  const clamped = Math.min(max, Math.max(min, Number(raw) || min))
  setVal(clamped)
  setRaw(String(clamped))
}

function handleNumericKeyDown(e, commitFn) {
  if (['e', 'E', '+', '-', '.'].includes(e.key)) {
    e.preventDefault()
    return
  }
  if (e.key === 'Enter') {
    commitFn()
    e.currentTarget.blur()
  }
}

function UsageSlider({ id, label, unit, value, raw, setRaw, setValue, max, limit = max, onDragStateChange }) {
  // Keep the slider precise for everyday trips, with direct entry for longer rides.
  const [rangeMax, setRangeMax] = useState(() => Math.max(max, value))
  const [dragging, setDragging] = useState(false)
  const end = Math.max(rangeMax, value)
  const ratio = end > 1 ? Math.min(1, Math.max(0, (value - 1) / (end - 1))) : 0
  const fillPct = (ratio * 100).toFixed(3) + '%'

  const wrapRef = useRef(null)
  const badgeRef = useRef(null)
  const physRef = useRef({
    tilt: 0,
    tiltVel: 0,
    targetTilt: 0,
    lastRatio: ratio,
    lastTime: 0,
    rafId: 0,
    hideTimer: 0,
  })

  useEffect(() => {
    const p = physRef.current
    return () => {
      cancelAnimationFrame(p.rafId)
      clearTimeout(p.hideTimer)
    }
  }, [])

  const kickTiltSpring = () => {
    const p = physRef.current
    if (p.rafId) return
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced) {
      p.tilt = 0
      p.tiltVel = 0
      p.targetTilt = 0
      wrapRef.current?.style.setProperty('--tilt', '0deg')
      return
    }
    let prevNow = performance.now()
    const step = (now) => {
      p.rafId = 0
      const dt = Math.min(0.05, Math.max(0.004, (now - prevNow) / 1000))
      prevNow = now
      // Decay target tilt smoothly toward 0 when movement pauses between change ticks.
      p.targetTilt *= Math.exp(-dt * 11)
      const stiffness = 280
      const damping = 18.5
      const accel = (p.targetTilt - p.tilt) * stiffness - p.tiltVel * damping
      p.tiltVel += accel * dt
      p.tilt += p.tiltVel * dt
      if (Math.abs(p.tilt) < 0.04 && Math.abs(p.tiltVel) < 0.06 && Math.abs(p.targetTilt) < 0.04) {
        p.tilt = 0
        p.tiltVel = 0
        p.targetTilt = 0
        wrapRef.current?.style.setProperty('--tilt', '0deg')
        return
      }
      wrapRef.current?.style.setProperty('--tilt', `${p.tilt.toFixed(2)}deg`)
      p.rafId = requestAnimationFrame(step)
    }
    p.rafId = requestAnimationFrame(step)
  }

  const pushVelocity = (nextRatio) => {
    const p = physRef.current
    const now = performance.now()
    const dt = p.lastTime ? Math.max(8, now - p.lastTime) : 16
    const delta = nextRatio - p.lastRatio
    p.lastRatio = nextRatio
    p.lastTime = now
    if (Math.abs(delta) < 0.0001) return
    // Trailing inertia: moving right tilts badge slightly counter-clockwise (-deg), moving left tilts (+deg).
    const vx = (delta / dt) * 1000
    const clamped = Math.max(-24, Math.min(24, -vx * 8.5))
    p.targetTilt = clamped
    p.tiltVel += clamped * 3.2
    kickTiltSpring()
  }

  const revealBriefly = () => {
    const p = physRef.current
    clearTimeout(p.hideTimer)
    setDragging(true)
    p.hideTimer = setTimeout(() => setDragging(false), 780)
  }

  const commit = () => commitBoundedInput(raw, 1, limit, setRaw, setValue)

  return (
    <div className="usage-slider">
      <div className="usage-line">
        <label htmlFor={id}>{label}</label>
        <span>
          <input type="number" inputMode="numeric" min={1} max={limit} value={raw}
            aria-label={label + ' (angka)'}
            onChange={e => updateBoundedInput(e.target.value, limit, setRaw, setValue)}
            onBlur={() => {
              commit()
              setRangeMax(Math.max(max, Number(raw)))
            }}
            onKeyDown={e => handleNumericKeyDown(e, commit)} />
          {unit}
        </span>
      </div>
      <div
        ref={wrapRef}
        className="usage-range-wrap"
        data-dragging={dragging ? 'true' : undefined}
        style={{ '--ratio': ratio.toFixed(5), '--fill': fillPct }}
      >
        <div ref={badgeRef} className="usage-tilt-badge" aria-hidden="true">
          <span>{value}</span>
          <small>{unit}</small>
        </div>
        <input id={id} type="range" min={1} max={end} step={1} value={value}
          aria-valuetext={value + ' ' + unit}
          style={{ '--fill': fillPct }}
          onPointerDown={() => {
            clearTimeout(physRef.current.hideTimer)
            physRef.current.lastRatio = ratio
            physRef.current.lastTime = performance.now()
            setDragging(true)
            onDragStateChange?.(true)
          }}
          onPointerUp={() => {
            clearTimeout(physRef.current.hideTimer)
            physRef.current.hideTimer = setTimeout(() => setDragging(false), 180)
            onDragStateChange?.(false)
            physRef.current.targetTilt = 0
            kickTiltSpring()
          }}
          onPointerCancel={() => {
            clearTimeout(physRef.current.hideTimer)
            setDragging(false)
            onDragStateChange?.(false)
            physRef.current.targetTilt = 0
            kickTiltSpring()
          }}
          onBlur={() => {
            clearTimeout(physRef.current.hideTimer)
            setDragging(false)
            onDragStateChange?.(false)
          }}
          onChange={e => {
            const nextVal = e.target.valueAsNumber
            const nextRatio = end > 1 ? Math.min(1, Math.max(0, (nextVal - 1) / (end - 1))) : 0
            setValue(nextVal)
            setRaw(e.target.value)
            pushVelocity(nextRatio)
            if (!dragging) revealBriefly()
          }} />
      </div>
      <div className="usage-ticks" aria-hidden="true">
        <span /><span /><span /><span /><span />
      </div>
      <div className="usage-ends" aria-hidden="true"><span>1</span><span>{end.toLocaleString('id-ID')}</span></div>
    </div>
  )
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    const draft = {}
    if (parsed.vehicleType === 'matic' || parsed.vehicleType === 'bebek' || parsed.vehicleType === 'sport') {
      draft.vehicleType = parsed.vehicleType
    }
    if (typeof parsed.modelId === 'string') {
      const cleanModelId = parsed.modelId.trim()
      if (cleanModelId && cleanModelId.length <= 60 && /^[a-z0-9-]+$/.test(cleanModelId)) {
        draft.modelId = cleanModelId
      }
    }
    if (typeof parsed.customModelName === 'string') {
      draft.customModelName = Array.from(parsed.customModelName.trim()).slice(0, 60).join('')
    }
    if (typeof parsed.lastChangeDate === 'string' && DATE_RE.test(parsed.lastChangeDate)) {
      draft.lastChangeDate = parsed.lastChangeDate
    }
    if (parsed.datesByComponent && typeof parsed.datesByComponent === 'object' && !Array.isArray(parsed.datesByComponent)) {
      const cleanMap = {}
      let count = 0
      for (const [key, val] of Object.entries(parsed.datesByComponent)) {
        if (count >= 32) break
        if (
          key === '__proto__' ||
          key === 'constructor' ||
          key === 'prototype' ||
          !/^[a-z0-9-]+$/.test(key)
        ) {
          continue
        }
        if (typeof val === 'string' && DATE_RE.test(val)) {
          cleanMap[key] = val
          count += 1
        }
      }
      draft.datesByComponent = cleanMap
    }
    if (parsed.usageMode === 'daily' || parsed.usageMode === 'weekly') {
      draft.usageMode = parsed.usageMode
    }
    if (typeof parsed.dailyKm === 'number' && Number.isFinite(parsed.dailyKm)) {
      draft.dailyKm = Math.min(MAX_DAILY_KM, Math.max(1, parsed.dailyKm))
    }
    if (typeof parsed.weeklyTrips === 'number' && Number.isFinite(parsed.weeklyTrips)) {
      draft.weeklyTrips = Math.min(30, Math.max(1, parsed.weeklyTrips))
    }
    if (typeof parsed.kmPerTrip === 'number' && Number.isFinite(parsed.kmPerTrip)) {
      draft.kmPerTrip = Math.min(MAX_KM_PER_TRIP, Math.max(1, parsed.kmPerTrip))
    }
    return draft
  } catch {
    return null
  }
}

const STATUS_META = {
  hijau: { label: 'Aman' },
  kuning: { label: 'Segera' },
  merah: { label: 'Perlu Cek', oilLabel: 'Perlu Ganti' },
}

export default function OilCalculatorSection({
  workshop,
  vehicleType,
  onChangeVehicleType,
  modelId,
  onChangeModelId,
  customModelName,
  onChangeCustomModelName,
  includeOilInBrief,
  onToggleOilInBrief,
  onResultChange,
  selectedMaintenanceIds = [],
  onToggleMaintenance,
  onOpenBrief,
}) {
  const saved = useMemo(() => loadDraft(), [])
  const isHydratedRef = useRef(false)
  const [activeSlideId, setActiveSlideId] = useState('oli-mesin')
  const [datesByComponent, setDatesByComponent] = useState(() => ({
    ...(saved?.datesByComponent || {}),
    'oli-mesin': saved?.datesByComponent?.['oli-mesin'] ?? saved?.lastChangeDate ?? defaultDateAgo(45),
  }))
  const [usageMode, setUsageMode] = useState(saved?.usageMode || 'daily')
  const [dailyKm, setDailyKm] = useState(saved?.dailyKm ?? 15)
  const [dailyKmInput, setDailyKmInput] = useState(() => String(saved?.dailyKm ?? 15))
  const [weeklyTrips, setWeeklyTrips] = useState(saved?.weeklyTrips ?? 6)
  const [weeklyTripsInput, setWeeklyTripsInput] = useState(() => String(saved?.weeklyTrips ?? 6))
  const [kmPerTrip, setKmPerTrip] = useState(saved?.kmPerTrip ?? 12)
  const [kmPerTripInput, setKmPerTripInput] = useState(() => String(saved?.kmPerTrip ?? 12))
  const isUsageReady =
    usageMode === 'daily'
      ? Number(dailyKmInput) >= 1
      : Number(weeklyTripsInput) >= 1 && Number(kmPerTripInput) >= 1
  const [icsSaved, setIcsSaved] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const [calMenuOpen, setCalMenuOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [highlightedIdx, setHighlightedIdx] = useState(0)
  const sectionRef = useRef(null)
  const resultCardRef = useRef(null)
  const modelDropdownRef = useRef(null)
  const calDropdownRef = useRef(null)
  const detailPopoverRef = useRef(null)

  useEffect(() => {
    const sec = sectionRef.current
    if (!sec || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        sec.dataset.oilPaused = entry.isIntersecting ? 'false' : 'true'
      },
      { threshold: 0.01 },
    )
    io.observe(sec)
    return () => io.disconnect()
  }, [])

  const currentSchedule = oilSchedules[vehicleType] || oilSchedules.matic
  const selectedModel = currentSchedule.models.find((m) => m.id === modelId) || currentSchedule.models[0]
  const { activeGroup, groupModels, activeSelectValue, activeModelMeta } = useMemo(
    () => resolveVehicleModel(vehicleType, modelId),
    [vehicleType, modelId]
  )

  useEffect(() => {
    if (!modelMenuOpen && !calMenuOpen && !showDetail) return
    const onPointerDown = (e) => {
      if (modelMenuOpen && modelDropdownRef.current && !modelDropdownRef.current.contains(e.target)) {
        setModelMenuOpen(false)
      }
      if (calMenuOpen && calDropdownRef.current && !calDropdownRef.current.contains(e.target)) {
        setCalMenuOpen(false)
      }
      if (showDetail && detailPopoverRef.current && !detailPopoverRef.current.contains(e.target)) {
        setShowDetail(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setModelMenuOpen(false)
        setCalMenuOpen(false)
        setShowDetail(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [modelMenuOpen, calMenuOpen, showDetail])

  const handleChangeGroup = (group) => {
    if (group === activeGroup) return
    setModelMenuOpen(false)
    const first = VEHICLE_MODELS[group][0]
    onChangeVehicleType?.(first.type, first.id)
  }

  const handleSelectModel = (nextId) => {
    const found = groupModels.find((m) => m.id === nextId)
    if (!found) return
    if (found.type !== vehicleType) {
      onChangeVehicleType?.(found.type, found.id)
    } else {
      onChangeModelId?.(found.id)
    }
    setModelMenuOpen(false)
  }

  const handleModelTriggerKeyDown = (e) => {
    const currentIdx = Math.max(0, groupModels.findIndex((m) => m.id === activeSelectValue))
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!modelMenuOpen) {
        setHighlightedIdx(currentIdx)
        setModelMenuOpen(true)
      } else {
        setHighlightedIdx((prev) => (prev + 1) % groupModels.length)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (!modelMenuOpen) {
        setHighlightedIdx(currentIdx)
        setModelMenuOpen(true)
      } else {
        setHighlightedIdx((prev) => (prev - 1 + groupModels.length) % groupModels.length)
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (modelMenuOpen) {
        e.preventDefault()
        handleSelectModel(groupModels[highlightedIdx]?.id || activeSelectValue)
      }
    }
  }

  const { slides } = useMemo(
    () => getMaintenanceSlides(vehicleType, modelId),
    [vehicleType, modelId]
  )
  const activeIndex = Math.max(0, slides.findIndex((s) => s.id === activeSlideId))
  const activeSlide = slides[activeIndex] || slides[0]
  const activeDate = datesByComponent[activeSlide.id] ?? defaultDateAgo(activeSlide.defaultDaysAgo)

  // Reset active slide to engine oil if switching bike removes the current component (e.g. Air Radiator)
  useEffect(() => {
    if (!slides.some((s) => s.id === activeSlideId)) {
      setActiveSlideId('oli-mesin')
    }
  }, [slides, activeSlideId])

  // Vehicle draft is hydrated once in App.jsx initial state to avoid clobbering user selections on lazy mount.

  // Keep engine oil result synced with App/BriefBar/AssistantShell regardless of active slide
  const oilDate = datesByComponent['oli-mesin'] ?? defaultDateAgo(45)
  const oilResult = useMemo(
    () =>
      calculateOilStatus({
        vehicleType,
        modelId,
        customModelName,
        lastChangeDate: oilDate,
        usageMode,
        dailyKm,
        weeklyTrips,
        kmPerTrip,
      }),
    [vehicleType, modelId, customModelName, oilDate, usageMode, dailyKm, weeklyTrips, kmPerTrip]
  )

  useEffect(() => {
    onResultChange?.(oilResult)
  }, [oilResult, onResultChange])

  const activeResult = useMemo(() => {
    if (activeSlide.isOil) return oilResult
    return calculateComponentStatus({
      vehicleType,
      modelId,
      customModelName,
      componentName: activeSlide.name,
      wearBasis: activeSlide.wearBasis,
      intervalKm: activeSlide.intervalKm,
      intervalDays: activeSlide.intervalDays,
      note: activeSlide.whyItMatters,
      lastChangeDate: activeDate,
      usageMode,
      dailyKm,
      weeklyTrips,
      kmPerTrip,
    })
  }, [
    activeSlide,
    oilResult,
    vehicleType,
    modelId,
    customModelName,
    activeDate,
    usageMode,
    dailyKm,
    weeklyTrips,
    kmPerTrip,
  ])

  const quickSlides = useMemo(() => {
    const picked = []
    const seen = new Set()
    for (const match of QUICK_JUMP_MATCHERS) {
      const found = slides.find((s) => !seen.has(s.id) && match(s))
      if (found) {
        seen.add(found.id)
        picked.push(found)
      }
    }
    return picked
  }, [slides])

  useEffect(() => {
    if (!isHydratedRef.current) {
      isHydratedRef.current = true
      return
    }
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          vehicleType,
          modelId,
          customModelName,
          lastChangeDate: oilDate,
          datesByComponent,
          usageMode,
          dailyKm,
          weeklyTrips,
          kmPerTrip,
        })
      )
    } catch {
      // Ignore storage errors (private mode)
    }
  }, [vehicleType, modelId, customModelName, oilDate, datesByComponent, usageMode, dailyKm, weeklyTrips, kmPerTrip])

  useEffect(() => {
    setShowDetail(false)
  }, [activeSlideId])

  const statusKey = activeResult.valid ? (STATUS_META[activeResult.status] ? activeResult.status : 'hijau') : 'hijau'
  const statusMeta = activeResult.valid ? (STATUS_META[statusKey] || STATUS_META.hijau) : STATUS_META.hijau
  const statusBadgeLabel = statusKey === 'merah' && activeSlide.isOil ? statusMeta.oilLabel : statusMeta.label
  const statusBars = statusKey === 'hijau' ? 3 : statusKey === 'kuning' ? 2 : 1
  // For 'both' components the interval ends at the first distance or calendar limit;
  // for 'distance' components mileage drives the gauge and calendar days are advisory.
  const wearPct = activeResult.valid ? activeResult.wearPercent : 0
  const isTimeDriven = activeResult.valid && activeResult.wearBasis === 'both' && activeResult.limitingFactor === 'time'
  const dialCaption = isTimeDriven ? 'Usia pakai' : 'Terpakai'
  const dialDriverTag =
    activeResult.wearBasis === 'distance' ? 'Acuan jarak' : isTimeDriven ? 'Batas hari' : 'Batas jarak'
  const [slideDir, setSlideDir] = useState(1)
  const sliderDraggingRef = useRef(false)
  const handleSliderDragState = (isDragging) => {
    sliderDraggingRef.current = isDragging
  }
  const [displayPct, setDisplayPct] = useState(wearPct)
  const displaySpringRef = useRef({
    pos: wearPct,
    vel: 0,
    target: wearPct,
    rafId: 0,
    lastTime: 0,
  })

  useEffect(() => {
    const spring = displaySpringRef.current
    spring.target = wearPct
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const isSectionHidden = () => {
      const sec = sectionRef.current
      if (!sec || typeof window === 'undefined') return false
      const r = sec.getBoundingClientRect()
      const vh = window.innerHeight || 900
      if (r.bottom <= 2 || r.top >= vh - 2) return true
      const est = document.getElementById('estimasi')
      if (est) {
        const er = est.getBoundingClientRect()
        if (er.top <= Math.max(0, r.top) + 2 && er.bottom >= Math.min(vh, r.bottom) - 2) {
          return true
        }
      }
      return false
    }

    if (reduced || sliderDraggingRef.current || isSectionHidden()) {
      if (spring.rafId) {
        cancelAnimationFrame(spring.rafId)
        spring.rafId = 0
      }
      spring.pos = wearPct
      spring.vel = 0
      setDisplayPct(wearPct)
      return undefined
    }

    if (Math.abs(spring.pos - wearPct) < 0.05 && Math.abs(spring.vel) < 0.1) {
      spring.pos = wearPct
      spring.vel = 0
      setDisplayPct(wearPct)
      return undefined
    }

    if (!spring.rafId) {
      spring.lastTime = performance.now()
      const step = (now) => {
        const dt = Math.min(0.04, Math.max(0.004, (now - spring.lastTime) / 1000))
        spring.lastTime = now
        const displacement = spring.pos - spring.target
        const stiffness = 115
        const damping = 19.5
        const accel = -stiffness * displacement - damping * spring.vel
        spring.vel += accel * dt
        spring.pos += spring.vel * dt
        const clamped = Math.min(100, Math.max(0, spring.pos))
        spring.pos = clamped

        if (Math.abs(spring.target - clamped) < 0.06 && Math.abs(spring.vel) < 0.35) {
          spring.pos = spring.target
          spring.vel = 0
          spring.rafId = 0
          setDisplayPct(spring.target)
          return
        }

        setDisplayPct(clamped)
        spring.rafId = requestAnimationFrame(step)
      }
      spring.rafId = requestAnimationFrame(step)
    }

    return undefined
  }, [wearPct])

  useEffect(() => {
    const spring = displaySpringRef.current
    return () => {
      if (spring.rafId) cancelAnimationFrame(spring.rafId)
    }
  }, [])

  const shownPct = Math.round(displayPct)
  const shownWear = displayPct / 100
  const ringColors = getWearRingColors(shownWear)
  const needleDeg = computeGaugeNeedleAngle(shownWear)
  const activeArcPath = displayPct > 0.25
    ? describeGaugeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, GAUGE_START_DEG, needleDeg)
    : ''
  const visualMode = getComponentVisualMode(activeSlide.id)
  const fluidState = getFluidSightState(
    shownWear,
    visualMode === 'coolant' ? 'coolant' : 'oil',
    isTimeDriven ? 'time' : 'distance'
  )
  const overdueText =
    activeResult.wearBasis === 'distance'
      ? activeResult.overdueKm > 0
        ? `Lewat ~${activeResult.overdueKm.toLocaleString('id-ID')} km`
        : 'Batas jarak tercapai'
      : activeResult.overdueKm > 0
        ? `Lewat ~${activeResult.overdueKm.toLocaleString('id-ID')} km`
        : activeResult.overdueDays > 0
          ? `Lewat ${activeResult.overdueDays} hari`
          : 'Batas tercapai'
  const remainingDaysDisplay =
    activeResult.remainingDays > 730
      ? `~${Math.round(activeResult.remainingDays / 365)} thn`
      : `~${activeResult.remainingDays.toLocaleString('id-ID')} hari`
  const meterNoteText =
    activeResult.wearBasis === 'distance'
      ? activeResult.calendarCheckDue
        ? 'Jarum mengikuti jarak tempuh. Waktu cek berkala sudah lewat — tetap cek fisik saat ke bengkel.'
        : 'Jarum mengikuti jarak tempuh; batas hari hanya pengingat cek visual berkala.'
      : isTimeDriven
        ? activeSlide.isOil
          ? 'Jarum mengikuti batas tertinggi (waktu) — oli tetap teroksidasi meski motor jarang dipakai.'
          : 'Jarum mengikuti batas tertinggi (waktu), karena komponen ini menua seiring waktu.'
        : 'Jarum mengikuti batas tertinggi antara jarak atau waktu (mana tercapai lebih dulu).'

  const formattedRecDate = activeResult.valid
    ? new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(activeResult.recommendedDate)
    : '-'

  const reminderLocation = [workshop?.brandName, workshop?.area].filter(Boolean).join(', ')
  const reminderPayload = activeResult.valid
    ? {
        brandName: workshop.brandName,
        location: reminderLocation,
        modelName: activeModelMeta.isOther ? activeResult.modelName : activeModelMeta.label,
        componentName: activeSlide.isOil ? 'Ganti Oli' : activeSlide.shortLabel,
        recommendedDate: activeResult.recommendedDate,
        estimatedKm: activeResult.estimatedKm,
        intervalKm: activeResult.intervalKm,
      }
    : null
  const googleCalUrl = reminderPayload ? buildGoogleCalendarUrl(reminderPayload) : ''

  const isCurrentIncluded = activeSlide.isOil
    ? includeOilInBrief
    : selectedMaintenanceIds.includes(activeSlide.id)

  const handleToggleCurrentBrief = () => {
    if (activeSlide.isOil) onToggleOilInBrief?.()
    else onToggleMaintenance?.(activeSlide.id)
  }

  const handleChangeDate = (nextDate) => {
    setDatesByComponent((prev) => ({ ...prev, [activeSlide.id]: nextDate }))
  }

  function changeComponent(index, direction = Math.sign(index - activeIndex)) {
    setPickerOpen(false)
    const id = slides[index]?.id
    if (!id || id === activeSlide.id) return
    setSlideDir(direction === 0 ? 1 : direction)
    setActiveSlideId(id)
  }

  const handleStepSlide = (delta) => {
    changeComponent((activeIndex + delta + slides.length) % slides.length, delta)
  }

  const handleDownloadICS = () => {
    if (!reminderPayload) return
    downloadOilReminderICS(reminderPayload)
    setCalMenuOpen(false)
    setIcsSaved(true)
    setTimeout(() => setIcsSaved(false), 3000)
  }

  const totalQueuedCount = (includeOilInBrief ? 1 : 0) + selectedMaintenanceIds.length
  const reducedMotion = useReducedMotion()
  const segSpring = reducedMotion
    ? { duration: 0 }
    : selectionSpring
  const popoverTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: panelEase }
  const swapEnterTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.34, ease: [0.22, 1, 0.36, 1] }
  const swapExitTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.13, ease: [0.4, 0, 1, 1] }
  const swapOffset = reducedMotion ? 0 : 14 * slideDir

  return (
    <section
      id="cek-oli"
      data-oil-paused="true"
      ref={sectionRef}
      className="workshop-chapter"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="chapter-title">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Perawatan berkala
          </h2>
        </div>

        <div className="component-dock">
          <div className="component-dock-main">
            <button type="button" aria-haspopup="dialog" aria-expanded={pickerOpen} onClick={() => setPickerOpen(true)}>
              <LayoutGrid size={18} /> Komponen berkala <span>{activeIndex + 1}/{slides.length}</span><ChevronDown size={16} />
            </button>
            <button type="button" onClick={() => handleStepSlide(-1)} aria-label="Komponen sebelumnya"><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => handleStepSlide(1)} aria-label="Komponen berikutnya"><ChevronRight size={18} /></button>
            {totalQueuedCount > 0 && (
              <button
                type="button"
                onClick={() => onOpenBrief?.()}
                className="component-brief-pill"
                aria-label={`Buka pesan WA (${totalQueuedCount} item tersimpan)`}
              >
                {totalQueuedCount} di Pesan WA
              </button>
            )}
          </div>
          {quickSlides.length > 0 && (
            <div className="component-quick-pills" role="group" aria-label="Pintasan komponen umum">
              {quickSlides.map((slide) => {
                const isActive = slide.id === activeSlide.id
                return (
                  <button
                    key={slide.id}
                    type="button"
                    aria-pressed={isActive}
                    className="component-quick-pill"
                    onClick={() => changeComponent(slides.findIndex((s) => s.id === slide.id))}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={reducedMotion ? undefined : 'oil-quick-pill-bg'}
                        transition={segSpring}
                        className="component-quick-pill-bg"
                        aria-hidden="true"
                      />
                    )}
                    <span className="relative z-[1]">{slide.shortLabel}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <AnimatePresence>
        {pickerOpen && (
          <ComponentPicker
            slides={slides}
            active={activeSlide.id}
            saved={(s) => (s.isOil ? includeOilInBrief : selectedMaintenanceIds.includes(s.id))}
            onDismiss={() => setPickerOpen(false)}
            onPick={(id) => changeComponent(slides.findIndex((s) => s.id === id))}
          />
        )}
        </AnimatePresence>

        <div className="component-window relative mt-4">
        <div
          role="region"
          aria-label={`Kalkulator perawatan ${activeSlide.name}`}
          className="grid items-stretch gap-6 lg:grid-cols-12"
        >
          {/* Left Card — Light Grid Edition Input Card */}
          <div className="oil-shell oil-form-card min-w-0 lg:col-span-6">
            <div className="oil-card-head">
              <div className="flex min-w-0 items-center gap-3">
                <div className="oil-moto-thumb">
                  {activeModelMeta.thumb ? (
                    <img src={activeModelMeta.thumb} alt={activeModelMeta.label} loading="lazy" decoding="async" />
                  ) : (
                    <Bike className="h-4 w-4 text-[var(--olive)]" strokeWidth={1.6} aria-hidden="true" />
                  )}
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeSlide.id}
                    initial={{ opacity: 0, x: swapOffset }}
                    animate={{ opacity: 1, x: 0, transition: swapEnterTransition }}
                    exit={{ opacity: 0, x: -swapOffset * 0.65, transition: swapExitTransition }}
                    className="min-w-0"
                  >
                    <h3 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[var(--pine)]">
                      {activeSlide.name}
                    </h3>
                    <span className="mt-0.5 block truncate text-[11.5px] tabular-nums text-[var(--olive)]">
                      {activeIndex + 1}/{slides.length} · ~{activeSlide.intervalKm.toLocaleString('id-ID')} km
                    </span>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="oil-seg shrink-0" role="group" aria-label="Jenis motor">
                {[
                  ['matic', 'Matic'],
                  ['manual', 'Manual'],
                ].map(([key, label]) => {
                  const on = activeGroup === key
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => handleChangeGroup(key)}
                      className="oil-seg-btn cursor-pointer"
                    >
                      {on && (
                        <motion.span
                          layoutId={reducedMotion ? undefined : 'oil-group-thumb'}
                          transition={segSpring}
                          className="oil-seg-thumb"
                          aria-hidden="true"
                        />
                      )}
                      <span className="relative z-[1]">{label}</span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="oil-body space-y-4">
              {/* Row 1: Model Motor Dropdown */}
              <div className="space-y-1.5">
                <label htmlFor="oil-model" className="block text-xs font-medium text-[var(--olive)]">
                  Model motor
                </label>

                <div
                  ref={modelDropdownRef}
                  className="oil-select-wrap"
                >
                  <button
                    id="oil-model"
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={modelMenuOpen}
                    aria-controls="oil-model-listbox"
                    onKeyDown={handleModelTriggerKeyDown}
                    onClick={() => {
                      const idx = Math.max(0, groupModels.findIndex((m) => m.id === activeSelectValue))
                      setHighlightedIdx(idx)
                      setModelMenuOpen((v) => !v)
                    }}
                    className="oil-select-trigger cursor-pointer"
                  >
                    <Bike className="h-4 w-4 shrink-0 text-[var(--olive)]" strokeWidth={1.6} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{activeModelMeta.label}</span>
                    <span className="hidden shrink-0 text-[11.5px] tabular-nums text-[var(--olive)] sm:inline">
                      {activeModelMeta.spec}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--olive)] transition-transform duration-200 ${
                        modelMenuOpen ? 'rotate-180 text-[var(--pine)]' : ''
                      }`}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {modelMenuOpen && (
                      <FoldPanel
                        key="oil-model-menu"
                        id="oil-model-listbox"
                        role="listbox"
                        aria-label="Pilih merek dan model motor"
                        data-reveal="top"
                        className="oil-select-menu"
                        style={{ transformOrigin: 'top center' }}
                      >
                        {groupModels.map((m, idx) => {
                          const isSelected = m.id === activeSelectValue
                          const isHighlighted = idx === highlightedIdx
                          return (
                            <Fragment key={m.id}>
                              {m.isOther && <div className="oil-select-divider" role="presentation" aria-hidden="true" />}
                              <button
                                type="button"
                                role="option"
                                style={{ '--item-index': idx }}
                                aria-selected={isSelected}
                                data-active={isHighlighted}
                                onMouseEnter={() => setHighlightedIdx(idx)}
                                onFocus={() => setHighlightedIdx(idx)}
                                onClick={() => handleSelectModel(m.id)}
                                className="oil-select-option cursor-pointer"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {m.isOther && (
                                    <PenLine className="h-3.5 w-3.5 shrink-0 text-[var(--olive)]" strokeWidth={1.6} aria-hidden="true" />
                                  )}
                                  <span className="truncate">{m.label}</span>
                                </span>
                                <span className="flex shrink-0 items-center gap-2">
                                  <span className="text-[11.5px] tabular-nums text-[var(--olive)]">
                                    {m.spec}
                                  </span>
                                  <span className="flex h-4 w-4 items-center justify-center">
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 text-[var(--pine)]" strokeWidth={2} aria-hidden="true" />
                                    )}
                                  </span>
                                </span>
                              </button>
                            </Fragment>
                          )
                        })}
                      </FoldPanel>
                    )}
                  </AnimatePresence>
                </div>

                {selectedModel?.isOther && (
                  <div className="oil-field">
                    <PenLine className="h-4 w-4 shrink-0 text-[var(--olive)]" strokeWidth={1.6} aria-hidden="true" />
                    <input
                      id="oil-custom-model"
                      type="text"
                      maxLength={60}
                      aria-label="Tulis merek dan model motor lainnya"
                      value={customModelName}
                      onChange={(e) => onChangeCustomModelName?.(e.target.value)}
                      placeholder={
                        activeGroup === 'matic'
                          ? 'Tulis merek & model, mis. Vespa Sprint'
                          : 'Tulis merek & model, mis. Kawasaki W175'
                      }
                    />
                  </div>
                )}
              </div>

              {/* Row 2: Compact Date + Mode Grid */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="oil-date" className="block text-xs font-medium text-[var(--olive)]">
                    {activeSlide.isOil ? 'Terakhir ganti' : 'Terakhir cek'}
                  </label>
                  <ObsidianDatePicker
                    id="oil-date"
                    variant="light"
                    value={activeDate}
                    min="2000-01-01"
                    max={defaultDateAgo(0)}
                    ariaLabel={activeSlide.isOil ? 'Terakhir ganti oli' : 'Terakhir cek ' + activeSlide.shortLabel}
                    onChange={handleChangeDate}
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-[var(--olive)]">Mode pemakaian</span>
                  <div className="oil-seg oil-seg--full" role="group" aria-label="Mode perkiraan pemakaian">
                    {[
                      ['daily', 'Harian'],
                      ['weekly', 'Mingguan'],
                    ].map(([key, label]) => {
                      const on = usageMode === key
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-pressed={on}
                          onClick={() => setUsageMode(key)}
                          className="oil-seg-btn cursor-pointer"
                        >
                          {on && (
                            <motion.span
                              layoutId={reducedMotion ? undefined : 'oil-mode-thumb'}
                              transition={segSpring}
                              className="oil-seg-thumb"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-[1]">{label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Row 3: Usage Slider(s) + Rider Presets with smooth mode morph */}
              <AnimatePresence mode="wait" initial={false}>
                {usageMode === 'daily' ? (
                  <motion.div
                    key="usage-daily"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={popoverTransition}
                    className="space-y-3"
                  >
                    <UsageSlider id="daily-km" label="Jarak per hari" unit="km" max={100} limit={MAX_DAILY_KM}
                      value={dailyKm} raw={dailyKmInput} setRaw={setDailyKmInput} setValue={setDailyKm}
                      onDragStateChange={handleSliderDragState} />
                    <div className="oil-preset-wrap">
                      <span className="oil-preset-label">Profil pakai</span>
                      <div className="oil-preset-row" role="group" aria-label="Preset jarak harian">
                        {OIL_DAILY_PRESETS.map((preset) => {
                          const on = Number(dailyKmInput) === preset.km
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              aria-pressed={on}
                              className="oil-preset-chip"
                              onClick={() => {
                                setDailyKm(preset.km)
                                setDailyKmInput(String(preset.km))
                              }}
                            >
                              <span>{preset.label}</span>
                              <small>{preset.km} km</small>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="usage-weekly"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={popoverTransition}
                    className="space-y-3"
                  >
                    <div className="grid gap-3 sm:grid-cols-2">
                      <UsageSlider id="weekly-trips" label="Per minggu" unit="kali" max={30}
                        value={weeklyTrips} raw={weeklyTripsInput} setRaw={setWeeklyTripsInput} setValue={setWeeklyTrips}
                        onDragStateChange={handleSliderDragState} />
                      <UsageSlider id="km-per-trip" label="Jarak per perjalanan" unit="km" max={200} limit={MAX_KM_PER_TRIP}
                        value={kmPerTrip} raw={kmPerTripInput} setRaw={setKmPerTripInput} setValue={setKmPerTrip}
                        onDragStateChange={handleSliderDragState} />
                    </div>
                    <div className="oil-preset-wrap">
                      <span className="oil-preset-label">Profil pakai</span>
                      <div className="oil-preset-row" role="group" aria-label="Preset perjalanan mingguan">
                        {OIL_WEEKLY_PRESETS.map((preset) => {
                          const on =
                            Number(weeklyTripsInput) === preset.trips &&
                            Number(kmPerTripInput) === preset.kmPerTrip
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              aria-pressed={on}
                              className="oil-preset-chip"
                              onClick={() => {
                                setWeeklyTrips(preset.trips)
                                setWeeklyTripsInput(String(preset.trips))
                                setKmPerTrip(preset.kmPerTrip)
                                setKmPerTripInput(String(preset.kmPerTrip))
                              }}
                            >
                              <span>{preset.label}</span>
                              <small>{preset.trips}×{preset.kmPerTrip} km</small>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer Tray */}
            <div className="oil-tray">
              <div className="min-w-0">
                <span className="oil-tray-label">Pemakaian</span>
                <p className="oil-tray-value truncate">
                  {usageMode === 'daily'
                    ? `${Number(dailyKmInput) || 0} km/hari`
                    : (() => {
                        const trips = Number(weeklyTripsInput) || 0
                        const dist = Number(kmPerTripInput) || 0
                        const weeklyTotal = trips * dist
                        if (weeklyTotal <= 0) return '0 km/minggu'
                        const dailyAvg = (weeklyTotal / 7).toFixed(1).replace('.', ',')
                        return `${weeklyTotal.toLocaleString('id-ID')} km/minggu (~${dailyAvg} km/hari)`
                      })()}
                </p>
              </div>
              <button
                type="button"
                aria-pressed={isCurrentIncluded}
                aria-label={
                  isCurrentIncluded
                    ? `Batalkan ${activeSlide.shortLabel} dari Pesan WA`
                    : `Simpan ${activeSlide.shortLabel} ke Pesan WA`
                }
                title={
                  isCurrentIncluded
                    ? 'Klik untuk membatalkan dari Pesan WA'
                    : 'Simpan ke Pesan WA'
                }
                onClick={handleToggleCurrentBrief}
                className="oil-pill-cta cursor-pointer"
              >
                {isCurrentIncluded ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    Tersimpan
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    Simpan ke WA
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Card — Dark Matte Motorcycle Cockpit Instrument Cluster */}
          <div ref={resultCardRef} className="flex min-w-0 lg:col-span-6">
            {activeResult.valid && isUsageReady ? (
              <div className="oil-shell oil-result-card oil-cockpit-card w-full" data-status={statusKey}>
                <div className="oil-card-head">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${activeSlide.id}-${activeResult.headline}`}
                      initial={{ opacity: 0, x: swapOffset }}
                      animate={{ opacity: 1, x: 0, transition: swapEnterTransition }}
                      exit={{ opacity: 0, x: -swapOffset * 0.65, transition: swapExitTransition }}
                      className="min-w-0"
                    >
                      <span className="oil-cockpit-eyebrow block max-w-full truncate">
                        {(activeModelMeta.isOther ? activeResult.modelName : activeModelMeta.label)} · {activeSlide.shortLabel}
                      </span>
                      <h3 className="oil-cockpit-title mt-0.5 max-w-full">
                        {activeResult.headline}
                      </h3>
                    </motion.div>
                  </AnimatePresence>
                  <span className="oil-status-tag shrink-0" data-status={statusKey}>
                    <span className="oil-status-bars" aria-hidden="true">
                      {[1, 2, 3].map((level) => (
                        <span
                          key={level}
                          className="oil-status-bar"
                          data-lit={level <= statusBars ? 'true' : undefined}
                        />
                      ))}
                    </span>
                    <span>{statusBadgeLabel}</span>
                  </span>
                </div>

                <div className="oil-body">
                  <div className="oil-cockpit-stage">
                    {/* The needle, arc, readout and caliper share one percentage per render. */}
                    <div className="oil-dial-wrap">
                      <svg
                        viewBox="0 0 220 205"
                        className="oil-dial-svg"
                        role="img"
                        aria-label={`${dialCaption} ${activeSlide.shortLabel} ${wearPct}% (${dialDriverTag})`}
                      >
                        <defs>
                          <linearGradient id="oil-cockpit-grad" x1="28" y1="165" x2="192" y2="55" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor={ringColors.tail} />
                            <stop offset="52%" stopColor={ringColors.mid} />
                            <stop offset="100%" stopColor={ringColors.top} />
                          </linearGradient>
                        </defs>
                        {/* Outer bezel groove */}
                        <path d={DIAL_TRACK_PATH} className="oil-dial-track" />
                        {activeArcPath && (
                          <path
                            d={activeArcPath}
                            className="oil-dial-arc"
                            stroke="url(#oil-cockpit-grad)"
                          />
                        )}
                        {DIAL_TICKS.map((tk, idx) => (
                          <line
                            key={idx}
                            x1={tk.x1}
                            y1={tk.y1}
                            x2={tk.x2}
                            y2={tk.y2}
                            className={[
                              'oil-dial-tick',
                              tk.major ? 'oil-dial-tick--major' : '',
                              tk.redline ? 'oil-dial-tick--red' : '',
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          />
                        ))}
                        <text x="32" y="172" textAnchor="middle" className="oil-dial-scale">0</text>
                        <text x="110" y="16" textAnchor="middle" className="oil-dial-scale">50</text>
                        <text x="188" y="172" textAnchor="middle" className="oil-dial-scale oil-dial-scale--red">100</text>

                        {/* Sweeping instrument needle */}
                        <g className="oil-needle-pivot" transform={`rotate(${needleDeg} ${DIAL_CX} ${DIAL_CY})`}>
                          <polygon
                            points="107.6,114 110,43 112.4,114"
                            fill={statusKey === 'merah' ? '#dc2626' : statusKey === 'kuning' ? '#b45309' : '#804012'}
                          />
                          <circle cx="110" cy="110" r="9.5" className="oil-needle-hub" />
                          <circle cx="110" cy="110" r="4" className="oil-needle-pin" />
                        </g>
                      </svg>
                      <div className="oil-dial-readout">
                        <span className="oil-dial-num" data-status={statusKey}>
                          {shownPct}%{shownPct >= 100 && activeResult.rawWearPercent > 100 ? '+' : ''}
                        </span>
                        <span className="oil-dial-caption">{dialCaption}</span>
                        <span className="oil-dial-driver" data-driver={isTimeDriven ? 'time' : 'distance'}>
                          {dialDriverTag}
                        </span>
                      </div>
                    </div>

                    {/* Right Telemetry: Sight Glass / Wear Caliper + Metrics + Info */}
                    <div className="oil-cockpit-meta">
                      <AnimatePresence mode="wait" initial={false}>
                        {visualMode === 'oil' || visualMode === 'coolant' ? (
                          <motion.div
                            key={`inspect-${visualMode}`}
                            initial={{ opacity: 0, y: reducedMotion ? 0 : 8, scale: reducedMotion ? 1 : 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1, transition: swapEnterTransition }}
                            exit={{ opacity: 0, y: reducedMotion ? 0 : -6, scale: reducedMotion ? 1 : 0.985, transition: swapExitTransition }}
                            className="oil-inspect-box"
                            data-mode={visualMode}
                          >
                            <div
                              className="oil-sight-glass"
                              data-tone={fluidState.conditionTone}
                              aria-hidden="true"
                            >
                              <div
                                className="oil-sight-fluid"
                                style={{
                                  height: `${fluidState.levelPct}%`,
                                  '--fluid-top': fluidState.colorTop,
                                  '--fluid-bottom': fluidState.colorBottom,
                                  '--fluid-meniscus': fluidState.meniscusColor,
                                }}
                              >
                                <span className="oil-sight-wave" />
                              </div>
                              <span className="oil-sight-mark oil-sight-mark--max">MAX</span>
                              <span className="oil-sight-mark oil-sight-mark--min">MIN</span>
                              <span className="oil-sight-glare" />
                            </div>
                            <div className="oil-inspect-copy">
                              <span className="oil-inspect-label">
                                {visualMode === 'coolant' ? 'RESERVOIR COOLANT' : 'KACA INTIP OLI'}
                              </span>
                              <strong className="oil-inspect-value">{fluidState.clarityLabel}</strong>
                              <span className="oil-odo-pill">
                                <span>ODO</span>
                                <span>{activeResult.odometerKm.toLocaleString('id-ID')}</span>
                                <span className="opacity-60">/ {activeResult.intervalKm.toLocaleString('id-ID')} km</span>
                              </span>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="inspect-caliper"
                            initial={{ opacity: 0, y: reducedMotion ? 0 : 8, scale: reducedMotion ? 1 : 0.985 }}
                            animate={{ opacity: 1, y: 0, scale: 1, transition: swapEnterTransition }}
                            exit={{ opacity: 0, y: reducedMotion ? 0 : -6, scale: reducedMotion ? 1 : 0.985, transition: swapExitTransition }}
                            className="oil-caliper-box"
                          >
                            <div className="oil-caliper-head">
                              <span className="oil-inspect-label">BEBAN PAKAI</span>
                              <span className="oil-caliper-pct">Terpakai {shownPct}%</span>
                            </div>
                            <div className="oil-caliper-track" aria-hidden="true">
                              <div
                                className="oil-caliper-fill"
                                style={{
                                  width: `${displayPct.toFixed(2)}%`,
                                  '--caliper-color': ringColors.mid,
                                }}
                              />
                              <span
                                className="oil-caliper-jaw"
                                style={{ left: `${displayPct.toFixed(2)}%` }}
                              />
                            </div>
                            <div className="oil-caliper-ticks" aria-hidden="true">
                              {CALIPER_TICKS.map((t) => (
                                <i key={t} data-major={t % 5 === 0 ? 'true' : undefined} />
                              ))}
                            </div>
                            <div className="oil-caliper-foot">
                              <span className="oil-odo-pill">
                                <span>ODO</span>
                                <span>{activeResult.odometerKm.toLocaleString('id-ID')}</span>
                                <span className="opacity-60">/ {activeResult.intervalKm.toLocaleString('id-ID')} km</span>
                              </span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <AnimatePresence mode="wait" initial={false}>
                        <motion.dl
                          key={activeSlide.id}
                          initial={{ opacity: 0, x: swapOffset * 0.75 }}
                          animate={{ opacity: 1, x: 0, transition: swapEnterTransition }}
                          exit={{ opacity: 0, x: -swapOffset * 0.5, transition: swapExitTransition }}
                          className="oil-summary-list"
                        >
                          <div className="oil-summary-row" data-limit={activeResult.limitingFactor === 'distance'}>
                            <dt>Jarak terpakai</dt>
                            <dd>
                              {activeResult.odometerKm.toLocaleString('id-ID')} /{' '}
                              {activeResult.intervalKm.toLocaleString('id-ID')} km ·{' '}
                              <strong>
                                {activeResult.distanceUsedPercent}%{activeResult.distancePercent > 100 ? '+' : ''}
                              </strong>
                            </dd>
                          </div>
                          {activeResult.wearBasis === 'both' ? (
                            <div className="oil-summary-row" data-limit={activeResult.limitingFactor === 'time'}>
                              <dt>Usia waktu</dt>
                              <dd>
                                {activeResult.daysElapsed} / {activeResult.intervalDays} hari ·{' '}
                                <strong>
                                  {activeResult.timeUsedPercent}%{activeResult.timePercent > 100 ? '+' : ''}
                                </strong>
                              </dd>
                            </div>
                          ) : (
                            <div className="oil-summary-row" data-limit={false}>
                              <dt>Sejak cek terakhir</dt>
                              {activeResult.calendarCheckDue ? (
                                <dd data-advisory="true">
                                  <strong>{activeResult.daysElapsed} hari</strong> · cek visual berkala
                                </dd>
                              ) : (
                                <dd>
                                  <strong>{activeResult.daysElapsed} hari</strong> · cek tiap {activeResult.intervalDays} hr
                                </dd>
                              )}
                            </div>
                          )}
                          {statusKey === 'merah' ? (
                            <div className="oil-summary-row">
                              <dt>Status</dt>
                              <dd data-urgent="true">{overdueText}</dd>
                            </div>
                          ) : (
                            <div className="oil-summary-row">
                              <dt>Hingga servis</dt>
                              <dd>
                                <strong>{remainingDaysDisplay}</strong> ·{' '}
                                ~{activeResult.kmUntilService.toLocaleString('id-ID')} km lagi
                              </dd>
                            </div>
                          )}
                        </motion.dl>
                      </AnimatePresence>
                      <p className="oil-meter-note">{meterNoteText}</p>

                      <div ref={detailPopoverRef} className="oil-detail-wrap">
                        <AnimatePresence initial={false}>
                          {showDetail && (
                            <FoldPanel
                              key="oil-detail-popover"
                              role="dialog"
                              aria-label={`Info dan tanda cek ${activeSlide.shortLabel}`}
                              data-reveal="bottom"
                              className="oil-detail-popover space-y-2.5 text-xs leading-relaxed"
                              style={{ transformOrigin: 'bottom center' }}
                            >
                              <div className="oil-popover-head flex items-center justify-between gap-2 pb-2">
                                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--pine)]">
                                  <Info className="h-3.5 w-3.5 shrink-0 text-[var(--copper)]" strokeWidth={1.6} aria-hidden="true" />
                                  Info & tanda cek {activeSlide.shortLabel}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Tutup info komponen"
                                  onClick={() => setShowDetail(false)}
                                  className="oil-popover-close -my-2 -mr-2 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-md transition"
                                >
                                  <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                                </button>
                              </div>
                              <p>
                                <strong className="font-medium text-[var(--pine)]">Acuan:</strong> {activeSlide.intervalLabel}
                              </p>
                              <p>{activeSlide.whyItMatters}</p>
                              <p>
                                <strong className="font-medium text-[var(--pine)]">Tanda cek:</strong> {activeSlide.warningSign}
                                {activeSlide.conditionalNote ? ` ${activeSlide.conditionalNote}` : ''}
                              </p>
                            </FoldPanel>
                          )}
                        </AnimatePresence>
                        <div className="oil-detail-box">
                          <button
                            type="button"
                            aria-haspopup="dialog"
                            aria-expanded={showDetail}
                            onClick={() => {
                              setCalMenuOpen(false)
                              setShowDetail((v) => !v)
                            }}
                            className="oil-detail-trigger flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left text-xs font-medium transition-colors"
                          >
                            <span className="inline-flex min-w-0 items-center gap-2">
                              <Info className="h-3.5 w-3.5 shrink-0 text-[var(--copper)]" strokeWidth={1.6} aria-hidden="true" />
                              <span className="truncate">Info & tanda cek {activeSlide.shortLabel}</span>
                            </span>
                            <ChevronDown
                              strokeWidth={1.6}
                              aria-hidden="true"
                              className={`h-4 w-4 shrink-0 text-[var(--olive)] transition-transform duration-200 ${
                                showDetail ? 'rotate-180 text-[var(--pine)]' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <p className="oil-meter-note oil-meter-note--disclaimer">
                        Perkiraan awal, bukan pengganti cek fisik mekanik.
                        {activeSlide.isOil
                          ? vehicleType === 'matic'
                            ? ' Motor matic: cek juga oli gardan secara berkala.'
                            : ' Motor manual: cek juga kekencangan rantai berkala.'
                          : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Dark Cockpit Footer Tray */}
                <div className="oil-tray">
                  <div className="min-w-0">
                    <span className="oil-tray-label">Jadwal berikut</span>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={`${activeSlide.id}-${statusKey}-${formattedRecDate}`}
                        initial={{ opacity: 0, y: reducedMotion ? 0 : 5 }}
                        animate={{ opacity: 1, y: 0, transition: swapEnterTransition }}
                        exit={{ opacity: 0, y: reducedMotion ? 0 : -4, transition: swapExitTransition }}
                        className="oil-tray-value truncate"
                        data-urgent={activeResult.status === 'merah' ? 'true' : undefined}
                      >
                        {statusKey === 'merah'
                          ? activeSlide.isOil
                            ? 'Segera ganti'
                            : 'Segera cek'
                          : formattedRecDate}
                      </motion.p>
                    </AnimatePresence>
                  </div>
                  <div ref={calDropdownRef} className="oil-cal-wrap">
                    <AnimatePresence initial={false}>
                      {calMenuOpen && (
                        <FoldPanel
                          key="oil-cal-menu"
                          role="menu"
                          aria-label="Pilih aplikasi kalender"
                          data-reveal="corner"
                          className="oil-cal-menu"
                          style={{ transformOrigin: 'bottom right' }}
                        >
                          <a
                            href={googleCalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            role="menuitem"
                            onClick={() => setCalMenuOpen(false)}
                            className="oil-cal-option"
                          >
                            <span className="min-w-0">
                              <span className="block font-medium text-[var(--pine)]">Google Calendar</span>
                              <span className="block text-[11px] text-[var(--olive)]">
                                Android & desktop · langsung simpan
                              </span>
                            </span>
                            <ExternalLink className="h-4 w-4 shrink-0 text-[var(--olive)]" strokeWidth={1.6} aria-hidden="true" />
                          </a>
                          <div className="oil-cal-divider mx-2 my-1 h-px" role="separator" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleDownloadICS}
                            className="oil-cal-option cursor-pointer"
                          >
                            <span className="min-w-0">
                              <span className="block font-medium text-[var(--pine)]">Apple / Outlook (.ics)</span>
                              <span className="block text-[11px] text-[var(--olive)]">
                                iPhone, Mac & Windows · alarm H-1
                              </span>
                            </span>
                            <Download className="h-4 w-4 shrink-0 text-[var(--olive)]" strokeWidth={1.6} aria-hidden="true" />
                          </button>
                        </FoldPanel>
                      )}
                    </AnimatePresence>
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={calMenuOpen}
                      onClick={() => {
                        setShowDetail(false)
                        setCalMenuOpen((v) => !v)
                      }}
                      className="oil-pill-cta cursor-pointer"
                    >
                      {icsSaved ? (
                        <>
                          <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                          Tersimpan
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                          Kalender
                          <ChevronDown
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                              calMenuOpen ? 'rotate-180' : ''
                            }`}
                            strokeWidth={1.8}
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="oil-shell oil-result-card oil-cockpit-card w-full">
                <div
                  role="alert"
                  className="oil-body flex items-center justify-center rounded-[12px] p-6 text-center text-sm text-[var(--olive)]"
                >
                  {!activeResult.valid
                    ? activeResult.error || `Pilih tanggal terakhir yang valid untuk melihat estimasi perawatan ${activeSlide.shortLabel}.`
                    : `Masukkan perkiraan pemakaian (minimal 1) untuk melihat estimasi perawatan ${activeSlide.shortLabel}.`}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>

      </div>
    </section>
  )
}
