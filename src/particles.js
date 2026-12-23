import * as THREE from 'three';

// ---------- Salpicaduras ----------
// Gotas: una InstancedMesh con reserva fija (nada se crea ni se destruye en caliente).
// Anillos: un pequeño grupo de mallas que se reutilizan en círculo.
const MAX_DROPS = 64;
const MAX_RINGS = 6;

export function createParticles(scene) {
  const drops = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 6, 5),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9 }),
    MAX_DROPS
  );
  drops.frustumCulled = false;
  const pool = [];
  const white = new THREE.Color(0xcfeef2);
  for (let i = 0; i < MAX_DROPS; i++) {
    pool.push({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, max: 1 });
    drops.setColorAt(i, white);
  }
  drops.instanceColor.needsUpdate = true;
  scene.add(drops);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // OPTIMIZACIÓN: las gotas nacen aparcadas (fuera de cámara, escala mínima).
  // Así, cuando no hay ninguna viva, el bucle entero se salta: ni matrices,
  // ni subida de instanceMatrix a la GPU. La mayoría del tiempo no hay gotas.
  dummy.position.set(0, -50, 0);
  dummy.scale.setScalar(0.0001);
  dummy.updateMatrix();
  for (let i = 0; i < MAX_DROPS; i++) drops.setMatrixAt(i, dummy.matrix);
  drops.instanceMatrix.needsUpdate = true;

  let cap = 48;
  let cursor = 0;
  let live = 0;
  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.35, 0.5, 28);
  ringGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < MAX_RINGS; i++) {
    const m = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xcfeef2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    m.renderOrder = 2;
    m.visible = false;
    m.userData = { life: 0, max: 0.7, strength: 1 };
    scene.add(m);
    rings.push(m);
  }
  let ringCursor = 0;

  return {
    setQuality(q) { cap = q.droplets; },
    splash(pos, count, colorHex = 0xcfeef2, power = 1) {
      tmpColor.set(colorHex);
      const n = Math.min(count, cap);
      for (let i = 0; i < n; i++) {
        const idx = cursor % cap;
        cursor++;
        const d = pool[idx];
        d.pos.copy(pos);
        const a = Math.random() * Math.PI * 2;
        const r = (0.6 + Math.random() * 1.6) * power;
        d.vel.set(Math.cos(a) * r, 2.2 + Math.random() * 2.6 * power, Math.sin(a) * r);
        d.max = 0.5 + Math.random() * 0.35;
        d.life = d.max;
        drops.setColorAt(idx, tmpColor);
      }
      drops.instanceColor.needsUpdate = true;
      live = Math.max(live, n);
    },
    ring(pos, strength = 1) {
      const m = rings[ringCursor % MAX_RINGS];
      ringCursor++;
      m.position.copy(pos);
      m.position.y += 0.04;
      m.userData.life = m.userData.max;
      m.userData.strength = strength;
      m.visible = true;
    },
    update(dt) {
      if (live > 0) {
        let count = 0;
        for (let i = 0; i < MAX_DROPS; i++) {
          const d = pool[i];
          if (d.life > 0) {
            d.life -= dt;
            d.vel.y -= 9.8 * dt;
            d.pos.addScaledVector(d.vel, dt);
            const k = Math.max(0, d.life / d.max);
            dummy.position.copy(d.pos);
            dummy.scale.setScalar(0.5 + k);
            if (d.life > 0) count++;
          } else {
            dummy.position.set(0, -50, 0);
            dummy.scale.setScalar(0.0001);
          }
          dummy.updateMatrix();
          drops.setMatrixAt(i, dummy.matrix);
        }
        drops.instanceMatrix.needsUpdate = true;
        live = count;
      }
      for (const m of rings) {
        if (!m.visible) continue;
        const u = m.userData;
        u.life -= dt;
        if (u.life <= 0) { m.visible = false; continue; }
        const k = 1 - u.life / u.max;
        m.scale.setScalar(0.5 + k * (2.2 + u.strength * 2));
        m.material.opacity = 0.5 * (1 - k);
      }
    },
  };
}