import * as THREE from 'three';
import { paint, box, cyl } from '../geometry.js';
import { HUT, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

// Triángulo suelto (para los frontones del tejado), con normal y doble cara
function tri(parts, a, b, c, hex) {
  const g = new THREE.BufferGeometry();
  const verts = new Float32Array([...a, ...b, ...c, ...a, ...c, ...b]);
  g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  g.computeVertexNormals();
  parts.push(paint(g, hex));
}

export function createHut(scene, { parts, circles, boxes, addShadow }) {
  // ---------- La choza ----------
  const { cx, cz, hx, hz, floor, wallH, wallT, doorW } = HUT;
  const wallTop = floor + wallH;
  // suelo de tablas
  for (let i = 0; i < 6; i++) box(parts, hx * 2 - 0.1, 0.08, (hz * 2 - 0.1) / 6 - 0.03, i % 2 ? WOOD : WOOD_D, cx, floor - 0.04, cz - hz + (i + 0.5) * (hz * 2 / 6));
  const wall = (x0, z0, x1, z1) => {
    box(parts, x1 - x0, wallH, z1 - z0, WOOD, (x0 + x1) / 2, floor + wallH / 2, (z0 + z1) / 2);
    boxes.push({ x0, z0, x1, z1 });
  };
  // paredes: atrás, lados y frente con hueco de puerta (1,5 m: se pasa holgado)
  wall(cx - hx, cz + hz - wallT, cx + hx, cz + hz);
  wall(cx - hx, cz - hz, cx - hx + wallT, cz + hz);
  wall(cx + hx - wallT, cz - hz, cx + hx, cz + hz);
  wall(cx - hx, cz - hz, cx - doorW / 2, cz - hz + wallT);
  wall(cx + doorW / 2, cz - hz, cx + hx, cz - hz + wallT);
  // dintel sobre la puerta (no colisiona: va por encima de la cabeza)
  box(parts, doorW, wallH - 1.95, wallT, WOOD_D, cx, floor + 1.95 + (wallH - 1.95) / 2, cz - hz + wallT / 2);
  // marco de la puerta
  box(parts, 0.08, 1.95, wallT + 0.06, POST, cx - doorW / 2, floor + 0.975, cz - hz + wallT / 2);
  box(parts, 0.08, 1.95, wallT + 0.06, POST, cx + doorW / 2, floor + 0.975, cz - hz + wallT / 2);
  // tejado a dos aguas + frontones
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(hx * 2 + 0.8, 0.1, 2.75);
    g.rotateX(s * 0.62);
    g.translate(cx, wallTop + 0.42, cz + s * 1.18);
    parts.push(paint(g, 0x9a5a3c));
  }
  tri(parts, [cx - hx, wallTop, cz - hz + 0.02], [cx + hx, wallTop, cz - hz + 0.02], [cx, wallTop + 0.95, cz - hz + 0.02], WOOD_D);
  tri(parts, [cx - hx, wallTop, cz + hz - 0.02], [cx + hx, wallTop, cz + hz - 0.02], [cx, wallTop + 0.95, cz + hz - 0.02], WOOD_D);
  addShadow(cx, cz, hx + 0.6, 0.85);
  // cama (marco, colchón, almohada, manta) contra la pared este
  box(parts, 1.15, 0.22, 2.25, WOOD_D, 4.7, floor + 0.11, 23.0);
  box(parts, 1.0, 0.14, 2.05, 0xd8d0c0, 4.7, floor + 0.29, 23.0);
  box(parts, 0.7, 0.1, 0.4, 0xf0ece0, 4.7, floor + 0.4, 23.85);
  box(parts, 1.02, 0.07, 1.3, 0xb05a3c, 4.7, floor + 0.38, 22.45);
  box(parts, 1.15, 0.6, 0.08, POST, 4.7, floor + 0.5, 24.12);
  boxes.push({ x0: 4.12, z0: 21.85, x1: 5.28, z1: 24.2 });
  // mesa + banco + farol
  box(parts, 1.05, 0.06, 0.7, WOOD, 1.7, floor + 0.72, 23.55);
  for (const [dx, dz] of [[-0.45, -0.28], [0.45, -0.28], [-0.45, 0.28], [0.45, 0.28]])
    box(parts, 0.07, 0.7, 0.07, POST, 1.7 + dx, floor + 0.35, 23.55 + dz);
  boxes.push({ x0: 1.15, z0: 23.2, x1: 2.25, z1: 23.9 });
  box(parts, 0.34, 0.05, 0.34, WOOD, 1.7, floor + 0.42, 22.7);
  cyl(parts, 0.05, 0.06, 0.4, POST, 1.7, floor + 0.2, 22.7, 6);
  boxes.push({ x0: 1.5, z0: 22.5, x1: 1.9, z1: 22.9 });
  box(parts, 0.13, 0.04, 0.13, 0x3a3226, 1.7, floor + 0.78, 23.55);
  // estantería con libros contra la pared oeste
  box(parts, 0.24, 0.05, 0.95, WOOD, cx - hx + wallT + 0.12, floor + 1.45, 23.3);
  box(parts, 0.16, 0.22, 0.1, 0xa05038, cx - hx + wallT + 0.12, floor + 1.58, 23.05);
  box(parts, 0.16, 0.19, 0.1, 0x3a6a8a, cx - hx + wallT + 0.12, floor + 1.565, 23.2);
  box(parts, 0.16, 0.24, 0.1, 0xd8b84a, cx - hx + wallT + 0.12, floor + 1.59, 23.36);
  // cofre y alfombra
  box(parts, 0.62, 0.34, 0.42, 0x7a5a3a, 4.85, floor + 0.17, 21.5);
  box(parts, 0.66, 0.1, 0.46, WOOD_D, 4.85, floor + 0.39, 21.5);
  box(parts, 0.66, 0.05, 0.1, 0x4a4f57, 4.85, floor + 0.3, 21.5);
  boxes.push({ x0: 4.5, z0: 21.2, x1: 5.2, z1: 21.8 });
  box(parts, 1.7, 0.02, 1.15, 0x9a4a3c, 3.0, floor + 0.012, 22.5);
  // barril fuera, junto a la puerta
  cyl(parts, 0.26, 0.22, 0.55, 0x7a5a3a, 5.95, groundAt(5.95, 20.9) + 0.27, 20.9, 10);
  cyl(parts, 0.27, 0.27, 0.04, 0x4a4f57, 5.95, groundAt(5.95, 20.9) + 0.42, 20.9, 10);
  circles.push({ x: 5.95, z: 20.9, r: 0.3 });
  addShadow(5.95, 20.9, 0.34);
  // ventana (panel emisivo) y farol: se encienden de noche, los mueve island.update
  // OPTIMIZACIÓN: Lambert emisivo en vez de Standard.
  const windowMat = new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 });
  const windowPane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.55), windowMat);
  windowPane.position.set(cx, floor + 1.5, cz + hz - wallT - 0.01);
  windowPane.rotation.y = Math.PI;
  scene.add(windowPane);
  box(parts, 0.84, 0.06, 0.05, POST, cx, floor + 1.8, cz + hz - wallT - 0.02);
  box(parts, 0.84, 0.06, 0.05, POST, cx, floor + 1.2, cz + hz - wallT - 0.02);
  const lanternMat = new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffb347, emissiveIntensity: 0 });
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.1), lanternMat);
  lantern.position.set(1.7, floor + 0.88, 23.55);
  scene.add(lantern);
  const hutLight = new THREE.PointLight(0xffb347, 0, 10, 2);
  hutLight.position.set(1.7, floor + 1.1, 23.4);
  scene.add(hutLight);
  return { windowMat, lanternMat, hutLight };
}