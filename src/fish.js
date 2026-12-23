import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  SPECIES, RARITY_BIAS, FAVOUR_MULT, COLLECTION_PITY, WINDOWS, inWindow,
  speciesZone, isAvailable,
} from './config.js';
import { paint } from './geometry.js';

// ---------- Modelos de pez ----------
const cache = new Map();
const bodyMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 22, specular: 0x334455 });
const legendMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 34, specular: 0x665522,
  emissive: 0xffd54a, emissiveIntensity: 0.6,
});

function buildSpecies(sp) {
  const parts = [];
  const L = sp.len, H = sp.height, W = sp.width;
  const body = new THREE.SphereGeometry(0.5, 12, 9);
  body.scale(L, H, W);
  const cBody = new THREE.Color(sp.color);
  const cBelly = new THREE.Color(sp.belly);
  const count = body.attributes.position.count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const col = body.attributes.position.getY(i) < -H * 0.08 ? cBelly : cBody;
    data[i * 3] = col.r; data[i * 3 + 1] = col.g; data[i * 3 + 2] = col.b;
  }
  body.setAttribute('color', new THREE.BufferAttribute(data, 3));
  parts.push(body);
  const tail = new THREE.ConeGeometry(H * 0.55, 0.34, 4);
  tail.rotateZ(Math.PI / 2);
  tail.translate(-L * 0.5 - 0.14, 0, 0);
  parts.push(paint(tail, sp.fin));
  const fin = new THREE.ConeGeometry(0.12, 0.22, 4);
  fin.translate(0, H * 0.55, 0);
  parts.push(paint(fin, sp.fin));
  for (const side of [-1, 1]) {
    const eye = new THREE.SphereGeometry(0.045, 6, 5);
    eye.translate(L * 0.32, H * 0.12, side * W * 0.46);
    parts.push(paint(eye, 0x101418));
  }
  return { geometry: mergeGeometries(parts, false), material: sp.legend ? legendMat : bodyMat };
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
  return true;
}

export function anyCatchable(zoneId, baitId, hour, rigId) {
  return SPECIES.some((s) => canBite(s, zoneId, baitId, hour, rigId));
}

// ---------- Tirada normal ----------
// CORRECCIÓN: si ningún pez cumple TODOS los filtros (zona + cebo + hora + aparejo),
// se devuelve null en lugar de relajar filtros silenciosamente. Esto obliga al
// jugador a elegir cebo y aparejo correctamente según la guía/cuaderno.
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