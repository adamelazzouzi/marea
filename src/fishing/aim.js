import * as THREE from 'three';
import { CAST, waveHeight } from '../config.js';
import { DOTS } from './tackle.js';

// ---------- Apuntar y cargar ----------
// La zona la decide el SITIO. Y su `reach` es un TECHO DURO: se busca la
// velocidad de lanzamiento que aterriza justo en la línea de boyas, así que
// ninguna caña puede pasar de su zona. La caña decide cuánto de la zona alcanzas.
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
  // Búsqueda binaria: 18 pasos de aritmética, solo mientras se carga.
  function castSpeed(gear) {
    const zone = getZone();
    const h = _tip.y;
    const rodMax = gear.rod.maxSpeed;
    if (rangeFor(rodMax, h) <= zone.reach) return rodMax;
    let lo = CAST.minSpeed, hi = rodMax;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (rangeFor(mid, h) > zone.reach) hi = mid; else lo = mid;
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
    const vmax = castSpeed(gear);
    const pr = predict(S.power, vmax);
    const zd = distFromCamera(_v);
    const zone = getZone();
    const k = Math.min(1, zd / zone.reach);
    const size = k > 0.66 ? 'piezas grandes' : k > 0.33 ? 'distancia media' : 'piezas pequeñas';
    const zoneLimited = vmax < gear.rod.maxSpeed - 0.01;
    const note = zoneLimited
      ? `🚧 Tope de la zona: ${zone.reach} m · ${size}`
      : `🎣 Tope de tu caña: ${Math.round(rangeFor(vmax, _tip.y))} de ${zone.reach} m · ${size}`;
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