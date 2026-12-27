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
        return
      }

      root.classList.add('mech-motion-on')
      let rafId = 0
      const observed = new Set()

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
        for (const id of CHAPTER_IDS) {
          const el = document.getElementById(id)
          if (!el || observed.has(el)) continue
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

        // Attach lazily-hydrated Suspense chapters as soon as they mount
        attachChapters()

        // 1. #anatomi hydraulic recession as #cek-oli rises underneath
        const anatomy = document.getElementById('anatomi')
        const oil = document.getElementById('cek-oli')
        if (anatomy && oil) {
          const oilTop = oil.getBoundingClientRect().top
          const recede = easeHydraulic(clamp((vh - oilTop) / (vh * 0.85)))
          anatomy.style.setProperty('--anatomy-recede', recede.toFixed(4))
        }

        // 2. Chapter caliper rail sweep & departing recession veil
        for (let i = 0; i < CHAPTER_IDS.length; i++) {
          const el = document.getElementById(CHAPTER_IDS[i])
          if (!el) continue
          const rect = el.getBoundingClientRect()
          const { enterProgress, recedeProgress } = computeChapterDeckMetrics({
            rectTop: rect.top,
            rectBottom: rect.bottom,
            viewportH: vh,
          })
          el.style.setProperty('--chapter-in', enterProgress.toFixed(4))

          // Only dim departing chapter when another chapter follows it (Footer handles #info-bengkel)
          const hasNextChapter = i < CHAPTER_IDS.length - 1
          el.style.setProperty('--chapter-recede', hasNextChapter ? recedeProgress.toFixed(4) : '0')

          if (rect.top < vh * 0.94) {
            revealChapter(el)
          }
        }

        // 3. Footer closing gate progress (drives top crimson rail + fallback recession)
        const footer = document.querySelector('.workshop-footer')
        if (footer) {
          const fRect = footer.getBoundingClientRect()
          const footerP = clamp((vh - fRect.top) / Math.max(1, Math.min(vh * 0.88, fRect.height)))
          footer.style.setProperty('--footer-p', footerP.toFixed(4))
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
      mo?.observe(mainEl, { childList: true, subtree: false })

      syncFrame()
      window.addEventListener('scroll', schedule, { passive: true })
      window.addEventListener('resize', schedule, { passive: true })

      cleanup = () => {
        cancelAnimationFrame(rafId)
        io.disconnect()
        mo?.disconnect()
        window.removeEventListener('scroll', schedule)
        window.removeEventListener('resize', schedule)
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
