import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  SPECIES, BAITS, RARITY_BIAS, FAVOUR_MULT, COLLECTION_PITY, WINDOWS, inWindow,
  speciesZone, isAvailable,
} from './config.js';
import { paint } from './geometry.js';

// ---------- Modelos de pez ----------
// Geometría anatómica en una sola malla fusionada con colores de vértice por especie.
// Orientación fija para catch.js y wildlife.js: morro +X, cola -X, lomo +Y, vientre -Y, ancho ±Z.
const cache = new Map();
const bodyMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 88, specular: 0x8fb0c4, side: THREE.DoubleSide,
});
const legendMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 78, specular: 0xffe49e,
  emissive: 0xffc83b, emissiveIntensity: 0.42, side: THREE.DoubleSide,
});
// Un pez verde no es una planta: que el viento no lo deforme (ver scene/detail.js)
bodyMat.userData.still = true;
legendMat.userData.still = true;

const ss = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const _cTmp = new THREE.Color();
const _cTmp2 = new THREE.Color();
const _cTmp3 = new THREE.Color();

// Garantiza atributos completos antes de fusionar con mergeGeometries
function finalizeGeo(geo, hex = null) {
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (hex !== null) {
    const c = _cTmp.set(hex);
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      data[i * 3] = c.r;
      data[i * 3 + 1] = c.g;
      data[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  } else if (!geo.attributes.color) {
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  if (!geo.index) {
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

// Aleta esculpida con relieve de radios y degradado raíz → punta → borde
function sculptFin({
  uSegs = 4, vSegs = 6,
  curveFn,
  rootColor, tipColor, edgeColor = null,
  rays = 7, rayAmp = 0.008, rayContrast = 0.14,
}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);
  const cRoot = new THREE.Color(rootColor);
  const cTip = new THREE.Color(tipColor);
  const cEdge = edgeColor !== null ? new THREE.Color(edgeColor) : null;

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const idx = iv * cols + iu;
      const pt = curveFn(u, v);
      const wave = Math.sin(v * rays * Math.PI * 2);
      const zOff = wave * rayAmp * (0.25 + 0.75 * u);
      pos[idx * 3] = pt[0];
      pos[idx * 3 + 1] = pt[1];
      pos[idx * 3 + 2] = pt[2] + zOff;
      uv[idx * 2] = u;
      uv[idx * 2 + 1] = v;

      _cTmp.copy(cRoot).lerp(cTip, Math.pow(u, 0.85));
      if (cEdge && u > 0.76) {
        _cTmp.lerp(cEdge, ss(u, 0.76, 1));
      }
      const rayShade = 1 + wave * rayContrast * (0.3 + 0.7 * u);
      col[idx * 3] = clamp(_cTmp.r * rayShade, 0, 1);
      col[idx * 3 + 1] = clamp(_cTmp.g * rayShade, 0, 1);
      col[idx * 3 + 2] = clamp(_cTmp.b * rayShade, 0, 1);
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Aleta plana auxiliar (para aletillas pequeñas o detalles menores)
function flat(points, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return finalizeGeo(paint(new THREE.ShapeGeometry(shape), color));
}

// ---------- Perfiles de las 60 especies ----------
const PROFILE = {
  // Orilla (24)
  anchoa:    { silverBand: true, eyeTone: 'silver' },
  sargo:     { deep: true, bars: 6, tailBand: true },
  lubina:    { doubleDorsal: true, eyeTone: 'gold', blueBack: 0.14 },
  caballa:   { stripes: true, finlets: true, tail: 'luna', blueBack: 0.25 },
  salmonete: { barbels: 2, blunt: true, doubleDorsal: true, redFlush: 0.22 },
  sardina:   { silverBand: true, blueBack: 0.2, eyeTone: 'silver' },
  boga:      { silverBand: true, sideStripes: true },
  platija:   { flatfish: true },
  faneca:    { barbels: 3, shoulderSpot: true, tailBand: true, deep: true },
  aguja:     { bill: 0.92, silverBand: true, blueBack: 0.22 },
  corvina:   { hump: 0.36, doubleDorsal: true, eyeTone: 'gold' },
  escorpion: { tail: 'fan', spines: true, bigPec: true, spots: true, redFlush: 0.2 },
  pezarana:  { tail: 'fan', spines: true, jaw: true, eyeTone: 'gold' },
  raya:      { ray: true },
  mujol:     { blunt: true, doubleDorsal: true, sideStripes: true },
  chopa:     { sideStripes: true, deep: true, goldStripes: true },
  doncella:  { tail: 'fan', ribbonDorsal: true, redFlush: 0.2, blueBack: 0.24 },
  herrera:   { bars: 7, tailSpot: 0xf2c84b },
  pejerrey:  { silverBand: true, doubleDorsal: true, blueBack: 0.18 },
  ballesta:  { tail: 'fan', trigger: true, deep: true, eyeTone: 'gold' },
  palometa:  { deep: true, tail: 'luna', silverBand: true },
  anjova:    { jaw: true, doubleDorsal: true, eyeTone: 'gold' },
  espoton:   { jaw: true, silverBand: true, doubleDorsal: true, eyeTone: 'gold' },
  denton:    { hump: 0.34, jaw: true, deep: true, eyeTone: 'gold', blueBack: 0.16 },
  // Mar Abierto (24)
  melva:     { tail: 'luna', finlets: true, stripes: true, blueBack: 0.24 },
  lampuga:   { crest: true, ribbonDorsal: true, ribbonAnal: true, blueBack: 0.32, eyeTone: 'gold' },
  jurel:     { doubleDorsal: true, finlets: true, shoulderSpot: true, scutes: true },
  pezvuelo:  { wings: true, blueBack: 0.26 },
  dorada:    { deep: true, goldBrow: true, shoulderSpot: true, tailBand: true },
  bonito:    { tail: 'luna', finlets: true, stripes: true, blueBack: 0.24 },
  congrio:   { eel: true },
  calamar:   { squid: true },
  bacalao:   { barbels: 1, blunt: true, doubleDorsal: true, spots: true },
  sierra:    { shark: true, saw: true },
  barracuda: { jaw: true, bars: 7, doubleDorsal: true, eyeTone: 'gold' },
  serviola:  { hump: 0.32, eyeStripe: true, yellowTail: true, tail: 'luna' },
  emperador: { eel: true, crestFin: true, silverBand: true },
  pezvela:   { tail: 'luna', sail: 1.75, spear: true, blueBack: 0.38, finlets: true },
  pampano:   { deep: true, tail: 'luna', silverBand: true },
  breca:     { deep: true, redFlush: 0.22, bigEye: true },
  besugo:    { deep: true, shoulderSpot: true, redFlush: 0.18, bigEye: true },
  chicharro: { doubleDorsal: true, finlets: true, shoulderSpot: true, scutes: true },
  pargo:     { deep: true, hump: 0.3, redFlush: 0.26, eyeTone: 'gold' },
  sama:      { deep: true, hump: 0.28, redFlush: 0.2 },
  gallineta: { tail: 'round', spines: true, bigPec: true, spots: true, redFlush: 0.25 },
  alfonsino: { bigEye: true, deep: true, redFlush: 0.3, eyeTone: 'crystal' },
  morena:    { eel: true, spots: true, noPecs: true, fangs: true, eyeTone: 'gold' },
  gatuzo:    { shark: true, spots: true },
  // Abismo (11)
  abadejo:   { doubleDorsal: true, blunt: true, jaw: true },
  granadero: { rattail: true, bigEye: true, blunt: true, noTail: true, eyeTone: 'crystal' },
  atun:      { tail: 'luna', finlets: true, blueBack: 0.32, yellowTail: true, scutes: true },
  mero:      { tail: 'round', jaw: true, spots: true, deep: true, eyeTone: 'gold' },
  rape:      { angler: true, blunt: true, spots: true, bigPec: true, tail: 'fan', eyeTone: 'crystal' },
  sable:     { eel: true, jaw: true, fangs: true, silverBand: true, eyeTone: 'crystal' },
  quimera:   { chimera: true },
  pezdragon: { dragon: true, jaw: true, bigEye: true, eyeTone: 'crystal' },
  pezluna:   { mola: true },
  marlin:    { tail: 'luna', sail: 1.05, spear: true, blueBack: 0.34, bars: 8, finlets: true },
  tiburon:   { shark: true },
  // Leyenda (1)
  rey:       { tail: 'luna', crown: true, finlets: true, deep: true, goldenKing: true, eyeTone: 'gold', scutes: true },
};

// ---------- Funciones anatómicas compartidas ----------
// Garantiza que cuerpo, ojos, agallas y pectorales compartan exactamente la misma superficie.
function eelWaveZ(ux, L, o) {
  if (!o.eel) return 0;
  const amp = o.crestFin ? L * 0.055 : L * 0.068;
  const env = ss(0.75 - ux, 0, 1.35);
  return Math.sin((ux - 0.15) * 4.4) * amp * env;
}

function profileAt(ux, o = {}) {
  let ty, tz;
  if (o.eel) {
    // Cuerpo cintiforme/anguiliforme que adelgaza progresivamente hacia la cola
    const t = ux < -0.1 ? clamp(1 + 0.88 * (ux + 0.1), 0.08, 1) : 1 - 0.18 * Math.pow(Math.max(0, ux), 2.2);
    ty = t;
    tz = o.crestFin ? t * 0.62 : t * (ux > 0.35 ? 1.02 : 0.86);
  } else if (o.mola) {
    const t = Math.max(0.24, 1 - 0.24 * ux * ux);
    ty = t * (ux < -0.35 ? 0.92 + 0.12 * Math.sin(ux * 10) : 1);
    tz = t * 0.9;
  } else if (o.rattail) {
    const head = ux > 0 ? 1 - 0.12 * ux * ux : Math.max(0.05, Math.pow(1 + ux, 1.65));
    ty = head;
    tz = head;
  } else if (o.angler) {
    // Cabeza ancha, chata y pesada; cuerpo posterior corto y estrecho
    const wBoost = ux > -0.15 ? 1 + 0.56 * ss(ux, -0.15, 0.72) : Math.max(0.16, 1 + 0.8 * (ux + 0.15));
    const hShape = ux > 0.15 ? 0.92 - 0.22 * (ux - 0.15) : Math.max(0.18, 1 + 0.68 * (ux - 0.15));
    ty = hShape;
    tz = wBoost;
  } else {
    // Fusiforme hidrodinámico con pedúnculo caudal estrecho y hombros firmes
    const backCurve = ux < 0
      ? Math.max(0.17, 1 - Math.pow(-ux, 1.55) * 0.83)
      : 1 - Math.pow(ux, o.blunt ? 2.5 : 2.05) * (o.blunt ? 0.14 : 0.24);
    const pedunclePinch = 1 - 0.12 * Math.exp(-Math.pow((ux + 0.78) / 0.18, 2));
    const tailFlare = 1 + 0.18 * ss(-ux, 0.86, 1.0);
    ty = backCurve * (o.deep ? 1.06 : 1) * (ux < -0.5 ? pedunclePinch * tailFlare : 1);
    const widthCurve = ux < 0
      ? Math.max(0.12, 1 - Math.pow(-ux, 1.4) * 0.88)
      : 1 - Math.pow(ux, o.blunt ? 2.3 : 1.9) * (o.blunt ? 0.16 : 0.28);
    tz = widthCurve * (1 + 0.1 * Math.exp(-Math.pow((ux - 0.28) / 0.34, 2)));
  }

  // Morro fino integrado (pez aguja)
  if (o.bill && ux > 0.12) {
    const b = (ux - 0.12) / 0.88;
    const shrink = 1 - b * 0.89;
    ty *= shrink;
    tz *= shrink;
  }

  // Relieve dorsal / frente de lampuga
  let dy = 0;
  if (o.hump) dy += o.hump * 0.14 * Math.max(0, 1 - Math.abs(ux - 0.08) * 1.15);
  if (o.crest && ux > -0.05) dy += 0.24 * ss(ux, -0.05, 0.72) * (1 - 0.2 * ss(ux, 0.88, 1));
  // Leve estrechamiento dorsal por detrás de la cabeza en tiburones/depredadores
  if (o.shark && ux > 0.5) ty *= 0.92 - 0.18 * (ux - 0.5);

  return { ty: Math.max(0.05, ty), tz: Math.max(0.05, tz), dy };
}

// Coordenada Z de la piel exacta en (ux, uy) para pegar ojos y pectorales sin que floten
function surfaceZ(ux, uy, L, H, W, o) {
  const { tz } = profileAt(ux, o);
  const r2 = Math.max(0, 1 - ux * ux - uy * uy);
  const uz = Math.sqrt(r2);
  return uz * 0.5 * W * tz + eelWaveZ(ux, L, o);
}

function finalize(sp, parts) {
  const clean = parts.map((p) => finalizeGeo(p));
  return {
    geometry: mergeGeometries(clean, false),
    material: sp.legend ? legendMat : bodyMat,
  };
}

// ---------- Cuerpo esculpido con agallas, línea lateral, escamas y marcas ----------
function bodyGeometry(sp, o = {}) {
  const L = sp.len, H = sp.height, W = sp.width;
  const segU = o.eel ? 36 : 32;
  const segV = o.eel ? 16 : 22;
  const geo = new THREE.SphereGeometry(0.5, segU, segV);
  const p = geo.attributes.position;

  const cBody = new THREE.Color(sp.color);
  const cBack = cBody.clone().multiplyScalar(0.46);
  if (o.blueBack) cBack.lerp(_cTmp2.set(0x164488), o.blueBack);
  if (o.redFlush) cBack.lerp(_cTmp2.set(0x9a2a24), o.redFlush);
  if (o.goldenKing) cBack.set(0x9a5c0e);

  const cBelly = new THREE.Color(sp.belly);
  if (o.goldenKing) cBelly.set(0xfff1c4);

  const cGill = cBack.clone().multiplyScalar(0.42);
  const cSilver = new THREE.Color(0xeef6fb);
  const cGold = new THREE.Color(0xf6cf55);
  const cDark = new THREE.Color(0x181c22);
  const tmp = new THREE.Color();
  const data = new Float32Array(p.count * 3);

  for (let i = 0; i < p.count; i++) {
    const ux = clamp(p.getX(i) * 2, -1, 1);  // -1 cola, +1 morro
    const uy = clamp(p.getY(i) * 2, -1, 1);  // -1 vientre, +1 lomo
    const uz = clamp(p.getZ(i) * 2, -1, 1);

    const { ty, tz, dy } = profileAt(ux, o);
    let x = ux * 0.5 * L;
    if (o.bill && ux > 0.12) x += (ux - 0.12) * 0.48 * L * o.bill;

    let y = uy * 0.5 * H * ty;
    if (uy > 0) y += uy * dy * H;
    // Mandíbula inferior saliente en depredadores
    if (o.jaw && ux > 0.52 && uy < 0.05) {
      x += (ux - 0.52) * 0.15 * L * (1 - Math.abs(uy + 0.25));
    }
    // Pequeña hendidura de labios en el morro
    const mouthCut = !o.bill && ux > 0.85 && Math.abs(uy + 0.08) < 0.12 ? 0.012 * L : 0;
    x -= mouthCut;

    // Quilla lateral / escudetes junto a la cola (jurel, chicharro, atún, rey)
    let scuteOut = 0;
    if (o.scutes && ux < -0.35 && ux > -0.88 && Math.abs(uy) < 0.2) {
      scuteOut = Math.sign(uz) * W * 0.055 * (1 - Math.abs(uy) / 0.2) * Math.sin(((ux + 0.88) / 0.53) * Math.PI);
    }

    const z = uz * 0.5 * W * tz + eelWaveZ(ux, L, o) + scuteOut;
    p.setXYZ(i, x, y, z);

    // ----- Pintado anatómico -----
    // Contrasombreado natural: lomo oscuro, flanco de color, vientre nacarado
    tmp.copy(cBody)
      .lerp(cBelly, 1 - ss(uy, -0.46, 0.08))
      .lerp(cBack, ss(uy, 0.18, 0.78));

    // Brillo microscópico de escamas en diamante sobre los flancos
    if (!o.eel && !o.shark && Math.abs(uz) > 0.18 && uy > -0.5 && uy < 0.65 && ux > -0.8 && ux < 0.45) {
      const s1 = Math.sin((ux * 26 + uy * 10) * Math.PI * 0.5);
      const s2 = Math.sin((ux * 26 - uy * 10) * Math.PI * 0.5);
      const scaleRim = Math.max(0, s1 * s2);
      tmp.multiplyScalar(0.95 + scaleRim * 0.09);
    }

    // Banda plateada lateral (anchoa, sardina, pejerrey, aguja, remo, sable...)
    if (o.silverBand && Math.abs(uy - 0.02) < 0.22) {
      const k = 1 - Math.abs(uy - 0.02) / 0.22;
      tmp.lerp(cSilver, k * (o.eel ? 0.55 : 0.44));
    }

    // Línea lateral suave desde la agalla hasta el pedúnculo caudal
    if (!o.mola && !o.bill && ux > -0.9 && ux < 0.36) {
      const latY = 0.12 * Math.sin((ux + 0.2) * 1.9) + 0.06;
      const dist = Math.abs(uy - latY);
      if (dist < 0.042) {
        tmp.lerp(o.scutes ? cGold : cBack, (1 - dist / 0.042) * (o.scutes ? 0.42 : 0.24));
      }
    }

    // Opérculo / hendidura branquial (o 5 agallas en tiburón)
    if (o.shark) {
      for (let g = 0; g < 5; g++) {
        const gx = 0.38 - g * 0.055;
        const dx = ux - gx + 0.06 * uy * uy;
        if (Math.abs(dx) < 0.011 && uy > -0.34 && uy < 0.22 && Math.abs(uz) > 0.35) {
          tmp.lerp(cDark, 0.72);
        }
      }
    } else if (!o.mola && !o.bill && ux > 0.1 && ux < 0.56) {
      const arcX = 0.36 - 0.14 * uy * uy;
      const dg = ux - arcX;
      if (uy > -0.48 && uy < 0.42 && Math.abs(uz) > 0.3) {
        if (Math.abs(dg) < 0.024) {
          tmp.lerp(cGill, (1 - Math.abs(dg) / 0.024) * 0.62);
        } else if (dg > 0.024 && dg < 0.058) {
          tmp.lerp(cBelly, (1 - (dg - 0.024) / 0.034) * 0.16);
        }
      }
    }

    // Boca / labios oscurecidos para dar expresión a la cara
    if (!o.bill && ux > 0.84 && Math.abs(uy + 0.08) < 0.11 && Math.abs(uz) < 0.55) {
      tmp.lerp(cDark, ss(ux, 0.84, 0.96) * 0.65);
    }

    // Marcas características por especie
    if (o.goldBrow && ux > 0.48 && ux < 0.74 && uy > 0.14 && uy < 0.46) {
      tmp.lerp(cGold, 0.72 * (1 - Math.abs(ux - 0.61) / 0.14));
    }
    if (o.eyeStripe && Math.abs((ux - 0.42) + (uy - 0.16) * 1.15) < 0.085 && uy > -0.1 && uy < 0.75) {
      tmp.lerp(cDark, 0.48);
    }
    if (o.stripes && uy > 0.04 && Math.sin(ux * 18 + Math.sin(uy * 4.5) * 1.4) > 0.35) {
      tmp.multiplyScalar(0.62);
    }
    if (o.sideStripes && Math.abs(uy) < 0.52 && Math.sin(uy * 21) > 0.68) {
      tmp.lerp(o.goldStripes ? cGold : cBack, 0.34);
    }
    if (o.bars && ux > -0.7 && ux < 0.32 && uy > -0.35 && Math.sin(ux * o.bars * 3.1) > 0.42) {
      tmp.multiplyScalar(0.66);
    }
    if (o.tailBand && ux < -0.66 && ux > -0.88) {
      const k = 1 - Math.abs(ux + 0.77) / 0.11;
      tmp.lerp(cDark, k * 0.58);
    }
    if (o.tailSpot && ux < -0.58 && ux > -0.84 && Math.abs(uy) < 0.36) {
      tmp.lerp(_cTmp3.set(o.tailSpot), 0.7);
    }
    if (o.shoulderSpot) {
      const dSpot = Math.hypot((ux - 0.17) / 0.1, (uy - 0.14) / 0.16);
      if (dSpot < 1 && Math.abs(uz) > 0.28) {
        tmp.lerp(cDark, (1 - dSpot) * 0.76);
      }
    }
    if (o.spots && Math.sin(ux * 9.8 + uz * 5.2) * Math.sin(uy * 7.2 + ux * 3.1) > 0.56) {
      tmp.multiplyScalar(0.52);
    }
    if (o.suture && ux > 0.35 && ux < 0.92 && Math.abs(uy - 0.14 * Math.sin(ux * 6)) < 0.038 && Math.abs(uz) > 0.25) {
      tmp.lerp(cDark, 0.55);
    }
    if (o.goldenKing) {
      const sheen = 0.5 + 0.5 * Math.sin(ux * 10 + uy * 4);
      tmp.lerp(cGold, 0.25 + sheen * 0.2);
    }

    data[i * 3] = clamp(tmp.r, 0, 1);
    data[i * 3 + 1] = clamp(tmp.g, 0, 1);
    data[i * 3 + 2] = clamp(tmp.b, 0, 1);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  geo.computeVertexNormals();
  return finalizeGeo(geo);
}

// ---------- Aletas esculpidas ----------
function finColors(sp, o) {
  const cFin = new THREE.Color(sp.fin);
  const cRoot = cFin.clone().lerp(new THREE.Color(sp.color), 0.45).multiplyScalar(0.8);
  const cTip = cFin.clone().lerp(new THREE.Color(0xffffff), 0.22);
  let cEdge = cFin.clone().multiplyScalar(0.58);
  if (o.yellowTail) {
    cTip.set(0xf5cf52);
    cEdge.set(0xd99b26);
  }
  if (o.goldenKing) {
    cRoot.set(0xc97b18);
    cTip.set(0xff6b2e);
    cEdge.set(0xffe066);
  }
  return { cRoot, cTip, cEdge };
}

function tailFin(o, sp, L, H) {
  const xBase = -L * 0.45;
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.tail === 'luna') {
    const span = H * 0.86;
    const reach = L * 0.28;
    return sculptFin({
      uSegs: 4, vSegs: 10,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 9, rayAmp: H * 0.018,
      curveFn: (u, v) => {
        const s = v * 2 - 1; // -1 abajo, +1 arriba
        const absS = Math.abs(s);
        const y0 = s * H * 0.09;
        const y1 = s * span * (0.94 + 0.06 * Math.sin(absS * Math.PI));
        const x1 = xBase - reach * (0.34 + 0.72 * Math.pow(absS, 1.35));
        const x = THREE.MathUtils.lerp(xBase, x1, u);
        const y = THREE.MathUtils.lerp(y0, y1, u * (0.92 + 0.08 * u));
        return [x, y, 0];
      },
    });
  }

  if (o.tail === 'fan') {
    return sculptFin({
      uSegs: 4, vSegs: 8,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 8, rayAmp: H * 0.016,
      curveFn: (u, v) => {
        const s = v * 2 - 1;
        const curveOut = Math.sqrt(Math.max(0, 1 - s * s * 0.42));
        const x1 = xBase - L * 0.25 * curveOut;
        const y0 = s * H * 0.14;
        const y1 = s * H * 0.58;
        return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
      },
    });
  }

  if (o.tail === 'round') {
    return sculptFin({
      uSegs: 4, vSegs: 8,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 7, rayAmp: H * 0.016,
      curveFn: (u, v) => {
        const s = v * 2 - 1;
        const curveOut = Math.cos(s * 1.15);
        const x1 = xBase - L * 0.2 * (0.62 + 0.38 * curveOut);
        const y0 = s * H * 0.17;
        const y1 = s * H * 0.48 * (0.88 + 0.12 * curveOut);
        return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
      },
    });
  }

  // Ahorquillada elegante por defecto
  return sculptFin({
    uSegs: 4, vSegs: 10,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 8, rayAmp: H * 0.016,
    curveFn: (u, v) => {
      const s = v * 2 - 1;
      const absS = Math.abs(s);
      const x1 = xBase - L * (0.14 + 0.2 * Math.pow(absS, 0.9));
      const y0 = s * H * 0.11;
      const y1 = s * H * 0.68;
      return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
    },
  });
}

function dorsalFins(o, sp, L, H) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.sail) {
    // Vela alta y plisada del pez vela y del marlín
    const isSailfish = o.sail > 1.3;
    const tipCol = isSailfish ? 0x3b86e8 : cTip;
    const rootCol = isSailfish ? 0x163970 : cRoot;
    return [sculptFin({
      uSegs: 5, vSegs: 14,
      rootColor: rootCol, tipColor: tipCol, edgeColor: 0x0e2144,
      rays: 13, rayAmp: H * 0.022, rayContrast: 0.22,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.28, -L * 0.34, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.04;
        const arch = isSailfish
          ? Math.sin(Math.pow(v, 0.68) * Math.PI) * (0.85 + 0.22 * Math.sin(v * 14 * Math.PI))
          : Math.pow(1 - v, 1.3) * Math.sin(Math.min(1, v * 5) * Math.PI * 0.5) * 1.15;
        const h = H * o.sail * Math.max(0.08, arch);
        const rakeX = -u * v * L * 0.08;
        return [x + rakeX, yBase + u * h, 0];
      },
    })];
  }

  if (o.ribbonDorsal) {
    // Dorsal continua de la lampuga / doncella
    return [sculptFin({
      uSegs: 3, vSegs: 16,
      rootColor: cRoot, tipColor: o.crest ? 0xf5cf4c : cTip, edgeColor: cEdge,
      rays: 16, rayAmp: H * 0.012,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.36, -L * 0.43, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.03;
        const h = H * (o.crest ? 0.38 : 0.26) * (0.78 + 0.22 * Math.sin(v * Math.PI));
        return [x - u * L * 0.04, yBase + u * h, 0];
      },
    })];
  }

  if (o.spines) {
    // Dorsal espinosa con membrana festoneada
    return [sculptFin({
      uSegs: 3, vSegs: 14,
      rootColor: cRoot, tipColor: cTip, edgeColor: 0x241612,
      rays: 6, rayAmp: H * 0.02, rayContrast: 0.25,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.24, -L * 0.32, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.04;
        const spike = Math.abs(Math.sin(v * 5 * Math.PI));
        const env = Math.sin(v * Math.PI);
        const h = H * (0.28 + 0.26 * Math.pow(spike, 2.2)) * (0.55 + 0.45 * env);
        return [x - u * L * 0.05, yBase + u * h, 0];
      },
    })];
  }

  if (o.trigger) {
    // Ballesta: espina gatillo + dorsal trasera suave
    return [
      sculptFin({
        uSegs: 3, vSegs: 4,
        rootColor: cRoot, tipColor: cTip, edgeColor: 0x1c2028,
        rays: 3, rayAmp: H * 0.015,
        curveFn: (u, v) => {
          const x0 = THREE.MathUtils.lerp(L * 0.19, L * 0.04, v);
          const x1 = THREE.MathUtils.lerp(L * 0.09, -L * 0.02, v);
          const y0 = H * 0.34;
          const y1 = H * (0.98 - v * 0.48);
          return [THREE.MathUtils.lerp(x0, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
        },
      }),
      sculptFin({
        uSegs: 3, vSegs: 6,
        rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
        rays: 5, rayAmp: H * 0.012,
        curveFn: (u, v) => {
          const x = THREE.MathUtils.lerp(-L * 0.12, -L * 0.36, v);
          const ux = clamp(x / (0.5 * L), -1, 1);
          const { ty } = profileAt(ux, o);
          const h = H * 0.3 * Math.sin(Math.pow(v, 0.7) * Math.PI);
          return [x - u * L * 0.05, 0.5 * H * ty - H * 0.03 + u * h, 0];
        },
      }),
    ];
  }

  if (o.crown) {
    // Corona majestuosa del Rey de la Marea (6 puntas flameantes con membrana)
    return [sculptFin({
      uSegs: 4, vSegs: 18,
      rootColor: 0xb8680e, tipColor: 0xff6229, edgeColor: 0xffea75,
      rays: 6, rayAmp: H * 0.024, rayContrast: 0.24,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.3, -L * 0.34, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.03;
        const crestWave = Math.abs(Math.sin(v * 6 * Math.PI));
        const crownEnv = 1 - Math.abs(v - 0.44) * 0.65;
        const h = H * (0.28 + 0.46 * Math.pow(crestWave, 2.0)) * crownEnv;
        return [x - u * L * 0.07, yBase + u * h, 0];
      },
    })];
  }

  if (o.doubleDorsal) {
    // Primera dorsal espinosa + segunda dorsal blanda
    return [
      sculptFin({
        uSegs: 3, vSegs: 6,
        rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
        rays: 5, rayAmp: H * 0.015,
        curveFn: (u, v) => {
          const x = THREE.MathUtils.lerp(L * 0.2, -L * 0.02, v);
          const ux = clamp(x / (0.5 * L), -1, 1);
          const { ty, dy } = profileAt(ux, o);
          const h = H * 0.4 * Math.pow(1 - v * 0.55, 0.8) * Math.sin(Math.pow(v, 0.6) * Math.PI);
          return [x - u * L * 0.06, 0.5 * H * ty + dy * H - H * 0.03 + u * h, 0];
        },
      }),
      sculptFin({
        uSegs: 3, vSegs: 6,
        rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
        rays: 5, rayAmp: H * 0.013,
        curveFn: (u, v) => {
          const x = THREE.MathUtils.lerp(-L * 0.08, -L * 0.34, v);
          const ux = clamp(x / (0.5 * L), -1, 1);
          const { ty, dy } = profileAt(ux, o);
          const h = H * 0.32 * Math.sin(Math.pow(v, 0.72) * Math.PI);
          return [x - u * L * 0.05, 0.5 * H * ty + dy * H - H * 0.03 + u * h, 0];
        },
      }),
    ];
  }

  // Dorsal única falcada y elegante
  return [sculptFin({
    uSegs: 3, vSegs: 8,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 6, rayAmp: H * 0.015,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(L * 0.18, -L * 0.28, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty, dy } = profileAt(ux, o);
      const yBase = 0.5 * H * ty + dy * H - H * 0.03;
      const h = H * 0.44 * Math.sin(Math.pow(v, 0.62) * Math.PI);
      return [x - u * L * 0.08, yBase + u * h, 0];
    },
  })];
}

function analFin(o, sp, L, H) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);
  const xStart = o.ribbonAnal ? L * 0.08 : -L * 0.06;
  const xEnd = o.ribbonAnal ? -L * 0.42 : -L * 0.33;
  const amp = o.ribbonAnal ? 0.26 : 0.32;
  return sculptFin({
    uSegs: 3, vSegs: o.ribbonAnal ? 12 : 6,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: o.ribbonAnal ? 10 : 5, rayAmp: H * 0.012,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(xStart, xEnd, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, o);
      const yBase = -0.5 * H * ty + H * 0.03;
      const h = H * amp * (o.ribbonAnal ? (0.72 + 0.28 * Math.sin(v * Math.PI)) : Math.sin(Math.pow(v, 0.65) * Math.PI));
      return [x - u * L * 0.05, yBase - u * h, 0];
    },
  });
}

function pelvicFins(o, sp, L, H, W) {
  if (o.eel || o.bill) return [];
  const { cRoot, cTip, cEdge } = finColors(sp, o);
  const out = [];
  const xA = o.angler ? L * 0.02 : L * 0.08;
  const ux = clamp(xA / (0.5 * L), -1, 1);
  const { ty } = profileAt(ux, o);
  const yA = -0.5 * H * ty + H * 0.02;
  for (const side of [-1, 1]) {
    const fin = sculptFin({
      uSegs: 2, vSegs: 4,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 4, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const len = L * 0.14;
        const drop = H * 0.24 * (1 - v * 0.35);
        return [
          xA - u * len * (0.45 + 0.55 * v) - v * L * 0.05,
          yA - u * drop,
          side * (W * 0.14 + u * W * 0.18),
        ];
      },
    });
    out.push(fin);
  }
  return out;
}

function pectorals(o, sp, L, H, W) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);
  const pecs = [];
  const xAnchor = o.eel ? L * 0.28 : (o.bill ? L * 0.02 : L * 0.18);
  const yAnchor = -H * 0.1;
  const ux = clamp(xAnchor / (0.5 * L), -1, 1);
  const uy = clamp(yAnchor / (0.5 * H), -0.9, 0.9);
  const baseZ = Math.abs(surfaceZ(ux, uy, L, H, W, o) - eelWaveZ(ux, L, o));
  const eWave = eelWaveZ(ux, L, o);

  for (const side of [-1, 1]) {
    if (o.wings) {
      // Grandes alas planeadoras (pez volador / quimera)
      const wSpan = L * 0.48;
      const wing = sculptFin({
        uSegs: 4, vSegs: 10,
        rootColor: cRoot, tipColor: 0xc2e6fa, edgeColor: cEdge,
        rays: 9, rayAmp: H * 0.015,
        curveFn: (u, v) => {
          const x = xAnchor - v * L * 0.14 - u * L * (0.28 + 0.14 * v);
          const span = u * wSpan * (1 - v * 0.35);
          const camber = Math.sin(u * Math.PI) * H * 0.08 - u * H * 0.03;
          return [x, yAnchor + camber, eWave + side * (baseZ * 0.8 + span)];
        },
      });
      pecs.push(wing);
      continue;
    }

    const s = o.bigPec ? 1.55 : 1;
    const pec = sculptFin({
      uSegs: 3, vSegs: 6,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 6, rayAmp: H * 0.012,
      curveFn: (u, v) => {
        const sweep = u * L * 0.23 * s * (0.72 + 0.45 * v);
        const fanY = (v - 0.35) * u * H * 0.36 * s - u * H * 0.12 * s;
        const flareZ = u * W * 0.42 * s * (1 - Math.pow(v - 0.3, 2) * 0.5);
        return [xAnchor - sweep - v * L * 0.03, yAnchor + fanY, eWave + side * (baseZ * 0.84 + flareZ)];
      },
    });
    pecs.push(pec);
  }
  return pecs;
}

// ---------- Ojos pegados exactamente a la piel ----------
function eyes(o, L, H, W) {
  const parts = [];
  const ex = o.bill ? L * 0.12 : (o.angler ? L * 0.26 : (o.eel ? L * 0.36 : L * 0.33));
  const ey = o.angler ? H * 0.22 : H * 0.11;
  const ux = clamp(ex / (0.5 * L), -0.92, 0.92);
  const uy = clamp(ey / (0.5 * H), -0.85, 0.85);
  const er = (o.bigEye ? 1.45 : 1) * clamp(Math.min(H * 0.135, L * 0.056), 0.022, 0.075);

  const irisHex = o.eyeTone === 'gold'
    ? 0xf0c954
    : (o.eyeTone === 'crystal' ? 0x9cf0e8 : 0xe4e8ea);

  const zSkin = Math.abs(surfaceZ(ux, uy, L, H, W, o) - eelWaveZ(ux, L, o));
  const eWave = eelWaveZ(ux, L, o);

  for (const side of [-1, 1]) {
    const zPos = eWave + side * Math.max(W * 0.06, zSkin * 0.94);

    // Órbita oscura sutil que une el ojo al cráneo
    const socket = new THREE.SphereGeometry(er * 1.15, 10, 8);
    socket.scale(1, 1, 0.45);
    socket.translate(ex, ey, zPos);
    parts.push(finalizeGeo(socket, 0x1a2026));

    // Iris metálico / cristalino
    const iris = new THREE.SphereGeometry(er * 0.92, 10, 8);
    iris.scale(1, 1, 0.48);
    iris.translate(ex, ey, zPos + side * er * 0.14);
    parts.push(finalizeGeo(iris, irisHex));

    // Pupila brillante
    const pupil = new THREE.SphereGeometry(er * 0.56, 8, 6);
    pupil.scale(1, 1, 0.5);
    pupil.translate(ex + er * 0.05, ey, zPos + side * er * 0.34);
    parts.push(finalizeGeo(pupil, 0x090c10));

    // Reflejo blanco (catchlight) para dar vida
    const glint = new THREE.SphereGeometry(er * 0.21, 6, 5);
    glint.translate(ex + er * 0.28, ey + er * 0.26, zPos + side * er * 0.52);
    parts.push(finalizeGeo(glint, 0xffffff));
  }
  return parts;
}

// ---------- Detalles especiales por especie ----------
function extras(o, sp, L, H, W) {
  const parts = [];
  const c = sp.fin;

  if (o.barbels) {
    for (let k = 0; k < o.barbels; k++) {
      const b = new THREE.CylinderGeometry(0.004, 0.011, H * 0.54, 6);
      b.rotateZ(0.42 - k * 0.16);
      const offZ = (k - (o.barbels - 1) / 2) * W * 0.14;
      b.translate(L * (0.4 - k * 0.045), -H * 0.28, offZ);
      parts.push(finalizeGeo(b, c));
    }
  }

  if (o.finlets) {
    const fCol = (o.yellowTail || o.goldenKing || sp.id === 'caballa' || sp.id === 'atun' || sp.id === 'bonito')
      ? 0xf4c842
      : c;
    for (const side of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const fx = -L * (0.14 + k * 0.085);
        const ux = clamp(fx / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const fy = side * (0.5 * H * ty - H * 0.015);
        parts.push(flat([[fx + L * 0.02, fy], [fx - L * 0.028, fy + side * H * 0.11], [fx - L * 0.042, fy]], fCol));
      }
    }
  }

  if (o.spear) {
    const s = new THREE.ConeGeometry(H * 0.068, L * 0.48, 10);
    s.rotateZ(-Math.PI / 2);
    s.translate(L * 0.5 + L * 0.22, H * 0.04, 0);
    parts.push(finalizeGeo(s, 0x2a3b4e));
  }

  if (o.saw) {
    // Rostrum plano y afinado con 16 dientes cónicos (8 por lado)
    const sawLen = L * 0.48;
    const blade = new THREE.BoxGeometry(sawLen, H * 0.048, W * 0.18, 6, 1, 1);
    const bp = blade.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i) / (sawLen * 0.5); // -1 base, +1 punta
      const shrink = 1 - Math.max(0, bx) * 0.36;
      bp.setZ(i, bp.getZ(i) * shrink);
    }
    blade.computeVertexNormals();
    blade.translate(L * 0.47 + sawLen * 0.5, -H * 0.02, 0);
    parts.push(finalizeGeo(blade, sp.color));

    for (const side of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const frac = k / 7;
        const tx = L * 0.52 + frac * sawLen * 0.86;
        const toothLen = W * (0.16 - frac * 0.055);
        const t = new THREE.ConeGeometry(L * 0.012, toothLen, 5);
        t.rotateX(side * Math.PI / 2);
        t.translate(tx, -H * 0.02, side * (W * 0.075 + toothLen * 0.42));
        parts.push(finalizeGeo(t, 0xeae4d4));
      }
    }
  }

  if (o.angler) {
    // Boca cavernosa con colmillos + caña arqueada con farolillo bioluminiscente
    const mouth = new THREE.SphereGeometry(1, 12, 10);
    mouth.scale(L * 0.16, H * 0.22, W * 0.38);
    mouth.translate(L * 0.4, -H * 0.06, 0);
    parts.push(finalizeGeo(mouth, 0x160e16));

    for (let k = -3; k <= 3; k++) {
      const f = new THREE.ConeGeometry(0.008, 0.055, 5);
      f.rotateZ(-0.25);
      f.translate(L * 0.48 - Math.abs(k) * 0.018, -H * 0.16, k * W * 0.078);
      parts.push(finalizeGeo(f, 0xf2eee4));
    }

    // Caña esca en arco
    for (let s = 0; s < 5; s++) {
      const t0 = s / 5;
      const t1 = (s + 1) / 5;
      const p0 = [L * (0.28 + t0 * 0.28), H * (0.34 + Math.sin(t0 * Math.PI * 0.78) * 0.52)];
      const p1 = [L * (0.28 + t1 * 0.28), H * (0.34 + Math.sin(t1 * Math.PI * 0.78) * 0.52)];
      const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const rod = new THREE.CylinderGeometry(0.005, 0.009, segLen * 1.08, 5);
      rod.rotateZ(Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) - Math.PI / 2);
      rod.translate((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, 0);
      parts.push(finalizeGeo(rod, 0x3b303a));
    }
    const bulb = new THREE.SphereGeometry(0.044, 10, 8);
    bulb.translate(L * 0.56, H * 0.67, 0);
    parts.push(finalizeGeo(bulb, 0xb8ffea));
  }

  if (o.dragon) {
    // Colmillos largos + barbilla farolillo + doble hilera de fotóforos
    for (let k = -2; k <= 2; k++) {
      const f = new THREE.ConeGeometry(0.008, 0.068, 5);
      f.rotateX(k % 2 ? Math.PI : 0);
      f.translate(L * (0.43 - Math.abs(k) * 0.03), k % 2 ? -H * 0.16 : -H * 0.05, k * W * 0.075);
      parts.push(finalizeGeo(f, 0xf2f7fa));
    }
    const barbel = new THREE.CylinderGeometry(0.004, 0.009, H * 0.62, 5);
    barbel.rotateZ(0.45);
    barbel.translate(L * 0.42, -H * 0.44, 0);
    parts.push(finalizeGeo(barbel, 0x2c2038));
    const lure = new THREE.SphereGeometry(0.028, 8, 6);
    lure.translate(L * 0.52, -H * 0.68, 0);
    parts.push(finalizeGeo(lure, 0xffe07d));

    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const px = L * (0.28 - k * 0.115);
        const py = -H * 0.22;
        const ux = clamp(px / (0.5 * L), -0.9, 0.9);
        const uy = clamp(py / (0.5 * H), -0.85, 0.85);
        const pz = Math.abs(surfaceZ(ux, uy, L, H, W, o));
        const dot = new THREE.SphereGeometry(0.015, 6, 5);
        dot.translate(px, py, side * (pz + 0.004));
        parts.push(finalizeGeo(dot, 0x7effd8));
      }
    }
  }

  return parts;
}

// ---------- Constructores especiales ----------
// Anguilas, morena, pez remo y sable: cuerpo sinuoso + aleta continua siguiendo la onda
function buildEel(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.crestFin) {
    // Pez remo: cresta frontal carmesí alta + cinta dorsal continua
    parts.push(sculptFin({
      uSegs: 4, vSegs: 6,
      rootColor: 0x9b1d2e, tipColor: 0xf24658, edgeColor: 0xff9ea4,
      rays: 6, rayAmp: H * 0.015,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.44, L * 0.26, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * (1.45 - v * 0.45);
        return [x - u * L * 0.07, 0.5 * H * ty - H * 0.03 + u * h, eelWaveZ(ux, L, o)];
      },
    }));
    parts.push(sculptFin({
      uSegs: 3, vSegs: 24,
      rootColor: 0x8e1f30, tipColor: 0xd93c4e, edgeColor: 0xff7b88,
      rays: 22, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.26, -L * 0.48, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * (0.65 - v * 0.35);
        return [x, 0.5 * H * ty - H * 0.02 + u * h, eelWaveZ(ux, L, o)];
      },
    }));
  } else {
    // Cinta dorsal y ventral ondulando en torno a la cola
    parts.push(sculptFin({
      uSegs: 3, vSegs: 26,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 20, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.2, -L * 0.54, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * 0.36 * (0.6 + 0.4 * Math.sin(v * Math.PI));
        return [x, 0.5 * H * ty - H * 0.03 + u * h, eelWaveZ(ux, L, o)];
      },
    }));
    parts.push(sculptFin({
      uSegs: 3, vSegs: 22,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 18, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.02, -L * 0.54, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * 0.28 * (0.6 + 0.4 * Math.sin(v * Math.PI));
        return [x, -0.5 * H * ty + H * 0.03 - u * h, eelWaveZ(ux, L, o)];
      },
    }));
  }

  if (o.fangs) {
    for (let k = -2; k <= 2; k++) {
      const f = new THREE.ConeGeometry(0.008, 0.048, 4);
      f.rotateZ(-0.35);
      f.translate(L * 0.44 - Math.abs(k) * 0.015, -H * 0.14, eelWaveZ(0.88, L, o) + k * W * 0.08);
      parts.push(finalizeGeo(f, 0xf2f0e6));
    }
  }

  if (!o.noPecs) parts.push(...pectorals({}, sp, L, H, W));
  parts.push(...eyes(o, L, H, W));
  return finalize(sp, parts);
}

// Tiburones y pez sierra: 5 agallas, dorsal falcada, pélvicas y cola heterocerca real
function buildShark(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const sharkO = { ...o, shark: true, blunt: false };
  const parts = [bodyGeometry(sp, sharkO)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  // Primera dorsal alta y curvada
  parts.push(sculptFin({
    uSegs: 4, vSegs: 8,
    rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
    rays: 6, rayAmp: H * 0.012,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(L * 0.09, -L * 0.14, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, sharkO);
      const yB = 0.5 * H * ty - H * 0.04;
      const h = H * 0.88 * Math.pow(1 - v * 0.72, 0.7) * Math.sin(Math.pow(v, 0.45) * Math.PI);
      return [x - u * L * 0.12, yB + u * h, 0];
    },
  }));

  // Segunda dorsal pequeña
  parts.push(sculptFin({
    uSegs: 3, vSegs: 5,
    rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
    rays: 4, rayAmp: H * 0.008,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(-L * 0.25, -L * 0.37, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, sharkO);
      const h = H * 0.3 * Math.sin(Math.pow(v, 0.55) * Math.PI);
      return [x - u * L * 0.06, 0.5 * H * ty - H * 0.03 + u * h, 0];
    },
  }));

  // Cola heterocerca con muesca subterminal en el lóbulo superior
  const xBase = -L * 0.45;
  parts.push(sculptFin({
    uSegs: 4, vSegs: 12,
    rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
    rays: 8, rayAmp: H * 0.012,
    curveFn: (u, v) => {
      const s = v * 2 - 1;
      const y1 = s >= 0 ? H * (0.04 + s * 0.72) : H * (s * 0.42);
      const notch = s > 0.6 && s < 0.85 ? -L * 0.025 : 0;
      const x1 = s >= 0
        ? xBase - L * (0.1 + Math.pow(s, 1.05) * 0.24) + notch
        : xBase - L * (0.1 + Math.pow(-s, 1.1) * 0.14);
      return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(s * H * 0.1, y1, u), 0];
    },
  }));

  // Pectorales en ala de hidroplano + pélvicas + anal
  const pZ = Math.abs(surfaceZ(0.28, -0.3, L, H, W, sharkO));
  for (const side of [-1, 1]) {
    parts.push(sculptFin({
      uSegs: 4, vSegs: 6,
      rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
      rays: 6, rayAmp: H * 0.012,
      curveFn: (u, v) => {
        const x = L * 0.18 - u * L * (0.24 + v * 0.08) - v * L * 0.08;
        const y = -H * 0.18 - u * H * (0.18 + (1 - v) * 0.14);
        const z = side * (pZ * 0.85 + u * W * 0.68 * (1 - v * 0.35));
        return [x, y, z];
      },
    }));
  }
  parts.push(...pelvicFins(sharkO, sp, L, H, W));
  parts.push(analFin(sharkO, sp, L, H));
  parts.push(...extras(o, sp, L, H, W)); // sierra si corresponde
  parts.push(...eyes({ eyeTone: 'silver' }, L, H, W));
  return finalize(sp, parts);
}

// Planos: raya y platija con disco orgánico ondulado y ojos superiores
function buildFlatfish(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const ray = !!o.ray;
  const parts = [];

  // Disco esculpido orgánico con lomo manchado y vientre claro
  const disc = new THREE.SphereGeometry(0.5, 32, 18);
  const dp = disc.attributes.position;
  const cTop = new THREE.Color(sp.color);
  const cBot = new THREE.Color(sp.belly);
  const cSpot = cTop.clone().multiplyScalar(0.55);
  const dCol = new Float32Array(dp.count * 3);
  for (let i = 0; i < dp.count; i++) {
    const ux = dp.getX(i) * 2;
    const uy = dp.getY(i) * 2;
    const uz = dp.getZ(i) * 2;
    const r = Math.hypot(ux, uz);
    const wingShape = ray
      ? 1 - 0.15 * Math.pow(ux, 2) + 0.14 * Math.exp(-Math.pow(ux + 0.05, 2) * 8)
      : 1 - 0.08 * Math.pow(ux, 2);
    const edgeThin = Math.max(0.14, 1 - Math.pow(r, 1.8) * 0.86);
    const ripple = r > 0.72 ? Math.sin(Math.atan2(uz, ux) * (ray ? 10 : 14)) * H * 0.06 * (r - 0.72) : 0;
    const x = ux * 0.5 * L * (ray ? 0.92 : 1.0);
    const z = uz * 0.5 * W * 1.15 * wingShape;
    const y = uy * 0.5 * H * edgeThin + ripple;
    dp.setXYZ(i, x, y, z);

    _cTmp.copy(uy > 0 ? cTop : cBot);
    if (uy > 0.05 && Math.sin(ux * 10 + uz * 9) * Math.sin(uz * 11 - ux * 6) > 0.42) {
      _cTmp.lerp(cSpot, 0.58);
    }
    if (uy > 0 && r > 0.84) _cTmp.lerp(cBot, (r - 0.84) * 1.2);
    dCol[i * 3] = _cTmp.r;
    dCol[i * 3 + 1] = _cTmp.g;
    dCol[i * 3 + 2] = _cTmp.b;
  }
  disc.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  disc.computeVertexNormals();
  parts.push(finalizeGeo(disc));

  if (ray) {
    // Látigo caudal largo + aguijón + fila de clavos dorsales
    const whip = new THREE.CylinderGeometry(0.008, 0.036, L * 1.05, 8);
    whip.rotateZ(Math.PI / 2);
    whip.translate(-L * 0.9, -H * 0.02, 0);
    parts.push(finalizeGeo(whip, sp.fin));

    const barb = new THREE.ConeGeometry(0.018, 0.14, 6);
    barb.rotateZ(Math.PI / 2 + 0.5);
    barb.translate(-L * 0.68, H * 0.14, 0);
    parts.push(finalizeGeo(barb, 0x3b2c20));

    for (let k = 0; k < 5; k++) {
      const thorn = new THREE.ConeGeometry(0.018, 0.075, 5);
      thorn.translate(L * (0.14 - k * 0.13), H * 0.36 * (1 - k * 0.06), 0);
      parts.push(finalizeGeo(thorn, 0xd8cdb8));
    }
  } else {
    parts.push(tailFin({ tail: 'fan' }, sp, L, H * 1.65));
  }

  // Ojos superiores con iris (ligeramente asimétricos en la platija)
  const offZ = ray ? W * 0.15 : W * 0.095;
  for (const s of [-1, 1]) {
    const ex = ray ? L * 0.2 : L * (0.2 + (s > 0 ? 0.035 : -0.02));
    const ez = s * offZ;
    const ey = H * 0.44;
    const mound = new THREE.SphereGeometry(0.042, 8, 6);
    mound.scale(1.1, 0.65, 1);
    mound.translate(ex, ey - 0.01, ez);
    parts.push(finalizeGeo(mound, sp.color));

    const iris = new THREE.SphereGeometry(0.032, 8, 6);
    iris.translate(ex, ey + 0.018, ez);
    parts.push(finalizeGeo(iris, 0xf2ecd8));

    const pupil = new THREE.SphereGeometry(0.018, 8, 6);
    pupil.translate(ex + 0.005, ey + 0.036, ez);
    parts.push(finalizeGeo(pupil, 0x0b0f14));

    const glint = new THREE.SphereGeometry(0.007, 5, 4);
    glint.translate(ex + 0.012, ey + 0.048, ez + 0.006);
    parts.push(finalizeGeo(glint, 0xffffff));
  }
  return finalize(sp, parts);
}

// Calamar: manto con cromatóforos, collar, aletas en diamante, 8 brazos + 2 tentáculos
function buildSquid(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [];
  const cTop = new THREE.Color(sp.color);
  const cLight = new THREE.Color(sp.belly);
  const cFin = new THREE.Color(sp.fin);

  const mantle = new THREE.SphereGeometry(0.5, 22, 16);
  const mp = mantle.attributes.position;
  const mCol = new Float32Array(mp.count * 3);
  for (let i = 0; i < mp.count; i++) {
    const ux = mp.getX(i) * 2; // -1 punta trasera, +1 collar
    const uy = mp.getY(i) * 2;
    const uz = mp.getZ(i) * 2;
    const taper = ux < 0.25 ? Math.max(0.08, Math.pow(clamp((ux + 1) / 1.25, 0, 1), 0.7)) : 1.02;
    const collar = ux > 0.85 ? 1.08 : 1;
    mp.setXYZ(i, (ux * 0.34 - 0.14) * L, uy * 0.44 * H * taper * collar, uz * 0.46 * W * taper * collar);

    _cTmp.copy(cTop).lerp(cLight, 1 - ss(uy, -0.5, 0.35));
    if (uy > 0 && Math.sin(ux * 16 + uz * 11) > 0.45) _cTmp.lerp(cFin, 0.45);
    mCol[i * 3] = _cTmp.r;
    mCol[i * 3 + 1] = _cTmp.g;
    mCol[i * 3 + 2] = _cTmp.b;
  }
  mantle.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  mantle.computeVertexNormals();
  parts.push(finalizeGeo(mantle));

  // Aletas en diamante curvadas hacia el vértice posterior
  for (const side of [-1, 1]) {
    parts.push(sculptFin({
      uSegs: 4, vSegs: 10,
      rootColor: sp.color, tipColor: sp.fin, edgeColor: sp.belly,
      rays: 7, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(-L * 0.14, -L * 0.48, v);
        const span = u * W * 0.62 * Math.sin(Math.pow(v, 0.7) * Math.PI);
        return [x - u * L * 0.04, 0, side * (W * 0.14 + span)];
      },
    }));
  }

  // Cabeza + ojos grandes
  const head = new THREE.SphereGeometry(W * 0.38, 12, 10);
  head.scale(1.05, 0.85, 1.0);
  head.translate(L * 0.23, 0, 0);
  parts.push(finalizeGeo(head, sp.color));

  for (const side of [-1, 1]) {
    const zE = side * W * 0.31;
    const w = new THREE.SphereGeometry(0.046, 8, 6);
    w.translate(L * 0.25, H * 0.06, zE);
    const p = new THREE.SphereGeometry(0.032, 8, 6);
    p.translate(L * 0.26, H * 0.06, zE + side * 0.022);
    const g = new THREE.SphereGeometry(0.011, 5, 4);
    g.translate(L * 0.275, H * 0.08, zE + side * 0.045);
    parts.push(finalizeGeo(w, 0xf5f2e6), finalizeGeo(p, 0x0b0f14), finalizeGeo(g, 0xffffff));
  }

  // 8 brazos curvados + 2 tentáculos prensiles más largos con maza
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const segs = 3;
    let px = L * 0.33, py = Math.sin(a) * W * 0.18, pz = Math.cos(a) * W * 0.18;
    for (let s = 0; s < segs; s++) {
      const f = (s + 1) / segs;
      const nx = L * (0.33 + f * 0.29);
      const wave = Math.sin(f * Math.PI + k * 0.8) * W * 0.09;
      const ny = Math.sin(a) * W * (0.18 + f * 0.1) + wave;
      const nz = Math.cos(a) * W * (0.18 + f * 0.1);
      const dx = nx - px, dy = ny - py, dz = nz - pz;
      const segLen = Math.hypot(dx, dy, dz);
      const t = new THREE.CylinderGeometry(W * (0.045 - f * 0.026), W * (0.052 - s * 0.012), segLen * 1.12, 6);
      t.rotateZ(-Math.PI / 2 + Math.atan2(dy, dx));
      t.translate((px + nx) * 0.5, (py + ny) * 0.5, (pz + nz) * 0.5);
      parts.push(finalizeGeo(t, sp.fin));
      px = nx; py = ny; pz = nz;
    }
  }
  for (const side of [-1, 1]) {
    const tent = new THREE.CylinderGeometry(W * 0.018, W * 0.032, L * 0.44, 5);
    tent.rotateZ(-Math.PI / 2);
    tent.translate(L * 0.56, -H * 0.08, side * W * 0.12);
    const club = new THREE.SphereGeometry(W * 0.048, 7, 5);
    club.scale(1.6, 0.7, 0.9);
    club.translate(L * 0.78, -H * 0.08, side * W * 0.14);
    parts.push(finalizeGeo(tent, sp.belly), finalizeGeo(club, sp.fin));
  }
  return finalize(sp, parts);
}

// Pez luna: disco alto con clavus festoneado y altas aletas en pala
function buildMola(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const o = { mola: true };
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  // Clavus festoneado en el borde posterior
  parts.push(sculptFin({
    uSegs: 3, vSegs: 16,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 8, rayAmp: H * 0.015,
    curveFn: (u, v) => {
      const s = v * 2 - 1;
      const scallop = 0.72 + 0.28 * Math.abs(Math.sin(v * 7 * Math.PI));
      const x = -L * 0.36 - u * L * 0.12 * scallop * Math.cos(s * 0.9);
      const y = s * H * 0.34;
      return [x, y, 0];
    },
  }));

  // Altas palas dorsal y anal
  for (const dir of [1, -1]) {
    parts.push(sculptFin({
      uSegs: 4, vSegs: 8,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 6, rayAmp: H * 0.016,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(-L * 0.06, -L * 0.36, v);
        const h = H * 0.56 * Math.sin(Math.pow(v, 0.55) * Math.PI);
        return [x - u * L * 0.07, dir * (H * 0.3 + u * h), 0];
      },
    }));
  }

  parts.push(...pectorals({}, sp, L * 0.7, H * 0.7, W));
  parts.push(...eyes({ bigEye: true, eyeTone: 'silver' }, L, H, W));
  const beak = new THREE.SphereGeometry(H * 0.048, 8, 6);
  beak.scale(0.8, 0.8, 1.1);
  beak.translate(L * 0.45, 0, 0);
  parts.push(finalizeGeo(beak, 0x2a3b46));
  return finalize(sp, parts);
}

// Quimera: cabeza blindada con costura, espina dorsal, alas planeadoras y látigo caudal
function buildChimera(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const o = { blunt: true, rattail: true, wings: true, bigEye: true, suture: true, eyeTone: 'crystal' };
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  // Dorsal alta con espina venenosa frontal
  parts.push(sculptFin({
    uSegs: 3, vSegs: 8,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 6, rayAmp: H * 0.014,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(L * 0.19, -L * 0.18, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, o);
      const h = H * 0.62 * (1 - v * 0.48) * Math.sin(Math.pow(v, 0.4) * Math.PI);
      return [x - u * L * 0.06, 0.5 * H * ty - H * 0.03 + u * h, 0];
    },
  }));
  const spine = new THREE.ConeGeometry(0.015, H * 0.72, 6);
  spine.rotateZ(0.28);
  spine.translate(L * 0.14, H * 0.56, 0);
  parts.push(finalizeGeo(spine, 0xe8e4d4));

  parts.push(...pectorals({ wings: true }, sp, L, H, W));
  parts.push(...pelvicFins(o, sp, L, H, W));

  const whip = new THREE.CylinderGeometry(0.008, 0.028, L * 0.76, 6);
  whip.rotateZ(Math.PI / 2);
  whip.translate(-L * 0.84, 0, 0);
  parts.push(finalizeGeo(whip, sp.fin));

  parts.push(...eyes({ bigEye: true, eyeTone: 'crystal' }, L, H, W));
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