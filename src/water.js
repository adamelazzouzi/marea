import * as THREE from 'three';
import { WAVES, waveHeight } from './config.js';
import { groundAt, surfaceAt } from './island/terrain.js';

// ---------- Mar ----------
// Las olas salen de WAVES, igual que en la CPU. Las ondas finas son solo de luz.
// Incluye dispersión turquesa en crestas, camino de sol/luna, espuma orgánica
// costera y transición progresiva hacia El Abismo (ligero para R5 430).
const n = (x) => x.toFixed(4);
const wave = (dx, dz, f, s, a) => `
  ph = dot(p, vec2(${n(dx)}, ${n(dz)})) * ${n(f)} + uTime * ${n(s)};
  h += sin(ph) * ${n(a)};
  g += vec2(${n(dx)}, ${n(dz)}) * (${n(f * a)} * cos(ph));`;
const BIG = WAVES.map((w) => wave(w.dir[0], w.dir[1], w.freq, w.speed, w.amp)).join('');
const FINE = [
  wave(0.80, 0.60, 2.7, 2.3, 0.019),
  wave(-0.90, 0.44, 4.3, 3.1, 0.012),
  wave(0.20, -0.98, 6.9, 3.9, 0.007),
  wave(-0.45, -0.89, 9.7, 4.6, 0.0045),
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
  uniform float uTime, uGlint, uAbyss, uNight;
  uniform vec3 uDeep, uShallow, uSkyHorizon, uSkyZenith, uSunDir, uSunColor, uFogColor, uLampColor;
  uniform vec2 uLampPos, uLampDir, uBoatPos, uBoatDir;
  uniform float uBoatSpeed;
  uniform vec4 uLampGeom, uPool0, uPool1, uLurePool, uAbyssHole;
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
    float abyssF = clamp(uAbyss, 0.0, 1.0);
    float fineFade = 1.0 - smoothstep(10.0, 68.0, dist);
    vec2 slope = gBig + g * fineFade;
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 toCam = cameraPosition - vWorld;
    float camLen = dot(toCam, toCam);
    vec3 V = camLen > 1e-8 ? toCam * inversesqrt(camLen) : vec3(0.0, 1.0, 0.0);

    // Profundidad desde la altura del fondo horneada alrededor de la isla (con borde suave sin cortes)
    vec2 uv = (p - vec2(-42.0, -10.0)) / 84.0;
    float boxMask = smoothstep(0.0, 0.075, uv.x) * (1.0 - smoothstep(0.925, 1.0, uv.x))
      * smoothstep(0.0, 0.14, uv.y) * (1.0 - smoothstep(0.92, 1.0, uv.y));
    float bedSample = texture2D(uGround, clamp(uv, 0.002, 0.998)).r * 4.0 - 2.0;
    float bed = mix(-2.6, bedSample, boxMask);
    float depth = swell - bed;

    // Degradado orgánico continuo entre La Orilla (cala turquesa) y Mar Abierto (azul profundo)
    float cWarp = sin(p.x * 0.085 + 0.6) * 3.2 + cos(p.x * 0.19 - p.y * 0.07) * 1.6;
    float northProg = 1.0 - smoothstep(-34.0, 8.0, p.y + cWarp);
    float sideProg = smoothstep(22.0, 58.0, abs(p.x) + cWarp * 0.6);
    float seaGrad = smoothstep(0.0, 1.0, clamp(max(northProg, sideProg * 0.85), 0.0, 1.0));
    float trench = 1.0 - smoothstep(-150.0, -105.0, p.y);

    vec3 coveCol = mix(uDeep * vec3(1.06, 1.24, 1.22), uShallow * 1.16, 0.36);
    vec3 seaCol = mix(uDeep, uDeep * vec3(0.66, 0.78, 0.96), 0.72);
    vec3 deepCol = mix(coveCol, seaCol, seaGrad);
    deepCol = mix(deepCol, vec3(0.008, 0.015, 0.038), max(abyssF * 0.55, trench * 0.72));
    float shallowMask = (1.0 - smoothstep(0.10, 2.35, depth)) * (1.0 - seaGrad * 0.72);
    vec3 body = mix(deepCol, uShallow * 1.48, shallowMask);

    // Cáusticas animadas sutiles en aguas poco profundas alrededor de la isla
    if (shallowMask > 0.02 && dist < 56.0 && abyssF < 0.85) {
      float c1 = sin(p.x * 2.4 + uTime * 1.15 + cos(p.y * 1.9 - uTime * 0.8) * 1.4);
      float c2 = cos(p.y * 2.9 - uTime * 1.05 + sin(p.x * 2.2 + uTime * 0.7) * 1.3);
      float caust = pow(clamp(0.5 + 0.5 * c1 * c2, 0.0001, 1.0), 3.0);
      float caustFade = shallowMask * smoothstep(-0.02, 0.22, depth) * (1.0 - smoothstep(28.0, 56.0, dist));
      float caustDay = (1.0 - uNight * 0.62) * (1.0 - abyssF * 0.82);
      body += mix(uShallow, uSunColor, 0.35) * caust * caustFade * caustDay * 0.42;
    }

    // Dispersión subsuperficial turquesa en crestas (graduada de la cala hacia mar abierto y abismo)
    float sss = pow(clamp(dot(V, -uSunDir + vec3(0.0, 0.25, 0.0)), 0.0001, 1.0), 3.0);
    float crest = smoothstep(-0.02, 0.26, swell);
    vec3 sssTint = mix(uShallow, mix(uShallow, uDeep * 1.75, 0.55), seaGrad * 0.75);
    sssTint = mix(sssTint, vec3(0.09, 0.14, 0.28), max(abyssF * 0.75, trench * 0.8));
    body += sssTint * crest * (0.42 + sss * 0.75 * clamp(uGlint * 0.6, 0.25, 1.0)) * (1.0 - abyssF * 0.45);

    // Reflejo del cielo con Fresnel Schlick y calidez hacia el sol/luna en el horizonte
    float fres = 0.035 + 0.965 * pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0001, 1.0), 4.2);
    vec3 R = reflect(-V, N);
    vec3 skyRef = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0001, 1.0), 0.56));
    float sunWrap = pow(max(dot(normalize(vec3(R.x, max(R.y, 0.02), R.z)), uSunDir), 0.0001), 5.0);
    skyRef += uSunColor * sunWrap * 0.16 * (1.0 - smoothstep(0.0, 0.45, R.y)) * (1.0 - abyssF * 0.72);
    float fresCap = mix(mix(0.76, 0.92, seaGrad), 0.72, abyssF);
    vec3 col = mix(body, skyRef, clamp(fres, 0.0, fresCap));

    // Camino de sol / luna con doble especular (destello nítido + halo danzante)
    vec3 hRaw = uSunDir + V;
    float hLen = dot(hRaw, hRaw);
    vec3 H = hLen > 1e-8 ? hRaw * inversesqrt(hLen) : N;
    float sp = clamp(dot(N, H), 0.0001, 1.0);
    float spark = 0.78 + 0.22 * sin(p.x * 7.3 + uTime * 3.1) * cos(p.y * 6.7 - uTime * 2.6);
    float specTight = pow(sp, 380.0) * 1.9 * spark;
    float specRoad = pow(sp, 42.0) * 0.13;
    col += uSunColor * (specTight + specRoad) * uGlint;

    // Espuma orgánica costera + leves crestas
    float edge = 1.0 - smoothstep(0.0, 0.68, depth);
    float n1 = sin(p.x * 2.1 + uTime * 1.2 + sin(p.y * 1.7 - uTime * 0.7) * 1.4);
    float n2 = cos(p.y * 3.4 - uTime * 1.5 + sin(p.x * 2.6 + uTime * 0.9) * 1.1);
    float lace = smoothstep(0.18, 0.88, sin(depth * 20.0 - uTime * 2.1 + n1 * 1.35 + n2 * 0.85));
    float shoreLip = (1.0 - smoothstep(-0.02, 0.14, depth)) * (0.72 + 0.28 * n2);
    float whitecap = smoothstep(0.22, 0.36, swell) * smoothstep(0.2, 0.82, n1 * 0.55 + n2 * 0.55) * 0.36;
    // Estela en V y espuma de proa/hélice detrás de la barca en movimiento
    float wakeFoam = 0.0;
    if (uBoatSpeed > 0.06 && dist < 90.0) {
      vec2 rel = p - uBoatPos;
      float behind = -dot(rel, uBoatDir);
      float lat = abs(rel.x * (-uBoatDir.y) + rel.y * uBoatDir.x);
      float spdK = clamp(uBoatSpeed / 5.5, 0.0, 1.0);
      if (behind > -2.2 && behind < 15.0 && lat < 8.5) {
        // Rompiente en proa
        float bowX = (behind + 1.45) * 1.6;
        float bowY = lat * 1.45;
        float bow = exp(-(bowX * bowX) - (bowY * bowY));
        // Brazos Kelvin en V abriéndose hacia atrás
        float armW = 0.38 + max(behind + 1.1, 0.0) * 0.32;
        float armHalfThick = 0.22 + max(behind, 0.0) * 0.06;
        float vArm = smoothstep(armHalfThick, 0.0, abs(lat - armW))
          * smoothstep(-1.45, -0.4, behind)
          * (1.0 - smoothstep(2.0, 13.5, behind));
        // Estela central agitada por la popa/hélice
        float prop = smoothstep(0.55 + max(behind, 0.0) * 0.11, 0.0, lat)
          * smoothstep(0.6, 1.5, behind)
          * (1.0 - smoothstep(2.5, 11.5, behind));
        float wNoise = 0.55 + 0.45 * smoothstep(-0.3, 0.8, n1 * 0.6 + n2 * 0.4);
        wakeFoam = (bow * 0.85 + vArm * 0.68 + prop * 0.46) * wNoise * spdK;
      }
    }

    float foam = clamp(edge * lace * 0.95 + shoreLip + whitecap * smoothstep(10.0, 26.0, dist) + wakeFoam, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.76, 0.86, 0.90), uSkyHorizon * 0.45 + 0.52, 0.55);
    foamCol = mix(foamCol, vec3(0.30, 0.36, 0.52), abyssF * 0.68);
    col = mix(col, foamCol, foam * mix(0.80, 0.50, abyssF));

    // Fosa abisal integrada en el agua (sin cortes por triángulos de ola)
    if (uAbyssHole.w > 0.5) {
      vec2 ar = (p - uAbyssHole.xy) / max(uAbyssHole.z, 0.001);
      float ad = length(ar);
      if (ad < 1.0) {
        float aang = atan(ar.y, ar.x);
        float swirl = 0.5 + 0.5 * sin(aang * 3.0 + ad * 7.5 - uTime * 0.65);
        float hole = pow(max(1.0 - ad, 0.0001), 1.35);
        float ringGlow = smoothstep(0.06, 0.0, abs(ad - 0.68)) * swirl;
        float aa = clamp(hole * 0.62 + ringGlow * 0.28, 0.0, 0.78);
        vec3 ac = mix(vec3(0.02, 0.03, 0.07), vec3(0.45, 0.18, 0.62), ringGlow * 0.8 + (1.0 - ad) * 0.18);
        col = mix(col, ac, aa);
      }
    }

    // Halos nocturnos de zonas de pesca y señuelo integrados en el mar
    if (uNight > 0.003) {
      float nSh = 0.78 + 0.22 * sin(p.x * 3.1 + uTime * 1.7) * sin(p.y * 2.7 - uTime * 1.3);
      float ng = 0.0;
      float nWarm = 0.0;
      if (uPool0.w > 0.5) {
        float pd = length(p - uPool0.xy) / max(uPool0.z, 0.001);
        if (pd < 1.0) {
          float c = pow(max(1.0 - pd, 0.0001), 1.65);
          ng = max(ng, c);
          nWarm = max(nWarm, c * max(1.0 - pd * 1.45, 0.0));
        }
      }
      if (uPool1.w > 0.5) {
        float pd = length(p - uPool1.xy) / max(uPool1.z, 0.001);
        if (pd < 1.0) {
          float c = pow(max(1.0 - pd, 0.0001), 1.65);
          ng = max(ng, c);
          nWarm = max(nWarm, c * max(1.0 - pd * 1.45, 0.0));
        }
      }
      if (uLurePool.w > 0.5) {
        float pd = length(p - uLurePool.xy) / max(uLurePool.z, 0.001);
        if (pd < 1.0) {
          float c = pow(max(1.0 - pd, 0.0001), 1.65);
          ng = max(ng, c);
          nWarm = max(nWarm, c * max(1.0 - pd * 1.45, 0.0));
        }
      }
      if (ng > 0.002) {
        float na = ng * uNight * nSh * 0.42;
        vec3 nc = mix(vec3(0.08, 0.52, 0.52), vec3(1.0, 0.84, 0.48), clamp(nWarm * 1.15, 0.0, 1.0));
        col += nc * na * (0.85 + 0.30 * max(N.y, 0.0));
      }
    }

    // Haz y halo de la lámpara del farero proyectados directamente sobre el mar
    if (uLampGeom.w > 0.003) {
      float lSh = 0.86 + 0.14 * sin(p.x * 2.4 + uTime * 2.1) * cos(p.y * 2.2 - uTime * 1.6);
      float la = 0.0;
      if (uLampGeom.z > 0.5) {
        vec2 rel = p - uLampPos;
        float along = dot(rel, uLampDir) / max(uLampGeom.x, 0.001);
        if (along > 0.0 && along < 1.0) {
          float lat = rel.x * (-uLampDir.y) + rel.y * uLampDir.x;
          float halfW = mix(0.14, 0.48, along) * uLampGeom.y;
          float side = abs(lat) / max(halfW, 0.001);
          float mask = (1.0 - smoothstep(0.35, 1.0, side))
            * smoothstep(0.0, 0.10, along)
            * pow(max(1.0 - along, 0.0001), 1.2);
          la = mask * uLampGeom.w * lSh;
        }
      } else {
        float ld = length(p - uLampPos) / max(uLampGeom.x, 0.001);
        if (ld < 1.0) {
          la = pow(max(1.0 - ld, 0.0001), 1.65) * uLampGeom.w * lSh;
        }
      }
      if (la > 0.002) {
        col += uLampColor * la * (0.85 + 0.25 * clamp(dot(N, V), 0.0, 1.0));
      }
    }

    // Niebla atmosférica sincronizada con scene.fog en modo normal y abisal
    float fogN = mix(95.0, 58.0, abyssF);
    float fogF = mix(248.0, 185.0, abyssF);
    col = clamp(mix(col, uFogColor, smoothstep(fogN, fogF, dist)), vec3(0.0), vec3(12.0));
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
    uAbyss: { value: 0 },
    uNight: { value: 0 },
    uDeep: color(0x0a2e3e),
    uShallow: color(0x1d6a7a),
    uSkyHorizon: color(0xff9a5c),
    uSkyZenith: color(0x14213d),
    uSunDir: { value: new THREE.Vector3(-0.9, 0.0, -0.45).normalize() },
    uSunColor: color(0xffd9a0),
    uFogColor: color(0xc97a6a),
    uGlint: { value: 1.6 },
    uLampPos: { value: new THREE.Vector2(0, 0) },
    uLampDir: { value: new THREE.Vector2(0, -1) },
    uLampGeom: { value: new THREE.Vector4(1, 1, 0, 0) },
    uLampColor: color(0xffdfa0),
    uBoatPos: { value: new THREE.Vector2(0, 0) },
    uBoatDir: { value: new THREE.Vector2(0, -1) },
    uBoatSpeed: { value: 0 },
    uPool0: { value: new THREE.Vector4(0, 0, 0, 0) },
    uPool1: { value: new THREE.Vector4(0, 0, 0, 0) },
    uLurePool: { value: new THREE.Vector4(0, 0, 0, 0) },
    uAbyssHole: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGround: { value: bakeGround() },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  // El mar llega de z = -375 a z = 245: cubre El Abismo, La Cueva y el horizonte norte
  mesh.position.set(0, 0, -65);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let seg = 0;
  function setSegments(s) {
    if (s === seg) return;
    seg = s;
    const next = new THREE.PlaneGeometry(380, 620, s, Math.round((s * 620) / 380));
    next.rotateX(-Math.PI / 2);
    mesh.geometry.dispose();
    mesh.geometry = next;
  }
  return {
    mesh,
    uniforms,
    heightAt: waveHeight,
    setQuality(q, softwareGl = false) {
      setSegments(softwareGl ? 54 : Math.round(q.waterSeg * 1.5));
    },
    update(t, boatX = 0, boatZ = 0, boatHeading = 0, boatSpeed = 0) {
      uniforms.uTime.value = t;
      uniforms.uBoatPos.value.set(boatX, boatZ);
      uniforms.uBoatDir.value.set(-Math.sin(boatHeading), -Math.cos(boatHeading));
      uniforms.uBoatSpeed.value = Math.abs(boatSpeed);
    },
  };
}