import * as THREE from 'three';
import { QUALITY, DEFAULT_QUALITY, RENDER } from './config.js';
import { createSky } from './scene/sky.js';
import { createWorld } from './scene/world.js';
import { createLights } from './scene/lights.js';
import { createClouds, createBoat } from './scene/ambient.js';

export function createStage(canvas) {
  // OPTIMIZACIÓN iGPU: sin MSAA. En la Intel HD el antialiasing por hardware se
  // paga con ancho de banda (memoria compartida). Los bordes se suavizan con la
  // resolución interna de cada calidad (1,25× y 1,5× hacen supermuestreo).
  // stencil:false ahorra otro buffer que nadie usa.
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: false, stencil: false, powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  // OPTIMIZACIÓN iGPU: Niebla más corta (160 en vez de 210). En Intel HD Ivy Bridge
  // el relleno de píxeles es el cuello de botella; reducir la distancia de niebla
  // ahorra ~25% de fragmentos en el horizonte sin que se note el corte.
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
  // CORRECCIÓN: acumulador en ms reales (performance.now), no en dt acumulado.
  // Así la ventana de muestreo es siempre 500 ms independientemente de los FPS
  // o del Hz del monitor.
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

  // Gobernador con histéresis basado en tiempo absoluto.
  // Funciona igual a 60, 75, 120 o 144 Hz porque mide milisegundos reales,
  // no promedios de frame-time contaminados por el vsync.
  function govern(dt) {
    if (cool > 0) cool -= dt;
    const now = performance.now();
    accMs += now - lastNow;
    lastNow = now;
    frames++;
    if (accMs < RENDER.windowMs) return;
    const avgMs = accMs / frames;
    accMs = 0;
    frames = 0;
    if (cool > 0) return;
    if (avgMs > RENDER.downMs && scale > RENDER.minScale + 1e-3) {
      scale = Math.max(RENDER.minScale, scale - RENDER.stepDown);
      cool = RENDER.coolDown;
      resize();
    } else if (avgMs < RENDER.upMs && scale < 1 - 1e-3) {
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