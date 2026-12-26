import * as THREE from 'three';
import { FIGHT, waveHeight } from '../config.js';

// ---------- Enganche y lucha ----------
// El sedal pone el TECHO; el carrete decide si llegas a él sin pasarte.
// freno domina la tensión, recobrado acelera el progreso, y el equipo corto
// (soft-gate) hace que el pez pelee más duro.
// El Rey de la Marea mantiene una única lucha clásica, más intensa y dorada.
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
  const { bobber, quill, lure } = tackle;
  const { bPos, _dir } = S;
  const fightFrom = new THREE.Vector3();
  const fightTo = new THREE.Vector3();
  let jumpCd = 0;
  let jumpAnim = 0;

  function pullDuration() {
    const legMul = S.legendFight ? (FIGHT.legend.pullMul ?? 1.2) : 1;
    return rand(FIGHT.pullMin, FIGHT.pullMax) * S.rigParams.pullMul * legMul / (0.75 + 0.35 * S.fightStrength);
  }
  function restDuration() {
    const legMul = S.legendFight ? (FIGHT.legend.restMul ?? 0.9) : 1;
    return rand(FIGHT.restMin, FIGHT.restMax) * S.rigParams.restMul * legMul * (0.85 + 0.25 * S.fightStrength);
  }

  function hook() {
    ui.bite(false);
    if (!S.pendingCatch) { toIdle(); return; }
    const g = S.activeGear;
    const zone = S.landedZone ?? getZone();
    const sizeBoost = Math.min(1, distFromCamera(bPos) / zone.reach);
    S.pendingCatch = boostSize(S.pendingCatch, sizeBoost);
    const sp = S.pendingCatch.sp;
    S.legendFight = !!sp.legend;
    ui.setLegendFight(S.legendFight);
    jumpCd = 0.8;
    jumpAnim = 0;

    // ----- Soft-gate por equipo -----
    const deficit =
      Math.max(0, (sp.reqRod ?? 1) - g.rod.level) +
      Math.max(0, (sp.reqReel ?? 1) - g.reel.level) +
      Math.max(0, (sp.reqLine ?? 1) - g.line.level);
    S.gateMult = 1 + deficit * FIGHT.gatePerLevel;
    S.rigParams = FIGHT.rig[S.rig] ?? FIGHT.rig.bolla;
    const basePower = S.legendFight ? (FIGHT.legend.strength ?? sp.power) : sp.power;
    S.fightStrength = basePower * (0.85 + 0.35 * S.pendingCatch.sizeRoll) * S.gateMult;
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
    fightTo.copy(camera.position).addScaledVector(_dir, S.legendFight ? 2.5 : 2.2);
    fightTo.y = 0.3;
    S.state = 'fight';
    audio.play('hook');
    particles.splash(bPos, S.legendFight ? 18 : 10, S.legendFight ? 0xffd54a : 0xcfeef2, S.legendFight ? 1.35 : 1);
    if (deficit > 0) ui.toast(`Tu equipo se queda corto para ${sp.name}: luchará más fuerte`, 'warn');
    else if (S.fightOverload > 0.02) ui.toast(`${sp.name} es demasiado para tu sedal`, 'warn');
    else if (S.legendFight) ui.toast('¡El Rey de la Marea ha picado! No pierdas el pulso', 'warn');
  }

  function lineBreak() {
    audio.play('snap');
    ui.toast(S.legendFight ? '¡Sedal roto! El Rey volvió a lo hondo' : '¡Sedal roto! El pez se escapó', 'bad');
    particles.splash(bPos, 16, 0xff6b5e, 1.2);
    toIdle();
  }
  function fishEscape() {
    audio.play('escape');
    ui.toast(S.legendFight ? 'Se soltó el Rey de la Marea… vuelve a lanzar' : 'Se soltó el anzuelo…', 'warn');
    particles.splash(bPos, 8, S.legendFight ? 0xffd54a : 0xcfeef2, 0.8);
    toIdle();
  }

  function updateFight(dt, t) {
    jumpCd = Math.max(0, jumpCd - dt);
    jumpAnim = Math.max(0, jumpAnim - dt);
    S.fightPhaseT -= dt;
    if (S.fightPhaseT <= 0) {
      if (S.fightPhase === 'rest') {
        S.fightPhase = 'pull';
        S.fightPhaseT = pullDuration();
        audio.play('pull');
        particles.ring(bPos, S.legendFight ? 1.25 : 0.8);
      } else {
        S.fightPhase = 'rest';
        S.fightPhaseT = restDuration();
      }
    }
    const g = S.activeGear;
    const freno = g.reel?.freno ?? 1;
    const recobrado = g.reel?.recobrado ?? 1;
    const rig = S.rigParams;
    const reelMul = S.legendFight ? (FIGHT.legend.reelMul ?? 0.9) : 1;
    const drainMul = S.legendFight ? (FIGHT.legend.drainMul ?? 1.15) : 1;
    // El freno del carrete frena la subida y acelera la bajada de tensión
    const tensionRiseScale = (1 / (1 + (freno - 1) * FIGHT.frenoTension)) * (rig.tensionMul ?? 1);
    const relaxScale = 1 + (freno - 1) * FIGHT.frenoRelax;
    // El recobrado acelera el progreso (el déficit de equipo ya pesa en fightStrength)
    const progressScale = (1 + (recobrado - 1) * FIGHT.recobradoProgress) * reelMul;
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
      S.fightProgress -= drain * s * drainMul * dt;
    }
    S.fightTension = clamp01(S.fightTension);
    S.fightProgress = clamp01(S.fightProgress);
    if (S.fightTension > 0.8) audio.play('warn');
    // El señuelo trae saltos: el pez rompe la superficie y dispara la tensión
    const jumpChance = S.legendFight ? (FIGHT.legend.surgeChance ?? 0.52) : 0.4;
    if (rig.jump && S.fightPhase === 'pull' && jumpCd <= 0 && Math.random() < jumpChance * dt) {
      jumpCd = S.legendFight ? 1.15 : 0.7;
      jumpAnim = 0.45;
      S.fightTension = Math.min(1, S.fightTension + (S.legendFight ? (FIGHT.legend.surgeTension ?? 0.14) : 0.12));
      audio.play(S.legendFight ? 'surge' : 'jump');
      particles.splash(bPos, S.legendFight ? 18 : 12, S.legendFight ? 0xffd54a : 0xcfeef2, S.legendFight ? 1.4 : 1.2);
      ui.toast(S.legendFight ? '¡El Rey rompe la superficie!' : '¡Salta fuera del agua!', 'warn');
    }
    bPos.lerpVectors(fightFrom, fightTo, S.fightProgress);
    if (S.fightPhase === 'pull') {
      const amp = S.legendFight ? 0.34 : (rig === FIGHT.rig.fondo ? 0.15 : 0.25);
      bPos.x += Math.sin(t * (S.legendFight ? 10 : 9)) * amp;
      bPos.z += Math.cos(t * (S.legendFight ? 8 : 7)) * amp * 0.6;
    }
    const surf = waveHeight(bPos.x, bPos.z, t);
    bPos.y = surf + 0.02;
    if (S.rig === 'fondo') {
      const dip = S.fightPhase === 'pull' ? -0.09 : 0;
      quill.position.set(bPos.x, surf + 0.02 + dip, bPos.z);
      quill.rotation.z = S.fightPhase === 'pull' ? Math.sin(t * 20) * 0.35 : 0;
    } else if (S.rig === 'senuelo') {
      const leap = jumpAnim > 0 ? Math.sin((jumpAnim / 0.45) * Math.PI) * (S.legendFight ? 1.45 : 0.9) : 0;
      lure.position.set(bPos.x, surf + 0.04 + leap, bPos.z);
      lure.rotation.x = leap > 0 ? -0.45 : 0;
    } else {
      bobber.position.copy(bPos);
    }
    ui.updateFight(S.fightTension, S.fightProgress, S.fightPhase, S.fightOverload);
    if (S.fightTension >= 1) lineBreak();
    else if (S.fightProgress >= 1) beginCatch();
    else if (S.fightProgress <= 0) fishEscape();
  }
  return { hook, updateFight };
}