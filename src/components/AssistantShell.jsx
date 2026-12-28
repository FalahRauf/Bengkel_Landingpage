import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ask, localAnswer } from '../modules/assistant/chat.js'
import {
  ArrowUp,
  ArrowUpRight,
  MessageSquare,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react'
import '../styles/assistant.css'

const VEHICLE_LABELS = {
  matic: 'Motor Matic',
  bebek: 'Motor Bebek',
  sport: 'Motor Sport',
}

const STARTER_PROMPTS = [
  {
    prompt: 'Motor matic gredek saat tarikan awal',
    title: 'Matic gredek saat tarikan awal',
    hint: 'Penyebab CVT & kisaran servis',
  },
  {
    prompt: 'Kisaran biaya servis kecil dan tambal ban berapa?',
    title: 'Biaya servis kecil & tambal ban',
    hint: 'Estimasi harian & waktu tunggu',
  },
  {
    prompt: 'Kapan motor perlu servis besar turun mesin?',
    title: 'Kapan perlu turun mesin?',
    hint: 'Tanda servis besar & pengerjaan',
  },
  {
    prompt: 'Bisa bayar transfer bank atau QRIS dan dapat nota?',
    title: 'Pembayaran & nota berstempel',
    hint: 'Tunai, transfer & aturan bengkel',
  },
]

export default function AssistantShell({
  workshop,
  activeContext = {},
  onApplySuggestion,
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [pending, setPending] = useState(false)
  const logRef = useRef(null)
  const inputRef = useRef(null)
  const launcherRef = useRef(null)

  useEffect(() => {
    if (open && logRef.current && messages.length > 0) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [open, messages, pending])

  useEffect(() => {
    if (!open) return undefined
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const isTouch =
      window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 640
    if (!isTouch) {
      const id = requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true })
      })
      return () => {
        cancelAnimationFrame(id)
        document.body.style.overflow = prevOverflow
      }
    }
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  function close() {
    setOpen(false)
    requestAnimationFrame(() => {
      launcherRef.current?.focus({ preventScroll: true })
    })
  }

  function resetChat() {
    if (pending) return
    setMessages([])
    setDraft('')
    inputRef.current?.focus({ preventScroll: true })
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
      <button
        type="button"
        ref={launcherRef}
        aria-expanded={open}
        aria-label="Tanya AI — Asisten Konsultasi Motor"
        data-hidden={open || undefined}
        onClick={() => setOpen((v) => !v)}
        className="bjm-ai-launcher"
      >
        <MessageSquare size={16} aria-hidden="true" />
        <span>Tanya AI</span>
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="bjm-ai-backdrop"
            onClick={close}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label="Asisten Konsultasi Motor"
              className="bjm-ai-dialog"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Escape') close()
              }}
            >
              <span className="bjm-ai-handle" aria-hidden="true" />

              <header className="bjm-ai-header">
                <div className="bjm-ai-brand">
                  <span className="bjm-ai-mark" aria-hidden="true">BJM</span>
                  <div className="min-w-0">
                    <p className="bjm-ai-title">Asisten Bengkel</p>
                    <p className="bjm-ai-subtitle">
                      {workshop?.shortName || 'Berkah Jaya Motor'} · 08.00–17.00 WIB
                    </p>
                  </div>
                </div>

                <div className="bjm-ai-header-actions">
                  {messages.length > 0 && !pending && (
                    <button
                      type="button"
                      className="bjm-ai-reset"
                      onClick={resetChat}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Baru</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="bjm-ai-close"
                    onClick={close}
                    aria-label="Tutup asisten"
                  >
                    <X size={17} />
                  </button>
                </div>
              </header>

              <div ref={logRef} role="log" className="bjm-ai-thread">
                {messages.length === 0 ? (
                  <div className="bjm-ai-empty">
                    <div className="bjm-ai-emblem" aria-hidden="true">
                      <Wrench size={20} strokeWidth={1.8} />
                    </div>
                    <h3 className="bjm-ai-hook">Motormu lagi terasa aneh?</h3>
                    <p className="bjm-ai-lead">
                      Tanyakan gejala, kisaran biaya servis, atau jam buka bengkel. Kami bantu jawab cepat dengan bahasa santai.
                    </p>
                    {contextSummary && (
                      <span className="bjm-ai-context-pill">Konteks: {contextSummary}</span>
                    )}

                    <div className="bjm-ai-starters" role="group" aria-label="Topik pertanyaan cepat">
                      {STARTER_PROMPTS.map((item) => (
                        <button
                          key={item.prompt}
                          type="button"
                          className="bjm-ai-starter"
                          onClick={() => send(item.prompt)}
                        >
                          <span className="bjm-ai-starter-text">
                            <strong>{item.title}</strong>
                            <small>{item.hint}</small>
                          </span>
                          <ArrowUpRight size={15} className="bjm-ai-starter-arrow" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <>
                    {messages.map((message, index) =>
                      message.role === 'user' ? (
                        <p key={index} className="bjm-ai-msg-user">
                          {message.content}
                        </p>
                      ) : (
                        <div key={index} className="bjm-ai-msg-bot">
                          <span className="bjm-ai-msg-label">
                            {message.ai ? 'Asisten AI' : 'Panduan Bengkel'}
                          </span>
                          <p className="whitespace-pre-line">{message.content}</p>
                          {message.label && (
                            <button
                              type="button"
                              className="bjm-ai-action"
                              onClick={() => {
                                close()
                                onApplySuggestion?.(message.suggestion)
                              }}
                            >
                              {message.label}
                              <ArrowUpRight size={13} aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      )
                    )}

                    {pending && (
                      <div role="status" aria-label="Sedang menjawab" className="bjm-ai-typing">
                        <span />
                        <span />
                        <span />
                      </div>
                    )}
                  </>
                )}
              </div>

              <footer className="bjm-ai-footer">
                <form
                  className="bjm-ai-composer"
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
                    placeholder="Tulis keluhan atau pertanyaan seputar motor..."
                  />
                  <button
                    type="submit"
                    disabled={pending || !draft.trim()}
                    aria-label="Kirim pesan"
                    className="bjm-ai-send"
                  >
                    <ArrowUp size={17} strokeWidth={2.2} />
                  </button>
                </form>
                <p className="bjm-ai-disclaimer">
                  Hindari data pribadi. Diagnosis pasti tetap melalui pemeriksaan fisik mekanik.
                </p>
              </footer>
            </section>
          </div>,
          document.body
        )}
    </>
  )
}
