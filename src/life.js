import * as THREE from 'three';
import { waveHeight } from './config.js';
import { createRoute } from './scene/route.js';

// ---------- Vida del mar: paso al mar abierto, gaviotas esculpidas y sombras de peces ----------
function makeGullWing(tipColor, mantleColor) {
  // Ala interior (hombro -> codo)
  const innerShape = new THREE.Shape([
    new THREE.Vector2(0, 0.13),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.44, -0.09),
    new THREE.Vector2(0, -0.14),
  ]);
  const innerGeo = new THREE.ShapeGeometry(innerShape);
  innerGeo.rotateX(Math.PI / 2);
  const innerMat = new THREE.MeshStandardMaterial({ color: mantleColor, roughness: 0.78, metalness: 0.0, side: THREE.DoubleSide });
  innerMat.userData.still = true;

  // Ala exterior afinada con punta oscura (codo -> punta)
  const outerShape = new THREE.Shape([
    new THREE.Vector2(0, 0.08),
    new THREE.Vector2(0.52, -0.04),
    new THREE.Vector2(0.32, -0.14),
    new THREE.Vector2(0, -0.09),
  ]);
  const outerGeo = new THREE.ShapeGeometry(outerShape);
  outerGeo.rotateX(Math.PI / 2);
  const outerMat = new THREE.MeshStandardMaterial({ color: tipColor, roughness: 0.8, metalness: 0.0, side: THREE.DoubleSide });
  outerMat.userData.still = true;

  return { innerGeo, innerMat, outerGeo, outerMat };
}

function makeFishSilhouetteGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.32, 0.15),
    new THREE.Vector2(0.0, 0.19),
    new THREE.Vector2(-0.34, 0.08),
    new THREE.Vector2(-0.56, 0.21),
    new THREE.Vector2(-0.42, 0),
    new THREE.Vector2(-0.56, -0.21),
    new THREE.Vector2(-0.34, -0.08),
    new THREE.Vector2(0.0, -0.19),
    new THREE.Vector2(0.32, -0.15),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function createLife(scene, water = null) {
  const route = createRoute(scene, water);

  // ---------- Gaviotas articuladas con planeo y banqueo ----------
  const gulls = [];
  const wingAssets = makeGullWing(0x2d3846, 0xd8e0e6);
  const bodyGeo = new THREE.SphereGeometry(0.11, 8, 6);
  bodyGeo.scale(0.9, 0.65, 2.5);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.74, metalness: 0.0 });
  bodyMat.userData.still = true;
  const tailGeo = new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(-0.11, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.18, -0.24),
    new THREE.Vector2(-0.18, -0.24),
  ])).rotateX(Math.PI / 2);
  const beakGeo = new THREE.ConeGeometry(0.025, 0.14, 5);
  beakGeo.rotateX(Math.PI / 2);
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xe6a83a, roughness: 0.55, metalness: 0.05 });
  beakMat.userData.still = true;

  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tail.position.set(0, 0.01, -0.22);
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.position.set(0, -0.01, 0.31);

    const rightInner = new THREE.Group();
    const rInMesh = new THREE.Mesh(wingAssets.innerGeo, wingAssets.innerMat);
    const rightOuter = new THREE.Group();
    rightOuter.position.set(0.44, 0, 0);
    rightOuter.add(new THREE.Mesh(wingAssets.outerGeo, wingAssets.outerMat));
    rightInner.add(rInMesh, rightOuter);

    const leftInner = new THREE.Group();
    leftInner.scale.x = -1;
    const lInMesh = new THREE.Mesh(wingAssets.innerGeo, wingAssets.innerMat);
    const leftOuter = new THREE.Group();
    leftOuter.position.set(0.44, 0, 0);
    leftOuter.add(new THREE.Mesh(wingAssets.outerGeo, wingAssets.outerMat));
    leftInner.add(lInMesh, leftOuter);

    g.add(body, tail, beak, leftInner, rightInner);
    const scale = 0.85 + (i % 3) * 0.2;
    g.scale.setScalar(scale);

    g.userData = {
      radius: 14 + i * 4.2,
      zCenter: -26 - (i % 2) * 8,
      zRatio: 0.56 + (i % 3) * 0.08,
      alt: 11.5 + (i % 4) * 2.2,
      speed: (i % 2 ? 1 : -1) * (0.095 + i * 0.022),
      phase: i * 1.65,
      flap: 5.4 + i * 0.55,
      leftInner, rightInner, leftOuter, rightOuter,
    };
    scene.add(g);
    gulls.push(g);
  }
  const gullNext = new THREE.Vector3();

  // ---------- Sombras de peces bajo el agua (silueta real) ----------
  const shadowGeo = makeFishSilhouetteGeo();
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x05141f, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const shadows = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    m.renderOrder = 1;
    const s = 0.95 + Math.random() * 0.95;
    m.scale.set(s, 1, s * (0.9 + Math.random() * 0.18));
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
    isRock: route.isRock,
    setCaveState: route.setCaveState,
    triggerCaveShockwave: route.triggerCaveShockwave,
    update(dt, t, lure) {
      route.update(t);
      for (const g of gulls) {
        const u = g.userData;
        const a = t * u.speed + u.phase;
        const da = u.speed > 0 ? 0.12 : -0.12;
        const y = u.alt + Math.sin(t * 0.55 + u.phase) * 1.5;
        g.position.set(Math.cos(a) * u.radius, y, u.zCenter + Math.sin(a) * u.radius * u.zRatio);
        gullNext.set(Math.cos(a + da) * u.radius, y, u.zCenter + Math.sin(a + da) * u.radius * u.zRatio);
        g.lookAt(gullNext);
        // Alabeo suave al girar en círculos
        g.rotateZ(u.speed > 0 ? -0.22 : 0.22);

        // Alterna ráfagas de aleteo con planeos serenos
        const glideCycle = Math.sin(t * 0.42 + u.phase * 1.3);
        const flapMix = THREE.MathUtils.smoothstep(glideCycle, -0.15, 0.35);
        const inner = Math.sin(t * u.flap + u.phase) * 0.46 * flapMix + 0.12;
        const outer = Math.sin(t * u.flap + u.phase - 0.85) * 0.52 * flapMix - 0.22;
        u.rightInner.rotation.z = inner;
        u.leftInner.rotation.z = inner;
        u.rightOuter.rotation.z = outer;
        u.leftOuter.rotation.z = outer;
      }

      for (let i = 0; i < shadows.length; i++) {
        const s = shadows[i];
        const u = s.userData;
        const chasing = lure && i < 2;
        if (!chasing) {
          u.timer -= dt;
          if (u.timer <= 0) newTarget(u);
        }
        tmp.copy(chasing ? lure : u.target).sub(u.pos);
        tmp.y = 0;
        if (tmp.length() > (chasing ? 1.2 : 0.3)) {
          tmp.normalize();
          u.pos.addScaledVector(tmp, u.speed * (chasing ? 1.45 : 1) * dt);
          s.rotation.y = Math.atan2(-tmp.z, tmp.x);
        }
        s.position.set(u.pos.x, waveHeight(u.pos.x, u.pos.z, t) + 0.16, u.pos.z);
      }
    },
  };
}