import { WORLD, SHORE_SPECIES } from '../config.js';

// ---------- Controles globales ----------
export function bindGlobalInput(app) {
  app.canvas.addEventListener('click', () => {
    if (!app.started || app.mode !== 'walk' || app.overlaysOpen() || app.cinema.busy || app.outro?.active) return;
    if (!app.player.locked) app.player.lock(() => app.ui.setResume(true));
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat || !app.started || app.outro?.active) return;
    const tag = e.target?.tagName;
    const typing = tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA';
    if (typing && e.code !== 'Escape') return;
    if (typing) e.target.blur();

    if (e.code === 'KeyM') { if (!app.cinema.busy) app.toggleMenu(); return; }
    if (e.code === 'KeyK' && app.tutorial?.active && !app.menu.isOpen) {
      e.preventDefault();
      app.tutorial.skip();
      return;
    }

    if (e.code === 'Escape') {
      if (app.menu.isOpen) { app.menu.close(); if (app.mode === 'walk') app.ui.setResume(true); }
      else if (app.shop.isOpen) app.shop.close();
      else if (app.ui.collectionOpen) { app.ui.closeCollection(); if (app.mode === 'walk') app.ui.setResume(true); }
      return;
    }

    if (app.menu.isOpen) return;

    const denyTut = () => { app.guardTutorial?.('__deny__'); };
    const tutAllow = app.tutAllow;

    if (e.code === 'KeyC') {
      if (app.ui.collectionOpen) {
        app.ui.closeCollection();
        if (app.mode === 'walk') app.player.lock(() => app.ui.setResume(true));
      } else {
        if (app.cinema.busy) return;
        if (!tutAllow('journal')) { denyTut(); return; }
        app.shop.close();
        if (app.mode === 'walk') app.player.unlock();
        app.ui.toggleCollection();
      }
      return;
    }

    if (e.code === 'KeyT') {
      if (app.mode !== 'fish') return;
      if (app.shop.isOpen) {
        app.shop.close();
      } else {
        if (app.cinema.busy) return;
        if (!tutAllow('shop')) { denyTut(); return; }
        app.ui.closeCollection(true);
        app.shop.toggle();
      }
      return;
    }

    if (app.overlaysOpen() || app.cinema.busy) return;

    if (e.code === 'KeyL') {
      if (!tutAllow('lamp')) { denyTut(); return; }
      app.lamp?.toggle();
      app.tutorial?.onLamp();
      return;
    }

    if (e.code === 'Tab' && app.mode === 'sail') {
      e.preventDefault();
      if (!tutAllow('tabTarget')) { denyTut(); return; }
      app.boat.cycleTarget?.();
      app.audio.play('ui');
      return;
    }

    if (e.code === 'KeyE') {
      if (app.mode === 'fish') {
        if (app.spot === 'boat' || app.spot === 'abyss' || app.spot === 'cave') {
          if (!tutAllow('standBoat')) { denyTut(); return; }
          app.standBoat();
        } else {
          if (!tutAllow('stand')) { denyTut(); return; }
          app.standUp();
        }
        return;
      }
      if (app.mode === 'sail') {
        if (app.game.stage === 'totem' && app.boat.nearCavePool?.()) {
          app.throwTotemInCave?.();
        } else if ((app.game.stage === 'abyss' || app.game.stage === 'abyss_done') && app.boat.nearCavePool?.()) {
          app.audio.play('deny');
          app.ui.toast('El agua está quieta y vacía… quizá Tomás sepa qué despierta este lugar.', 'warn');
        } else if (app.boat.nearCave?.() || app.boat.nearAbyss?.() || app.boat.nearCircle()) {
          if (!tutAllow('sitBoat')) { denyTut(); return; }
          app.sitBoat();
        } else if (app.boat.nearLighthouse?.()) {
          if (!tutAllow('lighthouse')) { denyTut(); return; }
          app.talkKeeperLighthouse();
        } else if (app.boat.nearMooring()) {
          if (!tutAllow('disembark')) { denyTut(); return; }
          app.disembarkBoat();
        } else if (app.tutorial?.active) {
          denyTut();
        } else {
          app.audio.play('deny');
          app.ui.toast(
            app.game.caveOpened && !app.game.completed
              ? 'Acércate a Mar Abierto, El Abismo, La Cueva del Rey o al farero'
              : app.game.abyssUnlocked
                ? 'Acércate a Mar Abierto, El Abismo o al muelle del farero'
                : 'Acércate a la zona de pesca, al muelle del farero o al muelle para bajar',
            'warn'
          );
        }
        return;
      }
      if (app.mode !== 'walk') return;
      const p = app.player.pose();
      const node = app.gathering?.nearest(p.x, p.z);
      if (node) {
        if (!tutAllow('gather')) { denyTut(); return; }
        app.harvestNode(node);
        return;
      }
      if (app.keeper?.nearKeeperPier(p)) {
        if (!tutAllow('pierKeeper')) { denyTut(); return; }
        app.talkKeeperPier();
        return;
      }
      if (Math.hypot(p.x - WORLD.chair.x, p.z - WORLD.chair.z) < WORLD.chair.r) {
        if (!tutAllow('chair')) { denyTut(); return; }
        app.sitDown();
        return;
      }
      if (Math.hypot(p.x - WORLD.bed.x, p.z - WORLD.bed.z) < WORLD.bed.r) {
        if (!tutAllow('sleep')) { denyTut(); return; }
        app.sleepBed();
        return;
      }
      if (Math.hypot(p.x - WORLD.mirador.x, p.z - WORLD.mirador.z) < WORLD.mirador.r) {
        if (!tutAllow('mirador')) { denyTut(); return; }
        app.sitMirador();
        return;
      }
      if (app.boat.nearMooringFrom(p)) {
        if (!tutAllow('board')) { denyTut(); return; }
        if (app.game.boatUnlocked) app.boardBoat();
        else {
          app.audio.play('deny');
          app.ui.toast(`La barca aún no está construida. Completa las ${SHORE_SPECIES} especies de la orilla para que venga el farero.`, 'warn');
        }
      }
    }
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) app.saveNow(); });
  window.addEventListener('pagehide', () => app.saveNow());
}