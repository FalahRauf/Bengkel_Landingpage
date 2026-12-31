import { catalogFor } from './anatomy.js'

// Urutan 12 model populer Indonesia (6 matic + 6 manual), lokasi pin, dan ringkasan zona
// mengacu pada data populasi AISI & BPS, buku pedoman pabrikan, serta literatur teknik otomotif.
// Points are percentages of the original transparent 16:9 frame, before optical sizing.
function zone(x, y, name, parts, role, symptom) {
  return { x, y, name, parts: parts.split(' '), role, symptom }
}
function bike(id, name, type, scale, baseline, engine, zones) {
  return { id, name, type, scale, baseline, engine, zones }
}
export const collection = [
  bike('01', 'Honda BeAT', 'matic', 1, 89, '109,5 cc · eSP · 2 klep', [
    zone(
      24,
      77,
      'Kemudi & rem CBS',
      'disc caliper fork tire',
      'Sistem CBS membagi gaya pengereman ke roda depan dan belakang.',
      'Bunyi ketukan saat melewati lubang bisa berasal dari kelonggaran bantalan kemudi.',
    ),
    zone(
      44,
      75,
      'Rangka eSAF & aki',
      'battery chassis ecu coil',
      'Rangka menopang dek, tempat aki memasok listrik ke starter dan ISS.',
      'Area sambungan di bawah dek perlu diperiksa bila tampak karat atau air menggenang.',
    ),
    zone(
      52,
      64,
      'Mesin eSP & PGM-FI',
      'head throttle injector piston',
      'Injektor mengatur pasokan bensin untuk mesin berpendingin kipas.',
      'Tarikan tersendat dan bensin lebih boros bisa berkaitan dengan kotoran di jalur masuk.',
    ),
    zone(
      65,
      79,
      'Transmisi CVT',
      'primary roller belt clutch',
      'Dua puli mengatur rasio sabuk agar BeAT bisa melaju tanpa oper gigi.',
      'Getaran saat mulai jalan bisa berasal dari debu kampas ganda atau mangkuk yang licin.',
    ),
  ]),
  bike('02', 'Honda Scoopy', 'matic', 0.94, 94, '109,5 cc · eSP · 2 klep', [
    zone(
      24,
      77,
      'Roda & rem depan',
      'disc caliper fork tire',
      'Garpu meredam benturan. Kaliper menjepit cakram untuk memperlambat roda 12 inci.',
      'Saat setang terasa goyah, mintalah mekanik memeriksa bantalan roda dan kemudi.',
    ),
    zone(
      44,
      75,
      'Rangka & aki',
      'battery chassis ecu coil',
      'Rangka menopang dek dan aki di bawahnya. Pada varian Smart Key, aki juga memasok daya ke sistem kunci.',
      'Starter yang terasa berat atau ISS yang tak aktif bisa berkaitan dengan kondisi aki.',
    ),
    zone(
      52,
      64,
      'Mesin eSP',
      'piston barrel head crank',
      'Tekanan pembakaran mendorong piston. Batang piston meneruskan geraknya ke poros engkol.',
      'Dua klep mengatur udara masuk dan gas buang. Kipas membantu mendinginkan mesin.',
    ),
    zone(
      65,
      79,
      'Transmisi CVT',
      'belt primary roller clutch',
      'Sabuk menghubungkan dua puli. Saat putaran naik, roller menggeser sisi puli depan untuk mengubah rasio.',
      'Roller yang aus bisa membuat tarikan awal terasa berat dan dek ikut bergetar.',
    ),
  ]),
  bike('03', 'Honda Vario 125', 'matic', 1.04, 89, '124,8 cc · eSP · 2 klep', [
    zone(
      24,
      77,
      'Kemudi & suspensi',
      'fork bearing bars disc',
      'Garpu teleskopik menyerap benturan. Sil menahan oli di dalam tabungnya.',
      'Jejak oli pada as garpu atau setang yang terasa berat bisa menandakan masalah di bagian depan.',
    ),
    zone(
      44,
      75,
      'Soket & aki ISS',
      'battery chassis ecu coil',
      'Aki mendukung starter dan ISS. Soket menghubungkan sensor ke pengendali mesin.',
      'Kotoran pada sambungan listrik bisa membuat starter tersendat atau lampu indikator menyala.',
    ),
    zone(
      52,
      64,
      'Radiator & pompa air',
      'radiator piston barrel head',
      'Pompa mengedarkan cairan dari mesin ke radiator untuk melepas panas.',
      'Cairan yang cepat berkurang atau oli yang keruh perlu ditelusuri bersama mekanik.',
    ),
    zone(
      65,
      79,
      'Transmisi CVT',
      'primary belt roller clutch',
      'Sabuk membawa putaran mesin dari puli depan ke puli belakang.',
      'Debu kampas dan panas dalam rumah CVT dapat memicu getaran di kecepatan rendah.',
    ),
  ]),
  bike('04', 'Honda Vario 160', 'matic', 1.1, 88, '156,9 cc · eSP+ · 4 klep', [
    zone(
      24,
      77,
      'Rem cakram depan',
      'disc caliper fork tire',
      'Kaliper menekan kampas ke cakram. Pada varian ABS, sensor membaca putaran roda.',
      'Getaran saat mengerem bisa berkaitan dengan kondisi cakram atau kampas.',
    ),
    zone(
      44,
      75,
      'Rangka eSAF',
      'battery chassis ecu coil',
      'Pelat baja yang dibentuk dan dilas menopang bagian bawah Vario 160.',
      'Perhatikan titik sambungan dan saluran air di bawah dek setelah sering melewati genangan.',
    ),
    zone(
      52,
      64,
      'Mesin empat klep',
      'head piston radiator crank',
      'Empat klep mengatur aliran gas. Pompa air menjaga sirkulasi pendingin mesin.',
      'Rembesan di lubang pembuangan pompa bisa menjadi tanda sil mulai aus.',
    ),
    zone(
      65,
      79,
      'CVT eSP+',
      'secondary belt clutch primary',
      'Puli belakang dan pegas menjaga tegangan sabuk saat beban berubah.',
      'Saat macet, panas dalam rumah CVT dapat membuat getaran awal makin terasa.',
    ),
  ]),
  bike('05', 'Yamaha NMAX 155', 'matic', 0.97, 91, '155 cc · VVA · 4 klep', [
    zone(
      24,
      77,
      'Cakram & kaliper',
      'disc caliper fork tire',
      'NMAX menggunakan rem cakram pada kedua roda. Pada versi ABS, sensor ikut memantau putaran roda.',
      'Bunyi gesekan kasar saat mengerem perlu diperiksa di bengkel.',
    ),
    zone(
      44,
      75,
      'Aki & kelistrikan',
      'battery chassis ecu coil',
      'Aki memasok daya saat mesin mulai berputar. Setelah mesin hidup, generator mengisi kembali aki.',
      'Sambungan terminal yang longgar bisa mengganggu pasokan listrik.',
    ),
    zone(
      52,
      64,
      'Mesin VVA',
      'head piston barrel crank',
      'VVA mengubah kerja klep masuk sesuai rentang putaran mesin.',
      'Bunyi ketukan dari atas mesin bisa berkaitan dengan rantai keteng atau penegangnya.',
    ),
    zone(
      65,
      79,
      'CVT Maxi',
      'primary secondary belt clutch',
      'Puli dan sabuk menyesuaikan rasio penggerak skuter Maxi saat berakselerasi.',
      'Suara ketukan di puli depan dapat muncul saat komponen penggeser mulai aus.',
    ),
  ]),
  bike('06', 'Yamaha Mio M3', 'matic', 0.94, 92, '124,9 cc · Blue Core · 2 klep', [
    zone(
      24,
      77,
      'Kemudi & roda',
      'fork bearing bars disc',
      'Bantalan kemudi memandu putaran setang dan garpu depan.',
      'Bunyi saat melewati jalan bergelombang dapat berkaitan dengan kelonggaran bantalan.',
    ),
    zone(
      44,
      75,
      'Aki & pengapian',
      'battery chassis ecu coil',
      'Aki memberi daya ke pengendali mesin. Koil menaikkan tegangan untuk menghasilkan percikan di busi.',
      'Bila panel meredup saat starter ditekan, kondisi aki perlu diperiksa.',
    ),
    zone(
      52,
      64,
      'Udara & injeksi',
      'throttle injector head piston',
      'Katup gas mengatur udara yang bertemu semprotan bensin dari injektor.',
      'Kerak di saluran udara bisa membuat putaran mesin naik turun saat berhenti.',
    ),
    zone(
      65,
      79,
      'CVT Blue Core',
      'roller primary belt clutch',
      'Roller dan penggeser variator mengubah jalur sabuk pada puli depan.',
      'Bunyi berulang saat putaran rendah bisa muncul ketika roller atau penggeser aus.',
    ),
  ]),
  bike('07', 'Honda Supra X 125 FI', 'bebek', 1.16, 86, '124,89 cc · SOHC · 4 gigi', [
    zone(
      24,
      75,
      'Rem & roda depan',
      'disc caliper fork tire',
      'Kaliper menjepit cakram yang terpasang pada pelek untuk memperlambat putaran roda depan.',
      'Keausan kampas dapat mengubah respons tuas rem.',
    ),
    zone(
      52,
      48,
      'Rangka bebek & aki',
      'battery chassis ecu coil',
      'Rangka menopang mesin mendatar. Aki memasok listrik untuk sistem injeksi PGM-FI.',
      'Sambungan aki yang kurang baik dapat mengganggu starter elektrik.',
    ),
    zone(
      47,
      65,
      'Mesin PGM-FI',
      'piston head injector plug',
      'Injektor memasok bensin dan busi menyalakan campuran di silinder yang hampir mendatar.',
      'Sil poros membantu menahan oli di dalam mesin.',
    ),
    zone(
      66,
      75,
      'Rantai & gir',
      'rearGear chain frontGear auto',
      'Rantai meneruskan tenaga dari gir depan ke roda belakang.',
      'Tarikan yang menyentak atau suara berulang dapat muncul saat rantai kendur.',
    ),
  ]),
  bike('08', 'Yamaha MX King 150', 'sport', 0.92, 92, '150 cc · SOHC · 5 gigi', [
    zone(
      24,
      75,
      'Pengereman depan',
      'disc caliper fork tire',
      'Kampas menjepit cakram pada roda depan. Garpu teleskopik membantu meredam gerak roda.',
      'Rem yang bergetar saat digunakan perlu diperiksa.',
    ),
    zone(
      52,
      48,
      'Rangka & kelistrikan',
      'battery chassis ecu coil',
      'Di balik bodi tengah, rangka menopang jok dan aki menyuplai daya ke sistem injeksi.',
      'Aki yang melemah bisa membuat starter sulit memutar mesin.',
    ),
    zone(
      47,
      65,
      'Mesin & kopling',
      'head piston barrel crank',
      'Mesin empat klep meneruskan putaran melalui kopling basah yang dikendalikan pengendara.',
      'Saat mesin langsam, ketukan bisa berasal dari penegang rantai keteng.',
    ),
    zone(
      66,
      75,
      'Rantai terbuka',
      'rearGear chain frontGear manual',
      'Rantai bergerak di antara dua gir tanpa penutup penuh.',
      'Kotoran dan keausan tidak merata dapat membuat tegangan rantai berubah saat roda berputar.',
    ),
  ]),
  bike('09', 'Honda CB150R StreetFire', 'sport', 1.06, 87, '150 cc · DOHC · 6 gigi', [
    zone(
      24,
      75,
      'Garpu & rem depan',
      'fork bearing bars disc',
      'Garpu memandu roda depan dan menyerap benturan. Kaliper terpasang pada bagian bawah garpu.',
      'Rembesan pada tabung garpu bisa menandakan sil mulai aus.',
    ),
    zone(
      52,
      48,
      'Rangka teralis',
      'battery chassis ecu coil',
      'Batang rangka membentuk segitiga di sekitar mesin dan menghubungkan kemudi ke lengan ayun.',
      'Baterai di bawah jok memasok listrik saat mesin belum hidup.',
    ),
    zone(
      47,
      65,
      'Mesin DOHC',
      'head piston radiator crank',
      'Dua poros nok mengatur empat klep pada kepala silinder CB150R.',
      'Ketukan saat mesin dingin bisa berasal dari penegang rantai keteng.',
    ),
    zone(
      66,
      75,
      'Kopling & rantai',
      'rearGear chain frontGear manual',
      'Kopling basah menyambungkan putaran mesin ke transmisi enam percepatan.',
      'Putaran naik tanpa kenaikan kecepatan yang sebanding bisa menandakan kopling selip.',
    ),
  ]),
  bike('10', 'Yamaha Vixion', 'sport', 0.94, 92, '150 cc · SOHC · 5 gigi', [
    zone(
      24,
      75,
      'Kemudi & komstir',
      'fork bearing bars disc',
      'Bantalan di kepala rangka menjaga gerakan setang tetap halus.',
      'Ketukan saat mengerem depan dapat berkaitan dengan kelonggaran komstir.',
    ),
    zone(
      52,
      48,
      'Deltabox & Monocross',
      'battery chassis ecu coil',
      'Rangka Deltabox menopang mesin. Lengan ayun terhubung ke sok tunggal di belakang.',
      'Derit dari belakang bisa muncul ketika sambungan suspensi mulai kering atau aus.',
    ),
    zone(
      47,
      65,
      'Radiator & pompa air',
      'radiator head piston crank',
      'Baling-baling pompa mengalirkan pendingin melalui blok mesin dan radiator.',
      'Penurunan cairan pendingin disertai oli keruh perlu diperiksa di bengkel.',
    ),
    zone(
      66,
      75,
      'Girboks & kopling',
      'rearGear chain frontGear manual',
      'Pasangan gir menyediakan lima pilihan rasio. Kopling memutus tenaga saat oper gigi.',
      'Gigi netral yang sulit ditemukan ketika panas dapat berkaitan dengan setelan kopling.',
    ),
  ]),
  bike('11', 'Suzuki Satria F150', 'sport', 1.39, 76, '147,3 cc · DOHC · 6 gigi', [
    zone(
      24,
      75,
      'Kemudi',
      'fork bearing bars disc',
      'Garpu teleskopik dan bantalan kemudi membantu mengarahkan roda depan.',
      'Ketukan di kemudi saat melewati jalan rusak bisa menandakan bantalan longgar.',
    ),
    zone(
      52,
      48,
      'Rangka & kelistrikan',
      'battery chassis ecu coil',
      'Rangka yang ramping menopang mesin dan jok. Aki memasok daya ke pengendali injeksi.',
      'Koneksi yang longgar dapat mengganggu starter dan pengapian.',
    ),
    zone(
      47,
      65,
      'Mesin DOHC',
      'head piston radiator crank',
      'Diameter silinder lebih besar dari langkah piston. Dua poros nok mengatur kerja klep.',
      'Bunyi di kepala silinder perlu ditelusuri pada penegang rantai dan celah klep.',
    ),
    zone(
      66,
      75,
      'Rantai & gir',
      'rearGear chain frontGear manual',
      'Gir belakang menerima tarikan rantai untuk memutar roda.',
      'Bunyi dari lengan ayun bisa muncul saat rantai terlalu kendur.',
    ),
  ]),
  bike('12', 'Kawasaki KLX 150', 'sport', 1.04, 87, '144 cc · SOHC · 5 gigi', [
    zone(
      24,
      75,
      'Garpu depan',
      'fork bearing bars disc',
      'Garpu berlangkah panjang meredam benturan saat motor melewati medan tidak rata.',
      'Lumpur yang menempel pada as bisa mempercepat keausan sil dan memicu rembesan.',
    ),
    zone(
      52,
      48,
      'Rangka & tangki',
      'tank chassis battery coil',
      'Tangki bertumpu di atas rangka. Bensin mengalir menuju karburator yang mencampurnya dengan udara.',
      'Posisi tangki di depan jok menyisakan ruang gerak bagi pengendara.',
    ),
    zone(
      47,
      65,
      'Mesin & karburator',
      'carb head barrel piston',
      'Karburator NCV24 mencampur bensin dan udara sebelum masuk ke silinder.',
      'Sirip di sekeliling silinder membuang panas ke udara tanpa radiator.',
    ),
    zone(
      66,
      75,
      'Rangka & gir',
      'rearGear chain frontGear manual',
      'Rangka bawah melindungi area mesin. Gir belakang besar membantu tarikan di medan berat.',
      'Benturan batu dan lumpur bisa merusak pelindung bawah atau mempercepat keausan rantai.',
    ),
  ]),
]

const special = {
  head: ['Kepala silinder', 'Kepala silinder menutup ruang bakar dan menjadi tempat klep serta poros nok.'],
  radiator: [
    'Radiator',
    'Cairan panas mengalir melalui saluran kecil. Sirip logam membantu memindahkan panas ke udara.',
  ],
  impeller: [
    'Impeler pompa air',
    'Sudu yang berputar menjaga cairan pendingin mengalir di antara blok mesin dan radiator.',
  ],
  seal: ['Sil', 'Bibir sil membantu menahan cairan dan mencegah kotoran masuk di sekitar poros.'],
  fan: ['Kipas radiator', 'Kipas menjaga aliran udara melalui radiator saat motor melaju pelan.'],
  stator: [
    'Spul',
    'Kumparan yang diam bekerja bersama rotor untuk menghasilkan arus listrik.',
    'aki_kelistrikan',
  ],
  carb: [
    'Karburator',
    'Aliran udara melalui penyempitan saluran menarik bensin dari ruang pelampung melalui spuyer.',
  ],
}
export const extraParts = Object.entries(special).map(([id, [label, overview, topic]]) =>
  topic ? { id, label, overview, topic } : { id, label, overview },
)

const ANATOMY_TO_OIL_MODEL_ID = {
  '01': 'beat',
  '02': 'scoopy',
  '03': 'vario-125',
  '04': 'vario-160',
  '05': 'nmax',
  '06': 'mio',
  '07': 'supra-x',
  '08': 'mx-king',
  '09': 'cb150r',
  '10': 'vixion',
  '11': 'satria-f150',
  '12': 'klx150',
}

export function oilModelIdForAnatomy(anatomyId) {
  return ANATOMY_TO_OIL_MODEL_ID[anatomyId] ?? null
}

export function findAnatomyModel(vehicleType, modelId) {
  const mapped = collection.find(
    (b) => ANATOMY_TO_OIL_MODEL_ID[b.id] === modelId && (!vehicleType || b.type === vehicleType),
  )
  if (mapped) return mapped
  return collection.find((b) => b.type === vehicleType) ?? collection[0]
}

export function findAnyAnatomyPart(id, vehicleType = 'matic') {
  if (!id) return null
  const types = vehicleType
    ? [vehicleType, ...['matic', 'bebek', 'sport'].filter((t) => t !== vehicleType)]
    : ['matic', 'bebek', 'sport']
  for (const type of types) {
    const found = catalogFor(type)
      .flatMap((g) => g.parts)
      .find((p) => p.id === id)
    if (found) return found
  }
  return extraParts.find((p) => p.id === id) ?? null
}

// Include internal components even if the four primary hotspots focus on other systems.
export function partsForModel(model) {
  const excluded = new Set()
  if (model.id === '12') for (const id of ['injector', 'throttle', 'ecu']) excluded.add(id)
  if (model.id === '05' || model.id === '07') excluded.add('drum')
  const ids = new Set(model.zones.flatMap((z) => z.parts))
  ids.add('head')
  ids.add('seal')
  if (model.type === 'matic') ids.add('stator')
  if (['03', '04', '05', '08', '09', '10', '11'].includes(model.id)) {
    for (const id of ['radiator', 'impeller', 'fan']) ids.add(id)
  }
  return [
    ...catalogFor(model.type)
      .flatMap((g) => g.parts)
      .filter((p) => !excluded.has(p.id)),
    ...extraParts.filter((p) => ids.has(p.id)),
  ]
}

// Secondary parts remain available in the catalogue of their own zone.
// The model's four main parts always take precedence over these defaults.
export function zoneOf(model, id) {
  const zone = model.zones.findIndex((z) => z.parts.includes(id))
  if (zone >= 0) return zone
  if (['tire', 'rim', 'bearing', 'disc', 'caliper', 'pads', 'fork', 'bars', 'headlight', 'seal'].includes(id))
    return 0
  if (['battery', 'ecu', 'coil', 'tank', 'chassis'].includes(id)) return 1
  if (
    [
      'tail',
      'shock',
      'swing',
      'muffler',
      'drum',
      'primary',
      'secondary',
      'belt',
      'roller',
      'clutch',
      'chain',
      'frontGear',
      'rearGear',
      'gearbox',
      'manual',
      'auto',
    ].includes(id)
  )
    return 3
  return 2
}

export function partsForZone(model, zone) {
  const parts = partsForModel(model)
  const primary = model.zones[zone].parts
  return [
    ...primary.map((id) => parts.find((p) => p.id === id)),
    ...parts.filter((p) => !primary.includes(p.id) && zoneOf(model, p.id) === zone),
  ]
}
