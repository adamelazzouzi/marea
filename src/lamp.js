import * as THREE from 'three';
import { WORLD, WAVES } from './config.js';

// ---------- Lámpara del farero (tecla L) ----------
// Un solo sistema con 6 comportamientos según dónde estés:
// - walk:        farol de mano visible junto a la cámara (luz cálida portátil)
// - sail:        foco de proa náutico (haz largo + estela sobre las olas)
// - fishChair:   farol del muelle enfocado a la boya (+12% picada nocturna)
// - fishBoat:    lámpara de candil turquesa (+22% picada nocturna en mar abierto)
// - fishAbyss:   candil abisal violeta-cian (+28% picada nocturna en El Abismo)
// - fishCave:    candil dorado sobre la poza del Rey
//
// OPTIMIZACIÓN: comparte UN PointLight, UN SpotLight y UNA malla de brillo sobre
// el agua (que sigue WAVES exactamente) para no añadir coste extra por modo.

const WAVE_GLSL = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};`
).join('\n');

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

function createWaterPool(scene) {
  const geo = new THREE.PlaneGeometry(1, 1, 16, 16);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xffdfa0) },
    uStrength: { value: 0 },
    uShape: { value: 0 }, // 0 = halo redondo, 1 = haz cónico de proa
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz;
        float h = 0.0;
        ${WAVE_GLSL}
        w.y = h + 0.09;
        vUv = uv;
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uShape;
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vP;
      void main() {
        if (uStrength <= 0.003) discard;
        float shimmer = 0.86 + 0.14 * sin(vP.x * 2.4 + uTime * 2.1) * cos(vP.y * 2.2 - uTime * 1.6);
        float a = 0.0;
        if (uShape > 0.5) {
          float along = vUv.y;
          float width = mix(0.14, 0.48, along);
          float side = abs(vUv.x - 0.5) / width;
          float mask = (1.0 - smoothstep(0.35, 1.0, side))
            * smoothstep(0.0, 0.10, along)
            * pow(1.0 - along, 1.2);
          a = mask * uStrength * shimmer;
        } else {
          float d = length(vUv - 0.5) * 2.0;
          a = pow(max(1.0 - d, 0.0), 1.65) * uStrength * shimmer;
        }
        if (a <= 0.003) discard;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, uniforms };
}

export function createLampSystem(app) {
  const { scene, camera, boat } = app.stage;
  const hand = createHandLantern(camera);
  const pool = createWaterPool(scene);

  const fillLight = new THREE.PointLight(0xffbe68, 0, 18, 2);
  const beamLight = new THREE.SpotLight(0xffe0a8, 0, 32, 0.55, 0.6, 1.05);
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
    pool.mesh.visible = false;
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
    const power = 0.28 + gloom * 0.72;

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
      fillLight.color.setHex(0xffbe68);
      fillLight.distance = 16;
      fillLight.position.set(
        camera.position.x + _dir.x * 0.5,
        camera.position.y - 0.15,
        camera.position.z + _dir.z * 0.5
      );
      fillLight.intensity = 2.6 * power * flicker;

      beamLight.color.setHex(0xffd28c);
      beamLight.distance = 22;
      beamLight.angle = 0.62;
      beamLight.penumbra = 0.68;
      beamLight.position.copy(fillLight.position);
      beamLight.target.position.set(
        camera.position.x + _dir.x * 8,
        camera.position.y - 1.2 + _dir.y * 5,
        camera.position.z + _dir.z * 8
      );
      beamLight.intensity = 2.2 * power * flicker;

      pool.mesh.visible = false;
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
      fillLight.distance = 8;
      fillLight.position.set(pose.x, boat.position.y + 0.95, pose.z);
      fillLight.intensity = 0.95 * power * flicker;

      beamLight.color.setHex(0xffe0a3);
      beamLight.distance = 38;
      beamLight.angle = 0.58;
      beamLight.penumbra = 0.62;
      beamLight.position.copy(_bowWorld);
      beamLight.target.position.set(_bowWorld.x + fx * 18, -0.4, _bowWorld.z + fz * 18);
      beamLight.intensity = 4.6 * power;

      if (bowLamp) bowLamp.material.emissiveIntensity = 1.6 + gloom * 1.4;
      if (bowBeam) {
        bowBeam.visible = true;
        bowBeam.material.uniforms.uOpacity.value = 0.04 + gloom * 0.14;
      }
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;
      if (sternLamp) sternLamp.material.emissiveIntensity = Math.max(sternLamp.material.emissiveIntensity, 1.4 + gloom * 1.6);

      pool.mesh.visible = true;
      pool.mesh.position.set(_bowWorld.x + fx * 11.5, 0, _bowWorld.z + fz * 11.5);
      pool.mesh.rotation.y = pose.heading;
      pool.mesh.scale.set(12.5, 1, 23.0);
      pool.uniforms.uTime.value = t;
      pool.uniforms.uShape.value = 1;
      pool.uniforms.uColor.value.copy(_poolColor.setHex(0xffdfa0));
      pool.uniforms.uStrength.value = (0.14 + gloom * 0.42);
      return;
    }

    if (m === 'fishChair') {
      const lure = app.fishing.lure;
      const tx = lure ? THREE.MathUtils.clamp(lure.x, WORLD.seat.x - 10, WORLD.seat.x + 10) : WORLD.seat.x;
      const tz = lure ? THREE.MathUtils.clamp(lure.z, WORLD.seat.z - 18, WORLD.seat.z - 2.5) : WORLD.seat.z - 6.0;

      fillLight.color.setHex(0xffbe68);
      fillLight.distance = 12;
      fillLight.position.set(WORLD.seat.x - 0.85, WORLD.seat.y + 0.15, WORLD.seat.z - 0.9);
      fillLight.intensity = 2.0 * power * flicker;

      beamLight.color.setHex(0xffc978);
      beamLight.distance = 28;
      beamLight.angle = 0.62;
      beamLight.penumbra = 0.72;
      beamLight.position.set(WORLD.seat.x - 0.9, WORLD.seat.y + 0.55, WORLD.seat.z - 1.1);
      beamLight.target.position.set(tx, 0, tz);
      beamLight.intensity = 2.4 * power * flicker;

      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;

      pool.mesh.visible = true;
      pool.mesh.position.set(tx, 0, tz);
      pool.mesh.rotation.y = 0;
      const size = lure ? 9.5 : 11.5;
      pool.mesh.scale.set(size, 1, size);
      pool.uniforms.uTime.value = t;
      pool.uniforms.uShape.value = 0;
      pool.uniforms.uColor.value.copy(_poolColor.setHex(0xffb85c));
      pool.uniforms.uStrength.value = (0.14 + night * 0.44) * flicker;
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
      fillLight.distance = cave ? 18 : abyss ? 16 : 13;
      fillLight.position.set(_candilWorld.x, _candilWorld.y + 0.28, _candilWorld.z);
      fillLight.intensity = (cave ? 2.8 : abyss ? 2.6 : 2.2) * power * flicker;

      beamLight.color.setHex(cave ? 0xffdc80 : abyss ? 0x9078ff : 0x46e6d4);
      beamLight.distance = cave ? 36 : abyss ? 34 : 30;
      beamLight.angle = cave ? 0.86 : abyss ? 0.84 : 0.78;
      beamLight.penumbra = cave ? 0.72 : 0.75;
      beamLight.position.set(_candilWorld.x, _candilWorld.y + 0.55, _candilWorld.z);
      beamLight.target.position.set(tx, -0.2, tz);
      beamLight.intensity = (cave ? 3.5 : abyss ? 3.3 : 2.8) * power * flicker;

      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) {
        candilLamp.material.emissive.setHex(cave ? 0xffd54a : abyss ? 0xc468ff : 0x46e6d4);
        candilLamp.material.emissiveIntensity = 1.9 + gloom * 1.5;
      }

      pool.mesh.visible = true;
      pool.mesh.position.set(tx, 0, tz);
      pool.mesh.rotation.y = 0;
      const size = lure
        ? (cave ? 15.5 : abyss ? 15.0 : 13.5)
        : (cave ? 17.5 : abyss ? 17.0 : 15.0);
      pool.mesh.scale.set(size, 1, size);
      pool.uniforms.uTime.value = t;
      pool.uniforms.uShape.value = 0;
      pool.uniforms.uColor.value.copy(_poolColor.setHex(cave ? 0xffd54a : abyss ? 0xb46aff : 0x46e6d4));
      pool.uniforms.uStrength.value = ((cave ? 0.22 : abyss ? 0.20 : 0.16) + gloom * (cave ? 0.52 : abyss ? 0.54 : 0.50)) * flicker;
    }
  }

  return { toggle, update };
}