import { flushSync } from 'react-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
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
import { buildGoogleCalendarUrl, downloadOilReminderICS } from '../../utils/icsGenerator.js'

// Subtract the linear skew from an S curve. Only the narrow margins
// need clipping, so the middle of each panel stays on a single layer.
function curveMask(side, direction) {
  const left = side === 'left'
  const base = left ? '0%' : '100%'
  const curve = Array.from({ length: 25 }, (_, i) => {
    const y = i / 24
    const x = direction * (.5 * Math.tanh(5 * (y - .5)) - (y - .5))
    return (50 + 250 * x).toFixed(2) + '% ' + y * 100 + '%'
  })
  return 'polygon(' + base + ' 0%,' + curve.join(',') + ',' + base + ' 100%)'
}

const RING_RADIUS = 78
const RING_GAP_DEG = 20
const RING_TICKS = Array.from({ length: 8 }, (_, i) => {
  const rad = ((i * 45 - 90) * Math.PI) / 180
  const major = i % 2 === 0
  const r1 = major ? 57 : 60
  const r2 = 66
  return {
    major,
    x1: Number((100 + Math.cos(rad) * r1).toFixed(2)),
    y1: Number((100 + Math.sin(rad) * r1).toFixed(2)),
    x2: Number((100 + Math.cos(rad) * r2).toFixed(2)),
    y2: Number((100 + Math.sin(rad) * r2).toFixed(2)),
  }
})

function describeRingArc(startDeg, endDeg, r = RING_RADIUS) {
  const toXY = (deg) => {
    const rad = ((deg - 90) * Math.PI) / 180
    return [100 + Math.cos(rad) * r, 100 + Math.sin(rad) * r]
  }
  const [x1, y1] = toXY(startDeg)
  const [x2, y2] = toXY(endDeg)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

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

function UsageSlider({ id, label, unit, value, raw, setRaw, setValue, max, limit = max }) {
  // Keep the slider precise for everyday trips, with direct entry for longer rides.
  const [rangeMax, setRangeMax] = useState(() => Math.max(max, value))
  const end = Math.max(rangeMax, value)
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
      <input id={id} type="range" min={1} max={end} step={1} value={value}
        aria-valuetext={value + ' ' + unit}
        style={{ '--fill': ((value - 1) / (end - 1)) * 100 + '%' }}
        onChange={e => {
          setValue(e.target.valueAsNumber)
          setRaw(e.target.value)
        }} />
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

function formatFactorPct(current, interval) {
  if (!Number.isFinite(current) || !Number.isFinite(interval) || interval <= 0 || current <= 0) {
    return 0
  }
  if (current >= interval) return Math.round((current / interval) * 100)
  return Math.min(99, Math.max(1, Math.round((current / interval) * 100)))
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
  const wearPercent = activeResult.valid ? activeResult.wearPercent : 0
  const isZeroWear = wearPercent === 0 && statusKey !== 'merah'
  const isFullRing = statusKey === 'merah' || wearPercent >= 96
  const activeArcDeg = Math.max(12, (wearPercent / 100) * 360)
  const remStartDeg = activeArcDeg + RING_GAP_DEG
  const remEndDeg = 360 - RING_GAP_DEG
  const showRemainderArc = !isZeroWear && !isFullRing && remEndDeg > remStartDeg + 4
  const ringCaption =
    statusKey === 'merah'
      ? activeSlide.isOil
        ? 'Perlu ganti'
        : 'Perlu cek'
      : isZeroWear
        ? activeSlide.isOil
          ? 'Baru diganti'
          : 'Baru dicek'
        : 'Terpakai'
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

  const cardsRef = useRef(null)
  const motionRef = useRef(null)
  useEffect(() => () => motionRef.current?.cancel(), [])

  function changeComponent(index, direction = Math.sign(index - activeIndex)) {
    setPickerOpen(false)
    const cards = cardsRef.current
    const id = slides[index].id
    motionRef.current?.cancel()
    if (id === activeSlide.id || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setActiveSlideId(id)
      return
    }

    // Keep the outgoing view alongside the live form for one continuous slide.
    const viewport = cards.parentElement
    const outgoing = cards.cloneNode(true)
    outgoing.inert = true
    outgoing.setAttribute('aria-hidden', 'true')
    outgoing.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
    viewport.appendChild(outgoing)
    flushSync(() => setActiveSlideId(id))
    viewport.classList.add('is-sliding')

    const width = viewport.clientWidth
    const travel = direction * (width + 24)
    const timing = { duration: 900, easing: 'cubic-bezier(.36, 0, .27, 1)', fill: 'both' }
    // Move both views on the same timeline. Skew carries the contents, while
    // the edges supply the inflection without filtering the text and images.
    const bend = direction * Math.min(62, width * .13)
    const strength = Array.from({ length: 17 }, (_, i) => Math.sin(Math.PI * i / 16))
    const animations = []
    const edges = []
    const heights = [...cards.children].map(panel => panel.offsetHeight)
    for (const [view, start] of [[outgoing, 0], [cards, -travel]]) {
      animations.push(view.animate({
        transform: [start, start + travel].map(x => 'translate3d(' + x + 'px,0,0)'),
      }, timing))
      Array.from(view.children).forEach((panel, i) => {
        const angle = Math.atan(bend / Math.max(1, heights[i]))
        animations.push(panel.animate({
          transform: strength.map(s => 'skewX(' + angle * s + 'rad)'),
        }, timing))
        // Paint each curved margin once. Only transforms change during playback.
        for (const side of ['left', 'right']) {
          const edge = document.createElement('span')
          edge.className = 'component-curve'
          edge.style[side] = '-1px'
          edge.style.transformOrigin = side
          edge.style.width = Math.abs(bend) * .38 + 1 + 'px'
          edge.style.clipPath = curveMask(side, direction)
          panel.appendChild(edge)
          edges.push(edge)
          animations.push(edge.animate({transform: strength.map(s => 'scaleX(' + s + ')')}, timing))
        }
      })
    }
    function cancel() {
      for (const animation of animations) animation.cancel()
      for (const edge of edges) edge.remove()
      outgoing.remove()
      viewport.classList.remove('is-sliding')
      motionRef.current = null
    }
    animations[0].onfinish = () => {
      if (motionRef.current?.cancel === cancel) cancel()
    }
    motionRef.current = { cancel, index }
  }

  const handleStepSlide = (delta) => {
    const current = motionRef.current?.index ?? activeIndex
    changeComponent((current + delta + slides.length) % slides.length, delta)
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
    : { type: 'spring', stiffness: 380, damping: 24, mass: 0.68 }
  const popoverTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }

  return (
    <section
      id="cek-oli"
      className="workshop-chapter"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="chapter-title">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Jadwal ganti oli
          </h2>
          <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
            Pilih motor dan isi jarak tempuh untuk melihat jadwal perawatan.
          </p>
        </div>

        <div className="component-dock">
          <button type="button" aria-haspopup="dialog" aria-expanded={pickerOpen} onClick={()=>setPickerOpen(true)}>
            <LayoutGrid size={18}/> Komponen berkala <span>{activeIndex+1}/{slides.length}</span><ChevronDown size={16}/>
          </button>
          <button type="button" onClick={()=>handleStepSlide(-1)} aria-label="Komponen sebelumnya"><ChevronLeft size={18}/></button>
          <button type="button" onClick={()=>handleStepSlide(1)} aria-label="Komponen berikutnya"><ChevronRight size={18}/></button>
          {totalQueuedCount>0 && <small>{totalQueuedCount} di brief WA</small>}
        </div>
        {pickerOpen && <ComponentPicker
          slides={slides} active={activeSlide.id}
          saved={s=>s.isOil ? includeOilInBrief : selectedMaintenanceIds.includes(s.id)}
          onDismiss={()=>setPickerOpen(false)}
          onPick={id=>changeComponent(slides.findIndex(s => s.id === id))}
        />}

        <div className="component-window relative mt-4">
        <div
          ref={cardsRef}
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
                    <Bike className="h-4 w-4 text-[#5c5b56]" strokeWidth={1.6} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.015em] text-[#151515]">
                    {activeSlide.name}
                  </h3>
                  <span className="mt-0.5 block truncate font-mono text-[11px] tabular-nums text-[#76746e]">
                    {activeIndex + 1}/{slides.length} · ~{activeSlide.intervalKm.toLocaleString('id-ID')} km
                  </span>
                </div>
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
                <label htmlFor="oil-model" className="block text-xs font-medium text-[#5c5b56]">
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
                    <Bike className="h-4 w-4 shrink-0 text-[#5c5b56]" strokeWidth={1.6} aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{activeModelMeta.label}</span>
                    <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-[#76746e] sm:inline">
                      {activeModelMeta.spec}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#5c5b56] transition-transform duration-200 ${
                        modelMenuOpen ? 'rotate-180 text-[#151515]' : ''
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
                        className="oil-select-menu"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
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
                                aria-selected={isSelected}
                                data-active={isHighlighted}
                                onMouseEnter={() => setHighlightedIdx(idx)}
                                onClick={() => handleSelectModel(m.id)}
                                className="oil-select-option cursor-pointer"
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {m.isOther && (
                                    <PenLine className="h-3.5 w-3.5 shrink-0 text-[#5c5b56]" strokeWidth={1.6} aria-hidden="true" />
                                  )}
                                  <span className="truncate">{m.label}</span>
                                </span>
                                <span className="flex shrink-0 items-center gap-2">
                                  <span className="font-mono text-[11px] tabular-nums text-[#76746e]">
                                    {m.spec}
                                  </span>
                                  <span className="flex h-4 w-4 items-center justify-center">
                                    {isSelected && (
                                      <Check className="h-3.5 w-3.5 text-[#151515]" strokeWidth={2} aria-hidden="true" />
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
                    <PenLine className="h-4 w-4 shrink-0 text-[#5c5b56]" strokeWidth={1.6} aria-hidden="true" />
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
                  <label htmlFor="oil-date" className="block text-xs font-medium text-[#5c5b56]">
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
                  <span className="block text-xs font-medium text-[#5c5b56]">Mode pemakaian</span>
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

              {/* Row 3: Usage Slider(s) with smooth mode morph */}
              <AnimatePresence mode="wait" initial={false}>
                {usageMode === 'daily' ? (
                  <motion.div
                    key="usage-daily"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={popoverTransition}
                  >
                    <UsageSlider id="daily-km" label="Jarak per hari" unit="km" max={100} limit={MAX_DAILY_KM}
                      value={dailyKm} raw={dailyKmInput} setRaw={setDailyKmInput} setValue={setDailyKm} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="usage-weekly"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={popoverTransition}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    <UsageSlider id="weekly-trips" label="Per minggu" unit="kali" max={30}
                      value={weeklyTrips} raw={weeklyTripsInput} setRaw={setWeeklyTripsInput} setValue={setWeeklyTrips} />
                    <UsageSlider id="km-per-trip" label="Jarak per perjalanan" unit="km" max={200} limit={MAX_KM_PER_TRIP}
                      value={kmPerTrip} raw={kmPerTripInput} setRaw={setKmPerTripInput} setValue={setKmPerTrip} />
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

          {/* Right Card — Minimal Light Grid Edition Radial Ring Status Card */}
          <div ref={resultCardRef} className="flex min-w-0 lg:col-span-6">
            {activeResult.valid && isUsageReady ? (
              <div className="oil-shell oil-result-card w-full" data-status={statusKey}>
                <div className="oil-card-head">
                  <div className="min-w-0">
                    <span className="block max-w-full truncate text-[12px] font-medium text-[#76746e]">
                      {(activeModelMeta.isOther ? activeResult.modelName : activeModelMeta.label)} · {activeSlide.shortLabel}
                    </span>
                    <h3 className="mt-0.5 max-w-full text-[20px] font-semibold leading-tight tracking-[-0.02em] text-[#151515] sm:truncate sm:text-[22px]">
                      {activeResult.headline}
                    </h3>
                  </div>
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
                  <div className="oil-ring-stage">
                    <div className="oil-ring-wrap">
                      <svg
                        viewBox="0 0 200 200"
                        className="oil-ring-svg"
                        role="img"
                        aria-label={`Pemakaian ${activeSlide.shortLabel} ${wearPercent}%`}
                      >
                        <defs>
                          <linearGradient id="oil-grad-hijau" x1="100" y1="22" x2="100" y2="178" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#166534" />
                            <stop offset="58%" stopColor="#22864d" />
                            <stop offset="100%" stopColor="#74c69d" />
                          </linearGradient>
                          <linearGradient id="oil-grad-kuning" x1="100" y1="22" x2="100" y2="178" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#b45309" />
                            <stop offset="58%" stopColor="#d97706" />
                            <stop offset="100%" stopColor="#f0c475" />
                          </linearGradient>
                          <linearGradient id="oil-grad-merah" x1="100" y1="22" x2="100" y2="178" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#b91c1c" />
                            <stop offset="58%" stopColor="#dc2626" />
                            <stop offset="100%" stopColor="#f09a9a" />
                          </linearGradient>
                        </defs>
                        {RING_TICKS.map((tk, idx) => (
                          <line
                            key={idx}
                            x1={tk.x1}
                            y1={tk.y1}
                            x2={tk.x2}
                            y2={tk.y2}
                            className={tk.major ? 'oil-ring-tick oil-ring-tick--major' : 'oil-ring-tick'}
                          />
                        ))}
                        {isZeroWear ? (
                          <>
                            <circle
                              cx="100"
                              cy="100"
                              r={RING_RADIUS}
                              className="oil-ring-remainder"
                            />
                            <circle
                              cx="100"
                              cy={100 - RING_RADIUS}
                              r="5.5"
                              fill="#166534"
                            />
                          </>
                        ) : isFullRing ? (
                          <circle
                            cx="100"
                            cy="100"
                            r={RING_RADIUS}
                            className="oil-ring-arc"
                            stroke={`url(#oil-grad-${statusKey})`}
                          />
                        ) : (
                          <>
                            <path
                              d={describeRingArc(0, activeArcDeg)}
                              className="oil-ring-arc"
                              stroke={`url(#oil-grad-${statusKey})`}
                            />
                            {showRemainderArc && (
                              <path
                                d={describeRingArc(remStartDeg, remEndDeg)}
                                className="oil-ring-remainder"
                              />
                            )}
                          </>
                        )}
                      </svg>
                      <div className="oil-ring-center">
                        <span className="oil-ring-num">
                          {wearPercent}
                          <span className="oil-ring-unit">%</span>
                        </span>
                        <span className="oil-ring-caption">{ringCaption}</span>
                      </div>
                    </div>

                    <div className="oil-ring-meta">
                      <dl className="oil-summary-list">
                        <div className="oil-summary-row">
                          <dt>Jarak</dt>
                          <dd>
                            <strong>~{activeResult.estimatedKm.toLocaleString('id-ID')}</strong> /{' '}
                            {activeResult.intervalKm.toLocaleString('id-ID')} km
                            <span
                              className="oil-summary-pct"
                              data-limiting={activeResult.limitingFactor === 'distance' ? 'true' : undefined}
                            >
                              {formatFactorPct(activeResult.estimatedKm, activeResult.intervalKm)}%
                            </span>
                          </dd>
                        </div>
                        <div className="oil-summary-row">
                          <dt>Waktu</dt>
                          <dd>
                            <strong>{activeResult.daysElapsed}</strong> / {activeResult.intervalDays} hari
                            <span
                              className="oil-summary-pct"
                              data-limiting={activeResult.limitingFactor === 'time' ? 'true' : undefined}
                            >
                              {formatFactorPct(activeResult.daysElapsed, activeResult.intervalDays)}%
                            </span>
                          </dd>
                        </div>
                        {statusKey === 'merah' ? (
                          <div className="oil-summary-row">
                            <dt>Status</dt>
                            <dd data-urgent="true">{overdueText}</dd>
                          </div>
                        ) : activeResult.daysElapsed === 0 ? (
                          <div className="oil-summary-row">
                            <dt>Siklus</dt>
                            <dd>
                              <strong>~{activeResult.cycleDays} hari</strong>{' '}
                              ({activeResult.limitingFactor === 'distance' ? 'jarak' : 'waktu'})
                            </dd>
                          </div>
                        ) : (
                          <div className="oil-summary-row">
                            <dt>Sisa</dt>
                            <dd>
                              <strong>~{activeResult.remainingDays} hari</strong> ·{' '}
                              {activeResult.remainingKm.toLocaleString('id-ID')} km
                            </dd>
                          </div>
                        )}
                      </dl>

                      <div ref={detailPopoverRef} className="oil-detail-wrap">
                        <AnimatePresence initial={false}>
                          {showDetail && (
                            <motion.div
                              key="oil-detail-popover"
                              role="dialog"
                              aria-label={`Info dan tanda cek ${activeSlide.shortLabel}`}
                              className="oil-detail-popover space-y-2.5 text-xs leading-relaxed text-[#5c5b56]"
                              initial={{ opacity: 0, y: 8, scale: 0.97 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 6, scale: 0.97 }}
                              transition={popoverTransition}
                              style={{ transformOrigin: 'bottom center' }}
                            >
                              <div className="flex items-center justify-between gap-2 border-b border-[#e6e5e0] pb-2">
                                <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#151515]">
                                  <Info className="h-3.5 w-3.5 shrink-0 text-[#6b6a65]" strokeWidth={1.6} aria-hidden="true" />
                                  Info & tanda cek {activeSlide.shortLabel}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Tutup info komponen"
                                  onClick={() => setShowDetail(false)}
                                  className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#6b6a65] transition hover:bg-[#f5f5f1] hover:text-[#151515]"
                                >
                                  <X className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                                </button>
                              </div>
                              <p>
                                <strong className="font-medium text-[#151515]">Acuan:</strong> {activeSlide.intervalLabel}
                              </p>
                              <p>{activeSlide.whyItMatters}</p>
                              <p>
                                <strong className="font-medium text-[#151515]">Tanda cek:</strong> {activeSlide.warningSign}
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
                            className="flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-left text-xs font-medium text-[#2b2a27] transition-colors hover:text-[#151515]"
                          >
                            <span className="inline-flex min-w-0 items-center gap-2">
                              <Info className="h-3.5 w-3.5 shrink-0 text-[#6b6a65]" strokeWidth={1.6} aria-hidden="true" />
                              <span className="truncate">Info & tanda cek {activeSlide.shortLabel}</span>
                            </span>
                            <ChevronDown
                              strokeWidth={1.6}
                              aria-hidden="true"
                              className={`h-4 w-4 shrink-0 text-[#6b6a65] transition-transform duration-200 ${
                                showDetail ? 'rotate-180 text-[#151515]' : ''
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

                {/* Footer Tray */}
                <div className="oil-tray">
                  <div className="min-w-0">
                    <span className="oil-tray-label">Jadwal berikut</span>
                    <p
                      className="oil-tray-value truncate"
                      data-urgent={activeResult.status === 'merah' ? 'true' : undefined}
                    >
                      {statusKey === 'merah'
                        ? activeSlide.isOil
                          ? 'Segera ganti'
                          : 'Segera cek'
                        : formattedRecDate}
                    </p>
                  </div>
                  <div ref={calDropdownRef} className="oil-cal-wrap">
                    <AnimatePresence initial={false}>
                      {calMenuOpen && (
                        <motion.div
                          key="oil-cal-menu"
                          role="menu"
                          aria-label="Pilih aplikasi kalender"
                          className="oil-cal-menu"
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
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
                              <span className="block font-medium text-[#151515]">Google Calendar</span>
                              <span className="block text-[11px] text-[#6b6a65]">
                                Android & desktop · langsung simpan
                              </span>
                            </span>
                            <ExternalLink className="h-4 w-4 shrink-0 text-[#6b6a65]" strokeWidth={1.6} aria-hidden="true" />
                          </a>
                          <div className="mx-2 my-1 h-px bg-[#e6e5e0]" role="separator" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleDownloadICS}
                            className="oil-cal-option cursor-pointer"
                          >
                            <span className="min-w-0">
                              <span className="block font-medium text-[#151515]">Apple / Outlook (.ics)</span>
                              <span className="block text-[11px] text-[#6b6a65]">
                                iPhone, Mac & Windows · alarm H-1
                              </span>
                            </span>
                            <Download className="h-4 w-4 shrink-0 text-[#6b6a65]" strokeWidth={1.6} aria-hidden="true" />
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
              <div className="oil-shell oil-result-card w-full">
                <div className="oil-body flex items-center justify-center rounded-[12px] p-6 text-center text-sm text-[#6b6a65]">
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
