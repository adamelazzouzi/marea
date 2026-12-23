import * as THREE from 'three';
import { waveHeight } from './config.js';
import { makeFishMesh } from './fish.js';

// ---------- Vida extra de la cala ----------
// Peces que saltan en la distancia y plancton bioluminiscente nocturno.
// Los saltos solo ocurren donde hay AGUA (isWater lo decide la isla).
// Las mallas de pez se reutilizan (geometría compartida con las capturas).
const JUMP_IDS = ['sargo', 'lubina', 'caballa', 'jurel', 'dorada'];
const PLANKTON_COUNT = 150;

const PLANKTON_VERT = /* glsl */ `
  attribute float aRand;
  uniform float uTime;
  uniform float uNight;
  uniform float uDensity;
  uniform float uPixelRatio;
  varying float vA;
  void main() {
    if (aRand > uDensity) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vA = 0.0;
      return;
    }
    vec3 p = position;
    p.x += sin(uTime * 0.25 + aRand * 30.0) * 1.7;
    p.z += cos(uTime * 0.21 + aRand * 24.0) * 1.7;
    p.y = 0.05 + aRand * 0.34 + sin(uTime * 0.8 + aRand * 40.0) * 0.12;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    float dist = max(-mv.z, 0.001);
    gl_PointSize = clamp((2.0 + aRand * 2.6) * uPixelRatio * (26.0 / dist), 1.0, 7.0);
    float pulse = 0.30 + 0.70 * (0.5 + 0.5 * sin(uTime * (1.1 + aRand * 2.2) + aRand * 6.2831));
    vA = uNight * pulse * smoothstep(62.0, 12.0, dist) * smoothstep(1.5, 7.0, dist);
    gl_Position = projectionMatrix * mv;
  }
`;

const PLANKTON_FRAG = /* glsl */ `
  varying float vA;
  void main() {
    if (vA <= 0.003) discard;
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.06, d);
    gl_FragColor = vec4(vec3(0.35, 0.95, 0.85) * a * vA * 0.9, 1.0);
  }
`;

export function createWildlife({ scene, camera, renderer, particles, audio, isWater }) {
  // ---------- Plancton ----------
  const geometry = new THREE.BufferGeometry();
  const pos = new Float32Array(PLANKTON_COUNT * 3);
  const rand = new Float32Array(PLANKTON_COUNT);
  let s = 20261222;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < PLANKTON_COUNT; i++) {
    pos[i * 3] = (rnd() - 0.5) * 100;
    pos[i * 3 + 1] = 0;
    pos[i * 3 + 2] = -54 + rnd() * 60;
    rand[i] = rnd();
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDensity: { value: 0.75 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  };

  const plankton = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PLANKTON_VERT,
    fragmentShader: PLANKTON_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  plankton.frustumCulled = false;
  plankton.renderOrder = 3;
  scene.add(plankton);

  // ---------- Peces que saltan ----------
  const pool = JUMP_IDS.map((id) => {
    const m = makeFishMesh(id);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const jumps = [];
  let timer = 5 + Math.random() * 6;
  const _dir = new THREE.Vector3();
  const _p = new THREE.Vector3();

  function launch(t) {
    const free = pool.filter((m) => !m.visible);
    if (!free.length) return;
    const mesh = free[(Math.random() * free.length) | 0];
    camera.getWorldDirection(_dir);
    _dir.y = 0;
    _dir.normalize();
    const a = Math.atan2(_dir.x, _dir.z) + (Math.random() * 2 - 1) * 0.55;
    const d = 13 + Math.random() * 28;
    const fx = camera.position.x + Math.sin(a) * d;
    const fz = camera.position.z + Math.cos(a) * d;
    const travel = Math.random() * Math.PI * 2;
    const span = 2.2 + Math.random() * 2.2;
    const tx = fx + Math.sin(travel) * span;
    const tz = fz + Math.cos(travel) * span;
    if (isWater && (!isWater(fx, fz) || !isWater(tx, tz))) return;
    mesh.scale.setScalar(0.42 + Math.random() * 0.30);
    mesh.visible = true;
    jumps.push({
      mesh, k: 0,
      dur: 0.85 + Math.random() * 0.4,
      h: 1.0 + Math.random() * 1.0,
      fx, fz, tx, tz, span,
      heading: Math.atan2(-(tz - fz), tx - fx),
    });
    _p.set(fx, waveHeight(fx, fz, t) + 0.02, fz);
    particles.splash(_p, 8, 0xcfeef2, 0.7);
    particles.ring(_p, 0.6);
    audio.play('jump');
  }

  return {
    setQuality(q) {
      uniforms.uDensity.value = Math.min(1, q.droplets / 64);
      // CORRECCIÓN: sincronizar uPixelRatio con la resolución adaptable.
      // Antes se quedaba fijo en el valor inicial y el plancton cambiaba de
      // tamaño aparente cuando el gobernador bajaba/subía la escala interna.
      uniforms.uPixelRatio.value = renderer.getPixelRatio();
    },
    update(dt, t, night) {
      uniforms.uTime.value = t;
      uniforms.uNight.value = night;
      plankton.visible = night > 0.02;
      timer -= dt;
      if (timer <= 0) {
        launch(t);
        timer = (night > 0.5 ? 11 : 6) + Math.random() * 9;
      }
      for (let i = jumps.length - 1; i >= 0; i--) {
        const j = jumps[i];
        j.k += dt / j.dur;
        if (j.k >= 1) {
          _p.set(j.tx, waveHeight(j.tx, j.tz, t) + 0.02, j.tz);
          particles.splash(_p, 10, 0xcfeef2, 0.8);
          particles.ring(_p, 0.7);
          j.mesh.visible = false;
          jumps.splice(i, 1);
          continue;
        }
        const x = j.fx + (j.tx - j.fx) * j.k;
        const z = j.fz + (j.tz - j.fz) * j.k;
        const arc = Math.sin(j.k * Math.PI);
        j.mesh.position.set(x, waveHeight(x, z, t) + arc * j.h - 0.15, z);
        const vy = (Math.cos(j.k * Math.PI) * Math.PI * j.h) / j.dur;
        j.mesh.rotation.set(0, j.heading, Math.atan2(vy, j.span / j.dur));
      }
    },
  };
}