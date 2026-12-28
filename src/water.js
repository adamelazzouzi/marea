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
  uniform vec4 uLampGeom, uPool0, uPool1, uLurePool, uAbyssHole, uCavePool;
  uniform sampler2D uGround;
  varying vec3 vWorld;

  float wHash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float wNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(wHash(i), wHash(i + vec2(1.0, 0.0)), u.x),
      mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  float wFbm(vec2 p) {
    float s = 0.0, a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      s += a * wNoise(p);
      p = rot * p * 2.07 + vec2(11.3, 6.7);
      a *= 0.46;
    }
    return s;
  }
  // Campo de altura de olas cortas y picadas advectadas por la corriente (flujo hacia +Z / sur)
  float curHeight(vec2 q, float t) {
    float h = 0.0;
    float s1 = q.y - t * 6.4;
    float s2 = q.y - t * 9.8;
    float w1 = sin(dot(vec2(q.x, s1), vec2(0.32, 0.94)) * 1.15);
    float w2 = sin(dot(vec2(q.x, s1 * 0.92), vec2(-0.46, 0.88)) * 1.72 + 1.4);
    float w3 = sin(dot(vec2(q.x, s2), vec2(0.76, 0.65)) * 2.45 - 0.8);
    float boil = wFbm(vec2(q.x * 0.48 + w1 * 0.35, s1 * 0.30));
    float rip = wNoise(vec2(q.x * 1.65 - w2 * 0.25, s2 * 0.58));
    h = (w1 * 0.32 + w2 * 0.24 + w3 * 0.14) * (0.45 + boil * 0.95) + (boil - 0.5) * 0.55 + (rip - 0.5) * 0.22;
    return h;
  }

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

    // Geometría orgánica de la corriente del Abismo (fluye hacia +Z / sur, bordes serpenteantes naturales)
    float curMask = 0.0;
    float curLat = 0.0;
    float curT = 0.0;
    float curFlowX = 0.0;
    float curWarp = 0.0;
    float curH = 0.0;
    float curChop = 0.0;
    if (p.y < -60.0 && p.y > -126.0 && dist < 180.0) {
      curT = clamp((-p.y - 70.0) / 42.0, 0.0, 1.0);
      float curCenter = mix(12.2, 18.2, curT) + sin(p.y * 0.08 + 0.4) * 1.4;
      float curHalfW = mix(20.5, 16.5, curT);
      curWarp = (wFbm(vec2(p.x * 0.065, p.y * 0.055 - uTime * 0.18)) - 0.5) * 7.2;
      curFlowX = p.x - curCenter + curWarp * 0.48;
      curLat = abs(curFlowX) / curHalfW;
      float lenM = smoothstep(-60.0, -76.0, p.y + curWarp * 0.55) * smoothstep(-126.0, -102.0, p.y - curWarp * 0.45);
      float sideM = 1.0 - smoothstep(0.68, 1.04, curLat);
      curMask = lenM * sideM;
      if (curMask > 0.002) {
        // Gradiente real por diferencias finitas para normales físicas dentro de la corriente
        float eps = 0.28;
        vec2 cq = vec2(curFlowX, p.y);
        curH = curHeight(cq, uTime);
        float chX = curHeight(cq + vec2(eps, 0.0), uTime);
        float chZ = curHeight(cq + vec2(0.0, eps), uTime);
        vec2 curGrad = vec2(chX - curH, chZ - curH) / eps;
        curChop = length(curGrad);
        float curDetail = curMask * (1.0 - smoothstep(32.0, 165.0, dist));
        slope += curGrad * curDetail * 0.36;
      }
    }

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

    vec3 coveCol = mix(uDeep * vec3(1.02, 1.14, 1.14), uShallow * 1.02, 0.30);
    vec3 seaCol = mix(uDeep, uDeep * vec3(0.62, 0.74, 0.92), 0.72);
    vec3 deepCol = mix(coveCol, seaCol, seaGrad);
    deepCol = mix(deepCol, vec3(0.007, 0.013, 0.032), max(abyssF * 0.58, trench * 0.74));
    float shallowMask = (1.0 - smoothstep(0.10, 2.35, depth)) * (1.0 - seaGrad * 0.72);
    vec3 body = mix(deepCol, uShallow * 1.16, shallowMask);

    // Cáusticas animadas sutiles en aguas poco profundas alrededor de la isla
    if (shallowMask > 0.02 && dist < 56.0 && abyssF < 0.85) {
      float c1 = sin(p.x * 2.4 + uTime * 1.15 + cos(p.y * 1.9 - uTime * 0.8) * 1.4);
      float c2 = cos(p.y * 2.9 - uTime * 1.05 + sin(p.x * 2.2 + uTime * 0.7) * 1.3);
      float caust = pow(clamp(0.5 + 0.5 * c1 * c2, 0.0001, 1.0), 3.2);
      float caustFade = shallowMask * smoothstep(-0.02, 0.22, depth) * (1.0 - smoothstep(28.0, 56.0, dist));
      float caustDay = (1.0 - uNight * 0.65) * (1.0 - abyssF * 0.82);
      body += mix(uShallow, uSunColor, 0.30) * caust * caustFade * caustDay * 0.25;
    }

    // Dispersión subsuperficial turquesa en crestas + ligera absorción más fría dentro de la corriente
    float sss = pow(clamp(dot(V, -uSunDir + vec3(0.0, 0.25, 0.0)), 0.0001, 1.0), 3.2);
    float crest = smoothstep(-0.02, 0.26, swell + curH * curMask * 0.22);
    if (curMask > 0.004) {
      vec3 raceBody = mix(uDeep * vec3(0.68, 0.86, 0.96), vec3(0.015, 0.048, 0.072), 0.38 + curT * 0.28);
      body = mix(body, raceBody, curMask * 0.48);
    }
    vec3 sssTint = mix(uShallow, mix(uShallow, uDeep * 1.55, 0.58), seaGrad * 0.75);
    sssTint = mix(sssTint, vec3(0.07, 0.15, 0.24), max(abyssF * 0.72, trench * 0.78));
    if (curMask > 0.004) {
      sssTint = mix(sssTint, mix(vec3(0.11, 0.36, 0.42), vec3(0.06, 0.18, 0.28), abyssF * 0.75), curMask * 0.55);
    }
    body += sssTint * crest * (0.28 + sss * 0.45 * clamp(uGlint * 0.55, 0.22, 0.9)) * (1.0 - abyssF * 0.44);

    // Reflejo del cielo con Fresnel Schlick y calidez contenida hacia el sol/luna
    float fres = 0.035 + 0.965 * pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0001, 1.0), 4.4);
    vec3 R = reflect(-V, N);
    vec3 skyRef = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0001, 1.0), 0.56));
    float sunWrap = pow(max(dot(normalize(vec3(R.x, max(R.y, 0.02), R.z)), uSunDir), 0.0001), 5.0);
    skyRef += uSunColor * sunWrap * 0.11 * (1.0 - smoothstep(0.0, 0.45, R.y)) * (1.0 - abyssF * 0.74);
    float fresCap = mix(mix(0.70, 0.84, seaGrad), 0.66, abyssF);
    vec3 col = mix(body, skyRef, clamp(fres, 0.0, fresCap));

    // Camino de sol / luna con doble especular (destello nítido + halo danzante)
    vec3 hRaw = uSunDir + V;
    float hLen = dot(hRaw, hRaw);
    vec3 H = hLen > 1e-8 ? hRaw * inversesqrt(hLen) : N;
    float sp = clamp(dot(N, H), 0.0001, 1.0);
    float spark = 0.78 + 0.22 * sin(p.x * 7.3 + uTime * 3.1) * cos(p.y * 6.7 - uTime * 2.6);
    float specTight = pow(sp, 420.0) * 1.25 * spark;
    float specRoad = pow(sp, 48.0) * 0.08;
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
        float wakeNoise = 0.55 + 0.45 * smoothstep(-0.3, 0.8, n1 * 0.6 + n2 * 0.4);
        wakeFoam = (bow * 0.85 + vArm * 0.68 + prop * 0.46) * wakeNoise * spdK;
      }
    }

    float foam = clamp(edge * lace * 0.90 + shoreLip + whitecap * smoothstep(10.0, 26.0, dist) + wakeFoam, 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.68, 0.76, 0.80), uSkyHorizon * 0.40 + 0.44, 0.52);
    foamCol = mix(foamCol, vec3(0.24, 0.30, 0.42), abyssF * 0.70);
    col = mix(col, foamCol, foam * mix(0.74, 0.48, abyssF));

    // Espuma de corriente oceánica físicamente iluminada: crestas rompientes, filamentos Langmuir y líneas de cizalla
    if (curMask > 0.004) {
      float flowA = p.y - uTime * 6.2;
      float flowB = p.y - uTime * 9.6;
      float eddy = (wFbm(vec2(curFlowX * 0.19, flowA * 0.07)) - 0.5) * 4.8;
      float fx = curFlowX + eddy;

      // Encaje micro de burbujas (rompe cualquier aspecto borroso o pintado)
      float bubble1 = wNoise(vec2(fx * 2.2, flowA * 0.55));
      float bubble2 = wNoise(vec2(fx * 4.6 - 5.1, flowB * 0.95));
      float lacy = smoothstep(0.28, 0.86, bubble1 * 0.58 + bubble2 * 0.50);

      // Filamentos alargados de espuma (windrows reales arrastrados por el torrente)
      float streakA = wFbm(vec2(fx * 0.52, flowA * 0.105));
      float ridgeA = pow(clamp(1.0 - abs(streakA * 2.0 - 1.0), 0.0001, 1.0), 2.4);
      float streakB = wFbm(vec2(fx * 1.12 + 4.3, flowB * 0.17));
      float windrow = smoothstep(0.46, 0.92, ridgeA * 0.80 + streakB * 0.34) * (0.42 + 0.58 * lacy);

      // Líneas finas de convergencia/cizalla en los bordes del canal donde choca el agua rápida con la quieta
      float edgeN = (wFbm(vec2(fx * 0.45 + 12.7, flowA * 0.14)) - 0.5) * 0.16;
      float edgePos = abs(curLat - (0.80 + edgeN));
      float shearLine = (exp(-edgePos * edgePos * 210.0) * 0.88 + exp(-edgePos * edgePos * 38.0) * 0.28 * lacy)
        * smoothstep(0.24, 0.72, wNoise(vec2(curFlowX * 0.42, flowA * 0.16)));

      // Espuma blanca real amarrada exclusivamente a las crestas y pendientes pronunciadas del agua picada
      float crestMask = smoothstep(0.16, 0.58, curH) * smoothstep(0.24, 0.95, curChop);
      float whitecapCur = crestMask * (0.48 + 0.52 * lacy) * (1.0 - smoothstep(0.62, 1.02, curLat));

      float cFoam = clamp((shearLine * 0.92 + windrow * 0.42 + whitecapCur * 0.95) * curMask, 0.0, 0.94);

      // Iluminación física de la espuma: refleja el sol/luna y la bóveda del cielo igual que el resto del mar
      float foamNdotL = max(dot(N, uSunDir), 0.0);
      vec3 ambientFoam = mix(uSkyZenith, uSkyHorizon, 0.62) * mix(0.68, 0.46, uNight);
      vec3 sunFoam = uSunColor * (0.34 + 0.56 * foamNdotL) * (1.0 - abyssF * 0.65);
      vec3 foamAlb = vec3(0.86, 0.90, 0.92);
      vec3 litFoam = foamAlb * clamp(ambientFoam + sunFoam, vec3(0.08), vec3(1.15));
      col = mix(col, litFoam, cFoam * mix(0.86, 0.68, uNight * 0.45));
    }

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

    // Agua dorada viva de La Cueva del Rey (solo se enciende al lanzar el tótem)
    if (uCavePool.w > 0.004) {
      vec2 cr = (p - uCavePool.xy) / max(uCavePool.z, 0.001);
      float cd = length(cr);
      if (cd < 1.65) {
        float coreG = pow(max(1.0 - cd / 1.65, 0.0001), 1.35);
        float poolG = 1.0 - smoothstep(0.25, 1.08, cd);
        float cAng = atan(cr.y, cr.x);
        float rip = 0.55 + 0.45 * sin(cd * 16.0 - uTime * 2.8 + sin(cAng * 4.0 + uTime * 0.9) * 0.7);
        float goldCaust = pow(clamp(0.5 + 0.5 * sin(p.x * 1.9 + uTime * 1.4) * cos(p.y * 2.1 - uTime * 1.2), 0.0001, 1.0), 2.4);
        vec3 molten = mix(vec3(0.62, 0.34, 0.06), vec3(0.86, 0.68, 0.24), clamp(poolG * 0.7 + rip * 0.32, 0.0, 1.0));
        vec3 sparkG = vec3(0.95, 0.82, 0.46) * goldCaust * poolG * 0.32;
        float gStr = uCavePool.w;
        col = mix(col, molten, clamp(poolG * 0.70 * gStr, 0.0, 0.76));
        col += (molten * coreG * 0.30 + sparkG) * gStr;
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
        float na = ng * uNight * nSh * 0.26;
        vec3 nc = mix(vec3(0.06, 0.42, 0.42), vec3(0.88, 0.70, 0.38), clamp(nWarm * 1.15, 0.0, 1.0));
        col += nc * na * (0.85 + 0.25 * max(N.y, 0.0));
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
    uCavePool: { value: new THREE.Vector4(36, -261, 14.5, 0) },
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