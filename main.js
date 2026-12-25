import { DEFAULT_QUALITY, TIME, WORLD, SPECIES, isAvailable } from './src/config.js';
import { createStage } from './src/scene.js';
import { createWater } from './src/water.js';
import { createIsland } from './src/island.js';
import { createBoatController } from './src/boat.js';
import { createLampSystem } from './src/lamp.js';
import { createPlayer } from './src/player.js';
import { createCinema } from './src/cinema.js';
import { DayNight } from './src/daynight.js';
import { createLife } from './src/life.js';
import { createWildlife } from './src/wildlife.js';
import { createParticles } from './src/particles.js';
import { createFishing } from './src/fishing.js';
import { createShop } from './src/shop.js';
import { createEnding } from './src/ending.js';
import { createUI } from './src/ui.js';
import { createMenu } from './src/menu.js';
import { Sound } from './src/audio.js';
import { Music } from './src/music.js';
import { showSplash } from './src/splash.js';
import { readLocal, damagedSave } from './src/save.js';
import { createState } from './src/game/state.js';
import { createProgress } from './src/game/progress.js';
import { createModes } from './src/game/modes.js';
import { createSaving } from './src/game/saving.js';
import { createPanels } from './src/game/panels.js';
import { bindGlobalInput } from './src/game/input.js';
import { startLoop } from './src/game/loop.js';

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
app.boat = createBoatController({
  scene: app.stage.scene,
  boat: app.stage.boat,
  island: app.island,
  audio: app.audio,
  camera: app.stage.camera,
});
app.life = createLife(app.stage.scene);
app.particles = createParticles(app.stage.scene);
app.wildlife = createWildlife({
  scene: app.stage.scene, camera: app.stage.camera, renderer: app.stage.renderer,
  particles: app.particles, audio: app.audio,
  // Agua de verdad: ni tierra ni rocas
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
app.ui = createUI({
  onQuality: (q) => { app.applyQuality(q); app.saveNow(); },
  onSound: () => {
    app.audio.unlock();
    app.audio.setMuted(!app.audio.muted);
    return !app.audio.muted;
  },
  onMusicVolume: (v) => { app.audio.unlock(); app.audio.setMusicVolume(v); },
  onSfxVolume: (v, sample) => {
    app.audio.unlock();
    app.audio.setSfxVolume(v);
    if (sample) app.audio.play('ui');
  },
  onCollection: () => {
    // El cuaderno nunca se abre encima de la tienda
    app.shop.close();
    // Remando ya estás en el mar o en El Abismo, aunque aún no te hayas sentado a pescar
    const spot = app.mode === 'sail'
      ? (app.boat.nearAbyss?.() ? 'abyss' : 'boat')
      : app.spot;
    app.ui.renderCollection(app.game, app.daynight.hour, spot);
  },
  onContinue: () => app.fishing?.dismissCatch(),
  onShop: () => { if (app.mode === 'fish') { app.ui.closeCollection(); app.ui.closeAudio(); app.shop?.toggle(); } },
  onMenu: () => { if (app.started) app.toggleMenu(); },
  onSpeed: (s) => { app.speedKey = TIME.speeds[s] !== undefined ? s : TIME.defaultSpeed; app.saveNow(); },
  onRig: (id) => app.fishing?.setRig(id),
});
app.shop = createShop({
  game: app.game,
  audio: app.audio,
  toast: (msg, kind) => app.ui.toast(msg, kind),
  onChange: () => { app.syncHud(); app.saveNow(); },
});
// El botón de la guía tampoco la abre encima de la tienda
document.getElementById('guide-btn').addEventListener('click', () => app.shop.close());
// 1, 2 y 3 no cambian el aparejo con un panel abierto (ni al escribir en el buscador).
// Se escucha en fase de captura para llegar antes que la pesca.
window.addEventListener('keydown', (e) => {
  if (/^(Digit|Numpad)[123]$/.test(e.code) && app.overlaysOpen()) e.stopImmediatePropagation();
}, true);
app.ending = createEnding({
  onContinue: () => {
    app.music.set('game');
    app.ui.toast('Pesca libre: la cala sigue siendo tuya');
  },
  onRestart: () => app.newGame(),
});
app.menu = createMenu({
  sound: app.audio,
  onOpen: () => { app.music.set(app.started ? 'none' : 'menu'); },
  onClose: () => { if (app.started) app.music.set('game'); },
  onContinue: () => {
    app.started = true;
    app.menu.close();
    app.music.set('game');
    // En la vista del señuelo la cámara está arriba: no se toca
    const lureCam = app.mode === 'fish' && app.fishing.cameraOverride;
    if (app.mode === 'sail' || (app.mode === 'fish' && (app.spot === 'boat' || app.spot === 'abyss'))) {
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
  onEnding: () => { app.menu.close(); app.showEnding(); },
  onSoundChange: () => app.syncAudioUI(),
});
app.cinema = createCinema({ camera: app.stage.camera, ui: app.ui });
app.player = createPlayer({
  camera: app.stage.camera,
  canvas: app.canvas,
  island: app.island,
  audio: app.audio,
  onLock: (locked) => {
    app.ui.setCrosshair(locked && app.mode === 'walk');
    app.ui.setResume(!locked && app.mode === 'walk' && app.started && !app.overlaysOpen() && !app.cinema.busy);
  },
});
app.fishing = createFishing({
  stage: app.stage, ui: app.ui, audio: app.audio, particles: app.particles,
  onCatch: app.onCatch,
  onDismiss: () => {
    if (app.pendingEnding) {
      app.pendingEnding = false;
      app.showEnding();
    }
  },
  onCast: app.onCast,
  getGear: app.getGear,
  getHour: () => app.daynight.hour,
  getCaught: () => app.game.collection,
  getZone: () => app.currentZone(),
  isLampOn: () => app.lampOn,
  getNight: () => app.daynight.night,
  isBlocked: () => !app.started || app.mode !== 'fish' || app.overlaysOpen() || app.cinema.busy,
});
app.lamp = createLampSystem(app);
bindGlobalInput(app);

// ---------- Arranque ----------
const saved = readLocal();
app.applyQuality(saved?.quality ?? DEFAULT_QUALITY);
app.syncAudioUI();
app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
if (saved) app.applyData(saved);
else app.syncHud();
const savedSpecies = saved
  ? SPECIES.filter((s) => isAvailable(s) && saved.collection.some(([id]) => id === s.id)).length
  : 0;
showSplash(app.music.whenReady('menu')).then(() => {
  app.menu.showStart(saved ? {
    day: saved.day,
    coins: saved.coins,
    species: savedSpecies,
    completed: saved.allDone || saved.completed,
    savedAt: saved.savedAt,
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