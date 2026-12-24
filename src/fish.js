import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  SPECIES, BAITS, RARITY_BIAS, FAVOUR_MULT, COLLECTION_PITY, WINDOWS, inWindow,
  speciesZone, isAvailable,
} from './config.js';
import { paint } from './geometry.js';

// ---------- Modelos de pez ----------
// Cada especie tiene silueta propia. Las proporciones salen de su ficha
// (len/height/width) y su perfil añade cola, aletas, rostrum, barbillas…
// Las formas que no salen de un cuerpo fusiforme tienen constructor propio:
// planos, calamar, anguilas, pez luna, tiburones, rape, quimera…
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

const ss = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);

// Aleta plana a partir de su contorno en el plano XY
function flat(points, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return paint(new THREE.ShapeGeometry(shape), color);
}

// ---------- Perfiles ----------
// Lo que no aparece aquí sale fusiforme corriente: cola ahorquillada y dorsal blanda.
const PROFILE = {
  // Orilla
  caballa:   { stripes: true, finlets: true },
  salmonete: { barbels: 2, blunt: true },
  platija:   { flatfish: true },
  faneca:    { barbels: 3 },
  aguja:     { bill: 0.9 },
  corvina:   { hump: 0.4 },
  escorpion: { tail: 'fan', spines: true, bigPec: true },
  pezarana:  { tail: 'fan', spines: true },
  raya:      { ray: true },
  mujol:     { blunt: true },
  chopa:     { sideStripes: true },
  doncella:  { tail: 'fan' },
  ballesta:  { tail: 'fan', trigger: true },
  anjova:    { jaw: true },
  espoton:   { jaw: true },
  // Mar Abierto
  melva:     { tail: 'luna', finlets: true, stripes: true },
  lampuga:   { crest: true, ribbonDorsal: true },
  pezvuelo:  { wings: true },
  bonito:    { tail: 'luna', finlets: true, stripes: true },
  congrio:   { eel: true },
  calamar:   { squid: true },
  bacalao:   { barbels: 1, blunt: true },
  sierra:    { shark: true, saw: true },
  barracuda: { jaw: true },
  serviola:  { hump: 0.3 },
  emperador: { eel: true, crestFin: true },
  pezvela:   { tail: 'luna', sail: 1.7, spear: true },
  gallineta: { tail: 'round', spines: true, bigPec: true },
  alfonsino: { bigEye: true },
  morena:    { eel: true, spots: true, noPecs: true },
  gatuzo:    { shark: true },
  // Abismo
  granadero: { rattail: true, bigEye: true, blunt: true, noTail: true },
  atun:      { tail: 'luna', finlets: true },
  mero:      { tail: 'round', jaw: true, spots: true },
  rape:      { angler: true, blunt: true },
  sable:     { eel: true },
  quimera:   { chimera: true },
  pezdragon: { dragon: true },
  pezluna:   { mola: true },
  marlin:    { tail: 'luna', sail: 1.0, spear: true },
  tiburon:   { shark: true },
  // Leyenda
  rey:       { tail: 'luna', crown: true, finlets: true },
};

function finalize(sp, parts) {
  return { geometry: mergeGeometries(parts, false), material: sp.legend ? legendMat : bodyMat };
}

// ---------- Cuerpo: esfera deformada según el perfil ----------
function bodyGeometry(sp, o = {}) {
  const L = sp.len, H = sp.height, W = sp.width;
  const geo = new THREE.SphereGeometry(0.5, 26, 18);
  const p = geo.attributes.position;
  const cBody = new THREE.Color(sp.color);
  const cBack = cBody.clone().multiplyScalar(0.5);
  const cBelly = new THREE.Color(sp.belly);
  const tmp = new THREE.Color();
  const data = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const ux = p.getX(i) * 2;          // -1 cola, +1 morro
    const uy = p.getY(i) * 2;          // -1 vientre, +1 lomo
    const uz = p.getZ(i) * 2;
    // Estrechamiento de la sección a lo largo del cuerpo
    let taper;
    if (o.eel) taper = ux < -0.25 ? 1 + 0.95 * (ux + 0.25) : 1 - 0.08 * ux * ux;
    else if (o.mola) taper = 1 - 0.25 * ux * ux;
    else if (o.rattail) taper = ux < 0 ? 1 + 0.92 * ux : 1 - (o.blunt ? 0.06 : 0.2) * ux * ux;
    else taper = ux < 0 ? 1 + 0.55 * ux : 1 - (o.blunt ? 0.08 : 0.16) * ux * ux;
    taper = Math.max(taper, o.eel || o.rattail ? 0.04 : 0.05);
    // Morro alargado integrado (pez aguja)
    if (o.bill && ux > 0.15) taper *= 1 - ((ux - 0.15) / 0.85) * 0.88;
    // Cabeza ancha y aplastada (rape)
    if (o.angler && ux > 0) taper *= 1 + 0.5 * ux;
    let x = ux * 0.5 * L;
    if (o.bill && ux > 0.15) x += (ux - 0.15) * 0.5 * L * o.bill;
    let y = uy * 0.5 * H * taper;
    // Lomo jorobado (corvina, serviola) y frente de la lampuga
    if (o.hump) y += Math.max(0, uy) * o.hump * H * 0.3 * Math.max(0, 1 - Math.abs(ux) * 1.1);
    if (o.crest && ux > -0.1) y += Math.max(0, uy) * H * 0.32 * (1 - Math.abs(Math.min(ux, 1)) * 0.4);
    // Mandíbula inferior saliente (barracuda, anjova, mero…)
    if (o.jaw && ux > 0.5 && uy < 0) x += (ux - 0.5) * 0.14 * L;
    const z = uz * 0.5 * W * taper;
    p.setXYZ(i, x, y, z);
    // Color: lomo oscuro, flanco y vientre claro + dibujos opcionales
    tmp.copy(cBody)
      .lerp(cBelly, 1 - ss(uy, -0.45, 0.05))
      .lerp(cBack, ss(uy, 0.2, 0.75));
    if (o.stripes && uy > 0.08 && Math.sin(ux * 17 + uy * 2.5) > 0.45) tmp.multiplyScalar(0.66);
    if (o.sideStripes && Math.abs(uy) < 0.5 && Math.sin(uy * 19) > 0.72) tmp.multiplyScalar(0.82);
    if (o.spots && Math.sin(ux * 8.7 + uz * 4.9) * Math.sin(uy * 6.3 + ux * 2.7) > 0.62) tmp.multiplyScalar(0.55);
    data.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  geo.computeVertexNormals();
  return geo;
}

// ---------- Piezas comunes ----------
function tailFin(o, L, H, c) {
  const x = -L * 0.46;
  switch (o.tail) {
    case 'luna':   // media luna de los grandes pelágicos
      return flat([[x, H * 0.06], [x - L * 0.24, H * 0.78], [x - L * 0.1, 0], [x - L * 0.24, -H * 0.78], [x, -H * 0.06]], c);
    case 'fan':    // abanico redondeado
      return flat([[x, H * 0.14], [x - L * 0.18, H * 0.52], [x - L * 0.22, 0], [x - L * 0.18, -H * 0.52], [x, -H * 0.14]], c);
    case 'round':  // cola redonda de los peces de roca
      return flat([[x, H * 0.2], [x - L * 0.14, H * 0.44], [x - L * 0.17, 0], [x - L * 0.14, -H * 0.44], [x, -H * 0.2]], c);
    default:       // ahorquillada
      return flat([[x, H * 0.1], [x - L * 0.3, H * 0.62], [x - L * 0.17, 0], [x - L * 0.3, -H * 0.62], [x, -H * 0.1]], c);
  }
}

function dorsalFins(o, L, H, c) {
  if (o.sail) {
    // Vela del pez vela o dorsal alta del Marlín
    return [flat([
      [L * 0.28, H * 0.34], [L * 0.12, H * (0.6 + o.sail)],
      [-L * 0.26, H * (0.45 + o.sail * 0.6)], [-L * 0.34, H * 0.28],
    ], c)];
  }
  if (o.ribbonDorsal) {
    // Dorsal de la lampuga: de la cabeza a la cola
    return [flat([
      [L * 0.36, H * 0.4], [L * 0.3, H * 0.85], [-L * 0.4, H * 0.72], [-L * 0.46, H * 0.3],
    ], c)];
  }
  if (o.spines) {
    // Dorsal espinosa (escorpión, araña, gallineta)
    const fins = [];
    for (let k = 0; k < 4; k++) {
      const fx = L * (0.18 - k * 0.13);
      fins.push(flat([[fx + L * 0.05, H * 0.3], [fx, H * (0.7 + (k % 2) * 0.12)], [fx - L * 0.06, H * 0.28]], c));
    }
    return fins;
  }
  if (o.trigger) {
    // Ballesta: gatillo delante, dorsal blanda detrás
    return [
      flat([[L * 0.16, H * 0.35], [L * 0.1, H * 0.95], [L * 0.02, H * 0.32]], c),
      flat([[-L * 0.16, H * 0.3], [-L * 0.24, H * 0.6], [-L * 0.32, H * 0.26]], c),
    ];
  }
  if (o.crown) {
    // La corona del Rey
    const fins = [];
    for (let k = 0; k < 5; k++) {
      const fx = L * (0.22 - k * 0.12);
      fins.push(flat([[fx + L * 0.04, H * 0.32], [fx, H * (0.95 - Math.abs(k - 2) * 0.12)], [fx - L * 0.04, H * 0.3]], c));
    }
    return fins;
  }
  return [flat([[L * 0.15, H * 0.42], [-L * 0.02, H * 0.78], [-L * 0.24, H * 0.3]], c)];
}

function analFin(L, H, c) {
  return flat([[-L * 0.08, -H * 0.38], [-L * 0.24, -H * 0.66], [-L * 0.28, -H * 0.22]], c);
}

function pectorals(o, L, H, W, c) {
  const pecs = [];
  for (const side of [-1, 1]) {
    if (o.wings) {
      // Alas horizontales (pez volador, quimera)
      const w = flat([[L * 0.12, 0], [-L * 0.34, L * 0.2], [-L * 0.3, -L * 0.05]], c);
      w.rotateX(side * Math.PI / 2);
      w.translate(L * 0.06, -H * 0.06, side * W * 0.42);
      pecs.push(w);
      continue;
    }
    const s = o.bigPec ? 1.5 : 1;
    const pec = flat([[0, 0], [-L * 0.2 * s, -H * 0.3 * s], [-L * 0.14 * s, H * 0.02]], c);
    pec.rotateY(side * 0.45);
    pec.translate(L * 0.14, -H * 0.08, side * W * 0.5);
    pecs.push(pec);
  }
  return pecs;
}

function eyes(o, L, H, W) {
  const parts = [];
  const er = (o.bigEye ? 1.55 : 1) * Math.min(1.25, Math.max(0.6, L * 0.55));
  const ex = o.bill ? L * 0.12 : L * 0.32;
  for (const side of [-1, 1]) {
    const eyeZ = side * W * 0.38;
    for (const [r, dz, color] of [[0.052 * er, 0, 0xf2f0e0], [0.032 * er, 0.033, 0x101418], [0.01 * er, 0.062, 0xffffff]]) {
      const eye = new THREE.SphereGeometry(r, 8, 6);
      eye.translate(ex, H * 0.1, eyeZ + side * dz);
      parts.push(paint(eye, color));
    }
  }
  return parts;
}

// Barbillas, aletillas, rostrum, sierra, caña del rape y colmillos del dragón
function extras(o, sp, L, H, W) {
  const parts = [];
  const c = sp.fin;
  if (o.barbels) {
    for (let k = 0; k < o.barbels; k++) {
      const b = new THREE.CylinderGeometry(0.006, 0.012, H * 0.55, 5);
      b.rotateZ(0.5 - k * 0.22);
      b.translate(L * (0.4 - k * 0.05), -H * 0.28, (k - (o.barbels - 1) / 2) * W * 0.12);
      parts.push(paint(b, c));
    }
  }
  if (o.finlets) {
    for (const side of [1, -1]) {
      for (let k = 0; k < 3; k++) {
        const fx = -L * (0.06 + k * 0.11);
        const fy = side * H * (0.34 - k * 0.04);
        parts.push(flat([[fx, fy], [fx - L * 0.05, fy + side * H * 0.16], [fx - L * 0.09, fy * 0.9]], c));
      }
    }
  }
  if (o.spear) {
    const s = new THREE.ConeGeometry(H * 0.08, L * 0.42, 8);
    s.rotateZ(-Math.PI / 2);
    s.translate(L * 0.5 + L * 0.2, H * 0.06, 0);
    parts.push(paint(s, c));
  }
  if (o.saw) {
    const blade = new THREE.BoxGeometry(L * 0.44, H * 0.05, W * 0.16);
    blade.translate(L * 0.5 + L * 0.2, 0, 0);
    parts.push(paint(blade, sp.color));
    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const tx = L * 0.52 + k * L * 0.06;
        const tooth = flat([[tx, 0], [tx + L * 0.015, W * 0.14], [tx + L * 0.045, 0]], c);
        tooth.rotateX(side * Math.PI / 2);
        parts.push(tooth);
      }
    }
  }
  if (o.angler) {
    // Caña con farolillo y boca enorme y oscura
    const rod = new THREE.CylinderGeometry(0.007, 0.011, H * 0.7, 5);
    rod.rotateZ(-0.9);
    rod.translate(L * 0.34, H * 0.62, 0);
    parts.push(paint(rod, c));
    const bulb = new THREE.SphereGeometry(0.05, 8, 6);
    bulb.translate(L * 0.5, H * 0.86, 0);
    parts.push(paint(bulb, 0xc8ffe8));
    const mouth = new THREE.SphereGeometry(1, 10, 8);
    mouth.scale(L * 0.16, H * 0.22, W * 0.3);
    mouth.translate(L * 0.4, -H * 0.05, 0);
    parts.push(paint(mouth, 0x140d14));
  }
  if (o.dragon) {
    for (let k = 0; k < 4; k++) {
      const f = new THREE.ConeGeometry(0.012, 0.06, 4);
      f.rotateX(Math.PI);
      f.translate(L * (0.42 - k * 0.05), -H * 0.28, (k % 2 ? 1 : -1) * W * 0.1);
      parts.push(paint(f, 0xf4f8fa));
    }
    for (let k = 0; k < 5; k++) {
      const d = new THREE.SphereGeometry(0.02, 6, 5);
      d.translate(L * (0.3 - k * 0.14), -H * 0.32, 0);
      parts.push(paint(d, 0x8fffd8));
    }
  }
  return parts;
}

// ---------- Constructores especiales ----------
// Anguilas: tubo largo con aleta continua (o cresta, el pez remo)
function buildEel(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, o)];
  if (o.crestFin) {
    parts.push(flat([
      [L * 0.4, H * 0.35], [L * 0.34, H * 1.6], [-L * 0.44, H * 1.2], [-L * 0.5, H * 0.18],
    ], sp.fin));
  } else {
    parts.push(flat([
      [L * 0.08, H * 0.4], [-L * 0.16, H * 0.55], [-L * 0.4, H * 0.42],
      [-L * 0.6, H * 0.12], [-L * 0.62, 0], [-L * 0.6, -H * 0.12],
      [-L * 0.4, -H * 0.4], [-L * 0.16, -H * 0.5], [L * 0.02, -H * 0.36],
    ], sp.fin));
  }
  if (!o.noPecs) parts.push(...pectorals({}, L, H, W, sp.fin));
  parts.push(...eyes(o, L, H, W));
  return finalize(sp, parts);
}

// Tiburones (y el pez sierra): dorsal alta, cola heterocerca
function buildShark(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, { blunt: true })];
  parts.push(flat([[L * 0.06, H * 0.38], [-L * 0.02, H * 1.1], [-L * 0.16, H * 0.34]], sp.fin));
  parts.push(flat([[-L * 0.26, H * 0.3], [-L * 0.32, H * 0.55], [-L * 0.4, H * 0.26]], sp.fin));
  const x = -L * 0.46;
  parts.push(flat([[x, H * 0.1], [x - L * 0.26, H * 0.62], [x - L * 0.1, H * 0.06], [x - L * 0.2, -H * 0.34], [x, -H * 0.08]], sp.fin));
  parts.push(flat([[-L * 0.24, -H * 0.34], [-L * 0.34, -H * 0.6], [-L * 0.4, -H * 0.28]], sp.fin));
  for (const side of [-1, 1]) {
    const pec = flat([[0, 0], [-L * 0.26, -H * 0.5], [-L * 0.12, H * 0.02]], sp.fin);
    pec.rotateY(side * 0.5);
    pec.translate(L * 0.16, -H * 0.14, side * W * 0.46);
    parts.push(pec);
  }
  parts.push(...extras(o, sp, L, H, W));   // la sierra, si la hay
  parts.push(...eyes({}, L, H, W));
  return finalize(sp, parts);
}

// Planos: raya y platija, con los dos ojos encima
function buildFlatfish(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const ray = !!o.ray;
  const parts = [bodyGeometry(sp, {})];
  const wing = flat(ray ? [
    [L * 0.3, 0], [0, W * 0.75], [-L * 0.4, W * 0.4], [-L * 0.48, 0],
    [-L * 0.4, -W * 0.4], [0, -W * 0.75],
  ] : [
    [L * 0.32, 0], [L * 0.05, W * 0.66], [-L * 0.28, W * 0.52], [-L * 0.46, W * 0.12],
    [-L * 0.46, -W * 0.12], [-L * 0.28, -W * 0.52], [L * 0.05, -W * 0.66],
  ], sp.color);
  wing.rotateX(-Math.PI / 2);
  parts.push(wing);
  if (ray) {
    // Látigo con aguja y clavo en el lomo
    const whip = new THREE.CylinderGeometry(0.012, 0.04, L * 1.1, 6);
    whip.rotateZ(Math.PI / 2);
    whip.translate(-L * 1.0, 0, 0);
    parts.push(paint(whip, sp.fin));
    const barb = new THREE.ConeGeometry(0.022, 0.14, 5);
    barb.rotateZ(Math.PI / 2 + 0.6);
    barb.translate(-L * 0.72, 0.06, 0);
    parts.push(paint(barb, 0x4a3a2a));
    const thorn = new THREE.ConeGeometry(0.025, 0.1, 5);
    thorn.translate(-L * 0.05, H * 0.5 + 0.05, 0);
    parts.push(paint(thorn, sp.fin));
  } else {
    parts.push(tailFin({}, L, H, sp.fin));
  }
  const off = ray ? 0.07 : 0.05;
  for (const s of [-1, 1]) {
    const w = paint(new THREE.SphereGeometry(0.038, 8, 6), 0xf2f0e0);
    w.translate(L * 0.2, H * 0.5 + 0.02, s * off);
    const b = paint(new THREE.SphereGeometry(0.022, 8, 6), 0x101418);
    b.translate(L * 0.2, H * 0.5 + 0.045, s * off);
    parts.push(w, b);
  }
  return finalize(sp, parts);
}

// Calamar: manto, aletas traseras, cabeza y ocho tentáculos
function buildSquid(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [];
  const mantle = new THREE.CylinderGeometry(W * 0.48, W * 0.06, L * 0.6, 14);
  mantle.rotateZ(-Math.PI / 2);
  mantle.translate(-L * 0.12, 0, 0);
  parts.push(paint(mantle, sp.color));
  const fTop = flat([[-L * 0.26, 0], [-L * 0.48, H * 0.6], [-L * 0.55, 0]], sp.fin);
  parts.push(fTop);
  const fBot = flat([[-L * 0.26, 0], [-L * 0.48, H * 0.6], [-L * 0.55, 0]], sp.fin);
  fBot.rotateX(Math.PI);
  parts.push(fBot);
  const head = new THREE.SphereGeometry(W * 0.42, 12, 10);
  head.scale(1.1, 0.9, 1);
  head.translate(L * 0.24, 0, 0);
  parts.push(paint(head, sp.color));
  for (const side of [-1, 1]) {
    for (const [r, dz, color] of [[0.05, 0, 0xf2f0e0], [0.032, 0.028, 0x101418]]) {
      const e = new THREE.SphereGeometry(r, 8, 6);
      e.translate(L * 0.26, H * 0.05, side * W * 0.36 + side * dz);
      parts.push(paint(e, color));
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const t = new THREE.CylinderGeometry(W * 0.035, W * 0.05, L * 0.34, 5);
    t.rotateZ(-Math.PI / 2);
    t.translate(L * 0.42 + L * 0.17, Math.sin(a) * W * 0.2, Math.cos(a) * W * 0.2);
    parts.push(paint(t, sp.fin));
  }
  return finalize(sp, parts);
}

// Pez luna: un disco sin cola, con dorsal y anal redondeadas
function buildMola(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, { mola: true })];
  parts.push(flat([[L * 0.05, H * 0.28], [-L * 0.18, H * 0.6], [-L * 0.44, H * 0.34], [-L * 0.4, H * 0.06]], sp.fin));
  parts.push(flat([[L * 0.05, -H * 0.28], [-L * 0.18, -H * 0.6], [-L * 0.44, -H * 0.34], [-L * 0.4, -H * 0.06]], sp.fin));
  parts.push(...eyes({ bigEye: true }, L, H, W));
  const mouth = paint(new THREE.SphereGeometry(0.04, 8, 6), 0x2a3a44);
  mouth.translate(L * 0.46, 0, 0);
  parts.push(mouth);
  return finalize(sp, parts);
}

// Quimera: cabezota, alas y cola en látigo
function buildChimera(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, { blunt: true, rattail: true })];
  parts.push(...pectorals({ wings: true }, L, H, W, sp.fin));
  parts.push(flat([[L * 0.22, H * 0.4], [L * 0.1, H * 0.95], [-L * 0.05, H * 0.5], [-L * 0.3, H * 0.32]], sp.fin));
  const whip = new THREE.CylinderGeometry(0.01, 0.03, L * 0.7, 6);
  whip.rotateZ(Math.PI / 2);
  whip.translate(-L * 0.82, 0, 0);
  parts.push(paint(whip, sp.fin));
  parts.push(...eyes({ bigEye: true }, L, H, W));
  return finalize(sp, parts);
}

// ---------- Ensamblaje ----------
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
  if (!o.noTail) parts.push(tailFin(o, L, H, sp.fin));
  parts.push(...dorsalFins(o, L, H, sp.fin));
  parts.push(analFin(L, H, sp.fin));
  if (!o.noPecs) parts.push(...pectorals(o, L, H, W, sp.fin));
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