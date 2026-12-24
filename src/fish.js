import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  SPECIES, BAITS, RARITY_BIAS, FAVOUR_MULT, COLLECTION_PITY, WINDOWS, inWindow,
  speciesZone, isAvailable,
} from './config.js';
import { paint } from './geometry.js';

// ---------- Modelos de pez ----------
const cache = new Map();
const bodyMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 60, specular: 0x556677, side: THREE.DoubleSide,
});
const legendMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 34, specular: 0x665522,
  emissive: 0xffd54a, emissiveIntensity: 0.6, side: THREE.DoubleSide,
});
// Un pez verde no es una planta: que el viento no lo deforme (ver scene/detail.js)
bodyMat.userData.still = true;
legendMat.userData.still = true;

// Aleta plana a partir de su contorno en el plano XY
function flat(points, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return paint(new THREE.ShapeGeometry(shape), color);
}

function buildBody(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const body = new THREE.SphereGeometry(0.5, 24, 16);
  const p = body.attributes.position;
  const cBody = new THREE.Color(sp.color);
  const cBack = cBody.clone().multiplyScalar(0.5);
  const cBelly = new THREE.Color(sp.belly);
  const tmp = new THREE.Color();
  const data = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;          // -1 cola, +1 morro
    const v = p.getY(i) * 2;          // -1 vientre, +1 lomo
    const taper = u < 0 ? 1 + 0.55 * u : 1 - 0.12 * u * u;
    p.setXYZ(i, p.getX(i) * L, p.getY(i) * H * taper, p.getZ(i) * W * taper);
    tmp.copy(cBody)
      .lerp(cBelly, 1 - THREE.MathUtils.smoothstep(v, -0.45, 0.05))
      .lerp(cBack, THREE.MathUtils.smoothstep(v, 0.2, 0.75));
    if (v > 0 && Math.sin(u * 16 + v * 3) > 0.55) tmp.multiplyScalar(0.8);
    data.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(data, 3));
  body.computeVertexNormals();
  return body;
}

function buildSpecies(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const x = -L * 0.45;
  const parts = [
    buildBody(sp),
    // cola ahorquillada
    flat([[x, H * 0.1], [x - 0.3, H * 0.62], [x - 0.17, 0], [x - 0.3, -H * 0.62], [x, -H * 0.1]], sp.fin),
    // aleta dorsal y anal
    flat([[L * 0.15, H * 0.42], [-L * 0.02, H * 0.78], [-L * 0.24, H * 0.3]], sp.fin),
    flat([[-L * 0.08, -H * 0.38], [-L * 0.24, -H * 0.66], [-L * 0.28, -H * 0.22]], sp.fin),
  ];
  for (const side of [-1, 1]) {
    const pec = flat([[0, 0], [-L * 0.2, -H * 0.3], [-L * 0.14, H * 0.02]], sp.fin);
    pec.rotateY(side * 0.45);
    pec.translate(L * 0.14, -H * 0.08, side * W * 0.5);
    parts.push(pec);
    const eyeZ = side * W * 0.38;
    for (const [r, dz, color] of [[0.052, 0, 0xf2f0e0], [0.032, 0.033, 0x101418], [0.01, 0.062, 0xffffff]]) {
      const eye = new THREE.SphereGeometry(r, 8, 6);
      eye.translate(L * 0.32, H * 0.1, eyeZ + side * dz);
      parts.push(paint(eye, color));
    }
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
  // El cebo tiene que poder montarse en el aparejo de esa especie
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