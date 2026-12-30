import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.warn('Section ErrorBoundary caught:', error)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    if (this.props.fallback !== undefined) return this.props.fallback
    return (
      <section
        id={this.props.sectionId}
        className="flex min-h-[320px] flex-col items-center justify-center gap-3 bg-[var(--sheet)] px-6 py-16 text-center text-[var(--pine)]"
      >
        <p className="text-sm font-semibold">
          {this.props.message || 'Bagian ini gagal dimuat.'}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[var(--pine)]/25 bg-[var(--pine)] px-5 py-2 text-xs font-semibold text-[var(--paper)]"
        >
          Muat ulang halaman
        </button>
      </section>
    )
  }
}
