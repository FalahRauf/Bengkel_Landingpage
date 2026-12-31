import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Copy, Check, X } from 'lucide-react'
import ObsidianDatePicker from './ObsidianDatePicker.jsx'
import WarmTimePicker from './WarmTimePicker.jsx'
import { lockPageScroll } from '../utils/scrollLock.js'
import {
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  formatPreferredVisitTime,
  getVisitScheduleNotice,
} from '../utils/waBrief.js'

function getTodayWib() {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
  } catch {
    const now = new Date()
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
}

function getTimeBounds(workshop) {
  const entries = Object.values(workshop?.hours || {})
  const opens = []
  const closes = []
  for (const entry of entries) {
    if (!entry) continue
    const list = Array.isArray(entry) ? entry : [entry]
    for (const s of list) {
      if (typeof s?.open === 'string' && /^\d{2}:\d{2}$/.test(s.open)) opens.push(s.open)
      if (typeof s?.close === 'string' && /^\d{2}:\d{2}$/.test(s.close)) closes.push(s.close)
    }
  }
  opens.sort()
  closes.sort()
  return {
    min: opens[0] || '08:00',
    max: closes[closes.length - 1] || '17:00',
  }
}

function isHeroCoveringViewport() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false
  const hero = document.getElementById('beranda')
  if (!hero) return false
  if (hero.dataset.shutterClear === 'yes') return false
  const rect = hero.getBoundingClientRect()
  const vh = window.innerHeight || 1
  return rect.top < vh && rect.bottom > vh * 0.5
}

export default function BriefBar({
  workshop,
  vehicleLabel,
  selectedPart,
  oilResult,
  selectedMaintenance = [],
  selectedServices,
  hasBriefBar = false,
  isOpen,
  onSetOpen,
}) {
  const [visitDate, setVisitDate] = useState('')
  const [visitTime, setVisitTime] = useState('')
  const [extraNote, setExtraNote] = useState('')
  const [copied, setCopied] = useState(false)
  const [hiddenInHero, setHiddenInHero] = useState(isHeroCoveringViewport)
  const contacts = workshop?.whatsappContacts?.length
    ? workshop.whatsappContacts
    : [
        {
          id: 'business',
          label: 'WA Bisnis',
          sublabel: 'Nomor utama bengkel',
          whatsappNumber: workshop.whatsappNumber,
          phoneDisplay: workshop.phoneDisplay,
          isPrimary: true,
        },
      ]
  const [selectedContactId, setSelectedContactId] = useState(() => contacts[0]?.id || 'business')
  const activeContact = contacts.find((c) => c.id === selectedContactId) || contacts[0]
  const closeButtonRef = useRef(null)
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)
  const wasOpenRef = useRef(false)
  const copyTimerRef = useRef(null)

  useEffect(() => () => clearTimeout(copyTimerRef.current), [])

  useEffect(() => {
    if (!hasBriefBar) {
      setHiddenInHero(isHeroCoveringViewport())
      return undefined
    }
    let rafId = 0
    const sync = () => {
      const next = isHeroCoveringViewport()
      setHiddenInHero((prev) => (prev === next ? prev : next))
    }
    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(() => {
        rafId = 0
        sync()
      })
    }
    sync()
    const heroEl = document.getElementById('beranda')
    const observer =
      heroEl && typeof MutationObserver !== 'undefined' ? new MutationObserver(sync) : null
    observer?.observe(heroEl, { attributes: true, attributeFilter: ['data-shutter-clear'] })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    window.addEventListener('bjm:menu-landed', sync)
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      observer?.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('bjm:menu-landed', sync)
    }
  }, [hasBriefBar])

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement
      closeButtonRef.current?.focus({ preventScroll: true })
    } else if (!isOpen && wasOpenRef.current) {
      const prev = previousFocusRef.current
      previousFocusRef.current = null
      if (prev && prev.isConnected && prev !== document.body && typeof prev.focus === 'function') {
        prev.focus({ preventScroll: true })
      }
    }
    wasOpenRef.current = isOpen
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    const unlockScroll = lockPageScroll('.brief-dialog-body, .odp-card')
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (event.defaultPrevented) return
        onSetOpen(false)
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      const active = document.activeElement
      if (active?.closest?.('.odp-card, .odp-backdrop, .odp-layer')) return
      const focusable = Array.from(
        dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0)
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      unlockScroll()
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onSetOpen])

  const todayWib = getTodayWib()
  const timeBounds = getTimeBounds(workshop)
  const preferredVisitTime = formatPreferredVisitTime(visitDate, visitTime)
  const visitNotice = getVisitScheduleNotice(workshop, visitDate, visitTime)

  const queuedCount =
    (selectedPart ? 1 : 0) +
    (oilResult?.valid ? 1 : 0) +
    (selectedMaintenance?.length || 0) +
    (selectedServices?.length || 0)

  const message = isOpen
    ? buildWhatsAppMessage({
        workshop,
        vehicleLabel,
        selectedPart,
        oilResult,
        selectedMaintenance,
        selectedServices,
        preferredVisitTime,
        extraNote,
      })
    : ''
  const waUrl = isOpen ? buildWhatsAppUrl(activeContact?.whatsappNumber, message) : ''

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = setTimeout(() => setCopied(false), 2500)
    } catch {
      // Clipboard fallback ignored silently
    }
  }

  if (!isOpen && !hasBriefBar) return null

  return (
    <>
      {!isOpen && hasBriefBar && (
        <button
          type="button"
          data-hero-hidden={hiddenInHero ? 'true' : 'false'}
          aria-hidden={hiddenInHero ? 'true' : undefined}
          tabIndex={hiddenInHero ? -1 : undefined}
          onClick={() => {
            if (!hiddenInHero) onSetOpen(true)
          }}
          aria-label={`Buka pesan WhatsApp (${queuedCount} item tersimpan)`}
          className={`fixed bottom-[max(18px,env(safe-area-inset-bottom))] left-[max(16px,env(safe-area-inset-left))] z-[60] inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[var(--peach)]/45 bg-[var(--pine)] px-3.5 py-2 text-xs font-semibold text-[var(--paper)] shadow-[0_10px_28px_rgba(7,20,20,0.34)] transition-[opacity,transform,background-color] duration-200 ease-out hover:bg-[#1a3333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--peach)] ${
            hiddenInHero
              ? 'pointer-events-none translate-y-2.5 scale-95 opacity-0'
              : 'pointer-events-auto translate-y-0 scale-100 opacity-100'
          }`}
        >
          <MessageCircle aria-hidden="true" className="h-4 w-4 text-[var(--peach)]" />
          <span>Pesan WA</span>
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--peach)] px-1.5 text-[11px] font-bold tabular-nums text-[var(--walnut)]">
            {queuedCount}
          </span>
        </button>
      )}

      {/* Expandable Pesan WA Drawer */}
      {isOpen && (
        <div
          onClick={() => {
            if (document.querySelector('.odp-card')) return
            onSetOpen(false)
          }}
          className="fixed inset-0 z-[70] flex items-end justify-center bg-[rgba(9,24,24,0.52)] p-3 sm:items-center sm:p-5"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Pesan WhatsApp ke Bengkel"
            onClick={(e) => e.stopPropagation()}
            data-reveal="center"
            className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[26px] border border-[rgba(15,35,35,0.14)] bg-[#fffcf5] text-[var(--pine)] shadow-[0_24px_56px_rgba(15,35,35,0.2)] [color-scheme:light] sm:rounded-[26px]"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[rgba(15,35,35,0.1)] bg-[#fffcf5] px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--pine)]">Pesan WhatsApp ke Bengkel</p>
                <p className="text-[11px] text-[var(--olive)]">
                  Rincian otomatis untuk {workshop.brandName}
                </p>
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => onSetOpen(false)}
                aria-label="Tutup pesan WA"
                className="inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[rgba(15,35,35,0.12)] bg-[var(--paper)] text-[var(--pine)] transition hover:bg-[var(--pine)] hover:text-[var(--paper)]"
              >
                <X aria-hidden="true" className="block h-4 w-4" />
              </button>
            </div>

            <div className="brief-dialog-body overscroll-contain space-y-4 overflow-y-auto p-5">
              <div className="space-y-3">
                <div>
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--pine)]">
                      Rencana datang (opsional)
                    </span>
                    {(visitDate || visitTime) && (
                      <button
                        type="button"
                        onClick={() => {
                          setVisitDate('')
                          setVisitTime('')
                        }}
                        className="-my-2 inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-2 text-xs font-semibold text-[var(--copper)] underline-offset-2 hover:text-[var(--walnut)] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label
                        htmlFor="brief-visit-date"
                        className="mb-1 block text-[11px] font-medium text-[var(--olive)]"
                      >
                        Tanggal
                      </label>
                      <ObsidianDatePicker
                        id="brief-visit-date"
                        variant="light"
                        clearable
                        value={visitDate}
                        min={todayWib}
                        placeholder="Pilih tanggal"
                        ariaLabel="Tanggal rencana datang"
                        onChange={setVisitDate}
                      />
                    </div>
                    <div className="min-w-0">
                      <label
                        htmlFor="brief-visit-time"
                        className="mb-1 block text-[11px] font-medium text-[var(--olive)]"
                      >
                        Jam (WIB)
                      </label>
                      <WarmTimePicker
                        id="brief-visit-time"
                        clearable
                        value={visitTime}
                        min={timeBounds.min}
                        max={timeBounds.max}
                        placeholder="Pilih jam"
                        ariaLabel="Jam rencana datang (WIB)"
                        onChange={setVisitTime}
                      />
                    </div>
                  </div>
                  {visitNotice && (
                    <p
                      role="status"
                      className="mt-1.5 rounded-lg border border-[var(--copper)]/30 bg-[var(--brand-copper-soft)] px-2.5 py-1.5 text-[11px] leading-snug text-[var(--walnut)]"
                    >
                      {visitNotice}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="brief-note"
                    className="mb-1 block text-xs font-semibold text-[var(--pine)]"
                  >
                    Keluhan tambahan (opsional)
                  </label>
                  <input
                    id="brief-note"
                    type="text"
                    maxLength={250}
                    value={extraNote}
                    onChange={(e) => setExtraNote(e.target.value)}
                    placeholder="Contoh: Bunyi decit pas ngerem"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-base text-[var(--pine)] placeholder:text-[var(--olive)]/70 outline-none transition focus:border-[var(--pine)] focus:bg-[#fffcf5] lg:text-[13px]"
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11px] font-bold tracking-wider text-[var(--olive)] uppercase">
                  Isi Pesan Otomatis
                </p>
                <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--rule-soft)] bg-[var(--paper)] p-3 font-sans text-xs leading-relaxed text-[var(--pine)] sm:max-h-64">
                  {message}
                </pre>
              </div>

              {contacts.length > 1 && (
                <div>
                  <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span className="text-xs font-semibold text-[var(--pine)]">
                      Tujuan kirim WhatsApp
                    </span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Pilih nomor WhatsApp tujuan"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  >
                    {contacts.map((contact) => {
                      const active = contact.id === activeContact?.id
                      return (
                        <button
                          key={contact.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setSelectedContactId(contact.id)}
                          className={`flex min-h-[48px] cursor-pointer flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition ${
                            active
                              ? 'border-[var(--pine)] bg-[var(--pine)] text-[var(--paper)]'
                              : 'border-[var(--rule)] bg-[var(--paper)] text-[var(--pine)] hover:border-[var(--pine)]/45'
                          }`}
                        >
                          <span className="text-xs font-semibold leading-tight">
                            {contact.label}
                          </span>
                          <span
                            className={`mt-0.5 text-[11.5px] tabular-nums ${
                              active ? 'text-[var(--peach)]' : 'text-[var(--olive)]'
                            }`}
                          >
                            {contact.phoneDisplay}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5 text-xs font-semibold text-[var(--pine)] transition hover:bg-[var(--sheet)]"
                >
                  {copied ? (
                    <Check aria-hidden="true" className="h-4 w-4 text-[#15803d]" />
                  ) : (
                    <Copy aria-hidden="true" className="h-4 w-4" />
                  )}
                  {copied ? 'Tersalin!' : 'Salin Teks'}
                </button>
                {waUrl ? (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--pine)] px-4 py-2.5 text-xs font-semibold text-[var(--paper)] transition hover:bg-[var(--moss)]"
                  >
                    <MessageCircle aria-hidden="true" className="h-4 w-4 text-[var(--peach)]" />
                    Kirim via WhatsApp
                  </a>
                ) : (
                  <span className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--sheet)] px-4 py-2.5 text-xs font-semibold text-[var(--olive)]">
                    Nomor WA belum diisi
                  </span>
                )}
              </div>

              {workshop.isSampleData && (
                <p className="text-[11px] text-[var(--copper)]">
                  Catatan: nomor WhatsApp saat ini masih placeholder gambaran umum di <code>src/data/workshop.js</code>.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
