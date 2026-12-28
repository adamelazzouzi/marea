import * as THREE from 'three';
import { WORLD } from './config.js';

// ---------- Lámpara del farero (tecla L) ----------
// Un solo sistema con 6 comportamientos según dónde estés:
// - walk:        farol de mano visible junto a la cámara (luz cálida portátil)
// - sail:        foco de proa náutico (haz largo + estela sobre las olas)
// - fishChair:   farol del muelle enfocado a la boya (+12% picada nocturna)
// - fishBoat:    lámpara de candil turquesa (+22% picada nocturna en mar abierto)
// - fishAbyss:   candil abisal violeta-cian (+28% picada nocturna en El Abismo)
// - fishCave:    candil dorado sobre la poza del Rey
//
// OPTIMIZACIÓN: comparte UN PointLight y UN SpotLight, y proyecta la luz sobre
// el mar directamente en el shader de water.js (cero cortes por olas).

function createHandLantern(camera) {
  const group = new THREE.Group();
  const iron = new THREE.MeshBasicMaterial({ color: 0x26292e });
  const brass = new THREE.MeshBasicMaterial({ color: 0xb99447 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xffd185 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.03, 6), brass);
  base.position.y = -0.09;
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.02, 6), iron);
  pan.position.y = -0.068;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.06, 6), iron);
  cap.position.y = 0.09;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.018, 6), brass);
  rim.position.y = 0.06;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 5, 10, Math.PI), brass);
  handle.position.y = 0.12;

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 4), iron);
    bar.position.set(Math.cos(a) * 0.054, -0.005, Math.sin(a) * 0.054);
    group.add(bar);
  }

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 6), glassMat);
  glass.position.y = -0.005;

  group.add(base, pan, cap, rim, handle, glass);
  group.position.set(0.36, -0.26, -0.56);
  group.rotation.y = -0.2;
  group.visible = false;
  camera.add(group);
  return { group, glassMat };
}

export function createLampSystem(app) {
  const { scene, camera, boat } = app.stage;
  const hand = createHandLantern(camera);
  const waterU = app.water?.uniforms ?? null;

  const fillLight = new THREE.PointLight(0xffbe68, 0, 28, 1.4);
  const beamLight = new THREE.SpotLight(0xffe0a8, 0, 56, 0.72, 0.65, 0.85);
  scene.add(fillLight, beamLight, beamLight.target);

  const bowLamp = boat.userData.bowLamp ?? null;
  const bowBeam = boat.userData.bowBeam ?? null;
  const candilLamp = boat.userData.candilLamp ?? null;
  const sternLamp = boat.userData.lamp ?? null;

  const _dir = new THREE.Vector3();
  const _bowWorld = new THREE.Vector3();
  const _bowLocal = new THREE.Vector3(0, 0.72, -1.52);
  const _candilWorld = new THREE.Vector3();
  const _candilLocal = new THREE.Vector3(-0.60, 0.49, -0.72);
  const _prevCam = new THREE.Vector3();
  const _poolColor = new THREE.Color();
  let bobPhase = 0;
  let bobAmp = 0;

  const modeLabel = () => {
    if (app.mode === 'walk') return 'walk';
    if (app.mode === 'sail') return 'sail';
    if (app.mode === 'fish') {
      if (app.spot === 'cave') return 'fishCave';
      if (app.spot === 'abyss') return 'fishAbyss';
      if (app.spot === 'boat') return 'fishBoat';
      return 'fishChair';
    }
    return 'off';
  };

  function toggle() {
    if (!app.started || app.overlaysOpen() || app.cinema.busy) return;
    if (app.mode !== 'walk' && app.mode !== 'sail' && app.mode !== 'fish') return;
    app.lampOn = !app.lampOn;
    app.audio.play(app.lampOn ? 'ok' : 'ui');
    const on = app.lampOn;
    const m = modeLabel();
    const msg = {
      walk: on ? '🏮 Farol de mano encendido' : 'Farol de mano apagado',
      sail: on ? '🔦 Foco de proa encendido' : 'Foco de proa apagado',
      fishChair: on ? '🪔 Farol del muelle encendido · atrae picadas (+12% de noche)' : 'Farol del muelle apagado',
      fishBoat: on ? '💡 Lámpara de candil encendida · atrae peces (+22% de noche)' : 'Lámpara de candil apagada',
      fishAbyss: on ? '🔮 Candil abisal encendido · atrae especies de la fosa (+28% de noche)' : 'Candil abisal apagado',
      fishCave: on ? '👑 Candil dorado encendido · ilumina la poza del Rey' : 'Candil dorado apagado',
    }[m];
    if (msg) app.ui.toast(msg, on ? 'normal' : 'warn');
  }

  function clearLights() {
    hand.group.visible = false;
    if (waterU) waterU.uLampGeom.value.w = 0;
    fillLight.intensity = 0;
    beamLight.intensity = 0;
    if (bowBeam) bowBeam.visible = false;
    if (bowLamp) bowLamp.material.emissiveIntensity = 0;
    if (candilLamp) candilLamp.material.emissiveIntensity = 0;
  }

  function update(dt, t, night) {
    if (!app.started || !app.lampOn) {
      clearLights();
      _prevCam.copy(camera.position);
      return;
    }

    const m = modeLabel();
    const flicker = 1 + Math.sin(t * 9.8) * 0.05 + Math.sin(t * 21.7) * 0.025;
    // En la penumbra abisal y dentro de la cueva la lámpara luce fuerte incluso de día
    const gloom = m === 'fishCave'
      ? Math.max(night, 0.85)
      : Math.max(night, (app.daynight?.abyss ?? 0) * 0.82);
    const power = 0.42 + gloom * 0.58;

    if (m === 'walk') {
      const moved = Math.hypot(camera.position.x - _prevCam.x, camera.position.z - _prevCam.z);
      _prevCam.copy(camera.position);
      const wantBob = moved > 0.002 ? 1 : 0;
      bobAmp += (wantBob - bobAmp) * (1 - Math.exp(-8 * dt));
      bobPhase += dt * (moved > 0.05 ? 9.5 : 6.0);
      hand.group.visible = true;
      hand.group.position.set(
        0.36 + Math.sin(bobPhase * 0.5) * 0.012 * bobAmp,
        -0.26 + Math.abs(Math.sin(bobPhase)) * 0.016 * bobAmp + Math.sin(t * 1.8) * 0.004,
        -0.56
      );
      hand.group.rotation.z = Math.sin(bobPhase * 0.5) * 0.05 * bobAmp;

      camera.getWorldDirection(_dir);
      fillLight.color.setHex(0xffc978);
      fillLight.distance = 28;
      fillLight.position.set(
        camera.position.x + _dir.x * 0.5,
        camera.position.y - 0.15,
        camera.position.z + _dir.z * 0.5
      );
      fillLight.intensity = 4.2 * power * flicker;

      beamLight.color.setHex(0xffdc9c);
      beamLight.distance = 36;
      beamLight.angle = 0.78;
      beamLight.penumbra = 0.72;
      beamLight.position.copy(fillLight.position);
      beamLight.target.position.set(
        camera.position.x + _dir.x * 10,
        camera.position.y - 1.0 + _dir.y * 6,
        camera.position.z + _dir.z * 10
      );
      beamLight.intensity = 3.8 * power * flicker;

      if (waterU) waterU.uLampGeom.value.w = 0;
      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;
      return;
    }

    hand.group.visible = false;

    if (m === 'sail') {
      const pose = app.boat.pose();
      const fx = -Math.sin(pose.heading), fz = -Math.cos(pose.heading);
      boat.updateMatrixWorld();
      _bowWorld.copy(_bowLocal).applyMatrix4(boat.matrixWorld);

      fillLight.color.setHex(0xffcc82);
      fillLight.distance = 16;
      fillLight.position.set(pose.x, boat.position.y + 1.0, pose.z);
      fillLight.intensity = 1.75 * power * flicker;

      beamLight.color.setHex(0xffe6b0);
      beamLight.distance = 58;
      beamLight.angle = 0.72;
      beamLight.penumbra = 0.65;
      beamLight.position.copy(_bowWorld);
      beamLight.target.position.set(_bowWorld.x + fx * 22, -0.35, _bowWorld.z + fz * 22);
      beamLight.intensity = 5.8 * power;

      if (bowLamp) bowLamp.material.emissiveIntensity = 1.45 + gloom * 1.25;
      if (bowBeam) {
        bowBeam.visible = true;
        bowBeam.material.uniforms.uOpacity.value = 0.045 + gloom * 0.14;
      }
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;
      if (sternLamp) sternLamp.material.emissiveIntensity = Math.max(sternLamp.material.emissiveIntensity, 1.3 + gloom * 1.25);

      if (waterU) {
        waterU.uLampPos.value.set(_bowWorld.x - fx, _bowWorld.z - fz);
        waterU.uLampDir.value.set(fx, fz);
        waterU.uLampGeom.value.set(32.0, 17.0, 1, 0.16 + gloom * 0.36);
        waterU.uLampColor.value.copy(_poolColor.setHex(0xffe4aa));
      }
      return;
    }

    if (m === 'fishChair') {
      const lure = app.fishing.lure;
      const tx = lure ? THREE.MathUtils.clamp(lure.x, WORLD.seat.x - 10, WORLD.seat.x + 10) : WORLD.seat.x;
      const tz = lure ? THREE.MathUtils.clamp(lure.z, WORLD.seat.z - 18, WORLD.seat.z - 2.5) : WORLD.seat.z - 6.0;

      fillLight.color.setHex(0xffc978);
      fillLight.distance = 22;
      fillLight.position.set(WORLD.seat.x - 0.85, WORLD.seat.y + 0.15, WORLD.seat.z - 0.9);
      fillLight.intensity = 3.2 * power * flicker;

      beamLight.color.setHex(0xffd288);
      beamLight.distance = 38;
      beamLight.angle = 0.78;
      beamLight.penumbra = 0.74;
      beamLight.position.set(WORLD.seat.x - 0.9, WORLD.seat.y + 0.55, WORLD.seat.z - 1.1);
      beamLight.target.position.set(tx, 0, tz);
      beamLight.intensity = 3.6 * power * flicker;

      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;

      if (waterU) {
        const radius = lure ? 6.75 : 8.0;
        waterU.uLampPos.value.set(tx, tz);
        waterU.uLampGeom.value.set(radius, 0, 0, (0.14 + night * 0.30) * flicker);
        waterU.uLampColor.value.copy(_poolColor.setHex(0xffc470));
      }
      return;
    }

    if (m === 'fishBoat' || m === 'fishAbyss' || m === 'fishCave') {
      const cave = m === 'fishCave';
      const abyss = m === 'fishAbyss';
      const pose = app.boat.pose();
      const fx = -Math.sin(pose.heading), fz = -Math.cos(pose.heading);
      boat.updateMatrixWorld();
      _candilWorld.copy(_candilLocal).applyMatrix4(boat.matrixWorld);

      const lure = app.fishing.lure;
      const baseX = cave && WORLD.cavePool ? WORLD.cavePool.x : pose.x + fx * 3.8;
      const baseZ = cave && WORLD.cavePool ? WORLD.cavePool.z : pose.z + fz * 3.8;
      const tx = lure ? THREE.MathUtils.lerp(baseX, lure.x, 0.55) : baseX;
      const tz = lure ? THREE.MathUtils.lerp(baseZ, lure.z, 0.55) : baseZ;

      fillLight.color.setHex(cave ? 0xffd268 : abyss ? 0xb46aff : 0x52e6d6);
      fillLight.distance = cave ? 28 : abyss ? 26 : 22;
      fillLight.position.set(_candilWorld.x, _candilWorld.y + 0.28, _candilWorld.z);
      fillLight.intensity = (cave ? 4.0 : abyss ? 3.8 : 3.2) * power * flicker;

      beamLight.color.setHex(cave ? 0xffdc80 : abyss ? 0x9e84ff : 0x46e6d4);
      beamLight.distance = cave ? 48 : abyss ? 44 : 38;
      beamLight.angle = 0.95;
      beamLight.penumbra = 0.74;
      beamLight.position.set(_candilWorld.x, _candilWorld.y + 0.55, _candilWorld.z);
      beamLight.target.position.set(tx, -0.2, tz);
      beamLight.intensity = (cave ? 4.6 : abyss ? 4.4 : 3.6) * power * flicker;

      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) {
        candilLamp.material.emissive.setHex(cave ? 0xffd54a : abyss ? 0xc468ff : 0x46e6d4);
        candilLamp.material.emissiveIntensity = 1.65 + gloom * 1.2;
      }

      if (waterU) {
        const radius = lure
          ? (cave ? 9.75 : abyss ? 9.25 : 8.5)
          : (cave ? 11.0 : abyss ? 10.5 : 9.5);
        waterU.uLampPos.value.set(tx, tz);
        waterU.uLampGeom.value.set(radius, 0, 0, ((cave ? 0.18 : abyss ? 0.16 : 0.14) + gloom * (cave ? 0.36 : abyss ? 0.38 : 0.34)) * flicker);
        waterU.uLampColor.value.copy(_poolColor.setHex(cave ? 0xffd54a : abyss ? 0xb46aff : 0x46e6d4));
      }
    }
  }

  return { toggle, update };
}