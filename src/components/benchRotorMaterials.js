import * as T from 'three'

// One set of concentric tool marks for the turned faces. The UVs on the
// extrusions are in rotor coordinates, so the finish stays with the part.
function turningMarks() {
  const size = Math.min(innerWidth, innerHeight) < 600 ? 512 : 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.translate(size / 2, size / 2)
  ctx.fillStyle = '#dedede'
  ctx.fillRect(-size / 2, -size / 2, size, size)
  for (let r = size * 0.12; r < size / 2; r += 0.66) {
    ctx.strokeStyle = 'rgba(32,24,17,' + (0.02 + Math.random() * 0.22) + ')'
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (let i = 0; i < 320; i++) {
    const angle = Math.random() * Math.PI * 2
    ctx.beginPath()
    ctx.arc(0, 0, size * (0.35 + 0.135 * Math.random()), angle, angle + Math.random() * 0.5)
    ctx.strokeStyle = i % 2 ? '#ffffffe0' : '#39291688'
    ctx.lineWidth = 0.32
    ctx.stroke()
  }
  const grain = new T.CanvasTexture(canvas)
  grain.repeat.set(0.49, 0.49)
  grain.offset.set(0.5, 0.5)
  return grain
}

// Brush direction follows the circumference. A broad reflection of the
// workshop window crosses the narrower highlights from the turning grooves.
function machined(material, finish) {
  material.customProgramCacheKey = () => finish
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec2 localXY;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n localXY = position.xy;',
    )
    shader.fragmentShader = 'varying vec2 localXY;\n' + shader.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <opaque_fragment>', `
        vec3 radial = normalize(dFdx(-vViewPosition) * dot(localXY,dFdx(localXY))
                              + dFdy(-vViewPosition) * dot(localXY,dFdy(localXY)) + vec3(1e-7));
        vec3 eye = normalize(vViewPosition);
        vec3 axis = directionalLights[0].direction;
        vec3 reflection = reflect(-eye, normal);
        float sweep = dot(reflection.xy, normalize(axis.xy));
        float beam = 1.0 - smoothstep(.004, .038, abs(sweep + .043));
        float facing = abs(dot(radial, normalize(axis + eye)));
        float wide = 1.0 - smoothstep(.02, .40, facing);
        float glint = 1.0 - smoothstep(.0, .095, facing);
        float r = length(localXY);
        ${finish === 'carrier' ? `
          vec3 copper = vec3(1.0, .255, .045);
          outgoingLight *= .34 + .64 * wide + .30 * smoothstep(-.08, .08, sweep);
          outgoingLight += copper * (.09 + 1.02 * glint + .44 * beam);
          outgoingLight += vec3(1.,.71,.34) * (.13 * glint + .11 * beam);
          float lip = abs(r - .278);
          outgoingLight *= 1. - .52 * (1. - smoothstep(.001, .005, lip));
        ` : `
          outgoingLight *= vec3(.88,.95,1.) * (.22 + 1.25 * wide + .35 * facing);
          outgoingLight += vec3(.92,.97,1.) * (.90 * glint + .27 * beam);
          float groove = min(abs(r - .717), abs(r - .985));
          outgoingLight *= 1. - .50 * (1. - smoothstep(.001, .0045, groove));
        `}
        outgoingLight *= mix(.42, 1., getShadowMask());
        #include <opaque_fragment>
      `)
  }
  return material
}

export function rotorMaterials() {
  const grain = turningMarks()
  const steel = machined(new T.MeshStandardMaterial({
    color: 0xe9ebec, metalness: 0.94, roughness: 0.29,
    map: grain, bumpMap: grain, bumpScale: 0.00065,
  }), 'track')
  const orange = machined(new T.MeshPhysicalMaterial({
    color: 0xd86b22, metalness: 0.91, roughness: 0.29,
    clearcoat: 0.45, clearcoatRoughness: 0.2,
    roughnessMap: grain, bumpMap: grain, bumpScale: 0.00045,
  }), 'carrier')
  const rim = new T.MeshStandardMaterial({ color: 0xf29645, metalness: 0.92, roughness: 0.22 })
  const seat = new T.MeshStandardMaterial({ color: 0x25282d, metalness: 0.83, roughness: 0.32 })
  return {
    steel, orange, rim, seat,
    dispose() {
      for (const resource of [steel, orange, rim, seat, grain]) resource.dispose()
    },
  }
}
