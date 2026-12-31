/**
 * Deprecated 3D Three.js scene entry point.
 *
 * Estimasi Servis now renders the real 2D side-angle studio motorcycle photos
 * (`public/anatomy/collection/01..12`) paired with calibrated SVG serviced-part
 * outlines in `ServiceBike.jsx` + `serviceBikeDiagram.js` (zero WebGL / GLB / WASM).
 */

export {
  BIKE_PROFILE_META,
  BIKE_VIEWBOX,
  MODEL_GEOMETRY,
  PART_ZONES,
  SERVICE_PART_MAP,
  STAGE_CALLOUT_POSITIONS,
  STAGE_FIT,
  getPartZoneMeta,
  projectPhotoPoint,
  resolveBikeAsset,
  resolveBikeProfile,
  resolveHighlightedParts,
} from './serviceBikeDiagram.js'
