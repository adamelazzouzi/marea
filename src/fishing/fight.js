import * as THREE from 'three';
import { FIGHT, waveHeight } from '../config.js';

// ---------- Enganche y lucha ----------
// El sedal pone el TECHO; el carrete decide si llegas a él sin pasarte.
// freno domina la tensión, recobrado acelera el progreso, y el equipo corto
// (soft-gate) hace que el pez pelee más duro.
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const rand = (a, b) => a + Math.random() * (b - a);

// Lanzar lejos agranda el pez YA sorteado (misma curva que rollCatch).
function boostSize(c, boost) {
  const roll = c.sizeRoll ** ((1.35 - 0.55 * boost) / 1.35);
  const cm = Math.round(c.sp.minCm + (c.sp.maxCm - c.sp.minCm) * roll);
  const kg = Math.round(c.kg * (cm / c.cm) ** 3 * 100) / 100;
  const value = Math.round(c.sp.value * (0.7 + 0.8 * roll));
  return { ...c, cm, kg, value, sizeRoll: roll };
}

export function createFight({
  S, camera, ui, audio, particles, tackle, getZone,
  distFromCamera, toIdle, beginCatch,
}) {
  const { bobber } = tackle;
  const { bPos, _dir } = S;
  const fightFrom = new THREE.Vector3();
  const fightTo = new THREE.Vector3();

  function pullDuration() {
    return rand(FIGHT.pullMin, FIGHT.pullMax) * S.rigParams.pullMul / (0.75 + 0.35 * S.fightStrength);
  }
  function restDuration() {
    return rand(FIGHT.restMin, FIGHT.restMax) * S.rigParams.restMul * (0.85 + 0.25 * S.fightStrength);
  }

  function hook() {
    ui.bite(false);
    if (!S.pendingCatch) { toIdle(); return; }
    const g = S.activeGear;
    const zone = S.landedZone ?? getZone();
    const sizeBoost = Math.min(1, distFromCamera(bPos) / zone.reach);
    S.legendFight = false;
    S.pendingCatch = boostSize(S.pendingCatch, sizeBoost);
    const sp = S.pendingCatch.sp;
    // ----- Soft-gate por equipo -----
    const deficit =
      Math.max(0, (sp.reqRod ?? 1) - g.rod.level) +
      Math.max(0, (sp.reqReel ?? 1) - g.reel.level) +
      Math.max(0, (sp.reqLine ?? 1) - g.line.level);
    S.gateMult = 1 + deficit * FIGHT.gatePerLevel;
    S.rigParams = FIGHT.rig[S.rig] ?? FIGHT.rig.bolla;
    S.fightStrength = sp.power * (0.85 + 0.35 * S.pendingCatch.sizeRoll) * S.gateMult;
    S.fightOverload = Math.max(0, S.fightStrength - g.line.capacity);
    S.fightRelax = FIGHT.relax * (1 + (g.line.capacity - FIGHT.baseCapacity) * FIGHT.lineRelaxBonus);
    S.fightTension = FIGHT.startTension;
    S.fightProgress = FIGHT.startProgress;
    S.fightPhase = 'rest';
    S.fightPhaseT = restDuration();
    S.reeling = true;
    fightFrom.copy(bPos);
    camera.getWorldDirection(_dir);
    _dir.y = 0;
    _dir.normalize();
    fightTo.copy(camera.position).addScaledVector(_dir, 2.2);
    fightTo.y = 0.3;
    S.state = 'fight';
    audio.play('hook');
    particles.splash(bPos, 10, 0xcfeef2, 1);
    if (deficit > 0) ui.toast(`Tu equipo se queda corto para ${sp.name}: luchará más fuerte`, 'warn');
    else if (S.fightOverload > 0.02) ui.toast(`${sp.name} es demasiado para tu sedal`, 'warn');
  }

  function lineBreak() {
    audio.play('snap');
    ui.toast('¡Sedal roto! El pez se escapó', 'bad');
    particles.splash(bPos, 16, 0xff6b5e, 1.2);
    toIdle();
  }
  function fishEscape() {
    audio.play('escape');
    ui.toast('Se soltó el anzuelo…', 'warn');
    particles.splash(bPos, 8, 0xcfeef2, 0.8);
    toIdle();
  }

  function updateFight(dt, t) {
    S.fightPhaseT -= dt;
    if (S.fightPhaseT <= 0) {
      if (S.fightPhase === 'rest') {
        S.fightPhase = 'pull';
        S.fightPhaseT = pullDuration();
        audio.play('pull');
        particles.ring(bPos, 0.8);
      } else {
        S.fightPhase = 'rest';
        S.fightPhaseT = restDuration();
      }
    }
    const g = S.activeGear;
    const freno = g.reel?.freno ?? 1;
    const recobrado = g.reel?.recobrado ?? 1;
    const rig = S.rigParams;
    // El freno del carrete frena la subida y acelera la bajada de tensión
    const tensionRiseScale = (1 / (1 + (freno - 1) * FIGHT.frenoTension)) * S.gateMult * (rig.tensionMul ?? 1);
    const relaxScale = 1 + (freno - 1) * FIGHT.frenoRelax;
    // El recobrado acelera el progreso; ir corto de equipo lo frena
    const progressScale = (1 + (recobrado - 1) * FIGHT.recobradoProgress) / S.gateMult;
    const s = S.fightStrength;
    const tensionScale = 1 + S.fightOverload * FIGHT.overloadPenalty;
    if (S.reeling) {
      const base = S.fightPhase === 'rest' ? FIGHT.reelProgress : FIGHT.reelProgressPull;
      S.fightProgress += ((base * progressScale) / s) * dt;
      const rise = S.fightPhase === 'rest' ? FIGHT.tensionRest : FIGHT.tensionPull;
      S.fightTension += rise * s * tensionRiseScale * tensionScale * dt;
      audio.play('reel');
    } else {
      S.fightTension -= S.fightRelax * relaxScale * dt;
      const drain = S.fightPhase === 'rest' ? FIGHT.drainRest : FIGHT.drainPull;
      S.fightProgress -= drain * s * dt;
    }
    S.fightTension = clamp01(S.fightTension);
    S.fightProgress = clamp01(S.fightProgress);
    if (S.fightTension > 0.8) audio.play('warn');
    // El señuelo trae saltos: el pez rompe la superficie y dispara la tensión
    if (rig.jump && S.fightPhase === 'pull' && Math.random() < 0.4 * dt) {
      S.fightTension = Math.min(1, S.fightTension + 0.12);
      audio.play('jump');
      particles.splash(bPos, 12, 0xcfeef2, 1.2);
      ui.toast('¡Salta fuera del agua!', 'warn');
    }
    bPos.lerpVectors(fightFrom, fightTo, S.fightProgress);
    if (S.fightPhase === 'pull') {
      const amp = rig === FIGHT.rig.fondo ? 0.15 : 0.25;
      bPos.x += Math.sin(t * 9) * amp;
      bPos.z += Math.cos(t * 7) * amp * 0.6;
    }
    bPos.y = waveHeight(bPos.x, bPos.z, t) + 0.02;
    bobber.position.copy(bPos);
    ui.updateFight(S.fightTension, S.fightProgress, S.fightPhase, S.fightOverload);
    if (S.fightTension >= 1) lineBreak();
    else if (S.fightProgress >= 1) beginCatch();
    else if (S.fightProgress <= 0) fishEscape();
  }
  return { hook, updateFight };
}