import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import BrandMark from './BrandMark'
import './footer.css'

const FOOTER_NAV = [
  ['#beranda', 'Beranda'],
  ['#tentang-bengkel', 'Tentang Bengkel'],
  ['#galeri-bengkel', 'Galeri Bengkel'],
  ['#anatomi', 'Anatomi Motor'],
  ['#cek-oli', 'Perawatan Berkala'],
  ['#estimasi', 'Estimasi Servis'],
  ['#info-bengkel', 'Lokasi bengkel'],
]

export default function Footer({ workshop }) {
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
                    EST. {workshop.establishedYear || 2020} · PURWOKERTO
                  </span>
                </div>
              </div>
              <p className="footer-desc">
                Bengkel motor di {workshop.area}. {workshop.tagline}
              </p>
              <small className="footer-note">
                Panduan perawatan dan anatomi motor bersifat edukatif. Mekanik akan memastikan
                diagnosis dan biaya akhir setelah memeriksa motor di bengkel.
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
                        {contact.isPrimary ? contact.label : 'Cadangan · Mas Febri'}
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
                <div className="footer-hours">
                  {workshop.hoursSummary.map(({ days, time }) => (
                    <p key={days}>
                      <strong>{days}</strong>
                      <span>{time}</span>
                    </p>
                  ))}
                </div>
                <p className="footer-payment">Tunai &amp; Transfer Bank · Nota berstempel</p>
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
        </div>
      </div>
    </footer>
  )
}
