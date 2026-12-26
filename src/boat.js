import * as THREE from 'three';
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, LANE_ABYSS_COUNT, waveHeight } from './config.js';
import { LIGHTHOUSE_DOCK } from './keeper.js';
import { PIER } from './island/terrain.js';

// ---------- La barca del farero ----------
// Tres estados: amarrada, navegando y fondeada. La barca es la DUEÑA de su
// transform; cuando vas dentro, la cámara se cuelga de su pose cada frame.
// El casco vive dentro de un CANAL (distancia a la polilínea LANE).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Las rocas del faro son malla decorativa sin terreno: colisión explícita.
const ROCKS = [
  { x: -24, z: -30, r: 3.7 },
  { x: -21.4, z: -27.6, r: 2.3 },
  { x: -27, z: -33, r: 3.2 },
];

// Colisión exacta círculo-vs-OBB (rectángulo rotado) para el muelle del faro
function hitsLighthouseDock(x, z, radius) {
  const dx = x - LIGHTHOUSE_DOCK.cx;
  const dz = z - LIGHTHOUSE_DOCK.cz;
  const lx = dx * LIGHTHOUSE_DOCK.cos - dz * LIGHTHOUSE_DOCK.sin;
  const lz = dx * LIGHTHOUSE_DOCK.sin + dz * LIGHTHOUSE_DOCK.cos;
  const qx = Math.max(0, Math.abs(lx) - LIGHTHOUSE_DOCK.halfW);
  const qz = Math.max(0, Math.abs(lz) - LIGHTHOUSE_DOCK.halfL);
  return (qx * qx + qz * qz) < (radius * radius);
}

// Colisión exacta círculo-vs-AABB para el muelle principal de la isla
function hitsMainPier(x, z, radius) {
  const qx = Math.max(0, Math.abs(x) - (PIER.half + 0.05));
  const cz = (PIER.z0 + PIER.z1) * 0.5;
  const halfL = (PIER.z1 - PIER.z0) * 0.5 + 0.05;
  const qz = Math.max(0, Math.abs(z - cz) - halfL);
  return (qx * qx + qz * qz) < (radius * radius);
}

function laneDistance(x, z, count = LANE.length) {
  let best = Infinity;
  const n = Math.min(count, LANE.length) - 1;
  for (let i = 0; i < n; i++) {
    const a = LANE[i], b = LANE[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    if (d < best) best = d;
  }
  return best;
}

export function createBoatController({ boat, island, audio, isRock, getKeeperBoat, onTooFar, onCurrentPush }) {
  const pos = new THREE.Vector2(WORLD.mooring.x, WORLD.mooring.z);
  let heading = WORLD.mooring.heading;
  let speed = 0;
  let state = 'moored';
  let unlocked = false;
  let abyssUnlocked = false;
  let motorUnlocked = false;
  let caveUnlocked = false;
  let caveSealed = false;
  let target = 'sea';
  let frozen = false;
  let resumed = false;
  let settle = 0;
  let oarT = 0;
  let oarPhase = 0;
  let oarAmp = 0;
  let bumpT = 0;
  let currentWarnT = 0;
  let currentForce = 0;
  let seagullCooldown = 0;
  let tiltPitch = 0, tiltRoll = 0, hullY = 0;

  const isCaveOpen = () => caveUnlocked && !caveSealed;

  // Las teclas se registran SIEMPRE: así, si mantienes W durante la cinemática
  // de levantarte, la barca arranca al instante en vez de exigir otra pulsación.
  const keys = new Set();
  const down = (...codes) => codes.some((c) => keys.has(c));
  window.addEventListener('keydown', (e) => {
    if (state === 'sailing' && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  const lamp = boat.userData.lamp ?? null;
  const oars = boat.userData.oars ?? null;
  boat.rotation.order = 'YXZ';

  function nearDockArea(x, z) {
    return Math.hypot(x - WORLD.lighthouseMooring.x, z - WORLD.lighthouseMooring.z) < 16;
  }

  function floatable(x, z) {
    const h = SAIL.hull;
    if (island.groundAt(x, z) > SAIL.minDepth) return false;
    if (island.groundAt(x + h, z) > SAIL.minDepth) return false;
    if (island.groundAt(x - h, z) > SAIL.minDepth) return false;
    if (island.groundAt(x, z + h) > SAIL.minDepth) return false;
    if (island.groundAt(x, z - h) > SAIL.minDepth) return false;
    for (const r of ROCKS) if (Math.hypot(x - r.x, z - r.z) < r.r + h) return false;
    if (hitsLighthouseDock(x, z, h)) return false;
    if (hitsMainPier(x, z, h)) return false;
    if (isRock && isRock(x, z)) return false;
    const kb = getKeeperBoat?.();
    if (kb && Math.hypot(x - kb.x, z - kb.z) < 1.45 + h) return false;
    // En la cueva sellada sí mantenemos el límite norte de la entrada
    if (!isCaveOpen() && z < WORLD.abyssSpot.z - 22) return false;
    return true;
  }

  function isTooFar(x, z) {
    if (nearDockArea(x, z)) return false;
    const maxCount = isCaveOpen() ? LANE.length : (abyssUnlocked || motorUnlocked) ? LANE_ABYSS_COUNT : LANE_SEA_COUNT;
    const dLane = laneDistance(x, z, maxCount);
    // Permitimos explorar bastante mar abierto; si se aleja demasiado saltan las gaviotas
    return dLane > SAIL.seagullDist || z > 32 || Math.hypot(x - WORLD.mooring.x, z - WORLD.mooring.z) > SAIL.bounds;
  }

  function bearingTo(tx, tz) {
    const dx = tx - pos.x, dz = tz - pos.y;
    const want = Math.atan2(-dx, -dz);
    let d = want - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  const _pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  function seatPose() {
    const s = WORLD.boatSeat;
    const c = Math.cos(heading), sn = Math.sin(heading);
    _pose.x = pos.x + (s.dx * c + s.dz * sn);
    _pose.z = pos.y + (-s.dx * sn + s.dz * c);
    _pose.y = hullY + s.dy;
    _pose.yaw = heading;
    _pose.pitch = s.pitch;
    return _pose;
  }

  function applyTransform(t) {
    hullY = waveHeight(pos.x, pos.y, t) * 0.9 + 0.02;
    const fx = -Math.sin(heading), fz = -Math.cos(heading);
    const rx = Math.cos(heading), rz = -Math.sin(heading);
    const hF = waveHeight(pos.x + fx * 1.1, pos.y + fz * 1.1, t);
    const hB = waveHeight(pos.x - fx * 1.1, pos.y - fz * 1.1, t);
    const hR = waveHeight(pos.x + rx * 0.6, pos.y + rz * 0.6, t);
    const hL = waveHeight(pos.x - rx * 0.6, pos.y - rz * 0.6, t);
    tiltPitch = clamp((hB - hF) * 0.26, -0.12, 0.12);
    tiltRoll = clamp((hR - hL) * 0.30, -0.14, 0.14);
    boat.position.set(pos.x, hullY, pos.y);
    boat.rotation.set(tiltPitch, heading, tiltRoll);
  }
  applyTransform(0);

  return {
    get state() { return state; },
    get unlocked() { return unlocked; },
    get abyssUnlocked() { return abyssUnlocked; },
    get motorUnlocked() { return motorUnlocked; },
    get caveUnlocked() { return caveUnlocked; },
    get caveSealed() { return caveSealed; },
    get caveOpen() { return isCaveOpen(); },
    get target() { return target; },
    get sailing() { return state === 'sailing'; },
    get anchored() { return state === 'anchored'; },
    get speed() { return speed; },
    get x() { return pos.x; },
    get z() { return pos.y; },
    get heading() { return heading; },
    get roll() { return tiltRoll; },
    get bumped() { return bumpT > 0; },
    get inCurrent() { return currentForce > 0.15; },
    seatPose,
    setUnlocked(v) {
      unlocked = !!v;
      boat.visible = unlocked;
    },
    setTarget(t) { target = t; },
    setMotorUnlocked(v) { motorUnlocked = !!v; },
    setAbyssUnlocked(v) {
      const next = !!v;
      if (next && !abyssUnlocked && !isCaveOpen()) target = 'abyss';
      else if (!next && target === 'abyss') target = 'sea';
      abyssUnlocked = next;
    },
    setCaveState(u, s = false) {
      const wasOpen = isCaveOpen();
      caveUnlocked = !!u;
      caveSealed = !!s;
      const nowOpen = isCaveOpen();
      if (nowOpen && !wasOpen) target = 'cave';
      else if (!nowOpen && target === 'cave') target = abyssUnlocked ? 'abyss' : 'sea';
    },
    cycleTarget() {
      const order = isCaveOpen()
        ? ['cave', 'abyss', 'sea', 'lighthouse', 'pier']
        : (abyssUnlocked || motorUnlocked)
          ? ['abyss', 'sea', 'lighthouse', 'pier']
          : ['sea', 'lighthouse', 'pier'];
      const i = order.indexOf(target);
      target = order[(i + 1) % order.length];
      return target;
    },
    navInfo() {
      if (target === 'cave' && isCaveOpen()) {
        return {
          target: 'cave',
          label: '👑 La Cueva del Rey',
          dist: Math.hypot(WORLD.cavePool.x - pos.x, WORLD.cavePool.z - pos.y),
          bearing: bearingTo(WORLD.cavePool.x, WORLD.cavePool.z),
        };
      }
      if (target === 'abyss' && (abyssUnlocked || motorUnlocked)) {
        return {
          target: 'abyss',
          label: '🕳 El Abismo',
          dist: Math.hypot(WORLD.abyssSpot.x - pos.x, WORLD.abyssSpot.z - pos.y),
          bearing: bearingTo(WORLD.abyssSpot.x, WORLD.abyssSpot.z),
        };
      }
      if (target === 'lighthouse') {
        return {
          target: 'lighthouse',
          label: '🏮 Muelle del farero',
          dist: Math.hypot(WORLD.lighthouseMooring.x - pos.x, WORLD.lighthouseMooring.z - pos.y),
          bearing: bearingTo(WORLD.lighthouseMooring.x, WORLD.lighthouseMooring.z),
        };
      }
      if (target === 'pier') {
        return {
          target: 'pier',
          label: '⚓ Muelle',
          dist: Math.hypot(WORLD.mooring.x - pos.x, WORLD.mooring.z - pos.y),
          bearing: bearingTo(WORLD.mooring.x, WORLD.mooring.z),
        };
      }
      return {
        target: 'sea',
        label: '🌊 Mar Abierto',
        dist: Math.hypot(WORLD.seaSpot.x - pos.x, WORLD.seaSpot.z - pos.y),
        bearing: bearingTo(WORLD.seaSpot.x, WORLD.seaSpot.z),
      };
    },
    freeze(v) {
      if (frozen && !v) resumed = true;
      frozen = !!v;
    },
    moor() {
      state = 'moored';
      pos.set(WORLD.mooring.x, WORLD.mooring.z);
      heading = WORLD.mooring.heading;
      speed = 0;
      currentForce = 0;
      seagullCooldown = 2.0;
      keys.clear();
      boat.visible = unlocked;
      applyTransform(performance.now() * 0.001);
    },
    // Volver al timón. NO borra las teclas: si vienes remando, sigues remando.
    board() {
      state = 'sailing';
      speed = 0;
      currentForce = 0;
      boat.visible = unlocked;
    },
    anchor(spot = 'boat') {
      state = 'anchored';
      boat.visible = unlocked;
      if (spot === 'cave' && isCaveOpen()) {
        if (!this.nearCave()) {
          pos.set(WORLD.cavePool.x, WORLD.cavePool.z);
          heading = Math.atan2(
            -(WORLD.cavePool.x - WORLD.caveSpot.x),
            -(WORLD.cavePool.z - WORLD.caveSpot.z)
          );
        }
      } else if (spot === 'abyss' && (abyssUnlocked || motorUnlocked)) {
        if (!this.nearAbyss()) {
          pos.set(WORLD.abyssSpot.x, WORLD.abyssSpot.z);
          heading = Math.atan2(
            -(WORLD.abyssSpot.x - WORLD.seaSpot.x),
            -(WORLD.abyssSpot.z - WORLD.seaSpot.z)
          );
        }
      } else {
        if (!this.nearCircle()) {
          pos.set(WORLD.seaSpot.x, WORLD.seaSpot.z);
          heading = Math.atan2(
            -(WORLD.seaSpot.x - WORLD.mooring.x),
            -(WORLD.seaSpot.z - WORLD.mooring.z)
          );
        }
      }
      speed = 0;
      keys.clear();
    },
    nearCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z) <= WORLD.seaSpot.r; },
    nearAbyss() { return (abyssUnlocked || motorUnlocked) && Math.hypot(pos.x - WORLD.abyssSpot.x, pos.y - WORLD.abyssSpot.z) <= WORLD.abyssSpot.r; },
    nearCave() { return isCaveOpen() && Math.hypot(pos.x - WORLD.cavePool.x, pos.y - WORLD.cavePool.z) <= WORLD.cavePool.r; },
    nearMooring() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z) <= WORLD.mooring.sailR; },
    nearLighthouse() { return Math.hypot(pos.x - WORLD.lighthouseMooring.x, pos.y - WORLD.lighthouseMooring.z) <= WORLD.lighthouseMooring.r; },
    nearMooringFrom(p) { return Math.hypot(p.x - WORLD.mooring.x, p.z - WORLD.mooring.z) <= WORLD.mooring.r; },
    distToCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z); },
    distToAbyss() { return Math.hypot(pos.x - WORLD.abyssSpot.x, pos.y - WORLD.abyssSpot.z); },
    distToCave() { return Math.hypot(pos.x - WORLD.cavePool.x, pos.y - WORLD.cavePool.z); },
    distToPier() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z); },
    bearingToCircle() { return bearingTo(WORLD.seaSpot.x, WORLD.seaSpot.z); },
    pose() { return { x: pos.x, z: pos.y, heading }; },
    setPose(p) {
      if (p && floatable(p.x, p.z)) pos.set(p.x, p.z);
      else pos.set(WORLD.mooring.x, WORLD.mooring.z);
      heading = Number.isFinite(p?.heading) ? p.heading : WORLD.mooring.heading;
      speed = 0;
    },
    update(dt, t, mode, night, lampLevel) {
      // Red de seguridad: si el juego dice "navegando", la barca obedece.
      if (mode === 'sail' && state !== 'sailing') state = 'sailing';
      const active = mode === 'sail' && state === 'sailing';
      let rowing = 0;
      if (bumpT > 0) bumpT -= dt;
      if (currentWarnT > 0) currentWarnT -= dt;
      if (seagullCooldown > 0) seagullCooldown -= dt;
      currentForce = 0;

      if (active) {
        const throttle = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
        const steer = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
        const maxSpd = motorUnlocked ? SAIL.motorMaxSpeed : SAIL.maxSpeed;
        const accel = motorUnlocked ? SAIL.accel * 1.38 : SAIL.accel;
        rowing = throttle;
        if (throttle > 0) speed += accel * dt;
        else if (throttle < 0) speed += SAIL.reverse * throttle * dt;
        speed -= speed * SAIL.drag * dt;
        speed = clamp(speed, -SAIL.maxReverse, maxSpd);
        if (Math.abs(speed) < 0.02) speed = 0;
        const ratio = Math.min(1, Math.abs(speed) / maxSpd);
        const grip = SAIL.gripMin + (1 - SAIL.gripMin) * ratio;
        heading -= steer * SAIL.turn * grip * dt * (speed < -0.1 ? -1 : 1);
        const fx = -Math.sin(heading), fz = -Math.cos(heading);
        const nx = pos.x + fx * speed * dt;
        const nz = pos.y + fz * speed * dt;
        let bumped = false;
        if (floatable(nx, pos.y)) pos.x = nx; else bumped = true;
        if (floatable(pos.x, nz)) pos.y = nz; else bumped = true;

        // Corriente fuerte rumbo al Abismo si todavía no tenemos el motor del farero
        if (!motorUnlocked && pos.y < SAIL.currentZ) {
          const depth = clamp((SAIL.currentZ - pos.y) / 14, 0, 1);
          currentForce = 0.25 + depth * 0.75;
          // Permite avanzar un poquito y luego te devuelve bruscamente hacia el sur
          const pushedY = pos.y + (3.8 + depth * 12.5) * dt;
          if (floatable(pos.x, pushedY)) pos.y = pushedY;
          if (pos.y < SAIL.currentZ - 11.5) {
            const kickY = pos.y + 6.2;
            if (floatable(pos.x, kickY)) pos.y = kickY;
            speed = Math.min(speed, -2.0);
            audio?.play('splash');
          }
          if (currentWarnT <= 0) {
            currentWarnT = 4.2;
            onCurrentPush?.();
          }
        }

        if (bumped) { speed *= 0.3; bumpT = 1.1; }
        if (throttle > 0 && Math.abs(speed) > 0.4) {
          oarT += dt;
          if (oarT >= (motorUnlocked ? SAIL.oarEvery * 0.7 : SAIL.oarEvery)) {
            oarT = 0;
            audio.play(motorUnlocked ? 'splash' : 'oar');
          }
        } else oarT = SAIL.oarEvery * 0.6;

        // Límite de exploración abierta: al alejarse demasiado atacan las gaviotas
        if (seagullCooldown <= 0 && isTooFar(pos.x, pos.y)) {
          seagullCooldown = 6.0;
          onTooFar?.();
        }
      }

      // Animación suave de los remos al impulsar la barca (si no hay motor activo)
      if (oars) {
        const wantAmp = (!motorUnlocked && rowing !== 0) ? 1 : 0;
        oarAmp += (wantAmp - oarAmp) * (1 - Math.exp(-6 * dt));
        if (!motorUnlocked && rowing !== 0) oarPhase += dt * (rowing > 0 ? 4.4 : -3.6);
        const sweep = Math.sin(oarPhase) * 0.32 * oarAmp;
        const lift = Math.cos(oarPhase) * 0.13 * oarAmp;
        oars.left.rotation.y = -0.24 + sweep;
        oars.left.rotation.z = 0.06 - lift;
        oars.right.rotation.y = 0.24 - sweep;
        oars.right.rotation.z = -0.06 + lift;
      }

      if (!frozen) {
        const before = hullY;
        applyTransform(t);
        if (resumed) { settle = before - hullY; resumed = false; }
        settle *= Math.exp(-3 * dt);
        hullY += settle;
        boat.position.y = hullY;
      }
      if (lamp) lamp.material.emissiveIntensity = unlocked ? lampLevel * 0.9 : 0;
    },
  };
}