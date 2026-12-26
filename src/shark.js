import * as THREE from 'three';
import { WORLD, waveHeight } from './config.js';

// ---------- Tiburón blanco articulado + pesadilla cinematográfica ----------
// Sustituye el antiguo regreso por gaviotas: cuando te alejas demasiado, un
// tiburón blanco de ~5.4 m emerge, se lanza con las fauces abiertas hacia la
// cámara, cierra la mandíbula de golpe y despiertas sobresaltado en tu cama
// con pitido en los oídos, párpados abriéndose y vista borrosa, conservando
// todo tu progreso.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInQuart = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * c * c;
};

// Reutilizables para cero GC en el bucle de render
const _lookMat = new THREE.Matrix4();
const _targetQ = new THREE.Quaternion();
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _up = new THREE.Vector3(0, 1, 0);
const _camPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

// Textura procedural de piel húmeda contrassombreada (dorso gris-azul, vientre marfil, cicatrices)
function createSharkSkinTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // u = ángulo alrededor del torso (0 = lomo, 0.5 = vientre, 1 = lomo)
  // v = a lo largo del cuerpo (0 = cola, 1 = hocico)
  for (let x = 0; x < 512; x++) {
    const a = (x / 512) * Math.PI * 2;
    const dorsal = Math.cos(a); // +1 en lomo, -1 en vientre
    const g = ctx.createLinearGradient(x, 0, x, 512);
    if (dorsal > 0.05) {
      const k = clamp((dorsal - 0.05) / 0.95, 0, 1);
      const r = Math.round(lerp(66, 38, k));
      const gr = Math.round(lerp(82, 52, k));
      const b = Math.round(lerp(96, 68, k));
      g.addColorStop(0, `rgb(${r - 6},${gr - 6},${b - 4})`);
      g.addColorStop(1, `rgb(${r + 8},${gr + 10},${b + 12})`);
    } else if (dorsal > -0.18) {
      // Transición irregular gris claro -> blanco en flancos
      const t = (dorsal + 0.18) / 0.23;
      const r = Math.round(lerp(218, 72, t));
      const gr = Math.round(lerp(222, 86, t));
      const b = Math.round(lerp(224, 98, t));
      g.addColorStop(0, `rgb(${r},${gr},${b})`);
      g.addColorStop(1, `rgb(${r},${gr},${b})`);
    } else {
      g.addColorStop(0, '#cfd6dc');
      g.addColorStop(0.5, '#dde3e8');
      g.addColorStop(1, '#e6ebef');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 1, 512);
  }

  // Ruido moteado / dentículos dérmicos sutiles
  let s = 48271;
  const rnd = () => { s = (Math.imul(s, 16807)) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 420; i++) {
    const px = rnd() * 512;
    const py = rnd() * 512;
    const rw = 8 + rnd() * 24;
    const rh = 3 + rnd() * 10;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(20,30,42,0.08)' : 'rgba(235,244,250,0.07)';
    ctx.fillRect(px, py, rw, rh);
  }

  // Borde dentado orgánico entre el lomo oscuro y el vientre claro
  for (const sideX of [128, 384]) {
    for (let y = 0; y < 512; y += 6) {
      const w = 14 + Math.sin(y * 0.09 + sideX) * 10 + rnd() * 12;
      ctx.fillStyle = y % 12 === 0 ? 'rgba(42,58,74,0.36)' : 'rgba(222,228,234,0.34)';
      ctx.fillRect(sideX - w * 0.5, y, w, 9);
    }
  }

  // Cicatrices pálidas de combate en el lomo y flancos
  ctx.strokeStyle = 'rgba(210, 220, 228, 0.34)';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 11; i++) {
    const sx = (rnd() < 0.5 ? 60 : 340) + rnd() * 110;
    const sy = 150 + rnd() * 240;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + 18, sy + (rnd() - 0.5) * 16, sx + 38, sy + 10);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSplashTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(245, 250, 255, 0.96)');
  grad.addColorStop(0.35, 'rgba(206, 228, 240, 0.68)');
  grad.addColorStop(0.7, 'rgba(145, 182, 206, 0.24)');
  grad.addColorStop(1.0, 'rgba(110, 150, 180, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Geometría lofted para el cuerpo hidrodinámico del tiburón blanco (proa hacia +Z)
function buildSharkBodyGeo() {
  // [z, halfWidth, topY, bottomY, flattenVentral]
  const stations = [
    [ 2.78, 0.04,  0.04, -0.02, 0.4],
    [ 2.55, 0.19,  0.17, -0.05, 0.6],
    [ 2.22, 0.34,  0.29, -0.08, 0.7],
    [ 1.82, 0.48,  0.40, -0.07, 0.8], // hocico se eleva sobre la boca abierta
    [ 1.45, 0.56,  0.49, -0.22, 0.7],
    [ 1.02, 0.62,  0.58, -0.44, 0.45],
    [ 0.55, 0.64,  0.66, -0.54, 0.35],
    [ 0.05, 0.61,  0.67, -0.56, 0.32],
    [-0.48, 0.51,  0.58, -0.46, 0.30],
    [-0.98, 0.36,  0.44, -0.34, 0.26],
    [-1.42, 0.23,  0.30, -0.22, 0.22],
    [-1.78, 0.16,  0.20, -0.15, 0.20], // quilla lateral caudal
    [-2.05, 0.11,  0.13, -0.10, 0.20],
  ];
  const radial = 18;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i < stations.length; i++) {
    const [z, hw, topY, botY, flatV] = stations[i];
    const v = 1 - i / (stations.length - 1);
    const midY = (topY + botY) * 0.5;
    const hTop = topY - midY;
    const hBot = midY - botY;
    for (let j = 0; j <= radial; j++) {
      const u = j / radial;
      const a = u * Math.PI * 2; // 0 = lomo (+Y), PI/2 = derecha (+X), PI = vientre (-Y)
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      let x = sa * hw;
      let y = ca >= 0
        ? midY + ca * hTop
        : midY + ca * hBot * (1 - flatV * 0.22);
      // Lomo ligeramente triangular/muscular en el tronco
      if (ca > 0.35 && i >= 3 && i <= 8) y += Math.pow(ca, 2) * 0.045;
      // Cavidad del paladar superior sobre la mandíbula
      if (ca < -0.2 && i >= 1 && i <= 3) y += 0.08 * (-ca);
      // Quilla caudal horizontal cerca de la cola
      if (i >= 10 && Math.abs(sa) > 0.8) x *= 1.38;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, d, c, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildDorsalFinGeo(h = 0.88, base = 0.92, thickness = 0.085) {
  const s = new THREE.Shape([
    new THREE.Vector2(-base * 0.5, 0),
    new THREE.Vector2(-base * 0.28, h * 0.26),
    new THREE.Vector2(-base * 0.22, h * 0.36), // pequeña muesca trasera realista
    new THREE.Vector2(-base * 0.34, h * 0.68),
    new THREE.Vector2(-base * 0.14, h),
    new THREE.Vector2(base * 0.14, h * 0.58),
    new THREE.Vector2(base * 0.48, 0),
  ]);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.42,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  // Coloca el perfil de la aleta en el plano YZ (borde de ataque hacia +Z, altura +Y)
  geo.translate(0, 0, -thickness * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildPectoralFinGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0, 0.32),
    new THREE.Vector2(0.56, 0.02),
    new THREE.Vector2(1.18, -0.56), // punta larga barrida hacia atrás
    new THREE.Vector2(0.88, -0.60),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0, -0.34),
  ]);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.0275);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildTailFinGeo() {
  // Cola en media luna (lunada) característica del gran blanco
  const s = new THREE.Shape([
    new THREE.Vector2(0.18, 0.18),
    new THREE.Vector2(-0.34, 0.72),
    new THREE.Vector2(-0.78, 1.32), // lóbulo superior más alto
    new THREE.Vector2(-0.92, 1.24),
    new THREE.Vector2(-0.62, 0.76),
    new THREE.Vector2(-0.56, 0.62), // muesca subterminal
    new THREE.Vector2(-0.38, 0.10),
    new THREE.Vector2(-0.38, -0.08),
    new THREE.Vector2(-0.64, -0.66),
    new THREE.Vector2(-0.82, -0.96), // lóbulo inferior
    new THREE.Vector2(-0.62, -1.00),
    new THREE.Vector2(-0.14, -0.44),
    new THREE.Vector2(0.18, -0.14),
  ]);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.03);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildToothGeo(h = 0.125, w = 0.062) {
  const s = new THREE.Shape([
    new THREE.Vector2(-w * 0.5, 0),
    new THREE.Vector2(0, h),
    new THREE.Vector2(w * 0.5, 0),
  ]);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.009);
  return geo;
}

function buildGreatWhiteShark(skinTex) {
  const root = new THREE.Group();
  root.visible = false;

  const skinMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: 0.28,
    metalness: 0.08,
  });
  const finMat = new THREE.MeshStandardMaterial({
    color: 0x334555,
    roughness: 0.30,
    metalness: 0.08,
  });
  const bellyFinMat = new THREE.MeshStandardMaterial({
    color: 0x9aa9b4,
    roughness: 0.32,
    metalness: 0.05,
  });
  const jawOuterMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2e8,
    roughness: 0.28,
    metalness: 0.06,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x5c1920,
    emissive: 0x220407,
    emissiveIntensity: 0.4,
    roughness: 0.24,
    metalness: 0.04,
  });
  const throatMat = new THREE.MeshStandardMaterial({
    color: 0x160508,
    roughness: 0.5,
    metalness: 0.0,
  });
  const gumMat = new THREE.MeshStandardMaterial({
    color: 0x98363f,
    roughness: 0.22,
    metalness: 0.04,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe4,
    roughness: 0.16,
    metalness: 0.05,
    emissive: 0x2b251c,
    emissiveIntensity: 0.18,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x05070b,
    roughness: 0.05,
    metalness: 0.25,
  });
  const gillMat = new THREE.MeshStandardMaterial({
    color: 0x161f29,
    roughness: 0.65,
    metalness: 0.02,
  });

  // Cuerpo principal
  const body = new THREE.Mesh(buildSharkBodyGeo(), skinMat);
  root.add(body);

  // Paladar superior y garganta profunda dentro de la boca
  const palate = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), mouthMat);
  palate.scale.set(0.95, 0.45, 1.48);
  palate.position.set(0, -0.05, 1.78);
  root.add(palate);

  const throat = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), throatMat);
  throat.scale.set(0.92, 0.85, 0.9);
  throat.position.set(0, -0.14, 1.38);
  root.add(throat);

  // Encía superior curva + doble hilera de dientes afilados superiores
  const upperGum = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.055, 8, 18, Math.PI), gumMat);
  upperGum.rotation.x = Math.PI / 2;
  upperGum.scale.set(1.06, 1.56, 1.0);
  upperGum.position.set(0, -0.06, 1.66);
  root.add(upperGum);

  const bigToothGeo = buildToothGeo(0.145, 0.068);
  const smallToothGeo = buildToothGeo(0.105, 0.052);
  for (let row = 0; row < 2; row++) {
    const count = row === 0 ? 15 : 11;
    const rad = row === 0 ? 0.365 : 0.31;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const a = lerp(0.14, Math.PI - 0.14, t);
      const sideBias = Math.sin(a); // dientes centrales más grandes
      const tooth = new THREE.Mesh(row === 0 ? bigToothGeo : smallToothGeo, toothMat);
      tooth.position.set(
        Math.cos(a) * rad * 1.04,
        -0.08 + row * 0.02,
        1.68 + Math.sin(a) * rad * 1.48 - row * 0.04
      );
      tooth.rotation.x = Math.PI + (row === 0 ? 0.18 : 0.34);
      tooth.rotation.y = -(a - Math.PI * 0.5);
      tooth.scale.setScalar(0.76 + sideBias * 0.42);
      root.add(tooth);
    }
  }

  // Mandíbula inferior articulada
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.18, 1.44);
  root.add(jawPivot);

  const lowerJawShell = new THREE.Mesh(new THREE.SphereGeometry(0.41, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), jawOuterMat);
  lowerJawShell.scale.set(1.02, 0.56, 1.88);
  lowerJawShell.position.set(0, 0.02, 0.36);
  jawPivot.add(lowerJawShell);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), gumMat);
  tongue.scale.set(0.95, 0.36, 1.45);
  tongue.position.set(0, -0.02, 0.36);
  jawPivot.add(tongue);

  const lowerGum = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.048, 8, 16, Math.PI), gumMat);
  lowerGum.rotation.x = Math.PI / 2;
  lowerGum.scale.set(1.04, 1.52, 1.0);
  lowerGum.position.set(0, 0.02, 0.24);
  jawPivot.add(lowerGum);

  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const a = lerp(0.16, Math.PI - 0.16, t);
    const tooth = new THREE.Mesh(smallToothGeo, toothMat);
    tooth.position.set(
      Math.cos(a) * 0.33 * 1.02,
      0.03,
      0.26 + Math.sin(a) * 0.33 * 1.45
    );
    tooth.rotation.x = -0.18;
    tooth.rotation.y = -(a - Math.PI * 0.5);
    tooth.scale.setScalar(0.74 + Math.sin(a) * 0.46);
    jawPivot.add(tooth);
  }

  // Ojos negros fríos bajo ceja prominente + fosas nasales
  const eyeGeo = new THREE.SphereGeometry(0.056, 10, 8);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(s * 0.37, 0.16, 2.02);
    eye.scale.set(0.65, 1.0, 1.15);
    root.add(eye);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.28), finMat);
    brow.position.set(s * 0.36, 0.23, 2.0);
    brow.rotation.z = s * -0.25;
    brow.rotation.y = s * 0.22;
    root.add(brow);

    const naris = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.018, 0.07), gillMat);
    naris.position.set(s * 0.17, 0.02, 2.48);
    naris.rotation.y = s * 0.35;
    root.add(naris);
  }

  // Cinco pares de branquias curvas en los costados
  const gillGeo = new THREE.BoxGeometry(0.026, 0.42, 0.042);
  for (const s of [-1, 1]) {
    for (let g = 0; g < 5; g++) {
      const slit = new THREE.Mesh(gillGeo, gillMat);
      slit.position.set(s * (0.58 + g * 0.008 - Math.abs(g - 2) * 0.01), 0.04, 1.24 - g * 0.13);
      slit.rotation.z = s * 0.12;
      slit.rotation.x = 0.08;
      slit.scale.y = 0.85 + (1 - Math.abs(g - 2) / 2.5) * 0.28;
      root.add(slit);
    }
  }

  // Aleta dorsal principal icónica + segunda dorsal + pélvicas
  const dorsal = new THREE.Mesh(buildDorsalFinGeo(0.92, 0.96, 0.088), finMat);
  dorsal.position.set(0, 0.56, 0.22);
  root.add(dorsal);

  const dorsal2 = new THREE.Mesh(buildDorsalFinGeo(0.28, 0.34, 0.045), finMat);
  dorsal2.position.set(0, 0.26, -1.32);
  root.add(dorsal2);

  // Grandes aletas pectorales barridas
  const pecGeo = buildPectoralFinGeo();
  for (const s of [-1, 1]) {
    const pec = new THREE.Mesh(pecGeo, finMat);
    pec.position.set(s * 0.48, -0.26, 0.72);
    pec.scale.x = s;
    pec.rotation.z = s * -0.26;
    pec.rotation.y = s * -0.10;
    root.add(pec);

    const pelvic = new THREE.Mesh(pecGeo, bellyFinMat);
    pelvic.scale.set(s * 0.42, 0.42, 0.42);
    pelvic.position.set(s * 0.30, -0.34, -0.78);
    pelvic.rotation.z = s * -0.45;
    root.add(pelvic);
  }

  // Cola articulada en media luna (lunada)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.03, -1.86);
  root.add(tailPivot);
  const tailFin = new THREE.Mesh(buildTailFinGeo(), finMat);
  tailPivot.add(tailFin);

  // Luz sutil dramática de contorno que se activa SOLO durante el ataque (garantiza lectura de noche)
  const rimLight = new THREE.PointLight(0x88b8d8, 0, 14, 1.4);
  rimLight.position.set(0, 2.2, 2.4);
  root.add(rimLight);

  return { root, jawPivot, tailPivot, rimLight };
}

function buildSplashSystem(scene, splashTex) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2f8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 1.5, 28), ringMat);
  ring.rotation.x = -Math.PI / 2;
  group.add(ring);

  const puffs = [];
  const puffGeo = new THREE.PlaneGeometry(1.75, 1.75);
  for (let i = 0; i < 20; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: splashTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(puffGeo, mat);
    m.renderOrder = 5;
    group.add(m);
    puffs.push({
      mesh: m,
      mat,
      angle: (i / 20) * Math.PI * 2 + (i % 3) * 0.14,
      speed: 2.2 + (i % 5) * 0.85,
      vy: 3.4 + (i % 4) * 1.4,
      size: 0.75 + (i % 3) * 0.48,
      delay: (i % 4) * 0.04,
    });
  }

  return { group, ring, ringMat, puffs };
}

export function createSharkNightmare({ app, scene, camera }) {
  const skinTex = createSharkSkinTexture();
  const splashTex = createSplashTexture();
  const shark = buildGreatWhiteShark(skinTex);
  scene.add(shark.root);
  const splash = buildSplashSystem(scene, splashTex);

  // Elementos DOM de la pesadilla y el despertar
  const canvas = document.getElementById('stage');
  const overlay = document.getElementById('shark-overlay');
  const jawsEl = document.getElementById('shark-jaws');
  const flashEl = document.getElementById('shark-flash');
  const lidsEl = document.getElementById('wake-lids');

  let active = false;
  let phase = 'idle'; // 'attack' | 'blackout' | 'wake'
  let t = 0;
  let breachSoundDone = false;
  let biteSoundDone = false;
  let wakeSoundDone = false;
  let movedToBed = false;
  let onComplete = null;

  // Coordenadas ancladas en el momento del ataque
  const origin = new THREE.Vector3();
  const attackFwd = new THREE.Vector3();
  const attackRight = new THREE.Vector3();
  const breachPoint = new THREE.Vector3();
  const camStart = new THREE.Vector3();
  let camStartYaw = 0;
  let camStartPitch = 0;

  // Tiempos clave (en segundos)
  const T_APPROACH_END = 1.38; // la aleta desaparece bajo la espuma justo antes de saltar
  const T_BREACH = 1.46;       // ¡salto explosivo con fauces abiertas!
  const T_BITE = 2.08;         // la mandíbula se cierra de golpe alrededor de la cámara
  const T_BLACKOUT_END = 3.55; // silencio + pitido ascendiendo mientras vuelves a la cama
  const T_WAKE_SIT = 4.95;     // te incorporas de golpe en la cama
  const T_DONE = 7.45;         // visión despejada y control devuelto

  function setCanvasBlur(px) {
    if (!canvas) return;
    canvas.style.filter = px > 0.15 ? `blur(${px.toFixed(1)}px) saturate(${(1 - Math.min(0.45, px * 0.03)).toFixed(2)})` : '';
  }

  function resetEffects() {
    shark.root.visible = false;
    shark.rimLight.intensity = 0;
    splash.group.visible = false;
    setCanvasBlur(0);
    overlay?.classList.remove('active', 'waking');
    jawsEl?.classList.remove('snap');
    flashEl?.classList.remove('on');
    if (lidsEl) lidsEl.style.setProperty('--lid', '0');
    app.ui.setFade(0);
    app.audio?.stopTinnitus?.();
    app.audio?.muffle?.(0, 0.4);
  }

  function cancel() {
    if (!active) return;
    active = false;
    phase = 'idle';
    t = 0;
    onComplete = null;
    resetEffects();
    document.body.classList.remove('in-nightmare');
  }

  function start(doneCb) {
    if (active) return;
    active = true;
    phase = 'attack';
    t = 0;
    breachSoundDone = false;
    biteSoundDone = false;
    wakeSoundDone = false;
    movedToBed = false;
    onComplete = doneCb ?? null;

    // Captura pose de la barca y orienta el ataque ligeramente diagonal por proa
    const p = app.boat.seatPose();
    camStart.set(p.x, p.y, p.z);
    camStartYaw = p.yaw;
    camStartPitch = p.pitch;

    const h = p.yaw;
    attackFwd.set(-Math.sin(h), 0, -Math.cos(h)).normalize();
    attackRight.set(Math.cos(h), 0, -Math.sin(h)).normalize();
    origin.set(app.boat.x, waveHeight(app.boat.x, app.boat.z, 0), app.boat.z);

    // El tiburón salta desde unos 6.4 m delante-derecha para máxima legibilidad cinematográfica
    breachPoint.copy(origin)
      .addScaledVector(attackFwd, 6.2)
      .addScaledVector(attackRight, 1.35);
    breachPoint.y = 0;

    shark.root.visible = true;
    shark.jawPivot.rotation.x = 0.08;
    shark.tailPivot.rotation.y = 0;
    shark.rimLight.intensity = 1.6;
    splash.group.visible = false;

    document.body.classList.add('in-nightmare');
    overlay?.classList.add('active');
    app.audio?.play('sharkApproach');
  }

  function updateSplash(localT, worldTime) {
    if (localT < 0) {
      splash.group.visible = false;
      return;
    }
    splash.group.visible = true;
    splash.group.position.set(breachPoint.x, waveHeight(breachPoint.x, breachPoint.z, worldTime) + 0.08, breachPoint.z);

    const ringScale = 0.6 + easeOutCubic(localT / 1.1) * 4.4;
    splash.ring.scale.set(ringScale, ringScale, 1);
    splash.ringMat.opacity = clamp((1 - localT / 1.15) * 0.72, 0, 0.72);

    for (const pf of splash.puffs) {
      const pt = localT - pf.delay;
      if (pt < 0 || pt > 1.25) {
        pf.mat.opacity = 0;
        continue;
      }
      const r = pf.speed * pt;
      const y = pf.vy * pt - 4.8 * pt * pt;
      pf.mesh.position.set(Math.cos(pf.angle) * r, Math.max(-0.4, y), Math.sin(pf.angle) * r);
      const sc = pf.size * (0.7 + pt * 1.45);
      pf.mesh.scale.set(sc, sc, sc);
      pf.mesh.lookAt(camera.position);
      pf.mat.opacity = clamp(Math.sin(clamp(pt / 1.25, 0, 1) * Math.PI) * 0.88, 0, 0.88);
    }
  }

  function update(dt, worldTime) {
    if (!active) return;
    t += dt;

    // ---------- Fase 1: Acecho y ataque brutal del tiburón ----------
    if (t < T_BITE) {
      const waterY = waveHeight(breachPoint.x, breachPoint.z, worldTime);
      let sx, sy, sz, pitch = 0, yaw = 0, roll = 0, jawOpen = 0.06;

      if (t < T_APPROACH_END) {
        // La gran aleta dorsal corta el agua a toda velocidad hacia la barca
        const k = ss(0, T_APPROACH_END, t);
        const dist = lerp(19.0, 6.2, k * k * 0.65 + k * 0.35);
        const lat = lerp(4.2, 1.35, k) + Math.sin(t * 5.0) * 0.25;
        sx = origin.x + attackFwd.x * dist + attackRight.x * lat;
        sz = origin.z + attackFwd.z * dist + attackRight.z * lat;
        // Se sumerge justo antes de saltar
        const dive = t > 1.05 ? ss(1.05, T_APPROACH_END, t) * 1.55 : 0;
        sy = waveHeight(sx, sz, worldTime) - 0.16 - dive;

        const targetX = origin.x + attackFwd.x * 2.0;
        const targetZ = origin.z + attackFwd.z * 2.0;
        yaw = Math.atan2(targetX - sx, targetZ - sz);
        pitch = t > 1.05 ? 0.38 : -0.02;
        jawOpen = 0.08 + k * 0.12;
        shark.rimLight.intensity = 1.4 + k * 1.8;

        // Seguimiento suave de cámara hacia la aleta
        _camPos.copy(camStart);
        _camPos.y += Math.sin(worldTime * 3.8) * 0.04;
        _lookAt.set(sx, waveHeight(sx, sz, worldTime) + 0.52, sz);
        _lookMat.lookAt(_camPos, _lookAt, _up);
        _targetQ.setFromRotationMatrix(_lookMat);
        camera.position.lerp(_camPos, 1 - Math.exp(-8 * dt));
        camera.quaternion.slerp(_targetQ, 1 - Math.exp(-5.5 * dt));

        // Estela espumosa previa si ya está cerca
        if (t > 0.6) updateSplash((t - 0.6) * 0.35, worldTime);
      } else {
        // ¡BRECHA EXPLOSIVA! El gran blanco salta recto hacia la lente con la boca abierta
        if (!breachSoundDone) {
          breachSoundDone = true;
          app.audio?.play('sharkBreach');
        }
        const k = clamp((t - T_APPROACH_END) / (T_BITE - T_APPROACH_END), 0, 1);
        const burst = easeOutCubic(k);
        const lunge = easeInQuart(Math.max(0, (k - 0.18) / 0.82));

        // Posición de la cámara (retroceso de pánico + sacudida violenta)
        const shakeAmp = (0.04 + k * 0.24) * (1 - 0.12 * Math.sin(t * 48));
        _camPos.copy(camStart)
          .addScaledVector(attackFwd, -0.45 * burst)
          .add(new THREE.Vector3(
            Math.sin(t * 53) * shakeAmp,
            -0.08 * burst + Math.cos(t * 47) * shakeAmp * 0.8,
            Math.cos(t * 61) * shakeAmp * 0.6,
          ));

        // El tiburón salta por encima del agua y apunta directamente a la cara del jugador
        sx = lerp(breachPoint.x, _camPos.x + attackFwd.x * 1.42, lunge * 0.94 + burst * 0.06);
        sz = lerp(breachPoint.z, _camPos.z + attackFwd.z * 1.42, lunge * 0.94 + burst * 0.06);
        const arch = Math.sin(k * Math.PI * 0.82);
        sy = lerp(waterY - 1.55, _camPos.y - 0.18, burst) + arch * 0.68;

        yaw = Math.atan2(_camPos.x - sx, _camPos.z - sz);
        pitch = lerp(-0.62, 0.04, burst); // emerge apuntando arriba y nivela directo a los ojos
        roll = Math.sin(k * Math.PI) * 0.22;
        jawOpen = 0.22 + easeOutCubic(Math.min(1, k * 1.45)) * 0.92; // ¡fauces abiertas al máximo!
        shark.rimLight.intensity = 4.2 + k * 3.8;

        // Cierre feroz en los últimos milisegundos antes de negro
        if (k > 0.82) {
          const snap = ss(0.82, 1.0, k);
          jawOpen = lerp(jawOpen, 0.02, snap);
          jawsEl?.classList.add('snap');
        }

        camera.position.copy(_camPos);
        _lookAt.set(sx, sy + 0.14, sz);
        _lookMat.lookAt(camera.position, _lookAt, _up);
        _targetQ.setFromRotationMatrix(_lookMat);
        camera.quaternion.slerp(_targetQ, 1 - Math.exp(-18 * dt));
        camera.rotation.z += Math.sin(t * 42) * (0.04 + k * 0.12);

        updateSplash(t - T_BREACH + 0.14, worldTime);
      }

      shark.root.position.set(sx, sy, sz);
      _euler.set(pitch, yaw, roll, 'YXZ');
      shark.root.rotation.copy(_euler);
      shark.jawPivot.rotation.x = jawOpen;
      shark.tailPivot.rotation.y = Math.sin(t * (t < T_APPROACH_END ? 11 : 22)) * (t < T_APPROACH_END ? 0.28 : 0.44);
      return;
    }

    // ---------- Fase 2: Mordisco fatal y corte a negro ----------
    if (t < T_BLACKOUT_END) {
      if (!biteSoundDone) {
        biteSoundDone = true;
        phase = 'blackout';
        app.audio?.play('sharkBite');
        app.audio?.muffle?.(0.95, 0.08);
        flashEl?.classList.add('on');
        app.ui.setFade(1);
        shark.root.visible = false;
        shark.rimLight.intensity = 0;
        splash.group.visible = false;
        setCanvasBlur(16);
        if (lidsEl) lidsEl.style.setProperty('--lid', '1');
      }

      // Apaga el destello rojo rápido tras el mordisco
      if (t > T_BITE + 0.22) flashEl?.classList.remove('on');
      if (t > T_BITE + 0.35) jawsEl?.classList.remove('snap');

      // Mueve barco, progreso y cámara a la cama durante el negro total
      if (!movedToBed && t > T_BITE + 0.45) {
        movedToBed = true;
        app.boat.setUnlocked(!!app.game.boatUnlocked);
        if (app.stage?.boat) app.stage.boat.visible = !!app.game.boatUnlocked;
        app.boat.moor();
        app.boat.freeze(false);
        app.spot = 'chair';
        // Coloca al jugador tumbado en la almohada mirando al techo de madera de la choza
        camera.position.set(5.55, 2.02, 23.82);
        camera.rotation.set(0.68, 0.32, 0.18);
        // Arranca el pitido sordo y jadeo mientras sigue oscuro justo antes de abrir los ojos
        app.audio?.play('tinnitusWake');
      }
      return;
    }

    // ---------- Fase 3: Despertar repentino en la cama (vista borrosa + párpados + pitido) ----------
    if (!wakeSoundDone) {
      wakeSoundDone = true;
      phase = 'wake';
      overlay?.classList.add('waking');
    }

    const wt = t - T_BLACKOUT_END; // 0..3.9s
    const wakeDur = T_DONE - T_BLACKOUT_END;
    const p = clamp(wt / wakeDur, 0, 1);

    // Párpados: se abren de golpe, parpadean aturdidos, y quedan despejados
    let lid = 1;
    if (wt < 0.45) lid = lerp(1, 0.34, easeOutCubic(wt / 0.45));
    else if (wt < 0.85) lid = lerp(0.34, 0.72, ss(0.45, 0.85, wt));
    else if (wt < 1.35) lid = lerp(0.72, 0.12, easeOutCubic((wt - 0.85) / 0.5));
    else if (wt < 1.75) lid = lerp(0.12, 0.36, Math.sin(((wt - 1.35) / 0.4) * Math.PI));
    else lid = lerp(0.12, 0, ss(1.75, 2.45, wt));
    if (lidsEl) lidsEl.style.setProperty('--lid', lid.toFixed(3));

    // El fundido negro cede casi al instante al abrir los ojos
    app.ui.setFade(Math.max(0, 1 - wt / 0.35));

    // Desenfoque borroso que cede poco a poco con el pitido
    const blurWave = Math.sin(wt * 3.1) * Math.max(0, 1 - p * 1.4) * 2.4;
    const blurPx = Math.max(0, (1 - easeOutCubic(Math.min(1, wt / 3.4))) * 15 + blurWave);
    setCanvasBlur(blurPx);

    // Recupera poco a poco la claridad del sonido marino mientras se va el pitido
    app.audio?.muffle?.(Math.max(0, 1 - p * 1.15) * 0.85, 0.3);

    // Movimiento de cámara: sobresalto tumbado → incorporarse → ponerse de pie junto a la cama
    const standX = WORLD.bed.x;
    const standY = 1.2 + WORLD.eye;
    const standZ = WORLD.bed.z;
    const doorYaw = Math.atan2(-(3.2 - standX), -(20.6 - standZ)); // mira hacia la puerta abierta

    if (t < T_WAKE_SIT) {
      // Incorporación rápida desde la almohada mirando al techo hacia el interior de la choza
      const k = easeOutCubic((t - T_BLACKOUT_END) / (T_WAKE_SIT - T_BLACKOUT_END));
      const pant = Math.sin(wt * 7.2) * 0.022 * (1 - k * 0.4);
      camera.position.set(
        lerp(5.55, 5.05, k),
        lerp(2.02, 2.58, k) + pant,
        lerp(23.82, 23.22, k)
      );
      _euler.set(
        lerp(0.68, -0.06, k) + pant * 0.8,
        lerp(0.32, doorYaw + 0.16, k),
        lerp(0.18, 0.04, k),
        'YXZ'
      );
      camera.rotation.copy(_euler);
    } else {
      // Se apoya junto a la cama y recupera el equilibrio mirando a la puerta
      const k = ss(T_WAKE_SIT, T_DONE, t);
      const sway = Math.sin(wt * 3.8) * 0.014 * (1 - k);
      camera.position.set(
        lerp(5.05, standX, k),
        lerp(2.58, standY, k) + sway,
        lerp(23.22, standZ, k)
      );
      _euler.set(
        lerp(-0.06, -0.02, k),
        lerp(doorYaw + 0.16, doorYaw, k) + sway * 1.4,
        lerp(0.04, 0, k),
        'YXZ'
      );
      camera.rotation.copy(_euler);
    }

    if (t >= T_DONE) {
      const done = onComplete;
      active = false;
      phase = 'idle';
      t = 0;
      onComplete = null;
      resetEffects();
      document.body.classList.remove('in-nightmare');
      done?.({ x: standX, y: 1.2, z: standZ, yaw: doorYaw, pitch: -0.02 });
    }
  }

  return {
    get active() { return active; },
    get phase() { return phase; },
    start,
    update,
    cancel,
  };
}
