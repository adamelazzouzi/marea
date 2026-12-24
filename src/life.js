import * as THREE from 'three';
import { waveHeight } from './config.js';
import { createRoute } from './scene/route.js';

// ---------- Vida del mar: paso al mar abierto, gaviotas y sombras de peces ----------
export function createLife(scene) {
  const route = createRoute(scene);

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
    isRock: route.isRock,
    update(dt, t, lure) {
      route.update(t);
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
        const chasing = lure && i < 2;
        if (!chasing) {
          u.timer -= dt;
          if (u.timer <= 0) newTarget(u);
        }
        tmp.copy(chasing ? lure : u.target).sub(u.pos);
        tmp.y = 0;
        if (tmp.length() > (chasing ? 1.2 : 0.3)) {
          tmp.normalize();
          u.pos.addScaledVector(tmp, u.speed * (chasing ? 1.4 : 1) * dt);
          s.rotation.y = Math.atan2(-tmp.z, tmp.x);
        }
        s.position.set(u.pos.x, waveHeight(u.pos.x, u.pos.z, t) + 0.025, u.pos.z);
      }
    },
  };
}