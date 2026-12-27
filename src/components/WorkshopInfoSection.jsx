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
  ExternalLink,
  Users,
} from 'lucide-react'

const COMMITMENT_ICONS = {
  'shield-check': ShieldCheck,
  'receipt-text': ReceiptText,
  'package-check': PackageCheck,
  'messages-square': MessagesSquare,
}

const LEVEL_STYLES = {
  lengang: { badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', bar: 'bg-emerald-500' },
  sedang: { badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30', bar: 'bg-amber-400' },
  ramai: { badge: 'bg-red-500/15 text-red-300 border-red-500/30', bar: 'bg-[var(--color-status-danger)]' },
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
          <p className="text-xs font-bold tracking-[0.14em] text-[var(--color-workshop-accent)] uppercase">
            04 / Info bengkel
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
            Rencanakan kunjungan
          </h2>
          <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
            Jam buka, lokasi, dan cara kerja bengkel.
          </p>
        </div>

        {/* 4 Commitments */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {workshop.commitments.map((item, idx) => {
            const Icon = COMMITMENT_ICONS[item.icon] || ShieldCheck
            return (
              <article
                key={item.title}
                className="rounded-2xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-surface)] p-5 transition hover:-translate-y-0.5 hover:border-[var(--color-workshop-gold)]/50"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl chapter-selected">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-[var(--color-workshop-ink)]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-workshop-muted)]">
                  {item.description}
                </p>
              </article>
            )
          })}
        </div>

        {/* Hours, Crowd Pattern & Location */}
        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Hours & Crowd */}
          <div className="rounded-3xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-surface)] p-6 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-lg font-bold text-[var(--color-workshop-ink)]">
                <Clock className="h-5 w-5 text-[var(--color-workshop-gold)]" aria-hidden="true" />
                Jam Buka & Pola Keramaian
              </h3>
              <span
                className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${
                  liveStatus.isOpen
                    ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                    : liveStatus.label === 'Sedang Istirahat'
                      ? 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                      : 'border-white/15 bg-[var(--color-workshop-tint)] text-[var(--color-workshop-muted)]'
                }`}
              >
                {liveStatus.label} · {liveStatus.dayName}
              </span>
            </div>

            <div className="mt-4 divide-y divide-[var(--color-workshop-line)] rounded-2xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] px-4">
              {workshop.hoursSummary.map((row) => (
                <div
                  key={row.days}
                  className="flex flex-col gap-0.5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="font-medium text-[var(--color-workshop-ink)]">{row.days}</span>
                  <span className="shrink-0 font-semibold text-[var(--color-workshop-steel)] sm:text-right">
                    {row.time}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-bold tracking-wider text-[var(--color-workshop-muted)] uppercase">
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                Pola Keramaian
              </p>
              <div className="space-y-3">
                {workshop.crowdPattern.map((slot) => {
                  const st = LEVEL_STYLES[slot.level] || LEVEL_STYLES.sedang
                  return (
                    <div key={slot.window} className="rounded-xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] p-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[var(--color-workshop-ink)]">{slot.window} WIB</span>
                        <span className={`rounded-full border px-2 py-0.5 font-semibold capitalize ${st.badge}`}>
                          {slot.level}
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${st.bar}`}
                          style={{ width: `${slot.percent}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Location & Payment */}
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-white/12 bg-[#161c28] p-6 text-[#f8fafc] shadow-[0_24px_54px_rgba(0,0,0,0.48)] lg:col-span-6">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-[#e5b869] uppercase">
                Lokasi & Pembayaran
              </p>
              <h3 className="mt-2 flex items-start gap-2.5 font-display text-2xl font-semibold text-[#f8fafc]">
                <MapPin className="mt-1 h-6 w-6 shrink-0 text-[#ef4444]" aria-hidden="true" />
                {workshop.brandName}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">{workshop.address}</p>
              <p className="mt-1.5 text-xs text-slate-400">{workshop.landmark}</p>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={workshop.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#dc2626] px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:bg-[#ef4444]"
                >
                  Buka Google Maps
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href="#estimasi"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:border-white/35 hover:bg-white/10"
                >
                  Lihat Estimasi Servis
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-white/12 bg-[#0f131b] p-4">
              <p className="flex items-center gap-2 text-xs font-bold tracking-wider text-slate-300 uppercase">
                <CreditCard className="h-4 w-4 text-[var(--color-workshop-gold)]" aria-hidden="true" />
                Metode Pembayaran di Tempat
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {workshop.paymentMethods.map((method) => (
                  <span
                    key={method}
                    className="rounded-full border border-white/12 bg-white/8 px-3 py-1 text-xs font-semibold text-slate-100"
                  >
                    {method}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                Bayar di bengkel setelah pengerjaan selesai dan disetujui.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-bold tracking-[0.14em] text-[var(--color-workshop-accent)] uppercase">
              Tanya Jawab
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold text-[var(--color-workshop-ink)]">
              Pertanyaan umum
            </h3>
          </div>

          <div className="space-y-2.5 lg:col-span-8">
            {workshop.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx
              return (
                <div
                  key={faq.question}
                  className="overflow-hidden rounded-2xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-surface)] transition"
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
                      className={`h-5 w-5 shrink-0 text-[var(--color-workshop-muted)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${idx}`}
                      role="region"
                      aria-labelledby={`faq-btn-${idx}`}
                      className="border-t border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] px-5 py-4 text-sm leading-relaxed text-[var(--color-workshop-muted)]"
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
