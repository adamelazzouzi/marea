import * as THREE from 'three';
import { clamp, finalizeGeo, finColors, flat, profileAt, sculptFin, surfaceZ } from './anatomy.js';

// ---------- Aletas caudales, dorsales y detalles especiales de peces estándar ----------
export function tailFin(o, sp, L, H) {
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
        const s = v * 2 - 1;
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

export function dorsalFins(o, sp, L, H) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.sail) {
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

export function extras(o, sp, L, H, W) {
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
    const sawLen = L * 0.48;
    const blade = new THREE.BoxGeometry(sawLen, H * 0.048, W * 0.18, 6, 1, 1);
    const bp = blade.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i) / (sawLen * 0.5);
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
