import { useState } from 'react'
import {
  MapPin,
  CreditCard,
  ExternalLink,
  Eye,
  Map,
} from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'

export default function WorkshopInfoSection({ workshop, liveStatus }) {
  const [viewMode, setViewMode] = useState('streetview')
  const embedSrc =
    viewMode === 'streetview' && workshop.streetViewEmbedUrl
      ? workshop.streetViewEmbedUrl
      : workshop.mapEmbedUrl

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
          <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
            Lihat langsung tampilan depan bengkel di Jl. Senopati sebelum berangkat.
          </p>
        </div>

        <div className="visit-layout visit-layout--street">
          <div className="visit-map-card">
            <div className="visit-map-bar">
              <span className="visit-map-badge">
                {viewMode === 'streetview' ? 'Street View 360° · Jl. Senopati' : 'Peta Lokasi · Purwokerto Timur'}
              </span>
              <div className="visit-map-switch" role="group" aria-label="Mode tampilan lokasi">
                <button
                  type="button"
                  aria-pressed={viewMode === 'streetview'}
                  onClick={() => setViewMode('streetview')}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>Street View</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'map'}
                  onClick={() => setViewMode('map')}
                >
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
            <div className="visit-card-live">
              <span data-open={liveStatus.isOpen}>{liveStatus.label}</span>
              <span>{liveStatus.dayName} · {liveStatus.detail}</span>
            </div>

            <div className="visit-card-body">
              <h3>
                <MapPin size={17} aria-hidden="true" />
                {workshop.brandName}
              </h3>
              <address>{workshop.address}</address>
              <p>{workshop.landmark}</p>
              {workshop.ownerName && (
                <p className="mt-2">
                  {workshop.ownerName} · Berdiri sejak {workshop.establishedYear} · {workshop.experienceSummary}.
                </p>
              )}
            </div>

            <div className="visit-card-payment">
              <div className="visit-payment-head">
                <h4>
                  <CreditCard size={15} aria-hidden="true" />
                  Pembayaran di bengkel
                </h4>
                <span className="visit-card-methods">{workshop.paymentMethods.join(' · ')}</span>
              </div>
              <small>{workshop.paymentNote || 'Bayar setelah pengerjaan selesai dan disetujui.'}</small>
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
