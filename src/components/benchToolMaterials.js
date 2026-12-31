import * as T from 'three'

function texture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

// Long ceiling lights reflected in polished faces. Using the perturbed normal
// lets the highlight follow the bevels and break up along the filing marks.
function reflectStrips(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    `
    vec3 reflected = reflect(-normalize(vViewPosition), normal);
    vec2 axis = normalize(directionalLights[0].direction.xy);
    float line = dot(reflected.xy, axis);
    float crossLine = dot(reflected.xy, vec2(-axis.y, axis.x));
    float spread = roughnessFactor * 0.18;
    float blur = min(0.28, 0.5 * fwidth(line));
    float rimBlur = min(0.28, 0.5 * fwidth(crossLine));
    float strip = 1.0 - smoothstep(0.006, 0.025 + spread + blur, abs(abs(line) - 0.265));
    float rim = 1.0 - smoothstep(0.004, 0.012 + spread + rimBlur, abs(crossLine + 0.08));
    strip *= (0.025 + spread) / (0.025 + spread + blur);
    rim *= (0.012 + spread) / (0.012 + spread + rimBlur);
    float sky = smoothstep(-0.14, 0.18, crossLine);
    float dark = (1.0 - smoothstep(0.01, 0.065 + blur, abs(abs(line) - 0.32))) * 0.065 / (0.065 + blur);
    outgoingLight *= (0.38 + 0.75 * sky) * (1.0 - 0.72 * dark);
    outgoingLight += metalnessFactor * diffuseColor.rgb * (
      vec3(2.8, 2.9, 3.1) * strip + vec3(1.7, 1.5, 1.26) * rim
      + vec3(0.19, 0.22, 0.26) * sky * (1.0 - dark));
    #include <opaque_fragment>
    `,
  )
}

export function makeToolMaterials() {
  const random = Math.random
  const brush = texture(256, 512, (ctx) => {
    ctx.fillStyle = '#ccc'
    ctx.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 2600; i++) {
      const x = random() * 256, y = random() * 600 - 88
      ctx.strokeStyle = i % 2 ? '#ffffff55' : '#241f1b33'
      ctx.lineWidth = 0.3 + random() * 0.7
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (i % 31 ? 0.4 : 14), y + random() * 95)
      ctx.stroke()
    }
  })
  const stipple = texture(128, 128, (ctx) => {
    const pixels = ctx.createImageData(128, 128)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const value = 110 + random() * 145
      pixels.data.set([value, value, value, 255], i)
    }
    ctx.putImageData(pixels, 0, 0)
  })
  const alloy = (color, roughness) => {
    const material = new T.MeshStandardMaterial({
      color, metalness: 0.96, roughness, roughnessMap: brush,
      bumpMap: brush, bumpScale: 0.00065,
    })
    material.onBeforeCompile = reflectStrips
    return material
  }
  const chrome = alloy(0xe1e5e8, 0.2)
  const satin = alloy(0xaeb5be, 0.44)
  const stamp = texture(64, 1024, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, 64, 1024)
    ctx.translate(32, 512)
    ctx.rotate(-Math.PI / 2)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 32px monospace'
    ctx.fillStyle = '#363636'
    ctx.fillText('CHROME VANADIUM', 0, 0)
    ctx.fillText('12', -393, 0)
    ctx.fillText('12', 393, 0)
  })
  // Extruded front faces use local XY for UVs.
  stamp.repeat.set(8, 0.53)
  stamp.offset.set(0.5, 0.53)
  const forged = alloy(0xb7bcc0, 0.36)
  forged.map = stamp
  const oxide = alloy(0x535963, 0.36)
  const grip = new T.MeshPhysicalMaterial({
    color: 0xba4712, roughness: 0.32, clearcoat: 0.72, clearcoatRoughness: 0.16,
    bumpMap: stipple, bumpScale: 0.00022,
  })
  const rubber = new T.MeshStandardMaterial({
    color: 0x171e20, roughness: 0.84, roughnessMap: stipple,
    bumpMap: stipple, bumpScale: 0.0016,
  })
  return {
    chrome, satin, forged, oxide, grip, rubber,
    dispose() {
      for (const resource of [chrome, satin, forged, oxide, grip, rubber, brush, stipple, stamp]) resource.dispose()
    },
  }
}
