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
    const spin = shell.querySelector('.bjm-loader-rotor').getAnimations()[0]
    let aligned = !spin
    function reveal() {
      if (cancelled || shell.dataset.phase) return
      shell.dataset.phase = 'revealing'
      delete root.dataset.bjmLoading
      clearTimeout(window.__bjmBootFailsafe)
      clearTimeout(revealTimer)
      removeTimer = window.setTimeout(() => shell.remove(), 820)
    }
    function onReady() {
      ready = true
      if (aligned) reveal()
    }
    spin?.finished.then(() => {
      aligned = true
      if (ready) reveal()
    }, reveal)
    window.addEventListener('bjm:bench-ready', onReady)
    if (ready && aligned) reveal()
    revealTimer = window.setTimeout(reveal, 5100)
    return () => {
      cancelled = true
      clearTimeout(revealTimer)
      clearTimeout(removeTimer)
      window.removeEventListener('bjm:bench-ready', onReady)
    }
  }, [])
  return null
}
