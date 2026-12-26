import * as THREE from 'three';
import { WORLD } from './config.js';

// ---------- Jugador a pie ----------
// Primera persona con pointer lock. El ratón solo mueve la cámara cuando está
// capturado; Esc lo suelta (lo hace el navegador) y el juego avisa con un
// "haz clic para volver". Colisiones: círculos (árboles, postes) y cajas
// (paredes, muebles) resueltas eje a eje, así se desliza por las paredes.
// El suelo sale de la misma función que dibuja la isla: nada de desajustes.

const GRAVITY = 24;
const SENS = 0.0022;
const PITCH_MAX = 1.45;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createPlayer({ camera, canvas, island, audio, onLock }) {
  const pos = new THREE.Vector3(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z);
  const vel = new THREE.Vector2();
  let yaw = WORLD.spawn.yaw, pitch = WORLD.spawn.pitch ?? 0;
  let vy = 0, grounded = true;
  let bob = 0, bobAmp = 0;
  let stepAcc = 0;
  const keys = new Set();
  const isLocked = () => document.pointerLockElement === canvas;

  function collides(x, z) {
    const pr = WORLD.radius;
    for (const c of island.circles) {
      if (c.r > 0 && Math.hypot(x - c.x, z - c.z) < c.r + pr) return true;
    }
    for (const b of island.boxes) {
      if (x > b.x0 - pr && x < b.x1 + pr && z > b.z0 - pr && z < b.z1 + pr) return true;
    }
    if (island.segments) {
      for (const s of island.segments) {
        const vx = s.bx - s.ax, vz = s.bz - s.az;
        const len2 = vx * vx + vz * vz;
        const t = len2 > 0 ? clamp(((x - s.ax) * vx + (z - s.az) * vz) / len2, 0, 1) : 0;
        if (Math.hypot(x - (s.ax + vx * t), z - (s.az + vz * t)) < s.r + pr) return true;
      }
    }
    return false;
  }
  function walkable(x, z) {
    return island.groundAt(x, z) >= WORLD.waterMin && !collides(x, z);
  }
  function syncCamera() {
    camera.position.set(pos.x, pos.y + WORLD.eye + Math.sin(bob) * bobAmp, pos.z);
    camera.rotation.set(pitch, yaw, 0);
  }

  // ---------- Eventos ----------
  document.addEventListener('pointerlockchange', () => {
    if (!isLocked()) keys.clear();
    onLock?.(isLocked());
  });
  document.addEventListener('mousemove', (e) => {
    if (!isLocked()) return;
    yaw -= e.movementX * SENS;
    pitch = clamp(pitch - e.movementY * SENS, -PITCH_MAX, PITCH_MAX);
  });
  window.addEventListener('keydown', (e) => {
    if (!isLocked()) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  const down = (...codes) => codes.some((c) => keys.has(c));

  return {
    get locked() { return isLocked(); },
    pose() { return { x: pos.x, y: pos.y, z: pos.z, yaw, pitch }; },
    setPose(x, y, z, newYaw, newPitch) {
      pos.set(x, y, z);
      yaw = newYaw ?? yaw;
      pitch = clamp(newPitch ?? pitch, -PITCH_MAX, PITCH_MAX);
      vy = 0; vel.set(0, 0); bob = 0; bobAmp = 0; stepAcc = 0;
      syncCamera();
    },
    lock(onFail) {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => onFail?.());
    },
    unlock() {
      if (isLocked()) document.exitPointerLock();
    },
    syncCamera,
    update(dt) {
      // dirección relativa a la mirada (sobre el plano horizontal)
      const f = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
      const r = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
      const run = down('ShiftLeft', 'ShiftRight');
      const speed = run ? WORLD.runSpeed : WORLD.walkSpeed;
      let dx = -Math.sin(yaw) * f + Math.cos(yaw) * r;
      let dz = -Math.cos(yaw) * f - Math.sin(yaw) * r;
      const len = Math.hypot(dx, dz);
      if (len > 0) { dx = (dx / len) * speed; dz = (dz / len) * speed; }
      const k = 1 - Math.exp(-12 * dt);
      vel.x += (dx - vel.x) * k;
      vel.y += (dz - vel.y) * k;

      // mover eje a eje: si uno choca, el otro sigue (deslizar por la pared)
      const beforeX = pos.x, beforeZ = pos.z;
      const nx = pos.x + vel.x * dt;
      if (walkable(nx, pos.z)) pos.x = nx; else vel.x = 0;
      const nz = pos.z + vel.y * dt;
      if (walkable(pos.x, nz)) pos.z = nz; else vel.y = 0;

      // gravedad + suelo (con pegado suave en bajadas para no ir dando saltitos)
      const ground = island.groundAt(pos.x, pos.z);
      vy -= GRAVITY * dt;
      pos.y += vy * dt;
      if (pos.y <= ground || (grounded && pos.y - ground < 0.5)) {
        pos.y = ground; vy = 0; grounded = true;
      } else {
        grounded = false;
      }

      // cabeceo al andar y pasos por distancia recorrida
      const moved = Math.hypot(pos.x - beforeX, pos.z - beforeZ);
      const moving = moved > 0.0005 && grounded;
      bobAmp += ((moving ? 0.032 : 0) - bobAmp) * (1 - Math.exp(-8 * dt));
      if (moving) {
        bob += dt * (run ? 11 : 8);
        stepAcc += moved;
        if (stepAcc >= (run ? 2.5 : 2.1)) {
          stepAcc = 0;
          audio.play('step', island.surfaceAt(pos.x, pos.z));
        }
      } else {
        stepAcc = 0;
      }
      syncCamera();
    },
  };
}