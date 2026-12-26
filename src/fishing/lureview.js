import * as THREE from 'three';
import { waveHeight, WORLD } from '../config.js';
import { groundAt } from '../island/terrain.js';

// ---------- Vista de señuelo ----------
// Minijuego cenital: la cámara sube sobre la zona, el puntero mueve el señuelo
// y las siluetas articuladas de los peces se interesan al acercarte y al sacudir.
// Pausar un instante y hacer clic dispara una sacudida de precisión ("Stop & Go").
// En La Cueva del Rey solo nada una silueta dorada gigante bajo el tragaluz.
// Todo se pre-asigna y se recicla en pools para mantener cero basura en el bucle.
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const blend = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

// Hay agua si el fondo queda por debajo del seno de la ola (muelle y orilla, no).
const EDGE = 0.25;

// Color distintivo de onda/destello por tipo de señuelo
const LURE_FX = {
  cucharilla:  0xffdf7a,
  vinilo:      0x70eaff,
  popper:      0xf0fbff,
  luminoso:    0x7dffc4,
  calamar_lum: 0xd06bff,
  jig_abisal:  0xc86bff,
};

// Silueta cenital del cuerpo del pez (morro +X, cola -X)
function makeFishBodyGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.06, 0.19),
    new THREE.Vector2(-0.24, 0.13),
    new THREE.Vector2(-0.46, 0.055),
    new THREE.Vector2(-0.46, -0.055),
    new THREE.Vector2(-0.24, -0.13),
    new THREE.Vector2(0.06, -0.19),
    new THREE.Vector2(0.36, -0.14),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Aletas pectorales cenitales integradas en el cuerpo
function makePecGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.01, 0.34),
    new THREE.Vector2(-0.08, 0.14),
  ]);
  const g1 = new THREE.ShapeGeometry(s);
  g1.rotateX(-Math.PI / 2);
  return g1;
}

// Cola ahorquillada que pivota alrededor del pedúnculo (origen en X = 0)
function makeTailGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0, 0.052),
    new THREE.Vector2(-0.34, 0.19),
    new THREE.Vector2(-0.21, 0),
    new THREE.Vector2(-0.34, -0.19),
    new THREE.Vector2(0, -0.052),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Estrella de 4 puntas para el destello metálico de la cucharilla y el jig abisal
function makeGlintGeo() {
  const pts = [];
  const inner = 0.14, outer = 0.85;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Textura radial oscura para el velo de fosa negra en El Abismo
function makeTrenchTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 63);
  g.addColorStop(0.0, 'rgba(5, 2, 13, 0.84)');
  g.addColorStop(0.55, 'rgba(9, 4, 24, 0.70)');
  g.addColorStop(0.84, 'rgba(14, 6, 34, 0.36)');
  g.addColorStop(1.0, 'rgba(14, 6, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLureView({ scene, camera, ui, audio, particles, tackle, S, isRock }) {
  const wet = (x, z) =>
    (!isRock || !isRock(x, z)) &&
    groundAt(x, z) < -0.2 &&
    groundAt(x + EDGE, z) < -0.2 && groundAt(x - EDGE, z) < -0.2 &&
    groundAt(x, z + EDGE) < -0.2 && groundAt(x, z - EDGE) < -0.2;
  const lure = tackle.lure;
  const INTRO = 0.8, OUTRO = 0.55, STRIKE_HOLD = 0.34, MAX_PLAY = 32, CAVE_MAX_PLAY = 45;
  const TWITCH_WAIT = 1.05;

  let phase = 'idle';      // idle | intro | play | strike | outro
  let tPhase = 0;
  let struck = false;
  let onArrive = null;
  let playT = 0;
  let twitchCd = 0;
  let shakeT = 0;
  let wakeDist = 0;
  let isAbyss = false;
  let isCave = false;
  let orbitAngle = 0;

  // Estado del señuelo activo
  let lureType = 'cucharilla';
  let activeLure = null;
  let heading = 0;
  let spinBoost = 0, glowBoost = 0, kickT = 0, glintT = 0;

  // Geometrías y vectores reutilizables (cero asignaciones dentro de update)
  const center = new THREE.Vector3();
  let areaRadius = 12;
  let baseCamH = 16;
  const camStart = new THREE.Vector3();
  const quatStart = new THREE.Quaternion();
  const camTop = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  const quatTop = new THREE.Quaternion();
  const lookTarget = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const lurePos = new THREE.Vector3();
  const lureTarget = new THREE.Vector3();
  const lastPos = new THREE.Vector3();
  const lastWakePos = new THREE.Vector3();
  const lureVel = new THREE.Vector3();
  let lureSpeed = 0;
  const pointer = { x: 0, y: 0 };
  const raycaster = new THREE.Raycaster();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05);
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _back = new THREE.Vector3();
  const _prev = new THREE.Vector3();
  const _cCool = new THREE.Color(0x5be4ff);
  const _cHot = new THREE.Color(0xffbe4a);
  const _cDart = new THREE.Color(0xfff3c4);
  const _cAbyssCool = new THREE.Color(0x768cff);
  const _cAbyssHot = new THREE.Color(0xe05fd0);
  const _cAbyssDart = new THREE.Color(0xf6dcff);
  const _cGoldCool = new THREE.Color(0xffc84d);
  const _cGoldHot = new THREE.Color(0xffe985);
  const _cGoldDart = new THREE.Color(0xffffff);

  // Velo oscuro de fosa bajo el círculo de juego (solo visible en El Abismo)
  const trenchMat = new THREE.MeshBasicMaterial({
    map: makeTrenchTexture(), transparent: true, opacity: 0.74, depthWrite: false, side: THREE.DoubleSide,
  });
  const trenchVeil = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), trenchMat);
  trenchVeil.renderOrder = 0;
  trenchVeil.visible = false;
  scene.add(trenchVeil);

  // Área de juego: anillo en el color de la zona
  const areaRing = new THREE.Mesh(
    new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3ee6a8, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide })
  );
  areaRing.name = 'lure-area';   // scene/route.js lo busca para poner la luz
  areaRing.renderOrder = 2;
  areaRing.visible = false;
  scene.add(areaRing);

  // Halo principal bajo el señuelo
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0x9fe8ff, transparent: true, opacity: 0.3, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const wake = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2), wakeMat);
  wake.renderOrder = 2;
  wake.visible = false;
  scene.add(wake);

  // Anillo fino de enfriamiento de sacudida alrededor del señuelo
  const cdRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const cdRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.78, 32).rotateX(-Math.PI / 2), cdRingMat);
  cdRing.renderOrder = 3;
  cdRing.visible = false;
  scene.add(cdRing);

  // Destello estelar metálico (cucharilla, jig abisal y golpes de precisión)
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xfff1a8, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const glint = new THREE.Mesh(makeGlintGeo(), glintMat);
  glint.renderOrder = 4;
  glint.visible = false;
  scene.add(glint);

  // Pool de 10 ondas de estela en V dejadas al nadar el señuelo
  const WAKE_POOL = 10;
  const wakeGeo = new THREE.RingGeometry(0.84, 1.0, 24).rotateX(-Math.PI / 2);
  const wakeRipples = [];
  let wakeIdx = 0;
  for (let i = 0; i < WAKE_POOL; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbceeff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(wakeGeo, mat);
    m.renderOrder = 2;
    m.visible = false;
    scene.add(m);
    wakeRipples.push({ mesh: m, mat, pos: new THREE.Vector3(), age: 1, maxAge: 0.9, maxScale: 1.4 });
  }

  // Pool de 3 ondas expansivas de choque al sacudir el señuelo
  const SHOCK_POOL = 3;
  const shockGeo = new THREE.RingGeometry(0.93, 1.0, 48).rotateX(-Math.PI / 2);
  const shocks = [];
  let shockIdx = 0;
  for (let i = 0; i < SHOCK_POOL; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(shockGeo, mat);
    m.renderOrder = 3;
    m.visible = false;
    scene.add(m);
    shocks.push({ mesh: m, mat, pos: new THREE.Vector3(), age: 1, maxAge: 0.65, maxScale: 6 });
  }

  function spawnRipple(x, z, maxScale, maxAge, color) {
    const r = wakeRipples[wakeIdx];
    wakeIdx = (wakeIdx + 1) % WAKE_POOL;
    r.pos.set(x, 0, z);
    r.age = 0;
    r.maxAge = maxAge;
    r.maxScale = maxScale;
    r.mat.color.set(color);
    r.mesh.visible = true;
  }

  function spawnShock(x, z, maxScale, color) {
    const s = shocks[shockIdx];
    shockIdx = (shockIdx + 1) % SHOCK_POOL;
    s.pos.set(x, 0, z);
    s.age = 0;
    s.maxAge = 0.68;
    s.maxScale = maxScale;
    s.mat.color.set(color);
    s.mesh.visible = true;
  }

  // 6 siluetas articuladas de peces (cuerpo + pectorales + cola oscilante + anillo de interés)
  const FISH_COUNT = 6;
  const bodyGeo = makeFishBodyGeo();
  const pecGeo = makePecGeo();
  const tailGeo = makeTailGeo();
  const telGeo = new THREE.RingGeometry(0.76, 0.9, 28).rotateX(-Math.PI / 2);
  const FISH_TINTS = [0x071a26, 0x0a212e, 0x0b1f22, 0x101c28, 0x082330, 0x13201e];
  const ABYSS_FISH_TINTS = [0x2a1545, 0x1d294a, 0x351748, 0x1c344d, 0x2f1b4e, 0x221f46];
  const fish = [];

  for (let i = 0; i < FISH_COUNT; i++) {
    const root = new THREE.Group();
    const bodyMat = new THREE.MeshBasicMaterial({
      color: FISH_TINTS[i % FISH_TINTS.length],
      transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const pecL = new THREE.Mesh(pecGeo, bodyMat);
    const pecR = new THREE.Mesh(pecGeo, bodyMat);
    pecR.scale.z = -1;
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.43, 0, 0);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tailPivot.add(tail);

    const telMat = new THREE.MeshBasicMaterial({
      color: 0x5be4ff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const telRing = new THREE.Mesh(telGeo, telMat);
    telRing.position.y = -0.01;
    telRing.renderOrder = 1;

    body.renderOrder = 2;
    pecL.renderOrder = 2;
    pecR.renderOrder = 2;
    tail.renderOrder = 2;
    root.add(telRing, body, pecL, pecR, tailPivot);

    const lenScale = 1.0 + Math.random() * 0.68;
    const wRatio = 0.94 + Math.random() * 0.16;
    root.scale.set(lenScale, 1, lenScale * wRatio);
    root.visible = false;
    scene.add(root);

    fish.push({
      mesh: root,
      tailPivot,
      telRing,
      telMat,
      bodyMat,
      size: lenScale,
      wRatio,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      swimPhase: Math.random() * Math.PI * 2,
      interest: 0,
      dart: false,
      dartT: 0,
      wanderT: Math.random() * 2,
      curYaw: 0,
    });
  }

  function scatter() {
    if (isCave) {
      orbitAngle = Math.random() * Math.PI * 2;
      const r = areaRadius * 0.56;
      for (let i = 0; i < fish.length; i++) {
        const f = fish[i];
        if (i > 0) { f.mesh.visible = false; continue; }
        f.mesh.scale.set(2.85, 1, 2.85 * 1.04);
        f.bodyMat.color.setHex(0xd49b24);
        f.pos.set(center.x + Math.cos(orbitAngle) * r, 0, center.z + Math.sin(orbitAngle) * r);
        f.vel.set(-Math.sin(orbitAngle), 0, Math.cos(orbitAngle)).multiplyScalar(1.6);
        f.curYaw = Math.atan2(-f.vel.z, f.vel.x);
        f.interest = 0;
        f.dart = false;
        f.dartT = 0;
        f.wanderT = 2;
        f.telMat.color.copy(_cGoldCool);
        f.telMat.opacity = 0.18;
        f.mesh.visible = true;
      }
      return;
    }

    const palette = isAbyss ? ABYSS_FISH_TINTS : FISH_TINTS;
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      f.mesh.scale.set(f.size, 1, f.size * f.wRatio);
      f.bodyMat.color.setHex(palette[i % palette.length]);
      f.pos.copy(center);
      for (let tries = 0; tries < 14; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = (0.28 + Math.random() * 0.66) * areaRadius;
        const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
        if (wet(x, z)) { f.pos.set(x, 0, z); break; }
      }
      const wa = Math.random() * Math.PI * 2;
      f.vel.set(Math.cos(wa), 0, Math.sin(wa)).multiplyScalar(0.75 + Math.random() * 1.15);
      f.curYaw = Math.atan2(-f.vel.z, f.vel.x);
      f.interest = 0;
      f.dart = false;
      f.dartT = 0;
      f.wanderT = 0.8 + Math.random() * 2.2;
      f.telMat.opacity = 0;
      f.mesh.visible = true;
    }
  }

  function start(reach, zoneColor, cb) {
    isCave = S.landedZone?.id === 'cueva';
    isAbyss = S.landedZone?.id === 'abismo';
    if (isCave && WORLD.cavePool) {
      center.set(WORLD.cavePool.x, 0, WORLD.cavePool.z);
      areaRadius = 11.5;
    } else {
      center.copy(S.bPos); center.y = 0;
      areaRadius = reach >= 34 ? 16 : 11;
    }
    baseCamH = areaRadius * 1.32;
    onArrive = cb;
    struck = false;
    playT = 0;
    twitchCd = 0;
    shakeT = 0;
    wakeDist = 0;
    lureSpeed = 0;
    heading = 0; spinBoost = 0; glowBoost = 0; kickT = 0; glintT = 0;

    lureType = tackle.setLure(S.activeGear?.bait?.id ?? 'cucharilla');
    activeLure = tackle.lures[lureType];
    const fxCol = isCave ? 0xffd54a : (LURE_FX[lureType] ?? 0x9fe8ff);
    wakeMat.color.set(fxCol);
    cdRingMat.color.set(fxCol);
    glintMat.color.setHex(isCave ? 0xffe985 : (lureType === 'jig_abisal' ? 0xd8b8ff : 0xfff1a8));
    wake.visible = true;
    cdRing.visible = true;
    glint.visible = true;

    for (const r of wakeRipples) { r.age = 1; r.mesh.visible = false; }
    for (const s of shocks) { s.age = 1; s.mesh.visible = false; }

    camStart.copy(camera.position);
    quatStart.copy(camera.quaternion);
    camTop.set(center.x, center.y + baseCamH, center.z + baseCamH * 0.28);
    lookTarget.copy(center);
    _m.lookAt(camTop, lookTarget, camera.up);
    quatTop.setFromRotationMatrix(_m);

    trenchVeil.position.set(center.x, 0.33, center.z);
    trenchVeil.scale.setScalar(areaRadius * 1.04);
    trenchVeil.visible = isAbyss;
    trenchMat.opacity = 0;

    areaRing.position.set(center.x, 0.34, center.z);
    areaRing.scale.setScalar(areaRadius);
    areaRing.material.color.set(zoneColor);
    areaRing.visible = true;

    lurePos.copy(center);
    lureTarget.copy(center);
    lastPos.copy(center);
    lastWakePos.copy(center);
    lure.visible = true;

    scatter();
    phase = 'intro'; tPhase = 0;
    ui.setHint(
      isCave
        ? 'Ratón guía el señuelo · clic sacude · Q recoge — el Rey de la Marea ronda la poza'
        : 'Ratón guía el señuelo · clic sacude (pausa breve + clic = más tirón) · Q recoge',
      'normal',
    );
    ui.setZone(null);
  }

  function setPointer(nx, ny) { pointer.x = nx; pointer.y = ny; }

  function pointerToWorld() {
    ndc.set(pointer.x, pointer.y);
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(waterPlane, hit)) return false;
    const dx = hit.x - center.x, dz = hit.z - center.z;
    const d = Math.hypot(dx, dz);
    if (d > areaRadius) {
      hit.x = center.x + (dx / d) * areaRadius;
      hit.z = center.z + (dz / d) * areaRadius;
    }
    return true;
  }

  function twitch() {
    if (phase !== 'play' || twitchCd > 0) return;
    twitchCd = TWITCH_WAIT;

    // Bonus "Stop & Go": pausar un momento y dar el toque provoca una atracción más fuerte
    const stopGoBonus = lureSpeed < 0.72;
    const reachMul = stopGoBonus ? 1.18 : 1.0;
    const attractRange = areaRadius * 0.54 * reachMul;
    const fxCol = isCave ? 0xffd54a : (LURE_FX[lureType] ?? 0x9fe8ff);

    // Onda expansiva que muestra visualmente el alcance de la sacudida
    spawnShock(lurePos.x, lurePos.z, attractRange, fxCol);
    spawnRipple(lurePos.x, lurePos.z, stopGoBonus ? 2.8 : 2.1, 0.95, fxCol);

    if (lureType === 'popper') {
      kickT = stopGoBonus ? 1.25 : 1;
      audio.play('splash');
      particles.splash(lurePos, stopGoBonus ? 20 : 14, isCave ? 0xffe985 : 0xd8f4f8, stopGoBonus ? 1.3 : 1.1);
      particles.ring(lurePos, stopGoBonus ? 1.6 : 1.2);
    } else if (lureType === 'cucharilla') {
      spinBoost = stopGoBonus ? 1.35 : 1;
      glintT = stopGoBonus ? 1.25 : 1;
      audio.play(stopGoBonus ? 'splash' : 'reel');
      particles.ring(lurePos, stopGoBonus ? 0.95 : 0.65);
    } else if (lureType === 'vinilo') {
      spinBoost = stopGoBonus ? 1.3 : 1;
      kickT = 0.8;
      audio.play('reel');
      particles.ring(lurePos, stopGoBonus ? 0.85 : 0.55);
    } else if (lureType === 'jig_abisal') {
      kickT = stopGoBonus ? 1.3 : 1;
      glowBoost = stopGoBonus ? 1.45 : 1.05;
      glintT = stopGoBonus ? 1.15 : 0.85;
      audio.play(stopGoBonus ? 'splash' : 'reel');
      particles.ring(lurePos, stopGoBonus ? 1.25 : 0.9);
    } else if (lureType === 'calamar_lum') {
      kickT = 0.9;
      glowBoost = stopGoBonus ? 1.4 : 1;
      audio.play('reel');
      particles.ring(lurePos, stopGoBonus ? 1.1 : 0.85);
    } else {
      glowBoost = stopGoBonus ? 1.35 : 1;
      glintT = 0.75;
      audio.play('reel');
      particles.ring(lurePos, stopGoBonus ? 1.1 : 0.85);
    }

    const impulse = (stopGoBonus ? 0.42 : 0.28) * (isCave ? 0.9 : 1);
    for (const f of fish) {
      if (!f.mesh.visible || f.dart) continue;
      const d = f.pos.distanceTo(lurePos);
      if (d >= attractRange) continue;
      const falloff = 1 - (d / attractRange) * 0.45;
      const cap = d < areaRadius * 0.31 ? 1.25 : 0.88;
      f.interest = Math.max(f.interest, Math.min(cap, f.interest + impulse * falloff));
      // Giro de curiosidad hacia la sacudida
      _to.subVectors(lurePos, f.pos); _to.y = 0;
      if (_to.lengthSq() > 0.04) {
        f.vel.lerp(_to.normalize().multiplyScalar(1.55 + f.interest * 0.9), 0.45);
      }
    }
  }

  function cancel() {
    if (phase !== 'play') return;
    struck = false;
    camGoal.copy(camera.position);
    quatTop.copy(camera.quaternion);
    phase = 'outro'; tPhase = 0;
    ui.setPower(null);
    audio.play('reel');
  }

  function end() {
    phase = 'idle';
    trenchVeil.visible = false;
    areaRing.visible = false;
    wake.visible = false;
    cdRing.visible = false;
    glint.visible = false;
    lure.visible = false;
    for (const f of fish) f.mesh.visible = false;
    for (const r of wakeRipples) r.mesh.visible = false;
    for (const s of shocks) s.mesh.visible = false;
  }

  function doStrike() {
    if (struck) return;
    struck = true;
    shakeT = isCave ? 0.42 : 0.32;
    phase = 'strike'; tPhase = 0;
    audio.play(isCave ? 'legendBite' : 'bite');
    particles.splash(lurePos, isCave ? 32 : 24, isCave ? 0xffd54a : (isAbyss ? 0xd8a6ff : 0xd8f5fa), isCave ? 1.55 : 1.35);
    particles.ring(lurePos, isCave ? 2.8 : 2.2);
    spawnShock(lurePos.x, lurePos.z, areaRadius * (isCave ? 0.52 : 0.42), isCave ? 0xffe985 : (isAbyss ? 0xf6dcff : 0xfff3c4));
    ui.bite(true, isCave);
  }

  // ---------- Animación del señuelo, estelas y anillos ----------
  function updateLureVisual(dt, t) {
    const surf = waveHeight(lurePos.x, lurePos.z, t);
    spinBoost = Math.max(0, spinBoost - dt * 2.6);
    glowBoost = Math.max(0, glowBoost - dt * 1.9);
    kickT = Math.max(0, kickT - dt * 2.1);
    glintT = Math.max(0, glintT - dt * 2.5);

    if (lureSpeed > 0.35) {
      const target = Math.atan2(lureVel.x, lureVel.z);
      let d = target - heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      heading += d * Math.min(1, dt * 10);
    }

    let y = surf + 0.05;
    let pitch = 0, yaw = heading, roll = 0;
    const parts = activeLure?.userData ?? {};

    if (lureType === 'cucharilla') {
      if (parts.blade) parts.blade.rotation.z += (5 + lureSpeed * 3.4 + spinBoost * 16) * dt;
      roll = Math.sin(t * 9.5) * 0.18;
    } else if (lureType === 'vinilo') {
      const f = 5.5 + lureSpeed * 4.2 + spinBoost * 9;
      if (parts.tail) parts.tail.rotation.y = Math.sin(t * f) * (0.52 + kickT * 0.48);
      yaw = heading + Math.sin(t * f) * 0.17;
      roll = Math.sin(t * f + 1.2) * 0.11;
    } else if (lureType === 'popper') {
      y = surf + 0.13 + Math.sin(t * 2.3) * 0.03 + kickT * 0.12;
      pitch = -kickT * 0.58;
      if (kickT > 0.45) roll = Math.sin(t * 32) * 0.09;
    } else if (lureType === 'jig_abisal') {
      y = surf + 0.05 + Math.sin(t * 2.1) * 0.025 + kickT * 0.14;
      pitch = -kickT * 0.42 + Math.sin(t * 7.5) * 0.08;
      roll = Math.sin(t * 11) * (0.14 + kickT * 0.18);
      if (parts.skirt) {
        parts.skirt.rotation.y = Math.sin(t * (7 + lureSpeed * 4 + kickT * 10)) * (0.35 + kickT * 0.35);
      }
      const cm = parts.core?.material;
      if (cm) cm.emissiveIntensity = 0.85 + 0.55 * Math.sin(t * 3.8) + glowBoost * 1.7;
    } else if (lureType === 'calamar_lum') {
      y = surf + 0.06 + Math.sin(t * 2.2) * 0.03;
      yaw = heading + Math.sin(t * 2.0) * 0.18;
      if (parts.tentacles) {
        parts.tentacles.rotation.y = Math.sin(t * (5 + lureSpeed * 3.5 + kickT * 8)) * 0.32;
      }
      const sm = parts.body?.material;
      if (sm) sm.emissiveIntensity = 0.82 + 0.5 * Math.sin(t * 3.4) + glowBoost * 1.6;
    } else {
      y = surf + 0.07 + Math.sin(t * 1.9) * 0.03;
      yaw = heading + Math.sin(t * 1.2) * 0.28;
      const m = parts.body?.material;
      if (m) m.emissiveIntensity = 0.78 + 0.52 * Math.sin(t * 3.2) + glowBoost * 1.5;
    }

    lure.position.set(lurePos.x, y, lurePos.z);
    lure.rotation.set(pitch, yaw, roll);

    // Halo principal bajo el señuelo
    const bigHalo = lureType === 'luminoso' || lureType === 'jig_abisal' || lureType === 'calamar_lum';
    wake.position.set(lurePos.x, surf + 0.03, lurePos.z);
    const wp = 1 + Math.sin(t * 4.2) * 0.1 + (lureType === 'popper' || lureType === 'jig_abisal' ? kickT * 1.1 : 0);
    wake.scale.setScalar((bigHalo ? 1.65 : 1.05) * wp);
    wakeMat.opacity = 0.2 + (bigHalo ? 0.24 : 0.08) + glowBoost * 0.34;

    // Indicador sutil de recarga de sacudida
    const ready = clamp(1 - twitchCd / TWITCH_WAIT, 0, 1);
    cdRing.position.set(lurePos.x, surf + 0.04, lurePos.z);
    cdRing.scale.setScalar(0.82 + ready * 0.42 + (ready >= 1 ? Math.sin(t * 5) * 0.05 : 0));
    cdRingMat.opacity = ready >= 1 ? 0.42 + 0.14 * Math.sin(t * 5) : 0.12 + ready * 0.14;

    // Destello estelar metálico (visible al girar cucharilla, mover jig abisal o al sacudir)
    const passiveGlint =
      (lureType === 'cucharilla' && lureSpeed > 0.8) ? Math.max(0, Math.sin(t * 14)) * 0.45
      : (lureType === 'jig_abisal' && lureSpeed > 1.8) ? Math.max(0, Math.sin(t * 11)) * 0.32
      : 0;
    const gAmp = Math.max(glintT, passiveGlint);
    glint.position.set(lurePos.x, surf + 0.14, lurePos.z);
    glint.rotation.y = t * 2.4;
    glint.scale.setScalar(0.35 + gAmp * 1.35);
    glintMat.opacity = gAmp * 0.88;

    // Ondas de estela recicladas según distancia recorrida
    if (phase === 'play') {
      wakeDist += lurePos.distanceTo(lastWakePos);
      lastWakePos.copy(lurePos);
      if (wakeDist > 0.65 && lureSpeed > 0.4) {
        wakeDist = 0;
        spawnRipple(
          lurePos.x, lurePos.z,
          1.55 + Math.min(0.8, lureSpeed * 0.1), 0.92,
          isCave ? 0xffd54a : (LURE_FX[lureType] ?? 0xbceeff),
        );
      }
    }

    for (const r of wakeRipples) {
      if (r.age >= r.maxAge) { r.mesh.visible = false; continue; }
      r.age += dt;
      const k = clamp(r.age / r.maxAge, 0, 1);
      r.mesh.position.set(r.pos.x, waveHeight(r.pos.x, r.pos.z, t) + 0.028, r.pos.z);
      r.mesh.scale.setScalar(0.28 + r.maxScale * Math.pow(k, 0.72));
      r.mat.opacity = (1 - k) * (1 - k) * 0.44;
    }

    for (const s of shocks) {
      if (s.age >= s.maxAge) { s.mesh.visible = false; continue; }
      s.age += dt;
      const k = clamp(s.age / s.maxAge, 0, 1);
      s.mesh.position.set(s.pos.x, waveHeight(s.pos.x, s.pos.z, t) + 0.045, s.pos.z);
      s.mesh.scale.setScalar(0.45 + s.maxScale * (1 - Math.pow(1 - k, 2.6)));
      s.mat.opacity = (1 - k) * 0.56;
    }
  }

  function updateCameraFollow(dt, zoom = 0) {
    // Parallax suave (15%) siguiendo al señuelo para leer mejor toda la zona
    const offX = (lurePos.x - center.x) * 0.15;
    const offZ = (lurePos.z - center.z) * 0.15;
    const h = baseCamH - zoom;
    camGoal.set(center.x + offX, center.y + h, center.z + offZ + h * 0.28);
    camera.position.lerp(camGoal, blend(0.08, dt));

    if (shakeT > 0) {
      shakeT = Math.max(0, shakeT - dt);
      const mag = shakeT * 0.55;
      camera.position.x += (Math.random() - 0.5) * mag;
      camera.position.z += (Math.random() - 0.5) * mag;
    }
    lookTarget.set(center.x + offX * 0.9, 0, center.z + offZ * 0.9);
    _m.lookAt(camera.position, lookTarget, camera.up);
    quatTop.setFromRotationMatrix(_m);
    camera.quaternion.slerp(quatTop, blend(0.14, dt));
  }

  // Mueve el señuelo sin salir del agua: si topa, resbala por el borde
  function moveLure(dx, dz) {
    if (wet(lurePos.x + dx, lurePos.z + dz)) { lurePos.x += dx; lurePos.z += dz; }
    else if (wet(lurePos.x + dx, lurePos.z)) lurePos.x += dx;
    else if (wet(lurePos.x, lurePos.z + dz)) lurePos.z += dz;
  }

  function update(dt, t) {
    if (phase === 'idle') return false;
    tPhase += dt;

    if (phase === 'intro') {
      const k = smooth(clamp(tPhase / INTRO, 0, 1));
      if (isAbyss) trenchMat.opacity = 0.74 * k;
      camera.position.lerpVectors(camStart, camTop, k);
      _m.lookAt(camera.position, lookTarget, camera.up);
      _q.setFromRotationMatrix(_m);
      camera.quaternion.slerpQuaternions(quatStart, _q, k);
      updateLureVisual(dt, t);
      if (tPhase >= INTRO) { phase = 'play'; tPhase = 0; }
      return true;
    }

    if (phase === 'play') {
      if (isAbyss) trenchMat.opacity = 0.74;
      playT += dt;
      twitchCd = Math.max(0, twitchCd - dt);
      if (pointerToWorld()) lureTarget.set(hit.x, 0, hit.z);

      _to.subVectors(lureTarget, lurePos); _to.y = 0;
      const dist = _to.length();
      if (dist > 0.001) {
        const step = Math.min(dist, 7.6 * dt);
        _to.normalize();
        moveLure(_to.x * step, _to.z * step);
      }
      lureVel.subVectors(lurePos, lastPos).divideScalar(Math.max(dt, 1e-4));
      lureSpeed = lureVel.length();
      lastPos.copy(lurePos);
      S.bPos.copy(lurePos);

      const cCool = isCave ? _cGoldCool : (isAbyss ? _cAbyssCool : _cCool);
      const cHot = isCave ? _cGoldHot : (isAbyss ? _cAbyssHot : _cHot);
      const cDart = isCave ? _cGoldDart : (isAbyss ? _cAbyssDart : _cDart);
      const baseOp = isCave ? 0.84 : (isAbyss ? 0.78 : 0.62);

      let maxInterest = 0;
      let struckNow = false;
      if (isCave) orbitAngle += dt * 0.42;
      for (const f of fish) {
        if (!f.mesh.visible) continue;
        _prev.copy(f.pos);
        if (f.dart) {
          f.dartT += dt;
          _to.subVectors(lurePos, f.pos); _to.y = 0;
          const d = _to.length();
          const dartSpeed = isCave ? 7.4 : 8.4;
          if (d > 0.05) {
            _to.normalize();
            f.vel.copy(_to).multiplyScalar(dartSpeed);
            f.pos.addScaledVector(_to, dartSpeed * dt);
          }
          if (d < (isCave ? 0.95 : 0.65) || f.dartT > 0.72) struckNow = true;
        } else {
          if (isCave && f.interest <= 0.35) {
            const orbitR = areaRadius * 0.56;
            _back.set(
              center.x + Math.cos(orbitAngle) * orbitR - f.pos.x,
              0,
              center.z + Math.sin(orbitAngle) * orbitR - f.pos.z,
            );
            if (_back.lengthSq() > 0.01) {
              _back.normalize().multiplyScalar(1.9);
              f.vel.lerp(_back, blend(0.08, dt));
            }
          } else {
            f.wanderT -= dt;
            if (f.wanderT <= 0) {
              f.wanderT = 1.2 + Math.random() * 2.2;
              const a = Math.random() * Math.PI * 2;
              f.vel.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.65 + Math.random() * 1.25);
            }
          }
          const d = f.pos.distanceTo(lurePos);
          const moving = lureSpeed > 0.55;
          if (d < areaRadius * 0.52 && moving) {
            const rate = isCave ? 0.85 : 1.0;
            f.interest += dt * rate * (0.24 + (1 - d / (areaRadius * 0.52)) * 0.52);
          } else {
            f.interest -= dt * (isCave ? 0.14 : 0.16);
          }
          f.interest = clamp(f.interest, 0, 1.25);

          if (f.interest > (isCave ? 0.35 : 0.42)) {
            _to.subVectors(lurePos, f.pos); _to.y = 0;
            const dd = _to.length();
            if (dd > 0.45) {
              const chaseSpeed = (isCave ? 1.75 : 1.55) + f.interest * 1.25;
              f.vel.lerp(_to.normalize().multiplyScalar(chaseSpeed), blend(0.075, dt));
            }
          }
          if (f.interest >= 1.0) { f.dart = true; f.dartT = 0; }
          f.pos.addScaledVector(f.vel, dt);
        }

        // Las siluetas nunca se meten bajo el muelle ni en la tierra
        if (!wet(f.pos.x, f.pos.z)) {
          f.pos.copy(_prev);
          f.vel.multiplyScalar(-1);
          f.wanderT = 1;
        }
        const dc = Math.hypot(f.pos.x - center.x, f.pos.z - center.z);
        if (dc > areaRadius * 0.95) {
          _back.set(center.x - f.pos.x, 0, center.z - f.pos.z).normalize();
          f.vel.lerp(_back.multiplyScalar(1.7), blend(0.12, dt));
        }

        // Orientación suavizada y coleo articulado según velocidad e interés
        const speed = f.vel.length();
        const targetYaw = Math.atan2(-f.vel.z, f.vel.x);
        let dyaw = targetYaw - f.curYaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        f.curYaw += dyaw * blend(0.16, dt);

        f.swimPhase += dt * (4.2 + speed * 3.6 + (f.dart ? 10 : 0));
        const wagAmp = f.dart ? 0.56 : 0.18 + Math.min(0.28, speed * 0.08 + f.interest * 0.12);
        f.tailPivot.rotation.y = Math.sin(f.swimPhase) * wagAmp;

        // Telegrafiado visual sobre el agua
        if (f.dart) {
          f.telMat.color.copy(cDart);
          f.telMat.opacity = 0.92;
          f.telRing.scale.setScalar(1.0 + Math.sin(t * 28) * 0.16);
          f.bodyMat.opacity = isCave ? 0.98 : (isAbyss ? 0.94 : 0.86);
        } else if (f.interest > 0.22) {
          const hot = clamp((f.interest - 0.22) / 0.78, 0, 1);
          f.telMat.color.copy(cCool).lerp(cHot, ssSmooth(hot));
          f.telMat.opacity = (isCave ? 0.26 : 0.14) + hot * 0.54;
          f.telRing.scale.setScalar(0.86 + hot * 0.3 + Math.sin(t * (3 + hot * 8)) * 0.05);
          f.bodyMat.opacity = Math.min(1, baseOp + hot * 0.14);
        } else if (isCave) {
          f.telMat.color.copy(_cGoldCool);
          f.telMat.opacity = 0.16 + Math.sin(t * 2.4) * 0.06;
          f.telRing.scale.setScalar(0.95 + Math.sin(t * 2.4) * 0.05);
          f.bodyMat.opacity = baseOp;
        } else {
          f.telMat.opacity = 0;
          f.bodyMat.opacity = baseOp;
        }

        f.mesh.position.set(f.pos.x, waveHeight(f.pos.x, f.pos.z, t) + 0.03, f.pos.z);
        f.mesh.rotation.y = f.curYaw;
        if (!f.dart) maxInterest = Math.max(maxInterest, f.interest);
      }

      ui.setPower(maxInterest);
      if (struckNow) doStrike();
      updateLureVisual(dt, t);
      updateCameraFollow(dt, 0);
      if (playT > (isCave ? CAVE_MAX_PLAY : MAX_PLAY) && phase === 'play') cancel();
      return true;
    }

    if (phase === 'strike') {
      updateLureVisual(dt, t);
      updateCameraFollow(dt, isCave ? 2.2 : 1.8);
      if (tPhase >= STRIKE_HOLD) {
        camGoal.copy(camera.position);
        quatTop.copy(camera.quaternion);
        phase = 'outro'; tPhase = 0;
        if (!struck) ui.bite(false);
        ui.setPower(null);
      }
      return true;
    }

    if (phase === 'outro') {
      const k = smooth(clamp(tPhase / OUTRO, 0, 1));
      if (isAbyss) trenchMat.opacity = 0.74 * (1 - k);
      camera.position.lerpVectors(camGoal, camStart, k);
      camera.quaternion.slerpQuaternions(quatTop, quatStart, k);
      updateLureVisual(dt, t);
      if (tPhase >= OUTRO) {
        S.bPos.copy(lurePos);
        const cb = onArrive;
        const did = struck;
        end();
        cb?.(did);
      }
      return true;
    }

    return false;
  }

  return {
    start, setPointer, twitch, cancel, update, end,
    get active() { return phase !== 'idle'; },
  };
}

function ssSmooth(t) { return t * t * (3 - 2 * t); }