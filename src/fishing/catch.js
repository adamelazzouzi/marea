import * as THREE from 'three';
import { makeFishMesh } from '../fish.js';

// ---------- Captura: el pez salta hacia la cámara ----------
export function createCatch({ S, scene, camera, ui, audio, particles, tackle, onCatch, onDismiss, toIdle }) {
  const { bobber, line, ring } = tackle;
  const { bPos } = S;
  const catchFrom = new THREE.Vector3();
  const _v = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _mid = new THREE.Vector3();

  function beginCatch() {
    S.catchData = S.pendingCatch;
    S.catchMesh = makeFishMesh(S.catchData.sp.id);
    scene.add(S.catchMesh);
    catchFrom.copy(bPos);
    S.catchT = 0;
    S.cardShown = false;
    S.state = 'catch';
    bobber.visible = false;
    line.visible = false;
    ring.visible = false;
    ui.setFight(false);
    ui.setLegendFight(false);
    audio.play(S.catchData.sp.legend ? 'victory' : 'catch');
    particles.splash(catchFrom, S.catchData.sp.legend ? 40 : 18, 0xffd54a, S.catchData.sp.legend ? 2 : 1.2);
    particles.ring(catchFrom, S.catchData.sp.legend ? 2.6 : 1.2);
  }
  function dismissCatch() {
    if (S.state !== 'catch' || !S.cardShown) return;
    if (S.catchMesh) scene.remove(S.catchMesh);
    S.catchMesh = null;
    S.cardShown = false;
    ui.hideCard();
    toIdle();
    onDismiss?.();
  }

  function updateCatch(dt, t) {
    S.catchT += dt / (S.catchData.sp.legend ? 1.2 : 0.8);
    _v.set(0, 0.05, -1.7).applyMatrix4(camera.matrixWorld);
    const s = Math.min(1.15, 0.6 + S.catchData.cm / 300);
    if (S.catchT < 1) {
      const k = S.catchT;
      _a.copy(catchFrom);
      _a.y += 2.6;
      _b.lerpVectors(catchFrom, _a, k);
      _mid.lerpVectors(_a, _v, k);
      S.catchMesh.position.lerpVectors(_b, _mid, k);
      S.catchMesh.rotation.y += dt * 10;
      S.catchMesh.rotation.z = Math.sin(k * 6) * 0.3;
      S.catchMesh.scale.setScalar(s * (0.4 + 0.6 * k));
    } else {
      S.catchMesh.position.copy(_v);
      S.catchMesh.rotation.y += dt * 0.9;
      S.catchMesh.rotation.z = Math.sin(t * 1.3) * 0.08;
      S.catchMesh.scale.setScalar(s);
      if (!S.cardShown) {
        S.cardShown = true;
        onCatch(S.catchData);
      }
    }
  }

  return { beginCatch, dismissCatch, updateCatch };
}