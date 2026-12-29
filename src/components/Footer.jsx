import { ArrowUpRight } from 'lucide-react'
import { handleMorphAnchorClick } from '../utils/morphNavigate'
import './footer.css'

const FOOTER_SERVICES = [
  ['#anatomi', 'Anatomi motor'],
  ['#cek-oli', 'Perawatan berkala'],
  ['#estimasi', 'Estimasi servis'],
  ['#info-bengkel', 'Lokasi & jam buka'],
]

export default function Footer({ workshop }) {
  return (
    <footer className="workshop-footer" aria-label={workshop.brandName}>
      <div className="footer-panel">
        <div className="footer-columns">
          <div className="footer-intro">
            <div className="footer-brand">
              <span className="workshop-emblem" aria-hidden="true" />
              {workshop.shortName}
            </div>
            <p>{workshop.tagline}</p>
            <ul className="footer-services" aria-label="Layanan utama">
              {FOOTER_SERVICES.map(([href, label]) => (
                <li key={href}>
                  <a href={href} onClick={handleMorphAnchorClick}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <small>
              Panduan perawatan dan anatomi motor bersifat edukatif. Mekanik akan memastikan
              diagnosis dan biaya akhir setelah memeriksa motor di bengkel.
            </small>
            {workshop.isSampleData && <small>Data bengkel dan tarif masih berupa contoh.</small>}
          </div>

          <div className="footer-visit">
            <h2>Alamat</h2>
            <address>
              <a href={workshop.mapsUrl} target="_blank" rel="noopener noreferrer">
                {workshop.address} <ArrowUpRight aria-hidden="true" />
              </a>
            </address>
            <h2>Jam buka</h2>
            {workshop.hoursSummary.map(({ days, time }) => (
              <p key={days}>{days}<br />{time}</p>
            ))}
          </div>

          <div className="footer-contact">
            <h2>Hubungi bengkel</h2>
            <p>Ceritakan keluhan motormu atau tanyakan waktu yang pas untuk datang.</p>
            <a
              className="footer-chat"
              href={'https://wa.me/' + workshop.whatsappNumber}
              target="_blank"
              rel="noopener noreferrer"
            >
              {workshop.phoneDisplay}
              <span>WhatsApp <ArrowUpRight aria-hidden="true" /></span>
            </a>
          </div>
        </div>

        <p className="footer-colophon">
          VIBEIT 2026 · Informatics Expo UII · Tim Zhangg bebas katanya · SMK Telkom Purwokerto
        </p>
      </div>
    </footer>
  )
}
