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

const WET = new THREE.Color(0x2b3036), STONE = new THREE.Color(0x6e6862);
const BAND = new THREE.Color(0x978672), MOSS = new THREE.Color(0x4d7a40);

function rock(x, y, z, sx, sy, sz) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const s = rnd(0, 20);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1
      + 0.28 * Math.sin(v.x * 2.7 + s) * Math.sin(v.y * 3.9 + s * 2) * Math.sin(v.z * 3.1 + s)
      + 0.13 * Math.sin(v.x * 7 + v.z * 5 + s) * Math.sin(v.y * 9));
    p.setXYZ(i, v.x * sx + x, v.y * sy + y, v.z * sz + z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const data = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    c.copy(STONE).lerp(BAND, Math.max(0, Math.sin(h * 1.9 + s)) * 0.8);
    if (n.getY(i) > 0.7 && h > 2) c.copy(MOSS);
    if (h < 0.5) c.lerp(WET, Math.min(1, (0.5 - h) * 2.5));
    data.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
}

function pine(parts, x, y, z, s) {
  const add = (geo, hex, h) => {
    geo.scale(s, s, s);
    geo.translate(x, y + h * s, z);
    parts.push(paint(geo.toNonIndexed(), hex));
  };
  add(new THREE.CylinderGeometry(0.1, 0.18, 1.2, 6), 0x5f4a34, 0.5);
  for (let i = 0; i < 3; i++) {
    add(new THREE.ConeGeometry(1.1 - i * 0.26, 1.4, 7), i % 2 ? 0x2f5c38 : 0x274f33, 1.5 + i * 0.7);
  }
}

const WAVE = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};\n`
).join('');

// Superficie que sigue las olas: 0 espuma, 1 zona de pesca, 2 luz de lámpara
function surfaceMaterial(uTime, uNight, mode) {
  const body = [
    `float a = smoothstep(-0.2, 0.8, n + sin(vP.x * 7.0 + vP.y * 6.0 - uTime * 3.0) * 0.5) * 0.65;
     vec3 c = vec3(0.82, 0.9, 0.92);`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float rim = smoothstep(0.05, 0.0, abs(d - 0.93));
     float dash = smoothstep(0.03, 0.0, abs(d - 0.8)) * step(0.0, sin(ang * 16.0 + uTime * 1.4));
     float wave = pow(fract(d * 2.5 - uTime * 0.45), 6.0) * (1.0 - smoothstep(0.6, 0.8, d));
     float near = mix(0.3, 1.0, smoothstep(9.0, 18.0, distance(cameraPosition.xz, uCenter)));
     float a = (rim + dash * 0.8 + wave * 0.5 + 0.08 * (1.0 - smoothstep(0.9, 1.0, d))) * near;
     vec3 c = mix(vec3(0.3, 0.95, 0.9), vec3(1.0, 0.82, 0.4), rim);`,
    `float a = pow(max(1.0 - d, 0.0), 1.3) * uNight * (0.75 + 0.25 * n);
     vec3 c = mix(vec3(0.1, 0.55, 0.5), vec3(0.95, 0.85, 0.5), max(1.0 - d * 1.6, 0.0));`,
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

export function createRoute(scene) {
  const rocks = [], trees = [], foam = [];
  const uTime = { value: 0 }, uNight = { value: 0 };
  // Huella de las rocas a ras de agua: ahí no saltan peces. La primera es la del faro.
  const solid = [{ x: -24, z: -30, r: 7 }];

  function place(x, z, r, h) {
    if (!free(x, z, r * 1.25)) return;
    solid.push({ x, z, r: r * 1.45 });
    rocks.push(rock(x, h * 0.2, z, r, h * 0.75, r * rnd(0.8, 1.1)));
    rocks.push(rock(x + rnd(-r, r) * 0.6, 0, z + rnd(-r, r) * 0.6, r * 0.6, h * 0.25, r * 0.6));
    const ring = new THREE.RingGeometry(r * 0.75, r * 1.35, 28, 3);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, 0, z);
    foam.push(ring);
    if (h > 4.5) {
      pine(trees, x, h * 0.85, z, rnd(0.8, 1.3));
      if (r > 3) pine(trees, x + r * 0.3, h * 0.78, z + r * 0.2, rnd(0.6, 0.9));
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
    // Solo las rocas bajas del arco estorban: bajo las altas se pasa
    if (Math.sin(a) * 15 - 0.5 - r * 0.95 < 2.5) solid.push({ x, z, r: r * 1.3 });
    rocks.push(rock(x, Math.sin(a) * 15 - 0.5, z, r, r * 0.95, r * 0.9));
    if (i > 4 && i < 14 && i % 2) pine(trees, x, Math.sin(a) * 15 + r * 0.6, z, rnd(0.8, 1.2));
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

  // ---------- Zona de pesca: anillo, columna de luz y pez dorado ----------
  disc(1, spot.x, spot.z, spot.r);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 1.6, 12, 24, 1, true),
    new THREE.ShaderMaterial({
      vertexShader: `varying float vY; varying vec3 vW;
        void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying float vY; varying vec3 vW;
        void main(){
          float a = pow(1.0 - vY, 1.5) * 0.4 * smoothstep(8.0, 20.0, distance(cameraPosition.xz, vec2(${spot.x.toFixed(1)}, ${spot.z.toFixed(1)})));
          gl_FragColor = vec4(vec3(0.4, 0.95, 0.9), a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    })
  );
  beam.position.set(spot.x, 6, spot.z);
  scene.add(beam);

  const fishShape = new THREE.Shape([[1.2, 0], [0.5, 0.45], [-0.5, 0.2], [-1.2, 0.55], [-0.95, 0], [-1.2, -0.55], [-0.5, -0.2], [0.5, -0.45]]
    .map(([x, y]) => new THREE.Vector2(x, y)));
  const icon = new THREE.Mesh(
    new THREE.ShapeGeometry(fishShape),
    new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, side: THREE.DoubleSide, fog: false })
  );
  icon.onBeforeRender = (renderer, sc, camera) => {
    const d = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
    icon.material.opacity = THREE.MathUtils.smoothstep(d, 8, 18);
  };
  scene.add(icon);

  // ---------- Linternas del canal ----------
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,200,110,0.9)');
  grad.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const raftGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.1, 8);
  const raftMat = new THREE.MeshLambertMaterial({ color: 0x5f4a34 });
  const lampGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.26, 8);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffcf80 });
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
        lamp.position.y = 0.2;
        const glow = new THREE.Sprite(glowMat);
        glow.position.y = 0.24;
        glow.scale.setScalar(1.5);
        group.add(new THREE.Mesh(raftGeo, raftMat), lamp, glow);
        group.position.set(x, 0, z);
        scene.add(group);
        lanterns.push(group);
      }
    }
  }

  // ---------- Lámparas nocturnas y peces que se ven con ellas ----------
  const [lx, lz] = at(8, 0);
  disc(2, lx, lz, 11);
  disc(2, WORLD.seat.x, -3, 9);
  const lureLight = disc(2, 0, 0, 1);
  lureLight.visible = false;

  const fishGeo = new THREE.ShapeGeometry(fishShape).rotateX(-Math.PI / 2);
  const fishMat = new THREE.MeshBasicMaterial({ color: 0x06121e, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const shoal = [];
  for (const [cx, cz, count, base] of [[spot.x, spot.z, 9, 2], [lx, lz, 9, 2], [WORLD.seat.x, -3, 6, 1.5]]) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(fishGeo, fishMat);
      m.scale.setScalar(rnd(0.3, 0.6));
      m.renderOrder = 2;
      scene.add(m);
      shoal.push({ m, cx, cz, r: base + rnd(0, 4), a: rnd(0, 6.28), v: rnd(0.18, 0.5) });
    }
  }
  // La vista cenital marca su zona con un anillo: la lámpara se coloca allí
  let lureRing = null;

  return {
    isRock(x, z) {
      return solid.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
    },
    update(t) {
      uTime.value = t;
      const c = scene.fog.color;
      uNight.value = 1 - THREE.MathUtils.smoothstep(c.r * 0.21 + c.g * 0.72 + c.b * 0.07, 0.03, 0.16);
      glowMat.opacity = 0.45 + uNight.value * 0.55;
      icon.position.set(spot.x, 4.4 + Math.sin(t * 1.6) * 0.25, spot.z);
      icon.rotation.y = t * 0.9;
      for (const l of lanterns) l.position.y = waveHeight(l.position.x, l.position.z, t) + 0.04;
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