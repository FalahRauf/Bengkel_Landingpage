import { useState } from 'react'
import {
  MapPin,
  Clock,
  CreditCard,
  ShieldCheck,
  ReceiptText,
  PackageCheck,
  MessagesSquare,
  ChevronDown,
  Users,
} from 'lucide-react'
import { getWeeklyHours } from '../utils/liveStatus'
import { handleMorphAnchorClick } from '../utils/morphNavigate'

const COMMITMENT_ICONS = {
  'shield-check': ShieldCheck,
  'receipt-text': ReceiptText,
  'package-check': PackageCheck,
  'messages-square': MessagesSquare,
}

export default function WorkshopInfoSection({ workshop, liveStatus }) {
  const [openFaq, setOpenFaq] = useState(-1)

  return (
    <section
      id="info-bengkel"
      className="workshop-chapter"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="chapter-title">
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Lokasi & jam buka
          </h2>
          <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
            Cek jam yang lebih lengang sebelum berangkat.
          </p>
        </div>

        <div className="visit-layout">
          <div className="visit-address">
            <iframe
              title={`Peta lokasi ${workshop.shortName}`}
              src={workshop.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
            <div>
              <h3><MapPin size={17} aria-hidden="true" />{workshop.brandName}</h3>
              <address>{workshop.address}</address>
              <p>{workshop.landmark}</p>
              {workshop.ownerName && (
                <p className="mt-1.5">
                  {workshop.ownerName} · Berdiri sejak {workshop.establishedYear} · {workshop.experienceSummary}.
                </p>
              )}
              <div className="visit-actions">
                <a href="#estimasi" onClick={handleMorphAnchorClick}>Lihat estimasi servis</a>
              </div>
            </div>
          </div>
          <div className="visit-times">
            <div className="visit-live">
              <span data-open={liveStatus.isOpen}>{liveStatus.label}</span>
              <span>{liveStatus.dayName} · {liveStatus.detail}</span>
            </div>
            <h3><Clock size={16} aria-hidden="true" /> Jam operasional</h3>
            <dl>
              {getWeeklyHours(workshop.hours).map(({ name, time }) => (
                <div key={name} aria-current={name === liveStatus.dayName ? 'date' : undefined}>
                  <dt>{name}{name === liveStatus.dayName && <span> · Hari ini</span>}</dt>
                  <dd>{time}</dd>
                </div>
              ))}
            </dl>
            <h3><Users size={16} aria-hidden="true" /> Pola keramaian</h3>
            <div className="crowd-list">
              {workshop.crowdPattern.map(slot=>(
                <div key={slot.window} data-level={slot.level}>
                  <span>{slot.window} WIB</span>
                  <div aria-hidden="true"><i style={{width:slot.percent+'%'}}/></div>
                  <span>{slot.level}</span>
                </div>
              ))}
            </div>
            <div className="visit-payment">
              <div className="visit-payment-head">
                <h3><CreditCard size={16} aria-hidden="true" /> Pembayaran di bengkel</h3>
                <span className="visit-payment-methods">{workshop.paymentMethods.join(' · ')}</span>
              </div>
              <small>{workshop.paymentNote || 'Bayar setelah pengerjaan selesai dan disetujui.'}</small>
            </div>
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-12">
          <h3 className="font-display lg:col-span-4">Cara kerja kami</h3>
          <ul className="grid gap-7 sm:grid-cols-2 lg:col-span-8">
            {workshop.commitments.map(item => {
              const Icon = COMMITMENT_ICONS[item.icon] || ShieldCheck
              return (
                <li key={item.title} className="flex items-start gap-4">
                  <Icon className="mt-1 size-5 shrink-0 text-[var(--color-workshop-gold)]" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">{item.title}</h4>
                    <p className="mt-1 text-sm text-[var(--color-workshop-muted)]">{item.description}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        {/* FAQ */}
        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="mt-2 font-display text-2xl font-bold text-[var(--color-workshop-ink)]">
              Pertanyaan umum
            </h3>
          </div>

          <div className="lg:col-span-8 border-t border-[var(--color-workshop-line)]">
            {workshop.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={faq.question}
                  className="border-b border-[var(--color-workshop-line)]"
                >
                  <button
                    id={`faq-btn-${idx}`}
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${idx}`}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition duration-200 hover:bg-white/5"
                  >
                    <span className="text-sm font-bold text-[var(--color-workshop-ink)]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0 text-[var(--color-workshop-muted)]"
                    />
                  </button>
                  <div
                    id={`faq-panel-${idx}`}
                    role="region"
                    aria-labelledby={`faq-btn-${idx}`}
                    aria-hidden={!isOpen}
                    data-open={isOpen}
                    className="faq-panel"
                  >
                    <div className="faq-panel-inner">
                      <div className="faq-panel-body border-t border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] px-5 py-4 text-sm leading-relaxed text-[var(--color-workshop-muted)]">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
