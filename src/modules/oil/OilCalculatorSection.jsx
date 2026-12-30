import { useEffect, useMemo, useRef, useState } from 'react'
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
  const redline = i <= 3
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
    if (typeof parsed.modelId === 'string' && parsed.modelId.trim()) {
      draft.modelId = parsed.modelId.trim()
    }
    if (typeof parsed.customModelName === 'string') {
      draft.customModelName = parsed.customModelName.trim().slice(0, 60)
    }
    if (typeof parsed.lastChangeDate === 'string' && DATE_RE.test(parsed.lastChangeDate)) {
      draft.lastChangeDate = parsed.lastChangeDate
    }
    if (parsed.datesByComponent && typeof parsed.datesByComponent === 'object' && !Array.isArray(parsed.datesByComponent)) {
      const cleanMap = {}
      for (const [key, val] of Object.entries(parsed.datesByComponent)) {
        if (typeof val === 'string' && DATE_RE.test(val) && key !== '__proto__' && key !== 'constructor') {
          cleanMap[key] = val
        }
      }
      draft.datesByComponent = cleanMap
    }
    if (parsed.usageMode === 'daily' || parsed.usageMode === 'weekly') {
      draft.usageMode = parsed.usageMode
    }
    if (Number.isFinite(Number(parsed.dailyKm))) {
      draft.dailyKm = Math.min(MAX_DAILY_KM, Math.max(1, Number(parsed.dailyKm)))
    }
    if (Number.isFinite(Number(parsed.weeklyTrips))) {
      draft.weeklyTrips = Math.min(30, Math.max(1, Number(parsed.weeklyTrips)))
    }
    if (Number.isFinite(Number(parsed.kmPerTrip))) {
      draft.kmPerTrip = Math.min(MAX_KM_PER_TRIP, Math.max(1, Number(parsed.kmPerTrip)))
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
}) {
  const saved = useMemo(() => loadDraft(), [])
  const [activeSlideId, setActiveSlideId] = useState('oli-mesin')
  const [datesByComponent, setDatesByComponent] = useState(() => ({
    ...(saved?.datesByComponent || {}),
    'oli-mesin': saved?.datesByComponent?.['oli-mesin'] || saved?.lastChangeDate || defaultDateAgo(45),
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
  const resultCardRef = useRef(null)
  const modelDropdownRef = useRef(null)
  const calDropdownRef = useRef(null)
  const detailPopoverRef = useRef(null)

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
    onChangeVehicleType?.(first.type)
    onChangeModelId?.(first.id)
  }

  const handleSelectModel = (nextId) => {
    const found = groupModels.find((m) => m.id === nextId)
    if (!found) return
    if (found.type !== vehicleType) onChangeVehicleType?.(found.type)
    onChangeModelId?.(found.id)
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
  const activeDate = datesByComponent[activeSlide.id] || defaultDateAgo(activeSlide.defaultDaysAgo)

  // Reset active slide to engine oil if switching bike removes the current component (e.g. Air Radiator)
  useEffect(() => {
    if (!slides.some((s) => s.id === activeSlideId)) {
      setActiveSlideId('oli-mesin')
    }
  }, [slides, activeSlideId])

  // Restore saved vehicle selection once on mount
  useEffect(() => {
    if (!saved) return
    if (saved.vehicleType) onChangeVehicleType?.(saved.vehicleType)
    if (saved.modelId) onChangeModelId?.(saved.modelId)
    if (saved.customModelName) onChangeCustomModelName?.(saved.customModelName)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep engine oil result synced with App/BriefBar/AssistantShell regardless of active slide
  const oilDate = datesByComponent['oli-mesin'] || defaultDateAgo(45)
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

  const slideStatusMap = useMemo(() => {
    const map = {}
    for (const s of slides) {
      if (s.isOil) {
        map[s.id] = oilResult.valid ? oilResult.status : 'hijau'
        continue
      }
      const d = datesByComponent[s.id] || defaultDateAgo(s.defaultDaysAgo)
      const res = calculateComponentStatus({
        vehicleType,
        modelId,
        customModelName,
        componentName: s.name,
        intervalKm: s.intervalKm,
        intervalDays: s.intervalDays,
        note: s.whyItMatters,
        lastChangeDate: d,
        usageMode,
        dailyKm,
        weeklyTrips,
        kmPerTrip,
      })
      map[s.id] = res.valid ? res.status : 'hijau'
    }
    return map
  }, [
    slides,
    oilResult,
    datesByComponent,
    vehicleType,
    modelId,
    customModelName,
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
  // The interval ends at the first distance or calendar limit. Only the
  // fluid and warning colors use elapsed wear, all readings show remaining life.
  const remainingPct = activeResult.valid ? activeResult.remainingPercent : 0
  const [slideDir, setSlideDir] = useState(1)
  const sliderDraggingRef = useRef(false)
  const handleSliderDragState = (isDragging) => {
    sliderDraggingRef.current = isDragging
  }
  const [displayPct, setDisplayPct] = useState(remainingPct)
  const displaySpringRef = useRef({
    pos: remainingPct,
    vel: 0,
    target: remainingPct,
    rafId: 0,
    lastTime: 0,
  })

  useEffect(() => {
    const spring = displaySpringRef.current
    spring.target = remainingPct
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (reduced || sliderDraggingRef.current) {
      if (spring.rafId) {
        cancelAnimationFrame(spring.rafId)
        spring.rafId = 0
      }
      spring.pos = remainingPct
      spring.vel = 0
      setDisplayPct(remainingPct)
      return undefined
    }

    if (Math.abs(spring.pos - remainingPct) < 0.05 && Math.abs(spring.vel) < 0.1) {
      spring.pos = remainingPct
      spring.vel = 0
      setDisplayPct(remainingPct)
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
  }, [remainingPct])

  useEffect(() => {
    const spring = displaySpringRef.current
    return () => {
      if (spring.rafId) cancelAnimationFrame(spring.rafId)
    }
  }, [])

  const shownPct = Math.round(displayPct)
  const shownWear = (100 - displayPct) / 100
  const ringColors = getWearRingColors(shownWear)
  const needleDeg = computeGaugeNeedleAngle(displayPct / 100)
  const activeArcPath = displayPct > 0.25
    ? describeGaugeArc(DIAL_CX, DIAL_CY, DIAL_RADIUS, GAUGE_START_DEG, needleDeg)
    : ''
  const visualMode = getComponentVisualMode(activeSlide.id)
  const fluidState = getFluidSightState(shownWear, visualMode === 'coolant' ? 'coolant' : 'oil')
  const overdueText =
    activeResult.overdueKm > 0
      ? `Lewat ~${activeResult.overdueKm.toLocaleString('id-ID')} km`
      : activeResult.overdueDays > 0
        ? `Lewat ${activeResult.overdueDays} hari`
        : 'Batas tercapai'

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
      className="workshop-chapter"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="chapter-title">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Perawatan berkala
          </h2>
          <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
            Pilih motor dan isi jarak tempuh untuk melihat jadwal ganti oli &amp; perawatan.
          </p>
        </div>

        <div className="component-dock">
          <div className="component-dock-main">
            <button type="button" aria-haspopup="dialog" aria-expanded={pickerOpen} onClick={() => setPickerOpen(true)}>
              <LayoutGrid size={18} /> Komponen berkala <span>{activeIndex + 1}/{slides.length}</span><ChevronDown size={16} />
            </button>
            <button type="button" onClick={() => handleStepSlide(-1)} aria-label="Komponen sebelumnya"><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => handleStepSlide(1)} aria-label="Komponen berikutnya"><ChevronRight size={18} /></button>
            {totalQueuedCount > 0 && <small>{totalQueuedCount} di brief WA</small>}
          </div>
          {quickSlides.length > 0 && (
            <div className="component-quick-pills" role="group" aria-label="Pintasan komponen umum">
              {quickSlides.map((slide) => {
                const isActive = slide.id === activeSlide.id
                const dotStatus = slideStatusMap[slide.id] || 'hijau'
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
                    <i className="component-status-dot relative z-[1]" data-status={dotStatus} aria-hidden="true" />
                    <span className="relative z-[1]">{slide.shortLabel}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        {pickerOpen && (
          <ComponentPicker
            slides={slides}
            active={activeSlide.id}
            statusById={slideStatusMap}
            saved={(s) => (s.isOil ? includeOilInBrief : selectedMaintenanceIds.includes(s.id))}
            onDismiss={() => setPickerOpen(false)}
            onPick={(id) => changeComponent(slides.findIndex((s) => s.id === id))}
          />
        )}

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
                    <img src={activeModelMeta.thumb} alt={activeModelMeta.label} loading="lazy" />
                  ) : (
                    <Bike className="h-4 w-4 text-[#545748]" strokeWidth={1.6} aria-hidden="true" />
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
                    <h3 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[#0f2323]">
                      {activeSlide.name}
                    </h3>
                    <span className="mt-0.5 block truncate font-mono text-[11px] tabular-nums text-[#76746e]">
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
                <label htmlFor="oil-model" className="block text-xs font-medium text-[#545748]">
                  Model motor
                </label>

                <div
                  ref={modelDropdownRef}
                  className="oil-select-wrap"
                  onKeyDown={handleModelTriggerKeyDown}
                >
                  <button
                    id="oil-model"
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={modelMenuOpen}
                    aria-controls="oil-model-listbox"
                    onClick={() => {
                      const idx = Math.max(0, groupModels.findIndex((m) => m.id === activeSelectValue))
                      setHighlightedIdx(idx)
                      setModelMenuOpen((v) => !v)
                    }}
                    className="oil-select-trigger cursor-pointer"
                  >
                    <Bike className="h-4 w-4 shrink-0 text-[#545748]" strokeWidth={1.6} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{activeModelMeta.label}</span>
                    <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-[#76746e] sm:inline">
                      {activeModelMeta.spec}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#545748] transition-transform duration-200 ${
                        modelMenuOpen ? 'rotate-180 text-[#0f2323]' : ''
                      }`}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {modelMenuOpen && (
                      <motion.div
                        key="oil-model-menu"
                        id="oil-model-listbox"
                        role="listbox"
                        aria-label="Pilih merek dan model motor"
                        data-reveal="top"
                        className="oil-select-menu"
                        initial={false}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.98 }}
                        transition={popoverTransition}
                        style={{ transformOrigin: 'top center' }}
                      >
                        {groupModels.map((m, idx) => {
                          const isSelected = m.id === activeSelectValue
                          const isHighlighted = idx === highlightedIdx
                          return (
                            <div key={m.id}>
                              {m.isOther && <div className="oil-select-divider" role="separator" />}
                              <button
                                type="button"
                                role="option"
                                style={{ '--item-index': idx }}
                                aria-selected={isSelected}
                                data-active={isHighlighted}
                                onMouseEnter={() => setHighlightedIdx(idx)}
                                onClick={() => handleSelectModel(m.id)}
                                className="oil-select-option cursor-pointer"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {m.isOther && (
                                    <PenLine className="h-3.5 w-3.5 shrink-0 text-[#545748]" strokeWidth={1.6} aria-hidden="true" />
                                  )}
                                  <span className="truncate">{m.label}</span>
                                </span>
                                <span className="flex shrink-0 items-center gap-2">
                                  <span className="font-mono text-[11px] tabular-nums text-[#76746e]">
                                    {m.spec}
                                  </span>
                                  <span className="flex h-4 w-4 items-center justify-center">
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 text-[#0f2323]" strokeWidth={2} aria-hidden="true" />
                                    )}
                                  </span>
                                </span>
                              </button>
                            </div>
                          )
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {selectedModel?.isOther && (
                  <div className="oil-field">
                    <PenLine className="h-4 w-4 shrink-0 text-[#545748]" strokeWidth={1.6} aria-hidden="true" />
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
                  <label htmlFor="oil-date" className="block text-xs font-medium text-[#545748]">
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
                  <span className="block text-xs font-medium text-[#545748]">Mode pemakaian</span>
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
                onClick={() => {
                  handleToggleCurrentBrief()
                  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                    resultCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
                  }
                }}
                className="oil-pill-cta cursor-pointer"
              >
                {isCurrentIncluded ? (
                  <>
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    Di Brief WA
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                    Brief WA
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
                        aria-label={`Sisa pakai ${activeSlide.shortLabel} ${remainingPct}%`}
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
                        <text x="188" y="172" textAnchor="middle" className="oil-dial-scale">100</text>

                        {/* Sweeping instrument needle */}
                        <g className="oil-needle-pivot" transform={`rotate(${needleDeg} ${DIAL_CX} ${DIAL_CY})`}>
                          <polygon
                            points="107.6,114 110,43 112.4,114"
                            fill={statusKey === 'merah' ? '#ef4444' : '#db9f75'}
                          />
                          <circle cx="110" cy="110" r="9.5" className="oil-needle-hub" />
                          <circle cx="110" cy="110" r="4" className="oil-needle-pin" />
                        </g>
                      </svg>
                      <div className="oil-dial-readout">
                        <span className="oil-dial-num">{shownPct}%</span>
                        <span className="oil-dial-caption">Sisa pakai</span>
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
                              <span className="oil-inspect-label">INDIKATOR SIKLUS</span>
                              <span className="oil-caliper-pct">Sisa pakai {shownPct}%</span>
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
                            <dt>Sisa jarak</dt>
                            <dd>
                              {activeResult.remainingKm.toLocaleString('id-ID')} /{' '}
                              {activeResult.intervalKm.toLocaleString('id-ID')} km · <strong>{activeResult.distanceLeftPercent}%</strong>
                            </dd>
                          </div>
                          <div className="oil-summary-row" data-limit={activeResult.limitingFactor === 'time'}>
                            <dt>Sisa waktu</dt>
                            <dd>
                              {activeResult.remainingDaysByTime} / {activeResult.intervalDays} hari · <strong>{activeResult.timeLeftPercent}%</strong>
                            </dd>
                          </div>
                          {statusKey === 'merah' ? (
                            <div className="oil-summary-row">
                              <dt>Status</dt>
                              <dd data-urgent="true">{overdueText}</dd>
                            </div>
                          ) : (
                            <div className="oil-summary-row">
                              <dt>Hingga servis</dt>
                              <dd>
                                <strong>~{activeResult.remainingDays} hari</strong> ·{' '}
                                ~{activeResult.kmUntilService.toLocaleString('id-ID')} km
                              </dd>
                            </div>
                          )}
                        </motion.dl>
                      </AnimatePresence>
                      <p className="oil-meter-note">Jarum mengikuti persentase yang lebih kecil.</p>

                      <div ref={detailPopoverRef} className="oil-detail-wrap">
                        <AnimatePresence initial={false}>
                          {showDetail && (
                            <motion.div
                              key="oil-detail-popover"
                              role="dialog"
                              aria-label={`Info dan tanda cek ${activeSlide.shortLabel}`}
                              data-reveal="bottom"
                              className="oil-detail-popover space-y-2.5 text-xs leading-relaxed"
                              initial={false}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 6, scale: 0.97 }}
                              transition={popoverTransition}
                              style={{ transformOrigin: 'bottom center' }}
                            >
                              <div className="oil-popover-head flex items-center justify-between gap-2 pb-2">
                                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#f5efe3]">
                                  <Info className="h-3.5 w-3.5 shrink-0 text-[#db9f75]" strokeWidth={1.6} aria-hidden="true" />
                                  Info & tanda cek {activeSlide.shortLabel}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Tutup info komponen"
                                  onClick={() => setShowDetail(false)}
                                  className="oil-popover-close inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md transition"
                                >
                                  <X className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                                </button>
                              </div>
                              <p>
                                <strong className="font-medium text-[#ffffff]">Acuan:</strong> {activeSlide.intervalLabel}
                              </p>
                              <p>{activeSlide.whyItMatters}</p>
                              <p>
                                <strong className="font-medium text-[#ffffff]">Tanda cek:</strong> {activeSlide.warningSign}
                                {activeSlide.conditionalNote ? ` ${activeSlide.conditionalNote}` : ''}
                              </p>
                            </motion.div>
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
                              <Info className="h-3.5 w-3.5 shrink-0 text-[#db9f75]" strokeWidth={1.6} aria-hidden="true" />
                              <span className="truncate">Info & tanda cek {activeSlide.shortLabel}</span>
                            </span>
                            <ChevronDown
                              strokeWidth={1.6}
                              aria-hidden="true"
                              className={`h-4 w-4 shrink-0 text-[#9ca3af] transition-transform duration-200 ${
                                showDetail ? 'rotate-180 text-[#f5efe3]' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <p className="oil-meter-note">
                        {activeSlide.isOil && vehicleType === 'matic'
                          ? 'Motor matic: cek juga oli gardan secara berkala.'
                          : 'Perkiraan awal, bukan pengganti cek fisik mekanik.'}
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
                        <motion.div
                          key="oil-cal-menu"
                          role="menu"
                          aria-label="Pilih aplikasi kalender"
                          data-reveal="corner"
                          className="oil-cal-menu"
                          initial={false}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.96 }}
                          transition={popoverTransition}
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
                              <span className="block font-medium text-[#ffffff]">Google Calendar</span>
                              <span className="block text-[11px] text-[#9ca3af]">
                                Android & desktop · langsung simpan
                              </span>
                            </span>
                            <ExternalLink className="h-4 w-4 shrink-0 text-[#9ca3af]" strokeWidth={1.6} aria-hidden="true" />
                          </a>
                          <div className="oil-cal-divider mx-2 my-1 h-px" role="separator" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleDownloadICS}
                            className="oil-cal-option cursor-pointer"
                          >
                            <span className="min-w-0">
                              <span className="block font-medium text-[#ffffff]">Apple / Outlook (.ics)</span>
                              <span className="block text-[11px] text-[#9ca3af]">
                                iPhone, Mac & Windows · alarm H-1
                              </span>
                            </span>
                            <Download className="h-4 w-4 shrink-0 text-[#9ca3af]" strokeWidth={1.6} aria-hidden="true" />
                          </button>
                        </motion.div>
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
                <div className="oil-body flex items-center justify-center rounded-[12px] p-6 text-center text-sm text-[#a6aab2]">
                  {!activeResult.valid
                    ? `Pilih tanggal terakhir yang valid untuk melihat estimasi perawatan ${activeSlide.shortLabel}.`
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
