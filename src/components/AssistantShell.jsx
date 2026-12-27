import { useEffect, useRef, useState } from 'react'
import { ask, localAnswer } from '../modules/assistant/chat.js'
import { MessageSquare, X, Wrench, Send } from 'lucide-react'

const VEHICLE_LABELS = {
  matic: 'Motor Matic',
  bebek: 'Motor Bebek',
  sport: 'Motor Sport',
}

export default function AssistantShell({
  workshop,
  activeContext = {},
  onApplySuggestion,
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [pending, setPending] = useState(false)
  const log = useRef(null)
  const inputRef = useRef(null)
  const launcher = useRef(null)

  const quickPrompts = [
    'Motor matic getar pas tarikan awal',
    'Kapan harus ganti oli?',
    'Tanda kampas rem aus',
    'Jam buka bengkel',
  ]

  useEffect(() => {
    if (open && log.current) {
      log.current.scrollTop = log.current.scrollHeight
    }
  }, [open, messages, pending])

  // On desktop, auto-focus input when opened; on touch/mobile, avoid popping up the virtual keyboard immediately.
  useEffect(() => {
    if (!open) return undefined
    const isTouch = window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 640
    if (!isTouch) {
      inputRef.current?.focus({ preventScroll: true })
    }
    if (window.innerWidth < 640) {
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = prevOverflow
      }
    }
    return undefined
  }, [open])

  function close() {
    setOpen(false)
    launcher.current?.focus({ preventScroll: true })
  }

  async function send(value) {
    const content = value.trim()
    if (!content || pending) return
    const next = [...messages, { role: 'user', content }]
    setMessages(next)
    setDraft('')
    setPending(true)
    const answer = localAnswer(content, workshop, activeContext, messages)
    try {
      answer.content = await ask(next, activeContext)
      answer.ai = true
    } catch {
      answer.ai = false
    } finally {
      setMessages([...next, { ...answer, role: 'assistant' }])
      setPending(false)
    }
  }

  const contextSummary = [
    VEHICLE_LABELS[activeContext.vehicleType] || activeContext.vehicleType,
    activeContext.selectedPart?.label,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <>
      {/* Mobile backdrop scrim so tapping outside closes the AI sheet */}
      {open && (
        <div
          aria-hidden="true"
          onClick={close}
          className="fixed inset-0 z-[65] bg-black/55 backdrop-blur-[2px] sm:hidden"
        />
      )}

      <div
        className={
          open
            ? 'fixed inset-x-0 bottom-0 z-[70] flex flex-col items-end sm:inset-auto sm:right-6 sm:bottom-6 sm:gap-3'
            : 'fixed right-[max(16px,env(safe-area-inset-right))] bottom-[max(16px,env(safe-area-inset-bottom))] z-[60] flex flex-col items-end gap-3 sm:right-6 sm:bottom-6'
        }
      >
        {open && (
          <section
            role="dialog"
            aria-modal="true"
            onKeyDown={(e) => {
              if (e.key === 'Escape') close()
            }}
            aria-label="Asisten Konsultasi Motor"
            className="lg-panel flex h-[min(84dvh,600px)] w-full flex-col overflow-hidden rounded-t-[26px] rounded-b-none sm:h-[min(540px,calc(100dvh-112px))] sm:w-[370px] sm:rounded-3xl"
          >
            {/* Header */}
            <header className="lg-panel-header relative flex shrink-0 items-center justify-between px-4 pt-4 pb-3 text-white sm:py-3">
              {/* Mobile bottom-sheet grab handle */}
              <span
                aria-hidden="true"
                className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-white/30 sm:hidden"
              />
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <Wrench className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold leading-tight">
                    Asisten Konsultasi Motor
                  </p>
                  <p className="truncate text-[11px] text-white/75">
                    {workshop?.brandName || 'Bengkel'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Tutup asisten"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div
              ref={log}
              role="log"
              className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 text-sm text-[var(--color-workshop-ink)]"
            >
              <div className="rounded-2xl rounded-tl-sm bg-[#1a202c] p-3.5 text-[#f8fafc] shadow-xs ring-1 ring-white/10">
                <p className="leading-relaxed">
                  Halo! Ada keluhan apa dengan motormu? Ceritakan gejalanya dan kapan muncul.
                </p>
                {contextSummary && (
                  <p className="mt-2 inline-flex items-center rounded-full bg-[#0b0d11] px-2.5 py-0.5 text-[11px] font-medium text-slate-300 ring-1 ring-white/10">
                    {contextSummary}
                  </p>
                )}
              </div>

              {!messages.length && (
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold tracking-wide text-[var(--color-workshop-muted)] uppercase">
                    Topik Cepat
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {quickPrompts.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => send(item)}
                        className="lg-chip min-h-[38px] cursor-pointer rounded-full px-3.5 py-2 text-left text-xs font-medium text-[#f8fafc] hover:text-white"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((message, index) =>
                message.role === 'user' ? (
                  <p
                    key={index}
                    className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-tr-sm bg-[#dc2626] px-3.5 py-2.5 text-sm leading-relaxed text-white wrap-anywhere"
                  >
                    {message.content}
                  </p>
                ) : (
                  <div
                    key={index}
                    className="rounded-2xl rounded-tl-sm bg-[#1a202c] p-3.5 text-[#f8fafc] shadow-xs ring-1 ring-white/10"
                  >
                    <p className="mb-1 text-[11px] font-semibold tracking-wide text-[#e5b869] uppercase">
                      {message.ai ? 'Asisten AI' : 'Panduan lokal'}
                    </p>
                    <p className="whitespace-pre-line leading-relaxed wrap-anywhere">
                      {message.content}
                    </p>
                    {message.label && (
                      <button
                        type="button"
                        className="mt-2.5 inline-flex min-h-[36px] cursor-pointer items-center text-left text-xs font-semibold text-[#f87171] underline underline-offset-4 hover:text-[#fca5a5]"
                        onClick={() => {
                          close()
                          onApplySuggestion?.(message.suggestion)
                        }}
                      >
                        {message.label} →
                      </button>
                    )}
                  </div>
                )
              )}

              {pending && (
                <p role="status" className="px-1 text-xs text-[var(--color-workshop-muted)]">
                  Sedang menjawab…
                </p>
              )}
            </div>

            <footer className="lg-panel-footer shrink-0 px-3 pt-2.5 pb-[max(12px,env(safe-area-inset-bottom))]">
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  send(draft)
                }}
              >
                <input
                  ref={inputRef}
                  aria-label="Keluhan motor"
                  maxLength={600}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Tulis keluhan motor…"
                  className="min-h-[44px] min-w-0 flex-1 rounded-2xl border border-white/15 bg-[#0b0d11] px-3.5 py-2 text-[16px] text-[#f8fafc] placeholder:text-slate-500 outline-none focus:border-[var(--color-workshop-accent)]"
                />
                <button
                  type="submit"
                  disabled={pending || !draft.trim()}
                  aria-label="Kirim pesan"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-[#dc2626] text-white transition hover:bg-[#ef4444] active:scale-95 disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
              <p className="mt-1.5 text-center text-[10px] leading-tight text-[var(--color-workshop-muted)]">
                Pesan dapat diproses Google Gemini. Hindari data pribadi. Diagnosis perlu pemeriksaan mekanik.
              </p>
            </footer>
          </section>
        )}

        <button
          type="button"
          ref={launcher}
          aria-expanded={open}
          aria-label="Tanya AI — Asisten Konsultasi Motor"
          data-liquid-glass=""
          onClick={() => setOpen((v) => !v)}
          className={`${
            open ? 'hidden sm:inline-flex' : 'inline-flex'
          } group lg-bubble h-12 w-12 min-h-12 min-w-12 cursor-pointer items-center justify-center gap-2 rounded-full px-0 text-sm font-semibold text-[#f8fafc] sm:w-auto sm:px-5`}
        >
          <MessageSquare className="h-4 w-4 shrink-0 text-[#ef4444] transition-colors group-hover:text-white" aria-hidden="true" />
          <span className="sr-only sm:not-sr-only sm:text-sm">Tanya AI</span>
        </button>
      </div>
    </>
  )
}
