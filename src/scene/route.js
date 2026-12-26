import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, LANE_ABYSS_COUNT, WAVES, waveHeight } from '../config.js';
import { paint } from '../geometry.js';

// ---------- El paso al mar, la ensenada, El Abismo y La Cueva del Rey ----------
let seed = 7411;
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};

// Garantiza atributos completos antes de fusionar con mergeGeometries
function finalizeGeo(geo, hex = null) {
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (hex !== null) {
    paint(geo, hex);
  } else if (!geo.attributes.color) {
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  if (!geo.index) {
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

function laneDist(x, z) {
  let best = Infinity;
  for (let i = 0; i < LANE.length - 1; i++) {
    const a = LANE[i], b = LANE[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const k = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - dx * k, z - a.z - dz * k));
  }
  return best;
}

const free = (x, z, r) =>
  laneDist(x, z) > SAIL.laneHalf + r &&
  Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) > 31 + r &&
  Math.hypot(x + 24, z + 30) > 8 + r &&
  Math.hypot(x - WORLD.abyssSpot.x, z - WORLD.abyssSpot.z) > WORLD.abyssSpot.r + r + 3.5 &&
  Math.hypot(x - WORLD.caveSpot.x, z - WORLD.caveSpot.z) > 28 + r &&
  Math.hypot(x - WORLD.cavePool.x, z - WORLD.cavePool.z) > 27 + r;

const WET = new THREE.Color(0x232a30);
const ALGAE = new THREE.Color(0x2f4638);
const STONE = new THREE.Color(0x6c665f);
const BAND = new THREE.Color(0x9a8b78);
const CREST = new THREE.Color(0xaea393);
const MOSS = new THREE.Color(0x4d763e);

const BASALT_WET = new THREE.Color(0x0b0e15);
const BASALT_DARK = new THREE.Color(0x131823);
const BASALT_MID = new THREE.Color(0x1e2536);
const BASALT_VEIN = new THREE.Color(0x2f4968);
const BASALT_SHARP = new THREE.Color(0x3a324f);

// Roca estratificada costera o basalto abisal según la zona
function rock(x, y, z, sx, sy, sz, abyssal = false) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const s = rnd(0, 20);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const strata = (abyssal ? 0.11 : 0.08) * Math.sin(v.y * 10.0 + s);
    const ridge = (abyssal ? 0.30 : 0.25) * Math.sin(v.x * 2.6 + s) * Math.sin(v.y * 3.8 + s * 1.7) * Math.sin(v.z * 3.0 + s);
    const detail = 0.11 * Math.sin(v.x * 7.2 + v.z * 5.4 + s) * Math.sin(v.y * 8.5);
    const flatBase = v.y < -0.55 ? 0.72 : 1.0;
    v.multiplyScalar(1 + ridge + detail + strata);
    p.setXYZ(i, v.x * sx + x, v.y * sy * flatBase + y, v.z * sz + z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const data = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    const ny = n.getY(i);
    if (abyssal) {
      c.copy(BASALT_DARK).lerp(BASALT_MID, Math.max(0, Math.sin(h * 1.6 + s)) * 0.85);
      if (ny > 0.62 && h > 2.4) c.lerp(BASALT_SHARP, 0.5);
      if (h > 0.5 && h < 2.2) c.lerp(BASALT_VEIN, 0.34 * Math.max(0, Math.cos(h * 2.9 + s)));
      if (h < 0.6) c.lerp(BASALT_WET, Math.min(1, (0.6 - h) * 1.8));
    } else {
      c.copy(STONE).lerp(BAND, Math.max(0, Math.sin(h * 1.85 + s)) * 0.72);
      if (ny > 0.65 && h > 1.8) c.lerp(MOSS, THREE.MathUtils.smoothstep(ny, 0.65, 0.92));
      else if (ny > 0.5 && h > 3.2) c.lerp(CREST, 0.45);
      if (h < 1.15) {
        const alg = (1 - Math.abs(h - 0.65) / 0.55);
        if (alg > 0) c.lerp(ALGAE, alg * 0.48);
      }
      if (h < 0.55) c.lerp(WET, Math.min(1, (0.55 - h) * 1.9));
    }
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return finalizeGeo(g);
}

// Aguja de basalto tallada para los monolitos centinela de La Cueva del Rey
function basaltSpire(x, y, z, r, h, leanX, leanZ) {
  const g = new THREE.CylinderGeometry(r * 0.16, r, h, 7, 4);
  const p = g.attributes.position;
  const s = rnd(0, 15);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const k = 1 + 0.18 * Math.sin(py * 1.7 + px * 2.1 + s);
    p.setXYZ(i, px * k, py, pz * k);
  }
  g.computeVertexNormals();
  g.rotateZ(leanZ);
  g.rotateX(leanX);
  g.translate(x, y + h * 0.42, z);
  const pos = g.attributes.position;
  const data = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    c.copy(BASALT_DARK).lerp(BASALT_MID, THREE.MathUtils.clamp((py - y) / Math.max(h, 1), 0, 1));
    if (py < 1.2) c.lerp(BASALT_WET, 0.7);
    else if (py > h * 0.7) c.lerp(BASALT_SHARP, 0.4);
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return finalizeGeo(g);
}

// Pino marítimo mediterráneo orgánico
const CANOPY_DARK = new THREE.Color(0x21412b);
const CANOPY_MID = new THREE.Color(0x325e3b);
const CANOPY_LIGHT = new THREE.Color(0x4c7a48);

function canopyPuff(cx, cy, cz, rx, ry, rz, sSeed) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const bump = 1 + 0.22 * Math.sin(vx * 3.8 + sSeed) * Math.cos(vz * 3.5 - sSeed);
    const flatY = vy < 0 ? 0.58 : 0.92;
    p.setXYZ(i, vx * rx * bump + cx, vy * ry * flatY * bump + cy, vz * rz * bump + cz);
    c.copy(CANOPY_DARK)
      .lerp(CANOPY_MID, THREE.MathUtils.smoothstep(vy, -0.5, 0.25))
      .lerp(CANOPY_LIGHT, THREE.MathUtils.smoothstep(vy, 0.2, 0.9));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return finalizeGeo(g);
}

function pine(parts, x, y, z, s) {
  const leanX = rnd(-0.22, 0.22) * s;
  const leanZ = rnd(-0.22, 0.22) * s;
  const hTrunk = rnd(1.8, 2.5) * s;

  const t1 = new THREE.CylinderGeometry(0.11 * s, 0.19 * s, hTrunk * 0.62, 6);
  t1.rotateZ(-leanX * 0.18);
  t1.rotateX(leanZ * 0.18);
  t1.translate(x + leanX * 0.28, y + hTrunk * 0.3, z + leanZ * 0.28);
  parts.push(finalizeGeo(t1, 0x5c4632));

  const t2 = new THREE.CylinderGeometry(0.065 * s, 0.11 * s, hTrunk * 0.52, 6);
  t2.rotateZ(-leanX * 0.34);
  t2.rotateX(leanZ * 0.34);
  t2.translate(x + leanX * 0.72, y + hTrunk * 0.76, z + leanZ * 0.72);
  parts.push(finalizeGeo(t2, 0x674e38));

  const topX = x + leanX;
  const topY = y + hTrunk;
  const topZ = z + leanZ;
  parts.push(canopyPuff(topX, topY + 0.18 * s, topZ, 1.15 * s, 0.58 * s, 1.05 * s, rnd(0, 12)));
  parts.push(canopyPuff(topX + rnd(0.42, 0.68) * s, topY - 0.12 * s, topZ + rnd(-0.35, 0.35) * s, 0.72 * s, 0.44 * s, 0.68 * s, rnd(0, 12)));
  parts.push(canopyPuff(topX - rnd(0.38, 0.62) * s, topY + 0.04 * s, topZ + rnd(-0.38, 0.38) * s, 0.68 * s, 0.42 * s, 0.72 * s, rnd(0, 12)));
  parts.push(canopyPuff(topX + rnd(-0.25, 0.25) * s, topY + 0.42 * s, topZ + rnd(-0.25, 0.25) * s, 0.62 * s, 0.38 * s, 0.58 * s, rnd(0, 12)));
}

function crystalShard(x, y, z, r, h, rx, rz, hex) {
  const g = new THREE.CylinderGeometry(0.02, r, h, 5, 1);
  g.translate(0, h * 0.45, 0);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return finalizeGeo(g, hex);
}

const WAVE = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};\n`
).join('');

// Superficie que sigue las olas: 0 espuma, 1 zona de pesca (abyss=0 mar, 1 abismo, 2 cueva oro), 2 luz lámpara, 3 fosa abisal
function surfaceMaterial(uTime, uNight, mode, center = WORLD.seaSpot, abyss = 0) {
  const body = [
    `float f1 = sin(vP.x * 2.6 + vP.y * 2.1 - uTime * 2.2);
     float f2 = cos(vP.x * 4.3 - vP.y * 3.7 + uTime * 1.9);
     float a = smoothstep(-0.08, 0.92, n * 0.75 + f1 * 0.55 + f2 * 0.4) * 0.68;
     vec3 c = vec3(0.84, 0.92, 0.95);`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float rim = smoothstep(0.055, 0.0, abs(d - 0.93));
     float innerRim = smoothstep(0.032, 0.0, abs(d - 0.81)) * step(-0.15, sin(ang * 14.0 + uTime * 1.5));
     float pulse = pow(max(fract(d * 2.2 - uTime * 0.42), 0.0001), 5.5) * (1.0 - smoothstep(0.56, 0.82, d));
     float near = mix(0.28, 1.0, smoothstep(9.0, 18.0, distance(cameraPosition.xz, uCenter)));
     float goldF = clamp(uAbyss - 1.0, 0.0, 1.0);
     float abF = clamp(uAbyss, 0.0, 1.0);
     float a = (rim * 0.95 + innerRim * 0.72 + pulse * 0.52 + 0.09 * (1.0 - smoothstep(0.86, 1.0, d))) * mix(near, 1.0, goldF * 0.45);
     vec3 c0 = mix(mix(vec3(0.28, 0.95, 0.92), vec3(0.32, 0.88, 1.00), abF), vec3(1.00, 0.88, 0.42), goldF);
     vec3 c1 = mix(mix(vec3(1.00, 0.85, 0.45), vec3(0.88, 0.37, 0.92), abF), vec3(1.00, 0.56, 0.16), goldF);
     vec3 c = mix(c0, c1, rim * 0.9 + pulse * 0.35);`,
    `float core = pow(max(1.0 - d, 0.0001), 1.65);
     float a = core * uNight * (0.78 + 0.22 * n);
     vec3 c = mix(vec3(0.10, 0.58, 0.56), vec3(1.0, 0.86, 0.52), max(1.0 - d * 1.45, 0.0));`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float swirl = 0.5 + 0.5 * sin(ang * 3.0 + d * 7.5 - uTime * 0.65);
     float hole = pow(max(1.0 - d, 0.0001), 1.35);
     float ringGlow = smoothstep(0.06, 0.0, abs(d - 0.68)) * swirl;
     float a = clamp(hole * 0.62 + ringGlow * 0.28, 0.0, 0.78);
     vec3 c = mix(vec3(0.02, 0.03, 0.07), vec3(0.45, 0.18, 0.62), ringGlow * 0.8 + (1.0 - d) * 0.18);`,
  ][mode];
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uNight,
      uCenter: { value: new THREE.Vector2(center.x, center.z) },
      uAbyss: { value: abyss },
    },
    vertexShader: `
      uniform float uTime; varying vec2 vUv; varying vec2 vP;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz; float h = 0.0;
        ${WAVE}
        w.y = h + ${mode === 2 ? '0.20' : mode === 3 ? '0.18' : '0.22'};
        vUv = uv; vP = p;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uTime, uNight, uAbyss; uniform vec2 uCenter; varying vec2 vUv; varying vec2 vP;
      void main(){
        float n = sin(vP.x * 3.1 + uTime * 1.7) * sin(vP.y * 2.7 - uTime * 1.3);
        float d = length(vUv - 0.5) * 2.0;
        ${body}
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
}

function makeGlowSpriteMat(r, g, b) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.95)`);
  grad.addColorStop(0.45, `rgba(${Math.round(r * 0.85)},${Math.round(g * 0.82)},${b},0.45)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

const fishShapePts = [
  [1.15, 0], [0.55, 0.42], [0.05, 0.36], [-0.52, 0.16],
  [-1.18, 0.54], [-0.90, 0], [-1.18, -0.54], [-0.52, -0.16],
  [0.05, -0.36], [0.55, -0.42],
];

export function createRoute(scene, water = null) {
  const rocks = [], trees = [], foam = [], crystals = [];
  const uTime = { value: 0 }, uNight = { value: 0 };
  const solid = [{ x: -24, z: -30, r: 7 }];
  const sealSolids = [];
  let caveSealedNow = false;

  const glowGold = makeGlowSpriteMat(255, 220, 145);
  const glowCyan = makeGlowSpriteMat(98, 244, 232);
  const glowViolet = makeGlowSpriteMat(216, 120, 255);
  const crystalSprites = [];

  function addCrystalCluster(x, y, z, scale = 1, colorMode = 0, parent = scene) {
    const pal = colorMode === 2
      ? [0xffc966, 0xd878ff, 0xf2a83b]
      : colorMode === 1
        ? [0x54f0e8, 0x9b6eff, 0xc864ff]
        : [0xc464ff, 0x54f0e8, 0xe05fd0];
    for (let i = 0; i < 3; i++) {
      const hex = pal[(i + (colorMode | 0)) % pal.length];
      crystals.push(crystalShard(
        x + rnd(-0.35, 0.35) * scale,
        y,
        z + rnd(-0.35, 0.35) * scale,
        rnd(0.14, 0.24) * scale,
        rnd(0.95, 1.85) * scale,
        rnd(-0.36, 0.36),
        rnd(-0.36, 0.36),
        hex
      ));
    }
    const sp = new THREE.Sprite((colorMode === 2 ? glowGold : colorMode === 1 ? glowCyan : glowViolet).clone());
    sp.position.set(x, y + 0.7 * scale, z);
    sp.scale.setScalar(2.6 * scale);
    parent.add(sp);
    crystalSprites.push(sp);
  }

  function place(x, z, r, h, forceAbyss = false) {
    if (!free(x, z, r * 1.25)) return;
    const abyssal = forceAbyss || z < -114;
    solid.push({ x, z, r: r * 1.45 });
    rocks.push(rock(x, h * 0.2, z, r, h * 0.78, r * rnd(0.8, 1.12), abyssal));
    rocks.push(rock(x + rnd(-r, r) * 0.58, 0.02, z + rnd(-r, r) * 0.58, r * 0.62, h * 0.28, r * 0.6, abyssal));
    if (r > 2.4) {
      rocks.push(rock(x - rnd(-r, r) * 0.52, -0.04, z - rnd(-r, r) * 0.52, r * 0.45, h * 0.18, r * 0.42, abyssal));
    }
    const ring = new THREE.RingGeometry(r * 0.72, r * 1.48, 30, 3);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, 0, z);
    foam.push(finalizeGeo(ring));
    if (abyssal) {
      if (r > 2.3 && rnd(0, 1) > 0.35) {
        addCrystalCluster(x + rnd(-r, r) * 0.25, h * 0.48, z + rnd(-r, r) * 0.25, rnd(0.85, 1.35), rnd(0, 1) > 0.55 ? 1 : 0);
      }
    } else if (h > 4.4) {
      pine(trees, x, h * 0.84, z, rnd(0.8, 1.22));
      if (r > 3.1) pine(trees, x + r * 0.28, h * 0.76, z + r * 0.22, rnd(0.58, 0.86));
    }
  }

  // Rocas del canal hasta la boca de la cueva (dentro del túnel y la cámara van las suyas)
  for (let s = 0; s < LANE_ABYSS_COUNT; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / len, pz = -(b.x - a.x) / len;
    for (let d = 3; d < len; d += 6) {
      for (const side of [-1, 1]) {
        const r = rnd(1.4, 2.8);
        const off = (SAIL.laneHalf + r * 1.3 + rnd(0.5, 4)) * side;
        place(a.x + ((b.x - a.x) * d) / len + px * off, a.z + ((b.z - a.z) * d) / len + pz * off, r, rnd(1.6, 6));
      }
    }
  }

  const spot = WORLD.seaSpot;
  const abyss = WORLD.abyssSpot;
  const cave = WORLD.caveSpot;
  const cavePool = WORLD.cavePool;
  const len = Math.hypot(spot.x - WORLD.mooring.x, spot.z - WORLD.mooring.z);
  const fx = (spot.x - WORLD.mooring.x) / len, fz = (spot.z - WORLD.mooring.z) / len;
  const at = (ahead, side) => [spot.x + fx * ahead - fz * side, spot.z + fz * ahead + fx * side];
  const atAbyss = (ahead, side) => [abyss.x + fx * ahead - fz * side, abyss.z + fz * ahead + fx * side];
  const atCave = (ahead, side) => [cave.x + fx * ahead - fz * side, cave.z + fz * ahead + fx * side];

  // Acantilados de Mar Abierto y Gran Arco
  for (const deg of [72, 90, 108, 126]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(deg);
      const d = rnd(37, 45);
      const [x, z] = at(Math.cos(a) * d, Math.sin(a) * d * side);
      place(x, z, rnd(4.5, 6.5), rnd(6, 13));
    }
  }
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    const [x, z] = at(60 + rnd(-0.8, 0.8), Math.cos(a) * 14);
    const r = 2.6 + (1 - Math.sin(a)) * 2.2;
    if (Math.sin(a) * 15 - 0.5 - r * 0.95 < 2.5) solid.push({ x, z, r: r * 1.3 });
    rocks.push(rock(x, Math.sin(a) * 15 - 0.5, z, r, r * 0.95, r * 0.9));
    if (i > 4 && i < 14 && i % 2) pine(trees, x, Math.sin(a) * 15 + r * 0.58, z, rnd(0.75, 1.15));
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const [x, z] = at(62 + rnd(-3, 3), side * (19 + k * 6));
      place(x, z, 5 - k * 0.8, 10 - k * 2.5);
    }
  }

  // ---------- Cuenca de El Abismo: pilares de basalto y vetas de cristal ----------
  for (const deg of [52, 74, 96, 118, 140]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(deg);
      const d = rnd(22, 31);
      const [x, z] = atAbyss(Math.cos(a) * d, Math.sin(a) * d * side);
      place(x, z, rnd(3.6, 5.8), rnd(7.5, 14.5), true);
    }
  }
  for (const side of [-1, 1]) {
    const [cx, cz] = atAbyss(rnd(-3, 5), side * 15.0);
    rocks.push(rock(cx, 0.8, cz, 2.5, 2.4, 2.3, true));
    solid.push({ x: cx, z: cz, r: 3.2 });
    addCrystalCluster(cx, 2.0, cz, 1.35, side > 0 ? 0 : 1);
  }

  // ---------- La Cueva del Rey: boca monumental + túnel + cámara circular ----------
  const caveOpenGroup = new THREE.Group();
  const caveSealMist = new THREE.Group();
  const caveSealRocks = new THREE.Group();
  scene.add(caveOpenGroup, caveSealMist, caveSealRocks);

  // Agujas centinela que enmarcan la aproximación desde El Abismo
  for (const [ahead, side, rad, h, lean] of [
    [-20, -19, 3.8, 16.5, 0.14],
    [-20,  19, 3.8, 17.5, -0.14],
    [-9,  -22, 4.4, 21.0, 0.10],
    [-9,   22, 4.4, 20.0, -0.10],
  ]) {
    const [sx, sz] = atCave(ahead, side);
    solid.push({ x: sx, z: sz, r: rad * 1.4 });
    rocks.push(basaltSpire(sx, -0.8, sz, rad, h, rnd(-0.08, 0.08), lean));
    rocks.push(rock(sx, 0.4, sz, rad * 1.35, 2.2, rad * 1.25, true));
    const ring = new THREE.RingGeometry(rad * 0.9, rad * 1.9, 24, 2).rotateX(-Math.PI / 2);
    ring.translate(sx, 0, sz);
    foam.push(finalizeGeo(ring));
    addCrystalCluster(sx - Math.sign(side) * rad * 0.45, 2.4, sz, 1.5, side > 0 ? 0 : 1);
  }

  // Doble arco exterior + pórtico interior
  for (const [aOff, span, archTop, baseR] of [
    [0, 17.5, 16.2, 4.0],
    [8.5, 13.8, 12.6, 3.4],
  ]) {
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      const archY = Math.sin(a) * archTop - 0.8;
      const side = Math.cos(a) * span;
      const r = baseR + (1 - Math.sin(a)) * 2.8;
      const [x, z] = atCave(aOff + rnd(-0.9, 1.1), side);
      if (archY - r < 3.0) solid.push({ x, z, r: r * 1.1 });
      rocks.push(rock(x, archY, z, r, r * 1.05, r * 1.05, true));
      if (aOff === 0 && i >= 4 && i <= 14 && i % 2 === 0) {
        const fangH = rnd(3.2, 5.2);
        const fang = new THREE.ConeGeometry(0.85, fangH, 5);
        fang.rotateX(Math.PI);
        fang.translate(x, archY - r * 0.72 - fangH * 0.25, z);
        rocks.push(finalizeGeo(fang, 0x0b0e16));
      }
    }
  }
  // Cuernos/crestas coronando la entrada
  for (const [side, h] of [[-12, 11], [-5, 9.5], [5, 10], [12, 11.5]]) {
    const [cx, cz] = atCave(3, side);
    rocks.push(basaltSpire(cx, 12.5, cz, 2.6, h, -0.18, -Math.sign(side) * 0.16));
  }

  // Túnel corto (ahead 11..23) abierto hacia el interior circular (navegable para SAIL.laneHalf)
  for (let depth = 12; depth <= 23; depth += 5.5) {
    for (const side of [-1, 1]) {
      const [wx, wz] = atCave(depth, side * 14.5);
      solid.push({ x: wx, z: wz, r: 5.5 });
      rocks.push(rock(wx, 4.2, wz, 5.2, 10.5, 5.4, true));
      const [bx, bz] = atCave(depth, side * 22.5);
      rocks.push(rock(bx, 6.2, bz, 7.6, 15.5, 7.0, true));
    }
    const [tx, tz] = atCave(depth, 0);
    rocks.push(rock(tx, 14.5, tz, 12.5, 4.0, 5.2, true));
  }

  // Cámara circular de basalto alrededor de cavePool (sin techo sobre el pozo -> vista cenital limpia)
  const CHAMBER_R = 22.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    // Dejamos abierta la entrada sur (a ~ PI) para entrar en barca desde el túnel
    let dPI = Math.abs(a - Math.PI);
    if (dPI > Math.PI) dPI = Math.PI * 2 - dPI;
    if (dPI < 0.62) continue;
    const ahead = 42 + Math.cos(a) * CHAMBER_R;
    const side = Math.sin(a) * CHAMBER_R;
    const [wx, wz] = atCave(ahead, side);
    const rr = rnd(5.2, 7.2);
    const hh = rnd(11.5, 16.5);
    solid.push({ x: wx, z: wz, r: rr * 0.9 });
    rocks.push(rock(wx, hh * 0.42, wz, rr, hh * 0.72, rr * rnd(0.85, 1.15), true));
    // Espuma sutil en la base interior del anfiteatro
    const ring = new THREE.RingGeometry(rr * 0.85, rr * 1.4, 20, 2).rotateX(-Math.PI / 2);
    ring.translate(wx, 0, wz);
    foam.push(finalizeGeo(ring));
    // Agujas coronando el borde del tragaluz
    if (i % 2 === 0) {
      const [sx, sz] = atCave(42 + Math.cos(a) * (CHAMBER_R + 2.5), Math.sin(a) * (CHAMBER_R + 2.5));
      rocks.push(basaltSpire(sx, hh * 0.62, sz, rnd(2.2, 3.2), rnd(9.5, 14.5), Math.cos(a) * -0.18, Math.sin(a) * 0.18));
    }
    // Cristales interiores en la línea de agua (solo brillan con la cueva abierta)
    if (i % 2 === 1) {
      const [kx, kz] = atCave(42 + Math.cos(a) * (CHAMBER_R - 4.8), Math.sin(a) * (CHAMBER_R - 4.8));
      addCrystalCluster(kx, 1.25, kz, 1.45, i % 4 === 1 ? 2 : 1, caveOpenGroup);
    }
  }

  // Cristales dorados flanqueando la boca exterior
  for (const side of [-1, 1]) {
    const [kx, kz] = atCave(-2.5, side * 14.8);
    addCrystalCluster(kx, 2.2, kz, 1.9, 2);
  }

  // Pozo oscuro bajo la boca y sello (bruma antes de abrir · derrumbe + bruma en Post-Game)
  {
    const [mx, mz] = atCave(5, 0);
    const mouthPool = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 48, 10).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, 3, { x: mx, z: mz }, 1)
    );
    mouthPool.position.set(mx, 0, mz);
    mouthPool.scale.set(17, 1, 17);
    mouthPool.frustumCulled = false;
    mouthPool.renderOrder = 1;
    scene.add(mouthPool);

    const yawArch = Math.atan2(-fx, -fz);
    const mistCanvas = document.createElement('canvas');
    mistCanvas.width = mistCanvas.height = 128;
    const mctx = mistCanvas.getContext('2d');
    const mg = mctx.createRadialGradient(64, 64, 6, 64, 64, 64);
    mg.addColorStop(0, 'rgba(10, 14, 28, 0.92)');
    mg.addColorStop(0.55, 'rgba(20, 26, 48, 0.62)');
    mg.addColorStop(1, 'rgba(14, 18, 36, 0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 128, 128);
    const mistTex = new THREE.CanvasTexture(mistCanvas);
    const mistMat = new THREE.MeshBasicMaterial({
      map: mistTex, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide,
    });
    const mistLayers = [
      { ahead: 3.0, side: 0, w: 32, h: 18, y: 7.2 },
      { ahead: 5.5, side: -2.2, w: 28, h: 16, y: 6.4 },
      { ahead: 7.2, side: 2.0, w: 28, h: 16, y: 7.8 },
    ];
    for (const ml of mistLayers) {
      const [vx, vz] = atCave(ml.ahead, ml.side);
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(ml.w, ml.h), mistMat);
      veil.position.set(vx, ml.y, vz);
      veil.rotation.y = yawArch;
      veil.renderOrder = 3;
      caveSealMist.add(veil);
    }

    const sealParts = [];
    for (const [off, sx, sy, sz] of [
      [-6.5, 5.2, 4.4, 4.6],
      [0.0,  6.2, 5.4, 5.2],
      [6.5,  5.0, 4.2, 4.6],
    ]) {
      const [rx, rz] = atCave(2.8, off);
      sealParts.push(rock(rx, sy * 0.35, rz, sx, sy, sz, true));
      sealSolids.push({ x: rx, z: rz, r: sx * 1.1 });
    }
    const [sp1x, sp1z] = atCave(3.0, -4.5);
    const [sp2x, sp2z] = atCave(3.0, 4.5);
    sealParts.push(basaltSpire(sp1x, -0.5, sp1z, 2.2, 13.0, 0.08, -0.45));
    sealParts.push(basaltSpire(sp2x, -0.5, sp2z, 2.2, 13.0, -0.08, 0.45));
    sealSolids.push({ x: sp1x, z: sp1z, r: 2.6 }, { x: sp2x, z: sp2z, r: 2.6 });
    caveSealRocks.add(new THREE.Mesh(mergeGeometries(sealParts, false), new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  // Haz de luz cenital dorado cayendo del tragaluz al círculo del Rey
  {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2, 12.2, 28, 24, 1, true),
      new THREE.ShaderMaterial({
        vertexShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            vY = uv.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalV = normalMatrix * normal;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            float fade = smoothstep(0.0, 0.22, vY) * (1.0 - smoothstep(0.75, 1.0, vY));
            float nl = dot(vNormalV, vNormalV); float vl = dot(vViewPos, vViewPos);
            vec3 nD = nl > 1e-8 ? vNormalV * inversesqrt(nl) : vec3(0.0, 0.0, 1.0);
            vec3 vD = vl > 1e-8 ? vViewPos * inversesqrt(vl) : vec3(0.0, 0.0, 1.0);
            float edge = pow(max(abs(dot(nD, vD)), 0.0001), 1.5);
            float a = fade * edge * 0.14;
            gl_FragColor = vec4(mix(vec3(1.0, 0.84, 0.38), vec3(1.0, 0.94, 0.72), vY), a);
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      })
    );
    shaft.position.set(cavePool.x, 14, cavePool.z);
    caveOpenGroup.add(shaft);
  }

  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.add(new THREE.Mesh(mergeGeometries(rocks, false), lambert()));
  scene.add(new THREE.Mesh(mergeGeometries(trees, false), lambert()));
  if (crystals.length) {
    const crysMat = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.22, metalness: 0.16,
      emissive: 0x452f72, emissiveIntensity: 0.72,
    });
    crysMat.userData.still = true;
    scene.add(new THREE.Mesh(mergeGeometries(crystals, false), crysMat));
  }
  const foamMesh = new THREE.Mesh(mergeGeometries(foam, false), surfaceMaterial(uTime, uNight, 0));
  foamMesh.renderOrder = 1;
  scene.add(foamMesh);

  function disc(mode, x, z, radius, abyssFlag = 0, parent = scene) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 64, 14).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, mode, { x, z }, abyssFlag)
    );
    m.position.set(x, 0, z);
    m.scale.set(radius, 1, radius);
    m.frustumCulled = false;
    m.renderOrder = mode === 2 || mode === 3 ? 1 : 2;
    parent.add(m);
    return m;
  }

  function makeBeamAndIcon({ cx, cz, colorA, colorB, matColor, emissiveColor, beamH = 14, parent = scene }) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.1, beamH, 24, 1, true),
      new THREE.ShaderMaterial({
        vertexShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            vY = uv.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalV = normalMatrix * normal;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            float fade = pow(max(1.0 - vY, 0.0001), 1.7);
            float nl = dot(vNormalV, vNormalV); float vl = dot(vViewPos, vViewPos);
            vec3 nD = nl > 1e-8 ? vNormalV * inversesqrt(nl) : vec3(0.0, 0.0, 1.0);
            vec3 vD = vl > 1e-8 ? vViewPos * inversesqrt(vl) : vec3(0.0, 0.0, 1.0);
            float edge = pow(max(abs(dot(nD, vD)), 0.0001), 1.35);
            float near = smoothstep(8.0, 20.0, distance(cameraPosition.xz, vec2(${cx.toFixed(1)}, ${cz.toFixed(1)})));
            float a = fade * edge * 0.46 * near;
            gl_FragColor = vec4(mix(vec3(${colorA}), vec3(${colorB}), vY * 0.45), a);
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      })
    );
    beam.position.set(cx, beamH * 0.5, cz);
    parent.add(beam);

    const fishShape = new THREE.Shape(fishShapePts.map(([px, py]) => new THREE.Vector2(px, py)));
    const iconGeo = new THREE.ExtrudeGeometry(fishShape, {
      depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
    });
    iconGeo.translate(0, 0, -0.07);
    const iconMat = new THREE.MeshPhongMaterial({
      color: matColor, emissive: emissiveColor, emissiveIntensity: 0.5,
      shininess: 95, specular: 0xfff5cc, transparent: true, fog: false,
    });
    iconMat.userData.still = true;
    const icon = new THREE.Mesh(iconGeo, iconMat);
    icon.onBeforeRender = (renderer, sc, camera) => {
      const d = Math.hypot(camera.position.x - cx, camera.position.z - cz);
      icon.material.opacity = THREE.MathUtils.smoothstep(d, 8, 18);
    };
    parent.add(icon);
    return { fishShape, icon };
  }

  disc(1, spot.x, spot.z, spot.r, 0);
  const { fishShape, icon } = makeBeamAndIcon({
    cx: spot.x, cz: spot.z,
    colorA: '0.32, 0.95, 0.90', colorB: '0.95, 0.92, 0.62',
    matColor: 0xffd05c, emissiveColor: 0xd9901c, beamH: 14,
  });

  if (water?.uniforms) {
    water.uniforms.uAbyssHole.value.set(abyss.x, abyss.z, abyss.r * 1.45, 1);
  } else {
    disc(3, abyss.x, abyss.z, abyss.r * 1.45, 1);
  }
  disc(1, abyss.x, abyss.z, abyss.r, 1);
  const { icon: abyssIcon } = makeBeamAndIcon({
    cx: abyss.x, cz: abyss.z,
    colorA: '0.32, 0.88, 0.98', colorB: '0.88, 0.37, 0.92',
    matColor: 0xd88cff, emissiveColor: 0x7b2cbf, beamH: 16,
  });
  abyssIcon.scale.setScalar(1.15);

  // Círculo dorado e icono del Rey dentro de La Cueva
  disc(1, cavePool.x, cavePool.z, cavePool.r, 2, caveOpenGroup);
  const { icon: caveIcon } = makeBeamAndIcon({
    cx: cavePool.x, cz: cavePool.z,
    colorA: '1.00, 0.86, 0.38', colorB: '1.00, 0.58, 0.16',
    matColor: 0xffd54a, emissiveColor: 0xff9a3c, beamH: 18, parent: caveOpenGroup,
  });
  caveIcon.scale.setScalar(1.35);

  // ---------- Farolillos flotantes del canal (oro -> cian -> violeta -> oro en la cueva) ----------
  const raftParts = [];
  const baseDisc = new THREE.CylinderGeometry(0.32, 0.36, 0.09, 8);
  baseDisc.translate(0, 0.02, 0);
  raftParts.push(finalizeGeo(baseDisc, 0x5c432c));
  const rimRing = new THREE.CylinderGeometry(0.28, 0.28, 0.05, 8);
  rimRing.translate(0, 0.075, 0);
  raftParts.push(finalizeGeo(rimRing, 0x3b2c1f));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const post = new THREE.CylinderGeometry(0.018, 0.022, 0.34, 5);
    post.translate(Math.cos(a) * 0.145, 0.24, Math.sin(a) * 0.145);
    raftParts.push(finalizeGeo(post, 0x2b211a));
  }
  const roof = new THREE.ConeGeometry(0.22, 0.14, 8);
  roof.translate(0, 0.45, 0);
  raftParts.push(finalizeGeo(roof, 0x2b2e33));
  const frameGeo = mergeGeometries(raftParts, false);
  const frameMat = new THREE.MeshLambertMaterial({ vertexColors: true });

  const lampGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.25, 8);
  const lampGold = new THREE.MeshBasicMaterial({ color: 0xffd58e });
  const lampCyan = new THREE.MeshBasicMaterial({ color: 0x62f4ea });
  const lampViolet = new THREE.MeshBasicMaterial({ color: 0xd878ff });

  const lanterns = [];
  function addLantern(x, z, lMat, gMat, parent = scene) {
    const group = new THREE.Group();
    const lamp = new THREE.Mesh(lampGeo, lMat);
    lamp.position.y = 0.22;
    const glow = new THREE.Sprite(gMat);
    glow.position.y = 0.24;
    glow.scale.setScalar(1.9);
    group.add(new THREE.Mesh(frameGeo, frameMat), lamp, glow);
    group.position.set(x, 0, z);
    group.userData = { phase: rnd(0, 6.28) };
    parent.add(group);
    lanterns.push(group);
  }

  for (let s = 0; s < LANE_ABYSS_COUNT; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / l, pz = -(b.x - a.x) / l;
    const isCaveApproach = s === LANE_ABYSS_COUNT - 1;
    const lMat = s < LANE_SEA_COUNT - 1 ? lampGold : s === LANE_SEA_COUNT - 1 ? lampCyan : isCaveApproach ? lampGold : lampViolet;
    const gMat = s < LANE_SEA_COUNT - 1 ? glowGold : s === LANE_SEA_COUNT - 1 ? glowCyan : isCaveApproach ? glowGold : glowViolet;
    for (let d = 6; d < l - 6; d += 10) {
      for (const side of [-1, 1]) {
        const x = a.x + ((b.x - a.x) * d) / l + px * (SAIL.laneHalf - 0.3) * side;
        const z = a.z + ((b.z - a.z) * d) / l + pz * (SAIL.laneHalf - 0.3) * side;
        if (Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) < 31) continue;
        addLantern(x, z, lMat, gMat, isCaveApproach ? caveOpenGroup : scene);
      }
    }
  }
  // Linternas doradas guiando dentro del túnel hasta la cámara circular
  for (const depth of [4, 13, 22]) {
    for (const side of [-6.8, 6.8]) {
      const [lx, lz] = atCave(depth, side);
      addLantern(lx, lz, lampGold, glowGold, caveOpenGroup);
    }
  }

  // ---------- Lámparas nocturnas y bancos de peces ----------
  const [lx, lz] = at(8, 0);
  const waterU = water?.uniforms ?? null;
  let lureLight = null;
  if (waterU) {
    waterU.uPool0.value.set(WORLD.seat.x, -3, 9, 1);
    waterU.uPool1.value.set(lx, lz, 11, 1);
  } else {
    disc(2, lx, lz, 11);
    disc(2, WORLD.seat.x, -3, 9);
    lureLight = disc(2, 0, 0, 1);
    lureLight.visible = false;
  }

  const fishGeo = new THREE.ShapeGeometry(fishShape).rotateX(-Math.PI / 2);
  const fishMat = new THREE.MeshBasicMaterial({
    color: 0x061522, transparent: true, opacity: 0.56, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const shoal = [];
  for (const [cx, cz, count, base, minS, maxS] of [
    [spot.x, spot.z, 10, 2, 0.32, 0.62],
    [lx, lz, 9, 2, 0.32, 0.62],
    [WORLD.seat.x, -3, 6, 1.5, 0.32, 0.62],
    [abyss.x, abyss.z, 11, 2.6, 0.52, 0.92],
  ]) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(fishGeo, fishMat);
      m.scale.setScalar(rnd(minS, maxS));
      m.renderOrder = 2;
      scene.add(m);
      shoal.push({ m, cx, cz, r: base + rnd(0, 4.6), a: rnd(0, 6.28), v: rnd(0.16, 0.44) });
    }
  }

  let lureRing = null;

  function setCaveState(unlocked, sealed) {
    const isOpen = !!unlocked && !sealed;
    caveSealedNow = !!sealed;
    caveOpenGroup.visible = isOpen;
    caveSealMist.visible = !isOpen;
    caveSealRocks.visible = caveSealedNow;
  }
  setCaveState(false, false);

  return {
    isRock(x, z) {
      if (solid.some((s) => Math.hypot(x - s.x, z - s.z) < s.r)) return true;
      return caveSealedNow && sealSolids.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
    },
    setCaveState,
    update(t) {
      uTime.value = t;
      const c = scene.fog.color;
      uNight.value = 1 - THREE.MathUtils.smoothstep(c.r * 0.21 + c.g * 0.72 + c.b * 0.07, 0.03, 0.16);
      const gOp = 0.42 + uNight.value * 0.58;
      glowGold.opacity = gOp;
      glowCyan.opacity = gOp;
      glowViolet.opacity = gOp;
      for (const sp of crystalSprites) {
        sp.material.opacity = Math.max(sp.material.opacity, 0.65);
      }

      icon.position.set(spot.x, 4.4 + Math.sin(t * 1.6) * 0.25, spot.z);
      icon.rotation.y = t * 0.9;
      abyssIcon.position.set(abyss.x, 4.8 + Math.sin(t * 1.3 + 1.4) * 0.28, abyss.z);
      abyssIcon.rotation.y = -t * 0.75;
      if (caveOpenGroup.visible) {
        caveIcon.position.set(cavePool.x, 4.9 + Math.sin(t * 1.15) * 0.3, cavePool.z);
        caveIcon.rotation.y = t * 0.65;
      }

      for (const l of lanterns) {
        const ph = l.userData.phase;
        l.position.y = waveHeight(l.position.x, l.position.z, t) + 0.04;
        l.rotation.z = Math.sin(t * 1.5 + ph) * 0.075;
        l.rotation.x = Math.cos(t * 1.2 + ph * 1.3) * 0.06;
      }
      lureRing ??= scene.getObjectByName('lure-area') ?? null;
      if (waterU) {
        if (lureRing?.visible) {
          waterU.uLurePool.value.set(lureRing.position.x, lureRing.position.z, lureRing.scale.x, 1);
        } else {
          waterU.uLurePool.value.w = 0;
        }
      } else if (lureLight) {
        lureLight.visible = !!lureRing?.visible;
        if (lureLight.visible) {
          lureLight.position.set(lureRing.position.x, 0, lureRing.position.z);
          lureLight.scale.set(lureRing.scale.x, 1, lureRing.scale.x);
        }
      }
      for (const f of shoal) {
        const a = f.a + t * f.v;
        const x = f.cx + Math.cos(a) * f.r, z = f.cz + Math.sin(a) * f.r;
        f.m.position.set(x, waveHeight(x, z, t) + 0.18, z);
        f.m.rotation.y = -a - Math.PI / 2;
      }
    },
  };
}