import React from 'react'
import { createRoot } from 'react-dom/client'
import Hero from './components/Hero'
import BrandMark from './components/BrandMark'
import { workshop } from './data/workshop'
import { getLiveWorkshopStatus } from './utils/liveStatus'
import motorcycle from './preview-honda-beat.webp'
import './preview.css'

function Preview() {
  const status = getLiveWorkshopStatus(workshop)
  return (
    <>
      <header className="bjm-nav">
        <div className="bjm-bar">
          <a className="bjm-home" href="#beranda" aria-label="Kembali ke atas"><BrandMark /></a>
        </div>
      </header>
      <main>
        <Hero workshop={workshop} liveStatus={status} />
        <section id="anatomi" className="preview-studio">
          <div>
            <p>Studio Bedah Anatomi</p>
            <h2>Bedah motor</h2>
            <img src={motorcycle} alt="Honda BeAT dilihat dari samping" />
          </div>
        </section>
        <section id="estimasi" className="preview-section">
          <h2>Estimasi servis</h2>
          <p>Titik tujuan tombol estimasi pada prototipe hero.</p>
        </section>
        <section id="info-bengkel" className="preview-section">
          <h2>Info bengkel</h2>
          <p>{workshop.area}</p>
          <p>{status.label} · {status.detail}</p>
        </section>
      </main>
    </>
  )
}

createRoot(document.getElementById('root')).render(<Preview />)
