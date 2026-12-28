import * as THREE from 'three';
import {
  _cTmp, analFin, bodyGeometry, clamp, eelWaveZ, eyes, finalize, finalizeGeo,
  finColors, pectorals, pelvicFins, profileAt, sculptFin, ss, surfaceZ,
} from './anatomy.js';
import { extras, tailFin } from './standard.js';

// ---------- Constructores anatómicos especiales ----------
export function buildEel(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.crestFin) {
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

export function buildShark(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const sharkO = { ...o, shark: true, blunt: false };
  const parts = [bodyGeometry(sp, sharkO)];
  const { cRoot, cTip } = finColors(sp, o);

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
  parts.push(...extras(o, sp, L, H, W));
  parts.push(...eyes({ eyeTone: 'silver' }, L, H, W));
  return finalize(sp, parts);
}

export function buildFlatfish(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const ray = !!o.ray;
  const parts = [];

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

export function buildSquid(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [];
  const cTop = new THREE.Color(sp.color);
  const cLight = new THREE.Color(sp.belly);
  const cFin = new THREE.Color(sp.fin);

  const mantle = new THREE.SphereGeometry(0.5, 22, 16);
  const mp = mantle.attributes.position;
  const mCol = new Float32Array(mp.count * 3);
  for (let i = 0; i < mp.count; i++) {
    const ux = mp.getX(i) * 2;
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

export function buildMola(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const o = { mola: true };
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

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

export function buildChimera(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const o = { blunt: true, rattail: true, wings: true, bigEye: true, suture: true, eyeTone: 'crystal' };
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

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
