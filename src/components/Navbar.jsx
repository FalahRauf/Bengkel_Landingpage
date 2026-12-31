import { usePanelMotion } from '../utils/usePanelMotion.js'
import { useLayoutEffect, useRef, useState } from 'react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import BrandMark from './BrandMark'
import './navbar.css'

const links = [
  ['beranda', 'Beranda', 'Beranda'],
  ['tentang-bengkel', 'Tentang Bengkel', 'Profil'],
  ['galeri-bengkel', 'Galeri Bengkel', 'Galeri'],
  ['anatomi', 'Anatomi motor', 'Anatomi'],
  ['cek-oli', 'Perawatan berkala', 'Perawatan'],
  ['estimasi', 'Estimasi servis', 'Estimasi'],
  ['info-bengkel', 'Lokasi bengkel', 'Lokasi'],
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
      if (el.getBoundingClientRect().top > probeY) continue
      if (galeriP >= 0.94) {
        current = 'anatomi'
      } else if (!stage || stage.style.visibility !== 'hidden') {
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

function Tire() {
  return (
    <svg className="bjm-tire" viewBox="-20 -20 40 40" aria-hidden="true">
      <circle r="19" fill="#131a19" stroke="#f4eada" strokeWidth="1" />
      <circle r="16.5" fill="none" stroke="#49514e" strokeWidth="3" strokeDasharray="2 2.32" />
      <circle r="12" stroke="var(--peach)" strokeWidth="2" fill="#263230" />
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} transform={`rotate(${i * 72})`} d="M-2 0 -1 -11 3 -11 1 0Z" fill="var(--paper)" />
      ))}
      <circle r="4" fill="var(--peach)" stroke="#131a19" strokeWidth="1.5" />
      <circle r="1.6" fill="#131a19" />
      <path d="M-4 -16 Q0 -17 4 -16" stroke="var(--peach)" strokeWidth="3" fill="none" />
    </svg>
  )
}

export default function Navbar({ workshop }) {
  const track = useRef(null)
  const toggle = useRef(null)
  const closeTimer = useRef(null)
  const [open, setOpen] = useState(false)
  usePanelMotion(track, open, true)
  const [active, setActive] = useState('beranda')
  const [destination, setDestination] = useState(null)
  const selected = destination ?? active

  useLayoutEffect(() => {
    if (!open) return
    const closeOutside = event => {
      if (!track.current.contains(event.target)) setOpen(false)
    }
    const escape = event => {
      if (event.key === 'Escape') {
        setOpen(false)
        toggle.current.focus({ preventScroll: true })
      }
    }
    const close = () => setOpen(false)
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', escape)
    const mobile = matchMedia('(max-width: 700px)')
    mobile.addEventListener('change', close)
    return () => {
      clearTimeout(closeTimer.current)
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', escape)
      mobile.removeEventListener('change', close)
    }
  }, [open])

  function navigate(event) {
    const id = event.currentTarget.hash.slice(1)
    const indexOf = section => links.findIndex(([key]) => key === section)
    const distance = Math.abs(indexOf(id) - indexOf(active))
    const finish = () => {
      setActive(measureActiveSection())
      setDestination(null)
    }
    handleMorphAnchorClick(event, {
      updateHash: true,
      viewTransition: false,
      duration: 850 + distance * 110,
      onBeforeCommit: () => {
        setDestination(id)
        if (open) {
          clearTimeout(closeTimer.current)
          if (id === selected || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setOpen(false)
          } else {
            // Let the wheel land before folding the list back into the button.
            closeTimer.current = setTimeout(() => setOpen(false), 420)
          }
        }
      },
      onAfterCommit: finish,
      onCancel: finish,
    })
  }

  useLayoutEffect(() => {
    let frame
    const sync = () => {
      frame = null
      setActive(measureActiveSection())
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync)
    }
    sync()
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  useLayoutEffect(() => {
    const bar = track.current
    const mobile = matchMedia('(max-width: 700px)')
    const measure = () => {
      if (mobile.matches) return
      const link = bar.querySelector('[data-selected]')
      const center = link.offsetLeft + link.offsetWidth / 2
      const previous = parseFloat(bar.style.getPropertyValue('--center'))
      if (Number.isFinite(previous) && previous !== center) {
        const travel = Math.abs(center - previous) / bar.offsetWidth
        bar.style.setProperty('--roll-time', (720 + travel * 650) + 'ms')
      }
      // Use the untransformed diameter so a resize mid-roll keeps the same gearing.
      const diameter = parseFloat(getComputedStyle(bar).getPropertyValue('--diameter'))
      bar.style.setProperty('--center', center + 'px')
      bar.style.setProperty('--width', link.offsetWidth + 'px')
      bar.style.setProperty('--turn', (center * 2 / diameter) + 'rad')
    }
    const observer = new ResizeObserver(measure)
    const watch = () => {
      observer.disconnect()
      if (mobile.matches) return
      measure()
      observer.observe(bar)
      for (const link of bar.querySelectorAll('a')) observer.observe(link)
    }
    watch()
    mobile.addEventListener('change', watch)
    return () => {
      mobile.removeEventListener('change', watch)
      observer.disconnect()
    }
  }, [selected])

  return (
    <header className="bjm-nav">
      <div className="bjm-bar">
        <a className="bjm-home" aria-label={workshop.shortName} href="#beranda" onClick={navigate}>
          <BrandMark variant="pro" className="workshop-emblem" />
          <span className="bjm-brand-label">
            {workshop.shortName.split(/\s+/).map((word, index) => (
              <span className="bjm-brand-word" key={index}>{word}</span>
            ))}
          </span>
        </a>
        <a className="bjm-mobile-home" href="#beranda" aria-label={'Beranda ' + workshop.shortName} onClick={navigate}>
          <BrandMark className="bjm-mobile-mark" />
        </a>
        <div className="bjm-menu-shadow">
          <nav className="bjm-track" ref={track} aria-label="Bagian halaman" data-open={open}
            style={{ '--link-count': links.length, '--row': links.findIndex(([id]) => id === selected) }}>
            <span className="bjm-menu-title" aria-hidden="true">Menu</span>
            <button className="bjm-menu-button" ref={toggle} type="button"
              aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open}
              aria-controls="bjm-links" onClick={() => setOpen(value => !value)}>
              <span /><span />
            </button>
            <span className="bjm-rail" aria-hidden="true"><span className="bjm-pill" /></span>
            <Tire />
            <div id="bjm-links">
              <span className="bjm-hop" aria-hidden="true"><Tire key={selected} /></span>
              {links.map(([id, title, label]) => (
                <a key={id} href={'#' + id} aria-label={title}
                  aria-current={active === id ? 'location' : undefined}
                  data-selected={selected === id || undefined}
                  onClick={navigate}>
                  {label}
                </a>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}
