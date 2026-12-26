import { CAST, FIGHT, waveHeight } from '../config.js';
import { rollCatch, rollLegend } from '../fish.js';

// ---------- Caída, espera y picada ----------
// Bolla: corcho que se hunde. Fondo: toques falsos + veleta que se hunde.
// El señuelo pasa por aquí solo al picar: el pez se sortea ANTES de mostrar la picada.
export function createBite({ S, ui, audio, particles, tackle, getHour, getCaught, getZone, isLampOn, getNight, isTutorial, distFromCamera, toIdle }) {
  const { bPos } = S;
  const { bobber } = tackle;
  const fx = bPos.clone();
  let surfY = 0;

  // bPos queda bajo el agua al picar: los anillos y las gotas salen arriba
  function surfacePoint() {
    return fx.set(bPos.x, surfY + 0.08, bPos.z);
  }

  // De noche, encender la lámpara atrae peces (más fuerte con el candil abisal / mar abierto)
  function nightLampMul(zone) {
    if (!isLampOn?.() || (getNight?.() ?? 0) < 0.35) return 1;
    if (zone.id === 'abismo') return 0.72;
    if (zone.id === 'medio') return 0.78;
    return 0.88;
  }

  function scheduleWait() {
    S.waitT = 0;
    const zone = S.landedZone ?? getZone();
    const mul = (S.activeGear.bait.biteMul ?? 1) * nightLampMul(zone);
    const far = Math.min(1, S.castDist / zone.reach);
    const zoneWait = zone.id === 'abismo' ? 2.1 : zone.id === 'medio' ? 1.4 : 0;
    S.biteAt = isTutorial?.()
      ? 1.1 + Math.random() * 0.8
      : (2.5 + Math.random() * 4 + zoneWait + far * CAST.deepWaitBonus) * mul;
    S.nibbles = [];
    const n = isTutorial?.() ? 1 : Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      S.nibbles.push({ at: 0.4 + Math.random() * Math.max(0.3, S.biteAt - 0.7), done: false });
    }
    S.nibbles.sort((x, y) => x.at - y.at);
  }

  function scheduleFondoWait() {
    S.waitT = 0;
    S.fondoFakeT = 0;
    const zone = S.landedZone ?? getZone();
    const mul = (S.activeGear.bait.biteMul ?? 1) * nightLampMul(zone);
    const zoneWait = zone.id === 'abismo' ? 1.6 : zone.id === 'medio' ? 0.8 : 0;
    S.biteAt = isTutorial?.()
      ? 1.5 + Math.random() * 0.8
      : (3.5 + Math.random() * 4 + zoneWait) * mul;
    S.nibbles = [];
    const n = isTutorial?.() ? 1 : 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      S.nibbles.push({ at: 0.5 + Math.random() * Math.max(0.4, S.biteAt - 0.9), done: false });
    }
    S.nibbles.sort((x, y) => x.at - y.at);
  }

  function land(t) {
    surfY = waveHeight(bPos.x, bPos.z, t);
    bPos.y = surfY + 0.02;
    particles.splash(bPos, 14, 0xcfeef2, 1);
    particles.ring(bPos, 1);
    audio.play('splash');
    S.landedZone = getZone();
    ui.setZone(S.landedZone, distFromCamera(bPos));
    if (S.rig === 'senuelo') return;
    S.state = 'wait';
    if (S.rig === 'fondo') scheduleFondoWait();
    else scheduleWait();
  }

  function updateWait(dt, t) {
    S.waitT += dt;
    const isFondo = S.rig === 'fondo';
    for (const nb of S.nibbles) {
      if (!nb.done && S.waitT >= nb.at) {
        nb.done = true;
        S.dipT = isFondo ? 0.18 : 0.25;
        if (isFondo) S.fondoFakeT = FIGHT.fondo.fakeWindow;
        audio.play('nibble');
        if (!isFondo) particles.ring(bPos, 0.4);
      }
    }
    if (S.fondoFakeT > 0) S.fondoFakeT -= dt;
    S.dipT = Math.max(0, S.dipT - dt);
    surfY = waveHeight(bPos.x, bPos.z, t);
    if (isFondo) {
      bPos.y = surfY - 0.5 + (S.dipT > 0 ? -0.05 : 0);
    } else {
      const dip = S.dipT > 0 ? -0.07 * (S.dipT / 0.25) : 0;
      bPos.y = surfY + 0.02 + dip;
    }
    bobber.position.copy(bPos);
    if (S.waitT >= S.biteAt) startBite();
  }

  // Sortea el pez. En La Cueva del Rey siempre acude el Rey de la Marea.
  function pickFish() {
    const zone = S.landedZone ?? getZone();
    if (zone.id === 'cueva') {
      S.pendingCatch = rollLegend();
      return true;
    }
    let test = rollCatch(zone.id, S.activeGear.bait, getHour(), getCaught(), 0, S.rig);
    if (!test && S.castHour !== null) {
      test = rollCatch(zone.id, S.activeGear.bait, S.castHour, getCaught(), 0, S.rig);
    }
    if (!test) {
      audio.play('escape');
      ui.toast('Nada ha picado: revisa el cebo, el aparejo y la hora en el cuaderno (C)', 'warn');
      toIdle();
      return false;
    }
    S.pendingCatch = test;
    return true;
  }

  function startBite() {
    if (!pickFish()) return;
    S.state = 'bite';
    S.biteT = S.rig === 'fondo' ? FIGHT.fondo.biteWindow : CAST.biteWindow;
    ui.bite(true, false);
    audio.play('bite');
    particles.ring(surfacePoint(), 1.4);
    particles.splash(surfacePoint(), 8, 0xcfeef2, 0.8);
    if (S.rig === 'fondo') ui.toast('¡La veleta se hunde! Clava ahora', 'warn');
  }

  function startBiteFromLure() {
    if (!pickFish()) return;
    const isLegend = !!S.pendingCatch?.sp?.legend;
    S.state = 'bite';
    S.biteT = isLegend ? 1.1 : 0.9;
    ui.bite(true, isLegend);
    audio.play(isLegend ? 'bite' : 'hook');
    if (isLegend) ui.toast('¡El Rey de la Marea muerde! ¡Clava ahora!', 'warn');
  }

  function scareFondo() {
    audio.play('escape');
    ui.toast('Era un toque falso: el pez se asustó', 'warn');
    particles.ring(surfacePoint(), 0.5);
    S.fondoFakeT = 0;
    scheduleFondoWait();
  }

  function missed() {
    ui.bite(false);
    audio.play('escape');
    ui.toast(S.rig === 'fondo' ? 'Soltó el cebo… sigue esperando' : 'Se escapó… espera otra picada o recobra', 'warn');
    S.state = 'wait';
    if (S.rig === 'fondo') scheduleFondoWait(); else scheduleWait();
  }

  return { land, startBite, startBiteFromLure, missed, scareFondo, updateWait };
}