import * as THREE from 'three';
import { WORLD, SAIL, LANE, waveHeight } from './config.js';

// ---------- La barca del farero ----------
// Tres estados: amarrada, navegando y fondeada. La barca es la DUEÑA de su
// transform; cuando vas dentro, la cámara se cuelga de su pose cada frame.
// CORRECCIÓN: el casco vive dentro de un CANAL (distancia a la polilínea LANE).
// No es un empujón: es una restricción, así que salirse del mapa es imposible.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function makeHalo(colorHex, size) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(colorHex) }, uStrength: { value: 0.5 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  m.renderOrder = 6;
  m.visible = false;
  return m;
}

// Las rocas del faro son malla decorativa sin terreno: colisión explícita.
const ROCKS = [
  { x: -24, z: -30, r: 3.6 },
  { x: -21, z: -27, r: 2.8 },
  { x: -27, z: -33, r: 3.2 },
];

function laneDistance(x, z) {
  let best = Infinity;
  for (let i = 0; i < LANE.length - 1; i++) {
    const a = LANE[i], b = LANE[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    if (d < best) best = d;
  }
  return best;
}

export function createBoatController({ scene, boat, island, audio, camera }) {
  const pos = new THREE.Vector2(WORLD.mooring.x, WORLD.mooring.z);
  let heading = WORLD.mooring.heading;
  let speed = 0;
  let state = 'moored';
  let unlocked = false;
  let frozen = false;
  let oarT = 0;
  let bumpT = 0;
  let tiltPitch = 0, tiltRoll = 0, hullY = 0;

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

  // ---------- Marcadores ----------
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(WORLD.seaSpot.r - 0.42, WORLD.seaSpot.r, 72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x5fd0ff, transparent: true, opacity: 0.55,
      depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    })
  );
  ring.position.set(WORLD.seaSpot.x, 0.34, WORLD.seaSpot.z);
  ring.renderOrder = 2;
  ring.visible = false;
  scene.add(ring);
  const spotHalo = makeHalo(0x5fd0ff, 3.2);
  spotHalo.position.set(WORLD.seaSpot.x, 2.2, WORLD.seaSpot.z);
  scene.add(spotHalo);
  const pierHalo = makeHalo(0xffd54a, 2.4);
  pierHalo.position.set(WORLD.mooring.x, 1.9, WORLD.mooring.z);
  scene.add(pierHalo);

  const lamp = boat.userData.lamp ?? null;
  boat.rotation.order = 'YXZ';

  function floatable(x, z) {
    if (laneDistance(x, z) > SAIL.laneHalf) return false;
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
    get sailing() { return state === 'sailing'; },
    get anchored() { return state === 'anchored'; },
    get speed() { return speed; },
    get roll() { return tiltRoll; },
    get bumped() { return bumpT > 0; },
    seatPose,
    setUnlocked(v) {
      unlocked = !!v;
      ring.visible = unlocked;
    },
    freeze(v) { frozen = !!v; },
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
    anchor() {
      state = 'anchored';
      pos.set(WORLD.seaSpot.x, WORLD.seaSpot.z);
      heading = Math.atan2(
        -(WORLD.seaSpot.x - WORLD.mooring.x),
        -(WORLD.seaSpot.z - WORLD.mooring.z)
      );
      speed = 0;
      keys.clear();
    },
    nearCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z) <= WORLD.seaSpot.r; },
    nearMooring() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z) <= WORLD.mooring.sailR; },
    nearMooringFrom(p) { return Math.hypot(p.x - WORLD.mooring.x, p.z - WORLD.mooring.z) <= WORLD.mooring.r; },
    distToCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z); },
    distToPier() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z); },
    bearingToCircle() {
      const dx = WORLD.seaSpot.x - pos.x, dz = WORLD.seaSpot.z - pos.y;
      const want = Math.atan2(-dx, -dz);
      let d = want - heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    },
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
      if (bumpT > 0) bumpT -= dt;
      if (active) {
        const throttle = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
        const steer = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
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
      if (!frozen) applyTransform(t);
      if (lamp) lamp.material.emissiveIntensity = unlocked ? lampLevel * 0.85 : 0;
      const guiding = mode === 'sail';
      spotHalo.visible = guiding;
      pierHalo.visible = guiding;
      if (guiding) {
        spotHalo.lookAt(camera.position);
        pierHalo.lookAt(camera.position);
        spotHalo.material.uniforms.uStrength.value = 0.34 + 0.16 * Math.sin(t * 1.9);
        pierHalo.material.uniforms.uStrength.value = 0.26 + 0.12 * Math.sin(t * 1.5 + 1);
        spotHalo.position.y = 2.2 + Math.sin(t * 1.3) * 0.14;
      }
      if (ring.visible) {
        ring.material.opacity = 0.42 + 0.16 * Math.sin(t * 1.1);
        ring.rotation.y = t * 0.05;
      }
    },
  };
}