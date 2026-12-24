import * as THREE from 'three';
import { TIME, WORLD } from './config.js';

// ---------- Ciclo de día y noche ----------
// De la hora sale TODO: cielo, niebla, color del mar, luces, nubes, faroles,
// estrellas, luna y el haz del faro. Ningún objeto se crea ni se destruye.
// CORRECCIÓN: el día cambia al AMANECER (WORLD.dawn), no al cruzar medianoche.
const smooth = THREE.MathUtils.smoothstep;
const c = (hex) => new THREE.Color(hex);
const PAL = {
  night: {
    zenith: c(0x050a18), mid: c(0x0a1428), horizon: c(0x16233d), fog: c(0x1a2740),
    deep: c(0x04121e), shallow: c(0x0a2a3a), sun: c(0xcfe0ff),
    hemiSky: c(0x2a3a6a), hemiGround: c(0x0a1420), hemiI: 0.55,
    dir: c(0x9bb4ff), dirI: 0.70, cloud: c(0x2a3450), cloudA: 0.45,
    glint: 0.9, lamp: 2.6,
  },
  day: {
    zenith: c(0x1e5fa8), mid: c(0x4a9ad8), horizon: c(0xbfe0f2), fog: c(0xcfe6f2),
    deep: c(0x0a3a52), shallow: c(0x2a8a9a), sun: c(0xfff2d0),
    hemiSky: c(0xcfe8ff), hemiGround: c(0x2a4a3a), hemiI: 1.1,
    dir: c(0xfff4e0), dirI: 2.6, cloud: c(0xf4f8fa), cloudA: 0.85,
    glint: 1.8, lamp: 0.5,
  },
  dusk: {
    zenith: c(0x14213d), mid: c(0xb06a8a), horizon: c(0xff9a5c), fog: c(0xc97a6a),
    deep: c(0x0a2e3e), shallow: c(0x1d6a7a), sun: c(0xffd9a0),
    hemiSky: c(0x7a9ac8), hemiGround: c(0x16222e), hemiI: 1.0,
    dir: c(0xffb070), dirI: 2.4, cloud: c(0xe89a6a), cloudA: 0.8,
    glint: 1.6, lamp: 1.8,
  },
};
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const sunDir = new THREE.Vector3();
const moonDir = new THREE.Vector3();
const lightDir = new THREE.Vector3();

function blendColor(dest, key, dayF, duskF) {
  tmpA.copy(PAL.night[key]).lerp(PAL.day[key], dayF);
  tmpB.copy(PAL.dusk[key]);
  dest.copy(tmpA).lerp(tmpB, duskF);
}
function blendNum(key, dayF, duskF) {
  const a = PAL.night[key] + (PAL.day[key] - PAL.night[key]) * dayF;
  return a + (PAL.dusk[key] - a) * duskF;
}

export class DayNight {
  constructor({ stage, water, onDawn, onBell }) {
    this.stage = stage;
    this.water = water;
    this.onDawn = onDawn;
    this.onBell = onBell;
    this.hour = TIME.startHour;
    this.speed = TIME.speeds[TIME.defaultSpeed];
    this.night = 0;
    this.dayF = 1;
    this.beamAngle = 0;
    this.bellCooldown = 0;
    this.apply();
  }
  setSpeed(key) {
    this.speed = TIME.speeds[key] ?? TIME.speeds[TIME.defaultSpeed];
  }
  setHour(h) {
    // Salto directo (dormir): no dispara el amanecer, lo gestiona modes.js
    this.hour = ((h % 24) + 24) % 24;
    this.apply();
  }
  update(dt) {
    if (this.speed > 0) {
      const prev = this.hour;
      this.hour += this.speed * dt;
      if (this.hour >= 24) this.hour -= 24;
      // El nuevo día nace con la luz, no con el reloj a cero.
      if (prev < WORLD.dawn && this.hour >= WORLD.dawn) this.onDawn?.();
      this.apply();
    }
    this.beamAngle += (Math.PI * 2 / TIME.beamPeriod) * dt;
    if (this.beamAngle > Math.PI * 2) this.beamAngle -= Math.PI * 2;
    this.stage.parts.beam.group.rotation.y = this.beamAngle;
    this.bellCooldown -= dt;
    if (this.night > 0.5 && this.bellCooldown <= 0) {
      const a = Math.abs(Math.atan2(Math.sin(this.beamAngle), Math.cos(this.beamAngle)));
      if (a < 0.06) {
        this.bellCooldown = 5;
        this.onBell?.();
      }
    }
  }
  apply() {
    const { parts } = this.stage;
    const sky = parts.skyUniforms;
    const w = this.water.uniforms;
    const a = ((this.hour - 6) / 24) * Math.PI * 2;
    const e = Math.sin(a);
    const dayF = smooth(e, -0.12, 0.3);
    const duskF = Math.exp(-((e / 0.16) ** 2)) * 0.85;
    const night = 1 - smooth(e, -0.25, 0.05);
    this.dayF = dayF;
    this.night = night;
    blendColor(sky.uZenith.value, 'zenith', dayF, duskF);
    blendColor(sky.uMid.value, 'mid', dayF, duskF);
    blendColor(sky.uHorizon.value, 'horizon', dayF, duskF);
    blendColor(sky.uFogColor.value, 'fog', dayF, duskF);
    blendColor(sky.uSunColor.value, 'sun', dayF, duskF);
    sky.uStars.value = night;
    sky.uNight.value = night;
    sky.uSunDisc.value = smooth(e, -0.06, 0.04);
    sunDir.set(Math.cos(a) * 0.9, e, -0.45).normalize();
    sky.uSunDir.value.copy(sunDir);
    const mh = this.hour < 12 ? this.hour + 24 : this.hour;
    const ma = ((mh - 19) / 12) * Math.PI;
    moonDir.set(Math.cos(ma) * 0.85, 0.10 + Math.sin(ma) * 0.22, -0.62).normalize();
    sky.uMoonDir.value.copy(moonDir);
    this.stage.scene.fog.color.copy(sky.uFogColor.value);
    blendColor(w.uDeep.value, 'deep', dayF, duskF);
    blendColor(w.uShallow.value, 'shallow', dayF, duskF);
    w.uSkyHorizon.value.copy(sky.uHorizon.value);
    w.uSkyZenith.value.copy(sky.uZenith.value);
    w.uFogColor.value.copy(sky.uFogColor.value);
    w.uGlint.value = blendNum('glint', dayF, duskF);
    if (e < 0) lightDir.copy(moonDir);
    else lightDir.copy(sunDir);
    lightDir.y = Math.max(lightDir.y, 0.18);
    lightDir.normalize();
    w.uSunDir.value.copy(lightDir);
    w.uSunColor.value.copy(e < 0 ? PAL.night.sun : sky.uSunColor.value);
    parts.hemi.intensity = blendNum('hemiI', dayF, duskF);
    blendColor(parts.hemi.color, 'hemiSky', dayF, duskF);
    blendColor(parts.hemi.groundColor, 'hemiGround', dayF, duskF);
    // La luz se coloca respecto al centro del área de sombras
    parts.sun.position.copy(lightDir).multiplyScalar(90).add(parts.sun.target.position);
    parts.sun.intensity = blendNum('dirI', dayF, duskF);
    parts.sun.color.copy(e < 0 ? PAL.night.dir : sky.uSunColor.value);
    blendColor(parts.cloudMat.color, 'cloud', dayF, duskF);
    parts.cloudMat.opacity = blendNum('cloudA', dayF, duskF);
    parts.lampLevel.value = blendNum('lamp', dayF, duskF);
    parts.glowPierMat.uniforms.uStrength.value = 0.18 + night * 0.55;
    parts.glowLightMat.uniforms.uStrength.value = 0.14 + night * 0.6;
    parts.beam.mat.uniforms.uOpacity.value = night * 0.16;
    parts.beam.group.visible = night > 0.02;
  }
}