// ---------- Calidad ----------
export const QUALITY = {
  low:    { label: 'Baja',  pixelRatio: 1,    waterSeg: 72,  droplets: 32 },
  medium: { label: 'Media', pixelRatio: 1.25, waterSeg: 96,  droplets: 48 },
  high:   { label: 'Alta',  pixelRatio: 1.5,  waterSeg: 128, droplets: 64 },
};
export const DEFAULT_QUALITY = 'medium';

// Resolución adaptable: ventana de muestreo, pasos y esperas
export const RENDER = {
  windowMs: 500,      // ventana de muestreo fija (independiente de Hz)
  minScale: 0.6,
  stepDown: 0.12,
  stepUp: 0.06,
  coolDown: 2.0,
  coolUp: 5.0,
};

// ---------- Olas ----------
export const WAVES = [
  { dir: [0.92, 0.39],  freq: 0.35, speed: 0.9,  amp: 0.16 },
  { dir: [-0.51, 0.86], freq: 0.62, speed: 1.25, amp: 0.10 },
  { dir: [0.28, -0.96], freq: 1.15, speed: 1.7,  amp: 0.055 },
];
export function waveHeight(x, z, t) {
  let h = 0;
  for (const w of WAVES) {
    h += Math.sin((x * w.dir[0] + z * w.dir[1]) * w.freq + t * w.speed) * w.amp;
  }
  return h;
}

// ---------- Tiempo ----------
export const TIME = {
  startHour: 18.0,
  speeds: { normal: 24 / 300 },
  defaultSpeed: 'normal',
  beamPeriod: 8,
};

// ---------- Mundo ----------
export const WORLD = {
  eye: 1.62, radius: 0.32, walkSpeed: 3.4, runSpeed: 5.6, waterMin: 0.16,
  seat:  { x: 0.45, y: 2.0, z: 9.2, pitch: -0.05, yaw: 0 },
  stand: { x: 0.82, y: 0.61, z: 10.35, yaw: Math.PI },
  spawn: { x: 3.2, y: 1.2, z: 22.1, yaw: 0, pitch: -0.02 },
  chair: { x: 0.45, z: 9.2, r: 1.8 },
  bed:   { x: 4.55, z: 23.0, r: 1.6 },
  mirador: { x: -12.2, z: 24.5, r: 2.2, seatY: 3.12, yaw: Math.atan2(-12.2 - -24, 24.5 - -30), standX: -11.2, standZ: 22.8, sunset: 17.8 },
  dawn: 5.5,
  mooring: { x: 2.6, z: 7.0, heading: 0, r: 2.7, sailR: 4.2 },
  lighthouseMooring: { x: -18.2, z: -20.2, r: 6.2 },
  keeperPierPos: { x: 2.6, y: 0.72, z: 5.6 },
  pierReturn: { x: 0.82, y: 0.61, z: 8.2, yaw: Math.PI },
  seaSpot: { x: 10, z: -52, r: 7 },
  abyssSpot: { x: 22, z: -148, r: 8 },
  caveSpot: { x: 31, z: -219 },
  cavePool: { x: 36, z: -261, r: 7.5 },
  boatSeat: { dx: 0, dy: 1.02, dz: 0.16, pitch: -0.07 },
};
export const LANE = [
  { x: WORLD.mooring.x, z: WORLD.mooring.z },
  { x: 15, z: -20 },
  { x: WORLD.seaSpot.x, z: WORLD.seaSpot.z },
  { x: 16, z: -100 },
  { x: WORLD.abyssSpot.x, z: WORLD.abyssSpot.z },
  { x: WORLD.caveSpot.x, z: WORLD.caveSpot.z },
  { x: WORLD.cavePool.x, z: WORLD.cavePool.z },
];
export const LANE_SEA_COUNT = 3;
export const LANE_ABYSS_COUNT = 5;
export const SAIL = {
  accel: 3.6, reverse: 1.8, drag: 0.8,
  maxSpeed: 7.6, maxReverse: 2.6,
  motorMaxSpeed: 10.6,
  turn: 1.7, gripMin: 0.6,
  hull: 0.85, minDepth: -0.05,
  laneHalf: 22, bounds: 295, oarEvery: 0.9,
  seagullDist: 38,
  currentZ: -74,
};
export const CINE_MODES = new Set(['sit', 'stand', 'sleep', 'mirador', 'board', 'disembark', 'sitBoat', 'standBoat', 'dialogue', 'seagulls', 'buildBoat', 'openCave']);

// ---------- Ventanas del día ----------
export const WINDOWS = {
  alba:      { label: 'Alba',       icon: '🌅', from: 5,    to: 8,    color: '#ffb347' },
  dia:       { label: 'Día',        icon: '☀️', from: 8,    to: 17,   color: '#ffd54a' },
  tarde:     { label: 'Atardecer',  icon: '🌇', from: 17,   to: 20.5, color: '#ff8a5c' },
  noche:     { label: 'Noche',      icon: '🌙', from: 20.5, to: 5,    color: '#5fd0ff' },
  madrugada: { label: 'Madrugada',  icon: '🌌', from: 23,   to: 3.5,  color: '#a878ff' },
};
export function inWindow(hour, w) {
  if (!w) return true;
  const h = ((hour % 24) + 24) % 24;
  return w.from <= w.to ? (h >= w.from && h < w.to) : (h >= w.from || h < w.to);
}
export function windowOf(key) { return key ? WINDOWS[key] ?? null : null; }

// ---------- Zonas ----------
export const ZONES = [
  { id: 'orilla', name: 'La Orilla', short: 'Orilla', icon: '🏖',
    color: '#3ee6a8', accent: '#ffb347', spot: 'chair', reach: 18,
    tag: 'Aguas quietas', desc: 'Desde la silla del muelle · techo 18 m',
    mood: 'Arena, roca y sombra de pinos. Aquí mandan el pan y la lombriz, y las piezas son pequeñas pero constantes.' },
  { id: 'medio', name: 'Mar Abierto', short: 'Mar', icon: '🌊',
    color: '#5fd0ff', accent: '#3ee6a8', spot: 'boat', reach: 34,
    tag: 'Corriente y fondo', desc: 'Solo con la barca, en la zona de pesca · techo 34 m',
    mood: 'Agua azul profunda sobre cien metros de fondo. Aquí mandan la gamba, la sardina y los señuelos.' },
  { id: 'abismo', name: 'El Abismo', short: 'Abismo', icon: '🕳',
    color: '#e05fd0', accent: '#a878ff', spot: 'abyss', reach: 38,
    tag: 'Fosa negra', desc: 'Con la barca, al fondo del canal · techo 38 m',
    mood: 'El fondo negro, donde el agua ya no devuelve la luz. Aquí mandan el equipo abisal y los cebos bioluminiscentes.' },
];
export const CAVE_ZONE = {
  id: 'cueva', name: 'La Cueva del Rey', short: 'Cueva', icon: '👑',
  color: '#ffd54a', accent: '#ff9a3c', spot: 'cave', reach: 38,
  tag: 'Santuario sumergido', desc: 'Solo con la barca y señuelo · un único pez',
  mood: 'Una cámara circular de basalto bajo un tragaluz dorado. Aquí no hay banco: solo espera el Rey de la Marea.',
};
export const zoneById = (id) => (id === 'cueva' ? CAVE_ZONE : ZONES.find((z) => z.id === id) ?? ZONES[0]);

// ---------- Lanzamiento ----------
export const CAST = {
  gravity: 9.8,
  angle: (33 * Math.PI) / 180,
  minSpeed: 7,
  chargeTime: 1.15,
  biteWindow: 1.05,
  deepWaitBonus: 1.0,
};

// ---------- Aparejos ----------
export const RIGS = [
  { id: 'fondo', name: 'Fondo', icon: '🪨', key: '1',
    desc: 'Plomo y cebo en el lecho. Clava solo cuando la veleta se hunda de verdad.',
    guide: {
      como: 'Lanza y deja que el plomo baje el cebo hasta el lecho. En el agua verás una veleta oscura que flota muy baja: es tu único aviso.',
      senal: 'Los peces dan toquecitos: la veleta tiembla suavemente. Cuando pican DE VERDAD, la veleta se hunde del todo.',
      consejo: 'Aguanta los temblores. Si clavas en un toque falso, espantas al pez. Espera el hundimiento y entonces clava.',
      peces: 'Los que viven en el lecho: platija, herrera, congrio, raya, calamar, morena…'
    } },
  { id: 'bolla', name: 'Bolla', icon: '🔴', key: '2',
    desc: 'Corcho flotando. Cuando se hunda, clava.',
    guide: {
      como: 'Lanza y vigila el corcho rojo y blanco flotando sobre la ola. Es el aparejo de toda la vida.',
      senal: 'El corcho da toquecitos falsos y se hunde del todo cuando el pez se lo lleva.',
      consejo: 'Clava en cuanto el corcho se hunda con decisión. Si dudas, el pez lo suelta.',
      peces: 'Media agua y superficie: anchoa, sargo, lubina, dorada, jurel, pargo…'
    } },
  { id: 'senuelo', name: 'Señuelo', icon: '🥄', key: '3',
    desc: 'Vista cenital: mueve la cucharilla, acércala a las sombras y sacude.',
    guide: {
      como: 'Lanza y la cámara sube a una vista casi cenital de la zona. El puntero mueve la cucharilla por el agua; las sombras de los peces deambulan.',
      senal: 'Si te acercas MOVIDO a una sombra, se interesa y la barra sube. Un clic sacude el señuelo y dispara el interés.',
      consejo: 'Nada cerca de una sombra, sacude con clic, y cuando se lance a por él la cámara vuelve: clava rápido.',
      peces: 'Depredadores y cazadores: aguja, espetón, barracuda, pez vela, marlín, tiburón…'
    } },
];
export const rigById = (id) => RIGS.find((r) => r.id === id) ?? RIGS[1];

// ---------- Equipo ----------
// maxDist: alcance real de cada caña. Este es el único sitio donde se define.
export const RODS = [
  { level: 1, name: 'Caña de bambú',      maxDist: 15, price: 0 },
  { level: 2, name: 'Caña de fibra',      maxDist: 24, price: 45 },
  { level: 3, name: 'Caña de carbono',    maxDist: 27, price: 130 },
  { level: 4, name: 'Caña de grafito',    maxDist: 29, price: 260 },
  { level: 5, name: 'Caña compuesta',     maxDist: 32, price: 480 },
  { level: 6, name: 'Caña del farero',    maxDist: 34, price: 800 },
  { level: 7, name: 'Caña abisal',        maxDist: 36, price: 1150 },
  { level: 8, name: 'Caña de la fosa',    maxDist: 38, price: 1550 },
];
export const REELS = [
  { level: 1, name: 'Carrete de madera',  freno: 1.00, recobrado: 1.00, price: 0 },
  { level: 2, name: 'Carrete de latón',   freno: 1.25, recobrado: 1.20, price: 40 },
  { level: 3, name: 'Carrete sellado',    freno: 1.55, recobrado: 1.45, price: 120 },
  { level: 4, name: 'Carrete de bronce',  freno: 1.90, recobrado: 1.75, price: 240 },
  { level: 5, name: 'Carrete blindado',   freno: 2.25, recobrado: 2.05, price: 440 },
  { level: 6, name: 'Carrete del farero', freno: 2.65, recobrado: 2.40, price: 750 },
  { level: 7, name: 'Carrete abisal',     freno: 3.10, recobrado: 2.80, price: 1080 },
  { level: 8, name: 'Carrete de la fosa', freno: 3.60, recobrado: 3.25, price: 1450 },
];
export const LINES = [
  { level: 1, name: 'Sedal viejo',          capacity: 0.85, price: 0 },
  { level: 2, name: 'Sedal trenzado',       capacity: 1.20, price: 35 },
  { level: 3, name: 'Sedal reforzado',      capacity: 1.60, price: 100 },
  { level: 4, name: 'Sedal de nailon',      capacity: 2.10, price: 210 },
  { level: 5, name: 'Sedal de acero',       capacity: 2.55, price: 390 },
  { level: 6, name: 'Sedal del abismo',     capacity: 3.10, price: 680 },
  { level: 7, name: 'Sedal trenzado negro', capacity: 3.70, price: 980 },
  { level: 8, name: 'Sedal de la fosa',     capacity: 4.40, price: 1320 },
];
export const MAR_TIER = 4;
export const ABYSS_TIER = 7;

// ---------- Cebos ----------
export const BAITS = [
  { id: 'pan',         name: 'Pan',              icon: '🍞', cost: 0,  reqRod: 1, biteMul: 1.00, rareMul: 1.0, rigs: ['bolla'],
    favours: ['anchoa', 'sargo', 'sardina', 'caballa', 'mujol', 'chopa'],
    desc: 'Gratis y siempre disponible. Lo básico de la orilla.' },
  { id: 'lombriz',     name: 'Lombriz',          icon: '🪱', cost: 3,  reqRod: 1, biteMul: 0.82, rareMul: 1.4, rigs: ['bolla', 'fondo'],
    favours: ['lubina', 'platija', 'escorpion', 'faneca', 'boga', 'herrera', 'doncella'],
    desc: 'El clásico de la cala. Con ella se cierra casi toda la orilla.' },
  { id: 'mejillon',    name: 'Mejillón',         icon: '🐚', cost: 4,  reqRod: 1, biteMul: 0.90, rareMul: 1.2, rigs: ['fondo'],
    favours: ['salmonete', 'faneca', 'herrera'],
    desc: 'Carne de roca para los que hozcan en el lecho.' },
  { id: 'cangrejo',    name: 'Cangrejo',         icon: '🦀', cost: 7,  reqRod: 2, biteMul: 0.85, rareMul: 1.5, rigs: ['fondo'],
    favours: ['platija', 'corvina', 'escorpion', 'raya'],
    desc: 'Caparazón duro: los planos y las rayas no se resisten.' },
  { id: 'gamba',       name: 'Gamba',            icon: '🦐', cost: 10, reqRod: 2, biteMul: 0.75, rareMul: 1.9, rigs: ['bolla', 'fondo'],
    favours: ['congrio', 'jurel', 'dorada', 'pampano', 'breca', 'besugo', 'chicharro', 'pargo', 'sama', 'gallineta'],
    desc: 'La llave de los medianos del mar abierto.' },
  { id: 'sardina',     name: 'Trozo de sardina', icon: '🐟', cost: 8,  reqRod: 2, biteMul: 0.80, rareMul: 1.7, rigs: ['fondo'],
    favours: ['congrio', 'corvina', 'pezarana', 'raya', 'bacalao', 'alfonsino', 'morena', 'gatuzo'],
    desc: 'Sangre y escama: lo que huele en el fondo atrae a los grandes.' },
  { id: 'cucharilla',  name: 'Cucharilla',       icon: '🥄', cost: 9,  reqRod: 2, biteMul: 0.70, rareMul: 1.8, rigs: ['senuelo'],
    favours: ['melva', 'lampuga', 'aguja', 'sierra', 'pejerrey', 'ballesta', 'palometa', 'anjova', 'espoton'],
    desc: 'Brilla y vibra al moverla. Los cazadores la confunden con presa.' },
  { id: 'vinilo',      name: 'Pez vinilo',       icon: '🪝', cost: 14, reqRod: 3, biteMul: 0.65, rareMul: 2.2, rigs: ['senuelo'],
    favours: ['barracuda', 'serviola', 'bonito', 'atun', 'espoton', 'denton'],
    desc: 'Imita un pez herido. Irresistible para los depredadores.' },
  { id: 'popper',      name: 'Popper',           icon: '🐦', cost: 16, reqRod: 3, biteMul: 0.60, rareMul: 2.4, rigs: ['senuelo'],
    favours: ['pezvuelo', 'pezvela', 'lampuga'],
    desc: 'Golpea la superficie y escupe agua. Solo lo atacan los que cazan arriba.' },
  { id: 'luminoso',    name: 'Señuelo luminoso', icon: '💡', cost: 20, reqRod: 3, biteMul: 0.60, rareMul: 2.6, rigs: ['senuelo', 'fondo'],
    favours: ['calamar', 'emperador', 'rape', 'granadero', 'quimera', 'gatuzo', 'abadejo', 'mero'],
    legend: true,
    desc: 'Brilla en la oscuridad. Abre paso a las especies del fondo… y al Abismo.' },
  { id: 'calamar_lum', name: 'Calamar biolum.',  icon: '🦑', cost: 30, reqRod: 6, reqZone: 'abismo', biteMul: 0.56, rareMul: 2.9, rigs: ['fondo'],
    favours: ['pezdragon', 'pezluna', 'quimera', 'rape', 'mero'],
    desc: 'Pulsa violeta en el fondo negro. Exclusivo de El Abismo.' },
  { id: 'jig_abisal',  name: 'Jig abisal',       icon: '💠', cost: 35, reqRod: 7, reqZone: 'abismo', biteMul: 0.54, rareMul: 3.2, rigs: ['senuelo'],
    favours: ['marlin', 'tiburon', 'sable', 'atun'],
    legend: true,
    desc: 'Acero frío con pulso abisal. Solo los cazadores de la fosa se atreven.' },
];
export const RARITY_BIAS = { comun: 0, poco: 0.5, raro: 1, muyraro: 1.4, legendario: 1.6 };
export const RARITY_ORDER = ['comun', 'poco', 'raro', 'muyraro', 'legendario'];
export const FAVOUR_MULT = 1.8;
export const NEW_SPECIES_BONUS = 3;
export const COLLECTION_PITY = 2.2;

// ---------- La leyenda ----------
export const LEGEND = {
  rod: 4, line: 4, bait: 'luminoso', zone: 'abismo',
  allSpecies: true, stages: 3, stageAt: [0.34, 0.68],
};

// ---------- Lucha ----------
export const FIGHT = {
  startProgress: 0.24,
  startTension: 0.10,
  reelProgress: 0.29,
  reelProgressPull: 0.12,
  tensionRest: 0.18,
  tensionPull: 0.46,
  relax: 0.58,
  drainRest: 0.014,
  drainPull: 0.07,
  pullMin: 1.1, pullMax: 2.0,
  restMin: 1.0, restMax: 1.7,
  baseCapacity: 0.85,
  overloadPenalty: 1.2,
  lineRelaxBonus: 0.22,
  rodReelBonus: 0.08,
  frenoTension: 0.5,
  frenoRelax: 0.4,
  recobradoProgress: 0.5,
  gatePerLevel: 0.15,
  rig: {
    fondo:   { pullMul: 1.5, restMul: 1.2, tensionMul: 1.25, jump: false },
    bolla:   { pullMul: 0.8, restMul: 0.8, tensionMul: 1.0,  jump: false },
    senuelo: { pullMul: 1.15, restMul: 0.9, tensionMul: 1.1, jump: true },
  },
  fondo: { fakeWindow: 0.4, biteWindow: 1.4 },
  legend: {
    strength: 2.85,
    restMul: 0.96, pullMul: 1.12, reelMul: 0.94, drainMul: 0.85,
    surgeTension: 0.14, surgeChance: 0.52,
  },
};

// ---------- Rarezas ----------
export const RARITY = {
  comun:      { label: 'Común',      color: '#9fb6c2' },
  poco:       { label: 'Poco común', color: '#5fd0ff' },
  raro:       { label: 'Raro',       color: '#e05fd0' },
  muyraro:    { label: 'Muy raro',   color: '#ff8a5c' },
  legendario: { label: 'Legendario', color: '#ffd54a' },
};

// ---------- Especies ----------
export const SPECIES = [
  // ===== LA ORILLA (12) =====
  { id: 'anchoa', name: 'Anchoa', rarity: 'comun', window: null, baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x9fc4d8, belly: 0xe8f2f6, fin: 0x6f92a8, len: 0.90, height: 0.30, width: 0.20, minCm: 8, maxCm: 16, value: 6, density: 8, power: 0.45, zones: { orilla: 52 },
    note: 'Plateada y nerviosa. Va en banco y muerde cualquier cosa que caiga al agua.' },
  { id: 'sargo', name: 'Sargo', rarity: 'comun', window: null, baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0xb8c4c8, belly: 0xeef2f2, fin: 0x7a8a90, len: 1.00, height: 0.45, width: 0.26, minCm: 15, maxCm: 32, value: 12, density: 12, power: 0.60, zones: { orilla: 40 },
    note: 'Rasca las piedras con sus dientes planos. Un trozo de pan le puede más que la prudencia.' },
  { id: 'lubina', name: 'Lubina', rarity: 'comun', window: null, baits: ['pan', 'lombriz', 'gamba'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x7a9a6a, belly: 0xd8e4d0, fin: 0x4a6a4a, len: 1.10, height: 0.40, width: 0.28, minCm: 25, maxCm: 55, value: 21, density: 11, power: 0.70, zones: { orilla: 24 },
    note: 'Caza al acecho entre la espuma de la rompiente.' },
  { id: 'caballa', name: 'Caballa', rarity: 'comun', window: 'dia', baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x3a6a9a, belly: 0xc8dce8, fin: 0x2a4a7a, len: 1.15, height: 0.32, width: 0.24, minCm: 20, maxCm: 42, value: 15, density: 10, power: 0.65, zones: { orilla: 28 },
    note: 'Su lomo rayado se confunde con el reflejo del sol. Solo sube con la luz alta.' },
  { id: 'salmonete', name: 'Salmonete', rarity: 'comun', window: 'alba', baits: ['lombriz', 'mejillon'], rig: 'fondo', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0xd98a6a, belly: 0xf6e0d0, fin: 0xb05a3a, len: 0.95, height: 0.34, width: 0.24, minCm: 12, maxCm: 25, value: 11, density: 10, power: 0.50, zones: { orilla: 32 },
    note: 'Hocica la arena al amanecer con sus barbillas. A mediodía ya no está.' },
  { id: 'platija', name: 'Platija', rarity: 'poco', window: null, baits: ['lombriz', 'cangrejo'], rig: 'fondo', reqRod: 1, reqReel: 2, reqLine: 1,
    color: 0x9a8a6a, belly: 0xe0d8c0, fin: 0x6a5a3a, len: 0.85, height: 0.22, width: 0.62, minCm: 25, maxCm: 45, value: 27, density: 14, power: 0.70, zones: { orilla: 24 },
    note: 'Plana como una hoja y del color exacto del fondo. Los dos ojos, del mismo lado.' },
  { id: 'faneca', name: 'Faneca', rarity: 'poco', window: 'tarde', baits: ['lombriz', 'mejillon'], rig: 'fondo', reqRod: 1, reqReel: 1, reqLine: 2,
    color: 0xc0a878, belly: 0xf0e6d0, fin: 0x8a7048, len: 0.90, height: 0.40, width: 0.24, minCm: 15, maxCm: 28, value: 24, density: 12, power: 0.65, zones: { orilla: 26 },
    note: 'Se deja ver cuando el sol se pone naranja. Tres barbillas y una mancha negra.' },
  { id: 'aguja', name: 'Pez Aguja', rarity: 'poco', window: 'tarde', baits: ['cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 1,
    color: 0x6a9ab0, belly: 0xdceaf2, fin: 0x3a6a80, len: 1.90, height: 0.20, width: 0.16, minCm: 40, maxCm: 75, value: 30, density: 6, power: 0.90, zones: { orilla: 20 },
    note: 'Una lanza con aletas. Rompe la superficie al atardecer y vuelve a caer como una flecha.' },
  { id: 'corvina', name: 'Corvina', rarity: 'poco', window: 'noche', baits: ['sardina', 'cangrejo'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x8a90a8, belly: 0xdde2ee, fin: 0x5a6078, len: 1.25, height: 0.42, width: 0.26, minCm: 35, maxCm: 70, value: 39, density: 13, power: 0.95, zones: { orilla: 18 },
    note: 'Tamborilea de noche: el farero dice que se la oye desde el muelle antes de verla.' },
  { id: 'escorpion', name: 'Pez Escorpión', rarity: 'raro', window: 'noche', baits: ['lombriz', 'cangrejo'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0xb04a3a, belly: 0xe8b090, fin: 0x7a2a20, len: 0.80, height: 0.48, width: 0.36, minCm: 15, maxCm: 30, value: 48, density: 16, power: 1.10, zones: { orilla: 14 },
    note: 'Espinas con veneno en el dorsal. Se queda quieto como una piedra.' },
  { id: 'raya', name: 'Raya de Clavos', rarity: 'raro', window: 'alba', baits: ['sardina', 'cangrejo'], rig: 'fondo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x9a8a7a, belly: 0xe6dcc8, fin: 0x6a5a4a, len: 1.10, height: 0.18, width: 0.95, minCm: 45, maxCm: 90, value: 63, density: 17, power: 1.15, zones: { orilla: 11 },
    note: 'Alfombra viva con clavos en el lomo. Pesa el doble de lo que parece.' },
  { id: 'denton', name: 'Dentón', rarity: 'raro', window: 'noche', baits: ['vinilo'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 2,
    color: 0x8a7a9a, belly: 0xdccce0, fin: 0x5a4a6a, len: 1.10, height: 0.50, width: 0.30, minCm: 35, maxCm: 70, value: 66, density: 10, power: 1.10, zones: { orilla: 12 },
    note: 'Pariente del pargo, sale a cazar de noche con la dentellada más dura de la orilla.' },
  // ===== MAR ABIERTO (12) =====
  { id: 'melva', name: 'Melva', rarity: 'comun', window: null, baits: ['cucharilla', 'vinilo'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x5a7a9a, belly: 0xd0dfe8, fin: 0x2a4a6a, len: 1.10, height: 0.36, width: 0.26, minCm: 30, maxCm: 55, value: 24, density: 11, power: 0.75, zones: { medio: 36 },
    note: 'Prima pequeña del bonito. Cruza el canal en grupos apretados.' },
  { id: 'lampuga', name: 'Lampuga', rarity: 'comun', window: null, baits: ['cucharilla', 'popper'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x3ab0a0, belly: 0xd8f0e8, fin: 0xf2c14e, len: 1.20, height: 0.42, width: 0.26, minCm: 50, maxCm: 95, value: 51, density: 12, power: 0.95, zones: { medio: 28 },
    note: 'Verde eléctrico y oro. Al sacarla del agua pierde el color en segundos.' },
  { id: 'jurel', name: 'Jurel', rarity: 'poco', window: 'noche', baits: ['gamba', 'lombriz'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x6a8aa8, belly: 0xd8e4ee, fin: 0x3a5a78, len: 1.05, height: 0.38, width: 0.26, minCm: 25, maxCm: 48, value: 27, density: 11, power: 0.80, zones: { medio: 26 },
    note: 'Escudetes duros como uñas junto a la cola. De noche sube a la luz del farol.' },
  { id: 'pezvuelo', name: 'Pez Volador', rarity: 'poco', window: 'alba', baits: ['popper', 'cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x7ab0d8, belly: 0xe8f4fa, fin: 0x3a7aa0, len: 0.85, height: 0.28, width: 0.44, minCm: 18, maxCm: 32, value: 33, density: 9, power: 0.60, zones: { medio: 24 },
    note: 'Abre las pectorales como alas y planea treinta metros.' },
  { id: 'dorada', name: 'Dorada', rarity: 'poco', window: 'dia', baits: ['gamba'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0xd8b84a, belly: 0xf4e8c0, fin: 0xa8842a, len: 1.00, height: 0.50, width: 0.28, minCm: 30, maxCm: 58, value: 36, density: 13, power: 0.85, zones: { medio: 22 },
    note: 'La banda de oro entre los ojos se le marca con los años.' },
  { id: 'bonito', name: 'Bonito', rarity: 'poco', window: 'alba', baits: ['popper', 'vinilo'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 2,
    color: 0x4a6a8a, belly: 0xd0dce8, fin: 0x2a3a5a, len: 1.15, height: 0.44, width: 0.30, minCm: 45, maxCm: 80, value: 42, density: 13, power: 0.95, zones: { medio: 22 },
    note: 'Torpedo de músculo caliente. Corre más que la barca.' },
  { id: 'congrio', name: 'Congrio', rarity: 'poco', window: 'noche', baits: ['sardina', 'gamba'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 3,
    color: 0x4a5a3a, belly: 0x9aa87a, fin: 0x3a4a2a, len: 1.60, height: 0.26, width: 0.22, minCm: 50, maxCm: 95, value: 45, density: 6, power: 0.95, zones: { medio: 16 },
    note: 'Serpiente con dientes que vive en un agujero.' },
  { id: 'calamar', name: 'Calamar', rarity: 'poco', window: 'noche', baits: ['luminoso', 'sardina'], rig: 'fondo', reqRod: 3, reqReel: 2, reqLine: 3,
    color: 0xd88a9a, belly: 0xf8dce4, fin: 0xa04a6a, len: 1.30, height: 0.30, width: 0.30, minCm: 25, maxCm: 50, value: 45, density: 10, power: 0.80, zones: { medio: 20 },
    note: 'Le atrae el brillo, aunque tampoco perdona la sardina. Cambia de color mientras lo subes.' },
  { id: 'bacalao', name: 'Bacalao', rarity: 'poco', window: 'madrugada', baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x7a8a6a, belly: 0xdde4c8, fin: 0x4a5a3a, len: 1.30, height: 0.40, width: 0.28, minCm: 50, maxCm: 100, value: 72, density: 14, power: 1.00, zones: { medio: 18 },
    note: 'Barba corta y boca enorme. Sube del fondo frío en plena madrugada.' },
  { id: 'barracuda', name: 'Barracuda', rarity: 'raro', window: 'dia', baits: ['vinilo', 'popper'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x6a7a8a, belly: 0xd0d8e0, fin: 0x3a4a5a, len: 1.80, height: 0.24, width: 0.20, minCm: 70, maxCm: 130, value: 78, density: 8, power: 1.20, zones: { medio: 14 },
    note: 'Se queda inmóvil mirándote. Ataca una sola vez, más rápido de lo que puedes soltar.' },
  { id: 'emperador', name: 'Pez Remo', rarity: 'raro', window: 'noche', baits: ['luminoso', 'sardina'], rig: 'fondo', reqRod: 4, reqReel: 3, reqLine: 4,
    color: 0x4a4a6a, belly: 0xc0c0d8, fin: 0xb03a4a, len: 1.85, height: 0.30, width: 0.20, minCm: 120, maxCm: 220, value: 158, density: 10, power: 1.30, zones: { medio: 10 },
    note: 'Cresta roja y cuerpo de cinta plateada.' },
  { id: 'pezvela', name: 'Pez Vela', rarity: 'muyraro', window: 'dia', baits: ['popper', 'luminoso'], rig: 'senuelo', reqRod: 5, reqReel: 5, reqLine: 4,
    color: 0x2a5a9a, belly: 0xc8dce8, fin: 0x3a7ac0, len: 2.00, height: 0.36, width: 0.22, minCm: 140, maxCm: 240, value: 195, density: 12, power: 1.35, zones: { medio: 8 },
    note: 'Levanta una aleta como una vela azul. Salta tres veces seguidas.' },
  // ===== EL ABISMO (11) =====
  { id: 'abadejo', name: 'Abadejo', rarity: 'comun', window: null, baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 6, reqReel: 5, reqLine: 5,
    color: 0x7a8a7a, belly: 0xd8e0d0, fin: 0x4a5a4a, len: 1.20, height: 0.42, width: 0.28, minCm: 50, maxCm: 90, value: 98, density: 12, power: 1.35, zones: { abismo: 30 },
    note: 'El pan del fondo: nunca falta donde no llega la luz.' },
  { id: 'granadero', name: 'Granadero', rarity: 'poco', window: null, baits: ['luminoso'], rig: 'fondo', reqRod: 6, reqReel: 6, reqLine: 5,
    color: 0x6a6a8a, belly: 0xc8c8e0, fin: 0x3a3a5a, len: 1.40, height: 0.34, width: 0.24, minCm: 30, maxCm: 60, value: 117, density: 10, power: 1.40, zones: { abismo: 22 },
    note: 'Cola de rata y ojos enormes para poca luz.' },
  { id: 'atun', name: 'Atún', rarity: 'poco', window: 'dia', baits: ['vinilo', 'luminoso', 'jig_abisal'], rig: 'senuelo', reqRod: 6, reqReel: 6, reqLine: 6,
    color: 0x2a4a7a, belly: 0xc8d4e0, fin: 0xf2c14e, len: 1.30, height: 0.45, width: 0.30, minCm: 80, maxCm: 160, value: 143, density: 14, power: 1.52, zones: { abismo: 26 },
    note: 'Sangre caliente en un pez. No para de nadar ni cuando duerme.' },
  { id: 'mero', name: 'Mero', rarity: 'raro', window: 'noche', baits: ['sardina', 'luminoso', 'calamar_lum'], rig: 'fondo', reqRod: 6, reqReel: 6, reqLine: 6,
    color: 0x6a4a3a, belly: 0xb89a7a, fin: 0x4a3226, len: 1.10, height: 0.55, width: 0.34, minCm: 60, maxCm: 125, value: 158, density: 16, power: 1.58, zones: { abismo: 18 },
    note: 'Dueño de la cueva. Se traga el anzuelo y se mete dentro a la fuerza.' },
  { id: 'rape', name: 'Rape', rarity: 'raro', window: 'noche', baits: ['luminoso', 'calamar_lum'], rig: 'fondo', reqRod: 6, reqReel: 6, reqLine: 6,
    color: 0x5a4a5a, belly: 0xa89a9a, fin: 0x3a2e3a, len: 0.95, height: 0.50, width: 0.40, minCm: 40, maxCm: 85, value: 165, density: 12, power: 1.55, zones: { abismo: 16 },
    note: 'Boca más ancha que el cuerpo, y una caña propia con cebo luminoso.' },
  { id: 'sable', name: 'Pez Sable', rarity: 'raro', window: 'noche', baits: ['luminoso', 'jig_abisal'], rig: 'senuelo', reqRod: 7, reqReel: 6, reqLine: 6,
    color: 0x2a3a5a, belly: 0xb8c8d8, fin: 0x1a2a44, len: 1.75, height: 0.26, width: 0.20, minCm: 90, maxCm: 170, value: 203, density: 9, power: 1.68, zones: { abismo: 16 },
    note: 'Una hoja de acero vertical que sube del negro a media agua.' },
  { id: 'quimera', name: 'Quimera', rarity: 'raro', window: 'madrugada', baits: ['luminoso', 'calamar_lum'], rig: 'fondo', reqRod: 7, reqReel: 6, reqLine: 6,
    color: 0x8a8aa0, belly: 0xd8d8e8, fin: 0x5a5a70, len: 1.30, height: 0.40, width: 0.28, minCm: 60, maxCm: 110, value: 218, density: 11, power: 1.64, zones: { abismo: 12 },
    note: 'Cartílago antiguo, ojos de cristal y una costura cosida en el hocico.' },
  { id: 'pezdragon', name: 'Pez Dragón', rarity: 'muyraro', window: 'noche', baits: ['calamar_lum'], rig: 'fondo', reqRod: 7, reqReel: 7, reqLine: 6,
    color: 0x2a1a3a, belly: 0x8a6a9a, fin: 0xf2c14e, len: 0.90, height: 0.34, width: 0.26, minCm: 20, maxCm: 45, value: 278, density: 12, power: 1.88, zones: { abismo: 8 },
    note: 'Negro absoluto con un farolillo propio. Solo se acerca al calamar bioluminiscente.' },
  { id: 'pezluna', name: 'Pez Luna', rarity: 'muyraro', window: null, baits: ['calamar_lum'], rig: 'fondo', reqRod: 7, reqReel: 7, reqLine: 7,
    color: 0x8aa8b8, belly: 0xd8e8ee, fin: 0x6a8898, len: 0.85, height: 0.80, width: 0.30, minCm: 100, maxCm: 190, value: 315, density: 20, power: 2.05, zones: { abismo: 9 },
    note: 'Un disco sin cola que sube de la fosa a dejarse ver junto a la barca.' },
  { id: 'marlin', name: 'Marlín', rarity: 'muyraro', window: 'dia', baits: ['jig_abisal'], rig: 'senuelo', reqRod: 7, reqReel: 7, reqLine: 7,
    color: 0x2a5a9a, belly: 0xc8dce8, fin: 0x1a3a6a, len: 2.00, height: 0.34, width: 0.24, minCm: 150, maxCm: 280, value: 390, density: 12, power: 2.25, zones: { abismo: 7 },
    note: 'Pica de lanza y dorsal azul. No se lanza a nada menos vivo que un jig abisal.' },
  { id: 'tiburon', name: 'Tiburón Azul', rarity: 'muyraro', window: 'madrugada', baits: ['jig_abisal'], rig: 'senuelo', reqRod: 8, reqReel: 8, reqLine: 8,
    color: 0x4a6a8a, belly: 0xd0dce4, fin: 0x2a4a6a, len: 2.10, height: 0.44, width: 0.32, minCm: 180, maxCm: 320, value: 480, density: 14, power: 2.55, zones: { abismo: 6 },
    note: 'Índigo por arriba, blanco por abajo. La prueba definitiva de la fosa.' },
  // ===== LA CUEVA DEL REY (36/36) =====
  { id: 'rey', name: 'Rey de la Marea', rarity: 'legendario', window: null, baits: null, rig: 'senuelo', reqRod: 8, reqReel: 8, reqLine: 8,
    color: 0xffd54a, belly: 0xfff0c0, fin: 0xff9a3c, len: 2.10, height: 0.68, width: 0.38, minCm: 280, maxCm: 360, value: 1200, density: 18, power: 2.85, zones: {}, legend: true,
    note: 'Cuarenta años bajo el tragaluz dorado de la cueva. Solo acude a un señuelo, y no perdona un descuido.' },
];
export function speciesZone(sp) {
  if ((sp.zones?.orilla ?? 0) > 0) return 'orilla';
  if ((sp.zones?.medio ?? 0) > 0) return 'medio';
  return 'abismo';
}
export function isAvailable(sp) {
  return !sp.legend && !zoneById(speciesZone(sp)).soon;
}
export const SHORE_SPECIES = SPECIES.filter((s) => speciesZone(s) === 'orilla').length;
export const SEA_SPECIES = SPECIES.filter((s) => speciesZone(s) === 'medio').length;
export const ABYSS_SPECIES = SPECIES.filter((s) => speciesZone(s) === 'abismo' && !s.legend).length;
export const AVAILABLE_SPECIES = SPECIES.filter(isAvailable).length;
export const TOTAL_SPECIES = SPECIES.length;
export const CATCHABLE_SPECIES = AVAILABLE_SPECIES;