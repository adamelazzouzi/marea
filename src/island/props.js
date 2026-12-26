import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD } from '../config.js';
import { paint, box, cyl } from '../geometry.js';
import { getPBR } from '../materials.js';
import { PIER, CAMPFIRE, MIRADOR, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

const IRON = 0x34383d;
const STONE = 0x6e6862;
const STONE_D = 0x525052;
const ROPE = 0xb9a072;
const NET = 0x4b6a6c;    // azul-verdoso apagado: no se mueve con el viento
const CORK = 0xc2935c;
const GOLD = 0xd8b84a;
const POT = 0x9e5238;
const BUOY_W = 0xe8e0cf;
const BUOY_R = 0xb84634;
const TACKLE = 0x3f6478;
const ASH = 0x383532;
const CHAR = 0x2d2825;

// Caja rotada sobre el eje Y y posicionada en el mundo
function rBox(parts, w, h, d, hex, x, y, z, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

// Cilindro inclinado/orientado en el mundo
function rCyl(parts, rT, rB, h, hex, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rT, rB, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

// Cuerda combada entre dos puntos con TubeGeometry
function saggingRope(parts, a, b, sag, radius = 0.022) {
  const mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2);
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(a[0], a[1], a[2]),
    mid,
    new THREE.Vector3(b[0], b[1], b[2])
  );
  const g = new THREE.TubeGeometry(curve, 10, radius, 5, false);
  parts.push(paint(g, ROPE));
}

// Farol de poste con brazo de madera, caperuza y cristal emisivo compartido
function hangingLantern(parts, lampParts, circles, addShadow, x, z, armDirYaw, addCircle = true) {
  const g = groundAt(x, z);
  const dx = Math.cos(armDirYaw), dz = -Math.sin(armDirYaw);
  const postH = 2.08;
  cyl(parts, 0.04, 0.055, postH + 0.14, POST, x, g + postH / 2 - 0.07, z, 6);
  // pequeña base de piedra
  cyl(parts, 0.11, 0.14, 0.12, STONE, x, g + 0.04, z, 6);
  // brazo horizontal y escuadra
  rBox(parts, 0.48, 0.055, 0.055, WOOD_D, x + dx * 0.2, g + postH - 0.1, z + dz * 0.2, armDirYaw);
  rBox(parts, 0.34, 0.04, 0.04, POST, x + dx * 0.13, g + postH - 0.24, z + dz * 0.13, armDirYaw, 0, Math.PI / 4);
  // punto de colgado
  const hx = x + dx * 0.38, hz = z + dz * 0.38;
  const hy = g + postH - 0.30;
  cyl(parts, 0.012, 0.012, 0.18, IRON, hx, hy + 0.09, hz, 4);
  // caperuza y base metálica
  const cap = new THREE.ConeGeometry(0.14, 0.1, 4);
  cap.rotateY(Math.PI / 4);
  cap.translate(hx, hy + 0.04, hz);
  parts.push(paint(cap, IRON));
  box(parts, 0.17, 0.03, 0.17, IRON, hx, hy - 0.16, hz);
  // cristal emisivo (se fusiona aparte con pathLampMat)
  const glass = new THREE.BoxGeometry(0.12, 0.16, 0.12);
  glass.translate(hx, hy - 0.065, hz);
  lampParts.push(paint(glass, 0xffd28a));

  if (addCircle) circles.push({ x, z, r: 0.14 });
  addShadow(x, z, 0.32);
}

// Banco de madera con listones y respaldo orientado hacia (lookX, lookZ)
function woodenBench(parts, segments, addShadow, x, z, lookX, lookZ, width = 1.45) {
  const g = groundAt(x, z);
  const yaw = Math.atan2(x - lookX, z - lookZ);
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const at = (lx, ly, lz) => [x + cos * lx + sin * lz, g + ly, z - sin * lx + cos * lz];

  // asiento de tres listones
  for (const lz of [-0.14, 0.0, 0.14]) {
    const p = at(0, 0.44, lz);
    rBox(parts, width, 0.055, 0.11, lz === 0 ? WOOD_D : WOOD, p[0], p[1], p[2], yaw);
  }
  // patas y traviesas laterales
  for (const sx of [-width * 0.38, width * 0.38]) {
    for (const sz of [-0.17, 0.17]) {
      const p = at(sx, 0.21, sz);
      rBox(parts, 0.075, 0.46, 0.075, POST, p[0], p[1], p[2], yaw);
    }
    const postB = at(sx, 0.62, 0.2);
    rBox(parts, 0.07, 0.56, 0.065, POST, postB[0], postB[1], postB[2], yaw, -0.14);
  }
  // listones del respaldo
  for (const ly of [0.68, 0.84]) {
    const p = at(0, ly, 0.23);
    rBox(parts, width, 0.085, 0.045, ly > 0.75 ? WOOD : WOOD_D, p[0], p[1], p[2], yaw, -0.14);
  }
  // cápsula ajustada al largo real del banco (evita atravesar los extremos y despeja frente/atrás)
  const a = at(-width * 0.42, 0, 0.04);
  const b = at(width * 0.42, 0, 0.04);
  segments.push({ ax: a[0], az: a[2], bx: b[0], bz: b[2], r: 0.25 });
  addShadow(x, z, width * 0.52);
}

// ---------- Silla, muelle, senderos, hoguera, zona de trabajo y mirador ----------
export function createProps(scene, { parts, circles, boxes, segments, addShadow }) {
  const lampParts = [];

  // ---------- 1. El muelle: silla, cubo, aparejos, salvavidas y barandillas ----------
  const seat = WORLD.seat;
  box(parts, 0.52, 0.06, 0.48, WOOD, seat.x, 1.06, seat.z);
  for (const [dx, dz] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]]) {
    box(parts, 0.055, 0.46, 0.055, POST, seat.x + dx, 0.83, seat.z + dz);
  }
  // respaldo de listones y reposabrazos
  for (const dx of [-0.21, 0.21]) {
    box(parts, 0.05, 0.56, 0.05, POST, seat.x + dx, 1.35, seat.z + 0.23);
    box(parts, 0.055, 0.045, 0.42, WOOD_D, seat.x + dx, 1.24, seat.z + 0.02);
    box(parts, 0.04, 0.20, 0.04, POST, seat.x + dx, 1.15, seat.z - 0.16);
  }
  box(parts, 0.50, 0.12, 0.045, WOOD, seat.x, 1.26, seat.z + 0.25);
  box(parts, 0.50, 0.12, 0.045, WOOD_D, seat.x, 1.42, seat.z + 0.25);
  box(parts, 0.50, 0.10, 0.045, WOOD, seat.x, 1.56, seat.z + 0.25);
  circles.push({ x: seat.x, z: seat.z, r: 0.30 });
  addShadow(seat.x, seat.z, 0.45);

  // cubo con aros metálicos
  cyl(parts, 0.145, 0.11, 0.22, 0x3a6a7a, 1.02, PIER.deck + 0.11, 9.85, 10);
  cyl(parts, 0.148, 0.148, 0.022, IRON, 1.02, PIER.deck + 0.18, 9.85, 10);
  cyl(parts, 0.125, 0.125, 0.02, IRON, 1.02, PIER.deck + 0.05, 9.85, 10);
  circles.push({ x: 1.02, z: 9.85, r: 0.16 });

  // caja de aparejos en el lado opuesto del muelle (sin solapar los bultos de world.js)
  box(parts, 0.38, 0.20, 0.24, TACKLE, -0.84, PIER.deck + 0.10, 9.55);
  box(parts, 0.40, 0.055, 0.26, WOOD_D, -0.84, PIER.deck + 0.22, 9.55);
  box(parts, 0.12, 0.04, 0.04, IRON, -0.84, PIER.deck + 0.27, 9.55);
  boxes.push({ x0: -1.04, z0: 9.42, x1: -0.64, z1: 9.68 });

  // colisiones de los bultos del muelle dibujados en scene/world.js (cubo azul, caja y farola)
  circles.push({ x: 0.95, z: 10.8, r: 0.13 });
  boxes.push({ x0: -1.10, z0: 11.35, x1: -0.60, z1: 11.85 });
  circles.push({ x: -1.15, z: 5.2, r: 0.08 });

  // bolardo de amarre con cuerda enrollada junto al borde este (altura de la barandilla)
  cyl(parts, 0.095, 0.105, 0.56, POST, 1.24, PIER.deck + 0.28, 6.85, 8);
  const coil = new THREE.TorusGeometry(0.11, 0.026, 6, 12);
  coil.rotateX(Math.PI / 2);
  coil.translate(1.24, PIER.deck + 0.40, 6.85);
  parts.push(paint(coil, ROPE));
  const coil2 = new THREE.TorusGeometry(0.11, 0.026, 6, 12);
  coil2.rotateX(Math.PI / 2);
  coil2.translate(1.24, PIER.deck + 0.45, 6.85);
  parts.push(paint(coil2, ROPE));
  circles.push({ x: 1.24, z: 6.85, r: 0.14 });

  // salvavidas decorativo en el exterior del muelle (no estorba al caminar)
  const buoy = new THREE.TorusGeometry(0.24, 0.068, 8, 16);
  buoy.rotateY(Math.PI / 2);
  buoy.translate(-1.37, 0.90, 5.45);
  parts.push(paint(buoy, BUOY_W));
  for (let b = 0; b < 4; b++) {
    const ang = b * Math.PI / 2;
    const band = new THREE.BoxGeometry(0.15, 0.08, 0.09);
    band.rotateX(ang);
    band.translate(-1.37, 0.90 + Math.sin(ang) * 0.24, 5.45 + Math.cos(ang) * 0.24);
    parts.push(paint(band, BUOY_R));
  }

  // escalón de transición entre el muelle y el sendero de tierra
  box(parts, 1.85, 0.08, 0.46, WOOD_D, 0, PIER.deck - 0.03, 13.78);

  // barandillas con colisión exacta (mismas cajas que antes)
  for (const s of [-1, 1]) {
    box(parts, 0.07, 0.055, 9.25, WOOD_D, s * 1.27, 1.04, 8.9);
    for (const z of [4.5, 6.7, 8.9, 11.1, 13.3]) {
      box(parts, 0.06, 0.46, 0.06, POST, s * 1.27, 0.83, z);
      box(parts, 0.085, 0.04, 0.085, WOOD, s * 1.27, 1.08, z);
    }
    boxes.push({ x0: s * 1.27 - 0.05, z0: 4.3, x1: s * 1.27 + 0.05, z1: 13.55 });
  }
  box(parts, 2.62, 0.055, 0.07, WOOD_D, 0, 1.04, 4.24);
  boxes.push({ x0: -1.32, z0: 4.16, x1: 1.32, z1: 4.3 });

  // caña apoyada en la silla: desaparece cuando te sientas (la has cogido)
  const rodParts = [];
  const shaft = new THREE.CylinderGeometry(0.012, 0.026, 1.45, 6);
  shaft.rotateZ(0.32); shaft.rotateX(-0.18);
  shaft.translate(seat.x + 0.33, 1.42, seat.z + 0.3);
  rodParts.push(paint(shaft, 0x8a5a3a));
  const grip = new THREE.CylinderGeometry(0.032, 0.032, 0.3, 6);
  grip.rotateZ(0.32); grip.rotateX(-0.18);
  grip.translate(seat.x + 0.11, 0.78, seat.z + 0.24);
  rodParts.push(paint(grip, 0x2a2018));
  const chairRod = new THREE.Mesh(mergeGeometries(rodParts, false), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(chairRod);

  // ---------- 2. Losas del sendero y borde de postes con cuerda ----------
  const mainStones = [
    [3.05, 19.3, 0.34, 0.24, 0.1], [2.65, 18.6, 0.28, 0.22, -0.25],
    [2.15, 17.85, 0.33, 0.25, 0.35], [1.62, 17.0, 0.29, 0.21, -0.15],
    [1.12, 16.25, 0.36, 0.25, 0.22], [0.72, 15.4, 0.27, 0.22, -0.4],
    [0.34, 14.65, 0.32, 0.24, 0.15], [0.12, 14.08, 0.30, 0.22, 0.05],
  ];
  for (const [sx, sz, rx, rz, rot] of mainStones) {
    const sy = groundAt(sx, sz);
    const st = new THREE.CylinderGeometry(rx, rx * 1.08, 0.075, 7);
    st.scale(1, 1, rz / rx);
    st.rotateY(rot);
    st.translate(sx, sy + 0.012, sz);
    parts.push(paint(st, rot > 0 ? STONE : 0x807970));
  }

  // losas sueltas marcando el camino hacia la hoguera y el mirador
  const sideStones = [
    [0.6, 17.65], [-0.45, 17.6], [-1.55, 17.65], [-2.75, 17.72],
    [-6.6, 19.1], [-7.9, 20.1], [-9.2, 21.3], [-10.35, 22.6], [-11.3, 23.6],
  ];
  sideStones.forEach(([sx, sz], i) => {
    const sy = groundAt(sx, sz);
    const st = new THREE.CylinderGeometry(0.24 + (i % 2) * 0.04, 0.27, 0.07, 6);
    st.rotateY(i * 0.9);
    st.translate(sx, sy + 0.01, sz);
    parts.push(paint(st, i % 2 ? 0x7b756c : STONE));
  });

  // borde de postes bajos con cuerda combada (deja libre el paso hacia la hoguera)
  const ropeRun = (pts) => {
    const tops = [];
    for (const [px, pz] of pts) {
      const py = groundAt(px, pz);
      cyl(parts, 0.05, 0.062, 0.72, POST, px, py + 0.3, pz, 6);
      cyl(parts, 0.06, 0.055, 0.06, WOOD_D, px, py + 0.67, pz, 6);
      tops.push([px, py + 0.54, pz]);
      circles.push({ x: px, z: pz, r: 0.10 });
    }
    for (let i = 0; i < tops.length - 1; i++) {
      saggingRope(parts, tops[i], tops[i + 1], 0.14);
      segments.push({ ax: tops[i][0], az: tops[i][2], bx: tops[i + 1][0], bz: tops[i + 1][2], r: 0.06 });
    }
  };
  ropeRun([[4.15, 19.6], [3.1, 17.6], [2.05, 15.7], [1.35, 14.0]]);
  ropeRun([[-0.7, 15.9], [-1.15, 14.1]]);

  // ---------- 3. Cartel doble y 4 faroles cálidos ----------
  const sx = 1.85, sz = 15.6;
  const signG = groundAt(sx, sz);
  cyl(parts, 0.045, 0.058, 1.32, POST, sx, signG + 0.64, sz, 6);
  cyl(parts, 0.12, 0.15, 0.12, STONE, sx, signG + 0.04, sz, 6);
  // tablilla principal apuntando al muelle y al mar
  rBox(parts, 0.56, 0.19, 0.045, WOOD, sx, signG + 1.12, sz, 0.08);
  const arrow1 = new THREE.ConeGeometry(0.095, 0.24, 4);
  arrow1.rotateX(-Math.PI / 2);
  arrow1.translate(sx, signG + 1.12, sz - 0.18);
  parts.push(paint(arrow1, GOLD));
  // tablilla secundaria apuntando hacia la hoguera / mirador
  rBox(parts, 0.48, 0.16, 0.045, WOOD_D, sx - 0.14, signG + 0.88, sz, 0.18);
  const arrow2 = new THREE.ConeGeometry(0.075, 0.2, 4);
  arrow2.rotateZ(Math.PI / 2);
  arrow2.translate(sx - 0.46, signG + 0.88, sz + 0.06);
  parts.push(paint(arrow2, GOLD));
  circles.push({ x: sx, z: sz, r: 0.14 });
  addShadow(sx, sz, 0.3);

  hangingLantern(parts, lampParts, circles, addShadow, 2.9, 18.1, Math.PI * 0.92);
  hangingLantern(parts, lampParts, circles, addShadow, -0.85, 14.9, 0.2);
  hangingLantern(parts, lampParts, circles, addShadow, -2.2, 17.3, -Math.PI * 0.5);
  hangingLantern(parts, lampParts, circles, addShadow, -13.4, 25.4, Math.PI * 0.28);

  const pathLampMat = new THREE.MeshLambertMaterial({ color: 0x3a2e1a, emissive: 0xffc46a, emissiveIntensity: 0 });
  const pathLampMesh = new THREE.Mesh(mergeGeometries(lampParts, false), pathLampMat);
  scene.add(pathLampMesh);

  // ---------- 4. Hoguera de la playa oeste ----------
  const fx = CAMPFIRE.x, fz = CAMPFIRE.z;
  const fg = groundAt(fx, fz);
  // ceniza oscura en la base
  cyl(parts, 0.62, 0.72, 0.07, ASH, fx, fg + 0.02, fz, 12);
  // círculo de 10 piedras costeras
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const rad = 0.72 + (i % 2) * 0.04;
    const st = new THREE.IcosahedronGeometry(0.16 + (i % 3) * 0.025, 0);
    st.scale(1.15, 0.68, 0.95);
    st.rotateY(a);
    st.translate(fx + Math.cos(a) * rad, fg + 0.07, fz + Math.sin(a) * rad);
    parts.push(paint(st, i % 2 ? STONE : STONE_D));
  }
  // leños cruzados medio carbonizados
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    rCyl(parts, 0.045, 0.06, 0.78, i % 2 ? CHAR : WOOD_D,
      fx + Math.cos(a) * 0.16, fg + 0.14, fz + Math.sin(a) * 0.16, 6, 0.35, a, 0.9);
  }
  // trípode de hierro y pequeño caldero colgado
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const baseR = 0.86;
    const leg = new THREE.CylinderGeometry(0.018, 0.024, 1.55, 5);
    leg.rotateZ(0.46);
    leg.rotateY(-a);
    leg.translate(fx + Math.cos(a) * baseR * 0.55, fg + 0.66, fz + Math.sin(a) * baseR * 0.55);
    parts.push(paint(leg, IRON));
  }
  cyl(parts, 0.012, 0.012, 0.55, IRON, fx, fg + 0.98, fz, 4);
  // Caldero con hierro PBR para reflejar la luz del fuego
  const pbr = getPBR().materials;
  const kettleMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 10, 8), pbr.iron);
  kettleMesh.scale.set(1, 0.84, 1);
  kettleMesh.position.set(fx, fg + 0.64, fz);
  kettleMesh.castShadow = true;
  scene.add(kettleMesh);

  // Ascuas y llamas volumétricas con shader animado (sin conos rígidos)
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x3b1c10,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.4,
    roughness: 0.9,
    metalness: 0.0,
  });
  emberMat.userData.still = true;
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.065, 12), emberMat);
  embers.position.set(fx, fg + 0.075, fz);
  scene.add(embers);

  const flameUniforms = { uTime: { value: 0 }, uNight: { value: 0 } };
  const flameMat = new THREE.ShaderMaterial({
    uniforms: flameUniforms,
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        float sway = sin(uTime * 7.2 + position.y * 6.5) * 0.05 * uv.y * uv.y;
        p.x += sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      float fh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float fn(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(fh(i), fh(i + vec2(1.0, 0.0)), f.x),
                   mix(fh(i + vec2(0.0, 1.0)), fh(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float y = vUv.y;
        float n = fn(vec2(x * 2.8, y * 4.5 - uTime * 5.2)) * 0.6
                + fn(vec2(x * 5.6 + 2.1, y * 8.0 - uTime * 8.8)) * 0.4;
        float taper = mix(1.0, 0.14, pow(max(y, 0.0001), 1.25));
        float shape = (1.0 - abs(x) / max(taper, 0.05)) - (1.0 - n) * (0.28 + 0.55 * y);
        float alpha = smoothstep(0.05, 0.42, shape) * smoothstep(0.0, 0.1, y) * (1.0 - smoothstep(0.75, 1.0, y));
        if (alpha <= 0.01) discard;
        vec3 base = vec3(1.0, 0.28, 0.06);
        vec3 mid = vec3(1.0, 0.66, 0.14);
        vec3 core = vec3(1.0, 0.96, 0.72);
        vec3 col = mix(base, mid, smoothstep(0.0, 0.45, shape + (1.0 - y) * 0.25));
        col = mix(col, core, smoothstep(0.45, 0.85, shape * (1.0 - y * 0.5)));
        float boost = 0.85 + 0.55 * uNight;
        gl_FragColor = vec4(col * boost, alpha * 0.92);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const flameGroup = new THREE.Group();
  flameGroup.position.set(fx, fg + 0.09, fz);
  const fGeo = new THREE.PlaneGeometry(0.68, 0.78, 4, 8);
  fGeo.translate(0, 0.36, 0);
  for (let i = 0; i < 3; i++) {
    const plane = new THREE.Mesh(fGeo, flameMat);
    plane.rotation.y = (i / 3) * Math.PI;
    plane.renderOrder = 4;
    flameGroup.add(plane);
  }
  scene.add(flameGroup);

  const campfireLight = new THREE.PointLight(0xff8e3c, 0, 12, 2);
  campfireLight.position.set(fx, fg + 0.85, fz);
  scene.add(campfireLight);

  circles.push({ x: fx, z: fz, r: 0.92 });
  addShadow(fx, fz, 0.95);

  // dos bancos de madera alrededor de la hoguera mirando hacia el fuego y el mar
  woodenBench(parts, segments, addShadow, -6.65, 19.05, fx, fz, 1.35);
  woodenBench(parts, segments, addShadow, -3.85, 19.35, fx, fz, 1.35);

  // pequeña pila de leña junto al banco oeste
  const wg = groundAt(-7.35, 18.2);
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 3 - row; k++) {
      rCyl(parts, 0.075, 0.08, 0.62, k % 2 ? WOOD : WOOD_D,
        -7.35 + (k - (2 - row) / 2) * 0.17, wg + 0.08 + row * 0.13, 18.2, 6, Math.PI / 2, 0.35);
    }
  }
  circles.push({ x: -7.35, z: 18.2, r: 0.4 });

  // ---------- 5. Zona de trabajo junto a la casa ----------
  // tendedero de red de pesca
  const rx = -2.4, rz = 22.0, rg = groundAt(rx, rz);
  for (const dz of [-0.95, 0.95]) {
    rCyl(parts, 0.055, 0.07, 1.95, POST, rx - 0.18, rg + 0.88, rz + dz, 6, 0, 0, -0.2);
    rCyl(parts, 0.055, 0.07, 1.95, POST, rx + 0.18, rg + 0.88, rz + dz, 6, 0, 0, 0.2);
    circles.push({ x: rx, z: rz + dz, r: 0.28 });
  }
  rCyl(parts, 0.05, 0.05, 2.25, WOOD_D, rx, rg + 1.72, rz, 6, Math.PI / 2);
  // paño de red colgando con leve caída y flotadores de corcho
  rBox(parts, 0.05, 1.15, 1.65, NET, rx + 0.04, rg + 1.14, rz, 0, 0, 0.08);
  rBox(parts, 0.05, 0.95, 1.48, 0x435e61, rx - 0.06, rg + 1.24, rz, 0, 0, -0.06);
  for (let i = -3; i <= 3; i++) {
    cyl(parts, 0.05, 0.05, 0.07, CORK, rx, rg + 1.72, rz + i * 0.24, 6);
  }
  segments.push({ ax: rx, az: rz - 0.95, bx: rx, bz: rz + 0.95, r: 0.16 });
  addShadow(rx, rz, 1.15);

  // cajas apiladas y remo apoyado al oeste del porche
  const crx = -1.05, crz = 20.1, crg = groundAt(crx, crz);
  rBox(parts, 0.56, 0.44, 0.48, WOOD, crx, crg + 0.22, crz, 0.22);
  rBox(parts, 0.40, 0.34, 0.36, WOOD_D, crx + 0.08, crg + 0.61, crz - 0.04, -0.18);
  rBox(parts, 0.42, 0.34, 0.40, WOOD_D, crx - 0.46, crg + 0.17, crz + 0.18, 0.45);
  // remo apoyado
  rCyl(parts, 0.024, 0.028, 1.55, WOOD, crx + 0.32, crg + 0.72, crz + 0.16, 6, 0.24, 0, 0.34);
  rBox(parts, 0.14, 0.46, 0.03, 0x9b7955, crx + 0.05, crg + 1.38, crz - 0.02, 0.1, 0.24, 0.34);
  circles.push({ x: crx, z: crz, r: 0.56 });
  circles.push({ x: crx - 0.46, z: crz + 0.18, r: 0.28 });
  addShadow(crx, crz, 0.72);

  // leña apilada tras la chimenea de piedra
  const hwg = groundAt(0.55, 26.35);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 4 - Math.floor(row / 2); k++) {
      rCyl(parts, 0.072, 0.078, 0.58, (k + row) % 2 ? WOOD_D : WOOD,
        0.22 + k * 0.17, hwg + 0.08 + row * 0.125, 26.35, 6, Math.PI / 2, 0.06);
    }
  }
  circles.push({ x: 0.55, z: 26.35, r: 0.48 });

  // ancla de hierro parcialmente hundida en la arena de la cala
  const ax = -3.2, az = 15.4, ag = groundAt(ax, az);
  rCyl(parts, 0.038, 0.048, 0.92, IRON, ax, ag + 0.32, az, 6, 0.55, 0.4);
  rCyl(parts, 0.026, 0.026, 0.46, IRON, ax + 0.05, ag + 0.62, az + 0.18, 6, Math.PI / 2 + 0.55, 0.4, Math.PI / 2);
  const fluke = new THREE.TorusGeometry(0.24, 0.035, 5, 10, Math.PI);
  fluke.rotateZ(Math.PI);
  fluke.rotateX(0.55);
  fluke.rotateY(0.4);
  fluke.translate(ax - 0.08, ag + 0.16, az - 0.18);
  parts.push(paint(fluke, IRON));
  circles.push({ x: ax, z: az, r: 0.28 });

  // dos macetas de terracota junto al escalón del porche de la casa
  for (const [px, pz] of [[1.5, 18.9], [4.9, 18.9]]) {
    const pg = groundAt(px, pz);
    cyl(parts, 0.19, 0.13, 0.28, POT, px, pg + 0.14, pz, 8);
    cyl(parts, 0.21, 0.19, 0.05, 0x8a452e, px, pg + 0.29, pz, 8);
    // hojitas verdes
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const lf = new THREE.ConeGeometry(0.065, 0.28, 4);
      lf.rotateZ(0.32);
      lf.rotateY(a);
      lf.translate(px + Math.cos(a) * 0.05, pg + 0.42, pz + Math.sin(a) * 0.05);
      parts.push(paint(lf, k % 2 ? 0x3b8646 : 0x4a954f));
    }
    circles.push({ x: px, z: pz, r: 0.22 });
  }

  // ---------- 6. El Mirador: banco orientado al faro e hito de piedras ----------
  woodenBench(parts, segments, addShadow, MIRADOR.x, MIRADOR.z, -24, -30, 1.75);
  // hito de piedras apiladas (cairn) al oeste del mirador
  const cx = -13.7, cz = 24.0, cg = groundAt(cx, cz);
  [0.26, 0.20, 0.15, 0.10, 0.065].forEach((r, idx) => {
    const st = new THREE.IcosahedronGeometry(r, 0);
    st.scale(1.2, 0.58, 1.1);
    st.rotateY(idx * 1.1);
    st.translate(cx, cg + idx * 0.145 + r * 0.35, cz);
    parts.push(paint(st, idx % 2 ? STONE : 0x867d70));
  });
  circles.push({ x: cx, z: cz, r: 0.28 });

  // puntos desde los que sube humo en island.js (chimenea de hut.js y hoguera)
  const smokeOrigins = [
    { x: 1.6, y: 5.62, z: 25.35, scale: 1.0, phase: 0.0 },
    { x: fx, y: fg + 0.92, z: fz, scale: 0.72, phase: 0.45 },
  ];

  return { chairRod, pathLampMat, campfireLight, flameGroup, flameUniforms, emberMat, smokeOrigins };
}