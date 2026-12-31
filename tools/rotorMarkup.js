import { buildRotorBlueprintData, ROTOR_VIEWBOX_HALF } from '../src/utils/rotorGeometry.js'

// Generate the first paint from the same dimensions as the 3D disc.
// React only dismisses this element. It never replaces the spinning artwork.
export function rotorMarkup() {
  const { ventHoles, cutouts, boltHoles, bobbins, ticks } = buildRotorBlueprintData()
  const box = ROTOR_VIEWBOX_HALF
  const vb = `-${box} -${box} ${box * 2} ${box * 2}`
  const circle = (cx, cy, r, style) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" class="bjm-stroke-${style}"/>`
  return `<div id="bjm-boot-loader" class="bjm-loader" role="status" aria-label="Memuat bengkel">
    <div class="bjm-loader-backdrop"><div class="bjm-loader-grid"></div><div class="bjm-loader-crosshair"></div></div>
    <div class="bjm-loader-stage" aria-hidden="true">
      <svg class="bjm-loader-svg" viewBox="${vb}" fill="none">
        ${circle(0,0,1.07,'calibration-track')}
        <circle r="1.07" transform="rotate(-90)" pathLength="1" class="bjm-stroke-progress"/>
        ${ticks.map(t => `<line x1="${t.x1}" y1="${t.y1}" x2="${t.x2}" y2="${t.y2}" class="bjm-tick-${t.major?'major':'minor'}"/>`).join('')}
      </svg>
      <div class="bjm-loader-rotor">
        <svg class="bjm-loader-svg" viewBox="${vb}" fill="none">
          ${circle(0,0,1,'outer')}${circle(0,0,.857,'lathe')}${circle(0,0,.704,'outer-inner')}
          ${ventHoles.map(v=>circle(v.cx,v.cy,v.r,'vent')).join('')}
          ${circle(0,0,.731,'carrier')}${circle(0,0,.26,'carrier')}
          ${cutouts.map(c=>`<path d="${c.d}" class="bjm-stroke-carrier"/>`).join('')}
          ${boltHoles.map(b=>circle(b.cx,b.cy,b.r,'carrier')).join('')}
          ${bobbins.map(b=>circle(b.cx,b.cy,b.outerR,'bobbin')+circle(b.cx,b.cy,b.midR,'bobbin-mid')+circle(b.cx,b.cy,b.innerR,'bobbin-in')).join('')}
          <path d="M-.09 0H.09 M0 -.09V.09" class="bjm-stroke-center"/>
        </svg>
      </div>
    </div>
  </div>`
}
