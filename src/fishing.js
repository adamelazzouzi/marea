import * as THREE from 'three';
import { CAST, FIGHT, waveHeight, rigById } from './config.js';
import { anyCatchable } from './fish.js';
import { createTackle, ROD_BASE_PITCH } from './fishing/tackle.js';
import { createAim } from './fishing/aim.js';
import { createBite } from './fishing/bite.js';
import { createFight } from './fishing/fight.js';
import { createCatch } from './fishing/catch.js';
import { createLureView } from './fishing/lureview.js';
import { bindInput } from './fishing/input.js';

// ---------- Pesca ----------
// idle → charge → fly → (fondo/bolla: wait | señuelo: lureView) → bite → fight → catch.
export function createFishing({
  stage, ui, audio, particles, onCatch, onDismiss, isBlocked, getGear, onCast, getHour, getCaught, getZone, isLampOn, getNight, onRigChange, isTutorial, isActionAllowed, isRock,
}) {
  const { camera, scene } = stage;
  const S = {
    state: 'idle', active: false, power: 0, chargeDir: 1,
    rig: 'bolla',
    baseYaw: 0, basePitch: -0.05,
    yaw: 0, yawTarget: 0, pitch: 0, pitchTarget: 0,
    lurePointer: { x: 0, y: 0 },
    rodKick: 0, rodLift: 0, shake: 0,
    waitT: 0, biteAt: 0, nibbles: [], dipT: 0, biteT: 0, landedZone: null,
    fondoFakeT: 0,
    castDist: 0,
    castHour: null,
    reelT: 0, reelDur: 0.45, reeling: false,
    catchData: null, catchMesh: null, catchT: 0, cardShown: false, pendingCatch: null,
    fightTension: 0, fightProgress: 0, fightPhase: 'rest', fightPhaseT: 0,
    fightStrength: 1, fightOverload: 0, fightRelax: FIGHT.relax, fightReel: 1,
    gateMult: 1, rigParams: FIGHT.rig.bolla,
    legendFight: false,
    activeGear: getGear(),
    bPos: new THREE.Vector3(), _tip: new THREE.Vector3(), _dir: new THREE.Vector3(),
  };
  const { bPos, _tip, _dir } = S;
  const bVel = new THREE.Vector3();
  const reelFrom = new THREE.Vector3();
  const reelTo = new THREE.Vector3();
  const tackle = createTackle(scene, camera);
  const { rod, tip, bobber, quill, lure, line, ring, dots, updateLine } = tackle;
  const env = {
    S, scene, camera, ui, audio, particles, tackle,
    getHour, getCaught, getZone, isLampOn, getNight, isTutorial, onCatch, onDismiss, toIdle,
  };
  const { predict, distFromCamera, updateCharge, castSpeed } = createAim(env);
  const { land, startBite, startBiteFromLure, missed, scareFondo, updateWait } = createBite({ ...env, distFromCamera });
  const { beginCatch, dismissCatch, updateCatch } = createCatch(env);
  const { hook, updateFight } = createFight({ ...env, distFromCamera, beginCatch });
  const lureView = createLureView({ scene, camera, ui, audio, particles, tackle, S, isRock });
  const HINTS = {
    idle: 'Mantén clic o Espacio para cargar · 1/2/3 aparejo · L lámpara · T tienda · C cuaderno · E salir',
    charge: 'Suelta para lanzar · el tope de la zona manda',
    fly: 'Allá va…',
    wait: 'Espera la picada… clic para recobrar el sedal · L lámpara',
    lureView: 'Mueve con el ratón · clic sacude · clic derecho o Q recoge',
    bite: '¡PICA! ¡Clic o Espacio YA!',
    fight: 'Mantén para recobrar · suelta antes de la marca roja',
    reel: 'Recobrando…',
    catch: 'Clic o Espacio para continuar',
  };
  const HINT_CAVE_IDLE = 'Mantén clic o Espacio para lanzar el señuelo · C cuaderno · E salir';
  const HINT_LEGEND_FIGHT = '¡Rey de la Marea! Mantén para recobrar · suelta en sus saltos dorados';
  const HINT_FONDO = 'No claves en los toquecitos: espera a que la veleta se hunda · clic recobra';
  const HINT_LANDED = '¡Pez capturado! Espera un momento…';

  function setRig(id, force = false) {
    if (S.state !== 'idle') return;
    if (!force && isActionAllowed && !isActionAllowed('rigs')) {
      audio.play('deny');
      ui.toast('Completa primero el paso actual del tutorial', 'bad');
      return;
    }
    const rig = rigById(id);
    if (!rig) return;
    if (getZone().id === 'cueva' && rig.id !== 'senuelo') {
      audio.play('deny');
      ui.toast('En La Cueva del Rey solo sirve el señuelo', 'warn');
      return;
    }
    onRigChange?.(rig.id);
    if (rig.id === S.rig) return;
    S.rig = rig.id;
    ui.setRig(rig.id);
    audio.play('ui');
    const g = getGear();
    if (rig.id === 'senuelo' && g.rod.level < 2) {
      ui.toast('El señuelo pide caña nivel 2 o superior: mejórala en la tienda (T)', 'warn');
    } else if (!g.bait.rigs?.includes(rig.id)) {
      ui.toast(`${g.bait.name} no sirve para ${rig.name}: cambia el cebo en la tienda (T)`, 'warn');
    } else {
      ui.toast(`Aparejo: ${rig.icon} ${rig.name} · ${rig.desc}`, 'normal');
    }
  }

  function toIdle() {
    S.state = 'idle';
    S.power = 0;
    S.reeling = false;
    S.legendFight = false;
    S.fondoFakeT = 0;
    S.castHour = null;
    bobber.visible = false;
    quill.visible = false;
    lure.visible = false;
    line.visible = false;
    ring.visible = false;
    dots.visible = false;
    ui.setPower(null);
    ui.setZone(null);
    ui.setFight(false);
    ui.setLegendFight(false);
    ui.bite(false);
  }
  function retrieve() {
    if (S.state !== 'fly' && S.state !== 'wait' && S.state !== 'bite') return;
    ui.bite(false);
    S.state = 'reel';
    S.reelDur = 0.45;
    S.reelT = 0;
    reelFrom.copy(bPos);
    reelTo.copy(_tip);
    audio.play('reel');
  }
  // Se comprueba todo ANTES de cargar: no se paga un cebo que no puede pescar
  function startCharge() {
    const g = getGear();
    const zone = getZone();
    const isCave = zone.id === 'cueva';
    if (isCave && S.rig !== 'senuelo') {
      S.rig = 'senuelo';
      ui.setRig('senuelo');
    }
    if (S.rig === 'senuelo' && g.rod.level < 2) {
      audio.play('deny');
      ui.toast('Necesitas caña nivel 2 para usar el señuelo: mejórala en la tienda (T)', 'bad');
      return;
    }
    if (!g.bait.rigs?.includes(S.rig)) {
      audio.play('deny');
      ui.toast(
        isCave
          ? `${g.bait.name} no es un señuelo: elige cucharilla, vinilo, popper, luminoso o jig abisal (T)`
          : `${g.bait.name} no vale para ${rigById(S.rig).name}`,
        'bad',
      );
      return;
    }
    if (!isCave && !anyCatchable(zone.id, g.bait.id, getHour(), S.rig)) {
      audio.play('deny');
      ui.toast('Ahora mismo nada pica así: cambia de cebo o aparejo, o espera otra hora', 'warn');
      return;
    }
    if (g.bait.cost > g.coins) {
      if (!isCave) {
        audio.play('deny');
        ui.toast(`No tienes monedas para ${g.bait.name}: elige otro cebo en la tienda (T)`, 'bad');
        return;
      }
      ui.toast('Tomás te presta un señuelo para enfrentar al Rey', 'warn');
    }
    S.state = 'charge';
    S.power = 0;
    S.chargeDir = 1;
    audio.play('ui');
  }
  function cast() {
    const g = getGear();
    if (!onCast(g.bait)) { toIdle(); return; }
    S.activeGear = g;
    S.castHour = getHour();
    if (S.rig === 'senuelo') tackle.setLure(g.bait?.id ?? 'cucharilla');
    const pr = predict(S.power, castSpeed(g));
    S.castDist = pr.dist;
    bPos.copy(_tip);
    camera.getWorldDirection(_dir);
    _dir.y = 0;
    _dir.normalize();
    bVel.copy(_dir).multiplyScalar(pr.vx);
    bVel.y = pr.vy;
    S.state = 'fly';
    S.rodKick = 1;
    audio.play('cast');
    ui.setPower(null);
    dots.visible = false;
  }

  // Al terminar la vista cenital del señuelo
  function onLureArrive(struck) {
    rod.visible = true;
    if (struck) startBiteFromLure();
    else { toIdle(); ui.toast('Señuelo recogido: vuelve a lanzar', 'normal'); }
  }
  function startLureView() {
    S.state = 'lureView';
    rod.visible = false;
    bobber.visible = false;
    quill.visible = false;
    lureView.start(S.landedZone.reach, S.landedZone.color, onLureArrive);
  }
  function cancelLure() {
    if (S.state === 'lureView' && !isBlocked()) lureView.cancel();
  }

  function pressDown() {
    if (isBlocked()) return;
    if (S.state === 'catch') { dismissCatch(); return; }
    if (isActionAllowed && !isActionAllowed('fish')) {
      audio.play('deny');
      ui.toast('Completa primero el paso actual del tutorial', 'bad');
      return;
    }
    if (S.state === 'idle') startCharge();
    else if (S.state === 'wait') {
      if (S.rig === 'fondo' && S.fondoFakeT > 0) scareFondo();
      else retrieve();
    }
    else if (S.state === 'lureView') lureView.twitch();
    else if (S.state === 'bite') hook();
    else if (S.state === 'fight') S.reeling = true;
  }
  function pressUp() {
    if (S.state === 'charge') { if (isBlocked()) toIdle(); else cast(); }
    else if (S.state === 'fight') S.reeling = false;
  }
  bindInput(stage.renderer.domElement, { S, pressDown, pressUp, toIdle, setRig, cancelLure });

  function update(dt, t) {
    const gear = getGear();
    // La vista cenital lleva su propia cámara y su propio control
    if (S.state === 'lureView') {
      lureView.setPointer(S.lurePointer.x, S.lurePointer.y);
      lureView.update(dt, t);
      ui.setFight(false);
      return;
    }
    S.yaw += (S.yawTarget - S.yaw) * (1 - Math.exp(-10 * dt));
    S.pitch += (S.pitchTarget - S.pitch) * (1 - Math.exp(-10 * dt));
    camera.rotation.set(S.basePitch + S.pitch, S.baseYaw + S.yaw, 0);
    S.rodLift = Math.max(0, S.rodLift - dt * 1.6);
    rod.position.y = -0.46 - S.rodLift * 0.55;
    let rp = ROD_BASE_PITCH + S.rodLift * 0.5;
    if (S.state === 'charge') rp += S.power * 0.35;
    if (S.state === 'fight') rp += S.fightTension * 0.6;
    if (S.rig === 'fondo' && S.state === 'wait') rp += S.fondoFakeT > 0 ? 0.12 : 0;
    rp -= S.rodKick * 0.3;
    S.rodKick = Math.max(0, S.rodKick - dt * 3);
    rod.rotation.x += (rp - rod.rotation.x) * (1 - Math.exp(-14 * dt));
    const pulling = S.state === 'fight' && S.fightPhase === 'pull';
    S.shake = pulling ? (S.legendFight ? 0.0085 : 0.005) : 0;
    camera.rotation.z = Math.sin(t * 40) * S.shake;
    camera.updateMatrixWorld();
    tip.getWorldPosition(_tip);
    if (S.state === 'charge') {
      updateCharge(dt, t, gear);
    } else if (S.state === 'fly') {
      bVel.y -= CAST.gravity * dt;
      bPos.addScaledVector(bVel, dt);
      const flyMesh = S.rig === 'fondo' ? quill : S.rig === 'senuelo' ? lure : bobber;
      flyMesh.position.copy(bPos);
      flyMesh.rotation.x += dt * 9;
      if (bPos.y <= waveHeight(bPos.x, bPos.z, t)) {
        land(t);
        if (S.rig === 'senuelo') startLureView();
      }
    } else if (S.state === 'wait') {
      updateWait(dt, t);
      if (S.rig === 'fondo' && S.state === 'wait') {
        const surf = waveHeight(bPos.x, bPos.z, t);
        const fake = S.fondoFakeT > 0;
        const bob = fake ? -0.08 + Math.sin(t * 34) * 0.05 : 0;
        quill.position.set(bPos.x, surf + 0.02 + bob, bPos.z);
        quill.rotation.z = fake ? Math.sin(t * 26) * 0.38 : 0;
      }
    } else if (S.state === 'bite') {
      S.biteT -= dt;
      const surf = waveHeight(bPos.x, bPos.z, t);
      bPos.y = (S.rig === 'fondo' ? surf - 0.3 : surf - 0.24) + Math.sin(t * 30) * 0.03;
      bobber.position.copy(bPos);
      if (S.rig === 'fondo') {
        const sink = Math.min(1, (FIGHT.fondo.biteWindow - S.biteT) / 0.18);
        quill.position.set(bPos.x, surf + 0.02 - 0.5 * sink, bPos.z);
        quill.rotation.z = 0;
      } else if (S.rig === 'senuelo') {
        lure.position.set(bPos.x, surf - 0.12 + Math.sin(t * 30) * 0.04, bPos.z);
      }
      if (S.biteT <= 0) {
        if (S.rig === 'senuelo') {
          audio.play('escape');
          ui.bite(false);
          ui.toast(
            S.landedZone?.id === 'cueva'
              ? 'El Rey soltó el señuelo… vuelve a tentarlo'
              : 'Se fue tras el señuelo… síguele trabajando',
            'warn',
          );
          startLureView();
        } else missed();
      }
    } else if (S.state === 'fight') {
      updateFight(dt, t);
    } else if (S.state === 'reel') {
      S.reelT += dt / S.reelDur;
      const k = Math.min(1, S.reelT);
      const e = 1 - (1 - k) * (1 - k);
      bPos.lerpVectors(reelFrom, reelTo, e);
      bPos.y = Math.max(bPos.y, waveHeight(bPos.x, bPos.z, t) + 0.02);
      const reelMesh = S.rig === 'fondo' ? quill : S.rig === 'senuelo' ? lure : bobber;
      reelMesh.position.copy(bPos);
      if (k >= 1) toIdle();
    } else if (S.state === 'catch' && S.catchMesh) {
      updateCatch(dt, t);
    }
    const inWater = S.state === 'fly' || S.state === 'wait' || S.state === 'bite' || S.state === 'fight' || S.state === 'reel';
    bobber.visible = inWater && S.rig === 'bolla';
    quill.visible = inWater && S.rig === 'fondo';
    lure.visible = (inWater || S.state === 'lureView') && S.rig === 'senuelo';
    line.visible = inWater;
    if (inWater) {
      const sag = S.state === 'fight' ? 0.06 * (1 - S.fightTension) : (S.state === 'wait' && S.rig !== 'fondo') ? 0.18 : 0.06;
      updateLine(_tip, bPos, sag);
    }
    const showRing = S.state === 'charge' || ((S.state === 'wait' || S.state === 'bite') && S.rig === 'bolla');
    if (showRing) {
      ring.visible = true;
      const surf = waveHeight(bPos.x, bPos.z, t);
      if (S.state !== 'charge') {
        ring.position.set(bPos.x, surf + 0.04, bPos.z);
        ring.material.color.set((S.landedZone ?? getZone()).color);
        ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
      }
    } else {
      ring.visible = false;
    }
    if (S.state !== 'charge') {
      dots.visible = false;
      if (S.state !== 'lureView') ui.setPower(null);
    }
    if (S.state !== 'charge' && S.state !== 'wait' && S.state !== 'bite') ui.setZone(null);
    ui.setFight(S.state === 'fight');
    let hint = HINTS[S.state];
    if (S.state === 'catch' && !S.cardShown) hint = HINT_LANDED;
    else if (S.state === 'idle' && getZone().id === 'cueva') hint = HINT_CAVE_IDLE;
    else if (S.state === 'fight' && S.legendFight) hint = HINT_LEGEND_FIGHT;
    else if (S.state === 'wait' && S.rig === 'fondo') hint = HINT_FONDO;
    ui.setHint(hint, S.state === 'bite' ? 'bite' : 'normal');
  }
  return {
    update,
    setRig,
    get state() { return S.state; },
    get cameraOverride() { return S.state === 'lureView'; },
    enter(pose) {
      S.active = true;
      this.reset();
      if (getZone().id === 'cueva') S.rig = 'senuelo';
      rod.visible = true;
      S.rodLift = 1;
      ui.setRig(S.rig);
      S.baseYaw = pose?.yaw ?? 0;
      S.basePitch = pose?.pitch ?? -0.05;
      S.yaw = S.yawTarget = 0;
      S.pitch = S.pitchTarget = 0;
    },
    exit() {
      S.active = false;
      this.reset();
      rod.visible = false;
    },
    cancel() {
      if (S.state === 'charge') toIdle();
      else if (S.state === 'fly' || S.state === 'wait' || S.state === 'bite') retrieve();
      else if (S.state === 'catch') dismissCatch();
    },
    dismissCatch,
    reset() {
      lureView.end();
      if (S.catchMesh) { scene.remove(S.catchMesh); S.catchMesh = null; }
      S.pendingCatch = null;
      S.catchData = null;
      S.landedZone = null;
      S.cardShown = false;
      ui.hideCard();
      toIdle();
    },
    get lure() {
      return S.state === 'wait' || S.state === 'bite' || S.state === 'fight' ? bPos : null;
    },
  };
}