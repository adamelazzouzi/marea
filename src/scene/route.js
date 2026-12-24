import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD, SAIL, LANE, WAVES, waveHeight } from '../config.js';
import { paint } from '../geometry.js';

// ---------- El paso al mar, la ensenada, la zona de pesca y las lámparas ----------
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
  Math.hypot(x + 24, z + 30) > 8 + r;

const WET = new THREE.Color(0x232a30);
const ALGAE = new THREE.Color(0x2f4638);
const STONE = new THREE.Color(0x6c665f);
const BAND = new THREE.Color(0x9a8b78);
const CREST = new THREE.Color(0xaea393);
const MOSS = new THREE.Color(0x4d763e);

// Roca estratificada costera con banda húmeda, musgo superior y aristas limpias
function rock(x, y, z, sx, sy, sz) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const s = rnd(0, 20);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const strata = 0.08 * Math.sin(v.y * 10.0 + s);
    const ridge = 0.25 * Math.sin(v.x * 2.6 + s) * Math.sin(v.y * 3.8 + s * 1.7) * Math.sin(v.z * 3.0 + s);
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
    c.copy(STONE).lerp(BAND, Math.max(0, Math.sin(h * 1.85 + s)) * 0.72);
    if (ny > 0.65 && h > 1.8) c.lerp(MOSS, THREE.MathUtils.smoothstep(ny, 0.65, 0.92));
    else if (ny > 0.5 && h > 3.2) c.lerp(CREST, 0.45);
    if (h < 1.15) {
      const alg = (1 - Math.abs(h - 0.65) / 0.55);
      if (alg > 0) c.lerp(ALGAE, alg * 0.48);
    }
    if (h < 0.55) c.lerp(WET, Math.min(1, (0.55 - h) * 1.9));
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return finalizeGeo(g);
}

// Pino marítimo mediterráneo orgánico (copa por racimos asimétricos, sin conos apilados)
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

  // Tronco ligeramente inclinado por el viento costero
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

const WAVE = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};\n`
).join('');

// Superficie que sigue las olas: 0 espuma orgánica, 1 zona de pesca, 2 luz de lámpara
function surfaceMaterial(uTime, uNight, mode) {
  const body = [
    `float f1 = sin(vP.x * 2.6 + vP.y * 2.1 - uTime * 2.2);
     float f2 = cos(vP.x * 4.3 - vP.y * 3.7 + uTime * 1.9);
     float a = smoothstep(-0.08, 0.92, n * 0.75 + f1 * 0.55 + f2 * 0.4) * 0.68;
     vec3 c = vec3(0.84, 0.92, 0.95);`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float rim = smoothstep(0.055, 0.0, abs(d - 0.93));
     float innerRim = smoothstep(0.032, 0.0, abs(d - 0.81)) * step(-0.15, sin(ang * 14.0 + uTime * 1.5));
     float pulse = pow(fract(d * 2.2 - uTime * 0.42), 5.5) * (1.0 - smoothstep(0.56, 0.82, d));
     float near = mix(0.28, 1.0, smoothstep(9.0, 18.0, distance(cameraPosition.xz, uCenter)));
     float a = (rim * 0.95 + innerRim * 0.72 + pulse * 0.52 + 0.09 * (1.0 - smoothstep(0.86, 1.0, d))) * near;
     vec3 c = mix(vec3(0.28, 0.95, 0.92), vec3(1.0, 0.85, 0.45), rim * 0.9 + pulse * 0.35);`,
    `float core = pow(max(1.0 - d, 0.0), 1.65);
     float a = core * uNight * (0.78 + 0.22 * n);
     vec3 c = mix(vec3(0.10, 0.58, 0.56), vec3(1.0, 0.86, 0.52), max(1.0 - d * 1.45, 0.0));`,
  ][mode];
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uNight, uCenter: { value: new THREE.Vector2(WORLD.seaSpot.x, WORLD.seaSpot.z) } },
    vertexShader: `
      uniform float uTime; varying vec2 vUv; varying vec2 vP;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz; float h = 0.0;
        ${WAVE}
        w.y = h + ${mode === 2 ? '0.05' : '0.1'};
        vUv = uv; vP = p;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uTime, uNight; uniform vec2 uCenter; varying vec2 vUv; varying vec2 vP;
      void main(){
        float n = sin(vP.x * 3.1 + uTime * 1.7) * sin(vP.y * 2.7 - uTime * 1.3);
        float d = length(vUv - 0.5) * 2.0;
        ${body}
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
}

// Pez dorado con volumen para el marcador de la zona de pesca
const fishShapePts = [
  [1.15, 0], [0.55, 0.42], [0.05, 0.36], [-0.52, 0.16],
  [-1.18, 0.54], [-0.90, 0], [-1.18, -0.54], [-0.52, -0.16],
  [0.05, -0.36], [0.55, -0.42],
];

export function createRoute(scene) {
  const rocks = [], trees = [], foam = [];
  const uTime = { value: 0 }, uNight = { value: 0 };
  // Huella de las rocas a ras de agua: ahí no saltan peces. La primera es la del faro.
  const solid = [{ x: -24, z: -30, r: 7 }];

  function place(x, z, r, h) {
    if (!free(x, z, r * 1.25)) return;
    solid.push({ x, z, r: r * 1.45 });
    rocks.push(rock(x, h * 0.2, z, r, h * 0.78, r * rnd(0.8, 1.12)));
    rocks.push(rock(x + rnd(-r, r) * 0.58, 0.02, z + rnd(-r, r) * 0.58, r * 0.62, h * 0.28, r * 0.6));
    if (r > 2.4) {
      rocks.push(rock(x - rnd(-r, r) * 0.52, -0.04, z - rnd(-r, r) * 0.52, r * 0.45, h * 0.18, r * 0.42));
    }
    const ring = new THREE.RingGeometry(r * 0.72, r * 1.48, 30, 3);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, 0, z);
    foam.push(finalizeGeo(ring));
    if (h > 4.4) {
      pine(trees, x, h * 0.84, z, rnd(0.8, 1.22));
      if (r > 3.1) pine(trees, x + r * 0.28, h * 0.76, z + r * 0.22, rnd(0.58, 0.86));
    }
  }

  for (let s = 0; s < LANE.length - 1; s++) {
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
  const len = Math.hypot(spot.x - WORLD.mooring.x, spot.z - WORLD.mooring.z);
  const fx = (spot.x - WORLD.mooring.x) / len, fz = (spot.z - WORLD.mooring.z) / len;
  const at = (ahead, side) => [spot.x + fx * ahead - fz * side, spot.z + fz * ahead + fx * side];

  // Acantilados a los lados y gran arco al frente
  for (const deg of [72, 90, 108, 126, 144]) {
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

  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.add(new THREE.Mesh(mergeGeometries(rocks, false), lambert()));
  scene.add(new THREE.Mesh(mergeGeometries(trees, false), lambert()));
  const foamMesh = new THREE.Mesh(mergeGeometries(foam, false), surfaceMaterial(uTime, uNight, 0));
  foamMesh.renderOrder = 1;
  scene.add(foamMesh);

  function disc(mode, x, z, radius) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 64, 14).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, mode)
    );
    m.position.set(x, 0, z);
    m.scale.set(radius, 1, radius);
    m.frustumCulled = false;
    m.renderOrder = mode === 2 ? 1 : 2;
    scene.add(m);
    return m;
  }

  // ---------- Zona de pesca: anillos, haz suave y pez dorado con relieve ----------
  disc(1, spot.x, spot.z, spot.r);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.0, 14, 24, 1, true),
    new THREE.ShaderMaterial({
      vertexShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
        void main(){
          vY = uv.y;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
        void main(){
          float fade = pow(1.0 - vY, 1.7);
          float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.35);
          float near = smoothstep(8.0, 20.0, distance(cameraPosition.xz, vec2(${spot.x.toFixed(1)}, ${spot.z.toFixed(1)})));
          float a = fade * edge * 0.46 * near;
          gl_FragColor = vec4(mix(vec3(0.32, 0.95, 0.90), vec3(0.95, 0.92, 0.62), vY * 0.4), a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    })
  );
  beam.position.set(spot.x, 7, spot.z);
  scene.add(beam);

  const fishShape = new THREE.Shape(fishShapePts.map(([x, y]) => new THREE.Vector2(x, y)));
  const iconGeo = new THREE.ExtrudeGeometry(fishShape, {
    depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
  });
  iconGeo.translate(0, 0, -0.07);
  const iconMat = new THREE.MeshPhongMaterial({
    color: 0xffd05c, emissive: 0xd9901c, emissiveIntensity: 0.45,
    shininess: 95, specular: 0xfff5cc, transparent: true, fog: false,
  });
  iconMat.userData.still = true;
  const icon = new THREE.Mesh(iconGeo, iconMat);
  icon.onBeforeRender = (renderer, sc, camera) => {
    const d = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
    icon.material.opacity = THREE.MathUtils.smoothstep(d, 8, 18);
  };
  scene.add(icon);

  // ---------- Farolillos flotantes del canal (con estructura de madera y tejadillo) ----------
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,220,145,0.95)');
  grad.addColorStop(0.45, 'rgba(255,180,82,0.45)');
  grad.addColorStop(1, 'rgba(255,150,55,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });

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
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd58e });

  const lanterns = [];
  for (let s = 0; s < LANE.length - 1; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / l, pz = -(b.x - a.x) / l;
    for (let d = 6; d < l - 6; d += 10) {
      for (const side of [-1, 1]) {
        const x = a.x + ((b.x - a.x) * d) / l + px * (SAIL.laneHalf - 0.3) * side;
        const z = a.z + ((b.z - a.z) * d) / l + pz * (SAIL.laneHalf - 0.3) * side;
        if (Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) < 31) continue;
        const group = new THREE.Group();
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.y = 0.22;
        const glow = new THREE.Sprite(glowMat);
        glow.position.y = 0.24;
        glow.scale.setScalar(1.9);
        group.add(new THREE.Mesh(frameGeo, frameMat), lamp, glow);
        group.position.set(x, 0, z);
        group.userData = { phase: rnd(0, 6.28) };
        scene.add(group);
        lanterns.push(group);
      }
    }
  }

  // ---------- Lámparas nocturnas y bancos de peces ----------
  const [lx, lz] = at(8, 0);
  disc(2, lx, lz, 11);
  disc(2, WORLD.seat.x, -3, 9);
  const lureLight = disc(2, 0, 0, 1);
  lureLight.visible = false;

  const fishGeo = new THREE.ShapeGeometry(fishShape).rotateX(-Math.PI / 2);
  const fishMat = new THREE.MeshBasicMaterial({ color: 0x061522, transparent: true, opacity: 0.56, depthWrite: false, side: THREE.DoubleSide });
  const shoal = [];
  for (const [cx, cz, count, base] of [[spot.x, spot.z, 10, 2], [lx, lz, 9, 2], [WORLD.seat.x, -3, 6, 1.5]]) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(fishGeo, fishMat);
      m.scale.setScalar(rnd(0.32, 0.62));
      m.renderOrder = 2;
      scene.add(m);
      shoal.push({ m, cx, cz, r: base + rnd(0, 4.2), a: rnd(0, 6.28), v: rnd(0.18, 0.48) });
    }
  }

  let lureRing = null;

  return {
    isRock(x, z) {
      return solid.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
    },
    update(t) {
      uTime.value = t;
      const c = scene.fog.color;
      uNight.value = 1 - THREE.MathUtils.smoothstep(c.r * 0.21 + c.g * 0.72 + c.b * 0.07, 0.03, 0.16);
      glowMat.opacity = 0.42 + uNight.value * 0.58;
      icon.position.set(spot.x, 4.4 + Math.sin(t * 1.6) * 0.25, spot.z);
      icon.rotation.y = t * 0.9;
      for (const l of lanterns) {
        const ph = l.userData.phase;
        l.position.y = waveHeight(l.position.x, l.position.z, t) + 0.04;
        l.rotation.z = Math.sin(t * 1.5 + ph) * 0.075;
        l.rotation.x = Math.cos(t * 1.2 + ph * 1.3) * 0.06;
      }
      lureRing ??= scene.getObjectByName('lure-area') ?? null;
      lureLight.visible = !!lureRing?.visible;
      if (lureLight.visible) {
        lureLight.position.set(lureRing.position.x, 0, lureRing.position.z);
        lureLight.scale.set(lureRing.scale.x, 1, lureRing.scale.x);
      }
      for (const f of shoal) {
        const a = f.a + t * f.v;
        const x = f.cx + Math.cos(a) * f.r, z = f.cz + Math.sin(a) * f.r;
        f.m.position.set(x, waveHeight(x, z, t) + 0.12, z);
        f.m.rotation.y = -a - Math.PI / 2;
      }
    },
  };
}