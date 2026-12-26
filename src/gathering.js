import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from './geometry.js';
import { groundAt } from './island/terrain.js';

// ---------- Recursos de la misión de la barca: 5 árboles y 4 piedras ----------
const TREE_SPOTS = [
  [-6.8, 22.8],
  [7.8, 21.6],
  [-3.4, 27.6],
  [6.4, 28.4],
  [-9.6, 26.8],
];
const ROCK_SPOTS = [
  [-5.2, 15.6],
  [6.2, 16.2],
  [1.2, 27.8],
  [-8.6, 20.6],
];

function canopyPuff(parts, x, y, z, rx, ry, rz, seed, colDark, colLight) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const c = new THREE.Color();
  const data = new Float32Array(p.count * 3);
  const c0 = new THREE.Color(colDark);
  const c1 = new THREE.Color(colLight);
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const bump = 1 + 0.14 * Math.sin(vx * 3.0 + seed) * Math.cos(vz * 2.8 + seed);
    p.setXYZ(i, x + vx * rx * bump, y + vy * ry * bump, z + vz * rz * bump);
    c.copy(c0).lerp(c1, THREE.MathUtils.clamp(vy * 0.55 + 0.52, 0, 1));
    data.set([c.r, c.g, c.b], i * 3);
  }
  g.computeVertexNormals();
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  if (!g.index) {
    const idx = [];
    for (let i = 0; i < p.count; i++) idx.push(i);
    g.setIndex(idx);
  }
  parts.push(g);
}

function makeQuestTree(x, z) {
  const g = new THREE.Group();
  const y = groundAt(x, z);
  const fullParts = [];
  const trunk = new THREE.CylinderGeometry(0.14, 0.22, 1.45, 8);
  trunk.translate(0, 0.68, 0);
  fullParts.push(paint(trunk, 0x62442c));
  const trunkTop = new THREE.CylinderGeometry(0.09, 0.14, 0.85, 7);
  trunkTop.rotateZ(0.12);
  trunkTop.translate(-0.05, 1.65, 0);
  fullParts.push(paint(trunkTop, 0x563c27));
  canopyPuff(fullParts, 0.0, 2.15, 0.0, 1.18, 0.48, 1.12, x + z, 0x244f2c, 0x4b8e4c);
  canopyPuff(fullParts, -0.58, 1.98, 0.35, 0.72, 0.38, 0.68, x * 2.1, 0x224a2a, 0x448247);
  canopyPuff(fullParts, 0.52, 2.02, -0.32, 0.68, 0.36, 0.66, z * 1.9, 0x224a2a, 0x478a49);
  canopyPuff(fullParts, -0.08, 2.55, 0.06, 0.82, 0.42, 0.78, x - z, 0x295831, 0x589c56);

  const treeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.0 });
  treeMat.userData.still = true;
  const full = new THREE.Mesh(mergeGeometries(fullParts, false), treeMat);
  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: 0x6c4c30, roughness: 0.88, metalness: 0.0 })
  );
  stump.position.y = 0.14;
  stump.visible = false;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.94, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.position.y = 0.12;

  g.add(full, stump, ring);
  g.position.set(x, y, z);
  return { kind: 'tree', x, z, y, group: g, full, stump, ring, done: false, shake: 0 };
}

function makeQuestRock(x, z) {
  const g = new THREE.Group();
  const y = groundAt(x, z);
  const parts = [];
  const base = new THREE.IcosahedronGeometry(0.72, 1);
  base.scale(1.12, 0.76, 0.96);
  base.translate(0, 0.34, 0);
  parts.push(paint(base, 0x726e6a));
  const vein = new THREE.IcosahedronGeometry(0.32, 0);
  vein.translate(0.32, 0.44, 0.22);
  parts.push(paint(vein, 0xb8a378));
  const rockMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.05 });
  rockMat.userData.still = true;
  const full = new THREE.Mesh(mergeGeometries(parts, false), rockMat);

  const rubbleParts = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const s = new THREE.IcosahedronGeometry(0.18, 0);
    s.translate(Math.cos(a) * 0.28, 0.08, Math.sin(a) * 0.28);
    rubbleParts.push(paint(s, 0x5f5d5a));
  }
  const stump = new THREE.Mesh(
    mergeGeometries(rubbleParts, false),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0.02 })
  );
  stump.visible = false;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.05, 24).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.position.y = 0.09;

  g.add(full, stump, ring);
  g.position.set(x, y, z);
  return { kind: 'rock', x, z, y, group: g, full, stump, ring, done: false, shake: 0 };
}

export function createGathering(scene, circles = null) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const nodes = [
    ...TREE_SPOTS.map(([x, z], idx) => ({ ...makeQuestTree(x, z), idx, colCircle: { x, z, r: 0 } })),
    ...ROCK_SPOTS.map(([x, z], idx) => ({ ...makeQuestRock(x, z), idx, colCircle: { x, z, r: 0 } })),
  ];
  for (const n of nodes) {
    root.add(n.group);
    if (circles) circles.push(n.colCircle);
  }

  function syncFromGame(game) {
    const active = game.boatQuest === 'gather';
    root.visible = active;
    const chopped = Array.isArray(game.choppedIdx) ? new Set(game.choppedIdx) : null;
    const mined = Array.isArray(game.minedIdx) ? new Set(game.minedIdx) : null;
    for (const n of nodes) {
      if (n.kind === 'tree') {
        n.done = chopped ? chopped.has(n.idx) : n.idx < (game.treesChopped || 0);
      } else {
        n.done = mined ? mined.has(n.idx) : n.idx < (game.rocksMined || 0);
      }
      n.full.visible = !n.done;
      n.stump.visible = n.done;
      n.ring.visible = active && !n.done;
      n.colCircle.r = active && !n.done ? (n.kind === 'tree' ? 0.42 : 0.78) : 0;
    }
  }

  function nearest(x, z, maxDist = 2.8) {
    if (!root.visible) return null;
    let best = null;
    let bestD = maxDist;
    for (const n of nodes) {
      if (n.done) continue;
      const d = Math.hypot(x - n.x, z - n.z);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function harvest(node) {
    if (!node || node.done) return false;
    node.done = true;
    node.shake = 0.35;
    node.full.visible = false;
    node.stump.visible = true;
    node.ring.visible = false;
    node.colCircle.r = 0;
    return true;
  }

  function update(dt, t) {
    if (!root.visible) return;
    for (const n of nodes) {
      if (n.ring.visible) {
        const s = 0.94 + Math.sin(t * 3.1 + n.x) * 0.08;
        n.ring.scale.setScalar(s);
        n.ring.material.opacity = 0.52 + Math.sin(t * 3.1 + n.z) * 0.25;
      }
      if (n.shake > 0) {
        n.shake = Math.max(0, n.shake - dt);
        n.stump.rotation.z = Math.sin(t * 48) * 0.08 * (n.shake / 0.35);
      } else {
        n.stump.rotation.z = 0;
      }
    }
  }

  return { nodes, syncFromGame, nearest, harvest, update };
}
