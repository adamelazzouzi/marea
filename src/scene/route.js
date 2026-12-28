import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, LANE_ABYSS_COUNT, waveHeight } from '../config.js';
import {
  crystalShard, finalizeGeo, fishShapePts, free, makeGlowSpriteMat,
  pine, rnd, rock, surfaceMaterial,
} from './route/geometry.js';
import { buildKingCave } from './route/cave.js';

// ---------- El paso al mar, la ensenada, El Abismo y La Cueva del Rey ----------
export function createRoute(scene, water = null) {
  const rocks = [], trees = [], foam = [], crystals = [];
  const uTime = { value: 0 }, uNight = { value: 0 };
  const solid = [{ x: -24, z: -30, r: 7 }];
  const sealSolids = [];
  let caveSealedNow = false;

  const glowGold = makeGlowSpriteMat(255, 220, 145);
  const glowCyan = makeGlowSpriteMat(98, 244, 232);
  const glowViolet = makeGlowSpriteMat(216, 120, 255);
  const crystalSprites = [];

  function addCrystalCluster(x, y, z, scale = 1, colorMode = 0, parent = scene) {
    const pal = colorMode === 2
      ? [0xffc966, 0xd878ff, 0xf2a83b]
      : colorMode === 1
        ? [0x54f0e8, 0x9b6eff, 0xc864ff]
        : [0xc464ff, 0x54f0e8, 0xe05fd0];
    for (let i = 0; i < 3; i++) {
      const hex = pal[(i + (colorMode | 0)) % pal.length];
      crystals.push(crystalShard(
        x + rnd(-0.35, 0.35) * scale, y, z + rnd(-0.35, 0.35) * scale,
        rnd(0.14, 0.24) * scale, rnd(0.95, 1.85) * scale,
        rnd(-0.36, 0.36), rnd(-0.36, 0.36), hex
      ));
    }
    const sp = new THREE.Sprite((colorMode === 2 ? glowGold : colorMode === 1 ? glowCyan : glowViolet).clone());
    sp.position.set(x, y + 0.7 * scale, z);
    sp.scale.setScalar(2.6 * scale);
    parent.add(sp);
    crystalSprites.push(sp);
  }

  function place(x, z, r, h, forceAbyss = false) {
    if (!free(x, z, r * 1.25)) return;
    const abyssal = forceAbyss || z < -114;
    solid.push({ x, z, r: r * 1.45 });
    rocks.push(rock(x, h * 0.2, z, r, h * 0.78, r * rnd(0.8, 1.12), abyssal));
    rocks.push(rock(x + rnd(-r, r) * 0.58, 0.02, z + rnd(-r, r) * 0.58, r * 0.62, h * 0.28, r * 0.6, abyssal));
    if (r > 2.4) {
      rocks.push(rock(x - rnd(-r, r) * 0.52, -0.04, z - rnd(-r, r) * 0.52, r * 0.45, h * 0.18, r * 0.42, abyssal));
    }
    const ring = new THREE.RingGeometry(r * 0.72, r * 1.48, 30, 3);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, 0, z);
    foam.push(finalizeGeo(ring));
    if (abyssal) {
      if (r > 2.3 && rnd(0, 1) > 0.35) {
        addCrystalCluster(x + rnd(-r, r) * 0.25, h * 0.48, z + rnd(-r, r) * 0.25, rnd(0.85, 1.35), rnd(0, 1) > 0.55 ? 1 : 0);
      }
    } else if (h > 4.4) {
      pine(trees, x, h * 0.84, z, rnd(0.8, 1.22));
      if (r > 3.1) pine(trees, x + r * 0.28, h * 0.76, z + r * 0.22, rnd(0.58, 0.86));
    }
  }

  for (let s = 0; s < LANE_ABYSS_COUNT; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / len, pz = -(b.x - a.x) / len;
    for (let d = 3; d < len; d += 6) {
      for (const side of [-1, 1]) {
        const r = rnd(1.4, 2.8);
        const off = (SAIL.laneHalf + r * 1.3 + rnd(0.5, 4)) * side;
        place(a.x + ((b.x - a.x) * d) / len + px * off, a.z + ((b.z - a.z) * d) / len + pz * off, r, rnd(1.6, 6));
      }
    }
  }

  const spot = WORLD.seaSpot;
  const abyss = WORLD.abyssSpot;
  const cave = WORLD.caveSpot;
  const cavePool = WORLD.cavePool;
  const len = Math.hypot(spot.x - WORLD.mooring.x, spot.z - WORLD.mooring.z);
  const fx = (spot.x - WORLD.mooring.x) / len, fz = (spot.z - WORLD.mooring.z) / len;
  const at = (ahead, side) => [spot.x + fx * ahead - fz * side, spot.z + fz * ahead + fx * side];
  const atAbyss = (ahead, side) => [abyss.x + fx * ahead - fz * side, abyss.z + fz * ahead + fx * side];
  const atCave = (ahead, side) => [cave.x + fx * ahead - fz * side, cave.z + fz * ahead + fx * side];

  for (const deg of [72, 90, 108, 126]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(deg);
      const d = rnd(37, 45);
      const [x, z] = at(Math.cos(a) * d, Math.sin(a) * d * side);
      place(x, z, rnd(4.5, 6.5), rnd(6, 13));
    }
  }
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    const [x, z] = at(60 + rnd(-0.8, 0.8), Math.cos(a) * 14);
    const r = 2.6 + (1 - Math.sin(a)) * 2.2;
    if (Math.sin(a) * 15 - 0.5 - r * 0.95 < 2.5) solid.push({ x, z, r: r * 1.3 });
    rocks.push(rock(x, Math.sin(a) * 15 - 0.5, z, r, r * 0.95, r * 0.9));
    if (i > 4 && i < 14 && i % 2) pine(trees, x, Math.sin(a) * 15 + r * 0.58, z, rnd(0.75, 1.15));
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const [x, z] = at(62 + rnd(-3, 3), side * (19 + k * 6));
      place(x, z, 5 - k * 0.8, 10 - k * 2.5);
    }
  }

  for (const deg of [52, 74, 96, 118, 140]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(deg);
      const d = rnd(22, 31);
      const [x, z] = atAbyss(Math.cos(a) * d, Math.sin(a) * d * side);
      place(x, z, rnd(3.6, 5.8), rnd(7.5, 14.5), true);
    }
  }
  for (const side of [-1, 1]) {
    const [cx, cz] = atAbyss(rnd(-3, 5), side * 15.0);
    rocks.push(rock(cx, 0.8, cz, 2.5, 2.4, 2.3, true));
    solid.push({ x: cx, z: cz, r: 3.2 });
    addCrystalCluster(cx, 2.0, cz, 1.35, side > 0 ? 0 : 1);
  }

  const {
    caveOpenGroup, caveAwakenedGroup, caveSealMist, caveSealRocks, caveGoldLight, shockwave,
  } = buildKingCave({
    scene, fx, fz, atCave, cavePool, rocks, foam, solid, sealSolids, addCrystalCluster, uTime, uNight,
  });

  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.add(new THREE.Mesh(mergeGeometries(rocks, false), lambert()));
  scene.add(new THREE.Mesh(mergeGeometries(trees, false), lambert()));
  if (crystals.length) {
    const crysMat = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.28, metalness: 0.14,
      emissive: 0x3b2663, emissiveIntensity: 0.40,
    });
    crysMat.userData.still = true;
    scene.add(new THREE.Mesh(mergeGeometries(crystals, false), crysMat));
  }
  const foamMesh = new THREE.Mesh(mergeGeometries(foam, false), surfaceMaterial(uTime, uNight, 0));
  foamMesh.renderOrder = 1;
  scene.add(foamMesh);

  function disc(mode, x, z, radius, abyssFlag = 0, parent = scene) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 64, 14).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, mode, { x, z }, abyssFlag)
    );
    m.position.set(x, 0, z);
    m.scale.set(radius, 1, radius);
    m.frustumCulled = false;
    m.renderOrder = mode === 2 || mode === 3 ? 1 : 2;
    parent.add(m);
    return m;
  }

  function makeBeamAndIcon({ cx, cz, colorA, colorB, matColor, emissiveColor, beamH = 14, parent = scene }) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.1, beamH, 24, 1, true),
      new THREE.ShaderMaterial({
        vertexShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            vY = uv.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalV = normalMatrix * normal;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            float fade = pow(max(1.0 - vY, 0.0001), 1.7);
            float nl = dot(vNormalV, vNormalV); float vl = dot(vViewPos, vViewPos);
            vec3 nD = nl > 1e-8 ? vNormalV * inversesqrt(nl) : vec3(0.0, 0.0, 1.0);
            vec3 vD = vl > 1e-8 ? vViewPos * inversesqrt(vl) : vec3(0.0, 0.0, 1.0);
            float edge = pow(max(abs(dot(nD, vD)), 0.0001), 1.35);
            float near = smoothstep(8.0, 20.0, distance(cameraPosition.xz, vec2(${cx.toFixed(1)}, ${cz.toFixed(1)})));
            float a = fade * edge * 0.28 * near;
            gl_FragColor = vec4(mix(vec3(${colorA}), vec3(${colorB}), vY * 0.45), a);
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      })
    );
    beam.position.set(cx, beamH * 0.5, cz);
    parent.add(beam);

    const fishShape = new THREE.Shape(fishShapePts.map(([px, py]) => new THREE.Vector2(px, py)));
    const iconGeo = new THREE.ExtrudeGeometry(fishShape, {
      depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
    });
    iconGeo.translate(0, 0, -0.07);
    const iconMat = new THREE.MeshPhongMaterial({
      color: matColor, emissive: emissiveColor, emissiveIntensity: 0.5,
      shininess: 95, specular: 0xfff5cc, transparent: true, fog: false,
    });
    iconMat.userData.still = true;
    const icon = new THREE.Mesh(iconGeo, iconMat);
    icon.onBeforeRender = (renderer, sc, camera) => {
      const d = Math.hypot(camera.position.x - cx, camera.position.z - cz);
      icon.material.opacity = THREE.MathUtils.smoothstep(d, 8, 18);
    };
    parent.add(icon);
    return { fishShape, icon };
  }

  disc(1, spot.x, spot.z, spot.r, 0);
  const { fishShape, icon } = makeBeamAndIcon({
    cx: spot.x, cz: spot.z,
    colorA: '0.32, 0.95, 0.90', colorB: '0.95, 0.92, 0.62',
    matColor: 0xffd05c, emissiveColor: 0xd9901c, beamH: 14,
  });

  if (water?.uniforms) {
    water.uniforms.uAbyssHole.value.set(abyss.x, abyss.z, abyss.r * 1.45, 1);
  } else {
    disc(3, abyss.x, abyss.z, abyss.r * 1.45, 1);
  }
  disc(1, abyss.x, abyss.z, abyss.r, 1);
  const { icon: abyssIcon } = makeBeamAndIcon({
    cx: abyss.x, cz: abyss.z,
    colorA: '0.32, 0.88, 0.98', colorB: '0.88, 0.37, 0.92',
    matColor: 0xd88cff, emissiveColor: 0x7b2cbf, beamH: 16,
  });
  abyssIcon.scale.setScalar(1.15);

  const caveDisc = disc(1, cavePool.x, cavePool.z, cavePool.r, 2, caveAwakenedGroup);
  const { icon: caveIcon } = makeBeamAndIcon({
    cx: cavePool.x, cz: cavePool.z,
    colorA: '1.00, 0.86, 0.38', colorB: '1.00, 0.58, 0.16',
    matColor: 0xffd54a, emissiveColor: 0xff9a3c, beamH: 18, parent: caveAwakenedGroup,
  });
  caveIcon.scale.setScalar(1.35);
  caveDisc.material.uniforms.uAbyss.value = 2;



  // ---------- Farolillos flotantes del canal ----------
  const raftParts = [];
  const baseDisc = new THREE.CylinderGeometry(0.32, 0.36, 0.09, 8);
  baseDisc.translate(0, 0.02, 0);
  raftParts.push(finalizeGeo(baseDisc, 0x5c432c));
  const rimRing = new THREE.CylinderGeometry(0.28, 0.28, 0.05, 8);
  rimRing.translate(0, 0.075, 0);
  raftParts.push(finalizeGeo(rimRing, 0x3b2c1f));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const post = new THREE.CylinderGeometry(0.018, 0.022, 0.34, 5);
    post.translate(Math.cos(a) * 0.145, 0.24, Math.sin(a) * 0.145);
    raftParts.push(finalizeGeo(post, 0x2b211a));
  }
  const roof = new THREE.ConeGeometry(0.22, 0.14, 8);
  roof.translate(0, 0.45, 0);
  raftParts.push(finalizeGeo(roof, 0x2b2e33));
  const frameGeo = mergeGeometries(raftParts, false);
  const frameMat = new THREE.MeshLambertMaterial({ vertexColors: true });

  const lampGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.25, 8);
  const lampGold = new THREE.MeshBasicMaterial({ color: 0xffd58e });
  const lampCyan = new THREE.MeshBasicMaterial({ color: 0x62f4ea });
  const lampViolet = new THREE.MeshBasicMaterial({ color: 0xd878ff });

  const lanterns = [];
  function addLantern(x, z, lMat, gMat, parent = scene) {
    const group = new THREE.Group();
    const lamp = new THREE.Mesh(lampGeo, lMat);
    lamp.position.y = 0.22;
    const glow = new THREE.Sprite(gMat);
    glow.position.y = 0.24;
    glow.scale.setScalar(1.9);
    group.add(new THREE.Mesh(frameGeo, frameMat), lamp, glow);
    group.position.set(x, 0, z);
    group.userData = { phase: rnd(0, 6.28) };
    parent.add(group);
    lanterns.push(group);
  }

  for (let s = 0; s < LANE_ABYSS_COUNT; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / l, pz = -(b.x - a.x) / l;
    const isCaveApproach = s === LANE_ABYSS_COUNT - 1;
    const lMat = s < LANE_SEA_COUNT - 1 ? lampGold : s === LANE_SEA_COUNT - 1 ? lampCyan : isCaveApproach ? lampGold : lampViolet;
    const gMat = s < LANE_SEA_COUNT - 1 ? glowGold : s === LANE_SEA_COUNT - 1 ? glowCyan : isCaveApproach ? glowGold : glowViolet;
    for (let d = 6; d < l - 6; d += 10) {
      for (const side of [-1, 1]) {
        const x = a.x + ((b.x - a.x) * d) / l + px * (SAIL.laneHalf - 0.3) * side;
        const z = a.z + ((b.z - a.z) * d) / l + pz * (SAIL.laneHalf - 0.3) * side;
        if (Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) < 31) continue;
        addLantern(x, z, lMat, gMat, isCaveApproach ? caveOpenGroup : scene);
      }
    }
  }
  for (const depth of [4, 13, 22]) {
    for (const side of [-6.8, 6.8]) {
      const [lx, lz] = atCave(depth, side);
      addLantern(lx, lz, lampGold, glowGold, caveOpenGroup);
    }
  }

  const [lx, lz] = at(8, 0);
  const waterU = water?.uniforms ?? null;
  let lureLight = null;
  if (waterU) {
    waterU.uPool0.value.set(WORLD.seat.x, -3, 9, 1);
    waterU.uPool1.value.set(lx, lz, 11, 1);
  } else {
    disc(2, lx, lz, 11);
    disc(2, WORLD.seat.x, -3, 9);
    lureLight = disc(2, 0, 0, 1);
    lureLight.visible = false;
  }

  const fishGeo = new THREE.ShapeGeometry(fishShape).rotateX(-Math.PI / 2);
  const fishMat = new THREE.MeshBasicMaterial({
    color: 0x061522, transparent: true, opacity: 0.56, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const shoal = [];
  for (const [cx, cz, count, base, minS, maxS] of [
    [spot.x, spot.z, 10, 2, 0.32, 0.62],
    [lx, lz, 9, 2, 0.32, 0.62],
    [WORLD.seat.x, -3, 6, 1.5, 0.32, 0.62],
    [abyss.x, abyss.z, 11, 2.6, 0.52, 0.92],
  ]) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(fishGeo, fishMat);
      m.scale.setScalar(rnd(minS, maxS));
      m.renderOrder = 2;
      scene.add(m);
      shoal.push({ m, cx, cz, r: base + rnd(0, 4.6), a: rnd(0, 6.28), v: rnd(0.16, 0.44) });
    }
  }

  let lureRing = null;
  let goldLevel = 0;
  let goldTarget = 0;
  let shockT = -1;

  function setCaveState(enterable, awakened, sealed, instant = true) {
    caveSealedNow = !!sealed;
    const isEnterable = !!enterable && !caveSealedNow;
    const isAwakened = !!awakened && isEnterable;
    caveOpenGroup.visible = isEnterable;
    caveSealMist.visible = !isEnterable;
    caveSealRocks.visible = caveSealedNow;
    goldTarget = isAwakened ? 1 : 0;
    if (instant) goldLevel = goldTarget;
    caveAwakenedGroup.visible = isAwakened || goldLevel > 0.01;
    if (waterU?.uCavePool) waterU.uCavePool.value.w = goldLevel;
    caveGoldLight.intensity = goldLevel * 9.5;
  }
  setCaveState(false, false, false, true);

  function triggerCaveShockwave() {
    shockT = 0;
    shockwave.visible = true;
    shockwave.scale.setScalar(0.6);
    shockwave.material.opacity = 0.95;
  }

  return {
    isRock(x, z) {
      if (solid.some((s) => Math.hypot(x - s.x, z - s.z) < s.r)) return true;
      return caveSealedNow && sealSolids.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
    },
    setCaveState,
    triggerCaveShockwave,
    update(t) {
      uTime.value = t;
      const c = scene.fog.color;
      uNight.value = 1 - THREE.MathUtils.smoothstep(c.r * 0.21 + c.g * 0.72 + c.b * 0.07, 0.03, 0.16);
      const gOp = 0.24 + uNight.value * 0.38;
      glowGold.opacity = gOp;
      glowCyan.opacity = gOp;
      glowViolet.opacity = gOp;
      for (const sp of crystalSprites) sp.material.opacity = Math.max(sp.material.opacity, 0.36);

      icon.position.set(spot.x, 4.4 + Math.sin(t * 1.6) * 0.25, spot.z);
      icon.rotation.y = t * 0.9;
      abyssIcon.position.set(abyss.x, 4.8 + Math.sin(t * 1.3 + 1.4) * 0.28, abyss.z);
      abyssIcon.rotation.y = -t * 0.75;
      if (Math.abs(goldTarget - goldLevel) > 0.002) {
        goldLevel += (goldTarget - goldLevel) * 0.045;
      } else {
        goldLevel = goldTarget;
      }
      if (waterU?.uCavePool) {
        waterU.uCavePool.value.set(cavePool.x, cavePool.z, 15.0, goldLevel);
      }
      caveGoldLight.intensity = goldLevel * (5.2 + Math.sin(t * 2.4) * 0.6);
      caveAwakenedGroup.visible = caveOpenGroup.visible && goldLevel > 0.01;
      if (caveAwakenedGroup.visible) {
        const rise = THREE.MathUtils.smoothstep(goldLevel, 0.08, 1.0);
        caveIcon.position.set(cavePool.x, 2.2 + rise * 2.7 + Math.sin(t * 1.15) * 0.3, cavePool.z);
        caveIcon.rotation.y = t * 0.65;
        caveIcon.scale.setScalar(1.35 * (0.2 + rise * 0.8));
      }
      if (shockT >= 0) {
        shockT += 0.018;
        if (shockT >= 1) {
          shockT = -1;
          shockwave.visible = false;
        } else {
          const s = 0.6 + shockT * 18.5;
          shockwave.scale.setScalar(s);
          shockwave.material.opacity = (1 - shockT) * (1 - shockT) * 0.9;
        }
      }

      for (const l of lanterns) {
        const ph = l.userData.phase;
        l.position.y = waveHeight(l.position.x, l.position.z, t) + 0.04;
        l.rotation.z = Math.sin(t * 1.5 + ph) * 0.075;
        l.rotation.x = Math.cos(t * 1.2 + ph * 1.3) * 0.06;
      }
      lureRing ??= scene.getObjectByName('lure-area') ?? null;
      if (waterU) {
        if (lureRing?.visible) {
          waterU.uLurePool.value.set(lureRing.position.x, lureRing.position.z, lureRing.scale.x, 1);
        } else {
          waterU.uLurePool.value.w = 0;
        }
      } else if (lureLight) {
        lureLight.visible = !!lureRing?.visible;
        if (lureLight.visible) {
          lureLight.position.set(lureRing.position.x, 0, lureRing.position.z);
          lureLight.scale.set(lureRing.scale.x, 1, lureRing.scale.x);
        }
      }
      for (const f of shoal) {
        const a = f.a + t * f.v;
        const x = f.cx + Math.cos(a) * f.r, z = f.cz + Math.sin(a) * f.r;
        f.m.position.set(x, waveHeight(x, z, t) + 0.18, z);
        f.m.rotation.y = -a - Math.PI / 2;
      }
    },
  };
}