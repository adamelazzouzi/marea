import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, cyl, paint } from '../geometry.js';
import { WORLD } from '../config.js';

export function createClouds(scene) {
  // ---------- Nubes ----------
  // OPTIMIZACIÓN iGPU: Solo 2 nubes en vez de 4. Las otras dos estaban a z=-140/-150,
  // casi siempre fuera de la niebla útil. Con 2 basta para dar vida al cielo
  // y se ahorran 2 draw calls con blend aditivo (caros en iGPU antigua).
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xe89a6a, transparent: true, opacity: 0.8, fog: false });
  for (const [x, y, z, s] of [[-40, 30, -120, 1], [70, 26, -110, 0.8]]) {
    const cp = [];
    box(cp, 7, 0.6, 1.8, 0xffffff, 0, 0, 0);
    box(cp, 4, 0.5, 1.4, 0xffffff, 3.4, 0.5, 0.3);
    box(cp, 3, 0.4, 1.2, 0xffffff, -3.2, 0.4, -0.2);
    const m = new THREE.Mesh(mergeGeometries(cp, false), cloudMat);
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
  // Eslora a lo largo de Z: la proa mira a -Z, que es hacia donde miras con yaw 0.
  // CORRECCIÓN: el farol va a POPA (detrás de la cámara). En la proa tapaba media
  // pantalla; ahora se ve desde el muelle cuando está amarrada y no estorba al remar.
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
  // OPTIMIZACIÓN: Phong mate (shininess 0) en vez de Standard: madera sin brillo.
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