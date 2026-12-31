import ServiceBike from './ServiceBike.jsx'
import './serviceStudio.css'
import FoldPanel from '../../components/ui/FoldPanel'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { selectionSpring, panelEase } from '../../utils/motion'
import {
  Activity,
  BatteryCharging,
  Bike,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleDot,
  Clock,
  Cog,
  Disc3,
  Info,
  Layers,
  MessageCircle,
  Package,
  PenLine,
  Plus,
  Search,
  SlidersHorizontal,
  Thermometer,
  Wrench,
  X,
  Zap,
} from 'lucide-react'
import { FilterGrid, FilterGridChips, useFilterGrid } from '../../components/ui/FilterGrid.jsx'
import RollingNumber from '../../components/ui/RollingNumber.jsx'
import BrandMark, { BrandStamp } from '../../components/BrandMark.jsx'
import { workshop } from '../../data/workshop.js'
import {
  serviceCategories,
  services,
  isServiceAvailableForVehicle,
  sparePartCatalog,
  formatRupiahRange,
} from '../../data/services.js'
import { oilSchedules, resolveVehicleModelLabel } from '../../data/oilSchedule.js'
import {
  VEHICLE_MODELS,
  resolveVehicleModel,
  formatActiveVehicleLabel,
} from '../../data/vehicleCatalog.js'
import { lockPageScroll } from '../../utils/scrollLock.js'
import { getBayDurationMetrics, getSymptomPresets } from '../../utils/workshopExperience.js'

const CUSTOM_PLACEHOLDERS = {
  matic: 'Tulis merek & model, mis. Vespa Sprint',
  manual: 'Tulis merek & model, mis. Kawasaki W175',
}

const SERVICE_ICONS = {
  'paket-tune-up': Wrench,
  'paket-cvt-anti-gredek': Cog,
  'servis-injeksi-tb': Zap,
  'servis-rem-ganti-kampas': Disc3,
  'tambal-ban-isi-angin': CircleDot,
  'rebuild-shock-depan': Activity,
  'kaki-kaki-handling': Layers,
  'perbaikan-kelistrikan-spul': BatteryCharging,
  'atasi-overheat-waterpump': Thermometer,
  'konsultasi-cek-keluhan': Search,
  'top-overhaul': Wrench,
  'full-overhaul': Cog,
}

const SHEET_FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '~0 mnt'
  if (minutes < 60) return `~${minutes} mnt`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (remainder === 0) return `~${hours} jam`
  return `~${hours} jam ${remainder} mnt`
}

function formatServicePrice(min, max, isConsultation) {
  if (workshop.verificationStatus === 'MENUNGGU_KONFIRMASI') return 'Konfirmasi via WA'
  if (min === 0 && max === 0 && isConsultation) return 'Cek di bengkel'
  return formatRupiahRange(min, max)
}

function formatCompactNumber(value) {
  if (value >= 1_000_000) {
    const rounded = Math.round(value / 10_000) / 100
    const jt = rounded
      .toFixed(2)
      .replace(/\.?0+$/, '')
      .replace('.', ',')
    return `${jt} jt`
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)} rb`
  }
  return String(value)
}

function formatCompactRupiahRange(min, max, isConsultation) {
  if (min === 0 && max === 0) return isConsultation ? 'Cek di bengkel' : 'Termasuk jasa'
  if (min === max) return `Rp${formatCompactNumber(min)}`
  const minInJt = min >= 1_000_000
  const maxInJt = max >= 1_000_000
  if (!minInJt && !maxInJt && min >= 1_000 && max >= 1_000) {
    return `Rp${Math.round(min / 1_000)}–${Math.round(max / 1_000)} rb`
  }
  return `Rp${formatCompactNumber(min)} – ${formatCompactNumber(max)}`
}

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function supportsFineHover() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  )
}

export default function ServiceEstimator({
  vehicleType,
  onChangeVehicleType,
  modelId,
  onChangeModelId,
  customModelName,
  onChangeCustomModelName,
  selectedServices,
  onToggleService,
  onChangePartOption,
  onOpenBrief,
}) {
  const sectionRef = useRef(null)
  const vehiclePillRef = useRef(null)
  const vehiclePopoverRef = useRef(null)
  const customInputRef = useRef(null)
  const vehicleCloseTimerRef = useRef(null)
  const vehicleSettleTimerRef = useRef(null)
  const vehicleOpenRaf1Ref = useRef(0)
  const vehicleOpenRaf2Ref = useRef(0)
  const detailSheetRef = useRef(null)
  const notaSheetRef = useRef(null)
  const partsSheetRef = useRef(null)
  const lastSheetTriggerRef = useRef(null)
  const wasAnySheetOpenRef = useRef(false)
  const baseId = useId()
  const gridId = `${baseId}-services-grid`
  const vehicleDrawerId = `${baseId}-vehicle-drawer`
  const symptomsPanelId = `${baseId}-symptoms-panel`
  const reducedMotion = useReducedMotion()
  const segSpring = reducedMotion
    ? { duration: 0 }
    : selectionSpring
  const morphDropTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: panelEase }
  const labelEnterTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
  const labelExitTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.1, ease: [0.4, 0, 1, 1] }

  const [revealed, setRevealed] = useState(() => prefersReducedMotion())
  const [canHover, setCanHover] = useState(() => supportsFineHover())
  const [vehiclePhase, setVehiclePhase] = useState('closed')
  const [vehicleSettled, setVehicleSettled] = useState(false)
  const [vehicleSwitched, setVehicleSwitched] = useState(false)
  const [vehicleTriggerSize, setVehicleTriggerSize] = useState({ w: 260, h: 46 })
  const [activeCategory, setActiveCategory] = useState('harian')
  const [symptomsOpen, setSymptomsOpen] = useState(false)
  const [previewServiceIds, setPreviewServiceIds] = useState([])
  const [detailServiceId, setDetailServiceId] = useState(null)
  const [notaSheetOpen, setNotaSheetOpen] = useState(false)
  const [partsSheetOpen, setPartsSheetOpen] = useState(false)

  const vehicleOpen = vehiclePhase === 'open' || vehiclePhase === 'opening'
  const vehicleMounted = vehiclePhase !== 'closed'

  // Once-only scroll reveal
  useEffect(() => {
    if (revealed) return undefined
    const el = sectionRef.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setRevealed(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true)
          observer.disconnect()
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [revealed])

  useEffect(
    () => () => {
      clearTimeout(vehicleCloseTimerRef.current)
      clearTimeout(vehicleSettleTimerRef.current)
      cancelAnimationFrame(vehicleOpenRaf1Ref.current)
      cancelAnimationFrame(vehicleOpenRaf2Ref.current)
    },
    []
  )

  // Track fine-pointer hover capability so touch/mobile skips hover-preview state updates
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => {
      const fine = mq.matches
      setCanHover(fine)
      if (!fine) setPreviewServiceIds([])
    }
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  // Clear hover preview when switching vehicle or category so stale highlights never linger
  useEffect(() => {
    setPreviewServiceIds([])
  }, [vehicleType, modelId, activeCategory])

  const setHoverPreview = (nextIds) => {
    if (!canHover) return
    setPreviewServiceIds(nextIds)
  }

  const clearHoverPreview = (svcId) => {
    if (!canHover) return
    if (!svcId) {
      setPreviewServiceIds([])
      return
    }
    setPreviewServiceIds((prev) => (prev.length === 1 && prev[0] === svcId ? [] : prev))
  }

  const closeVehiclePopover = ({ restoreFocus = false } = {}) => {
    clearTimeout(vehicleCloseTimerRef.current)
    clearTimeout(vehicleSettleTimerRef.current)
    cancelAnimationFrame(vehicleOpenRaf1Ref.current)
    cancelAnimationFrame(vehicleOpenRaf2Ref.current)
    setVehicleSettled(false)
    if (reducedMotion || !canHover) {
      setVehiclePhase('closed')
      setVehicleSwitched(false)
    } else {
      setVehiclePhase('closing')
      vehicleCloseTimerRef.current = setTimeout(() => {
        setVehiclePhase('closed')
        setVehicleSwitched(false)
      }, 280)
    }
    if (restoreFocus) vehiclePillRef.current?.focus({ preventScroll: true })
  }

  const setVehicleDrawerOpen = (open) => {
    clearTimeout(vehicleCloseTimerRef.current)
    clearTimeout(vehicleSettleTimerRef.current)
    cancelAnimationFrame(vehicleOpenRaf1Ref.current)
    cancelAnimationFrame(vehicleOpenRaf2Ref.current)
    if (open) {
      const rect = vehiclePillRef.current?.getBoundingClientRect()
      if (rect && rect.width > 0 && rect.height > 0) {
        setVehicleTriggerSize({ w: Math.round(rect.width), h: Math.round(rect.height) })
      }
      setVehicleSwitched(false)
      if (reducedMotion || !canHover) {
        setVehicleSettled(true)
        setVehiclePhase('open')
      } else {
        setVehicleSettled(false)
        setVehiclePhase('opening')
        vehicleOpenRaf1Ref.current = requestAnimationFrame(() => {
          vehicleOpenRaf2Ref.current = requestAnimationFrame(() => {
            setVehiclePhase('open')
          })
        })
        vehicleSettleTimerRef.current = setTimeout(() => setVehicleSettled(true), 780)
      }
    } else {
      closeVehiclePopover()
    }
  }

  const { activeGroup, groupModels, activeSelectValue, activeModelMeta } = useMemo(
    () => resolveVehicleModel(vehicleType, modelId),
    [vehicleType, modelId]
  )
  const isOtherModel = Boolean(activeModelMeta?.isOther)
  const activeVehicleLabel = formatActiveVehicleLabel(
    activeModelMeta,
    customModelName,
    resolveVehicleModelLabel(vehicleType, modelId, customModelName)
  )
  const customPlaceholder = CUSTOM_PLACEHOLDERS[activeGroup] || 'Tulis merek & model motor...'

  useEffect(() => {
    if (!vehicleOpen) return undefined
    const onPointerDown = (e) => {
      const target = e.target
      if (
        vehiclePopoverRef.current?.contains(target) ||
        vehiclePillRef.current?.contains(target)
      ) {
        return
      }
      closeVehiclePopover()
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return
        e.preventDefault()
        closeVehiclePopover({ restoreFocus: true })
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [vehicleOpen])

  const handleChangeGroup = (group) => {
    if (group === activeGroup) return
    setVehicleSwitched(true)
    setDetailServiceId(null)
    const first = VEHICLE_MODELS[group][0]
    onChangeVehicleType?.(first.type, first.id)
  }

  const handleSelectModel = (nextId) => {
    const found = groupModels.find((m) => m.id === nextId)
    if (!found) return
    setDetailServiceId(null)
    if (found.type !== vehicleType) {
      onChangeVehicleType?.(found.type, found.id)
    } else {
      onChangeModelId?.(found.id)
    }
    if (found.isOther) {
      requestAnimationFrame(() => customInputRef.current?.focus({ preventScroll: true }))
    } else {
      closeVehiclePopover({ restoreFocus: true })
    }
  }

  const availableServices = useMemo(
    () => services.filter((svc) => isServiceAvailableForVehicle(svc, vehicleType, modelId)),
    [vehicleType, modelId]
  )

  const selectedModel = useMemo(
    () => (oilSchedules[vehicleType] || oilSchedules.matic).models.find((m) => m.id === modelId) || null,
    [vehicleType, modelId]
  )

  const filterDefinitions = useMemo(
    () =>
      serviceCategories.map((cat) => ({
        id: cat.id,
        label: cat.label,
        match: (svc) => cat.id === 'all' || svc.category === cat.id,
      })),
    []
  )

  const {
    active: activeFilter,
    select: selectFilter,
    counts: filterCounts,
    total: filterTotal,
  } = useFilterGrid({
    items: availableServices,
    filters: filterDefinitions,
    value: activeCategory,
    onValueChange: setActiveCategory,
  })

  const detailService = useMemo(
    () => (detailServiceId ? availableServices.find((s) => s.id === detailServiceId) || null : null),
    [detailServiceId, availableServices]
  )

  // Sticky-safe scroll lock, focus save/move/trap/restore & Escape handler (never sets overflow: hidden on body/html)
  const activeSheetKind = detailService
    ? 'detail'
    : notaSheetOpen
      ? 'nota'
      : partsSheetOpen
        ? 'parts'
        : null

  useEffect(() => {
    const anyOpen = Boolean(activeSheetKind)
    if (anyOpen && !wasAnySheetOpenRef.current) {
      lastSheetTriggerRef.current = document.activeElement
    } else if (!anyOpen && wasAnySheetOpenRef.current) {
      const trigger = lastSheetTriggerRef.current
      lastSheetTriggerRef.current = null
      if (trigger && typeof trigger.focus === 'function' && trigger.isConnected) {
        requestAnimationFrame(() => {
          if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
          trigger.focus({ preventScroll: true })
        })
      }
    }
    wasAnySheetOpenRef.current = anyOpen
    if (!anyOpen) return undefined

    const getActiveSheet = () => {
      if (activeSheetKind === 'detail') return detailSheetRef.current
      if (activeSheetKind === 'nota') return notaSheetRef.current
      if (activeSheetKind === 'parts') return partsSheetRef.current
      return null
    }

    const focusRaf = requestAnimationFrame(() => {
      const sheet = getActiveSheet()
      if (!sheet) return
      const target =
        sheet.querySelector('button[aria-label^="Tutup"]') ||
        sheet.querySelector(SHEET_FOCUSABLE_SELECTOR) ||
        sheet
      target.focus({ preventScroll: true })
    })

    const unlock = lockPageScroll('.est-detail-sheet, .est-sheet, .est-parts-sheet')
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return
        e.preventDefault()
        setNotaSheetOpen(false)
        setPartsSheetOpen(false)
        setDetailServiceId(null)
        return
      }
      if (e.key !== 'Tab') return
      const sheet = getActiveSheet()
      if (!sheet) return
      const focusables = [...sheet.querySelectorAll(SHEET_FOCUSABLE_SELECTOR)].filter(
        (el) => el.getClientRects().length > 0
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      if (!sheet.contains(active)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      cancelAnimationFrame(focusRaf)
      unlock()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [activeSheetKind])

  const openPartsSheet = () => {
    setNotaSheetOpen(false)
    setDetailServiceId(null)
    setPartsSheetOpen(true)
  }

  const selectedEntries = availableServices
    .filter((svc) => Boolean(selectedServices[svc.id]))
    .map((svc) => {
      const optId = selectedServices[svc.id]
      const opt = svc.partOptions.find((o) => o.id === optId) || svc.partOptions[0]
      return { svc, opt }
    })

  const totals = selectedEntries.reduce(
    (acc, { svc, opt }) => ({
      min: acc.min + (svc.serviceFeeMin || 0) + (opt?.priceMin || 0),
      max: acc.max + (svc.serviceFeeMax || 0) + (opt?.priceMax || 0),
      sameDayMinutes: acc.sameDayMinutes + (svc.isMultiDay ? 0 : svc.durationMinutes || 0),
      multiDayLabels:
        svc.isMultiDay && svc.durationLabel
          ? [...acc.multiDayLabels, svc.durationLabel]
          : acc.multiDayLabels,
    }),
    { min: 0, max: 0, sameDayMinutes: 0, multiDayLabels: [] }
  )

  const hasMultiDay = selectedEntries.some(({ svc }) => svc.isMultiDay)
  const allZeroTotal = selectedEntries.length > 0 && totals.min === 0 && totals.max === 0

  const totalDurationLabel =
    totals.multiDayLabels.length === 0
      ? formatDuration(totals.sameDayMinutes)
      : totals.sameDayMinutes === 0
        ? totals.multiDayLabels.join(' + ')
        : `${formatDuration(totals.sameDayMinutes)} + inap (${totals.multiDayLabels.join(', ')})`

  const totalCompact = allZeroTotal
    ? 'Cek di bengkel'
    : formatCompactRupiahRange(totals.min, totals.max, false)

  const bayMetrics = getBayDurationMetrics({
    sameDayMinutes: totals.sameDayMinutes,
    hasMultiDay,
    itemCount: selectedEntries.length,
  })

  const symptomPresets = useMemo(
    () => getSymptomPresets(vehicleType, modelId, availableServices),
    [vehicleType, modelId, availableServices]
  )

  const handleToggleSymptomPreset = (preset) => {
    const matched = preset.serviceIds
      .map((id) => availableServices.find((s) => s.id === id))
      .filter(Boolean)
    if (matched.length === 0) return

    const allSelected = matched.every((svc) => Boolean(selectedServices[svc.id]))
    if (allSelected) {
      matched.forEach((svc) => onToggleService(svc.id, selectedServices[svc.id]))
      return
    }

    matched.forEach((svc) => {
      if (!selectedServices[svc.id]) {
        onToggleService(svc.id, svc.partOptions[0]?.id)
      }
    })

    if (activeFilter !== 'all' && !matched.some((svc) => svc.category === activeFilter)) {
      selectFilter(matched[0].category || 'all')
    }
  }

  const handleCardPointerMove = (e) => {
    if (e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--spot-x', `${Math.round(e.clientX - rect.left)}px`)
    e.currentTarget.style.setProperty('--spot-y', `${Math.round(e.clientY - rect.top)}px`)
  }

  const clearAllSelected = () => {
    selectedEntries.forEach(({ svc, opt }) => onToggleService(svc.id, opt?.id))
  }

  const paddedCount = String(selectedEntries.length).padStart(2, '0')
  const stampSpring = reducedMotion
    ? { duration: 0 }
    : { type: 'spring', stiffness: 420, damping: 24, mass: 0.7 }

  const renderReceiptBody = ({ inSheet }) => (
    <>
      <header className="est-nota-head">
        <div className="est-nota-brand-wrap">
          <BrandMark variant="flush" mono className="est-nota-logo" />
          <div className="est-nota-brand">
            <span className="est-nota-brand-name">{workshop.shortName.toUpperCase()}</span>
            <span className="est-nota-brand-sub">
              NOTA ESTIMASI · {(workshop.area || 'PURWOKERTO').split(',')[0].toUpperCase()}
            </span>
          </div>
        </div>
        <span className="est-receipt-actions">
          <span className="est-receipt-count" aria-label={`${selectedEntries.length} layanan`}>
            {paddedCount}
          </span>
          {selectedEntries.length > 0 && (
            <button type="button" className="est-receipt-reset" onClick={clearAllSelected}>
              Reset
            </button>
          )}
          {inSheet && (
            <button
              type="button"
              className="est-sheet-close"
              aria-label="Tutup nota estimasi"
              onClick={() => setNotaSheetOpen(false)}
            >
              <X size={18} />
            </button>
          )}
        </span>
      </header>

      <div className="est-nota-bay">
        <div className="est-nota-motor-row">
          <span className="est-receipt-meta-label">Motor</span>
          <div className="est-receipt-meta-motor">
            <AnimatePresence mode="wait" initial={false}>
              <motion.strong
                key={activeVehicleLabel}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: labelEnterTransition }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -3, transition: labelExitTransition }}
              >
                {activeVehicleLabel}
              </motion.strong>
            </AnimatePresence>
            <button
              type="button"
              className="est-receipt-change-motor"
              onClick={() => {
                if (inSheet) setNotaSheetOpen(false)
                setVehicleDrawerOpen(true)
                sectionRef.current?.scrollIntoView({
                  behavior: prefersReducedMotion() ? 'auto' : 'smooth',
                  block: 'start',
                })
              }}
            >
              Ganti
            </button>
          </div>
        </div>

        <div className="est-bay-meter" data-tone={bayMetrics.tone}>
          <div className="est-bay-meter-head">
            <span className="est-bay-badge" data-tone={bayMetrics.tone}>
              {bayMetrics.badge}
            </span>
            <strong className={selectedEntries.length > 0 ? '' : 'est-receipt-meta-muted'}>
              {selectedEntries.length > 0 ? totalDurationLabel : 'Belum dihitung'}
            </strong>
          </div>
          <div className="est-bay-track" aria-hidden="true">
            <span
              className="est-bay-fill"
              style={{ width: `${bayMetrics.fillPct}%` }}
            />
          </div>
        </div>
      </div>

      {selectedEntries.length === 0 ? (
        <div className="est-receipt-empty">
          Belum ada layanan dipilih.{' '}
          {inSheet
            ? 'Centang kartu layanan atau pilih keluhan cepat untuk mencetak nota estimasi.'
            : 'Pilih keluhan cepat di atas atau centang layanan di kiri untuk mencetak nota.'}
        </div>
      ) : (
        <ul className="est-receipt-items">
          <AnimatePresence initial={false}>
            {selectedEntries.map(({ svc, opt }) => (
              <motion.li
                key={svc.id}
                layout={!reducedMotion}
                initial={reducedMotion ? false : { opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 14, transition: { duration: 0.16 } }}
                transition={morphDropTransition}
              >
                <div className="est-receipt-item-info">
                  <strong>{svc.shortName || svc.name}</strong>
                  {opt?.label && <small>{opt.label}</small>}
                </div>
                <div className="est-receipt-item-right">
                  <span className="est-receipt-item-price">
                    {formatCompactRupiahRange(
                      (svc.serviceFeeMin || 0) + (opt?.priceMin || 0),
                      (svc.serviceFeeMax || 0) + (opt?.priceMax || 0),
                      svc.isConsultation
                    )}
                  </span>
                  <button
                    type="button"
                    className="est-receipt-item-remove"
                    aria-label={`Hapus ${svc.shortName || svc.name}`}
                    onClick={() => onToggleService(svc.id, opt?.id)}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <div className="est-receipt-footer">
        <div className="est-receipt-total-wrap" data-stamped={selectedEntries.length > 0 ? 'true' : undefined}>
          <div className="est-receipt-total" aria-live="polite">
            <div className="est-receipt-total-head">
              <span>
                Estimasi total
                {selectedEntries.length > 0 ? ` · ${selectedEntries.length} item` : ''}
              </span>
            </div>
            <strong className={selectedEntries.length ? '' : 'est-receipt-total-empty'}>
              {selectedEntries.length ? (
                workshop.verificationStatus === 'MENUNGGU_KONFIRMASI' ? (
                  'Konfirmasi via WA'
                ) : allZeroTotal ? (
                  'Dicek di bengkel'
                ) : (
                  <RollingNumber value={formatRupiahRange(totals.min, totals.max)} />
                )
              ) : (
                'Belum ada layanan'
              )}
            </strong>
          </div>

          <AnimatePresence>
            {selectedEntries.length > 0 && (
              <motion.div
                key="est-bjm-stamp"
                className="est-nota-stamp"
                aria-hidden="true"
                initial={reducedMotion ? { opacity: 0.88, scale: 1, rotate: -10 } : { opacity: 0, scale: 1.48, rotate: -18 }}
                animate={{ opacity: 0.88, scale: 1, rotate: -10 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92, rotate: -7, transition: { duration: 0.14 } }}
                transition={stampSpring}
              >
                <motion.div
                  key={`est-bjm-stamp-${selectedEntries.length}`}
                  className="h-full w-full"
                  initial={reducedMotion ? false : { scale: 1.12, rotate: -4 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={stampSpring}
                >
                  <BrandStamp
                    name={workshop.shortName}
                    year={workshop.establishedYear || 2020}
                    className="est-nota-stamp-svg"
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {selectedEntries.length > 0 && (
          <button
            type="button"
            className="est-receipt-cta"
            onClick={() => {
              if (inSheet) setNotaSheetOpen(false)
              onOpenBrief?.()
            }}
          >
            <MessageCircle size={16} aria-hidden="true" />
            Tinjau pesan WhatsApp
          </button>
        )}

        <p className="est-receipt-note">
          Sekadar estimasi gambaran biaya agar Anda bisa berjaga-jaga — biaya akhir dapat berbeda
          menyesuaikan bagian yang diganti, perbaikan, dan kondisi motor setelah dicek mekanik.{' '}
          {workshop.paymentNote ||
            `Bayar di bengkel (${(workshop.paymentMethods || ['Tunai', 'Transfer Bank']).join(' / ')}) setelah selesai.`}
        </p>

        <button type="button" className="est-parts-link" onClick={openPartsSheet}>
          <Package size={15} aria-hidden="true" />
          <span>Cek stok spare part ({sparePartCatalog.length} kategori)</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </>
  )

  return (
    <section
      id="estimasi"
      ref={sectionRef}
      className="workshop-chapter"
      data-revealed={revealed || undefined}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="chapter-title est-reveal" style={{ '--row-i': 0 }}>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Estimasi Servis
          </h2>
        </div>

        <div className="service-studio">
          <div className="service-choices">
          <div className="service-vehicle" data-open={vehicleMounted || undefined}>
          <button
            ref={vehiclePillRef}
            type="button"
            className="est-vehicle-pill"
            aria-expanded={vehicleOpen}
            aria-controls={vehicleDrawerId}
            aria-haspopup="dialog"
            onClick={() => setVehicleDrawerOpen(!vehicleOpen)}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span className="est-vehicle-pill-label">Motor:</span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.strong
                key={activeVehicleLabel}
                initial={reducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: labelEnterTransition }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -3, transition: labelExitTransition }}
              >
                {activeVehicleLabel}
              </motion.strong>
            </AnimatePresence>
            <span className="est-vehicle-pill-action">
              {vehicleOpen ? 'Tutup' : 'Ganti'}
              <ChevronDown size={14} aria-hidden="true" />
            </span>
          </button>

          {vehicleMounted && (
            <div
              className="est-vehicle-popover-wrap"
              data-state={vehiclePhase}
              data-settled={vehicleSettled || undefined}
            >
              <div
                ref={vehiclePopoverRef}
                id={vehicleDrawerId}
                role="dialog"
                aria-label="Pilih jenis dan model motor"
                className="est-vehicle-popover"
                data-state={vehiclePhase}
                data-settled={vehicleSettled || undefined}
                data-switched={vehicleSwitched || undefined}
                style={{
                  '--est-pill-w': `${vehicleTriggerSize.w}px`,
                  '--est-pill-h': `${vehicleTriggerSize.h}px`,
                  '--est-origin-x': 0,
                }}
              >
              <div className="est-vehicle-pop-head">
                <div className="est-seg est-seg--compact" role="group" aria-label="Jenis motor">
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
                        className="est-seg-btn"
                      >
                        {on && (
                          <motion.span
                            layoutId={reducedMotion ? undefined : `${baseId}-veh-seg`}
                            transition={segSpring}
                            className="est-seg-thumb"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-[1]">{label}</span>
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  className="est-vehicle-pop-close"
                  aria-label="Tutup pilihan motor"
                  onClick={() => closeVehiclePopover({ restoreFocus: true })}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div
                id="est-model-listbox"
                role="listbox"
                aria-label="Pilih merek dan model motor"
                className="est-model-grid"
                key={activeGroup}
              >
                {groupModels.map((m, idx) => {
                  const isSelected = m.id === activeSelectValue
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      style={{ '--item-index': idx }}
                      onClick={() => handleSelectModel(m.id)}
                      className={`est-model-opt${m.isOther ? ' est-model-opt--other' : ''}`}
                    >
                      <span className="est-model-opt-main">
                        {m.isOther ? (
                          <PenLine className="h-3.5 w-3.5 shrink-0 text-[var(--olive)]" strokeWidth={1.7} aria-hidden="true" />
                        ) : (
                          <Bike className="h-3.5 w-3.5 shrink-0 text-[var(--olive)]" strokeWidth={1.7} aria-hidden="true" />
                        )}
                        <span className="truncate">{m.label}</span>
                      </span>
                      <span className="est-model-opt-meta">
                        <span className="tabular-nums">{m.spec}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />}
                      </span>
                    </button>
                  )
                })}
              </div>

              {isOtherModel && (
                <div className="est-vehicle-custom-row">
                  <label htmlFor="estimator-custom-model" className="est-field-label">
                    Tulis merek / model lainnya
                  </label>
                  <div className="est-vehicle-custom-input">
                    <div className="est-field flex-1">
                      <PenLine
                        className="h-4 w-4 shrink-0 text-[var(--olive)]"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      <input
                        ref={customInputRef}
                        id="estimator-custom-model"
                        type="text"
                        maxLength={60}
                        value={customModelName}
                        onChange={(e) => onChangeCustomModelName?.(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            closeVehiclePopover({ restoreFocus: true })
                          }
                        }}
                        placeholder={customPlaceholder}
                      />
                    </div>
                    <button
                      type="button"
                      className="est-vehicle-custom-done"
                      onClick={() => closeVehiclePopover({ restoreFocus: true })}
                    >
                      Selesai
                    </button>
                  </div>
                </div>
              )}
              </div>
            </div>
          )}
        </div>

        <div className="service-category">
          <div className="service-category-head">
            <span className="service-category-label">Kategori servis</span>
            <span className="service-category-count tabular-nums">
              {filterCounts[activeFilter] ?? availableServices.length} layanan
            </span>
          </div>
          <FilterGridChips
            filters={filterDefinitions}
            active={activeFilter}
            counts={filterCounts}
            total={filterTotal}
            label="Kategori servis"
            gridId={gridId}
            onSelect={selectFilter}
            className="service-category-chips"
          />
        </div>

        {symptomPresets.length > 0 && (
          <div className="service-symptoms" data-open={symptomsOpen || undefined}>
            <button
              type="button"
              className="service-symptoms-trigger"
              aria-expanded={symptomsOpen}
              aria-controls={symptomsPanelId}
              onClick={() => setSymptomsOpen((prev) => !prev)}
            >
              <span>Pilih berdasarkan keluhan</span>
              <ChevronDown size={15} aria-hidden="true" className="service-symptoms-chevron" />
            </button>
            <div
              id={symptomsPanelId}
              className="service-symptoms-panel"
              data-open={symptomsOpen || undefined}
              inert={!symptomsOpen}
            >
              <div className="service-symptoms-panel-inner">
                <div className="est-symptom-list" role="group" aria-label="Pilih keluhan cepat motor">
                  {symptomPresets.map((preset, idx) => {
                    const isActive =
                      preset.serviceIds.length > 0 &&
                      preset.serviceIds.every((id) => Boolean(selectedServices[id]))
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={isActive}
                        className="est-symptom-chip"
                        style={{ '--chip-i': idx }}
                        onMouseEnter={canHover ? () => setHoverPreview(preset.serviceIds) : undefined}
                        onMouseLeave={canHover ? () => clearHoverPreview() : undefined}
                        onFocus={canHover ? () => setHoverPreview(preset.serviceIds) : undefined}
                        onBlur={canHover ? () => clearHoverPreview() : undefined}
                        onClick={() => handleToggleSymptomPreset(preset)}
                      >
                        {isActive && <Check size={13} strokeWidth={2.6} aria-hidden="true" />}
                        <span>{preset.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
            <FilterGrid
              label="Kategori servis"
              items={availableServices}
              filters={filterDefinitions}
              value={activeFilter}
              onValueChange={selectFilter}
              getKey={(svc) => svc.id}
              columns={1}
              gap={0}
              hideChips
              gridId={gridId}
              autoHeight
              emptyLabel="Tidak ada layanan pada kategori ini untuk motor yang dipilih."
              getItemClassName={(svc) =>
                selectedServices[svc.id] ? 'est-row est-fg-card--selected' : 'est-row'
              }
              renderItem={(svc) => {
                const selectedOptId = selectedServices[svc.id]
                const isSelected = Boolean(selectedOptId)
                const activeOpt =
                  svc.partOptions.find((o) => o.id === selectedOptId) || svc.partOptions[0]
                const combinedMin = (svc.serviceFeeMin || 0) + (activeOpt?.priceMin || 0)
                const combinedMax = (svc.serviceFeeMax || 0) + (activeOpt?.priceMax || 0)
                const hasCustomOpt =
                  isSelected && activeOpt && svc.partOptions[0] && activeOpt.id !== svc.partOptions[0].id
                const ServiceIcon = SERVICE_ICONS[svc.id] || Wrench

                return (
                  <div
                    className="est-row-inner"
                    data-preview={canHover && previewServiceIds.includes(svc.id) ? 'true' : undefined}
                    onPointerMove={canHover ? handleCardPointerMove : undefined}
                    onMouseEnter={canHover ? () => setHoverPreview([svc.id]) : undefined}
                    onMouseLeave={canHover ? () => clearHoverPreview(svc.id) : undefined}
                    onFocus={canHover ? () => setHoverPreview([svc.id]) : undefined}
                    onBlur={
                      canHover
                        ? (e) => {
                            if (!e.currentTarget.contains(e.relatedTarget)) {
                              clearHoverPreview(svc.id)
                            }
                          }
                        : undefined
                    }
                  >
                    <div className="est-row-top">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        className="est-row-toggle"
                        aria-label={
                          isSelected
                            ? `Hapus ${svc.shortName || svc.name} dari nota`
                            : `Pilih ${svc.shortName || svc.name} ke nota`
                        }
                        onClick={() => onToggleService(svc.id, svc.partOptions[0]?.id)}
                      >
                        <span
                          className="est-row-icon"
                          data-checked={isSelected || undefined}
                          aria-hidden="true"
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {isSelected ? (
                              <motion.span
                                key="checked"
                                className="inline-flex"
                                initial={reducedMotion ? false : { opacity: 0, scale: 0.65, rotate: -14 }}
                                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.65, rotate: 12 }}
                                transition={segSpring}
                              >
                                <Check size={16} strokeWidth={2.7} />
                              </motion.span>
                            ) : (
                              <motion.span
                                key="icon"
                                className="inline-flex"
                                initial={reducedMotion ? false : { opacity: 0, scale: 0.75 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
                                transition={segSpring}
                              >
                                <ServiceIcon size={16} strokeWidth={1.85} />
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </span>

                        <span className="est-row-main">
                          <span className="est-row-title-line">
                            <span className="est-row-title">{svc.shortName || svc.name}</span>
                            {svc.isMultiDay && (
                              <span className="est-wait-leave">Ditinggal</span>
                            )}
                          </span>
                          {svc.symptomHint && (
                            <span className="est-row-hint">{svc.symptomHint}</span>
                          )}
                          <span className="est-row-meta">
                            <span>{svc.durationLabel || formatDuration(svc.durationMinutes)}</span>
                            {!svc.isMultiDay && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="est-wait-inline">Bisa ditunggu</span>
                              </>
                            )}
                            {hasCustomOpt && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="est-row-opt-tag">Paket dipilih</span>
                              </>
                            )}
                          </span>
                        </span>

                        <span className="est-row-price">
                          {formatCompactRupiahRange(combinedMin, combinedMax, svc.isConsultation)}
                        </span>
                      </button>

                      <button
                        type="button"
                        className="est-row-info-btn"
                        aria-label={`Info dan detail ${svc.shortName || svc.name}`}
                        title="Info detail layanan"
                        onClick={() => setDetailServiceId(svc.id)}
                      >
                        <Info size={16} strokeWidth={1.85} aria-hidden="true" />
                        <span className="sr-only">Info</span>
                      </button>
                    </div>

                    {svc.partOptions.length > 1 && (
                      <div
                        className="est-row-opts-wrap"
                        data-open={isSelected || undefined}
                        inert={!isSelected}
                      >
                        <div className="est-row-opts-inner">
                          <div
                            className="est-row-opts"
                            role="group"
                            aria-label={`Pilih paket ${svc.shortName || svc.name}`}
                          >
                            <span className="est-row-opts-label">Pilih paket:</span>
                            <div className="est-inline-opt-list">
                              {svc.partOptions.map((opt) => {
                                const isPicked = activeOpt?.id === opt.id
                                const optTotalMin = (svc.serviceFeeMin || 0) + (opt.priceMin || 0)
                                const optTotalMax = (svc.serviceFeeMax || 0) + (opt.priceMax || 0)
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    className="est-inline-opt"
                                    aria-pressed={isPicked}
                                    onClick={() => onChangePartOption(svc.id, opt.id)}
                                  >
                                    <span className="est-inline-opt-label">{opt.label}</span>
                                    <span className="est-inline-opt-price">
                                      {formatCompactRupiahRange(
                                        optTotalMin,
                                        optTotalMax,
                                        svc.isConsultation
                                      )}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              }}
            />
          </div>

          <aside id="ringkasan-servis" className="service-summary" aria-label="Ringkasan estimasi servis">
            <div className="service-price-head" aria-live="polite" aria-atomic="true">
              <h3>
                {selectedEntries.length ? (
                  workshop.verificationStatus === 'MENUNGGU_KONFIRMASI' ? (
                    'Konfirmasi via WA'
                  ) : allZeroTotal ? (
                    'Cek di bengkel'
                  ) : (
                    <RollingNumber value={formatRupiahRange(totals.min, totals.max)} />
                  )
                ) : (
                  'Rp0'
                )}
              </h3>
              <p>
                {selectedEntries.length
                  ? 'Gambaran estimasi biaya servis'
                  : 'Pilih layanan untuk melihat gambaran estimasi biaya'}
              </p>
            </div>
            <ServiceBike
              model={activeModelMeta}
              group={activeGroup}
              entries={selectedEntries}
              previewServiceIds={previewServiceIds}
            />
            <div className="service-metrics">
              <motion.span
                key={`count-${selectedEntries.length}`}
                initial={reducedMotion ? false : { scale: 0.92 }}
                animate={{ scale: 1 }}
                transition={segSpring}
                className="service-metrics-pill"
                data-active={selectedEntries.length > 0 || undefined}
              >
                {selectedEntries.length} layanan
              </motion.span>
              <span className="service-metrics-duration">
                <Clock size={15} aria-hidden="true" />{' '}
                {selectedEntries.length ? totalDurationLabel : 'Durasi servis'}
              </span>
            </div>
            {selectedEntries.length > 0 && (
              <button className="service-review" type="button" onClick={() => setNotaSheetOpen(true)}>
                Rincian biaya <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={openPartsSheet} className="service-review">
              Cek stok suku cadang <ChevronRight size={16} aria-hidden="true" />
            </button>
            <p className="service-note">
              Sekadar gambaran estimasi biaya agar Anda bisa berjaga-jaga — biaya akhir menyesuaikan
              bagian yang diganti, perbaikan, dan kondisi fisik motor setelah dicek mekanik.
            </p>
            <button type="button" className="service-action" disabled={!selectedEntries.length} onClick={() => onOpenBrief?.()}>
              <MessageCircle size={16} aria-hidden="true" />
              Tinjau pesan WhatsApp
            </button>
          </aside>
          <AnimatePresence>
            {selectedEntries.length > 0 && (
              <motion.button
                key="service-mobile-total"
                type="button"
                className="service-mobile-total"
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                transition={morphDropTransition}
                onClick={() => setNotaSheetOpen(true)}
              >
                <span>{totalCompact}</span> Tinjau ({selectedEntries.length}) <ChevronUp size={15} aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {detailService && (
              <motion.div
                key="est-detail-backdrop"
                className="est-backdrop est-backdrop--center"
                role="dialog"
                aria-modal="true"
                aria-label={`Detail ${detailService.shortName || detailService.name}`}
                onClick={() => setDetailServiceId(null)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={morphDropTransition}
              >
                <FoldPanel
                  ref={detailSheetRef}
                  tabIndex={-1}
                  data-reveal="center"
                  className="est-detail-sheet"
                  onClick={(e) => e.stopPropagation()}
                >
              <div className="est-sheet-handle est-sheet-handle--dark lg:hidden" aria-hidden="true" />
              <header className="est-detail-head">
                <div>
                  <div className="est-detail-badges">
                    <span className="est-detail-badge">
                      <Clock size={12} aria-hidden="true" />
                      {detailService.durationLabel || formatDuration(detailService.durationMinutes)}
                    </span>
                    <span
                      className={
                        detailService.isMultiDay
                          ? 'est-wait-leave'
                          : 'est-detail-badge'
                      }
                    >
                      {detailService.waitTag}
                    </span>
                  </div>
                  <h3>{detailService.name}</h3>
                </div>
                <button
                  type="button"
                  aria-label="Tutup detail layanan"
                  onClick={() => setDetailServiceId(null)}
                >
                  <X size={18} />
                </button>
              </header>

              <p className="est-detail-desc">
                {detailService.description}
                {detailService.requiresLiquidCooling &&
                  selectedModel?.liquidCooled === null &&
                  ' (Berlaku jika motor beradiator.)'}
              </p>

              <div className="est-detail-opts">
                <span className="est-options-label">
                  {selectedServices[detailService.id]
                    ? 'Paket terpilih di nota:'
                    : 'Pilih paket untuk menambahkan ke nota:'}
                </span>
                <div className="est-options">
                  {detailService.partOptions.map((opt, idx) => {
                    const isPicked = selectedServices[detailService.id] === opt.id
                    const optTotalMin = (detailService.serviceFeeMin || 0) + (opt.priceMin || 0)
                    const optTotalMax = (detailService.serviceFeeMax || 0) + (opt.priceMax || 0)
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className="est-opt-chip"
                        style={{ '--item-index': idx }}
                        aria-pressed={isPicked}
                        onClick={() => onChangePartOption(detailService.id, opt.id)}
                      >
                        {isPicked && (
                          <motion.span
                            layoutId={reducedMotion ? undefined : `est-opt-thumb-${detailService.id}`}
                            transition={segSpring}
                            className="est-opt-thumb"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-[1]">{opt.label}</span>
                        <small className="relative z-[1]">
                          {formatServicePrice(optTotalMin, optTotalMax, detailService.isConsultation)}
                        </small>
                      </button>
                    )
                  })}
                </div>
              </div>

              <footer className="est-detail-foot">
                {selectedServices[detailService.id] ? (
                  <>
                    <button
                      type="button"
                      className="est-detail-btn-ghost"
                      onClick={() => {
                        onToggleService(detailService.id, selectedServices[detailService.id])
                        setDetailServiceId(null)
                      }}
                    >
                      Hapus dari Nota
                    </button>
                    <button
                      type="button"
                      className="est-detail-btn-primary"
                      onClick={() => setDetailServiceId(null)}
                    >
                      Simpan &amp; Tutup
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="est-detail-btn-ghost"
                      onClick={() => setDetailServiceId(null)}
                    >
                      Tutup
                    </button>
                    <button
                      type="button"
                      className="est-detail-btn-primary"
                      onClick={() => {
                        onToggleService(detailService.id, detailService.partOptions[0]?.id)
                        setDetailServiceId(null)
                      }}
                    >
                      <Plus size={15} aria-hidden="true" />
                      Masukkan ke Nota
                    </button>
                  </>
                )}
              </footer>
                </FoldPanel>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Mobile Slide-Up Nota Bottom Sheet */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {notaSheetOpen && (
              <motion.div
                key="est-nota-backdrop"
                className="est-backdrop"
                role="dialog"
                aria-modal="true"
                aria-label="Nota estimasi servis"
                onClick={() => setNotaSheetOpen(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={morphDropTransition}
              >
                <FoldPanel
                  ref={notaSheetRef}
                  tabIndex={-1}
                  data-reveal="bottom"
                  className="est-sheet est-sheet--nota"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="est-sheet-handle" aria-hidden="true" />
                  {renderReceiptBody({ inSheet: true })}
                </FoldPanel>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Spare Part Availability Sheet / Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {partsSheetOpen && (
              <motion.div
                key="est-parts-backdrop"
                className="est-backdrop est-backdrop--center"
                role="dialog"
                aria-modal="true"
                aria-label="Stok spare part umum"
                onClick={() => setPartsSheetOpen(false)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={morphDropTransition}
              >
                <FoldPanel
                  ref={partsSheetRef}
                  tabIndex={-1}
                  data-reveal="center"
                  className="est-parts-sheet"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="est-sheet-handle est-sheet-handle--dark lg:hidden" aria-hidden="true" />
                  <header className="est-parts-sheet-head">
                    <div>
                      <h3>Stok Spare Part Umum</h3>
                      <p>Konfirmasi ketersediaan tipe motor Anda via WhatsApp sebelum datang.</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Tutup daftar spare part"
                      onClick={() => setPartsSheetOpen(false)}
                    >
                      <X size={18} />
                    </button>
                  </header>

                  <div className="est-parts-grid">
                    {sparePartCatalog.map((part, idx) => (
                      <div key={part.id} className="est-parts-card" style={{ '--item-index': idx }}>
                        <span>{part.category}</span>
                        <strong>{part.name}</strong>
                        <small>{part.note}</small>
                      </div>
                    ))}
                  </div>
                </FoldPanel>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  )
}
