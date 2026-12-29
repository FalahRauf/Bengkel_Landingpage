import { useEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import './workbench.css'

export default function Workbench({ workshop, status, motion }) {
  const mount = useRef(null)
  useEffect(() => {
    const host = mount.current
    const layer = host.parentElement
    let cancelled = false,
      dispose
    layer.removeAttribute('style')
    layer.inert = false
    layer.querySelector('.bench-copy').inert = false
    const hours = layer.querySelector('.bench-hours')
    if (hours) hours.inert = false
    if (!motion) return
    const photo = new Image()
    photo.src = '/tur/bench.webp'
    const fallback = () => {
      const travel = -layer.closest('.tour').getBoundingClientRect().top / host.clientHeight
      layer.style.opacity = Math.max(0, 1 - travel / 1.25)
      layer.style.setProperty('--bench-lift', Math.min(1, Math.max(0, travel / 0.72)).toFixed(4))
      layer.inert = travel > 1
      layer.style.visibility = travel >= 1.25 ? 'hidden' : 'visible'
    }
    fallback()
    window.addEventListener('scroll', fallback)
    Promise.all([import('./benchScene'), photo.decode()])
      .then(([{ setupBench }]) => {
        if (cancelled) return
        dispose = setupBench(host, photo)
        window.removeEventListener('scroll', fallback)
      })
      .catch((error) => console.warn('WebGL fallback', error))
    return () => {
      cancelled = true
      window.removeEventListener('scroll', fallback)
      dispose?.()
    }
  }, [motion])

  const handleSignMove = (e) => {
    if (!motion || e.pointerType === 'touch') return
    const el = e.currentTarget
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    el.style.setProperty('--tilt-rx', `${(-ny * 20).toFixed(2)}deg`)
    el.style.setProperty('--tilt-ry', `${(nx * 24).toFixed(2)}deg`)
    el.style.setProperty('--glare-x', `${((nx + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-y', `${((ny + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--glare-o', '1')
    el.dataset.tilting = 'true'
  }

  const handleSignLeave = (e) => {
    const el = e.currentTarget
    el.style.setProperty('--tilt-rx', '0deg')
    el.style.setProperty('--tilt-ry', '0deg')
    el.style.setProperty('--glare-o', '0')
    delete el.dataset.tilting
  }

  return (
    <div className="bench">
      <div className="bench-render" ref={mount} aria-hidden="true" />
      <div className="bench-copy">
        <div className="bench-name">
          <p>
            {workshop.area}
            {workshop.isSampleData && ' / Demo'}
          </p>
          <h1 aria-label={workshop.shortName}>
            {workshop.shortName.split(' ').map((word) => (
              <span key={word}>{word} </span>
            ))}
          </h1>
        </div>
        <div className="bench-action">
          <p>Motor susah hidup atau rem mulai berdecit?</p>
          <a href="#estimasi" onClick={handleMorphAnchorClick}>
            Cek biaya servis <ArrowUpRight />
          </a>
        </div>
      </div>
      <div className="bench-hours">
        <a
          href="#info-bengkel"
          onClick={handleMorphAnchorClick}
          onPointerMove={handleSignMove}
          onPointerLeave={handleSignLeave}
          onPointerCancel={handleSignLeave}
          className="bench-sign"
          data-open={status.isOpen}
          aria-label={`${status.label}. ${status.detail}. Lihat jam buka dan lokasi bengkel.`}
        >
          <span className="bench-sign-face">
            <span className="bench-sign-rivets" aria-hidden="true" />
            <strong className="bench-sign-word">
              <span className="bench-sign-dot" aria-hidden="true" />
              {status.isOpen ? 'OPEN' : 'CLOSED'}
            </strong>
            <span className="bench-sign-detail">{status.detail}</span>
          </span>
        </a>
      </div>
    </div>
  )
}
