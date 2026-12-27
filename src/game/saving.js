import { TIME, WORLD } from '../config.js';
import { serialize, writeLocal, downloadJson, pickFile } from '../save.js';

// ---------- Guardar, importar y partida nueva ----------
export function createSaving(app) {
  const syncCaveState = (g = app.game) => {
    const unlocked = !!(g.caveOpened || g.completed || g.totemReceived);
    const sealed = !!(g.completed && !g.readyForOutro && app.spot !== 'cave');
    app.boat.setCaveState?.(unlocked, sealed);
    app.life.setCaveState?.(unlocked, sealed);
  };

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
      app.ui.setSaved();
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
    g.coins = d.coins; g.catches = d.catches;
    g.rod = d.rod; g.reel = d.reel; g.line = d.line; g.bait = d.bait;
    g.day = d.day; g.playtime = d.playtime; g.earned = d.earned;
    g.best = d.best; g.completed = d.completed; g.rey = d.rey;
    g.boatUnlocked = d.boatUnlocked; g.boatQuest = d.boatQuest;
    g.treesChopped = d.treesChopped; g.rocksMined = d.rocksMined;
    g.choppedIdx = [...(d.choppedIdx ?? [])];
    g.minedIdx = [...(d.minedIdx ?? [])];
    g.shoreDone = d.shoreDone; g.seaDone = d.seaDone;
    g.abyssUnlocked = d.abyssUnlocked; g.motorUnlocked = d.motorUnlocked;
    g.abyssDone = d.abyssDone; g.allDone = d.allDone;
    g.totemReceived = d.totemReceived; g.caveOpened = d.caveOpened;
    g.readyForOutro = d.readyForOutro;
    g.lastCatchId = null;
    g.collection.clear();
    for (const [id, count, bestCm] of d.collection) g.collection.set(id, { count, bestCm });
    app.affordSeen.rod = g.rod;
    app.affordSeen.reel = g.reel;
    app.affordSeen.line = g.line;
    app.firstSitDone = g.catches > 0;
    app.firstSailDone = g.boatUnlocked;
    app.ui.clearNotices();
    app.ui.resetMissionTracker?.();
    app.ui.closeCollection(true);
    app.shop.close();
    app.daynight.setHour(d.hour);
    app.speedKey = TIME.defaultSpeed;
    app.applyQuality(d.quality);
    app.boat.setUnlocked(g.boatUnlocked);
    if (app.stage?.boat) app.stage.boat.visible = !!g.boatUnlocked;
    app.boat.setMotorUnlocked?.(g.motorUnlocked);
    app.boat.setAbyssUnlocked?.(g.abyssUnlocked);
    app.keeper?.setMotorVisible(g.motorUnlocked);
    app.keeper?.setAtPier(!g.boatUnlocked && (g.boatQuest === 'talk' || g.boatQuest === 'gather' || g.boatQuest === 'build'));
    app.tools?.setTool(null);
    app.gathering?.syncFromGame(g);
    syncCaveState(g);
    app.boat.moor();
    if (d.seated && d.spot === 'cave' && g.caveOpened && !g.completed) enterBoatSeat('cave');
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
      app.ui.setHint('WASD moverte · Shift correr · E interactuar · L lámpara · Esc cursor · M menú', 'walk');
    }
    app.syncHud();
    app.loading = false;
  }

  function newGame() {
    app.tutorial?.cancel?.();
    app.cancelNightmare?.();
    app.loading = true;
    const g = app.game;
    g.coins = 0; g.catches = 0;
    g.rod = 1; g.reel = 1; g.line = 1; g.bait = 'pan';
    g.collection.clear();
    g.lastCatchId = null;
    g.day = 1; g.playtime = 0; g.earned = 0; g.best = null;
    g.completed = false; g.rey = null;
    g.boatUnlocked = false; g.boatQuest = 'none'; g.treesChopped = 0; g.rocksMined = 0;
    g.choppedIdx = []; g.minedIdx = [];
    g.shoreDone = false; g.seaDone = false;
    g.abyssUnlocked = false; g.motorUnlocked = false;
    g.abyssDone = false; g.allDone = false;
    g.totemReceived = false; g.caveOpened = false; g.readyForOutro = false;
    app.affordSeen.rod = 1;
    app.affordSeen.reel = 1;
    app.affordSeen.line = 1;
    app.firstSitDone = false;
    app.firstSailDone = false;
    app.mode = 'walk';
    app.spot = 'chair';
    app.fishing.exit();
    app.boat.setUnlocked(false);
    if (app.stage?.boat) app.stage.boat.visible = false;
    app.boat.setMotorUnlocked?.(false);
    app.boat.setAbyssUnlocked?.(false);
    app.keeper?.setMotorVisible(false);
    app.keeper?.setAtPier(false);
    app.tools?.setTool(null);
    app.keeper?.setOutroSeated(false);
    app.gathering?.syncFromGame(g);
    syncCaveState(g);
    app.boat.moor();
    app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
    app.ui.clearNotices();
    app.ui.resetMissionTracker?.();
    app.ui.closeCollection(true);
    app.shop.close();
    app.daynight.setHour(TIME.startHour);
    app.speedKey = TIME.defaultSpeed;
    app.ui.setMode('walk');
    app.ui.setHint('WASD moverte · Shift correr · E interactuar · L lámpara · Esc cursor · M menú', 'walk');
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