import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD } from '../config.js';
import { paint, box, cyl } from '../geometry.js';
import { PIER, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

// ---------- Silla, caña apoyada, barandillas, cartel y farol ----------
export function createProps(scene, { parts, circles, boxes, addShadow }) {
  // ---------- El muelle: silla, caña apoyada, cubo y barandillas ----------
  const seat = WORLD.seat;
  box(parts, 0.5, 0.06, 0.46, WOOD, seat.x, 1.06, seat.z);
  for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]])
    box(parts, 0.05, 0.45, 0.05, POST, seat.x + dx, 0.83, seat.z + dz);
  box(parts, 0.5, 0.55, 0.05, WOOD, seat.x, 1.36, seat.z + 0.26);
  circles.push({ x: seat.x, z: seat.z, r: 0.36 });
  addShadow(seat.x, seat.z, 0.42);
  cyl(parts, 0.14, 0.11, 0.2, 0x3a6a7a, 1.02, PIER.deck + 0.1, 9.85, 10);
  circles.push({ x: 1.02, z: 9.85, r: 0.16 });

  // barandillas con colisión: nadie se cae al mar ni se sale por los lados
  for (const s of [-1, 1]) {
    box(parts, 0.06, 0.05, 9.2, WOOD_D, s * 1.27, 1.04, 8.9);
    for (const z of [4.5, 6.7, 8.9, 11.1, 13.3]) box(parts, 0.05, 0.45, 0.05, POST, s * 1.27, 0.83, z);
    // Caja siempre con x0 < x1: el tope es simétrico a ambos lados.
    boxes.push({ x0: s * 1.27 - 0.05, z0: 4.3, x1: s * 1.27 + 0.05, z1: 13.55 });
  }
  box(parts, 2.6, 0.05, 0.06, WOOD_D, 0, 1.04, 4.24);
  boxes.push({ x0: -1.32, z0: 4.16, x1: 1.32, z1: 4.3 });

  // la caña apoyada en la silla: desaparece cuando te sientas (la has cogido)
  const rodParts = [];
  const shaft = new THREE.CylinderGeometry(0.012, 0.026, 1.45, 6);
  shaft.rotateZ(0.32); shaft.rotateX(-0.18);
  shaft.translate(seat.x + 0.33, 1.42, seat.z + 0.3);
  rodParts.push(paint(shaft, 0x8a5a3a));
  const grip = new THREE.CylinderGeometry(0.032, 0.032, 0.3, 6);
  grip.rotateZ(0.32); grip.rotateX(-0.18);
  grip.translate(seat.x + 0.11, 0.78, seat.z + 0.24);
  rodParts.push(paint(grip, 0x2a2018));
  // OPTIMIZACIÓN: Lambert en vez de Standard.
  const chairRod = new THREE.Mesh(mergeGeometries(rodParts, false), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(chairRod);

  // ---------- Cartel y farol del sendero ----------
  const signG = groundAt(1.35, 15.6);
  cyl(parts, 0.04, 0.05, 1.1, POST, 1.35, signG + 0.55, 15.6, 6);
  box(parts, 0.52, 0.2, 0.05, WOOD, 1.35, signG + 1.05, 15.6);
  const arrow = new THREE.ConeGeometry(0.09, 0.24, 4);
  arrow.rotateX(-Math.PI / 2);
  arrow.translate(1.35, signG + 1.05, 15.42);
  parts.push(paint(arrow, 0xd8b84a));
  circles.push({ x: 1.35, z: 15.6, r: 0.12 });

  const lampG = groundAt(1.7, 17.7);
  cyl(parts, 0.035, 0.05, 1.9, POST, 1.7, lampG + 0.95, 17.7, 6);
  box(parts, 0.16, 0.05, 0.16, 0x3a3226, 1.7, lampG + 1.98, 17.7);
  circles.push({ x: 1.7, z: 17.7, r: 0.12 });
  // OPTIMIZACIÓN: Lambert emisivo en vez de Standard.
  const pathLampMat = new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 });
  const pathLamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), pathLampMat);
  pathLamp.position.set(1.7, lampG + 1.88, 17.7);
  scene.add(pathLamp);

  return { chairRod, pathLampMat };
}