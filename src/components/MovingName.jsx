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
    let frame, progress, layout, distance, scale

    function paint() {
      frame = 0
      const goal = reduce.matches ? Number(scrollY>40) : Math.min(1,Math.max(0,scrollY/distance))
      if (progress == null || reduce.matches || Math.abs(goal-progress)<.001) progress = goal
      else {
        progress += (goal-progress)*.19
        frame = requestAnimationFrame(paint)
      }
      const t = progress*progress*(3-2*progress)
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
      distance = Math.min(250,innerHeight*.29)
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
    const observer = new ResizeObserver(measure)
    observer.observe(title)
    observer.observe(el)
    measure()
    window.addEventListener('scroll',queue,{passive:true})
    window.addEventListener('resize',measure)
    reduce.addEventListener('change',queue)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll',queue)
      window.removeEventListener('resize',measure)
      reduce.removeEventListener('change',queue)
      title.classList.remove('moving-name')
    }
  },[])

  return (
    <a ref={link} className="moving-home" href="#beranda" aria-label={workshop.brandName}>
      {workshop.shortName.split(' ').map(word=>(
        <span key={word} aria-hidden="true">{word[0]}<span>{word.slice(1)}</span></span>
      ))}
    </a>
  )
}
