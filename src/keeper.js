import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, box, cyl } from './geometry.js';
import { WORLD, waveHeight } from './config.js';
import { CAMPFIRE, groundAt } from './island/terrain.js';
import { getPBR } from './materials.js';

// ---------- Farero (Tomás), su muelle, su barco y tótem ----------
const LX = -24;
const LZ = -30;
const DOOR_ANGLE = 0.42;
const SIN_A = Math.sin(DOOR_ANGLE);
const COS_A = Math.cos(DOOR_ANGLE);

const DOCK_CENTER_R = 6.5;
const DOCK_LEN = 5.8;
const DOCK_W = 2.6;
const DOCK_DECK_Y = 0.62;

export const LIGHTHOUSE_POS = { x: LX, z: LZ, angle: DOOR_ANGLE };
export const LIGHTHOUSE_DOCK = {
  cx: LX + SIN_A * DOCK_CENTER_R,
  cz: LZ + COS_A * DOCK_CENTER_R,
  halfW: DOCK_W / 2 + 0.05,
  halfL: DOCK_LEN / 2 + 0.08,
  angle: DOOR_ANGLE,
  sin: SIN_A,
  cos: COS_A,
  deckY: DOCK_DECK_Y,
};

const lerp = (a, b, t) => a + (b - a) * t;

function ensureMergeable(g) {
  const count = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  if (!g.index) {
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    g.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  return g;
}

function addPbrPart(group, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  group.add(m);
  return m;
}

function buildLighthouseDock(scene) {
  const pbr = getPBR().materials;
  const parts = [];
  const WOOD = 0x7c5a3c;
  const WOOD_D = 0x523925;
  const POST = 0x3b2a1c;
  const ROPE = 0xb9a072;
  const CRATE = 0x8f6b46;

  // Muelle de madera que sale desde la escalinata del faro hacia el mar (r = 3.6 a 9.4)
  const dockLen = DOCK_LEN;
  const dockW = DOCK_W;
  const deckY = DOCK_DECK_Y;

  const group = new THREE.Group();
  group.position.set(LIGHTHOUSE_DOCK.cx, 0, LIGHTHOUSE_DOCK.cz);
  group.rotation.y = DOOR_ANGLE;

  // Tablas de la cubierta
  const plankCount = 16;
  for (let i = 0; i < plankCount; i++) {
    const z = -dockLen / 2 + ((i + 0.5) / plankCount) * dockLen;
    box(parts, dockW, 0.08, dockLen / plankCount - 0.03, i % 2 ? WOOD : WOOD_D, 0, deckY, z);
  }
  // Largueros inferiores y travesaños
  for (const sx of [-1.05, 1.05]) {
    box(parts, 0.14, 0.16, dockLen + 0.1, POST, sx, deckY - 0.12, 0);
  }
  for (const z of [-2.4, -0.8, 0.8, 2.4]) {
    box(parts, 2.38, 0.11, 0.12, POST, 0, deckY - 0.24, z);
    for (const sx of [-1.12, 1.12]) {
      cyl(parts, 0.11, 0.13, 3.0, POST, sx, deckY - 1.38, z, 8);
    }
  }
  // Barandilla lateral izquierda (la derecha queda abierta hacia el amarre del barco)
  for (const z of [-2.4, -0.6, 1.2, 2.6]) {
    cyl(parts, 0.055, 0.06, 0.92, POST, -1.22, deckY + 0.46, z, 7);
  }
  box(parts, 0.08, 0.07, 5.1, WOOD_D, -1.22, deckY + 0.88, 0.1);
  box(parts, 0.06, 0.05, 5.0, WOOD_D, -1.22, deckY + 0.46, 0.1);

  // Bolardo y cuerda en la punta del muelle
  cyl(parts, 0.11, 0.12, 0.56, POST, 1.1, deckY + 0.28, 2.55, 8);
  const coil = new THREE.TorusGeometry(0.14, 0.03, 7, 14);
  coil.rotateX(Math.PI / 2);
  coil.translate(1.1, deckY + 0.42, 2.55);
  parts.push(paint(coil, ROPE));

  // Cajas de suministros y barril de trabajo
  box(parts, 0.56, 0.44, 0.48, CRATE, -0.82, deckY + 0.26, -0.8);
  box(parts, 0.42, 0.34, 0.38, WOOD_D, -0.78, deckY + 0.65, -0.76);
  cyl(parts, 0.21, 0.19, 0.54, 0x6b4b2e, -0.86, deckY + 0.31, 0.65, 10);

  const meshMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.02 });
  meshMat.userData.still = true;
  group.add(new THREE.Mesh(mergeGeometries(parts, false), meshMat));

  // Aros metálicos PBR del barril y poste de hierro forjado del farol
  addPbrPart(group, new THREE.CylinderGeometry(0.218, 0.218, 0.04, 10), pbr.iron, -0.86, deckY + 0.46, 0.65);
  addPbrPart(group, new THREE.CylinderGeometry(0.218, 0.218, 0.04, 10), pbr.iron, -0.86, deckY + 0.16, 0.65);
  addPbrPart(group, new THREE.CylinderGeometry(0.05, 0.068, 2.2, 8), pbr.iron, -1.16, deckY + 1.1, 2.6);
  addPbrPart(group, new THREE.BoxGeometry(0.42, 0.05, 0.05), pbr.iron, -0.96, deckY + 2.15, 2.6);
  addPbrPart(group, new THREE.ConeGeometry(0.16, 0.13, 6), pbr.iron, -0.78, deckY + 2.04, 2.6);
  addPbrPart(group, new THREE.CylinderGeometry(0.095, 0.105, 0.03, 6), pbr.brass, -0.78, deckY + 1.77, 2.6);

  const dockLampMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b2, emissive: 0xffc86b, emissiveIntensity: 0.4, roughness: 0.18, metalness: 0.05,
  });
  dockLampMat.userData.still = true;
  const dockLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.18, 6), dockLampMat);
  dockLamp.position.set(-0.78, deckY + 1.88, 2.6);
  group.add(dockLamp);

  const dockLight = new THREE.PointLight(0xffbe68, 0, 14, 1.5);
  dockLight.position.set(-0.78, deckY + 1.85, 2.6);
  group.add(dockLight);

  scene.add(group);
  return { dockLampMat, dockLight };
}

function addSouwesterHat(parts, headY, hatHex, tiltBack = 0.18) {
  // Copa redondeada del sombrero impermeable (suwester)
  const crown = new THREE.SphereGeometry(0.182, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
  crown.scale(1.0, 0.85, 1.04);
  crown.rotateX(-tiltBack);
  crown.translate(0, headY + 0.08, -0.01);
  parts.push(ensureMergeable(paint(crown, hatHex)));

  // Ala ancha más caída atrás para proteger del agua
  const brim = new THREE.CylinderGeometry(0.185, 0.30, 0.075, 12, 1, false);
  brim.scale(1.0, 1.0, 1.18);
  brim.rotateX(-tiltBack * 1.15);
  brim.translate(0, headY + 0.045, -0.035);
  parts.push(ensureMergeable(paint(brim, hatHex)));
}

function addFaceAndBeard(parts, headY, skinHex, beardHex) {
  // Cabeza redondeada y cuello
  cyl(parts, 0.075, 0.09, 0.10, skinHex, 0, headY - 0.13, 0, 8);
  const head = new THREE.SphereGeometry(0.165, 12, 10);
  head.scale(0.95, 1.04, 1.0);
  head.translate(0, headY, 0.01);
  parts.push(ensureMergeable(paint(head, skinHex)));

  // Ojos oscuros y nariz pequeña
  const EYE = 0x1d1d22;
  for (const sx of [-0.056, 0.056]) {
    const eye = new THREE.SphereGeometry(0.019, 6, 6);
    eye.translate(sx, headY + 0.025, 0.155);
    parts.push(ensureMergeable(paint(eye, EYE)));
  }
  const nose = new THREE.SphereGeometry(0.028, 6, 6);
  nose.scale(0.9, 1.0, 1.25);
  nose.translate(0, headY - 0.015, 0.17);
  parts.push(ensureMergeable(paint(nose, skinHex)));

  if (beardHex !== null) {
    // Barba poblada esculpida y bigote
    const beard = new THREE.SphereGeometry(0.145, 10, 8);
    beard.scale(0.98, 0.86, 0.72);
    beard.translate(0, headY - 0.115, 0.095);
    parts.push(ensureMergeable(paint(beard, beardHex)));
    const stache = new THREE.BoxGeometry(0.18, 0.042, 0.07);
    stache.translate(0, headY - 0.055, 0.155);
    parts.push(ensureMergeable(paint(stache, beardHex)));
  }
}

function buildCharacter({ coatHex = 0xd6a02c, pantsHex = 0x26384a, hatHex = 0x1e2c3a, beardHex = 0xe8e4dc, seated = false, withLantern = false }) {
  const pbr = getPBR().materials;
  const g = new THREE.Group();
  const parts = [];
  const SKIN = 0xd8a886;
  const BOOT = 0x261f1a;
  const SOLE = 0x171412;
  const BELT = 0x3b2a1c;
  const BRASS_HEX = 0xc99c4e;
  const COAT_DARK = new THREE.Color(coatHex).multiplyScalar(0.84).getHex();

  if (seated) {
    // Piernas sentadas con rodillas redondeadas y botas
    for (const sx of [-0.115, 0.115]) {
      const thigh = new THREE.CylinderGeometry(0.088, 0.098, 0.34, 8);
      thigh.rotateX(Math.PI / 2);
      thigh.translate(sx, 0.50, 0.12);
      parts.push(ensureMergeable(paint(thigh, pantsHex)));
      cyl(parts, 0.078, 0.085, 0.36, pantsHex, sx, 0.29, 0.24, 8);
      // Bota con puntera redondeada
      box(parts, 0.15, 0.04, 0.23, SOLE, sx, 0.05, 0.30);
      cyl(parts, 0.072, 0.078, 0.11, BOOT, sx, 0.10, 0.26, 8);
      const toe = new THREE.SphereGeometry(0.074, 8, 6);
      toe.scale(1.0, 0.72, 1.35);
      toe.translate(sx, 0.085, 0.34);
      parts.push(ensureMergeable(paint(toe, BOOT)));
    }
    // Torso con impermeable ligeramente acampanado, cuello y botones de latón
    const torso = new THREE.CylinderGeometry(0.21, 0.27, 0.58, 10);
    torso.scale(1.04, 1.0, 0.78);
    torso.translate(0, 0.85, 0.0);
    parts.push(ensureMergeable(paint(torso, coatHex)));
    cyl(parts, 0.135, 0.165, 0.09, COAT_DARK, 0, 1.15, 0.01, 10);
    box(parts, 0.04, 0.44, 0.03, COAT_DARK, 0, 0.88, 0.20);
    for (let i = 0; i < 3; i++) {
      cyl(parts, 0.018, 0.018, 0.02, BRASS_HEX, 0, 0.98 - i * 0.13, 0.215, 6);
    }
    // Brazos apoyados suavemente hacia el regazo
    for (const side of [-1, 1]) {
      const arm = new THREE.CylinderGeometry(0.064, 0.074, 0.44, 8);
      arm.rotateX(0.45);
      arm.rotateZ(side * 0.18);
      arm.translate(side * 0.245, 0.84, 0.10);
      parts.push(ensureMergeable(paint(arm, coatHex)));
      const hand = new THREE.SphereGeometry(0.052, 7, 6);
      hand.translate(side * 0.22, 0.67, 0.23);
      parts.push(ensureMergeable(paint(hand, SKIN)));
    }
    addFaceAndBeard(parts, 1.30, SKIN, beardHex);
    addSouwesterHat(parts, 1.34, hatHex, 0.16);
  } else {
    // Botas con suela y piernas ahusadas
    for (const sx of [-0.115, 0.115]) {
      box(parts, 0.155, 0.04, 0.25, SOLE, sx, 0.02, 0.04);
      cyl(parts, 0.074, 0.082, 0.14, BOOT, sx, 0.10, 0.0, 8);
      const toe = new THREE.SphereGeometry(0.075, 8, 6);
      toe.scale(1.0, 0.72, 1.35);
      toe.translate(sx, 0.065, 0.09);
      parts.push(ensureMergeable(paint(toe, BOOT)));
      cyl(parts, 0.088, 0.078, 0.52, pantsHex, sx, 0.39, 0, 8);
    }
    // Impermeable amarillo largo acampanado con cinturón y cuello alto
    const coat = new THREE.CylinderGeometry(0.215, 0.345, 0.86, 12);
    coat.scale(1.04, 1.0, 0.84);
    coat.translate(0, 0.96, 0);
    parts.push(ensureMergeable(paint(coat, coatHex)));
    const belt = new THREE.CylinderGeometry(0.268, 0.275, 0.065, 12);
    belt.scale(1.04, 1.0, 0.84);
    belt.translate(0, 0.96, 0);
    parts.push(ensureMergeable(paint(belt, BELT)));
    box(parts, 0.075, 0.068, 0.03, BRASS_HEX, 0, 0.96, 0.235);
    // Hombros y solapa frontal con botones de latón
    const shoulder = new THREE.SphereGeometry(0.24, 10, 7);
    shoulder.scale(1.18, 0.42, 0.82);
    shoulder.translate(0, 1.36, 0);
    parts.push(ensureMergeable(paint(shoulder, coatHex)));
    cyl(parts, 0.135, 0.17, 0.10, COAT_DARK, 0, 1.42, 0.0, 10);
    box(parts, 0.045, 0.62, 0.025, COAT_DARK, 0, 1.06, 0.22);
    for (let i = 0; i < 4; i++) {
      cyl(parts, 0.018, 0.018, 0.02, BRASS_HEX, 0, 1.28 - i * 0.125, 0.235, 6);
    }
    // Brazos y manos
    const lArm = new THREE.CylinderGeometry(0.062, 0.074, 0.48, 8);
    lArm.rotateZ(-0.14);
    lArm.rotateX(-0.08);
    lArm.translate(-0.275, 1.12, 0.02);
    parts.push(ensureMergeable(paint(lArm, coatHex)));
    const lHand = new THREE.SphereGeometry(0.052, 7, 6);
    lHand.translate(-0.31, 0.88, 0.05);
    parts.push(ensureMergeable(paint(lHand, SKIN)));

    const rArm = new THREE.CylinderGeometry(0.062, 0.074, 0.46, 8);
    rArm.rotateZ(0.18);
    rArm.rotateX(withLantern ? 0.34 : 0.06);
    rArm.translate(0.275, 1.13, withLantern ? 0.08 : 0.03);
    parts.push(ensureMergeable(paint(rArm, coatHex)));
    const rHand = new THREE.SphereGeometry(0.052, 7, 6);
    rHand.translate(0.32, withLantern ? 0.94 : 0.89, withLantern ? 0.16 : 0.05);
    parts.push(ensureMergeable(paint(rHand, SKIN)));

    addFaceAndBeard(parts, 1.58, SKIN, beardHex);
    addSouwesterHat(parts, 1.62, hatHex, 0.18);
  }

  const bodyMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.56, metalness: 0.04,
  });
  bodyMat.userData.still = true;
  g.add(new THREE.Mesh(mergeGeometries(parts, false), bodyMat));

  let lanternMat = null;
  let lanternLight = null;
  let lanternPivot = null;
  if (withLantern) {
    lanternPivot = new THREE.Group();
    lanternPivot.position.set(0.32, 0.93, 0.16);
    addPbrPart(lanternPivot, new THREE.TorusGeometry(0.045, 0.008, 6, 10), pbr.iron, 0, -0.01, 0);
    addPbrPart(lanternPivot, new THREE.ConeGeometry(0.085, 0.075, 6), pbr.iron, 0, -0.05, 0);
    lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b2, emissive: 0xffd27a, emissiveIntensity: 0.6, roughness: 0.16, metalness: 0.04,
    });
    lanternMat.userData.still = true;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.14, 8), lanternMat);
    glass.position.y = -0.14;
    lanternPivot.add(glass);
    // Varillas de la jaula
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      addPbrPart(lanternPivot, new THREE.CylinderGeometry(0.006, 0.006, 0.15, 5), pbr.iron, Math.cos(a) * 0.062, -0.14, Math.sin(a) * 0.062);
    }
    addPbrPart(lanternPivot, new THREE.CylinderGeometry(0.072, 0.078, 0.035, 8), pbr.brass, 0, -0.22, 0);
    g.add(lanternPivot);
  }

  return { group: g, lanternMat, lanternPivot };
}

// ---------- Barco del farero: pesquero costero con casco curvo real y cabina acristalada ----------
const KB_STATIONS = [
  { z: -2.05, halfB: 0.03, keelY: 0.24, chineB: 0.02, chineY: 0.36, sheerY: 0.82 },
  { z: -1.62, halfB: 0.38, keelY: 0.07, chineB: 0.22, chineY: 0.22, sheerY: 0.74 },
  { z: -1.06, halfB: 0.62, keelY: 0.00, chineB: 0.42, chineY: 0.14, sheerY: 0.68 },
  { z: -0.35, halfB: 0.72, keelY: -0.02, chineB: 0.50, chineY: 0.12, sheerY: 0.64 },
  { z:  0.48, halfB: 0.72, keelY: -0.01, chineB: 0.50, chineY: 0.13, sheerY: 0.64 },
  { z:  1.22, halfB: 0.62, keelY: 0.04, chineB: 0.44, chineY: 0.17, sheerY: 0.66 },
  { z:  1.72, halfB: 0.48, keelY: 0.12, chineB: 0.34, chineY: 0.24, sheerY: 0.69 },
];

function kbProfile(s, side, inset = 0) {
  const bScale = inset ? Math.max(0, 1 - inset / Math.max(s.halfB, 0.05)) : 1;
  const kY = s.keelY + inset * 0.75;
  const cY = s.chineY + inset * 0.6;
  const cB = s.chineB * bScale * side;
  const hB = s.halfB * bScale * side;
  return [
    [0, kY, s.z],
    [cB, cY, s.z],
    [lerp(cB, hB, 0.34), lerp(cY, s.sheerY, 0.30), s.z],
    [lerp(cB, hB, 0.62), lerp(cY, s.sheerY, 0.58), s.z],
    [hB, s.sheerY, s.z],
  ];
}

function buildKeeperHullGeo() {
  const pos = [];
  const col = [];
  const tmp = new THREE.Color();
  const pushV = (p, c) => { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); };
  const quad = (p0, p1, p2, p3, hex, flip = false) => {
    tmp.setHex(hex);
    if (!flip) {
      pushV(p0, tmp); pushV(p1, tmp); pushV(p3, tmp);
      pushV(p1, tmp); pushV(p2, tmp); pushV(p3, tmp);
    } else {
      pushV(p0, tmp); pushV(p3, tmp); pushV(p1, tmp);
      pushV(p1, tmp); pushV(p3, tmp); pushV(p2, tmp);
    }
  };

  const BOT = 0x5c2c24;
  const CREAM = 0xe9e1cf;
  const STRIPE = 0xb83c2e;
  const RAIL = 0x26384a;
  const INNER = 0x6f5337;
  const outerCols = [BOT, CREAM, STRIPE, CREAM];

  for (let i = 0; i < KB_STATIONS.length - 1; i++) {
    const a = KB_STATIONS[i], b = KB_STATIONS[i + 1];
    for (const side of [1, -1]) {
      const aO = kbProfile(a, side, 0);
      const bO = kbProfile(b, side, 0);
      const aI = kbProfile(a, side, 0.065);
      const bI = kbProfile(b, side, 0.065);
      const flip = side === -1;
      for (let j = 0; j < 4; j++) {
        quad(aO[j], aO[j + 1], bO[j + 1], bO[j], outerCols[j], flip);
        quad(aI[j], aI[j + 1], bI[j + 1], bI[j], INNER, !flip);
      }
      quad(aO[4], aI[4], bI[4], bO[4], RAIL, flip);
    }
  }
  // Espejo de popa cerrado
  const st = KB_STATIONS[KB_STATIONS.length - 1];
  const pR = kbProfile(st, 1, 0), pL = kbProfile(st, -1, 0);
  const iR = kbProfile(st, 1, 0.065), iL = kbProfile(st, -1, 0.065);
  for (let j = 0; j < 4; j++) {
    quad(pL[j], pR[j], pR[j + 1], pL[j + 1], j === 0 ? BOT : j === 2 ? STRIPE : CREAM, false);
    quad(iL[j], iR[j], iR[j + 1], iL[j + 1], INNER, true);
  }
  quad(pL[4], pR[4], iR[4], iL[4], RAIL, true);

  // Cubierta de madera interior (a la altura de 0.44)
  for (let i = 0; i < KB_STATIONS.length - 1; i++) {
    const a = KB_STATIONS[i], b = KB_STATIONS[i + 1];
    const aw = a.halfB * 0.88, bw = b.halfB * 0.88;
    const ay = Math.max(0.45, a.sheerY - 0.22);
    const by = Math.max(0.45, b.sheerY - 0.22);
    quad([-aw, ay, a.z], [-bw, by, b.z], [bw, by, b.z], [aw, ay, a.z], 0x82603f, false);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return ensureMergeable(g);
}

function buildKeeperBoat(scene) {
  const pbr = getPBR().materials;
  const parts = [];
  parts.push(buildKeeperHullGeo());

  // Quilla y roda de proa
  box(parts, 0.08, 0.10, 3.55, 0x3b2a1d, 0, -0.02, -0.14);
  const stem = new THREE.BoxGeometry(0.08, 0.68, 0.11);
  stem.rotateX(-0.34);
  stem.translate(0, 0.50, -2.02);
  parts.push(ensureMergeable(paint(stem, 0x26384a)));

  // Cabina timonera con techo rojo voladizo y visera
  box(parts, 0.86, 0.82, 0.94, 0xefe9db, 0, 0.86, -0.45);
  box(parts, 0.96, 0.08, 1.12, 0xb83c2e, 0, 1.30, -0.48);
  box(parts, 0.86, 0.08, 0.96, 0x26384a, 0, 0.54, -0.45);
  // Bancada de popa y caja de carga
  box(parts, 1.02, 0.06, 0.30, 0x7c5a3c, 0, 0.56, 1.35);
  box(parts, 0.48, 0.28, 0.42, 0x8f6b46, -0.18, 0.59, 0.55);

  // Salvavidas rojo/blanco en el costado de la cabina
  const ring = new THREE.TorusGeometry(0.14, 0.036, 7, 14);
  ring.rotateY(Math.PI / 2);
  ring.translate(0.45, 0.92, -0.45);
  parts.push(ensureMergeable(paint(ring, 0xc94232)));

  // Defensas laterales
  for (const sx of [-0.74, 0.74]) {
    cyl(parts, 0.068, 0.068, 0.26, 0x28323c, sx, 0.46, 0.15, 8);
    cyl(parts, 0.068, 0.068, 0.26, 0x28323c, sx * 0.92, 0.48, -0.82, 8);
  }

  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.60, metalness: 0.05,
  });
  hullMat.userData.still = true;
  group.add(new THREE.Mesh(mergeGeometries(parts, false), hullMat));

  // Ventanas acristaladas reflectantes de la cabina
  const winMat = new THREE.MeshStandardMaterial({
    color: 0x1a3040, roughness: 0.08, metalness: 0.16,
  });
  winMat.userData.still = true;
  const frontWin = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.04), winMat);
  frontWin.position.set(0, 1.02, -0.92);
  const sideWinL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.56), winMat);
  sideWinL.position.set(-0.43, 1.02, -0.45);
  const sideWinR = sideWinL.clone();
  sideWinR.position.x = 0.43;
  group.add(frontWin, sideWinL, sideWinR);

  // Mástil, cruceta y farol de latón PBR
  addPbrPart(group, new THREE.CylinderGeometry(0.026, 0.036, 1.15, 7), pbr.woodDark, 0, 1.85, -0.35);
  addPbrPart(group, new THREE.BoxGeometry(0.56, 0.03, 0.03), pbr.woodDark, 0, 2.15, -0.35);
  addPbrPart(group, new THREE.CylinderGeometry(0.04, 0.045, 0.08, 8), pbr.brass, 0, 1.37, -0.92);
  addPbrPart(group, new THREE.ConeGeometry(0.075, 0.05, 6), pbr.iron, 0, 1.54, -0.92);
  addPbrPart(group, new THREE.CylinderGeometry(0.035, 0.04, 0.12, 8), pbr.brass, 0, 0.72, -1.68);
  addPbrPart(group, new THREE.BoxGeometry(0.20, 0.03, 0.04), pbr.brass, 0, 0.78, -1.68);

  const lamp = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.13, 6),
    new THREE.MeshStandardMaterial({ color: 0xffe4b2, emissive: 0xffc86b, emissiveIntensity: 0.7, roughness: 0.16, metalness: 0.04 })
  );
  lamp.material.userData.still = true;
  lamp.position.set(0, 1.46, -0.92);
  group.add(lamp);

  scene.add(group);
  return { group, lamp };
}

function buildBoatMotor(boatMesh) {
  const pbr = getPBR().materials;
  const g = new THREE.Group();
  const parts = [];
  // Carcasa redondeada del fueraborda y faja superior
  const cowl = new THREE.CylinderGeometry(0.145, 0.165, 0.24, 10);
  cowl.scale(0.95, 1.0, 1.18);
  cowl.translate(0, 0.71, 1.38);
  parts.push(ensureMergeable(paint(cowl, 0x26313a)));
  const cap = new THREE.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5);
  cap.scale(0.95, 0.45, 1.18);
  cap.translate(0, 0.825, 1.38);
  parts.push(ensureMergeable(paint(cap, 0xb83c2e)));
  // Caña de gobierno con empuñadura de goma
  const tiller = new THREE.CylinderGeometry(0.022, 0.026, 0.48, 8);
  tiller.rotateX(Math.PI / 2);
  tiller.translate(-0.06, 0.68, 1.08);
  parts.push(ensureMergeable(paint(tiller, 0x1c2024)));
  // Eje inferior y aleta estabilizadora
  box(parts, 0.085, 0.56, 0.13, 0x38424b, 0, 0.36, 1.44);
  box(parts, 0.02, 0.14, 0.18, 0x2a323a, 0, 0.05, 1.48);

  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.55 });
  bodyMat.userData.still = true;
  g.add(new THREE.Mesh(mergeGeometries(parts, false), bodyMat));

  // Abrazadera superior y detalle de latón
  addPbrPart(g, new THREE.CylinderGeometry(0.155, 0.155, 0.032, 10), pbr.brass, 0, 0.80, 1.38);
  addPbrPart(g, new THREE.BoxGeometry(0.22, 0.08, 0.09), pbr.iron, 0, 0.56, 1.34);

  const prop = new THREE.Group();
  prop.position.set(0, 0.12, 1.54);
  addPbrPart(prop, new THREE.CylinderGeometry(0.03, 0.04, 0.08, 8), pbr.brass, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.21, 0.018), pbr.brass);
    b.rotation.z = (i * Math.PI * 2) / 3;
    b.rotation.y = 0.28;
    prop.add(b);
  }
  g.add(prop);
  g.visible = false;
  boatMesh.add(g);
  return { group: g, prop };
}

function buildTotem(scene) {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54a, emissive: 0xc27a10, emissiveIntensity: 0.45,
    metalness: 0.92, roughness: 0.22,
  });
  goldMat.userData.still = true;
  const s = new THREE.Shape([
    new THREE.Vector2(0.75, 0),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(-0.08, 0.26),
    new THREE.Vector2(-0.42, 0.12),
    new THREE.Vector2(-0.74, 0.34),
    new THREE.Vector2(-0.56, 0),
    new THREE.Vector2(-0.74, -0.34),
    new THREE.Vector2(-0.42, -0.12),
    new THREE.Vector2(-0.08, -0.26),
    new THREE.Vector2(0.36, -0.28),
  ]);
  const fish = new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }),
    goldMat
  );
  fish.position.z = -0.08;
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 10), goldMat);
  plinth.position.y = -0.45;
  const light = new THREE.PointLight(0xffd258, 3.8, 22, 1.4);
  g.add(fish, plinth, light);
  g.visible = false;
  scene.add(g);
  return { group: g, light };
}

function buildAttackGulls(scene) {
  const gulls = [];
  const wingShape = new THREE.Shape([
    new THREE.Vector2(0, 0.11),
    new THREE.Vector2(0.48, 0.02),
    new THREE.Vector2(0.36, -0.12),
    new THREE.Vector2(0, -0.11),
  ]);
  const wingGeo = new THREE.ShapeGeometry(wingShape).rotateX(Math.PI / 2);
  const bodyGeo = new THREE.SphereGeometry(0.095, 7, 6);
  bodyGeo.scale(0.85, 0.65, 2.4);
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.72, metalness: 0.02, side: THREE.DoubleSide });
  const tipMat = new THREE.MeshStandardMaterial({ color: 0x2f3b48, roughness: 0.76, metalness: 0.02, side: THREE.DoubleSide });
  whiteMat.userData.still = true;
  tipMat.userData.still = true;

  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group();
    const b = new THREE.Mesh(bodyGeo, whiteMat);
    const wings = new THREE.Group();
    const wR = new THREE.Mesh(wingGeo, i % 3 === 0 ? tipMat : whiteMat);
    const wL = new THREE.Mesh(wingGeo, i % 3 === 0 ? tipMat : whiteMat);
    wL.scale.x = -1;
    wings.add(wR, wL);
    g.add(b, wings);
    g.visible = false;
    scene.add(g);
    gulls.push({ group: g, wings, wL, wR, angle: (i / 12) * Math.PI * 2, radius: 1.5 + (i % 4) * 0.9, speed: 3.4 + (i % 3) * 0.9, phase: i * 0.7 });
  }
  return gulls;
}

export function createKeeperSystem(scene, camera, boatMesh, islandCircles = null) {
  const { dockLampMat, dockLight } = buildLighthouseDock(scene);
  const keeper = buildCharacter({ coatHex: 0xd6a02c, pantsHex: 0x26384a, hatHex: 0x1e2c3a, beardHex: 0xeae6dc, withLantern: true });
  const keeperBoat = buildKeeperBoat(scene);
  const motor = buildBoatMotor(boatMesh);
  const totem = buildTotem(scene);
  const attackGulls = buildAttackGulls(scene);

  // Figuras sentadas en los dos bancos de la hoguera SOLO para la outro final
  const outroKeeper = buildCharacter({ coatHex: 0xd6a02c, pantsHex: 0x26384a, hatHex: 0x1e2c3a, beardHex: 0xeae6dc, seated: true });
  const outroPlayer = buildCharacter({ coatHex: 0x3b6e82, pantsHex: 0x2c343d, hatHex: 0x6e5034, beardHex: null, seated: true });
  const fgL = groundAt(-6.65, 19.05);
  const fgR = groundAt(-3.85, 19.35);
  outroKeeper.group.position.set(-6.65, fgL + 0.04, 19.05);
  outroKeeper.group.rotation.y = Math.atan2(CAMPFIRE.x - -6.65, CAMPFIRE.z - 19.05);
  outroPlayer.group.position.set(-3.85, fgR + 0.04, 19.35);
  outroPlayer.group.rotation.y = Math.atan2(CAMPFIRE.x - -3.85, CAMPFIRE.z - 19.35);
  outroKeeper.group.visible = false;
  outroPlayer.group.visible = false;
  scene.add(outroKeeper.group, outroPlayer.group);

  // Posición base del farero en su muelle del faro
  const dockStandR = 8.4;
  const lighthouseKeeperPos = { x: LX + SIN_A * dockStandR, y: 0.66, z: LZ + COS_A * dockStandR };
  const keeperBoatHome = { x: LX + SIN_A * 7.4 + COS_A * 2.25, z: LZ + COS_A * 7.4 - SIN_A * 2.25, yaw: DOOR_ANGLE + 0.1 };
  const keeperBoatPier = { x: WORLD.mooring.x + 2.6, z: WORLD.mooring.z - 2.2, yaw: 0.3 };

  scene.add(keeper.group);

  let atPier = false;
  let gullsActive = false;
  let gullsT = 0;
  let dialogueFocus = null;
  let restYaw = DOOR_ANGLE + 0.25;
  const pierCollider = { x: 0.76, z: 5.45, r: 0 };
  if (islandCircles) islandCircles.push(pierCollider);

  function placeKeeperAt(isAtPier) {
    atPier = isAtPier;
    if (isAtPier) {
      keeper.group.position.set(0.76, 0.66, 5.45);
      restYaw = Math.atan2(WORLD.stand.x - keeper.group.position.x, WORLD.stand.z - keeper.group.position.z);
      keeper.group.rotation.y = restYaw;
      pierCollider.x = 0.76;
      pierCollider.z = 5.45;
      pierCollider.r = 0.35;
    } else {
      keeper.group.position.set(lighthouseKeeperPos.x, lighthouseKeeperPos.y, lighthouseKeeperPos.z);
      restYaw = DOOR_ANGLE + 0.25;
      keeper.group.rotation.y = restYaw;
      pierCollider.r = 0;
    }
  }
  placeKeeperAt(false);

  return {
    lighthouseKeeperPos,
    boatWorldPos: () => (atPier ? keeperBoatPier : keeperBoatHome),
    get atPier() { return atPier; },
    setAtPier: placeKeeperAt,
    setDialogueFocus(target) {
      dialogueFocus = target ? { x: target.x, z: target.z } : null;
    },
    setMotorVisible(v) { motor.group.visible = !!v; },
    setOutroSeated(v) {
      outroKeeper.group.visible = !!v;
      outroPlayer.group.visible = !!v;
      keeper.group.visible = !v;
    },
    showTotemAt(x, y, z, visible = true) {
      totem.group.visible = visible;
      if (visible) totem.group.position.set(x, y, z);
    },
    setAttackGulls(active) {
      gullsActive = active;
      gullsT = 0;
      for (const ag of attackGulls) ag.group.visible = active;
    },
    nearKeeperPier(p) {
      return atPier && Math.hypot(p.x - keeper.group.position.x, p.z - keeper.group.position.z) < 3.6;
    },
    keeperWorldPos() {
      return keeper.group.position;
    },
    update(dt, t, night, sailing, motorOn, speed) {
      const wantGlow = 0.35 + night * 1.45;
      dockLampMat.emissiveIntensity = wantGlow;
      dockLight.intensity = night * 4.5 + 0.6;
      if (keeper.lanternMat) keeper.lanternMat.emissiveIntensity = 0.5 + night * 1.8;
      if (keeper.lanternPivot) keeper.lanternPivot.rotation.z = Math.sin(t * 1.8) * 0.14;

      // Suave movimiento de espera / trabajo del farero
      keeper.group.position.y = (atPier ? 0.66 : lighthouseKeeperPos.y) + Math.sin(t * 1.4) * 0.015;
      if (dialogueFocus) {
        const wantYaw = Math.atan2(dialogueFocus.x - keeper.group.position.x, dialogueFocus.z - keeper.group.position.z);
        let diff = wantYaw - keeper.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        keeper.group.rotation.y += diff * (1 - Math.exp(-7 * dt));
      } else if (!atPier && night > 0.45) {
        keeper.group.rotation.y = DOOR_ANGLE + 0.25 + Math.sin(t * 0.45) * 0.35;
      } else {
        let diff = restYaw - keeper.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        keeper.group.rotation.y += diff * (1 - Math.exp(-4 * dt));
      }

      // Barco del farero flotando en su amarre actual
      const kb = atPier ? keeperBoatPier : keeperBoatHome;
      keeperBoat.group.position.set(kb.x, waveHeight(kb.x, kb.z, t) * 0.85 + 0.02, kb.z);
      keeperBoat.group.rotation.set(Math.sin(t * 1.1) * 0.04, kb.yaw, Math.cos(t * 0.9) * 0.05);
      keeperBoat.lamp.material.emissiveIntensity = 0.45 + night * 1.5;

      // Hélice del motor cuando está instalado
      if (motor.group.visible) {
        const spin = sailing && Math.abs(speed) > 0.2 ? (speed * 2.8) : (motorOn ? 2.0 : 0.0);
        motor.prop.rotation.z += dt * spin;
      }

      // Giro brillante del tótem dorado cuando se muestra
      if (totem.group.visible) {
        totem.group.rotation.y += dt * 1.5;
        totem.light.intensity = 3.2 + Math.sin(t * 6.0) * 1.1;
      }

      // Bandada de gaviotas atacando la cámara al alejarse demasiado
      if (gullsActive) {
        gullsT += dt;
        for (const ag of attackGulls) {
          const a = ag.angle + gullsT * ag.speed;
          const r = THREE.MathUtils.lerp(5.5, ag.radius, Math.min(1, gullsT * 1.4));
          const x = camera.position.x + Math.cos(a) * r;
          const z = camera.position.z + Math.sin(a) * r;
          const y = camera.position.y + Math.sin(gullsT * 5.2 + ag.phase) * 0.8 + 0.15;
          ag.group.position.set(x, y, z);
          ag.group.lookAt(camera.position);
          const flap = Math.sin(gullsT * 19 + ag.phase) * 0.55;
          ag.wR.rotation.z = flap;
          ag.wL.rotation.z = -flap;
        }
      }
    },
  };
}
