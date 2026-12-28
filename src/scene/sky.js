import * as THREE from 'three';

// ---------- Cielo ----------
// Incluye dispersión atmosférica al alba/ocaso, nubes altas (cirros) que se
// deslizan suavemente detrás de las nubes 3D, estrellas con parpadeo, una tenue
// Vía Láctea de noche y transición atmosférica al adentrarse en El Abismo.
const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uSunColor;
  uniform vec3 uFogColor;
  uniform vec3 uHorizon;
  uniform vec3 uMid;
  uniform vec3 uZenith;
  uniform float uStars;
  uniform float uNight;
  uniform float uSunDisc;
  uniform float uAbyss;
  uniform float uTime;
  varying vec3 vDir;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm2(vec2 p) {
    float s = 0.0, a = 0.55;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      s += a * noise2(p);
      p = rot * p * 2.04 + vec2(13.7, 7.3);
      a *= 0.45;
    }
    return s;
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i),                  hash13(i + vec3(1, 0, 0)), f.x),
          mix(hash13(i + vec3(0, 1, 0)),  hash13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0, 0, 1)),  hash13(i + vec3(1, 0, 1)), f.x),
          mix(hash13(i + vec3(0, 1, 1)),  hash13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm3(vec3 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 3; i++) {
      s += a * vnoise(p);
      p = p * 2.07 + 9.3;
      a *= 0.5;
    }
    return s / 0.875;
  }

  void main() {
    float dLen = dot(vDir, vDir);
    vec3 dir = dLen > 1e-8 ? vDir * inversesqrt(dLen) : vec3(0.0, 1.0, 0.0);
    float h = dir.y;
    float abyssF = clamp(uAbyss, 0.0, 1.0);
    vec3 col = mix(uFogColor, uHorizon, smoothstep(0.0, 0.065, h));
    col = mix(col, uMid, smoothstep(0.045, 0.24, h));
    col = mix(col, uZenith, smoothstep(0.18, 0.65, h));
    col = mix(col, uFogColor, 1.0 - smoothstep(-0.07, 0.0, h));

    // Dispersión direccional Mie cerca del horizonte (atenuada en El Abismo)
    if (h > -0.02) {
      float sunDot = max(dot(dir, uSunDir), 0.0001);
      float band = exp(-max(h, 0.0) * 6.5);
      float lowSun = smoothstep(-0.18, 0.05, uSunDir.y) * (1.0 - smoothstep(0.28, 0.65, uSunDir.y));
      col += uSunColor * pow(sunDot, 3.2) * band * (0.09 + 0.22 * lowSun) * (1.0 - abyssF * 0.72);
      float anti = max(dot(dir, -uSunDir), 0.0001);
      col = mix(col, col * vec3(0.84, 0.86, 1.05), pow(anti, 2.5) * band * 0.28 * lowSun);
    }

    // Estrellas y tenue Vía Láctea (también asoman levemente en la penumbra abisal)
    float starAmt = clamp(max(uStars, abyssF * 0.42), 0.0, 1.0);
    if (starAmt > 0.01 && h > 0.02) {
      float horizonFade = smoothstep(0.02, 0.36, h);
      float mwCoord = dir.x * 0.65 + dir.z * 0.48 - dir.y * 0.58;
      float mwBand = exp(-mwCoord * mwCoord * 14.0);
      float mwDust = fbm2(dir.xz * 3.8 + vec2(dir.y * 2.1, -dir.x * 1.4));
      vec3 mwCol = mix(vec3(0.14, 0.19, 0.32), vec3(0.22, 0.12, 0.34), abyssF);
      col += mwCol * mwBand * smoothstep(0.32, 0.82, mwDust) * 0.28 * horizonFade * starAmt;

      vec3 p1 = dir * 180.0;
      vec3 id1 = floor(p1);
      vec3 f1 = fract(p1);
      float e1 = step(0.9945, hash13(id1));
      vec3 sp1 = vec3(hash13(id1 + 3.0), hash13(id1 + 11.0), hash13(id1 + 19.0)) * 0.55 + 0.22;
      float tw1 = 0.72 + 0.28 * sin(uTime * (1.8 + hash13(id1 + 41.0) * 3.2) + hash13(id1 + 53.0) * 6.28);
      float s1 = e1 * (1.0 - smoothstep(0.0, 0.14, length(f1 - sp1))) * tw1;

      vec3 p2 = dir * 92.0;
      vec3 id2 = floor(p2);
      vec3 f2 = fract(p2);
      float e2 = step(0.9978, hash13(id2 + 71.0));
      vec3 sp2 = vec3(hash13(id2 + 7.0), hash13(id2 + 13.0), hash13(id2 + 29.0)) * 0.5 + 0.25;
      float temp = hash13(id2 + 97.0);
      vec3 starCol = mix(vec3(1.0, 0.88, 0.74), vec3(0.76, 0.88, 1.0), temp);
      float tw2 = 0.80 + 0.20 * sin(uTime * (1.2 + temp * 2.4) + temp * 12.0);
      float s2 = e2 * (1.0 - smoothstep(0.0, 0.16, length(f2 - sp2))) * tw2 * 1.12;

      col += (vec3(0.86, 0.92, 1.0) * s1 + starCol * s2) * horizonFade * starAmt;
    }

    // Nubes altas (cirros) detrás de las nubes 3D de ambient.js
    if (h > 0.03) {
      vec2 cuv = dir.xz / (h + 0.24) * 1.45;
      cuv += vec2(uTime * 0.0085, uTime * 0.0032);
      float cBase = fbm2(cuv);
      float cWisp = fbm2(cuv * 2.15 - vec2(uTime * 0.005, -2.4));
      float cloud = smoothstep(0.46, 0.84, cBase * 0.72 + cWisp * 0.34);
      cloud *= smoothstep(0.03, 0.24, h) * (1.0 - smoothstep(0.82, 1.0, h) * 0.35);

      float sunLit = pow(max(dot(dir, uSunDir), 0.0001), 4.0);
      vec3 cDay = mix(uHorizon * 0.65 + 0.32, uSunColor * 1.05, 0.22 + sunLit * 0.55);
      float mLen = dot(uMoonDir, uMoonDir);
      vec3 mNorm = mLen > 1e-8 ? uMoonDir * inversesqrt(mLen) : vec3(0.0, 1.0, 0.0);
      vec3 cNight = mix(vec3(0.07, 0.11, 0.19), vec3(0.24, 0.32, 0.48), pow(max(dot(dir, mNorm), 0.0001), 5.0));
      vec3 cColor = mix(mix(cDay, cNight, uNight), vec3(0.08, 0.09, 0.16), abyssF * 0.65);
      col = mix(col, cColor, cloud * mix(0.42, 0.28, max(uNight, abyssF * 0.6)));
    }

    // Disco solar con corona suave (muy apagado tras la niebla abisal)
    if (uSunDisc > 0.01) {
      float d = max(dot(dir, uSunDir), 0.0001);
      float sunFade = uSunDisc * (1.0 - abyssF * 0.72);
      col += uSunColor * pow(d, 10.0) * 0.18 * sunFade;
      if (d > 0.99) col += uSunColor * pow(d, 850.0) * 2.05 * sunFade;
    }

    // Luna con cráteres, corona plateada y ligera luz cenicienta
    if (uNight > 0.01) {
      float ml = dot(uMoonDir, uMoonDir);
      vec3 mdir = ml > 1e-8 ? uMoonDir * inversesqrt(ml) : vec3(0.0, 1.0, 0.0);
      float md = dot(dir, mdir);
      if (md > 0.68) {
        float halo = exp(-(1.0 - md) * 320.0) * 0.22 + exp(-(1.0 - md) * 24.0) * 0.045;
        col += vec3(0.64, 0.76, 0.98) * halo * uNight * (1.0 - abyssF * 0.35);
        float disc = smoothstep(0.99882, 0.99945, md);
        if (disc > 0.0) {
          vec3 cr = cross(vec3(0.0, 1.0, 0.0), mdir);
          float cl = dot(cr, cr);
          vec3 mx = cl > 1e-8 ? cr * inversesqrt(cl) : vec3(1.0, 0.0, 0.0);
          vec3 my = cross(mdir, mx);
          vec2 mp = vec2(dot(dir, mx), dot(dir, my)) / 0.0405;
          float z = sqrt(max(0.0, 1.0 - dot(mp, mp)));
          vec3 n = vec3(mp, z);
          float maria = smoothstep(0.40, 0.62, fbm3(vec3(mp * 2.3, 4.0)));
          float craters = smoothstep(0.55, 0.78, fbm3(vec3(mp * 6.5, 11.0)));
          float albedo = mix(1.0, 0.50, maria) * mix(1.0, 0.85, craters);
          vec3 ldir = normalize(vec3(-0.62, 0.28, 0.74));
          float lit = smoothstep(-0.12, 0.32, dot(n, ldir));
          float limb = pow(max(z, 0.0001), 0.28);
          vec3 earthshine = vec3(0.09, 0.13, 0.22);
          vec3 moonCol = (vec3(1.0, 0.97, 0.90) * albedo * lit * 1.12 + earthshine) * limb;
          col = mix(col, moonCol, disc * uNight * (1.0 - abyssF * 0.25));
        }
      }
    }

    col = clamp(col, vec3(0.0), vec3(16.0));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createSky(scene) {
  const skyUniforms = {
    uSunDir: { value: new THREE.Vector3(-0.9, 0.0, -0.45).normalize() },
    uMoonDir: { value: new THREE.Vector3(0.7, 0.25, -0.62).normalize() },
    uSunColor: { value: new THREE.Color(0xffd9a0) },
    uFogColor: { value: new THREE.Color(0xc97a6a) },
    uHorizon: { value: new THREE.Color(0xff9a5c) },
    uMid: { value: new THREE.Color(0xb06a8a) },
    uZenith: { value: new THREE.Color(0x14213d) },
    uStars: { value: 0.08 },
    uNight: { value: 0.08 },
    uSunDisc: { value: 1 },
    uAbyss: { value: 0 },
  };
  const uTime = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...skyUniforms, uTime },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), mat);
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  sky.onBeforeRender = () => {
    uTime.value = performance.now() * 0.001;
  };
  scene.add(sky);
  return skyUniforms;
}