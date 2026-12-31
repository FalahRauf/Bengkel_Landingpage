import { lazy, memo, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'motion/react'
import { workshop } from './data/workshop.js'
import { anatomyHotspots, catalogFor } from './data/anatomy.js'
import {
  collection as anatomyCollection,
  extraParts,
  findAnatomyModel,
  oilModelIdForAnatomy,
} from './data/anatomyCollection.js'
import { oilSchedules, resolveVehicleModelLabel } from './data/oilSchedule.js'
import { getMaintenanceItems } from './data/maintenanceSchedule.js'
import { services, isServiceAvailableForVehicle } from './data/services.js'
import { getLiveWorkshopStatus } from './utils/liveStatus.js'
import useChapterTransitions from './utils/useChapterTransitions.js'
import { morphNavigate } from './utils/morphNavigate.js'
import './styles/garage-transitions.css'
import WorkshopCursor from './components/WorkshopCursor.jsx'
import HeroLoader from './components/HeroLoader.jsx'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import WorkshopGalleryWall from './components/WorkshopGalleryWall.jsx'
import WorkshopStory from './components/WorkshopStory.jsx'
import Footer from './components/Footer.jsx'
import BriefBar from './components/BriefBar.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

const MotorcycleAnatomy = memo(lazy(() => import('./modules/anatomy/MotorcycleAnatomy.jsx')))
const OilCalculatorSection = memo(lazy(() => import('./modules/oil/OilCalculatorSection.jsx')))
const ServiceEstimator = memo(lazy(() => import('./modules/estimator/ServiceEstimator.jsx')))
const WorkshopInfoSection = memo(lazy(() => import('./components/WorkshopInfoSection.jsx')))
const AssistantShell = lazy(() => import('./components/AssistantShell.jsx'))

const MemoNavbar = memo(Navbar)
const MemoHero = memo(Hero)
const MemoWorkshopStory = memo(WorkshopStory)
const MemoWorkshopGalleryWall = memo(WorkshopGalleryWall)
const MemoFooter = memo(Footer)

const OIL_DRAFT_STORAGE_KEY = 'bengkel_oil_draft_v1'

function loadInitialVehicleState() {
  const fallback = { vehicleType: 'matic', modelId: 'beat', customModelName: '' }
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(OIL_DRAFT_STORAGE_KEY) : null
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback
    const vehicleType =
      parsed.vehicleType === 'matic' || parsed.vehicleType === 'bebek' || parsed.vehicleType === 'sport'
        ? parsed.vehicleType
        : 'matic'
    const models = oilSchedules[vehicleType]?.models || []
    let rawModelId = typeof parsed.modelId === 'string' ? parsed.modelId.trim() : ''
    if (rawModelId === 'vario' && vehicleType === 'matic') rawModelId = 'vario-125'
    const modelId = models.some((m) => m.id === rawModelId) ? rawModelId : models[0]?.id || 'beat'
    const customModelName =
      typeof parsed.customModelName === 'string'
        ? Array.from(parsed.customModelName.trim()).slice(0, 60).join('')
        : ''
    return { vehicleType, modelId, customModelName }
  } catch {
    return fallback
  }
}

const inspectionParts = ['matic', 'bebek', 'sport'].flatMap(type => catalogFor(type).flatMap(group => group.parts))

// Keep the original anchors in the DOM so direct navigation can wait for
// Suspense to resolve. A normal scroll gets the entire gallery as a head start.
function ServiceChapters({ children }) {
  const [ready, setReady] = useState(() =>
    typeof IntersectionObserver === 'undefined' || Boolean(location.hash) || window.scrollY > 0
  )
  useEffect(() => {
    if (ready) return
    let timer
    const load = () => setReady(true)
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        if (entry.target.id !== 'galeri-bengkel') {
          load()
          return
        }
        // Avoid mounting the service cards in the middle of a long swipe.
        // The next observed section and direct navigation bypass this wait.
        observer.unobserve(entry.target)
        window.addEventListener('scrollend', load, { once: true })
        timer = window.setTimeout(load, 1800)
      }
    }, { rootMargin: '1600px 0px' })
    for (const id of ['galeri-bengkel', 'anatomi', 'cek-oli', 'estimasi', 'info-bengkel']) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    window.addEventListener('bjm:load-services', load)
    window.addEventListener('hashchange', load)
    window.addEventListener('beforeprint', load)
    return () => {
      observer.disconnect()
      clearTimeout(timer)
      window.removeEventListener('scrollend', load)
      window.removeEventListener('bjm:load-services', load)
      window.removeEventListener('hashchange', load)
      window.removeEventListener('beforeprint', load)
    }
  }, [ready])
  return ready ? children : (
    <>
      <div id="estimasi" className="min-h-[600px] bg-[var(--sheet)]" />
      <div id="info-bengkel" className="min-h-[600px] bg-[var(--paper)]" />
    </>
  )
}

export default function App() {
  const inspection = useRef(null)
  const mainRef = useRef(null)
  useChapterTransitions()

  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    let lastHeight = -1
    const observer = new ResizeObserver(([entry]) => {
      const nextHeight = Math.round(entry.contentRect.height)
      if (nextHeight === lastHeight) return
      lastHeight = nextHeight
      main.style.setProperty('--page-main-height', nextHeight + 'px')
    })
    observer.observe(main)
    return () => observer.disconnect()
  }, [])

  const [initialVehicle] = useState(loadInitialVehicleState)
  const [vehicleType, setVehicleType] = useState(initialVehicle.vehicleType)
  const [modelId, setModelId] = useState(initialVehicle.modelId)
  const [customModelName, setCustomModelName] = useState(initialVehicle.customModelName)
  const [selectedMotor, setSelectedMotor] = useState(null)
  const [selectedPartId, setSelectedPartId] = useState(null)
  const [anatomyModel, setAnatomyModel] = useState(() =>
    findAnatomyModel(initialVehicle.vehicleType, initialVehicle.modelId)
  )
  const [anatomySnapshot, setAnatomySnapshot] = useState(null)
  const [includePartInBrief, setIncludePartInBrief] = useState(false)
  const [oilResult, setOilResult] = useState(null)
  const [includeOilInBrief, setIncludeOilInBrief] = useState(false)
  const [selectedMaintenanceIds, setSelectedMaintenanceIds] = useState([])
  const [selectedServices, setSelectedServices] = useState({})
  const [briefOpen, setBriefOpen] = useState(false)

  const [liveStatus, setLiveStatus] = useState(() => getLiveWorkshopStatus(workshop))

  useEffect(() => {
    let timer
    function syncStatus() {
      clearTimeout(timer)
      if (document.hidden) return

      const now = new Date()
      const status = getLiveWorkshopStatus(workshop, now)
      setLiveStatus((prev) =>
        prev.dayName === status.dayName && prev.label === status.label && prev.detail === status.detail
          ? prev
          : status
      )
      // Ikuti pergantian menit meski tab baru saja aktif kembali.
      timer = setTimeout(syncStatus, 60_000 - (now.getTime() % 60_000))
    }

    syncStatus()
    document.addEventListener('visibilitychange', syncStatus)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', syncStatus)
    }
  }, [])

  useEffect(() => {
    const onPopState = () => {
      morphNavigate(window.location.hash || '#beranda', { duration: 0, updateHash: false })
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const selectedPartObj = useMemo(() => {
    if (!selectedPartId) return null
    const base = anatomyHotspots.find((h) => h.id === selectedPartId)
    if (!base) return inspectionParts.find(p => p.id === selectedPartId) ?? extraParts.find(p => p.id === selectedPartId) ?? null
    const dynamicLabel = base.byVehicleType?.[vehicleType]?.label || base.label
    return { ...base, label: dynamicLabel }
  }, [selectedPartId, vehicleType])

  const vehicleLabel = useMemo(
    () => resolveVehicleModelLabel(vehicleType, modelId, customModelName),
    [vehicleType, modelId, customModelName]
  )

  const briefMaintenance = useMemo(() => {
    const { items } = getMaintenanceItems(vehicleType, modelId)
    return items.filter((item) => selectedMaintenanceIds.includes(item.id)).map((item) => item.name)
  }, [vehicleType, modelId, selectedMaintenanceIds])

  const briefServices = useMemo(
    () =>
      services
        .filter((svc) => isServiceAvailableForVehicle(svc, vehicleType, modelId) && Boolean(selectedServices[svc.id]))
        .map((svc) => {
          const opt = svc.partOptions.find((o) => o.id === selectedServices[svc.id])
          return { name: svc.name, optionLabel: opt?.label || '' }
        }),
    [selectedServices, vehicleType, modelId]
  )

  const handleSelectPart = useCallback((partId, motor) => {
    setSelectedMotor(motor)
    setSelectedPartId(partId)
    if (!partId) setIncludePartInBrief(false)
  }, [])

  const handleToggleService = useCallback((serviceId, defaultOptionId) => {
    setSelectedServices((prev) => {
      if (prev[serviceId]) {
        const next = { ...prev }
        delete next[serviceId]
        return next
      }
      return { ...prev, [serviceId]: defaultOptionId }
    })
  }, [])

  const handleChangePartOption = useCallback((serviceId, optionId) => {
    setSelectedServices((prev) => ({ ...prev, [serviceId]: optionId }))
  }, [])

  const handleOilResultChange = useCallback((res) => {
    setOilResult(res)
  }, [])

  const handleToggleMaintenance = useCallback((itemId) => {
    setSelectedMaintenanceIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    )
  }, [])

  const handleOpenBrief = useCallback(() => {
    setBriefOpen(true)
  }, [])

  const handleTogglePartInBrief = useCallback(() => {
    setIncludePartInBrief((v) => !v)
  }, [])

  const handleToggleOilInBrief = useCallback(() => {
    setIncludeOilInBrief((v) => !v)
  }, [])

  const handleAnatomyModelChange = useCallback((nextModel) => {
    if (!nextModel) return
    setAnatomyModel((prev) => (prev?.id === nextModel.id ? prev : nextModel))
  }, [])

  const handleAnatomySnapshotChange = useCallback((url) => {
    setAnatomySnapshot((prev) => (prev === url ? prev : url))
  }, [])

  const pruneForVehicle = useCallback((nextType, nextModelId) => {
    setSelectedServices((prev) => {
      const keys = Object.keys(prev)
      if (keys.length === 0) return prev
      let changed = false
      const next = {}
      for (const id of keys) {
        const svc = services.find((s) => s.id === id)
        if (svc && isServiceAvailableForVehicle(svc, nextType, nextModelId)) {
          next[id] = prev[id]
        } else {
          changed = true
        }
      }
      return changed ? next : prev
    })
    setSelectedMaintenanceIds((prev) => {
      if (prev.length === 0) return prev
      const validIds = new Set(getMaintenanceItems(nextType, nextModelId).items.map((item) => item.id))
      const filtered = prev.filter((id) => validIds.has(id))
      return filtered.length === prev.length ? prev : filtered
    })
  }, [])

  const handleChangeModelId = useCallback((nextModelId) => {
    setModelId(nextModelId)
    const synced = findAnatomyModel(vehicleType, nextModelId)
    if (synced) {
      setAnatomyModel((prev) => (prev?.id === synced.id ? prev : synced))
      setAnatomySnapshot((prev) => (prev === null ? prev : null))
    }
    pruneForVehicle(vehicleType, nextModelId)
  }, [vehicleType, pruneForVehicle])

  const handleChangeVehicleType = useCallback((nextType, preferredModelId) => {
    setVehicleType(nextType)
    const models = oilSchedules[nextType]?.models || []
    const nextModelId =
      preferredModelId && models.some((m) => m.id === preferredModelId)
        ? preferredModelId
        : models.some((m) => m.id === modelId)
          ? modelId
          : models[0]?.id || ''
    setModelId(nextModelId)
    const synced = findAnatomyModel(nextType, nextModelId)
    if (synced) {
      setAnatomyModel((prev) => (prev?.id === synced.id ? prev : synced))
      setAnatomySnapshot((prev) => (prev === null ? prev : null))
    }
    pruneForVehicle(nextType, nextModelId)
  }, [modelId, pruneForVehicle])

  const handleApplySuggestion = useCallback((suggestion) => {
    if (suggestion?.vehicleType) handleChangeVehicleType(suggestion.vehicleType)
    if (suggestion?.partId) {
      if (!includePartInBrief) setSelectedPartId(suggestion.partId)
      if (inspection.current?.inspect(suggestion.partId, suggestion.vehicleType ?? vehicleType)) return
    }
    if (suggestion?.sectionId) {
      morphNavigate('#' + suggestion.sectionId, { viewTransition: true })
    }
  }, [handleChangeVehicleType, includePartInBrief, vehicleType])

  const assistantContext = useMemo(() => ({
    vehicleType,
    modelId,
    selectedPart: anatomyHotspots.find((h) => h.id === selectedPartObj?.topic) ?? selectedPartObj,
    oilStatus: oilResult,
  }), [vehicleType, modelId, selectedPartObj, oilResult])

  const briefVehicleLabel =
    includePartInBrief && selectedMotor && !includeOilInBrief && !briefMaintenance.length && !briefServices.length
      ? selectedMotor
      : vehicleLabel

  const briefSelectedPart = useMemo(() => {
    if (!includePartInBrief || !selectedPartObj) return null
    if (!selectedMotor) return selectedPartObj
    const norm = (s) => String(s || '').toLowerCase().trim()
    const matchesVehicle =
      norm(selectedMotor) === norm(briefVehicleLabel) ||
      anatomyCollection.some((m) => m.name === selectedMotor && oilModelIdForAnatomy(m.id) === modelId)
    return {
      ...selectedPartObj,
      label: matchesVehicle ? selectedPartObj.label : `${selectedPartObj.label} · ${selectedMotor}`,
    }
  }, [includePartInBrief, selectedPartObj, selectedMotor, briefVehicleLabel, modelId])

  const hasBriefBar =
    includePartInBrief ||
    Boolean(includeOilInBrief && oilResult?.valid) ||
    briefMaintenance.length > 0 ||
    briefServices.length > 0

  return (
    <MotionConfig reducedMotion="never">
    <div className="workshop-page min-h-screen bg-[var(--color-workshop-bg)] text-[var(--color-workshop-ink)]">
      <HeroLoader />
      <a href="#main" className="skip-link">
        Lewati ke konten utama
      </a>
      <WorkshopCursor />
      <MemoNavbar workshop={workshop} liveStatus={liveStatus} />

      <main id="main" tabIndex={-1} ref={mainRef} className="workshop-main outline-none">
        <MemoHero workshop={workshop} liveStatus={liveStatus} />

        <MemoWorkshopStory workshop={workshop} />

        <MemoWorkshopGalleryWall
          workshop={workshop}
          anatomyModel={anatomyModel}
          anatomySnapshot={anatomySnapshot}
        />

        <ErrorBoundary sectionId="anatomi" message="Tampilan 3D anatomi motor gagal dimuat.">
          <Suspense
            fallback={
              <div id="anatomi">
                <div className="ride-track">
                  <div className="anatomy-sheet" />
                </div>
              </div>
            }
          >
            <MotorcycleAnatomy
              ref={inspection}
              vehicleType={vehicleType}
              modelId={modelId}
              onChangeVehicleType={handleChangeVehicleType}
              hasBriefBar={hasBriefBar}
              selectedPartId={selectedPartId}
              selectedMotor={selectedMotor}
              onSelectPart={handleSelectPart}
              onModelChange={handleAnatomyModelChange}
              onSnapshotChange={handleAnatomySnapshotChange}
              includePartInBrief={includePartInBrief}
              onTogglePartInBrief={handleTogglePartInBrief}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary sectionId="cek-oli" message="Kalkulator perawatan berkala gagal dimuat.">
          <Suspense fallback={<div id="cek-oli" className="min-h-[600px] bg-[var(--moss)]" />}>
            <OilCalculatorSection
              workshop={workshop}
              vehicleType={vehicleType}
              onChangeVehicleType={handleChangeVehicleType}
              modelId={modelId}
              onChangeModelId={handleChangeModelId}
              customModelName={customModelName}
              onChangeCustomModelName={setCustomModelName}
              includeOilInBrief={includeOilInBrief}
              onToggleOilInBrief={handleToggleOilInBrief}
              onResultChange={handleOilResultChange}
              selectedMaintenanceIds={selectedMaintenanceIds}
              onToggleMaintenance={handleToggleMaintenance}
              onOpenBrief={handleOpenBrief}
            />
          </Suspense>
        </ErrorBoundary>

        <ServiceChapters>
          <ErrorBoundary sectionId="estimasi" message="Estimator layanan servis gagal dimuat.">
            <Suspense fallback={<div id="estimasi" className="min-h-[600px] bg-[var(--sheet)]" />}>
              <ServiceEstimator
                vehicleType={vehicleType}
                onChangeVehicleType={handleChangeVehicleType}
                modelId={modelId}
                onChangeModelId={handleChangeModelId}
                customModelName={customModelName}
                onChangeCustomModelName={setCustomModelName}
                selectedServices={selectedServices}
                onToggleService={handleToggleService}
                onChangePartOption={handleChangePartOption}
                onOpenBrief={handleOpenBrief}
              />
            </Suspense>
          </ErrorBoundary>

          <ErrorBoundary sectionId="info-bengkel" message="Informasi bengkel gagal dimuat.">
            <Suspense fallback={<div id="info-bengkel" className="min-h-[600px] bg-[var(--paper)]" />}>
              <WorkshopInfoSection workshop={workshop} liveStatus={liveStatus} />
            </Suspense>
          </ErrorBoundary>
        </ServiceChapters>
      </main>

      <MemoFooter workshop={workshop} />

      <BriefBar
        workshop={workshop}
        vehicleLabel={briefVehicleLabel}
        selectedPart={briefSelectedPart}
        oilResult={includeOilInBrief ? oilResult : null}
        selectedMaintenance={briefMaintenance}
        selectedServices={briefServices}
        hasBriefBar={hasBriefBar}
        isOpen={briefOpen}
        onSetOpen={setBriefOpen}
      />

      <ErrorBoundary fallback={null}>
        <Suspense fallback={null}>
          <AssistantShell
            workshop={workshop}
            activeContext={assistantContext}
            onApplySuggestion={handleApplySuggestion}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
    </MotionConfig>
  )
}
