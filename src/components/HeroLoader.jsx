import { useEffect } from 'react'

export default function HeroLoader() {
  useEffect(() => {
    const shell = document.getElementById('bjm-boot-loader')
    const root = document.documentElement
    if (!shell || !root.dataset.bjmLoading) {
      shell?.remove()
      return
    }

    let cancelled = false
    let revealTimer
    let removeTimer
    let ready = !!document.querySelector('.bench-render[data-ready], .bench-render[data-fallback]')
    const rotor = shell.querySelector('.bjm-loader-rotor')
    const spin = rotor.getAnimations().find(animation => animation.animationName === 'bjm-rotor-spin')
    let aligned = !spin
    function reveal() {
      if (cancelled || shell.dataset.phase) return
      shell.dataset.phase = 'revealing'
      delete root.dataset.bjmLoading
      clearTimeout(window.__bjmBootFailsafe)
      clearTimeout(revealTimer)
      removeTimer = window.setTimeout(() => shell.remove(), 820)
    }
    function finishJoin() {
      // On a slow first visit the metal may start appearing late. Let that
      // transition finish before uncovering the tools and enabling interaction.
      clearTimeout(revealTimer)
      if (!shell.dataset.joining && document.querySelector('.bench-render[data-ready]')) {
        shell.dataset.joining = 'true'
      }
      const fade = rotor.getAnimations().find(animation => animation.transitionProperty === 'opacity')
      if (fade) fade.finished.then(reveal, reveal)
      else reveal()
    }
    function onReady() {
      ready = true
      if (aligned) finishJoin()
    }
    spin?.finished.then(() => {
      aligned = true
      if (ready && !cancelled) finishJoin()
    }, reveal)
    window.addEventListener('bjm:bench-ready', onReady)
    revealTimer = window.setTimeout(reveal, 5100)
    if (ready && aligned) finishJoin()
    return () => {
      cancelled = true
      clearTimeout(revealTimer)
      clearTimeout(removeTimer)
      window.removeEventListener('bjm:bench-ready', onReady)
    }
  }, [])
  return null
}
