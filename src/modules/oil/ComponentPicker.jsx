import { useEffect, useRef, useState } from 'react'
import { BatteryCharging, Disc3, Wind, Fuel, CircleDot, Check, Cog, Droplets, Thermometer, X, Zap, Wrench } from 'lucide-react'

const icons = {
  'Mesin & Pelumas': Droplets, Transmisi: Cog, Pendinginan: Thermometer,
  'Pengapian & Bahan Bakar': Zap, Rem: Disc3, Kelistrikan: BatteryCharging,
  'Kaki-Kaki & Kemudi': Wrench,
}

export default function ComponentPicker({ slides, active, saved, onPick, onDismiss }) {
  const ref = useRef(null)
  const [system, setSystem] = useState('')
  const systems = [...new Set(slides.map(s => s.system))]
  const visible = slides.filter(s => !system || s.system === system)

  useEffect(() => {
    const panel = ref.current
    panel.showModal()
    panel.querySelector('select').focus({ preventScroll:true })
    return () => panel.close()
  }, [])

  return (
    <dialog ref={ref} className="component-picker" aria-label="Komponen berkala"
      onCancel={onDismiss} onClick={e => { if (e.target === ref.current) onDismiss() }}>
      <div>
        <div className="component-tools">
          <select aria-label="Filter sistem motor" value={system} onChange={e=>setSystem(e.target.value)}>
            <option value="">Semua komponen ({slides.length})</option>
            {systems.map(name=><option key={name}>{name}</option>)}
          </select>
          <button type="button" aria-label="Tutup pilihan" onClick={onDismiss}><X size={20}/></button>
        </div>
        <div className="component-grid" key={system}>
          {visible.map((slide,i)=>{
            const Icon = slide.id.startsWith('filter-udara') ? Wind
              : slide.id.startsWith('filter-bensin') ? Fuel
              : slide.id.startsWith('ban-') ? CircleDot
              : slide.id.startsWith('oli-') || slide.id.startsWith('minyak-') ? Droplets
              : icons[slide.system] || Wrench
            return (
              <button className="component-item" type="button" key={slide.id}
                style={{'--delay': Math.min(i,7)*36+'ms'}}
                aria-pressed={active === slide.id} onClick={()=>onPick(slide.id)}>
                <Icon size={24} strokeWidth={1.5} aria-hidden="true"/>
                <span>{slide.shortLabel}<small>{slide.intervalKm.toLocaleString('id-ID')} km{saved(slide) && ' · Di brief'}</small></span>
                {active === slide.id && <Check className="component-check" size={20} aria-hidden="true"/>}
              </button>
            )
          })}
        </div>
      </div>
    </dialog>
  )
}
