import * as THREE from 'three';

// ---------- Biblioteca procedural de texturas y materiales PBR ----------
// Genera texturas tileables compactas (256x256) con albedo (sRGB), roughness y
// normal map (lineal) derivados de un mismo mapa de altura determinista.
// Compartidas entre toda la escena para mantener mínimo uso de VRAM y draw calls.

let shared = null;

function hash2(ix, iy, p, seed) {
  const x = ((ix % p) + p) % p;
  const y = ((iy % p) + p) % p;
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noiseTile(u, v, period, seed) {
  const x = u * period;
  const y = v * period;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, period, seed);
  const b = hash2(ix + 1, iy, period, seed);
  const c = hash2(ix, iy + 1, period, seed);
  const d = hash2(ix + 1, iy + 1, period, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbmTile(u, v, basePeriod, octaves, seed) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let p = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += noiseTile(u, v, p, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function bakeTextureSet(size, genPixel, { repeat = [1, 1], normalStrength = 2.0, anisotropy = 4, onlyLinear = false } = {}) {
  const heights = new Float32Array(size * size);
  const albedoData = onlyLinear ? null : new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const normalData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = y * size + x;
      const p = genPixel(u, v);
      heights[idx] = p.h;
      const o = idx * 4;
      if (albedoData) {
        albedoData[o] = Math.round(clamp01(p.r) * 255);
        albedoData[o + 1] = Math.round(clamp01(p.g) * 255);
        albedoData[o + 2] = Math.round(clamp01(p.b) * 255);
        albedoData[o + 3] = 255;
      }
      const rv = Math.round(clamp01(p.rough) * 255);
      roughData[o] = rv;
      roughData[o + 1] = rv;
      roughData[o + 2] = rv;
      roughData[o + 3] = 255;
    }
  }

  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * normalStrength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * normalStrength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const nx = -dx * invLen;
      const ny = -dy * invLen;
      const nz = invLen;
      const o = (y * size + x) * 4;
      normalData[o] = Math.round((nx * 0.5 + 0.5) * 255);
      normalData[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalData[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalData[o + 3] = 255;
    }
  }

  const setup = (tex, srgb) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = anisotropy;
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  const map = albedoData ? setup(new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat), true) : null;
  const roughnessMap = setup(new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat), false);
  const normalMap = setup(new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat), false);
  return { map, roughnessMap, normalMap };
}

function makeWood(anisotropy, dark = false) {
  const planks = 4;
  return bakeTextureSet(256, (u, v) => {
    const pIdx = Math.floor(v * planks);
    const pv = (v * planks) % 1;
    const seam = pv < 0.045 || pv > 0.955 ? 0 : 1;
    const edge = Math.min(pv, 1 - pv);
    const bevel = Math.min(1, edge / 0.08);
    const grain = fbmTile(u, v * 2 + pIdx * 0.17, 6, 4, dark ? 11 : 3);
    const streak = 0.5 + 0.5 * Math.sin((v * planks * 18 + grain * 4.5 + pIdx * 1.9) * Math.PI);
    const knot = Math.max(0, 1 - Math.hypot((u - (0.2 + pIdx * 0.21)) * 6, (pv - 0.5) * 3.5));
    const tint = (hash2(pIdx, 0, 16, dark ? 9 : 5) - 0.5) * 0.12;
    const baseR = (dark ? 0.30 : 0.48) + tint;
    const baseG = (dark ? 0.21 : 0.35) + tint * 0.8;
    const baseB = (dark ? 0.13 : 0.23) + tint * 0.6;
    const shade = (0.76 + 0.22 * streak + 0.14 * grain - 0.22 * knot) * (0.45 + 0.55 * bevel);
    return {
      r: baseR * shade * (seam ? 1 : 0.42),
      g: baseG * shade * (seam ? 1 : 0.42),
      b: baseB * shade * (seam ? 1 : 0.42),
      h: seam * (0.45 + 0.35 * bevel + 0.14 * grain + 0.06 * streak - 0.12 * knot),
      rough: seam ? (dark ? 0.72 : 0.78) + (1 - streak) * 0.14 : 0.96,
    };
  }, { repeat: [1, 1], normalStrength: 2.6, anisotropy });
}

function makeLimestone(anisotropy) {
  return bakeTextureSet(256, (u, v) => {
    const rows = 5;
    const row = Math.floor(v * rows);
    const rv = (v * rows) % 1;
    const cols = 3;
    const offU = (row % 2) * 0.5;
    const cu = (u * cols + offU) % 1;
    const col = Math.floor(u * cols + offU);
    const mortar = rv < 0.07 || cu < 0.045 ? 0 : 1;
    const n = fbmTile(u, v, 8, 4, 21);
    const fine = fbmTile(u, v, 16, 2, 47);
    const blockVar = (hash2(col, row, 16, 13) - 0.5) * 0.11;
    const lime = (mortar ? 0.76 : 0.60) + blockVar + (n - 0.5) * 0.14 + (fine - 0.5) * 0.06;
    return {
      r: lime * 1.03,
      g: lime * 0.99,
      b: lime * 0.92,
      h: mortar * (0.62 + 0.25 * n + 0.13 * fine) + (mortar ? 0 : 0.15 * fine),
      rough: mortar ? 0.80 + (1 - n) * 0.15 : 0.96,
    };
  }, { repeat: [1, 1], normalStrength: 2.8, anisotropy });
}

function makeTerracotta(anisotropy) {
  return bakeTextureSet(256, (u, v) => {
    const cols = 8;
    const rows = 6;
    const cu = (u * cols) % 1;
    const rv = (v * rows) % 1;
    const tileX = Math.floor(u * cols);
    const tileY = Math.floor(v * rows);
    const arch = Math.sin(cu * Math.PI);
    const overlap = rv < 0.12 ? 0.35 + rv * 5.0 : 1.0;
    const n = fbmTile(u, v, 8, 3, 33);
    const vary = (hash2(tileX, tileY, 16, 7) - 0.5) * 0.14;
    const moss = clamp01((1 - arch) * 0.65 + (n - 0.55) * 1.2) * 0.28;
    const r = (0.66 + vary + (n - 0.5) * 0.08) * overlap * (0.72 + 0.28 * arch);
    const g = (0.31 + vary * 0.6 + (n - 0.5) * 0.06) * overlap * (0.72 + 0.28 * arch);
    const b = (0.19 + vary * 0.4 + (n - 0.5) * 0.04) * overlap * (0.72 + 0.28 * arch);
    return {
      r: r * (1 - moss) + 0.22 * moss,
      g: g * (1 - moss) + 0.30 * moss,
      b: b * (1 - moss) + 0.16 * moss,
      h: (0.28 + 0.55 * arch) * overlap + 0.08 * n,
      rough: 0.72 + (1 - arch) * 0.18 + moss * 0.15,
    };
  }, { repeat: [1, 1], normalStrength: 3.0, anisotropy });
}

function makeBasalt(anisotropy) {
  return bakeTextureSet(256, (u, v) => {
    const n1 = fbmTile(u, v, 6, 4, 59);
    const n2 = fbmTile(u, v, 16, 3, 73);
    const ridge = Math.abs(n1 * 2 - 1);
    const crack = Math.max(0, 1 - ridge * 6.0);
    const val = (0.30 + 0.28 * n1 + 0.14 * n2) * (1 - crack * 0.38);
    return {
      r: val * 0.94,
      g: val * 0.98,
      b: val * 1.06,
      h: (n1 * 0.65 + n2 * 0.35) * (1 - crack * 0.45),
      rough: 0.80 + (1 - n2) * 0.16,
    };
  }, { repeat: [1, 1], normalStrength: 3.2, anisotropy });
}

function makeGroundDetail(anisotropy) {
  return bakeTextureSet(256, (u, v) => {
    const n1 = fbmTile(u, v, 8, 4, 89);
    const n2 = fbmTile(u, v, 24, 2, 101);
    const h = n1 * 0.62 + n2 * 0.38;
    const tone = 0.88 + (h - 0.5) * 0.24;
    return {
      r: tone,
      g: tone,
      b: tone,
      h,
      rough: 0.86 + (1 - n2) * 0.12,
    };
  }, { repeat: [14, 14], normalStrength: 1.6, anisotropy });
}

function makeMetalBrush(anisotropy, baseHex, roughBase) {
  const base = new THREE.Color(baseHex);
  return bakeTextureSet(128, (u, v) => {
    const brush = fbmTile(u * 0.5, v * 4, 8, 3, 131);
    const micro = noiseTile(u, v, 32, 149);
    const s = 0.86 + 0.22 * brush + 0.06 * micro;
    return {
      r: base.r * s,
      g: base.g * s,
      b: base.b * s,
      h: brush * 0.7 + micro * 0.3,
      rough: roughBase + (1 - brush) * 0.14,
    };
  }, { repeat: [1, 1], normalStrength: 0.9, anisotropy });
}

function makeRope(anisotropy) {
  return bakeTextureSet(128, (u, v) => {
    const twist = 0.5 + 0.5 * Math.sin((u * 6 + v * 10) * Math.PI * 2);
    const n = fbmTile(u, v, 12, 2, 163);
    const s = 0.62 + 0.28 * twist + 0.14 * n;
    return {
      r: 0.72 * s,
      g: 0.58 * s,
      b: 0.38 * s,
      h: twist * 0.75 + n * 0.25,
      rough: 0.92,
    };
  }, { repeat: [1, 2], normalStrength: 2.6, anisotropy });
}

function makeFabric(anisotropy) {
  return bakeTextureSet(128, (u, v) => {
    const warp = 0.5 + 0.5 * Math.sin(u * 32 * Math.PI);
    const weft = 0.5 + 0.5 * Math.sin(v * 32 * Math.PI);
    const weave = (warp * 0.5 + weft * 0.5);
    const n = fbmTile(u, v, 8, 3, 179);
    const s = 0.84 + 0.12 * weave + 0.08 * n;
    return {
      r: s,
      g: s * 0.98,
      b: s * 0.93,
      h: weave * 0.6 + n * 0.4,
      rough: 0.88 + (1 - weave) * 0.08,
    };
  }, { repeat: [2, 2], normalStrength: 1.4, anisotropy });
}

export function initPBR(renderer, isSoftwareGl = false) {
  if (shared) return shared;
  const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer?.capabilities?.getMaxAnisotropy?.() || 4);

  const woodTex = makeWood(maxAniso, false);
  const woodDarkTex = makeWood(maxAniso, true);
  const stoneTex = makeLimestone(maxAniso);
  const roofTex = makeTerracotta(maxAniso);
  const rockTex = makeBasalt(maxAniso);
  const groundTex = makeGroundDetail(maxAniso);
  const brassTex = makeMetalBrush(maxAniso, 0xc99c4e, 0.24);
  const ironTex = makeMetalBrush(maxAniso, 0x3b444e, 0.42);
  const ropeTex = makeRope(maxAniso);
  const fabricTex = makeFabric(maxAniso);

  const allTex = [
    woodTex, woodDarkTex, stoneTex, roofTex, rockTex, groundTex, brassTex, ironTex, ropeTex, fabricTex,
  ].flatMap((t) => [t.map, t.roughnessMap, t.normalMap]).filter(Boolean);

  const materials = {
    wood: new THREE.MeshStandardMaterial({
      map: woodTex.map,
      roughnessMap: woodTex.roughnessMap,
      normalMap: woodTex.normalMap,
      normalScale: new THREE.Vector2(0.7, 0.7),
      roughness: 1.0,
      metalness: 0.0,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      map: woodDarkTex.map,
      roughnessMap: woodDarkTex.roughnessMap,
      normalMap: woodDarkTex.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 1.0,
      metalness: 0.0,
    }),
    stone: new THREE.MeshStandardMaterial({
      map: stoneTex.map,
      roughnessMap: stoneTex.roughnessMap,
      normalMap: stoneTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1.0,
      metalness: 0.0,
    }),
    roof: new THREE.MeshStandardMaterial({
      map: roofTex.map,
      roughnessMap: roofTex.roughnessMap,
      normalMap: roofTex.normalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughness: 1.0,
      metalness: 0.0,
    }),
    rock: new THREE.MeshStandardMaterial({
      map: rockTex.map,
      roughnessMap: rockTex.roughnessMap,
      normalMap: rockTex.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughness: 1.0,
      metalness: 0.04,
      vertexColors: true,
    }),
    ground: new THREE.MeshStandardMaterial({
      map: groundTex.map,
      roughnessMap: groundTex.roughnessMap,
      normalMap: groundTex.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 1.0,
      metalness: 0.0,
      vertexColors: true,
    }),
    brass: new THREE.MeshStandardMaterial({
      map: brassTex.map,
      roughnessMap: brassTex.roughnessMap,
      normalMap: brassTex.normalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 1.0,
      metalness: 0.88,
    }),
    iron: new THREE.MeshStandardMaterial({
      map: ironTex.map,
      roughnessMap: ironTex.roughnessMap,
      normalMap: ironTex.normalMap,
      normalScale: new THREE.Vector2(0.5, 0.5),
      roughness: 1.0,
      metalness: 0.82,
    }),
    rope: new THREE.MeshStandardMaterial({
      map: ropeTex.map,
      roughnessMap: ropeTex.roughnessMap,
      normalMap: ropeTex.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 1.0,
      metalness: 0.0,
    }),
    fabric: new THREE.MeshStandardMaterial({
      map: fabricTex.map,
      roughnessMap: fabricTex.roughnessMap,
      normalMap: fabricTex.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 1.0,
      metalness: 0.0,
    }),
    glass: isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xffe4b2,
          emissive: 0xffa84c,
          emissiveIntensity: 0.7,
          roughness: 0.12,
          metalness: 0.12,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xffe4b2,
          emissive: 0xffa84c,
          emissiveIntensity: 0.7,
          roughness: 0.14,
          metalness: 0.05,
          reflectivity: 0.9,
          clearcoat: 0.6,
          clearcoatRoughness: 0.1,
        }),
  };

  // Marca los materiales PBR para que detail.js no les aplique grano redundante
  for (const m of Object.values(materials)) {
    m.userData.pbr = true;
    m.userData.still = true;
  }

  shared = {
    textures: { woodTex, woodDarkTex, stoneTex, roofTex, rockTex, groundTex, brassTex, ironTex, ropeTex, fabricTex },
    materials,
    dispose() {
      for (const m of Object.values(materials)) m.dispose();
      for (const t of allTex) t.dispose();
      shared = null;
    },
  };
  return shared;
}

export function getPBR() {
  if (!shared) return initPBR(null);
  return shared;
}
