import { WORLD } from '../config.js';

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
    if (app.ending.isOpen) return;

    if (e.code === 'KeyM') { if (!app.cinema.busy) app.toggleMenu(); return; }

    if (e.code === 'Escape') {
      if (app.ui.guideOpen) app.ui.closeGuide();
      else if (app.ui.audioOpen) app.ui.closeAudio();
      else if (app.menu.isOpen) { app.menu.close(); if (app.mode === 'walk') app.ui.setResume(true); }
      else if (app.shop.isOpen) app.shop.close();
      else if (app.ui.collectionOpen) { app.ui.closeCollection(); if (app.mode === 'walk') app.ui.setResume(true); }
      return;
    }

    if (app.menu.isOpen) return;

    if (e.code === 'KeyG') {
      if (app.ui.guideOpen) {
        app.ui.closeGuide();
        if (app.mode === 'walk') app.player.lock(() => app.ui.setResume(true));
      } else {
        if (app.cinema.busy) return;
        app.shop.close(); app.ui.closeCollection(true); app.ui.closeAudio();
        if (app.mode === 'walk') app.player.unlock();
        app.ui.toggleGuide();
      }
      return;
    }

    if (e.code === 'KeyC') {
      if (app.ui.collectionOpen) {
        app.ui.closeCollection();
        if (app.mode === 'walk') app.player.lock(() => app.ui.setResume(true));
      } else {
        if (app.cinema.busy) return;
        app.shop.close(); app.ui.closeAudio(); app.ui.closeGuide();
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
        app.ui.closeCollection(true); app.ui.closeAudio(); app.ui.closeGuide();
        app.shop.toggle();
      }
      return;
    }

    if (app.overlaysOpen() || app.cinema.busy) return;

    if (e.code === 'KeyL') {
      app.lamp?.toggle();
      return;
    }

    if (e.code === 'Tab' && app.mode === 'sail') {
      e.preventDefault();
      app.boat.cycleTarget?.();
      app.audio.play('ui');
      return;
    }

    if (e.code === 'KeyE') {
      if (app.mode === 'fish') {
        if (app.spot === 'boat' || app.spot === 'abyss' || app.spot === 'cave') app.standBoat();
        else app.standUp();
        return;
      }
      if (app.mode === 'sail') {
        if (app.boat.nearCave?.() || app.boat.nearAbyss?.() || app.boat.nearCircle()) app.sitBoat();
        else if (app.boat.nearMooring()) app.disembarkBoat();
        else {
          app.audio.play('deny');
          app.ui.toast(
            app.game.allDone && !app.game.completed
              ? 'Acércate a Mar Abierto, El Abismo o La Cueva del Rey para pescar'
              : app.game.abyssUnlocked
                ? 'Acércate a Mar Abierto o a El Abismo para pescar, o al muelle para bajar'
                : 'Acércate a la zona de pesca para pescar, o al muelle para bajar',
            'warn'
          );
        }
        return;
      }
      if (app.mode !== 'walk') return;
      const p = app.player.pose();
      if (Math.hypot(p.x - WORLD.chair.x, p.z - WORLD.chair.z) < WORLD.chair.r) { app.sitDown(); return; }
      if (Math.hypot(p.x - WORLD.bed.x, p.z - WORLD.bed.z) < WORLD.bed.r) { app.sleepBed(); return; }
      if (app.boat.nearMooringFrom(p)) {
        if (app.game.boatUnlocked) app.boardBoat();
        else {
          app.audio.play('deny');
          app.ui.toast('La barca no es tuya… todavía. Vacía la orilla, vuelve a casa y duerme de noche', 'warn');
        }
      }
    }
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden) app.saveNow(); });
  window.addEventListener('pagehide', () => app.saveNow());
}