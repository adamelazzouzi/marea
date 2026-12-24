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
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xe89a6a, vertexColors: true, transparent: true, opacity: 0.8, fog: false,
  });
  const places = [
    [-90, 34, -150, 1.2], [-40, 30, -120, 1], [5, 44, -180, 1.5], [55, 38, -160, 1.1],
    [70, 26, -110, 0.8], [115, 46, -170, 1.3], [-125, 42, -130, 0.9],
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

export function createBoat(scene) {
  // ---------- Barca ----------
  // Eslora a lo largo de Z: la proa mira a -Z. El farol va a popa.
  const bp = [];
  const HULL = 0x7a5a3a, PLANK = 0x8a6a4a, TRIM = 0x5f4a34;
  box(bp, 0.95, 0.12, 2.40, HULL, 0, 0.16, 0);
  box(bp, 0.09, 0.34, 2.40, PLANK, 0.50, 0.36, 0);
  box(bp, 0.09, 0.34, 2.40, PLANK, -0.50, 0.36, 0);
  box(bp, 0.95, 0.34, 0.10, PLANK, 0, 0.36, -1.20);
  box(bp, 0.95, 0.34, 0.10, PLANK, 0, 0.36, 1.20);
  box(bp, 1.02, 0.05, 0.10, TRIM, 0, 0.55, -1.20);
  box(bp, 1.02, 0.05, 0.10, TRIM, 0, 0.55, 1.20);
  box(bp, 0.90, 0.06, 0.30, 0x9a7a52, 0, 0.52, 0.16);     // bancada: aquí te sientas
  box(bp, 0.90, 0.06, 0.26, 0x9a7a52, 0, 0.52, -0.72);
  box(bp, 0.90, 0.05, 0.22, TRIM, 0, 0.30, 0.85);
  for (const s of [-1, 1]) {
    cyl(bp, 0.035, 0.035, 0.14, TRIM, s * 0.52, 0.58, -0.20, 6);
    const oar = new THREE.BoxGeometry(0.06, 0.05, 1.55);
    oar.rotateY(s * 0.34);
    oar.rotateX(-0.10);
    oar.translate(s * 0.78, 0.60, 0.30);
    bp.push(paint(oar, 0xa08050));
    const blade = new THREE.BoxGeometry(0.16, 0.03, 0.34);
    blade.rotateY(s * 0.34);
    blade.translate(s * 1.02, 0.55, 1.00);
    bp.push(paint(blade, 0x8a6a4a));
  }
  // poste y caperuza del farol, en la esquina de popa
  cyl(bp, 0.03, 0.04, 0.46, TRIM, 0.34, 0.78, 1.02, 6);
  box(bp, 0.16, 0.04, 0.16, 0x3a3226, 0.34, 1.03, 1.02);
  const boat = new THREE.Mesh(
    mergeGeometries(bp, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  boat.position.set(WORLD.mooring.x, 0, WORLD.mooring.z);
  boat.rotation.order = 'YXZ';
  scene.add(boat);
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.15, 0.12),
    new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 })
  );
  lamp.position.set(0.34, 0.94, 1.02);
  boat.add(lamp);
  boat.userData.lamp = lamp;
  return boat;
}