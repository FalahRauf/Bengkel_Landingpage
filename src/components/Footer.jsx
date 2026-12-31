import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import ParticleName from './ParticleName'
import BrandMark from './BrandMark'
import './footer.css'

const FOOTER_NAV = [
  ['#beranda', 'Beranda'],
  ['#tentang-bengkel', 'Tentang Bengkel'],
  ['#galeri-bengkel', 'Galeri Bengkel'],
  ['#anatomi', 'Anatomi Motor'],
  ['#cek-oli', 'Perawatan Berkala'],
  ['#estimasi', 'Estimasi Servis'],
  ['#info-bengkel', 'Lokasi Bengkel'],
]

const FOOTER_DAYS = [
  [1, 'Senin'],
  [2, 'Selasa'],
  [3, 'Rabu'],
  [4, 'Kamis'],
  [5, 'Jumat'],
  [6, 'Sabtu'],
  [0, 'Minggu'],
]

const WEEKDAY_KEY_TO_INDEX = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

function getTodayWibDayIndex(timezone = 'Asia/Jakarta') {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      weekday: 'short',
    }).format(new Date())
    return WEEKDAY_KEY_TO_INDEX[weekday] ?? new Date().getDay()
  } catch {
    return new Date().getDay()
  }
}

function formatHoursSlot(entry) {
  if (!entry) return 'Tutup'
  const sessions = (Array.isArray(entry) ? entry : [entry]).filter(
    (s) => s && typeof s.open === 'string' && typeof s.close === 'string'
  )
  if (!sessions.length) return 'Tutup'
  return (
    sessions
      .map((s) => `${s.open.replace(':', '.')} – ${s.close.replace(':', '.')}`)
      .join(', ') + ' WIB'
  )
}

export default function Footer({ workshop }) {
  const todayDayIndex = getTodayWibDayIndex(workshop.timezone)
  const dailyHours = workshop.hours
    ? FOOTER_DAYS.map(([dayIndex, label]) => ({
        dayIndex,
        days: label,
        time: formatHoursSlot(workshop.hours[dayIndex]),
      }))
    : (workshop.hoursSummary || []).map((item) => ({
        dayIndex: -1,
        days: item.days,
        time: item.time,
      }))
  const uniformHours =
    dailyHours.length === 7 && dailyHours.every((entry) => entry.time === dailyHours[0].time)
      ? dailyHours[0].time
      : null
  const todayLabel = dailyHours.find((entry) => entry.dayIndex === todayDayIndex)?.days
  return (
    <footer className="workshop-footer" aria-label={workshop.brandName}>
      <div className="footer-panel">
        <div className="footer-inner">
          <div className="footer-columns">
            <div className="footer-intro">
              <div className="footer-brand">
                <span className="footer-brand-emblem" aria-hidden="true">
                  <BrandMark variant="pro" className="footer-emblem-svg" />
                </span>
                <div className="footer-brand-lockup">
                  <span className="footer-brand-name">{workshop.shortName}</span>
                  <span className="footer-brand-meta">
                    EST. {workshop.establishedYear || 2020} · {((workshop.area || 'Purwokerto').split(',').at(-1) || 'Purwokerto').trim().toUpperCase()}
                  </span>
                </div>
              </div>
              <p className="footer-desc">
                Bengkel motor di {workshop.area}. {workshop.tagline}
              </p>
              <small className="footer-note">
                Panduan perawatan, anatomi motor, dan kisaran biaya di website bersifat edukasi
                serta estimasi gambaran awal agar Anda bisa berjaga-jaga. Diagnosis dan biaya akhir
                menyesuaikan bagian yang diganti, perbaikan, serta kondisi motor setelah diperiksa
                mekanik.
              </small>
              {workshop.isSampleData && (
                <small className="footer-note">Data bengkel dan tarif masih berupa contoh.</small>
              )}
            </div>

            <nav className="footer-nav" aria-label="Navigasi halaman">
              <h2 className="footer-heading">Navigasi</h2>
              <ul className="footer-nav-list">
                {FOOTER_NAV.map(([href, label]) => (
                  <li key={href}>
                    <a href={href} onClick={handleMorphAnchorClick}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <div className="footer-contact">
              <h2 className="footer-heading">Kontak</h2>
              <div className="footer-chat-list">
                {(workshop.whatsappContacts?.length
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
                ).map((contact) => (
                  <a
                    key={contact.id}
                    className={
                      contact.isPrimary ? 'footer-chat' : 'footer-chat footer-chat--backup'
                    }
                    href={'https://wa.me/' + contact.whatsappNumber}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <div className="footer-chat-num">
                      <strong>{contact.phoneDisplay}</strong>
                      <small>
                        {contact.label || (contact.isPrimary ? 'WA Bisnis' : 'Cadangan')}
                      </small>
                    </div>
                    <span>
                      {contact.isPrimary ? 'WhatsApp' : 'Alternatif'}{' '}
                      <ArrowUpRight aria-hidden="true" />
                    </span>
                  </a>
                ))}
              </div>
              <div className="footer-contact-details">
                <address className="footer-address">
                  <a href={workshop.mapsUrl} target="_blank" rel="noopener noreferrer">
                    {workshop.address} <ArrowUpRight aria-hidden="true" />
                  </a>
                </address>
              </div>
            </div>

            <div className="footer-schedule">
              <h2 className="footer-heading">Jam buka</h2>
              <div>
                {uniformHours && (
                  <p className="footer-hours-compact" aria-label="Jam buka bengkel">
                    <span className="footer-hours-compact-day">
                      <strong>Setiap hari</strong>
                      {todayLabel && (
                        <span className="footer-hours-today">{todayLabel} · Hari ini</span>
                      )}
                    </span>
                    <span className="footer-hours-compact-time">{uniformHours}</span>
                  </p>
                )}
                <dl
                  className="footer-hours"
                  data-uniform={uniformHours ? 'true' : undefined}
                  aria-label="Jam buka bengkel"
                >
                  {dailyHours.map(({ dayIndex, days, time }) => {
                    const isToday = dayIndex === todayDayIndex
                    return (
                      <div
                        key={days}
                        className="footer-hours-row"
                        data-today={isToday || undefined}
                      >
                        <dt>
                          {days}
                          {isToday && <span className="footer-hours-today">Hari ini</span>}
                        </dt>
                        <dd>{time}</dd>
                      </div>
                    )
                  })}
                </dl>
                <p className="footer-payment">
                  {(workshop.paymentMethods || ['Tunai', 'Transfer Bank']).join(' & ')} · Nota berstempel
                </p>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <p className="footer-colophon">
              VIBEIT 2026 · Informatics Expo UII · Tim Zhangg bebas katanya · SMK Telkom Purwokerto
            </p>
            <a href="#beranda" onClick={handleMorphAnchorClick} className="footer-top-link">
              Kembali ke atas <ArrowUp aria-hidden="true" />
            </a>
          </div>
          <ParticleName name={workshop.shortName} />
        </div>
      </div>
    </footer>
  )
}
