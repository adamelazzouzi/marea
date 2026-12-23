import * as THREE from 'three';
import { WAVES, waveHeight } from './config.js';

// ---------- Mar ----------
// El GLSL de las olas se GENERA desde WAVES: la misma tabla que usa la CPU.
// La fase se calcula en coordenadas de MUNDO (el corcho flota sobre la ola dibujada).
// El plano se alargó hacia +Z para cubrir también la cara norte de la isla.
const n = (x) => x.toFixed(4);
const WAVE_GLSL = WAVES.map((w) => `
  ph = dot(p, vec2(${n(w.dir[0])}, ${n(w.dir[1])})) * ${n(w.freq)} + uTime * ${n(w.speed)};
  h += sin(ph) * ${n(w.amp)};
  g += vec2(${n(w.dir[0])}, ${n(w.dir[1])}) * (${n(w.freq * w.amp)} * cos(ph));
`).join('');

const VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vH;
  void main() {
    vec3 pos = position;
    vec4 wpos = modelMatrix * vec4(pos, 1.0);
    vec2 p = wpos.xz;
    float h = 0.0;
    vec2 g = vec2(0.0);
    float ph;
    ${WAVE_GLSL}
    pos.y += h;
    vH = h;
    vNormal = normalize(vec3(-g.x, 1.0, -g.y));
    vec4 world = modelMatrix * vec4(pos, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uSkyHorizon;
  uniform vec3 uSkyZenith;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform vec3 uFogColor;
  uniform float uGlint;
  varying vec3 vWorld;
  varying vec3 vNormal;
  varying float vH;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorld);
    float hN = clamp(vH * 1.6 + 0.5, 0.0, 1.0);
    vec3 water = mix(uDeep, uShallow, hN * 0.6);
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    vec3 R = reflect(-V, N);
    vec3 sky = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.6));
    vec3 col = mix(water, sky, clamp(fres * 0.85 + 0.08, 0.0, 1.0));
    // OPTIMIZACIÓN: el brillo solar (pow 160) solo donde puede verse. Con
    // sp = 0.9 la aportación ya es ~0.00000005: invisible.
    vec3 H = normalize(uSunDir + V);
    float sp = max(dot(N, H), 0.0);
    if (sp > 0.9) col += uSunColor * pow(sp, 160.0) * uGlint;
    col += smoothstep(0.72, 0.95, hN) * 0.10;
    // CORRECCIÓN: la niebla del mar termina donde termina la de la escena (160).
    // Antes era 190 y el horizonte dejaba una banda de color distinta.
    float dist = length(vWorld.xz - cameraPosition.xz);
    col = mix(col, uFogColor, smoothstep(70.0, 160.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createWater(scene) {
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(0x0a2e3e) },
    uShallow: { value: new THREE.Color(0x1d6a7a) },
    uSkyHorizon: { value: new THREE.Color(0xff9a5c) },
    uSkyZenith: { value: new THREE.Color(0x14213d) },
    uSunDir: { value: new THREE.Vector3(-0.9, 0.0, -0.45).normalize() },
    uSunColor: { value: new THREE.Color(0xffd9a0) },
    uFogColor: { value: new THREE.Color(0xc97a6a) },
    uGlint: { value: 1.6 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.position.set(0, 0, -50);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let seg = 0;
  function setSegments(s) {
    if (s === seg) return;
    seg = s;
    const next = new THREE.PlaneGeometry(260, 260, s, s);
    next.rotateX(-Math.PI / 2);
    if (mesh.geometry) mesh.geometry.dispose();
    mesh.geometry = next;
  }
  return {
    mesh,
    uniforms,
    heightAt: waveHeight,
    setQuality(q) { setSegments(q.waterSeg); },
    update(t) { uniforms.uTime.value = t; },
  };
}