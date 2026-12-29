import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import BrandMark from './BrandMark'
import { computeTargetTop, handleMorphAnchorClick } from '../utils/morphNavigate'
import './navbar.css'

const links = [
  ['beranda', 'Beranda'],
  ['tentang-bengkel', 'Tentang bengkel'],
  ['anatomi', 'Anatomi motor'],
  ['cek-oli', 'Perawatan berkala'],
  ['estimasi', 'Estimasi servis'],
  ['info-bengkel', 'Info bengkel'],
]

// Ardanprem-inspired elastic spring with subtle overshoot for text selection highlight
const SELECT_SPRING = {
  type: 'spring',
  stiffness: 380,
  damping: 24,
  mass: 0.68,
}

function measureActiveSection() {
  if (window.scrollY <= 24) return 'beranda'
  const probeY = Math.min(window.innerHeight * 0.36, 280)
  let current = 'beranda'
  for (const [id] of links) {
    const el = document.getElementById(id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= probeY) {
      current = id
    }
  }
  return current
}

function MenuBar({ workshop, onToggle, onHomeClick, inside = false, expanded }) {
  return (
    <div className="bjm-bar">
      <a className="bjm-home" href="#beranda" onClick={onHomeClick}>
        <span className="workshop-emblem" aria-hidden="true" />
        {workshop.shortName}
      </a>
      <button
        type="button"
        className={inside ? 'bjm-toggle lg-nav-capsule' : 'bjm-toggle'}
        data-liquid-glass={inside ? '' : undefined}
        aria-label={inside ? 'Tutup navigasi' : 'Navigasi'}
        aria-controls="bjm-menu"
        aria-haspopup={inside ? undefined : 'dialog'}
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <span aria-hidden="true"><span>Navigasi</span><span>Tutup</span></span>
        <i aria-hidden="true"><b /><b /><b /></i>
      </button>
    </div>
  )
}

function followPointer(event) {
  if (event.pointerType !== 'mouse') return
  const x = 120 * (0.5 - event.clientX / window.innerWidth)
  const y = 120 * (0.5 - event.clientY / window.innerHeight)
  event.currentTarget.style.setProperty('--offset', `translate(${x}px, ${y}px)`)
}

export default function Navbar({ workshop, liveStatus }) {
  const navRef = useRef(null)
  const menu = useRef(null)
  const transition = useRef(null)
  const reduced = useReducedMotion()

  const [expanded, setExpanded] = useState(false)
  const [activeId, setActiveId] = useState('beranda')
  const [hoveredId, setHoveredId] = useState(null)

  useEffect(() => {
    const header = navRef.current
    if (!header) return
    const syncGlass = () => {
      header.toggleAttribute('data-scrolled', window.scrollY > 8)
    }
    syncGlass()
    window.addEventListener('scroll', syncGlass, { passive: true })
    return () => window.removeEventListener('scroll', syncGlass)
  }, [])

  function toggleMenu(show, destination) {
    const dialog = menu.current
    const header = navRef.current
    const update = () => {
      if (show) {
        const current = measureActiveSection()
        setActiveId(current)
        setHoveredId(current)
        dialog.showModal()
        dialog.querySelector('.bjm-toggle')?.focus({ preventScroll: true })
      } else {
        dialog.close()
        if (destination) {
          const id = destination.slice(1)
          const target = document.getElementById(id)
          if (location.hash !== destination) history.pushState(null, '', destination)
          if (target) {
            if (target.classList.contains('workshop-chapter')) {
              target.dataset.entered = 'true'
              target.style.setProperty('--chapter-in', '1')
            }
            const top = computeTargetTop(target, id)
            window.scrollTo({ top, behavior: 'instant' })
            header?.toggleAttribute('data-scrolled', top > 8)
            window.dispatchEvent(new Event('scroll'))
          }
        }
      }
      setExpanded(show)
    }

    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }

    // Original viewport zoom open/close animation (keeps top bar steady)
    try {
      transition.current?.skipTransition()
    } catch {}
    const root = document.documentElement
    root.dataset.menuZoom = show ? 'out' : 'in'
    const zoom = document.startViewTransition(update)
    transition.current = zoom
    zoom.ready?.catch(() => {})
    zoom.updateCallbackDone?.catch(() => {})
    zoom.finished
      ?.finally(() => {
        if (transition.current !== zoom) return
        transition.current = null
        delete root.dataset.menuZoom
      })
      .catch(() => {})
  }

  function close(event) {
    const hash = event.currentTarget.hash
    if (hash && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return
    event.preventDefault()
    if (hash) setActiveId(hash.slice(1))
    toggleMenu(false, hash)
  }

  const highlightTarget = hoveredId ?? activeId

  return (
    <header ref={navRef} className="bjm-nav">
      <MenuBar
        workshop={workshop}
        onToggle={() => toggleMenu(true)}
        onHomeClick={handleMorphAnchorClick}
        expanded={expanded}
      />
      <dialog id="bjm-menu" ref={menu} aria-label="Navigasi bengkel" onCancel={close} onPointerMove={followPointer}>
        <div className="bjm-art"><BrandMark className="bjm-watermark" /></div>
        <MenuBar
          workshop={workshop}
          onToggle={close}
          onHomeClick={close}
          inside
          expanded={expanded}
        />
        <nav aria-label="Bagian halaman">
          <ul onMouseLeave={() => setHoveredId(activeId)}>
            {links.map(([id, title]) => {
              const isHighlighted = highlightTarget === id
              const isActive = activeId === id
              return (
                <li key={id}>
                  <a
                    href={'#' + id}
                    onClick={close}
                    onMouseEnter={() => setHoveredId(id)}
                    onFocus={() => setHoveredId(id)}
                    aria-label={title}
                    aria-current={isActive ? 'location' : undefined}
                    data-highlighted={isHighlighted ? 'true' : undefined}
                  >
                    {isHighlighted && (
                      <motion.span
                        layoutId={reduced ? undefined : 'bjm-menu-highlight'}
                        transition={SELECT_SPRING}
                        className="bjm-row-bg"
                        aria-hidden="true"
                      />
                    )}
                    <span className="bjm-row-letters" aria-hidden="true">
                      {Array.from(title, (letter, i) => (
                        <span key={i} className="bjm-row-letter" style={{ transitionDelay: i * 18 + 'ms' }}>
                          {letter}
                        </span>
                      ))}
                    </span>
                    {isActive && <span className="bjm-row-dot" aria-hidden="true" />}
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
        <footer>
          <p>{workshop.area}</p>
          <p>{liveStatus.label} · {liveStatus.detail}</p>
        </footer>
      </dialog>
    </header>
  )
}
