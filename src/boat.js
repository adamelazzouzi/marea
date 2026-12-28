import * as THREE from 'three';
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, LANE_ABYSS_COUNT, waveHeight } from './config.js';
import { LIGHTHOUSE_DOCK } from './keeper.js';
import { PIER } from './island/terrain.js';

// ---------- La barca del farero ----------
// Tres estados: amarrada, navegando y fondeada. La barca es la DUEÑA de su
// transform; cuando vas dentro, la cámara se cuelga de su pose cada frame.
// El casco vive dentro de un CANAL (distancia a la polilínea LANE).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
};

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
  let caveEnterable = false;
  let caveAwakened = false;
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
  let currentAlign = 0;
  let currentPushSpeed = 0;
  let currentSplashT = 0;
  let netSpeed = 0;
  let sharkCooldown = 0;
  let sharkDanger = 0;
  let sharkDirX = 0, sharkDirZ = -1;
  let tiltPitch = 0, tiltRoll = 0, hullY = 0;
  let curPitchOff = 0, curRollOff = 0;

  const isCaveEnterable = () => (caveEnterable || motorUnlocked) && !caveSealed;
  const isCaveOpen = () => caveAwakened && !caveSealed;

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
    // Una vez que tenemos el motor, la cueva está abierta y navegable (sellada solo en Post-Game)
    if (!isCaveEnterable() && z < WORLD.abyssSpot.z - 22) return false;
    return true;
  }

  function laneClosest(x, z, count = LANE.length) {
    let best = Infinity, cx = LANE[0].x, cz = LANE[0].z;
    const n = Math.min(count, LANE.length) - 1;
    for (let i = 0; i < n; i++) {
      const a = LANE[i], b = LANE[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const px = a.x + dx * t, pz = a.z + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < best) { best = d; cx = px; cz = pz; }
    }
    return { dist: best, cx, cz };
  }

  function updateSharkDanger(x, z) {
    if (nearDockArea(x, z)) { sharkDanger = 0; return; }
    const maxCount = isCaveEnterable() ? LANE.length : (abyssUnlocked || motorUnlocked) ? LANE_ABYSS_COUNT : LANE_SEA_COUNT;
    const lc = laneClosest(x, z, maxCount);
    const laneProx = smoothstep(SAIL.sharkDist - 20, SAIL.sharkDist, lc.dist);
    const southProx = smoothstep(14, 32, z);
    const distHome = Math.hypot(x - WORLD.mooring.x, z - WORLD.mooring.z);
    const homeProx = smoothstep(SAIL.bounds - 28, SAIL.bounds, distHome);

    let dx = 0, dz = -1;
    if (laneProx >= southProx && laneProx >= homeProx && laneProx > 0.01) {
      dx = x - lc.cx; dz = z - lc.cz;
    } else if (southProx >= homeProx && southProx > 0.01) {
      dx = 0; dz = 1;
    } else if (homeProx > 0.01) {
      dx = x - WORLD.mooring.x; dz = z - WORLD.mooring.z;
    }
    const len = Math.hypot(dx, dz) || 1;
    sharkDirX = dx / len;
    sharkDirZ = dz / len;
    sharkDanger = Math.max(laneProx, southProx, homeProx);
  }

  function isTooFar(x, z) {
    if (nearDockArea(x, z)) return false;
    const maxCount = isCaveEnterable() ? LANE.length : (abyssUnlocked || motorUnlocked) ? LANE_ABYSS_COUNT : LANE_SEA_COUNT;
    const dLane = laneDistance(x, z, maxCount);
    // Permitimos explorar bastante mar abierto; si se aleja demasiado aparece el tiburón
    return dLane > SAIL.sharkDist || z > 32 || Math.hypot(x - WORLD.mooring.x, z - WORLD.mooring.z) > SAIL.bounds;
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
    tiltPitch = clamp((hB - hF) * 0.26 + curPitchOff, -0.18, 0.18);
    tiltRoll = clamp((hR - hL) * 0.30 + curRollOff, -0.20, 0.20);
    boat.position.set(pos.x, hullY, pos.y);
    boat.rotation.set(tiltPitch, heading, tiltRoll);
  }
  applyTransform(0);

  return {
    get state() { return state; },
    get unlocked() { return unlocked; },
    get abyssUnlocked() { return abyssUnlocked; },
    get motorUnlocked() { return motorUnlocked; },
    get caveUnlocked() { return caveAwakened; },
    get caveEnterable() { return isCaveEnterable(); },
    get caveSealed() { return caveSealed; },
    get caveOpen() { return isCaveOpen(); },
    get target() { return target; },
    get sailing() { return state === 'sailing'; },
    get anchored() { return state === 'anchored'; },
    get speed() { return netSpeed; },
    get x() { return pos.x; },
    get z() { return pos.y; },
    get heading() { return heading; },
    get roll() { return tiltRoll; },
    get bumped() { return bumpT > 0; },
    get inCurrent() { return currentForce > 0.14; },
    get currentStrength() { return currentForce; },
    get currentAlign() { return currentAlign; },
    get sharkDanger() { return sharkDanger; },
    get sharkDir() { return { x: sharkDirX, z: sharkDirZ }; },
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
    setCaveState(enterable, awakened = false, sealed = false) {
      const wasAwakened = isCaveOpen();
      caveEnterable = !!enterable;
      caveAwakened = !!awakened;
      caveSealed = !!sealed;
      const nowAwakened = isCaveOpen();
      if (nowAwakened && !wasAwakened) target = 'cave';
      else if (!isCaveEnterable() && target === 'cave') target = abyssUnlocked ? 'abyss' : 'sea';
    },
    cycleTarget() {
      const order = isCaveEnterable()
        ? ['cave', 'abyss', 'sea', 'lighthouse', 'pier']
        : (abyssUnlocked || motorUnlocked)
          ? ['abyss', 'sea', 'lighthouse', 'pier']
          : ['sea', 'lighthouse', 'pier'];
      const i = order.indexOf(target);
      target = order[(i + 1) % order.length];
      return target;
    },
    navInfo() {
      if (target === 'cave' && isCaveEnterable()) {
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
      netSpeed = 0;
      currentForce = 0;
      currentAlign = 0;
      currentPushSpeed = 0;
      sharkDanger = 0;
      sharkCooldown = 2.0;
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
    nearCavePool() { return isCaveEnterable() && Math.hypot(pos.x - WORLD.cavePool.x, pos.y - WORLD.cavePool.z) <= WORLD.cavePool.r + 5.5; },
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
      if (currentSplashT > 0) currentSplashT -= dt;
      if (sharkCooldown > 0) sharkCooldown -= dt;
      currentForce = 0;
      currentAlign = 0;
      currentPushSpeed = 0;
      sharkDanger = 0;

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

        // Campo vectorial realista de la corriente del Abismo (fluye hacia el sur / +Z)
        const tCur = clamp((-pos.y - 70) / 42, 0, 1);
        const curCenter = 12.2 + 6.0 * tCur + Math.sin(pos.y * 0.08 + 0.4) * 1.4;
        const curHalfW = 20.5 - 4.0 * tCur;
        const lenFade = smoothstep(-64, -78, pos.y) * smoothstep(-122, -104, pos.y);
        const latNorm = Math.abs(pos.x - curCenter) / curHalfW;
        const sideFade = 1 - smoothstep(0.55, 1.02, latNorm);
        const curStrength = lenFade * sideFade;

        let curVx = 0, curVz = 0;
        if (curStrength > 0.01) {
          currentForce = curStrength;
          // Tangente real del canal apuntando hacia el sur (+Z)
          const slopeX = (-6.0 / 42) + Math.cos(pos.y * 0.08 + 0.4) * 1.4 * 0.08;
          const tLen = Math.hypot(slopeX, 1);
          const flowDirX = slopeX / tLen;
          const flowDirZ = 1 / tLen;
          // Alineación: +1 a favor de la corriente (hacia el sur), -1 en contra (hacia el norte)
          currentAlign = fx * flowDirX + fz * flowDirZ;

          // Oleadas suaves del propio torrente (pulsación orgánica de la masa de agua)
          const surge = 1 + Math.sin(t * 1.9 + pos.y * 0.13) * 0.12 + Math.cos(t * 3.1 - pos.x * 0.09) * 0.06;
          // Velocidad del agua: 8.6 m/s en el núcleo sin motor (vence a los remos de 7.6 m/s).
          // Con motor se nota ligeramente la corriente (~2.1 m/s: ~8.5 m/s en contra, ~12.7 m/s a favor) pero se atraviesa con facilidad.
          const baseWaterSpeed = 8.6 * curStrength * surge;
          const effFactor = motorUnlocked ? 0.24 : 1.04;
          currentPushSpeed = baseWaterSpeed * effFactor;
          curVx = flowDirX * currentPushSpeed;
          curVz = flowDirZ * currentPushSpeed;

          // Cabeceo y deriva sutil por el agua picada
          const swirlX = Math.sin(t * 2.6 + pos.y * 0.18) * 0.65 * curStrength * (motorUnlocked ? 0.25 : 1);
          curVx += swirlX;

          const against = clamp(-currentAlign, 0, 1);
          const withFlow = clamp(currentAlign, 0, 1);
          const wantPitch = ((against * -0.055 + withFlow * 0.024) * curStrength + Math.sin(t * 7.8) * 0.024 * curStrength) * (motorUnlocked ? 0.42 : 1);
          const wantRoll = Math.sin(t * 7.2 + pos.y * 0.2) * 0.055 * curStrength * (motorUnlocked ? 0.36 : 1.15);
          curPitchOff += (wantPitch - curPitchOff) * (1 - Math.exp(-6 * dt));
          curRollOff += (wantRoll - curRollOff) * (1 - Math.exp(-6 * dt));

          // Resistencia extra al remar en contra / salpicaduras reales de proa
          if (against > 0.25 && curStrength > 0.3 && throttle > 0 && currentSplashT <= 0) {
            currentSplashT = motorUnlocked ? 0.85 : 0.65;
            audio?.play('splash', 0.45 + against * 0.35);
          }

          if (!motorUnlocked && against > 0.2 && curStrength > 0.35 && currentWarnT <= 0) {
            currentWarnT = 4.6;
            onCurrentPush?.();
          }
        } else {
          curPitchOff *= Math.exp(-5 * dt);
          curRollOff *= Math.exp(-5 * dt);
        }

        const velX = fx * speed + curVx;
        const velZ = fz * speed + curVz;
        const nx = pos.x + velX * dt;
        const nz = pos.y + velZ * dt;
        let bumped = false;
        const prevX = pos.x, prevZ = pos.y;
        if (floatable(nx, pos.y)) pos.x = nx; else bumped = true;
        if (floatable(pos.x, nz)) pos.y = nz; else bumped = true;
        // Velocidad real sobre el fondo (con signo respecto a la proa) para el HUD y la estela
        const dMovedX = (pos.x - prevX) / Math.max(dt, 1e-4);
        const dMovedZ = (pos.y - prevZ) / Math.max(dt, 1e-4);
        const projSpeed = dMovedX * fx + dMovedZ * fz;
        netSpeed = Number.isFinite(projSpeed) ? projSpeed : speed;

        if (bumped) { speed *= 0.3; bumpT = 1.1; }
        if (throttle > 0 && Math.abs(speed) > 0.4) {
          oarT += dt;
          if (oarT >= (motorUnlocked ? SAIL.oarEvery * 0.7 : SAIL.oarEvery)) {
            oarT = 0;
            audio.play(motorUnlocked ? 'splash' : 'oar');
          }
        } else oarT = SAIL.oarEvery * 0.6;

        // Proximidad al borde: la aleta del tiburón merodea antes de atacar
        updateSharkDanger(pos.x, pos.y);
        if (sharkCooldown <= 0 && isTooFar(pos.x, pos.y)) {
          sharkCooldown = 6.0;
          sharkDanger = 0;
          onTooFar?.();
        }
      } else {
        netSpeed = 0;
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