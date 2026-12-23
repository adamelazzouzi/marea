import * as THREE from 'three';
import { CAST, RODS, waveHeight } from '../config.js';
import { DOTS } from './tackle.js';

// ---------- Apuntar y cargar ----------
// El alcance real es el menor entre el techo de la zona y el de la caña.
// Se busca la velocidad de lanzamiento que aterriza justo en ese límite.
const REACH = [15, 24, 27, 29, 32, 34];   // metros por nivel de caña
RODS.forEach((r, i) => { r.maxDist = REACH[i]; });   // tienda y cuaderno leen de aquí
const MAX_SPEED = 30;

export function createAim({ S, camera, ui, tackle, getZone }) {
  const { ring, dots, dotArr, dotGeo } = tackle;
  const { _tip, _dir } = S;
  const _v = new THREE.Vector3();

  function rangeFor(v, h) {
    const vx = v * Math.cos(CAST.angle);
    const vy = v * Math.sin(CAST.angle);
    const tf = (vy + Math.sqrt(vy * vy + 2 * CAST.gravity * Math.max(h, 0.1))) / CAST.gravity;
    return vx * tf;
  }
  // Búsqueda binaria: aritmética barata, solo mientras se carga.
  function castSpeed(gear) {
    const goal = Math.min(getZone().reach, gear.rod.maxDist);
    let lo = CAST.minSpeed, hi = MAX_SPEED;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (rangeFor(mid, _tip.y) > goal) hi = mid; else lo = mid;
    }
    return lo;
  }
  function predict(p, maxSpeed) {
    const v = CAST.minSpeed + (maxSpeed - CAST.minSpeed) * p;
    const vx = v * Math.cos(CAST.angle);
    const vy = v * Math.sin(CAST.angle);
    const tf = (vy + Math.sqrt(vy * vy + 2 * CAST.gravity * Math.max(_tip.y, 0.1))) / CAST.gravity;
    camera.getWorldDirection(_dir);
    _dir.y = 0;
    _dir.normalize();
    const dist = vx * tf;
    _v.copy(_tip).addScaledVector(_dir, dist);
    _v.y = 0;
    return { dist, vx, vy, tf };
  }
  function distFromCamera(p) {
    return Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
  }
  function updateCharge(dt, t, gear) {
    S.power += (S.chargeDir * dt) / CAST.chargeTime;
    if (S.power >= 1) { S.power = 1; S.chargeDir = -1; }
    if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
    ui.setPower(S.power);
    const pr = predict(S.power, castSpeed(gear));
    const zd = distFromCamera(_v);
    const zone = getZone();
    const k = Math.min(1, zd / zone.reach);
    const size = k > 0.66 ? 'piezas grandes' : k > 0.33 ? 'distancia media' : 'piezas pequeñas';
    const note = gear.rod.maxDist >= zone.reach
      ? `🚧 Tope de la zona: ${zone.reach} m · ${size}`
      : `🎣 Tope de tu caña: ${gear.rod.maxDist} de ${zone.reach} m · ${size}`;
    ui.setZone(zone, zd, note);
    ring.visible = true;
    ring.position.set(_v.x, waveHeight(_v.x, _v.z, t) + 0.04, _v.z);
    ring.material.color.set(zone.color);
    ring.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
    for (let i = 0; i < DOTS; i++) {
      const s = i / (DOTS - 1);
      const ts = pr.tf * s;
      dotArr[i * 3] = _tip.x + _dir.x * pr.vx * ts;
      dotArr[i * 3 + 1] = _tip.y + pr.vy * ts - 0.5 * CAST.gravity * ts * ts;
      dotArr[i * 3 + 2] = _tip.z + _dir.z * pr.vx * ts;
    }
    dotGeo.attributes.position.needsUpdate = true;
    dots.visible = true;
  }
  return { predict, distFromCamera, updateCharge, castSpeed };
}