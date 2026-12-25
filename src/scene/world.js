import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, box, cyl, cone } from '../geometry.js';

// ---------- Muelle, faro y cordilleras del horizonte ----------
// Lo estático va en dos mallas: la cercana y el horizonte.

const LX = -24;
const LZ = -30;
const DOOR_ANGLE = 0.42; // orienta la puerta y los escalones hacia el muelle y el mirador
const TOWER_BASE_Y = 1.44;
const GALLERY_Y = 7.64;
const LANTERN_Y = 8.92;

// Perfil clásico con ligero ensanchamiento en la base y garganta bajo la galería
function towerRadius(y) {
  const t = THREE.MathUtils.clamp((y - TOWER_BASE_Y) / (GALLERY_Y - TOWER_BASE_Y), 0, 1);
  const foot = 0.20 * Math.exp(-t * 9.5);
  const taper = 1.46 + (1.03 - 1.46) * Math.pow(t, 0.92);
  const neck = t > 0.88 ? Math.pow((t - 0.88) / 0.12, 1.8) * 0.25 : 0;
  return taper + foot + neck;
}

function posOnTower(angle, r, y) {
  return new THREE.Vector3(LX + Math.sin(angle) * r, y, LZ + Math.cos(angle) * r);
}

const WINDOW_SPECS = [
  { angle: -0.78, y: 3.55 },
  { angle: 0.18, y: 5.05 },
  { angle: 2.25, y: 6.20 },
];

export const LIGHTHOUSE = {
  x: LX,
  z: LZ,
  lanternY: LANTERN_Y,
  doorLampPos: (() => {
    const a = DOOR_ANGLE + 0.24;
    const r = towerRadius(2.92) + 0.24;
    return [LX + Math.sin(a) * r, 2.94, LZ + Math.cos(a) * r];
  })(),
  windows: WINDOW_SPECS.map((w) => {
    const r = towerRadius(w.y) + 0.03;
    return {
      x: LX + Math.sin(w.angle) * r,
      y: w.y,
      z: LZ + Math.cos(w.angle) * r,
      angle: w.angle,
    };
  }),
};

// Auxiliares locales que dejan la geometría lista para mergeGeometries
function place(parts, geo, hex, angle = 0, x = 0, y = 0, z = 0) {
  if (angle) geo.rotateY(angle);
  geo.translate(x, y, z);
  parts.push(paint(geo, hex));
}

function localBox(parts, w, h, d, hex, angle, lx, ly, lz) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(lx, ly, lz);
  place(parts, g, hex, angle, LX, 0, LZ);
}

function ring(parts, majorR, tubeR, hex, y, radialSeg = 8, tubularSeg = 24) {
  const g = new THREE.TorusGeometry(majorR, tubeR, radialSeg, tubularSeg);
  g.rotateX(Math.PI / 2);
  g.translate(LX, y, LZ);
  parts.push(paint(g, hex));
}

function band(parts, y0, y1, hex, radialSeg = 20, steps = 3, rOffset = 0, rFn = towerRadius) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const y = y0 + (y1 - y0) * (i / steps);
    pts.push(new THREE.Vector2(Math.max(0.01, rFn(y) + rOffset), y));
  }
  const g = new THREE.LatheGeometry(pts, radialSeg);
  g.translate(LX, 0, LZ);
  parts.push(paint(g, hex));
}

function rock(parts, x, y, z, rx, ry, rz, seed, hex, detail = 1) {
  const g = new THREE.DodecahedronGeometry(1, detail);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const n = 1
      + 0.16 * Math.sin(vx * 3.1 + seed)
      + 0.12 * Math.cos(vz * 3.7 + seed * 1.7)
      + 0.08 * Math.sin(vy * 4.5 + seed * 2.3);
    // Aplana ligeramente la cara superior para dar aspecto de laja costera
    const topFlat = vy > 0.4 ? 0.86 : 1.0;
    p.setXYZ(i, vx * rx * n, vy * ry * n * topFlat, vz * rz * n);
  }
  g.computeVertexNormals();
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

function buildLighthouse(parts, scene) {
  // Paleta costera atlántica (sin verdes puros para evitar balanceo por viento)
  const ROCK_WET = 0x26303d;
  const ROCK_MID = 0x3f4a59;
  const ROCK_TOP = 0x57616d;
  const LICHEN = 0x626552;
  const STONE_WET = 0x343d48;
  const STONE = 0x696f73;
  const STONE_LIGHT = 0x9c9586;
  const WHITEWASH = 0xebe4d6;
  const RED = 0xbe3f33;
  const RED_DARK = 0x8e2c24;
  const IRON = 0x242c37;
  const IRON_MID = 0x364151;
  const WOOD_DARK = 0x3b2a1e;
  const BRASS = 0xd6a952;

  // 1. Islote rocoso esculpido (dentro de los radios de colisión de boat.js)
  rock(parts, LX, -0.32, LZ, 2.95, 1.05, 2.95, 1.1, ROCK_WET, 1);
  rock(parts, LX + 0.45, 0.16, LZ + 0.35, 2.50, 0.82, 2.35, 2.4, ROCK_MID, 1);
  rock(parts, LX - 0.85, 0.12, LZ - 0.55, 2.15, 0.92, 2.05, 3.8, ROCK_MID, 1);
  rock(parts, LX + 2.15, -0.24, LZ + 2.05, 1.65, 0.88, 1.55, 5.1, ROCK_WET, 1);
  rock(parts, LX + 2.65, 0.20, LZ + 2.45, 1.25, 0.68, 1.15, 6.2, ROCK_TOP, 1);
  rock(parts, LX - 2.35, -0.28, LZ - 2.25, 1.95, 0.95, 1.85, 7.4, ROCK_WET, 1);
  rock(parts, LX - 2.85, 0.28, LZ - 2.55, 1.35, 0.82, 1.25, 8.9, ROCK_TOP, 1);
  rock(parts, LX - 1.75, 0.08, LZ + 1.45, 1.30, 0.58, 1.15, 10.2, ROCK_TOP, 0);
  rock(parts, LX + 1.45, 0.10, LZ - 1.85, 1.25, 0.64, 1.20, 11.7, LICHEN, 0);
  rock(parts, LX + 0.95, 0.58, LZ + 1.92, 0.92, 0.42, 0.78, 12.8, ROCK_TOP, 0);

  // 2. Zócalo circular de sillería y rompeolas
  cyl(parts, 2.42, 2.68, 1.42, STONE_WET, LX, -0.42, LZ, 20);
  cyl(parts, 2.24, 2.40, 0.98, STONE, LX, 0.74, LZ, 20);
  // 8 contrafuertes radiales bajos en la base de sillería
  for (let i = 0; i < 8; i++) {
    const a = i * (Math.PI * 2 / 8) + 0.18;
    if (Math.abs(Math.atan2(Math.sin(a - DOOR_ANGLE), Math.cos(a - DOOR_ANGLE))) < 0.48) continue;
    localBox(parts, 0.26, 0.92, 0.42, STONE, a, 0, 0.78, 2.28);
    localBox(parts, 0.28, 0.12, 0.44, STONE_LIGHT, a, 0, 1.26, 2.24);
  }
  // Cornisa biselada superior del basamento
  cyl(parts, 2.12, 2.34, 0.24, STONE_LIGHT, LX, 1.34, LZ, 20);
  ring(parts, 2.16, 0.055, STONE, 1.44, 6, 24);

  // Pequeño embarcadero / escalinata de piedra hacia el muelle y el mirador
  localBox(parts, 1.18, 0.82, 1.05, STONE, DOOR_ANGLE, 0, 0.96, 2.12);
  localBox(parts, 1.26, 0.10, 1.12, STONE_LIGHT, DOOR_ANGLE, 0, 1.40, 2.14);
  for (let i = 0; i < 4; i++) {
    const z = 2.62 + i * 0.28;
    const h = 0.84 - i * 0.18;
    localBox(parts, 0.98, h, 0.30, i % 2 ? STONE : STONE_LIGHT, DOOR_ANGLE, 0, h * 0.5 + 0.16, z);
  }
  // Pequeño barril y bolardo junto a la entrada
  const barrelPos = posOnTower(DOOR_ANGLE - 0.48, 2.02, 1.66);
  cyl(parts, 0.17, 0.18, 0.42, 0x6c4c30, barrelPos.x, barrelPos.y, barrelPos.z, 10);
  cyl(parts, 0.185, 0.185, 0.04, IRON, barrelPos.x, barrelPos.y + 0.12, barrelPos.z, 10);
  cyl(parts, 0.185, 0.185, 0.04, IRON, barrelPos.x, barrelPos.y - 0.12, barrelPos.z, 10);
  const bolA = posOnTower(DOOR_ANGLE + 0.26, 2.62, 1.56);
  cyl(parts, 0.06, 0.075, 0.34, IRON, bolA.x, bolA.y, bolA.z, 8);
  cyl(parts, 0.085, 0.06, 0.06, BRASS, bolA.x, bolA.y + 0.18, bolA.z, 8);

  // 3. Fuste troncocónico con franjas nítidas (sin cilindros superpuestos)
  band(parts, 1.44, 1.94, STONE_LIGHT, 22, 2);
  band(parts, 1.94, 3.06, WHITEWASH, 22, 3);
  band(parts, 3.06, 4.18, RED, 22, 3);
  band(parts, 4.18, 5.44, WHITEWASH, 22, 3);
  band(parts, 5.44, 6.46, RED, 22, 3);
  band(parts, 6.46, 7.20, WHITEWASH, 22, 2);
  // Garganta / transición acampanada bajo la galería
  band(parts, 7.20, 7.42, STONE_LIGHT, 22, 2);
  band(parts, 7.42, 7.64, STONE, 22, 2);

  // Molduras horizontales discretas que recogen luz lateral
  ring(parts, towerRadius(1.94) + 0.025, 0.042, STONE_LIGHT, 1.94, 6, 24);
  ring(parts, towerRadius(7.20) + 0.03, 0.045, STONE_LIGHT, 7.20, 6, 24);
  ring(parts, towerRadius(7.58) + 0.035, 0.04, IRON_MID, 7.58, 6, 24);

  // 4. Puerta arqueada del farero con marco de sillería y farol de brazo
  const dr = towerRadius(2.15) - 0.02;
  // Pilastras y umbral
  localBox(parts, 0.14, 1.06, 0.24, STONE_LIGHT, DOOR_ANGLE, -0.34, 1.98, dr + 0.02);
  localBox(parts, 0.14, 1.06, 0.24, STONE_LIGHT, DOOR_ANGLE, 0.34, 1.98, dr + 0.02);
  localBox(parts, 0.88, 0.14, 0.28, STONE_LIGHT, DOOR_ANGLE, 0, 2.54, dr + 0.03);
  // Tejadillo arqueado / frontón
  const lintel = new THREE.CylinderGeometry(0.41, 0.41, 0.26, 10, 1, false, 0, Math.PI);
  lintel.rotateZ(Math.PI / 2);
  lintel.rotateY(Math.PI / 2);
  lintel.translate(0, 2.56, dr + 0.02);
  place(parts, lintel, STONE_LIGHT, DOOR_ANGLE, LX, 0, LZ);
  // Hoja de madera oscura y tirador de latón
  localBox(parts, 0.56, 1.04, 0.16, WOOD_DARK, DOOR_ANGLE, 0, 1.98, dr - 0.01);
  localBox(parts, 0.06, 0.10, 0.06, BRASS, DOOR_ANGLE, 0.17, 1.94, dr + 0.08);
  // Pequeño marco de brazo del farol junto a la puerta
  const lampA = DOOR_ANGLE + 0.24;
  const lr = towerRadius(2.92);
  localBox(parts, 0.045, 0.045, 0.34, IRON, lampA, 0, 3.06, lr + 0.11);
  localBox(parts, 0.16, 0.04, 0.16, IRON, lampA, 0, 3.04, lr + 0.24);
  localBox(parts, 0.12, 0.03, 0.12, IRON, lampA, 0, 2.83, lr + 0.24);

  // 5. Ventanas en espiral (marco de piedra + cristal oscuro interior; el brillo va en lights.js)
  for (const w of WINDOW_SPECS) {
    const wr = towerRadius(w.y);
    localBox(parts, 0.48, 0.08, 0.22, STONE_LIGHT, w.angle, 0, w.y - 0.28, wr + 0.04);
    localBox(parts, 0.48, 0.10, 0.20, STONE_LIGHT, w.angle, 0, w.y + 0.28, wr + 0.03);
    localBox(parts, 0.08, 0.50, 0.18, STONE_LIGHT, w.angle, -0.19, w.y, wr + 0.02);
    localBox(parts, 0.08, 0.50, 0.18, STONE_LIGHT, w.angle, 0.19, w.y, wr + 0.02);
    localBox(parts, 0.30, 0.48, 0.10, IRON, w.angle, 0, w.y, wr - 0.01);
  }

  // 6. 12 ménsulas radiales de piedra bajo el balcón
  for (let i = 0; i < 12; i++) {
    const a = i * (Math.PI * 2 / 12);
    localBox(parts, 0.16, 0.30, 0.42, STONE_LIGHT, a, 0, 7.50, 1.36);
    localBox(parts, 0.14, 0.18, 0.26, STONE, a, 0, 7.34, 1.24);
  }

  // 7. Galería circular y barandilla abierta de hierro forjado
  cyl(parts, 1.66, 1.60, 0.18, IRON, LX, 7.73, LZ, 24);
  ring(parts, 1.66, 0.035, IRON_MID, 7.81, 6, 24);
  ring(parts, 1.56, 0.022, IRON_MID, 7.87, 6, 24);
  ring(parts, 1.56, 0.020, IRON, 8.15, 6, 24);
  ring(parts, 1.56, 0.032, IRON_MID, 8.46, 6, 24);
  for (let i = 0; i < 16; i++) {
    const a = i * (Math.PI * 2 / 16);
    const px = LX + Math.sin(a) * 1.56;
    const pz = LZ + Math.cos(a) * 1.56;
    cyl(parts, 0.024, 0.026, 0.64, IRON, px, 8.14, pz, 6);
  }

  // 8. Sala de guardia (tambor metálico oscuro bajo el cristal de la linterna)
  cyl(parts, 1.05, 1.08, 0.54, IRON_MID, LX, 8.08, LZ, 20);
  ring(parts, 1.06, 0.038, IRON, 8.34, 6, 24);
  for (let i = 0; i < 8; i++) {
    const a = i * (Math.PI * 2 / 8);
    localBox(parts, 0.05, 0.50, 0.08, IRON, a, 0, 8.08, 1.06);
  }
  // Dos pequeños ojos de buey en la sala de guardia
  for (const pa of [DOOR_ANGLE, DOOR_ANGLE + Math.PI]) {
    const pr = new THREE.TorusGeometry(0.11, 0.025, 6, 12);
    pr.translate(0, 8.09, 1.09);
    place(parts, pr, BRASS, pa, LX, 0, LZ);
    const pg = new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12);
    pg.rotateX(Math.PI / 2);
    pg.translate(0, 8.09, 1.07);
    place(parts, pg, 0x16202e, pa, LX, 0, LZ);
  }

  // 9. Jaula metálica de la linterna (montantes + aro intermedio de latón)
  cyl(parts, 0.94, 0.98, 0.12, IRON, LX, 8.40, LZ, 20);
  ring(parts, 0.91, 0.026, IRON_MID, 8.46, 6, 24);
  ring(parts, 0.91, 0.018, BRASS, 8.92, 6, 24);
  ring(parts, 0.91, 0.028, IRON_MID, 9.42, 6, 24);
  for (let i = 0; i < 8; i++) {
    const a = i * (Math.PI * 2 / 8) + Math.PI / 8;
    const mx = LX + Math.sin(a) * 0.90;
    const mz = LZ + Math.cos(a) * 0.90;
    cyl(parts, 0.022, 0.022, 0.98, IRON, mx, 8.94, mz, 6);
    // Diagonal helicoidal centrada en el vano entre dos montantes
    const diag = new THREE.CylinderGeometry(0.014, 0.014, 1.18, 5);
    diag.rotateZ(0.62);
    diag.translate(0, 8.94, 0.85);
    place(parts, diag, IRON_MID, a + Math.PI / 8, LX, 0, LZ);
  }

  // 10. Cornisa de alero, cúpula roja curvada, bola de ventilación y veleta
  cyl(parts, 1.02, 1.18, 0.15, IRON, LX, 9.50, LZ, 22);
  ring(parts, 1.16, 0.032, BRASS, 9.45, 6, 24);
  const domePts = [];
  for (let i = 0; i <= 9; i++) {
    const u = i / 9;
    const r = Math.max(0.06, Math.cos(u * Math.PI * 0.48) * 1.02);
    const y = 9.56 + Math.sin(u * Math.PI * 0.5) * 0.88;
    domePts.push(new THREE.Vector2(r, y));
  }
  const dome = new THREE.LatheGeometry(domePts, 22);
  dome.translate(LX, 0, LZ);
  parts.push(paint(dome, RED));
  // 8 nervaduras oscuras sobre la cúpula
  for (let i = 0; i < 8; i++) {
    const a = i * (Math.PI * 2 / 8);
    const ribPts = [];
    for (let j = 0; j <= 6; j++) {
      const u = j / 6;
      const r = Math.max(0.08, Math.cos(u * Math.PI * 0.48) * 1.035);
      const y = 9.56 + Math.sin(u * Math.PI * 0.5) * 0.89;
      ribPts.push(new THREE.Vector3(0, y, r));
    }
    const curve = new THREE.CatmullRomCurve3(ribPts);
    const rib = new THREE.TubeGeometry(curve, 8, 0.018, 5, false);
    place(parts, rib, RED_DARK, a, LX, 0, LZ);
  }

  // Cuello y bola de ventilación de latón + pararrayos y veleta
  cyl(parts, 0.13, 0.22, 0.22, RED_DARK, LX, 10.46, LZ, 12);
  const ball = new THREE.SphereGeometry(0.18, 12, 10);
  ball.translate(LX, 10.66, LZ);
  parts.push(paint(ball, BRASS));
  cyl(parts, 0.014, 0.030, 0.92, IRON_MID, LX, 11.20, LZ, 6);
  // Cruceta y flecha de veleta orientada hacia el mar
  localBox(parts, 0.48, 0.025, 0.025, BRASS, 0.35, 0, 11.12, 0);
  localBox(parts, 0.025, 0.025, 0.48, BRASS, 0.35, 0, 11.12, 0);
  const vaneBar = new THREE.CylinderGeometry(0.016, 0.016, 0.72, 6);
  vaneBar.rotateX(Math.PI / 2);
  vaneBar.translate(0, 11.34, 0);
  place(parts, vaneBar, BRASS, -0.55, LX, 0, LZ);
  const vaneTip = new THREE.ConeGeometry(0.06, 0.18, 4);
  vaneTip.rotateX(-Math.PI / 2);
  vaneTip.translate(0, 11.34, -0.40);
  place(parts, vaneTip, BRASS, -0.55, LX, 0, LZ);
  localBox(parts, 0.02, 0.14, 0.20, BRASS, -0.55, 0, 11.34, 0.30);

  // Cristal translúcido de la linterna (malla aparte para no mezclar alpha con lo opaco)
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.96, 20, 1, true),
    new THREE.MeshPhongMaterial({
      color: 0xcbe4f2,
      emissive: 0x3b3018,
      emissiveIntensity: 0.22,
      specular: 0xfff0cc,
      shininess: 110,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  glass.position.set(LX, LANTERN_Y, LZ);
  glass.renderOrder = 2;
  scene.add(glass);
}

// Cordillera: un cono deformado de forma continua, con crestas y barrancos
function ridge(x, z, radius, height, seed, hex) {
  const g = new THREE.ConeGeometry(radius, height, 40, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const a = Math.atan2(pz, px);
    const k = 1 + 0.22 * Math.sin(a * 5 + seed) + 0.12 * Math.sin(a * 11 + py * 0.4 + seed);
    const peak = 1 + 0.18 * Math.sin(a * 3 + seed * 2) * (py / height + 0.5);
    p.setXYZ(i, px * k, (py + height / 2) * peak - height / 2, pz * k);
  }
  g.computeVertexNormals();
  g.scale(1.3, 1, 0.4);
  g.translate(x, height / 2 - 1.5, z);
  return paint(g, hex);
}

export function createWorld(scene) {
  const parts = [];
  const WOOD_A = 0x8a6a4a, WOOD_B = 0x7a5c3e, POST = 0x5f4a34;
  for (let i = 0; i < 10; i++) {
    box(parts, 2.6, 0.12, 0.86, i % 2 ? WOOD_A : WOOD_B, 0, 0.55, 13.1 - i * 0.94);
  }
  for (const z of [5.0, 8.5, 12.0]) {
    cyl(parts, 0.09, 0.11, 2.6, POST, -1.2, -0.6, z, 8);
    cyl(parts, 0.09, 0.11, 2.6, POST, 1.2, -0.6, z, 8);
  }
  cyl(parts, 0.045, 0.055, 1.9, POST, -1.15, 1.5, 5.2, 8);
  box(parts, 0.2, 0.05, 0.2, 0x3a3226, -1.15, 2.5, 5.2);
  cyl(parts, 0.16, 0.13, 0.26, 0x1d6a7a, 0.95, 0.74, 10.8, 12);
  box(parts, 0.5, 0.42, 0.5, 0x9a7a52, -0.85, 0.82, 11.6);
  const rope = new THREE.TorusGeometry(0.14, 0.045, 6, 14);
  rope.rotateX(Math.PI / 2);
  rope.translate(0.7, 0.64, 9.6);
  parts.push(paint(rope, 0xb8a070));

  // Faro y sus rocas (la barca colisiona con ellas en boat.js)
  buildLighthouse(parts, scene);

  // Cordilleras de horizonte alejadas para despejar el corredor de La Cueva del Rey
  const far = [
    ridge(-120, -265, 44, 24, 1.3, 0x2a3450),
    ridge(-68,  -310, 52, 34, 4.1, 0x333f5e),
    ridge(118,  -305, 58, 30, 2.6, 0x2a3450),
    ridge(162,  -255, 38, 20, 5.7, 0x333f5e),
  ];

  const material = () => {
    const m = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 });
    m.userData.still = true;
    return m;
  };
  scene.add(new THREE.Mesh(mergeGeometries(parts, false), material()));

  const farMat = material();
  farMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.72);
      #endif
    `);
  };
  scene.add(new THREE.Mesh(mergeGeometries(far, false), farMat));
}