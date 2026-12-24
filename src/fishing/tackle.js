import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from '../geometry.js';

// ---------- Aparejo: caña, figuras de cada mecánica, sedal, anillo y trayectoria ----------
// Cada mecánica tiene su objeto visible: la bolla roja (bolla), la veleta de punta
// naranja (fondo) y la cucharilla metálica (señuelo).
const LINE_SEG = 14;
export const ROD_BASE_PITCH = -0.55;
export const DOTS = 12;

export function createTackle(scene, camera) {
  // ---------- Caña ----------
  const rod = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.03, 1.5, 6),
    new THREE.MeshLambertMaterial({ color: 0x8a5a3a })
  );
  shaft.position.y = 0.35;
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8),
    new THREE.MeshLambertMaterial({ color: 0x2a2018 })
  );
  handle.position.y = -0.55;
  const tip = new THREE.Object3D();
  tip.position.y = 1.1;
  rod.add(shaft, handle, tip);
  rod.position.set(0.42, -0.46, -0.75);
  rod.rotation.set(ROD_BASE_PITCH, 0.1, 0.06);
  rod.visible = false;   // andando no llevas caña
  camera.add(rod);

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

  // ---------- Sedal ----------
  const lineArr = new Float32Array(LINE_SEG * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lineArr, 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xd8e8ee, transparent: true, opacity: 0.75 }));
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
  function updateLine(A, B, sag) {
    _mid.addVectors(A, B).multiplyScalar(0.5);
    _mid.y -= A.distanceTo(B) * sag * 0.5 + 0.05;
    for (let i = 0; i < LINE_SEG; i++) {
      const k = i / (LINE_SEG - 1);
      _a.lerpVectors(A, _mid, k);
      _b.lerpVectors(_mid, B, k);
      _v.lerpVectors(_a, _b, k);
      lineArr[i * 3] = _v.x;
      lineArr[i * 3 + 1] = _v.y;
      lineArr[i * 3 + 2] = _v.z;
    }
    lineGeo.attributes.position.needsUpdate = true;
  }
  return { rod, tip, bobber, quill, lure, line, ring, dots, dotArr, dotGeo, updateLine };
}