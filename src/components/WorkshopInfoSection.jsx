import { motion, useReducedMotion } from 'motion/react'
import { selectionSpring } from '../utils/motion'
import { useEffect, useRef, useState } from 'react'
import {
  MapPin,
  CreditCard,
  ExternalLink,
  Eye,
  Map,
  MessageCircle,
  Copy,
  Check,
} from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import { getLiveWorkshopStatus } from '../utils/liveStatus.js'

export default function WorkshopInfoSection({ workshop, liveStatus }) {
  const reduced = useReducedMotion()
  const [viewMode, setViewMode] = useState('streetview')
  const [copiedAddress, setCopiedAddress] = useState(false)
  const [status, setStatus] = useState(() => liveStatus || getLiveWorkshopStatus(workshop))
  const copyTimerRef = useRef(null)
  const embedSrc =
    viewMode === 'streetview' && workshop.streetViewEmbedUrl
      ? workshop.streetViewEmbedUrl
      : workshop.mapEmbedUrl

  useEffect(() => {
    if (liveStatus) setStatus(liveStatus)
  }, [liveStatus])

  useEffect(() => {
    let timer
    function syncStatus() {
      clearTimeout(timer)
      if (document.hidden) return

      const now = new Date()
      const next = getLiveWorkshopStatus(workshop, now)
      setStatus((prev) =>
        prev.dayName === next.dayName &&
        prev.label === next.label &&
        prev.detail === next.detail &&
        prev.currentTimeLabel === next.currentTimeLabel &&
        prev.progressPct === next.progressPct
          ? prev
          : next
      )
      timer = setTimeout(syncStatus, 60_000 - (now.getTime() % 60_000))
    }

    syncStatus()
    document.addEventListener('visibilitychange', syncStatus)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', syncStatus)
    }
  }, [workshop])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    }
  }, [])

  const handleCopyAddress = async () => {
    let copied = false
    try {
      await navigator.clipboard.writeText(workshop.address)
      copied = true
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = workshop.address
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        copied = Boolean(document.execCommand('copy'))
      } finally {
        document.body.removeChild(textarea)
      }
    }
    if (!copied) return
    setCopiedAddress(true)
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopiedAddress(false), 2200)
  }

  const contacts = workshop.whatsappContacts?.length
    ? workshop.whatsappContacts
    : [
        {
          id: 'business',
          label: 'WA Bisnis',
          whatsappNumber: workshop.whatsappNumber,
          phoneDisplay: workshop.phoneDisplay,
          isPrimary: true,
        },
      ]
  const progressPct = Math.max(0, Math.min(100, Number(status.progressPct) || 0))
  const openLabel = status.openLabel || '08.00'
  const closeLabel = status.closeLabel || '17.00'

  return (
    <section
      id="info-bengkel"
      className="workshop-chapter"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="chapter-title">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Lokasi bengkel
          </h2>
        </div>

        <div className="visit-layout visit-layout--street">
          <div className="visit-map-card">
            <div className="visit-map-bar">
              <span className="visit-map-badge">
                {viewMode === 'streetview'
                  ? `Street View 360° · ${(workshop.address || workshop.area || 'Lokasi Bengkel').split(',')[0].trim()}`
                  : `Peta Lokasi · ${workshop.area || 'Purwokerto'}`}
              </span>
              <div className="visit-map-switch" role="group" aria-label="Mode tampilan lokasi">
                <button
                  type="button"
                  aria-pressed={viewMode === 'streetview'}
                  onClick={() => setViewMode('streetview')}
                >
                  {viewMode === 'streetview' && (
                    <motion.span className="visit-map-pill" aria-hidden="true" layoutId="visit-map-mode"
                      transition={reduced ? { duration: 0 } : selectionSpring} />
                  )}
                  <Eye size={14} aria-hidden="true" />
                  <span>Street View</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'map'}
                  onClick={() => setViewMode('map')}
                >
                  {viewMode === 'map' && (
                    <motion.span className="visit-map-pill" aria-hidden="true" layoutId="visit-map-mode"
                      transition={reduced ? { duration: 0 } : selectionSpring} />
                  )}
                  <Map size={14} aria-hidden="true" />
                  <span>Peta</span>
                </button>
              </div>
            </div>
            <div className="visit-map-frame">
              <img
                src="/tur/bjm-trail/01.webp"
                alt=""
                aria-hidden="true"
                className="visit-map-backdrop"
                loading="lazy"
                decoding="async"
              />
              <iframe
                key={viewMode}
                title={
                  viewMode === 'streetview'
                    ? `Street View depan ${workshop.shortName}`
                    : `Peta lokasi ${workshop.shortName}`
                }
                src={embedSrc}
                allow="accelerometer; gyroscope; fullscreen"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>

          <div className="visit-card">
            <div className="visit-band visit-band--hours">
              <div className="visit-live-head">
                <span className="visit-live-status" data-open={status.isOpen}>
                  {status.label}
                </span>
                <span className="visit-live-detail">
                  {status.dayName} · {status.detail}
                </span>
              </div>

              <div className="visit-timeline" aria-label={`Jam operasional ${openLabel} sampai ${closeLabel} WIB`}>
                <div className="visit-timeline-track" aria-hidden="true">
                  <span
                    className="visit-timeline-fill"
                    data-open={status.isOpen}
                    style={{ width: `${progressPct}%` }}
                  />
                  <span
                    className="visit-timeline-marker"
                    data-open={status.isOpen}
                    style={{ left: `${progressPct}%` }}
                  />
                </div>
                <div className="visit-timeline-labels">
                  <span>{openLabel}</span>
                  {status.currentTimeLabel && (
                    <span className="visit-timeline-now">{status.currentTimeLabel}</span>
                  )}
                  <span>{closeLabel} WIB</span>
                </div>
              </div>
            </div>

            <div className="visit-band visit-band--address">
              <div className="visit-addr-head">
                <h3>
                  <MapPin size={16} aria-hidden="true" />
                  {workshop.brandName}
                </h3>
                <button
                  type="button"
                  className="visit-copy-btn"
                  data-copied={copiedAddress || undefined}
                  onClick={handleCopyAddress}
                  aria-live="polite"
                >
                  {copiedAddress ? (
                    <>
                      <Check size={13} strokeWidth={2.5} aria-hidden="true" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} strokeWidth={2} aria-hidden="true" />
                      <span>Salin alamat</span>
                    </>
                  )}
                </button>
              </div>
              <address>{workshop.address}</address>
              <p>{workshop.landmark}</p>
              {workshop.ownerName && (
                <p className="visit-owner-line">
                  {workshop.ownerName} · Berdiri sejak {workshop.establishedYear} · {workshop.experienceSummary}.
                </p>
              )}
            </div>

            <div className="visit-band visit-band--meta">
              <div className="visit-meta-block">
                <div className="visit-payment-head">
                  <h4>
                    <CreditCard size={14} aria-hidden="true" />
                    Pembayaran
                  </h4>
                  <span className="visit-card-methods">{workshop.paymentMethods.join(' · ')}</span>
                </div>
                <small>{workshop.paymentNote || 'Bayar setelah pengerjaan selesai dan disetujui.'}</small>
              </div>

              <div className="visit-meta-block visit-meta-block--contacts">
                <h4>
                  <MessageCircle size={14} aria-hidden="true" />
                  Kontak WhatsApp
                </h4>
                <div className="visit-contact-list">
                  {contacts.map((contact) => (
                    <a
                      key={contact.id}
                      href={'https://wa.me/' + contact.whatsappNumber}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        contact.isPrimary
                          ? 'visit-contact-line'
                          : 'visit-contact-line visit-contact-line--backup'
                      }
                    >
                      <span className="visit-contact-label">
                        {contact.label || (contact.isPrimary ? 'WA Bisnis' : 'Cadangan')}
                      </span>
                      <span className="visit-contact-num">
                        {contact.phoneDisplay}
                        <ExternalLink size={12} aria-hidden="true" />
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="visit-actions">
              <a
                href={workshop.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Buka di Google Maps
                <ExternalLink size={14} aria-hidden="true" />
              </a>
              <a
                href="#estimasi"
                className="visit-action-secondary"
                onClick={handleMorphAnchorClick}
              >
                Lihat estimasi servis
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
