import * as THREE from 'three';

// ---------- Terreno: la forma de la isla ----------
// Colores de madera que comparten la choza y el muelle
export const WOOD = 0x8a6a4a, WOOD_D = 0x6a4a30, POST = 0x5f4a34;
export const HUT = { cx: 3.2, cz: 23.0, hx: 3.2, hz: 2.4, floor: 1.2, wallH: 2.7, wallT: 0.15, doorW: 1.5, porch: 1.6 };
export const PIER = { half: 1.3, z0: 4.3, z1: 13.6, deck: 0.61 };

// Sendero de la puerta de la choza al muelle: puntos fijos con su altura
const PATH = [
  [3.2, 20.6, 1.14], [2.2, 18.2, 0.98], [0.9, 16.0, 0.80], [0.2, 14.4, 0.66], [0.0, 13.2, 0.60],
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// smoothstep que también funciona con los bordes invertidos (a > b)
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

export function pathInfo(x, z) {
  let best = Infinity, h = 0.8;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    // t = posición del punto proyectado sobre el tramo (0 = inicio, 1 = final).
    // La altura se interpola con esa t: el sendero es continuo, sin escalones.
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
    if (d < best) { best = d; h = lerp(a[2], b[2], t); }
  }
  return { d: best, h };
}

// ---------- Función de altura (la verdad del mundo) ----------
export function heightAt(x, z) {
  const nx = x / 30, nz = (z - 36) / 26;
  const ang = Math.atan2(nz, nx);
  const wob = 1 + 0.09 * Math.sin(ang * 2 + 0.8) + 0.05 * Math.sin(ang * 5 + 2.1);
  const r = Math.hypot(nx, nz) * wob;
  const land = ss(1.02, 0.70, r);
  let h = -1.15 + land * 2.45;
  // dos lomas fijas al norte: la isla no es un plato
  h += land * (2.1 * gauss(x, z, -13, 47, 8.5) + 1.5 * gauss(x, z, 15, 44, 7));
  // explanada de la choza
  h = lerp(h, HUT.floor - 0.06, ss(7.8, 4.8, Math.hypot(x - HUT.cx, z - HUT.cz)));
  // el sendero rebaja y alisa el camino al muelle
  const p = pathInfo(x, z);
  h = lerp(h, p.h, ss(1.7, 0.55, p.d));
  return h;
}

function onPier(x, z) {
  return Math.abs(x) <= PIER.half && z >= PIER.z0 && z <= PIER.z1;
}
function inHut(x, z) {
  return Math.abs(x - HUT.cx) < HUT.hx - HUT.wallT && Math.abs(z - HUT.cz) < HUT.hz - HUT.wallT - 0.02;
}
function onPorch(x, z) {
  const front = HUT.cz - HUT.hz;
  return Math.abs(x - HUT.cx) <= HUT.hx && z >= front - HUT.porch && z <= front + 0.2;
}

// Suelo que pisa el jugador: terreno + plataformas (muelle, porche y choza)
export function groundAt(x, z) {
  let g = heightAt(x, z);
  if (onPier(x, z)) g = Math.max(g, PIER.deck);
  if (inHut(x, z) || onPorch(x, z)) g = Math.max(g, HUT.floor);
  return g;
}

export function surfaceAt(x, z) {
  if (onPier(x, z) || inHut(x, z) || onPorch(x, z)) return 'wood';
  if (pathInfo(x, z).d < 0.9) return 'dirt';
  return heightAt(x, z) < 0.55 ? 'sand' : 'grass';
}

export function createTerrain(scene) {
  // ---------- Terreno ----------
  const SIZE = 84, SEG = 110, CZ = 32;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xd9c48a), cWet = new THREE.Color(0xb0986a);
  const cGrass = new THREE.Color(0x5f9a52), cGrass2 = new THREE.Color(0x4d8544);
  const cRock = new THREE.Color(0x8a8f96), cDirt = new THREE.Color(0xb09a6a);
  const cBed = new THREE.Color(0x8a7a5a);
  const tmp = new THREE.Color();
  const hash2 = (x, z) => {
    let h = Math.imul(Math.floor(x * 4), 374761393) ^ Math.imul(Math.floor(z * 4), 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) + CZ;
    const h = heightAt(x, z);
    pos.setY(i, h);
    pos.setZ(i, z);
    const v = hash2(x, z);
    if (h < 0) tmp.copy(cBed);
    else if (h < 0.28) tmp.copy(cWet).lerp(cSand, h / 0.28);
    else if (h < 0.6) tmp.copy(cSand).lerp(cGrass, ss(0.35, 0.6, h) * 0.5);
    else tmp.copy(cGrass).lerp(cGrass2, v);
    const p = pathInfo(x, z);
    if (h > 0.2) tmp.lerp(cDirt, ss(1.3, 0.5, p.d) * 0.85);
    tmp.multiplyScalar(0.92 + v * 0.12);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // roca donde la pendiente es fuerte (se lee la normal ya calculada)
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    if (nrm.getY(i) < 0.74 && pos.getY(i) > 0.3) {
      tmp.fromArray(colors, i * 3).lerp(cRock, ss(0.74, 0.55, nrm.getY(i)));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
  }
  geo.attributes.color.needsUpdate = true;
  // OPTIMIZACIÓN: Lambert en vez de Standard. El terreno es mate y sin texturas:
  // mismo aspecto, una fracción del coste por píxel. Es la superficie más grande
  // de la pantalla, así que aquí es donde más se nota.
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(terrain);
}