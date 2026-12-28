import * as THREE from 'three';
import { WORLD, SAIL, LANE, WAVES } from '../../config.js';
import { paint } from '../../geometry.js';

// ---------- Utilidades y constructores geométricos de la ruta ----------
let seed = 7411;
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};

export function finalizeGeo(geo, hex = null) {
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

export function laneDist(x, z) {
  let best = Infinity;
  for (let i = 0; i < LANE.length - 1; i++) {
    const a = LANE[i], b = LANE[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const k = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - dx * k, z - a.z - dz * k));
  }
  return best;
}

export const free = (x, z, r) =>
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

export function rock(x, y, z, sx, sy, sz, abyssal = false) {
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

export function basaltSpire(x, y, z, r, h, leanX, leanZ) {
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

export function pine(parts, x, y, z, s) {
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

export function crystalShard(x, y, z, r, h, rx, rz, hex) {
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

export function surfaceMaterial(uTime, uNight, mode, center = WORLD.seaSpot, abyss = 0) {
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
     float a = (rim * 0.78 + innerRim * 0.56 + pulse * 0.36 + 0.05 * (1.0 - smoothstep(0.86, 1.0, d))) * mix(near, 1.0, goldF * 0.35);
     vec3 c0 = mix(mix(vec3(0.24, 0.78, 0.76), vec3(0.26, 0.72, 0.85), abF), vec3(0.92, 0.76, 0.34), goldF);
     vec3 c1 = mix(mix(vec3(0.88, 0.72, 0.38), vec3(0.76, 0.32, 0.80), abF), vec3(0.92, 0.50, 0.14), goldF);
     vec3 c = mix(c0, c1, rim * 0.85 + pulse * 0.32);`,
    `float core = pow(max(1.0 - d, 0.0001), 1.65);
     float a = core * uNight * (0.48 + 0.16 * n);
     vec3 c = mix(vec3(0.08, 0.44, 0.44), vec3(0.88, 0.72, 0.42), max(1.0 - d * 1.45, 0.0));`,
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

export function makeGlowSpriteMat(r, g, b) {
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

export const fishShapePts = [
  [1.15, 0], [0.55, 0.42], [0.05, 0.36], [-0.52, 0.16],
  [-1.18, 0.54], [-0.90, 0], [-1.18, -0.54], [-0.52, -0.16],
  [0.05, -0.36], [0.55, -0.42],
];
