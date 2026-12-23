import * as THREE from 'three';

// ---------- Cielo ----------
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
  varying vec3 vDir;

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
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
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 col = mix(uFogColor, uHorizon, smoothstep(0.0, 0.06, h));
    col = mix(col, uMid, smoothstep(0.05, 0.22, h));
    col = mix(col, uZenith, smoothstep(0.18, 0.60, h));
    col = mix(col, uFogColor, 1.0 - smoothstep(-0.06, 0.0, h));

    // OPTIMIZACIÓN: el disco solar (pow 900) solo se calcula cerca del sol.
    // Fuera de d > 0.99 su aportación es < 0.0004: matemáticamente despreciable.
    if (uSunDisc > 0.01) {
      float d = max(dot(dir, uSunDir), 0.0);
      col += uSunColor * pow(d, 10.0) * 0.28 * uSunDisc;
      if (d > 0.99) col += uSunColor * pow(d, 900.0) * 3.0 * uSunDisc;
    }

    // OPTIMIZACIÓN: las estrellas (4 hashes por píxel) solo de noche y sobre el
    // horizonte. De día este bloque entero se salta.
    if (uStars > 0.01 && h > 0.05) {
      vec3 p = dir * 140.0;
      vec3 id = floor(p);
      vec3 f = fract(p);
      float e = step(0.996, hash13(id));
      vec3 sp = vec3(hash13(id + 7.0), hash13(id + 13.0), hash13(id + 29.0)) * 0.6 + 0.2;
      float star = e * (1.0 - smoothstep(0.0, 0.12, length(f - sp)));
      col += vec3(0.9, 0.95, 1.0) * star * smoothstep(0.05, 0.45, h) * uStars;
    }

    if (uNight > 0.01) {
      vec3 mdir = normalize(uMoonDir);
      float md = dot(dir, mdir);
      // OPTIMIZACIÓN: halo y disco lunar solo cerca de la luna. En md = 0.7 el
      // halo ancho ya aporta ~0.00002: invisible. El fbm caro queda confinado.
      if (md > 0.7) {
        float halo = exp(-(1.0 - md) * 300.0) * 0.30 + exp(-(1.0 - md) * 26.0) * 0.055;
        col += vec3(0.62, 0.72, 0.95) * halo * uNight;
        float disc = smoothstep(0.99885, 0.99945, md);
        if (disc > 0.0) {
          vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), mdir));
          vec3 my = cross(mdir, mx);
          vec2 mp = vec2(dot(dir, mx), dot(dir, my)) / 0.039989;
          float z = sqrt(max(0.0, 1.0 - dot(mp, mp)));
          vec3 n = vec3(mp, z);
          float maria = smoothstep(0.40, 0.62, fbm3(vec3(mp * 2.3, 4.0)));
          float craters = smoothstep(0.55, 0.78, fbm3(vec3(mp * 6.5, 11.0)));
          float albedo = mix(1.0, 0.52, maria) * mix(1.0, 0.86, craters);
          vec3 ldir = normalize(vec3(-0.62, 0.28, 0.74));
          float lit = smoothstep(-0.12, 0.32, dot(n, ldir));
          float limb = pow(max(z, 0.0), 0.30);
          vec3 moonCol = vec3(1.0, 0.97, 0.90) * albedo * (0.05 + 0.95 * lit) * limb * 1.35;
          col = mix(col, moonCol, disc * uNight);
        }
      }
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createSky(scene) {
  // ---------- Cielo ----------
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
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      // OPTIMIZACIÓN: el cielo se dibuja DESPUÉS del mundo opaco y con test de
      // profundidad: los píxeles que tapa la isla o el mar se descartan antes de
      // ejecutar este shader. Antes se pintaba la pantalla entera por debajo.
      depthTest: true,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  scene.add(sky);
  return skyUniforms;
}