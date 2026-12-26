import * as THREE from 'three';
import { paint } from '../geometry.js';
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

// Copa orgánica facetada con degradado vertical (sombra interior abajo, sol arriba)
function canopyPuff(parts, x, y, z, rx, ry, rz, seed, colDark, colLight) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const c = new THREE.Color();
  const data = new Float32Array(p.count * 3);
  const c0 = new THREE.Color(colDark);
  const c1 = new THREE.Color(colLight);
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const bump = 1 + 0.16 * Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.7 + seed * 0.8)
      + 0.08 * Math.sin(vy * 4.2 + seed * 1.4);
    p.setXYZ(i, x + vx * rx * bump, y + vy * ry * bump, z + vz * rz * bump);
    const topMix = THREE.MathUtils.clamp(vy * 0.55 + 0.52, 0, 1);
    c.copy(c0).lerp(c1, topMix);
    data.set([c.r, c.g, c.b], i * 3);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  parts.push(finalizeGeo(g));
}

// Pino mediterráneo orgánico (coherente con los de route.js): tronco curvado, ramas y copa en nubes
function coastalPine(parts, x, y, z, s, lean, yaw, tone, rand) {
  const palettes = [
    [0x224929, 0x3f7d43],
    [0x26522e, 0x4b8a4b],
    [0x204426, 0x38703d],
  ];
  const [dark, light] = palettes[tone % palettes.length];
  const lx = Math.cos(yaw), lz = Math.sin(yaw);

  // Tronco de 3 segmentos ligeramente curvado con raíz anclada
  let tx = x, ty = y - 0.16 * s, tz = z;
  const segs = 3;
  for (let k = 0; k < segs; k++) {
    const h = (0.85 - k * 0.08) * s;
    const rB = (0.19 - k * 0.04) * s;
    const rT = (0.15 - k * 0.038) * s;
    const tilt = lean * (0.5 + k * 0.55);
    const tr = new THREE.CylinderGeometry(rT, rB, h * 1.12, 7);
    tr.rotateZ(-tilt);
    tr.rotateY(-yaw);
    const dx = Math.sin(tilt) * h;
    const dy = Math.cos(tilt) * h;
    tr.translate(tx + lx * dx * 0.5, ty + dy * 0.5, tz + lz * dx * 0.5);
    parts.push(paint(tr, k % 2 ? 0x62452d : 0x523926));
    tx += lx * dx;
    ty += dy;
    tz += lz * dx;
  }

  // Ramas secundarias hacia los laterales de la copa
  for (let b = 0; b < 3; b++) {
    const ba = yaw + (b / 3) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const bl = (0.65 + rand() * 0.3) * s;
    const br = new THREE.CylinderGeometry(0.035 * s, 0.07 * s, bl, 5);
    br.rotateZ(-0.85);
    br.rotateY(-ba);
    const bx = tx + Math.cos(ba) * bl * 0.36;
    const bz = tz + Math.sin(ba) * bl * 0.36;
    br.translate(bx, ty - 0.08 * s + bl * 0.22, bz);
    parts.push(paint(br, 0x5a402a));
    // Lóbulo lateral de copa
    canopyPuff(
      parts,
      tx + Math.cos(ba) * (0.72 + rand() * 0.28) * s,
      ty + (0.28 + rand() * 0.25) * s,
      tz + Math.sin(ba) * (0.72 + rand() * 0.28) * s,
      (0.9 + rand() * 0.25) * s,
      (0.42 + rand() * 0.14) * s,
      (0.84 + rand() * 0.22) * s,
      b * 3.7 + tone,
      dark,
      light,
    );
  }

  // Dos copas centrales amplias (efecto sombrilla mediterránea)
  canopyPuff(parts, tx, ty + 0.45 * s, tz, 1.32 * s, 0.52 * s, 1.24 * s, tone * 2.3, dark, light);
  canopyPuff(
    parts,
    tx + lx * 0.14 * s,
    ty + 0.86 * s,
    tz + lz * 0.14 * s,
    0.96 * s,
    0.44 * s,
    0.92 * s,
    tone * 4.1 + 1.2,
    dark,
    light,
  );
}

// Ciprés mediterráneo esbelto con silueta orgánica en lóbulos (sin conos rígidos)
function cypress(parts, x, y, z, s, lean, yaw) {
  const trunk = new THREE.CylinderGeometry(0.06 * s, 0.12 * s, 1.0 * s, 6);
  trunk.translate(x, y + 0.38 * s, z);
  parts.push(paint(trunk, 0x523c28));

  const lx = Math.cos(yaw), lz = Math.sin(yaw);
  const lobes = [
    [0.50, 0.62, 1.28],
    [0.56, 0.72, 2.02],
    [0.48, 0.70, 2.82],
    [0.36, 0.64, 3.58],
    [0.22, 0.54, 4.22],
  ];
  lobes.forEach(([r, ry, oy], idx) => {
    canopyPuff(
      parts,
      x + lx * lean * oy * 0.26,
      y + oy * s,
      z + lz * lean * oy * 0.26,
      r * s,
      ry * s,
      r * s * (0.94 + (idx % 2) * 0.1),
      idx * 1.9 + yaw,
      0x1e4427,
      0x3d7640,
    );
  });
}

// Palmera curva con tronco anillado, cocos y pencas arqueadas orgánicas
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
    const sg = new THREE.CylinderGeometry(rT, rB, segLen * 1.14, 7);
    sg.rotateZ(-tilt);
    sg.rotateY(-leanDir);
    const stepX = Math.sin(tilt) * segLen;
    const stepY = Math.cos(tilt) * segLen;
    sg.translate(tx + dx * stepX * 0.5, ty + stepY * 0.5, tz + dz * stepX * 0.5);
    parts.push(paint(sg, k % 2 ? 0x866547 : 0x705136));
    tx += dx * stepX;
    ty += stepY;
    tz += dz * stepX;
  }

  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2 + rand() * 0.5;
    const coco = new THREE.IcosahedronGeometry(0.105 * hScale, 1);
    coco.translate(tx + Math.cos(ca) * 0.15 * hScale, ty - 0.08 * hScale, tz + Math.sin(ca) * 0.15 * hScale);
    parts.push(paint(coco, 0x563922));
  }

  // 8 pencas arqueadas suavemente en 3 tramos planos afilados
  const fronds = 8;
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const basePitch = 0.28 + (f % 2) * 0.18;
    const colA = f % 2 ? 0x3b8646 : 0x4a954f;
    const colB = f % 2 ? 0x33753d : 0x428647;
    let fx = 0, fy = 0.04 * hScale;
    let curP = basePitch;
    for (let s = 0; s < 3; s++) {
      const segL = (s === 0 ? 0.88 : s === 1 ? 0.78 : 0.62) * hScale;
      const w = (s === 0 ? 0.32 : s === 1 ? 0.27 : 0.16) * hScale;
      const leaf = new THREE.BoxGeometry(segL, 0.032 * hScale, w);
      leaf.translate(segL * 0.5, 0, 0);
      leaf.rotateZ(curP);
      leaf.translate(fx, fy, 0);
      leaf.rotateY(a);
      leaf.translate(tx, ty, tz);
      parts.push(paint(leaf, s === 2 ? colB : colA));
      fx += Math.cos(curP) * segL * 0.94;
      fy += Math.sin(curP) * segL * 0.94;
      curP -= s === 0 ? 0.42 : 0.52;
    }
  }
}

function bushCluster(parts, x, y, z, s, rand, flowering) {
  const lobes = 3 + Math.floor(rand() * 2);
  const flowerCols = [0xf2ead6, 0xe8c44a, 0xc97b84, 0x9a88c4];
  for (let i = 0; i < lobes; i++) {
    const r = s * (0.55 + rand() * 0.38);
    const ox = i === 0 ? 0 : (rand() - 0.5) * s * 1.1;
    const oz = i === 0 ? 0 : (rand() - 0.5) * s * 1.1;
    canopyPuff(parts, x + ox, y + r * 0.32, z + oz, r * 1.08, r * 0.66, r * 1.02, rand() * 10, 0x26582f, 0x4b8e4c);
  }
  if (flowering) {
    const fc = flowerCols[Math.floor(rand() * flowerCols.length)];
    for (let i = 0; i < 4; i++) {
      const fa = rand() * Math.PI * 2;
      const fr = s * (0.2 + rand() * 0.62);
      const fl = new THREE.IcosahedronGeometry(0.062 + rand() * 0.025, 0);
      fl.translate(x + Math.cos(fa) * fr, y + s * (0.46 + rand() * 0.22), z + Math.sin(fa) * fr);
      parts.push(paint(fl, fc));
    }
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

function blocksTitleView(x, z) {
  return x > 2.6 && x < 9.5 && z > 8.0 && z < 18.2;
}

function blocksMiradorView(x, z) {
  if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 3.4) return true;
  if (z < MIRADOR.z && z > 10 && x < -9.5 && x > -21.0) {
    const t = (MIRADOR.z - z) / (MIRADOR.z + 30);
    const lineX = MIRADOR.x + (-24 - MIRADOR.x) * t;
    if (Math.abs(x - lineX) < 3.0) return true;
  }
  return false;
}

// Crea una geometría compacta de mata de 3 briznas para InstancedMesh
function makeGrassTuftGeo() {
  const pos = [];
  const norm = [];
  const addBlade = (ox, oz, h, w, yaw, tilt) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const p = (x, y, z) => [ox + x * c - z * s, y, oz + x * s + z * c];
    const a = p(-w, 0, 0);
    const b = p(w, 0, 0);
    const tip = p(0, h, tilt);
    pos.push(...a, ...b, ...tip, ...b, ...a, ...tip);
    for (let i = 0; i < 6; i++) norm.push(0, 0.85, i < 3 ? 0.5 : -0.5);
  };
  addBlade(0, 0, 0.44, 0.055, 0.0, 0.08);
  addBlade(-0.08, 0.05, 0.34, 0.048, 2.1, 0.11);
  addBlade(0.08, -0.04, 0.38, 0.048, -1.9, 0.09);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  return g;
}

// Todo sale del mismo generador fijo para que el mapa sea idéntico para todos
export function createVegetation({ parts, circles, segments, addShadow }, scene) {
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
    [-11.8, 13.8, 2.3, 1.35, 1.9, 2], [-14.2, 16.0, 2.8, 1.9, 2.2, 2],
    [-15.8, 19.6, 2.5, 1.75, 2.1, 2], [-9.2, 13.1, 1.25, 0.7, 1.05, 1],
    [12.5, 14.0, 2.0, 1.1, 1.7, 2], [15.4, 16.2, 2.7, 1.65, 2.1, 2],
    [19.2, 20.4, 2.4, 1.5, 1.9, 1], [10.4, 13.6, 1.1, 0.6, 0.95, 1],
    [-19.8, 28.0, 2.9, 2.0, 2.3, 2], [-21.5, 31.8, 2.2, 1.45, 1.8, 1],
    [-15.5, 50.8, 2.8, 1.9, 2.2, 1], [-12.2, 47.0, 1.9, 1.2, 1.7, 1],
    [17.5, 45.8, 2.2, 1.4, 1.8, 1],
  ];
  heroRocks.forEach(([x, z, sx, sy, sz, det], idx) => {
    const g = heightAt(x, z);
    sculptedRock(parts, x, g + sy * 0.22, z, sx, sy, sz, 3.1 + idx * 1.9, det, true);
    circles.push({ x, z, r: Math.max(sx, sz) * 0.72 });
    addShadow(x, z, Math.max(sx, sz) * 0.9);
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

  // ---------- 4. Bosque de pinos mediterráneos sobre las lomas ----------
  for (let i = 0; i < 520 && treeSpots.length < 36; i++) {
    const x = -28 + rand() * 56, z = 18 + rand() * 40;
    if (!clearOfTrees(x, z)) continue;
    const g = heightAt(x, z);
    const s = 0.85 + rand() * 0.62;
    const lean = (rand() - 0.5) * 0.16;
    const yaw = rand() * Math.PI * 2;
    treeSpots.push({ x, z });
    if (rand() < 0.18) {
      cypress(parts, x, g, z, s * 0.96, lean, yaw);
    } else {
      coastalPine(parts, x, g, z, s, lean, yaw, i, rand);
    }
    circles.push({ x, z, r: 0.34 * s });
    addShadow(x, z, 0.95 * s);
  }

  // ---------- 5. Arbustos orgánicos ----------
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
    circles.push({ x, z, r: Math.max(0.28, s * 0.76) });
    addShadow(x, z, s * 0.95);
  }

  // ---------- 6. Rocas medianas y troncos a la deriva ----------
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
    circles.push({ x, z, r: Math.max(0.28, s * 0.76) });
    addShadow(x, z, s);
  }

  const logs = [
    [-8.6, 15.2, 2.2, 0.35],
    [-2.8, 13.9, 1.5, -0.25],
    [8.4, 16.5, 2.0, 0.62],
    [11.4, 15.4, 1.7, -0.4],
  ];
  for (const [lx, lz, len, yaw] of logs) {
    const g = heightAt(lx, lz);
    if (g > 0.15) {
      driftwood(parts, lx, g, lz, len, yaw, rand);
      const dx = Math.cos(yaw) * len * 0.48;
      const dz = -Math.sin(yaw) * len * 0.48;
      segments.push({ ax: lx - dx, az: lz - dz, bx: lx + dx, bz: lz + dz, r: 0.14 });
    }
  }

  // ---------- 7. InstancedMesh: hierba costera, flores silvestres y guijarros ----------
  if (!scene) return;
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  // 7a. Hierba costera con viento explícito (userData.sway = true)
  const grassPts = [];
  for (let i = 0; i < 420 && grassPts.length < 220; i++) {
    const x = -28 + rand() * 56, z = 14.5 + rand() * 44;
    const g = heightAt(x, z);
    if (g < 0.66 || pathInfo(x, z).d < 1.1 || sidePathInfo(x, z).d < 0.85) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.5) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 2.15) continue;
    grassPts.push([x, g, z, 0.85 + rand() * 0.65, rand() * Math.PI * 2]);
  }
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  grassMat.userData.sway = true;
  grassMat.userData.noShadowCast = true;
  const grassInst = new THREE.InstancedMesh(makeGrassTuftGeo(), grassMat, grassPts.length);
  const grassPalette = [0x4c8543, 0x5c9a4d, 0x6ba655, 0x45753c];
  grassPts.forEach(([x, g, z, sc, ry], i) => {
    dummy.position.set(x, g - 0.02, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sc, sc * (0.9 + (i % 3) * 0.08), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(grassPalette[i % grassPalette.length]);
    grassInst.setColorAt(i, cTmp);
  });
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  scene.add(grassInst);

  // 7b. Flores silvestres instanciadas
  const flowerHints = [
    [5.8, 19.2], [6.6, 20.0], [7.2, 22.8], [0.4, 18.8], [-1.6, 20.0],
    [-9.6, 23.6], [-11.0, 26.2], [-14.2, 23.0], [2.4, 16.5], [-3.2, 19.8],
  ];
  const flowerPts = [];
  for (const [fx, fz] of flowerHints) {
    const g = heightAt(fx, fz);
    if (g > 0.7) {
      for (let k = 0; k < 4; k++) {
        const ox = (rand() - 0.5) * 0.9, oz = (rand() - 0.5) * 0.9;
        flowerPts.push([fx + ox, heightAt(fx + ox, fz + oz), fz + oz]);
      }
    }
  }
  for (let i = 0; i < 42; i++) {
    const x = -24 + rand() * 48, z = 16 + rand() * 36;
    const g = heightAt(x, z);
    if (g < 0.74 || pathInfo(x, z).d < 1.3 || sidePathInfo(x, z).d < 0.95) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.9) continue;
    flowerPts.push([x, g, z]);
  }
  const flMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.0 });
  flMat.userData.sway = true;
  flMat.userData.noShadowCast = true;
  const flGeo = new THREE.IcosahedronGeometry(0.068, 0);
  flGeo.scale(1.05, 0.72, 1.05);
  const flInst = new THREE.InstancedMesh(flGeo, flMat, flowerPts.length);
  const flPalette = [0xf2ead6, 0xe8c44a, 0xc97b84, 0x9a88c4];
  flowerPts.forEach(([x, g, z], i) => {
    const sc = 0.85 + rand() * 0.45;
    dummy.position.set(x, g + 0.14 + rand() * 0.08, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    flInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(flPalette[Math.floor(rand() * flPalette.length)]);
    flInst.setColorAt(i, cTmp);
  });
  flInst.instanceMatrix.needsUpdate = true;
  if (flInst.instanceColor) flInst.instanceColor.needsUpdate = true;
  flInst.computeBoundingSphere();
  scene.add(flInst);

  // 7c. Guijarros de orilla y sendero instanciados
  const pebblePts = [];
  for (let i = 0; i < 180 && pebblePts.length < 95; i++) {
    const x = -22 + rand() * 44, z = 12 + rand() * 28;
    const g = heightAt(x, z);
    if (g < 0.08 || g > 1.2) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.8) continue;
    pebblePts.push([x, g, z]);
  }
  const pebGeo = new THREE.IcosahedronGeometry(0.11, 0);
  pebGeo.scale(1.25, 0.48, 0.96);
  const pebMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, metalness: 0.04 });
  pebMat.userData.noShadowCast = true;
  const pebInst = new THREE.InstancedMesh(pebGeo, pebMat, pebblePts.length);
  const pebPalette = [0x8e867c, 0x6f6a66, 0xa29682, 0x5c5b5d];
  pebblePts.forEach(([x, g, z], i) => {
    const sc = 0.65 + rand() * 0.95;
    dummy.position.set(x, g + 0.015, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc * (0.85 + rand() * 0.3));
    dummy.updateMatrix();
    pebInst.setMatrixAt(i, dummy.matrix);
    cTmp.setHex(pebPalette[i % pebPalette.length]);
    pebInst.setColorAt(i, cTmp);
  });
  pebInst.instanceMatrix.needsUpdate = true;
  if (pebInst.instanceColor) pebInst.instanceColor.needsUpdate = true;
  pebInst.computeBoundingSphere();
  scene.add(pebInst);
}