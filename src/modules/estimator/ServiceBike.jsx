import { useEffect, useRef, useState } from 'react'

export default function ServiceBike({ model, group, entries }) {
  const canvas = useRef(null)
  const viewer = useRef(null)
  const dragX = useRef(null)
  const [ready, setReady] = useState(false)
  const ids = entries.map(({svc}) => svc.id).join(',')
  const [nearby, setNearby] = useState(false)
  const [loading, setLoading] = useState(false)
  const code = model.thumb?.match(/(\d+)-480/)?.[1] || (group === 'matic' ? '01' : '07')
  const selected = useRef([])
  useEffect(() => {
    selected.current = ids.split(',').filter(Boolean)
    viewer.current?.select(selected.current)
  }, [ids])

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      viewer.current?.setVisible(entry.isIntersecting)
      setNearby(entry.isIntersecting)
    }, {rootMargin:'180px'})
    observer.observe(canvas.current)
    return () => {
      observer.disconnect()
      viewer.current?.dispose()
      viewer.current = null
    }
  }, [])

  useEffect(() => {
    if (!nearby) return
    const controller = new AbortController()
    const {signal} = controller
    async function update() {
      try {
        if (!viewer.current) {
          const {createServiceBike} = await import('./serviceBikeScene.js')
          if (signal.aborted) return
          viewer.current = createServiceBike(canvas.current)
          viewer.current.select(selected.current)
        }
        await viewer.current.change(code, signal)
        if (!signal.aborted) setReady(true)
      } catch (error) {
        if (!signal.aborted) {
          console.warn('Menggunakan gambar motor statis', error)
          setReady(false)
        }
      } finally {
        if (!signal.aborted) setLoading(false)
      }
    }
    setLoading(true)
    update()
    return () => {
      controller.abort()
      viewer.current?.cancelTransition()
    }
  }, [code, nearby])

  return (
    <div className="service-bike" aria-busy={loading}>
      {!ready && <img src={model.thumb || '/anatomy/collection/' + code + '-480.webp'} alt="" />}
      <canvas ref={canvas} style={{visibility:ready ? 'visible' : 'hidden'}} tabIndex={ready ? 0 : -1} role="img"
        aria-label={'Ilustrasi ' + (model.isOther ? group : model.label) + '. Geser atau tekan panah kiri dan kanan untuk memutar.'}
        onPointerDown={e => {
          dragX.current = e.clientX
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e => {
          if (dragX.current == null) return
          viewer.current?.rotate((e.clientX - dragX.current) * .012)
          dragX.current = e.clientX
        }}
        onLostPointerCapture={() => { dragX.current = null }}
        onKeyDown={e => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          e.preventDefault()
          viewer.current?.rotate(e.key === 'ArrowLeft' ? -.22 : .22)
        }} />
      {loading && <span className="service-bike-loading" role="status">Memuat {model.label}…</span>}
      {model.isOther && <small>Ilustrasi motor {group}</small>}
    </div>
  )
}
