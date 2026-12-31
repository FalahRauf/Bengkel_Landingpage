import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ask, localAnswer } from '../modules/assistant/chat.js'
import { lockPageScroll } from '../utils/scrollLock.js'
import BrandMark from './BrandMark.jsx'
import {
  ArrowUp,
  ArrowUpRight,
  MessageSquare,
  Mic,
  RotateCcw,
  Square,
  Volume2,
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
    prompt: 'Rem mulai berdecit atau kurang pakem',
    title: 'Rem berdecit / kurang pakem',
    hint: 'Cek kampas, piringan & minyak rem',
  },
]

const CLOSE_DURATION_MS = 550

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function sanitizeVoiceText(text) {
  return String(text ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  )
}

function suggestionForFaq(faq) {
  const q = String(faq?.question || '').toLowerCase()
  if (/estimasi|biaya|tambal|servis kecil|servis besar|jenis/.test(q)) {
    return { label: 'Cek estimasi servis', suggestion: { sectionId: 'estimasi' } }
  }
  if (/anatomi|oli/.test(q)) {
    return { label: 'Lihat Anatomi motor', suggestion: { sectionId: 'anatomi' } }
  }
  if (/booking|bayar|nota/.test(q)) {
    return { label: 'Lihat lokasi bengkel', suggestion: { sectionId: 'info-bengkel' } }
  }
  return {}
}

export default function AssistantShell({
  workshop,
  activeContext = {},
  onApplySuggestion,
}) {
  const [phase, setPhase] = useState('closed')
  const phaseRef = useRef('closed')
  const [btnMetrics, setBtnMetrics] = useState({ width: 138, height: 46 })
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState([])
  const [pending, setPending] = useState(false)
  const [voiceMode, setVoiceMode] = useState('idle')
  const [voiceNotice, setVoiceNotice] = useState('')
  const [speakingIndex, setSpeakingIndex] = useState(null)
  const logRef = useRef(null)
  const dialogRef = useRef(null)
  const closeBtnRef = useRef(null)
  const inputRef = useRef(null)
  const launcherRef = useRef(null)
  const backdropRef = useRef(null)
  const dragStateRef = useRef({
    active: false,
    dragging: false,
    startedInThread: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    dragY: 0,
  })
  const mountedRef = useRef(true)
  const isOpenRef = useRef(false)
  const voiceSessionRef = useRef(0)
  const closeTimerRef = useRef(null)
  const openRaf1Ref = useRef(null)
  const openRaf2Ref = useRef(null)
  const focusRafRef = useRef(null)
  const closeRef = useRef(null)
  const recognitionRef = useRef(null)
  const speechNetworkFailedRef = useRef(false)
  const mediaRecorderRef = useRef(null)
  const mediaStreamRef = useRef(null)
  const mediaChunksRef = useRef([])
  const recordTimerRef = useRef(null)
  const transcribeAbortRef = useRef(null)
  const chatAbortRef = useRef(null)
  const discardRecordingRef = useRef(false)
  const voicePrefixRef = useRef('')

  const mounted = phase !== 'closed'
  const isOpen = phase === 'opening' || phase === 'open'
  const listening = voiceMode === 'speech' || voiceMode === 'recording'
  const transcribing = voiceMode === 'transcribing'
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

  function clearTransitionTimers() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (openRaf1Ref.current) {
      cancelAnimationFrame(openRaf1Ref.current)
      openRaf1Ref.current = null
    }
    if (openRaf2Ref.current) {
      cancelAnimationFrame(openRaf2Ref.current)
      openRaf2Ref.current = null
    }
    if (focusRafRef.current) {
      cancelAnimationFrame(focusRafRef.current)
      focusRafRef.current = null
    }
  }

  function setDialogPhase(next) {
    phaseRef.current = next
    isOpenRef.current = next === 'opening' || next === 'open'
    setPhase(next)
  }

  function measureLauncher() {
    const rect = launcherRef.current?.getBoundingClientRect()
    if (rect && rect.width > 0 && rect.height > 0) {
      setBtnMetrics({
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      })
    }
  }

  function releaseMediaStream() {
    if (recordTimerRef.current) {
      clearTimeout(recordTimerRef.current)
      recordTimerRef.current = null
    }
    const stream = mediaStreamRef.current
    mediaStreamRef.current = null
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop()
        } catch {
          // Ignore track stop errors
        }
      }
    }
  }

  function stopListening({ discard = false } = {}) {
    const activeRecorder = mediaRecorderRef.current
    const wasRecording = Boolean(activeRecorder && activeRecorder.state !== 'inactive')
    // Jangan invalidasi sesi bila rekaman aktif dihentikan manual: onstop perlu mentranskripsi.
    if (discard || !wasRecording) voiceSessionRef.current += 1
    const rec = recognitionRef.current
    recognitionRef.current = null
    if (rec) {
      rec.onstart = null
      rec.onresult = null
      rec.onerror = null
      rec.onend = null
      try {
        if (discard && typeof rec.abort === 'function') {
          rec.abort()
        } else {
          rec.stop()
        }
      } catch {
        // Ignore if already stopped
      }
    }
    if (transcribeAbortRef.current) {
      try {
        transcribeAbortRef.current.abort()
      } catch {
        // Ignore abort errors
      }
      transcribeAbortRef.current = null
    }
    const recorder = mediaRecorderRef.current
    if (recorder && recorder.state !== 'inactive') {
      discardRecordingRef.current = discard
      if (discard) {
        recorder.ondataavailable = null
        recorder.onerror = null
        recorder.onstop = null
      }
      try {
        recorder.stop()
      } catch {
        // Ignore stop errors
      }
    }
    if (discard) {
      mediaRecorderRef.current = null
      mediaChunksRef.current = []
      discardRecordingRef.current = false
      releaseMediaStream()
      setVoiceMode('idle')
    } else if (!wasRecording) {
      mediaRecorderRef.current = null
      releaseMediaStream()
      setVoiceMode('idle')
    }
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore synthesis cancel errors
      }
    }
    setSpeakingIndex(null)
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      isOpenRef.current = false
      voiceSessionRef.current += 1
      clearTransitionTimers()
      const rec = recognitionRef.current
      recognitionRef.current = null
      if (rec) {
        rec.onstart = null
        rec.onresult = null
        rec.onerror = null
        rec.onend = null
        try {
          if (typeof rec.abort === 'function') rec.abort()
          else rec.stop()
        } catch {
          // Ignore unmount stop errors
        }
      }
      discardRecordingRef.current = true
      const recorder = mediaRecorderRef.current
      mediaRecorderRef.current = null
      if (recorder && recorder.state !== 'inactive') {
        recorder.ondataavailable = null
        recorder.onerror = null
        recorder.onstop = null
        try {
          recorder.stop()
        } catch {
          // Ignore unmount stop errors
        }
      }
      if (transcribeAbortRef.current) {
        try {
          transcribeAbortRef.current.abort()
        } catch {
          // Ignore unmount abort errors
        }
        transcribeAbortRef.current = null
      }
      if (chatAbortRef.current) {
        try {
          chatAbortRef.current.abort()
        } catch {
          // Ignore unmount abort errors
        }
        chatAbortRef.current = null
      }
      releaseMediaStream()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {
          // Ignore unmount cancel errors
        }
      }
    }
  }, [])

  useEffect(() => {
    if (mounted && logRef.current && messages.length > 0) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
  }, [mounted, messages, pending])

  useEffect(() => {
    if (!isOpen) return undefined
    const unlock = lockPageScroll('.bjm-ai-thread')
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return
        e.preventDefault()
        closeRef.current?.()
        return
      }
      if (e.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const focusables = [...dialog.querySelectorAll(FOCUSABLE_SELECTOR)].filter(
        (el) => el.getClientRects().length > 0
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement
      if (!dialog.contains(active)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      unlock()
    }
  }, [isOpen])

  useEffect(() => {
    if (phase !== 'open') return undefined
    const isTouch =
      window.matchMedia?.('(pointer: coarse)')?.matches || window.innerWidth < 640
    const id = requestAnimationFrame(() => {
      if (isTouch) {
        closeBtnRef.current?.focus({ preventScroll: true })
      } else {
        inputRef.current?.focus({ preventScroll: true })
      }
    })
    return () => cancelAnimationFrame(id)
  }, [phase])

  function resetDragStyles() {
    const dialog = dialogRef.current
    const backdrop = backdropRef.current
    if (dialog) {
      delete dialog.dataset.dragging
      delete dialog.dataset.dismissed
      dialog.style.transform = ''
    }
    if (backdrop) {
      delete backdrop.dataset.dragging
      backdrop.style.opacity = ''
    }
    dragStateRef.current.active = false
    dragStateRef.current.dragging = false
    dragStateRef.current.dragY = 0
  }

  function openAssistant() {
    if (phaseRef.current === 'open' || phaseRef.current === 'opening') return
    clearTransitionTimers()
    resetDragStyles()
    measureLauncher()
    const wasClosing = phaseRef.current === 'closing'
    if (prefersReducedMotion() || wasClosing) {
      setDialogPhase('open')
      return
    }
    setDialogPhase('opening')
    openRaf1Ref.current = requestAnimationFrame(() => {
      openRaf1Ref.current = null
      openRaf2Ref.current = requestAnimationFrame(() => {
        openRaf2Ref.current = null
        setDialogPhase('open')
      })
    })
  }

  function close({ fromDrag = false, restoreFocus = true } = {}) {
    if (phaseRef.current === 'closed' || phaseRef.current === 'closing') return
    clearTransitionTimers()
    stopListening({ discard: true })
    stopSpeaking()
    setVoiceNotice('')
    measureLauncher()
    if (prefersReducedMotion()) {
      resetDragStyles()
      setDialogPhase('closed')
    } else if (fromDrag) {
      const dialog = dialogRef.current
      const backdrop = backdropRef.current
      if (dialog) {
        delete dialog.dataset.dragging
        dialog.dataset.dismissed = 'drag'
        dialog.style.transform = 'translate3d(0, 100%, 0)'
      }
      if (backdrop) {
        delete backdrop.dataset.dragging
        backdrop.style.opacity = '0'
      }
      setDialogPhase('closing')
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null
        resetDragStyles()
        setDialogPhase('closed')
      }, 260)
    } else {
      resetDragStyles()
      setDialogPhase('closing')
      closeTimerRef.current = setTimeout(() => {
        closeTimerRef.current = null
        resetDragStyles()
        setDialogPhase('closed')
      }, CLOSE_DURATION_MS)
    }
    if (restoreFocus) {
      focusRafRef.current = requestAnimationFrame(() => {
        focusRafRef.current = null
        if (phaseRef.current === 'closing' || phaseRef.current === 'closed') {
          launcherRef.current?.focus({ preventScroll: true })
        }
      })
    }
  }

  closeRef.current = close

  function handleDialogTouchStart(e) {
    if (typeof window === 'undefined' || window.innerWidth >= 640) return
    if (phaseRef.current !== 'open' || e.touches.length !== 1) return

    const target = e.target
    if (!(target instanceof Element)) return

    const inHandle = Boolean(target.closest('.bjm-ai-handle'))
    const inHeader = Boolean(target.closest('.bjm-ai-header'))
    const inThread = Boolean(target.closest('.bjm-ai-thread'))

    if (!inHandle && !inHeader && !inThread) return
    if ((inHeader || inHandle) && target.closest('button, a, input, textarea')) return
    if (inThread && logRef.current && logRef.current.scrollTop > 0) return

    const touch = e.touches[0]
    dragStateRef.current = {
      active: true,
      dragging: false,
      startedInThread: inThread && !inHandle && !inHeader,
      startX: touch.clientX,
      startY: touch.clientY,
      startTime: performance.now(),
      dragY: 0,
    }
  }

  function handleDialogTouchMove(e) {
    const state = dragStateRef.current
    if (!state.active || e.touches.length !== 1) return

    const touch = e.touches[0]
    const dy = touch.clientY - state.startY
    const dx = Math.abs(touch.clientX - state.startX)

    if (!state.dragging) {
      if (state.startedInThread && dy < -6) {
        state.active = false
        return
      }
      if (dy > 8 && dy > dx) {
        if (state.startedInThread && logRef.current && logRef.current.scrollTop > 0) {
          state.active = false
          return
        }
        state.dragging = true
        if (dialogRef.current) dialogRef.current.dataset.dragging = 'true'
        if (backdropRef.current) backdropRef.current.dataset.dragging = 'true'
      } else {
        return
      }
    }

    if (e.cancelable) e.preventDefault()
    const dragY = Math.max(0, dy)
    state.dragY = dragY
    if (dialogRef.current) {
      dialogRef.current.style.transform = `translate3d(0, ${dragY}px, 0)`
    }
    if (backdropRef.current) {
      backdropRef.current.style.opacity = String(Math.max(0.2, 1 - dragY / 380))
    }
  }

  useEffect(() => {
    if (!mounted) return undefined
    const dialog = dialogRef.current
    if (!dialog) return undefined
    const onMove = (e) => handleDialogTouchMove(e)
    dialog.addEventListener('touchmove', onMove, { passive: false })
    return () => dialog.removeEventListener('touchmove', onMove)
  }, [mounted])

  function handleDialogTouchEnd() {
    const state = dragStateRef.current
    if (!state.active) return

    const wasDragging = state.dragging
    const dragY = state.dragY
    const elapsed = Math.max(1, performance.now() - state.startTime)
    const velocity = dragY / elapsed
    state.active = false
    state.dragging = false
    state.dragY = 0

    if (!wasDragging) return

    if (dragY >= 96 || (dragY >= 36 && velocity >= 0.45)) {
      close({ fromDrag: true })
    } else {
      resetDragStyles()
    }
  }

  function toggleOpen() {
    if (phaseRef.current === 'open' || phaseRef.current === 'opening') {
      close()
    } else {
      openAssistant()
    }
  }

  function resetChat() {
    if (pending) return
    stopListening({ discard: true })
    stopSpeaking()
    setVoiceNotice('')
    setMessages([])
    setDraft('')
    inputRef.current?.focus({ preventScroll: true })
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : ''
        const commaIdx = result.indexOf(',')
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : '')
      }
      reader.onerror = () => reject(new Error('Gagal membaca rekaman audio'))
      reader.readAsDataURL(blob)
    })
  }

  async function transcribeAudioBlob(blob, mimeType, sessionId) {
    const isStale = () =>
      !mountedRef.current || !isOpenRef.current || voiceSessionRef.current !== sessionId
    if (isStale()) return
    if (!blob || blob.size < 400) {
      setVoiceMode('idle')
      setVoiceNotice('Suara terlalu singkat. Coba tekan mikrofon lalu bicara 1–2 detik.')
      return
    }
    setVoiceMode('transcribing')
    setVoiceNotice('')
    const controller = new AbortController()
    let timedOut = false
    const timeoutId = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, 18000)
    transcribeAbortRef.current = controller
    try {
      const audioBase64 = await blobToBase64(blob)
      if (isStale()) return
      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ audioBase64, mimeType }),
      })
      if (isStale()) return
      if (res.status === 404 || res.status === 503) {
        setVoiceNotice(
          'Transkripsi suara lintas browser aktif saat dijalankan via Vercel / vercel dev (atau buka di Chrome/Edge untuk live voice lokal).'
        )
        return
      }
      if (!res.ok) {
        setVoiceNotice(
          'Gagal mengubah suara menjadi teks. Silakan coba lagi atau ketik langsung.'
        )
        return
      }
      const data = await res.json()
      if (isStale()) return
      const cleaned =
        typeof data?.transcript === 'string' ? sanitizeVoiceText(data.transcript) : ''
      if (!cleaned) {
        setVoiceNotice(
          'Suara belum terdengar jelas. Coba bicara lebih dekat atau ketik langsung.'
        )
        return
      }
      const combined = [voicePrefixRef.current, cleaned]
        .filter(Boolean)
        .join(' ')
        .slice(0, 600)
      setDraft(combined)
      inputRef.current?.focus({ preventScroll: true })
    } catch (err) {
      if ((timedOut || err?.name !== 'AbortError') && !isStale()) {
        setVoiceNotice(
          timedOut
            ? 'Transkripsi suara terlalu lama. Silakan coba lagi atau ketik langsung.'
            : 'Gagal mengubah suara menjadi teks. Silakan coba lagi atau ketik langsung.'
        )
      }
    } finally {
      clearTimeout(timeoutId)
      if (transcribeAbortRef.current === controller) {
        transcribeAbortRef.current = null
      }
      if (mountedRef.current && voiceSessionRef.current === sessionId) {
        setVoiceMode('idle')
      }
    }
  }

  async function startAudioFallbackRecording(sessionId = ++voiceSessionRef.current) {
    const isStale = () =>
      !mountedRef.current || !isOpenRef.current || voiceSessionRef.current !== sessionId
    if (isStale()) return
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceMode('idle')
      setVoiceNotice('Perangkat atau browser ini belum mendukung perekaman mikrofon.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (isStale()) {
        for (const track of stream.getTracks()) {
          try {
            track.stop()
          } catch {
            // Ignore track stop errors
          }
        }
        return
      }
      mediaStreamRef.current = stream
      const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4;codecs=mp4a.40.2',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ]
      const supportedMime =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? candidates.find((type) => MediaRecorder.isTypeSupported(type)) || ''
          : ''
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream)

      mediaChunksRef.current = []
      discardRecordingRef.current = false
      voicePrefixRef.current = sanitizeVoiceText(draft)

      recorder.ondataavailable = (event) => {
        if (voiceSessionRef.current !== sessionId) return
        if (event.data && event.data.size > 0) {
          mediaChunksRef.current.push(event.data)
        }
      }

      recorder.onerror = () => {
        if (voiceSessionRef.current !== sessionId) return
        mediaRecorderRef.current = null
        releaseMediaStream()
        if (!mountedRef.current) return
        setVoiceMode('idle')
        setVoiceNotice('Perekaman mikrofon terganggu. Silakan coba lagi atau ketik langsung.')
      }

      recorder.onstop = () => {
        const shouldDiscard = discardRecordingRef.current || isStale()
        discardRecordingRef.current = false
        mediaRecorderRef.current = null
        const chunks = mediaChunksRef.current
        mediaChunksRef.current = []
        releaseMediaStream()
        if (shouldDiscard) {
          if (mountedRef.current && voiceSessionRef.current === sessionId) {
            setVoiceMode('idle')
          }
          return
        }
        const finalMime = chunks[0]?.type || recorder.mimeType || supportedMime || 'audio/webm'
        const blob = new Blob(chunks, { type: finalMime })
        transcribeAudioBlob(blob, finalMime, sessionId)
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setVoiceNotice('')
      setVoiceMode('recording')
      recordTimerRef.current = setTimeout(() => {
        if (
          voiceSessionRef.current === sessionId &&
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== 'inactive'
        ) {
          try {
            mediaRecorderRef.current.stop()
          } catch {
            // Ignore auto-stop errors
          }
        }
      }, 20000)
    } catch (err) {
      if (voiceSessionRef.current === sessionId) {
        releaseMediaStream()
      }
      if (isStale()) return
      setVoiceMode('idle')
      const name = err?.name
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setVoiceNotice(
          'Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk memakai input suara.'
        )
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setVoiceNotice('Mikrofon tidak ditemukan di perangkat ini.')
      } else {
        setVoiceNotice('Mikrofon tidak bisa diakses. Silakan coba lagi atau ketik langsung.')
      }
    }
  }

  function toggleVoiceInput() {
    if (pending || transcribing) return
    if (voiceMode === 'speech') {
      stopListening({ discard: true })
      inputRef.current?.focus({ preventScroll: true })
      return
    }
    if (voiceMode === 'recording') {
      stopListening({ discard: false })
      return
    }

    setVoiceNotice('')
    stopSpeaking()

    const prevRec = recognitionRef.current
    if (prevRec) {
      recognitionRef.current = null
      prevRec.onstart = null
      prevRec.onresult = null
      prevRec.onerror = null
      prevRec.onend = null
      try {
        if (typeof prevRec.abort === 'function') prevRec.abort()
        else prevRec.stop()
      } catch {
        // Ignore abort errors
      }
    }

    const sessionId = ++voiceSessionRef.current
    const SpeechRecognition =
      typeof window !== 'undefined'
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null

    if (!SpeechRecognition || speechNetworkFailedRef.current) {
      startAudioFallbackRecording(sessionId)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'id-ID'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.maxAlternatives = 1

    voicePrefixRef.current = sanitizeVoiceText(draft)
    let fallingBack = false

    recognition.onstart = () => {
      if (!mountedRef.current || !isOpenRef.current || voiceSessionRef.current !== sessionId) return
      setVoiceMode('speech')
      setVoiceNotice('')
    }

    recognition.onresult = (event) => {
      if (!mountedRef.current || !isOpenRef.current || voiceSessionRef.current !== sessionId) return
      let transcript = ''
      for (let i = 0; i < event.results.length; i += 1) {
        const piece = event.results[i]?.[0]?.transcript || ''
        transcript += piece
      }
      const cleaned = sanitizeVoiceText(transcript)
      const combined = [voicePrefixRef.current, cleaned]
        .filter(Boolean)
        .join(' ')
        .slice(0, 600)
      setDraft(combined)
    }

    recognition.onerror = (event) => {
      if (voiceSessionRef.current !== sessionId) return
      const code = event?.error
      recognitionRef.current = null
      if (code === 'network' || code === 'service-not-allowed') {
        speechNetworkFailedRef.current = true
        fallingBack = true
        startAudioFallbackRecording(sessionId)
        return
      }
      if (!mountedRef.current || !isOpenRef.current) return
      if (code === 'not-allowed') {
        setVoiceNotice(
          'Izin mikrofon ditolak. Aktifkan izin mikrofon di browser untuk memakai input suara.'
        )
      } else if (code === 'no-speech') {
        setVoiceNotice(
          'Suara belum terdengar. Coba klik mikrofon lalu bicara lebih dekat.'
        )
      } else if (code === 'audio-capture') {
        setVoiceNotice('Mikrofon tidak ditemukan di perangkat ini.')
      } else if (code !== 'aborted') {
        setVoiceNotice(
          'Input suara gagal diproses. Silakan coba lagi atau ketik langsung.'
        )
      }
      setVoiceMode('idle')
    }

    recognition.onend = () => {
      if (voiceSessionRef.current !== sessionId) return
      recognitionRef.current = null
      if (!fallingBack && mountedRef.current) {
        setVoiceMode((cur) => (cur === 'speech' ? 'idle' : cur))
        if (isOpenRef.current) inputRef.current?.focus({ preventScroll: true })
      }
    }

    recognitionRef.current = recognition
    try {
      recognition.start()
    } catch {
      recognitionRef.current = null
      startAudioFallbackRecording(sessionId)
    }
  }

  function toggleSpeak(index, text) {
    if (!canSpeak) return
    if (speakingIndex === index) {
      stopSpeaking()
      return
    }
    stopListening({ discard: true })
    try {
      window.speechSynthesis.cancel()
    } catch {
      // Ignore cancel errors
    }
    const cleanText = String(text || '')
      .replace(/[*_`#]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (!cleanText) return

    const utterance = new SpeechSynthesisUtterance(cleanText)
    utterance.lang = 'id-ID'
    utterance.rate = 1.02
    try {
      const idVoice = window.speechSynthesis
        .getVoices()
        .find((v) => v.lang?.toLowerCase().startsWith('id'))
      if (idVoice) utterance.voice = idVoice
    } catch {
      // Use browser default voice
    }
    utterance.onend = () => {
      setSpeakingIndex((cur) => (cur === index ? null : cur))
    }
    utterance.onerror = () => {
      setSpeakingIndex((cur) => (cur === index ? null : cur))
    }
    setSpeakingIndex(index)
    try {
      window.speechSynthesis.speak(utterance)
    } catch {
      setSpeakingIndex(null)
    }
  }

  function askFaq(faq) {
    if (!faq || pending) return
    stopListening({ discard: true })
    stopSpeaking()
    setVoiceNotice('')
    const extra = suggestionForFaq(faq)
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: faq.question },
      {
        role: 'assistant',
        content: faq.answer,
        ai: false,
        ...extra,
      },
    ])
  }

  async function send(value) {
    const content = sanitizeVoiceText(value).slice(0, 600)
    if (!content || pending) return
    stopListening({ discard: true })
    stopSpeaking()
    setVoiceNotice('')
    const next = [...messages, { role: 'user', content }]
    setMessages(next)
    setDraft('')
    setPending(true)
    const answer = localAnswer(content, workshop, activeContext, messages)
    const controller = new AbortController()
    chatAbortRef.current?.abort()
    chatAbortRef.current = controller
    try {
      answer.content = await ask(next, activeContext, { signal: controller.signal })
      answer.ai = true
    } catch {
      answer.ai = false
    } finally {
      if (chatAbortRef.current === controller) {
        chatAbortRef.current = null
      }
      if (mountedRef.current) {
        setMessages([...next, { ...answer, role: 'assistant' }])
        setPending(false)
      }
    }
  }

  const contextSummary = [
    VEHICLE_LABELS[activeContext.vehicleType] || activeContext.vehicleType,
    activeContext.selectedPart?.label,
  ]
    .filter(Boolean)
    .join(' · ')

  const launcherButton = (
    <button
      type="button"
      ref={launcherRef}
      aria-expanded={isOpen}
      aria-label="Asisten AI — Konsultasi Motor"
      data-hidden={isOpen || undefined}
      data-folding={phase === 'closing' || undefined}
      onClick={toggleOpen}
      className="bjm-ai-launcher"
    >
      <MessageSquare size={16} aria-hidden="true" />
      <span>Asisten AI</span>
    </button>
  )

  return (
    <>
      {typeof document !== 'undefined'
        ? createPortal(launcherButton, document.body)
        : launcherButton}

      {mounted &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={backdropRef}
            className="bjm-ai-backdrop"
            data-state={phase}
            onClick={() => close()}
          >
            <section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label="Asisten AI — Konsultasi Motor"
              className="bjm-ai-dialog"
              data-state={phase}
              style={{
                '--btn-w': `${btnMetrics.width}px`,
                '--btn-h': `${btnMetrics.height}px`,
              }}
              onClick={(e) => e.stopPropagation()}
              onTouchStart={handleDialogTouchStart}
              onTouchEnd={handleDialogTouchEnd}
              onTouchCancel={handleDialogTouchEnd}
            >
              <div className="bjm-ai-launch-face" aria-hidden="true">
                <MessageSquare size={16} />
                <span>Asisten AI</span>
              </div>
              <span className="bjm-ai-handle" aria-hidden="true" />

              <header className="bjm-ai-header">
                <div className="bjm-ai-brand">
                  <span className="bjm-ai-mark" aria-hidden="true">
                    <BrandMark variant="flush" className="bjm-ai-mark-svg" />
                  </span>
                  <div className="min-w-0">
                    <p className="bjm-ai-title">Asisten AI</p>
                    <p className="bjm-ai-subtitle">
                      {workshop?.shortName || 'Berkah Jaya Motor'}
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
                    ref={closeBtnRef}
                    type="button"
                    className="bjm-ai-close"
                    onClick={() => close()}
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

                    <div className="bjm-ai-starters" role="group" aria-label="Keluhan motor cepat">
                      {STARTER_PROMPTS.map((item, index) => (
                        <button
                          key={item.prompt}
                          type="button"
                          className="bjm-ai-starter"
                          style={{ '--starter-index': index }}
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

                    {Array.isArray(workshop?.faqs) && workshop.faqs.length > 0 && (
                      <div className="bjm-ai-faqs" role="group" aria-label="Pertanyaan umum">
                        <p className="bjm-ai-faqs-label">Pertanyaan umum</p>
                        <div className="bjm-ai-faqs-list">
                          {workshop.faqs.map((faq, idx) => (
                            <button
                              key={faq.question}
                              type="button"
                              className="bjm-ai-faq-btn"
                              style={{ '--starter-index': STARTER_PROMPTS.length + idx }}
                              onClick={() => askFaq(faq)}
                            >
                              <span>{faq.question}</span>
                              <ArrowUpRight size={14} className="bjm-ai-starter-arrow" aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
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
                          <div className="bjm-ai-msg-head">
                            <span className="bjm-ai-msg-label">
                              {message.ai ? 'Asisten AI' : 'Panduan Bengkel'}
                            </span>
                            {canSpeak && (
                              <button
                                type="button"
                                className="bjm-ai-speak"
                                data-speaking={speakingIndex === index || undefined}
                                aria-pressed={speakingIndex === index}
                                aria-label={
                                  speakingIndex === index
                                    ? 'Hentikan pembacaan suara'
                                    : 'Bacakan jawaban'
                                }
                                title={
                                  speakingIndex === index
                                    ? 'Hentikan suara'
                                    : 'Bacakan jawaban'
                                }
                                onClick={() => toggleSpeak(index, message.content)}
                              >
                                {speakingIndex === index ? (
                                  <Square size={11} fill="currentColor" aria-hidden="true" />
                                ) : (
                                  <Volume2 size={14} aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </div>
                          <p className="whitespace-pre-line">{message.content}</p>
                          {message.label && (
                            <button
                              type="button"
                              className="bjm-ai-action"
                              onClick={() => {
                                close({ restoreFocus: false })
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
                {voiceMode === 'speech' ? (
                  <p className="bjm-ai-voice-status" role="status" aria-live="polite">
                    <span className="bjm-ai-voice-dot" aria-hidden="true" />
                    Mendengarkan suara (Bahasa Indonesia)… hasil masuk ke kolom teks.
                  </p>
                ) : voiceMode === 'recording' ? (
                  <p className="bjm-ai-voice-status" role="status" aria-live="polite">
                    <span className="bjm-ai-voice-dot" aria-hidden="true" />
                    Merekam suara… klik tombol merah setelah selesai bicara.
                  </p>
                ) : transcribing ? (
                  <p className="bjm-ai-voice-error" role="status" aria-live="polite">
                    Mengubah suara menjadi teks…
                  </p>
                ) : voiceNotice ? (
                  <p className="bjm-ai-voice-error" role="status" aria-live="polite">
                    {voiceNotice}
                  </p>
                ) : null}
                <form
                  className="bjm-ai-composer"
                  data-listening={listening || undefined}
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
                    onChange={(e) => {
                      setDraft(e.target.value)
                      if (voiceNotice) setVoiceNotice('')
                    }}
                    placeholder={
                      voiceMode === 'recording'
                        ? 'Sedang merekam… klik merah untuk selesai'
                        : voiceMode === 'speech'
                          ? 'Bicara sekarang…'
                          : transcribing
                            ? 'Memproses suara…'
                            : 'Tulis keluhan motor...'
                    }
                  />
                  <button
                    type="button"
                    disabled={pending || transcribing}
                    aria-pressed={listening}
                    aria-label={
                      listening
                        ? 'Hentikan rekaman suara'
                        : 'Input suara (bicara ke teks)'
                    }
                    title={listening ? 'Hentikan suara' : 'Bicara ke teks'}
                    data-listening={listening || undefined}
                    onClick={toggleVoiceInput}
                    className="bjm-ai-mic"
                  >
                    {listening ? (
                      <Square size={13} fill="currentColor" aria-hidden="true" />
                    ) : (
                      <Mic size={17} strokeWidth={1.9} aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="submit"
                    disabled={pending || transcribing || !draft.trim()}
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
