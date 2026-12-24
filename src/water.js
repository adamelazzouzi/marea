import * as THREE from 'three';
import { WAVES, waveHeight } from './config.js';
import { groundAt, surfaceAt } from './island/terrain.js';

// ---------- Mar ----------
// Las olas salen de WAVES, igual que en la CPU. Las ondas finas son solo de luz.
const n = (x) => x.toFixed(4);
const wave = (dx, dz, f, s, a) => `
  ph = dot(p, vec2(${n(dx)}, ${n(dz)})) * ${n(f)} + uTime * ${n(s)};
  h += sin(ph) * ${n(a)};
  g += vec2(${n(dx)}, ${n(dz)}) * (${n(f * a)} * cos(ph));`;
const BIG = WAVES.map((w) => wave(w.dir[0], w.dir[1], w.freq, w.speed, w.amp)).join('');
const FINE = [
  wave(0.8, 0.6, 2.7, 2.3, 0.018), wave(-0.9, 0.44, 4.3, 3.1, 0.011),
  wave(0.2, -0.98, 6.9, 3.9, 0.006), wave(-0.45, -0.89, 9.7, 4.6, 0.004),
].join('');

const VERT = `
  uniform float uTime;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec2 p = world.xz, g = vec2(0.0);
    float h = 0.0, ph;
    ${BIG}
    world.y += h;
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const FRAG = `
  uniform float uTime, uGlint;
  uniform vec3 uDeep, uShallow, uSkyHorizon, uSkyZenith, uSunDir, uSunColor, uFogColor;
  uniform sampler2D uGround;
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz, g = vec2(0.0);
    float h = 0.0, ph;
    ${BIG}
    float swell = h;
    vec2 gBig = g;
    g = vec2(0.0);
    ${FINE}
    float dist = length(p - cameraPosition.xz);
    vec2 slope = gBig + g * (1.0 - smoothstep(10.0, 60.0, dist));
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 V = normalize(cameraPosition - vWorld);

    vec2 uv = (p - vec2(-42.0, -10.0)) / 84.0;
    float bed = -2.0;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) bed = texture2D(uGround, uv).r * 4.0 - 2.0;
    float depth = swell - bed;

    vec3 body = mix(uShallow * 1.5, uDeep, smoothstep(0.1, 1.8, depth));
    body += uShallow * max(swell, 0.0) * 0.9;
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 R = reflect(-V, N);
    vec3 sky = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.6));
    vec3 col = mix(body, sky, clamp(fres, 0.0, 0.9));

    float sp = max(dot(N, normalize(uSunDir + V)), 0.0);
    col += uSunColor * (pow(sp, 260.0) * uGlint * 1.4 + pow(sp, 40.0) * uGlint * 0.08);

    float edge = 1.0 - smoothstep(0.02, 0.45, depth);
    float bands = smoothstep(0.1, 0.9, sin(depth * 26.0 - uTime * 2.0 + sin(p.x * 1.7) + cos(p.y * 2.1)));
    float foam = clamp(edge * bands + (1.0 - smoothstep(0.0, 0.1, depth)), 0.0, 1.0);
    col = mix(col, uSkyHorizon * 0.5 + 0.4, foam * 0.75);

    col = mix(col, uFogColor, smoothstep(70.0, 160.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

// Altura del fondo horneada una sola vez, para la profundidad y la espuma
function bakeGround() {
  const S = 256;
  const data = new Uint8Array(S * S);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const x = -42 + ((i + 0.5) / S) * 84;
      const z = -10 + ((j + 0.5) / S) * 84;
      const y = surfaceAt(x, z) === 'wood' ? -0.8 : groundAt(x, z);
      data[j * S + i] = Math.round(THREE.MathUtils.clamp((y + 2) / 4, 0, 1) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createWater(scene) {
  const color = (hex) => ({ value: new THREE.Color(hex) });
  const uniforms = {
    uTime: { value: 0 },
    uDeep: color(0x0a2e3e),
    uShallow: color(0x1d6a7a),
    uSkyHorizon: color(0xff9a5c),
    uSkyZenith: color(0x14213d),
    uSunDir: { value: new THREE.Vector3(-0.9, 0.0, -0.45).normalize() },
    uSunColor: color(0xffd9a0),
    uFogColor: color(0xc97a6a),
    uGlint: { value: 1.6 },
    uGround: { value: bakeGround() },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  // El mar llega de z = -180 a z = 240: por el norte se pierde en la niebla
  mesh.position.set(0, 0, 30);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let seg = 0;
  function setSegments(s) {
    if (s === seg) return;
    seg = s;
    const next = new THREE.PlaneGeometry(260, 420, s, Math.round((s * 420) / 260));
    next.rotateX(-Math.PI / 2);
    mesh.geometry.dispose();
    mesh.geometry = next;
  }
  return {
    mesh,
    uniforms,
    heightAt: waveHeight,
    setQuality(q) { setSegments(Math.round(q.waterSeg * 1.5)); },
    update(t) { uniforms.uTime.value = t; },
  };
}