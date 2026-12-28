import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from '../geometry.js';

// ---------- Anatomía y materiales compartidos de los peces ----------
export const bodyMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 88, specular: 0x8fb0c4, side: THREE.DoubleSide,
});
export const legendMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 78, specular: 0xffe49e,
  emissive: 0xffc83b, emissiveIntensity: 0.42, side: THREE.DoubleSide,
});
// Un pez verde no es una planta: que el viento no lo deforme (ver scene/detail.js)
bodyMat.userData.still = true;
legendMat.userData.still = true;

export const ss = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const _cTmp = new THREE.Color();
const _cTmp2 = new THREE.Color();
const _cTmp3 = new THREE.Color();

// Garantiza atributos completos antes de fusionar con mergeGeometries
export function finalizeGeo(geo, hex = null) {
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
export function sculptFin({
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
export function flat(points, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return finalizeGeo(paint(new THREE.ShapeGeometry(shape), color));
}

// ---------- Perfiles de las 36 especies ----------
export const PROFILE = {
  // Orilla (12)
  anchoa:    { silverBand: true, eyeTone: 'silver' },
  sargo:     { deep: true, bars: 6, tailBand: true },
  lubina:    { doubleDorsal: true, eyeTone: 'gold', blueBack: 0.14 },
  caballa:   { stripes: true, finlets: true, tail: 'luna', blueBack: 0.25 },
  salmonete: { barbels: 2, blunt: true, doubleDorsal: true, redFlush: 0.22 },
  platija:   { flatfish: true },
  faneca:    { barbels: 3, shoulderSpot: true, tailBand: true, deep: true },
  aguja:     { bill: 0.92, silverBand: true, blueBack: 0.22 },
  corvina:   { hump: 0.36, doubleDorsal: true, eyeTone: 'gold' },
  escorpion: { tail: 'fan', spines: true, bigPec: true, spots: true, redFlush: 0.2 },
  raya:      { ray: true },
  denton:    { hump: 0.34, jaw: true, deep: true, eyeTone: 'gold', blueBack: 0.16 },
  // Mar Abierto (12)
  melva:     { tail: 'luna', finlets: true, stripes: true, blueBack: 0.24 },
  lampuga:   { crest: true, ribbonDorsal: true, ribbonAnal: true, blueBack: 0.32, eyeTone: 'gold' },
  jurel:     { doubleDorsal: true, finlets: true, shoulderSpot: true, scutes: true },
  pezvuelo:  { wings: true, blueBack: 0.26 },
  dorada:    { deep: true, goldBrow: true, shoulderSpot: true, tailBand: true },
  bonito:    { tail: 'luna', finlets: true, stripes: true, blueBack: 0.24 },
  congrio:   { eel: true },
  calamar:   { squid: true },
  bacalao:   { barbels: 1, blunt: true, doubleDorsal: true, spots: true },
  barracuda: { jaw: true, bars: 7, doubleDorsal: true, eyeTone: 'gold' },
  emperador: { eel: true, crestFin: true, silverBand: true },
  pezvela:   { tail: 'luna', sail: 1.75, spear: true, blueBack: 0.38, finlets: true },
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
export function eelWaveZ(ux, L, o) {
  if (!o.eel) return 0;
  const amp = o.crestFin ? L * 0.055 : L * 0.068;
  const env = ss(0.75 - ux, 0, 1.35);
  return Math.sin((ux - 0.15) * 4.4) * amp * env;
}

export function profileAt(ux, o = {}) {
  let ty, tz;
  if (o.eel) {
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
    const wBoost = ux > -0.15 ? 1 + 0.56 * ss(ux, -0.15, 0.72) : Math.max(0.16, 1 + 0.8 * (ux + 0.15));
    const hShape = ux > 0.15 ? 0.92 - 0.22 * (ux - 0.15) : Math.max(0.18, 1 + 0.68 * (ux - 0.15));
    ty = hShape;
    tz = wBoost;
  } else {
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

  if (o.bill && ux > 0.12) {
    const b = (ux - 0.12) / 0.88;
    const shrink = 1 - b * 0.89;
    ty *= shrink;
    tz *= shrink;
  }

  let dy = 0;
  if (o.hump) dy += o.hump * 0.14 * Math.max(0, 1 - Math.abs(ux - 0.08) * 1.15);
  if (o.crest && ux > -0.05) dy += 0.24 * ss(ux, -0.05, 0.72) * (1 - 0.2 * ss(ux, 0.88, 1));
  if (o.shark && ux > 0.5) ty *= 0.92 - 0.18 * (ux - 0.5);

  return { ty: Math.max(0.05, ty), tz: Math.max(0.05, tz), dy };
}

export function surfaceZ(ux, uy, L, H, W, o) {
  const { tz } = profileAt(ux, o);
  const r2 = Math.max(0, 1 - ux * ux - uy * uy);
  const uz = Math.sqrt(r2);
  return uz * 0.5 * W * tz + eelWaveZ(ux, L, o);
}

export function finalize(sp, parts) {
  const clean = parts.map((p) => finalizeGeo(p));
  return {
    geometry: mergeGeometries(clean, false),
    material: sp.legend ? legendMat : bodyMat,
  };
}

export function finColors(sp, o) {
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

export function bodyGeometry(sp, o = {}) {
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
    const ux = clamp(p.getX(i) * 2, -1, 1);
    const uy = clamp(p.getY(i) * 2, -1, 1);
    const uz = clamp(p.getZ(i) * 2, -1, 1);

    const { ty, tz, dy } = profileAt(ux, o);
    let x = ux * 0.5 * L;
    if (o.bill && ux > 0.12) x += (ux - 0.12) * 0.48 * L * o.bill;

    let y = uy * 0.5 * H * ty;
    if (uy > 0) y += uy * dy * H;
    if (o.jaw && ux > 0.52 && uy < 0.05) {
      x += (ux - 0.52) * 0.15 * L * (1 - Math.abs(uy + 0.25));
    }
    const mouthCut = !o.bill && ux > 0.85 && Math.abs(uy + 0.08) < 0.12 ? 0.012 * L : 0;
    x -= mouthCut;

    let scuteOut = 0;
    if (o.scutes && ux < -0.35 && ux > -0.88 && Math.abs(uy) < 0.2) {
      scuteOut = Math.sign(uz) * W * 0.055 * (1 - Math.abs(uy) / 0.2) * Math.sin(((ux + 0.88) / 0.53) * Math.PI);
    }

    const z = uz * 0.5 * W * tz + eelWaveZ(ux, L, o) + scuteOut;
    p.setXYZ(i, x, y, z);

    tmp.copy(cBody)
      .lerp(cBelly, 1 - ss(uy, -0.46, 0.08))
      .lerp(cBack, ss(uy, 0.18, 0.78));

    if (!o.eel && !o.shark && Math.abs(uz) > 0.18 && uy > -0.5 && uy < 0.65 && ux > -0.8 && ux < 0.45) {
      const s1 = Math.sin((ux * 26 + uy * 10) * Math.PI * 0.5);
      const s2 = Math.sin((ux * 26 - uy * 10) * Math.PI * 0.5);
      const scaleRim = Math.max(0, s1 * s2);
      tmp.multiplyScalar(0.95 + scaleRim * 0.09);
    }

    if (o.silverBand && Math.abs(uy - 0.02) < 0.22) {
      const k = 1 - Math.abs(uy - 0.02) / 0.22;
      tmp.lerp(cSilver, k * (o.eel ? 0.55 : 0.44));
    }

    if (!o.mola && !o.bill && ux > -0.9 && ux < 0.36) {
      const latY = 0.12 * Math.sin((ux + 0.2) * 1.9) + 0.06;
      const dist = Math.abs(uy - latY);
      if (dist < 0.042) {
        tmp.lerp(o.scutes ? cGold : cBack, (1 - dist / 0.042) * (o.scutes ? 0.42 : 0.24));
      }
    }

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

    if (!o.bill && ux > 0.84 && Math.abs(uy + 0.08) < 0.11 && Math.abs(uz) < 0.55) {
      tmp.lerp(cDark, ss(ux, 0.84, 0.96) * 0.65);
    }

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

export function analFin(o, sp, L, H) {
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

export function pelvicFins(o, sp, L, H, W) {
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

export function pectorals(o, sp, L, H, W) {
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

export function eyes(o, L, H, W) {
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

    const socket = new THREE.SphereGeometry(er * 1.15, 10, 8);
    socket.scale(1, 1, 0.45);
    socket.translate(ex, ey, zPos);
    parts.push(finalizeGeo(socket, 0x1a2026));

    const iris = new THREE.SphereGeometry(er * 0.92, 10, 8);
    iris.scale(1, 1, 0.48);
    iris.translate(ex, ey, zPos + side * er * 0.14);
    parts.push(finalizeGeo(iris, irisHex));

    const pupil = new THREE.SphereGeometry(er * 0.56, 8, 6);
    pupil.scale(1, 1, 0.5);
    pupil.translate(ex + er * 0.05, ey, zPos + side * er * 0.34);
    parts.push(finalizeGeo(pupil, 0x090c10));

    const glint = new THREE.SphereGeometry(er * 0.21, 6, 5);
    glint.translate(ex + er * 0.28, ey + er * 0.26, zPos + side * er * 0.52);
    parts.push(finalizeGeo(glint, 0xffffff));
  }
  return parts;
}
