import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import MotorcycleAnatomy from './modules/anatomy/MotorcycleAnatomy.jsx'
import Footer from './components/Footer.jsx'
import BriefBar from './components/BriefBar.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

const OilCalculatorSection = lazy(() => import('./modules/oil/OilCalculatorSection.jsx'))
const ServiceEstimator = lazy(() => import('./modules/estimator/ServiceEstimator.jsx'))
const WorkshopInfoSection = lazy(() => import('./components/WorkshopInfoSection.jsx'))
const AssistantShell = lazy(() => import('./components/AssistantShell.jsx'))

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

export default function App() {
  const inspection = useRef(null)
  const mainRef = useRef(null)
  useChapterTransitions()

  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    const observer = new ResizeObserver(([entry]) => {
      main.style.setProperty('--page-main-height', entry.contentRect.height + 'px')
    })
    observer.observe(main)
    return () => observer.disconnect()
  }, [])

  // Preload lazy lower chapters while idle so fast scrolling avoids dark fallback jumps.
  useEffect(() => {
    const preload = () => {
      import('./modules/oil/OilCalculatorSection.jsx').catch(() => {})
      import('./modules/estimator/ServiceEstimator.jsx').catch(() => {})
      import('./components/WorkshopInfoSection.jsx').catch(() => {})
    }
    if (typeof requestIdleCallback === 'function') {
      const id = requestIdleCallback(preload, { timeout: 3000 })
      return () => cancelIdleCallback(id)
    }
    const id = window.setTimeout(preload, 2200)
    return () => clearTimeout(id)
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

  const handleSelectPart = (partId, motor) => {
    setSelectedMotor(motor)
    setSelectedPartId(partId)
    if (!partId) setIncludePartInBrief(false)
  }

  const handleToggleService = (serviceId, defaultOptionId) => {
    setSelectedServices((prev) => {
      if (prev[serviceId]) {
        const next = { ...prev }
        delete next[serviceId]
        return next
      }
      return { ...prev, [serviceId]: defaultOptionId }
    })
  }

  const handleChangePartOption = (serviceId, optionId) => {
    setSelectedServices((prev) => ({ ...prev, [serviceId]: optionId }))
  }

  const handleOilResultChange = useCallback((res) => {
    setOilResult(res)
  }, [])

  const handleToggleMaintenance = useCallback((itemId) => {
    setSelectedMaintenanceIds((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    )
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
    pruneForVehicle(nextType, nextModelId)
  }, [modelId, pruneForVehicle])

  const handleApplySuggestion = (suggestion) => {
    if (suggestion?.vehicleType) handleChangeVehicleType(suggestion.vehicleType)
    if (suggestion?.partId) {
      if (!includePartInBrief) setSelectedPartId(suggestion.partId)
      if (inspection.current?.inspect(suggestion.partId, suggestion.vehicleType ?? vehicleType)) return
    }
    if (suggestion?.sectionId) {
      morphNavigate('#' + suggestion.sectionId, { viewTransition: true })
    }
  }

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
    <div className="workshop-page min-h-screen bg-[var(--color-workshop-bg)] text-[var(--color-workshop-ink)]">
      <HeroLoader />
      <a href="#main" className="skip-link">
        Lewati ke konten utama
      </a>
      <WorkshopCursor />
      <Navbar workshop={workshop} liveStatus={liveStatus} />

      <main id="main" tabIndex={-1} ref={mainRef} className="workshop-main outline-none">
        <Hero workshop={workshop} liveStatus={liveStatus} />

        <WorkshopStory workshop={workshop} />

        <WorkshopGalleryWall
          workshop={workshop}
          anatomyModel={anatomyModel}
          anatomySnapshot={anatomySnapshot}
        />

        <ErrorBoundary sectionId="anatomi" message="Tampilan 3D anatomi motor gagal dimuat.">
          <MotorcycleAnatomy
            ref={inspection}
            vehicleType={vehicleType}
            modelId={modelId}
            onChangeVehicleType={handleChangeVehicleType}
            hasBriefBar={hasBriefBar}
            selectedPartId={selectedPartId}
            selectedMotor={selectedMotor}
            onSelectPart={handleSelectPart}
            onModelChange={setAnatomyModel}
            onSnapshotChange={setAnatomySnapshot}
            includePartInBrief={includePartInBrief}
            onTogglePartInBrief={() => setIncludePartInBrief((v) => !v)}
          />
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
              onToggleOilInBrief={() => setIncludeOilInBrief((v) => !v)}
              onResultChange={handleOilResultChange}
              selectedMaintenanceIds={selectedMaintenanceIds}
              onToggleMaintenance={handleToggleMaintenance}
              onOpenBrief={() => setBriefOpen(true)}
            />
          </Suspense>
        </ErrorBoundary>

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
              onOpenBrief={() => setBriefOpen(true)}
            />
          </Suspense>
        </ErrorBoundary>

        <ErrorBoundary sectionId="info-bengkel" message="Informasi bengkel gagal dimuat.">
          <Suspense fallback={<div id="info-bengkel" className="min-h-[600px] bg-[var(--paper)]" />}>
            <WorkshopInfoSection workshop={workshop} liveStatus={liveStatus} />
          </Suspense>
        </ErrorBoundary>
      </main>

      <Footer workshop={workshop} />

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
            activeContext={{
              vehicleType,
              modelId,
              selectedPart: anatomyHotspots.find(h => h.id === selectedPartObj?.topic) ?? selectedPartObj,
              oilStatus: oilResult,
            }}
            onApplySuggestion={handleApplySuggestion}
          />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
