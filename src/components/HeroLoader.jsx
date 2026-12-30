import { useEffect } from 'react'
import { morphNavigate } from '../utils/morphNavigate'

export default function HeroLoader() {
  useEffect(() => {
    const shell = document.getElementById('bjm-boot-loader')
    const root = document.documentElement
    let destination = location.hash && location.hash !== '#beranda' ? location.hash : ''
    if (!shell || !root.dataset.bjmLoading) {
      delete root.dataset.bjmLoading
      clearTimeout(window.__bjmBootFailsafe)
      shell?.remove()
      if (destination) {
        morphNavigate(destination, {
          duration: 0,
          onAfterCommit: () => window.dispatchEvent(new Event('bjm:menu-landed')),
        })
      }
      return
    }

    let cancelled = false
    let revealTimer
    let removeTimer
    let ready = !!document.querySelector('.bench-render[data-ready], .bench-render[data-fallback]')
    const rotor = shell.querySelector('.bjm-loader-rotor')
    const spin = rotor?.getAnimations?.().find(animation => animation.animationName === 'bjm-rotor-spin')
    const reducedQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
    let aligned = !spin
    function detachListeners() {
      window.removeEventListener('bjm:bench-ready', onReady)
      window.removeEventListener('hashchange', onHashChange)
      reducedQuery?.removeEventListener?.('change', onMotionChange)
    }
    function reveal() {
      if (cancelled || shell.dataset.phase) return
      shell.dataset.phase = 'revealing'
      detachListeners()
      delete root.dataset.bjmLoading
      clearTimeout(window.__bjmBootFailsafe)
      clearTimeout(revealTimer)
      try {
        if (destination) morphNavigate(destination, {
          duration: 0,
          onAfterCommit: () => window.dispatchEvent(new Event('bjm:menu-landed')),
        })
      } finally {
        removeTimer = window.setTimeout(() => shell.remove(), 820)
      }
    }
    function finishJoin() {
      // A section link can leave the WebGL hero offscreen and its renderer idle.
      if (destination) {
        reveal()
        return
      }
      // On a slow first visit the metal may start appearing late. Let that
      // transition finish before uncovering the tools and enabling interaction.
      clearTimeout(revealTimer)
      if (!shell.dataset.joining && document.querySelector('.bench-render[data-ready]')) {
        shell.dataset.joining = 'true'
      }
      const fade = rotor?.getAnimations?.().find(animation => animation.transitionProperty === 'opacity')
      if (fade) {
        // Keep a bounded fallback timer in case the compositor pauses the opacity transition.
        revealTimer = window.setTimeout(reveal, 1600)
        fade.finished.then(reveal, reveal)
      } else {
        reveal()
      }
    }
    function onReady() {
      ready = true
      if (aligned) finishJoin()
    }
    function onHashChange() {
      if (location.hash && location.hash !== '#beranda') {
        destination = location.hash
        reveal()
      }
    }
    function onMotionChange(e) {
      if (e.matches) reveal()
    }
    if (reducedQuery?.matches) {
      reveal()
      return
    }
    spin?.finished.then(() => {
      aligned = true
      if (!cancelled && (ready || destination)) finishJoin()
    }, reveal)
    window.addEventListener('bjm:bench-ready', onReady)
    window.addEventListener('hashchange', onHashChange)
    reducedQuery?.addEventListener?.('change', onMotionChange)
    revealTimer = window.setTimeout(reveal, 5100)
    if ((ready || destination) && aligned) finishJoin()
    return () => {
      cancelled = true
      clearTimeout(revealTimer)
      clearTimeout(removeTimer)
      detachListeners()
    }
  }, [])
  return null
}
