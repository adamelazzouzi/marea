import * as THREE from 'three';
import { QUALITY, DEFAULT_QUALITY, RENDER } from './config.js';
import { createSky } from './scene/sky.js';
import { createWorld } from './scene/world.js';
import { createLights } from './scene/lights.js';
import { createClouds, createBoat } from './scene/ambient.js';

export function createStage(canvas) {
  // Con gráfica dedicada se activa el antialiasing por hardware.
  // stencil:false ahorra un buffer que nadie usa.
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, stencil: false, powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc97a6a, 70, 160);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.rotation.order = 'YXZ';
  camera.position.set(0.45, 2.0, 9.2);
  camera.rotation.x = -0.05;
  scene.add(camera);

  // ---------- Luces ----------
  const hemi = new THREE.HemisphereLight(0x7a9ac8, 0x16222e, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb070, 2.4);
  sun.position.set(-32, 14, -90);
  scene.add(sun);

  // ---------- Cielo, mundo fijo, luces y ambiente ----------
  const skyUniforms = createSky(scene);
  createWorld(scene);
  const { lampMat, lightLampMat, glowPier, glowLight, beam } = createLights(scene);
  const { clouds, cloudMat } = createClouds(scene);
  const boat = createBoat(scene);
  const lampLevel = { value: 1.8 };

  // ---------- Calidad, tamaño y resolución adaptable ----------
  let current = QUALITY[DEFAULT_QUALITY];
  let scale = 1;
  let cool = 0;
  let accMs = 0;
  let frames = 0;
  let lastNow = performance.now();
  // Periodo del monitor: el mejor promedio visto (13,3 ms a 75 Hz), con tope de 60 Hz.
  let baseMs = 1000 / 60;

  function resize() {
    const pr = Math.min(window.devicePixelRatio || 1, current.pixelRatio) * scale;
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', resize);
  resize();

  // Gobernador con histéresis, relativo a la frecuencia real del monitor.
  function govern(dt) {
    if (cool > 0) cool -= dt;
    const now = performance.now();
    const gap = now - lastNow;
    lastNow = now;
    // Pestaña oculta o parón de carga: se descarta la muestra
    if (gap > 250) { accMs = 0; frames = 0; return; }
    accMs += gap;
    frames++;
    if (accMs < RENDER.windowMs) return;
    const avgMs = accMs / frames;
    accMs = 0;
    frames = 0;
    baseMs = Math.max(6.9, Math.min(baseMs, avgMs));
    if (cool > 0) return;
    if (avgMs > baseMs * 1.18 && scale > RENDER.minScale + 1e-3) {
      scale = Math.max(RENDER.minScale, scale - RENDER.stepDown);
      cool = RENDER.coolDown;
      resize();
    } else if (avgMs < baseMs * 1.06 && scale < 1 - 1e-3) {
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
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 140) c.position.x = -140;
      }
      glowPier.lookAt(camera.position);
      glowLight.lookAt(camera.position);
      const flicker = 1 + Math.sin(t * 9.3) * 0.07 + Math.sin(t * 23.7) * 0.035;
      lampMat.emissiveIntensity = lampLevel.value * flicker;
      lightLampMat.emissiveIntensity = lampLevel.value * 1.15 * flicker;
    },
  };
}