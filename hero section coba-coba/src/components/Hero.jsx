import { useLayoutEffect, useRef } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import '@fontsource-variable/bricolage-grotesque'
import { mountStickers, tools } from './stickerMotion'
import gear from '../../stiker/roda-gigi.png'
import './stickerHero.css'

const images = import.meta.glob('../../stiker/*.png', { eager: true, import: 'default' })

export default function Hero({ workshop, liveStatus }) {
  const section = useRef(null)
  useLayoutEffect(() => mountStickers(section.current), [])

  return (
    <section id="beranda" className="tool-hero" ref={section}>
      <div className="tool-stage">
        <div className="tool-field" aria-hidden="true">
          {tools.map(([name]) => (
            <div className="tool-piece" key={name}>
              <img src={images['../../stiker/' + name + '.png']} alt="" draggable={false} />
            </div>
          ))}
        </div>
        <div className="tool-copy">
          <a className="tool-status" href="#info-bengkel" data-open={liveStatus.isOpen}>
            <span>{liveStatus.label}</span>
            {liveStatus.detail}
          </a>
          <h1>{workshop.shortName}</h1>
          <p>{workshop.tagline.split(' — ')[0]} · {workshop.area.split(', ').at(-1)}<br />Motor terawat. Perjalanan tenang.</p>
          <div className="tool-actions">
            <a href="#estimasi">Estimasi servis <ArrowUpRight size={17} /></a>
            <a href="#anatomi">Bedah motor <ArrowDown size={16} /></a>
          </div>
        </div>
        <a className="tool-gear" href="#anatomi" aria-label="Masuk ke studio anatomi motor">
          <img src={gear} alt="" draggable={false} />
        </a>
      </div>
    </section>
  )
}
