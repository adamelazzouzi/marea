import * as THREE from 'three';
import { waveHeight } from '../config.js';
import { groundAt } from '../island/terrain.js';

// ---------- Vista de señuelo ----------
// Minijuego cenital: la cámara sube sobre la zona, el puntero mueve el señuelo
// y las sombras de los peces se interesan al acercarte moviéndote. Un clic sacude
// el señuelo y dispara el interés; cuando una sombra embiste, la cámara vuelve.
// El señuelo es el protagonista: apunta hacia donde nada y se mueve según su tipo.
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Convierte una mezcla pensada por fotograma (a 60 FPS) en una por tiempo
const blend = (k, dt) => 1 - Math.pow(1 - k, dt * 60);
// Hay agua si el fondo queda por debajo del seno de la ola (muelle y orilla, no).
// El margen evita que asome nada por debajo del borde de las tablas.
const EDGE = 0.25;
const wet = (x, z) =>
  groundAt(x, z) < -0.2 &&
  groundAt(x + EDGE, z) < -0.2 && groundAt(x - EDGE, z) < -0.2 &&
  groundAt(x, z + EDGE) < -0.2 && groundAt(x, z - EDGE) < -0.2;

export function createLureView({ scene, camera, ui, audio, particles, tackle, S }) {
  const lure = tackle.lure;
  const INTRO = 0.8, OUTRO = 0.55, STRIKE_HOLD = 0.3, MAX_PLAY = 30;
  const TWITCH_WAIT = 1.1;   // segundos entre sacudidas: sin espera, tres clics forzaban la picada
  let phase = 'idle';      // idle | intro | play | strike | outro
  let tPhase = 0;
  let struck = false;
  let onArrive = null;
  let playT = 0;
  let twitchCd = 0;

  // Estado del señuelo activo
  let lureType = 'cucharilla';
  let activeLure = null;
  let heading = 0;
  let spinBoost = 0, glowBoost = 0, kickT = 0;

  const center = new THREE.Vector3();
  let areaRadius = 12;
  const camStart = new THREE.Vector3();
  const quatStart = new THREE.Quaternion();
  const camTop = new THREE.Vector3();
  const quatTop = new THREE.Quaternion();
  const lookTarget = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const lurePos = new THREE.Vector3();
  const lureTarget = new THREE.Vector3();
  const lastPos = new THREE.Vector3();
  const lureVel = new THREE.Vector3();
  let lureSpeed = 0;
  let pointer = { x: 0, y: 0 };
  const raycaster = new THREE.Raycaster();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _back = new THREE.Vector3();
  const _prev = new THREE.Vector3();

  // Área de juego: un anillo en el color de la zona
  const areaRing = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1, 72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3ee6a8, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })
  );
  areaRing.name = 'lure-area';   // scene/route.js lo busca para poner la luz
  areaRing.renderOrder = 2;
  areaRing.visible = false;
  scene.add(areaRing);

  // Estela luminosa bajo el señuelo: lo destaca sobre el agua oscura
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0x9fe8ff, transparent: true, opacity: 0.3, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const wake = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2), wakeMat);
  wake.renderOrder = 2;
  wake.visible = false;
  scene.add(wake);

  // Sombras de peces que deambulan por el área
  const FISH_COUNT = 5;
  const shadowGeo = new THREE.CircleGeometry(1, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x06121e, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const fish = [];
  for (let i = 0; i < FISH_COUNT; i++) {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    const s = 0.9 + Math.random() * 0.7;
    m.scale.set(s, 1, s * 0.45);
    m.renderOrder = 1;
    m.visible = false;
    scene.add(m);
    fish.push({ mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), interest: 0, dart: false, dartT: 0, wanderT: Math.random() * 2 });
  }

  function scatter() {
    for (const f of fish) {
      f.pos.copy(center);
      for (let tries = 0; tries < 12; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = (0.25 + Math.random() * 0.7) * areaRadius;
        const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
        if (wet(x, z)) { f.pos.set(x, 0, z); break; }
      }
      const wa = Math.random() * Math.PI * 2;
      f.vel.set(Math.cos(wa), 0, Math.sin(wa)).multiplyScalar(0.6 + Math.random() * 1.4);
      f.interest = 0; f.dart = false; f.dartT = 0; f.wanderT = Math.random() * 2;
      f.mesh.visible = true;
    }
  }

  function start(reach, zoneColor, cb) {
    center.copy(S.bPos); center.y = 0;
    // El Mar Abierto tiene un área más amplia que la Orilla
    areaRadius = reach >= 34 ? 16 : 11;
    onArrive = cb;
    struck = false;
    playT = 0;
    twitchCd = 0;
    lureSpeed = 0;
    heading = 0; spinBoost = 0; glowBoost = 0; kickT = 0;

    // Elige y muestra el señuelo del cebo activo; guarda su tipo para animarlo
    lureType = tackle.setLure(S.activeGear?.bait?.id ?? 'cucharilla');
    activeLure = tackle.lures[lureType];
    wakeMat.color.set(lureType === 'luminoso' ? 0x7dffc4 : 0x9fe8ff);
    wake.visible = true;

    camStart.copy(camera.position);
    quatStart.copy(camera.quaternion);
    const H = areaRadius * 1.35;
    camTop.set(center.x, center.y + H, center.z + H * 0.3);
    lookTarget.copy(center);
    _m.lookAt(camTop, lookTarget, camera.up);
    quatTop.setFromRotationMatrix(_m);
    areaRing.position.set(center.x, 0.34, center.z);
    areaRing.scale.setScalar(areaRadius);
    areaRing.material.color.set(zoneColor);
    areaRing.visible = true;
    lurePos.copy(center);
    lureTarget.copy(center);
    lastPos.copy(center);
    lure.visible = true;
    scatter();
    phase = 'intro'; tPhase = 0;
    ui.setHint('Mueve con el ratón · clic sacude · clic derecho o Q recoge', 'normal');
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
    // Cada señuelo sacude a su manera: el popper salpica, la cucharilla gira,
    // el vinilo latiga y el luminoso destella.
    if (lureType === 'popper') {
      kickT = 1;
      audio.play('splash');
      particles.splash(lurePos, 14, 0xcfeef2, 1.1);
      particles.ring(lurePos, 1.2);
    } else if (lureType === 'cucharilla') {
      spinBoost = 1;
      audio.play('reel');
      particles.ring(lurePos, 0.6);
    } else if (lureType === 'vinilo') {
      spinBoost = 1;
      audio.play('reel');
      particles.ring(lurePos, 0.5);
    } else {
      glowBoost = 1;
      audio.play('reel');
      particles.ring(lurePos, 0.8);
    }
    for (const f of fish) {
      if (f.dart) continue;
      const d = f.pos.distanceTo(lurePos);
      if (d >= areaRadius * 0.55) continue;
      // Solo de cerca la sacudida provoca el ataque; de lejos, despierta curiosidad
      const cap = d < areaRadius * 0.28 ? 1.25 : 0.85;
      f.interest = Math.max(f.interest, Math.min(cap, f.interest + 0.3));
    }
  }

  function cancel() {
    if (phase !== 'play') return;
    struck = false;
    phase = 'outro'; tPhase = 0;
    ui.setPower(null);
    audio.play('reel');
  }

  function end() {
    phase = 'idle';
    areaRing.visible = false;
    wake.visible = false;
    lure.visible = false;
    for (const f of fish) f.mesh.visible = false;
  }

  function doStrike() {
    if (struck) return;
    struck = true;
    phase = 'strike'; tPhase = 0;
    audio.play('bite');
    particles.splash(lurePos, 18, 0xcfeef2, 1.2);
    particles.ring(lurePos, 1.8);
    ui.bite(true, false);
  }

  // ---------- Animación del señuelo según su tipo ----------
  function updateLureVisual(dt, t) {
    const surf = waveHeight(lurePos.x, lurePos.z, t);
    spinBoost = Math.max(0, spinBoost - dt * 3);
    glowBoost = Math.max(0, glowBoost - dt * 2);
    kickT = Math.max(0, kickT - dt * 2.2);

    // El morro apunta hacia donde nada (suave, sin latigazos)
    if (lureSpeed > 0.35) {
      const target = Math.atan2(lureVel.x, lureVel.z);
      let d = target - heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      heading += d * Math.min(1, dt * 9);
    }

    let y = surf + 0.05;
    let pitch = 0, yaw = heading, roll = 0;
    const parts = activeLure?.userData ?? {};

    if (lureType === 'cucharilla') {
      // La hoja gira sobre su eje y destella; el cuerpo se bambolea
      if (parts.blade) parts.blade.rotation.z += (5 + lureSpeed * 3 + spinBoost * 14) * dt;
      roll = Math.sin(t * 9) * 0.16;
    } else if (lureType === 'vinilo') {
      // Nada ondulando: la cola latiguea y el cuerpo serpentea
      const f = 5 + lureSpeed * 4 + spinBoost * 8;
      if (parts.tail) parts.tail.rotation.y = Math.sin(t * f) * (0.5 + kickT * 0.5);
      yaw = heading + Math.sin(t * f) * 0.16;
      roll = Math.sin(t * f + 1.2) * 0.10;
    } else if (lureType === 'popper') {
      // Flota en superficie; al sacudirlo clava el morro y escupe agua
      y = surf + 0.13 + Math.sin(t * 2.3) * 0.03 + kickT * 0.12;
      pitch = -kickT * 0.6;
      if (kickT > 0.5) roll = Math.sin(t * 30) * 0.08;
    } else if (lureType === 'luminoso') {
      // Deriva lenta con un pulso de luz que crece al sacudir
      y = surf + 0.07 + Math.sin(t * 1.8) * 0.03;
      yaw = heading + Math.sin(t * 1.2) * 0.3;
      const m = parts.body?.material;
      if (m) m.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 3) + glowBoost * 1.4;
    }

    lure.position.set(lurePos.x, y, lurePos.z);
    lure.rotation.set(pitch, yaw, roll);

    // Estela que lo destaca desde arriba
    wake.position.set(lurePos.x, surf + 0.03, lurePos.z);
    const wp = 1 + Math.sin(t * 4) * 0.12 + (lureType === 'popper' ? kickT * 1.4 : 0);
    wake.scale.setScalar((lureType === 'luminoso' ? 1.5 : 1.0) * wp);
    wakeMat.opacity = 0.22 + (lureType === 'luminoso' ? 0.2 : 0.08) + glowBoost * 0.3;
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
      camera.position.lerpVectors(camStart, camTop, k);
      _m.lookAt(camera.position, lookTarget, camera.up);
      _q.setFromRotationMatrix(_m);
      camera.quaternion.slerpQuaternions(quatStart, _q, k);
      updateLureVisual(dt, t);
      if (tPhase >= INTRO) { phase = 'play'; tPhase = 0; }
      return true;
    }

    if (phase === 'play') {
      playT += dt;
      twitchCd = Math.max(0, twitchCd - dt);
      if (pointerToWorld()) lureTarget.set(hit.x, 0, hit.z);
      // El señuelo nada hacia donde apunta el puntero
      _to.subVectors(lureTarget, lurePos); _to.y = 0;
      const dist = _to.length();
      if (dist > 0.001) {
        const step = Math.min(dist, 7.5 * dt);
        _to.normalize();
        moveLure(_to.x * step, _to.z * step);
      }
      lureVel.subVectors(lurePos, lastPos).divideScalar(Math.max(dt, 1e-4));
      lureSpeed = lureVel.length();
      lastPos.copy(lurePos);
      S.bPos.copy(lurePos);

      let maxInterest = 0;
      let struckNow = false;
      for (const f of fish) {
        _prev.copy(f.pos);
        if (f.dart) {
          f.dartT += dt;
          _to.subVectors(lurePos, f.pos); _to.y = 0;
          const d = _to.length();
          if (d > 0.05) f.pos.addScaledVector(_to.normalize(), 7 * dt);
          if (d < 0.6 || f.dartT > 0.7) struckNow = true;
        } else {
          f.wanderT -= dt;
          if (f.wanderT <= 0) {
            f.wanderT = 1.2 + Math.random() * 2.2;
            const a = Math.random() * Math.PI * 2;
            f.vel.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.6 + Math.random() * 1.4);
          }
          const d = f.pos.distanceTo(lurePos);
          const moving = lureSpeed > 0.6;
          if (d < areaRadius * 0.5 && moving) {
            f.interest += dt * (0.22 + (1 - d / (areaRadius * 0.5)) * 0.5);
          } else {
            f.interest -= dt * 0.18;
          }
          f.interest = clamp(f.interest, 0, 1.25);
          if (f.interest > 0.5) {
            _to.subVectors(lurePos, f.pos); _to.y = 0;
            const dd = _to.length();
            if (dd > 0.5) f.vel.lerp(_to.normalize().multiplyScalar(1.8), blend(0.06, dt));
          }
          if (f.interest >= 1.0) { f.dart = true; f.dartT = 0; }
        }
        f.pos.addScaledVector(f.vel, dt);
        // Las sombras tampoco se meten bajo el muelle ni en la tierra
        if (!wet(f.pos.x, f.pos.z)) {
          f.pos.copy(_prev);
          f.vel.multiplyScalar(-1);
          f.wanderT = 1;
        }
        const dc = Math.hypot(f.pos.x - center.x, f.pos.z - center.z);
        if (dc > areaRadius * 0.95) {
          _back.set(center.x - f.pos.x, 0, center.z - f.pos.z).normalize();
          f.vel.lerp(_back.multiplyScalar(1.6), blend(0.12, dt));
        }
        f.mesh.position.set(f.pos.x, waveHeight(f.pos.x, f.pos.z, t) + 0.03, f.pos.z);
        // El eje largo de la sombra (X) apunta hacia donde nada
        f.mesh.rotation.y = Math.atan2(-f.vel.z, f.vel.x);
        if (!f.dart) maxInterest = Math.max(maxInterest, f.interest);
      }
      ui.setPower(maxInterest);
      if (struckNow) doStrike();
      updateLureVisual(dt, t);
      if (playT > MAX_PLAY && phase === 'play') cancel();
      return true;
    }

    if (phase === 'strike') {
      updateLureVisual(dt, t);
      if (tPhase >= STRIKE_HOLD) { phase = 'outro'; tPhase = 0; ui.bite(false); ui.setPower(null); }
      return true;
    }

    if (phase === 'outro') {
      const k = smooth(clamp(tPhase / OUTRO, 0, 1));
      camera.position.lerpVectors(camTop, camStart, k);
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