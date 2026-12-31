import FoldPanel from '../../components/ui/FoldPanel'
import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { selectionSpring } from '../../utils/motion'
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Layers,
  List,
  MessageCircle,
  Minus,
  Plus,
  RotateCw,
  Wrench,
  X,
} from 'lucide-react'
import { isSmoothScrolling, morphNavigate, smoothScrollToElement } from '../../utils/morphNavigate'
import { lockPageScroll } from '../../utils/scrollLock.js'
import { findPart, guideForPart, ANATOMY_SAFETY_DISCLAIMER } from '../../data/anatomy'
import { collection, findAnatomyModel, oilModelIdForAnatomy, partsForModel, partsForZone, zoneOf } from '../../data/anatomyCollection'
import './anatomy.css'

const asset = (model, width) => '/anatomy/collection/' + model.id + '-' + width + '.webp'
const stop = (e) => e.stopPropagation()

let studioPromise = null
function loadStudio() {
  if (!studioPromise) {
    studioPromise = import('./studio.js').catch((err) => {
      studioPromise = null
      throw err
    })
  }
  return studioPromise
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function getFocusable(container) {
  if (!container) return []
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (el) => el.getClientRects().length > 0,
  )
}

function useDialogFocus(open, containerRef, preferredSelector) {
  const prevFocusRef = useRef(null)
  const wasOpenRef = useRef(false)

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      prevFocusRef.current = document.activeElement
      const raf = requestAnimationFrame(() => {
        const container = containerRef.current
        if (!container) return
        const preferred = preferredSelector ? container.querySelector(preferredSelector) : null
        const target =
          preferred && !preferred.disabled ? preferred : getFocusable(container)[0] || container
        target.focus?.({ preventScroll: true })
      })
      wasOpenRef.current = true
      return () => cancelAnimationFrame(raf)
    }
    if (!open && wasOpenRef.current) {
      const prev = prevFocusRef.current
      prevFocusRef.current = null
      wasOpenRef.current = false
      if (prev && prev.isConnected && prev !== document.body && typeof prev.focus === 'function') {
        prev.focus({ preventScroll: true })
      }
    }
    wasOpenRef.current = open
  }, [open, containerRef, preferredSelector])

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return
      const container = containerRef.current
      if (!container) return
      const focusable = getFocusable(container)
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !container.contains(active)) {
          e.preventDefault()
          last.focus()
        }
      } else if (active === last || !container.contains(active)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, containerRef])
}

function ModelPicker({ model, onPick, onDismiss }) {
  const [manual, setManual] = useState(+model.id > 6)
  const [switched, setSwitched] = useState(false)
  const [pickedId, setPickedId] = useState(model.id)
  const reduced = false
  const [phase, setPhase] = useState(() => (reduced ? 'open' : 'opening'))
  const menu = useRef(null)
  const pickTimer = useRef(null)
  const prevFocusRef = useRef(null)
  const onDismissRef = useRef(onDismiss)
  onDismissRef.current = onDismiss
  const leaving = phase === 'closing'

  useEffect(() => {
    if (reduced) {
      setPhase('open')
      return undefined
    }
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setPhase('open'))
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [reduced])

  const dismiss = () => {
    if (leaving) return
    clearTimeout(pickTimer.current)
    if (reduced) {
      onDismissRef.current()
      return
    }
    setPhase('closing')
  }

  const handlePick = (m) => {
    if (leaving) return
    setPickedId(m.id)
    onPick(m)
    if (reduced) {
      onDismissRef.current()
      return
    }
    clearTimeout(pickTimer.current)
    pickTimer.current = setTimeout(() => setPhase('closing'), 70)
  }

  useEffect(() => {
    prevFocusRef.current = document.activeElement
    const raf = requestAnimationFrame(() => {
      menu.current?.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
    })
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(pickTimer.current)
      const prev = prevFocusRef.current
      if (
        prev &&
        prev.isConnected &&
        prev !== document.body &&
        typeof prev.focus === 'function' &&
        (document.activeElement === document.body || menu.current?.contains(document.activeElement))
      ) {
        prev.focus({ preventScroll: true })
      }
    }
  }, [])

  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(() => onDismissRef.current(), 300)
    return () => clearTimeout(timer)
  }, [leaving])

  useEffect(() => {
    if (leaving) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return
        e.preventDefault()
        e.stopPropagation()
        dismiss()
        return
      }
      if (e.key !== 'Tab') return
      const container = menu.current
      if (!container) return
      const focusable = getFocusable(container)
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      if (e.shiftKey) {
        if (active === first || !container.contains(active)) {
          e.preventDefault()
          e.stopPropagation()
          last.focus()
        }
      } else if (active === last || !container.contains(active)) {
        e.preventDefault()
        e.stopPropagation()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [leaving, reduced])

  const content = (
    <div className="orb-modal-portal">
      <div
        className="fleet-shade"
        data-state={phase}
        data-exit={leaving}
        onClick={(e) => {
          stop(e)
          dismiss()
        }}
      >
        <div
          className="fleet"
          data-state={phase}
          data-switched={switched || undefined}
          ref={menu}
          role="dialog"
          aria-modal="true"
          aria-label="Pilih motor"
          onClick={stop}
        >
        <div className="fleet-types glass">
          {['Matic', 'Manual'].map((name, i) => {
            const on = manual === !!i
            return (
              <button
                key={name}
                type="button"
                className="fleet-type-btn"
                disabled={leaving}
                aria-pressed={on}
                onClick={() => {
                  if (!leaving && manual !== !!i) {
                    setSwitched(true)
                    setManual(!!i)
                  }
                }}
              >
                {on && (
                  <motion.span
                    layoutId={reduced || phase !== 'open' ? undefined : 'anatomy-fleet-pill'}
                    transition={reduced ? { duration: 0 } : selectionSpring}
                    className="fleet-type-pill"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-[1]">{name}</span>
              </button>
            )
          })}
          <button type="button" disabled={leaving} onClick={dismiss} aria-label="Tutup pilihan">
            <X />
          </button>
        </div>
        <div className="fleet-models" key={manual ? 'manual' : 'matic'}>
          {collection.slice(manual ? 6 : 0, manual ? 12 : 6).map((m, i) => {
            const selected = m.id === pickedId
            return (
              <button
                className="glass"
                key={m.id}
                type="button"
                disabled={leaving}
                aria-pressed={selected}
                style={{ '--item-index': i }}
                onClick={() => handlePick(m)}
              >
                <img src={asset(m, 480)} alt="" />
                <span>{m.name}</span>
                {selected && <Check />}
              </button>
            )
          })}
        </div>
      </div>
    </div>
    </div>
  )
  return typeof document !== 'undefined' ? createPortal(content, document.body) : content
}

function Workshop({ solo, model, modelSource, active, detail, zoom, choose, reset, parts, onSnapshot, onStatusChange }) {
  const host = useRef(null),
    renderer = useRef(null),
    drag = useRef(null),
    current = useRef(null),
    modelRef = useRef(model),
    onSnapshotRef = useRef(onSnapshot)
  modelRef.current = model
  onSnapshotRef.current = onSnapshot
  const [status, notify] = useState('idle')
  const [near, wake] = useState(false)
  const [retry, again] = useState(0)
  useEffect(() => {
    onStatusChange?.(status)
  }, [status, onStatusChange])
  useEffect(() => {
    // Texture preparation competes with the first WebGL scene even during idle
    // callbacks. Start near the gallery, well before the motorcycle is visible.
    let cancelIdle
    let alive = true
    const warm = () => {
      loadStudio()
        .then(({ warmStudioCache }) => { if (alive) warmStudioCache?.() })
        .catch(() => {})
    }
    const gallery = document.getElementById('galeri-bengkel')
    if (!gallery) return
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      preload.disconnect()
      if (typeof requestIdleCallback === 'function') {
        const id = requestIdleCallback(warm, { timeout: 1200 })
        cancelIdle = () => cancelIdleCallback(id)
      } else {
        const id = window.setTimeout(warm, 100)
        cancelIdle = () => clearTimeout(id)
      }
    }, { rootMargin: '2200px 0px' })
    preload.observe(gallery)
    return () => {
      alive = false
      preload.disconnect()
      cancelIdle?.()
    }
  }, [])
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(entry => entry.isIntersecting)) {
          wake(true)
          observer.disconnect()
        }
      },
      // The sticky scene sits under #galeri-bengkel's final portal window.
      // Start assembly before the first slide and cover direct jumps to the studio.
      { rootMargin: '0px 0px 1000px 0px' },
    )
    const gallery = document.getElementById('galeri-bengkel')
    if (gallery) observer.observe(gallery)
    observer.observe(host.current.closest('.ride-track') ?? host.current)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    current.current = { selected: active, detail, zoom, solo }
    renderer.current?.setModel?.(model, active != null || solo, {
      deferUntilFocused: modelSource === 'external',
    })
    renderer.current?.set(current.current)
  }, [model, modelSource, active, detail, zoom, solo])
  useEffect(() => {
    if (!near) return
    let alive = true
    let rafId = 0
    let onScrollEnd = null
    let pendingPrepared = null
    let disposePrepared = null
    notify('loading')
    loadStudio()
      .then(async ({ createStudio, prepareBike, disposePreparedBike }) => {
        disposePrepared = disposePreparedBike
        if (!alive) return
        const prepared = await prepareBike(modelRef.current, () => !alive)
        if (!alive) {
          disposePreparedBike?.(prepared)
          return
        }
        pendingPrepared = prepared
        const bootStudio = () => {
          if (!alive) {
            if (pendingPrepared) {
              disposePreparedBike?.(pendingPrepared)
              pendingPrepared = null
            }
            return
          }
          // Avoid blocking a gallery thumbnail click-glide or navbar smooth scroll with synchronous mesh construction.
          if (isSmoothScrolling()) {
            if (!onScrollEnd) {
              onScrollEnd = () => {
                window.removeEventListener('bjm:smooth-scroll-end', onScrollEnd)
                onScrollEnd = null
                if (alive) rafId = requestAnimationFrame(bootStudio)
              }
              window.addEventListener('bjm:smooth-scroll-end', onScrollEnd, { once: true })
            }
            return
          }
          const readyBike = pendingPrepared
          pendingPrepared = null
          try {
            const bootModel = modelRef.current
            const view = createStudio(host.current, bootModel, notify, (url) => {
              onSnapshotRef.current?.(url)
            }, readyBike)
            renderer.current = view
            if (modelRef.current.id !== bootModel.id) {
              view.setModel(modelRef.current, true)
            }
            view.set(current.current)
          } catch (error) {
            disposePreparedBike?.(readyBike)
            console.warn('Mode 2D aktif', error)
            notify('error')
          }
        }
        rafId = requestAnimationFrame(bootStudio)
      })
      .catch((error) => {
        if (alive) {
          console.warn('Mode 2D aktif', error)
          notify('error')
        }
      })
    return () => {
      alive = false
      cancelAnimationFrame(rafId)
      if (onScrollEnd) window.removeEventListener('bjm:smooth-scroll-end', onScrollEnd)
      if (pendingPrepared) {
        disposePrepared?.(pendingPrepared)
        pendingPrepared = null
      }
      renderer.current?.dispose()
      renderer.current = null
    }
  }, [near, retry])

  useEffect(() => {
    const onAnatomyHome = () => {
      renderer.current?.resetView?.()
    }
    window.addEventListener('bjm:anatomy-home', onAnatomyHome)
    return () => window.removeEventListener('bjm:anatomy-home', onAnatomyHome)
  }, [])

  const ready = status === 'ready'
  const open = active != null
  const [photoModel, setPhotoModel] = useState(model)
  useEffect(() => {
    if (!ready) setPhotoModel(model)
  }, [model, ready])

  const controls = {
    onPointerDown(e) {
      if (!ready || !e.isPrimary || e.button !== 0) return
      drag.current = { x: e.clientX, y: e.clientY, moved: false }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e) {
      const view = renderer.current
      if (!ready || !view) return
      const d = drag.current
      if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) {
        if (e.pointerType !== 'mouse') return
        const target = view.hit(e.clientX, e.clientY)
        const selectable = target && !target.blocked && !target.isolated
        view.hover(selectable ? target.key : null)
        e.currentTarget.style.setProperty('cursor', selectable ? 'pointer' : 'grab', 'important')
        return
      }
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 4) return
      d.moved = true
      view.hover(null)
      view.turn(-dx * 0.012, dy * 0.008)
      d.x = e.clientX
      d.y = e.clientY
    },
    onPointerUp() {
      if (drag.current?.moved) renderer.current?.captureSnapshot?.()
    },
    onPointerCancel(e) {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId)
      }
      drag.current = null
      renderer.current?.hover(null)
    },
    onPointerLeave() {
      renderer.current?.hover(null)
    },
    onClick(e) {
      if (!ready) return
      stop(e)
      if (drag.current?.moved) return
      const hit = renderer.current?.hit(e.clientX, e.clientY)
      if (!hit) {
        renderer.current?.resetView?.()
        reset()
        return
      }
      if (hit.isolated || hit.blocked) return
      renderer.current.hover(null)
      const pt = { clientX: e.clientX, clientY: e.clientY }
      if (!open) choose(hit.zone, null, false, pt)
      else if (hit.zone === active && model.zones[active].parts.includes(hit.key)) choose(active, hit.key, false, pt)
    },
    onKeyDown(e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        renderer.current?.turn(e.key === 'ArrowRight' ? 0.4 : -0.4, 0)
      }
    },
  }
  return (
    <>
      <div
        className="orb-image"
        data-ready={ready}
        aria-hidden={ready || undefined}
        style={{ '--scale': photoModel.scale, '--ground': photoModel.baseline + '%' }}
      >
        <img
          className="orb-photo"
          src={asset(photoModel, 1040)}
          srcSet={`${asset(photoModel, 480)} 480w, ${asset(photoModel, 1040)} 1040w`}
          sizes="(max-width: 768px) 92vw, 1040px"
          loading="lazy"
          decoding="async"
          alt={photoModel.name}
        />
        {status === 'error' && !open && (
          <div className="orb-zones orb-zones--2d" aria-label="Zona motor">
            {model.zones.map((zone, i) => (
              <button
                key={i}
                type="button"
                title={zone.name}
                aria-label={zone.name}
                className="orb-pin"
                style={{ '--i': i, left: zone.x + '%', top: zone.y + '%' }}
                onClick={(e) => {
                  stop(e)
                  const rect = e.currentTarget.getBoundingClientRect()
                  choose(i, null, false, {
                    clientX: rect.left + rect.width / 2,
                    clientY: rect.top + rect.height / 2,
                  })
                }}
              >
                <span>
                  <Plus />
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      <canvas
        className="orb-scene"
        data-ready={ready}
        key={retry}
        ref={host}
        tabIndex={ready ? 0 : -1}
        role="img"
        aria-label={model.name + ' 3D. Geser atau gunakan panah kiri dan kanan untuk memutar.'}
        {...controls}
      />
      <svg className="orb-leader" aria-hidden="true">
        <line className="orb-line" x1="33%" y1="50%" x2="66%" y2="50%" />
        <circle className="orb-card-anchor" cx="33%" cy="50%" r="3.5" />
        <circle className="orb-anchor-ring" cx="66%" cy="50%" r="7" />
        <circle className="orb-anchor-dot" cx="66%" cy="50%" r="3" />
      </svg>
      <div className="orb-zones" hidden={open || !ready} aria-label="Zona motor">
        {model.zones.map((zone, i) => (
          <button
            key={i}
            title={zone.name}
            aria-label={zone.name}
            className="orb-pin"
            style={{ '--i': i, left: zone.x + '%', top: zone.y + '%' }}
            onClick={(e) => {
              stop(e)
              const rect = e.currentTarget.getBoundingClientRect()
              choose(i, null, false, {
                clientX: rect.left + rect.width / 2,
                clientY: rect.top + rect.height / 2,
              })
            }}
          >
            <span>
              <Plus />
            </span>
          </button>
        ))}
      </div>
      {status === 'loading' && (
        <div className="orb-loading-pill" role="status" aria-live="polite">
          Memuat model 3D…
        </div>
      )}
      <div
        className={status === 'error' ? 'orb-parts' : 'orb-parts anchored'}
        hidden={!open || solo || (!ready && status !== 'error')}
        aria-label="Komponen zona aktif"
      >
        {Array.from({ length: 4 }, (_, i) => {
          const p = parts[i]
          return (
            <button
              type="button"
              key={i}
              className="orb-part"
              disabled={!open || !p}
              aria-pressed={!!p && detail === p.id}
              onClick={(e) => {
                stop(e)
                choose(active, p.id)
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') renderer.current?.hover(p?.id)
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') renderer.current?.hover(null)
              }}
              onFocus={() => renderer.current?.hover(p?.id)}
              onBlur={() => renderer.current?.hover(null)}
            >
              <span>{p?.label}</span>
            </button>
          )
        })}
      </div>
      {status === 'error' && (
        <button
          className="orb-retry glass"
          onClick={(e) => {
            stop(e)
            again((n) => n + 1)
          }}
        >
          Mode 2D · Coba 3D lagi
        </button>
      )}
    </>
  )
}

export default function MotorcycleAnatomy({
  ref,
  vehicleType,
  modelId,
  onChangeVehicleType,
  hasBriefBar = false,
  onSelectPart,
  onModelChange,
  onSnapshotChange,
  selectedPartId,
  selectedMotor,
  includePartInBrief,
  onTogglePartInBrief,
}) {
  const [model, setModel] = useState(() => findAnatomyModel(vehicleType, modelId))
  const [modelSource, setModelSource] = useState('initial')
  const [studioStatus, setStudioStatus] = useState('idle')
  const lastExternalRef = useRef({ vehicleType, modelId })
  useEffect(() => {
    onModelChange?.(model)
    onSnapshotChange?.(null)
  }, [model, onModelChange, onSnapshotChange])
  const [solo, setSolo] = useState(false)
  const [active, setActive] = useState(null)
  const [detail, setDetail] = useState(null)
  const [zoom, setZoom] = useState(1)
  const maxZoom = 1.65
  const [menu, setMenu] = useState(false)
  const [leaving, exit] = useState(false)
  const [picker, setPicker] = useState(false)
  const pinOrigin = useRef(null)
  const cardMotion = useRef(null)
  const [morphFromPin, setMorphFromPin] = useState(true)
  const section = useRef(null),
    stageRef = useRef(null),
    trigger = useRef(null),
    pickerRef = useRef(null),
    guideRef = useRef(null)
  const chooseRef = useRef(null)
  const leaveSoloRef = useRef(null)
  const parts = useMemo(() => (active == null ? [] : partsForZone(model, active)), [model, active])
  const zone = model.zones[active]
  const part = parts.find((p) => p.id === detail)
  const included = includePartInBrief && detail === selectedPartId && model.name === selectedMotor
  const [guide, setGuide] = useState(false)
  const [openGuideKey, setOpenGuideKey] = useState('gejala')
  const [stepDir, setStepDir] = useState(1)
  useDialogFocus(picker, pickerRef, '.orb-overlay-close')
  useDialogFocus(guide, guideRef, '.orb-guide-close')
  const reducedMotion = false
  useEffect(() => {
    if (location.hash !== '#anatomi') return
    let alive = true
    document.fonts.ready.then(() => {
      if (alive && location.hash === '#anatomi') section.current.scrollIntoView({ behavior: 'instant' })
    })
    return () => {
      alive = false
    }
  }, [])
  const info = guideForPart(part, model.type)
  const zoneParts = useMemo(
    () => (zone ? zone.parts.map((id) => parts.find((p) => p.id === id)).filter(Boolean) : []),
    [zone, parts],
  )
  const navIds = zone && zone.parts.includes(detail) ? zone.parts : parts.map((p) => p.id)
  const activePartIndex = part ? Math.max(0, navIds.indexOf(part.id)) : 0
  const activePartTotal = navIds.length

  // Store the chosen point in stage coordinates so scrolling does not move the origin.
  useLayoutEffect(() => {
    const stage = stageRef.current
    const card = stage?.querySelector('.orb-card')
    if (!card || reducedMotion || !zone || (!leaving && (!morphFromPin || part))) {
      cardMotion.current?.cancel()
      cardMotion.current = null
      return
    }
    const previous = cardMotion.current
    const interrupted = previous?.effect.target === card && previous.playState === 'running'
    const current = interrupted ? getComputedStyle(card) : null
    const start = current && {
      transform: current.transform,
      clipPath: current.clipPath,
      opacity: current.opacity,
    }
    previous?.cancel()
    const bounds = stage.getBoundingClientRect()
    const box = card.getBoundingClientRect()
    const x = pinOrigin.current?.x ?? zone.x / 100
    const y = pinOrigin.current?.y ?? zone.y / 100
    const dx = bounds.left + x * bounds.width - box.left - box.width / 2
    const dy = bounds.top + y * bounds.height - box.top - box.height / 2
    // Travel from the selected pin, unfold a band, then uncover the content.
    // Clipping keeps text and icons at their real size during the entire move.
    const insetX = Math.max(0, box.width / 2 - 14)
    const insetY = Math.max(0, box.height / 2 - 14)
    const pin = {
      transform: `translate3d(${dx}px,${dy}px,0)`,
      clipPath: `inset(${insetY}px ${insetX}px round 14px)`,
      opacity: .35,
    }
    const band = {
      transform: 'translate3d(0,0,0)',
      clipPath: `inset(${Math.max(0, insetY - 12)}px 0px round 22px)`,
      opacity: 1,
    }
    const full = {
      transform: 'translate3d(0,0,0)',
      clipPath: 'inset(-32px -32px round 22px)',
      opacity: 1,
    }
    const frames = leaving
      ? (start ? [start, pin] : [full, band, pin])
      : [pin, { ...band, offset: .42 }, full]
    const animation = card.animate(frames, {
      duration: leaving ? 300 : 610,
      easing: leaving ? 'cubic-bezier(.45,0,.65,1)' : 'cubic-bezier(.36,0,.19,1)',
      fill: leaving ? 'forwards' : 'none',
    })
    cardMotion.current = animation
  }, [zone, leaving, morphFromPin, part, reducedMotion])

  function alignStage() {
    const el = section.current
    if (!el) return
    const stageRect = stageRef.current?.getBoundingClientRect()
    const oilEl = document.getElementById('cek-oli')
    const oilCovers = oilEl ? oilEl.getBoundingClientRect().top < window.innerHeight - 4 : false
    const stageOff = !stageRect || Math.abs(stageRect.top) > 6
    if (stageOff || oilCovers) {
      smoothScrollToElement(el)
    }
  }
  function choose(i, id = null, isolate = false, clickPt = null, targetModel = model) {
    const openingZone = i != null && (active == null || i !== active)
    if (openingZone) {
      const bounds = stageRef.current.getBoundingClientRect()
      pinOrigin.current = clickPt ? {
        x: (clickPt.clientX - bounds.left) / bounds.width,
        y: (clickPt.clientY - bounds.top) / bounds.height,
      } : null
    }
    if (i != null) setMorphFromPin(openingZone)
    if (i != null && active == null) alignStage()
    exit(false)
    setActive(i)
    setDetail(id)
    setSolo(isolate || (id != null && !targetModel.zones[i].parts.includes(id)))
    setZoom(1)
    setPicker(false)
    setGuide(false)
    if (!includePartInBrief) onSelectPart(id, targetModel.name)
  }
  function leaveSolo() {
    choose(active, zone.parts.includes(detail) ? detail : null)
  }
  function reset() {
    if (menu) setMenu(false)
    if (active != null) exit(true)
  }
  const scrollLocked = (zone != null && !leaving) || menu || guide || picker
  useEffect(() => {
    if (!scrollLocked) return undefined
    return lockPageScroll('.orb-card, .orb-guide-body, .orb-overlay > div, .fleet')
  }, [scrollLocked])
  useEffect(() => {
    const onAnatomyHome = () => {
      setMenu(false)
      setPicker(false)
      setGuide(false)
      setActive(null)
      setDetail(null)
      setSolo(false)
      exit(false)
    }
    window.addEventListener('bjm:anatomy-home', onAnatomyHome)
    return () => window.removeEventListener('bjm:anatomy-home', onAnatomyHome)
  }, [])
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(
      () => {
        setActive(null)
        setDetail(null)
        setSolo(false)
        setPicker(false)
        setGuide(false)
        exit(false)
      },
      305,
    )
    return () => clearTimeout(timer)
  }, [leaving])
  useEffect(() => {
    if (!guide) return
    setOpenGuideKey('gejala')
  }, [guide])
  chooseRef.current = choose
  leaveSoloRef.current = leaveSolo
  useEffect(() => {
    const changed =
      lastExternalRef.current.vehicleType !== vehicleType ||
      lastExternalRef.current.modelId !== modelId
    lastExternalRef.current = { vehicleType, modelId }
    if (!changed) return
    const synced = findAnatomyModel(vehicleType, modelId)
    if (synced && synced.id !== model.id) {
      setModelSource('external')
      setModel(synced)
      if (active != null) chooseRef.current(null)
    }
  }, [vehicleType, modelId, model.id, active])
  useEffect(() => {
    if (!zone || menu) return
    function outside(e) {
      if (guide || picker || e.target?.closest?.('.orb-guide-portal, .orb-overlay')) return
      if (!section.current?.contains(e.target)) exit(true)
    }
    function escape(e) {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      if (guide) {
        setGuide(false)
        return
      }
      if (picker) {
        setPicker(false)
        return
      }
      const externalDialog = document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]')
      if (externalDialog && !section.current?.contains(externalDialog) && !externalDialog.closest?.('.orb-modal-portal, .orb-guide-portal')) return
      if (solo) leaveSoloRef.current()
      else if (detail) chooseRef.current(active)
      else exit(true)
    }
    document.addEventListener('click', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('click', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [zone, menu, guide, picker, solo, detail, active])
  useImperativeHandle(ref, () => ({
    inspect(id, type = vehicleType) {
      const target = model.type === type ? model : findAnatomyModel(type, modelId)
      if (!target) return false
      const item = findPart([{ parts: partsForModel(target) }], id)
      if (!item) return false
      const mappedModelId = oilModelIdForAnatomy(target.id) ?? undefined
      lastExternalRef.current = { vehicleType: target.type, modelId: mappedModelId ?? modelId }
      setModelSource('internal')
      setModel(target)
      onChangeVehicleType?.(target.type, mappedModelId)
      setMenu(false)
      choose(zoneOf(target, item.id), item.id, true, null, target)
      morphNavigate('#anatomi', { viewTransition: true })
      return true
    },
  }))
  function pick(next) {
    const mappedModelId = oilModelIdForAnatomy(next.id) ?? undefined
    lastExternalRef.current = { vehicleType: next.type, modelId: mappedModelId ?? modelId }
    setModelSource('internal')
    setModel(next)
    onChangeVehicleType?.(next.type, mappedModelId)
    choose(null)
  }
  function dismissMenu() {
    setMenu(false)
    trigger.current?.focus({ preventScroll: true })
  }
  function step(dir) {
    setStepDir(dir)
    const ids = zone.parts
    const order = ids.includes(detail) ? ids : parts.map((p) => p.id)
    const id = order[(order.indexOf(detail) + dir + order.length) % order.length]
    choose(active, id, solo)
  }
  function brief() {
    onSelectPart(detail, model.name)
    if (included || !includePartInBrief) onTogglePartInBrief()
  }
  useEffect(() => {
    if (studioStatus !== 'error') return undefined
    const el = section.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        el.dataset.studioPaused = entry.isIntersecting ? 'false' : 'true'
      },
      { threshold: 0.01 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [studioStatus])
  return (
    <section id="anatomi" data-studio-paused="true" tabIndex={-1} ref={section} aria-labelledby="anatomi-title">
      <div className="ride-track">
        <div className="anatomy-sheet">
          <div
            ref={stageRef}
            className="orb-stage"
            data-open={!!zone && !leaving}
            data-detail={!!part}
            data-solo={solo}
            data-leaving={leaving}
            data-menu={menu}
            data-mode={studioStatus === 'ready' ? '3d' : '2d'}
            data-brief={hasBriefBar || undefined}
            onClick={reset}
          >
            <div className="orb-room" />
            <div className="orb-stage-head">
              <h2 id="anatomi-title">Anatomi Motor</h2>
              <span>{model.name} · {model.engine}</span>
            </div>
            <Workshop
              {...{
                model,
                modelSource,
                parts,
                active: leaving ? null : active,
                detail: leaving ? null : detail,
                zoom,
                solo,
                choose,
                reset,
                onSnapshot: onSnapshotChange,
                onStatusChange: setStudioStatus,
              }}
            />
            <button
              className="orb-switch glass"
              ref={trigger}
              aria-label={'Pilih motor, sekarang ' + model.name}
              aria-expanded={menu}
              onClick={(e) => {
                stop(e)
                alignStage()
                setMenu(!menu)
              }}
            >
              <Layers />
            </button>
            {menu && <ModelPicker model={model} onPick={pick} onDismiss={dismissMenu} />}

            {zone && !part && (
              <div
                className={morphFromPin ? 'orb-notes orb-morph-from-pin' : 'orb-notes'}
                key={`zone-${model.id}-${active}`}
                onClick={stop}
                aria-live="polite"
              >
                <div className={morphFromPin ? 'orb-bubble-drop' : 'orb-bubble-drop orb-bubble-drop--detail'}>
                  <article className="orb-card">
                    <div className="orb-card-head">
                      <div className="orb-card-title">
                        <span className="orb-card-eyebrow">
                          {model.name} · {model.engine}
                        </span>
                        <h2>{zone.name}</h2>
                      </div>
                      <button
                        type="button"
                        className="orb-card-close"
                        aria-label="Pasang kembali"
                        onClick={reset}
                      >
                        <X />
                      </button>
                    </div>

                    <div className="orb-note-blocks">
                      <div className="orb-note-block">
                        <span className="orb-note-label">Cara kerja</span>
                        <p>{zone.role}</p>
                      </div>
                      <div className="orb-note-block" data-tone="gejala">
                        <span className="orb-note-label">Gejala umum</span>
                        <p>{zone.symptom}</p>
                      </div>
                    </div>

                    {zoneParts.length > 0 && (
                      <div className="orb-part-chips" aria-label="Komponen di zona ini">
                        {zoneParts.map((zp) => (
                          <button
                            key={zp.id}
                            type="button"
                            className="orb-part-chip"
                            onClick={() => choose(active, zp.id)}
                          >
                            {zp.label}
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      className="orb-cta-primary"
                      onClick={() => choose(active, zone.parts[0])}
                    >
                      Lihat detail <ArrowUpRight aria-hidden="true" />
                    </button>
                  </article>
                </div>
              </div>
            )}

            {part && (
              <div
                className="orb-details orb-morph-detail"
                key="orb-details-shell"
                onClick={stop}
              >
                <div className="orb-bubble-drop orb-bubble-drop--detail">
                  <div className="orb-adjust" role="toolbar" aria-label="Kontrol tampilan 3D">
                    <button
                      type="button"
                      className="orb-adj-icon"
                      onClick={() => (solo ? leaveSolo() : choose(active))}
                      aria-label={solo ? 'Keluar dari fokus 360 derajat' : 'Kembali ke ringkasan zona'}
                      title={solo ? 'Keluar dari fokus 360°' : 'Kembali ke ringkasan zona'}
                    >
                      <ArrowLeft aria-hidden="true" />
                    </button>

                    <div className="orb-adj-cluster">
                      <div className="orb-adj-zoom" role="group" aria-label="Atur zoom 3D">
                        <button
                          type="button"
                          className="orb-adj-zoom-btn"
                          disabled={zoom <= 0.55}
                          onClick={() => setZoom(Math.max(0.55, zoom - 0.2))}
                          aria-label="Perkecil"
                          title="Perkecil"
                        >
                          <Minus aria-hidden="true" />
                        </button>
                        <span className="orb-adj-zoom-sep" aria-hidden="true" />
                        <button
                          type="button"
                          className="orb-adj-zoom-btn"
                          disabled={zoom >= maxZoom}
                          onClick={() => setZoom(Math.min(maxZoom, zoom + 0.2))}
                          aria-label="Perbesar"
                          title="Perbesar"
                        >
                          <Plus aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="orb-adj-pill"
                        aria-pressed={solo}
                        aria-label="Putar komponen 360 derajat"
                        title={solo ? 'Keluar dari mode 360°' : 'Fokus putar komponen 360°'}
                        onClick={() => {
                          if (solo) leaveSolo()
                          else {
                            setSolo(true)
                            setZoom(1)
                          }
                        }}
                      >
                        <RotateCw aria-hidden="true" />
                        <span>360°</span>
                      </button>

                      <button
                        type="button"
                        className="orb-adj-pill"
                        onClick={() => setPicker(true)}
                        aria-label="Daftar bagian zona ini"
                        title="Daftar semua komponen di zona ini"
                      >
                        <List aria-hidden="true" />
                        <span>Daftar</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      className="orb-adj-icon orb-adj-close"
                      onClick={reset}
                      aria-label="Tutup dan pasang kembali motor"
                      title="Tutup & pasang kembali"
                    >
                      <X aria-hidden="true" />
                    </button>
                  </div>

                  <AnimatePresence mode="wait" initial={false}>
                    <motion.article
                      className="orb-card"
                      key={detail}
                      initial={{ opacity: 0, x: reducedMotion ? 0 : stepDir * 12 }}
                      animate={{
                        opacity: 1,
                        x: 0,
                        transition: reducedMotion ? { duration: 0 } : { duration: 0.3, ease: [0.22, 1, 0.36, 1] },
                      }}
                      exit={{
                        opacity: 0,
                        x: reducedMotion ? 0 : -stepDir * 8,
                        transition: reducedMotion ? { duration: 0 } : { duration: 0.13, ease: [0.4, 0, 1, 1] },
                      }}
                    >
                      <div className="orb-detail-head">
                        <div className="orb-detail-title">
                          <span className="orb-detail-count">
                            {String(activePartIndex + 1).padStart(2, '0')} / {String(activePartTotal).padStart(2, '0')}
                            {zone?.name ? ` · ${zone.name}` : ''}
                          </span>
                          <h2 aria-live="polite">{part.label}</h2>
                        </div>
                        <div className="orb-detail-nav">
                          <button
                            type="button"
                            className="orb-step-btn"
                            aria-label="Bagian sebelumnya"
                            onClick={() => step(-1)}
                          >
                            <ChevronLeft />
                          </button>
                          <button
                            type="button"
                            className="orb-step-btn"
                            aria-label="Bagian berikutnya"
                            onClick={() => step(1)}
                          >
                            <ChevronRight />
                          </button>
                        </div>
                      </div>

                      <p className="orb-detail-copy">{part.overview}</p>

                      <div
                        className="orb-detail-actions"
                        data-single={!info}
                      >
                        {info && (
                          <button
                            type="button"
                            className="orb-cta-secondary"
                            onClick={() => setGuide(true)}
                          >
                            <Wrench aria-hidden="true" />
                            Perawatan
                          </button>
                        )}
                        <button
                          type="button"
                          className="orb-cta-primary"
                          data-active={included}
                          aria-pressed={included}
                          onClick={brief}
                        >
                          {included ? (
                            <>
                              <Check aria-hidden="true" />
                              Tersimpan
                            </>
                          ) : (
                            <>
                              <MessageCircle aria-hidden="true" />
                              Simpan ke WA
                            </>
                          )}
                        </button>
                      </div>

                      <p className="orb-detail-note">
                        Ilustrasi edukasi · Diagnosis tetap memerlukan pemeriksaan mekanik
                      </p>
                    </motion.article>
                  </AnimatePresence>
                </div>
              </div>
            )}

            {typeof document !== 'undefined' &&
              createPortal(
                <AnimatePresence>
                  {picker && (
                    <div className="orb-modal-portal">
                      <motion.aside
                        key="orb-parts-picker"
                        className="orb-overlay"
                        onClick={(e) => {
                          stop(e)
                          setPicker(false)
                        }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
                      >
                        <FoldPanel
                          ref={pickerRef}
                          data-reveal="center"
                          className="glass"
                          role="dialog"
                          aria-modal="true"
                          aria-label={'Daftar komponen ' + (zone?.name ?? model.name)}
                          onClick={stop}
                        >
                          <div className="orb-overlay-head">
                            <h2>{zone?.name ?? model.name}</h2>
                            <button
                              type="button"
                              className="orb-overlay-close"
                              aria-label="Tutup daftar komponen"
                              onClick={() => setPicker(false)}
                            >
                              <X />
                            </button>
                          </div>
                          <div className="orb-part-grid">
                            {parts.map((p, idx) => (
                              <button
                                type="button"
                                key={p.id}
                                className="orb-overlay-chip"
                                style={{ '--item-index': idx }}
                                aria-pressed={detail === p.id}
                                onClick={() => {
                                  choose(active, p.id, true)
                                }}
                              >
                                {p.label}
                              </button>
                            ))}
                          </div>
                        </FoldPanel>
                      </motion.aside>
                    </div>
                  )}
                </AnimatePresence>,
                document.body,
              )}

            {typeof document !== 'undefined' &&
              createPortal(
                <AnimatePresence>
                  {guide && (
                    <motion.aside
                      key="orb-guide-backdrop"
                      className="orb-guide-portal"
                      onClick={() => setGuide(false)}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={reducedMotion ? { duration: 0 } : { duration: 0.2 }}
                    >
                      <FoldPanel
                        ref={guideRef}
                        data-reveal="bottom"
                        className="orb-guide-card"
                        role="dialog"
                        aria-modal="true"
                        aria-label={'Panduan ' + (info?.label || '')}
                        onClick={stop}
                      >
                        <span className="orb-guide-handle" aria-hidden="true" />
                        <div className="orb-guide-head">
                          <div className="orb-guide-title">
                            <span className="orb-guide-eyebrow">
                              {model.name} · Panduan Komponen
                            </span>
                            <h2>{info?.label}</h2>
                          </div>
                          <button
                            type="button"
                            className="orb-guide-close"
                            aria-label="Tutup panduan perawatan"
                            onClick={() => setGuide(false)}
                          >
                            <X />
                          </button>
                        </div>
                        <div className="orb-guide-body">
                          {[
                            ['01', 'gejala', 'Gejala', Activity, info?.commonIssues],
                            ['02', 'tanda', 'Tanda perlu diperiksa', AlertTriangle, info?.replacementSigns],
                            ['03', 'rawat', 'Perawatan', Wrench, info?.careTips],
                          ]
                            .filter(([, , , , lines]) => Array.isArray(lines) && lines.length > 0)
                            .map(([num, tone, name, Icon, lines], idx) => (
                              <section
                                key={name}
                                className="orb-guide-section"
                                style={{ '--item-index': idx }}
                                data-tone={tone}
                                data-open={openGuideKey === tone}
                              >
                                <button
                                  type="button"
                                  className="orb-guide-sec-head"
                                  aria-expanded={openGuideKey === tone}
                                  onClick={() =>
                                    setOpenGuideKey((prev) => (prev === tone ? null : tone))
                                  }
                                >
                                  <Icon className="orb-guide-sec-icon" aria-hidden="true" />
                                  <span className="orb-guide-sec-num">{num}</span>
                                  <h3>{name}</h3>
                                  <ChevronDown className="orb-guide-sec-chev" aria-hidden="true" />
                                </button>
                                <div className="orb-guide-panel" aria-hidden={openGuideKey !== tone}>
                                  <div className="orb-guide-panel-inner">
                                    <ul className="orb-guide-list">
                                      {lines.map((line) => (
                                        <li key={line}>{line}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              </section>
                            ))}
                        </div>
                        <div className="orb-guide-foot">
                          <Info className="orb-guide-foot-icon" aria-hidden="true" />
                          <p>{ANATOMY_SAFETY_DISCLAIMER}</p>
                        </div>
                      </FoldPanel>
                    </motion.aside>
                  )}
                </AnimatePresence>,
                document.body,
              )}
          </div>
        </div>
      </div>
    </section>
  )
}
