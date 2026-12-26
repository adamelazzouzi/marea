import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, cyl, paint } from '../geometry.js';
import { WORLD } from '../config.js';

// Una nube: bolas aplastadas, claras arriba y sombreadas abajo
function cloudGeometry() {
  const puffs = [];
  for (let i = 0; i < 9; i++) {
    const k = i / 8 - 0.5;
    const r = 1.2 + (1 - Math.abs(k) * 1.6) * 2 + Math.random() * 0.7;
    const g = new THREE.IcosahedronGeometry(r, 2);
    g.scale(1.3, 0.55, 0.9);
    g.translate(k * 16, r * 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * 3);
    const p = g.attributes.position;
    const data = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      data.fill(0.68 + 0.32 * THREE.MathUtils.smoothstep(p.getY(j), -0.5, 2.5), j * 3, j * 3 + 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(data, 3));
    puffs.push(g);
  }
  return mergeGeometries(puffs, false);
}

export function createClouds(scene) {
  const clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({
    color: 0xe89a6a, vertexColors: true, transparent: true, opacity: 0.84, fog: false,
    emissive: 0xffffff, emissiveIntensity: 0.42,
  });
  cloudMat.userData.still = true;
  const places = [
    [-95, 34, -155, 1.2], [-45, 30, -125, 1], [5, 44, -205, 1.5], [65, 38, -165, 1.1],
    [82, 28, -115, 0.85], [125, 46, -230, 1.3], [-135, 42, -210, 1.0], [-30, 40, -265, 1.35],
    [70, 44, -275, 1.25],
  ];
  for (const [x, y, z, s] of places) {
    const m = new THREE.Mesh(cloudGeometry(), cloudMat);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    m.userData.speed = 0.4 + Math.random() * 0.5;
    scene.add(m);
    clouds.push(m);
  }
  return { clouds, cloudMat };
}

// Garantiza uv, color e index para mergeGeometries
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

function rBox(parts, w, h, d, hex, x, y, z, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

function rCyl(parts, rT, rB, h, hex, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rT, rB, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

const lerp = (a, b, t) => a + (b - a) * t;

// Estaciones del casco desde proa (-Z) hasta popa (+Z)
const STATIONS = [
  { z: -1.64, halfB: 0.02, keelY: 0.22, chineB: 0.015, chineY: 0.34, sheerY: 0.68 },
  { z: -1.32, halfB: 0.30, keelY: 0.07, chineB: 0.16,  chineY: 0.20, sheerY: 0.62 },
  { z: -0.92, halfB: 0.50, keelY: 0.01, chineB: 0.32,  chineY: 0.14, sheerY: 0.57 },
  { z: -0.42, halfB: 0.60, keelY: 0.00, chineB: 0.41,  chineY: 0.12, sheerY: 0.54 },
  { z:  0.14, halfB: 0.62, keelY: 0.00, chineB: 0.43,  chineY: 0.12, sheerY: 0.54 },
  { z:  0.66, halfB: 0.56, keelY: 0.02, chineB: 0.39,  chineY: 0.14, sheerY: 0.55 },
  { z:  1.06, halfB: 0.45, keelY: 0.07, chineB: 0.31,  chineY: 0.19, sheerY: 0.58 },
  { z:  1.32, halfB: 0.35, keelY: 0.14, chineB: 0.24,  chineY: 0.24, sheerY: 0.60 },
];

function stationProfile(s, side, inset = 0) {
  const bScale = inset ? Math.max(0, 1 - inset / Math.max(s.halfB, 0.05)) : 1;
  const kY = s.keelY + inset * 0.8;
  const cY = s.chineY + inset * 0.65;
  const shY = s.sheerY;
  const cB = s.chineB * bScale * side;
  const hB = s.halfB * bScale * side;
  return [
    [0, kY, s.z],
    [cB, cY, s.z],
    [lerp(cB, hB, 0.32), lerp(cY, shY, 0.28), s.z],
    [lerp(cB, hB, 0.54), lerp(cY, shY, 0.44), s.z],
    [hB, shY, s.z],
  ];
}

// Construye un cuadrilátero plano (2 triángulos) con color de vértice
function makeQuadCollector() {
  const pos = [];
  const col = [];
  const tmp = new THREE.Color();
  const pushV = (p, c) => {
    pos.push(p[0], p[1], p[2]);
    col.push(c.r, c.g, c.b);
  };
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
  const tri = (p0, p1, p2, hex) => {
    tmp.setHex(hex);
    pushV(p0, tmp); pushV(p1, tmp); pushV(p2, tmp);
  };
  const toGeo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return finalizeGeo(g);
  };
  return { quad, tri, toGeo };
}

function buildHull() {
  const HULL_BOT = 0x62372c;
  const HULL_NAVY_D = 0x263b4d;
  const STRIPE = 0xe6dcc4;
  const HULL_NAVY = 0x314a60;
  const INNER_BOT = 0x6e5135;
  const INNER_SIDE = 0x8a6a4a;
  const RAIL = 0x5f4228;

  const { quad, tri, toGeo } = makeQuadCollector();
  const outerCols = [HULL_BOT, HULL_NAVY_D, STRIPE, HULL_NAVY];
  const innerCols = [INNER_BOT, INNER_SIDE, INNER_SIDE, 0x9c7b56];

  for (let i = 0; i < STATIONS.length - 1; i++) {
    const a = STATIONS[i], b = STATIONS[i + 1];
    for (const side of [1, -1]) {
      const aO = stationProfile(a, side, 0);
      const bO = stationProfile(b, side, 0);
      const aI = stationProfile(a, side, 0.055);
      const bI = stationProfile(b, side, 0.055);
      const flipOuter = side === -1;
      for (let j = 0; j < 4; j++) {
        quad(aO[j], aO[j + 1], bO[j + 1], bO[j], outerCols[j], flipOuter);
        quad(aI[j], aI[j + 1], bI[j + 1], bI[j], innerCols[j], !flipOuter);
      }
      // tapa de la regala (une casco exterior e interior con grosor real, normal +Y)
      quad(aO[4], aI[4], bI[4], bO[4], RAIL, flipOuter);
    }
  }

  // espejo de popa (cierra la barca atrás con grosor)
  const st = STATIONS[STATIONS.length - 1];
  const pR = stationProfile(st, 1, 0);
  const pL = stationProfile(st, -1, 0);
  const iR = stationProfile(st, 1, 0.055);
  const iL = stationProfile(st, -1, 0.055);
  for (let j = 0; j < 4; j++) {
    quad(pL[j], pR[j], pR[j + 1], pL[j + 1], j === 0 ? HULL_BOT : j === 2 ? STRIPE : HULL_NAVY_D, false);
    quad(iL[j], iR[j], iR[j + 1], iL[j + 1], INNER_SIDE, true);
  }
  quad(pL[4], pR[4], iR[4], iL[4], RAIL, true);

  // cubierta de proa elevada (triángulo proa-estación 1)
  const s0 = STATIONS[0], s1 = STATIONS[1], s2 = STATIONS[2];
  const f1L = [-s1.halfB * 0.88, s1.sheerY - 0.05, s1.z];
  const f1R = [s1.halfB * 0.88, s1.sheerY - 0.05, s1.z];
  const f2L = [-s2.halfB * 0.90, s2.sheerY - 0.05, s2.z];
  const f2R = [s2.halfB * 0.90, s2.sheerY - 0.05, s2.z];
  tri([0, s0.sheerY - 0.04, s0.z + 0.04], f1L, f1R, 0x8a6a4a);
  quad(f1L, f2L, f2R, f1R, 0x947350, false);

  return toGeo();
}

// Remo articulado: pivota exactamente en la chumacera
function makeOar(side) {
  const g = new THREE.Group();
  const parts = [];
  const OAR = 0xa68558, GRIP = 0x563c26, BLADE = 0x7d5d3b, LEATHER = 0x3b2a1e;
  // caña del remo (hacia -Z es la empuñadura interior; hacia +Z la pala)
  rCyl(parts, 0.022, 0.026, 1.48, OAR, 0, 0, 0.30, 6, Math.PI / 2);
  rCyl(parts, 0.028, 0.028, 0.22, GRIP, 0, 0, -0.40, 6, Math.PI / 2);
  // collar de cuero en el apoyo
  rCyl(parts, 0.032, 0.032, 0.14, LEATHER, 0, 0, 0.0, 6, Math.PI / 2);
  // pala ahusada
  const blade = new THREE.BoxGeometry(0.16, 0.024, 0.44);
  blade.translate(0, 0, 1.18);
  parts.push(paint(blade, BLADE));
  const tip = new THREE.BoxGeometry(0.13, 0.022, 0.06);
  tip.translate(0, 0, 1.42);
  parts.push(paint(tip, OAR));

  const oarMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04 });
  oarMat.userData.still = true;
  const mesh = new THREE.Mesh(mergeGeometries(parts, false), oarMat);
  g.add(mesh);
  g.position.set(side * 0.57, 0.57, -0.18);
  g.rotation.y = side * 0.24;
  g.rotation.z = side * -0.06;
  return g;
}

// Haz cónico volumétrico del foco de proa (controlado desde src/lamp.js)
function makeBowBeam() {
  const LEN = 20;
  const geo = new THREE.ConeGeometry(4.0, LEN, 16, 1, true);
  geo.translate(0, -LEN / 2, 0);
  geo.rotateX(Math.PI / 2); // abre hacia -Z (adelante)
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffe0a3) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      void main() {
        vAlong = clamp(-position.z / ${LEN.toFixed(1)}, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlong;
      void main() {
        float fade = pow(max(1.0 - vAlong, 0.0001), 1.65) * smoothstep(0.0, 0.06, vAlong);
        float a = fade * uOpacity;
        if (a <= 0.002) discard;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.72, -1.52);
  mesh.rotation.x = -0.11;
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

export function createBoat(scene) {
  // ---------- Barca del farero (llaüt / bote clásico) ----------
  // Eslora a lo largo de Z: la proa mira a -Z. El banco del timón está en z=0.16.
  const bp = [];
  const WOOD = 0x8a6a4a, WOOD_L = 0x9c7b56, WOOD_D = 0x63462c, TRIM = 0x563c26, KEEL = 0x4b3422;
  const BRASS = 0xc29c4a, IRON = 0x34383d, ROPE = 0xb9a072, TACKLE = 0x3f6478;
  const BUOY_W = 0xe8e0cf, BUOY_R = 0xb84634, BUCKET = 0x355c6e;

  // casco esculpido de doble capa
  bp.push(buildHull());

  // quilla exterior y roda de proa
  box(bp, 0.07, 0.08, 2.75, KEEL, 0, -0.02, -0.14);
  rBox(bp, 0.075, 0.56, 0.09, TRIM, 0, 0.44, -1.62, 0, -0.32);

  // cuadernas interiores (costillas de madera)
  for (let i = 1; i < STATIONS.length - 1; i++) {
    const s = STATIONS[i];
    if (Math.abs(s.z) > 1.15) continue;
    const w = s.halfB * 1.62;
    box(bp, s.chineB * 1.75, 0.055, 0.045, WOOD_D, 0, s.chineY + 0.06, s.z);
    for (const side of [-1, 1]) {
      rBox(bp, 0.04, s.sheerY - s.chineY - 0.04, 0.045, WOOD_D,
        side * lerp(s.chineB, s.halfB, 0.46) * 0.90,
        lerp(s.chineY, s.sheerY, 0.50),
        s.z, 0, 0, side * -0.40);
    }
    if (w > 0.7) {
      // pequeños refuerzos laterales bajo la regala
      for (const side of [-1, 1]) {
        box(bp, 0.05, 0.035, 0.09, TRIM, side * (s.halfB - 0.07), s.sheerY - 0.07, s.z);
      }
    }
  }

  // tablillas del piso interior (pana)
  for (const dx of [-0.24, -0.08, 0.08, 0.24]) {
    box(bp, 0.13, 0.032, 1.98, Math.abs(dx) < 0.15 ? WOOD_L : WOOD, dx, 0.19, 0.08);
  }

  // bancadas (la central en z=0.16 coincide con WORLD.boatSeat)
  box(bp, 1.10, 0.055, 0.30, WOOD_L, 0, 0.46, 0.16);
  box(bp, 1.10, 0.035, 0.06, TRIM, 0, 0.43, 0.02);
  box(bp, 0.92, 0.055, 0.25, WOOD_L, 0, 0.46, -0.68);
  box(bp, 0.72, 0.055, 0.26, WOOD, 0, 0.45, 0.92);

  // cornamusa de latón y cabo enrollado en la cubierta de proa
  cyl(bp, 0.028, 0.034, 0.06, BRASS, 0, 0.63, -1.26, 6);
  box(bp, 0.18, 0.028, 0.04, BRASS, 0, 0.66, -1.26);
  const bowCoil = new THREE.TorusGeometry(0.11, 0.022, 6, 12);
  bowCoil.rotateX(Math.PI / 2);
  bowCoil.translate(0.12, 0.56, -1.04);
  bp.push(paint(bowCoil, ROPE));

  // chumaceras de latón en ambas bandas
  for (const side of [-1, 1]) {
    cyl(bp, 0.032, 0.036, 0.08, BRASS, side * 0.57, 0.56, -0.18, 7);
    // cañeros decorativos a popa
    rCyl(bp, 0.024, 0.024, 0.16, BRASS, side * 0.46, 0.58, 0.78, 6, 0.35, 0, side * -0.25);
  }

  // timón exterior y caña en la popa
  box(bp, 0.045, 0.44, 0.24, WOOD_D, 0, 0.30, 1.44);
  box(bp, 0.06, 0.05, 0.08, BRASS, 0, 0.46, 1.33);
  box(bp, 0.06, 0.05, 0.08, BRASS, 0, 0.22, 1.33);
  rBox(bp, 0.045, 0.045, 0.54, TRIM, 0, 0.60, 1.18, 0, -0.12);

  // argollas de latón en el espejo de popa
  for (const side of [-1, 1]) {
    const ring = new THREE.TorusGeometry(0.045, 0.012, 5, 10);
    ring.translate(side * 0.22, 0.48, 1.34);
    bp.push(paint(ring, BRASS));
  }

  // detalles de pesca en el interior: caja de aparejos y cubo achicador
  box(bp, 0.32, 0.17, 0.22, TACKLE, -0.26, 0.29, -0.26);
  box(bp, 0.34, 0.04, 0.24, WOOD_D, -0.26, 0.38, -0.26);
  box(bp, 0.10, 0.03, 0.03, BRASS, -0.26, 0.41, -0.26);
  cyl(bp, 0.125, 0.10, 0.19, BUCKET, 0.27, 0.30, 0.62, 9);
  cyl(bp, 0.128, 0.128, 0.018, IRON, 0.27, 0.37, 0.62, 9);

  // defensa (boyín) colgada a estribor
  cyl(bp, 0.075, 0.075, 0.24, BUOY_W, 0.64, 0.34, -0.45, 8);
  cyl(bp, 0.078, 0.078, 0.055, BUOY_R, 0.64, 0.42, -0.45, 8);
  cyl(bp, 0.078, 0.078, 0.055, BUOY_R, 0.64, 0.26, -0.45, 8);

  // poste y caperuza del farol de popa
  cyl(bp, 0.028, 0.038, 0.50, IRON, 0.36, 0.78, 1.08, 6);
  box(bp, 0.16, 0.035, 0.16, IRON, 0.36, 1.04, 1.08);
  box(bp, 0.14, 0.03, 0.14, IRON, 0.36, 0.85, 1.08);

  // carcasa del foco de proa (soporte + cilindro de latón/hierro)
  cyl(bp, 0.032, 0.04, 0.18, IRON, 0, 0.66, -1.44, 6);
  rCyl(bp, 0.095, 0.078, 0.18, BRASS, 0, 0.72, -1.46, 10, Math.PI / 2);
  rCyl(bp, 0.105, 0.105, 0.03, IRON, 0, 0.72, -1.55, 10, Math.PI / 2);

  // soporte lateral de la lámpara de candil (babor proa)
  rCyl(bp, 0.018, 0.022, 0.22, IRON, -0.52, 0.52, -0.72, 6, 0, 0, 0.62);
  box(bp, 0.11, 0.04, 0.11, IRON, -0.60, 0.56, -0.72);

  const boatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.06 });
  boatMat.userData.still = true;
  const boat = new THREE.Mesh(mergeGeometries(bp, false), boatMat);
  boat.position.set(WORLD.mooring.x, 0, WORLD.mooring.z);
  boat.rotation.order = 'YXZ';
  boat.visible = false;
  scene.add(boat);

  // Farol de popa (mantenido en boat.userData.lamp para boat.js)
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.16, 0.11),
    new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 })
  );
  lamp.position.set(0.36, 0.945, 1.08);
  boat.add(lamp);

  // Lente del foco de proa
  const bowLamp = new THREE.Mesh(
    new THREE.CircleGeometry(0.082, 10),
    new THREE.MeshLambertMaterial({ color: 0x2c2a24, emissive: 0xffe0a3, emissiveIntensity: 0, side: THREE.DoubleSide })
  );
  bowLamp.position.set(0, 0.72, -1.568);
  bowLamp.rotation.y = Math.PI;
  boat.add(bowLamp);

  // Haz volumétrico del foco de proa (lo enciende src/lamp.js en modo sail)
  const bowBeam = makeBowBeam();
  boat.add(bowBeam);

  // Lámpara turquesa de candil para pesca nocturna en mar abierto
  const candilLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 6),
    new THREE.MeshLambertMaterial({ color: 0x1e3838, emissive: 0x46e6d4, emissiveIntensity: 0 })
  );
  candilLamp.position.set(-0.60, 0.49, -0.72);
  boat.add(candilLamp);

  // Remos animados
  const leftOar = makeOar(-1);
  const rightOar = makeOar(1);
  boat.add(leftOar, rightOar);

  boat.userData.lamp = lamp;
  boat.userData.bowLamp = bowLamp;
  boat.userData.bowBeam = bowBeam;
  boat.userData.candilLamp = candilLamp;
  boat.userData.oars = { left: leftOar, right: rightOar };
  return boat;
}