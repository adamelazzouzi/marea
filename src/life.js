import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { waveHeight, WORLD, ZONES, LANE, SAIL } from './config.js';
import { paint, cyl } from './geometry.js';

// ---------- El mobiliario del mar ----------
// Boyas para la orilla y el círculo, y un CANAL balizado con postes y una puerta
// para el camino al mar abierto: se nota que es un camino de verdad.
function paintWhite(geometry) {
  const count = geometry.attributes.position.count;
  const data = new Float32Array(count * 3).fill(1);
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

export function createLife(scene) {
  const spots = [];
  const colors = [];
  const cShore = new THREE.Color(0xffb347);
  const cSpot = new THREE.Color(0x5fd0ff);

  // Arco de la orilla (boyas)
  const shoreReach = ZONES[0].reach;
  for (const a of [-1.0, -0.66, -0.33, 0, 0.33, 0.66, 1.0]) {
    spots.push({ x: WORLD.seat.x + Math.sin(a) * shoreReach, z: WORLD.seat.z - Math.cos(a) * shoreReach });
    colors.push(cShore);
  }
  // Anillo del círculo de pesca (boyas)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    spots.push({
      x: WORLD.seaSpot.x + Math.sin(a) * WORLD.seaSpot.r,
      z: WORLD.seaSpot.z + Math.cos(a) * WORLD.seaSpot.r,
    });
    colors.push(cSpot);
  }

  const top = new THREE.SphereGeometry(0.15, 10, 8);
  top.translate(0, 0.1, 0);
  const base = new THREE.ConeGeometry(0.17, 0.34, 10);
  base.rotateX(Math.PI);
  base.translate(0, -0.12, 0);
  const buoyGeo = mergeGeometries([paintWhite(top), paintWhite(base)], false);
  const buoys = new THREE.InstancedMesh(
    buoyGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), spots.length
  );
  buoys.frustumCulled = false;
  for (let i = 0; i < spots.length; i++) buoys.setColorAt(i, colors[i]);
  buoys.instanceColor.needsUpdate = true;
  scene.add(buoys);
  const dummy = new THREE.Object3D();

  // ---------- Canal balizado: postes fijos con luz ----------
  // Postes a ambos lados del carril (rojo a babor, verde a estribor) y una
  // puerta de entrada. Fundidos en una malla estática: cero coste por frame.
  const postParts = [];
  const POST_WOOD = 0x5f4a34, LIGHT_RED = 0xff6b5e, LIGHT_GREEN = 0x3ee6a8;
  const gateLight = 0xffd54a;
  const addPost = (x, z, h, lightColor) => {
    cyl(postParts, 0.07, 0.09, h, POST_WOOD, x, h * 0.5 - 0.2, z, 6);
    const bulb = new THREE.SphereGeometry(0.13, 8, 6);
    bulb.translate(x, h - 0.15, z);
    postParts.push(paint(bulb, lightColor));
  };
  for (let s = 0; s < LANE.length - 1; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const ux = dx / len, uz = dz / len;
    const px = uz, pz = -ux;
    const n = Math.max(2, Math.round(len / 8));
    for (let i = 0; i <= n; i++) {
      if (s > 0 && i === 0) continue;
      const k = i / n;
      const cx = a.x + dx * k, cz = a.z + dz * k;
      for (const side of [-1, 1]) {
        addPost(cx + px * SAIL.laneHalf * side, cz + pz * SAIL.laneHalf * side, 1.5, side < 0 ? LIGHT_RED : LIGHT_GREEN);
      }
    }
  }
  // Puerta de entrada al canal: dos postes altos junto al amarre
  {
    const a = LANE[0], b = LANE[1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    const px = dz / len, pz = -dx / len;
    for (const side of [-1, 1]) {
      addPost(a.x + px * SAIL.laneHalf * side, a.z + pz * SAIL.laneHalf * side, 2.2, gateLight);
    }
  }
  const channel = new THREE.Mesh(
    mergeGeometries(postParts, false),
    new THREE.MeshLambertMaterial({ vertexColors: true })
  );
  scene.add(channel);

  // ---------- Anillos de alcance ----------
  const makeRange = (radius, cx, cz, hex, opacity) => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(radius - 0.38, radius, 96).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: hex, transparent: true, opacity, depthWrite: false,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      })
    );
    m.position.set(cx, 0.34, cz);
    m.renderOrder = 2;
    scene.add(m);
    return m;
  };
  const shoreRing = makeRange(shoreReach, WORLD.seat.x, WORLD.seat.z, 0xffb347, 0.3);
  const seaRing = makeRange(ZONES[1].reach, WORLD.seaSpot.x, WORLD.seaSpot.z, 0x5fd0ff, 0.24);
  seaRing.visible = false;

  // ---------- Gaviotas ----------
  const gulls = [];
  const wingGeo = new THREE.PlaneGeometry(0.55, 0.16);
  wingGeo.rotateX(-Math.PI / 2);
  wingGeo.translate(0.28, 0, 0);
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xf4f8fa, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const left = new THREE.Mesh(wingGeo, gullMat);
    left.scale.x = -1;
    const right = new THREE.Mesh(wingGeo, gullMat);
    g.add(left, right);
    g.userData = {
      radius: 16 + i * 4, speed: 0.1 + i * 0.035, phase: i * 1.7,
      flap: 5 + i * 0.7, left, right,
    };
    scene.add(g);
    gulls.push(g);
  }
  const gullNext = new THREE.Vector3();

  // ---------- Sombras de peces ----------
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x06121e) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.45, 1.0, d)) * 0.38;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const shadowGeo = new THREE.CircleGeometry(1, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadows = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    m.renderOrder = 1;
    const s = 0.7 + Math.random() * 0.9;
    m.scale.set(s, 1, s * 0.42);
    m.userData = {
      pos: new THREE.Vector3(-20 + Math.random() * 40, 0, -35 + Math.random() * 32),
      target: new THREE.Vector3(), timer: 0, speed: 1.2 + Math.random() * 1.6,
    };
    scene.add(m);
    shadows.push(m);
  }
  const tmp = new THREE.Vector3();
  function newTarget(u) {
    u.target.set(-24 + Math.random() * 48, 0, -38 + Math.random() * 36);
    u.timer = 3 + Math.random() * 4;
  }
  shadows.forEach((s) => newTarget(s.userData));

  return {
    update(dt, t, lure, seaOpen) {
      for (let i = 0; i < spots.length; i++) {
        const b = spots[i];
        dummy.position.set(b.x, waveHeight(b.x, b.z, t) + 0.05, b.z);
        dummy.rotation.set(Math.sin(t * 0.9 + i) * 0.08, 0, Math.cos(t * 0.7 + i) * 0.08);
        dummy.updateMatrix();
        buoys.setMatrixAt(i, dummy.matrix);
      }
      buoys.instanceMatrix.needsUpdate = true;
      shoreRing.material.opacity = 0.24 + 0.08 * Math.sin(t * 0.9);
      seaRing.visible = !!seaOpen;
      if (seaRing.visible) seaRing.material.opacity = 0.18 + 0.07 * Math.sin(t * 0.8 + 1.4);
      for (const g of gulls) {
        const u = g.userData;
        const a = t * u.speed + u.phase;
        const y = 13 + Math.sin(t * 0.5 + u.phase) * 1.6;
        g.position.set(Math.cos(a) * u.radius, y, -28 + Math.sin(a) * u.radius * 0.6);
        gullNext.set(Math.cos(a + 0.1) * u.radius, y, -28 + Math.sin(a + 0.1) * u.radius * 0.6);
        g.lookAt(gullNext);
        const flap = Math.sin(t * u.flap + u.phase) * 0.55;
        u.left.rotation.z = -flap;
        u.right.rotation.z = flap;
      }
      for (let i = 0; i < shadows.length; i++) {
        const s = shadows[i];
        const u = s.userData;
        if (lure && i < 2) {
          tmp.copy(lure).sub(u.pos);
          tmp.y = 0;
          if (tmp.length() > 1.2) {
            tmp.normalize();
            u.pos.addScaledVector(tmp, u.speed * 1.4 * dt);
          }
        } else {
          u.timer -= dt;
          if (u.timer <= 0) newTarget(u);
          tmp.copy(u.target).sub(u.pos);
          tmp.y = 0;
          if (tmp.length() > 0.3) {
            tmp.normalize();
            u.pos.addScaledVector(tmp, u.speed * dt);
            s.rotation.y = Math.atan2(tmp.x, tmp.z);
          }
        }
        s.position.set(u.pos.x, waveHeight(u.pos.x, u.pos.z, t) + 0.025, u.pos.z);
      }
    },
  };
}