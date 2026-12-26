import * as THREE from 'three';
import { getPBR } from '../materials.js';

// ---------- Terreno: la forma de la isla ----------
// Colores de madera que comparten la choza y el muelle
export const WOOD = 0x8a6a4a, WOOD_D = 0x6a4a30, POST = 0x5f4a34;
export const HUT = { cx: 3.2, cz: 23.0, hx: 3.2, hz: 2.4, floor: 1.2, wallH: 2.7, wallT: 0.15, doorW: 1.5, porch: 1.6 };
export const PIER = { half: 1.3, z0: 4.3, z1: 13.6, deck: 0.61 };
export const CAMPFIRE = { x: -5.2, z: 17.8, r: 0.72 };
export const MIRADOR = { x: -12.2, z: 24.5, yaw: Math.atan2(-12.2 - -24, 24.5 - -30) };

// Sendero principal de la puerta de la choza al muelle: puntos fijos con su altura
const PATH = [
  [3.2, 20.6, 1.14], [2.2, 18.2, 0.98], [0.9, 16.0, 0.80], [0.2, 14.4, 0.66], [0.0, 13.2, 0.60],
];

// Sendero secundario hacia la hoguera de la playa y el mirador oeste
const SIDE_PATH = [
  [1.7, 17.8, 0.94], [-1.2, 17.6, 0.88], [-3.8, 17.8, 0.76], [-5.2, 17.8, 0.74],
  [-8.2, 20.4, 1.32], [-10.4, 22.8, 1.82], [-12.2, 24.5, 2.05],
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// smoothstep que también funciona con los bordes invertidos (a > b)
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, rx, rz = rx) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));

function polyInfo(pts, x, z) {
  let best = Infinity, h = 0.8;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    // t = posición proyectada sobre el tramo (0 = inicio, 1 = final)
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
    if (d < best) { best = d; h = lerp(a[2], b[2], t); }
  }
  return { d: best, h };
}

export function pathInfo(x, z) {
  return polyInfo(PATH, x, z);
}

export function sidePathInfo(x, z) {
  return polyInfo(SIDE_PATH, x, z);
}

// ---------- Función de altura (la verdad del mundo) ----------
export function heightAt(x, z) {
  const nx = x / 31, nz = (z - 36) / 26;
  const ang = Math.atan2(nz, nx);
  const wob = 1
    + 0.08 * Math.sin(ang * 2 + 0.7)
    + 0.055 * Math.sin(ang * 3 - 0.6)
    + 0.04 * Math.sin(ang * 5 + 2.1);
  const r = Math.hypot(nx, nz) * wob;
  const land = ss(1.03, 0.68, r);
  let h = -1.25 + land * 2.55;

  // cala arenosa suave abrazando el muelle (deja calado sobrado al amarre y al canal)
  h -= 0.56 * gauss(x, z, 0.8, 10.2, 6.2, 3.8);

  // relieves de la isla: pico NO, loma este, espolón oeste, saliente SE y morro SO
  h += land * (
    3.6 * gauss(x, z, -14.5, 48.5, 9.5, 8.5)
    + 2.25 * gauss(x, z, 16.0, 44.5, 8.5, 7.5)
    + 1.85 * gauss(x, z, -18.0, 29.0, 7.5, 8.5)
    + 1.10 * gauss(x, z, 19.5, 25.0, 7.0, 6.5)
    + 0.72 * gauss(x, z, -13.5, 19.0, 4.8, 4.2)
    + 0.11 * Math.sin(x * 0.24 + 0.4) * Math.cos(z * 0.21 - 0.3)
  );

  // terraza del mirador oeste mirando hacia el faro (-24, -30)
  h = lerp(h, 2.05, ss(3.8, 1.8, Math.hypot(x - MIRADOR.x, z - MIRADOR.z)));
  // rincón llano de la hoguera en la playa oeste
  h = lerp(h, 0.74, ss(4.2, 1.9, Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z)));
  // explanada de la choza y zona de secado de redes
  h = lerp(h, HUT.floor - 0.06, ss(8.4, 4.9, Math.hypot(x - HUT.cx, z - HUT.cz)));
  h = lerp(h, HUT.floor - 0.08, ss(3.6, 1.6, Math.hypot(x + 2.4, z - 22.0)));

  // sendero secundario suavemente marcado
  const sp = sidePathInfo(x, z);
  h = lerp(h, sp.h, ss(1.3, 0.4, sp.d) * 0.42);
  // sendero principal de la puerta al muelle
  const p = pathInfo(x, z);
  h = lerp(h, p.h, ss(1.85, 0.55, p.d));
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
  if (sidePathInfo(x, z).d < 0.65 && heightAt(x, z) > 0.62) return 'dirt';
  return heightAt(x, z) < 0.62 ? 'sand' : 'grass';
}

// Ruido continuo determinista para transiciones suaves en el color del terreno
function hash2(ix, iz) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}
function fbm(x, z) {
  return valueNoise(x * 0.22, z * 0.22) * 0.65 + valueNoise(x * 0.65 + 11.3, z * 0.65 - 7.1) * 0.35;
}

export function createTerrain(scene) {
  // ---------- Terreno ----------
  // SIZE=84 y CZ=32 coinciden exactamente con el horneado del agua (water.js)
  const SIZE = 84, SEG = 120, CZ = 32;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBedDeep = new THREE.Color(0x465b57), cBedShallow = new THREE.Color(0x948763);
  const cWet = new THREE.Color(0x9c865b), cSand = new THREE.Color(0xe0ca92), cSandHi = new THREE.Color(0xe7d6a4);
  const cDune = new THREE.Color(0x7a9656), cGrass = new THREE.Color(0x5b944f), cGrassD = new THREE.Color(0x44773e);
  const cRidge = new THREE.Color(0x6b7d49), cDirt = new THREE.Color(0xab9062), cDirtEdge = new THREE.Color(0x886f49);
  const cRock = new THREE.Color(0x6e6862), cRockBand = new THREE.Color(0x94836f), cRockDark = new THREE.Color(0x4e4e52);
  const tmp = new THREE.Color();
  const rockTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) + CZ;
    const h = heightAt(x, z);
    pos.setY(i, h);
    pos.setZ(i, z);

    const n = fbm(x, z);
    const fine = valueNoise(x * 1.4, z * 1.4);

    if (h < 0) {
      tmp.copy(cBedDeep).lerp(cBedShallow, ss(-1.25, -0.05, h));
    } else if (h < 0.26) {
      tmp.copy(cWet).lerp(cSand, ss(0.0, 0.26, h));
    } else if (h < 0.68) {
      tmp.copy(cSand).lerp(cSandHi, n * 0.55).lerp(cDune, ss(0.42, 0.68, h) * 0.52);
    } else if (h < 1.9) {
      tmp.copy(cGrass).lerp(cGrassD, n * 0.72);
      // toque cálido de duna junto al borde inferior del césped
      tmp.lerp(cDune, ss(1.05, 0.68, h) * 0.35);
    } else {
      tmp.copy(cGrassD).lerp(cRidge, ss(1.85, 3.8, h) * 0.65 + (n - 0.5) * 0.3);
    }

    // sendero principal: centro desgastado y borde más oscuro
    const p = pathInfo(x, z);
    if (h > 0.18) {
      const edge = ss(1.38, 0.78, p.d);
      const core = ss(0.75, 0.32, p.d);
      tmp.lerp(cDirtEdge, edge * 0.78).lerp(cDirt, core * 0.85);
    }

    // sendero secundario más discreto hacia la hoguera y el mirador
    const sp = sidePathInfo(x, z);
    if (h > 0.55 && p.d > 0.7) {
      tmp.lerp(cDirtEdge, ss(0.95, 0.32, sp.d) * 0.55);
    }

    // círculo de arena pisada bajo la hoguera
    const fireD = Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z);
    if (fireD < 2.9) {
      tmp.lerp(cSand, ss(2.9, 1.35, fireD) * 0.68);
      if (fireD < 1.15) tmp.lerp(cRockDark, ss(1.15, 0.35, fireD) * 0.5);
    }

    tmp.multiplyScalar(0.91 + fine * 0.14);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  // roca estratificada donde la pendiente es pronunciada
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const ny = nrm.getY(i);
    const y = pos.getY(i);
    if (ny < 0.80 && y > 0.24) {
      const x = pos.getX(i), z = pos.getZ(i);
      const band = 0.5 + 0.5 * Math.sin(y * 3.4 + x * 0.24 + z * 0.18);
      rockTmp.copy(cRock).lerp(cRockBand, band * 0.65);
      if (ny < 0.60) rockTmp.lerp(cRockDark, ss(0.60, 0.42, ny) * 0.45);
      tmp.fromArray(colors, i * 3).lerp(rockTmp, ss(0.80, 0.56, ny));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
  }
  geo.attributes.color.needsUpdate = true;

  // Material PBR compartido: conserva los colores de vértice y añade relieve/rugosidad de grano fino
  const terrain = new THREE.Mesh(geo, getPBR().materials.ground);
  terrain.receiveShadow = true;
  scene.add(terrain);
}