import { TIME, WORLD } from '../config.js';
import { serialize, writeLocal, downloadJson, pickFile } from '../save.js';
import { WALK_HINT, deriveStageFromFlags, resetGameState, syncWorldFromGame } from './story.js';

// ---------- Guardar, importar y partida nueva ----------
export function createSaving(app) {
  const snap = () => serialize(app.game, {
    hour: app.daynight.hour,
    speed: app.speedKey,
    quality: app.quality,
    seated: app.mode === 'fish',
    spot: app.spot,
    sailing: app.mode === 'sail',
    boat: app.boat.pose(),
    player: app.player.pose(),
  });

  function saveNow(manual = false) {
    if (!app.started || app.loading || app.cinema.busy || app.outro?.active || app.intro?.active || app.shark?.active || app.tutorial?.active) return false;
    const ok = writeLocal(app.snap());
    if (ok) {
      if (manual) { app.audio.play('ok'); app.ui.toast('Partida guardada'); }
    } else if (manual || !app.saveWarned) {
      app.saveWarned = true;
      app.ui.toast('No se puede guardar en este navegador (usa Exportar)', 'bad');
    }
    return ok;
  }

  function doExport() {
    downloadJson(app.snap());
    app.audio.play('ok');
    app.ui.toast('Partida exportada');
  }

  async function doImport() {
    try {
      const data = await pickFile();
      if (!data) return;
      app.applyData(data);
      app.started = true;
      app.menu.close();
      app.music.set('none');
      app.saveNow();
      app.audio.play('unlock');
      app.ui.toast('Partida importada');
      if (app.mode === 'walk') app.player.lock(() => app.ui.setResume(true));
    } catch (e) {
      app.audio.play('deny');
      app.ui.toast(e.message || 'No se pudo importar la partida', 'bad');
    }
  }

  function resetUiAndSession(g) {
    app.affordSeen.rod = g.rod;
    app.affordSeen.reel = g.reel;
    app.affordSeen.line = g.line;
    app.ui.clearNotices();
    app.ui.resetMissionTracker?.();
    app.ui.closeCollection(true);
    app.shop.close();
    app.speedKey = TIME.defaultSpeed;
  }

  function enterChair() {
    app.spot = 'chair';
    app.mode = 'fish';
    app.player.setPose(WORLD.stand.x, WORLD.stand.y, WORLD.stand.z, WORLD.stand.yaw, -0.02);
    app.stage.camera.position.set(WORLD.seat.x, WORLD.seat.y, WORLD.seat.z);
    app.stage.camera.rotation.set(WORLD.seat.pitch, WORLD.seat.yaw, 0);
    app.fishing.enter({ yaw: WORLD.seat.yaw, pitch: WORLD.seat.pitch });
    app.ui.setMode('fish');
  }

  function enterBoatSeat(target = 'boat') {
    app.spot = target;
    app.mode = 'fish';
    app.boat.anchor(target);
    const p = app.boat.seatPose();
    app.player.setPose(WORLD.pierReturn.x, WORLD.pierReturn.y, WORLD.pierReturn.z, WORLD.pierReturn.yaw, -0.02);
    app.stage.camera.position.set(p.x, p.y, p.z);
    app.stage.camera.rotation.set(p.pitch, p.yaw, 0);
    app.fishing.enter({ yaw: p.yaw, pitch: p.pitch });
    app.ui.setMode('fish');
  }

  function enterSail(d) {
    app.mode = 'sail';
    app.spot = 'boat';
    app.boat.setPose(d.boat);
    app.boat.board();
    app.player.setPose(WORLD.pierReturn.x, WORLD.pierReturn.y, WORLD.pierReturn.z, WORLD.pierReturn.yaw, -0.02);
    const p = app.boat.seatPose();
    app.stage.camera.position.set(p.x, p.y, p.z);
    app.stage.camera.rotation.set(p.pitch, p.yaw, 0);
    app.fishing.exit();
    app.ui.setMode('sail');
    app.ui.setHint(
      d.abyssUnlocked
        ? 'W/S remar · A/D girar · Tab destino · L lámpara · E pescar o bajar'
        : 'W/S remar · A/D girar · L lámpara · E pescar en la zona de pesca o bajar al muelle',
      'normal'
    );
  }

  function applyData(d) {
    app.tutorial?.cancel?.();
    app.cancelNightmare?.();
    app.loading = true;
    const g = app.game;
    resetGameState(g, {
      coins: d.coins,
      catches: d.catches,
      rod: d.rod,
      reel: d.reel,
      line: d.line,
      bait: d.bait,
      day: d.day,
      playtime: d.playtime,
      earned: d.earned,
      best: d.best,
      rey: d.rey,
      stage: deriveStageFromFlags(d),
      treesChopped: d.treesChopped,
      rocksMined: d.rocksMined,
      choppedIdx: d.choppedIdx,
      minedIdx: d.minedIdx,
      lastCatchId: null,
    });
    for (const [id, count, bestCm] of d.collection) g.collection.set(id, { count, bestCm });

    app.firstSitDone = g.catches > 0;
    app.firstSailDone = g.boatUnlocked;
    resetUiAndSession(g);
    app.daynight.setHour(d.hour);
    app.applyQuality(d.quality);
    syncWorldFromGame(app, g);
    app.boat.moor();

    if (d.seated && d.spot === 'cave' && g.stage === 'cave') enterBoatSeat('cave');
    else if (d.seated && d.spot === 'abyss' && g.abyssUnlocked) enterBoatSeat('abyss');
    else if (d.seated && d.spot === 'boat' && g.boatUnlocked) enterBoatSeat('boat');
    else if (d.seated) enterChair();
    else if (d.sailing && g.boatUnlocked) enterSail(d);
    else {
      app.mode = 'walk';
      app.spot = 'chair';
      app.fishing.exit();
      app.player.setPose(d.player.x, d.player.y, d.player.z, d.player.yaw, d.player.pitch);
      app.ui.setMode('walk');
      app.ui.setHint(WALK_HINT, 'walk');
    }
    app.syncHud();
    app.loading = false;
  }

  function newGame() {
    app.tutorial?.cancel?.();
    app.cancelNightmare?.();
    app.loading = true;
    const g = app.game;
    resetGameState(g);

    app.firstSitDone = false;
    app.firstSailDone = false;
    app.mode = 'walk';
    app.spot = 'chair';
    app.fishing.exit();
    app.keeper?.setOutroSeated(false);
    syncWorldFromGame(app, g);
    app.boat.moor();
    app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
    resetUiAndSession(g);
    app.daynight.setHour(TIME.startHour);
    app.ui.setMode('walk');
    app.ui.setHint(WALK_HINT, 'walk');
    app.loading = false;
    app.started = true;
    app.syncHud();
    app.saveNow();

    if (app.launchIntro) {
      app.launchIntro();
      return;
    }

    app.menu.close();
    app.music.set('none');
    app.audio.play('unlock');
    app.ui.toast('Despiertas en tu choza. El muelle te espera al sur.', 'warn');
    app.player.lock(() => app.ui.setResume(true));
  }

  return { snap, saveNow, doExport, doImport, applyData, newGame };
}