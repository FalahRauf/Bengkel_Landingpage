// Reset before the browser restores scroll or the hero reads the section hash.
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  history.scrollRestoration = 'manual'
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search)
  window.scrollTo(0, 0)
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.dataset.bjmLoading = 'true'
  if (!location.hash || location.hash === '#beranda') history.scrollRestoration = 'manual'
  window.__bjmBootFailsafe = setTimeout(() => {
    document.getElementById('bjm-boot-loader')?.remove()
    delete document.documentElement.dataset.bjmLoading
  }, 7500)
}
