import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from '../geometry.js';

// ---------- Aparejo: caña, figuras de cada mecánica, sedal, anillo y trayectoria ----------
// Cada mecánica tiene su objeto visible: la bolla roja (bolla), la veleta de punta
// naranja (fondo) y los señuelos (señuelo): uno distinto por cebo, con forma y
// animación propias para que se lean bien en la vista cenital.
const LINE_SEG = 14;
export const ROD_BASE_PITCH = -0.55;
export const DOTS = 12;

// Un estilo por nivel: caña [vara, ataduras, empuñadura, metal]
const ROD_STYLE = [
  [0xc9a45a, 0x7a5a28, 0x6a4a30, 0x8a7a5a],
  [0x3f8a5a, 0xe6dcc4, 0xb8905a, 0xb8c0c4],
  [0x1c1e22, 0xc8302c, 0x2a2a2e, 0xc8ced4],
  [0x3a4658, 0x5fd0ff, 0x1c2028, 0xe4ecf2],
  [0x1f7a80, 0xf0f4f4, 0x23282c, 0xd8e0e4],
  [0xf0e6cc, 0xc8382c, 0x5a2a20, 0xffd54a],
  [0x2a1a40, 0xe05fd0, 0x140e20, 0xa878ff],
  [0x0f1622, 0x5fd0ff, 0x1b0e28, 0xe05fd0],
];
// Carrete [cuerpo, detalle]
const REEL_STYLE = [
  [0x8a5a34, 0x5a3a22], [0xc8a040, 0x8a6a28], [0x2e343c, 0x101214],
  [0xa86a38, 0xe0a060], [0x9aa4ae, 0x4a525c], [0xffd54a, 0xc8382c],
  [0x3d2a5a, 0xe05fd0], [0x1b2840, 0x5fd0ff],
];
const LINE_COLOR = [0xd8d0a0, 0x6fd06a, 0xf4f8ff, 0x8fe8ff, 0xc0c8d0, 0xc090ff, 0x9b6ae8, 0xe05fd0];

const gear = { rod: 1, reel: 1, line: 1 };
let redress = null;

export function dressRod(rod, reel, line) {
  if (gear.rod === rod && gear.reel === reel && gear.line === line) return;
  Object.assign(gear, { rod, reel, line });
  redress?.();
}

const UP = new THREE.Vector3(0, 1, 0);
// Cilindro entre dos puntos
function seg(parts, a, b, r0, r1, hex, sides = 8) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  A.addScaledVector(d, 0.5);
  g.translate(A.x, A.y, A.z);
  parts.push(paint(g, hex));
}
function torus(parts, r, tube, hex, x, y, z, rx = 0, ry = 0) {
  const g = new THREE.TorusGeometry(r, tube, 6, 18);
  g.rotateX(rx);
  g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

// ---------- Señuelos: un modelo por cebo ----------
// Materiales propios para que cada uno se lea a su manera desde arriba.
const lureMetal = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 130, specular: 0xf0f8fc, side: THREE.DoubleSide });
const lureSoft = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x1e332c, side: THREE.DoubleSide });
const lureHard = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 85, specular: 0x8fa0ac, side: THREE.DoubleSide });
const lureGlowM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x2f5548, emissive: 0x6fe8b8, emissiveIntensity: 1.0, side: THREE.DoubleSide });
const lureSquidM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 65, specular: 0x6280a8, emissive: 0xa855ff, emissiveIntensity: 0.9, side: THREE.DoubleSide });
const lureAbyssCoreM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0xd8ecff, emissive: 0xe05fd0, emissiveIntensity: 1.15, side: THREE.DoubleSide });

// Cucharilla: hoja metálica alargada que gira sobre su eje y destella.
function buildSpoon() {
  const grp = new THREE.Group();
  const blade = new THREE.SphereGeometry(1, 20, 14);
  const bp = blade.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const cup = 0.12 * Math.cos(z * 1.5);
    bp.setXYZ(i, x * 0.44, y * 0.13 + cup * 0.5, z * 0.88);
  }
  blade.computeVertexNormals();
  const col = new Float32Array(bp.count * 3);
  const top = new THREE.Color(0xaeb9c4), belly = new THREE.Color(0xf4f8fb), flash = new THREE.Color(0xd8f4ff), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const k = THREE.MathUtils.smoothstep(bp.getY(i), -0.13, 0.16);
    tmp.copy(belly).lerp(top, k);
    if (Math.abs(bp.getX(i)) < 0.10) tmp.lerp(flash, 0.5);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  blade.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bladeMesh = new THREE.Mesh(blade, lureMetal);
  grp.add(bladeMesh);
  // Bola roja y anzuelo trasero: no giran con la hoja
  const bead = paint(new THREE.SphereGeometry(0.07, 8, 6), 0xe84a3c);
  bead.translate(0, 0, -0.62);
  const hook = new THREE.TorusGeometry(0.10, 0.015, 6, 12, Math.PI * 1.4);
  hook.rotateX(Math.PI / 2);
  hook.translate(0, -0.05, -0.80);
  const acc = new THREE.Mesh(mergeGeometries([bead, paint(hook, 0x9aa4ac)], false), lureHard);
  grp.add(acc);
  grp.userData = { blade: bladeMesh };
  grp.scale.setScalar(0.72);
  return grp;
}

// Vinilo: pez blando con cola de pala que ondea al nadar.
function buildVinyl() {
  const grp = new THREE.Group();
  const body = new THREE.SphereGeometry(1, 18, 12);
  const bp = body.attributes.position;
  const col = new Float32Array(bp.count * 3);
  const back = new THREE.Color(0x2f7a5a), belly = new THREE.Color(0xd8f0e0), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const taper = z < 0 ? 1 + 0.5 * z : 1 - 0.25 * z * z;
    bp.setXYZ(i, x * 0.30 * taper, y * 0.24 * taper, z * 0.95);
    const k = THREE.MathUtils.smoothstep(y, -0.24, 0.24);
    tmp.copy(belly).lerp(back, k);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.computeVertexNormals();
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const e1 = paint(new THREE.SphereGeometry(0.045, 8, 6), 0x101418); e1.translate(0.20, 0.05, 0.70);
  const e2 = paint(new THREE.SphereGeometry(0.045, 8, 6), 0x101418); e2.translate(-0.20, 0.05, 0.70);
  const bodyMesh = new THREE.Mesh(mergeGeometries([body, e1, e2], false), lureSoft);
  grp.add(bodyMesh);
  // Cola de pala: pivota en su punto de unión para ondularse
  const tailGeo = new THREE.SphereGeometry(1, 10, 8);
  tailGeo.scale(0.05, 0.34, 0.30);
  tailGeo.translate(0, 0, -0.22);
  const tailMesh = new THREE.Mesh(paint(tailGeo, 0x2a6a4f), lureSoft);
  tailMesh.position.set(0, 0, -0.92);
  grp.add(tailMesh);
  grp.userData = { body: bodyMesh, tail: tailMesh };
  grp.scale.setScalar(0.70);
  return grp;
}

// Popper: cuerpo rechoncho de superficie con cara cóncava que escupe agua.
function buildPopper() {
  const grp = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.34, 0.20, 0.95, 18, 1);
  body.rotateX(Math.PI / 2);   // la cara ancha mira a +Z (morro)
  const bp = body.attributes.position;
  const col = new Float32Array(bp.count * 3);
  const head = new THREE.Color(0xe84a3c), tailc = new THREE.Color(0xf2c14e), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const k = THREE.MathUtils.smoothstep(bp.getZ(i), -0.3, 0.3);
    tmp.copy(tailc).lerp(head, k);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.computeVertexNormals();
  const face = new THREE.CircleGeometry(0.30, 18);
  face.translate(0, 0, 0.478);
  const hook = new THREE.TorusGeometry(0.09, 0.014, 6, 12, Math.PI * 1.3);
  hook.rotateX(Math.PI / 2);
  hook.translate(0, -0.04, -0.60);
  const mesh = new THREE.Mesh(mergeGeometries([body, paint(face, 0x7a1f18), paint(hook, 0x8a949c)], false), lureHard);
  grp.add(mesh);
  grp.userData = { body: mesh };
  grp.scale.setScalar(0.82);
  return grp;
}

// Luminoso: cápsula emisiva que pulsa en la oscuridad.
function buildGlow() {
  const grp = new THREE.Group();
  const body = new THREE.SphereGeometry(1, 18, 12);
  body.scale(0.30, 0.30, 0.72);
  const bp = body.attributes.position;
  const col = new Float32Array(bp.count * 3);
  const c1 = new THREE.Color(0x9fffe0), c2 = new THREE.Color(0x3ecfa0), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const k = THREE.MathUtils.smoothstep(bp.getZ(i), -0.72, 0.72);
    tmp.copy(c2).lerp(c1, k);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.computeVertexNormals();
  const mesh = new THREE.Mesh(body, lureGlowM);
  grp.add(mesh);
  grp.userData = { body: mesh };
  grp.scale.setScalar(0.78);
  return grp;
}

// Calamar bioluminiscente (El Abismo): manto afilado con aletas delta y tentáculos móviles.
function buildBioSquid() {
  const grp = new THREE.Group();
  const mantle = new THREE.SphereGeometry(1, 18, 12);
  const mp = mantle.attributes.position;
  const col = new Float32Array(mp.count * 3);
  const tipCol = new THREE.Color(0x6bf2ff), midCol = new THREE.Color(0xd864ff), tmp = new THREE.Color();
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), y = mp.getY(i), z = mp.getZ(i);
    const taper = z > 0 ? 1 - 0.54 * z * z : 1 - 0.14 * z * z;
    mp.setXYZ(i, x * 0.28 * taper, y * 0.21 * taper, z * 0.84);
    const k = THREE.MathUtils.smoothstep(z, -0.45, 0.85);
    tmp.copy(midCol).lerp(tipCol, k * 0.72);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  mantle.computeVertexNormals();
  mantle.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const fins = [-1, 1].map((side) => {
    const fin = new THREE.CylinderGeometry(0.01, 0.24, 0.44, 4);
    fin.rotateX(Math.PI / 2);
    fin.scale(1.25, 0.14, 1.0);
    fin.rotateY(side * 0.24);
    fin.translate(side * 0.18, 0.02, 0.42);
    return paint(fin, 0xb854ff);
  });
  const head = paint(new THREE.SphereGeometry(0.20, 12, 8), 0x8d45d8);
  head.translate(0, 0, -0.32);
  const eyeL = paint(new THREE.SphereGeometry(0.055, 8, 6), 0x8af8ff); eyeL.translate(0.16, 0.10, -0.26);
  const eyeR = paint(new THREE.SphereGeometry(0.055, 8, 6), 0x8af8ff); eyeR.translate(-0.16, 0.10, -0.26);

  const bodyMesh = new THREE.Mesh(mergeGeometries([mantle, ...fins, head, eyeL, eyeR], false), lureSquidM);
  grp.add(bodyMesh);

  // Corona de 6 tentáculos que ondean detrás de la cabeza
  const tParts = [];
  const specs = [
    [-0.14, 0.02, 0.66, -0.22, 0xb85cff],
    [-0.07, 0.04, 0.56, -0.10, 0x68f4ff],
    [0.0,   0.05, 0.62,  0.00, 0xd864ff],
    [0.07,  0.04, 0.56,  0.10, 0x68f4ff],
    [0.14,  0.02, 0.66,  0.22, 0xb85cff],
    [0.0,  -0.05, 0.52,  0.03, 0x9b52e8],
  ];
  for (const [tx, ty, len, ang, hex] of specs) {
    const t = new THREE.CylinderGeometry(0.034, 0.008, len, 6);
    t.rotateX(Math.PI / 2);
    t.translate(0, 0, -len * 0.5);
    t.rotateY(ang);
    t.translate(tx, ty, 0);
    tParts.push(paint(t, hex));
  }
  const tentMesh = new THREE.Mesh(mergeGeometries(tParts, false), lureSquidM);
  tentMesh.position.set(0, 0, -0.40);
  grp.add(tentMesh);

  grp.userData = { body: bodyMesh, tentacles: tentMesh };
  grp.scale.setScalar(0.76);
  return grp;
}

// Jig abisal (El Abismo): rombo metálico biselado con cristal superior luminiscente y faldón en abanico.
function buildAbyssalJig() {
  const grp = new THREE.Group();

  // Chasis metálico facetado en rombo/punta de lanza (cero silueta de pez)
  const headCone = new THREE.CylinderGeometry(0.02, 0.34, 0.52, 4);
  headCone.rotateX(Math.PI / 2);
  headCone.scale(1.15, 0.34, 1.0);
  headCone.translate(0, 0, 0.36);

  const tailCone = new THREE.CylinderGeometry(0.34, 0.05, 0.42, 4);
  tailCone.rotateX(Math.PI / 2);
  tailCone.scale(1.15, 0.34, 1.0);
  tailCone.translate(0, 0, -0.11);

  const wings = [-1, 1].map((side) => {
    const w = new THREE.CylinderGeometry(0.01, 0.16, 0.32, 4);
    w.rotateX(Math.PI / 2);
    w.scale(1.25, 0.16, 1.0);
    w.rotateY(side * 0.48);
    w.translate(side * 0.24, 0.01, 0.02);
    return paint(w, 0x6f98c4);
  });

  const noseRing = new THREE.TorusGeometry(0.06, 0.016, 6, 12);
  noseRing.rotateX(Math.PI / 2);
  noseRing.translate(0, 0, 0.64);

  const hook = new THREE.TorusGeometry(0.11, 0.016, 6, 12, Math.PI * 1.4);
  hook.rotateX(Math.PI / 2);
  hook.translate(0, -0.04, -0.46);

  const bodyMesh = new THREE.Mesh(
    mergeGeometries([
      paint(headCone, 0x8cb8e4),
      paint(tailCone, 0x4d739e),
      ...wings,
      paint(noseRing, 0xb8d8f4),
      paint(hook, 0xb4c2d0),
    ], false),
    lureMetal
  );
  grp.add(bodyMesh);

  // Cristal romboidal superior y collar luminoso (siempre visibles desde arriba)
  const gemF = new THREE.CylinderGeometry(0.01, 0.21, 0.34, 4);
  gemF.rotateX(Math.PI / 2);
  gemF.scale(1.0, 0.48, 1.0);
  gemF.translate(0, 0.12, 0.26);

  const gemB = new THREE.CylinderGeometry(0.21, 0.01, 0.28, 4);
  gemB.rotateX(Math.PI / 2);
  gemB.scale(1.0, 0.48, 1.0);
  gemB.translate(0, 0.12, -0.05);

  const collar = new THREE.TorusGeometry(0.13, 0.024, 6, 16);
  collar.translate(0, 0.04, -0.32);

  const coreMesh = new THREE.Mesh(
    mergeGeometries([
      paint(gemF, 0x68f4ff),
      paint(gemB, 0xf274ff),
      paint(collar, 0x6bf2ff),
    ], false),
    lureAbyssCoreM
  );
  grp.add(coreMesh);

  // Faldón luminoso en abanico que ondula detrás del collar
  const sParts = [];
  const streamers = [
    [-0.09, 0.02, -0.36, 0xd864ff],
    [-0.04, 0.04, -0.18, 0x68f4ff],
    [0.0,   0.05,  0.00, 0xf274ff],
    [0.04,  0.04,  0.18, 0x68f4ff],
    [0.09,  0.02,  0.36, 0xd864ff],
  ];
  for (const [sx, sy, ang, hex] of streamers) {
    const st = new THREE.CylinderGeometry(0.028, 0.007, 0.54, 6);
    st.rotateX(Math.PI / 2);
    st.translate(0, 0, -0.27);
    st.rotateY(ang);
    st.translate(sx, sy, 0);
    sParts.push(paint(st, hex));
  }
  const skirtMesh = new THREE.Mesh(mergeGeometries(sParts, false), lureSquidM);
  skirtMesh.position.set(0, 0, -0.34);
  grp.add(skirtMesh);

  grp.userData = { body: bodyMesh, core: coreMesh, skirt: skirtMesh };
  grp.scale.setScalar(0.92);
  return grp;
}

export function createTackle(scene, camera) {
  // ---------- Caña ----------
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x555555 });
  const rod = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  const reelHolder = new THREE.Group();
  reelHolder.position.set(-0.075, 0.22, 0.03);
  reelHolder.rotation.y = 0.9;   // la cara del carrete mira hacia ti
  const reelBody = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  const spinner = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  reelHolder.add(reelBody, spinner);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe08a })
  );
  lantern.position.set(0, -0.19, 0);
  const tip = new THREE.Object3D();
  tip.position.y = 1.1;
  rod.add(body, reelHolder, lantern, tip);
  rod.position.set(0.42, -0.46, -0.75);
  rod.rotation.set(ROD_BASE_PITCH, 0.1, 0.06);
  rod.visible = false;   // andando no llevas caña
  camera.add(rod);

  function swap(mesh, parts) {
    mesh.geometry.dispose();
    mesh.geometry = mergeGeometries(parts, false);
  }

  function build() {
    const lv = THREE.MathUtils.clamp(gear.rod, 1, ROD_STYLE.length);
    const rv = THREE.MathUtils.clamp(gear.reel, 1, REEL_STYLE.length);
    const lineIdx = THREE.MathUtils.clamp(gear.line, 1, LINE_COLOR.length) - 1;
    const [blank, wrap, grip, metal] = ROD_STYLE[lv - 1];
    const [main, detail] = REEL_STYLE[rv - 1];
    const lineHex = LINE_COLOR[lineIdx];
    const p = [];
    seg(p, [0, -0.17, 0], [0, 0.14, 0], 0.036, 0.032, grip, 12);
    seg(p, [0, 0.14, 0], [0, 0.29, 0], 0.024, 0.024, metal, 12);   // portacarrete
    seg(p, [0, 0.29, 0], [0, 0.4, 0], 0.03, 0.022, grip, 12);
    seg(p, [0, 0.4, 0], [0, 1.1, 0], 0.019 + lv * 0.0008, 0.006, blank);
    seg(p, [0, -0.2, 0], [0, -0.17, 0], 0.042, 0.042, metal, 12);
    // ataduras: nudos en el bambú, franjas en las buenas
    const bands = lv === 1 ? 4 : 2 + lv;
    for (let i = 0; i < bands; i++) {
      const y = 0.43 + i * (0.5 / bands);
      const r = 0.022 - (y - 0.4) * 0.018;
      seg(p, [0, y, 0], [0, y + (lv >= 5 ? 0.035 : 0.014), 0], r, r, wrap);
    }
    // anillas y sedal a lo largo de la caña
    let prev = [-0.06, 0.26, 0.04];
    const guides = lv >= 4 ? 5 : lv >= 2 ? 4 : 3;
    for (let i = 1; i <= guides; i++) {
      const y = 0.4 + (i / guides) * 0.68;
      const z = 0.045 - (i / guides) * 0.03;
      torus(p, 0.022 - i * 0.0025, 0.0035, metal, 0, y, z, Math.PI / 2);
      seg(p, [0, y, 0], [0, y, z - 0.012], 0.003, 0.003, metal, 4);
      seg(p, prev, [0, y, z], 0.0022, 0.0022, lineHex, 4);
      prev = [0, y, z];
    }
    seg(p, prev, [0, 1.1, 0], 0.0022, 0.0022, lineHex, 4);
    swap(body, p);

    // carrete: crece con el nivel
    const R = 0.052 + rv * 0.004;
    const f = [];
    seg(f, [0.02, 0, 0], [0.075, 0, -0.02], 0.009, 0.009, detail);   // pie
    seg(f, [0.012, 0, 0], [0.028, 0, 0], R, R, main, 20);
    seg(f, [-0.022, 0, 0], [0.012, 0, 0], R * 0.68, R * 0.68, lineHex, 20);   // bobina llena
    if (rv === 3 || rv === 5 || rv >= 7) torus(f, R, 0.008, detail, 0.02, 0, 0, 0, Math.PI / 2);
    swap(reelBody, f);

    const s = [];
    seg(s, [-0.034, 0, 0], [-0.022, 0, 0], R * 0.92, R * 0.92, main, 20);
    torus(s, R * 0.9, 0.006, detail, -0.034, 0, 0, 0, Math.PI / 2);
    const spokes = rv >= 4 ? 6 : 3;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      seg(s, [-0.038, 0, 0], [-0.038, Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78], 0.006, 0.006, detail, 6);
    }
    seg(s, [-0.052, 0, 0], [-0.034, 0, 0], 0.016, 0.018, detail, 10);
    seg(s, [-0.05, 0, 0], [-0.05, R * 1.15, 0], 0.007, 0.007, metal, 6);   // manivela
    seg(s, [-0.085, R * 1.15, 0], [-0.045, R * 1.15, 0], 0.013, 0.013, grip, 8);
    swap(spinner, s);
    lantern.visible = lv >= 6;
    lantern.material.color.setHex(lv >= 8 ? 0x5fd0ff : lv === 7 ? 0xe05fd0 : 0xffe08a);
  }

  // ---------- Bolla (mecánica bolla) ----------
  const ball = new THREE.SphereGeometry(0.09, 12, 10);
  const bc = ball.attributes.position.count;
  const bd = new Float32Array(bc * 3);
  const red = new THREE.Color(0xe84a3c);
  const white = new THREE.Color(0xf4f4f0);
  for (let i = 0; i < bc; i++) {
    const c = ball.attributes.position.getY(i) > 0.01 ? red : white;
    bd[i * 3] = c.r; bd[i * 3 + 1] = c.g; bd[i * 3 + 2] = c.b;
  }
  ball.setAttribute('color', new THREE.BufferAttribute(bd, 3));
  const stick = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6);
  stick.translate(0, 0.13, 0);
  const bobber = new THREE.Mesh(
    mergeGeometries([ball, paint(stick, 0xffb347)], false),
    new THREE.MeshLambertMaterial({ vertexColors: true })
  );
  bobber.visible = false;
  scene.add(bobber);

  // ---------- Veleta (mecánica fondo) ----------
  // Es lo único que se ve del cebo hundido: alta, con franja blanca y punta viva.
  const stem = new THREE.CylinderGeometry(0.028, 0.038, 0.4, 8);
  const band = new THREE.CylinderGeometry(0.045, 0.045, 0.07, 8);
  band.translate(0, 0.17, 0);
  const cap = new THREE.CylinderGeometry(0.05, 0.045, 0.13, 8);
  cap.translate(0, 0.27, 0);
  const knob = new THREE.SphereGeometry(0.06, 10, 8);
  knob.translate(0, 0.36, 0);
  const quill = new THREE.Mesh(
    mergeGeometries([
      paint(stem, 0x2a3a30), paint(band, 0xf4f4f0), paint(cap, 0xff5a1f), paint(knob, 0xff5a1f),
    ], false),
    new THREE.MeshLambertMaterial({ vertexColors: true })
  );
  quill.visible = false;
  scene.add(quill);

  // ---------- Señuelos (mecánica señuelo): uno por cebo ----------
  // Grupo contenedor: la vista cenital elige cuál mostrar según el cebo activo.
  const lure = new THREE.Group();
  lure.rotation.order = 'YXZ';
  const lures = {
    cucharilla: buildSpoon(),
    vinilo: buildVinyl(),
    popper: buildPopper(),
    luminoso: buildGlow(),
    calamar_lum: buildBioSquid(),
    jig_abisal: buildAbyssalJig(),
  };
  for (const k of Object.keys(lures)) {
    lures[k].visible = false;
    lure.add(lures[k]);
  }
  lure.visible = false;
  scene.add(lure);

  function setLure(baitId) {
    const key = lures[baitId] ? baitId : 'cucharilla';
    for (const [k, g] of Object.entries(lures)) g.visible = (k === key);
    return key;
  }
  setLure('cucharilla');

  // ---------- Sedal hasta el agua: tramos con grosor ----------
  const lineMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9 });
  const line = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), lineMat, LINE_SEG - 1);
  line.frustumCulled = false;
  line.visible = false;
  scene.add(line);

  // ---------- Anillo y trayectoria ----------
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3ee6a8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.renderOrder = 2;
  ring.visible = false;
  scene.add(ring);

  const dotArr = new Float32Array(DOTS * 3);
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(dotArr, 3));
  const dots = new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: 0xffd54a, size: 0.09, transparent: true, opacity: 0.9 }));
  dots.frustumCulled = false;
  dots.visible = false;
  scene.add(dots);

  const _v = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _prev = new THREE.Vector3();
  const _d = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  let lastLen = 0;

  function updateLine(A, B, sag) {
    const len = A.distanceTo(B);
    // La manivela gira según se recoge o se suelta sedal
    spinner.rotation.x += THREE.MathUtils.clamp(lastLen - len, -0.3, 0.3) * 8;
    lastLen = len;
    lineMat.color.set(LINE_COLOR[THREE.MathUtils.clamp(gear.line, 1, LINE_COLOR.length) - 1]);
    _mid.addVectors(A, B).multiplyScalar(0.5);
    _mid.y -= len * sag * 0.5 + 0.05;
    _prev.copy(A);
    for (let i = 1; i < LINE_SEG; i++) {
      const k = i / (LINE_SEG - 1);
      _a.lerpVectors(A, _mid, k);
      _b.lerpVectors(_mid, B, k);
      _v.lerpVectors(_a, _b, k);
      _d.subVectors(_v, _prev);
      const l = _d.length();
      dummy.position.addVectors(_prev, _v).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(UP, _d.normalize());
      // Grosor mínimo según la distancia, para que no desaparezca a lo lejos
      const r = Math.max(0.0022 + gear.line * 0.0003, dummy.position.distanceTo(camera.position) * 0.0008);
      dummy.scale.set(r, l, r);
      dummy.updateMatrix();
      line.setMatrixAt(i - 1, dummy.matrix);
      _prev.copy(_v);
    }
    line.instanceMatrix.needsUpdate = true;
  }

  redress = build;
  build();

  return { rod, tip, bobber, quill, lure, lures, setLure, line, ring, dots, dotArr, dotGeo, updateLine };
}