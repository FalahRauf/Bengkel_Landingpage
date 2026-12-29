import { useLayoutEffect, useRef } from 'react'

export default function MovingName({ workshop }) {
  const link = useRef(null)

  useLayoutEffect(() => {
    const el = link.current
    const title = document.querySelector('.tour-head h1')
    if (!title) return
    const head = title.parentElement
    const words = [...title.querySelectorAll('.garage-word')]
    const letters = [...el.children]
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const tour = head.closest('.tour')
    let frame, layout, scale, doorMotion
    let disposed = false
    let progress = Number(scrollY > innerHeight)
    let returningAt = null, start = 0
    let lastT = -1

    function paint(now) {
      frame = 0
      const open = tour.classList.contains('is-open')
      if (reduce.matches || tour.classList.contains('tour-static')) {
        progress = Number(scrollY > 40)
      } else if (open) {
        // Use the door's eased timeline, even if the user stops scrolling.
        const phase = doorMotion?.effect.getComputedTiming().progress ?? 1
        progress = start + (1 - start) * Math.min(1, phase * 1.4)
        if (progress < 1) queue()
      } else if (progress > 0) {
        if (doorMotion?.playState === 'running') {
          progress = start
        } else {
          returningAt ??= now
          progress = start * Math.max(0, 1 - (now - returningAt) / 720)
        }
        if (progress > 0) queue()
      }
      const t = progress*progress*(3-2*progress)
      if (Math.abs(t - lastT) < 0.0001) return
      lastT = t
      const rest = Math.max(0,1-t*1.55)
      el.style.visibility = t===0 ? 'hidden' : 'visible'
      el.style.pointerEvents = t>.96 ? 'auto' : 'none'
      title.classList.toggle('moving-name',t>0)
      letters.forEach((letter,i)=>{
        const {x,y} = layout[i]
        letter.style.transform = `translate3d(${x*(1-t)}px,${y*(1-t)}px,0) scale(${scale+(1-scale)*t})`
        letter.lastElementChild.style.opacity = rest
        letter.lastElementChild.style.transform = `scaleX(${1-t})`
      })
    }
    function measure() {
      scale = parseFloat(getComputedStyle(title).fontSize)/parseFloat(getComputedStyle(el).fontSize)
      layout = letters.map((letter,i)=>({
        x:head.offsetLeft+title.offsetLeft+words[i].offsetLeft-el.offsetLeft-letter.offsetLeft,
        y:head.offsetTop+title.offsetTop+words[i].offsetTop-el.offsetTop-letter.offsetTop,
      }))
      queue()
    }
    function queue() {
      if (!frame) frame=requestAnimationFrame(paint)
    }
    function syncDoor() {
      start = progress
      returningAt = null
      doorMotion = head.getAnimations().find(a => a.transitionProperty === 'transform')
      queue()
    }
    const state = new MutationObserver(syncDoor)
    state.observe(tour, {attributes:true, attributeFilter:['class']})
    syncDoor()
    const observer = new ResizeObserver(measure)
    observer.observe(title)
    observer.observe(el)
    measure()
    document.fonts?.ready?.then(() => {
      if (!disposed) measure()
    })
    function onScroll() {
      if (reduce.matches || tour.classList.contains('tour-static') || progress < 1 || !tour.classList.contains('is-open')) {
        queue()
      }
    }
    window.addEventListener('scroll',onScroll,{passive:true})
    window.addEventListener('resize',measure)
    reduce.addEventListener('change',queue)
    return ()=>{
      disposed = true
      state.disconnect()
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll',onScroll)
      window.removeEventListener('resize',measure)
      reduce.removeEventListener('change',queue)
      title.classList.remove('moving-name')
    }
  },[])

  return (
    <a ref={link} className="moving-home" href="#beranda" aria-label={'BJM – ' + workshop.brandName}>
      {workshop.shortName.split(' ').map(word=>(
        <span key={word} className="moving-home-letter" aria-hidden="true">{word[0]}<span>{word.slice(1)}</span></span>
      ))}
    </a>
  )
}
