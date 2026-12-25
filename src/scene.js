import * as THREE from 'three';
import { QUALITY, DEFAULT_QUALITY, RENDER } from './config.js';
import { createSky } from './scene/sky.js';
import { createWorld } from './scene/world.js';
import { createLights } from './scene/lights.js';
import { createClouds, createBoat } from './scene/ambient.js';
import { applyDetail, wind } from './scene/detail.js';

// Objetivo fijo de 60 FPS, sea cual sea la frecuencia de la pantalla
const FRAME_MS = 1000 / 60;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, stencil: false, powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;   // se refresca cada 3 frames

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc97a6a, 95, 250);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 750);
  camera.rotation.order = 'YXZ';
  camera.position.set(0.45, 2.0, 9.2);
  camera.rotation.x = -0.05;
  scene.add(camera);

  // ---------- Luces ----------
  const hemi = new THREE.HemisphereLight(0x7a9ac8, 0x16222e, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb070, 2.4);
  sun.position.set(-32, 14, -90);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 180 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  // El área de sombras se centra entre el muelle y el fondo de la isla
  sun.target.position.set(0, 0, 18);
  scene.add(sun, sun.target);

  const skyUniforms = createSky(scene);
  createWorld(scene);
  const { lampMat, lightLampMat, glowPier, glowLight, beam } = createLights(scene);
  const { clouds, cloudMat } = createClouds(scene);
  const boat = createBoat(scene);
  const lampLevel = { value: 1.8 };

  // ---------- Calidad, tamaño y resolución adaptable ----------
  let current = QUALITY[DEFAULT_QUALITY];
  let shadowSize = 1024;
  let fakes = null;
  let frame = 0;
  let scale = 1;
  let cool = 0;
  let accMs = 0;
  let frames = 0;
  let lastNow = performance.now();

  function resize() {
    const pr = Math.min(window.devicePixelRatio || 1, current.pixelRatio) * scale;
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Baja: sin sombras. Media: 1024. Alta: 2048.
  function applyShadows() {
    sun.castShadow = shadowSize > 0;
    if (shadowSize && sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    fakes?.forEach((f) => { f.visible = shadowSize === 0; });
  }
  applyShadows();

  function govern(dt) {
    if (cool > 0) cool -= dt;
    const now = performance.now();
    const gap = now - lastNow;
    lastNow = now;
    if (gap > 250) { accMs = 0; frames = 0; return; }
    accMs += gap;
    frames++;
    if (accMs < RENDER.windowMs) return;
    const avgMs = accMs / frames;
    accMs = 0;
    frames = 0;
    if (cool > 0) return;
    if (avgMs > FRAME_MS * 1.18 && scale > RENDER.minScale + 1e-3) {
      scale = Math.max(RENDER.minScale, scale - RENDER.stepDown);
      cool = RENDER.coolDown;
      resize();
    } else if (avgMs < FRAME_MS * 1.06 && scale < 1 - 1e-3) {
      scale = Math.min(1, scale + RENDER.stepUp);
      cool = RENDER.coolUp;
      resize();
    }
  }

  return {
    renderer, scene, camera, boat,
    parts: {
      skyUniforms, sun, hemi, lampMat, lightLampMat, lampLevel,
      glowPierMat: glowPier.material,
      glowLightMat: glowLight.material,
      cloudMat, beam,
    },
    getScale() { return scale; },
    setQuality(name) {
      current = QUALITY[name] ?? QUALITY[DEFAULT_QUALITY];
      shadowSize = { low: 0, high: 2048 }[name] ?? 1024;
      applyShadows();
      scale = 1;
      cool = 1.2;
      accMs = 0;
      frames = 0;
      lastNow = performance.now();
      resize();
      return current;
    },
    update(dt, t) {
      govern(dt);
      // En el primer frame la isla ya está montada
      if (!fakes) { fakes = applyDetail(scene, camera); applyShadows(); }
      wind.value = t;
      if (frame++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 175) c.position.x = -175;
      }
      glowPier.lookAt(camera.position);
      glowLight.lookAt(camera.position);
      const flicker = 1 + Math.sin(t * 9.3) * 0.07 + Math.sin(t * 23.7) * 0.035;
      lampMat.emissiveIntensity = lampLevel.value * flicker;
      lightLampMat.emissiveIntensity = lampLevel.value * 1.15 * flicker;
    },
  };
}