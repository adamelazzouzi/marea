import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, cyl } from './geometry.js';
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

function makeQuestTree(x, z) {
  const g = new THREE.Group();
  const y = groundAt(x, z);
  const fullParts = [];
  const trunk = new THREE.CylinderGeometry(0.14, 0.22, 1.35, 7);
  trunk.translate(0, 0.62, 0);
  fullParts.push(paint(trunk, 0x6c4c30));
  for (const [r, h, oy, col] of [
    [1.15, 1.3, 1.65, 0x2e6b3a],
    [0.88, 1.15, 2.35, 0x3b8046],
    [0.56, 0.95, 2.95, 0x4b9452],
  ]) {
    const c = new THREE.ConeGeometry(r, h, 8);
    c.translate(0, oy, 0);
    fullParts.push(paint(c, col));
  }
  const full = new THREE.Mesh(
    mergeGeometries(fullParts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  const stump = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.34, 7),
    new THREE.MeshPhongMaterial({ color: 0x6c4c30, shininess: 0 })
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
  const base = new THREE.DodecahedronGeometry(0.72, 1);
  base.scale(1.1, 0.8, 0.95);
  base.translate(0, 0.36, 0);
  parts.push(paint(base, 0x7a7874));
  const vein = new THREE.DodecahedronGeometry(0.32, 0);
  vein.translate(0.35, 0.45, 0.22);
  parts.push(paint(vein, 0xa89b84));
  const full = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );

  const rubbleParts = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const s = new THREE.DodecahedronGeometry(0.18, 0);
    s.translate(Math.cos(a) * 0.28, 0.08, Math.sin(a) * 0.28);
    rubbleParts.push(paint(s, 0x62605d));
  }
  const stump = new THREE.Mesh(
    mergeGeometries(rubbleParts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0 })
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

export function createGathering(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const nodes = [
    ...TREE_SPOTS.map(([x, z]) => makeQuestTree(x, z)),
    ...ROCK_SPOTS.map(([x, z]) => makeQuestRock(x, z)),
  ];
  for (const n of nodes) root.add(n.group);

  function syncFromGame(game) {
    const active = game.boatQuest === 'gather';
    root.visible = active;
    let tc = 0;
    let rc = 0;
    for (const n of nodes) {
      if (n.kind === 'tree') {
        n.done = tc < (game.treesChopped || 0);
        tc++;
      } else {
        n.done = rc < (game.rocksMined || 0);
        rc++;
      }
      n.full.visible = !n.done;
      n.stump.visible = n.done;
      n.ring.visible = active && !n.done;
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
