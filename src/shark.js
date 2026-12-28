import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD, WAVES, waveHeight } from './config.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};

// ---------- Ruido determinista 2D para texturas PBR procedurales ----------
function hash2(ix, iy, p, seed) {
  const x = ((ix % p) + p) % p;
  const y = ((iy % p) + p) % p;
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2(u, v, periodU, periodV, seed, wrapU = true) {
  const x = u * periodU;
  const y = v * periodV;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const pU = wrapU ? periodU : 4096;
  const pV = 4096;
  const a = hash2(ix, iy, pU, seed);
  const b = hash2(ix + 1, iy, pU, seed);
  const c = hash2(ix, iy + 1, pU, seed);
  const d = hash2(ix + 1, iy + 1, pU, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm2(u, v, baseU, baseV, octaves, seed, wrapU = true) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let pu = baseU;
  let pv = baseV;
  for (let i = 0; i < octaves; i++) {
    sum += noise2(u, v, pu, pv, seed + i * 37, wrapU) * amp;
    norm += amp;
    amp *= 0.5;
    pu *= 2;
    pv *= 2;
  }
  return sum / norm;
}

function buildNormalFromHeight(heights, w, h, strength, wrapU = true) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = wrapU ? (x - 1 + w) % w : Math.max(0, x - 1);
      const xp = wrapU ? (x + 1) % w : Math.min(w - 1, x + 1);
      const dx = (heights[y * w + xp] - heights[y * w + xm]) * strength;
      const dy = (heights[yp * w + x] - heights[ym * w + x]) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const o = (y * w + x) * 4;
      data[o] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }
  return data;
}

function makeDataTex(data, w, h, srgb, wrapS = THREE.RepeatWrapping, wrapT = THREE.ClampToEdgeWrapping, aniso = 4) {
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.anisotropy = aniso;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------- Texturas PBR procedurales de gran tiburón blanco (cacheadas para ataque + merodeo) ----------
let _sharkTexCache = null;
function buildSharkTextures(maxAniso = 4) {
  if (_sharkTexCache && _sharkTexCache.maxAniso === maxAniso) return _sharkTexCache.tex;
  // 1) Piel del torso (u: circunferencia con costura oculta en vientre u=0/1; v: 0 hocico -> 1 cola)
  const W = 512;
  const H = 512;
  const albedo = new Uint8Array(W * H * 4);
  const rough = new Uint8Array(W * H * 4);
  const heights = new Float32Array(W * H);

  // Cicatrices de batalla / marcas de rastrillo realistas (en coordenadas [u, v, ang, len, wid])
  const scars = [
    { u: 0.34, v: 0.36, ang: 0.42, len: 0.11, wid: 0.0055, str: 0.85 },
    { u: 0.355, v: 0.38, ang: 0.42, len: 0.095, wid: 0.0045, str: 0.72 },
    { u: 0.37, v: 0.398, ang: 0.40, len: 0.08, wid: 0.004, str: 0.62 },
    { u: 0.66, v: 0.47, ang: -0.35, len: 0.13, wid: 0.006, str: 0.90 },
    { u: 0.64, v: 0.495, ang: -0.32, len: 0.10, wid: 0.0045, str: 0.70 },
    { u: 0.42, v: 0.63, ang: 0.18, len: 0.09, wid: 0.004, str: 0.60 },
    { u: 0.59, v: 0.29, ang: -0.55, len: 0.075, wid: 0.0038, str: 0.65 },
  ];

  for (let y = 0; y < H; y++) {
    const v = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const u = x / W;
      // a = -PI/2 (vientre u=0) -> 0 (flanco der u=0.25) -> PI/2 (lomo u=0.5) -> PI (flanco izq u=0.75)
      const a = -Math.PI * 0.5 + u * Math.PI * 2;
      const sa = Math.sin(a); // -1 vientre, +1 lomo
      const ca = Math.cos(a);
      const sideAbs = Math.abs(ca);

      const macro = fbm2(u, v, 8, 8, 4, 17, true);
      const mid = fbm2(u, v, 20, 22, 3, 53, true);
      // Dentículos dérmicos finos orientados a lo largo del eje del cuerpo
      const dent = noise2(u, v, 140, 210, 91, true) * 0.6 + noise2(u, v, 70, 95, 113, true) * 0.4;
      const streak = fbm2(u, v * 0.45, 32, 10, 2, 149, true);

      // Línea irregular icónica de contrasombreado del gran blanco
      const edgeWave = (macro - 0.5) * 0.24 + (mid - 0.5) * 0.10;
      // En el morro el blanco sube más cerca de la boca; detrás de la pectoral se perfila nítido
      const snoutLift = v < 0.20 ? lerp(0.10, -0.02, smooth(v / 0.20)) : 0;
      const boundary = -0.08 + snoutLift + edgeWave;
      const dorsalMask = smooth((sa - boundary + 0.09) / 0.18);

      // Lomo gris pizarra-azulado con ligero matiz bronceado húmedo cerca de la espina
      const spineDeep = smooth((sa - 0.35) / 0.65);
      const dR = lerp(0.24, 0.105, spineDeep) + (mid - 0.5) * 0.055 + (streak - 0.5) * 0.03;
      const dG = lerp(0.295, 0.135, spineDeep) + (mid - 0.5) * 0.055 + (streak - 0.5) * 0.03;
      const dB = lerp(0.365, 0.185, spineDeep) + (mid - 0.5) * 0.06 + (streak - 0.5) * 0.025;

      // Vientre marfil húmedo con ligeras sombras cálidas rosado-grisáceas bajo la garganta
      const throatPink = v > 0.06 && v < 0.27 ? Math.exp(-Math.pow((v - 0.15) / 0.08, 2)) * clamp((-sa - 0.35) / 0.65, 0, 1) * 0.20 : 0;
      const bR = 0.84 + (mid - 0.5) * 0.06 + throatPink * 0.06;
      const bG = 0.86 + (mid - 0.5) * 0.05 - throatPink * 0.09;
      const bB = 0.88 + (mid - 0.5) * 0.045 - throatPink * 0.10;

      let r = lerp(bR, dR, dorsalMask);
      let g = lerp(bG, dG, dorsalMask);
      let b = lerp(bB, dB, dorsalMask);

      // Oscurecimiento en la punta superior del morro
      if (v < 0.12 && sa > -0.1) {
        const noseDark = (1 - smooth(v / 0.12)) * clamp((sa + 0.1) / 0.9, 0, 1) * 0.28;
        r *= 1 - noseDark;
        g *= 1 - noseDark;
        b *= 1 - noseDark * 0.85;
      }

      // Mancha axilar oscura característica tras la aleta pectoral
      const axilV = (v - 0.39) / 0.048;
      const axilS = (sa - (-0.10)) / 0.14;
      const axilDist = axilV * axilV + axilS * axilS;
      if (axilDist < 2.2 && sideAbs > 0.55) {
        const axil = Math.exp(-axilDist * 1.4) * 0.55;
        r *= 1 - axil;
        g *= 1 - axil;
        b *= 1 - axil * 0.9;
      }

      // Oscurecimiento sutil alrededor de la cuenca del ojo
      const eyeV = (v - 0.132) / 0.024;
      const eyeS = (sa - 0.16) / 0.095;
      const eyeD = eyeV * eyeV + eyeS * eyeS;
      if (eyeD < 2.5 && sideAbs > 0.65) {
        const em = Math.exp(-eyeD * 1.3) * 0.38;
        r *= 1 - em;
        g *= 1 - em;
        b *= 1 - em;
      }

      // Relieve fino de dentículos y variación de rugosidad húmeda
      let hVal = 0.5 + (dent - 0.5) * 0.14 + (mid - 0.5) * 0.10;
      let rv = lerp(0.36, 0.25, dorsalMask) + (dent - 0.5) * 0.09 + (mid - 0.5) * 0.06;

      // Oscurecimiento suave del interior del hueco bucal
      if (v > 0.075 && v < 0.255 && sa < -0.58) {
        const mouthIn = smooth((-sa - 0.58) / 0.22) * Math.sin(clamp((v - 0.075) / 0.18, 0, 1) * Math.PI);
        r = lerp(r, 0.30, mouthIn * 0.65);
        g = lerp(g, 0.09, mouthIn * 0.65);
        b = lerp(b, 0.11, mouthIn * 0.65);
        rv = lerp(rv, 0.20, mouthIn * 0.7);
      }

      // Ampollas de Lorenzini: poros sensoriales oscuros en el morro
      if (v > 0.015 && v < 0.16 && sa < 0.32) {
        const poreCell = noise2(u, v, 96, 128, 223, true);
        if (poreCell > 0.915) {
          const pk = smooth((poreCell - 0.915) / 0.05) * (1 - smooth(v / 0.16)) * 0.65;
          r *= 1 - pk * 0.75;
          g *= 1 - pk * 0.75;
          b *= 1 - pk * 0.70;
          hVal -= pk * 0.18;
          rv += pk * 0.15;
        }
      }

      // Sombreado sutil de línea lateral
      const latLine = Math.exp(-Math.pow((sa - 0.12 + Math.sin(v * Math.PI * 1.4) * 0.04) / 0.018, 2)) * smooth(v / 0.25);
      r *= 1 - latLine * 0.09;
      g *= 1 - latLine * 0.09;
      b *= 1 - latLine * 0.08;
      hVal -= latLine * 0.04;

      // Cicatrices de batalla (más pálidas, ligeramente rosadas en el centro y más ásperas)
      let scarMax = 0;
      for (let s = 0; s < scars.length; s++) {
        const sc = scars[s];
        let du = u - sc.u;
        if (du > 0.5) du -= 1;
        if (du < -0.5) du += 1;
        const dv = v - sc.v;
        const cs = Math.cos(sc.ang);
        const sn = Math.sin(sc.ang);
        const along = du * cs + dv * sn;
        const across = -du * sn + dv * cs;
        const halfL = sc.len * 0.5;
        if (Math.abs(along) < halfL && Math.abs(across) < sc.wid * 2.5) {
          const taper = 1 - Math.pow(along / halfL, 2);
          const core = Math.exp(-Math.pow(across / (sc.wid * Math.max(0.25, taper)), 2)) * taper * sc.str;
          scarMax = Math.max(scarMax, core);
        }
      }
      if (scarMax > 0.01) {
        r = lerp(r, 0.76, scarMax * 0.72);
        g = lerp(g, 0.73, scarMax * 0.72);
        b = lerp(b, 0.72, scarMax * 0.70);
        hVal -= scarMax * 0.26;
        rv = lerp(rv, 0.56, scarMax * 0.8);
      }

      const idx = y * W + x;
      heights[idx] = hVal;
      const o = idx * 4;
      albedo[o] = Math.round(clamp(r, 0, 1) * 255);
      albedo[o + 1] = Math.round(clamp(g, 0, 1) * 255);
      albedo[o + 2] = Math.round(clamp(b, 0, 1) * 255);
      albedo[o + 3] = 255;
      const rvByte = Math.round(clamp(rv, 0.14, 0.92) * 255);
      rough[o] = rvByte;
      rough[o + 1] = rvByte;
      rough[o + 2] = rvByte;
      rough[o + 3] = 255;
    }
  }
  const normal = buildNormalFromHeight(heights, W, H, 2.2, true);

  // 2) Textura de aletas (u: borde de ataque -> salida; v: raíz -> punta)
  const FW = 256;
  const FH = 256;
  const fAlb = new Uint8Array(FW * FH * 4);
  const fRough = new Uint8Array(FW * FH * 4);
  const fH = new Float32Array(FW * FH);
  for (let y = 0; y < FH; y++) {
    const v = y / (FH - 1);
    for (let x = 0; x < FW; x++) {
      const u = x / (FW - 1);
      const grain = noise2(u, v, 84, 84, 307, false);
      const rays = 0.5 + 0.5 * Math.sin(u * 48 + fbm2(u, v, 6, 6, 2, 313, false) * 1.4);
      const mott = fbm2(u, v, 6, 6, 3, 331, false);
      const tipDark = smooth((v - 0.55) / 0.45) * 0.28;
      const leadDark = (1 - smooth(u / 0.25)) * 0.14;
      const trailWear = smooth((u - 0.86) / 0.14) * (0.25 + 0.35 * mott);
      const base = 0.86 + (mott - 0.5) * 0.18 + (rays - 0.5) * 0.06 - tipDark - leadDark;
      const r = clamp(base + trailWear * 0.12, 0.22, 1.0);
      const g = clamp(base + trailWear * 0.12, 0.24, 1.0);
      const b = clamp(base * 1.03 + trailWear * 0.11, 0.28, 1.0);
      const idx = y * FW + x;
      fH[idx] = 0.5 + (rays - 0.5) * 0.14 + (grain - 0.5) * 0.10;
      const o = idx * 4;
      fAlb[o] = Math.round(r * 255);
      fAlb[o + 1] = Math.round(g * 255);
      fAlb[o + 2] = Math.round(b * 255);
      fAlb[o + 3] = 255;
      const rv = Math.round(clamp(0.28 + (1 - rays) * 0.08 + trailWear * 0.22, 0.16, 0.8) * 255);
      fRough[o] = rv;
      fRough[o + 1] = rv;
      fRough[o + 2] = rv;
      fRough[o + 3] = 255;
    }
  }
  const fNormal = buildNormalFromHeight(fH, FW, FH, 1.9, false);

  // 3) Encías y paladar húmedos (fibroso carmesí-rosado)
  const GW = 256;
  const GH = 128;
  const gAlb = new Uint8Array(GW * GH * 4);
  const gRough = new Uint8Array(GW * GH * 4);
  const gH = new Float32Array(GW * GH);
  for (let y = 0; y < GH; y++) {
    const v = y / (GH - 1);
    for (let x = 0; x < GW; x++) {
      const u = x / GW;
      const vein = fbm2(u, v, 10, 6, 4, 401, true);
      const ridge = 0.5 + 0.5 * Math.sin(u * Math.PI * 22 + vein * 3.0);
      const gumRim = smooth((v - 0.58) / 0.42);
      const r = lerp(0.26, 0.66, gumRim) + (vein - 0.5) * 0.10 + (ridge - 0.5) * 0.04;
      const g = lerp(0.055, 0.25, gumRim) + (vein - 0.5) * 0.04;
      const b = lerp(0.075, 0.28, gumRim) + (vein - 0.5) * 0.04;
      const idx = y * GW + x;
      gH[idx] = 0.5 + (ridge - 0.5) * 0.28 + (vein - 0.5) * 0.22;
      const o = idx * 4;
      gAlb[o] = Math.round(clamp(r, 0, 1) * 255);
      gAlb[o + 1] = Math.round(clamp(g, 0, 1) * 255);
      gAlb[o + 2] = Math.round(clamp(b, 0, 1) * 255);
      gAlb[o + 3] = 255;
      const rv = Math.round(clamp(0.14 + (1 - vein) * 0.16, 0.08, 0.45) * 255);
      gRough[o] = rv;
      gRough[o + 1] = rv;
      gRough[o + 2] = rv;
      gRough[o + 3] = 255;
    }
  }
  const gNormal = buildNormalFromHeight(gH, GW, GH, 2.5, true);

  // 4) Ojo abisal (pupila negra profunda, iris azul-obsidiana sutil, borde escleral)
  const EW = 128;
  const EH = 128;
  const eAlb = new Uint8Array(EW * EH * 4);
  for (let y = 0; y < EH; y++) {
    for (let x = 0; x < EW; x++) {
      const dx = (x / (EW - 1)) * 2 - 1;
      const dy = (y / (EH - 1)) * 2 - 1;
      const rad = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const streak = 0.5 + 0.5 * Math.sin(ang * 26 + noise2(rad, ang * 0.15, 16, 16, 521) * 4);
      let r = 0.018, g = 0.022, b = 0.032;
      if (rad > 0.34 && rad < 0.72) {
        const irisK = Math.sin(((rad - 0.34) / 0.38) * Math.PI);
        r = lerp(0.018, 0.06 + streak * 0.03, irisK);
        g = lerp(0.022, 0.095 + streak * 0.045, irisK);
        b = lerp(0.032, 0.155 + streak * 0.06, irisK);
      } else if (rad >= 0.72 && rad < 0.90) {
        const sk = smooth((rad - 0.72) / 0.18);
        r = lerp(0.03, 0.58, sk);
        g = lerp(0.04, 0.60, sk);
        b = lerp(0.06, 0.63, sk);
      } else if (rad >= 0.90) {
        r = 0.72; g = 0.74; b = 0.76;
      }
      const o = (y * EW + x) * 4;
      eAlb[o] = Math.round(clamp(r, 0, 1) * 255);
      eAlb[o + 1] = Math.round(clamp(g, 0, 1) * 255);
      eAlb[o + 2] = Math.round(clamp(b, 0, 1) * 255);
      eAlb[o + 3] = 255;
    }
  }

  const tex = {
    skinMap: makeDataTex(albedo, W, H, true, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    skinRough: makeDataTex(rough, W, H, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    skinNormal: makeDataTex(normal, W, H, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    finMap: makeDataTex(fAlb, FW, FH, true, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    finRough: makeDataTex(fRough, FW, FH, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    finNormal: makeDataTex(fNormal, FW, FH, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    gumMap: makeDataTex(gAlb, GW, GH, true, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    gumRough: makeDataTex(gRough, GW, GH, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    gumNormal: makeDataTex(gNormal, GW, GH, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, maxAniso),
    eyeMap: makeDataTex(eAlb, EW, EH, true, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, maxAniso),
  };
  _sharkTexCache = { maxAniso, tex };
  return tex;
}

// ---------- Inyección GPU de ondulación carangiforme sin costuras ----------
function patchSwimShader(mat, swimUniforms, tag) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSwimTime = swimUniforms.uSwimTime;
    shader.uniforms.uSwimAmp = swimUniforms.uSwimAmp;
    shader.vertexShader =
      `uniform float uSwimTime;\nuniform float uSwimAmp;\n` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          {
            // Solo flexiona desde el hombro hacia atrás (cabeza y mandíbulas intactas)
            float tBody = clamp((0.30 - position.z) / 3.90, 0.0, 1.0);
            float ampEnv = tBody * tBody * (0.28 + 0.72 * tBody);
            float phase = uSwimTime + position.z * 1.48;
            float dAmp = (2.0 * 0.28 * tBody + 3.0 * 0.72 * tBody * tBody) / -3.90;
            float dPhase = 1.48;
            float slope = uSwimAmp * (dAmp * sin(phase) + ampEnv * cos(phase) * dPhase);
            // Rota la normal local alrededor de Y para que los brillos húmedos ondulen fielmente
            float c = 1.0 / sqrt(1.0 + slope * slope);
            float s = slope * c;
            float nx = objectNormal.x * c - objectNormal.z * s;
            float nz = objectNormal.x * s + objectNormal.z * c;
            objectNormal.x = nx;
            objectNormal.z = nz;
          }`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          {
            float tBody = clamp((0.30 - position.z) / 3.90, 0.0, 1.0);
            float ampEnv = tBody * tBody * (0.28 + 0.72 * tBody);
            float phase = uSwimTime + position.z * 1.48;
            transformed.x += sin(phase) * ampEnv * uSwimAmp;
          }`
        );
  };
  mat.customProgramCacheKey = () => `shark-swim-${tag}`;
}

// ---------- Perfil anatómico interpolado del gran tiburón blanco ----------
const SHARK_LEN = 4.35;
const SNOUT_Z = 1.52;
const STATIONS = [
  { v: 0.000, rx: 0.032, ryTop: 0.026, ryBot: 0.020, yOff: 0.020, keel: 0.0 },
  { v: 0.024, rx: 0.145, ryTop: 0.115, ryBot: 0.082, yOff: 0.024, keel: 0.0 },
  { v: 0.060, rx: 0.258, ryTop: 0.205, ryBot: 0.148, yOff: 0.026, keel: 0.0 },
  { v: 0.110, rx: 0.352, ryTop: 0.285, ryBot: 0.228, yOff: 0.026, keel: 0.0 },
  { v: 0.175, rx: 0.432, ryTop: 0.365, ryBot: 0.315, yOff: 0.028, keel: 0.0 },
  { v: 0.260, rx: 0.505, ryTop: 0.455, ryBot: 0.398, yOff: 0.030, keel: 0.0 },
  { v: 0.365, rx: 0.552, ryTop: 0.515, ryBot: 0.448, yOff: 0.030, keel: 0.0 },
  { v: 0.485, rx: 0.520, ryTop: 0.485, ryBot: 0.415, yOff: 0.022, keel: 0.0 },
  { v: 0.610, rx: 0.415, ryTop: 0.390, ryBot: 0.325, yOff: 0.012, keel: 0.0 },
  { v: 0.740, rx: 0.282, ryTop: 0.268, ryBot: 0.225, yOff: 0.004, keel: 0.06 },
  { v: 0.855, rx: 0.190, ryTop: 0.165, ryBot: 0.148, yOff: 0.000, keel: 0.35 },
  { v: 0.945, rx: 0.165, ryTop: 0.112, ryBot: 0.105, yOff: 0.000, keel: 0.72 },
  { v: 1.000, rx: 0.095, ryTop: 0.102, ryBot: 0.098, yOff: 0.000, keel: 0.45 },
];

function sampleStation(v) {
  const c = clamp(v, 0, 1);
  let i = 0;
  while (i < STATIONS.length - 2 && STATIONS[i + 1].v < c) i++;
  const s0 = STATIONS[Math.max(0, i - 1)];
  const s1 = STATIONS[i];
  const s2 = STATIONS[i + 1];
  const s3 = STATIONS[Math.min(STATIONS.length - 1, i + 2)];
  const span = Math.max(1e-5, s2.v - s1.v);
  const t = clamp((c - s1.v) / span, 0, 1);
  const t2 = t * t;
  const t3 = t2 * t;
  const cr = (p0, p1, p2, p3) =>
    0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  return {
    rx: Math.max(0.015, cr(s0.rx, s1.rx, s2.rx, s3.rx)),
    ryTop: Math.max(0.015, cr(s0.ryTop, s1.ryTop, s2.ryTop, s3.ryTop)),
    ryBot: Math.max(0.015, cr(s0.ryBot, s1.ryBot, s2.ryBot, s3.ryBot)),
    yOff: cr(s0.yOff, s1.yOff, s2.yOff, s3.yOff),
    keel: clamp(cr(s0.keel, s1.keel, s2.keel, s3.keel), 0, 1),
  };
}

function evalTorsoPoint(v, a) {
  const st = sampleStation(v);
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const z = SNOUT_Z - v * SHARK_LEN;

  // Quilla lateral del pedúnculo caudal (típica de lámnidos / gran blanco)
  const keelFlare = st.keel * Math.pow(Math.abs(ca), 5.5) * 0.088;
  // Lomo suavemente ojival, vientre ligeramente más ancho y plano
  const widthFlat = sa < 0 && v > 0.18 && v < 0.62 ? 1 + (-sa) * 0.055 * Math.sin(((v - 0.18) / 0.44) * Math.PI) : 1;
  const dorsalPinch = sa > 0.55 && v > 0.25 && v < 0.85 ? 1 - (sa - 0.55) * 0.14 : 1;
  let rx = st.rx * widthFlat * dorsalPinch + keelFlare;

  let ry = sa >= 0 ? st.ryTop : st.ryBot;
  // Ligera cresta muscular dorsal sobre los hombros
  if (sa > 0.72 && v > 0.20 && v < 0.55) {
    ry += (sa - 0.72) * 0.065 * Math.sin(((v - 0.20) / 0.35) * Math.PI);
  }

  let x = ca * rx;
  let y = sa * ry + st.yOff;

  // Arco superciliar (ceja) y ligera cuenca orbital para ojos hundidos realistas
  const sideAbs = Math.abs(ca);
  if (sideAbs > 0.65 && v > 0.095 && v < 0.185) {
    const dv = (v - 0.132) / 0.025;
    const ds = (sa - 0.16) / 0.095;
    const orbital = Math.exp(-(dv * dv + ds * ds) * 1.15);
    const brow = Math.exp(-(Math.pow((v - 0.130) / 0.036, 2) + Math.pow((sa - 0.30) / 0.085, 2)));
    x -= Math.sign(ca) * orbital * 0.036;
    x += Math.sign(ca) * brow * 0.028;
    y += brow * 0.022;
  }

  // Hendiduras branquiales esculpidas directamente en el flanco
  if (sideAbs > 0.78 && v > 0.19 && v < 0.345 && sa > -0.34 && sa < 0.28) {
    const sMask = Math.sin(clamp((sa + 0.34) / 0.62, 0, 1) * Math.PI);
    for (let g = 0; g < 5; g++) {
      const gv = 0.214 + g * 0.0245 + (sa + 0.05) * 0.028;
      const dist = (v - gv) / 0.0052;
      if (Math.abs(dist) < 2.2) {
        const furrow = Math.exp(-dist * dist * 1.2) * sMask;
        x -= Math.sign(ca) * furrow * 0.024;
      }
    }
  }

  // Cavidad bucal real excavada bajo el morro (la mandíbula superior sobresale con naturalidad)
  if (v > 0.068 && v < 0.258 && sa < -0.14) {
    const uMouth = clamp((v - 0.068) / 0.190, 0, 1);
    const archLen = Math.sin(Math.pow(uMouth, 0.72) * Math.PI);
    const depthK = smooth((-sa - 0.14) / 0.42);
    const carve = archLen * depthK;
    y += carve * 0.245;
    if (v > 0.085 && v < 0.22) {
      x *= 1 - carve * 0.13;
    }
  }

  return { x, y, z };
}

function buildTorsoGeometry() {
  const rings = 44;
  const segs = 36;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const v = i / rings;
    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const a = -Math.PI * 0.5 + u * Math.PI * 2;
      const p = evalTorsoPoint(v, a);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  // Tapón frontal del morro (+Z) y trasero del pedúnculo (-Z) para malla cerrada
  const noseIdx = positions.length / 3;
  positions.push(0, 0.020, SNOUT_Z + 0.026);
  uvs.push(0.5, 0.0);
  for (let j = 0; j < segs; j++) {
    indices.push(noseIdx, j, j + 1);
  }

  const tailIdx = positions.length / 3;
  const tailBase = rings * stride;
  positions.push(0, 0, SNOUT_Z - SHARK_LEN - 0.03);
  uvs.push(0.5, 1.0);
  for (let j = 0; j < segs; j++) {
    indices.push(tailIdx, tailBase + j + 1, tailBase + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ---------- Constructor de aletas 3D con perfil aerodinámico (NACA) ----------
function evalPolyline(pts, t) {
  const n = pts.length - 1;
  const f = clamp(t, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(f));
  const u = f - i;
  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(n, i + 2)];
  const u2 = u * u;
  const u3 = u2 * u;
  const cr = (a, b, c, d) =>
    0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
  return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2] ?? 0, p1[2] ?? 0, p2[2] ?? 0, p3[2] ?? 0)];
}

function buildAirfoilFinGeo({
  leadingPts,
  trailingPts,
  baseThickness = 0.09,
  tipThickness = 0.012,
  segSpan = 14,
  segChord = 10,
  horizontal = false,
  camber = 0,
  colorFn = null,
}) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const chordStride = segChord + 1;
  const sideVerts = (segSpan + 1) * chordStride;
  const cTmp = new THREE.Color();

  const airfoil = (u) => 5.0 * (0.2969 * Math.sqrt(Math.max(0, u)) - 0.1260 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1015 * u * u * u * u);

  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1;
    for (let i = 0; i <= segSpan; i++) {
      const v = i / segSpan;
      const lead = evalPolyline(leadingPts, v);
      const trail = evalPolyline(trailingPts, v);
      const halfT = lerp(baseThickness, tipThickness, Math.pow(v, 0.72)) * 0.5;
      for (let j = 0; j <= segChord; j++) {
        const u = 0.5 * (1 - Math.cos((j / segChord) * Math.PI));
        let px = lerp(lead[0], trail[0], u);
        let py = lerp(lead[1], trail[1], u);
        const pz = lerp(lead[2], trail[2], u);
        const thick = airfoil(u) * halfT * 1.48;
        const camb = Math.sin(u * Math.PI) * camber * (1 - v * 0.5);
        if (horizontal) {
          py += sign * thick + camb;
        } else {
          px += sign * thick + camb;
        }
        positions.push(px, py, pz);
        uvs.push(u, v);
        if (colorFn) {
          colorFn(cTmp, sign, u, v);
          colors.push(cTmp.r, cTmp.g, cTmp.b);
        }
      }
    }
  }

  const triOut = (i0, i1, i2, wantAxis, wantSign) => {
    const ax = positions[i1 * 3] - positions[i0 * 3];
    const ay = positions[i1 * 3 + 1] - positions[i0 * 3 + 1];
    const az = positions[i1 * 3 + 2] - positions[i0 * 3 + 2];
    const bx = positions[i2 * 3] - positions[i0 * 3];
    const by = positions[i2 * 3 + 1] - positions[i0 * 3 + 1];
    const bz = positions[i2 * 3 + 2] - positions[i0 * 3 + 2];
    const nx = ay * bz - az * by;
    const ny = az * bx - ax * bz;
    const nz = ax * by - ay * bx;
    const val = wantAxis === 0 ? nx : wantAxis === 1 ? ny : nz;
    if (val * wantSign >= 0) indices.push(i0, i1, i2);
    else indices.push(i0, i2, i1);
  };

  const axis = horizontal ? 1 : 0;
  for (let side = 0; side < 2; side++) {
    const sign = side === 0 ? 1 : -1;
    const off = side * sideVerts;
    for (let i = 0; i < segSpan; i++) {
      for (let j = 0; j < segChord; j++) {
        const a = off + i * chordStride + j;
        const b = a + chordStride;
        const c = b + 1;
        const d = a + 1;
        triOut(a, b, d, axis, sign);
        triOut(b, c, d, axis, sign);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ---------- Geometría de diente triangular ancho y curvado de gran blanco ----------
function buildToothBladeGeo(width = 0.044, height = 0.095, thick = 0.015, curveBack = 0.010, lowerNarrow = false) {
  const rows = 5;
  const cols = 6;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    const wScale = lowerNarrow
      ? Math.pow(1 - v, 0.88) * (1 + Math.sin(v * Math.PI) * 0.06)
      : Math.pow(1 - v, 0.72) * (1 - v * 0.25);
    const tScale = Math.pow(1 - v, 0.90);
    const serrate = i > 0 && i < rows ? (i % 2 === 0 ? 1.09 : 0.95) : 1.0;
    const hw = Math.max(0.0012, width * 0.5 * wScale * serrate);
    const ht = Math.max(0.0008, thick * 0.5 * tScale);
    const y = v * height;
    const zCurve = -v * v * curveBack;

    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = ca * hw;
      const z = sa * Math.abs(sa) * ht + zCurve;
      positions.push(x, y, z);
      uvs.push(j / cols, v);
    }
  }

  const stride = cols + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ---------- Arco de encía superior / inferior ----------
function buildGumArchGeo({ rx = 0.295, rz = 0.34, tubeR = 0.055, yScale = 1.0, zOffset = 0 }) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-rx * 0.98, 0.00, zOffset - rz * 0.40),
    new THREE.Vector3(-rx * 0.88, 0.01, zOffset + rz * 0.22),
    new THREE.Vector3(-rx * 0.48, 0.02, zOffset + rz * 0.78),
    new THREE.Vector3(0.0, 0.025, zOffset + rz * 0.98),
    new THREE.Vector3(rx * 0.48, 0.02, zOffset + rz * 0.78),
    new THREE.Vector3(rx * 0.88, 0.01, zOffset + rz * 0.22),
    new THREE.Vector3(rx * 0.98, 0.00, zOffset - rz * 0.40),
  ]);
  const geo = new THREE.TubeGeometry(curve, 24, tubeR, 10, false);
  geo.scale(1.0, yScale, 1.0);
  return geo;
}

// ---------- Mandíbula inferior orgánica en forma de U ----------
function buildMandibleOuterGeo() {
  const segU = 18;
  const segV = 12;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  const bellyCol = new THREE.Color(0xdbe3e8);
  const rimCol = new THREE.Color(0xa65056);
  const throatCol = new THREE.Color(0xc4ccd2);
  const cTmp = new THREE.Color();

  for (let i = 0; i <= segV; i++) {
    const v = i / segV;
    const width = lerp(0.32, 0.04, Math.pow(v, 1.65));
    const depth = lerp(0.145, 0.052, v);
    const z = lerp(-0.08, 0.56, v);
    const yBase = lerp(-0.05, 0.00, v);
    for (let j = 0; j <= segU; j++) {
      const u = j / segU;
      const a = Math.PI + u * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = ca * width;
      const y = sa * depth + yBase;
      positions.push(x, y, z + Math.abs(ca) * -0.055 * v);
      uvs.push(u, v);

      const rim = Math.pow(Math.abs(ca), 4.0) * smooth((v - 0.15) / 0.85);
      cTmp.copy(bellyCol).lerp(throatCol, 1 - v).lerp(rimCol, rim * 0.25);
      colors.push(cTmp.r, cTmp.g, cTmp.b);
    }
  }

  const stride = segU + 1;
  for (let i = 0; i < segV; i++) {
    for (let j = 0; j < segU; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ---------- Hendiduras branquiales curvas ceñidas al contorno del torso ----------
function buildGillSlitsGeo() {
  const parts = [];
  for (const side of [-1, 1]) {
    for (let g = 0; g < 5; g++) {
      const pts = [];
      const lenSteps = 8;
      for (let k = 0; k <= lenSteps; k++) {
        const s = lerp(-0.27 + g * 0.015, 0.22 - g * 0.012, k / lenSteps);
        const a = side > 0 ? Math.asin(s) : Math.PI - Math.asin(s);
        const v = 0.214 + g * 0.0245 + (s + 0.05) * 0.028;
        const p = evalTorsoPoint(v, a);
        pts.push(new THREE.Vector3(p.x + side * 0.004, p.y, p.z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const slit = new THREE.TubeGeometry(curve, 12, 0.011 - g * 0.0008, 6, false);
      parts.push(slit);
    }
  }
  return mergeGeometries(parts, false);
}

// ---------- Construcción completa del gran tiburón blanco ----------
function buildSharkMesh(isSoftwareGl = false) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const tex = buildSharkTextures(isSoftwareGl ? 1 : 4);
  const swimUniforms = {
    uSwimTime: { value: 0 },
    uSwimAmp: { value: 0.24 },
  };

  const makeWetMat = (opts, physOpts = {}) =>
    isSoftwareGl
      ? new THREE.MeshStandardMaterial(opts)
      : new THREE.MeshPhysicalMaterial({ ...opts, ...physOpts });

  // Piel principal húmeda del torso (con ondulación GPU y dentículos dérmicos)
  const skinMat = makeWetMat(
    {
      map: tex.skinMap,
      roughnessMap: tex.skinRough,
      normalMap: tex.skinNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1.0,
      metalness: 0.06,
      envMapIntensity: 1.25,
    },
    { clearcoat: 0.72, clearcoatRoughness: 0.16 },
  );
  patchSwimShader(skinMat, swimUniforms, 'torso');

  // Aletas (contrasombreadas con vertexColors + textura fibrosa + ondulación sincronizada)
  const finSwimMat = makeWetMat(
    {
      map: tex.finMap,
      roughnessMap: tex.finRough,
      normalMap: tex.finNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      vertexColors: true,
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 1.15,
    },
    { clearcoat: 0.62, clearcoatRoughness: 0.20 },
  );
  patchSwimShader(finSwimMat, swimUniforms, 'fins');

  // Aletas rígidas anteriores (pectorales)
  const finRigidMat = makeWetMat(
    {
      map: tex.finMap,
      roughnessMap: tex.finRough,
      normalMap: tex.finNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      vertexColors: true,
      roughness: 1.0,
      metalness: 0.05,
      envMapIntensity: 1.15,
    },
    { clearcoat: 0.62, clearcoatRoughness: 0.20 },
  );

  // Encías, paladar y lengua húmeda
  const gumMat = makeWetMat(
    {
      map: tex.gumMap,
      roughnessMap: tex.gumRough,
      normalMap: tex.gumNormal,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughness: 1.0,
      metalness: 0.04,
      side: THREE.DoubleSide,
      envMapIntensity: 1.1,
    },
    { clearcoat: 0.85, clearcoatRoughness: 0.12 },
  );

  const mawDarkMat = new THREE.MeshStandardMaterial({
    color: 0x26060b,
    roughness: 0.55,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const lowerSkinMat = makeWetMat(
    {
      vertexColors: true,
      roughnessMap: tex.skinRough,
      roughness: 0.92,
      metalness: 0.04,
      side: THREE.DoubleSide,
    },
    { clearcoat: 0.6, clearcoatRoughness: 0.2 },
  );

  const toothMat = makeWetMat(
    {
      color: 0xf4efe4,
      roughness: 0.16,
      metalness: 0.06,
      envMapIntensity: 1.25,
    },
    { clearcoat: 0.75, clearcoatRoughness: 0.08 },
  );

  const eyeMat = makeWetMat(
    {
      map: tex.eyeMap,
      roughness: 0.08,
      metalness: 0.15,
      envMapIntensity: 1.5,
    },
    { clearcoat: 1.0, clearcoatRoughness: 0.04 },
  );

  const gillMat = new THREE.MeshStandardMaterial({
    color: 0x160f13,
    roughness: 0.72,
    metalness: 0.02,
  });

  // 1. Torso de alta resolución (44x36 con cavidad bucal, cuencas, cejas, branquias y quillas)
  const torso = new THREE.Mesh(buildTorsoGeometry(), skinMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  const dorsalCol = new THREE.Color(0x22303e);
  const dorsalDark = new THREE.Color(0x16202b);
  const bellyCol = new THREE.Color(0xdde5ea);
  const tipDark = new THREE.Color(0x101720);

  const dorsalFinColor = (c, _sign, u, v) => {
    c.copy(dorsalCol).lerp(dorsalDark, v * 0.55 + (1 - u) * 0.2);
  };
  const pecFinColor = (c, sign, u, v) => {
    if (sign > 0) {
      c.copy(dorsalCol).lerp(dorsalDark, v * 0.65);
    } else {
      const tip = smooth((v - 0.66) / 0.28) * 0.88 + smooth((u - 0.72) / 0.28) * smooth((v - 0.35) / 0.45) * 0.45;
      c.copy(bellyCol).lerp(tipDark, clamp(tip, 0, 1));
    }
  };
  const pelvicColor = (c, sign, _u, v) => {
    c.copy(sign > 0 ? dorsalCol : bellyCol).lerp(dorsalDark, v * 0.45);
  };

  // 2. Primera aleta dorsal icónica
  const dorsal1Geo = buildAirfoilFinGeo({
    leadingPts: [
      [0, 0.40, 0.58],
      [0, 0.78, 0.22],
      [0, 1.18, -0.10],
      [0, 1.44, -0.26],
    ],
    trailingPts: [
      [0, 0.38, -0.32],
      [0, 0.68, -0.20],
      [0, 1.06, -0.24],
      [0, 1.40, -0.33],
    ],
    baseThickness: 0.145,
    tipThickness: 0.016,
    segSpan: 16,
    segChord: 10,
    horizontal: false,
    colorFn: dorsalFinColor,
  });
  const dorsal1 = new THREE.Mesh(dorsal1Geo, finSwimMat);
  dorsal1.castShadow = true;
  body.add(dorsal1);

  // Segunda aleta dorsal
  const dorsal2Geo = buildAirfoilFinGeo({
    leadingPts: [
      [0, 0.16, -1.62],
      [0, 0.33, -1.86],
      [0, 0.43, -1.97],
    ],
    trailingPts: [
      [0, 0.14, -1.94],
      [0, 0.28, -1.93],
      [0, 0.41, -2.01],
    ],
    baseThickness: 0.055,
    tipThickness: 0.010,
    segSpan: 8,
    segChord: 6,
    horizontal: false,
    colorFn: dorsalFinColor,
  });
  body.add(new THREE.Mesh(dorsal2Geo, finSwimMat));

  // Aleta anal ventral
  const analGeo = buildAirfoilFinGeo({
    leadingPts: [
      [0, -0.13, -1.78],
      [0, -0.28, -1.97],
      [0, -0.36, -2.07],
    ],
    trailingPts: [
      [0, -0.11, -2.04],
      [0, -0.24, -2.04],
      [0, -0.34, -2.11],
    ],
    baseThickness: 0.048,
    tipThickness: 0.010,
    segSpan: 7,
    segChord: 6,
    horizontal: false,
    colorFn: (c, _sign, _u, v) => c.copy(bellyCol).lerp(dorsalCol, v * 0.65),
  });
  body.add(new THREE.Mesh(analGeo, finSwimMat));

  // 3. Aletas pectorales largas en perfil de ala hidrodinámica
  const pecLobeGeo = buildAirfoilFinGeo({
    leadingPts: [
      [0.34, -0.10, 0.56],
      [0.82, -0.20, 0.16],
      [1.26, -0.30, -0.26],
      [1.58, -0.37, -0.58],
    ],
    trailingPts: [
      [0.30, -0.11, -0.02],
      [0.74, -0.21, -0.22],
      [1.18, -0.30, -0.44],
      [1.54, -0.37, -0.64],
    ],
    baseThickness: 0.092,
    tipThickness: 0.011,
    segSpan: 14,
    segChord: 10,
    horizontal: true,
    camber: 0.025,
    colorFn: pecFinColor,
  });
  const pecRight = new THREE.Mesh(pecLobeGeo, finRigidMat);
  pecRight.castShadow = true;
  body.add(pecRight);

  const pecLeftGeo = buildAirfoilFinGeo({
    leadingPts: [
      [-0.34, -0.10, 0.56],
      [-0.82, -0.20, 0.16],
      [-1.26, -0.30, -0.26],
      [-1.58, -0.37, -0.58],
    ],
    trailingPts: [
      [-0.30, -0.11, -0.02],
      [-0.74, -0.21, -0.22],
      [-1.18, -0.30, -0.44],
      [-1.54, -0.37, -0.64],
    ],
    baseThickness: 0.092,
    tipThickness: 0.011,
    segSpan: 14,
    segChord: 10,
    horizontal: true,
    camber: 0.025,
    colorFn: pecFinColor,
  });
  const pecLeft = new THREE.Mesh(pecLeftGeo, finRigidMat);
  pecLeft.castShadow = true;
  body.add(pecLeft);

  // Aletas pélvicas
  const pelvGeo = buildAirfoilFinGeo({
    leadingPts: [
      [0.14, -0.22, -0.94],
      [0.38, -0.34, -1.16],
      [0.52, -0.40, -1.31],
    ],
    trailingPts: [
      [0.12, -0.22, -1.24],
      [0.32, -0.33, -1.28],
      [0.49, -0.39, -1.35],
    ],
    baseThickness: 0.042,
    tipThickness: 0.009,
    segSpan: 8,
    segChord: 6,
    horizontal: true,
    colorFn: pelvicColor,
  });
  const pelvLeftGeo = buildAirfoilFinGeo({
    leadingPts: [
      [-0.14, -0.22, -0.94],
      [-0.38, -0.34, -1.16],
      [-0.52, -0.40, -1.31],
    ],
    trailingPts: [
      [-0.12, -0.22, -1.24],
      [-0.32, -0.33, -1.28],
      [-0.49, -0.39, -1.35],
    ],
    baseThickness: 0.042,
    tipThickness: 0.009,
    segSpan: 8,
    segChord: 6,
    horizontal: true,
    colorFn: pelvicColor,
  });
  body.add(new THREE.Mesh(pelvGeo, finSwimMat));
  body.add(new THREE.Mesh(pelvLeftGeo, finSwimMat));

  // 4. Aleta caudal heterocerca en media luna
  const caudalUpperGeo = buildAirfoilFinGeo({
    leadingPts: [
      [0, 0.03, -2.62],
      [0, 0.44, -2.98],
      [0, 0.90, -3.32],
      [0, 1.24, -3.52],
    ],
    trailingPts: [
      [0, 0.00, -2.92],
      [0, 0.36, -3.14],
      [0, 0.80, -3.40],
      [0, 1.18, -3.58],
    ],
    baseThickness: 0.088,
    tipThickness: 0.011,
    segSpan: 14,
    segChord: 8,
    horizontal: false,
    colorFn: dorsalFinColor,
  });
  const caudalLowerGeo = buildAirfoilFinGeo({
    leadingPts: [
      [0, -0.02, -2.62],
      [0, -0.36, -2.92],
      [0, -0.74, -3.18],
      [0, -0.96, -3.30],
    ],
    trailingPts: [
      [0, 0.01, -2.92],
      [0, -0.30, -3.08],
      [0, -0.66, -3.26],
      [0, -0.91, -3.35],
    ],
    baseThickness: 0.078,
    tipThickness: 0.010,
    segSpan: 12,
    segChord: 8,
    horizontal: false,
    colorFn: (c, _sign, u, v) => c.copy(dorsalCol).lerp(bellyCol, 0.25 * (1 - u) * (1 - v)).lerp(dorsalDark, v * 0.55),
  });
  const caudalUpper = new THREE.Mesh(caudalUpperGeo, finSwimMat);
  const caudalLower = new THREE.Mesh(caudalLowerGeo, finSwimMat);
  caudalUpper.castShadow = true;
  caudalLower.castShadow = true;
  body.add(caudalUpper, caudalLower);

  // 5. Hendiduras branquiales curvas ceñidas al casco
  body.add(new THREE.Mesh(buildGillSlitsGeo(), gillMat));

  // Orificios nasales bajo la punta del morro
  const nostrilGeo = new THREE.SphereGeometry(0.024, 8, 6);
  nostrilGeo.scale(1.6, 0.55, 0.72);
  for (const side of [-1, 1]) {
    const n = new THREE.Mesh(nostrilGeo, gillMat);
    n.position.set(side * 0.095, -0.042, 1.36);
    n.rotation.y = side * -0.45;
    n.rotation.z = side * 0.22;
    body.add(n);
  }

  // 6. Ojos oscuros abisales con rotación de mordida (eye-roll)
  const eyePivots = [];
  const eyeGeo = new THREE.SphereGeometry(0.068, 18, 14);
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    const pEye = evalTorsoPoint(0.132, side > 0 ? Math.asin(0.16) : Math.PI - Math.asin(0.16));
    pivot.position.set(pEye.x - side * 0.015, pEye.y, pEye.z);
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.rotation.y = side > 0 ? -0.30 : Math.PI + 0.30;
    eye.scale.set(0.76, 1.0, 1.0);
    pivot.add(eye);
    body.add(pivot);
    eyePivots.push({ pivot, side });
  }

  // 7. Interior de fauces profundo, encía superior protrusible y doble hilera de dientes serrados
  const palate = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), mawDarkMat);
  palate.scale.set(0.95, 0.72, 1.38);
  palate.position.set(0, -0.04, 0.80);
  body.add(palate);

  const upperGumPivot = new THREE.Group();
  upperGumPivot.position.set(0, -0.025, 0.82);
  body.add(upperGumPivot);

  upperGumPivot.add(new THREE.Mesh(buildGumArchGeo({ rx: 0.305, rz: 0.37, tubeR: 0.060, yScale: 0.92, zOffset: 0.06 }), gumMat));

  const upperToothParts = [];
  const upBladePrimary = buildToothBladeGeo(0.056, 0.118, 0.018, -0.014, false);
  const upBladeBack = buildToothBladeGeo(0.044, 0.088, 0.014, -0.012, false);
  const mTmp = new THREE.Matrix4();
  const qTmp = new THREE.Quaternion();
  const eTmp = new THREE.Euler();
  const pTmp = new THREE.Vector3();
  const sTmp = new THREE.Vector3();

  for (let i = -7; i <= 7; i++) {
    const f = i / 7;
    const ang = f * 1.24;
    pTmp.set(Math.sin(ang) * 0.292, -0.036, 0.04 + Math.cos(ang) * 0.372);
    eTmp.set(Math.PI - 0.12, ang, -ang * 0.12);
    qTmp.setFromEuler(eTmp);
    const sc = 1.0 - Math.abs(f) * 0.36;
    sTmp.set(sc, sc * 1.12, sc);
    mTmp.compose(pTmp, qTmp, sTmp);
    const g = upBladePrimary.clone();
    g.applyMatrix4(mTmp);
    upperToothParts.push(g);
  }
  for (let i = -6; i <= 6; i++) {
    const f = i / 6;
    const ang = f * 1.18;
    pTmp.set(Math.sin(ang) * 0.258, -0.020, 0.03 + Math.cos(ang) * 0.332);
    eTmp.set(Math.PI - 0.56, ang, -ang * 0.14);
    qTmp.setFromEuler(eTmp);
    const sc = 0.90 - Math.abs(f) * 0.32;
    sTmp.set(sc, sc, sc);
    mTmp.compose(pTmp, qTmp, sTmp);
    const g = upBladeBack.clone();
    g.applyMatrix4(mTmp);
    upperToothParts.push(g);
  }
  upperGumPivot.add(new THREE.Mesh(mergeGeometries(upperToothParts, false), toothMat));

  // 8. Mandíbula inferior articulada orgánica + lengua carnosa + doble hilera de dientes afilados
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.105, 0.72);
  body.add(jawPivot);

  jawPivot.add(new THREE.Mesh(buildMandibleOuterGeo(), lowerSkinMat));

  const lowerGum = new THREE.Mesh(buildGumArchGeo({ rx: 0.255, rz: 0.33, tubeR: 0.052, yScale: 0.76, zOffset: 0.18 }), gumMat);
  lowerGum.position.y = 0.005;
  jawPivot.add(lowerGum);

  const throatInner = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), mawDarkMat);
  throatInner.scale.set(0.95, 0.42, 1.15);
  throatInner.position.set(0, 0.00, 0.12);
  jawPivot.add(throatInner);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), gumMat);
  tongue.scale.set(0.88, 0.30, 1.55);
  tongue.position.set(0, 0.022, 0.26);
  jawPivot.add(tongue);

  const lowerToothParts = [];
  const loBladePrimary = buildToothBladeGeo(0.036, 0.102, 0.015, 0.015, true);
  const loBladeBack = buildToothBladeGeo(0.030, 0.076, 0.012, 0.012, true);
  for (let i = -7; i <= 7; i++) {
    const f = i / 7;
    const ang = f * 1.22;
    pTmp.set(Math.sin(ang) * 0.244, 0.024, 0.175 + Math.cos(ang) * 0.326);
    eTmp.set(-0.22, ang, ang * 0.12);
    qTmp.setFromEuler(eTmp);
    const sc = 1.0 - Math.abs(f) * 0.34;
    sTmp.set(sc, sc * 1.06, sc);
    mTmp.compose(pTmp, qTmp, sTmp);
    const g = loBladePrimary.clone();
    g.applyMatrix4(mTmp);
    lowerToothParts.push(g);
  }
  for (let i = -6; i <= 6; i++) {
    const f = i / 6;
    const ang = f * 1.16;
    pTmp.set(Math.sin(ang) * 0.214, 0.014, 0.16 + Math.cos(ang) * 0.292);
    eTmp.set(-0.62, ang, ang * 0.12);
    qTmp.setFromEuler(eTmp);
    const sc = 0.88 - Math.abs(f) * 0.30;
    sTmp.set(sc, sc, sc);
    mTmp.compose(pTmp, qTmp, sTmp);
    const g = loBladeBack.clone();
    g.applyMatrix4(mTmp);
    lowerToothParts.push(g);
  }
  jawPivot.add(new THREE.Mesh(mergeGeometries(lowerToothParts, false), toothMat));

  upBladePrimary.dispose();
  upBladeBack.dispose();
  loBladePrimary.dispose();
  loBladeBack.dispose();

  root.visible = false;
  return { root, body, jawPivot, upperGumPivot, eyePivots, pecRight, pecLeft, swimUniforms };
}

// Estela orgánica sincronizada con WAVES + silueta sumergida oscura para el merodeo real
function buildProwlEffects() {
  const waveGlsl = WAVES.map((w) =>
    `h += sin(dot(wp.xz, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};`
  ).join('\n        ');

  const wakeGeo = new THREE.PlaneGeometry(3.8, 7.6, 10, 18);
  wakeGeo.rotateX(-Math.PI / 2);
  wakeGeo.translate(0, 0, -3.2);
  const wakeMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float h = 0.0;
        ${waveGlsl}
        wp.y = h + 0.06;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime, uOpacity;
      varying vec2 vUv;
      float pHash(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * 0.1031);
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.x + p3.y) * p3.z);
      }
      float pNoise(vec2 p) {
        vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
        return mix(mix(pHash(i), pHash(i + vec2(1,0)), u.x), mix(pHash(i + vec2(0,1)), pHash(i + vec2(1,1)), u.x), u.y);
      }
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0;
        float behind = vUv.y;
        float n1 = pNoise(vec2(vUv.x * 14.0, behind * 18.0 - uTime * 3.8));
        float n2 = pNoise(vec2(vUv.x * 28.0 + 3.1, behind * 30.0 - uTime * 6.2));
        float lacy = smoothstep(0.26, 0.85, n1 * 0.62 + n2 * 0.48);
        float armPos = 0.06 + behind * 0.72;
        float vArm = smoothstep(0.14 + behind * 0.24, 0.0, abs(x - armPos)) * lacy;
        float center = exp(-x * x * 18.0) * smoothstep(0.06, 0.22, behind) * lacy * 0.75;
        float fade = smoothstep(0.0, 0.08, behind) * (1.0 - smoothstep(0.28, 1.0, behind));
        float a = clamp((vArm * 0.82 + center * 0.55) * fade * uOpacity, 0.0, 0.68);
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(0.76, 0.82, 0.85), a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
  wakeMesh.renderOrder = 2;
  wakeMesh.frustumCulled = false;

  const shadowGeo = new THREE.PlaneGeometry(2.2, 5.4, 8, 14);
  shadowGeo.rotateX(-Math.PI / 2);
  shadowGeo.translate(0, 0, -0.5);
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float h = 0.0;
        ${waveGlsl}
        wp.y = h + 0.025;
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        vec2 c = (vUv - vec2(0.5, 0.44)) * vec2(2.0, 2.0);
        float width = mix(0.32, 0.96, sin(clamp(vUv.y, 0.0, 1.0) * 3.14159));
        float d = length(vec2(c.x / max(width, 0.15), c.y * 0.95));
        if (d >= 1.0) discard;
        float a = pow(max(1.0 - d, 0.0001), 1.8) * uOpacity;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(0.012, 0.024, 0.036), a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.renderOrder = 1;
  shadowMesh.frustumCulled = false;

  const group = new THREE.Group();
  group.add(wakeMesh, shadowMesh);
  group.visible = false;
  return { group, wakeMat, shadowMat };
}

export function createSharkNightmare({ app, scene, camera }) {
  const isSoftwareGl = !!app?.stage?.isSoftwareGl;
  const shark = buildSharkMesh(isSoftwareGl);
  const prowlShark = buildSharkMesh(isSoftwareGl);
  const prowlFx = buildProwlEffects();
  scene.add(shark.root, prowlShark.root, prowlFx.group);

  const overlay = document.getElementById('shark-overlay');
  const flashEl = document.getElementById('shark-flash');
  const jawsEl = document.getElementById('shark-jaws');
  const lidsEl = document.getElementById('wake-lids');

  const tmpVec = new THREE.Vector3();
  const targetVec = new THREE.Vector3();

  let active = false;
  let t = 0;
  let swimPhase = 0;
  let prowlSwimPhase = 0;
  let prowlPhase = 0;
  let prowlVis = 0;
  let prowlSplashT = 0;
  let savedFov = 55;
  let blackoutDone = false;
  let breachFired = false;
  let biteFired = false;
  let wakeFired = false;
  let splashAccum = 0;
  let originX = 0, originZ = 0, forwardX = 0, forwardZ = -1, rightX = 1, rightZ = 0;
  const baseCamPos = new THREE.Vector3();
  let callbacks = {};

  function setBlur(px) {
    if (px > 0.05) {
      document.body.classList.add('shark-blur');
      document.body.style.setProperty('--wake-blur', `${px.toFixed(2)}px`);
    } else {
      document.body.classList.remove('shark-blur');
      document.body.style.removeProperty('--wake-blur');
    }
  }

  function setLids(closedRatio) {
    if (!lidsEl) return;
    lidsEl.style.setProperty('--lid-close', clamp(closedRatio, 0, 1).toFixed(3));
  }

  function resetVisuals() {
    setBlur(0);
    setLids(0);
    overlay?.classList.remove('on', 'blackout', 'waking');
    flashEl?.classList.remove('on');
    jawsEl?.classList.remove('bite');
    lidsEl?.classList.remove('on');
    shark.root.visible = false;
    prowlShark.root.visible = false;
    prowlFx.group.visible = false;
    shark.upperGumPivot.position.set(0, -0.025, 0.82);
    shark.upperGumPivot.rotation.x = 0;
    for (const e of shark.eyePivots) e.pivot.rotation.set(0, 0, 0);
  }

  function cleanup() {
    if (!active) return;
    active = false;
    resetVisuals();
    if (camera.fov !== savedFov) {
      camera.fov = savedFov;
      camera.updateProjectionMatrix();
    }
  }

  function start({ onBlackout, onDone } = {}) {
    if (active) return;
    active = true;
    t = 0;
    swimPhase = 0;
    prowlVis = 0;
    blackoutDone = false;
    breachFired = false;
    biteFired = false;
    wakeFired = false;
    splashAccum = 0;
    savedFov = camera.fov || 55;
    callbacks = { onBlackout, onDone };

    const bp = app.boat?.pose?.() ?? { x: camera.position.x, z: camera.position.z, heading: 0 };
    originX = bp.x;
    originZ = bp.z;
    const h = bp.heading ?? 0;
    forwardX = -Math.sin(h);
    forwardZ = -Math.cos(h);
    rightX = Math.cos(h);
    rightZ = -Math.sin(h);

    const seat = app.boat?.seatPose?.() ?? { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    baseCamPos.set(seat.x, seat.y, seat.z);

    resetVisuals();
    overlay?.classList.add('on');
    shark.root.visible = true;
    shark.jawPivot.rotation.x = 0.08;

    app.audio?.play('sharkApproach');
  }

  function cancel() {
    if (!active) {
      resetVisuals();
      app.audio?.muffle?.(0, 0.15);
      app.audio?.stopTinnitus?.();
      return;
    }
    cleanup();
    app.audio?.muffle?.(0, 0.15);
    app.audio?.stopTinnitus?.();
    callbacks = {};
  }

  // Merodeo del tiburón real justo bajo la superficie al acercarse al límite del mapa
  function updateProwl(dt, worldT, danger, dir, boatPose) {
    if (active || !boatPose) {
      prowlShark.root.visible = false;
      prowlFx.group.visible = false;
      prowlVis = 0;
      return;
    }
    const want = danger > 0.04 ? clamp((danger - 0.04) / 0.96, 0, 1) : 0;
    prowlVis += (want - prowlVis) * (1 - Math.exp(-3.0 * dt));
    if (prowlVis < 0.015) {
      prowlShark.root.visible = false;
      prowlFx.group.visible = false;
      return;
    }

    prowlShark.root.visible = true;
    prowlFx.group.visible = true;
    prowlPhase += dt * (0.38 + prowlVis * 0.44);
    prowlSwimPhase -= dt * (6.2 + prowlVis * 4.8);
    prowlShark.swimUniforms.uSwimTime.value = prowlSwimPhase;
    prowlShark.swimUniforms.uSwimAmp.value = lerp(0.18, 0.28, prowlVis);

    const outX = dir?.x ?? 0;
    const outZ = dir?.z ?? -1;
    const sideX = -outZ;
    const sideZ = outX;

    const dist = lerp(24.0, 9.5, prowlVis);
    const sweep = Math.sin(prowlPhase) * lerp(14.5, 8.2, prowlVis);
    const cosVel = Math.cos(prowlPhase);
    const sx = boatPose.x + outX * dist + sideX * sweep;
    const sz = boatPose.z + outZ * dist + sideZ * sweep;
    const wh = waveHeight(sx, sz, worldT);

    // La dorsal alcanza y=1.44 y el lomo y=0.54: se asoman de forma natural entre las olas
    const bodyY = wh + lerp(-1.58, -0.58, smooth(prowlVis * 1.15)) + Math.sin(worldT * 1.9) * 0.05;
    const vx = sideX * cosVel + outX * -Math.sin(prowlPhase) * 0.34;
    const vz = sideZ * cosVel + outZ * -Math.sin(prowlPhase) * 0.34;
    const heading = Math.atan2(vx, vz);

    prowlShark.root.position.set(sx, bodyY, sz);
    prowlShark.root.rotation.set(0.03 * Math.sin(worldT * 1.4), heading, Math.sin(prowlPhase) * 0.12);
    prowlShark.jawPivot.rotation.x = 0.04;

    prowlFx.group.position.set(sx, 0, sz);
    prowlFx.group.rotation.y = heading;
    prowlFx.wakeMat.uniforms.uTime.value = worldT;
    prowlFx.wakeMat.uniforms.uOpacity.value = clamp((prowlVis - 0.10) * 0.78, 0, 0.72);
    prowlFx.shadowMat.uniforms.uTime.value = worldT;
    prowlFx.shadowMat.uniforms.uOpacity.value = clamp(prowlVis * 0.56, 0, 0.52);

    prowlSplashT -= dt;
    if (prowlVis > 0.34 && prowlSplashT <= 0) {
      prowlSplashT = lerp(0.50, 0.18, prowlVis);
      app.particles?.splash?.(sx, wh + 0.04, sz, 2);
    }
  }

  // Coordenadas dentro de la choza de madera junto a la cama (sin traspasar paredes)
  const BED_EYE = { x: 5.42, y: 1.88, z: 23.76 };
  const BED_LOOK_SLEEP = { x: 2.15, y: 2.65, z: 22.15 };
  const BED_SIT = { x: 4.86, y: 2.28, z: 23.12 };
  const BED_STAND = { x: WORLD.bed.x, y: 1.2 + WORLD.eye, z: 22.9 };
  const BED_LOOK_WAKE = { x: 2.65, y: 2.38, z: 22.10 };

  function update(dt, worldT) {
    if (!active) return;
    t += dt;

    // FASE 1 (0.00 - 0.90s): La aleta dorsal y el lomo húmedo cortan el agua con nado carangiforme potente
    if (t < 0.90) {
      const k = smooth(t / 0.90);
      swimPhase -= dt * lerp(14, 21, k);
      shark.swimUniforms.uSwimTime.value = swimPhase;
      shark.swimUniforms.uSwimAmp.value = lerp(0.24, 0.36, k);

      const sideOff = lerp(-8.5, 0.85, k);
      const fwdOff = lerp(16.5, 5.2, k);
      const sx = originX + forwardX * fwdOff + rightX * sideOff;
      const sz = originZ + forwardZ * fwdOff + rightZ * sideOff;
      const wh = waveHeight(sx, sz, worldT);
      const sy = wh - 0.42 + Math.sin(k * Math.PI) * 0.16;

      shark.root.position.set(sx, sy, sz);
      const tx = originX + forwardX * lerp(7.0, 0.2, k) + rightX * lerp(-0.5, 0, k);
      const tz = originZ + forwardZ * lerp(7.0, 0.2, k) + rightZ * lerp(-0.5, 0, k);
      shark.root.lookAt(tx, wh - 0.35, tz);
      shark.body.rotation.z = lerp(-0.30, -0.06, k);
      shark.jawPivot.rotation.x = lerp(0.06, 0.24, k);
      shark.pecRight.rotation.x = lerp(-0.08, 0.08, k);
      shark.pecLeft.rotation.x = lerp(0.06, 0.08, k);

      splashAccum += dt;
      if (splashAccum >= 0.085) {
        splashAccum = 0;
        app.particles?.splash?.(sx, wh + 0.05, sz, 5);
      }

      const shake = 0.015 + k * 0.045;
      camera.position.set(
        baseCamPos.x + Math.sin(t * 37) * shake,
        baseCamPos.y + Math.cos(t * 29) * shake * 0.6,
        baseCamPos.z + Math.sin(t * 43) * shake
      );
      targetVec.set(lerp(originX + forwardX * 10, sx, 0.65), wh + 0.55, lerp(originZ + forwardZ * 10, sz, 0.65));
      camera.lookAt(targetVec);
      camera.fov = lerp(savedFov, 49, k);
      camera.updateProjectionMatrix();
      return;
    }

    // FASE 2 (0.90 - 1.72s): Salto explosivo fuera del agua, protrusión de encías, ojo girado y doble dentadura
    if (t < 1.72) {
      if (!breachFired) {
        breachFired = true;
        app.audio?.play('sharkBreach');
        const ex = originX + forwardX * 4.8;
        const ez = originZ + forwardZ * 4.8;
        const ewh = waveHeight(ex, ez, worldT);
        app.particles?.splash?.(ex, ewh + 0.25, ez, 28);
      }
      const k = clamp((t - 0.90) / 0.82, 0, 1);
      swimPhase -= dt * lerp(24, 34, k);
      shark.swimUniforms.uSwimTime.value = swimPhase;
      shark.swimUniforms.uSwimAmp.value = lerp(0.36, 0.52, k);

      const lunge = Math.pow(k, 0.78);
      const fwdOff = lerp(5.0, 0.72, lunge);
      const sideOff = lerp(0.55, 0.0, lunge);
      const sx = originX + forwardX * fwdOff + rightX * sideOff;
      const sz = originZ + forwardZ * fwdOff + rightZ * sideOff;
      const wh = waveHeight(sx, sz, worldT);
      const arcY = wh - 0.45 + Math.sin(Math.min(1, k * 1.12) * Math.PI * 0.78) * 1.68;
      const sy = lerp(arcY, baseCamPos.y - 0.12, smooth(clamp((k - 0.35) / 0.65, 0, 1)));

      shark.root.position.set(sx, sy, sz);
      camera.position.set(
        baseCamPos.x - forwardX * k * 0.28 + Math.sin(t * 58) * 0.06,
        baseCamPos.y - k * 0.12 + Math.cos(t * 47) * 0.05,
        baseCamPos.z - forwardZ * k * 0.28
      );
      shark.root.lookAt(camera.position.x, camera.position.y - 0.04, camera.position.z);
      shark.body.rotation.z = lerp(-0.18, 0.20, k);

      const jawOpen = k < 0.84 ? lerp(0.24, 0.96, smooth(k / 0.44)) : lerp(0.96, 0.28, (k - 0.84) / 0.16);
      shark.jawPivot.rotation.x = jawOpen;
      const protrude = k < 0.82 ? smooth(clamp((k - 0.20) / 0.42, 0, 1)) : 1 - (k - 0.82) / 0.18;
      shark.upperGumPivot.position.set(0, -0.025 - protrude * 0.072, 0.82 + protrude * 0.065);
      shark.upperGumPivot.rotation.x = -protrude * 0.10;

      const finSweep = smooth(k / 0.5);
      shark.pecRight.rotation.x = lerp(0.08, -0.22, finSweep);
      shark.pecLeft.rotation.x = lerp(0.08, -0.22, finSweep);

      const eyeRoll = smooth(clamp((k - 0.45) / 0.42, 0, 1));
      for (const e of shark.eyePivots) {
        e.pivot.rotation.z = e.side * eyeRoll * 0.58;
        e.pivot.rotation.y = e.side * -eyeRoll * 0.24;
      }

      splashAccum += dt;
      if (splashAccum >= 0.065 && k < 0.58) {
        splashAccum = 0;
        app.particles?.splash?.(sx + rightX * 0.5, wh + 0.12, sz + rightZ * 0.5, 8);
        app.particles?.splash?.(sx - rightX * 0.5, wh + 0.12, sz - rightZ * 0.5, 8);
      }

      targetVec.set(sx, sy + 0.05, sz);
      camera.lookAt(targetVec);
      camera.rotation.z = Math.sin(t * 42) * 0.06 + k * -0.05;
      camera.fov = lerp(49, 68, smooth(k));
      camera.updateProjectionMatrix();
      return;
    }

    // FASE 3 (1.72 - 2.34s): Dentellada mortal, fauces en pantalla, flash rojo y negro absoluto
    if (t < 2.34) {
      if (!biteFired) {
        biteFired = true;
        app.audio?.play('sharkBite');
        app.audio?.muffle?.(0.95, 0.06);
        flashEl?.classList.add('on');
        jawsEl?.classList.add('bite');
        lidsEl?.classList.add('on');
        setLids(1);
        shark.jawPivot.rotation.x = 0.02;
        overlay?.classList.add('blackout');
      }
      if (t >= 1.96 && !blackoutDone) {
        blackoutDone = true;
        shark.root.visible = false;
        jawsEl?.classList.remove('bite');
        flashEl?.classList.remove('on');
        camera.fov = savedFov;
        camera.updateProjectionMatrix();
        callbacks.onBlackout?.();
        camera.position.set(BED_EYE.x, BED_EYE.y, BED_EYE.z);
        camera.lookAt(BED_LOOK_SLEEP.x, BED_LOOK_SLEEP.y, BED_LOOK_SLEEP.z);
        camera.rotation.z = 0.24;
      }
      return;
    }

    // FASE 4 (2.34 - 5.90s): Despertar sobresaltado en la cama con pitido y vista borrosa
    if (!wakeFired) {
      wakeFired = true;
      overlay?.classList.remove('blackout');
      overlay?.classList.add('waking');
      app.audio?.play('tinnitusWake');
      app.audio?.muffle?.(0.88, 0.05);
      app.audio?.muffle?.(0, 3.0);
    }

    const wt = clamp((t - 2.34) / 3.56, 0, 1);

    let lidClose;
    if (wt < 0.16) lidClose = lerp(1.0, 0.34, smooth(wt / 0.16));
    else if (wt < 0.28) lidClose = lerp(0.34, 0.88, smooth((wt - 0.16) / 0.12));
    else if (wt < 0.44) lidClose = lerp(0.88, 0.16, smooth((wt - 0.28) / 0.16));
    else lidClose = lerp(0.16, 0.0, smooth((wt - 0.44) / 0.30));
    setLids(lidClose);

    const baseBlur = lerp(15.5, 0.0, Math.pow(wt, 0.72));
    const pulseBlur = wt < 0.7 ? Math.sin(wt * 18) * 1.4 * (1 - wt) : 0;
    setBlur(Math.max(0, baseBlur + pulseBlur));

    if (wt < 0.35) {
      const k = smooth(wt / 0.35);
      camera.position.set(
        lerp(BED_EYE.x, BED_SIT.x, k),
        lerp(BED_EYE.y, BED_SIT.y, k) + Math.sin(wt * 26) * 0.015,
        lerp(BED_EYE.z, BED_SIT.z, k)
      );
      tmpVec.set(
        lerp(BED_LOOK_SLEEP.x, BED_LOOK_WAKE.x, k) + Math.sin(wt * 11) * 0.16,
        lerp(BED_LOOK_SLEEP.y, BED_LOOK_WAKE.y, k),
        lerp(BED_LOOK_SLEEP.z, BED_LOOK_WAKE.z, k)
      );
      camera.lookAt(tmpVec);
      camera.rotation.z = lerp(0.24, -0.05, k);
    } else {
      const k = smooth((wt - 0.35) / 0.65);
      camera.position.set(
        lerp(BED_SIT.x, BED_STAND.x, k),
        lerp(BED_SIT.y, BED_STAND.y, k) + Math.sin(k * Math.PI) * 0.04,
        lerp(BED_SIT.z, BED_STAND.z, k)
      );
      tmpVec.set(
        BED_LOOK_WAKE.x + Math.sin(wt * 5.5) * 0.12 * (1 - k),
        BED_LOOK_WAKE.y - k * 0.18,
        BED_LOOK_WAKE.z
      );
      camera.lookAt(tmpVec);
      camera.rotation.z = lerp(-0.05, 0.0, k);
    }

    if (wt >= 1) {
      camera.rotation.z = 0;
      const endPos = camera.position.clone();
      const endYaw = camera.rotation.y;
      const endPitch = camera.rotation.x;
      const done = callbacks.onDone;
      cleanup();
      done?.({ x: endPos.x, y: 1.2, z: endPos.z, yaw: endYaw, pitch: endPitch });
    }
  }

  return {
    get active() { return active; },
    start,
    cancel,
    update,
    updateProwl,
  };
}
