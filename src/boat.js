import * as THREE from 'three';
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, LANE_ABYSS_COUNT, waveHeight } from './config.js';

// ---------- La barca del farero ----------
// Tres estados: amarrada, navegando y fondeada. La barca es la DUEÑA de su
// transform; cuando vas dentro, la cámara se cuelga de su pose cada frame.
// El casco vive dentro de un CANAL (distancia a la polilínea LANE).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Las rocas del faro son malla decorativa sin terreno: colisión explícita.
const ROCKS = [
  { x: -24, z: -30, r: 3.6 },
  { x: -21, z: -27, r: 2.8 },
  { x: -27, z: -33, r: 3.2 },
];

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

export function createBoatController({ boat, island, audio }) {
  const pos = new THREE.Vector2(WORLD.mooring.x, WORLD.mooring.z);
  let heading = WORLD.mooring.heading;
  let speed = 0;
  let state = 'moored';
  let unlocked = false;
  let abyssUnlocked = false;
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

  function floatable(x, z) {
    const maxCount = isCaveOpen() ? LANE.length : abyssUnlocked ? LANE_ABYSS_COUNT : LANE_SEA_COUNT;
    if (laneDistance(x, z, maxCount) > SAIL.laneHalf) return false;
    if (Math.hypot(x - WORLD.mooring.x, z - WORLD.mooring.z) > SAIL.bounds) return false;
    const h = SAIL.hull;
    if (island.groundAt(x, z) > SAIL.minDepth) return false;
    if (island.groundAt(x + h, z) > SAIL.minDepth) return false;
    if (island.groundAt(x - h, z) > SAIL.minDepth) return false;
    if (island.groundAt(x, z + h) > SAIL.minDepth) return false;
    if (island.groundAt(x, z - h) > SAIL.minDepth) return false;
    for (const r of ROCKS) if (Math.hypot(x - r.x, z - r.z) < r.r + h) return false;
    return true;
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
    get caveUnlocked() { return caveUnlocked; },
    get caveSealed() { return caveSealed; },
    get caveOpen() { return isCaveOpen(); },
    get target() { return target; },
    get sailing() { return state === 'sailing'; },
    get anchored() { return state === 'anchored'; },
    get speed() { return speed; },
    get roll() { return tiltRoll; },
    get bumped() { return bumpT > 0; },
    seatPose,
    setUnlocked(v) { unlocked = !!v; },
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
        ? ['cave', 'abyss', 'sea', 'pier']
        : abyssUnlocked
          ? ['abyss', 'sea', 'pier']
          : ['sea', 'pier'];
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
      if (target === 'abyss' && abyssUnlocked) {
        return {
          target: 'abyss',
          label: '🕳 El Abismo',
          dist: Math.hypot(WORLD.abyssSpot.x - pos.x, WORLD.abyssSpot.z - pos.y),
          bearing: bearingTo(WORLD.abyssSpot.x, WORLD.abyssSpot.z),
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
      keys.clear();
    },
    // Volver al timón. NO borra las teclas: si vienes remando, sigues remando.
    board() {
      state = 'sailing';
      speed = 0;
    },
    anchor(spot = 'boat') {
      state = 'anchored';
      if (spot === 'cave' && isCaveOpen()) {
        pos.set(WORLD.cavePool.x, WORLD.cavePool.z);
        heading = Math.atan2(
          -(WORLD.cavePool.x - WORLD.caveSpot.x),
          -(WORLD.cavePool.z - WORLD.caveSpot.z)
        );
      } else if (spot === 'abyss' && abyssUnlocked) {
        pos.set(WORLD.abyssSpot.x, WORLD.abyssSpot.z);
        heading = Math.atan2(
          -(WORLD.abyssSpot.x - WORLD.seaSpot.x),
          -(WORLD.abyssSpot.z - WORLD.seaSpot.z)
        );
      } else {
        pos.set(WORLD.seaSpot.x, WORLD.seaSpot.z);
        heading = Math.atan2(
          -(WORLD.seaSpot.x - WORLD.mooring.x),
          -(WORLD.seaSpot.z - WORLD.mooring.z)
        );
      }
      speed = 0;
      keys.clear();
    },
    nearCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z) <= WORLD.seaSpot.r; },
    nearAbyss() { return abyssUnlocked && Math.hypot(pos.x - WORLD.abyssSpot.x, pos.y - WORLD.abyssSpot.z) <= WORLD.abyssSpot.r; },
    nearCave() { return isCaveOpen() && Math.hypot(pos.x - WORLD.cavePool.x, pos.y - WORLD.cavePool.z) <= WORLD.cavePool.r; },
    nearMooring() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z) <= WORLD.mooring.sailR; },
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
      if (active) {
        const throttle = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
        const steer = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
        rowing = throttle;
        if (throttle > 0) speed += SAIL.accel * dt;
        else if (throttle < 0) speed += SAIL.reverse * throttle * dt;
        speed -= speed * SAIL.drag * dt;
        speed = clamp(speed, -SAIL.maxReverse, SAIL.maxSpeed);
        if (Math.abs(speed) < 0.02) speed = 0;
        // Giro vivo: muerde incluso casi parado, y se invierte marcha atrás.
        const ratio = Math.min(1, Math.abs(speed) / SAIL.maxSpeed);
        const grip = SAIL.gripMin + (1 - SAIL.gripMin) * ratio;
        heading -= steer * SAIL.turn * grip * dt * (speed < -0.1 ? -1 : 1);
        const fx = -Math.sin(heading), fz = -Math.cos(heading);
        const nx = pos.x + fx * speed * dt;
        const nz = pos.y + fz * speed * dt;
        let bumped = false;
        if (floatable(nx, pos.y)) pos.x = nx; else bumped = true;
        if (floatable(pos.x, nz)) pos.y = nz; else bumped = true;
        if (bumped) { speed *= 0.3; bumpT = 1.1; }
        if (throttle > 0 && Math.abs(speed) > 0.4) {
          oarT += dt;
          if (oarT >= SAIL.oarEvery) { oarT = 0; audio.play('step', 'wood'); }
        } else oarT = SAIL.oarEvery * 0.6;
      }

      // Animación suave de los remos al impulsar la barca
      if (oars) {
        const wantAmp = rowing !== 0 ? 1 : 0;
        oarAmp += (wantAmp - oarAmp) * (1 - Math.exp(-6 * dt));
        if (rowing !== 0) oarPhase += dt * (rowing > 0 ? 4.4 : -3.6);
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
        // Al descongelar, el casco alcanza la ola poco a poco en vez de saltar
        if (resumed) { settle = before - hullY; resumed = false; }
        settle *= Math.exp(-3 * dt);
        hullY += settle;
        boat.position.y = hullY;
      }
      if (lamp) lamp.material.emissiveIntensity = unlocked ? lampLevel * 0.9 : 0;
    },
  };
}