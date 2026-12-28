import * as THREE from 'three';
import {
  SPECIES, BAITS, RARITY_BIAS, FAVOUR_MULT, COLLECTION_PITY, WINDOWS, inWindow,
  speciesZone, isAvailable,
} from './config.js';
import {
  PROFILE, analFin, bodyGeometry, eyes, finalize, pectorals, pelvicFins,
} from './fish/anatomy.js';
import { dorsalFins, extras, tailFin } from './fish/standard.js';
import {
  buildChimera, buildEel, buildFlatfish, buildMola, buildShark, buildSquid,
} from './fish/specialists.js';

// ---------- Modelos de pez y lógica de picada ----------
// Orientación fija para catch.js y wildlife.js: morro +X, cola -X, lomo +Y, vientre -Y, ancho ±Z.
const cache = new Map();

function buildSpecies(sp) {
  const o = PROFILE[sp.id] ?? {};
  if (o.flatfish || o.ray) return buildFlatfish(sp, o);
  if (o.squid) return buildSquid(sp);
  if (o.mola) return buildMola(sp);
  if (o.eel) return buildEel(sp, o);
  if (o.shark) return buildShark(sp, o);
  if (o.chimera) return buildChimera(sp);

  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, o)];
  if (!o.noTail) parts.push(tailFin(o, sp, L, H));
  parts.push(...dorsalFins(o, sp, L, H));
  parts.push(analFin(o, sp, L, H));
  parts.push(...pelvicFins(o, sp, L, H, W));
  if (!o.noPecs) parts.push(...pectorals(o, sp, L, H, W));
  parts.push(...eyes(o, L, H, W));
  parts.push(...extras(o, sp, L, H, W));
  return finalize(sp, parts);
}

export function makeFishMesh(id) {
  if (!cache.has(id)) {
    const sp = SPECIES.find((s) => s.id === id);
    cache.set(id, buildSpecies(sp));
  }
  const { geometry, material } = cache.get(id);
  return new THREE.Mesh(geometry, material);
}

function rollSize(sp, roll) {
  const cm = Math.round(sp.minCm + (sp.maxCm - sp.minCm) * roll);
  const kg = Math.round(((cm / 100) ** 3) * sp.density * (0.85 + Math.random() * 0.3) * 100) / 100;
  return { cm, kg };
}

// ---------- ¿Puede picar esta especie ahora mismo? ----------
export function canBite(sp, zoneId, baitId, hour, rigId = null) {
  if (!isAvailable(sp)) return false;
  if (speciesZone(sp) !== zoneId) return false;
  if (rigId && sp.rig && sp.rig !== rigId) return false;
  if (sp.window && !inWindow(hour, WINDOWS[sp.window])) return false;
  if (sp.baits && !sp.baits.includes(baitId)) return false;
  if (sp.rig && !BAITS.find((b) => b.id === baitId)?.rigs.includes(sp.rig)) return false;
  return true;
}

export function anyCatchable(zoneId, baitId, hour, rigId) {
  return SPECIES.some((s) => canBite(s, zoneId, baitId, hour, rigId));
}

// ---------- Tirada normal ----------
export function rollCatch(zoneId, bait, hour, caught, sizeBoost = 0, rigId = null) {
  const b = bait ?? { id: 'pan', rareMul: 1, favours: [] };
  const pool = SPECIES.filter((s) => canBite(s, zoneId, b.id, hour, rigId));
  if (!pool.length) return null;
  const weights = pool.map((s) => {
    let w = s.zones[zoneId] ?? 1;
    w *= Math.pow(b.rareMul ?? 1, RARITY_BIAS[s.rarity] ?? 0);
    if (b.favours?.includes(s.id)) w *= FAVOUR_MULT;
    if (caught && !caught.has(s.id)) w *= COLLECTION_PITY;
    return w;
  });
  const total = weights.reduce((acc, x) => acc + x, 0);
  let r = Math.random() * total;
  let sp = pool[0];
  for (let i = 0; i < pool.length; i++) {
    if ((r -= weights[i]) <= 0) { sp = pool[i]; break; }
  }
  const exp = 1.35 - 0.55 * Math.min(1, Math.max(0, sizeBoost));
  const roll = Math.random() ** exp;
  const { cm, kg } = rollSize(sp, roll);
  const value = Math.round(sp.value * (0.7 + 0.8 * roll));
  return { sp, cm, kg, value, sizeRoll: roll };
}

// ---------- Tirada de la leyenda (vuelve con el Abismo) ----------
export function rollLegend() {
  const sp = SPECIES.find((s) => s.legend);
  const roll = 0.45 + Math.random() * 0.55;
  const { cm, kg } = rollSize(sp, roll);
  const value = Math.round(sp.value * (0.9 + 0.6 * roll));
  return { sp, cm, kg, value, sizeRoll: roll, legend: true };
}