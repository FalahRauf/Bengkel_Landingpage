import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
  MessageCircle,
  Minus,
  Plus,
  X,
} from 'lucide-react'
import Scooter from '../../components/Scooter'
import { findPart, anatomyHotspots, ANATOMY_SAFETY_DISCLAIMER } from '../../data/anatomy'
import { collection, partsForModel, partsForZone, zoneOf } from '../../data/anatomyCollection'
import './anatomy.css'

const asset = (model, width) => '/anatomy/collection/' + model.id + '-' + width + '.webp'
const stop = (e) => e.stopPropagation()

function ModelPicker({ model, onPick, onDismiss }) {
  const [manual, setManual] = useState(+model.id > 6)
  const [leaving, leave] = useState(false)
  const picked = useRef(null)
  const menu = useRef(null)
  useEffect(() => {
    menu.current.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
    const close = (e) => {
      if (e.key === 'Escape') leave(true)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  useEffect(() => {
    if (!leaving) return
    const timer = setTimeout(
      () => (picked.current ? onPick(picked.current) : onDismiss()),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300,
    )
    return () => clearTimeout(timer)
  }, [leaving, onDismiss, onPick])
  return (
    <div
      className="fleet-shade"
      data-exit={leaving}
      onClick={(e) => {
        stop(e)
        leave(true)
      }}
    >
      <div className="fleet" ref={menu} role="group" aria-label="Pilih motor" onClick={stop}>
        <div className="fleet-types glass">
          {['Matic', 'Manual'].map((name, i) => (
            <button key={name} aria-pressed={manual === !!i} onClick={() => setManual(!!i)}>
              {name}
            </button>
          ))}
          <button onClick={() => leave(true)} aria-label="Tutup pilihan">
            <X />
          </button>
        </div>
        <div className="fleet-models" key={Number(manual)}>
          {collection.slice(manual ? 6 : 0, manual ? 12 : 6).map((m, i) => (
            <button
              className="glass"
              key={m.id}
              aria-pressed={m.id === model.id}
              style={{ '--delay': i * 48 + 'ms' }}
              onClick={() => {
                picked.current = m
                leave(true)
              }}
            >
              <img src={asset(m, 480)} alt="" />
              <span>{m.name}</span>
              {model === m && <Check />}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Letters({ text }) {
  return (
    <span aria-label={text}>
      {Array.from(text, (c, i) => (
        <span
          key={i}
          aria-hidden="true"
          style={{ animationDelay: 'calc(var(--delay) + ' + (690 + i * 11) + 'ms)' }}
        >
          {c}
        </span>
      ))}
    </span>
  )
}

// The chosen edge and offset are sampled once per explanation, never per frame.
function Drop({ delay, children }) {
  const [origin] = useState(() => ({
    '--dx': (Math.random() < 0.5 ? -1 : 1) * (56 + Math.random() * 16) + 'vw',
    '--dy': (Math.random() < 0.5 ? -1 : 1) * (50 + Math.random() * 14) + 'svh',
    '--shift': (Math.random() - 0.5) * 6 + '%',
    '--delay': delay + 'ms',
  }))
  return (
    <div className="drop" style={origin}>
      <div className="glass drop-surface">{children}</div>
    </div>
  )
}

function Workshop({ solo, model, active, detail, zoom, choose, reset, parts }) {
  const host = useRef(null),
    renderer = useRef(null),
    drag = useRef(null),
    current = useRef(null)
  const [status, notify] = useState('idle')
  const [near, wake] = useState(false)
  const [retry, again] = useState(0)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          wake(true)
          observer.disconnect()
        }
      },
      { rootMargin: '320px' },
    )
    observer.observe(host.current)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    current.current = { selected: active, detail, zoom, solo }
    renderer.current?.set(current.current)
  }, [active, detail, zoom, solo])
  useEffect(() => {
    if (!near) return
    let alive = true
    notify('loading')
    import('./studio.js')
      .then(({ createStudio }) => {
        if (!alive) return
        const view = createStudio(host.current, model, notify)
        renderer.current = view
        view.set(current.current)
        notify('ready')
      })
      .catch((error) => {
        if (alive) {
          console.warn('Mode 2D aktif', error)
          notify('error')
        }
      })
    return () => {
      alive = false
      renderer.current?.dispose()
      renderer.current = null
    }
  }, [model, near, retry])

  const ready = status === 'ready'
  const open = active != null

  const controls = {
    onPointerDown(e) {
      if (!e.isPrimary || e.button !== 0) return
      drag.current = { x: e.clientX, y: e.clientY, moved: false }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e) {
      const view = renderer.current
      if (!view) return
      const d = drag.current
      if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) {
        if (e.pointerType !== 'mouse') return
        const target = view.hit(e.clientX, e.clientY)
        const selectable = target && !target.blocked && !target.isolated
        view.hover(selectable ? target.key : null)
        e.currentTarget.style.cursor = selectable ? 'pointer' : 'grab'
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
    onPointerLeave() {
      renderer.current?.hover(null)
    },
    onClick(e) {
      stop(e)
      if (drag.current?.moved) return
      const hit = renderer.current?.hit(e.clientX, e.clientY)
      if (!hit) {
        reset()
        return
      }
      if (hit.isolated || hit.blocked) return
      renderer.current.hover(null)
      if (!open) choose(hit.zone)
      else if (hit.zone === active && model.zones[active].parts.includes(hit.key)) choose(active, hit.key)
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
      {status === 'error' && (
        <div className="orb-image" style={{ '--scale': model.scale, '--ground': model.baseline + '%' }}>
          <img
            className="orb-photo"
            src={asset(model, 1040)}
            decoding="async"
            loading="lazy"
            alt={model.name}
          />
        </div>
      )}
      <canvas
        className="orb-scene"
        key={retry}
        ref={host}
        tabIndex={ready ? 0 : -1}
        role="img"
        aria-label={model.name + ' 3D. Geser atau gunakan panah kiri dan kanan untuk memutar.'}
        {...controls}
      />
      <svg className="orb-leader" aria-hidden="true">
        <line className="orb-line" x1="27%" y1="49%" x2="67%" y2="49%" />
      </svg>
      <div className="orb-zones" hidden={open || (!ready && status !== 'error')} aria-label="Zona motor">
        {model.zones.map((zone, i) => (
          <button
            key={i}
            title={zone.name}
            aria-label={zone.name}
            className="orb-pin"
            style={{ '--i': i, left: zone.x + '%', top: zone.y + '%' }}
            onClick={(e) => {
              stop(e)
              choose(i)
            }}
          >
            <span>
              <Plus />
            </span>
          </button>
        ))}
      </div>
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
              onPointerEnter={() => renderer.current?.hover(p?.id)}
              onPointerLeave={() => renderer.current?.hover(null)}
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
  onSelectPart,
  selectedPartId,
  selectedMotor,
  includePartInBrief,
  onTogglePartInBrief,
}) {
  const [model, setModel] = useState(collection[1])
  const [solo, setSolo] = useState(false)
  const [active, setActive] = useState(null)
  const [detail, setDetail] = useState(null)
  const [zoom, setZoom] = useState(1)
  const maxZoom = 1.65
  const [menu, setMenu] = useState(false)
  const [leaving, exit] = useState(false)
  const [picker, setPicker] = useState(false)
  const section = useRef(null),
    trigger = useRef(null)
  const parts = useMemo(() => (active == null ? [] : partsForZone(model, active)), [model, active])
  const zone = model.zones[active]
  const part = parts.find((p) => p.id === detail)
  const included = includePartInBrief && detail === selectedPartId && model.name === selectedMotor
  const [guide, setGuide] = useState(false)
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
  const base = anatomyHotspots.find((h) => h.id === part?.topic)
  const info = base?.byVehicleType?.[model.type] ?? base

  function alignStage() {
    const el = section.current
    if (el && Math.abs(el.getBoundingClientRect().top) > 4) el.scrollIntoView({ behavior: 'instant' })
  }
  function choose(i, id = null, isolate = false) {
    if (i != null && active == null) alignStage()
    exit(false)
    setActive(i)
    setDetail(id)
    setSolo(isolate || (id != null && !model.zones[i].parts.includes(id)))
    setZoom(1)
    setPicker(false)
    setGuide(false)
    if (!includePartInBrief) onSelectPart(id, model.name)
  }
  function leaveSolo() {
    choose(active, zone.parts.includes(detail) ? detail : null)
  }
  function reset() {
    if (menu) setMenu(false)
    if (active != null) exit(true)
  }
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
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 480,
    )
    return () => clearTimeout(timer)
  }, [leaving])
  useEffect(() => {
    if (!zone || menu) return
    function outside(e) {
      if (!section.current.contains(e.target)) exit(true)
    }
    function escape(e) {
      if (e.key !== 'Escape') return
      if (picker || guide) {
        setPicker(false)
        setGuide(false)
      } else if (solo) leaveSolo()
      else if (detail) choose(active)
      else exit(true)
    }
    document.addEventListener('click', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('click', outside)
      document.removeEventListener('keydown', escape)
    }
  })
  useImperativeHandle(ref, () => ({
    inspect(id, type = vehicleType) {
      const target = model.type === type ? model : collection.find((b) => b.type === type)
      if (!target) return false
      const item = findPart([{ parts: partsForModel(target) }], id)
      if (!item) return false
      setModel(target)
      setMenu(false)
      choose(zoneOf(target, item.id), item.id, true)
      section.current.scrollIntoView({ behavior: 'instant' })
      return true
    },
  }))
  function pick(next) {
    setModel(next)
    choose(null)
    setMenu(false)
    trigger.current.focus({ preventScroll: true })
  }
  function step(dir) {
    const ids = zone.parts
    const order = ids.includes(detail) ? ids : parts.map((p) => p.id)
    const id = order[(order.indexOf(detail) + dir + order.length) % order.length]
    choose(active, id, solo)
  }
  function brief() {
    onSelectPart(detail, model.name)
    if (included || !includePartInBrief) onTogglePartInBrief()
  }
  return (
    <section id="anatomi" ref={section} aria-label="Anatomi motor">
      <div className="ride-track">
        <div className="anatomy-sheet">
          <Scooter />
          <div
            className="orb-stage"
            data-open={!!zone && !leaving}
            data-detail={!!part}
            data-solo={solo}
            data-leaving={leaving}
            onClick={reset}
          >
            <div className="orb-room" />
            <Workshop
              key={model.id}
              {...{
                model,
                parts,
                active: leaving ? null : active,
                detail: leaving ? null : detail,
                zoom,
                solo,
                choose,
                reset,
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
            {menu && <ModelPicker model={model} onPick={pick} onDismiss={() => setMenu(false)} />}
            {zone && !part && (
              <div className="orb-notes" key={model.id + active} onClick={stop} aria-live="polite">
                <Drop delay={230}>
                  <small>
                    {model.name} · {model.engine}
                  </small>
                  <h2>{zone.name}</h2>
                  <p>
                    <Letters text={zone.role} />
                  </p>
                </Drop>
                <Drop delay={1380}>
                  <p>
                    <Letters text={zone.symptom} />
                  </p>
                  <div className="orb-actions">
                    <button onClick={() => choose(active, zone.parts[0])}>
                      Lihat detail <ArrowUpRight />
                    </button>
                    <button aria-label="Pasang kembali" onClick={reset}>
                      <X />
                    </button>
                  </div>
                </Drop>
              </div>
            )}
            {part && (
              <div className="orb-details" onClick={stop}>
                <div className="orb-adjust glass">
                  <button onClick={() => (solo ? leaveSolo() : choose(active))} aria-label="Kembali">
                    <ArrowLeft />
                  </button>
                  <button
                    disabled={zoom <= 0.55}
                    onClick={() => setZoom(Math.max(0.55, zoom - 0.2))}
                    aria-label="Perkecil"
                  >
                    <Minus />
                  </button>
                  <button
                    disabled={zoom >= maxZoom}
                    onClick={() => setZoom(Math.min(maxZoom, zoom + 0.2))}
                    aria-label="Perbesar"
                  >
                    <Plus />
                  </button>
                  <button
                    aria-pressed={solo}
                    aria-label="Putar komponen 360 derajat"
                    onClick={() => {
                      if (solo) leaveSolo()
                      else {
                        setSolo(true)
                        setZoom(1)
                      }
                    }}
                  >
                    360°
                  </button>
                  <button onClick={() => setPicker(true)} aria-label="Daftar bagian zona ini">
                    <List />
                  </button>
                </div>
                <Drop delay={0}>
                  <div className="orb-arrows">
                    <button aria-label="Bagian sebelumnya" onClick={() => step(-1)}>
                      <ChevronLeft />
                    </button>
                    <h2 aria-live="polite">{part.label}</h2>
                    <button aria-label="Bagian berikutnya" onClick={() => step(1)}>
                      <ChevronRight />
                    </button>
                  </div>
                  <p key={detail}>
                    <Letters text={part.overview} />
                  </p>
                  <div className="orb-actions">
                    {info && <button onClick={() => setGuide(true)}>Perawatan</button>}
                    <button onClick={brief} aria-pressed={included}>
                      {included ? <Check /> : <MessageCircle />}
                      {included ? 'Hapus dari WA' : 'Simpan ke WA'}
                    </button>
                    <button aria-label="Pasang kembali" onClick={reset}>
                      <X />
                    </button>
                  </div>
                  <small>Ilustrasi edukasi. Diagnosis memerlukan pemeriksaan mekanik.</small>
                </Drop>
              </div>
            )}
            {(picker || guide) && (
              <aside className="orb-overlay" onClick={reset}>
                <div className="glass" onClick={stop}>
                  <button
                    aria-label="Tutup"
                    onClick={() => {
                      setGuide(false)
                      setPicker(false)
                    }}
                  >
                    <X />
                  </button>
                  <h2>{guide ? info?.label : zone.name}</h2>
                  {picker ? (
                    parts.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => {
                          choose(active, p.id, true)
                        }}
                      >
                        {p.label}
                      </button>
                    ))
                  ) : (
                    <>
                      {[
                        ['Gejala', info?.commonIssues],
                        ['Tanda perlu diperiksa', info?.replacementSigns],
                        ['Perawatan', info?.careTips],
                      ].map(([name, lines]) => (
                        <div key={name}>
                          <h3>{name}</h3>
                          <ul>
                            {lines?.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      <p>{ANATOMY_SAFETY_DISCLAIMER}</p>
                    </>
                  )}
                </div>
              </aside>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
