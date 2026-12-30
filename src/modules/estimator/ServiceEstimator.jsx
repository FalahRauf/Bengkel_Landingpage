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
  if (min === 0 && max === 0 && isConsultation) return 'Cek di bengkel'
  return formatRupiahRange(min, max)
}

function formatCompactNumber(value) {
  if (value >= 1_000_000) {
    const jt = (value / 1_000_000)
      .toFixed(value % 1_000_000 === 0 ? 0 : 2)
      .replace(/0$/, '')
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
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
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
  const partsTimerRef = useRef(null)
  const modelDropdownRef = useRef(null)
  const detailSheetRef = useRef(null)
  const notaSheetRef = useRef(null)
  const partsSheetRef = useRef(null)
  const lastSheetTriggerRef = useRef(null)
  const wasAnySheetOpenRef = useRef(false)
  const baseId = useId()
  const gridId = `${baseId}-services-grid`
  const vehicleDrawerId = `${baseId}-vehicle-drawer`
  const reducedMotion = useReducedMotion()
  const segSpring = reducedMotion
    ? { duration: 0 }
    : selectionSpring
  const morphSheetTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: panelEase }
  const morphSheetExitTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.18, ease: panelEase }
  const morphDropTransition = reducedMotion
    ? { duration: 0 }
    : { duration: 0.22, ease: panelEase }

  const [revealed, setRevealed] = useState(() => prefersReducedMotion())
  const [vehicleOpen, setVehicleOpen] = useState(false)
  const [modelMenuOpen, setModelMenuOpen] = useState(false)
  const [highlightedIdx, setHighlightedIdx] = useState(0)
  const [activeCategory, setActiveCategory] = useState('harian')
  const [detailServiceId, setDetailServiceId] = useState(null)
  const [notaSheetOpen, setNotaSheetOpen] = useState(false)
  const [partsSheetOpen, setPartsSheetOpen] = useState(false)
  const [partsLoading, setPartsLoading] = useState(false)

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

  useEffect(() => {
    return () => {
      if (partsTimerRef.current) clearTimeout(partsTimerRef.current)
    }
  }, [])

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
    if (!vehicleOpen && modelMenuOpen) setModelMenuOpen(false)
  }, [vehicleOpen, modelMenuOpen])

  useEffect(() => {
    if (!modelMenuOpen) return undefined
    const onPointerDown = (e) => {
      if (modelDropdownRef.current && !modelDropdownRef.current.contains(e.target)) {
        setModelMenuOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setModelMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [modelMenuOpen])

  const handleChangeGroup = (group) => {
    if (group === activeGroup) return
    setModelMenuOpen(false)
    setDetailServiceId(null)
    const first = VEHICLE_MODELS[group][0]
    onChangeVehicleType?.(first.type)
    onChangeModelId?.(first.id)
  }

  const handleSelectModel = (nextId) => {
    const found = groupModels.find((m) => m.id === nextId)
    if (!found) return
    setDetailServiceId(null)
    if (found.type !== vehicleType) onChangeVehicleType?.(found.type)
    onChangeModelId?.(found.id)
    setModelMenuOpen(false)
  }

  const handleModelTriggerKeyDown = (e) => {
    const currentIdx = Math.max(
      0,
      groupModels.findIndex((m) => m.id === activeSelectValue)
    )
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
        requestAnimationFrame(() => trigger.focus({ preventScroll: true }))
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
    if (prefersReducedMotion()) {
      setPartsLoading(false)
      return
    }
    if (partsTimerRef.current) clearTimeout(partsTimerRef.current)
    setPartsLoading(true)
    partsTimerRef.current = setTimeout(() => {
      setPartsLoading(false)
      partsTimerRef.current = null
    }, 150)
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
            <span className="est-nota-brand-sub">NOTA ESTIMASI · JL. SENOPATI</span>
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
            <strong>{activeVehicleLabel}</strong>
            <button
              type="button"
              className="est-receipt-change-motor"
              onClick={() => {
                if (inSheet) setNotaSheetOpen(false)
                setVehicleOpen(true)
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
                allZeroTotal ? (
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
          Bayar di bengkel (Tunai / Transfer Bank) setelah selesai, lengkap dengan nota resmi berstempel.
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
            Estimasi servis
          </h2>
          <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
            Centang layanan untuk menyusun nota, atau buka detail untuk memilih paket.
          </p>
        </div>

        {/* Unified Single Toolbar Row: Category Tabs (left) + Vehicle Pill (right) */}
        <div className="est-toolbar-row est-reveal" style={{ '--row-i': 1 }}>
          <FilterGridChips
            label="Kategori servis"
            filters={filterDefinitions}
            active={activeFilter}
            counts={filterCounts}
            total={filterTotal}
            gridId={gridId}
            onSelect={(id) => selectFilter(id)}
          />
          <button
            type="button"
            className="est-vehicle-pill"
            aria-expanded={vehicleOpen}
            aria-controls={vehicleDrawerId}
            onClick={() => setVehicleOpen((v) => !v)}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span className="est-vehicle-pill-label">Motor:</span>
            <strong>{activeVehicleLabel}</strong>
            <span className="est-vehicle-pill-action">
              {vehicleOpen ? 'Tutup' : 'Ganti'}
              <ChevronDown size={14} aria-hidden="true" />
            </span>
          </button>
        </div>

        <div id={vehicleDrawerId} className="est-vehicle-drawer" inert={!vehicleOpen} data-open={vehicleOpen || undefined}>
          <div className="est-vehicle-drawer-inner">
            <div className="est-vehicle-panel">
              <div className={`grid gap-3.5 sm:grid-cols-2 ${isOtherModel ? 'lg:grid-cols-3' : ''}`}>
                <div>
                  <span className="est-field-label">Jenis motor</span>
                  <div className="est-seg" role="group" aria-label="Jenis motor">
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
                              layoutId={reducedMotion ? undefined : 'est-group-thumb'}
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
                </div>
                <div>
                  <label htmlFor="est-model-trigger" className="est-field-label">
                    Merek dan model
                  </label>
                  <div
                    ref={modelDropdownRef}
                    className="est-select-wrap"
                    onKeyDown={handleModelTriggerKeyDown}
                  >
                    <button
                      id="est-model-trigger"
                      type="button"
                      aria-haspopup="listbox"
                      aria-expanded={modelMenuOpen}
                      aria-controls="est-model-listbox"
                      onClick={() => {
                        const idx = Math.max(
                          0,
                          groupModels.findIndex((m) => m.id === activeSelectValue)
                        )
                        setHighlightedIdx(idx)
                        setModelMenuOpen((v) => !v)
                      }}
                      className="est-select-trigger"
                    >
                      <Bike
                        className="h-4 w-4 shrink-0 text-[var(--olive)]"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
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
                        <motion.div
                          key="est-model-menu"
                          id="est-model-listbox"
                          role="listbox"
                          aria-label="Pilih merek dan model motor"
                          data-reveal="top"
                          className="est-select-menu"
                          initial={false}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -4, scale: 0.98 }}
                          transition={morphDropTransition}
                          style={{ transformOrigin: 'top center' }}
                        >
                          {groupModels.map((m, idx) => {
                            const isSelected = m.id === activeSelectValue
                            const isHighlighted = idx === highlightedIdx
                            return (
                              <div key={m.id}>
                                {m.isOther && (
                                  <div className="est-select-divider" role="separator" />
                                )}
                                <button
                                  type="button"
                                  role="option"
                                  style={{ '--item-index': idx }}
                                  aria-selected={isSelected}
                                  data-active={isHighlighted}
                                  onMouseEnter={() => setHighlightedIdx(idx)}
                                  onClick={() => handleSelectModel(m.id)}
                                  className="est-select-option"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    {m.isOther && (
                                      <PenLine
                                        className="h-3.5 w-3.5 shrink-0 text-[var(--olive)]"
                                        strokeWidth={1.6}
                                        aria-hidden="true"
                                      />
                                    )}
                                    <span className="truncate">{m.label}</span>
                                  </span>
                                  <span className="flex shrink-0 items-center gap-2">
                                    <span className="text-[11.5px] tabular-nums text-[var(--olive)]">
                                      {m.spec}
                                    </span>
                                    <span className="flex h-4 w-4 items-center justify-center">
                                      {isSelected && (
                                        <Check
                                          className="h-3.5 w-3.5 text-[var(--pine)]"
                                          strokeWidth={2}
                                          aria-hidden="true"
                                        />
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
                </div>
                {isOtherModel && (
                  <div className="sm:col-span-2 lg:col-span-1">
                    <label htmlFor="estimator-custom-model" className="est-field-label">
                      Tulis merek / model lainnya
                    </label>
                    <div className="est-field">
                      <PenLine
                        className="h-4 w-4 shrink-0 text-[var(--olive)]"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      <input
                        id="estimator-custom-model"
                        type="text"
                        maxLength={60}
                        value={customModelName}
                        onChange={(e) => onChangeCustomModelName?.(e.target.value)}
                        placeholder={customPlaceholder}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Lightweight Unboxed Quick Symptom Presets ("Keluhan cepat") */}
        {symptomPresets.length > 0 && (
          <div className="est-symptom-bar est-reveal" style={{ '--row-i': 2 }}>
            <span className="est-symptom-label">Keluhan cepat</span>
            <div className="est-symptom-list" role="group" aria-label="Pilih keluhan cepat motor">
              {symptomPresets.map((preset) => {
                const isActive =
                  preset.serviceIds.length > 0 &&
                  preset.serviceIds.every((id) => Boolean(selectedServices[id]))
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={isActive}
                    className="est-symptom-chip"
                    onClick={() => handleToggleSymptomPreset(preset)}
                  >
                    {isActive && <Check size={13} strokeWidth={2.6} aria-hidden="true" />}
                    <span>{preset.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Mobile Static Receipt Stub Bar */}
        <div className="est-mobile-bar lg:hidden" data-has-items={selectedEntries.length > 0 || undefined}>
          {selectedEntries.length > 0 ? (
            <>
              <div className="est-mobile-bar-info">
                <span className="est-mobile-stub-meta">
                  <em className="est-mobile-stub-stamp">SIAP</em>
                  {selectedEntries.length} layanan
                </span>
                <strong>{totalCompact}</strong>
              </div>
              <button
                type="button"
                className="est-mobile-bar-cta"
                onClick={() => setNotaSheetOpen(true)}
              >
                Buka Nota <ChevronUp size={15} aria-hidden="true" />
              </button>
            </>
          ) : (
            <>
              <span className="est-mobile-bar-hint">Centang layanan untuk cetak nota</span>
              <button type="button" className="est-mobile-bar-parts" onClick={openPartsSheet}>
                <Package size={14} aria-hidden="true" /> Stok part ({sparePartCatalog.length})
              </button>
            </>
          )}
        </div>

        {/* Split Layout: Natural-height FilterGrid (left) + Sticky Obsidian Nota (right) */}
        <div className="est-split-grid mt-4 grid gap-5 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-8">
            <FilterGrid
              label="Kategori servis"
              items={availableServices}
              filters={filterDefinitions}
              value={activeFilter}
              onValueChange={selectFilter}
              getKey={(svc) => svc.id}
              columns={1}
              gap={8}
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
                  <div className="est-row-inner" onPointerMove={handleCardPointerMove}>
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
                          {isSelected ? (
                            <Check size={16} strokeWidth={2.7} />
                          ) : (
                            <ServiceIcon size={16} strokeWidth={1.85} />
                          )}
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

          {/* Desktop Sticky Obsidian Nota Card */}
          <aside
            id="ringkasan-servis"
            className="est-receipt hidden lg:flex lg:col-span-4"
            tabIndex={0}
            aria-label="Nota estimasi servis"
          >
            <span className="est-nota-clip" aria-hidden="true" />
            {renderReceiptBody({ inSheet: false })}
          </aside>
        </div>
      </div>

      {/* Portaled Service Detail & Package Sheet (smooth morph open/close) */}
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
                <motion.div
                  ref={detailSheetRef}
                  tabIndex={-1}
                  data-reveal="center"
                  className="est-detail-sheet"
                  onClick={(e) => e.stopPropagation()}
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20, transition: morphSheetExitTransition }}
                  transition={morphSheetTransition}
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
                </motion.div>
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
                <motion.div
                  ref={notaSheetRef}
                  tabIndex={-1}
                  data-reveal="bottom"
                  className="est-sheet est-sheet--nota"
                  onClick={(e) => e.stopPropagation()}
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 24, transition: morphSheetExitTransition }}
                  transition={morphSheetTransition}
                >
                  <div className="est-sheet-handle" aria-hidden="true" />
                  {renderReceiptBody({ inSheet: true })}
                </motion.div>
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
                <motion.div
                  ref={partsSheetRef}
                  tabIndex={-1}
                  data-reveal="center"
                  className="est-parts-sheet"
                  onClick={(e) => e.stopPropagation()}
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 20, transition: morphSheetExitTransition }}
                  transition={morphSheetTransition}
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

                  <div className="est-parts-grid" aria-busy={partsLoading || undefined}>
                    {partsLoading
                      ? Array.from({ length: 6 }).map((_, i) => (
                          <div key={i} className="est-parts-skel" aria-hidden="true" />
                        ))
                      : sparePartCatalog.map((part) => (
                          <div key={part.id} className="est-parts-card">
                            <span>{part.category}</span>
                            <strong>{part.name}</strong>
                            <small>{part.note}</small>
                          </div>
                        ))}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  )
}
