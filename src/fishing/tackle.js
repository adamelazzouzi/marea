import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from '../geometry.js';

// ---------- Aparejo: caña, figuras de cada mecánica, sedal, anillo y trayectoria ----------
// Cada mecánica tiene su objeto visible: la bolla roja (bolla), la veleta de punta
// naranja (fondo) y la cucharilla metálica (señuelo).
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
];
// Carrete [cuerpo, detalle]
const REEL_STYLE = [
  [0x8a5a34, 0x5a3a22], [0xc8a040, 0x8a6a28], [0x2e343c, 0x101214],
  [0xa86a38, 0xe0a060], [0x9aa4ae, 0x4a525c], [0xffd54a, 0xc8382c],
];
const LINE_COLOR = [0xd8d0a0, 0x6fd06a, 0xf4f8ff, 0x8fe8ff, 0xc0c8d0, 0xc090ff];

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
    const lv = gear.rod, rv = gear.reel;
    const [blank, wrap, grip, metal] = ROD_STYLE[lv - 1];
    const [main, detail] = REEL_STYLE[rv - 1];
    const lineHex = LINE_COLOR[gear.line - 1];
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
    if (rv === 3 || rv === 5) torus(f, R, 0.008, detail, 0.02, 0, 0, 0, Math.PI / 2);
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
    lantern.visible = lv === 6;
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

  // ---------- Cucharilla (mecánica señuelo) ----------
  const lureGeo = new THREE.SphereGeometry(0.1, 10, 8);
  lureGeo.scale(1, 0.5, 1.7);
  const lure = new THREE.Mesh(
    lureGeo,
    new THREE.MeshPhongMaterial({ color: 0xd8e4ea, shininess: 60, specular: 0x99bbcc })
  );
  lure.visible = false;
  scene.add(lure);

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
    lineMat.color.set(LINE_COLOR[gear.line - 1]);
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
  return { rod, tip, bobber, quill, lure, line, ring, dots, dotArr, dotGeo, updateLine };
}