import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import MovingName from './MovingName'
import BrandMark from './BrandMark'
import './navbar.css'

const links = [
  ['beranda', 'Beranda'],
  ['tentang-bengkel', 'Tentang bengkel'],
  ['anatomi', 'Anatomi motor'],
  ['cek-oli', 'Perawatan berkala'],
  ['estimasi', 'Estimasi servis'],
  ['info-bengkel', 'Info bengkel'],
]

function ContactLinks({ workshop, glass = false }) {
  return (
    <div className={glass ? 'bjm-contacts lg-nav-capsule' : 'bjm-contacts'} data-liquid-glass={glass ? '' : undefined}>
      <a href={'https://wa.me/' + workshop.whatsappNumber} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp bengkel">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3.7 16.9A9.6 9.6 0 1 1 7.2 20.4L2 22z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round"/>
          <path fill="currentColor" d="M8.5 6.7c-.6 0-1.8 1.1-1.8 2.7 0 2.4 3.7 7.5 8.4 8 1.4.1 3-1.1 2.9-2.5 0-.4-2.7-1.7-3-1.7-.4 0-1.1 1.3-1.5 1.3-.8 0-3.5-2.2-3.7-3.2-.1-.4 1.1-1.2 1-1.7l-1-2.5c-.2-.4-.6-.4-1.3-.4z"/>
        </svg>
      </a>
      <a href={workshop.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Lokasi di Google Maps">
        <MapPin size={19} />
      </a>
    </div>
  )
}

function MenuBar({ workshop, onToggle, inside = false, expanded }) {
  return (
    <div className="bjm-bar">
      <ContactLinks workshop={workshop} glass={inside} />
      {inside ? <a className="bjm-home" href="#beranda" aria-label={workshop.brandName} onClick={inside ? onToggle : undefined}>
        <BrandMark />
      </a> : <MovingName workshop={workshop} />}
      <button
        className={inside ? "bjm-toggle lg-nav-capsule" : "bjm-toggle"}
        data-liquid-glass={inside ? "" : undefined}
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
  const [expanded, setExpanded] = useState(false)
  const transition = useRef(null)

  useEffect(() => {
    const header = navRef.current
    if (!header) return
    let rafId = 0
    let lastTone = 'dark'
    let beranda = document.getElementById('beranda')
    let story = document.getElementById('tentang-bengkel')
    let anatomi = document.getElementById('anatomi')
    let cekOli = document.getElementById('cek-oli')

    const syncTone = () => {
      rafId = 0
      if (!beranda?.isConnected) beranda = document.getElementById('beranda')
      if (!story?.isConnected) story = document.getElementById('tentang-bengkel')
      if (!anatomi?.isConnected) anatomi = document.getElementById('anatomi')
      if (!cekOli?.isConnected) cekOli = document.getElementById('cek-oli')

      const probeY = 38
      let tone = 'light'
      if (
        beranda &&
        beranda.getBoundingClientRect().bottom > probeY &&
        beranda.dataset.shutterClear !== 'yes'
      ) {
        tone = 'dark'
      } else if (anatomi) {
        const aRect = anatomi.getBoundingClientRect()
        const storyCleared =
          !story ||
          story.dataset.bayOpen === 'yes' ||
          story.getBoundingClientRect().bottom <= probeY
        const oilBelow = !cekOli || cekOli.getBoundingClientRect().top > probeY
        if (aRect.top <= probeY && aRect.bottom > probeY && storyCleared && oilBelow) {
          tone = 'dark'
        }
      }

      if (tone !== lastTone) {
        lastTone = tone
        header.dataset.tone = tone
      }
    }

    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(syncTone)
    }

    const mo = new MutationObserver(schedule)
    if (beranda) mo.observe(beranda, { attributes: true, attributeFilter: ['data-shutter-clear'] })
    if (story) mo.observe(story, { attributes: true, attributeFilter: ['data-bay-open'] })

    syncTone()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      mo.disconnect()
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  function toggleMenu(show, destination) {
    const dialog = menu.current
    const update = () => {
      if (show) {
        dialog.showModal()
        dialog.querySelector('.bjm-toggle').focus({ preventScroll: true })
      } else {
        dialog.close()
        if (destination) {
          const target = document.getElementById(destination.slice(1))
          if (location.hash !== destination) history.pushState(null, '', destination)
          target?.scrollIntoView({ behavior: 'instant' })
        }
      }
      setExpanded(show)
    }

    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }

    // Capture the visible viewport, including sticky sections, without scaling the scroll container.
    transition.current?.skipTransition()
    const root = document.documentElement
    root.dataset.menuZoom = show ? 'out' : 'in'
    const zoom = document.startViewTransition(update)
    transition.current = zoom
    zoom.updateCallbackDone?.catch(() => {})
    zoom.finished
      .finally(() => {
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
    toggleMenu(false, hash)
  }

  return (
    <header ref={navRef} className="bjm-nav" data-tone="dark">
      <MenuBar workshop={workshop} onToggle={() => toggleMenu(true)} expanded={expanded} />
      <dialog id="bjm-menu" ref={menu} aria-label="Navigasi bengkel" onCancel={close} onPointerMove={followPointer}>
        <div className="bjm-art"><BrandMark className="bjm-watermark" /></div>
        <MenuBar workshop={workshop} onToggle={close} inside expanded={expanded} />
        <nav aria-label="Bagian halaman">
          <ul>
            {links.map(([id, title]) => (
              <li key={id}>
                <a href={'#' + id} onClick={close} aria-label={title}>
                  {Array.from(title, (letter, i) => (
                    <span key={i} style={{ transitionDelay: i * 20 + 'ms' }} aria-hidden="true">{letter}</span>
                  ))}
                </a>
              </li>
            ))}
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
