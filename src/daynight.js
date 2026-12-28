import * as THREE from 'three';
import { TIME, WORLD } from './config.js';

// ---------- Ciclo de día y noche ----------
// De la hora y la profundidad abisal sale TODO: cielo, niebla, color del mar,
// luces, nubes, faroles, estrellas, luna y el haz del faro.
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;
const c = (hex) => new THREE.Color(hex);
const PAL = {
  night: {
    zenith: c(0x0b1630), mid: c(0x15284c), horizon: c(0x274066), fog: c(0x283e60),
    deep: c(0x072036), shallow: c(0x12445c), sun: c(0xdcebff),
    hemiSky: c(0x5274b5), hemiGround: c(0x1a2b3f), hemiI: 0.72,
    dir: c(0xc0d6ff), dirI: 0.92, cloud: c(0x405278), cloudA: 0.50,
    glint: 0.86, lamp: 2.35,
  },
  day: {
    zenith: c(0x1e5fa8), mid: c(0x4a9ad8), horizon: c(0xbfe0f2), fog: c(0xcfe6f2),
    deep: c(0x0a3a52), shallow: c(0x2a8a9a), sun: c(0xfff2d0),
    hemiSky: c(0xcfe8ff), hemiGround: c(0x2a4a3a), hemiI: 0.82,
    dir: c(0xfff4e0), dirI: 2.02, cloud: c(0xf4f8fa), cloudA: 0.85,
    glint: 1.18, lamp: 0.35,
  },
  dusk: {
    zenith: c(0x14213d), mid: c(0xb06a8a), horizon: c(0xff9a5c), fog: c(0xc97a6a),
    deep: c(0x0a2e3e), shallow: c(0x1d6a7a), sun: c(0xffd9a0),
    hemiSky: c(0x7a9ac8), hemiGround: c(0x16222e), hemiI: 0.74,
    dir: c(0xffb070), dirI: 1.84, cloud: c(0xe89a6a), cloudA: 0.8,
    glint: 1.08, lamp: 1.48,
  },
};

const ABYSS = {
  zenith: c(0x050816),
  mid: c(0x11102a),
  horizon: c(0x1d2342),
  fog: c(0x131932),
  deep: c(0x040c1e),
  shallow: c(0x11314d),
  hemiSky: c(0x44487e),
  hemiGround: c(0x11172a),
  dir: c(0x949ce0),
  cloud: c(0x242842),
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
    this.abyss = 0;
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
  setAbyss(v) {
    const next = clamp(v, 0, 1);
    if (Math.abs(next - this.abyss) < 0.002) return;
    this.abyss = next;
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
    if (this.stage.parts.beam.optic) this.stage.parts.beam.optic.rotation.y = this.beamAngle;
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
    const { parts, scene } = this.stage;
    const sky = parts.skyUniforms;
    const w = this.water.uniforms;
    const a = ((this.hour - 6) / 24) * Math.PI * 2;
    const e = Math.sin(a);
    const dayF = smooth(e, -0.12, 0.3);
    const duskF = Math.exp(-((e / 0.16) ** 2)) * 0.85;
    const night = 1 - smooth(e, -0.25, 0.05);
    const ab = this.abyss;
    const abTint = ab * (0.76 + night * 0.14);

    this.dayF = dayF;
    this.night = night;

    blendColor(sky.uZenith.value, 'zenith', dayF, duskF);
    blendColor(sky.uMid.value, 'mid', dayF, duskF);
    blendColor(sky.uHorizon.value, 'horizon', dayF, duskF);
    blendColor(sky.uFogColor.value, 'fog', dayF, duskF);
    blendColor(sky.uSunColor.value, 'sun', dayF, duskF);

    if (ab > 0.001) {
      sky.uZenith.value.lerp(ABYSS.zenith, abTint);
      sky.uMid.value.lerp(ABYSS.mid, abTint);
      sky.uHorizon.value.lerp(ABYSS.horizon, abTint);
      sky.uFogColor.value.lerp(ABYSS.fog, abTint);
    }

    sky.uStars.value = night;
    sky.uNight.value = night;
    sky.uSunDisc.value = smooth(e, -0.06, 0.04);
    sky.uAbyss.value = ab;

    sunDir.set(Math.cos(a) * 0.9, e, -0.45).normalize();
    sky.uSunDir.value.copy(sunDir);
    const mh = this.hour < 12 ? this.hour + 24 : this.hour;
    const ma = ((mh - 19) / 12) * Math.PI;
    moonDir.set(Math.cos(ma) * 0.85, 0.10 + Math.sin(ma) * 0.22, -0.62).normalize();
    sky.uMoonDir.value.copy(moonDir);

    scene.fog.color.copy(sky.uFogColor.value);
    scene.fog.near = 95 - ab * 37;
    scene.fog.far = 250 - ab * 65;

    blendColor(w.uDeep.value, 'deep', dayF, duskF);
    blendColor(w.uShallow.value, 'shallow', dayF, duskF);
    if (ab > 0.001) {
      w.uDeep.value.lerp(ABYSS.deep, abTint);
      w.uShallow.value.lerp(ABYSS.shallow, ab * 0.82);
    }
    w.uAbyss.value = ab;
    w.uNight.value = night;
    w.uSkyHorizon.value.copy(sky.uHorizon.value);
    w.uSkyZenith.value.copy(sky.uZenith.value);
    w.uFogColor.value.copy(sky.uFogColor.value);
    w.uGlint.value = blendNum('glint', dayF, duskF) * (1 - ab * 0.55);

    if (e < 0) lightDir.copy(moonDir);
    else lightDir.copy(sunDir);
    lightDir.y = Math.max(lightDir.y, 0.18);
    lightDir.normalize();
    w.uSunDir.value.copy(lightDir);
    w.uSunColor.value.copy(e < 0 ? PAL.night.sun : sky.uSunColor.value);
    if (ab > 0.001) w.uSunColor.value.lerp(ABYSS.dir, ab * 0.5);

    parts.hemi.intensity = blendNum('hemiI', dayF, duskF) * (1 - ab * 0.36);
    blendColor(parts.hemi.color, 'hemiSky', dayF, duskF);
    blendColor(parts.hemi.groundColor, 'hemiGround', dayF, duskF);
    if (ab > 0.001) {
      parts.hemi.color.lerp(ABYSS.hemiSky, ab * 0.78);
      parts.hemi.groundColor.lerp(ABYSS.hemiGround, ab * 0.82);
    }

    parts.sun.position.copy(lightDir).multiplyScalar(90).add(parts.sun.target.position);
    parts.sun.intensity = blendNum('dirI', dayF, duskF) * (1 - ab * 0.52);
    parts.sun.color.copy(e < 0 ? PAL.night.dir : sky.uSunColor.value);
    if (ab > 0.001) parts.sun.color.lerp(ABYSS.dir, ab * 0.6);

    blendColor(parts.cloudMat.color, 'cloud', dayF, duskF);
    if (ab > 0.001) parts.cloudMat.color.lerp(ABYSS.cloud, abTint);
    parts.cloudMat.emissive.copy(parts.cloudMat.color);
    parts.cloudMat.opacity = blendNum('cloudA', dayF, duskF) * (1 - ab * 0.45);

    parts.lampLevel.value = blendNum('lamp', dayF, duskF);
    parts.glowPierMat.uniforms.uStrength.value = 0.12 + night * 0.34;
    parts.glowLightMat.uniforms.uStrength.value = 0.10 + night * 0.38;
    parts.beam.mat.uniforms.uOpacity.value = night * 0.11;
    parts.beam.group.visible = night > 0.02;
  }
}