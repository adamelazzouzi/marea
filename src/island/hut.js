import * as THREE from 'three';
import { paint, box, cyl } from '../geometry.js';
import { HUT, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

const STONE = 0x7a7c80, STONE_D = 0x5e6066, TRIM = 0xe6dcc4;
const ROOF = 0x9a4a34, ROOF_D = 0x7e3a2a;

// Triángulo suelto (para los frontones del tejado), con normal y doble cara
function tri(parts, a, b, c, hex) {
  const g = new THREE.BufferGeometry();
  const verts = new Float32Array([...a, ...b, ...c, ...a, ...c, ...b]);
  g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  g.computeVertexNormals();
  parts.push(paint(g, hex));
}

// Faldón inclinado sobre el eje X
function slab(parts, w, h, d, hex, x, y, z, angle) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(angle);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function createHut(scene, { parts, circles, boxes }) {
  // ---------- La casa del farero ----------
  const { cx, cz, hx, hz, floor, wallH, wallT, doorW, porch } = HUT;
  const top = floor + wallH;
  const front = cz - hz, back = cz + hz, edge = front - porch;

  // cimiento de piedra y escalón
  for (const [w, d, x, z] of [
    [hx * 2 + 0.2, 0.25, cx, back], [hx * 2 + 0.2, 0.25, cx, edge],
    [0.25, hz * 2 + porch, cx - hx, cz - porch / 2], [0.25, hz * 2 + porch, cx + hx, cz - porch / 2],
  ]) box(parts, w, 0.55, d, STONE_D, x, floor - 0.36, z);
  box(parts, 2.0, 0.14, 0.4, STONE, cx, floor - 0.14, edge - 0.25);

  // suelo de tablas, dentro y en el porche
  const depth = hz * 2 + porch, n = 14;
  for (let i = 0; i < n; i++) {
    box(parts, hx * 2, 0.08, depth / n - 0.025, i % 2 ? WOOD : WOOD_D, cx, floor - 0.04, edge + (i + 0.5) * depth / n);
  }

  // paredes de tablas horizontales
  const wall = (x0, z0, x1, z1) => {
    for (let i = 0; i < 9; i++) {
      const h = wallH / 9;
      box(parts, x1 - x0, h - 0.012, z1 - z0, i % 2 ? WOOD : 0x80603f, (x0 + x1) / 2, floor + (i + 0.5) * h, (z0 + z1) / 2);
    }
    boxes.push({ x0, z0, x1, z1 });
  };
  wall(cx - hx, back - wallT, cx + hx, back);
  wall(cx - hx, front, cx - hx + wallT, back);
  wall(cx + hx - wallT, front, cx + hx, back);
  wall(cx - hx, front, cx - doorW / 2, front + wallT);
  wall(cx + doorW / 2, front, cx + hx, front + wallT);
  // dintel, marco de puerta y esquineras
  box(parts, doorW, wallH - 2.15, wallT, WOOD_D, cx, floor + 2.15 + (wallH - 2.15) / 2, front + wallT / 2);
  for (const s of [-1, 1]) box(parts, 0.1, 2.15, wallT + 0.08, TRIM, cx + s * doorW / 2, floor + 1.075, front + wallT / 2);
  box(parts, doorW + 0.2, 0.1, wallT + 0.08, TRIM, cx, floor + 2.2, front + wallT / 2);
  for (const x of [cx - hx, cx + hx]) {
    for (const z of [front, back]) box(parts, 0.2, wallH, 0.2, POST, x, floor + wallH / 2, z);
  }

  // tejado a dos aguas con hileras de tejas y frontones en los costados
  const rise = 1.5, run = hz + 0.45, k = rise / hz, a = Math.atan(k);
  for (const s of [-1, 1]) {
    slab(parts, hx * 2 + 0.7, 0.1, run / Math.cos(a), ROOF_D, cx, top + rise - k * run / 2, cz + s * run / 2, s * a);
    for (let i = 0; i < 6; i++) {
      const d = (i + 0.5) * run / 6;
      slab(parts, hx * 2 + 0.75, 0.05, run / 6 / Math.cos(a) + 0.03, i % 2 ? ROOF : 0xa85a3e,
        cx, top + rise - k * d + 0.09, cz + s * d, s * a);
    }
  }
  box(parts, hx * 2 + 0.8, 0.14, 0.22, POST, cx, top + rise + 0.1, cz);
  for (const s of [-1, 1]) {
    const x = cx + s * (hx - 0.02);
    tri(parts, [x, top, front], [x, top, back], [x, top + rise, cz], WOOD_D);
  }

  // porche: tejadillo, postes y barandillas laterales
  slab(parts, hx * 2 + 0.4, 0.08, 1.76, ROOF_D, cx, floor + 2.08, front - 0.85, -0.2);
  for (const x of [cx - hx + 0.1, cx - 1.2, cx + 1.2, cx + hx - 0.1]) {
    cyl(parts, 0.07, 0.08, 1.85, TRIM, x, floor + 0.925, edge + 0.12, 8);
    circles.push({ x, z: edge + 0.12, r: 0.09 });
  }
  for (const s of [-1, 1]) {
    const x = cx + s * (hx - 0.1);
    box(parts, 0.08, 0.08, porch, TRIM, x, floor + 0.95, front - porch / 2);
    for (let i = 1; i < 5; i++) box(parts, 0.05, 0.95, 0.05, POST, x, floor + 0.475, edge + i * porch / 5);
    boxes.push({ x0: x - 0.06, z0: edge, x1: x + 0.06, z1: front });
  }

  // chimenea de piedra
  box(parts, 1.3, 1.1, 0.5, STONE, 1.6, floor + 0.55, back - wallT - 0.25);
  box(parts, 1.5, 0.1, 0.62, STONE_D, 1.6, floor + 1.15, back - wallT - 0.28);
  box(parts, 0.7, 4.3, 0.45, STONE, 1.6, floor + 2.15, back - 0.05);
  box(parts, 0.85, 0.14, 0.6, STONE_D, 1.6, floor + 4.35, back - 0.05);
  boxes.push({ x0: 0.95, z0: back - 0.65, x1: 2.25, z1: back });

  // cama contra la pared este
  box(parts, 1.15, 0.24, 2.25, WOOD_D, 5.6, floor + 0.12, 23.2);
  box(parts, 1.02, 0.16, 2.1, 0xd8d0c0, 5.6, floor + 0.32, 23.2);
  box(parts, 0.75, 0.12, 0.42, 0xf0ece0, 5.6, floor + 0.45, 24.0);
  box(parts, 1.06, 0.07, 1.35, 0x3f6a8a, 5.6, floor + 0.43, 22.7);
  box(parts, 1.2, 0.85, 0.09, POST, 5.6, floor + 0.55, 24.36);
  boxes.push({ x0: 5.02, z0: 22.05, x1: 6.2, z1: 24.4 });
  // mesa con farol y dos taburetes
  box(parts, 0.9, 0.07, 1.2, WOOD, 0.9, floor + 0.75, 22.6);
  for (const dx of [-0.36, 0.36]) {
    for (const dz of [-0.5, 0.5]) box(parts, 0.07, 0.72, 0.07, POST, 0.9 + dx, floor + 0.36, 22.6 + dz);
  }
  boxes.push({ x0: 0.45, z0: 22.0, x1: 1.35, z1: 23.2 });
  for (const z of [21.6, 23.65]) {
    cyl(parts, 0.18, 0.18, 0.06, WOOD_D, 0.9, floor + 0.45, z, 10);
    cyl(parts, 0.05, 0.07, 0.45, POST, 0.9, floor + 0.22, z, 6);
    circles.push({ x: 0.9, z, r: 0.18 });
  }
  box(parts, 0.15, 0.04, 0.15, 0x3a3226, 0.9, floor + 0.81, 22.6);
  // estantería, cofre y alfombra (sin verde puro para que no se meza con el viento)
  for (const h of [1.45, 1.95]) box(parts, 0.26, 0.05, 1.3, WOOD, 0.28, floor + h, 24.0);
  [0xa05038, 0x3a6a8a, 0xd8b84a, 0x4a6b6a, 0x8a4a6a].forEach((hex, i) => {
    box(parts, 0.17, 0.22 + (i % 2) * 0.05, 0.11, hex, 0.28, floor + 1.6, 23.55 + i * 0.16);
  });
  box(parts, 0.7, 0.38, 0.46, 0x7a5a3a, 5.75, floor + 0.19, 21.25);
  box(parts, 0.74, 0.1, 0.5, WOOD_D, 5.75, floor + 0.43, 21.25);
  boxes.push({ x0: 5.38, z0: 21.0, x1: 6.12, z1: 21.5 });
  box(parts, 2.3, 0.02, 1.7, 0x9a4a3c, 3.2, floor + 0.012, 22.9);
  box(parts, 1.9, 0.022, 1.3, 0xc8a060, 3.2, floor + 0.014, 22.9);
  // barril fuera
  const g = groundAt(7.0, 21.0);
  cyl(parts, 0.28, 0.24, 0.62, 0x7a5a3a, 7.0, g + 0.31, 21.0, 10);
  cyl(parts, 0.29, 0.29, 0.04, 0x4a4f57, 7.0, g + 0.47, 21.0, 10);
  circles.push({ x: 7.0, z: 21.0, r: 0.32 });

  // ventanas: cristal emisivo y marco, por dentro y por fuera
  const windowMat = new THREE.MeshLambertMaterial({ color: 0x2a3a44, emissive: 0xffc46a, emissiveIntensity: 0 });
  const windowAt = (x, z, ry) => {
    const win = new THREE.Group();
    win.position.set(x, floor + 1.45, z);
    win.rotation.y = ry;
    scene.add(win);
    win.add(new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.75), windowMat));
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const [w, h, dx, dy] of [[1.0, 0.08, 0, 0.4], [1.0, 0.1, 0, -0.4], [0.08, 0.8, -0.46, 0], [0.08, 0.8, 0.46, 0], [0.04, 0.75, 0, 0]]) {
      box(parts, Math.abs(c) * w + Math.abs(s) * 0.05, h, Math.abs(s) * w + Math.abs(c) * 0.05, TRIM,
        x + c * dx, floor + 1.45 + dy, z - s * dx);
    }
  };
  for (const x of [cx - 2.0, cx + 2.0]) {
    windowAt(x, front - 0.012, Math.PI);
    windowAt(x, front + wallT + 0.012, 0);
  }
  for (const s of [-1, 1]) {
    windowAt(cx + s * (hx + 0.012), cz - 0.6, s * Math.PI / 2);
    windowAt(cx + s * (hx - wallT - 0.012), cz - 0.6, -s * Math.PI / 2);
  }

  // fuego de la chimenea y farol de la mesa: los enciende island.update
  const lanternMat = new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffa040, emissiveIntensity: 0 });
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.04), lanternMat);
  fire.position.set(1.6, floor + 0.35, back - wallT - 0.52);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.11), lanternMat);
  lantern.position.set(0.9, floor + 0.92, 22.6);
  scene.add(fire, lantern);
  const hutLight = new THREE.PointLight(0xffb347, 0, 12, 2);
  hutLight.position.set(2.4, floor + 1.9, 23.2);
  scene.add(hutLight);
  return { windowMat, lanternMat, hutLight };
}