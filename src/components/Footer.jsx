import { ArrowUpRight } from 'lucide-react'
import ModularMark from './ModularMark'
import BrandMark from './BrandMark'
import './footer.css'

export default function Footer({ workshop }) {
  return (
    <footer className="workshop-footer" aria-label={workshop.brandName}>
      <div className="footer-panel">
        <div className="footer-columns">
          <div className="footer-intro">
            <span className="footer-brand-wrap"><BrandMark /></span>
            <p>{workshop.tagline}</p>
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
            <a className="footer-chat" href={'https://wa.me/' + workshop.whatsappNumber}
              target="_blank" rel="noopener noreferrer">
              {workshop.phoneDisplay}
              <span>WhatsApp <ArrowUpRight aria-hidden="true" /></span>
            </a>
          </div>
        </div>

        <div className="footer-signature" aria-hidden="true"><ModularMark /></div>
        <p className="footer-colophon">
          VIBEIT 2026 · Informatics Expo UII · Tim Zhangg bebas katanya · SMK Telkom Purwokerto (XI PPLG 2)
        </p>
      </div>
    </footer>
  )
}
