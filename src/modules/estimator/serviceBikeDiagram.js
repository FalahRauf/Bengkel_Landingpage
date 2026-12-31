import { findAnatomyModel } from '../../data/anatomyCollection.js'

/**
 * 2D Side-Angle Real Studio Motorcycle Photo + Calibrated Serviced-Part Overlay Mapping.
 *
 * Uses the 12 real transparent left-facing 16:9 side-angle studio WebP photos in
 * `public/anatomy/collection/01..12` via `findAnatomyModel` (single source of truth),
 * paired with per-model calibrated component outlines in original 1600x900 photo space
 * and uniform stage-space explanation callout anchors.
 */

export const BIKE_VIEWBOX = {
  width: 1600,
  height: 900,
}

export const STAGE_FIT = {
  baseFit: 0.9,
  floorY: 782,
  centerX: 800,
}

export const BIKE_PROFILE_META = {
  matic: {
    id: 'matic',
    label: 'Skutik Matic',
    angleLabel: 'Tampak Samping · Matic',
    drivetrainLabel: 'Transmisi CVT',
    intakeLabel: 'Injeksi & Throttle Body',
  },
  bebek: {
    id: 'bebek',
    label: 'Motor Bebek',
    angleLabel: 'Tampak Samping · Bebek',
    drivetrainLabel: 'Rantai & Gir',
    intakeLabel: 'Injeksi & Filter Udara',
  },
  sport: {
    id: 'sport',
    label: 'Motor Sport',
    angleLabel: 'Tampak Samping · Sport',
    drivetrainLabel: 'Rantai & Gir Terbuka',
    intakeLabel: 'Injeksi & Throttle Body',
  },
  trail: {
    id: 'trail',
    label: 'Dual-Sport Trail',
    angleLabel: 'Tampak Samping · Trail',
    drivetrainLabel: 'Rantai & Gir Besar',
    intakeLabel: 'Karburator & Filter Udara',
  },
}

export const PART_ZONES = {
  tires: {
    id: 'tires',
    label: 'Ban Depan & Belakang',
    shortLabel: 'Ban & Angin',
    priority: 5,
  },
  brakes: {
    id: 'brakes',
    label: 'Rem & Kaliper',
    shortLabel: 'Rem & Kampas',
    priority: 8,
  },
  'front-suspension': {
    id: 'front-suspension',
    label: 'Shockbreaker Depan',
    shortLabel: 'Shock Depan',
    priority: 7,
  },
  steering: {
    id: 'steering',
    label: 'Komstir & Laher Roda',
    shortLabel: 'Komstir & Laher',
    priority: 7,
  },
  'rear-suspension': {
    id: 'rear-suspension',
    label: 'Swingarm & Shock Belakang',
    shortLabel: 'Kaki Belakang',
    priority: 6,
  },
  engine: {
    id: 'engine',
    label: 'Blok Mesin & Oli',
    shortLabel: 'Mesin & Oli',
    priority: 9,
  },
  'engine-top': {
    id: 'engine-top',
    label: 'Kepala Silinder & Klep',
    shortLabel: 'Mesin Atas',
    priority: 10,
  },
  intake: {
    id: 'intake',
    label: 'Injeksi & Throttle Body',
    shortLabel: 'Injeksi / TB',
    byProfile: {
      trail: { label: 'Karburator & Filter Udara', shortLabel: 'Karburator' },
      bebek: { label: 'Injeksi & Filter Udara', shortLabel: 'Injeksi / Filter' },
    },
    priority: 9,
  },
  drivetrain: {
    id: 'drivetrain',
    label: 'Transmisi CVT',
    shortLabel: 'Area CVT',
    byProfile: {
      bebek: { label: 'Rantai & Gir', shortLabel: 'Rantai & Gir' },
      sport: { label: 'Rantai & Gir Terbuka', shortLabel: 'Rantai & Gir' },
      trail: { label: 'Rantai & Gir Besar', shortLabel: 'Rantai & Gir' },
    },
    priority: 10,
  },
  electrical: {
    id: 'electrical',
    label: 'Aki, Spul & Kelistrikan',
    shortLabel: 'Aki & Spul',
    priority: 8,
  },
  headlight: {
    id: 'headlight',
    label: 'Lampu & Soket Depan',
    shortLabel: 'Lampu Depan',
    priority: 4,
  },
  cooling: {
    id: 'cooling',
    label: 'Radiator & Water Pump',
    shortLabel: 'Radiator',
    priority: 10,
  },
  inspection: {
    id: 'inspection',
    label: 'Inspeksi Menyeluruh',
    shortLabel: 'Cek Menyeluruh',
    priority: 6,
  },
}

/**
 * Exact service ID -> anatomical part zone IDs mapping.
 * Every service in `src/data/services.js` must be mapped here.
 */
export const SERVICE_PART_MAP = {
  'paket-tune-up': ['engine', 'drivetrain', 'brakes', 'electrical'],
  'paket-cvt-anti-gredek': ['drivetrain'],
  'servis-injeksi-tb': ['intake', 'engine-top'],
  'servis-rem-ganti-kampas': ['brakes'],
  'tambal-ban-isi-angin': ['tires'],
  'rebuild-shock-depan': ['front-suspension'],
  'kaki-kaki-handling': ['steering', 'rear-suspension'],
  'perbaikan-kelistrikan-spul': ['electrical', 'headlight'],
  'atasi-overheat-waterpump': ['cooling', 'engine'],
  'konsultasi-cek-keluhan': ['inspection'],
  'top-overhaul': ['engine-top'],
  'full-overhaul': ['engine-top', 'engine'],
}

function forkPoly(x1, y1, x2, y2, halfW = 24) {
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const nx = (-dy / len) * halfW
  const ny = (dx / len) * halfW
  return `M ${(x1 + nx).toFixed(1)} ${(y1 + ny).toFixed(1)} L ${(x2 + nx).toFixed(1)} ${(y2 + ny).toFixed(1)} L ${(x2 - nx).toFixed(1)} ${(y2 - ny).toFixed(1)} L ${(x1 - nx).toFixed(1)} ${(y1 - ny).toFixed(1)} Z`
}

function rectPath(x, y, w, h, r = 18) {
  const rr = Math.min(r, w / 2, h / 2)
  return `M ${x + rr} ${y} H ${x + w - rr} Q ${x + w} ${y} ${x + w} ${y + rr} V ${y + h - rr} Q ${x + w} ${y + h} ${x + w - rr} ${y + h} H ${x + rr} Q ${x} ${y + h} ${x} ${y + h - rr} V ${y + rr} Q ${x} ${y} ${x + rr} ${y} Z`
}

function cvtPath(x1, y1, r1, x2, y2, r2) {
  return `M ${x1} ${y1 - r1} L ${x2} ${y2 - r2} A ${r2} ${r2} 0 0 1 ${x2} ${y2 + r2} L ${x1} ${y1 + r1} A ${r1} ${r1} 0 0 1 ${x1} ${y1 - r1} Z`
}

function buildModelGeometry({
  frontWheel,
  rearWheel,
  frontDiscR,
  rearDiscR,
  forkTop,
  forkHalfW = 24,
  steeringRect,
  headlight,
  electricalRect,
  stator,
  intakeRect,
  engineTopRect,
  engineRect,
  coolingRect,
  drivetrain,
  rearShock,
  swingarm,
  bounds,
}) {
  const fx = frontWheel.cx
  const fy = frontWheel.cy
  const rx = rearWheel.cx
  const ry = rearWheel.cy

  const caliperPath = `M ${fx + Math.round(frontDiscR * 0.45)} ${fy - Math.round(frontDiscR * 0.72)} L ${fx + Math.round(frontDiscR * 1.12)} ${fy - Math.round(frontDiscR * 0.42)} L ${fx + Math.round(frontDiscR * 0.98)} ${fy + Math.round(frontDiscR * 0.42)} L ${fx + Math.round(frontDiscR * 0.42)} ${fy + Math.round(frontDiscR * 0.34)} Z`

  return {
    tires: {
      front: frontWheel,
      rear: rearWheel,
      pin: { x: fx - Math.round(frontWheel.r * 0.72), y: fy + Math.round(frontWheel.r * 0.56) },
    },
    brakes: {
      frontDisc: { cx: fx, cy: fy, r: frontDiscR },
      frontCaliper: caliperPath,
      rearDisc: { cx: rx, cy: ry, r: rearDiscR },
      pin: { x: fx + Math.round(frontDiscR * 0.65), y: fy - Math.round(frontDiscR * 0.15) },
    },
    'front-suspension': {
      path: forkPoly(forkTop.x, forkTop.y, fx, fy, forkHalfW),
      pin: { x: Math.round((forkTop.x + fx) / 2), y: Math.round((forkTop.y + fy) / 2) },
    },
    steering: {
      headPath: rectPath(steeringRect.x, steeringRect.y, steeringRect.w, steeringRect.h, 18),
      frontHub: { cx: fx, cy: fy, r: 28 },
      rearHub: { cx: rx, cy: ry, r: 28 },
      pin: {
        x: Math.round(steeringRect.x + steeringRect.w * 0.5),
        y: Math.round(steeringRect.y + steeringRect.h * 0.5),
      },
    },
    headlight: {
      path: headlight.path,
      pin: headlight.pin,
    },
    electrical: {
      path: rectPath(electricalRect.x, electricalRect.y, electricalRect.w, electricalRect.h, 18),
      stator,
      pin: {
        x: Math.round(electricalRect.x + electricalRect.w * 0.5),
        y: Math.round(electricalRect.y + electricalRect.h * 0.5),
      },
    },
    intake: {
      path: rectPath(intakeRect.x, intakeRect.y, intakeRect.w, intakeRect.h, 22),
      pin: {
        x: Math.round(intakeRect.x + intakeRect.w * 0.5),
        y: Math.round(intakeRect.y + intakeRect.h * 0.45),
      },
    },
    'engine-top': {
      path: rectPath(engineTopRect.x, engineTopRect.y, engineTopRect.w, engineTopRect.h, 20),
      pin: {
        x: Math.round(engineTopRect.x + engineTopRect.w * 0.5),
        y: Math.round(engineTopRect.y + engineTopRect.h * 0.45),
      },
    },
    engine: {
      path: rectPath(engineRect.x, engineRect.y, engineRect.w, engineRect.h, 24),
      pin: {
        x: Math.round(engineRect.x + engineRect.w * 0.5),
        y: Math.round(engineRect.y + engineRect.h * 0.55),
      },
    },
    cooling: {
      path: rectPath(coolingRect.x, coolingRect.y, coolingRect.w, coolingRect.h, 16),
      pin: {
        x: Math.round(coolingRect.x + coolingRect.w * 0.5),
        y: Math.round(coolingRect.y + coolingRect.h * 0.5),
      },
    },
    drivetrain: {
      path: drivetrain.path,
      circle: drivetrain.circle || null,
      pin: drivetrain.pin,
    },
    'rear-suspension': {
      shockPath: forkPoly(rearShock.x1, rearShock.y1, rearShock.x2, rearShock.y2, rearShock.halfW || 22),
      swingarmPath: swingarm
        ? forkPoly(swingarm.x1, swingarm.y1, swingarm.x2, swingarm.y2, swingarm.halfW || 22)
        : null,
      pin: {
        x: Math.round((rearShock.x1 + rearShock.x2) / 2),
        y: Math.round((rearShock.y1 + rearShock.y2) / 2),
      },
    },
    inspection: {
      path: rectPath(bounds.x, bounds.y, bounds.w, bounds.h, 46),
      pin: { x: Math.round(bounds.x + bounds.w * 0.5), y: bounds.y + 12 },
    },
  }
}

/**
 * Calibrated 1600x900 photo-space component outlines for all 12 real studio motorcycles (`01`..`12`).
 */
export const MODEL_GEOMETRY = {
  // 01 — Honda BeAT
  '01': buildModelGeometry({
    frontWheel: { cx: 418, cy: 650, r: 146 },
    rearWheel: { cx: 1146, cy: 652, r: 144 },
    frontDiscR: 62,
    rearDiscR: 54,
    forkTop: { x: 526, y: 404 },
    forkHalfW: 22,
    steeringRect: { x: 536, y: 224, w: 92, h: 148 },
    headlight: {
      path: 'M 396 392 L 486 336 L 510 402 L 414 432 Z',
      pin: { x: 448, y: 386 },
    },
    electricalRect: { x: 632, y: 644, w: 196, h: 72 },
    stator: { cx: 954, cy: 656, r: 36 },
    intakeRect: { x: 966, y: 522, w: 176, h: 86 },
    engineTopRect: { x: 768, y: 576, w: 148, h: 86 },
    engineRect: { x: 874, y: 612, w: 162, h: 108 },
    coolingRect: { x: 916, y: 614, w: 102, h: 98 },
    drivetrain: {
      path: cvtPath(948, 658, 52, 1144, 658, 54),
      pin: { x: 1052, y: 658 },
    },
    rearShock: { x1: 1094, y1: 468, x2: 1134, y2: 616, halfW: 22 },
    bounds: { x: 266, y: 126, w: 1088, h: 678 },
  }),

  // 02 — Honda Scoopy
  '02': buildModelGeometry({
    frontWheel: { cx: 374, cy: 706, r: 138 },
    rearWheel: { cx: 1166, cy: 700, r: 142 },
    frontDiscR: 62,
    rearDiscR: 54,
    forkTop: { x: 486, y: 468 },
    forkHalfW: 22,
    steeringRect: { x: 540, y: 196, w: 94, h: 168 },
    headlight: {
      path: 'M 404 396 Q 434 384 464 410 L 456 492 Q 422 496 404 466 Z',
      pin: { x: 432, y: 444 },
    },
    electricalRect: { x: 618, y: 678, w: 214, h: 78 },
    stator: { cx: 970, cy: 702, r: 36 },
    intakeRect: { x: 988, y: 558, w: 186, h: 92 },
    engineTopRect: { x: 784, y: 620, w: 146, h: 88 },
    engineRect: { x: 882, y: 658, w: 158, h: 108 },
    coolingRect: { x: 916, y: 656, w: 104, h: 98 },
    drivetrain: {
      path: cvtPath(964, 704, 54, 1164, 704, 56),
      pin: { x: 1068, y: 704 },
    },
    rearShock: { x1: 1136, y1: 518, x2: 1170, y2: 658, halfW: 22 },
    bounds: { x: 222, y: 74, w: 1184, h: 774 },
  }),

  // 03 — Honda Vario 125
  '03': buildModelGeometry({
    frontWheel: { cx: 452, cy: 664, r: 136 },
    rearWheel: { cx: 1144, cy: 660, r: 140 },
    frontDiscR: 58,
    rearDiscR: 54,
    forkTop: { x: 550, y: 422 },
    forkHalfW: 22,
    steeringRect: { x: 572, y: 224, w: 88, h: 150 },
    headlight: {
      path: 'M 394 374 L 494 348 L 512 418 L 406 440 Z',
      pin: { x: 452, y: 396 },
    },
    electricalRect: { x: 664, y: 650, w: 196, h: 72 },
    stator: { cx: 966, cy: 666, r: 34 },
    intakeRect: { x: 974, y: 534, w: 194, h: 88 },
    engineTopRect: { x: 790, y: 584, w: 144, h: 86 },
    engineRect: { x: 890, y: 622, w: 154, h: 104 },
    coolingRect: { x: 912, y: 616, w: 108, h: 102 },
    drivetrain: {
      path: cvtPath(958, 666, 50, 1144, 666, 52),
      pin: { x: 1054, y: 666 },
    },
    rearShock: { x1: 1088, y1: 478, x2: 1126, y2: 618, halfW: 22 },
    bounds: { x: 310, y: 120, w: 1048, h: 684 },
  }),

  // 04 — Honda Vario 160
  '04': buildModelGeometry({
    frontWheel: { cx: 442, cy: 660, r: 132 },
    rearWheel: { cx: 1114, cy: 652, r: 134 },
    frontDiscR: 58,
    rearDiscR: 52,
    forkTop: { x: 538, y: 428 },
    forkHalfW: 22,
    steeringRect: { x: 572, y: 226, w: 88, h: 150 },
    headlight: {
      path: 'M 392 414 L 490 374 L 506 446 L 404 472 Z',
      pin: { x: 448, y: 428 },
    },
    electricalRect: { x: 660, y: 642, w: 192, h: 70 },
    stator: { cx: 952, cy: 656, r: 34 },
    intakeRect: { x: 970, y: 524, w: 204, h: 90 },
    engineTopRect: { x: 788, y: 580, w: 138, h: 84 },
    engineRect: { x: 880, y: 618, w: 148, h: 98 },
    coolingRect: { x: 900, y: 612, w: 106, h: 98 },
    drivetrain: {
      path: cvtPath(948, 656, 48, 1118, 656, 50),
      pin: { x: 1036, y: 656 },
    },
    rearShock: { x1: 1084, y1: 468, x2: 1118, y2: 608, halfW: 22 },
    bounds: { x: 298, y: 118, w: 1028, h: 678 },
  }),

  // 05 — Yamaha NMAX 155
  '05': buildModelGeometry({
    frontWheel: { cx: 380, cy: 682, r: 136 },
    rearWheel: { cx: 1182, cy: 676, r: 142 },
    frontDiscR: 62,
    rearDiscR: 56,
    forkTop: { x: 458, y: 460 },
    forkHalfW: 24,
    steeringRect: { x: 564, y: 204, w: 98, h: 152 },
    headlight: {
      path: 'M 364 328 L 444 316 L 454 418 L 376 428 Z',
      pin: { x: 408, y: 374 },
    },
    electricalRect: { x: 616, y: 560, w: 220, h: 102 },
    stator: { cx: 950, cy: 684, r: 36 },
    intakeRect: { x: 988, y: 534, w: 266, h: 98 },
    engineTopRect: { x: 774, y: 590, w: 154, h: 94 },
    engineRect: { x: 854, y: 632, w: 168, h: 108 },
    coolingRect: { x: 892, y: 620, w: 114, h: 108 },
    drivetrain: {
      path: cvtPath(976, 682, 54, 1182, 682, 56),
      pin: { x: 1084, y: 682 },
    },
    rearShock: { x1: 1146, y1: 446, x2: 1192, y2: 592, halfW: 28 },
    bounds: { x: 234, y: 92, w: 1156, h: 732 },
  }),

  // 06 — Yamaha Mio M3
  '06': buildModelGeometry({
    frontWheel: { cx: 406, cy: 676, r: 150 },
    rearWheel: { cx: 1174, cy: 674, r: 152 },
    frontDiscR: 60,
    rearDiscR: 54,
    forkTop: { x: 512, y: 422 },
    forkHalfW: 22,
    steeringRect: { x: 536, y: 204, w: 94, h: 162 },
    headlight: {
      path: 'M 378 378 L 496 346 L 510 422 L 388 446 Z',
      pin: { x: 442, y: 398 },
    },
    electricalRect: { x: 634, y: 660, w: 204, h: 74 },
    stator: { cx: 974, cy: 676, r: 36 },
    intakeRect: { x: 980, y: 536, w: 174, h: 88 },
    engineTopRect: { x: 778, y: 594, w: 146, h: 88 },
    engineRect: { x: 880, y: 638, w: 158, h: 104 },
    coolingRect: { x: 910, y: 634, w: 102, h: 96 },
    drivetrain: {
      path: cvtPath(976, 676, 54, 1174, 676, 54),
      pin: { x: 1078, y: 676 },
    },
    rearShock: { x1: 1138, y1: 472, x2: 1184, y2: 636, halfW: 22 },
    bounds: { x: 248, y: 92, w: 1144, h: 740 },
  }),

  // 07 — Honda Supra X 125 FI (Bebek)
  '07': buildModelGeometry({
    frontWheel: { cx: 488, cy: 650, r: 132 },
    rearWheel: { cx: 1078, cy: 648, r: 132 },
    frontDiscR: 54,
    rearDiscR: 48,
    forkTop: { x: 574, y: 428 },
    forkHalfW: 20,
    steeringRect: { x: 608, y: 288, w: 80, h: 134 },
    headlight: {
      path: 'M 588 294 L 648 286 L 652 356 L 594 358 Z',
      pin: { x: 618, y: 324 },
    },
    electricalRect: { x: 816, y: 488, w: 162, h: 84 },
    stator: { cx: 816, cy: 650, r: 34 },
    intakeRect: { x: 674, y: 522, w: 118, h: 84 },
    engineTopRect: { x: 690, y: 602, w: 102, h: 82 },
    engineRect: { x: 746, y: 594, w: 146, h: 108 },
    coolingRect: { x: 648, y: 558, w: 60, h: 90 },
    drivetrain: {
      path: cvtPath(870, 650, 30, 1078, 648, 46),
      circle: { cx: 1078, cy: 648, r: 38 },
      pin: { x: 984, y: 650 },
    },
    rearShock: { x1: 1036, y1: 514, x2: 1080, y2: 636, halfW: 20 },
    swingarm: { x1: 886, y1: 644, x2: 1078, y2: 648, halfW: 20 },
    bounds: { x: 350, y: 218, w: 918, h: 568 },
  }),

  // 08 — Yamaha MX King 150
  '08': buildModelGeometry({
    frontWheel: { cx: 392, cy: 666, r: 162 },
    rearWheel: { cx: 1180, cy: 654, r: 172 },
    frontDiscR: 68,
    rearDiscR: 56,
    forkTop: { x: 498, y: 422 },
    forkHalfW: 24,
    steeringRect: { x: 548, y: 206, w: 94, h: 152 },
    headlight: {
      path: 'M 496 184 L 566 176 L 568 258 L 502 260 Z',
      pin: { x: 532, y: 222 },
    },
    electricalRect: { x: 852, y: 410, w: 176, h: 98 },
    stator: { cx: 778, cy: 646, r: 40 },
    intakeRect: { x: 676, y: 462, w: 134, h: 94 },
    engineTopRect: { x: 674, y: 536, w: 124, h: 88 },
    engineRect: { x: 696, y: 576, w: 178, h: 134 },
    coolingRect: { x: 568, y: 496, w: 88, h: 158 },
    drivetrain: {
      path: cvtPath(868, 654, 34, 1180, 654, 58),
      circle: { cx: 1180, cy: 654, r: 48 },
      pin: { x: 1038, y: 654 },
    },
    rearShock: { x1: 904, y1: 498, x2: 966, y2: 612, halfW: 24 },
    swingarm: { x1: 892, y1: 626, x2: 1180, y2: 654, halfW: 24 },
    bounds: { x: 218, y: 86, w: 1206, h: 748 },
  }),

  // 09 — Honda CB150R StreetFire
  '09': buildModelGeometry({
    frontWheel: { cx: 454, cy: 656, r: 142 },
    rearWheel: { cx: 1132, cy: 646, r: 150 },
    frontDiscR: 62,
    rearDiscR: 52,
    forkTop: { x: 566, y: 366 },
    forkHalfW: 26,
    steeringRect: { x: 562, y: 232, w: 94, h: 142 },
    headlight: {
      path: 'M 474 326 L 552 316 L 558 418 L 482 424 Z',
      pin: { x: 514, y: 372 },
    },
    electricalRect: { x: 894, y: 422, w: 164, h: 94 },
    stator: { cx: 760, cy: 624, r: 38 },
    intakeRect: { x: 742, y: 442, w: 138, h: 92 },
    engineTopRect: { x: 668, y: 514, w: 118, h: 90 },
    engineRect: { x: 696, y: 564, w: 180, h: 130 },
    coolingRect: { x: 614, y: 498, w: 84, h: 144 },
    drivetrain: {
      path: cvtPath(872, 642, 32, 1132, 646, 52),
      circle: { cx: 1132, cy: 646, r: 44 },
      pin: { x: 1014, y: 644 },
    },
    rearShock: { x1: 920, y1: 490, x2: 974, y2: 602, halfW: 24 },
    swingarm: { x1: 894, y1: 618, x2: 1132, y2: 646, halfW: 22 },
    bounds: { x: 298, y: 136, w: 1044, h: 668 },
  }),

  // 10 — Yamaha Vixion
  '10': buildModelGeometry({
    frontWheel: { cx: 396, cy: 666, r: 162 },
    rearWheel: { cx: 1184, cy: 644, r: 178 },
    frontDiscR: 68,
    rearDiscR: 56,
    forkTop: { x: 524, y: 344 },
    forkHalfW: 26,
    steeringRect: { x: 534, y: 186, w: 92, h: 158 },
    headlight: {
      path: 'M 396 296 L 486 286 L 492 388 L 404 396 Z',
      pin: { x: 442, y: 344 },
    },
    electricalRect: { x: 896, y: 410, w: 176, h: 98 },
    stator: { cx: 760, cy: 614, r: 40 },
    intakeRect: { x: 722, y: 412, w: 142, h: 100 },
    engineTopRect: { x: 640, y: 476, w: 124, h: 100 },
    engineRect: { x: 674, y: 540, w: 194, h: 152 },
    coolingRect: { x: 584, y: 466, w: 90, h: 156 },
    drivetrain: {
      path: cvtPath(872, 632, 34, 1184, 644, 62),
      circle: { cx: 1184, cy: 644, r: 50 },
      pin: { x: 1042, y: 638 },
    },
    rearShock: { x1: 926, y1: 460, x2: 988, y2: 586, halfW: 26 },
    swingarm: { x1: 904, y1: 604, x2: 1184, y2: 644, halfW: 24 },
    bounds: { x: 218, y: 78, w: 1176, h: 756 },
  }),

  // 11 — Suzuki Satria F150
  '11': buildModelGeometry({
    frontWheel: { cx: 562, cy: 574, r: 110 },
    rearWheel: { cx: 1056, cy: 568, r: 110 },
    frontDiscR: 48,
    rearDiscR: 40,
    forkTop: { x: 636, y: 376 },
    forkHalfW: 18,
    steeringRect: { x: 642, y: 288, w: 66, h: 98 },
    headlight: {
      path: 'M 570 326 L 638 318 L 642 406 L 576 412 Z',
      pin: { x: 604, y: 368 },
    },
    electricalRect: { x: 850, y: 442, w: 126, h: 72 },
    stator: { cx: 804, cy: 576, r: 28 },
    intakeRect: { x: 730, y: 446, w: 104, h: 68 },
    engineTopRect: { x: 736, y: 494, w: 88, h: 68 },
    engineRect: { x: 744, y: 530, w: 132, h: 88 },
    coolingRect: { x: 686, y: 476, w: 58, h: 96 },
    drivetrain: {
      path: cvtPath(872, 568, 24, 1056, 568, 38),
      circle: { cx: 1056, cy: 568, r: 32 },
      pin: { x: 974, y: 568 },
    },
    rearShock: { x1: 896, y1: 470, x2: 942, y2: 548, halfW: 18 },
    swingarm: { x1: 888, y1: 554, x2: 1056, y2: 568, halfW: 16 },
    bounds: { x: 444, y: 224, w: 772, h: 468 },
  }),

  // 12 — Kawasaki KLX 150 (Trail)
  '12': buildModelGeometry({
    frontWheel: { cx: 480, cy: 626, r: 158 },
    rearWheel: { cx: 1110, cy: 640, r: 144 },
    frontDiscR: 62,
    rearDiscR: 50,
    forkTop: { x: 624, y: 320 },
    forkHalfW: 26,
    steeringRect: { x: 614, y: 220, w: 82, h: 126 },
    headlight: {
      path: 'M 554 252 L 628 244 L 632 362 L 560 368 Z',
      pin: { x: 592, y: 310 },
    },
    electricalRect: { x: 874, y: 442, w: 132, h: 84 },
    stator: { cx: 772, cy: 586, r: 36 },
    intakeRect: { x: 792, y: 468, w: 114, h: 98 },
    engineTopRect: { x: 686, y: 444, w: 110, h: 96 },
    engineRect: { x: 698, y: 522, w: 158, h: 118 },
    coolingRect: { x: 664, y: 468, w: 62, h: 96 },
    drivetrain: {
      path: cvtPath(858, 610, 32, 1110, 640, 60),
      circle: { cx: 1110, cy: 640, r: 48 },
      pin: { x: 996, y: 626 },
    },
    rearShock: { x1: 892, y1: 464, x2: 942, y2: 592, halfW: 24 },
    swingarm: { x1: 882, y1: 604, x2: 1110, y2: 640, halfW: 22 },
    bounds: { x: 314, y: 122, w: 978, h: 670 },
  }),
}

/**
 * Clean non-overlapping perimeter label anchors in the 1600x900 studio stage.
 */
export const STAGE_CALLOUT_POSITIONS = {
  matic: {
    tires: { lx: 220, ly: 846, align: 'middle' },
    brakes: { lx: 248, ly: 548, align: 'end' },
    'front-suspension': { lx: 248, ly: 400, align: 'end' },
    steering: { lx: 430, ly: 76, align: 'middle' },
    headlight: { lx: 248, ly: 256, align: 'end' },
    electrical: { lx: 640, ly: 846, align: 'middle' },
    intake: { lx: 1030, ly: 82, align: 'middle' },
    'engine-top': { lx: 690, ly: 82, align: 'middle' },
    engine: { lx: 940, ly: 846, align: 'middle' },
    cooling: { lx: 620, ly: 846, align: 'middle' },
    drivetrain: { lx: 1250, ly: 846, align: 'middle' },
    'rear-suspension': { lx: 1356, ly: 320, align: 'start' },
    inspection: { lx: 800, ly: 66, align: 'middle' },
  },
  manual: {
    tires: { lx: 220, ly: 846, align: 'middle' },
    brakes: { lx: 248, ly: 548, align: 'end' },
    'front-suspension': { lx: 248, ly: 400, align: 'end' },
    steering: { lx: 430, ly: 76, align: 'middle' },
    headlight: { lx: 248, ly: 256, align: 'end' },
    electrical: { lx: 1180, ly: 82, align: 'middle' },
    intake: { lx: 1020, ly: 82, align: 'middle' },
    'engine-top': { lx: 680, ly: 82, align: 'middle' },
    engine: { lx: 940, ly: 846, align: 'middle' },
    cooling: { lx: 610, ly: 846, align: 'middle' },
    drivetrain: { lx: 1250, ly: 846, align: 'middle' },
    'rear-suspension': { lx: 1356, ly: 320, align: 'start' },
    inspection: { lx: 800, ly: 66, align: 'middle' },
  },
}

/**
 * Resolves the 2D side-angle bike profile (`matic` | `bebek` | `sport` | `trail`)
 * from the active vehicle catalog metadata and group.
 */
export function resolveBikeProfile(model, group = 'matic') {
  const id = String(model?.id || '').toLowerCase()
  const type = String(model?.type || '').toLowerCase()

  if (id === 'klx150' || id.includes('klx') || id.includes('trail')) {
    return 'trail'
  }
  if (type === 'bebek' || id === 'supra-x') {
    return 'bebek'
  }
  if (type === 'sport' || group === 'manual') {
    return 'sport'
  }
  return 'matic'
}

/**
 * Resolves the exact 1:1 studio motorcycle photo & geometry record from `anatomyCollection.js`.
 */
export function resolveBikeAsset(model, group = 'matic') {
  const fallbackType = group === 'manual' ? 'sport' : 'matic'
  const vehicleType = model?.type || fallbackType
  const collectionModel = findAnatomyModel(vehicleType, model?.id)
  const effectiveScale = Number((STAGE_FIT.baseFit * (collectionModel.scale || 1)).toFixed(4))
  const baselineY = Number((((collectionModel.baseline || 89) / 100) * BIKE_VIEWBOX.height).toFixed(2))
  const geometry = MODEL_GEOMETRY[collectionModel.id] || MODEL_GEOMETRY['01']

  return {
    collectionModel,
    id: collectionModel.id,
    name: collectionModel.name,
    src480: `/anatomy/collection/${collectionModel.id}-480.webp`,
    src1040: `/anatomy/collection/${collectionModel.id}-1040.webp`,
    scale: collectionModel.scale || 1,
    baseline: collectionModel.baseline || 89,
    effectiveScale,
    baselineY,
    geometry,
  }
}

/**
 * Projects a raw 1600x900 photo-space coordinate into the 1600x900 stage SVG coordinate space
 * matching the optically scaled & floor-aligned studio motorcycle photo.
 */
export function projectPhotoPoint(px, py, asset) {
  const sx = STAGE_FIT.centerX + (px - STAGE_FIT.centerX) * asset.effectiveScale
  const sy = STAGE_FIT.floorY + (py - asset.baselineY) * asset.effectiveScale
  return {
    x: Number(sx.toFixed(1)),
    y: Number(sy.toFixed(1)),
  }
}

/**
 * Returns the localized zone label tailored to the active motorcycle profile.
 */
export function getPartZoneMeta(zoneId, profile = 'matic') {
  const base = PART_ZONES[zoneId]
  if (!base) return null
  const override = base.byProfile?.[profile]
  return {
    id: base.id,
    label: override?.label || base.label,
    shortLabel: override?.shortLabel || base.shortLabel,
    priority: base.priority,
  }
}

/**
 * Computes active (selected) and previewed (hovered/focused) part zone sets
 * along with stage-projected callout items for the real 2D studio motorcycle diagram.
 */
export function resolveHighlightedParts({
  selectedServiceIds = [],
  previewServiceIds = [],
  profile = 'matic',
  model = null,
  group = 'matic',
} = {}) {
  const selectedZones = new Set()
  const previewZones = new Set()
  const zoneServiceMap = new Map()

  for (const serviceId of selectedServiceIds) {
    const zones = SERVICE_PART_MAP[serviceId]
    if (!zones) continue
    for (const z of zones) {
      selectedZones.add(z)
      if (!zoneServiceMap.has(z)) zoneServiceMap.set(z, new Set())
      zoneServiceMap.get(z).add(serviceId)
    }
  }

  for (const serviceId of previewServiceIds) {
    const zones = SERVICE_PART_MAP[serviceId]
    if (!zones) continue
    for (const z of zones) {
      previewZones.add(z)
      if (!zoneServiceMap.has(z)) zoneServiceMap.set(z, new Set())
      zoneServiceMap.get(z).add(serviceId)
    }
  }

  const resolvedProfile = model ? resolveBikeProfile(model, group) : profile
  const asset = resolveBikeAsset(
    model || { type: resolvedProfile === 'bebek' ? 'bebek' : resolvedProfile === 'matic' ? 'matic' : 'sport', id: resolvedProfile === 'trail' ? 'klx150' : undefined },
    resolvedProfile === 'matic' ? 'matic' : 'manual'
  )
  const labelSlotGroup = resolvedProfile === 'matic' ? 'matic' : 'manual'
  const labelSlots = STAGE_CALLOUT_POSITIONS[labelSlotGroup]
  const allActiveZoneIds = new Set([...selectedZones, ...previewZones])

  const activeParts = Array.from(allActiveZoneIds)
    .map((zoneId) => {
      const meta = getPartZoneMeta(zoneId, resolvedProfile)
      if (!meta) return null
      const isSelected = selectedZones.has(zoneId)
      const isPreview = previewZones.has(zoneId)
      const rawPin = asset.geometry[zoneId]?.pin || { x: 800, y: 450 }
      const projected = projectPhotoPoint(rawPin.x, rawPin.y, asset)
      const slot = labelSlots[zoneId] || { lx: 800, ly: 76, align: 'middle' }
      return {
        ...meta,
        isSelected,
        isPreview,
        state: isPreview ? (isSelected ? 'emphasized' : 'preview') : 'selected',
        anchor: {
          x: projected.x,
          y: projected.y,
          lx: slot.lx,
          ly: slot.ly,
          align: slot.align,
        },
        serviceIds: Array.from(zoneServiceMap.get(zoneId) || []),
      }
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (a.isPreview !== b.isPreview) return a.isPreview ? -1 : 1
      if (b.priority !== a.priority) return b.priority - a.priority
      return a.id.localeCompare(b.id)
    })

  return {
    profile: resolvedProfile,
    profileMeta: BIKE_PROFILE_META[resolvedProfile] || BIKE_PROFILE_META.matic,
    asset,
    selectedZones,
    previewZones,
    allActiveZoneIds,
    activeParts,
    callouts: activeParts.slice(0, 4),
  }
}
