import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { basaltSpire, finalizeGeo, rnd, rock, surfaceMaterial } from './geometry.js';

// ---------- La Cueva del Rey: boca monumental, túnel, cámara y sello ----------
export function buildKingCave({
  scene, fx, fz, atCave, cavePool, rocks, foam, solid, sealSolids, addCrystalCluster, uTime, uNight,
}) {
  const caveOpenGroup = new THREE.Group();
  const caveAwakenedGroup = new THREE.Group();
  const caveSealMist = new THREE.Group();
  const caveSealRocks = new THREE.Group();
  scene.add(caveOpenGroup, caveAwakenedGroup, caveSealMist, caveSealRocks);

  // Agujas centinela
  for (const [ahead, side, rad, h, lean] of [
    [-20, -19, 3.8, 16.5, 0.14],
    [-20,  19, 3.8, 17.5, -0.14],
    [-9,  -22, 4.4, 21.0, 0.10],
    [-9,   22, 4.4, 20.0, -0.10],
  ]) {
    const [sx, sz] = atCave(ahead, side);
    solid.push({ x: sx, z: sz, r: rad * 1.4 });
    rocks.push(basaltSpire(sx, -0.8, sz, rad, h, rnd(-0.08, 0.08), lean));
    rocks.push(rock(sx, 0.4, sz, rad * 1.35, 2.2, rad * 1.25, true));
    const ring = new THREE.RingGeometry(rad * 0.9, rad * 1.9, 24, 2).rotateX(-Math.PI / 2);
    ring.translate(sx, 0, sz);
    foam.push(finalizeGeo(ring));
    addCrystalCluster(sx - Math.sign(side) * rad * 0.45, 2.4, sz, 1.5, side > 0 ? 0 : 1);
  }

  // Doble arco exterior + pórtico interior
  for (const [aOff, span, archTop, baseR] of [
    [0, 17.5, 16.2, 4.0],
    [8.5, 13.8, 12.6, 3.4],
  ]) {
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      const archY = Math.sin(a) * archTop - 0.8;
      const side = Math.cos(a) * span;
      const r = baseR + (1 - Math.sin(a)) * 2.8;
      const [x, z] = atCave(aOff + rnd(-0.9, 1.1), side);
      if (archY - r < 3.0) solid.push({ x, z, r: r * 1.1 });
      rocks.push(rock(x, archY, z, r, r * 1.05, r * 1.05, true));
      if (aOff === 0 && i >= 4 && i <= 14 && i % 2 === 0) {
        const fangH = rnd(3.2, 5.2);
        const fang = new THREE.ConeGeometry(0.85, fangH, 5);
        fang.rotateX(Math.PI);
        fang.translate(x, archY - r * 0.72 - fangH * 0.25, z);
        rocks.push(finalizeGeo(fang, 0x0b0e16));
      }
    }
  }

  // Crestas coronando la entrada
  for (const [side, h] of [[-12, 11], [-5, 9.5], [5, 10], [12, 11.5]]) {
    const [cx, cz] = atCave(3, side);
    rocks.push(basaltSpire(cx, 12.5, cz, 2.6, h, -0.18, -Math.sign(side) * 0.16));
  }

  // Túnel corto navegable
  for (let depth = 12; depth <= 23; depth += 5.5) {
    for (const side of [-1, 1]) {
      const [wx, wz] = atCave(depth, side * 14.5);
      solid.push({ x: wx, z: wz, r: 5.5 });
      rocks.push(rock(wx, 4.2, wz, 5.2, 10.5, 5.4, true));
      const [bx, bz] = atCave(depth, side * 22.5);
      rocks.push(rock(bx, 6.2, bz, 7.6, 15.5, 7.0, true));
    }
    const [tx, tz] = atCave(depth, 0);
    rocks.push(rock(tx, 14.5, tz, 12.5, 4.0, 5.2, true));
  }

  // Cámara circular alrededor de cavePool
  const CHAMBER_R = 22.5;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    let dPI = Math.abs(a - Math.PI);
    if (dPI > Math.PI) dPI = Math.PI * 2 - dPI;
    if (dPI < 0.62) continue;
    const ahead = 42 + Math.cos(a) * CHAMBER_R;
    const side = Math.sin(a) * CHAMBER_R;
    const [wx, wz] = atCave(ahead, side);
    const rr = rnd(5.2, 7.2);
    const hh = rnd(11.5, 16.5);
    solid.push({ x: wx, z: wz, r: rr * 0.9 });
    rocks.push(rock(wx, hh * 0.42, wz, rr, hh * 0.72, rr * rnd(0.85, 1.15), true));
    const ring = new THREE.RingGeometry(rr * 0.85, rr * 1.4, 20, 2).rotateX(-Math.PI / 2);
    ring.translate(wx, 0, wz);
    foam.push(finalizeGeo(ring));
    if (i % 2 === 0) {
      const [sx, sz] = atCave(42 + Math.cos(a) * (CHAMBER_R + 2.5), Math.sin(a) * (CHAMBER_R + 2.5));
      rocks.push(basaltSpire(sx, hh * 0.62, sz, rnd(2.2, 3.2), rnd(9.5, 14.5), Math.cos(a) * -0.18, Math.sin(a) * 0.18));
    }
    if (i % 2 === 1) {
      const [kx, kz] = atCave(42 + Math.cos(a) * (CHAMBER_R - 4.8), Math.sin(a) * (CHAMBER_R - 4.8));
      addCrystalCluster(kx, 1.25, kz, 1.45, i % 4 === 1 ? 2 : 1, caveOpenGroup);
    }
  }

  for (const side of [-1, 1]) {
    const [kx, kz] = atCave(-2.5, side * 14.8);
    addCrystalCluster(kx, 2.2, kz, 1.9, 2);
  }

  // Pozo oscuro y sello (bruma / derrumbe)
  const [mx, mz] = atCave(5, 0);
  const mouthPool = new THREE.Mesh(
    new THREE.RingGeometry(0.001, 1, 48, 10).rotateX(-Math.PI / 2),
    surfaceMaterial(uTime, uNight, 3, { x: mx, z: mz }, 1)
  );
  mouthPool.position.set(mx, 0, mz);
  mouthPool.scale.set(17, 1, 17);
  mouthPool.frustumCulled = false;
  mouthPool.renderOrder = 1;
  scene.add(mouthPool);

  const yawArch = Math.atan2(-fx, -fz);
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d');
  const mg = mctx.createRadialGradient(64, 64, 6, 64, 64, 64);
  mg.addColorStop(0, 'rgba(10, 14, 28, 0.92)');
  mg.addColorStop(0.55, 'rgba(20, 26, 48, 0.62)');
  mg.addColorStop(1, 'rgba(14, 18, 36, 0)');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 128, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const ml of [
    { ahead: 3.0, side: 0, w: 32, h: 18, y: 7.2 },
    { ahead: 5.5, side: -2.2, w: 28, h: 16, y: 6.4 },
    { ahead: 7.2, side: 2.0, w: 28, h: 16, y: 7.8 },
  ]) {
    const [vx, vz] = atCave(ml.ahead, ml.side);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(ml.w, ml.h), mistMat);
    veil.position.set(vx, ml.y, vz);
    veil.rotation.y = yawArch;
    veil.renderOrder = 3;
    caveSealMist.add(veil);
  }

  const sealParts = [];
  for (const [off, sx, sy, sz] of [
    [-6.5, 5.2, 4.4, 4.6],
    [0.0,  6.2, 5.4, 5.2],
    [6.5,  5.0, 4.2, 4.6],
  ]) {
    const [rx, rz] = atCave(2.8, off);
    sealParts.push(rock(rx, sy * 0.35, rz, sx, sy, sz, true));
    sealSolids.push({ x: rx, z: rz, r: sx * 1.1 });
  }
  const [sp1x, sp1z] = atCave(3.0, -4.5);
  const [sp2x, sp2z] = atCave(3.0, 4.5);
  sealParts.push(basaltSpire(sp1x, -0.5, sp1z, 2.2, 13.0, 0.08, -0.45));
  sealParts.push(basaltSpire(sp2x, -0.5, sp2z, 2.2, 13.0, -0.08, 0.45));
  sealSolids.push({ x: sp1x, z: sp1z, r: 2.6 }, { x: sp2x, z: sp2z, r: 2.6 });
  caveSealRocks.add(new THREE.Mesh(mergeGeometries(sealParts, false), new THREE.MeshLambertMaterial({ vertexColors: true })));

  // Haz de luz cenital dorado cayendo del tragaluz al círculo del Rey
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(8.2, 12.2, 28, 24, 1, true),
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
          float fade = smoothstep(0.0, 0.22, vY) * (1.0 - smoothstep(0.75, 1.0, vY));
          float nl = dot(vNormalV, vNormalV); float vl = dot(vViewPos, vViewPos);
          vec3 nD = nl > 1e-8 ? vNormalV * inversesqrt(nl) : vec3(0.0, 0.0, 1.0);
          vec3 vD = vl > 1e-8 ? vViewPos * inversesqrt(vl) : vec3(0.0, 0.0, 1.0);
          float edge = pow(max(abs(dot(nD, vD)), 0.0001), 1.5);
          float a = fade * edge * 0.14;
          gl_FragColor = vec4(mix(vec3(1.0, 0.84, 0.38), vec3(1.0, 0.94, 0.72), vY), a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    })
  );
  shaft.position.set(cavePool.x, 14, cavePool.z);
  caveAwakenedGroup.add(shaft);

  // Luz cálida que enciende el agua y las paredes al arrojar el tótem dorado
  const caveGoldLight = new THREE.PointLight(0xffd262, 0, 52, 1.35);
  caveGoldLight.position.set(cavePool.x, 4.2, cavePool.z);
  caveOpenGroup.add(caveGoldLight);

  // Onda de choque dorada al impactar el tótem en el agua
  const shockMat = new THREE.MeshBasicMaterial({
    color: 0xffe07d, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const shockwave = new THREE.Mesh(
    new THREE.RingGeometry(0.72, 1.0, 48).rotateX(-Math.PI / 2),
    shockMat
  );
  shockwave.position.set(cavePool.x, 0.34, cavePool.z);
  shockwave.visible = false;
  shockwave.renderOrder = 4;
  scene.add(shockwave);

  return { caveOpenGroup, caveAwakenedGroup, caveSealMist, caveSealRocks, caveGoldLight, shockwave };
}
