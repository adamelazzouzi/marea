import * as THREE from 'three';
import { RARITY } from '../config.js';
import { makeFishMesh } from '../fish.js';

// ---------- Captura: salto hacia la cámara y vitrina iluminada ----------
// Las dos luces del trofeo permanecen siempre montadas con intensity = 0 cuando
// no hay captura para evitar recompilaciones de shaders en GPUs modestas.
export function createCatch({ S, scene, camera, ui, audio, particles, tackle, onCatch, onDismiss, toIdle }) {
  const { bobber, line, ring } = tackle;
  const { bPos } = S;

  const keyLight = new THREE.PointLight(0xfff1d6, 0, 6.5, 1.8);
  const rimLight = new THREE.PointLight(0x7be0ff, 0, 6.5, 1.6);
  keyLight.visible = true;
  rimLight.visible = true;
  scene.add(keyLight);
  scene.add(rimLight);

  const catchFrom = new THREE.Vector3();
  const _target = new THREE.Vector3();
  const _ctrl = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _lightPos = new THREE.Vector3();
  const _camQuat = new THREE.Quaternion();
  const _poseQuat = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _accentColor = new THREE.Color(0x7be0ff);

  let sparkleDone = false;
  let trophyScale = 0.8;
  let trophyDur = 0.85;
  let rarityRank = 0;

  function rankOf(sp) {
    if (sp.legend) return 4;
    if (sp.rarity === 'muyraro') return 3;
    if (sp.rarity === 'raro') return 2;
    if (sp.rarity === 'poco') return 1;
    return 0;
  }

  function resetLights() {
    keyLight.intensity = 0;
    rimLight.intensity = 0;
  }

  function beginCatch() {
    S.catchData = S.pendingCatch;
    const sp = S.catchData.sp;
    S.catchMesh = makeFishMesh(sp.id);
    scene.add(S.catchMesh);

    catchFrom.copy(bPos);
    S.catchT = 0;
    S.cardShown = false;
    sparkleDone = false;
    S.state = 'catch';

    rarityRank = rankOf(sp);
    trophyDur = sp.legend ? 1.25 : rarityRank >= 2 ? 0.96 : 0.82;
    trophyScale = Math.min(1.18, Math.max(0.56, 0.56 + S.catchData.cm / 285));

    const hex = RARITY[sp.rarity]?.color ?? '#7be0ff';
    _accentColor.set(hex);
    rimLight.color.copy(_accentColor);

    bobber.visible = false;
    line.visible = false;
    ring.visible = false;
    ui.setFight(false);
    ui.setLegendFight(false);

    audio.play(sp.legend ? 'victory' : 'catch');

    // Salpicadura graduada según rareza
    const drops = sp.legend ? 44 : 18 + rarityRank * 6;
    const splashColor = sp.legend ? 0xffd54a : rarityRank >= 2 ? _accentColor.getHex() : 0xdbf4f8;
    const power = sp.legend ? 2.1 : 1.15 + rarityRank * 0.18;
    particles.splash(catchFrom, drops, splashColor, power);
    particles.ring(catchFrom, sp.legend ? 2.8 : 1.25 + rarityRank * 0.25);
  }

  function dismissCatch() {
    if (S.state !== 'catch' || !S.cardShown) return;
    if (S.catchMesh) scene.remove(S.catchMesh);
    S.catchMesh = null;
    S.cardShown = false;
    resetLights();
    ui.hideCard();
    toIdle();
    onDismiss?.();
  }

  function updateCatch(dt, t) {
    if (!S.catchMesh || !S.catchData) return;
    S.catchT += dt / trophyDur;

    // El pez queda ligeramente por encima del centro para no quedar tapado por la tarjeta
    const aspect = camera.aspect || 1.6;
    const dist = aspect < 1 ? -2.05 : -1.78;
    const lift = aspect < 1 ? 0.26 : 0.18;
    _target.set(0, lift, dist).applyMatrix4(camera.matrixWorld);
    camera.getWorldQuaternion(_camQuat);

    // En src/fish.js el hocico apunta a +X y el flanco hacia +Z.
    // Lo mostramos de perfil con la cabeza ligeramente orientada hacia el jugador.
    const isLegend = !!S.catchData.sp.legend;

    if (S.catchT < 1) {
      const k = S.catchT;
      const ease = 1 - Math.pow(1 - k, 3);
      const hop = Math.sin(k * Math.PI);

      // Trayectoria curva desde el agua hacia la vitrina
      _ctrl.copy(catchFrom);
      _ctrl.y += isLegend ? 3.1 : 2.3;
      _a.lerpVectors(catchFrom, _ctrl, ease);
      _b.lerpVectors(_ctrl, _target, ease);
      S.catchMesh.position.lerpVectors(_a, _b, ease);
      S.catchMesh.position.y += hop * 0.18;

      // Vuelta enérgica al saltar que se asienta suavemente en perfil (sin corte al llegar)
      const spinLeft = (1 - ease) * Math.PI * 2;
      _euler.set(
        Math.sin(k * Math.PI) * 0.18,
        -0.28 + spinLeft,
        Math.sin(k * Math.PI * 2) * 0.22 * (1 - ease)
      );
      _poseQuat.setFromEuler(_euler);
      S.catchMesh.quaternion.copy(_camQuat).multiply(_poseQuat);

      const sCurve = 0.42 + 0.64 * ease - Math.pow(Math.max(0, ease - 0.85) / 0.15, 2) * 0.06;
      S.catchMesh.scale.setScalar(trophyScale * sCurve);

      // Las luces se encienden progresivamente durante el salto
      const lightFade = ease * ease;
      keyLight.intensity = (isLegend ? 2.4 : 1.9) * lightFade;
      rimLight.intensity = (isLegend ? 2.2 : rarityRank >= 2 ? 1.85 : 1.25) * lightFade;
    } else {
      const age = (S.catchT - 1) * trophyDur;
      const bob = Math.sin(t * (isLegend ? 1.4 : 1.8)) * 0.032;
      S.catchMesh.position.copy(_target);
      S.catchMesh.position.y += bob;

      // Mecida pausada para apreciar flanco, ojos y aletas sin marear
      const sway = isLegend ? 0.28 : 0.34;
      _euler.set(
        Math.sin(t * 1.15) * 0.05,
        -0.26 + Math.sin(age * (isLegend ? 0.85 : 1.05)) * sway,
        Math.sin(t * 1.4) * 0.055
      );
      _poseQuat.setFromEuler(_euler);
      S.catchMesh.quaternion.copy(_camQuat).multiply(_poseQuat);
      S.catchMesh.scale.setScalar(trophyScale);

      const pulse = 1 + Math.sin(t * 2.4) * (isLegend ? 0.14 : 0.06);
      keyLight.intensity = (isLegend ? 2.5 : 1.95) * pulse;
      rimLight.intensity = (isLegend ? 2.3 : rarityRank >= 2 ? 1.9 : 1.25) * pulse;

      if (!S.cardShown) {
        S.cardShown = true;
        onCatch(S.catchData);
      }
      if (!sparkleDone && rarityRank >= 2) {
        sparkleDone = true;
        particles.splash(
          S.catchMesh.position,
          isLegend ? 20 : 10,
          isLegend ? 0xffd54a : _accentColor.getHex(),
          isLegend ? 0.85 : 0.55
        );
      }
    }

    // Colocar luces de vitrina relativas a la cámara para que noche y abismo siempre brillen
    _lightPos.set(0.85, lift + 0.72, dist + 0.95).applyMatrix4(camera.matrixWorld);
    keyLight.position.copy(_lightPos);
    _lightPos.set(-0.95, lift + 0.35, dist - 0.55).applyMatrix4(camera.matrixWorld);
    rimLight.position.copy(_lightPos);
  }

  return { beginCatch, dismissCatch, updateCatch };
}