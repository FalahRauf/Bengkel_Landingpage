import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { cancelSmoothScroll, morphNavigate, handleMorphAnchorClick } from '../utils/morphNavigate'
import BrandMark from './BrandMark'
import './navbar.css'

const links = [
  ['beranda', 'Beranda'],
  ['tentang-bengkel', 'Tentang Bengkel'],
  ['galeri-bengkel', 'Galeri Bengkel'],
  ['anatomi', 'Anatomi motor'],
  ['cek-oli', 'Perawatan berkala'],
  ['estimasi', 'Estimasi servis'],
  ['info-bengkel', 'Lokasi bengkel'],
]

function measureActiveSection() {
  if (window.scrollY <= 24) return 'beranda'
  const hero = document.getElementById('beranda')
  if (
    hero &&
    hero.dataset.shutterClear !== 'yes' &&
    hero.getBoundingClientRect().bottom > window.innerHeight * 1.05
  ) {
    return 'beranda'
  }
  const probeY = Math.min(window.innerHeight * 0.36, 280)
  let current = 'beranda'
  for (const [id] of links) {
    const el = document.getElementById(id)
    if (!el) continue
    if (id === 'galeri-bengkel' && el.classList.contains('galeri-oryzo')) {
      const stage = el.querySelector('.galeri-stage')
      const travel = Math.max(1, el.offsetHeight - window.innerHeight)
      const galeriP = -el.getBoundingClientRect().top / travel
      if (galeriP >= 0.94) {
        current = 'anatomi'
      } else if (stage && stage.style.visibility !== 'hidden') {
        current = 'galeri-bengkel'
      }
      continue
    }
    if (el.getBoundingClientRect().top <= probeY) {
      current = id
    }
  }
  return current
}

function MenuBar({ workshop, onToggle, onHomeClick, inside = false, expanded }) {
  return (
    <div className="bjm-bar">
      <a className="bjm-home" aria-label={workshop.shortName} href="#beranda" onClick={onHomeClick}>
        <BrandMark variant="pro" className="workshop-emblem" />
        <span className="bjm-brand-label">
          {workshop.shortName.split(/\s+/).map((word, index) => (
            <span className="bjm-brand-word" key={index}>{word}</span>
          ))}
        </span>
      </a>
      <button
        type="button"
        className="bjm-toggle"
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

export default function Navbar({ workshop, liveStatus }) {
  const menu = useRef(null)
  const list = useRef(null)
  const transitionSeqRef = useRef(0)
  const [expanded, setExpanded] = useState(false)
  const [activeId, setActiveId] = useState('beranda')
  const [hoveredId, setHoveredId] = useState(null)

  function commitMenu(show, destination) {
    const dialog = menu.current
    if (!dialog) return
    cancelSmoothScroll()
    if (show) {
      const current = measureActiveSection()
      setActiveId(current)
      setHoveredId(null)
      if (!dialog.open) dialog.showModal()
      dialog.querySelector('.bjm-toggle')?.focus({ preventScroll: true })
    } else {
      if (dialog.open) dialog.close()
      if (destination) morphNavigate(destination, {
        duration: 0,
        updateHash: true,
        onAfterCommit: () => window.dispatchEvent(new Event('bjm:menu-landed')),
      })
      else {
        document.querySelector('.bjm-nav > .bjm-bar .bjm-toggle')?.focus({ preventScroll: true })
      }
    }
    setExpanded(show)
  }

  // Capture only the viewport. Scaling the live page would move sticky/fixed layers.
  function toggleMenu(show, destination) {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      commitMenu(show, destination)
      return
    }
    const root = document.documentElement
    const direction = show ? 'open' : 'close'
    const seq = ++transitionSeqRef.current
    delete root.dataset.sectionJump
    delete root.dataset.sectionJumpToken
    root.dataset.menuMotion = direction
    const transition = document.startViewTransition(() => {
      flushSync(() => commitMenu(show, destination))
    })
    const clearMotion = () => {
      if (transitionSeqRef.current === seq && root.dataset.menuMotion === direction) {
        delete root.dataset.menuMotion
      }
    }
    transition.finished.then(clearMotion, clearMotion)
  }

  function close(event) {
    const hash = event.currentTarget.hash
    if (hash && (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) return
    event.preventDefault()
    if (hash) setActiveId(hash.slice(1))
    toggleMenu(false, hash)
  }

  const highlightTarget = hoveredId ?? activeId
  useLayoutEffect(() => {
    if (!expanded) return
    const ul = list.current
    const link = ul.querySelector('[data-highlighted]')
    if (!link) return
    const measure = () => {
      ul.style.setProperty('--row-x', link.offsetLeft + 'px')
      ul.style.setProperty('--row-y', link.offsetTop + 'px')
      ul.style.setProperty('--row-w', link.offsetWidth + 'px')
      ul.style.setProperty('--row-h', link.offsetHeight + 'px')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ul)
    observer.observe(link)
    return () => observer.disconnect()
  }, [expanded, highlightTarget])

  return (
    <header className="bjm-nav">
      <MenuBar
        workshop={workshop}
        onToggle={() => toggleMenu(true)}
        onHomeClick={handleMorphAnchorClick}
        expanded={expanded}
      />
      <dialog
        id="bjm-menu"
        ref={menu}
        aria-label="Navigasi bengkel"
        onCancel={close}
        onClose={() => setExpanded(false)}
      >
        <MenuBar
          workshop={workshop}
          onToggle={close}
          onHomeClick={close}
          inside
          expanded={expanded}
        />
        <nav aria-label="Bagian halaman">
          <ul ref={list} onMouseLeave={() => setHoveredId(null)}>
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
                    {title}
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
