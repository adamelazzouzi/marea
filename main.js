import { DEFAULT_QUALITY, TIME, WORLD, SPECIES, TOTAL_SPECIES, isAvailable } from './src/config.js';
import { createStage } from './src/scene.js';
import { createWater } from './src/water.js';
import { createIsland } from './src/island.js';
import { createBoatController } from './src/boat.js';
import { createLampSystem } from './src/lamp.js';
import { createDialogue } from './src/dialogue.js';
import { createKeeperSystem } from './src/keeper.js';
import { createTools } from './src/tools.js';
import { createGathering } from './src/gathering.js';
import { createPlayer } from './src/player.js';
import { createCinema } from './src/cinema.js';
import { createIntro } from './src/intro.js';
import { createOutro } from './src/outro.js';
import { createSharkNightmare } from './src/shark.js';
import { createTutorial } from './src/tutorial.js';
import { DayNight } from './src/daynight.js';
import { createLife } from './src/life.js';
import { createWildlife } from './src/wildlife.js';
import { createParticles } from './src/particles.js';
import { createFishing } from './src/fishing.js';
import { createShop } from './src/shop.js';
import { createUI } from './src/ui.js';
import { createMenu } from './src/menu.js';
import { Sound } from './src/audio.js';
import { Music } from './src/music.js';
import { showSplash } from './src/splash.js';
import { readLocal, clearLocal, damagedSave } from './src/save.js';
import { createState } from './src/game/state.js';
import { createProgress } from './src/game/progress.js';
import { createModes } from './src/game/modes.js';
import { createSaving } from './src/game/saving.js';
import { createPanels } from './src/game/panels.js';
import { bindGlobalInput } from './src/game/input.js';
import { startLoop } from './src/game/loop.js';
import { resetGameState, syncWorldFromGame } from './src/game/story.js';

boot();

function boot() {
const app = createState();
Object.assign(app,
  createProgress(app), createModes(app), createSaving(app), createPanels(app));

// ---------- Montaje ----------
app.canvas = document.getElementById('stage');
app.stage = createStage(app.canvas);
app.water = createWater(app.stage.scene);
app.island = createIsland(app.stage.scene, app.stage.camera);
app.audio = new Sound();
app.music = new Music(app.audio);
// Desbloquea el AudioContext en el primer gesto del usuario (clic, tecla o toque)
const unlockAudio = () => {
  if (!app.audio.ctx || app.audio.ctx.state !== 'running') app.audio.unlock();
};
for (const ev of ['pointerdown', 'keydown', 'touchstart']) {
  window.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}
app.boat = createBoatController({
  scene: app.stage.scene,
  boat: app.stage.boat,
  island: app.island,
  audio: app.audio,
  camera: app.stage.camera,
  isRock: (x, z) => !!app.life?.isRock(x, z),
  getKeeperBoat: () => app.keeper?.boatWorldPos?.(),
  onTooFar: () => app.triggerSharkNightmare?.(),
  onCurrentPush: () => {
    app.audio.play('deny');
    app.ui.toast('🌊 ¡La corriente del Abismo es demasiado fuerte! Habla con el farero para conseguir un motor', 'warn');
  },
});
app.keeper = createKeeperSystem(app.stage.scene, app.stage.camera, app.stage.boat, app.island.circles);
app.tools = createTools(app.stage.camera);
app.gathering = createGathering(app.stage.scene, app.island.circles);
app.life = createLife(app.stage.scene, app.water);
app.particles = createParticles(app.stage.scene);
app.wildlife = createWildlife({
  scene: app.stage.scene, camera: app.stage.camera, renderer: app.stage.renderer,
  particles: app.particles, audio: app.audio,
  isWater: (x, z) => app.island.groundAt(x, z) < 0.12 && !app.life.isRock(x, z),
});
app.daynight = new DayNight({
  stage: app.stage,
  water: app.water,
  onDawn: () => {
    app.game.day++;
    app.ui.toast(`🌅 Amanece el día ${app.game.day}`, 'warn');
    app.syncHud();
  },
  onBell: () => app.audio.play('bell'),
});

const outroStats = () => ({
  day: app.game.day,
  catches: app.game.catches,
  species: app.registered() + (app.game.collection.has('rey') ? 1 : 0),
  total: TOTAL_SPECIES,
  earned: app.game.earned,
  best: app.game.best,
  playtime: app.game.playtime,
  rey: app.game.rey ?? { cm: 0, kg: 0 },
});

function launchOutro() {
  if (app.intro.active || app.outro.active) return;
  app.outro.start(outroStats(), () => {
    clearLocal();
    resetGameState(app.game);
    app.firstSitDone = false;
    app.firstSailDone = false;
    app.spot = 'chair';
    app.mode = 'walk';
    app.started = false;
    app.speedKey = TIME.defaultSpeed;
    app.affordSeen.rod = app.game.rod;
    app.affordSeen.reel = app.game.reel;
    app.affordSeen.line = app.game.line;
    app.ui.clearNotices();
    app.ui.resetMissionTracker?.();
    app.ui.closeCollection(true);
    app.shop.close();
    app.fishing.exit();
    app.keeper?.setOutroSeated(false);
    syncWorldFromGame(app, app.game);
    app.boat.moor();
    app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
    app.daynight.setHour(TIME.startHour);
    app.ui.setMode('walk');
    app.syncHud();
    app.music.set('menu');
    showSplash(null, { cta: 'Empezar de nuevo', instant: true }).then(() => {
      app.menu.showStart(null);
    });
  });
}
app.launchOutro = launchOutro;

function launchIntro() {
  if (app.intro.active || app.outro.active) return;
  app.audio.unlock();
  app.started = true;
  app.menu.close();
  app.ui.setResume(false);
  app.ui.setPrompt(null);
  app.ui.setSail(null);
  app.player.unlock();
  app.intro.start({
    onDone: () => {
      if (app.tutorial) {
        app.tutorial.start();
        return;
      }
      app.mode = 'walk';
      app.spot = 'chair';
      app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
      app.player.syncCamera();
      app.ui.setMode('walk');
      app.syncHud();
      app.saveNow();
      app.audio.play('unlock');
      app.ui.toast('Despiertas en tu choza. El muelle te espera al sur.', 'warn');
      app.player.lock(() => app.ui.setResume(true));
    },
  });
}
app.launchIntro = launchIntro;

app.ui = createUI({
  canCollection: () => {
    if (!app.tutorial?.active || app.tutorial.allows('journal')) return true;
    app.audio.play('deny');
    app.ui.toast('Completa primero el paso actual del tutorial', 'bad');
    return false;
  },
  onCollection: () => {
    app.shop.close();
    const spot = app.mode === 'sail'
      ? (app.boat.nearCave?.() ? 'cave' : app.boat.nearAbyss?.() ? 'abyss' : 'boat')
      : app.spot;
    app.ui.renderCollection(app.game, app.daynight.hour, spot);
    app.tutorial?.onCollectionOpen();
  },
  onCollectionClose: () => { app.tutorial?.onCollectionClose(); },
  onContinue: () => app.fishing?.dismissCatch(),
  onShop: () => {
    if (app.mode !== 'fish') return;
    if (app.tutorial?.active && !app.tutorial.allows('shop') && !app.shop?.isOpen) {
      app.audio.play('deny');
      app.ui.toast('Completa primero el paso actual del tutorial', 'bad');
      return;
    }
    app.ui.closeCollection(true);
    app.shop?.toggle();
  },
  onMenu: () => { if (app.started && !app.outro.active && !app.intro.active && !app.shark?.active) app.toggleMenu(); },
  onRig: (id) => app.fishing?.setRig(id),
});
app.tutorial = createTutorial(app);
app.dialogue = createDialogue({ audio: app.audio });
app.shop = createShop({
  game: app.game,
  audio: app.audio,
  toast: (msg, kind) => app.ui.toast(msg, kind),
  onChange: () => { app.syncHud(); app.saveNow(); },
  onOpen: () => app.tutorial?.onShopOpen(),
  onClose: () => app.tutorial?.onShopClose(),
});
window.addEventListener('keydown', (e) => {
  if (/^(Digit|Numpad)[123]$/.test(e.code) && app.overlaysOpen()) e.stopImmediatePropagation();
}, true);
app.menu = createMenu({
  sound: app.audio,
  onOpen: () => { app.music.set(app.started ? 'none' : 'menu'); },
  onClose: () => { if (app.started && !app.intro?.active) app.music.set('none'); },
  onContinue: () => {
    app.audio.unlock();
    app.started = true;
    app.menu.close();
    app.music.set('none');
    const lureCam = app.mode === 'fish' && app.fishing.cameraOverride;
    if (app.mode === 'sail' || (app.mode === 'fish' && (app.spot === 'boat' || app.spot === 'abyss' || app.spot === 'cave'))) {
      if (!lureCam) {
        const p = app.boat.seatPose();
        app.stage.camera.position.set(p.x, p.y, p.z);
      }
    } else if (app.mode === 'fish') {
      if (!lureCam) app.stage.camera.position.set(WORLD.seat.x, WORLD.seat.y, WORLD.seat.z);
    } else if (app.mode === 'walk') {
      app.player.syncCamera();
      app.player.lock(() => app.ui.setResume(true));
    }
    app.saveNow();
  },
  onSave: () => app.saveNow(true),
  onExport: app.doExport,
  onImport: app.doImport,
  onNew: () => app.newGame(),
  onSoundChange: () => app.syncAudioUI(),
  getQuality: () => app.quality,
  onQuality: (q) => { app.applyQuality(q); app.saveNow(); },
});
app.cinema = createCinema({ camera: app.stage.camera, ui: app.ui });
app.intro = createIntro({
  camera: app.stage.camera,
  music: app.music,
  boat: app.boat,
  boatMesh: app.stage.boat,
});
app.outro = createOutro({ app, camera: app.stage.camera });
app.shark = createSharkNightmare({ app, scene: app.stage.scene, camera: app.stage.camera });
app.player = createPlayer({
  camera: app.stage.camera,
  canvas: app.canvas,
  island: app.island,
  audio: app.audio,
  onLock: (locked) => {
    app.ui.setCrosshair(locked && app.mode === 'walk' && !app.intro.active);
    app.ui.setResume(!locked && app.mode === 'walk' && app.started && !app.overlaysOpen() && !app.cinema.busy && !app.outro.active && !app.intro.active);
  },
});
app.fishing = createFishing({
  stage: app.stage, ui: app.ui, audio: app.audio, particles: app.particles,
  onCatch: app.onCatch,
  onDismiss: () => {
    if (app.game.readyForOutro) {
      app.audio.play('unlock');
      app.syncHud();
      app.ui.toast('👑 ¡Rey de la Marea capturado! Vuelve con Tomás al muelle del farero', 'warn');
    }
  },
  onCast: app.onCast,
  getGear: app.getGear,
  getHour: () => app.daynight.hour,
  getCaught: () => app.game.collection,
  getZone: () => app.currentZone(),
  isLampOn: () => app.lampOn,
  getNight: () => app.daynight.night,
  onRigChange: (id) => app.tutorial?.onRig(id),
  isTutorial: () => !!app.tutorial?.active,
  isActionAllowed: (action) => !app.tutorial?.active || app.tutorial.allows(action),
  isRock: (x, z) => !!app.life?.isRock(x, z),
  isBlocked: () => !app.started || app.mode !== 'fish' || app.overlaysOpen() || app.cinema.busy || app.outro.active || app.intro.active || !!app.shark?.active,
});
app.lamp = createLampSystem(app);
bindGlobalInput(app);

// ---------- Arranque ----------
const saved = readLocal();
const finishedSave = !!saved?.completed;
if (finishedSave) clearLocal();
const activeSave = finishedSave ? null : saved;
app.applyQuality(saved?.quality ?? DEFAULT_QUALITY);
app.syncAudioUI();
app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
if (activeSave) app.applyData(activeSave);
else app.syncHud();
const savedSpecies = activeSave
  ? SPECIES.filter((s) => (isAvailable(s) || s.legend) && activeSave.collection.some(([id]) => id === s.id)).length
  : 0;
showSplash(
  app.music.whenReady('menu'),
  finishedSave ? { cta: 'Empezar de nuevo' } : undefined,
).then(() => {
  app.menu.showStart(activeSave ? {
    day: activeSave.day,
    coins: activeSave.coins,
    species: savedSpecies,
    allDone: activeSave.allDone,
    rey: activeSave.rey,
    savedAt: activeSave.savedAt,
  } : null);
  app.music.set('menu');
  app.music.update(0);
  const damaged = damagedSave();
  if (damaged) {
    app.ui.toast(damaged === 'apartada'
      ? '⚠ No se pudo leer tu partida. Se ha guardado una copia aparte'
      : '⚠ No se pudo leer tu partida. No se va a sobrescribir', 'bad');
  }
});
startLoop(app);
}