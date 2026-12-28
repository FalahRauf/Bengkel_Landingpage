import { useState } from 'react'
import { Clock, Check, Package, MessageCircle, Plus, ReceiptText, X, ChevronDown } from 'lucide-react'
import {
  serviceCategories,
  services,
  isServiceAvailableForVehicle,
  sparePartCatalog,
  formatRupiahRange,
} from '../../data/services.js'
import { oilSchedules, resolveVehicleModelLabel } from '../../data/oilSchedule.js'

const CUSTOM_PLACEHOLDERS = {
  matic: 'Misal: Vespa Sprint, Burgman',
  bebek: 'Contoh: Honda Astrea, Suzuki Shogun...',
  sport: 'Contoh: Kawasaki W175, Honda Tiger...',
}

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return '~0 menit'
  if (minutes < 60) return `~${minutes} menit`
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60
  if (remainder === 0) return `~${hours} jam`
  return `~${hours} jam ${remainder} menit`
}

export default function ServiceEstimator({
  vehicleType,
  onChangeVehicleType,
  modelId,
  onChangeModelId,
  customModelName,
  onChangeCustomModelName,
  selectedServices,
  onToggleService,
  onChangePartOption,
  onOpenBrief,
}) {
  const [activeCategory, setActiveCategory] = useState('paket')
  const [expandedIds, setExpandedIds] = useState({})
  const [showPartsCatalog, setShowPartsCatalog] = useState(false)

  const toggleDetail = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const currentSchedule = oilSchedules[vehicleType] || oilSchedules.matic
  const selectedModel = currentSchedule.models.find((m) => m.id === modelId) || currentSchedule.models[0]
  const isOtherModel = Boolean(selectedModel?.isOther)
  const activeVehicleLabel = resolveVehicleModelLabel(vehicleType, modelId, customModelName)
  const customPlaceholder = CUSTOM_PLACEHOLDERS[vehicleType] || 'Contoh: Tulis merek & tipe motor...'

  const availableServices = services.filter((svc) =>
    isServiceAvailableForVehicle(svc, vehicleType, modelId)
  )

  const filteredServices = availableServices.filter(
    (svc) => activeCategory === 'all' || svc.category === activeCategory
  )

  const selectedEntries = availableServices
    .filter((svc) => Boolean(selectedServices[svc.id]))
    .map((svc) => {
      const optId = selectedServices[svc.id]
      const opt = svc.partOptions.find((o) => o.id === optId) || svc.partOptions[0]
      return { svc, opt }
    })

  const categoryCounts = serviceCategories.reduce((acc, cat) => {
    acc[cat.id] =
      cat.id === 'all'
        ? availableServices.length
        : availableServices.filter((svc) => svc.category === cat.id).length
    return acc
  }, {})

  const totals = selectedEntries.reduce(
    (acc, { svc, opt }) => ({
      min: acc.min + (svc.serviceFeeMin || 0) + (opt?.priceMin || 0),
      max: acc.max + (svc.serviceFeeMax || 0) + (opt?.priceMax || 0),
      sameDayMinutes: acc.sameDayMinutes + (svc.isMultiDay ? 0 : svc.durationMinutes || 0),
      multiDayLabels:
        svc.isMultiDay && svc.durationLabel
          ? [...acc.multiDayLabels, svc.durationLabel]
          : acc.multiDayLabels,
    }),
    { min: 0, max: 0, sameDayMinutes: 0, multiDayLabels: [] }
  )

  const totalDurationLabel =
    totals.multiDayLabels.length === 0
      ? formatDuration(totals.sameDayMinutes)
      : totals.sameDayMinutes === 0
        ? totals.multiDayLabels.join(' + ')
        : `${formatDuration(totals.sameDayMinutes)} + inap (${totals.multiDayLabels.join(', ')})`

  return (
    <section id="estimasi" className="workshop-chapter">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="chapter-title">
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--color-workshop-ink)] sm:text-4xl">
              Estimasi servis
            </h2>
            <p className="mt-3 text-base text-[var(--color-workshop-muted)]">
              Pilih layanan untuk melihat perkiraan biaya dan waktu pengerjaan.
            </p>
          </div>
        {/* Vehicle Type & Model Selector */}
        <div className="service-vehicle">
          <div className={`grid gap-3 sm:grid-cols-2 ${isOtherModel ? 'lg:grid-cols-3' : ''}`}>
            <div>
              <label
                htmlFor="estimator-vehicle-type"
                className="mb-1.5 block text-xs font-bold tracking-wider text-[var(--color-workshop-steel)] uppercase"
              >
                Jenis motor
              </label>
              <select
                id="estimator-vehicle-type"
                value={vehicleType}
                onChange={(e) => onChangeVehicleType?.(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-workshop-ink)] outline-none transition focus:border-[var(--color-workshop-accent)]"
              >
                <option value="matic" className="bg-[var(--color-workshop-surface)] text-[var(--color-workshop-ink)]">Matic</option>
                <option value="bebek" className="bg-[var(--color-workshop-surface)] text-[var(--color-workshop-ink)]">Manual / Bebek (Gigi Tanpa Kopling)</option>
                <option value="sport" className="bg-[var(--color-workshop-surface)] text-[var(--color-workshop-ink)]">Sport / Manual Kopling</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="estimator-vehicle-model"
                className="mb-1.5 block text-xs font-bold tracking-wider text-[var(--color-workshop-steel)] uppercase"
              >
                Merek dan model
              </label>
              <select
                id="estimator-vehicle-model"
                value={selectedModel?.id || ''}
                onChange={(e) => onChangeModelId?.(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-workshop-ink)] outline-none transition focus:border-[var(--color-workshop-accent)]"
              >
                {currentSchedule.models.map((m) => (
                  <option key={m.id} value={m.id} className="bg-[var(--color-workshop-surface)] text-[var(--color-workshop-ink)]">
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {isOtherModel && (
              <div className="sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="estimator-custom-model"
                  className="mb-1.5 block text-xs font-bold tracking-wider text-[var(--color-workshop-steel)] uppercase"
                >
                  Tulis Merek / Model Lainnya
                </label>
                <input
                  id="estimator-custom-model"
                  type="text"
                  maxLength={60}
                  value={customModelName}
                  onChange={(e) => onChangeCustomModelName?.(e.target.value)}
                  placeholder={customPlaceholder}
                  className="w-full rounded-xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-workshop-ink)] placeholder:text-slate-500 outline-none transition focus:border-[var(--color-workshop-accent)]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Category Filter */}
        <div className="service-filters" role="group" aria-label="Kategori servis">
          {serviceCategories.map((cat) => {
            const active = cat.id === activeCategory
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveCategory(cat.id)}
              >
                {cat.label} <span>{categoryCounts[cat.id] ?? 0}</span>
              </button>
            )
          })}
        </div>

        {selectedEntries.length>0 && (
          <a href="#ringkasan-servis" className="mt-4 flex min-h-11 items-center justify-between gap-2 border-t text-sm lg:hidden">
            <span>Lihat ringkasan ({selectedEntries.length})</span>
            <strong>{formatRupiahRange(totals.min,totals.max)}</strong>
          </a>
        )}
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-12">
          {/* Service List */}
          <div className="service-list lg:col-span-8">
            {filteredServices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--color-workshop-line)] bg-[var(--color-workshop-surface)] p-6 text-center text-sm text-[var(--color-workshop-muted)] sm:col-span-2">
                Tidak ada layanan pada kategori ini untuk jenis motor yang dipilih.
              </div>
            ) : filteredServices.map((svc) => {
              const selectedOptId = selectedServices[svc.id]
              const isSelected = Boolean(selectedOptId)
              const activeOpt = svc.partOptions.find((o) => o.id === selectedOptId) || svc.partOptions[0]
              const combinedMin = (svc.serviceFeeMin || 0) + (activeOpt?.priceMin || 0)
              const combinedMax = (svc.serviceFeeMax || 0) + (activeOpt?.priceMax || 0)
              return (
                <article key={svc.id} className="service-row" data-selected={isSelected}>
                  <button type="button" className="service-pick" aria-pressed={isSelected}
                    onClick={() => onToggleService(svc.id,svc.partOptions[0]?.id)}>
                    <span className="service-check">{isSelected ? <Check size={18}/> : <Plus size={18}/>}</span>
                    <span className="service-name">{svc.name}</span>
                    <span className="service-price">{formatRupiahRange(combinedMin,combinedMax)}</span>
                  </button>
                  <div className="service-meta">
                    <span><Clock size={14} aria-hidden="true"/>{svc.durationLabel || formatDuration(svc.durationMinutes)}</span>
                    <button type="button" aria-expanded={Boolean(expandedIds[svc.id])}
                      onClick={()=>toggleDetail(svc.id)}>
                      {expandedIds[svc.id] ? 'Tutup detail' : 'Detail & pilihan'} <ChevronDown size={15}/>
                    </button>
                  </div>
                  {svc.symptomHint && <p>{svc.symptomHint}</p>}
                  {expandedIds[svc.id] && <p>{svc.description}
                    {svc.requiresLiquidCooling && selectedModel?.liquidCooled === null && ' (Berlaku jika motor beradiator.)'}
                  </p>}
                  {(isSelected || expandedIds[svc.id]) && (
                    <div className="service-options" role="group" aria-label={'Pilihan ' + svc.name}>
                      {svc.partOptions.map(opt => (
                        <button type="button" key={opt.id} aria-pressed={isSelected && activeOpt.id === opt.id}
                          onClick={()=>onChangePartOption(svc.id,opt.id)}>
                          {opt.label}
                          <small>{opt.priceMin || opt.priceMax ? '+ ' + formatRupiahRange(opt.priceMin,opt.priceMax) : 'Termasuk jasa'}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
          <aside id="ringkasan-servis" className="service-receipt lg:col-span-4" tabIndex={0} aria-label="Ringkasan servis">
            <header><ReceiptText size={22}/> Ringkasan servis <span>{selectedEntries.length}</span></header>
            <h3>{activeVehicleLabel}</h3>
            {selectedEntries.length === 0 ? (
              <p>Tekan + di samping nama layanan untuk menambahkannya ke estimasi.</p>
            ) : (
              <ul>{selectedEntries.map(({svc,opt})=>(
                <li key={svc.id}>
                  <div>{svc.name}<small>{opt?.label}</small>
                    <small>{formatRupiahRange((svc.serviceFeeMin||0)+(opt?.priceMin||0),(svc.serviceFeeMax||0)+(opt?.priceMax||0))}</small>
                  </div>
                  <button type="button" aria-label={'Hapus '+svc.name} onClick={()=>onToggleService(svc.id,opt?.id)}><X size={17}/></button>
                </li>
              ))}</ul>
            )}
            <div className="receipt-total" aria-live="polite">
              <span>Estimasi total</span>
              <strong>{selectedEntries.length ? formatRupiahRange(totals.min,totals.max) : '—'}</strong>
              {selectedEntries.length>0 && <span>Perkiraan durasi {totalDurationLabel}</span>}
            </div>
            {selectedEntries.length>0 && (
              <button type="button" onClick={onOpenBrief}><MessageCircle size={18}/>Tinjau pesan WhatsApp</button>
            )}
            <p>Estimasi mencakup jasa dan suku cadang yang dipilih. Harga akhir mengikuti pemeriksaan mekanik.</p>
          </aside>
        </div>

        {/* Collapsible Spare Part Availability Catalog */}
        <div className="mt-12 rounded-3xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-surface)] p-4 sm:p-6">
          <button
            type="button"
            aria-expanded={showPartsCatalog}
            onClick={() => setShowPartsCatalog((v) => !v)}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 text-left"
          >
            <span className="flex items-center gap-2 text-base font-bold text-[var(--color-workshop-ink)] sm:text-lg">
              <Package className="h-5 w-5 shrink-0 text-[var(--color-workshop-steel)]" aria-hidden="true" />
              Stok Spare Part Umum ({sparePartCatalog.length} kategori)
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[var(--color-workshop-steel)]">
              {showPartsCatalog ? 'Tutup' : 'Lihat daftar'}
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 transition-transform duration-200 ${
                  showPartsCatalog ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {showPartsCatalog && (
            <div className="mt-4 border-t border-[var(--color-workshop-line)] pt-4">
              <p className="mb-4 text-xs text-[var(--color-workshop-muted)]">
                Konfirmasi ketersediaan tipe motor Anda via WhatsApp sebelum datang.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {sparePartCatalog.map((part) => (
                  <div
                    key={part.id}
                    className="rounded-xl border border-[var(--color-workshop-line)] bg-[var(--color-workshop-bg)]/50 p-3.5"
                  >
                    <span className="text-[10px] font-bold tracking-wider text-[var(--color-workshop-gold)] uppercase">
                      {part.category}
                    </span>
                    <p className="mt-0.5 text-sm font-semibold text-[var(--color-workshop-ink)]">
                      {part.name}
                    </p>
                    <p className="mt-1 text-xs text-[var(--color-workshop-muted)]">{part.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
