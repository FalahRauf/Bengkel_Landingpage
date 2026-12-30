import { useEffect } from 'react'
import { clamp, computeChapterDeckMetrics, easeHydraulic } from './garageTransitions'

const CHAPTER_IDS = ['cek-oli', 'estimasi', 'info-bengkel']
const MOTION_QUERY = '(prefers-reduced-motion: no-preference)'

/**
 * Single scroll + IntersectionObserver driver for Hydraulic Lift chapter transitions:
 * - #anatomi exit recession (scales & dims inner .orb-stage while #cek-oli lifts in)
 * - #cek-oli, #estimasi, #info-bengkel top crimson-brass caliper rule + mechanical entrance lock-in
 * - #info-bengkel -> Footer closing gate progress fallback for browsers without CSS view-timeline
 *
 * Strictly zero layout-property animation, zero blur(), and zero transforms on sticky ancestors.
 */
export default function useChapterTransitions() {
  useEffect(() => {
    const mq = matchMedia(MOTION_QUERY)
    let cleanup = null

    const mount = () => {
      cleanup?.()
      cleanup = null

      const root = document.documentElement
      if (!mq.matches) {
        root.classList.remove('mech-motion-on')
        for (const id of CHAPTER_IDS) {
          const el = document.getElementById(id)
          if (!el) continue
          el.dataset.entered = 'true'
          el.style.removeProperty('--chapter-in')
          el.style.removeProperty('--chapter-recede')
        }
        const anatomy = document.getElementById('anatomi')
        anatomy?.style.removeProperty('--anatomy-recede')
        const oil = document.getElementById('cek-oli')
        oil?.style.removeProperty('--oil-recede')
        oil?.style.removeProperty('--oil-section-height')
        const info = document.getElementById('info-bengkel')
        info?.style.removeProperty('--footer-p')
        info?.style.removeProperty('--footer-map-clip')
        return
      }

      root.classList.add('mech-motion-on')
      let rafId = 0
      const observed = new Set()
      const chapterEls = new Map()
      const lastVars = new Map()
      let anatomyEl = document.getElementById('anatomi')
      let oilEl = document.getElementById('cek-oli')
      let estEl = document.getElementById('estimasi')
      let footerEl = document.querySelector('.workshop-footer')
      let observedOilEl = null

      const syncOilHeight = (el) => {
        if (!el) return
        const h = Math.ceil(el.getBoundingClientRect().height || el.offsetHeight || window.innerHeight || 900)
        el.style.setProperty('--oil-section-height', `${h}px`)
      }

      const oilResizeObserver =
        typeof ResizeObserver !== 'undefined'
          ? new ResizeObserver(([entry]) => {
              if (!entry?.target) return
              const h = Math.ceil(entry.target.getBoundingClientRect().height || entry.contentRect.height)
              entry.target.style.setProperty('--oil-section-height', `${h}px`)
            })
          : null

      const setVar = (el, key, value) => {
        if (!el) return
        let bag = lastVars.get(el)
        if (!bag) {
          bag = Object.create(null)
          lastVars.set(el, bag)
        }
        if (bag[key] === value) return
        bag[key] = value
        el.style.setProperty(key, value)
      }

      const revealChapter = (el) => {
        if (!el || el.dataset.entered === 'true') return
        el.dataset.entered = 'true'
      }

      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.92) {
              revealChapter(entry.target)
              io.unobserve(entry.target)
            }
          }
        },
        { rootMargin: '0px 0px -6% 0px', threshold: 0.01 }
      )

      const attachChapters = () => {
        anatomyEl = document.getElementById('anatomi')
        oilEl = document.getElementById('cek-oli')
        estEl = document.getElementById('estimasi')
        footerEl = document.querySelector('.workshop-footer')
        if (oilEl && oilEl !== observedOilEl) {
          if (observedOilEl) oilResizeObserver?.unobserve(observedOilEl)
          observedOilEl = oilEl
          syncOilHeight(oilEl)
          oilResizeObserver?.observe(oilEl)
        }
        for (const id of CHAPTER_IDS) {
          const el = document.getElementById(id)
          if (!el) continue
          chapterEls.set(id, el)
          if (observed.has(el)) continue
          observed.add(el)
          const rect = el.getBoundingClientRect()
          if (rect.top < window.innerHeight * 0.94) {
            revealChapter(el)
          } else {
            io.observe(el)
          }
        }
      }

      const syncFrame = () => {
        rafId = 0
        const vh = window.innerHeight || 900

        // Re-resolve any node replaced after React.lazy Suspense hydration
        if (!anatomyEl?.isConnected) anatomyEl = document.getElementById('anatomi')
        if (!oilEl?.isConnected) {
          oilEl = document.getElementById('cek-oli')
          if (oilEl && oilEl !== observedOilEl) {
            if (observedOilEl) oilResizeObserver?.unobserve(observedOilEl)
            observedOilEl = oilEl
            syncOilHeight(oilEl)
            oilResizeObserver?.observe(oilEl)
          }
        }
        if (!estEl?.isConnected) estEl = document.getElementById('estimasi')
        if (!footerEl?.isConnected) footerEl = document.querySelector('.workshop-footer')

        // 1. #anatomi hydraulic recession as #cek-oli rises over it (Footer-style nimpa)
        if (anatomyEl && oilEl) {
          const oilTop = oilEl.getBoundingClientRect().top
          const recede = easeHydraulic(clamp((vh - oilTop) / Math.max(1, vh)))
          setVar(anatomyEl, '--anatomy-recede', recede.toFixed(4))
        }

        // 1b. #cek-oli curtain recession as #estimasi glides up over it (Footer-style nimpa)
        if (oilEl && estEl) {
          const estTop = estEl.getBoundingClientRect().top
          const oilRecede = easeHydraulic(clamp((vh - estTop) / Math.max(1, vh)))
          setVar(oilEl, '--oil-recede', oilRecede.toFixed(4))
        } else if (oilEl) {
          setVar(oilEl, '--oil-recede', '0')
        }

        // 2. Chapter caliper rail sweep & departing recession veil
        for (let i = 0; i < CHAPTER_IDS.length; i++) {
          const id = CHAPTER_IDS[i]
          let el = chapterEls.get(id)
          if (!el?.isConnected) {
            el = document.getElementById(id)
            if (el) {
              chapterEls.set(id, el)
              if (!observed.has(el)) {
                observed.add(el)
                io.observe(el)
              }
            }
          }
          if (!el) continue
          const rect = el.getBoundingClientRect()
          const { enterProgress, recedeProgress } = computeChapterDeckMetrics({
            rectTop: rect.top,
            rectBottom: rect.bottom,
            viewportH: vh,
          })
          setVar(el, '--chapter-in', enterProgress.toFixed(4))

          // Only dim departing chapter when another chapter follows it (Footer handles #info-bengkel)
          const hasNextChapter = i < CHAPTER_IDS.length - 1
          setVar(el, '--chapter-recede', hasNextChapter ? recedeProgress.toFixed(4) : '0')

          if (rect.top < vh * 0.96) {
            revealChapter(el)
          }
        }

        // 3. Footer closing gate progress (drives top crimson rail + #info-bengkel recession & iframe clip)
        if (footerEl) {
          let infoEl = chapterEls.get('info-bengkel')
          if (!infoEl?.isConnected) infoEl = document.getElementById('info-bengkel')
          const fRect = footerEl.getBoundingClientRect()
          // Measure untransformed .visit-layout so shifting .visit-map-card cannot oscillate overlap state.
          const visitLayout = infoEl?.querySelector('.visit-layout') || infoEl?.querySelector('.visit-map-card')
          const mapBottom = visitLayout && fRect.top < vh ? visitLayout.getBoundingClientRect().bottom : null

          const footerP = clamp((vh - fRect.top) / Math.max(1, Math.min(vh * 0.88, fRect.height)))
          const footerPStr = footerP.toFixed(4)
          setVar(footerEl, '--footer-p', footerPStr)

          if (infoEl) {
            setVar(infoEl, '--footer-p', footerPStr)
            if (mapBottom !== null) {
              const coverPx = Math.max(0, Math.ceil(mapBottom - fRect.top + 2))
              setVar(infoEl, '--footer-map-clip', `${coverPx}px`)
              if (coverPx > 0) {
                if (infoEl.dataset.footerOverlap !== 'on') infoEl.dataset.footerOverlap = 'on'
              } else if (infoEl.dataset.footerOverlap) {
                delete infoEl.dataset.footerOverlap
              }
            } else {
              setVar(infoEl, '--footer-map-clip', '0px')
              if (infoEl.dataset.footerOverlap) delete infoEl.dataset.footerOverlap
            }
          }
        }
      }

      const schedule = () => {
        if (!rafId) rafId = requestAnimationFrame(syncFrame)
      }

      // Watch <main> for lazy Suspense chapters mounting into the DOM
      const mainEl = document.getElementById('main')
      const mo = mainEl
        ? new MutationObserver(() => {
            attachChapters()
            schedule()
          })
        : null
      mo?.observe(mainEl, { childList: true })

      attachChapters()
      syncFrame()
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule, { passive: true })
      window.addEventListener('bjm:menu-landed', syncFrame)

      cleanup = () => {
        cancelAnimationFrame(rafId)
        io.disconnect()
        mo?.disconnect()
        oilResizeObserver?.disconnect()
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', schedule)
        window.removeEventListener('bjm:menu-landed', syncFrame)
        if (observedOilEl) {
          observedOilEl.style.removeProperty('--oil-recede')
          observedOilEl.style.removeProperty('--oil-section-height')
        }
        let infoEl = chapterEls.get('info-bengkel')
        if (!infoEl?.isConnected) infoEl = document.getElementById('info-bengkel')
        infoEl?.style.removeProperty('--footer-p')
        infoEl?.style.removeProperty('--footer-map-clip')
        if (infoEl?.dataset.footerOverlap) delete infoEl.dataset.footerOverlap
        root.classList.remove('mech-motion-on')
      }
    }

    mount()
    mq.addEventListener('change', mount)
    return () => {
      mq.removeEventListener('change', mount)
      cleanup?.()
    }
  }, [])
}
