// Shared 12-model + 2-custom vehicle catalog aligned 1:1 with anatomyCollection.js
export const VEHICLE_MODELS = {
  matic: [
    { id: 'beat', label: 'Honda BeAT', type: 'matic', spec: '110 cc · eSP', thumb: '/anatomy/collection/01-480.webp' },
    { id: 'scoopy', label: 'Honda Scoopy', type: 'matic', spec: '110 cc · eSP', thumb: '/anatomy/collection/02-480.webp' },
    { id: 'vario-125', label: 'Honda Vario 125', type: 'matic', spec: '125 cc · eSP', thumb: '/anatomy/collection/03-480.webp' },
    { id: 'vario-160', label: 'Honda Vario 160', type: 'matic', spec: '160 cc · eSP+', thumb: '/anatomy/collection/04-480.webp' },
    { id: 'nmax', label: 'Yamaha NMAX 155', type: 'matic', spec: '155 cc · VVA', thumb: '/anatomy/collection/05-480.webp' },
    { id: 'mio', label: 'Yamaha Mio M3', type: 'matic', spec: '125 cc · Blue Core', thumb: '/anatomy/collection/06-480.webp' },
    { id: 'matic-lainnya', label: 'Motor Matic Lainnya', type: 'matic', spec: 'Custom', isOther: true, thumb: null },
  ],
  manual: [
    { id: 'supra-x', label: 'Honda Supra X 125 FI', type: 'bebek', spec: '125 cc · 4 gigi', thumb: '/anatomy/collection/07-480.webp' },
    { id: 'mx-king', label: 'Yamaha MX King 150', type: 'sport', spec: '150 cc · 5 gigi', thumb: '/anatomy/collection/08-480.webp' },
    { id: 'cb150r', label: 'Honda CB150R StreetFire', type: 'sport', spec: '150 cc · DOHC', thumb: '/anatomy/collection/09-480.webp' },
    { id: 'vixion', label: 'Yamaha Vixion', type: 'sport', spec: '150 cc · 5 gigi', thumb: '/anatomy/collection/10-480.webp' },
    { id: 'satria-f150', label: 'Suzuki Satria F150', type: 'sport', spec: '150 cc · DOHC', thumb: '/anatomy/collection/11-480.webp' },
    { id: 'klx150', label: 'Kawasaki KLX 150', type: 'sport', spec: '144 cc · Trail', thumb: '/anatomy/collection/12-480.webp' },
    { id: 'sport-lainnya', label: 'Motor Manual Lainnya', type: 'sport', spec: 'Custom', isOther: true, thumb: null },
  ],
}

export function resolveVehicleGroup(vehicleType) {
  return vehicleType === 'matic' ? 'matic' : 'manual'
}

export function resolveVehicleModel(vehicleType, modelId) {
  const activeGroup = resolveVehicleGroup(vehicleType)
  const groupModels = VEHICLE_MODELS[activeGroup]
  let activeSelectValue = groupModels[0].id
  if (groupModels.some((m) => m.id === modelId)) {
    activeSelectValue = modelId
  } else if (modelId === 'vario' && activeGroup === 'matic') {
    activeSelectValue = 'vario-125'
  } else if (vehicleType === 'bebek' && activeGroup === 'manual') {
    activeSelectValue = 'supra-x'
  } else if (modelId?.endsWith('-lainnya')) {
    activeSelectValue = activeGroup === 'matic' ? 'matic-lainnya' : 'sport-lainnya'
  }
  const activeModelMeta =
    groupModels.find((m) => m.id === activeSelectValue) || groupModels[0]
  return { activeGroup, groupModels, activeSelectValue, activeModelMeta }
}

export function formatActiveVehicleLabel(activeModelMeta, customModelName, fallbackLabel) {
  if (activeModelMeta?.isOther) {
    const trimmed = typeof customModelName === 'string' ? customModelName.trim() : ''
    return trimmed || fallbackLabel || activeModelMeta.label
  }
  return activeModelMeta?.label || fallbackLabel || ''
}
