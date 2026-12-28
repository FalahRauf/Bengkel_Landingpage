import { flushSync } from 'react-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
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
  OctagonAlert,
  LayoutGrid,
  PenLine,
  ShieldCheck,
  X,
} from 'lucide-react'
import ComponentPicker from './ComponentPicker'
import ObsidianDatePicker from '../../components/ObsidianDatePicker.jsx'
import { oilSchedules } from '../../data/oilSchedule.js'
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

// Aligned 1:1 with the 12 motorcycle models in src/data/anatomyCollection.js
const ANATOMY_MODELS = {
  matic: [
    { id: 'beat', label: 'Honda BeAT', type: 'matic', spec: '110 cc · eSP', thumb: '/anatomy/collection/01-480.webp' },
    { id: 'scoopy', label: 'Honda Scoopy', type: 'matic', spec: '110 cc · eSP', thumb: '/anatomy/collection/02-480.webp' },
    { id: 'vario-125', label: 'Honda Vario 125', type: 'matic', spec: '125 cc · eSP', thumb: '/anatomy/collection/03-480.webp' },
    { id: 'vario-160', label: 'Honda Vario 160', type: 'matic', spec: '160 cc · eSP+', thumb: '/anatomy/collection/04-480.webp' },
    { id: 'nmax', label: 'Yamaha NMAX 155', type: 'matic', spec: '155 cc · VVA', thumb: '/anatomy/collection/05-480.webp' },
    { id: 'mio', label: 'Yamaha Mio M3', type: 'matic', spec: '125 cc · Blue Core', thumb: '/anatomy/collection/06-480.webp' },
    { id: 'matic-lainnya', label: 'Motor Matic Lainnya', type: 'matic', spec: 'Custom', isOther: true, thumb: null },
  ],
  manual: [
    { id: 'supra-x', label: 'Honda Supra X 125 FI', type: 'bebek', spec: '125 cc · 4 gigi', thumb: '/anatomy/collection/07-480.webp' },
    { id: 'mx-king', label: 'Yamaha MX King 150', type: 'sport', spec: '150 cc · 5 gigi', thumb: '/anatomy/collection/08-480.webp' },
    { id: 'cb150r', label: 'Honda CB150R StreetFire', type: 'sport', spec: '150 cc · DOHC', thumb: '/anatomy/collection/09-480.webp' },
    { id: 'vixion', label: 'Yamaha Vixion', type: 'sport', spec: '150 cc · 5 gigi', thumb: '/anatomy/collection/10-480.webp' },
    { id: 'satria-f150', label: 'Suzuki Satria F150', type: 'sport', spec: '150 cc · DOHC', thumb: '/anatomy/collection/11-480.webp' },
    { id: 'klx150', label: 'Kawasaki KLX 150', type: 'sport', spec: '144 cc · Trail', thumb: '/anatomy/collection/12-480.webp' },
    { id: 'sport-lainnya', label: 'Motor Manual Lainnya', type: 'sport', spec: 'Custom', isOther: true, thumb: null },
  ],
}

const DIAL_RADIUS = 80
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS
const DIAL_TICKS = Array.from({ length: 12 }, (_, i) => {
  const rad = ((i * 30 - 90) * Math.PI) / 180
  return {
    x: Number((100 + Math.cos(rad) * DIAL_RADIUS).toFixed(2)),
    y: Number((100 + Math.sin(rad) * DIAL_RADIUS).toFixed(2)),
  }
})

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
  hijau: { label: 'Aman', icon: ShieldCheck },
  kuning: { label: 'Segera', icon: AlertTriangle },
  merah: { label: 'Perlu Cek', icon: OctagonAlert },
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
  const activeGroup = vehicleType === 'matic' ? 'matic' : 'manual'
  const groupModels = ANATOMY_MODELS[activeGroup]
  const activeSelectValue = useMemo(() => {
    if (groupModels.some((m) => m.id === modelId)) return modelId
    if (modelId === 'vario') return 'vario-125'
    if (vehicleType === 'bebek') return 'supra-x'
    if (modelId?.endsWith('-lainnya')) return activeGroup === 'matic' ? 'matic-lainnya' : 'sport-lainnya'
    return groupModels[0].id
  }, [groupModels, modelId, vehicleType, activeGroup])
  const activeModelMeta = groupModels.find((m) => m.id === activeSelectValue) || groupModels[0]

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
    const first = ANATOMY_MODELS[group][0]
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
  const StatusIcon = statusMeta.icon
  const distance = activeResult.valid ? activeResult.distancePercent : 0
  const dialFill = Math.min(100, distance)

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
          {/* Left Card — Sculpted Motor & Usage Card */}
          <div className="oil-shell oil-form-card min-w-0 lg:col-span-6">
            <div className="oil-top-row">
              <div className="oil-ear">
                <div className="oil-moto-thumb">
                  {activeModelMeta.thumb ? (
                    <img src={activeModelMeta.thumb} alt={activeModelMeta.label} loading="lazy" />
                  ) : (
                    <Bike className="h-5 w-5 text-[#a8a6a1]" strokeWidth={1.6} aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-[15px] font-semibold leading-tight tracking-tight text-[#f2f1ed]">
                    {activeSlide.name}
                  </h3>
                  <span className="mt-0.5 block truncate font-mono text-[11px] tabular-nums text-[#aaa7a2]">
                    {activeIndex + 1}/{slides.length} · ~{activeSlide.intervalKm.toLocaleString('id-ID')} km
                  </span>
                </div>
              </div>
              <div className="oil-bay">
                <div className="oil-seg" role="group" aria-label="Jenis motor">
                  <button
                    type="button"
                    aria-pressed={activeGroup === 'matic'}
                    onClick={() => handleChangeGroup('matic')}
                    className="oil-seg-btn cursor-pointer"
                  >
                    Matic
                  </button>
                  <button
                    type="button"
                    aria-pressed={activeGroup === 'manual'}
                    onClick={() => handleChangeGroup('manual')}
                    className="oil-seg-btn cursor-pointer"
                  >
                    Manual
                  </button>
                </div>
              </div>
            </div>

            <div className="oil-body space-y-5">
            {/* Motor Dropdown */}
            <div className="space-y-2.5">
              <label htmlFor="oil-model" className="block text-xs font-medium text-[#aaa7a2]">
                Pilih model motor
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
                  <Bike className="h-4 w-4 shrink-0 text-[#aaa7a2]" strokeWidth={1.6} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{activeModelMeta.label}</span>
                  <span className="hidden shrink-0 font-mono text-[11px] tabular-nums text-[#a29f99] sm:inline">
                    {activeModelMeta.spec}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#aaa7a2] transition-transform duration-200 ${
                      modelMenuOpen ? 'rotate-180 text-[#f2f1ed]' : ''
                    }`}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </button>

                {modelMenuOpen && (
                  <div
                    id="oil-model-listbox"
                    role="listbox"
                    aria-label="Pilih merek dan model motor"
                    className="oil-select-menu"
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
                                <PenLine className="h-3.5 w-3.5 shrink-0 text-[#aaa7a2]" strokeWidth={1.6} aria-hidden="true" />
                              )}
                              <span className="truncate">{m.label}</span>
                            </span>
                            <span className="flex shrink-0 items-center gap-2">
                              <span className="font-mono text-[11px] tabular-nums text-[#a29f99]">
                                {m.spec}
                              </span>
                              <span className="flex h-4 w-4 items-center justify-center">
                                {isSelected && (
                                  <Check className="h-3.5 w-3.5 text-[#f2f1ed]" strokeWidth={2} aria-hidden="true" />
                                )}
                              </span>
                            </span>
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {selectedModel?.isOther && (
                <div className="oil-field">
                  <PenLine className="h-4 w-4 shrink-0 text-[#aaa7a2]" strokeWidth={1.6} aria-hidden="true" />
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

            {/* Detail pemakaian (mirrors Details row of icon pills) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[#f2f1ed]">Detail pemakaian</span>
                <div className="oil-seg" role="group" aria-label="Mode perkiraan pemakaian">
                  <button
                    type="button"
                    aria-pressed={usageMode === 'daily'}
                    onClick={() => setUsageMode('daily')}
                    className="oil-seg-btn cursor-pointer"
                  >
                    Harian
                  </button>
                  <button
                    type="button"
                    aria-pressed={usageMode === 'weekly'}
                    onClick={() => setUsageMode('weekly')}
                    className="oil-seg-btn cursor-pointer"
                  >
                    Mingguan
                  </button>
                </div>
              </div>

              <ObsidianDatePicker
                id="oil-date"
                variant="dark"
                value={activeDate}
                min="2000-01-01"
                max={defaultDateAgo(0)}
                ariaLabel={activeSlide.isOil ? 'Terakhir ganti oli' : 'Terakhir cek ' + activeSlide.shortLabel}
                onChange={handleChangeDate}
              />
              {usageMode === 'daily' ? (
                <UsageSlider id="daily-km" label="Jarak per hari" unit="km" max={100} limit={MAX_DAILY_KM}
                  value={dailyKm} raw={dailyKmInput} setRaw={setDailyKmInput} setValue={setDailyKm} />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <UsageSlider id="weekly-trips" label="Per minggu" unit="kali" max={30}
                    value={weeklyTrips} raw={weeklyTripsInput} setRaw={setWeeklyTripsInput} setValue={setWeeklyTrips} />
                  <UsageSlider id="km-per-trip" label="Jarak per perjalanan" unit="km" max={200} limit={MAX_KM_PER_TRIP}
                    value={kmPerTrip} raw={kmPerTripInput} setRaw={setKmPerTripInput} setValue={setKmPerTrip} />
                </div>
              )}
            </div>

            </div>

            {/* Elevated Footer Tray */}
            <div className="oil-tray">
              <div className="min-w-0">
                <span className="oil-tray-label">Pemakaian</span>
                <p className="oil-tray-value truncate">
                  {usageMode === 'daily'
                    ? `${Number(dailyKmInput) || 0} km/hari`
                    : `${Number(weeklyTripsInput) || 0}×${Number(kmPerTripInput) || 0} km/minggu`}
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
                    <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                    Di Brief WA
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                    Brief WA
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Card — Sculpted Status & Stepped Schedule Card */}
          <div ref={resultCardRef} className="flex min-w-0 lg:col-span-6">
            {activeResult.valid && isUsageReady ? (
              <div className="oil-shell oil-result-card w-full" data-status={statusKey}>
                <div className="oil-top-row">
                  <div className="oil-ear oil-ear-col">
                    <span className="block max-w-full truncate font-mono text-[11px] text-[#aaa7a2]">
                      {(activeModelMeta.isOther ? activeResult.modelName : activeModelMeta.label)} · {activeSlide.shortLabel}
                    </span>
                    <h3 className="mt-1 max-w-full font-display text-[22px] font-normal leading-[1.12] tracking-[-0.03em] text-[#f2f1ed] sm:truncate sm:text-[29px] sm:leading-[1.06]">
                      {activeResult.headline}
                    </h3>
                  </div>
                  <div className="oil-bay">
                    <span className="oil-status-pill" data-status={statusKey}>
                      <StatusIcon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      {statusMeta.label}
                    </span>
                  </div>
                </div>

                <div className="oil-body">
                  <div className="oil-dial-stage">
                    <div className="oil-dial-wrap">
                      <svg
                        viewBox="0 0 200 200"
                        className="oil-dial-svg"
                        role="img"
                        aria-label={`Persentase jarak ${activeSlide.shortLabel} ${distance}%`}
                      >
                        <circle cx="100" cy="100" r={DIAL_RADIUS} className="oil-dial-track" />
                        <circle cx="100" cy="100" r="93" className="oil-dial-rim" />
                        <circle cx="100" cy="100" r="67" className="oil-dial-rim" />
                        {DIAL_TICKS.map((pt, idx) => (
                          <circle key={idx} cx={pt.x} cy={pt.y} r="1.7" className="oil-dial-tick" />
                        ))}
                        <circle
                          cx="100"
                          cy="100"
                          r={DIAL_RADIUS}
                          className="oil-dial-arc"
                          data-status={statusKey}
                          strokeDasharray={DIAL_CIRCUMFERENCE}
                          strokeDashoffset={DIAL_CIRCUMFERENCE * (1 - dialFill / 100)}
                          strokeLinecap={dialFill >= 99 ? 'butt' : 'round'}
                          style={{ opacity: dialFill > 0 ? 1 : 0 }}
                          transform="rotate(-90 100 100)"
                        />
                        <circle cx="100" cy="100" r="65" className="oil-dial-hub" />
                      </svg>
                      <div className="oil-dial-center">
                        <span className="oil-distance-label">Jarak</span>
                        <span className="oil-dial-pct" style={{fontSize: distance >= 1000 ? 20 : undefined}}>
                          {distance >= 10000 ? "9999+" : distance.toLocaleString("id-ID")}
                          <span className="oil-dial-pct-sign">%</span>
                        </span>
                        <span className="oil-dial-km">
                          <strong>~{activeResult.estimatedKm.toLocaleString('id-ID')}</strong> /{' '}
                          {activeResult.intervalKm.toLocaleString('id-ID')} km
                        </span>
                      </div>
                    </div>

                    <div className="oil-dial-meta">
                      <dl className="oil-stat-list">
                        <div className="oil-stat-row">
                          <dt className="oil-stat-label">Waktu terpakai</dt>
                          <dd className="oil-stat-value">{activeResult.daysElapsed} hari · {activeResult.timePercent}%</dd>
                        </div>
                        <div className="oil-stat-row">
                          <dt className="oil-stat-label">Acuan waktu</dt>
                          <dd className="oil-stat-value">{activeResult.intervalDays} hari</dd>
                        </div>
                      </dl>

                      <div ref={detailPopoverRef} className="oil-detail-wrap">
                        {showDetail && (
                          <div
                            role="dialog"
                            aria-label={`Info dan tanda cek ${activeSlide.shortLabel}`}
                            className="oil-detail-popover space-y-2.5 text-xs leading-relaxed text-[#a8a6a1]"
                          >
                            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2">
                              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#f2f1ed]">
                                <Info className="h-3.5 w-3.5 shrink-0 text-[#aaa7a2]" strokeWidth={1.8} aria-hidden="true" />
                                Info & tanda cek {activeSlide.shortLabel}
                              </span>
                              <button
                                type="button"
                                aria-label="Tutup info komponen"
                                onClick={() => setShowDetail(false)}
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#aaa7a2] transition hover:bg-white/[0.08] hover:text-[#f2f1ed]"
                              >
                                <X className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                              </button>
                            </div>
                            <p>
                              <strong className="font-medium text-[#f2f1ed]">Acuan:</strong> {activeSlide.intervalLabel}
                            </p>
                            <p>{activeSlide.whyItMatters}</p>
                            <p>
                              <strong className="font-medium text-[#f2f1ed]">Tanda cek:</strong> {activeSlide.warningSign}
                              {activeSlide.conditionalNote ? ` ${activeSlide.conditionalNote}` : ''}
                            </p>
                          </div>
                        )}
                        <div className="oil-detail-box">
                          <button
                            type="button"
                            aria-haspopup="dialog"
                            aria-expanded={showDetail}
                            onClick={() => {
                              setCalMenuOpen(false)
                              setShowDetail((v) => !v)
                            }}
                            className="flex min-h-[40px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-[#d4d2cd] transition-colors hover:text-[#f2f1ed]"
                          >
                            <span className="inline-flex min-w-0 items-center gap-2">
                              <Info className="h-3.5 w-3.5 shrink-0 text-[#aaa7a2]" strokeWidth={1.7} aria-hidden="true" />
                              <span className="truncate">Info & tanda cek {activeSlide.shortLabel}</span>
                            </span>
                            <ChevronDown
                              strokeWidth={1.6}
                              aria-hidden="true"
                              className={`h-4 w-4 shrink-0 text-[#aaa7a2] transition-transform duration-200 ${
                                showDetail ? 'rotate-180 text-[#f2f1ed]' : ''
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      <div className="oil-dial-notes">
                        <p>Jadwal mengikuti batas jarak atau waktu yang tercapai lebih dulu.</p>
                        {activeSlide.isOil && vehicleType === 'matic' && (
                          <p className="oil-dial-matic-note">
                            Untuk motor matic, cek juga oli gardan secara berkala.
                          </p>
                        )}
                        <p>
                          Hanya perkiraan awal, belum menggantikan pengecekan fisik mekanik.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Elevated Footer Tray with Schedule Date & Pill Calendar CTA */}
                <div className="oil-tray">
                  <div className="min-w-0">
                    <span className="oil-tray-label">Jadwal berikut</span>
                    <p className="oil-tray-value truncate">
                      {activeResult.status === 'merah' ? 'Segera cek' : formattedRecDate}
                    </p>
                  </div>
                  <div ref={calDropdownRef} className="oil-cal-wrap">
                    {calMenuOpen && (
                      <div
                        role="menu"
                        aria-label="Pilih aplikasi kalender"
                        className="oil-cal-menu"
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
                            <span className="block font-medium text-[#f2f1ed]">Google Calendar</span>
                            <span className="block text-[11px] text-[#aaa7a2]">
                              Android & desktop · langsung simpan
                            </span>
                          </span>
                          <ExternalLink className="h-4 w-4 shrink-0 text-[#aaa7a2]" strokeWidth={1.6} aria-hidden="true" />
                        </a>
                        <div className="mx-2 my-1 h-px bg-white/[0.08]" role="separator" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleDownloadICS}
                          className="oil-cal-option cursor-pointer"
                        >
                          <span className="min-w-0">
                            <span className="block font-medium text-[#f2f1ed]">Apple / Outlook (.ics)</span>
                            <span className="block text-[11px] text-[#aaa7a2]">
                              iPhone, Mac & Windows · alarm H-1
                            </span>
                          </span>
                          <Download className="h-4 w-4 shrink-0 text-[#aaa7a2]" strokeWidth={1.6} aria-hidden="true" />
                        </button>
                      </div>
                    )}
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
                          <Check className="h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                          Tersimpan
                        </>
                      ) : (
                        <>
                          <CalendarPlus className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
                          Kalender
                          <ChevronDown
                            className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                              calMenuOpen ? 'rotate-180' : ''
                            }`}
                            strokeWidth={2}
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
                <div className="oil-body flex items-center justify-center rounded-[24px] p-6 text-center text-sm text-[#a8a6a1]">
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
