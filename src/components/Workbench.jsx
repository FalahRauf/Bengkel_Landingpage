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
    if (!motion) return
    const photo = new Image()
    photo.src = '/tur/bench.webp'
    const fallback = () => {
      const travel = -layer.closest('.tour').getBoundingClientRect().top / host.clientHeight
      layer.style.opacity = Math.max(0, 1 - travel / 1.25)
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
        <div className="bench-hours">
          <strong data-open={status.isOpen}>{status.label}</strong>
          <span>{status.detail}</span>
        </div>
      </div>
    </div>
  )
}
