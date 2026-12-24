import * as THREE from 'three';
import { paint, cyl, cone } from '../geometry.js';
import { HUT, CAMPFIRE, MIRADOR, heightAt, pathInfo, sidePathInfo } from './terrain.js';

// Generador con semilla FIJA: el bosque es "aleatorio" pero siempre el mismo
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Garantiza mismos atributos e indexado que paint() para mergeGeometries
function finalizeGeo(g) {
  const count = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  if (!g.index) {
    const idx = [];
    for (let i = 0; i < count; i++) idx.push(i);
    g.setIndex(idx);
  }
  return g;
}

// Colores de roca idénticos a la cala (route.js); liquen elegido para NO oscilar con el viento
const C_WET = new THREE.Color(0x2b3036);
const C_STONE = new THREE.Color(0x6e6862);
const C_BAND = new THREE.Color(0x94836f);
const C_DARK = new THREE.Color(0x525052);
const C_LICHEN = new THREE.Color(0x696e52);

function sculptedRock(parts, x, y, z, sx, sy, sz, seed, detail = 1, mossOnTop = true) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1
      + 0.25 * Math.sin(v.x * 2.6 + seed) * Math.sin(v.y * 3.7 + seed * 1.7) * Math.sin(v.z * 2.9 + seed)
      + 0.11 * Math.sin(v.x * 6.3 + v.z * 4.8 + seed) * Math.sin(v.y * 7.5);
    let vy = v.y * sy * k;
    // base ligeramente achatada para que asiente firme en la arena o ladera
    if (vy < -sy * 0.45) vy = -sy * 0.45 + (vy + sy * 0.45) * 0.35;
    p.setXYZ(i, v.x * sx * k + x, vy + y, v.z * sz * k + z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const data = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const py = p.getY(i);
    c.copy(C_STONE).lerp(C_BAND, Math.max(0, Math.sin(py * 2.5 + seed)) * 0.72);
    if (n.getY(i) < -0.1) c.lerp(C_DARK, 0.35);
    if (mossOnTop && n.getY(i) > 0.66 && py > y + sy * 0.15) c.lerp(C_LICHEN, 0.68);
    if (py < 0.38) c.lerp(C_WET, Math.min(1, (0.38 - py) * 1.8));
    data.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  parts.push(finalizeGeo(g));
}

// Pino costero con tronco curvado y 4 copas asimétricas
function coastalPine(parts, x, y, z, s, lean, yaw, tone) {
  const greens = [
    [0x254f2d, 0x2b5d34, 0x35703e, 0x428149],
    [0x2b5d34, 0x35703e, 0x428149, 0x4e8e50],
  ][tone % 2];
  const lx = Math.cos(yaw), lz = Math.sin(yaw);

  // raíz enterrada bajo el terreno para que nunca flote en pendientes
  const t1 = new THREE.CylinderGeometry(0.11 * s, 0.19 * s, 0.95 * s, 7);
  t1.rotateZ(lean * 0.6);
  t1.rotateY(yaw);
  t1.translate(x, y + 0.32 * s, z);
  parts.push(paint(t1, 0x6a4a30));

  const tx1 = x + lx * Math.sin(lean * 0.6) * 0.45 * s;
  const tz1 = z + lz * Math.sin(lean * 0.6) * 0.45 * s;
  const t2 = new THREE.CylinderGeometry(0.065 * s, 0.11 * s, 1.3 * s, 7);
  t2.rotateZ(lean);
  t2.rotateY(yaw);
  t2.translate(tx1 + lx * 0.08 * s, y + 1.25 * s, tz1 + lz * 0.08 * s);
  parts.push(paint(t2, 0x5f4a34));

  const tiers = [
    [1.22, 1.35, 1.55, 0.0],
    [0.98, 1.22, 2.28, 0.08],
    [0.72, 1.10, 2.96, 0.14],
    [0.44, 0.92, 3.55, 0.19],
  ];
  tiers.forEach(([r, h, oy, off], idx) => {
    const cg = new THREE.ConeGeometry(r * s, h * s, 8);
    cg.rotateZ(lean * 0.45 + (idx % 2 === 0 ? 0.04 : -0.04));
    cg.rotateY(yaw + idx * 0.65);
    cg.translate(x + lx * off * s, y + oy * s, z + lz * off * s);
    parts.push(paint(cg, greens[idx]));
  });
}

// Ciprés mediterráneo esbelto para dar silueta al fondo y junto a la choza
function cypress(parts, x, y, z, s, lean, yaw) {
  const greens = [0x254f2d, 0x2b5d34, 0x35703e, 0x2b5d34, 0x428149];
  const trunk = new THREE.CylinderGeometry(0.06 * s, 0.12 * s, 1.1 * s, 6);
  trunk.translate(x, y + 0.42 * s, z);
  parts.push(paint(trunk, 0x5f4a34));
  const tiers = [
    [0.54, 1.35, 1.45], [0.58, 1.45, 2.20], [0.46, 1.40, 3.00], [0.34, 1.25, 3.78], [0.21, 1.10, 4.45],
  ];
  tiers.forEach(([r, h, oy], idx) => {
    const cg = new THREE.ConeGeometry(r * s, h * s, 7);
    cg.rotateZ(lean * 0.35);
    cg.rotateY(yaw + idx * 0.5);
    cg.translate(x + Math.cos(yaw) * lean * oy * 0.25, y + oy * s, z + Math.sin(yaw) * lean * oy * 0.25);
    parts.push(paint(cg, greens[idx]));
  });
}

// Palmera curva con tronco anillado, cocos y pencas arqueadas de dos tramos
function palm(parts, x, y, z, leanAngle, leanDir, hScale = 1, rand) {
  const dx = Math.cos(leanDir), dz = Math.sin(leanDir);
  let tx = x, ty = y - 0.14, tz = z;
  const segs = 6;
  for (let k = 0; k < segs; k++) {
    const t = k / (segs - 1);
    const tilt = leanAngle * (0.45 + 1.05 * t);
    const segLen = 0.62 * hScale;
    const rB = (0.17 - k * 0.015) * hScale;
    const rT = (0.155 - k * 0.015) * hScale;
    const sg = new THREE.CylinderGeometry(rT, rB, segLen * 1.12, 7);
    // inclinar hacia (dx, dz)
    sg.rotateZ(-tilt);
    sg.rotateY(-leanDir);
    const stepX = Math.sin(tilt) * segLen;
    const stepY = Math.cos(tilt) * segLen;
    sg.translate(tx + dx * stepX * 0.5, ty + stepY * 0.5, tz + dz * stepX * 0.5);
    parts.push(paint(sg, k % 2 ? 0x8a6a4a : 0x76573b));
    tx += dx * stepX;
    ty += stepY;
    tz += dz * stepX;
  }

  // pequeños cocos bajo la corona
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2 + rand() * 0.5;
    const coco = new THREE.IcosahedronGeometry(0.11 * hScale, 0);
    coco.translate(tx + Math.cos(ca) * 0.16 * hScale, ty - 0.08 * hScale, tz + Math.sin(ca) * 0.16 * hScale);
    parts.push(paint(coco, 0x5c3e26));
  }

  // 8 pencas arqueadas: tramo interior ascendente + punta colgante
  const fronds = 8;
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const len = (1.1 + rand() * 0.25) * hScale;
    const colA = f % 2 ? 0x3b8646 : 0x4a954f;
    const pitchA = 0.22 + (f % 2) * 0.2;

    const inner = new THREE.BoxGeometry(len, 0.045 * hScale, 0.34 * hScale);
    inner.translate(len * 0.5, 0, 0);
    inner.rotateZ(pitchA);
    inner.rotateY(a);
    inner.translate(tx, ty + 0.05 * hScale, tz);
    parts.push(paint(inner, colA));

    const tipX = Math.cos(a) * Math.cos(pitchA) * len * 0.96;
    const tipY = Math.sin(pitchA) * len * 0.96;
    const tipZ = -Math.sin(a) * Math.cos(pitchA) * len * 0.96;
    const tipLen = 1.05 * hScale;
    const outer = new THREE.ConeGeometry(0.22 * hScale, tipLen, 4);
    outer.scale(1, 1, 0.22);
    outer.rotateZ(-Math.PI / 2 - 0.42);
    outer.translate(tipLen * 0.48, -0.18 * hScale, 0);
    outer.rotateY(a);
    outer.translate(tx + tipX, ty + 0.05 * hScale + tipY, tz + tipZ);
    parts.push(paint(outer, f % 2 ? 0x4a954f : 0x35703e));
  }
}

function bushCluster(parts, x, y, z, s, rand, flowering) {
  const lobes = 3 + Math.floor(rand() * 2);
  const palettes = [0x3a7a42, 0x4a7b3f, 0x35703e, 0x4e8e50];
  const flowerCols = [0xf2ead6, 0xe8c44a, 0xc97b84, 0x9a88c4];
  for (let i = 0; i < lobes; i++) {
    const r = s * (0.55 + rand() * 0.42);
    const ox = (i === 0 ? 0 : (rand() - 0.5) * s * 1.15);
    const oz = (i === 0 ? 0 : (rand() - 0.5) * s * 1.15);
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1 + rand() * 0.2, 0.62 + rand() * 0.2, 1 + rand() * 0.2);
    g.rotateY(rand() * 6);
    g.translate(x + ox, y + r * 0.34, z + oz);
    parts.push(paint(g, palettes[Math.floor(rand() * palettes.length)]));
  }
  if (flowering) {
    const fc = flowerCols[Math.floor(rand() * flowerCols.length)];
    for (let i = 0; i < 4; i++) {
      const fa = rand() * Math.PI * 2;
      const fr = s * (0.2 + rand() * 0.65);
      const fl = new THREE.IcosahedronGeometry(0.065 + rand() * 0.03, 0);
      fl.translate(x + Math.cos(fa) * fr, y + s * (0.48 + rand() * 0.24), z + Math.sin(fa) * fr);
      parts.push(paint(fl, fc));
    }
  }
}

function flowerPatch(parts, x, y, z, rand) {
  const cols = [0xf2ead6, 0xe8c44a, 0xc97b84, 0x9a88c4];
  const fc = cols[Math.floor(rand() * cols.length)];
  const count = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const ox = (rand() - 0.5) * 0.7;
    const oz = (rand() - 0.5) * 0.7;
    const h = 0.22 + rand() * 0.14;
    const st = new THREE.ConeGeometry(0.025, h, 4);
    st.rotateZ((rand() - 0.5) * 0.25);
    st.translate(x + ox, y + h * 0.45, z + oz);
    parts.push(paint(st, 0x5d994e));
    const bl = new THREE.IcosahedronGeometry(0.055 + rand() * 0.02, 0);
    bl.scale(1, 0.7, 1);
    bl.translate(x + ox, y + h * 0.92, z + oz);
    parts.push(paint(bl, fc));
  }
}

function grassClump(parts, x, y, z, s, rand) {
  const blades = 4;
  for (let k = 0; k < blades; k++) {
    const h = (0.34 + rand() * 0.22) * s;
    const t = new THREE.ConeGeometry(0.048 * s, h, 4);
    t.rotateZ((rand() - 0.5) * 0.55);
    t.rotateY(rand() * Math.PI * 2);
    t.translate(x + (rand() - 0.5) * 0.28, y + h * 0.42, z + (rand() - 0.5) * 0.28);
    parts.push(paint(t, rand() > 0.45 ? 0x5d994e : 0x6faa58));
  }
}

// Tronco blanqueado por la sal y el sol reposando sobre la arena
function driftwood(parts, x, y, z, len, yaw, rand) {
  const g = new THREE.CylinderGeometry(0.085, 0.125, len, 7);
  g.rotateZ(Math.PI / 2);
  g.rotateY(yaw);
  g.translate(x, y + 0.06, z);
  parts.push(paint(g, rand() > 0.5 ? 0x9d9180 : 0x8a7e6e));
  const br = new THREE.CylinderGeometry(0.032, 0.055, len * 0.42, 6);
  br.rotateZ(Math.PI / 2 + 0.45);
  br.rotateY(yaw + 0.45);
  br.translate(x + Math.cos(yaw) * len * 0.16, y + 0.14, z - Math.sin(yaw) * len * 0.16);
  parts.push(paint(br, 0x7d7263));
}

// Zona despejada de la cámara de inicio: (6, 3.2, 15.5) mirando a (0, 1.2, -20)
function blocksTitleView(x, z) {
  return x > 2.6 && x < 9.5 && z > 8.0 && z < 18.2;
}

// Zona de visión del mirador hacia el faro (-24, -30)
function blocksMiradorView(x, z) {
  if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 3.4) return true;
  if (z < MIRADOR.z && z > 10 && x < -9.5 && x > -21.0) {
    const t = (MIRADOR.z - z) / (MIRADOR.z + 30);
    const lineX = MIRADOR.x + (-24 - MIRADOR.x) * t;
    if (Math.abs(x - lineX) < 3.0) return true;
  }
  return false;
}

// Todo sale del mismo generador fijo para que el mapa sea idéntico para todos
export function createVegetation({ parts, circles, addShadow }) {
  const rand = rng(20261223);
  const treeSpots = [];

  const clearOfTrees = (x, z) => {
    if (heightAt(x, z) < 0.72) return false;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 6.4) return false;
    if (Math.hypot(x + 2.4, z - 22.0) < 2.8) return false;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 3.6) return false;
    if (blocksMiradorView(x, z) || blocksTitleView(x, z)) return false;
    if (pathInfo(x, z).d < 2.15) return false;
    if (sidePathInfo(x, z).d < 1.65) return false;
    if (Math.abs(x) < 3.0 && z < 16.0) return false;
    return treeSpots.every((t) => Math.hypot(t.x - x, t.z - z) > 2.75);
  };

  // ---------- 1. Grandes rocas de cabecera flanqueando la cala y los acantilados ----------
  const heroRocks = [
    // espolón oeste que protege la cala
    [-11.8, 13.8, 2.3, 1.35, 1.9, 2], [-14.2, 16.0, 2.8, 1.9, 2.2, 2],
    [-15.8, 19.6, 2.5, 1.75, 2.1, 2], [-9.2, 13.1, 1.25, 0.7, 1.05, 1],
    // saliente rocoso este
    [12.5, 14.0, 2.0, 1.1, 1.7, 2], [15.4, 16.2, 2.7, 1.65, 2.1, 2],
    [19.2, 20.4, 2.4, 1.5, 1.9, 1], [10.4, 13.6, 1.1, 0.6, 0.95, 1],
    // peñascos altos del acantilado oeste detrás del mirador y pico NO
    [-19.8, 28.0, 2.9, 2.0, 2.3, 2], [-21.5, 31.8, 2.2, 1.45, 1.8, 1],
    [-15.5, 50.8, 2.8, 1.9, 2.2, 1], [-12.2, 47.0, 1.9, 1.2, 1.7, 1],
    // acento rocoso junto a la loma este
    [17.5, 45.8, 2.2, 1.4, 1.8, 1],
  ];
  heroRocks.forEach(([x, z, sx, sy, sz, det], idx) => {
    const g = heightAt(x, z);
    sculptedRock(parts, x, g + sy * 0.22, z, sx, sy, sz, 3.1 + idx * 1.9, det, true);
    if (sx > 1.35) {
      circles.push({ x, z, r: Math.max(sx, sz) * 0.68 });
      addShadow(x, z, Math.max(sx, sz) * 0.9);
    }
  });

  // ---------- 2. Cinco palmeras curvas enmarcando la playa ----------
  const palms = [
    [-7.4, 15.6, 0.24, -Math.PI * 0.62, 1.05],
    [-10.4, 16.7, 0.20, -Math.PI * 0.45, 0.92],
    [-4.2, 14.3, 0.28, -Math.PI * 0.68, 0.78],
    [10.2, 18.6, 0.22, -Math.PI * 0.32, 1.08],
    [13.0, 17.2, 0.26, -Math.PI * 0.24, 0.94],
  ];
  for (const [px, pz, lean, dir, hs] of palms) {
    const g = heightAt(px, pz);
    palm(parts, px, g, pz, lean, dir, hs, rand);
    circles.push({ x: px, z: pz, r: 0.26 });
    addShadow(px, pz, 0.95 * hs);
    treeSpots.push({ x: px, z: pz });
  }

  // ---------- 3. Cipreses guía junto a la casa y la loma ----------
  const heroCypresses = [
    [8.2, 24.5, 1.15, 0.04, 0.5],
    [9.4, 26.2, 0.95, -0.05, 1.2],
    [-0.8, 28.0, 1.12, 0.03, 2.4],
    [-15.8, 26.5, 1.05, -0.05, 0.9],
    [13.6, 38.0, 1.18, 0.04, 1.8],
  ];
  for (const [cx, cz, s, lean, yaw] of heroCypresses) {
    const g = heightAt(cx, cz);
    if (g < 0.7) continue;
    cypress(parts, cx, g, cz, s, lean, yaw);
    circles.push({ x: cx, z: cz, r: 0.30 * s });
    addShadow(cx, cz, 0.75 * s);
    treeSpots.push({ x: cx, z: cz });
  }

  // ---------- 4. Bosque de pinos costeros sobre las lomas ----------
  for (let i = 0; i < 520 && treeSpots.length < 36; i++) {
    const x = -28 + rand() * 56, z = 18 + rand() * 40;
    if (!clearOfTrees(x, z)) continue;
    const g = heightAt(x, z);
    const s = 0.85 + rand() * 0.65;
    const lean = (rand() - 0.5) * 0.16;
    const yaw = rand() * Math.PI * 2;
    treeSpots.push({ x, z });
    if (rand() < 0.18) {
      cypress(parts, x, g, z, s * 0.98, lean, yaw);
    } else {
      coastalPine(parts, x, g, z, s, lean, yaw, i);
    }
    circles.push({ x, z, r: 0.34 * s });
    addShadow(x, czSafe(z), 0.95 * s);
  }

  // ---------- 5. Arbustos orgánicos y flores silvestres ----------
  for (let i = 0; i < 24; i++) {
    const x = -26 + rand() * 52, z = 16 + rand() * 40;
    const g = heightAt(x, z);
    if (g < 0.72 || Math.hypot(x - HUT.cx, z - HUT.cz) < 5.3) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 2.9) continue;
    if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 2.5) continue;
    if (Math.hypot(x + 2.4, z - 22.0) < 2.2) continue;
    if (pathInfo(x, z).d < 1.85 || sidePathInfo(x, z).d < 1.35) continue;
    if (blocksTitleView(x, z)) continue;
    const s = 0.42 + rand() * 0.45;
    bushCluster(parts, x, g, z, s, rand, rand() < 0.48);
    addShadow(x, z, s * 0.95);
  }

  // flores silvestres alrededor de la casa, el sendero y el mirador
  const flowerHints = [
    [5.8, 19.2], [6.6, 20.0], [7.2, 22.8], [0.4, 18.8], [-1.6, 20.0],
    [-9.6, 23.6], [-11.0, 26.2], [-14.2, 23.0], [2.4, 16.5], [-3.2, 19.8],
  ];
  for (const [fx, fz] of flowerHints) {
    const g = heightAt(fx, fz);
    if (g > 0.7) flowerPatch(parts, fx, g, fz, rand);
  }
  for (let i = 0; i < 12; i++) {
    const x = -22 + rand() * 44, z = 17 + rand() * 34;
    const g = heightAt(x, z);
    if (g < 0.75 || pathInfo(x, z).d < 1.4 || sidePathInfo(x, z).d < 1.0) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.9) continue;
    flowerPatch(parts, x, g, z, rand);
  }

  // ---------- 6. Rocas pequeñas, guijarros y troncos a la deriva ----------
  for (let i = 0; i < 14; i++) {
    const x = -26 + rand() * 52, z = 14 + rand() * 42;
    const g = heightAt(x, z);
    if (g < 0.28 || Math.hypot(x - HUT.cx, z - HUT.cz) < 6.0) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 3.2) continue;
    if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 2.8) continue;
    if (pathInfo(x, z).d < 1.9 || sidePathInfo(x, z).d < 1.4) continue;
    if (blocksTitleView(x, z)) continue;
    const s = 0.35 + rand() * 0.55;
    sculptedRock(parts, x, g + s * 0.18, z, s, s * (0.52 + rand() * 0.25), s * (0.85 + rand() * 0.3), rand() * 20, 1, g > 0.65);
    if (s > 0.6) { circles.push({ x, z, r: s * 0.72 }); addShadow(x, z, s); }
  }

  // troncos a la deriva en las curvas de la playa
  const logs = [
    [-8.6, 15.2, 2.2, 0.35],
    [-2.8, 13.9, 1.5, -0.25],
    [8.4, 16.5, 2.0, 0.62],
    [11.4, 15.4, 1.7, -0.4],
  ];
  for (const [lx, lz, len, yaw] of logs) {
    const g = heightAt(lx, lz);
    if (g > 0.15) driftwood(parts, lx, g, lz, len, yaw, rand);
  }

  // ---------- 7. Matas de hierba costera y de pradera ----------
  for (let i = 0; i < 115; i++) {
    const x = -28 + rand() * 56, z = 15 + rand() * 44;
    const g = heightAt(x, z);
    if (g < 0.66 || pathInfo(x, z).d < 1.15 || sidePathInfo(x, z).d < 0.85) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.5) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 2.2) continue;
    grassClump(parts, x, g, z, 0.85 + rand() * 0.55, rand);
  }
}

function czSafe(z) {
  return z;
}