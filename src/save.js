import {
  SPECIES, BAITS, TIME, QUALITY, DEFAULT_QUALITY, TOTAL_SPECIES, WORLD, SAIL, isAvailable,
} from './config.js';

// ---------- Guardado ----------
const KEY = 'marea-save-v1';
const BACKUP_KEY = 'marea-save-v1-danada';
export const SAVE_EVERY = 5;
const MAX_FILE = 256 * 1024;
const MAX_ENTRIES = TOTAL_SPECIES;
const MAX_GEAR = 8;
const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
const BAIT_IDS = new Set(BAITS.map((b) => b.id));
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const r3 = (v) => Math.round(v * 1000) / 1000;

// null: todo bien · 'apartada': hay copia · 'intacta': no se pudo copiar y no se pisa
let damaged = null;
export const damagedSave = () => damaged;

export function serialize(game, { hour, speed, quality, seated, spot, sailing, boat, player }) {
  const safeSpot = spot === 'cave' ? 'cave' : spot === 'abyss' ? 'abyss' : spot === 'boat' ? 'boat' : 'chair';
  return {
    app: 'marea',
    v: 1,
    savedAt: Date.now(),
    coins: Math.round(game.coins),
    catches: game.catches,
    rod: game.rod,
    reel: game.reel,
    line: game.line,
    bait: game.bait,
    day: game.day,
    hour: r3(hour),
    speed,
    quality,
    playtime: Math.round(game.playtime),
    earned: Math.round(game.earned),
    completed: !!game.completed,
    best: game.best ? { id: game.best.id, cm: game.best.cm } : null,
    rey: game.rey ? { cm: game.rey.cm, kg: r3(game.rey.kg) } : null,
    collection: [...game.collection].map(([id, e]) => [id, e.count, e.bestCm]),
    seated: !!seated,
    spot: safeSpot,
    sailing: !!sailing,
    boatUnlocked: !!game.boatUnlocked,
    boatQuest: game.boatQuest || 'none',
    treesChopped: clamp(Math.round(game.treesChopped || 0), 0, 5),
    rocksMined: clamp(Math.round(game.rocksMined || 0), 0, 4),
    choppedIdx: Array.isArray(game.choppedIdx) ? game.choppedIdx.filter((i) => Number.isInteger(i) && i >= 0 && i < 5) : [],
    minedIdx: Array.isArray(game.minedIdx) ? game.minedIdx.filter((i) => Number.isInteger(i) && i >= 0 && i < 4) : [],
    shoreDone: !!game.shoreDone,
    seaDone: !!game.seaDone,
    abyssUnlocked: !!game.abyssUnlocked,
    motorUnlocked: !!game.motorUnlocked,
    abyssDone: !!game.abyssDone,
    allDone: !!game.allDone,
    totemReceived: !!game.totemReceived,
    caveOpened: !!game.caveOpened,
    readyForOutro: !!game.readyForOutro,
    boat: { x: r3(boat.x), z: r3(boat.z), heading: r3(boat.heading) },
    player: {
      x: r3(player.x), y: r3(player.y), z: r3(player.z),
      yaw: r3(player.yaw), pitch: r3(player.pitch),
    },
  };
}

export function validate(raw) {
  if (!raw || typeof raw !== 'object' || raw.app !== 'marea' || raw.v !== 1) {
    throw new Error('No es una partida de Marea');
  }
  const num = (x, lo, hi, name) => {
    if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`Dato no válido: ${name}`);
    return clamp(x, lo, hi);
  };
  const int = (x, lo, hi, name) => Math.round(num(x, lo, hi, name));

  const rod = int(raw.rod, 1, MAX_GEAR, 'caña');
  const reel = int(raw.reel ?? 1, 1, MAX_GEAR, 'carrete');
  const line = int(raw.line, 1, MAX_GEAR, 'sedal');

  if (!Array.isArray(raw.collection)) throw new Error('Cuaderno no válido');
  const collection = [];
  const seen = new Set();
  for (const entry of raw.collection.slice(0, MAX_ENTRIES * 2)) {
    if (!Array.isArray(entry) || entry.length !== 3) continue;
    const [id, count, bestCm] = entry;
    const sp = BY_ID.get(id);
    if (!sp || seen.has(id)) continue;
    seen.add(id);
    collection.push([id, int(count, 1, 1e6, 'capturas'), int(bestCm, sp.minCm, sp.maxCm, 'tamaño')]);
    if (collection.length >= MAX_ENTRIES) break;
  }

  let best = null;
  if (raw.best && typeof raw.best === 'object') {
    const sp = BY_ID.get(raw.best.id);
    if (sp) best = { id: sp.id, name: sp.name, cm: int(raw.best.cm, sp.minCm, sp.maxCm, 'mejor pieza') };
  }
  const reySp = SPECIES.find((s) => s.legend);
  let rey = null;
  if (raw.rey && typeof raw.rey === 'object') {
    rey = { cm: int(raw.rey.cm, reySp.minCm, reySp.maxCm, 'tamaño del Rey'), kg: num(raw.rey.kg, 0, 500, 'peso del Rey') };
  }

  const completed = !!raw.completed;
  let boatUnlocked = !!raw.boatUnlocked;
  let shoreDone = !!raw.shoreDone;
  let seaDone = !!raw.seaDone;
  let abyssUnlocked = !!raw.abyssUnlocked;
  let motorUnlocked = raw.motorUnlocked !== undefined ? !!raw.motorUnlocked : abyssUnlocked;
  let abyssDone = !!raw.abyssDone;
  let allDone = !!raw.allDone;
  let totemReceived = raw.totemReceived !== undefined ? !!raw.totemReceived : allDone;
  let caveOpened = raw.caveOpened !== undefined ? !!raw.caveOpened : allDone;
  let readyForOutro = !!raw.readyForOutro;
  const validQuests = new Set(['none', 'pending_rest_or_mirador', 'talk', 'gather', 'build', 'done']);
  let boatQuest = validQuests.has(raw.boatQuest) ? raw.boatQuest : (boatUnlocked ? 'done' : shoreDone ? 'talk' : 'none');
  const cleanIdx = (arr, max) => [...new Set(
    (Array.isArray(arr) ? arr : []).filter((v) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < max)
  )];
  const rawTrees = clamp(Math.round(Number(raw.treesChopped) || 0), 0, 5);
  const rawRocks = clamp(Math.round(Number(raw.rocksMined) || 0), 0, 4);
  const choppedIdx = Array.isArray(raw.choppedIdx)
    ? cleanIdx(raw.choppedIdx, 5)
    : Array.from({ length: rawTrees }, (_, i) => i);
  const minedIdx = Array.isArray(raw.minedIdx)
    ? cleanIdx(raw.minedIdx, 4)
    : Array.from({ length: rawRocks }, (_, i) => i);
  const treesChopped = choppedIdx.length;
  const rocksMined = minedIdx.length;

  // Compatibilidad con partidas anteriores a El Abismo:
  // reevalúa allDone hasta completarlo (seaDone sigue siendo true).
  if (!completed && !abyssDone && !abyssUnlocked) allDone = false;

  if (completed) {
    for (const sp of SPECIES) {
      if (!isAvailable(sp) && !sp.legend) continue;
      if (!seen.has(sp.id)) { seen.add(sp.id); collection.push([sp.id, 1, sp.minCm]); }
    }
    if (!rey) rey = { cm: reySp.minCm, kg: 30 };
    if (!best || best.cm < rey.cm) best = { id: reySp.id, name: reySp.name, cm: rey.cm };
    boatUnlocked = true; boatQuest = 'done'; shoreDone = true; seaDone = true;
    abyssUnlocked = true; motorUnlocked = true; abyssDone = true; allDone = true;
    totemReceived = true; caveOpened = true;
  }

  let bait = BAIT_IDS.has(raw.bait) ? raw.bait : 'pan';
  const baitDef = BAITS.find((b) => b.id === bait);
  if (baitDef && (baitDef.reqRod > rod || (baitDef.reqZone === 'abismo' && !abyssUnlocked))) {
    bait = 'pan';
  }

  let player = { ...WORLD.spawn };
  if (raw.player && typeof raw.player === 'object') {
    try {
      player = {
        x: num(raw.player.x, -42, 42, 'posición X'),
        y: num(raw.player.y, 0, 12, 'posición Y'),
        z: num(raw.player.z, -8, 74, 'posición Z'),
        yaw: num(raw.player.yaw, -1e4, 1e4, 'giro'),
        pitch: num(raw.player.pitch, -1.45, 1.45, 'inclinación'),
      };
    } catch { player = { ...WORLD.spawn }; }
  }

  let boat = { x: WORLD.mooring.x, z: WORLD.mooring.z, heading: WORLD.mooring.heading };
  if (raw.boat && typeof raw.boat === 'object') {
    try {
      boat = {
        x: num(raw.boat.x, -SAIL.bounds, SAIL.bounds, 'barca X'),
        z: num(raw.boat.z, -285, 40, 'barca Z'),
        heading: num(raw.boat.heading, -1e4, 1e4, 'rumbo'),
      };
    } catch { /* amarre por defecto */ }
  }
  // Si ya se completó el Post-Game, nunca dejamos la barca atrapada dentro de la cueva sellada
  if (completed && boat.z < WORLD.abyssSpot.z - 22) {
    boat = { x: WORLD.abyssSpot.x, z: WORLD.abyssSpot.z, heading: 0 };
  }

  const caveOpen = caveOpened && !completed;
  let spot = raw.spot === 'cave' ? 'cave' : raw.spot === 'abyss' ? 'abyss' : raw.spot === 'boat' ? 'boat' : 'chair';
  let sailing = !!raw.sailing;
  let seated = !!raw.seated;
  if (!boatUnlocked) { sailing = false; if (spot !== 'chair') { spot = 'chair'; seated = false; } }
  if (!abyssUnlocked && (spot === 'abyss' || spot === 'cave')) { spot = 'boat'; seated = false; }
  if (!caveOpen && spot === 'cave') { spot = 'abyss'; seated = false; }
  if (sailing && seated) sailing = false;

  return {
    savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
    coins: int(raw.coins, 0, 1e12, 'monedas'),
    catches: int(raw.catches, 0, 1e6, 'capturas'),
    rod, reel, line, bait,
    day: int(raw.day, 1, 1e6, 'día'),
    hour: num(raw.hour, 0, 24, 'hora') % 24,
    speed: TIME.defaultSpeed,
    quality: Object.prototype.hasOwnProperty.call(QUALITY, raw.quality) ? raw.quality : DEFAULT_QUALITY,
    playtime: num(raw.playtime, 0, 1e7, 'tiempo jugado'),
    earned: int(raw.earned, 0, 1e12, 'monedas ganadas'),
    completed, best, rey, collection,
    seated, spot, sailing, boat,
    boatUnlocked, boatQuest, treesChopped, rocksMined, choppedIdx, minedIdx,
    shoreDone, seaDone, abyssUnlocked, motorUnlocked,
    abyssDone, allDone, totemReceived, caveOpened, readyForOutro,
    player,
  };
}

export function readLocal() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { return null; }
  if (!text) return null;
  try {
    return validate(JSON.parse(text));
  } catch {
    // La partida existe pero no se entiende: se aparta antes de que nada la pise
    try {
      localStorage.setItem(BACKUP_KEY, text);
      damaged = 'apartada';
    } catch {
      damaged = 'intacta';
    }
    return null;
  }
}

export function writeLocal(data) {
  if (damaged === 'intacta') return false;
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch { return false; }
}

export function downloadJson(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marea-dia-${data.day}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function pickFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.appendChild(input);
    const done = (value) => { input.remove(); resolve(value); };
    input.addEventListener('cancel', () => done(null), { once: true });
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return done(null);
      if (file.size > MAX_FILE) { input.remove(); return reject(new Error('El archivo es demasiado grande')); }
      try {
        const text = await file.text();
        const data = validate(JSON.parse(text));
        input.remove();
        resolve(data);
      } catch (e) {
        input.remove();
        reject(e instanceof SyntaxError ? new Error('El archivo no es un JSON válido') : e);
      }
    }, { once: true });
    input.click();
  });
}