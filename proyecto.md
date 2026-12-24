# Estructura

~~~~text
.
├── audio
    ├── musica-juego.ogg
    ├── musica-menu.ogg
├── index.html
├── main.js
├── README.md
├── src
    ├── audio.js
    ├── boat.js
    ├── cinema.js
    ├── config.js
    ├── daynight.js
    ├── ending.js
    ├── fish.js
    ├── fishing.js
    ├── fishing
        ├── aim.js
        ├── bite.js
        ├── catch.js
        ├── fight.js
        ├── input.js
        ├── lureview.js
        ├── tackle.js
    ├── game
        ├── input.js
        ├── loop.js
        ├── modes.js
        ├── panels.js
        ├── progress.js
        ├── saving.js
        ├── state.js
    ├── geometry.js
    ├── island.js
    ├── island
        ├── hut.js
        ├── props.js
        ├── terrain.js
        ├── vegetation.js
    ├── life.js
    ├── menu.js
    ├── music.js
    ├── particles.js
    ├── player.js
    ├── save.js
    ├── scene.js
    ├── scene
        ├── ambient.js
        ├── detail.js
        ├── lights.js
        ├── route.js
        ├── sky.js
        ├── world.js
    ├── shop.js
    ├── splash.js
    ├── ui.js
    ├── ui
        ├── audioPanel.js
        ├── collection.js
        ├── fishingHud.js
        ├── format.js
        ├── guide.js
        ├── sailingHud.js
    ├── water.js
    ├── wildlife.js
├── styles
    ├── base.css
    ├── guide.css
    ├── hud.css
    ├── journal.css
    ├── modals.css
    ├── responsive.css
~~~~

# Código

## index.html

~~~~html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>Marea · la isla</title>
  <link rel="icon" href="data:," />
  <link rel="stylesheet" href="./styles/base.css" />
  <link rel="stylesheet" href="./styles/hud.css" />
  <link rel="stylesheet" href="./styles/modals.css" />
  <link rel="stylesheet" href="./styles/journal.css" />
  <link rel="stylesheet" href="./styles/guide.css" />
  <link rel="stylesheet" href="./styles/responsive.css" />
</head>
<body data-mode="walk">
  <canvas id="stage"></canvas>

  <div id="hud-left" class="panel">
    <div id="coins">🪙 0</div>
    <div id="stat-line"><b>0</b> capturas · <b>0/48</b> especies</div>
    <div id="gear-line"></div>
    <div id="clock-row">
      <div id="clock">🌅 <b>18:00</b> <span class="day">Día 1</span></div>
      <span id="saveTag">guardado</span>
    </div>
    <div id="goal">🚶 Sal de la choza: el muelle y su silla te esperan al sur.</div>
  </div>

  <div id="hud-right" class="panel">
    <select id="speed" aria-label="Velocidad del tiempo">
      <option value="pause">⏸ Pausa</option>
      <option value="normal" selected>▶ Normal</option>
      <option value="fast">⏩ Rápido</option>
    </select>
    <label>Calidad <select id="quality"></select></label>
    <span id="fps">-- FPS</span>
    <button id="shop-btn" class="hbtn" type="button">🛒 Tienda</button>
    <button id="collection-btn" class="hbtn" type="button">📖 Cuaderno</button>
    <!-- NUEVO: botón de Guía en el HUD superior -->
    <button id="guide-btn" class="hbtn" type="button" title="Guía de pesca (G)">📘 Guía</button>
    <button id="sound" class="hbtn" type="button" aria-pressed="true">🔊 Sonido</button>
    <button id="audio-btn" class="hbtn" type="button" title="Volúmenes de música y efectos" aria-expanded="false" aria-controls="audio-panel">🎚</button>
    <button id="menu-btn" class="hbtn" type="button" title="Menú (M)" aria-label="Menú">☰</button>
    <div id="audio-panel">
      <div class="ap-title">Audio · canales separados</div>
      <div class="ap-row"><span>🎵 Música</span><b id="music-val">55%</b></div>
      <input id="music-vol" type="range" min="0" max="1" step="0.05" value="0.55" aria-label="Volumen de la música" />
      <div class="ap-row"><span>🔊 Efectos y ambiente</span><b id="sfx-val">70%</b></div>
      <input id="sfx-vol" type="range" min="0" max="1" step="0.05" value="0.7" aria-label="Volumen de los efectos" />
      <button id="audio-mute" class="hbtn" type="button">🔇 Silenciar todo</button>
      <div class="ap-note">Los efectos incluyen el mar, las gaviotas, tus pasos y la campana del faro.</div>
    </div>
  </div>

  <div id="crosshair"></div>
  <div id="prompt" class="panel"><kbd>E</kbd><span id="prompt-text"></span></div>
  <div id="resume" class="panel">
    <div class="r-main">🖱️ Haz clic para volver al juego</div>
    <div class="r-sub">Esc soltó el ratón · M abre el menú</div>
  </div>

  <div id="sail" class="panel">
    <div class="sail-top">
      <span class="sail-label">🎯 Zona de pesca</span>
      <b id="sail-dist">-- m</b>
    </div>
    <div class="sail-row">
      <span id="sail-arrow">▲</span>
      <div class="sail-bar"><div id="sail-speed-fill"></div></div>
      <b id="sail-speed">0,0 m/s</b>
    </div>
    <div class="sail-bottom">
      <span id="sail-pier">⚓ Muelle a -- m</span>
      <span id="sail-state"></span>
    </div>
  </div>

  <div id="rig-select" class="panel">
    <button class="rig" data-rig="fondo" type="button"><span>🪨</span> Fondo <kbd>1</kbd></button>
    <button class="rig on" data-rig="bolla" type="button"><span>🔴</span> Bolla <kbd>2</kbd></button>
    <button class="rig" data-rig="senuelo" type="button"><span>🥄</span> Señuelo <kbd>3</kbd></button>
  </div>

  <!-- ELIMINADO: #guide-badge (ahora está en hud-right como #guide-btn) -->

  <div id="zone-chip" class="panel"></div>
  <div id="power" class="panel"><div class="track"><div id="power-fill"></div></div></div>

  <div id="fight" class="panel">
    <div id="fight-legend"></div>
    <div id="fight-state" class="fight-state rest">CANSADO</div>
    <div class="fight-row"><span class="lbl">Tensión</span><div class="track" id="tension-track"><div id="tension-fill"></div></div></div>
    <div class="fight-row"><span class="lbl">Progreso</span><div class="track"><div id="progress-fill"></div></div></div>
    <div id="fight-warn">⚠ Tu sedal no aguanta a este pez</div>
  </div>

  <div id="hint" class="panel">WASD moverte · Shift correr · E interactuar · G guía · Esc cursor · M menú</div>
  <div id="flash"></div>

  <div id="card" class="panel">
    <div id="card-top">
      <span id="card-rarity"></span>
      <span id="card-new">¡NUEVA ESPECIE!</span>
      <span id="card-bonus"></span>
    </div>
    <div id="card-name"></div>
    <div id="card-stats">
      <span>📏 <b id="card-cm"></b></span>
      <span>⚖️ <b id="card-kg"></b></span>
      <span id="card-value"></span>
    </div>
    <div id="card-continue">Clic o Espacio para seguir pescando</div>
  </div>

  <div id="collection" class="panel journal" data-tab="peces">
    <div class="jr-cover">
      <div class="jr-cover-txt">
        <span class="jr-eyebrow">Cuaderno de campo · del farero</span>
        <h2 class="jr-title">La cala y el mar</h2>
        <span class="jr-sub" id="jr-sub"></span>
      </div>
      <div class="jr-seal" id="jr-seal"><span class="jr-seal-in"><b id="jr-seal-n">0</b><i id="jr-seal-t">/48</i></span></div>
      <button id="col-close" class="hbtn jr-close" type="button" aria-label="Cerrar cuaderno">✕</button>
    </div>
    <div class="jr-zones" id="jr-zones"></div>
    <div class="jr-tabs" id="jr-tabs"></div>
    <div class="jr-body">
      <aside class="jr-rail">
        <label class="jr-search"><span>🔎</span><input id="jr-search" type="search" placeholder="Buscar especie…" autocomplete="off" /></label>
        <div class="jr-fgroup"><span class="jr-flabel">Zona</span><div class="jr-chips" id="jr-fzone"></div></div>
        <div class="jr-fgroup"><span class="jr-flabel">Estado</span><div class="jr-chips" id="jr-fstatus"></div></div>
        <div class="jr-fgroup"><span class="jr-flabel">Hora</span><div class="jr-chips" id="jr-fwindow"></div></div>
        <div class="jr-fgroup"><span class="jr-flabel">Aparejo</span><div class="jr-chips" id="jr-frig"></div></div>
        <div class="jr-fgroup"><span class="jr-flabel">Orden</span>
          <select id="jr-sort">
            <option value="zona">Por zona</option>
            <option value="nombre">Por nombre</option>
            <option value="rareza">Por rareza</option>
            <option value="tam">Por tamaño</option>
          </select>
        </div>
        <div class="jr-now" id="col-now"></div>
      </aside>
      <section class="jr-main">
        <div id="col-empty" class="jr-empty">Ninguna especie encaja con estos filtros. Prueba otra zona, otra hora o borra la búsqueda.</div>
        <div id="col-grid" class="jr-grid"></div>
        <div id="jr-page"></div>
      </section>
    </div>
    <div class="jr-foot" id="jr-foot"></div>
  </div>

  <div id="guide" class="panel">
    <div class="gd-cover">
      <div class="gd-cover-txt">
        <span class="gd-eyebrow">Manual del farero</span>
        <h2 class="gd-title">Guía de pesca</h2>
      </div>
      <button id="guide-close" class="hbtn" type="button" aria-label="Cerrar guía">✕</button>
    </div>
    <div class="gd-body" id="guide-body"></div>
  </div>

  <div id="shop" class="panel">
    <div id="shop-head" class="modal-head">
      <h2>🛒 La tienda del farero</h2>
      <div id="shop-coins">🪙 0</div>
      <button id="shop-close" class="hbtn modal-close" type="button">✕</button>
    </div>
    <div id="shop-body" class="modal-body"></div>
  </div>

  <div id="ending">
    <div class="end-card">
      <div class="end-ribbon"></div>
      <div class="end-inner">
        <div class="end-eyebrow">La leyenda se ha cumplido</div>
        <h1 class="end-title">Has completado Marea</h1>
        <div id="ending-body"></div>
      </div>
    </div>
  </div>

  <div id="cine"></div>
  <div id="fade"></div>
  <div id="toast"></div>

  <script type="module" src="./main.js"></script>
</body>
</html>
~~~~

## main.js

~~~~js
import { DEFAULT_QUALITY, TIME, WORLD, SPECIES, isAvailable } from './src/config.js';
import { createStage } from './src/scene.js';
import { createWater } from './src/water.js';
import { createIsland } from './src/island.js';
import { createBoatController } from './src/boat.js';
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
    // Remando ya estás en el mar, aunque aún no te hayas sentado a pescar
    const spot = app.mode === 'sail' ? 'boat' : app.spot;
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
    if (app.mode === 'sail' || (app.mode === 'fish' && app.spot === 'boat')) {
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
  isBlocked: () => !app.started || app.mode !== 'fish' || app.overlaysOpen() || app.cinema.busy,
});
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
~~~~

## README.md

~~~~md
# 🎣 Marea

Juego de pesca en primera persona en el navegador. Despiertas en tu choza, en una isla fija, pescas desde el muelle, consigues la barca y sales a mar abierto. Hay **48 especies**: 24 en la Orilla y 24 en Mar Abierto. El Abismo y el Rey de la Marea están pendientes.

Proyecto 04 de la serie Three.js. Pensado para una gráfica dedicada de gama de entrada (Radeon R5 430).

## Cómo ejecutarlo

Desde la raíz `proyectos-three-js`:

```powershell
npm run dev
```

Abrir `http://localhost:5173/proyectos/marea/` y pulsar `Ctrl + F5` si ves una versión antigua.

## El recorrido

1. Registra las 24 especies de la Orilla.
2. Duerme de noche (20:30 a 05:00): el farero te deja la barca.
3. Rema por el canal entre las rocas hasta los destellos de la ensenada y pulsa `E`.
4. Registra las 48.

## Controles

| Acción | Control |
|---|---|
| Caminar y correr | `W A S D` o flechas, `Shift` |
| Interactuar | `E` |
| Remar y girar | `W S`, `A D` |
| Aparejo | `1` Fondo, `2` Bolla, `3` Señuelo |
| Lanzar, clavar y recobrar | Clic o `Espacio` |
| Recoger el señuelo | Clic derecho o `Q` |
| Tienda (pescando) | `T` |
| Cuaderno, guía y menú | `C`, `G`, `M` |

## Pesca

- **Fondo:** una veleta flota baja. No claves en los temblores; espera el hundimiento.
- **Bolla:** clava cuando el corcho se hunda.
- **Señuelo:** vista cenital. Mueve el señuelo cerca de las sombras, sacude con clic y clava cuando ataquen.

Cada especie pide aparejo, cebo y, a veces, una hora. Si nada puede picar, el juego avisa y no cobra el cebo. En la lucha, recobrar sube la tensión y soltar cede terreno. Lanzar más lejos da piezas más grandes.

## Equipo

| Nv | Alcance de caña | Carrete (freno / recobrado) | Sedal (aguante) |
|---|---|---|---|
| 1 | 15 m | 1,00 / 1,00 | 0,85 |
| 2 | 24 m | 1,25 / 1,20 | 1,20 |
| 3 | 27 m | 1,55 / 1,45 | 1,60 |
| 4 | 29 m | 1,90 / 1,75 | 2,10 |
| 5 | 32 m | 2,25 / 2,05 | 2,55 |
| 6 | 34 m | 2,65 / 2,40 | 3,10 |

El tope es de 18 m en la Orilla y 34 m en Mar Abierto. Los niveles 4 a 6 se venden con la barca.

## Horas

Alba 05:00 a 08:00, día 08:00 a 17:00, atardecer 17:00 a 20:30, noche 20:30 a 05:00 y madrugada 23:00 a 03:30.

## Especies

**Orilla**
- Bolla: anchoa, sargo, lubina, caballa, sardina, boga, mújol, chopa, doncella.
- Fondo: salmonete, platija, faneca, corvina, pez escorpión, pez araña, raya de clavos, herrera.
- Señuelo: aguja, pejerrey, ballesta, palometa, anjova, espetón, dentón.

**Mar Abierto**
- Bolla: jurel, dorada, pámpano, breca, besugo, chicharro, pargo, samá.
- Fondo: congrio, calamar, bacalao, pez remo, gallineta, alfonsino, morena, gatuzo.
- Señuelo: melva, lampuga, pez volador, bonito, pez sierra, barracuda, serviola, pez vela.

## Gráficos

| Calidad | pixelRatio máx. | Divisiones del mar | Sombras |
|---|---|---|---|
| Baja | 1 | 108 | No |
| Media | 1,25 | 144 | 1024 |
| Alta | 1,5 | 192 | 2048 |

Sombras del sol y la luna, mar con espuma y color según la profundidad, grano en superficies, vegetación con viento, nubes con volumen. La resolución se adapta y puede bajar al 60 %.

## Guardado y audio

Autoguardado en `marea-save-v1`, con exportación e importación en `.json`. Si la partida no se puede leer, se aparta una copia en `marea-save-v1-danada`. Sonido, música y efectos se ajustan en el menú. La música está en `audio/`, en formato `.ogg`.

## Estructura

- `main.js` conecta las piezas; `src/config.js` reúne los datos.
- `src/fishing/` pesca; `src/game/` modos, bucle y guardado; `src/ui/` paneles.
- `src/island/` isla; `src/scene/` cielo, mundo, luces, nubes, barca y `detail.js` (sombras, grano y viento).
- `src/water.js`, `daynight.js`, `life.js`, `wildlife.js` y `fish.js`: mar, ciclo del día, fauna y capturas.
~~~~

## src\audio.js

~~~~js
const PREF_KEY = 'marea-sound';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Sonido ----------
// Tres niveles independientes:
//   muted        → silencio global (manda sobre todo)
//   sfxVolume    → efectos y ambiente (mar, gaviotas, pasos, campana, lucha…)
//   musicVolume  → solo la música (la lee music.js)
// Cada canal tiene su propia curva cuadrática: el oído percibe mejor el volumen así.

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.seaGain = null;
    this.seaFilter = null;
    this.nightGain = null;
    this.nightLevel = 0;
    this.last = {};
    this.muted = false;
    this.sfxVolume = 0.70;
    this.musicVolume = 0.55;
    this.ambTimer = 0;
    try {
      const p = JSON.parse(localStorage.getItem(PREF_KEY));
      if (p) {
        this.muted = !!p.muted;
        // Compatibilidad: las partidas antiguas guardaban un único "volume"
        const legacy = Number.isFinite(p.volume) ? clamp(p.volume, 0, 1) : null;
        if (Number.isFinite(p.sfx)) this.sfxVolume = clamp(p.sfx, 0, 1);
        else if (legacy !== null) this.sfxVolume = legacy;
        if (Number.isFinite(p.music)) this.musicVolume = clamp(p.music, 0, 1);
        else if (legacy !== null) this.musicVolume = legacy;
      }
    } catch {}
  }
  get sfxLevel() { return this.muted ? 0 : this.sfxVolume ** 2; }
  get musicLevel() { return this.muted ? 0 : this.musicVolume ** 2; }
  _savePrefs() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({
        muted: this.muted, sfx: this.sfxVolume, music: this.musicVolume,
      }));
    } catch {}
  }
  _apply() {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.sfxLevel, this.ctx.currentTime, 0.03);
  }
  setMuted(m) { this.muted = m; this._savePrefs(); this._apply(); }
  setSfxVolume(v) { this.sfxVolume = clamp(v, 0, 1); this._savePrefs(); this._apply(); }
  setMusicVolume(v) { this.musicVolume = clamp(v, 0, 1); this._savePrefs(); }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.sfxLevel;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 3;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.96 + white * 0.04;
        d[i] = last * 3.2;
      }
      // Mar de fondo
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      this.seaFilter = this.ctx.createBiquadFilter();
      this.seaFilter.type = 'lowpass';
      this.seaFilter.frequency.value = 380;
      this.seaGain = this.ctx.createGain();
      this.seaGain.gain.value = 0.1;
      src.connect(this.seaFilter).connect(this.seaGain).connect(this.master);
      src.start();
      // Fondo nocturno: dos graves apenas desafinados, muy flojo
      this.nightGain = this.ctx.createGain();
      this.nightGain.gain.value = 0;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.value = 220;
      this.nightGain.connect(nf).connect(this.master);
      for (const [f, type] of [[55, 'sine'], [82.4, 'triangle']]) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.value = 0.3;
        o.connect(g).connect(this.nightGain);
        o.start();
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setNight(n) { this.nightLevel = n; }
  update(dt, t) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    this.ambTimer += dt;
    if (this.ambTimer < 0.35) return;
    this.ambTimer = 0;
    const now = this.ctx.currentTime;
    const n = this.nightLevel;
    const swell = 0.07 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.21)) + 0.02 * Math.sin(t * 0.53);
    this.seaGain.gain.setTargetAtTime(swell * (1 - n * 0.35), now, 0.4);
    this.seaFilter.frequency.setTargetAtTime(300 + 120 * Math.sin(t * 0.13) - n * 90, now, 0.5);
    this.nightGain.gain.setTargetAtTime(0.035 * n, now, 0.8);
  }
  _tone(type, f0, f1, dur, vol, delay = 0) {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  _noise(dur, vol, freq, delay = 0, type = 'lowpass') {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
  }
  gull() {
    if (!this.ctx || this.sfxLevel <= 0) return;
    this._tone('sine', 1250, 900, 0.18, 0.045);
    this._tone('sine', 1400, 1000, 0.15, 0.035, 0.22);
  }
  // ---------- Pasos según el suelo ----------
  _step(surface) {
    switch (surface) {
      case 'wood':
        this._tone('triangle', 190, 110, 0.06, 0.09);
        this._noise(0.05, 0.09, 900);
        break;
      case 'sand':
      case 'dirt':
        this._noise(0.09, 0.1, 1500, 0, 'bandpass');
        break;
      case 'stone':
        this._noise(0.05, 0.1, 1900, 0, 'bandpass');
        break;
      default: // hierba
        this._noise(0.07, 0.11, 600);
    }
  }
  play(name, arg) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    const gaps = {
      cast: 120, splash: 100, nibble: 150, bite: 300, catch: 400, coin: 120,
      escape: 300, ui: 50, reel: 170, hook: 200, pull: 300, warn: 300, snap: 400,
      buy: 200, deny: 250, unlock: 500, bell: 4000, legendBite: 800, surge: 600,
      victory: 2000, ok: 150, jump: 900, step: 90, sit: 400, stand: 400, sleep: 1500,
    };
    const now = performance.now();
    if (now - (this.last[name] ?? 0) < (gaps[name] ?? 100)) return;
    this.last[name] = now;
    switch (name) {
      case 'step': this._step(arg); break;
      case 'sit':
        this._tone('triangle', 170, 95, 0.22, 0.12);
        this._noise(0.3, 0.1, 700, 0.05);
        break;
      case 'stand':
        this._tone('triangle', 110, 180, 0.2, 0.11);
        this._noise(0.25, 0.09, 800, 0.04);
        break;
      case 'sleep':
        this._tone('sine', 392, 392, 0.5, 0.1);
        this._tone('sine', 330, 330, 0.6, 0.09, 0.25);
        this._tone('sine', 262, 262, 0.9, 0.08, 0.5);
        break;
      case 'cast': this._noise(0.25, 0.16, 1600); break;
      case 'splash': this._noise(0.3, 0.3, 900); this._tone('sine', 220, 90, 0.12, 0.1); break;
      case 'jump': this._noise(0.22, 0.11, 1200); this._tone('sine', 300, 160, 0.1, 0.05); break;
      case 'nibble': this._tone('sine', 300, 260, 0.05, 0.07); break;
      case 'bite':
        this._tone('square', 660, 660, 0.07, 0.12);
        this._tone('square', 880, 880, 0.09, 0.12, 0.09);
        this._noise(0.25, 0.24, 1100);
        break;
      case 'legendBite':
        this._tone('sawtooth', 110, 62, 0.6, 0.22);
        this._tone('square', 440, 440, 0.1, 0.14, 0.05);
        this._tone('square', 330, 330, 0.14, 0.14, 0.2);
        this._noise(0.5, 0.32, 1400);
        break;
      case 'surge': this._tone('sawtooth', 170, 70, 0.45, 0.2); this._noise(0.35, 0.26, 800); break;
      case 'hook': this._tone('sine', 320, 620, 0.1, 0.16); this._noise(0.15, 0.16, 1200); break;
      case 'pull': this._noise(0.2, 0.18, 700); this._tone('sine', 200, 120, 0.18, 0.12); break;
      case 'warn': this._tone('square', 880, 880, 0.05, 0.07); break;
      case 'snap': this._noise(0.12, 0.3, 3200); this._tone('sawtooth', 420, 80, 0.2, 0.2); break;
      case 'catch':
        this._tone('sine', 523, 523, 0.12, 0.16);
        this._tone('sine', 659, 659, 0.12, 0.16, 0.09);
        this._tone('sine', 784, 784, 0.16, 0.16, 0.18);
        this._tone('triangle', 1046, 1046, 0.22, 0.08, 0.27);
        break;
      case 'victory':
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this._tone('sine', f, f, 0.3, 0.17, i * 0.14);
          this._tone('triangle', f * 2, f * 2, 0.22, 0.05, i * 0.14 + 0.02);
        });
        this._tone('sine', 1568, 1568, 0.9, 0.12, 0.72);
        this._noise(0.7, 0.14, 2600, 0.7);
        break;
      case 'bell':
        this._tone('triangle', 660, 645, 0.9, 0.05);
        this._tone('sine', 990, 975, 0.7, 0.028, 0.02);
        break;
      case 'coin': this._tone('sine', 1318, 1318, 0.07, 0.1); break;
      case 'escape': this._tone('triangle', 330, 180, 0.3, 0.14); break;
      case 'reel': this._noise(0.06, 0.08, 1600); break;
      case 'ui': this._tone('square', 900, 900, 0.025, 0.04); break;
      case 'ok': this._tone('sine', 700, 1000, 0.12, 0.15); break;
      case 'buy':
        this._tone('sine', 880, 880, 0.07, 0.13);
        this._tone('sine', 1174, 1174, 0.09, 0.12, 0.07);
        this._noise(0.1, 0.08, 2400);
        break;
      case 'deny': this._tone('square', 180, 120, 0.16, 0.11); break;
      case 'unlock':
        this._tone('triangle', 523, 523, 0.12, 0.14);
        this._tone('triangle', 784, 784, 0.12, 0.14, 0.1);
        this._tone('triangle', 1046, 1046, 0.26, 0.13, 0.2);
        break;
    }
  }
}
~~~~

## src\boat.js

~~~~js
import * as THREE from 'three';
import { WORLD, SAIL, LANE, waveHeight } from './config.js';

// ---------- La barca del farero ----------
// Tres estados: amarrada, navegando y fondeada. La barca es la DUEÑA de su
// transform; cuando vas dentro, la cámara se cuelga de su pose cada frame.
// CORRECCIÓN: el casco vive dentro de un CANAL (distancia a la polilínea LANE).
// No es un empujón: es una restricción, así que salirse del mapa es imposible.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Las rocas del faro son malla decorativa sin terreno: colisión explícita.
const ROCKS = [
  { x: -24, z: -30, r: 3.6 },
  { x: -21, z: -27, r: 2.8 },
  { x: -27, z: -33, r: 3.2 },
];

function laneDistance(x, z) {
  let best = Infinity;
  for (let i = 0; i < LANE.length - 1; i++) {
    const a = LANE[i], b = LANE[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t));
    if (d < best) best = d;
  }
  return best;
}

export function createBoatController({ boat, island, audio }) {
  const pos = new THREE.Vector2(WORLD.mooring.x, WORLD.mooring.z);
  let heading = WORLD.mooring.heading;
  let speed = 0;
  let state = 'moored';
  let unlocked = false;
  let frozen = false;
  let resumed = false;
  let settle = 0;
  let oarT = 0;
  let bumpT = 0;
  let tiltPitch = 0, tiltRoll = 0, hullY = 0;

  // Las teclas se registran SIEMPRE: así, si mantienes W durante la cinemática
  // de levantarte, la barca arranca al instante en vez de exigir otra pulsación.
  const keys = new Set();
  const down = (...codes) => codes.some((c) => keys.has(c));
  window.addEventListener('keydown', (e) => {
    if (state === 'sailing' && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  const lamp = boat.userData.lamp ?? null;
  boat.rotation.order = 'YXZ';

  function floatable(x, z) {
    if (laneDistance(x, z) > SAIL.laneHalf) return false;
    if (Math.hypot(x - WORLD.mooring.x, z - WORLD.mooring.z) > SAIL.bounds) return false;
    const h = SAIL.hull;
    if (island.groundAt(x, z) > SAIL.minDepth) return false;
    if (island.groundAt(x + h, z) > SAIL.minDepth) return false;
    if (island.groundAt(x - h, z) > SAIL.minDepth) return false;
    if (island.groundAt(x, z + h) > SAIL.minDepth) return false;
    if (island.groundAt(x, z - h) > SAIL.minDepth) return false;
    for (const r of ROCKS) if (Math.hypot(x - r.x, z - r.z) < r.r + h) return false;
    return true;
  }

  const _pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  function seatPose() {
    const s = WORLD.boatSeat;
    const c = Math.cos(heading), sn = Math.sin(heading);
    _pose.x = pos.x + (s.dx * c + s.dz * sn);
    _pose.z = pos.y + (-s.dx * sn + s.dz * c);
    _pose.y = hullY + s.dy;
    _pose.yaw = heading;
    _pose.pitch = s.pitch;
    return _pose;
  }

  function applyTransform(t) {
    hullY = waveHeight(pos.x, pos.y, t) * 0.9 + 0.02;
    const fx = -Math.sin(heading), fz = -Math.cos(heading);
    const rx = Math.cos(heading), rz = -Math.sin(heading);
    const hF = waveHeight(pos.x + fx * 1.1, pos.y + fz * 1.1, t);
    const hB = waveHeight(pos.x - fx * 1.1, pos.y - fz * 1.1, t);
    const hR = waveHeight(pos.x + rx * 0.6, pos.y + rz * 0.6, t);
    const hL = waveHeight(pos.x - rx * 0.6, pos.y - rz * 0.6, t);
    tiltPitch = clamp((hB - hF) * 0.26, -0.12, 0.12);
    tiltRoll = clamp((hR - hL) * 0.30, -0.14, 0.14);
    boat.position.set(pos.x, hullY, pos.y);
    boat.rotation.set(tiltPitch, heading, tiltRoll);
  }
  applyTransform(0);

  return {
    get state() { return state; },
    get unlocked() { return unlocked; },
    get sailing() { return state === 'sailing'; },
    get anchored() { return state === 'anchored'; },
    get speed() { return speed; },
    get roll() { return tiltRoll; },
    get bumped() { return bumpT > 0; },
    seatPose,
    setUnlocked(v) { unlocked = !!v; },
    freeze(v) {
      if (frozen && !v) resumed = true;
      frozen = !!v;
    },
    moor() {
      state = 'moored';
      pos.set(WORLD.mooring.x, WORLD.mooring.z);
      heading = WORLD.mooring.heading;
      speed = 0;
      keys.clear();
    },
    // Volver al timón. NO borra las teclas: si vienes remando, sigues remando.
    board() {
      state = 'sailing';
      speed = 0;
    },
    anchor() {
      state = 'anchored';
      pos.set(WORLD.seaSpot.x, WORLD.seaSpot.z);
      heading = Math.atan2(
        -(WORLD.seaSpot.x - WORLD.mooring.x),
        -(WORLD.seaSpot.z - WORLD.mooring.z)
      );
      speed = 0;
      keys.clear();
    },
    nearCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z) <= WORLD.seaSpot.r; },
    nearMooring() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z) <= WORLD.mooring.sailR; },
    nearMooringFrom(p) { return Math.hypot(p.x - WORLD.mooring.x, p.z - WORLD.mooring.z) <= WORLD.mooring.r; },
    distToCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z); },
    distToPier() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z); },
    bearingToCircle() {
      const dx = WORLD.seaSpot.x - pos.x, dz = WORLD.seaSpot.z - pos.y;
      const want = Math.atan2(-dx, -dz);
      let d = want - heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    },
    pose() { return { x: pos.x, z: pos.y, heading }; },
    setPose(p) {
      if (p && floatable(p.x, p.z)) pos.set(p.x, p.z);
      else pos.set(WORLD.mooring.x, WORLD.mooring.z);
      heading = Number.isFinite(p?.heading) ? p.heading : WORLD.mooring.heading;
      speed = 0;
    },
    update(dt, t, mode, night, lampLevel) {
      // Red de seguridad: si el juego dice "navegando", la barca obedece.
      if (mode === 'sail' && state !== 'sailing') state = 'sailing';
      const active = mode === 'sail' && state === 'sailing';
      if (bumpT > 0) bumpT -= dt;
      if (active) {
        const throttle = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
        const steer = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
        if (throttle > 0) speed += SAIL.accel * dt;
        else if (throttle < 0) speed += SAIL.reverse * throttle * dt;
        speed -= speed * SAIL.drag * dt;
        speed = clamp(speed, -SAIL.maxReverse, SAIL.maxSpeed);
        if (Math.abs(speed) < 0.02) speed = 0;
        // Giro vivo: muerde incluso casi parado, y se invierte marcha atrás.
        const ratio = Math.min(1, Math.abs(speed) / SAIL.maxSpeed);
        const grip = SAIL.gripMin + (1 - SAIL.gripMin) * ratio;
        heading -= steer * SAIL.turn * grip * dt * (speed < -0.1 ? -1 : 1);
        const fx = -Math.sin(heading), fz = -Math.cos(heading);
        const nx = pos.x + fx * speed * dt;
        const nz = pos.y + fz * speed * dt;
        let bumped = false;
        if (floatable(nx, pos.y)) pos.x = nx; else bumped = true;
        if (floatable(pos.x, nz)) pos.y = nz; else bumped = true;
        if (bumped) { speed *= 0.3; bumpT = 1.1; }
        if (throttle > 0 && Math.abs(speed) > 0.4) {
          oarT += dt;
          if (oarT >= SAIL.oarEvery) { oarT = 0; audio.play('step', 'wood'); }
        } else oarT = SAIL.oarEvery * 0.6;
      }
      if (!frozen) {
        const before = hullY;
        applyTransform(t);
        // Al descongelar, el casco alcanza la ola poco a poco en vez de saltar
        if (resumed) { settle = before - hullY; resumed = false; }
        settle *= Math.exp(-3 * dt);
        hullY += settle;
        boat.position.y = hullY;
      }
      if (lamp) lamp.material.emissiveIntensity = unlocked ? lampLevel * 0.85 : 0;
    },
  };
}
~~~~

## src\cinema.js

~~~~js
import * as THREE from 'three';

// ---------- Cinemáticas ----------
// Dos trabajos cortos y nada más: mover la cámara entre dos poses (sentarse y
// levantarse, con barras de cine) y un fundido a negro (dormir). Mientras hay
// un trabajo en marcha, main congela el reloj y la entrada: no se puede pescar
// ni andar a mitad de una transición.

const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

export function createCinema({ camera, ui }) {
  let job = null;
  const fromP = new THREE.Vector3();
  const toP = new THREE.Vector3();
  const fromQ = new THREE.Quaternion();
  const toQ = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  return {
    get busy() { return job !== null; },
    move({ pos, pitch = 0, yaw = 0, dur = 2.2, lift = 0.2, onDone }) {
      fromP.copy(camera.position);
      fromQ.copy(camera.quaternion);
      toP.set(pos.x, pos.y, pos.z);
      euler.set(pitch, yaw, 0);
      toQ.setFromEuler(euler);
      job = { type: 'move', t: 0, dur, lift, onDone };
      ui.setCine(true);
    },
    fade({ onBlack, onDone }) {
      job = { type: 'fade', t: 0, out: 0.8, hold: 0.7, in: 0.9, black: false, onBlack, onDone };
    },
    update(dt) {
      if (!job) return;
      job.t += dt;
      if (job.type === 'move') {
        const k = smoother(Math.min(1, job.t / job.dur));
        camera.position.lerpVectors(fromP, toP, k);
        camera.position.y += Math.sin(k * Math.PI) * job.lift;
        camera.quaternion.slerpQuaternions(fromQ, toQ, k);
        if (job.t >= job.dur) {
          camera.position.copy(toP);
          camera.quaternion.copy(toQ);
          const done = job.onDone;
          job = null;
          ui.setCine(false);
          done?.();
        }
      } else {
        const { out, hold, in: fadeIn } = job;
        let a;
        if (job.t < out) a = smoother(job.t / out);
        else if (job.t < out + hold) {
          a = 1;
          if (!job.black) { job.black = true; job.onBlack?.(); }
        } else a = 1 - smoother(Math.min(1, (job.t - out - hold) / fadeIn));
        ui.setFade(a);
        if (job.t >= out + hold + fadeIn) {
          const done = job.onDone;
          job = null;
          ui.setFade(0);
          done?.();
        }
      }
    },
  };
}
~~~~

## src\config.js

~~~~js
// ---------- Calidad ----------
export const QUALITY = {
  low:    { label: 'Baja',  pixelRatio: 1,    waterSeg: 72,  droplets: 32 },
  medium: { label: 'Media', pixelRatio: 1.25, waterSeg: 96,  droplets: 48 },
  high:   { label: 'Alta',  pixelRatio: 1.5,  waterSeg: 128, droplets: 64 },
};
export const DEFAULT_QUALITY = 'medium';

// Resolución adaptable: ventana de muestreo, pasos y esperas
export const RENDER = {
  windowMs: 500,      // ventana de muestreo fija (independiente de Hz)
  minScale: 0.6,
  stepDown: 0.12,
  stepUp: 0.06,
  coolDown: 2.0,
  coolUp: 5.0,
};

// ---------- Olas ----------
export const WAVES = [
  { dir: [0.92, 0.39],  freq: 0.35, speed: 0.9,  amp: 0.16 },
  { dir: [-0.51, 0.86], freq: 0.62, speed: 1.25, amp: 0.10 },
  { dir: [0.28, -0.96], freq: 1.15, speed: 1.7,  amp: 0.055 },
];
export function waveHeight(x, z, t) {
  let h = 0;
  for (const w of WAVES) {
    h += Math.sin((x * w.dir[0] + z * w.dir[1]) * w.freq + t * w.speed) * w.amp;
  }
  return h;
}

// ---------- Tiempo ----------
export const TIME = {
  startHour: 18.0,
  speeds: { pause: 0, normal: 24 / 300, fast: 24 / 150 },
  defaultSpeed: 'normal',
  beamPeriod: 8,
};

// ---------- Mundo ----------
export const WORLD = {
  eye: 1.62, radius: 0.32, walkSpeed: 3.4, runSpeed: 5.6, waterMin: 0.16,
  seat:  { x: 0.45, y: 2.0, z: 9.2, pitch: -0.05, yaw: 0 },
  stand: { x: 0.82, y: 0.61, z: 10.35, yaw: Math.PI },
  spawn: { x: 3.2, y: 1.2, z: 22.1, yaw: 0, pitch: -0.02 },
  chair: { x: 0.45, z: 9.2, r: 1.8 },
  bed:   { x: 4.55, z: 23.0, r: 1.6 },
  dawn: 5.5,
  mooring: { x: 2.6, z: 7.0, heading: 0, r: 2.7, sailR: 4.2 },
  pierReturn: { x: 0.82, y: 0.61, z: 8.2, yaw: Math.PI },
  seaSpot: { x: 10, z: -52, r: 7 },
  boatSeat: { dx: 0, dy: 1.02, dz: 0.16, pitch: -0.07 },
};
export const LANE = [
  { x: WORLD.mooring.x, z: WORLD.mooring.z },
  { x: 15, z: -20 },
  { x: WORLD.seaSpot.x, z: WORLD.seaSpot.z },
];
export const SAIL = {
  accel: 3.6, reverse: 1.8, drag: 0.8,
  maxSpeed: 7.6, maxReverse: 2.6,
  turn: 1.7, gripMin: 0.6,
  hull: 0.85, minDepth: -0.05,
  laneHalf: 9, bounds: 120, oarEvery: 0.9,
};
export const CINE_MODES = new Set(['sit', 'stand', 'sleep', 'board', 'disembark', 'sitBoat', 'standBoat']);

// ---------- Ventanas del día ----------
export const WINDOWS = {
  alba:      { label: 'Alba',       icon: '🌅', from: 5,    to: 8,    color: '#ffb347' },
  dia:       { label: 'Día',        icon: '☀️', from: 8,    to: 17,   color: '#ffd54a' },
  tarde:     { label: 'Atardecer',  icon: '🌇', from: 17,   to: 20.5, color: '#ff8a5c' },
  noche:     { label: 'Noche',      icon: '🌙', from: 20.5, to: 5,    color: '#5fd0ff' },
  madrugada: { label: 'Madrugada',  icon: '🌌', from: 23,   to: 3.5,  color: '#a878ff' },
};
export function inWindow(hour, w) {
  if (!w) return true;
  const h = ((hour % 24) + 24) % 24;
  return w.from <= w.to ? (h >= w.from && h < w.to) : (h >= w.from || h < w.to);
}
export function windowOf(key) { return key ? WINDOWS[key] ?? null : null; }

// ---------- Zonas ----------
export const ZONES = [
  { id: 'orilla', name: 'La Orilla', short: 'Orilla', icon: '🏖',
    color: '#3ee6a8', accent: '#ffb347', spot: 'chair', reach: 18,
    tag: 'Aguas quietas', desc: 'Desde la silla del muelle · techo 18 m',
    mood: 'Arena, roca y sombra de pinos. Aquí mandan el pan y la lombriz, y las piezas son pequeñas pero constantes.' },
  { id: 'medio', name: 'Mar Abierto', short: 'Mar', icon: '🌊',
    color: '#5fd0ff', accent: '#3ee6a8', spot: 'boat', reach: 34,
    tag: 'Corriente y fondo', desc: 'Solo con la barca, en la zona de pesca · techo 34 m',
    mood: 'Agua azul profunda sobre cien metros de fondo. Aquí mandan la gamba, la sardina y los señuelos.' },
  { id: 'abismo', name: 'El Abismo', short: 'Abismo', icon: '🕳',
    color: '#e05fd0', accent: '#a878ff', spot: null, reach: 34, soon: true,
    tag: 'Próximamente', desc: 'Se abrirá en la próxima actualización',
    mood: 'El fondo negro, donde el agua ya no devuelve la luz. Ahí espera el Rey de la Marea.' },
];
export const zoneById = (id) => ZONES.find((z) => z.id === id) ?? ZONES[0];

// ---------- Lanzamiento ----------
export const CAST = {
  gravity: 9.8,
  angle: (33 * Math.PI) / 180,
  minSpeed: 7,
  chargeTime: 1.15,
  biteWindow: 1.05,
  deepWaitBonus: 1.0,
};

// ---------- Aparejos ----------
export const RIGS = [
  { id: 'fondo', name: 'Fondo', icon: '🪨', key: '1',
    desc: 'Plomo y cebo en el lecho. Clava solo cuando la veleta se hunda de verdad.',
    guide: {
      como: 'Lanza y deja que el plomo baje el cebo hasta el lecho. En el agua verás una veleta oscura que flota muy baja: es tu único aviso.',
      senal: 'Los peces dan toquecitos: la veleta tiembla suavemente. Cuando pican DE VERDAD, la veleta se hunde del todo.',
      consejo: 'Aguanta los temblores. Si clavas en un toque falso, espantas al pez. Espera el hundimiento y entonces clava.',
      peces: 'Los que viven en el lecho: platija, herrera, congrio, raya, calamar, morena…'
    } },
  { id: 'bolla', name: 'Bolla', icon: '🔴', key: '2',
    desc: 'Corcho flotando. Cuando se hunda, clava.',
    guide: {
      como: 'Lanza y vigila el corcho rojo y blanco flotando sobre la ola. Es el aparejo de toda la vida.',
      senal: 'El corcho da toquecitos falsos y se hunde del todo cuando el pez se lo lleva.',
      consejo: 'Clava en cuanto el corcho se hunda con decisión. Si dudas, el pez lo suelta.',
      peces: 'Media agua y superficie: anchoa, sargo, lubina, dorada, jurel, pargo…'
    } },
  { id: 'senuelo', name: 'Señuelo', icon: '🥄', key: '3',
    desc: 'Vista cenital: mueve la cucharilla, acércala a las sombras y sacude.',
    guide: {
      como: 'Lanza y la cámara sube a una vista casi cenital de la zona. El puntero mueve la cucharilla por el agua; las sombras de los peces deambulan.',
      senal: 'Si te acercas MOVIDO a una sombra, se interesa y la barra sube. Un clic sacude el señuelo y dispara el interés.',
      consejo: 'Nada cerca de una sombra, sacude con clic, y cuando se lance a por él la cámara vuelve: clava rápido.',
      peces: 'Depredadores y cazadores: aguja, espetón, barracuda, pez vela, marlín, tiburón…'
    } },
];
export const rigById = (id) => RIGS.find((r) => r.id === id) ?? RIGS[1];

// ---------- Equipo ----------
// maxDist: alcance real de cada caña. Este es el único sitio donde se define.
export const RODS = [
  { level: 1, name: 'Caña de bambú',      maxDist: 15, price: 0 },
  { level: 2, name: 'Caña de fibra',      maxDist: 24, price: 100 },
  { level: 3, name: 'Caña de carbono',    maxDist: 27, price: 340 },
  { level: 4, name: 'Caña de grafito',    maxDist: 29, price: 700 },
  { level: 5, name: 'Caña compuesta',     maxDist: 32, price: 1400 },
  { level: 6, name: 'Caña del farero',    maxDist: 34, price: 2600 },
];
export const REELS = [
  { level: 1, name: 'Carrete de madera',  freno: 1.00, recobrado: 1.00, price: 0 },
  { level: 2, name: 'Carrete de latón',   freno: 1.25, recobrado: 1.20, price: 90 },
  { level: 3, name: 'Carrete sellado',    freno: 1.55, recobrado: 1.45, price: 300 },
  { level: 4, name: 'Carrete de bronce',  freno: 1.90, recobrado: 1.75, price: 650 },
  { level: 5, name: 'Carrete blindado',   freno: 2.25, recobrado: 2.05, price: 1350 },
  { level: 6, name: 'Carrete del farero', freno: 2.65, recobrado: 2.40, price: 2600 },
];
export const LINES = [
  { level: 1, name: 'Sedal viejo',       capacity: 0.85, price: 0 },
  { level: 2, name: 'Sedal trenzado',    capacity: 1.20, price: 80 },
  { level: 3, name: 'Sedal reforzado',   capacity: 1.60, price: 260 },
  { level: 4, name: 'Sedal de nailon',   capacity: 2.10, price: 600 },
  { level: 5, name: 'Sedal de acero',    capacity: 2.55, price: 1250 },
  { level: 6, name: 'Sedal del abismo',  capacity: 3.10, price: 2400 },
];
export const MAR_TIER = 4;

// ---------- Cebos ----------
export const BAITS = [
  { id: 'pan',        name: 'Pan',              icon: '🍞', cost: 0,  reqRod: 1, biteMul: 1.00, rareMul: 1.0, rigs: ['bolla'],
    favours: ['anchoa', 'sargo', 'sardina', 'caballa', 'mujol', 'chopa'],
    desc: 'Gratis y siempre disponible. Lo básico de la orilla.' },
  { id: 'lombriz',    name: 'Lombriz',          icon: '🪱', cost: 3,  reqRod: 1, biteMul: 0.82, rareMul: 1.4, rigs: ['bolla', 'fondo'],
    favours: ['lubina', 'platija', 'escorpion', 'faneca', 'boga', 'herrera', 'doncella'],
    desc: 'El clásico de la cala. Con ella se cierra casi toda la orilla.' },
  { id: 'mejillon',   name: 'Mejillón',         icon: '🐚', cost: 4,  reqRod: 1, biteMul: 0.90, rareMul: 1.2, rigs: ['fondo'],
    favours: ['salmonete', 'faneca', 'herrera'],
    desc: 'Carne de roca para los que hozcan en el lecho.' },
  { id: 'cangrejo',   name: 'Cangrejo',         icon: '🦀', cost: 7,  reqRod: 2, biteMul: 0.85, rareMul: 1.5, rigs: ['fondo'],
    favours: ['platija', 'corvina', 'escorpion', 'raya'],
    desc: 'Caparazón duro: los planos y las rayas no se resisten.' },
  { id: 'gamba',      name: 'Gamba',            icon: '🦐', cost: 10, reqRod: 2, biteMul: 0.75, rareMul: 1.9, rigs: ['bolla', 'fondo'],
    favours: ['congrio', 'jurel', 'dorada', 'pampano', 'breca', 'besugo', 'chicharro', 'pargo', 'sama', 'gallineta'],
    desc: 'La llave de los medianos del mar abierto.' },
  { id: 'sardina',    name: 'Trozo de sardina', icon: '🐟', cost: 8,  reqRod: 2, biteMul: 0.80, rareMul: 1.7, rigs: ['fondo'],
    favours: ['congrio', 'corvina', 'pezarana', 'raya', 'bacalao', 'alfonsino', 'morena', 'gatuzo'],
    desc: 'Sangre y escama: lo que huele en el fondo atrae a los grandes.' },
  { id: 'cucharilla', name: 'Cucharilla',       icon: '🥄', cost: 9,  reqRod: 2, biteMul: 0.70, rareMul: 1.8, rigs: ['senuelo'],
    favours: ['melva', 'lampuga', 'aguja', 'sierra', 'pejerrey', 'ballesta', 'palometa', 'anjova', 'espoton'],
    desc: 'Brilla y vibra al moverla. Los cazadores la confunden con presa.' },
  { id: 'vinilo',     name: 'Pez vinilo',       icon: '🪝', cost: 14, reqRod: 3, biteMul: 0.65, rareMul: 2.2, rigs: ['senuelo'],
    favours: ['barracuda', 'serviola', 'bonito', 'atun', 'espoton', 'denton'],
    desc: 'Imita un pez herido. Irresistible para los depredadores.' },
  { id: 'popper',     name: 'Popper',           icon: '🐦', cost: 16, reqRod: 3, biteMul: 0.60, rareMul: 2.4, rigs: ['senuelo'],
    favours: ['pezvuelo', 'pezvela', 'lampuga'],
    desc: 'Golpea la superficie y escupe agua. Solo lo atacan los que cazan arriba.' },
  { id: 'luminoso',   name: 'Señuelo luminoso', icon: '💡', cost: 20, reqRod: 3, biteMul: 0.60, rareMul: 2.6, rigs: ['senuelo', 'fondo'],
    favours: ['calamar', 'emperador', 'rape', 'pezluna', 'sable', 'granadero', 'pezdragon', 'quimera', 'gatuzo'],
    legend: true,
    desc: 'Brilla en la oscuridad. El único que llama a los peces del fondo… y al Rey.' },
];
export const RARITY_BIAS = { comun: 0, poco: 0.5, raro: 1, muyraro: 1.4, legendario: 1.6 };
export const RARITY_ORDER = ['comun', 'poco', 'raro', 'muyraro', 'legendario'];
export const FAVOUR_MULT = 1.8;
export const NEW_SPECIES_BONUS = 2;
export const COLLECTION_PITY = 2.2;

// ---------- La leyenda ----------
export const LEGEND = {
  rod: 4, line: 4, bait: 'luminoso', zone: 'abismo',
  allSpecies: true, stages: 3, stageAt: [0.34, 0.68],
};

// ---------- Lucha ----------
export const FIGHT = {
  startProgress: 0.24,
  startTension: 0.10,
  reelProgress: 0.29,
  reelProgressPull: 0.12,
  tensionRest: 0.18,
  tensionPull: 0.46,
  relax: 0.58,
  drainRest: 0.014,
  drainPull: 0.07,
  pullMin: 1.1, pullMax: 2.0,
  restMin: 1.0, restMax: 1.7,
  baseCapacity: 0.85,
  overloadPenalty: 1.2,
  lineRelaxBonus: 0.22,
  rodReelBonus: 0.08,
  frenoTension: 0.5,
  frenoRelax: 0.4,
  recobradoProgress: 0.5,
  gatePerLevel: 0.22,
  rig: {
    fondo:   { pullMul: 1.5, restMul: 1.2, tensionMul: 1.25, jump: false },
    bolla:   { pullMul: 0.8, restMul: 0.8, tensionMul: 1.0,  jump: false },
    senuelo: { pullMul: 1.15, restMul: 0.9, tensionMul: 1.1, jump: true },
  },
  fondo: { fakeWindow: 0.4, biteWindow: 1.4 },
  legend: {
    strength: 1.9,
    restMul: 1.15, pullMul: 0.85, reelMul: 0.95, drainMul: 0.8,
    surgeTension: 0.16, surgeCap: 0.62,
  },
};

// ---------- Rarezas ----------
export const RARITY = {
  comun:      { label: 'Común',      color: '#9fb6c2' },
  poco:       { label: 'Poco común', color: '#5fd0ff' },
  raro:       { label: 'Raro',       color: '#e05fd0' },
  muyraro:    { label: 'Muy raro',   color: '#ff8a5c' },
  legendario: { label: 'Legendario', color: '#ffd54a' },
};

// ---------- Especies ----------
export const SPECIES = [
  // ===== LA ORILLA (24) =====
  { id: 'anchoa', name: 'Anchoa', rarity: 'comun', window: null, baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x9fc4d8, belly: 0xe8f2f6, fin: 0x6f92a8, len: 0.90, height: 0.30, width: 0.20, minCm: 8, maxCm: 16, value: 4, density: 8, power: 0.45, zones: { orilla: 52 },
    note: 'Plateada y nerviosa. Va en banco y muerde cualquier cosa que caiga al agua.' },
  { id: 'sargo', name: 'Sargo', rarity: 'comun', window: null, baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0xb8c4c8, belly: 0xeef2f2, fin: 0x7a8a90, len: 1.00, height: 0.45, width: 0.26, minCm: 15, maxCm: 32, value: 8, density: 12, power: 0.60, zones: { orilla: 40 },
    note: 'Rasca las piedras con sus dientes planos. Un trozo de pan le puede más que la prudencia.' },
  { id: 'lubina', name: 'Lubina', rarity: 'comun', window: null, baits: ['pan', 'lombriz', 'gamba'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x7a9a6a, belly: 0xd8e4d0, fin: 0x4a6a4a, len: 1.10, height: 0.40, width: 0.28, minCm: 25, maxCm: 55, value: 14, density: 11, power: 0.70, zones: { orilla: 24 },
    note: 'Caza al acecho entre la espuma de la rompiente.' },
  { id: 'caballa', name: 'Caballa', rarity: 'comun', window: 'dia', baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x3a6a9a, belly: 0xc8dce8, fin: 0x2a4a7a, len: 1.15, height: 0.32, width: 0.24, minCm: 20, maxCm: 42, value: 10, density: 10, power: 0.65, zones: { orilla: 28 },
    note: 'Su lomo rayado se confunde con el reflejo del sol. Solo sube con la luz alta.' },
  { id: 'salmonete', name: 'Salmonete', rarity: 'comun', window: 'alba', baits: ['lombriz', 'mejillon'], rig: 'fondo', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0xd98a6a, belly: 0xf6e0d0, fin: 0xb05a3a, len: 0.95, height: 0.34, width: 0.24, minCm: 12, maxCm: 25, value: 7, density: 10, power: 0.50, zones: { orilla: 32 },
    note: 'Hocica la arena al amanecer con sus barbillas. A mediodía ya no está.' },
  { id: 'sardina', name: 'Sardina', rarity: 'comun', window: null, baits: ['pan'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0xa8d0e0, belly: 0xf2f8fa, fin: 0x7aa0b4, len: 0.85, height: 0.26, width: 0.18, minCm: 10, maxCm: 20, value: 5, density: 7, power: 0.40, zones: { orilla: 46 },
    note: 'Una escama suelta en la mano y ya has pescado tres.' },
  { id: 'boga', name: 'Boga', rarity: 'comun', window: 'dia', baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 2,
    color: 0x9aa88a, belly: 0xe4ecd8, fin: 0x6a7a5a, len: 0.95, height: 0.36, width: 0.24, minCm: 18, maxCm: 35, value: 9, density: 11, power: 0.55, zones: { orilla: 30 },
    note: 'Vegetariana empedernida: pasta el alga de las rocas con una boca de pico.' },
  { id: 'platija', name: 'Platija', rarity: 'poco', window: null, baits: ['lombriz', 'cangrejo'], rig: 'fondo', reqRod: 1, reqReel: 2, reqLine: 1,
    color: 0x9a8a6a, belly: 0xe0d8c0, fin: 0x6a5a3a, len: 0.85, height: 0.22, width: 0.62, minCm: 25, maxCm: 45, value: 18, density: 14, power: 0.70, zones: { orilla: 24 },
    note: 'Plana como una hoja y del color exacto del fondo. Los dos ojos, del mismo lado.' },
  { id: 'faneca', name: 'Faneca', rarity: 'poco', window: 'tarde', baits: ['lombriz', 'mejillon'], rig: 'fondo', reqRod: 1, reqReel: 1, reqLine: 2,
    color: 0xc0a878, belly: 0xf0e6d0, fin: 0x8a7048, len: 0.90, height: 0.40, width: 0.24, minCm: 15, maxCm: 28, value: 16, density: 12, power: 0.65, zones: { orilla: 26 },
    note: 'Se deja ver cuando el sol se pone naranja. Tres barbillas y una mancha negra.' },
  { id: 'aguja', name: 'Pez Aguja', rarity: 'poco', window: 'tarde', baits: ['cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 1,
    color: 0x6a9ab0, belly: 0xdceaf2, fin: 0x3a6a80, len: 1.90, height: 0.20, width: 0.16, minCm: 40, maxCm: 75, value: 20, density: 6, power: 0.90, zones: { orilla: 20 },
    note: 'Una lanza con aletas. Rompe la superficie al atardecer y vuelve a caer como una flecha.' },
  { id: 'corvina', name: 'Corvina', rarity: 'poco', window: 'noche', baits: ['sardina', 'cangrejo'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x8a90a8, belly: 0xdde2ee, fin: 0x5a6078, len: 1.25, height: 0.42, width: 0.26, minCm: 35, maxCm: 70, value: 26, density: 13, power: 0.95, zones: { orilla: 18 },
    note: 'Tamborilea de noche: el farero dice que se la oye desde el muelle antes de verla.' },
  { id: 'escorpion', name: 'Pez Escorpión', rarity: 'raro', window: 'noche', baits: ['lombriz', 'cangrejo'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0xb04a3a, belly: 0xe8b090, fin: 0x7a2a20, len: 0.80, height: 0.48, width: 0.36, minCm: 15, maxCm: 30, value: 32, density: 16, power: 1.10, zones: { orilla: 14 },
    note: 'Espinas con veneno en el dorsal. Se queda quieto como una piedra.' },
  { id: 'pezarana', name: 'Pez Araña', rarity: 'raro', window: 'madrugada', baits: ['sardina', 'lombriz'], rig: 'fondo', reqRod: 2, reqReel: 3, reqLine: 2,
    color: 0x8a7a5a, belly: 0xd8cca8, fin: 0x5a4a30, len: 0.95, height: 0.38, width: 0.34, minCm: 20, maxCm: 38, value: 38, density: 15, power: 1.05, zones: { orilla: 12 },
    note: 'Se entierra en la arena dejando solo los ojos fuera.' },
  { id: 'raya', name: 'Raya de Clavos', rarity: 'raro', window: 'alba', baits: ['sardina', 'cangrejo'], rig: 'fondo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x9a8a7a, belly: 0xe6dcc8, fin: 0x6a5a4a, len: 1.10, height: 0.18, width: 0.95, minCm: 45, maxCm: 90, value: 42, density: 17, power: 1.15, zones: { orilla: 11 },
    note: 'Alfombra viva con clavos en el lomo. Pesa el doble de lo que parece.' },
  { id: 'mujol', name: 'Mújol', rarity: 'comun', window: 'dia', baits: ['pan', 'lombriz'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x8a9a7a, belly: 0xdde4cc, fin: 0x5a6a4a, len: 1.00, height: 0.42, width: 0.26, minCm: 20, maxCm: 45, value: 11, density: 11, power: 0.60, zones: { orilla: 30 },
    note: 'Labios gruesos y mirada desconfiada. Sorbe el cebo en vez de morderlo.' },
  { id: 'chopa', name: 'Chopa', rarity: 'comun', window: 'tarde', baits: ['pan'], rig: 'bolla', reqRod: 1, reqReel: 1, reqLine: 1,
    color: 0x9a8a6a, belly: 0xe0d8c0, fin: 0x6a5a3a, len: 0.90, height: 0.40, width: 0.24, minCm: 18, maxCm: 35, value: 9, density: 11, power: 0.55, zones: { orilla: 30 },
    note: 'Rayas doradas en el costado. Se pone las botas con la miga de pan.' },
  { id: 'doncella', name: 'Doncella', rarity: 'raro', window: 'dia', baits: ['lombriz', 'gamba'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x4a8a9a, belly: 0xd0e8ee, fin: 0x2a5a6a, len: 0.70, height: 0.30, width: 0.20, minCm: 12, maxCm: 22, value: 30, density: 15, power: 0.60, zones: { orilla: 12 },
    note: 'Azul y naranja como un maquillaje. Cambia de sexo con los años.' },
  { id: 'herrera', name: 'Herrera', rarity: 'comun', window: null, baits: ['lombriz', 'mejillon'], rig: 'fondo', reqRod: 1, reqReel: 1, reqLine: 2,
    color: 0xb0a088, belly: 0xe8e0d0, fin: 0x8a7a5a, len: 0.95, height: 0.34, width: 0.24, minCm: 15, maxCm: 30, value: 10, density: 12, power: 0.60, zones: { orilla: 30 },
    note: 'Plateada con una mancha amarilla en la cola. Muerde fino, hay que clavar suave.' },
  { id: 'pejerrey', name: 'Pejerrey', rarity: 'comun', window: 'alba', baits: ['cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 1, reqLine: 1,
    color: 0x9ab0c0, belly: 0xe4eef4, fin: 0x6a8a9a, len: 1.00, height: 0.30, width: 0.22, minCm: 20, maxCm: 38, value: 12, density: 10, power: 0.60, zones: { orilla: 28 },
    note: 'Lomo verde azulado que brilla al amanecer. Persigue lo que se mueva.' },
  { id: 'ballesta', name: 'Pez Ballesta', rarity: 'poco', window: 'tarde', baits: ['cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 1,
    color: 0x5a6a8a, belly: 0xc8d4e0, fin: 0x3a4a6a, len: 1.10, height: 0.50, width: 0.24, minCm: 25, maxCm: 50, value: 24, density: 12, power: 0.95, zones: { orilla: 20 },
    note: 'Aleta dorsal como un gatillo. Defiende su nido de arena con mordiscos.' },
  { id: 'palometa', name: 'Palometa', rarity: 'poco', window: 'tarde', baits: ['cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 1,
    color: 0x8a9aa8, belly: 0xdce6ee, fin: 0x5a6a78, len: 1.20, height: 0.55, width: 0.26, minCm: 30, maxCm: 60, value: 26, density: 13, power: 0.95, zones: { orilla: 20 },
    note: 'Cuerpo alto y plano, reflejos de espejo. Ataca el señuelo de lado.' },
  { id: 'anjova', name: 'Anjova', rarity: 'poco', window: 'alba', baits: ['cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x5a7a8a, belly: 0xd0dce4, fin: 0x3a5a6a, len: 1.30, height: 0.40, width: 0.26, minCm: 40, maxCm: 75, value: 30, density: 11, power: 1.00, zones: { orilla: 18 },
    note: 'Dientes como cuchillas. Corta el sedal si no llevas un buen bajo.' },
  { id: 'espoton', name: 'Espetón', rarity: 'raro', window: 'tarde', baits: ['cucharilla', 'vinilo'], rig: 'senuelo', reqRod: 2, reqReel: 3, reqLine: 2,
    color: 0x7a8a9a, belly: 0xd8e0e8, fin: 0x4a5a6a, len: 1.60, height: 0.26, width: 0.20, minCm: 50, maxCm: 95, value: 40, density: 8, power: 1.15, zones: { orilla: 14 },
    note: 'Primo menor de la barracuda, cazador en aguas someras.' },
  { id: 'denton', name: 'Dentón', rarity: 'raro', window: 'noche', baits: ['vinilo'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 2,
    color: 0x8a7a9a, belly: 0xdccce0, fin: 0x5a4a6a, len: 1.10, height: 0.50, width: 0.30, minCm: 35, maxCm: 70, value: 44, density: 10, power: 1.10, zones: { orilla: 12 },
    note: 'Pariente del pargo, sale a cazar de noche con la dentellada más dura de la orilla.' },
  // ===== MAR ABIERTO (24) =====
  { id: 'melva', name: 'Melva', rarity: 'comun', window: null, baits: ['cucharilla', 'vinilo'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x5a7a9a, belly: 0xd0dfe8, fin: 0x2a4a6a, len: 1.10, height: 0.36, width: 0.26, minCm: 30, maxCm: 55, value: 16, density: 11, power: 0.75, zones: { medio: 36 },
    note: 'Prima pequeña del bonito. Cruza el canal en grupos apretados.' },
  { id: 'lampuga', name: 'Lampuga', rarity: 'comun', window: null, baits: ['cucharilla', 'popper'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x3ab0a0, belly: 0xd8f0e8, fin: 0xf2c14e, len: 1.20, height: 0.42, width: 0.26, minCm: 50, maxCm: 95, value: 34, density: 12, power: 0.95, zones: { medio: 28 },
    note: 'Verde eléctrico y oro. Al sacarla del agua pierde el color en segundos.' },
  { id: 'jurel', name: 'Jurel', rarity: 'poco', window: 'noche', baits: ['gamba', 'lombriz'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x6a8aa8, belly: 0xd8e4ee, fin: 0x3a5a78, len: 1.05, height: 0.38, width: 0.26, minCm: 25, maxCm: 48, value: 18, density: 11, power: 0.80, zones: { medio: 26 },
    note: 'Escudetes duros como uñas junto a la cola. De noche sube a la luz del farol.' },
  { id: 'pezvuelo', name: 'Pez Volador', rarity: 'poco', window: 'alba', baits: ['popper', 'cucharilla'], rig: 'senuelo', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x7ab0d8, belly: 0xe8f4fa, fin: 0x3a7aa0, len: 0.85, height: 0.28, width: 0.44, minCm: 18, maxCm: 32, value: 22, density: 9, power: 0.60, zones: { medio: 24 },
    note: 'Abre las pectorales como alas y planea treinta metros.' },
  { id: 'dorada', name: 'Dorada', rarity: 'poco', window: 'dia', baits: ['gamba'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0xd8b84a, belly: 0xf4e8c0, fin: 0xa8842a, len: 1.00, height: 0.50, width: 0.28, minCm: 30, maxCm: 58, value: 24, density: 13, power: 0.85, zones: { medio: 22 },
    note: 'La banda de oro entre los ojos se le marca con los años.' },
  { id: 'bonito', name: 'Bonito', rarity: 'poco', window: 'alba', baits: ['popper', 'vinilo'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 2,
    color: 0x4a6a8a, belly: 0xd0dce8, fin: 0x2a3a5a, len: 1.15, height: 0.44, width: 0.30, minCm: 45, maxCm: 80, value: 28, density: 13, power: 0.95, zones: { medio: 22 },
    note: 'Torpedo de músculo caliente. Corre más que la barca.' },
  { id: 'congrio', name: 'Congrio', rarity: 'poco', window: 'noche', baits: ['sardina', 'gamba'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 3,
    color: 0x4a5a3a, belly: 0x9aa87a, fin: 0x3a4a2a, len: 1.60, height: 0.26, width: 0.22, minCm: 50, maxCm: 95, value: 30, density: 6, power: 0.95, zones: { medio: 16 },
    note: 'Serpiente con dientes que vive en un agujero.' },
  { id: 'calamar', name: 'Calamar', rarity: 'poco', window: 'noche', baits: ['luminoso', 'sardina'], rig: 'fondo', reqRod: 3, reqReel: 2, reqLine: 3,
    color: 0xd88a9a, belly: 0xf8dce4, fin: 0xa04a6a, len: 1.30, height: 0.30, width: 0.30, minCm: 25, maxCm: 50, value: 30, density: 10, power: 0.80, zones: { medio: 20 },
    note: 'Le atrae el brillo, aunque tampoco perdona la sardina. Cambia de color mientras lo subes.' },
  { id: 'bacalao', name: 'Bacalao', rarity: 'poco', window: 'madrugada', baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x7a8a6a, belly: 0xdde4c8, fin: 0x4a5a3a, len: 1.30, height: 0.40, width: 0.28, minCm: 50, maxCm: 100, value: 48, density: 14, power: 1.00, zones: { medio: 18 },
    note: 'Barba corta y boca enorme. Sube del fondo frío en plena madrugada.' },
  { id: 'sierra', name: 'Pez Sierra', rarity: 'raro', window: 'tarde', baits: ['vinilo', 'cucharilla'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x8a9aa8, belly: 0xdce6ee, fin: 0x4a5a68, len: 1.70, height: 0.28, width: 0.22, minCm: 60, maxCm: 110, value: 45, density: 9, power: 1.15, zones: { medio: 16 },
    note: 'Un serrucho de hueso por hocico.' },
  { id: 'barracuda', name: 'Barracuda', rarity: 'raro', window: 'dia', baits: ['vinilo', 'popper'], rig: 'senuelo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x6a7a8a, belly: 0xd0d8e0, fin: 0x3a4a5a, len: 1.80, height: 0.24, width: 0.20, minCm: 70, maxCm: 130, value: 52, density: 8, power: 1.20, zones: { medio: 14 },
    note: 'Se queda inmóvil mirándote. Ataca una sola vez, más rápido de lo que puedes soltar.' },
  { id: 'serviola', name: 'Serviola', rarity: 'raro', window: 'madrugada', baits: ['vinilo', 'luminoso'], rig: 'senuelo', reqRod: 4, reqReel: 4, reqLine: 3,
    color: 0x5a8a7a, belly: 0xd0e8dc, fin: 0x2a5a4a, len: 1.50, height: 0.46, width: 0.30, minCm: 90, maxCm: 150, value: 68, density: 13, power: 1.25, zones: { medio: 12 },
    note: 'Cola amarilla y una franja oscura del ojo a la aleta.' },
  { id: 'emperador', name: 'Pez Remo', rarity: 'raro', window: 'noche', baits: ['luminoso', 'sardina'], rig: 'fondo', reqRod: 4, reqReel: 3, reqLine: 4,
    color: 0x4a4a6a, belly: 0xc0c0d8, fin: 0xb03a4a, len: 1.85, height: 0.30, width: 0.20, minCm: 120, maxCm: 220, value: 105, density: 10, power: 1.30, zones: { medio: 10 },
    note: 'Cresta roja y cuerpo de cinta plateada.' },
  { id: 'pezvela', name: 'Pez Vela', rarity: 'muyraro', window: 'dia', baits: ['popper', 'luminoso'], rig: 'senuelo', reqRod: 5, reqReel: 5, reqLine: 4,
    color: 0x2a5a9a, belly: 0xc8dce8, fin: 0x3a7ac0, len: 2.00, height: 0.36, width: 0.22, minCm: 140, maxCm: 240, value: 130, density: 12, power: 1.35, zones: { medio: 8 },
    note: 'Levanta una aleta como una vela azul. Salta tres veces seguidas.' },
  { id: 'pampano', name: 'Pámpano', rarity: 'poco', window: 'dia', baits: ['gamba'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x7a9ab0, belly: 0xd8e4ee, fin: 0x4a6a80, len: 1.20, height: 0.50, width: 0.28, minCm: 40, maxCm: 80, value: 32, density: 12, power: 1.00, zones: { medio: 22 },
    note: 'Plateado y alto, nada con un balanceo elegante.' },
  { id: 'breca', name: 'Breca', rarity: 'comun', window: 'noche', baits: ['gamba', 'lombriz'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0xb08a8a, belly: 0xe8d8d0, fin: 0x8a5a5a, len: 0.90, height: 0.45, width: 0.26, minCm: 20, maxCm: 40, value: 15, density: 12, power: 0.70, zones: { medio: 30 },
    note: 'Rosada y de ojos grandes, sube de noche a por la gamba.' },
  { id: 'besugo', name: 'Besugo', rarity: 'poco', window: 'noche', baits: ['gamba', 'lombriz'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 3,
    color: 0xc0a0a0, belly: 0xece0d8, fin: 0x9a7a7a, len: 1.00, height: 0.50, width: 0.30, minCm: 25, maxCm: 50, value: 28, density: 12, power: 0.90, zones: { medio: 24 },
    note: 'Una mancha negra en el costado y la boca fruncida del que sabe lo que quiere.' },
  { id: 'chicharro', name: 'Chicharro', rarity: 'comun', window: 'noche', baits: ['gamba'], rig: 'bolla', reqRod: 2, reqReel: 2, reqLine: 2,
    color: 0x6a8a9a, belly: 0xd0dce4, fin: 0x4a6a7a, len: 1.20, height: 0.42, width: 0.28, minCm: 30, maxCm: 60, value: 18, density: 13, power: 0.85, zones: { medio: 30 },
    note: 'El hermano mayor del jurel. Pelea dando cabezazos.' },
  { id: 'pargo', name: 'Pargo', rarity: 'raro', window: 'noche', baits: ['gamba'], rig: 'bolla', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0xc08a6a, belly: 0xeccdb8, fin: 0x9a6a4a, len: 1.20, height: 0.55, width: 0.32, minCm: 40, maxCm: 90, value: 58, density: 9, power: 1.15, zones: { medio: 16 },
    note: 'Rojo como el coral y con la fuerza de una roca.' },
  { id: 'sama', name: 'Samá', rarity: 'raro', window: 'tarde', baits: ['gamba'], rig: 'bolla', reqRod: 3, reqReel: 3, reqLine: 2,
    color: 0xa08ab0, belly: 0xe0d0e4, fin: 0x7a5a8a, len: 1.10, height: 0.50, width: 0.30, minCm: 35, maxCm: 75, value: 54, density: 9, power: 1.10, zones: { medio: 14 },
    note: 'Rosada con reflejos violeta, muy desconfiada al atardecer.' },
  { id: 'gallineta', name: 'Gallineta', rarity: 'comun', window: 'tarde', baits: ['gamba', 'sardina'], rig: 'fondo', reqRod: 2, reqReel: 2, reqLine: 3,
    color: 0xb05a4a, belly: 0xe8b090, fin: 0x8a3a2a, len: 0.90, height: 0.45, width: 0.36, minCm: 20, maxCm: 40, value: 16, density: 12, power: 0.70, zones: { medio: 26 },
    note: 'Roja y fea, vive entre las piedras del fondo.' },
  { id: 'alfonsino', name: 'Alfonsino', rarity: 'poco', window: 'noche', baits: ['sardina'], rig: 'fondo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0xc04a5a, belly: 0xecb0a8, fin: 0x9a2a3a, len: 1.00, height: 0.50, width: 0.30, minCm: 30, maxCm: 60, value: 40, density: 10, power: 1.00, zones: { medio: 18 },
    note: 'Rojo intenso y ojos enormes, vive donde no llega la luz.' },
  { id: 'morena', name: 'Morena', rarity: 'raro', window: 'noche', baits: ['sardina'], rig: 'fondo', reqRod: 3, reqReel: 3, reqLine: 3,
    color: 0x4a4a3a, belly: 0x9a9a7a, fin: 0x2a2a1a, len: 1.60, height: 0.26, width: 0.22, minCm: 60, maxCm: 120, value: 55, density: 7, power: 1.25, zones: { medio: 14 },
    note: 'Serpiente moteada que muerde desde su agujero.' },
  { id: 'gatuzo', name: 'Gatuzo', rarity: 'poco', window: 'madrugada', baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 3, reqReel: 2, reqLine: 3,
    color: 0x7a8a8a, belly: 0xd0d8d8, fin: 0x5a6a6a, len: 1.10, height: 0.34, width: 0.26, minCm: 40, maxCm: 80, value: 38, density: 10, power: 1.00, zones: { medio: 18 },
    note: 'Un tiburón pequeño y manso, de piel rasposa.' },
  // ===== EL ABISMO (próximamente) =====
  { id: 'abadejo', name: 'Abadejo', rarity: 'comun', window: null, baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 4, reqReel: 3, reqLine: 4,
    color: 0x7a8a7a, belly: 0xd8e0d0, fin: 0x4a5a4a, len: 1.20, height: 0.42, width: 0.28, minCm: 50, maxCm: 90, value: 38, density: 12, power: 0.90, zones: { abismo: 30 },
    note: 'El pan del fondo: nunca falta donde no llega la luz.' },
  { id: 'granadero', name: 'Granadero', rarity: 'poco', window: null, baits: ['luminoso'], rig: 'fondo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x6a6a8a, belly: 0xc8c8e0, fin: 0x3a3a5a, len: 1.40, height: 0.34, width: 0.24, minCm: 30, maxCm: 60, value: 42, density: 10, power: 0.85, zones: { abismo: 22 },
    note: 'Cola de rata y ojos enormes para poca luz.' },
  { id: 'atun', name: 'Atún', rarity: 'poco', window: 'dia', baits: ['vinilo', 'luminoso'], rig: 'senuelo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x2a4a7a, belly: 0xc8d4e0, fin: 0xf2c14e, len: 1.30, height: 0.45, width: 0.30, minCm: 80, maxCm: 160, value: 70, density: 14, power: 1.15, zones: { abismo: 26 },
    note: 'Sangre caliente en un pez. No para de nadar ni cuando duerme.' },
  { id: 'mero', name: 'Mero', rarity: 'raro', window: 'noche', baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x6a4a3a, belly: 0xb89a7a, fin: 0x4a3226, len: 1.10, height: 0.55, width: 0.34, minCm: 60, maxCm: 125, value: 60, density: 16, power: 1.20, zones: { abismo: 18 },
    note: 'Dueño de la cueva. Se traga el anzuelo y se mete dentro a la fuerza.' },
  { id: 'rape', name: 'Rape', rarity: 'raro', window: 'noche', baits: ['luminoso'], rig: 'fondo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x5a4a5a, belly: 0xa89a9a, fin: 0x3a2e3a, len: 0.95, height: 0.50, width: 0.40, minCm: 40, maxCm: 85, value: 55, density: 12, power: 1.05, zones: { abismo: 16 },
    note: 'Boca más ancha que el cuerpo, y una caña propia con cebo luminoso.' },
  { id: 'sable', name: 'Pez Sable', rarity: 'raro', window: 'noche', baits: ['luminoso'], rig: 'senuelo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x2a3a5a, belly: 0xb8c8d8, fin: 0x1a2a44, len: 1.75, height: 0.26, width: 0.20, minCm: 90, maxCm: 170, value: 85, density: 9, power: 1.22, zones: { abismo: 16 },
    note: 'Una hoja de acero vertical que sube del negro a media agua.' },
  { id: 'quimera', name: 'Quimera', rarity: 'raro', window: 'madrugada', baits: ['luminoso'], rig: 'fondo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x8a8aa0, belly: 0xd8d8e8, fin: 0x5a5a70, len: 1.30, height: 0.40, width: 0.28, minCm: 60, maxCm: 110, value: 95, density: 11, power: 1.15, zones: { abismo: 12 },
    note: 'Cartílago antiguo, ojos de cristal y una costura cosida en el hocico.' },
  { id: 'pezdragon', name: 'Pez Dragón', rarity: 'muyraro', window: 'noche', baits: ['luminoso'], rig: 'fondo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x2a1a3a, belly: 0x8a6a9a, fin: 0xf2c14e, len: 0.90, height: 0.34, width: 0.26, minCm: 20, maxCm: 45, value: 110, density: 12, power: 1.10, zones: { abismo: 8 },
    note: 'Negro absoluto con un farolillo propio.' },
  { id: 'pezluna', name: 'Pez Luna', rarity: 'muyraro', window: null, baits: ['luminoso'], rig: 'fondo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x8aa8b8, belly: 0xd8e8ee, fin: 0x6a8898, len: 0.85, height: 0.80, width: 0.30, minCm: 100, maxCm: 190, value: 120, density: 20, power: 1.30, zones: { abismo: 9 },
    note: 'Un disco sin cola que toma el sol de lado en la superficie.' },
  { id: 'marlin', name: 'Marlín', rarity: 'muyraro', window: 'dia', baits: ['luminoso'], rig: 'senuelo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x2a5a9a, belly: 0xc8dce8, fin: 0x1a3a6a, len: 2.00, height: 0.34, width: 0.24, minCm: 150, maxCm: 280, value: 150, density: 12, power: 1.40, zones: { abismo: 7 },
    note: 'Pica de lanza y dorsal azul. Cambia de color cuando se enfada.' },
  { id: 'tiburon', name: 'Tiburón Azul', rarity: 'muyraro', window: 'madrugada', baits: ['luminoso'], rig: 'senuelo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0x4a6a8a, belly: 0xd0dce4, fin: 0x2a4a6a, len: 2.10, height: 0.44, width: 0.32, minCm: 180, maxCm: 320, value: 180, density: 14, power: 1.45, zones: { abismo: 6 },
    note: 'Índigo por arriba, blanco por abajo. Aparece sin ruido.' },
  // ===== LA LEYENDA (próximamente) =====
  { id: 'rey', name: 'Rey de la Marea', rarity: 'legendario', window: 'noche', baits: ['luminoso'], rig: 'senuelo', reqRod: 4, reqReel: 4, reqLine: 4,
    color: 0xffd54a, belly: 0xfff0c0, fin: 0xff9a3c, len: 1.50, height: 0.55, width: 0.32, minCm: 200, maxCm: 260, value: 500, density: 18, power: 1.9, zones: {}, legend: true,
    note: 'Cuarenta años sin salir del agua. El farero dice que sigue ahí abajo.' },
];
export function speciesZone(sp) {
  if ((sp.zones?.orilla ?? 0) > 0) return 'orilla';
  if ((sp.zones?.medio ?? 0) > 0) return 'medio';
  return 'abismo';
}
export function isAvailable(sp) {
  return !sp.legend && !zoneById(speciesZone(sp)).soon;
}
export const SHORE_SPECIES = SPECIES.filter((s) => speciesZone(s) === 'orilla').length;
export const SEA_SPECIES = SPECIES.filter((s) => speciesZone(s) === 'medio').length;
export const AVAILABLE_SPECIES = SPECIES.filter(isAvailable).length;
export const TOTAL_SPECIES = SPECIES.length;
export const CATCHABLE_SPECIES = AVAILABLE_SPECIES;
~~~~

## src\daynight.js

~~~~js
import * as THREE from 'three';
import { TIME, WORLD } from './config.js';

// ---------- Ciclo de día y noche ----------
// De la hora sale TODO: cielo, niebla, color del mar, luces, nubes, faroles,
// estrellas, luna y el haz del faro. Ningún objeto se crea ni se destruye.
// CORRECCIÓN: el día cambia al AMANECER (WORLD.dawn), no al cruzar medianoche.
const smooth = THREE.MathUtils.smoothstep;
const c = (hex) => new THREE.Color(hex);
const PAL = {
  night: {
    zenith: c(0x050a18), mid: c(0x0a1428), horizon: c(0x16233d), fog: c(0x1a2740),
    deep: c(0x04121e), shallow: c(0x0a2a3a), sun: c(0xcfe0ff),
    hemiSky: c(0x2a3a6a), hemiGround: c(0x0a1420), hemiI: 0.55,
    dir: c(0x9bb4ff), dirI: 0.70, cloud: c(0x2a3450), cloudA: 0.45,
    glint: 0.9, lamp: 2.6,
  },
  day: {
    zenith: c(0x1e5fa8), mid: c(0x4a9ad8), horizon: c(0xbfe0f2), fog: c(0xcfe6f2),
    deep: c(0x0a3a52), shallow: c(0x2a8a9a), sun: c(0xfff2d0),
    hemiSky: c(0xcfe8ff), hemiGround: c(0x2a4a3a), hemiI: 1.1,
    dir: c(0xfff4e0), dirI: 2.6, cloud: c(0xf4f8fa), cloudA: 0.85,
    glint: 1.8, lamp: 0.5,
  },
  dusk: {
    zenith: c(0x14213d), mid: c(0xb06a8a), horizon: c(0xff9a5c), fog: c(0xc97a6a),
    deep: c(0x0a2e3e), shallow: c(0x1d6a7a), sun: c(0xffd9a0),
    hemiSky: c(0x7a9ac8), hemiGround: c(0x16222e), hemiI: 1.0,
    dir: c(0xffb070), dirI: 2.4, cloud: c(0xe89a6a), cloudA: 0.8,
    glint: 1.6, lamp: 1.8,
  },
};
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
const sunDir = new THREE.Vector3();
const moonDir = new THREE.Vector3();
const lightDir = new THREE.Vector3();

function blendColor(dest, key, dayF, duskF) {
  tmpA.copy(PAL.night[key]).lerp(PAL.day[key], dayF);
  tmpB.copy(PAL.dusk[key]);
  dest.copy(tmpA).lerp(tmpB, duskF);
}
function blendNum(key, dayF, duskF) {
  const a = PAL.night[key] + (PAL.day[key] - PAL.night[key]) * dayF;
  return a + (PAL.dusk[key] - a) * duskF;
}

export class DayNight {
  constructor({ stage, water, onDawn, onBell }) {
    this.stage = stage;
    this.water = water;
    this.onDawn = onDawn;
    this.onBell = onBell;
    this.hour = TIME.startHour;
    this.speed = TIME.speeds[TIME.defaultSpeed];
    this.night = 0;
    this.dayF = 1;
    this.beamAngle = 0;
    this.bellCooldown = 0;
    this.apply();
  }
  setSpeed(key) {
    this.speed = TIME.speeds[key] ?? TIME.speeds[TIME.defaultSpeed];
  }
  setHour(h) {
    // Salto directo (dormir): no dispara el amanecer, lo gestiona modes.js
    this.hour = ((h % 24) + 24) % 24;
    this.apply();
  }
  update(dt) {
    if (this.speed > 0) {
      const prev = this.hour;
      this.hour += this.speed * dt;
      if (this.hour >= 24) this.hour -= 24;
      // El nuevo día nace con la luz, no con el reloj a cero.
      if (prev < WORLD.dawn && this.hour >= WORLD.dawn) this.onDawn?.();
      this.apply();
    }
    this.beamAngle += (Math.PI * 2 / TIME.beamPeriod) * dt;
    if (this.beamAngle > Math.PI * 2) this.beamAngle -= Math.PI * 2;
    this.stage.parts.beam.group.rotation.y = this.beamAngle;
    this.bellCooldown -= dt;
    if (this.night > 0.5 && this.bellCooldown <= 0) {
      const a = Math.abs(Math.atan2(Math.sin(this.beamAngle), Math.cos(this.beamAngle)));
      if (a < 0.06) {
        this.bellCooldown = 5;
        this.onBell?.();
      }
    }
  }
  apply() {
    const { parts } = this.stage;
    const sky = parts.skyUniforms;
    const w = this.water.uniforms;
    const a = ((this.hour - 6) / 24) * Math.PI * 2;
    const e = Math.sin(a);
    const dayF = smooth(e, -0.12, 0.3);
    const duskF = Math.exp(-((e / 0.16) ** 2)) * 0.85;
    const night = 1 - smooth(e, -0.25, 0.05);
    this.dayF = dayF;
    this.night = night;
    blendColor(sky.uZenith.value, 'zenith', dayF, duskF);
    blendColor(sky.uMid.value, 'mid', dayF, duskF);
    blendColor(sky.uHorizon.value, 'horizon', dayF, duskF);
    blendColor(sky.uFogColor.value, 'fog', dayF, duskF);
    blendColor(sky.uSunColor.value, 'sun', dayF, duskF);
    sky.uStars.value = night;
    sky.uNight.value = night;
    sky.uSunDisc.value = smooth(e, -0.06, 0.04);
    sunDir.set(Math.cos(a) * 0.9, e, -0.45).normalize();
    sky.uSunDir.value.copy(sunDir);
    const mh = this.hour < 12 ? this.hour + 24 : this.hour;
    const ma = ((mh - 19) / 12) * Math.PI;
    moonDir.set(Math.cos(ma) * 0.85, 0.10 + Math.sin(ma) * 0.22, -0.62).normalize();
    sky.uMoonDir.value.copy(moonDir);
    this.stage.scene.fog.color.copy(sky.uFogColor.value);
    blendColor(w.uDeep.value, 'deep', dayF, duskF);
    blendColor(w.uShallow.value, 'shallow', dayF, duskF);
    w.uSkyHorizon.value.copy(sky.uHorizon.value);
    w.uSkyZenith.value.copy(sky.uZenith.value);
    w.uFogColor.value.copy(sky.uFogColor.value);
    w.uGlint.value = blendNum('glint', dayF, duskF);
    if (e < 0) lightDir.copy(moonDir);
    else lightDir.copy(sunDir);
    lightDir.y = Math.max(lightDir.y, 0.18);
    lightDir.normalize();
    w.uSunDir.value.copy(lightDir);
    w.uSunColor.value.copy(e < 0 ? PAL.night.sun : sky.uSunColor.value);
    parts.hemi.intensity = blendNum('hemiI', dayF, duskF);
    blendColor(parts.hemi.color, 'hemiSky', dayF, duskF);
    blendColor(parts.hemi.groundColor, 'hemiGround', dayF, duskF);
    // La luz se coloca respecto al centro del área de sombras
    parts.sun.position.copy(lightDir).multiplyScalar(90).add(parts.sun.target.position);
    parts.sun.intensity = blendNum('dirI', dayF, duskF);
    parts.sun.color.copy(e < 0 ? PAL.night.dir : sky.uSunColor.value);
    blendColor(parts.cloudMat.color, 'cloud', dayF, duskF);
    parts.cloudMat.opacity = blendNum('cloudA', dayF, duskF);
    parts.lampLevel.value = blendNum('lamp', dayF, duskF);
    parts.glowPierMat.uniforms.uStrength.value = 0.18 + night * 0.55;
    parts.glowLightMat.uniforms.uStrength.value = 0.14 + night * 0.6;
    parts.beam.mat.uniforms.uOpacity.value = night * 0.16;
    parts.beam.group.visible = night > 0.02;
  }
}
~~~~

## src\ending.js

~~~~js
// ---------- Pantalla de final ----------
// El juego tiene un cierre de verdad: la leyenda se cumple y la historia termina.
// Después se puede seguir pescando (partida libre) o empezar de cero.
const fmt = new Intl.NumberFormat('es-ES');
const mins = (s) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

// Silueta del Rey en SVG: código, no una imagen
const REY_SVG = `
<svg viewBox="0 0 240 100" class="rey-art" aria-hidden="true">
  <defs>
    <linearGradient id="reyGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff3c4"/>
      <stop offset="45%" stop-color="#ffd54a"/>
      <stop offset="100%" stop-color="#ff9a3c"/>
    </linearGradient>
  </defs>
  <g fill="url(#reyGrad)">
    <ellipse cx="130" cy="52" rx="72" ry="26"/>
    <polygon points="58,52 18,26 26,52 18,78"/>
    <polygon points="120,28 138,6 152,30"/>
    <polygon points="126,76 140,94 156,74"/>
  </g>
  <circle cx="182" cy="45" r="4.5" fill="#0a1626"/>
  <path d="M96 40 q34 -10 66 2" stroke="rgba(10,22,38,.35)" stroke-width="3" fill="none"/>
</svg>`;

export function createEnding({ onContinue, onRestart }) {
  const el = document.getElementById('ending');
  const body = document.getElementById('ending-body');
  let open = false;
  let confirmRestart = false;
  function render(stats) {
    const rows = [
      ['📅 Días en la cala', stats.day],
      ['🐟 Capturas', fmt.format(stats.catches)],
      ['📖 Especies', `${stats.species}/${stats.total}`],
      ['🪙 Monedas ganadas', fmt.format(stats.earned)],
      ['📏 Mejor pieza', stats.best ? `${stats.best.name} · ${stats.best.cm} cm` : '—'],
      ['⏱ Tiempo jugado', mins(stats.playtime)],
    ];
    body.innerHTML = `
      ${REY_SVG}
      <p class="end-story">El farero apagó su luz al amanecer. «Nadie lo había sacado del agua en cuarenta años»,
      dijo, y no quiso cobrarle nada. La cala se quedó en calma: <b>la leyenda ya tiene final</b>.</p>
      <div class="end-rey">
        <span class="end-rey-name">👑 Rey de la Marea</span>
        <span class="end-rey-size">${stats.rey.cm} cm · ${stats.rey.kg.toFixed(2).replace('.', ',')} kg</span>
      </div>
      <div class="end-grid">
        ${rows.map(([k, v]) => `<div class="end-cell"><span>${k}</span><b>${v}</b></div>`).join('')}
      </div>
      <div class="end-btns">
        <button class="end-btn primary" data-act="continue" type="button">Seguir pescando</button>
        <button class="end-btn ${confirmRestart ? 'warn' : ''}" data-act="restart" type="button">
          ${confirmRestart ? '⚠ Pulsa otra vez: se borra la partida' : 'Nueva partida'}
        </button>
      </div>
      <p class="end-foot">Partida libre: el Rey puede volver a picar cuando la noche se cierre otra vez. Tu partida queda guardada.</p>
    `;
  }
  let lastStats = null;
  body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'continue') {
      hide();
      onContinue();
      return;
    }
    if (!confirmRestart) {
      confirmRestart = true;
      render(lastStats);
      return;
    }
    confirmRestart = false;
    hide();
    onRestart();
  });
  function show(stats) {
    lastStats = stats;
    confirmRestart = false;
    open = true;
    render(stats);
    el.classList.add('on');
  }
  function hide() {
    open = false;
    el.classList.remove('on');
  }
  return {
    get isOpen() { return open; },
    show,
    hide,
  };
}
~~~~

## src\fish.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  SPECIES, BAITS, RARITY_BIAS, FAVOUR_MULT, COLLECTION_PITY, WINDOWS, inWindow,
  speciesZone, isAvailable,
} from './config.js';
import { paint } from './geometry.js';

// ---------- Modelos de pez ----------
const cache = new Map();
const bodyMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 60, specular: 0x556677, side: THREE.DoubleSide,
});
const legendMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 34, specular: 0x665522,
  emissive: 0xffd54a, emissiveIntensity: 0.6, side: THREE.DoubleSide,
});
// Un pez verde no es una planta: que el viento no lo deforme (ver scene/detail.js)
bodyMat.userData.still = true;
legendMat.userData.still = true;

// Aleta plana a partir de su contorno en el plano XY
function flat(points, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return paint(new THREE.ShapeGeometry(shape), color);
}

function buildBody(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const body = new THREE.SphereGeometry(0.5, 24, 16);
  const p = body.attributes.position;
  const cBody = new THREE.Color(sp.color);
  const cBack = cBody.clone().multiplyScalar(0.5);
  const cBelly = new THREE.Color(sp.belly);
  const tmp = new THREE.Color();
  const data = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;          // -1 cola, +1 morro
    const v = p.getY(i) * 2;          // -1 vientre, +1 lomo
    const taper = u < 0 ? 1 + 0.55 * u : 1 - 0.12 * u * u;
    p.setXYZ(i, p.getX(i) * L, p.getY(i) * H * taper, p.getZ(i) * W * taper);
    tmp.copy(cBody)
      .lerp(cBelly, 1 - THREE.MathUtils.smoothstep(v, -0.45, 0.05))
      .lerp(cBack, THREE.MathUtils.smoothstep(v, 0.2, 0.75));
    if (v > 0 && Math.sin(u * 16 + v * 3) > 0.55) tmp.multiplyScalar(0.8);
    data.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(data, 3));
  body.computeVertexNormals();
  return body;
}

function buildSpecies(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const x = -L * 0.45;
  const parts = [
    buildBody(sp),
    // cola ahorquillada
    flat([[x, H * 0.1], [x - 0.3, H * 0.62], [x - 0.17, 0], [x - 0.3, -H * 0.62], [x, -H * 0.1]], sp.fin),
    // aleta dorsal y anal
    flat([[L * 0.15, H * 0.42], [-L * 0.02, H * 0.78], [-L * 0.24, H * 0.3]], sp.fin),
    flat([[-L * 0.08, -H * 0.38], [-L * 0.24, -H * 0.66], [-L * 0.28, -H * 0.22]], sp.fin),
  ];
  for (const side of [-1, 1]) {
    const pec = flat([[0, 0], [-L * 0.2, -H * 0.3], [-L * 0.14, H * 0.02]], sp.fin);
    pec.rotateY(side * 0.45);
    pec.translate(L * 0.14, -H * 0.08, side * W * 0.5);
    parts.push(pec);
    const eyeZ = side * W * 0.38;
    for (const [r, dz, color] of [[0.052, 0, 0xf2f0e0], [0.032, 0.033, 0x101418], [0.01, 0.062, 0xffffff]]) {
      const eye = new THREE.SphereGeometry(r, 8, 6);
      eye.translate(L * 0.32, H * 0.1, eyeZ + side * dz);
      parts.push(paint(eye, color));
    }
  }
  return { geometry: mergeGeometries(parts, false), material: sp.legend ? legendMat : bodyMat };
}

export function makeFishMesh(id) {
  if (!cache.has(id)) {
    const sp = SPECIES.find((s) => s.id === id);
    cache.set(id, buildSpecies(sp));
  }
  const { geometry, material } = cache.get(id);
  return new THREE.Mesh(geometry, material);
}

function rollSize(sp, roll) {
  const cm = Math.round(sp.minCm + (sp.maxCm - sp.minCm) * roll);
  const kg = Math.round(((cm / 100) ** 3) * sp.density * (0.85 + Math.random() * 0.3) * 100) / 100;
  return { cm, kg };
}

// ---------- ¿Puede picar esta especie ahora mismo? ----------
export function canBite(sp, zoneId, baitId, hour, rigId = null) {
  if (!isAvailable(sp)) return false;
  if (speciesZone(sp) !== zoneId) return false;
  if (rigId && sp.rig && sp.rig !== rigId) return false;
  if (sp.window && !inWindow(hour, WINDOWS[sp.window])) return false;
  if (sp.baits && !sp.baits.includes(baitId)) return false;
  // El cebo tiene que poder montarse en el aparejo de esa especie
  if (sp.rig && !BAITS.find((b) => b.id === baitId)?.rigs.includes(sp.rig)) return false;
  return true;
}

export function anyCatchable(zoneId, baitId, hour, rigId) {
  return SPECIES.some((s) => canBite(s, zoneId, baitId, hour, rigId));
}

// ---------- Tirada normal ----------
export function rollCatch(zoneId, bait, hour, caught, sizeBoost = 0, rigId = null) {
  const b = bait ?? { id: 'pan', rareMul: 1, favours: [] };
  const pool = SPECIES.filter((s) => canBite(s, zoneId, b.id, hour, rigId));
  if (!pool.length) return null;

  const weights = pool.map((s) => {
    let w = s.zones[zoneId] ?? 1;
    w *= Math.pow(b.rareMul ?? 1, RARITY_BIAS[s.rarity] ?? 0);
    if (b.favours?.includes(s.id)) w *= FAVOUR_MULT;
    if (caught && !caught.has(s.id)) w *= COLLECTION_PITY;
    return w;
  });
  const total = weights.reduce((acc, x) => acc + x, 0);
  let r = Math.random() * total;
  let sp = pool[0];
  for (let i = 0; i < pool.length; i++) {
    if ((r -= weights[i]) <= 0) { sp = pool[i]; break; }
  }
  const exp = 1.35 - 0.55 * Math.min(1, Math.max(0, sizeBoost));
  const roll = Math.random() ** exp;
  const { cm, kg } = rollSize(sp, roll);
  const value = Math.round(sp.value * (0.7 + 0.8 * roll));
  return { sp, cm, kg, value, sizeRoll: roll };
}

// ---------- Tirada de la leyenda (vuelve con el Abismo) ----------
export function rollLegend() {
  const sp = SPECIES.find((s) => s.legend);
  const roll = 0.45 + Math.random() * 0.55;
  const { cm, kg } = rollSize(sp, roll);
  const value = Math.round(sp.value * (0.9 + 0.6 * roll));
  return { sp, cm, kg, value, sizeRoll: roll, legend: true };
}
~~~~

## src\fishing.js

~~~~js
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
  stage, ui, audio, particles, onCatch, onDismiss, isBlocked, getGear, onCast, getHour, getCaught, getZone,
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
    reelT: 0, reelDur: 0.45, reeling: false,
    catchData: null, catchMesh: null, catchT: 0, cardShown: false, pendingCatch: null,
    fightTension: 0, fightProgress: 0, fightPhase: 'rest', fightPhaseT: 0,
    fightStrength: 1, fightOverload: 0, fightRelax: FIGHT.relax, fightReel: 1,
    gateMult: 1, rigParams: FIGHT.rig.bolla,
    legendFight: false, legendStage: 1,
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
    getHour, getCaught, getZone, onCatch, onDismiss, toIdle,
  };
  const { predict, distFromCamera, updateCharge, castSpeed } = createAim(env);
  const { land, startBite, startBiteFromLure, missed, scareFondo, updateWait } = createBite({ ...env, distFromCamera });
  const { beginCatch, dismissCatch, updateCatch } = createCatch(env);
  const { hook, updateFight } = createFight({ ...env, distFromCamera, beginCatch });
  const lureView = createLureView({ scene, camera, ui, audio, particles, tackle, S });
  const HINTS = {
    idle: 'Mantén clic o Espacio para cargar · 1/2/3 aparejo · T tienda · C cuaderno · E dejar de pescar',
    charge: 'Suelta para lanzar · el tope de la zona manda',
    fly: 'Allá va…',
    wait: 'Espera la picada… clic para recobrar el sedal',
    lureView: 'Mueve con el ratón · clic sacude · clic derecho o Q recoge',
    bite: '¡PICA! ¡Clic o Espacio YA!',
    fight: 'Mantén para recobrar · suelta antes de la marca roja',
    reel: 'Recobrando…',
    catch: 'Clic o Espacio para continuar',
  };
  const HINT_FONDO = 'No claves en los toquecitos: espera a que la veleta se hunda · clic recobra';
  const HINT_LANDED = '¡Pez capturado! Espera un momento…';

  function setRig(id) {
    if (S.state !== 'idle') return;
    const rig = rigById(id);
    if (!rig || rig.id === S.rig) return;
    S.rig = rig.id;
    ui.setRig(rig.id);
    audio.play('ui');
    const g = getGear();
    if (!g.bait.rigs?.includes(rig.id)) {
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
    if (!g.bait.rigs?.includes(S.rig)) {
      audio.play('deny');
      ui.toast(`${g.bait.name} no vale para ${rigById(S.rig).name}`, 'bad');
      return;
    }
    if (!anyCatchable(getZone().id, g.bait.id, getHour(), S.rig)) {
      audio.play('deny');
      ui.toast('Ahora mismo nada pica así: cambia de cebo o aparejo, o espera otra hora', 'warn');
      return;
    }
    if (g.bait.cost > g.coins) {
      audio.play('deny');
      ui.toast(`No tienes monedas para ${g.bait.name}: elige otro cebo en la tienda (T)`, 'bad');
      return;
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
    if (S.state === 'idle') startCharge();
    else if (S.state === 'wait') {
      if (S.rig === 'fondo' && S.fondoFakeT > 0) scareFondo();
      else retrieve();
    }
    else if (S.state === 'lureView') lureView.twitch();
    else if (S.state === 'bite') hook();
    else if (S.state === 'fight') S.reeling = true;
    else if (S.state === 'catch') dismissCatch();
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
    S.shake = pulling ? 0.005 : 0;
    camera.rotation.z = Math.sin(t * 40) * S.shake;
    camera.updateMatrixWorld();
    tip.getWorldPosition(_tip);
    if (S.state === 'charge') {
      updateCharge(dt, t, gear);
    } else if (S.state === 'fly') {
      bVel.y -= CAST.gravity * dt;
      bPos.addScaledVector(bVel, dt);
      bobber.position.copy(bPos);
      bobber.rotation.x += dt * 9;
      if (bPos.y <= waveHeight(bPos.x, bPos.z, t)) {
        land(t);
        if (S.rig === 'senuelo') startLureView();
      }
    } else if (S.state === 'wait') {
      updateWait(dt, t);
      // Si en este mismo fotograma ha picado, ya la mueve el bloque de picada
      if (S.rig === 'fondo' && S.state === 'wait') {
        // La veleta flota sobre el cebo hundido; en los toques falsos se bambolea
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
        // Picada de verdad: la veleta se hunde entera
        const sink = Math.min(1, (FIGHT.fondo.biteWindow - S.biteT) / 0.18);
        quill.position.set(bPos.x, surf + 0.02 - 0.5 * sink, bPos.z);
        quill.rotation.z = 0;
      }
      if (S.biteT <= 0) {
        if (S.rig === 'senuelo') {
          audio.play('escape');
          ui.bite(false);
          ui.toast('Se fue tras el señuelo… síguele trabajando', 'warn');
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
      bobber.position.copy(bPos);
      if (k >= 1) toIdle();
    } else if (S.state === 'catch' && S.catchMesh) {
      updateCatch(dt, t);
    }
    const inWater = S.state === 'fly' || S.state === 'wait' || S.state === 'bite' || S.state === 'fight' || S.state === 'reel';
    // Figura según mecánica: bolla, veleta o nada (el señuelo vive en la vista cenital)
    bobber.visible = inWater && S.rig === 'bolla';
    quill.visible = (S.state === 'wait' || S.state === 'bite') && S.rig === 'fondo';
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
      // En la vista del señuelo esta barra marca el interés del pez
      if (S.state !== 'lureView') ui.setPower(null);
    }
    if (S.state !== 'charge' && S.state !== 'wait' && S.state !== 'bite') ui.setZone(null);
    ui.setFight(S.state === 'fight');
    let hint = HINTS[S.state];
    if (S.state === 'catch' && !S.cardShown) hint = HINT_LANDED;
    else if (S.state === 'wait' && S.rig === 'fondo') hint = HINT_FONDO;
    ui.setHint(hint, S.state === 'bite' ? 'bite' : 'normal');
  }
  return {
    update,
    setRig,
    get state() { return S.state; },
    // Mientras la vista cenital mueve la cámara, el bucle no debe pisarla
    get cameraOverride() { return S.state === 'lureView'; },
    enter(pose) {
      S.active = true;
      this.reset();
      rod.visible = true;
      S.rodLift = 1;
      // Se conserva el último aparejo usado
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
~~~~

## src\fishing\aim.js

~~~~js
import * as THREE from 'three';
import { CAST, waveHeight } from '../config.js';
import { DOTS } from './tackle.js';

// ---------- Apuntar y cargar ----------
// El alcance real es el menor entre el techo de la zona y el de la caña.
// Se busca la velocidad de lanzamiento que aterriza justo en ese límite.
const MAX_SPEED = 30;

export function createAim({ S, camera, ui, tackle, getZone }) {
  const { ring, dots, dotArr, dotGeo } = tackle;
  const { _tip, _dir } = S;
  const _v = new THREE.Vector3();

  function rangeFor(v, h) {
    const vx = v * Math.cos(CAST.angle);
    const vy = v * Math.sin(CAST.angle);
    const tf = (vy + Math.sqrt(vy * vy + 2 * CAST.gravity * Math.max(h, 0.1))) / CAST.gravity;
    return vx * tf;
  }
  // Búsqueda binaria: aritmética barata, solo mientras se carga.
  function castSpeed(gear) {
    const goal = Math.min(getZone().reach, gear.rod.maxDist);
    let lo = CAST.minSpeed, hi = MAX_SPEED;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (rangeFor(mid, _tip.y) > goal) hi = mid; else lo = mid;
    }
    return lo;
  }
  function predict(p, maxSpeed) {
    const v = CAST.minSpeed + (maxSpeed - CAST.minSpeed) * p;
    const vx = v * Math.cos(CAST.angle);
    const vy = v * Math.sin(CAST.angle);
    const tf = (vy + Math.sqrt(vy * vy + 2 * CAST.gravity * Math.max(_tip.y, 0.1))) / CAST.gravity;
    camera.getWorldDirection(_dir);
    _dir.y = 0;
    _dir.normalize();
    const dist = vx * tf;
    _v.copy(_tip).addScaledVector(_dir, dist);
    _v.y = 0;
    return { dist, vx, vy, tf };
  }
  function distFromCamera(p) {
    return Math.hypot(p.x - camera.position.x, p.z - camera.position.z);
  }
  function updateCharge(dt, t, gear) {
    S.power += (S.chargeDir * dt) / CAST.chargeTime;
    if (S.power >= 1) { S.power = 1; S.chargeDir = -1; }
    if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
    ui.setPower(S.power);
    const pr = predict(S.power, castSpeed(gear));
    const zd = distFromCamera(_v);
    const zone = getZone();
    const k = Math.min(1, zd / zone.reach);
    const size = k > 0.66 ? 'piezas grandes' : k > 0.33 ? 'distancia media' : 'piezas pequeñas';
    const note = gear.rod.maxDist >= zone.reach
      ? `🚧 Tope de la zona: ${zone.reach} m · ${size}`
      : `🎣 Tope de tu caña: ${gear.rod.maxDist} de ${zone.reach} m · ${size}`;
    ui.setZone(zone, zd, note);
    ring.visible = true;
    ring.position.set(_v.x, waveHeight(_v.x, _v.z, t) + 0.04, _v.z);
    ring.material.color.set(zone.color);
    ring.scale.setScalar(1 + Math.sin(t * 5) * 0.08);
    for (let i = 0; i < DOTS; i++) {
      const s = i / (DOTS - 1);
      const ts = pr.tf * s;
      dotArr[i * 3] = _tip.x + _dir.x * pr.vx * ts;
      dotArr[i * 3 + 1] = _tip.y + pr.vy * ts - 0.5 * CAST.gravity * ts * ts;
      dotArr[i * 3 + 2] = _tip.z + _dir.z * pr.vx * ts;
    }
    dotGeo.attributes.position.needsUpdate = true;
    dots.visible = true;
  }
  return { predict, distFromCamera, updateCharge, castSpeed };
}
~~~~

## src\fishing\bite.js

~~~~js
import { CAST, FIGHT, waveHeight } from '../config.js';
import { rollCatch } from '../fish.js';

// ---------- Caída, espera y picada ----------
// Bolla: corcho que se hunde. Fondo: toques falsos + veleta que se hunde.
// El señuelo pasa por aquí solo al picar: el pez se sortea ANTES de mostrar la picada.
export function createBite({ S, ui, audio, particles, tackle, getHour, getCaught, getZone, distFromCamera, toIdle }) {
  const { bPos } = S;
  const { bobber } = tackle;
  const fx = bPos.clone();
  let surfY = 0;

  // bPos queda bajo el agua al picar: los anillos y las gotas salen arriba
  function surfacePoint() {
    return fx.set(bPos.x, surfY + 0.08, bPos.z);
  }

  function scheduleWait() {
    S.waitT = 0;
    const mul = S.activeGear.bait.biteMul ?? 1;
    const zone = S.landedZone ?? getZone();
    const far = Math.min(1, S.castDist / zone.reach);
    const zoneWait = zone.id === 'medio' ? 1.4 : 0;
    S.biteAt = (2.5 + Math.random() * 4 + zoneWait + far * CAST.deepWaitBonus) * mul;
    S.nibbles = [];
    const n = Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      S.nibbles.push({ at: 0.4 + Math.random() * Math.max(0.3, S.biteAt - 0.9), done: false });
    }
    S.nibbles.sort((x, y) => x.at - y.at);
  }

  function scheduleFondoWait() {
    S.waitT = 0;
    S.fondoFakeT = 0;
    const mul = S.activeGear.bait.biteMul ?? 1;
    S.biteAt = (3.5 + Math.random() * 4) * mul;
    S.nibbles = [];
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) {
      S.nibbles.push({ at: 0.6 + Math.random() * Math.max(0.5, S.biteAt - 1.2), done: false });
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

  // Sortea el pez. Si nada encaja, recoge el sedal y avisa.
  function pickFish() {
    const zone = S.landedZone ?? getZone();
    const test = rollCatch(zone.id, S.activeGear.bait, getHour(), getCaught(), 0, S.rig);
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
    S.state = 'bite';
    S.biteT = 0.9;
    ui.bite(true, false);
    audio.play('hook');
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
~~~~

## src\fishing\catch.js

~~~~js
import * as THREE from 'three';
import { makeFishMesh } from '../fish.js';

// ---------- Captura: el pez salta hacia la cámara ----------
export function createCatch({ S, scene, camera, ui, audio, particles, tackle, onCatch, onDismiss, toIdle }) {
  const { bobber, line, ring } = tackle;
  const { bPos } = S;
  const catchFrom = new THREE.Vector3();
  const _v = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _mid = new THREE.Vector3();

  function beginCatch() {
    S.catchData = S.pendingCatch;
    S.catchMesh = makeFishMesh(S.catchData.sp.id);
    scene.add(S.catchMesh);
    catchFrom.copy(bPos);
    S.catchT = 0;
    S.cardShown = false;
    S.state = 'catch';
    bobber.visible = false;
    line.visible = false;
    ring.visible = false;
    ui.setFight(false);
    ui.setLegendFight(false);
    audio.play(S.catchData.sp.legend ? 'victory' : 'catch');
    particles.splash(catchFrom, S.catchData.sp.legend ? 40 : 18, 0xffd54a, S.catchData.sp.legend ? 2 : 1.2);
    particles.ring(catchFrom, S.catchData.sp.legend ? 2.6 : 1.2);
  }
  function dismissCatch() {
    if (S.state !== 'catch' || !S.cardShown) return;
    if (S.catchMesh) scene.remove(S.catchMesh);
    S.catchMesh = null;
    S.cardShown = false;
    ui.hideCard();
    toIdle();
    onDismiss?.();
  }

  function updateCatch(dt, t) {
    S.catchT += dt / (S.catchData.sp.legend ? 1.2 : 0.8);
    _v.set(0, 0.05, -1.7).applyMatrix4(camera.matrixWorld);
    const s = Math.min(1.15, 0.6 + S.catchData.cm / 300);
    if (S.catchT < 1) {
      const k = S.catchT;
      _a.copy(catchFrom);
      _a.y += 2.6;
      _b.lerpVectors(catchFrom, _a, k);
      _mid.lerpVectors(_a, _v, k);
      S.catchMesh.position.lerpVectors(_b, _mid, k);
      S.catchMesh.rotation.y += dt * 10;
      S.catchMesh.rotation.z = Math.sin(k * 6) * 0.3;
      S.catchMesh.scale.setScalar(s * (0.4 + 0.6 * k));
    } else {
      S.catchMesh.position.copy(_v);
      S.catchMesh.rotation.y += dt * 0.9;
      S.catchMesh.rotation.z = Math.sin(t * 1.3) * 0.08;
      S.catchMesh.scale.setScalar(s);
      if (!S.cardShown) {
        S.cardShown = true;
        onCatch(S.catchData);
      }
    }
  }

  return { beginCatch, dismissCatch, updateCatch };
}
~~~~

## src\fishing\fight.js

~~~~js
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
~~~~

## src\fishing\input.js

~~~~js
// ---------- Entrada de pesca: ratón, Espacio y teclas de aparejo ----------
const AIM_LIMIT = 0.55;
export function bindInput(canvas, { S, pressDown, pressUp, toIdle, setRig, cancelLure }) {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) { cancelLure(); return; }
    if (e.button !== 0) return;
    pressDown();
  });
  window.addEventListener('pointerup', (e) => { if (e.button === 0) pressUp(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!S.active) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    if (S.state === 'lureView') {
      // En la vista cenital el puntero mueve el señuelo, no la cámara
      S.lurePointer.x = nx;
      S.lurePointer.y = ny;
      return;
    }
    S.yawTarget = -nx * AIM_LIMIT;
    S.pitchTarget = ny * 0.04;
  });
  // Un botón pulsado con el ratón suelta el foco: así Espacio vuelve a lanzar.
  // Con teclado (detail 0) el foco se conserva.
  document.addEventListener('click', (e) => {
    if (e.detail > 0) e.target.closest?.('button')?.blur();
  });
  window.addEventListener('keydown', (e) => {
    if (S.active && (e.code === 'Digit1' || e.code === 'Numpad1')) { setRig('fondo'); return; }
    if (S.active && (e.code === 'Digit2' || e.code === 'Numpad2')) { setRig('bolla'); return; }
    if (S.active && (e.code === 'Digit3' || e.code === 'Numpad3')) { setRig('senuelo'); return; }
    if (S.active && e.code === 'KeyQ') { cancelLure(); return; }
    if (e.code !== 'Space') return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON') return;
    e.preventDefault();
    if (e.repeat) return;
    pressDown();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') pressUp();
  });
  window.addEventListener('blur', () => {
    S.reeling = false;
    if (S.state === 'charge') toIdle();
  });
}
~~~~

## src\fishing\lureview.js

~~~~js
import * as THREE from 'three';
import { waveHeight } from '../config.js';
import { groundAt } from '../island/terrain.js';

// ---------- Vista de señuelo ----------
// Minijuego cenital: la cámara sube sobre la zona, el puntero mueve la cucharilla
// y las sombras de los peces se interesan al acercarte moviéndote. Un clic sacude
// el señuelo y dispara el interés; cuando una sombra embiste, la cámara vuelve.
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// Convierte una mezcla pensada por fotograma (a 60 FPS) en una por tiempo
const blend = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

// Hay agua si el fondo queda por debajo del seno de la ola (muelle y orilla, no).
// El margen evita que asome nada por debajo del borde de las tablas.
const EDGE = 0.25;
const wet = (x, z) =>
  groundAt(x, z) < -0.2 &&
  groundAt(x + EDGE, z) < -0.2 && groundAt(x - EDGE, z) < -0.2 &&
  groundAt(x, z + EDGE) < -0.2 && groundAt(x, z - EDGE) < -0.2;

export function createLureView({ scene, camera, ui, audio, particles, tackle, S }) {
  const lure = tackle.lure;
  const INTRO = 0.8, OUTRO = 0.55, STRIKE_HOLD = 0.3, MAX_PLAY = 30;
  const TWITCH_WAIT = 1.1;   // segundos entre sacudidas: sin espera, tres clics forzaban la picada

  let phase = 'idle';      // idle | intro | play | strike | outro
  let tPhase = 0;
  let struck = false;
  let onArrive = null;
  let playT = 0;
  let twitchCd = 0;

  const center = new THREE.Vector3();
  let areaRadius = 12;

  const camStart = new THREE.Vector3();
  const quatStart = new THREE.Quaternion();
  const camTop = new THREE.Vector3();
  const quatTop = new THREE.Quaternion();
  const lookTarget = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();

  const lurePos = new THREE.Vector3();
  const lureTarget = new THREE.Vector3();
  const lastPos = new THREE.Vector3();
  const lureVel = new THREE.Vector3();
  let lureSpeed = 0;
  let pointer = { x: 0, y: 0 };

  const raycaster = new THREE.Raycaster();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _back = new THREE.Vector3();
  const _prev = new THREE.Vector3();

  // Área de juego: un anillo en el color de la zona
  const areaRing = new THREE.Mesh(
    new THREE.RingGeometry(0.96, 1, 72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3ee6a8, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide })
  );
  areaRing.name = 'lure-area';   // scene/route.js lo busca para poner la luz
  areaRing.renderOrder = 2;
  areaRing.visible = false;
  scene.add(areaRing);

  // Sombras de peces que deambulan por el área
  const FISH_COUNT = 5;
  const shadowGeo = new THREE.CircleGeometry(1, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x06121e, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const fish = [];
  for (let i = 0; i < FISH_COUNT; i++) {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    const s = 0.9 + Math.random() * 0.7;
    m.scale.set(s, 1, s * 0.45);
    m.renderOrder = 1;
    m.visible = false;
    scene.add(m);
    fish.push({ mesh: m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), interest: 0, dart: false, dartT: 0, wanderT: Math.random() * 2 });
  }

  function scatter() {
    for (const f of fish) {
      f.pos.copy(center);
      for (let tries = 0; tries < 12; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = (0.25 + Math.random() * 0.7) * areaRadius;
        const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
        if (wet(x, z)) { f.pos.set(x, 0, z); break; }
      }
      const wa = Math.random() * Math.PI * 2;
      f.vel.set(Math.cos(wa), 0, Math.sin(wa)).multiplyScalar(0.6 + Math.random() * 1.4);
      f.interest = 0; f.dart = false; f.dartT = 0; f.wanderT = Math.random() * 2;
      f.mesh.visible = true;
    }
  }

  function start(reach, zoneColor, cb) {
    center.copy(S.bPos); center.y = 0;
    // El Mar Abierto tiene un área más amplia que la Orilla
    areaRadius = reach >= 34 ? 16 : 11;
    onArrive = cb;
    struck = false;
    playT = 0;
    twitchCd = 0;
    lureSpeed = 0;
    camStart.copy(camera.position);
    quatStart.copy(camera.quaternion);
    const H = areaRadius * 1.35;
    camTop.set(center.x, center.y + H, center.z + H * 0.3);
    lookTarget.copy(center);
    _m.lookAt(camTop, lookTarget, camera.up);
    quatTop.setFromRotationMatrix(_m);
    areaRing.position.set(center.x, 0.34, center.z);
    areaRing.scale.setScalar(areaRadius);
    areaRing.material.color.set(zoneColor);
    areaRing.visible = true;
    lurePos.copy(center);
    lureTarget.copy(center);
    lastPos.copy(center);
    lure.visible = true;
    scatter();
    phase = 'intro'; tPhase = 0;
    ui.setHint('Mueve con el ratón · clic sacude · clic derecho o Q recoge', 'normal');
    ui.setZone(null);
  }

  function setPointer(nx, ny) { pointer.x = nx; pointer.y = ny; }

  function pointerToWorld() {
    ndc.set(pointer.x, pointer.y);
    raycaster.setFromCamera(ndc, camera);
    if (!raycaster.ray.intersectPlane(waterPlane, hit)) return false;
    const dx = hit.x - center.x, dz = hit.z - center.z;
    const d = Math.hypot(dx, dz);
    if (d > areaRadius) {
      hit.x = center.x + (dx / d) * areaRadius;
      hit.z = center.z + (dz / d) * areaRadius;
    }
    return true;
  }

  function twitch() {
    if (phase !== 'play' || twitchCd > 0) return;
    twitchCd = TWITCH_WAIT;
    audio.play('reel');
    particles.ring(lurePos, 0.6);
    for (const f of fish) {
      if (f.dart) continue;
      const d = f.pos.distanceTo(lurePos);
      if (d >= areaRadius * 0.55) continue;
      // Solo de cerca la sacudida provoca el ataque; de lejos, despierta curiosidad
      const cap = d < areaRadius * 0.28 ? 1.25 : 0.85;
      f.interest = Math.max(f.interest, Math.min(cap, f.interest + 0.3));
    }
  }

  function cancel() {
    if (phase !== 'play') return;
    struck = false;
    phase = 'outro'; tPhase = 0;
    ui.setPower(null);
    audio.play('reel');
  }

  function end() {
    phase = 'idle';
    areaRing.visible = false;
    lure.visible = false;
    for (const f of fish) f.mesh.visible = false;
  }

  function doStrike() {
    if (struck) return;
    struck = true;
    phase = 'strike'; tPhase = 0;
    audio.play('bite');
    particles.splash(lurePos, 18, 0xcfeef2, 1.2);
    particles.ring(lurePos, 1.8);
    ui.bite(true, false);
  }

  function updateLureVisual(dt, t) {
    lure.position.set(lurePos.x, waveHeight(lurePos.x, lurePos.z, t) + 0.04, lurePos.z);
    lure.rotation.y += (0.08 + lureSpeed * 0.02) * dt * 60;
  }

  // Mueve la cucharilla sin salir del agua: si topa, resbala por el borde
  function moveLure(dx, dz) {
    if (wet(lurePos.x + dx, lurePos.z + dz)) { lurePos.x += dx; lurePos.z += dz; }
    else if (wet(lurePos.x + dx, lurePos.z)) lurePos.x += dx;
    else if (wet(lurePos.x, lurePos.z + dz)) lurePos.z += dz;
  }

  function update(dt, t) {
    if (phase === 'idle') return false;
    tPhase += dt;

    if (phase === 'intro') {
      const k = smooth(clamp(tPhase / INTRO, 0, 1));
      camera.position.lerpVectors(camStart, camTop, k);
      _m.lookAt(camera.position, lookTarget, camera.up);
      _q.setFromRotationMatrix(_m);
      camera.quaternion.slerpQuaternions(quatStart, _q, k);
      updateLureVisual(dt, t);
      if (tPhase >= INTRO) { phase = 'play'; tPhase = 0; }
      return true;
    }

    if (phase === 'play') {
      playT += dt;
      twitchCd = Math.max(0, twitchCd - dt);
      if (pointerToWorld()) lureTarget.set(hit.x, 0, hit.z);
      // El señuelo nada hacia donde apunta el puntero
      _to.subVectors(lureTarget, lurePos); _to.y = 0;
      const dist = _to.length();
      if (dist > 0.001) {
        const step = Math.min(dist, 7.5 * dt);
        _to.normalize();
        moveLure(_to.x * step, _to.z * step);
      }
      lureVel.subVectors(lurePos, lastPos).divideScalar(Math.max(dt, 1e-4));
      lureSpeed = lureVel.length();
      lastPos.copy(lurePos);
      S.bPos.copy(lurePos);

      let maxInterest = 0;
      let struckNow = false;
      for (const f of fish) {
        _prev.copy(f.pos);
        if (f.dart) {
          f.dartT += dt;
          _to.subVectors(lurePos, f.pos); _to.y = 0;
          const d = _to.length();
          if (d > 0.05) f.pos.addScaledVector(_to.normalize(), 7 * dt);
          if (d < 0.6 || f.dartT > 0.7) struckNow = true;
        } else {
          f.wanderT -= dt;
          if (f.wanderT <= 0) {
            f.wanderT = 1.2 + Math.random() * 2.2;
            const a = Math.random() * Math.PI * 2;
            f.vel.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.6 + Math.random() * 1.4);
          }
          const d = f.pos.distanceTo(lurePos);
          const moving = lureSpeed > 0.6;
          if (d < areaRadius * 0.5 && moving) {
            f.interest += dt * (0.22 + (1 - d / (areaRadius * 0.5)) * 0.5);
          } else {
            f.interest -= dt * 0.18;
          }
          f.interest = clamp(f.interest, 0, 1.25);
          if (f.interest > 0.5) {
            _to.subVectors(lurePos, f.pos); _to.y = 0;
            const dd = _to.length();
            if (dd > 0.5) f.vel.lerp(_to.normalize().multiplyScalar(1.8), blend(0.06, dt));
          }
          if (f.interest >= 1.0) { f.dart = true; f.dartT = 0; }
        }
        f.pos.addScaledVector(f.vel, dt);
        // Las sombras tampoco se meten bajo el muelle ni en la tierra
        if (!wet(f.pos.x, f.pos.z)) {
          f.pos.copy(_prev);
          f.vel.multiplyScalar(-1);
          f.wanderT = 1;
        }
        const dc = Math.hypot(f.pos.x - center.x, f.pos.z - center.z);
        if (dc > areaRadius * 0.95) {
          _back.set(center.x - f.pos.x, 0, center.z - f.pos.z).normalize();
          f.vel.lerp(_back.multiplyScalar(1.6), blend(0.12, dt));
        }
        f.mesh.position.set(f.pos.x, waveHeight(f.pos.x, f.pos.z, t) + 0.03, f.pos.z);
        // El eje largo de la sombra (X) apunta hacia donde nada
        f.mesh.rotation.y = Math.atan2(-f.vel.z, f.vel.x);
        if (!f.dart) maxInterest = Math.max(maxInterest, f.interest);
      }
      ui.setPower(maxInterest);
      if (struckNow) doStrike();
      updateLureVisual(dt, t);
      if (playT > MAX_PLAY && phase === 'play') cancel();
      return true;
    }

    if (phase === 'strike') {
      updateLureVisual(dt, t);
      if (tPhase >= STRIKE_HOLD) { phase = 'outro'; tPhase = 0; ui.bite(false); ui.setPower(null); }
      return true;
    }

    if (phase === 'outro') {
      const k = smooth(clamp(tPhase / OUTRO, 0, 1));
      camera.position.lerpVectors(camTop, camStart, k);
      camera.quaternion.slerpQuaternions(quatTop, quatStart, k);
      updateLureVisual(dt, t);
      if (tPhase >= OUTRO) {
        S.bPos.copy(lurePos);
        const cb = onArrive;
        const did = struck;
        end();
        cb?.(did);
      }
      return true;
    }
    return false;
  }

  return {
    start, setPointer, twitch, cancel, update, end,
    get active() { return phase !== 'idle'; },
  };
}
~~~~

## src\fishing\tackle.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from '../geometry.js';

// ---------- Aparejo: caña, figuras de cada mecánica, sedal, anillo y trayectoria ----------
// Cada mecánica tiene su objeto visible: la bolla roja (bolla), la veleta de punta
// naranja (fondo) y la cucharilla metálica (señuelo).
const LINE_SEG = 14;
export const ROD_BASE_PITCH = -0.55;
export const DOTS = 12;

// Un estilo por nivel: caña [vara, ataduras, empuñadura, metal]
const ROD_STYLE = [
  [0xc9a45a, 0x7a5a28, 0x6a4a30, 0x8a7a5a],
  [0x3f8a5a, 0xe6dcc4, 0xb8905a, 0xb8c0c4],
  [0x1c1e22, 0xc8302c, 0x2a2a2e, 0xc8ced4],
  [0x3a4658, 0x5fd0ff, 0x1c2028, 0xe4ecf2],
  [0x1f7a80, 0xf0f4f4, 0x23282c, 0xd8e0e4],
  [0xf0e6cc, 0xc8382c, 0x5a2a20, 0xffd54a],
];
// Carrete [cuerpo, detalle]
const REEL_STYLE = [
  [0x8a5a34, 0x5a3a22], [0xc8a040, 0x8a6a28], [0x2e343c, 0x101214],
  [0xa86a38, 0xe0a060], [0x9aa4ae, 0x4a525c], [0xffd54a, 0xc8382c],
];
const LINE_COLOR = [0xd8d0a0, 0x6fd06a, 0xf4f8ff, 0x8fe8ff, 0xc0c8d0, 0xc090ff];

const gear = { rod: 1, reel: 1, line: 1 };
let redress = null;
export function dressRod(rod, reel, line) {
  if (gear.rod === rod && gear.reel === reel && gear.line === line) return;
  Object.assign(gear, { rod, reel, line });
  redress?.();
}

const UP = new THREE.Vector3(0, 1, 0);
// Cilindro entre dos puntos
function seg(parts, a, b, r0, r1, hex, sides = 8) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()));
  A.addScaledVector(d, 0.5);
  g.translate(A.x, A.y, A.z);
  parts.push(paint(g, hex));
}
function torus(parts, r, tube, hex, x, y, z, rx = 0, ry = 0) {
  const g = new THREE.TorusGeometry(r, tube, 6, 18);
  g.rotateX(rx);
  g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function createTackle(scene, camera) {
  // ---------- Caña ----------
  const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 50, specular: 0x555555 });
  const rod = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  const reelHolder = new THREE.Group();
  reelHolder.position.set(-0.075, 0.22, 0.03);
  reelHolder.rotation.y = 0.9;   // la cara del carrete mira hacia ti
  const reelBody = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  const spinner = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  reelHolder.add(reelBody, spinner);
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffe08a })
  );
  lantern.position.set(0, -0.19, 0);
  const tip = new THREE.Object3D();
  tip.position.y = 1.1;
  rod.add(body, reelHolder, lantern, tip);
  rod.position.set(0.42, -0.46, -0.75);
  rod.rotation.set(ROD_BASE_PITCH, 0.1, 0.06);
  rod.visible = false;   // andando no llevas caña
  camera.add(rod);

  function swap(mesh, parts) {
    mesh.geometry.dispose();
    mesh.geometry = mergeGeometries(parts, false);
  }
  function build() {
    const lv = gear.rod, rv = gear.reel;
    const [blank, wrap, grip, metal] = ROD_STYLE[lv - 1];
    const [main, detail] = REEL_STYLE[rv - 1];
    const lineHex = LINE_COLOR[gear.line - 1];
    const p = [];
    seg(p, [0, -0.17, 0], [0, 0.14, 0], 0.036, 0.032, grip, 12);
    seg(p, [0, 0.14, 0], [0, 0.29, 0], 0.024, 0.024, metal, 12);   // portacarrete
    seg(p, [0, 0.29, 0], [0, 0.4, 0], 0.03, 0.022, grip, 12);
    seg(p, [0, 0.4, 0], [0, 1.1, 0], 0.019 + lv * 0.0008, 0.006, blank);
    seg(p, [0, -0.2, 0], [0, -0.17, 0], 0.042, 0.042, metal, 12);
    // ataduras: nudos en el bambú, franjas en las buenas
    const bands = lv === 1 ? 4 : 2 + lv;
    for (let i = 0; i < bands; i++) {
      const y = 0.43 + i * (0.5 / bands);
      const r = 0.022 - (y - 0.4) * 0.018;
      seg(p, [0, y, 0], [0, y + (lv >= 5 ? 0.035 : 0.014), 0], r, r, wrap);
    }
    // anillas y sedal a lo largo de la caña
    let prev = [-0.06, 0.26, 0.04];
    const guides = lv >= 4 ? 5 : lv >= 2 ? 4 : 3;
    for (let i = 1; i <= guides; i++) {
      const y = 0.4 + (i / guides) * 0.68;
      const z = 0.045 - (i / guides) * 0.03;
      torus(p, 0.022 - i * 0.0025, 0.0035, metal, 0, y, z, Math.PI / 2);
      seg(p, [0, y, 0], [0, y, z - 0.012], 0.003, 0.003, metal, 4);
      seg(p, prev, [0, y, z], 0.0022, 0.0022, lineHex, 4);
      prev = [0, y, z];
    }
    seg(p, prev, [0, 1.1, 0], 0.0022, 0.0022, lineHex, 4);
    swap(body, p);

    // carrete: crece con el nivel
    const R = 0.052 + rv * 0.004;
    const f = [];
    seg(f, [0.02, 0, 0], [0.075, 0, -0.02], 0.009, 0.009, detail);   // pie
    seg(f, [0.012, 0, 0], [0.028, 0, 0], R, R, main, 20);
    seg(f, [-0.022, 0, 0], [0.012, 0, 0], R * 0.68, R * 0.68, lineHex, 20);   // bobina llena
    if (rv === 3 || rv === 5) torus(f, R, 0.008, detail, 0.02, 0, 0, 0, Math.PI / 2);
    swap(reelBody, f);
    const s = [];
    seg(s, [-0.034, 0, 0], [-0.022, 0, 0], R * 0.92, R * 0.92, main, 20);
    torus(s, R * 0.9, 0.006, detail, -0.034, 0, 0, 0, Math.PI / 2);
    const spokes = rv >= 4 ? 6 : 3;
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      seg(s, [-0.038, 0, 0], [-0.038, Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78], 0.006, 0.006, detail, 6);
    }
    seg(s, [-0.052, 0, 0], [-0.034, 0, 0], 0.016, 0.018, detail, 10);
    seg(s, [-0.05, 0, 0], [-0.05, R * 1.15, 0], 0.007, 0.007, metal, 6);   // manivela
    seg(s, [-0.085, R * 1.15, 0], [-0.045, R * 1.15, 0], 0.013, 0.013, grip, 8);
    swap(spinner, s);
    lantern.visible = lv === 6;
  }

  // ---------- Bolla (mecánica bolla) ----------
  const ball = new THREE.SphereGeometry(0.09, 12, 10);
  const bc = ball.attributes.position.count;
  const bd = new Float32Array(bc * 3);
  const red = new THREE.Color(0xe84a3c);
  const white = new THREE.Color(0xf4f4f0);
  for (let i = 0; i < bc; i++) {
    const c = ball.attributes.position.getY(i) > 0.01 ? red : white;
    bd[i * 3] = c.r; bd[i * 3 + 1] = c.g; bd[i * 3 + 2] = c.b;
  }
  ball.setAttribute('color', new THREE.BufferAttribute(bd, 3));
  const stick = new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6);
  stick.translate(0, 0.13, 0);
  const bobber = new THREE.Mesh(
    mergeGeometries([ball, paint(stick, 0xffb347)], false),
    new THREE.MeshLambertMaterial({ vertexColors: true })
  );
  bobber.visible = false;
  scene.add(bobber);

  // ---------- Veleta (mecánica fondo) ----------
  // Es lo único que se ve del cebo hundido: alta, con franja blanca y punta viva.
  const stem = new THREE.CylinderGeometry(0.028, 0.038, 0.4, 8);
  const band = new THREE.CylinderGeometry(0.045, 0.045, 0.07, 8);
  band.translate(0, 0.17, 0);
  const cap = new THREE.CylinderGeometry(0.05, 0.045, 0.13, 8);
  cap.translate(0, 0.27, 0);
  const knob = new THREE.SphereGeometry(0.06, 10, 8);
  knob.translate(0, 0.36, 0);
  const quill = new THREE.Mesh(
    mergeGeometries([
      paint(stem, 0x2a3a30), paint(band, 0xf4f4f0), paint(cap, 0xff5a1f), paint(knob, 0xff5a1f),
    ], false),
    new THREE.MeshLambertMaterial({ vertexColors: true })
  );
  quill.visible = false;
  scene.add(quill);

  // ---------- Cucharilla (mecánica señuelo) ----------
  const lureGeo = new THREE.SphereGeometry(0.1, 10, 8);
  lureGeo.scale(1, 0.5, 1.7);
  const lure = new THREE.Mesh(
    lureGeo,
    new THREE.MeshPhongMaterial({ color: 0xd8e4ea, shininess: 60, specular: 0x99bbcc })
  );
  lure.visible = false;
  scene.add(lure);

  // ---------- Sedal hasta el agua: tramos con grosor ----------
  const lineMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9 });
  const line = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 4, 1, true), lineMat, LINE_SEG - 1);
  line.frustumCulled = false;
  line.visible = false;
  scene.add(line);

  // ---------- Anillo y trayectoria ----------
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 32).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3ee6a8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.renderOrder = 2;
  ring.visible = false;
  scene.add(ring);
  const dotArr = new Float32Array(DOTS * 3);
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(dotArr, 3));
  const dots = new THREE.Points(dotGeo, new THREE.PointsMaterial({ color: 0xffd54a, size: 0.09, transparent: true, opacity: 0.9 }));
  dots.frustumCulled = false;
  dots.visible = false;
  scene.add(dots);

  const _v = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _mid = new THREE.Vector3();
  const _prev = new THREE.Vector3();
  const _d = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  let lastLen = 0;
  function updateLine(A, B, sag) {
    const len = A.distanceTo(B);
    // La manivela gira según se recoge o se suelta sedal
    spinner.rotation.x += THREE.MathUtils.clamp(lastLen - len, -0.3, 0.3) * 8;
    lastLen = len;
    lineMat.color.set(LINE_COLOR[gear.line - 1]);
    _mid.addVectors(A, B).multiplyScalar(0.5);
    _mid.y -= len * sag * 0.5 + 0.05;
    _prev.copy(A);
    for (let i = 1; i < LINE_SEG; i++) {
      const k = i / (LINE_SEG - 1);
      _a.lerpVectors(A, _mid, k);
      _b.lerpVectors(_mid, B, k);
      _v.lerpVectors(_a, _b, k);
      _d.subVectors(_v, _prev);
      const l = _d.length();
      dummy.position.addVectors(_prev, _v).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(UP, _d.normalize());
      // Grosor mínimo según la distancia, para que no desaparezca a lo lejos
      const r = Math.max(0.0022 + gear.line * 0.0003, dummy.position.distanceTo(camera.position) * 0.0008);
      dummy.scale.set(r, l, r);
      dummy.updateMatrix();
      line.setMatrixAt(i - 1, dummy.matrix);
      _prev.copy(_v);
    }
    line.instanceMatrix.needsUpdate = true;
  }

  redress = build;
  build();
  return { rod, tip, bobber, quill, lure, line, ring, dots, dotArr, dotGeo, updateLine };
}
~~~~

## src\game\input.js

~~~~js
import { WORLD } from '../config.js';

// ---------- Entrada global: teclado, clic y guardado al salir ----------
export function bindGlobalInput(app) {
  for (const ev of ['pointerdown', 'keydown']) {
    window.addEventListener(ev, () => app.audio.unlock(), { capture: true });
  }

  app.canvas.addEventListener('pointerdown', () => {
    if (app.mode === 'walk' && app.started && !app.overlaysOpen() && !app.cinema.busy && !app.player.locked) {
      app.player.lock(() => app.ui.setResume(true));
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat || !app.started) return;
    const tag = e.target?.tagName;
    // Escape pasa también desde el buscador o un deslizador: si no, no cerraba nada
    const typing = tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA';
    if (typing && e.code !== 'Escape') return;
    if (typing) e.target.blur();
    if (app.ending.isOpen) return;

    // El menú nunca pisa una cinemática.
    if (e.code === 'KeyM') { if (!app.cinema.busy) app.toggleMenu(); return; }

    // Escape cierra lo que esté abierto, en orden de prioridad.
    if (e.code === 'Escape') {
      if (app.ui.guideOpen) app.ui.closeGuide();
      else if (app.ui.audioOpen) app.ui.closeAudio();
      else if (app.menu.isOpen) { app.menu.close(); if (app.mode === 'walk') app.ui.setResume(true); }
      else if (app.shop.isOpen) app.shop.close();
      else if (app.ui.collectionOpen) { app.ui.closeCollection(); if (app.mode === 'walk') app.ui.setResume(true); }
      return;
    }

    // Con el menú de pausa abierto no se abre nada detrás.
    if (app.menu.isOpen) return;

    if (e.code === 'KeyG') {
      if (app.ui.guideOpen) {
        app.ui.closeGuide();
        if (app.mode === 'walk') app.player.lock(() => app.ui.setResume(true));
      } else {
        if (app.cinema.busy) return;
        app.shop.close(); app.ui.closeCollection(); app.ui.closeAudio();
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
        app.ui.closeCollection(); app.ui.closeAudio(); app.ui.closeGuide();
        app.shop.toggle();
      }
      return;
    }

    // El resto de teclas sí respetan overlaysOpen().
    if (app.overlaysOpen() || app.cinema.busy) return;

    if (e.code === 'KeyE') {
      if (app.mode === 'fish') {
        if (app.spot === 'boat') app.standBoat(); else app.standUp();
        return;
      }
      if (app.mode === 'sail') {
        if (app.boat.nearCircle()) app.sitBoat();
        else if (app.boat.nearMooring()) app.disembarkBoat();
        else { app.audio.play('deny'); app.ui.toast('Acércate a la zona de pesca para pescar, o al muelle para bajar', 'warn'); }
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
~~~~

## src\game\loop.js

~~~~js
import * as THREE from 'three';
import { TIME, WORLD, CINE_MODES } from '../config.js';
import { SAVE_EVERY } from '../save.js';

// ---------- Bucle principal ----------
export function startLoop(app) {
  const clock = new THREE.Clock();
  let t = 0;
  let fpsTime = 0;
  let frames = 0;
  let gullTimer = 6 + Math.random() * 8;
  let ambTimer = 0;
  let saveTimer = 0;
  const vistaTarget = new THREE.Vector3();

  function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    const cineMode = CINE_MODES.has(app.mode);
    const frozen = !app.started || app.overlaysOpen() || cineMode;
    app.daynight.speed = frozen ? 0 : (TIME.speeds[app.speedKey] ?? TIME.speeds[TIME.defaultSpeed]);
    app.daynight.update(dt);
    if (app.cinema.busy) app.cinema.update(dt);
    if (!frozen) {
      app.game.playtime += dt;
      if (app.mode === 'walk') app.player.update(dt);
      else if (app.mode === 'fish') app.fishing.update(dt, t);
      saveTimer += dt;
      if (saveTimer >= SAVE_EVERY) { saveTimer = 0; app.saveNow(); }
    }

    app.boat.update(dt, t, frozen ? 'idle' : app.mode, app.daynight.night, app.stage.parts.lampLevel.value);

    // La vista cenital del señuelo mueve la cámara: no la pisamos
    if (!app.cinema.busy && (app.mode === 'sail' || (app.mode === 'fish' && app.spot === 'boat'))) {
      if (!app.fishing.cameraOverride) {
        const p = app.boat.seatPose();
        app.stage.camera.position.set(p.x, p.y, p.z);
        if (app.mode === 'sail') {
          app.stage.camera.rotation.set(p.pitch, p.yaw, app.boat.roll * 0.35);
        }
      }
    }

    if (!app.started) {
      app.stage.camera.position.set(6 + Math.sin(t * 0.1) * 0.6, 3.2, 15.5);
      vistaTarget.set(0, 1.2, -20);
      app.stage.camera.lookAt(vistaTarget);
    }

    // ---------- Avisos de interacción ----------
    if (app.started && !app.overlaysOpen() && !app.cinema.busy) {
      if (app.mode === 'walk') {
        const p = app.player.pose();
        if (Math.hypot(p.x - WORLD.chair.x, p.z - WORLD.chair.z) < WORLD.chair.r) app.ui.setPrompt('Sentarte a pescar · La Orilla');
        else if (Math.hypot(p.x - WORLD.bed.x, p.z - WORLD.bed.z) < WORLD.bed.r) app.ui.setPrompt('Dormir hasta el amanecer');
        else if (app.boat.nearMooringFrom(p)) {
          app.ui.setPrompt(app.game.boatUnlocked ? 'Subir a la barca' : 'Barca del farero · bloqueada');
        } else app.ui.setPrompt(null);
      } else if (app.mode === 'sail') {
        if (app.boat.nearCircle()) app.ui.setPrompt('Pescar aquí · Mar Abierto');
        else if (app.boat.nearMooring()) app.ui.setPrompt('Bajar al muelle');
        else app.ui.setPrompt(null);
      } else if (app.mode === 'fish') {
        app.ui.setPrompt(app.fishing.state === 'idle'
          ? (app.spot === 'boat' ? 'Dejar de pescar · volver al timón' : 'Levantarte de la silla')
          : null);
      }
    } else if (!app.cinema.busy) {
      app.ui.setPrompt(null);
    }

    // "Haz clic para volver": se decide aquí, así vale para cualquier forma de cerrar un panel
    app.ui.setResume(app.started && app.mode === 'walk' && !app.player.locked
      && !app.overlaysOpen() && !app.cinema.busy);

    // ---------- HUD de navegación ----------
    if (app.mode === 'sail' && app.started && !app.overlaysOpen()) {
      app.ui.setSail({
        speed: app.boat.speed,
        circle: app.boat.distToCircle(),
        pier: app.boat.distToPier(),
        bearing: app.boat.bearingToCircle(),
        hint: app.boat.nearCircle() ? 'E · Pescar aquí'
          : app.boat.nearMooring() ? 'E · Bajar al muelle'
            : app.boat.bumped ? '⚠ No te salgas del canal' : '',
      });
    } else {
      app.ui.setSail(null);
    }

    app.island.setRodTaken(app.mode === 'fish');
    app.island.setBeacon(app.mode === 'walk' && app.started);
    app.stage.update(dt, t);
    app.water.update(t);
    app.life.update(dt, t, app.fishing.lure);
    app.wildlife.update(dt, t, app.daynight.night);
    app.particles.update(dt);
    app.island.update(t, app.daynight.night, app.stage.parts.lampLevel.value);
    app.audio.update(dt, t);
    app.music.update(dt);
    app.ui.setTime(app.daynight.hour, app.game.day, app.daynight.night);
    ambTimer += dt;
    if (ambTimer >= 0.5) {
      ambTimer = 0;
      app.audio.setNight(app.daynight.night);
    }
    gullTimer -= dt;
    if (gullTimer <= 0) {
      gullTimer = 8 + Math.random() * 10;
      if (app.started && app.daynight.night < 0.4) app.audio.gull();
    }
    app.stage.renderer.render(app.stage.scene, app.stage.camera);
    frames++;
    fpsTime += dt;
    if (fpsTime >= 0.5) {
      app.ui.setFps(Math.round(frames / fpsTime), app.stage.getScale());
      frames = 0;
      fpsTime = 0;
    }
  }
  loop();
}
~~~~

## src\game\modes.js

~~~~js
import { WORLD, WINDOWS, inWindow } from '../config.js';

const WALK_HINT = 'WASD moverte · Shift correr · E interactuar · G guía · Esc cursor · M menú';

// ---------- Sentarse, levantarse, navegar y dormir ----------
// Cada transición es una cinemática corta con el reloj y la entrada congelados.
// Las de barca CONGELAN el cabeceo del casco para que la cámara acabe exactamente
// donde la barca está, sin corrección de último frame.
export function createModes(app) {
  function sitDown() {
    app.mode = 'sit';
    app.spot = 'chair';
    app.player.unlock();
    app.ui.setMode('cine');
    app.audio.play('sit');
    app.cinema.move({
      pos: WORLD.seat, pitch: WORLD.seat.pitch, yaw: WORLD.seat.yaw,
      dur: 2.3, lift: 0.18,
      onDone: () => {
        app.mode = 'fish';
        app.stage.camera.position.set(WORLD.seat.x, WORLD.seat.y, WORLD.seat.z);
        app.fishing.enter({ yaw: WORLD.seat.yaw, pitch: WORLD.seat.pitch });
        app.ui.setMode('fish');
        app.syncHud();
        app.saveNow();
        if (!app.firstSitDone) {
          app.firstSitDone = true;
          app.ui.toast('Coges la caña al sentarte. E para levantarte.', 'warn');
        }
      },
    });
  }

  function standUp() {
    if (app.mode !== 'fish' || app.fishing.state !== 'idle') return;
    app.mode = 'stand';
    app.fishing.exit();
    app.ui.setMode('cine');
    app.audio.play('stand');
    const eye = { x: WORLD.stand.x, y: WORLD.stand.y + WORLD.eye, z: WORLD.stand.z };
    app.cinema.move({
      pos: eye, pitch: -0.02, yaw: WORLD.stand.yaw,
      dur: 1.9, lift: 0.22,
      onDone: () => {
        app.mode = 'walk';
        app.player.setPose(WORLD.stand.x, WORLD.stand.y, WORLD.stand.z, WORLD.stand.yaw, -0.02);
        app.ui.setMode('walk');
        app.ui.setHint(WALK_HINT, 'walk');
        app.syncHud();
        app.ui.setResume(true);
        app.saveNow();
      },
    });
  }

  function boardBoat() {
    if (app.mode !== 'walk' || !app.game.boatUnlocked) return;
    app.mode = 'board';
    app.player.unlock();
    app.ui.setMode('cine');
    app.audio.play('sit');
    app.boat.board();
    app.boat.freeze(true);
    const p = app.boat.seatPose();
    app.cinema.move({
      pos: { x: p.x, y: p.y, z: p.z }, pitch: p.pitch, yaw: p.yaw,
      dur: 1.8, lift: 0.3,
      onDone: () => {
        app.boat.freeze(false);
        app.mode = 'sail';
        app.ui.setMode('sail');
        app.ui.setHint('W/S remar · A/D girar · sigue las linternas · E pescar o bajar', 'normal');
        app.syncHud();
        app.saveNow();
        if (!app.firstSailDone) {
          app.firstSailDone = true;
          app.ui.toast('Las linternas marcan el paso entre las rocas. No puedes salirte de él.', 'warn');
        }
      },
    });
  }

  function disembarkBoat() {
    if (app.mode !== 'sail' || !app.boat.nearMooring()) return;
    app.mode = 'disembark';
    app.ui.setMode('cine');
    app.audio.play('stand');
    app.boat.freeze(true);
    const r = WORLD.pierReturn;
    app.cinema.move({
      pos: { x: r.x, y: r.y + WORLD.eye, z: r.z }, pitch: -0.02, yaw: r.yaw,
      dur: 1.8, lift: 0.3,
      onDone: () => {
        app.boat.freeze(false);
        app.boat.moor();
        app.mode = 'walk';
        // En tierra la zona vuelve a ser la Orilla
        app.spot = 'chair';
        app.player.setPose(r.x, r.y, r.z, r.yaw, -0.02);
        app.ui.setMode('walk');
        app.ui.setHint(WALK_HINT, 'walk');
        app.syncHud();
        app.ui.setResume(true);
        app.saveNow();
      },
    });
  }

  // Fondear: la barca se recoloca con la pantalla en negro, sin salto visible
  function sitBoat() {
    if (app.mode !== 'sail' || !app.boat.nearCircle()) return;
    app.mode = 'sitBoat';
    app.spot = 'boat';
    app.ui.setMode('cine');
    app.audio.play('sit');
    app.boat.freeze(true);
    const seatCamera = () => {
      const p = app.boat.seatPose();
      app.stage.camera.position.set(p.x, p.y, p.z);
      app.stage.camera.rotation.set(p.pitch, p.yaw, 0);
      return p;
    };
    app.cinema.fade({
      onBlack: () => {
        app.boat.anchor();
        app.boat.freeze(false);
        app.audio.play('splash');
        seatCamera();
      },
      onDone: () => {
        app.mode = 'fish';
        const q = seatCamera();
        app.fishing.enter({ yaw: q.yaw, pitch: q.pitch });
        app.ui.setMode('fish');
        app.ui.toast('Mar Abierto: hasta 34 m de lance y peces que no se acercan a la orilla', 'warn');
        app.syncHud();
        app.saveNow();
      },
    });
  }

  function standBoat() {
    if (app.mode !== 'fish' || app.fishing.state !== 'idle') return;
    app.mode = 'standBoat';
    app.fishing.exit();
    app.ui.setMode('cine');
    app.audio.play('stand');
    app.boat.freeze(true);
    const p = app.boat.seatPose();
    app.cinema.move({
      // Acaba justo en el asiento; el arco "lift" ya da la sensación de incorporarse
      pos: { x: p.x, y: p.y, z: p.z }, pitch: p.pitch, yaw: p.yaw,
      dur: 1.5, lift: 0.22,
      onDone: () => {
        app.boat.freeze(false);
        // Sin volver a 'sailing' el timón se queda muerto
        app.boat.board();
        app.mode = 'sail';
        app.ui.setMode('sail');
        app.ui.setHint('W/S remar · A/D girar · E pescar en la zona de pesca o bajar al muelle', 'normal');
        app.syncHud();
        app.saveNow();
      },
    });
  }

  function sleepBed() {
    if (app.mode !== 'walk') return;
    if (!inWindow(app.daynight.hour, WINDOWS.noche)) {
      app.audio.play('deny');
      app.ui.toast('Solo se duerme de noche · de 20:30 a 05:00', 'bad');
      return;
    }
    app.mode = 'sleep';
    app.player.unlock();
    app.ui.setMode('cine');
    let unlockedNow = false;
    app.cinema.fade({
      onBlack: () => {
        // Siempre se despierta en un amanecer nuevo, también de madrugada
        app.game.day++;
        app.daynight.setHour(WORLD.dawn);
        app.audio.play('sleep');
        if (app.game.shoreDone && !app.game.boatUnlocked) {
          app.game.boatUnlocked = true;
          app.boat.setUnlocked(true);
          app.boat.moor();
          unlockedNow = true;
        }
      },
      onDone: () => {
        app.mode = 'walk';
        app.ui.setMode('walk');
        app.ui.setResume(true);
        app.syncHud();
        app.saveNow();
        if (unlockedNow) {
          app.audio.play('unlock');
          app.ui.toast('🚤 ¡La barca del farero es tuya! Está amarrada al muelle: súbete con E', 'warn');
        } else {
          app.ui.toast(`Has dormido hasta el amanecer · Día ${app.game.day}`, 'warn');
        }
      },
    });
  }

  return { sitDown, standUp, boardBoat, disembarkBoat, sitBoat, standBoat, sleepBed };
}
~~~~

## src\game\panels.js

~~~~js
import { QUALITY, DEFAULT_QUALITY, CATCHABLE_SPECIES } from '../config.js';

// ---------- Menú, final, calidad y audio ----------
export function createPanels(app) {
  const overlaysOpen = () =>
    app.ui.collectionOpen || app.ui.audioOpen || app.ui.guideOpen ||
    app.shop.isOpen || app.menu.isOpen || app.ending.isOpen;

  function applyQuality(name) {
    app.quality = QUALITY[name] ? name : DEFAULT_QUALITY;
    const cfg = app.stage.setQuality(app.quality);
    app.water.setQuality(cfg);
    app.particles.setQuality(cfg);
    app.wildlife.setQuality(cfg);
    app.ui.setQualityValue(app.quality);
  }

  function syncAudioUI() {
    app.ui.setSound(!app.audio.muted);
    app.ui.setVolumes(app.audio.sfxVolume, app.audio.musicVolume);
  }

  function showEnding() {
    app.music.set('none');
    app.audio.play('victory');
    app.saveNow();
    app.ending.show({
      day: app.game.day,
      catches: app.game.catches,
      species: Math.min(app.registered(), CATCHABLE_SPECIES),
      total: CATCHABLE_SPECIES,
      earned: app.game.earned,
      best: app.game.best,
      playtime: app.game.playtime,
      rey: app.game.rey ?? { cm: 0, kg: 0 },
    });
  }

  const menuInfo = () => ({
    day: app.game.day,
    coins: app.game.coins,
    species: app.registered(),
    completed: app.game.allDone || app.game.completed,
    savedAt: Date.now(),
  });

  function toggleMenu() {
    if (app.cinema.busy) return;
    if (app.menu.isOpen) {
      app.menu.close();
      if (app.mode === 'walk') app.ui.setResume(true);
      return;
    }
    app.player.unlock();
    app.ui.closeCollection();
    app.ui.closeAudio();
    app.ui.closeGuide();
    app.shop.close();
    app.saveNow();
    app.menu.showPause(app.menuInfo());
  }

  return { overlaysOpen, applyQuality, syncAudioUI, showEnding, menuInfo, toggleMenu };
}
~~~~

## src\game\progress.js

~~~~js
import {
  RODS, REELS, LINES, SPECIES, SHORE_SPECIES, SEA_SPECIES, AVAILABLE_SPECIES,
  NEW_SPECIES_BONUS, MAR_TIER, speciesZone, isAvailable,
} from '../config.js';

// ---------- Monedas, capturas y HUD ----------
export function createProgress(app) {
  const zoneCount = (zone) => SPECIES.filter(
    (s) => speciesZone(s) === zone && app.game.collection.has(s.id)
  ).length;
  const registered = () => SPECIES.filter((s) => isAvailable(s) && app.game.collection.has(s.id)).length;

  function walkObjective() {
    const g = app.game;
    if (g.allDone) return '🏁 <b>Todo lo disponible, completado.</b> El Abismo y el Rey llegan en la próxima actualización.';
    if (g.boatUnlocked) {
      return `🚤 Barca en el muelle: <b>E</b> para subir, sigue el canal y pesca el <b>Mar Abierto</b> (${zoneCount('medio')}/${SEA_SPECIES}).`;
    }
    if (g.shoreDone) return '🌙 Has vaciado la orilla. <b>Duerme en la choza de noche</b>: el farero tiene algo para ti.';
    if (g.catches > 0) {
      return `🎣 Orilla: <b>${zoneCount('orilla')}/${SHORE_SPECIES}</b> especies · techo 18 m. Vuelve a la silla con <b>E</b>.`;
    }
    return '🚶 Sal de la choza: el <b>muelle</b> y su silla te esperan al sur. Sigue el sendero.';
  }

  function sailObjective() {
    return '🚤 Sigue las <b>linternas</b>. Llega a la zona de pesca, en la ensenada del arco, y pulsa <b>E</b>.';
  }

  function syncHud() {
    app.ui.setCoins(app.game.coins);
    app.ui.setStats(app.game.catches, registered());
    app.ui.setGear(app.getGear());
    if (app.mode === 'fish') app.ui.setZoneProgress(zoneCount('orilla'), zoneCount('medio'), app.game);
    else if (app.mode === 'sail') app.ui.setObjective(sailObjective());
    else app.ui.setObjective(walkObjective());
    app.shop.refresh();
    if (app.ui.collectionOpen) app.ui.renderCollection(app.game, app.daynight.hour, app.spot);
  }

  function spend(n) {
    if (app.game.coins < n) {
      app.audio.play('deny');
      app.ui.toast('No tienes monedas para ese cebo', 'bad');
      return false;
    }
    app.game.coins -= n;
    app.syncHud();
    return true;
  }

  function onCast(bait) {
    return bait.cost > 0 ? app.spend(bait.cost) : true;
  }

  // Un aviso por mejora, y solo si la tienda ya la vende
  function checkAfford() {
    for (const [key, list, art] of [['rod', RODS, 'la'], ['reel', REELS, 'el'], ['line', LINES, 'el']]) {
      const next = list[app.game[key]];
      if (!next || app.game.coins < next.price || app.affordSeen[key] >= next.level) continue;
      if (next.level >= MAR_TIER && !app.game.boatUnlocked) continue;
      app.affordSeen[key] = next.level;
      app.ui.notice(`Ya te llega para ${art} ${next.name} · abre la tienda (T)`);
      return;
    }
  }

  function onCatch(data) {
    const had = app.game.collection.has(data.sp.id);
    const bonus = had ? 1 : NEW_SPECIES_BONUS;
    const entry = app.game.collection.get(data.sp.id) ?? { count: 0, bestCm: 0 };
    entry.count++;
    entry.bestCm = Math.max(entry.bestCm, data.cm);
    app.game.collection.set(data.sp.id, entry);
    app.game.lastCatchId = data.sp.id;
    const gain = data.value * bonus;
    app.game.coins += gain;
    app.game.earned += gain;
    app.game.catches++;
    const isRecord = app.game.best && data.cm > app.game.best.cm;
    if (!app.game.best || data.cm > app.game.best.cm) {
      app.game.best = { id: data.sp.id, name: data.sp.name, cm: data.cm };
    }
    if (data.sp.legend) {
      app.game.rey = { cm: data.cm, kg: data.kg };
      if (!app.game.completed) { app.game.completed = true; app.pendingEnding = true; }
    }
    app.syncHud();
    app.ui.showCard(data, !had, bonus);
    app.audio.play('coin');
    app.saveNow();
    if (data.sp.legend) return;

    // ---------- Avisos: todos hacen cola ----------
    if (!had) app.ui.notice(`📖 Nueva especie: ${data.sp.name} · ${registered()}/${AVAILABLE_SPECIES}`);
    if (isRecord) app.ui.notice(`🏆 Nuevo récord: ${data.sp.name} de ${data.cm} cm`);

    // ---------- Hitos ----------
    if (!app.game.shoreDone && zoneCount('orilla') >= SHORE_SPECIES) {
      app.game.shoreDone = true;
      app.audio.play('unlock');
      app.ui.notice('📖 ¡Orilla completada! Vuelve a la choza y duerme de noche: el farero quiere hablar contigo');
    }
    if (!app.game.seaDone && zoneCount('medio') >= SEA_SPECIES) {
      app.game.seaDone = true;
      app.audio.play('unlock');
      app.ui.notice('🌊 ¡Mar Abierto completado! El farero se queda mirando el horizonte');
    }
    if (!app.game.allDone && registered() >= AVAILABLE_SPECIES) {
      app.game.allDone = true;
      app.audio.play('victory');
      app.ui.notice('🏁 Ya tienes todo lo disponible. El Abismo y el Rey llegan en la próxima actualización');
    }
    app.checkAfford();
    app.syncHud();
    app.saveNow();
  }

  return { syncHud, spend, onCast, checkAfford, onCatch, walkObjective, sailObjective, zoneCount, registered };
}
~~~~

## src\game\saving.js

~~~~js
import { TIME, WORLD } from '../config.js';
import { serialize, writeLocal, downloadJson, pickFile } from '../save.js';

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
    if (!app.started || app.loading || app.cinema.busy) return false;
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
      app.music.set('game');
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

  function enterBoatSeat() {
    app.spot = 'boat';
    app.mode = 'fish';
    app.boat.anchor();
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
    app.ui.setHint('W/S remar · A/D girar · E pescar en la zona de pesca o bajar al muelle', 'normal');
  }

  function applyData(d) {
    app.loading = true;
    const g = app.game;
    g.coins = d.coins; g.catches = d.catches;
    g.rod = d.rod; g.reel = d.reel; g.line = d.line; g.bait = d.bait;
    g.day = d.day; g.playtime = d.playtime; g.earned = d.earned;
    g.best = d.best; g.completed = d.completed; g.rey = d.rey;
    g.boatUnlocked = d.boatUnlocked; g.shoreDone = d.shoreDone;
    g.seaDone = d.seaDone; g.allDone = d.allDone;
    g.lastCatchId = null;
    g.collection.clear();
    for (const [id, count, bestCm] of d.collection) g.collection.set(id, { count, bestCm });
    app.affordSeen.rod = g.rod;
    app.affordSeen.reel = g.reel;
    app.affordSeen.line = g.line;
    app.firstSitDone = g.catches > 0;
    app.firstSailDone = g.boatUnlocked;
    app.pendingEnding = false;
    app.ui.clearNotices();
    app.ui.closeCollection();
    app.ui.closeAudio();
    app.shop.close();
    app.ending.hide();
    app.daynight.setHour(d.hour);
    app.speedKey = d.speed;
    app.ui.setSpeedValue(app.speedKey);
    app.applyQuality(d.quality);
    app.boat.setUnlocked(g.boatUnlocked);
    app.boat.moor();
    if (d.seated && d.spot === 'boat' && g.boatUnlocked) enterBoatSeat();
    else if (d.seated) enterChair();
    else if (d.sailing && g.boatUnlocked) enterSail(d);
    else {
      app.mode = 'walk';
      app.spot = 'chair';
      app.fishing.exit();
      app.player.setPose(d.player.x, d.player.y, d.player.z, d.player.yaw, d.player.pitch);
      app.ui.setMode('walk');
      app.ui.setHint('WASD moverte · Shift correr · E interactuar · G guía · Esc cursor · M menú', 'walk');
    }
    app.syncHud();
    app.loading = false;
  }

  function newGame() {
    app.loading = true;
    const g = app.game;
    g.coins = 0; g.catches = 0;
    g.rod = 1; g.reel = 1; g.line = 1; g.bait = 'pan';
    g.collection.clear();
    g.lastCatchId = null;
    g.day = 1; g.playtime = 0; g.earned = 0; g.best = null;
    g.completed = false; g.rey = null;
    g.boatUnlocked = false; g.shoreDone = false; g.seaDone = false; g.allDone = false;
    app.affordSeen.rod = 1;
    app.affordSeen.reel = 1;
    app.affordSeen.line = 1;
    app.firstSitDone = false;
    app.firstSailDone = false;
    app.pendingEnding = false;
    app.mode = 'walk';
    app.spot = 'chair';
    app.fishing.exit();
    app.boat.setUnlocked(false);
    app.boat.moor();
    app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
    app.ui.clearNotices();
    app.ui.closeCollection();
    app.ui.closeAudio();
    app.shop.close();
    app.ending.hide();
    app.daynight.setHour(TIME.startHour);
    app.speedKey = TIME.defaultSpeed;
    app.ui.setSpeedValue(app.speedKey);
    app.ui.setMode('walk');
    app.ui.setHint('WASD moverte · Shift correr · E interactuar · G guía · Esc cursor · M menú', 'walk');
    app.loading = false;
    app.started = true;
    app.menu.close();
    app.music.set('game');
    app.syncHud();
    app.saveNow();
    app.audio.play('unlock');
    app.ui.toast('Despiertas en tu choza. El muelle te espera al sur.', 'warn');
    app.player.lock(() => app.ui.setResume(true));
  }

  return { snap, saveNow, doExport, doImport, applyData, newGame };
}
~~~~

## src\game\state.js

~~~~js
import { RODS, REELS, LINES, BAITS, DEFAULT_QUALITY, TIME, zoneById } from '../config.js';
import { dressRod } from '../fishing/tackle.js';

// ---------- Estado de la partida y de la sesión ----------
export function createState() {
  const game = {
    coins: 0,
    catches: 0,
    rod: 1,
    reel: 1,            // NUEVO: el carrete
    line: 1,
    bait: 'pan',
    collection: new Map(),
    day: 1,
    playtime: 0,
    earned: 0,
    best: null,
    completed: false,
    rey: null,
    boatUnlocked: false,
    shoreDone: false,
    seaDone: false,
    allDone: false,
    lastCatchId: null,
  };
  const app = {
    game,
    mode: 'walk',
    spot: 'chair',
    started: false,
    loading: false,
    quality: DEFAULT_QUALITY,
    speedKey: TIME.defaultSpeed,
    pendingEnding: false,
    saveWarned: false,
    firstSitDone: false,
    firstSailDone: false,
    affordSeen: { rod: 1, reel: 1, line: 1 },
  };
  app.getGear = () => {
    // La caña en mano se viste según el equipo actual (solo rehace si cambia)
    dressRod(game.rod, game.reel, game.line);
    return {
      rod: RODS[game.rod - 1],
      reel: REELS[game.reel - 1],
      line: LINES[game.line - 1],
      bait: BAITS.find((b) => b.id === game.bait) ?? BAITS[0],
      // La pesca lo mira antes de cargar el lance
      coins: game.coins,
    };
  };
  app.currentZone = () => zoneById(app.spot === 'boat' ? 'medio' : 'orilla');
  return app;
}
~~~~

## src\geometry.js

~~~~js
import * as THREE from 'three';

// ---------- Geometría común ----------
// Piezas con color en los vértices, listas para fusionar en una sola malla.

// mergeGeometries exige que todas las piezas tengan los mismos atributos
function ensureAttrs(geometry) {
  const count = geometry.attributes.position.count;
  if (!geometry.attributes.uv) geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!geometry.attributes.color) geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  if (!geometry.index) {
    const idx = [];
    for (let i = 0; i < count; i++) idx.push(i);
    geometry.setIndex(idx);
  }
  return geometry;
}

export function paint(geometry, hex) {
  ensureAttrs(geometry);
  const c = new THREE.Color(hex);
  const count = geometry.attributes.position.count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { data[i * 3] = c.r; data[i * 3 + 1] = c.g; data[i * 3 + 2] = c.b; }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

export function box(parts, w, h, d, hex, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function cyl(parts, rT, rB, h, hex, x, y, z, seg = 8) {
  const g = new THREE.CylinderGeometry(rT, rB, h, seg);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function cone(parts, r, h, hex, x, y, z, seg = 7) {
  const g = new THREE.ConeGeometry(r, h, seg);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}
~~~~

## src\island.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD } from './config.js';
import { createTerrain, groundAt, surfaceAt } from './island/terrain.js';
import { createHut } from './island/hut.js';
import { createProps } from './island/props.js';
import { createVegetation } from './island/vegetation.js';

// ---------- La isla ----------
// Un mapa ÚNICO: nada de semillas. La altura del terreno sale de constantes,
// así que es idéntica para todo el mundo y en toda partida. La misma función
// analítica que dibuja el terreno sirve de colisión: los pies pisan lo que se ve.
// Todo lo estático se fusiona en UNA malla con colores en los vértices.
export function createIsland(scene, camera) {
  const circles = [];   // { x, z, r }
  const boxes = [];     // { x0, z0, x1, z1 }
  const parts = [];
  const shadows = [];
  const addShadow = (x, z, r, stretch = 1) => {
    const g = new THREE.CircleGeometry(r, 14);
    g.scale(1, stretch, 1);
    g.rotateX(-Math.PI / 2);
    g.translate(x, groundAt(x, z) + 0.02, z);
    shadows.push(g);
  };
  const ctx = { parts, circles, boxes, addShadow };
  const seat = WORLD.seat;
  // El orden importa: es el mismo en el que se construía antes
  createTerrain(scene);
  const { windowMat, lanternMat, hutLight } = createHut(scene, ctx);
  const { chairRod, pathLampMat } = createProps(scene, ctx);
  createVegetation(ctx);
  // OPTIMIZACIÓN: Phong mate en vez de Standard para toda la isla fusionada.
  const staticMesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  scene.add(staticMesh);
  const shadowMesh = new THREE.Mesh(
    mergeGeometries(shadows, false),
    new THREE.MeshBasicMaterial({ color: 0x081420, transparent: true, opacity: 0.24, depthWrite: false })
  );
  shadowMesh.renderOrder = 1;
  scene.add(shadowMesh);

  // ---------- Baliza de la silla ----------
  // Un halo dorado que flota sobre la silla SOLO mientras caminas: es la forma
  // de encontrar el sitio de pesca desde cualquier punto de la isla.
  const beaconMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0xffd54a) }, uStrength: { value: 0.5 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const beacon = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), beaconMat);
  beacon.renderOrder = 6;
  beacon.visible = false;
  scene.add(beacon);

  return {
    groundAt,
    surfaceAt,
    circles,
    boxes,
    setRodTaken(v) { chairRod.visible = !v; },
    setBeacon(v) { beacon.visible = v; },
    update(t, night, lamp) {
      const flicker = 1 + Math.sin(t * 9.1) * 0.07 + Math.sin(t * 21.3) * 0.03;
      windowMat.emissiveIntensity = lamp * 0.55 * flicker;
      lanternMat.emissiveIntensity = lamp * 0.9 * flicker;
      pathLampMat.emissiveIntensity = lamp * 0.8 * flicker;
      hutLight.intensity = (0.12 + night * 1.5) * flicker;
      if (beacon.visible) {
        beacon.position.set(seat.x, 2.35 + Math.sin(t * 1.6) * 0.12, seat.z);
        beacon.lookAt(camera.position);
        beaconMat.uniforms.uStrength.value = 0.3 + 0.18 * Math.sin(t * 2.2);
      }
    },
  };
}
~~~~

## src\island\hut.js

~~~~js
import * as THREE from 'three';
import { paint, box, cyl } from '../geometry.js';
import { HUT, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

const STONE = 0x7a7c80, STONE_D = 0x5e6066, TRIM = 0xe6dcc4;
const ROOF = 0x9a4a34, ROOF_D = 0x7e3a2a;

// Triángulo suelto (para los frontones del tejado), con normal y doble cara
function tri(parts, a, b, c, hex) {
  const g = new THREE.BufferGeometry();
  const verts = new Float32Array([...a, ...b, ...c, ...a, ...c, ...b]);
  g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  g.computeVertexNormals();
  parts.push(paint(g, hex));
}

// Faldón inclinado sobre el eje X
function slab(parts, w, h, d, hex, x, y, z, angle) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.rotateX(angle);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

export function createHut(scene, { parts, circles, boxes }) {
  // ---------- La casa del farero ----------
  const { cx, cz, hx, hz, floor, wallH, wallT, doorW, porch } = HUT;
  const top = floor + wallH;
  const front = cz - hz, back = cz + hz, edge = front - porch;

  // cimiento de piedra y escalón
  for (const [w, d, x, z] of [
    [hx * 2 + 0.2, 0.25, cx, back], [hx * 2 + 0.2, 0.25, cx, edge],
    [0.25, hz * 2 + porch, cx - hx, cz - porch / 2], [0.25, hz * 2 + porch, cx + hx, cz - porch / 2],
  ]) box(parts, w, 0.55, d, STONE_D, x, floor - 0.36, z);
  box(parts, 2.0, 0.14, 0.4, STONE, cx, floor - 0.14, edge - 0.25);

  // suelo de tablas, dentro y en el porche
  const depth = hz * 2 + porch, n = 14;
  for (let i = 0; i < n; i++) {
    box(parts, hx * 2, 0.08, depth / n - 0.025, i % 2 ? WOOD : WOOD_D, cx, floor - 0.04, edge + (i + 0.5) * depth / n);
  }

  // paredes de tablas horizontales
  const wall = (x0, z0, x1, z1) => {
    for (let i = 0; i < 9; i++) {
      const h = wallH / 9;
      box(parts, x1 - x0, h - 0.012, z1 - z0, i % 2 ? WOOD : 0x80603f, (x0 + x1) / 2, floor + (i + 0.5) * h, (z0 + z1) / 2);
    }
    boxes.push({ x0, z0, x1, z1 });
  };
  wall(cx - hx, back - wallT, cx + hx, back);
  wall(cx - hx, front, cx - hx + wallT, back);
  wall(cx + hx - wallT, front, cx + hx, back);
  wall(cx - hx, front, cx - doorW / 2, front + wallT);
  wall(cx + doorW / 2, front, cx + hx, front + wallT);
  // dintel, marco de puerta y esquineras
  box(parts, doorW, wallH - 2.15, wallT, WOOD_D, cx, floor + 2.15 + (wallH - 2.15) / 2, front + wallT / 2);
  for (const s of [-1, 1]) box(parts, 0.1, 2.15, wallT + 0.08, TRIM, cx + s * doorW / 2, floor + 1.075, front + wallT / 2);
  box(parts, doorW + 0.2, 0.1, wallT + 0.08, TRIM, cx, floor + 2.2, front + wallT / 2);
  for (const x of [cx - hx, cx + hx]) {
    for (const z of [front, back]) box(parts, 0.2, wallH, 0.2, POST, x, floor + wallH / 2, z);
  }

  // tejado a dos aguas con hileras de tejas y frontones en los costados
  const rise = 1.5, run = hz + 0.45, k = rise / hz, a = Math.atan(k);
  for (const s of [-1, 1]) {
    slab(parts, hx * 2 + 0.7, 0.1, run / Math.cos(a), ROOF_D, cx, top + rise - k * run / 2, cz + s * run / 2, s * a);
    for (let i = 0; i < 6; i++) {
      const d = (i + 0.5) * run / 6;
      slab(parts, hx * 2 + 0.75, 0.05, run / 6 / Math.cos(a) + 0.03, i % 2 ? ROOF : 0xa85a3e,
        cx, top + rise - k * d + 0.09, cz + s * d, s * a);
    }
  }
  box(parts, hx * 2 + 0.8, 0.14, 0.22, POST, cx, top + rise + 0.1, cz);
  for (const s of [-1, 1]) {
    const x = cx + s * (hx - 0.02);
    tri(parts, [x, top, front], [x, top, back], [x, top + rise, cz], WOOD_D);
  }

  // porche: tejadillo, postes y barandillas laterales
  slab(parts, hx * 2 + 0.4, 0.08, 1.76, ROOF_D, cx, floor + 2.08, front - 0.85, -0.2);
  for (const x of [cx - hx + 0.1, cx - 1.2, cx + 1.2, cx + hx - 0.1]) {
    cyl(parts, 0.07, 0.08, 1.85, TRIM, x, floor + 0.925, edge + 0.12, 8);
    circles.push({ x, z: edge + 0.12, r: 0.09 });
  }
  for (const s of [-1, 1]) {
    const x = cx + s * (hx - 0.1);
    box(parts, 0.08, 0.08, porch, TRIM, x, floor + 0.95, front - porch / 2);
    for (let i = 1; i < 5; i++) box(parts, 0.05, 0.95, 0.05, POST, x, floor + 0.475, edge + i * porch / 5);
    boxes.push({ x0: x - 0.06, z0: edge, x1: x + 0.06, z1: front });
  }

  // chimenea de piedra
  box(parts, 1.3, 1.1, 0.5, STONE, 1.6, floor + 0.55, back - wallT - 0.25);
  box(parts, 1.5, 0.1, 0.62, STONE_D, 1.6, floor + 1.15, back - wallT - 0.28);
  box(parts, 0.7, 4.3, 0.45, STONE, 1.6, floor + 2.15, back - 0.05);
  box(parts, 0.85, 0.14, 0.6, STONE_D, 1.6, floor + 4.35, back - 0.05);
  boxes.push({ x0: 0.95, z0: back - 0.65, x1: 2.25, z1: back });

  // cama contra la pared este
  box(parts, 1.15, 0.24, 2.25, WOOD_D, 5.6, floor + 0.12, 23.2);
  box(parts, 1.02, 0.16, 2.1, 0xd8d0c0, 5.6, floor + 0.32, 23.2);
  box(parts, 0.75, 0.12, 0.42, 0xf0ece0, 5.6, floor + 0.45, 24.0);
  box(parts, 1.06, 0.07, 1.35, 0x3f6a8a, 5.6, floor + 0.43, 22.7);
  box(parts, 1.2, 0.85, 0.09, POST, 5.6, floor + 0.55, 24.36);
  boxes.push({ x0: 5.02, z0: 22.05, x1: 6.2, z1: 24.4 });
  // mesa con farol y dos taburetes
  box(parts, 0.9, 0.07, 1.2, WOOD, 0.9, floor + 0.75, 22.6);
  for (const dx of [-0.36, 0.36]) {
    for (const dz of [-0.5, 0.5]) box(parts, 0.07, 0.72, 0.07, POST, 0.9 + dx, floor + 0.36, 22.6 + dz);
  }
  boxes.push({ x0: 0.45, z0: 22.0, x1: 1.35, z1: 23.2 });
  for (const z of [21.6, 23.65]) {
    cyl(parts, 0.18, 0.18, 0.06, WOOD_D, 0.9, floor + 0.45, z, 10);
    cyl(parts, 0.05, 0.07, 0.45, POST, 0.9, floor + 0.22, z, 6);
    circles.push({ x: 0.9, z, r: 0.18 });
  }
  box(parts, 0.15, 0.04, 0.15, 0x3a3226, 0.9, floor + 0.81, 22.6);
  // estantería, cofre y alfombra
  for (const h of [1.45, 1.95]) box(parts, 0.26, 0.05, 1.3, WOOD, 0.28, floor + h, 24.0);
  [0xa05038, 0x3a6a8a, 0xd8b84a, 0x4d7a50, 0x8a4a6a].forEach((hex, i) => {
    box(parts, 0.17, 0.22 + (i % 2) * 0.05, 0.11, hex, 0.28, floor + 1.6, 23.55 + i * 0.16);
  });
  box(parts, 0.7, 0.38, 0.46, 0x7a5a3a, 5.75, floor + 0.19, 21.25);
  box(parts, 0.74, 0.1, 0.5, WOOD_D, 5.75, floor + 0.43, 21.25);
  boxes.push({ x0: 5.38, z0: 21.0, x1: 6.12, z1: 21.5 });
  box(parts, 2.3, 0.02, 1.7, 0x9a4a3c, 3.2, floor + 0.012, 22.9);
  box(parts, 1.9, 0.022, 1.3, 0xc8a060, 3.2, floor + 0.014, 22.9);
  // barril fuera
  const g = groundAt(7.0, 21.0);
  cyl(parts, 0.28, 0.24, 0.62, 0x7a5a3a, 7.0, g + 0.31, 21.0, 10);
  cyl(parts, 0.29, 0.29, 0.04, 0x4a4f57, 7.0, g + 0.47, 21.0, 10);
  circles.push({ x: 7.0, z: 21.0, r: 0.32 });

  // ventanas: cristal emisivo y marco, por dentro y por fuera
  const windowMat = new THREE.MeshLambertMaterial({ color: 0x2a3a44, emissive: 0xffc46a, emissiveIntensity: 0 });
  const windowAt = (x, z, ry) => {
    const win = new THREE.Group();
    win.position.set(x, floor + 1.45, z);
    win.rotation.y = ry;
    scene.add(win);
    win.add(new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.75), windowMat));
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const [w, h, dx, dy] of [[1.0, 0.08, 0, 0.4], [1.0, 0.1, 0, -0.4], [0.08, 0.8, -0.46, 0], [0.08, 0.8, 0.46, 0], [0.04, 0.75, 0, 0]]) {
      box(parts, Math.abs(c) * w + Math.abs(s) * 0.05, h, Math.abs(s) * w + Math.abs(c) * 0.05, TRIM,
        x + c * dx, floor + 1.45 + dy, z - s * dx);
    }
  };
  for (const x of [cx - 2.0, cx + 2.0]) {
    windowAt(x, front - 0.012, Math.PI);
    windowAt(x, front + wallT + 0.012, 0);
  }
  for (const s of [-1, 1]) {
    windowAt(cx + s * (hx + 0.012), cz - 0.6, s * Math.PI / 2);
    windowAt(cx + s * (hx - wallT - 0.012), cz - 0.6, -s * Math.PI / 2);
  }

  // fuego de la chimenea y farol de la mesa: los enciende island.update
  const lanternMat = new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffa040, emissiveIntensity: 0 });
  const fire = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.04), lanternMat);
  fire.position.set(1.6, floor + 0.35, back - wallT - 0.52);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.17, 0.11), lanternMat);
  lantern.position.set(0.9, floor + 0.92, 22.6);
  scene.add(fire, lantern);
  const hutLight = new THREE.PointLight(0xffb347, 0, 12, 2);
  hutLight.position.set(2.4, floor + 1.9, 23.2);
  scene.add(hutLight);
  return { windowMat, lanternMat, hutLight };
}
~~~~

## src\island\props.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD } from '../config.js';
import { paint, box, cyl } from '../geometry.js';
import { PIER, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

// ---------- Silla, caña apoyada, barandillas, cartel y farol ----------
export function createProps(scene, { parts, circles, boxes, addShadow }) {
  // ---------- El muelle: silla, caña apoyada, cubo y barandillas ----------
  const seat = WORLD.seat;
  box(parts, 0.5, 0.06, 0.46, WOOD, seat.x, 1.06, seat.z);
  for (const [dx, dz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]])
    box(parts, 0.05, 0.45, 0.05, POST, seat.x + dx, 0.83, seat.z + dz);
  box(parts, 0.5, 0.55, 0.05, WOOD, seat.x, 1.36, seat.z + 0.26);
  circles.push({ x: seat.x, z: seat.z, r: 0.36 });
  addShadow(seat.x, seat.z, 0.42);
  cyl(parts, 0.14, 0.11, 0.2, 0x3a6a7a, 1.02, PIER.deck + 0.1, 9.85, 10);
  circles.push({ x: 1.02, z: 9.85, r: 0.16 });

  // barandillas con colisión: nadie se cae al mar ni se sale por los lados
  for (const s of [-1, 1]) {
    box(parts, 0.06, 0.05, 9.2, WOOD_D, s * 1.27, 1.04, 8.9);
    for (const z of [4.5, 6.7, 8.9, 11.1, 13.3]) box(parts, 0.05, 0.45, 0.05, POST, s * 1.27, 0.83, z);
    // Caja siempre con x0 < x1: el tope es simétrico a ambos lados.
    boxes.push({ x0: s * 1.27 - 0.05, z0: 4.3, x1: s * 1.27 + 0.05, z1: 13.55 });
  }
  box(parts, 2.6, 0.05, 0.06, WOOD_D, 0, 1.04, 4.24);
  boxes.push({ x0: -1.32, z0: 4.16, x1: 1.32, z1: 4.3 });

  // la caña apoyada en la silla: desaparece cuando te sientas (la has cogido)
  const rodParts = [];
  const shaft = new THREE.CylinderGeometry(0.012, 0.026, 1.45, 6);
  shaft.rotateZ(0.32); shaft.rotateX(-0.18);
  shaft.translate(seat.x + 0.33, 1.42, seat.z + 0.3);
  rodParts.push(paint(shaft, 0x8a5a3a));
  const grip = new THREE.CylinderGeometry(0.032, 0.032, 0.3, 6);
  grip.rotateZ(0.32); grip.rotateX(-0.18);
  grip.translate(seat.x + 0.11, 0.78, seat.z + 0.24);
  rodParts.push(paint(grip, 0x2a2018));
  // OPTIMIZACIÓN: Lambert en vez de Standard.
  const chairRod = new THREE.Mesh(mergeGeometries(rodParts, false), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(chairRod);

  // ---------- Cartel y farol del sendero ----------
  const signG = groundAt(1.35, 15.6);
  cyl(parts, 0.04, 0.05, 1.1, POST, 1.35, signG + 0.55, 15.6, 6);
  box(parts, 0.52, 0.2, 0.05, WOOD, 1.35, signG + 1.05, 15.6);
  const arrow = new THREE.ConeGeometry(0.09, 0.24, 4);
  arrow.rotateX(-Math.PI / 2);
  arrow.translate(1.35, signG + 1.05, 15.42);
  parts.push(paint(arrow, 0xd8b84a));
  circles.push({ x: 1.35, z: 15.6, r: 0.12 });

  const lampG = groundAt(1.7, 17.7);
  cyl(parts, 0.035, 0.05, 1.9, POST, 1.7, lampG + 0.95, 17.7, 6);
  box(parts, 0.16, 0.05, 0.16, 0x3a3226, 1.7, lampG + 1.98, 17.7);
  circles.push({ x: 1.7, z: 17.7, r: 0.12 });
  // OPTIMIZACIÓN: Lambert emisivo en vez de Standard.
  const pathLampMat = new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 });
  const pathLamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.12), pathLampMat);
  pathLamp.position.set(1.7, lampG + 1.88, 17.7);
  scene.add(pathLamp);

  return { chairRod, pathLampMat };
}
~~~~

## src\island\terrain.js

~~~~js
import * as THREE from 'three';

// ---------- Terreno: la forma de la isla ----------
// Colores de madera que comparten la choza y el muelle
export const WOOD = 0x8a6a4a, WOOD_D = 0x6a4a30, POST = 0x5f4a34;
export const HUT = { cx: 3.2, cz: 23.0, hx: 3.2, hz: 2.4, floor: 1.2, wallH: 2.7, wallT: 0.15, doorW: 1.5, porch: 1.6 };
export const PIER = { half: 1.3, z0: 4.3, z1: 13.6, deck: 0.61 };

// Sendero de la puerta de la choza al muelle: puntos fijos con su altura
const PATH = [
  [3.2, 20.6, 1.14], [2.2, 18.2, 0.98], [0.9, 16.0, 0.80], [0.2, 14.4, 0.66], [0.0, 13.2, 0.60],
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// smoothstep que también funciona con los bordes invertidos (a > b)
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));

export function pathInfo(x, z) {
  let best = Infinity, h = 0.8;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    // t = posición del punto proyectado sobre el tramo (0 = inicio, 1 = final).
    // La altura se interpola con esa t: el sendero es continuo, sin escalones.
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
    if (d < best) { best = d; h = lerp(a[2], b[2], t); }
  }
  return { d: best, h };
}

// ---------- Función de altura (la verdad del mundo) ----------
export function heightAt(x, z) {
  const nx = x / 30, nz = (z - 36) / 26;
  const ang = Math.atan2(nz, nx);
  const wob = 1 + 0.09 * Math.sin(ang * 2 + 0.8) + 0.05 * Math.sin(ang * 5 + 2.1);
  const r = Math.hypot(nx, nz) * wob;
  const land = ss(1.02, 0.70, r);
  let h = -1.15 + land * 2.45;
  // dos lomas fijas al norte: la isla no es un plato
  h += land * (2.1 * gauss(x, z, -13, 47, 8.5) + 1.5 * gauss(x, z, 15, 44, 7));
  // explanada de la choza
  h = lerp(h, HUT.floor - 0.06, ss(7.8, 4.8, Math.hypot(x - HUT.cx, z - HUT.cz)));
  // el sendero rebaja y alisa el camino al muelle
  const p = pathInfo(x, z);
  h = lerp(h, p.h, ss(1.7, 0.55, p.d));
  return h;
}

function onPier(x, z) {
  return Math.abs(x) <= PIER.half && z >= PIER.z0 && z <= PIER.z1;
}
function inHut(x, z) {
  return Math.abs(x - HUT.cx) < HUT.hx - HUT.wallT && Math.abs(z - HUT.cz) < HUT.hz - HUT.wallT - 0.02;
}
function onPorch(x, z) {
  const front = HUT.cz - HUT.hz;
  return Math.abs(x - HUT.cx) <= HUT.hx && z >= front - HUT.porch && z <= front + 0.2;
}

// Suelo que pisa el jugador: terreno + plataformas (muelle, porche y choza)
export function groundAt(x, z) {
  let g = heightAt(x, z);
  if (onPier(x, z)) g = Math.max(g, PIER.deck);
  if (inHut(x, z) || onPorch(x, z)) g = Math.max(g, HUT.floor);
  return g;
}

export function surfaceAt(x, z) {
  if (onPier(x, z) || inHut(x, z) || onPorch(x, z)) return 'wood';
  if (pathInfo(x, z).d < 0.9) return 'dirt';
  return heightAt(x, z) < 0.55 ? 'sand' : 'grass';
}

export function createTerrain(scene) {
  // ---------- Terreno ----------
  const SIZE = 84, SEG = 110, CZ = 32;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(0xd9c48a), cWet = new THREE.Color(0xb0986a);
  const cGrass = new THREE.Color(0x5f9a52), cGrass2 = new THREE.Color(0x4d8544);
  const cRock = new THREE.Color(0x8a8f96), cDirt = new THREE.Color(0xb09a6a);
  const cBed = new THREE.Color(0x8a7a5a);
  const tmp = new THREE.Color();
  const hash2 = (x, z) => {
    let h = Math.imul(Math.floor(x * 4), 374761393) ^ Math.imul(Math.floor(z * 4), 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) + CZ;
    const h = heightAt(x, z);
    pos.setY(i, h);
    pos.setZ(i, z);
    const v = hash2(x, z);
    if (h < 0) tmp.copy(cBed);
    else if (h < 0.28) tmp.copy(cWet).lerp(cSand, h / 0.28);
    else if (h < 0.6) tmp.copy(cSand).lerp(cGrass, ss(0.35, 0.6, h) * 0.5);
    else tmp.copy(cGrass).lerp(cGrass2, v);
    const p = pathInfo(x, z);
    if (h > 0.2) tmp.lerp(cDirt, ss(1.3, 0.5, p.d) * 0.85);
    tmp.multiplyScalar(0.92 + v * 0.12);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // roca donde la pendiente es fuerte (se lee la normal ya calculada)
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    if (nrm.getY(i) < 0.74 && pos.getY(i) > 0.3) {
      tmp.fromArray(colors, i * 3).lerp(cRock, ss(0.74, 0.55, nrm.getY(i)));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
  }
  geo.attributes.color.needsUpdate = true;
  // OPTIMIZACIÓN: Lambert en vez de Standard. El terreno es mate y sin texturas:
  // mismo aspecto, una fracción del coste por píxel. Es la superficie más grande
  // de la pantalla, así que aquí es donde más se nota.
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(terrain);
}
~~~~

## src\island\vegetation.js

~~~~js
import * as THREE from 'three';
import { paint, cyl, cone } from '../geometry.js';
import { HUT, heightAt, pathInfo } from './terrain.js';

// Generador con semilla FIJA: el bosque es "aleatorio" pero siempre el mismo
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Todo sale del mismo generador: no cambiar el orden o cambia el mapa
export function createVegetation({ parts, circles, addShadow }) {
  // ---------- Vegetación y rocas (posiciones fijas para todos) ----------
  const rand = rng(20261223);
  const treeSpots = [];
  const clearOf = (x, z) => {
    if (heightAt(x, z) < 0.7) return false;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 6.5) return false;
    if (pathInfo(x, z).d < 2.2) return false;
    if (Math.abs(x) < 2.4 && z < 15.5) return false;
    return treeSpots.every((t) => Math.hypot(t.x - x, t.z - z) > 2.6);
  };
  for (let i = 0; i < 400 && treeSpots.length < 24; i++) {
    const x = -32 + rand() * 64, z = 16 + rand() * 44;
    if (!clearOf(x, z)) continue;
    const s = 0.8 + rand() * 0.7, g = heightAt(x, z);
    treeSpots.push({ x, z });
    cyl(parts, 0.09 * s, 0.15 * s, 1.1 * s, 0x6a4a30, x, g + 0.55 * s, z, 7);
    cone(parts, 1.0 * s, 1.6 * s, 0x2f6a3a, x, g + 1.6 * s, z, 8);
    cone(parts, 0.78 * s, 1.35 * s, 0x3a7a44, x, g + 2.5 * s, z, 8);
    cone(parts, 0.5 * s, 1.0 * s, 0x2f6a3a, x, g + 3.3 * s, z, 8);
    circles.push({ x, z, r: 0.32 * s });
    addShadow(x, z, 0.9 * s);
  }
  // dos palmeras en la playa, inclinadas hacia el mar
  for (const [px, pz, lean] of [[-5.5, 16.2, 0.16], [8.0, 18.0, -0.12]]) {
    const g = heightAt(px, pz);
    let ty = g, tx = px;
    for (let k = 0; k < 3; k++) {
      const seg = new THREE.CylinderGeometry(0.09 - k * 0.015, 0.11 - k * 0.015, 0.9, 7);
      seg.rotateZ(lean);
      tx += Math.sin(lean) * 0.45; ty += 0.82;
      seg.translate(tx, ty - 0.4, pz);
      parts.push(paint(seg, 0x8a6a4a));
    }
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const fr = new THREE.BoxGeometry(1.7, 0.04, 0.4);
      fr.translate(0.85, 0, 0);
      fr.rotateZ(-0.45);
      fr.rotateY(a);
      fr.translate(tx, ty + 0.15, pz);
      parts.push(paint(fr, 0x3f8a4a));
    }
    circles.push({ x: px, z: pz, r: 0.22 });
    addShadow(px, pz, 0.8);
  }
  for (let i = 0; i < 10; i++) {
    const x = -28 + rand() * 56, z = 18 + rand() * 40;
    if (heightAt(x, z) < 0.7 || Math.hypot(x - HUT.cx, z - HUT.cz) < 5.5 || pathInfo(x, z).d < 1.8) continue;
    const s = 0.4 + rand() * 0.5, g = heightAt(x, z);
    const b = new THREE.SphereGeometry(s, 8, 6);
    b.scale(1, 0.7, 1);
    b.translate(x, g + s * 0.4, z);
    parts.push(paint(b, rand() > 0.5 ? 0x3a7a44 : 0x4d8544));
    addShadow(x, z, s * 0.9);
  }
  for (let i = 0; i < 12; i++) {
    const x = -30 + rand() * 60, z = 15 + rand() * 46;
    if (heightAt(x, z) < 0.25 || Math.hypot(x - HUT.cx, z - HUT.cz) < 6 || pathInfo(x, z).d < 1.8) continue;
    const s = 0.35 + rand() * 0.75, g = heightAt(x, z);
    const r = new THREE.DodecahedronGeometry(s, 0);
    r.scale(1, 0.65, 1);
    r.rotateY(rand() * 6);
    r.translate(x, g + s * 0.3, z);
    parts.push(paint(r, 0x7a8088));
    if (s > 0.55) { circles.push({ x, z, r: s * 0.8 }); addShadow(x, z, s); }
  }
  for (let i = 0; i < 80; i++) {
    const x = -30 + rand() * 60, z = 15 + rand() * 46;
    const g = heightAt(x, z);
    if (g < 0.65 || pathInfo(x, z).d < 1.1 || Math.hypot(x - HUT.cx, z - HUT.cz) < 4.5) continue;
    for (let k = 0; k < 3; k++) {
      const t = new THREE.ConeGeometry(0.05, 0.3 + rand() * 0.15, 4);
      t.rotateZ((rand() - 0.5) * 0.5);
      t.translate(x + (rand() - 0.5) * 0.25, g + 0.14, z + (rand() - 0.5) * 0.25);
      parts.push(paint(t, rand() > 0.5 ? 0x5f9a52 : 0x6faa5e));
    }
  }
}
~~~~

## src\life.js

~~~~js
import * as THREE from 'three';
import { waveHeight } from './config.js';
import { createRoute } from './scene/route.js';

// ---------- Vida del mar: paso al mar abierto, gaviotas y sombras de peces ----------
export function createLife(scene) {
  const route = createRoute(scene);

  // ---------- Gaviotas ----------
  const gulls = [];
  const wingGeo = new THREE.PlaneGeometry(0.55, 0.16);
  wingGeo.rotateX(-Math.PI / 2);
  wingGeo.translate(0.28, 0, 0);
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xf4f8fa, side: THREE.DoubleSide });
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group();
    const left = new THREE.Mesh(wingGeo, gullMat);
    left.scale.x = -1;
    const right = new THREE.Mesh(wingGeo, gullMat);
    g.add(left, right);
    g.userData = {
      radius: 16 + i * 4, speed: 0.1 + i * 0.035, phase: i * 1.7,
      flap: 5 + i * 0.7, left, right,
    };
    scene.add(g);
    gulls.push(g);
  }
  const gullNext = new THREE.Vector3();

  // ---------- Sombras de peces ----------
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x06121e) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.45, 1.0, d)) * 0.38;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  const shadowGeo = new THREE.CircleGeometry(1, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadows = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    m.renderOrder = 1;
    const s = 0.7 + Math.random() * 0.9;
    m.scale.set(s, 1, s * 0.42);
    m.userData = {
      pos: new THREE.Vector3(-20 + Math.random() * 40, 0, -35 + Math.random() * 32),
      target: new THREE.Vector3(), timer: 0, speed: 1.2 + Math.random() * 1.6,
    };
    scene.add(m);
    shadows.push(m);
  }
  const tmp = new THREE.Vector3();
  function newTarget(u) {
    u.target.set(-24 + Math.random() * 48, 0, -38 + Math.random() * 36);
    u.timer = 3 + Math.random() * 4;
  }
  shadows.forEach((s) => newTarget(s.userData));

  return {
    isRock: route.isRock,
    update(dt, t, lure) {
      route.update(t);
      for (const g of gulls) {
        const u = g.userData;
        const a = t * u.speed + u.phase;
        const y = 13 + Math.sin(t * 0.5 + u.phase) * 1.6;
        g.position.set(Math.cos(a) * u.radius, y, -28 + Math.sin(a) * u.radius * 0.6);
        gullNext.set(Math.cos(a + 0.1) * u.radius, y, -28 + Math.sin(a + 0.1) * u.radius * 0.6);
        g.lookAt(gullNext);
        const flap = Math.sin(t * u.flap + u.phase) * 0.55;
        u.left.rotation.z = -flap;
        u.right.rotation.z = flap;
      }
      for (let i = 0; i < shadows.length; i++) {
        const s = shadows[i];
        const u = s.userData;
        const chasing = lure && i < 2;
        if (!chasing) {
          u.timer -= dt;
          if (u.timer <= 0) newTarget(u);
        }
        tmp.copy(chasing ? lure : u.target).sub(u.pos);
        tmp.y = 0;
        if (tmp.length() > (chasing ? 1.2 : 0.3)) {
          tmp.normalize();
          u.pos.addScaledVector(tmp, u.speed * (chasing ? 1.4 : 1) * dt);
          s.rotation.y = Math.atan2(-tmp.z, tmp.x);
        }
        s.position.set(u.pos.x, waveHeight(u.pos.x, u.pos.z, t) + 0.025, u.pos.z);
      }
    },
  };
}
~~~~

## src\menu.js

~~~~js
import { CATCHABLE_SPECIES } from './config.js';

const fmt = new Intl.NumberFormat('es-ES');
const pct = (v) => `${Math.round(v * 100)} %`;
const dex = (n) => `${Math.min(n, CATCHABLE_SPECIES)}/${CATCHABLE_SPECIES}`;

const CSS = `
#menu-overlay {
  position: fixed; inset: 0; z-index: 45; display: none; align-items: center; justify-content: center; padding: 20px;
  background:
    radial-gradient(110% 70% at 50% 0%, rgba(62,230,168,.10), transparent 60%),
    rgba(4, 9, 16, .68);
  backdrop-filter: blur(7px); -webkit-backdrop-filter: blur(7px);
}
#menu-overlay.open { display: flex; }
.menu-card {
  width: min(430px, 100%); max-height: 92dvh; overflow-y: auto; text-align: center;
  background: linear-gradient(180deg, rgba(16,28,42,.97), rgba(8,15,24,.98));
  border: 1px solid var(--line-strong); border-radius: 18px; padding: 24px 22px 18px;
  box-shadow: 0 30px 80px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.06);
  animation: menu-rise .35s cubic-bezier(.2,.8,.2,1) both;
}
@keyframes menu-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.menu-card h1 { margin: 0; font-size: 32px; letter-spacing: .12em; }
.menu-card .sub { margin: 5px 0 18px; font-size: 12.5px; color: var(--muted); }
.menu-crown { margin: 0 0 14px; font-size: 11.5px; font-weight: 800; letter-spacing: .1em; color: var(--gold);
  border: 1px solid rgba(255,213,74,.45); background: rgba(255,213,74,.08); border-radius: 20px; padding: 5px 12px; display: inline-block; }
.menu-btn {
  display: block; width: 100%; margin: 8px 0; padding: 11px 14px; cursor: pointer; text-align: center;
  font: inherit; font-size: 14.5px; color: var(--ink);
  background: var(--surface-2); border: 1px solid var(--line); border-radius: 11px;
  transition: transform .12s, border-color .18s, background .18s, filter .18s;
}
.menu-btn small { display: block; margin-top: 3px; font-size: 11.5px; color: var(--muted); }
.menu-btn:hover { border-color: var(--line-strong); background: rgba(62,230,168,.10); transform: translateY(-1px); }
.menu-btn:active { transform: translateY(1px); }
.menu-btn:focus-visible { outline: 2px solid var(--info); outline-offset: 3px; }
.menu-btn.primary { color: #04120c; border-color: transparent; font-weight: 700;
  background: linear-gradient(100deg, var(--sea), var(--info) 62%, var(--gold)); }
.menu-btn.primary small { color: rgba(4,18,12,.72); }
.menu-btn.primary:hover { filter: brightness(1.1); background: linear-gradient(100deg, var(--sea), var(--info) 62%, var(--gold)); }
.menu-btn.gold { border-color: rgba(255,213,74,.55); color: var(--gold); background: rgba(255,213,74,.09); }
.menu-btn.warn { border-color: rgba(255,107,94,.7); color: var(--coral); background: rgba(255,107,94,.10); }
.menu-btn.warn small { color: rgba(255,107,94,.8); }
.menu-audio { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); text-align: left; }
.menu-audio .ma-head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; margin-bottom: 10px; }
.menu-audio .ma-head label { display: flex; align-items: center; gap: 7px; cursor: pointer; }
.menu-audio .ma-head input[type=checkbox] { accent-color: var(--sea); cursor: pointer; }
.ma-slider { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 12.5px; color: #cfe3e8; }
.ma-slider span { width: 84px; flex: none; }
.ma-slider input[type=range] { flex: 1; min-width: 0; }
.ma-slider b { width: 46px; flex: none; text-align: right; color: var(--sea); font-variant-numeric: tabular-nums; font-size: 11.5px; }
.menu-hint { margin-top: 12px; font-size: 11.5px; color: var(--muted); }
.menu-help { margin-top: 14px; text-align: left; font-size: 12.5px; }
.menu-help summary { cursor: pointer; text-align: center; color: var(--muted); }
.menu-help summary:hover { color: var(--ink); }
.menu-help table { margin: 10px auto 0; border-collapse: collapse; }
.menu-help td { padding: 2px 8px; }
.menu-help td:first-child { color: var(--gold); font-weight: 700; text-align: right; white-space: nowrap; }
.menu-help tr.sep td { padding-top: 9px; color: var(--info); font-weight: 700; letter-spacing: .1em; font-size: 10.5px; text-transform: uppercase; }
.menu-card { scrollbar-width: thin; scrollbar-color: rgba(62,230,168,.6) rgba(255,255,255,.05); }
.menu-card::-webkit-scrollbar { width: 10px; }
.menu-card::-webkit-scrollbar-track { background: rgba(255,255,255,.04); border-radius: 10px; }
.menu-card::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, var(--sea), var(--info));
}
.menu-card::-webkit-scrollbar-thumb:hover { background-image: linear-gradient(180deg, #7dffc4, #9fe8ff); }
@media (prefers-reduced-motion: reduce) { .menu-card { animation: none; } }
`;

const CONTROLS = `
<details class="menu-help"><summary>Controles</summary><table>
<tr class="sep"><td colspan="2">En la isla</td></tr>
<tr><td>W A S D</td><td>caminar</td></tr>
<tr><td>Shift</td><td>correr</td></tr>
<tr><td>Ratón</td><td>mirar (clic para capturarlo)</td></tr>
<tr><td>Esc</td><td>soltar el ratón · cerrar paneles</td></tr>
<tr><td>E</td><td>sentarte en la silla · subir a la barca · dormir</td></tr>
<tr class="sep"><td colspan="2">En la barca</td></tr>
<tr><td>W / S</td><td>remar adelante / atrás</td></tr>
<tr><td>A / D</td><td>girar el timón</td></tr>
<tr><td>E</td><td>pescar en la zona de pesca · bajar al muelle</td></tr>
<tr class="sep"><td colspan="2">Pescando</td></tr>
<tr><td>1 · 2 · 3</td><td>fondo · bolla · señuelo</td></tr>
<tr><td>Mantener clic</td><td>cargar y lanzar</td></tr>
<tr><td>Clic</td><td>enganchar · recobrar el sedal</td></tr>
<tr><td>Clic derecho / Q</td><td>recoger el señuelo</td></tr>
<tr><td>Espacio</td><td>igual que el clic</td></tr>
<tr><td>E</td><td>dejar de pescar</td></tr>
<tr><td>T</td><td>tienda del farero</td></tr>
<tr class="sep"><td colspan="2">Siempre</td></tr>
<tr><td>C</td><td>cuaderno de especies</td></tr>
<tr><td>G</td><td>guía de pesca</td></tr>
<tr><td>M</td><td>este menú</td></tr>
</table></details>`;

const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'hace unos segundos';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} d`;
};
const btn = (act, label, sub = '', cls = '') =>
  `<button class="menu-btn ${cls}" data-act="${act}" type="button">${label}${sub ? `<small>${sub}</small>` : ''}</button>`;

export function createMenu(h) {
  const { sound } = h;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.id = 'menu-overlay';
  const card = document.createElement('div');
  card.className = 'menu-card';
  overlay.appendChild(card);
  document.body.appendChild(overlay);
  let mode = 'pause';
  let info = null;
  let confirmAct = null;
  const isOpen = () => overlay.classList.contains('open');
  const needsConfirm = () => mode === 'pause' || !!info;

  function render() {
    const start = mode === 'start';
    const ask = (act, label, warn) =>
      confirmAct === act ? btn(act, `⚠ ${warn}`, 'Pulsa otra vez para confirmar', 'warn') : btn(act, label);
    let html = `<h1>🎣 Marea</h1><div class="sub">${start ? 'Una isla, una choza y un mar que hay que ganarse' : 'Pausa · el reloj, la pesca y la barca están detenidos'}</div>`;
    if (info?.completed) html += `<div class="menu-crown">🏁 Todo lo disponible, completado</div>`;
    if (start) {
      if (info) {
        html += btn('continue', '▶ Continuar',
          `Día ${info.day} · 🪙 ${fmt.format(info.coins)} · 📖 ${dex(info.species)} · ${ago(info.savedAt)}`, 'primary');
      }
      html += needsConfirm()
        ? ask('new', '✨ Nueva partida', 'Se borrará tu partida guardada')
        : btn('new', '✨ Nueva partida', 'Despiertas en tu choza, con la isla por delante', 'primary');
      html += needsConfirm()
        ? ask('import', '📂 Importar partida', 'Reemplazará tu partida guardada')
        : btn('import', '📂 Importar partida', 'Carga un archivo .json exportado');
    } else {
      const i = info ?? { day: 1, coins: 0, species: 0 };
      html += btn('continue', '▶ Seguir jugando', `Día ${i.day} · 🪙 ${fmt.format(i.coins)} · 📖 ${dex(i.species)}`, 'primary');
      html += btn('save', '💾 Guardar ahora', 'También se guarda solo cada 5 segundos');
      html += btn('export', '⬇ Exportar partida', 'Descarga un archivo .json');
      html += ask('import', '📂 Importar partida', 'Reemplazará la partida actual');
      html += ask('new', '✨ Nueva partida', 'Empezarás de cero en la choza');
    }
    html +=
      `<div class="menu-audio">` +
      `<div class="ma-head"><label><input type="checkbox" id="m-sound" ${sound.muted ? '' : 'checked'} /> 🔊 Sonido</label>` +
      `<span style="color:var(--muted);font-size:11.5px">canales independientes</span></div>` +
      `<div class="ma-slider"><span>🎵 Música</span>` +
      `<input type="range" id="m-music" min="0" max="1" step="0.05" value="${sound.musicVolume}" aria-label="Volumen de la música" />` +
      `<b id="m-music-v">${pct(sound.musicVolume)}</b></div>` +
      `<div class="ma-slider"><span>🔊 Efectos</span>` +
      `<input type="range" id="m-sfx" min="0" max="1" step="0.05" value="${sound.sfxVolume}" aria-label="Volumen de los efectos" />` +
      `<b id="m-sfx-v">${pct(sound.sfxVolume)}</b></div>` +
      `</div>` +
      CONTROLS +
      `<div class="menu-hint">${start ? 'Dentro: WASD para moverte · E en la silla del muelle para pescar' : 'M para volver · Esc también cierra'}</div>`;
    card.innerHTML = html;
  }

  function open() {
    render();
    overlay.classList.add('open');
    h.onOpen?.();
  }
  function close() {
    if (!isOpen()) return;
    overlay.classList.remove('open');
    h.onClose?.();
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) { if (mode === 'pause') close(); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if ((act === 'new' || act === 'import') && needsConfirm() && confirmAct !== act) {
      confirmAct = act;
      sound.play('ui');
      render();
      return;
    }
    confirmAct = null;
    sound.play('ui');
    const handlers = {
      continue: h.onContinue, save: h.onSave, export: h.onExport,
      import: h.onImport, new: h.onNew, ending: h.onEnding,
    };
    handlers[act]?.();
    if (isOpen()) render();
  });
  card.addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'm-music') {
      sound.setMusicVolume(Number(e.target.value));
      card.querySelector('#m-music-v').textContent = pct(sound.musicVolume);
      h.onSoundChange?.();
    } else if (id === 'm-sfx') {
      sound.setSfxVolume(Number(e.target.value));
      card.querySelector('#m-sfx-v').textContent = pct(sound.sfxVolume);
      h.onSoundChange?.();
    }
  });
  card.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'm-sound') { sound.setMuted(!e.target.checked); h.onSoundChange?.(); }
    if (id === 'm-sfx') { sound.unlock(); sound.play('ui'); }
    if (id === 'm-music') sound.unlock();
  });

  return {
    get isOpen() { return isOpen(); },
    showStart(i) { mode = 'start'; info = i; confirmAct = null; open(); },
    showPause(i) { mode = 'pause'; info = i; confirmAct = null; open(); },
    close,
  };
}
~~~~

## src\music.js

~~~~js
// Las rutas se resuelven respecto a este archivo: proyectos/marea/audio/
const URLS = {
  menu: new URL('../audio/musica-menu.ogg', import.meta.url).href,
  game: new URL('../audio/musica-juego.ogg', import.meta.url).href,
};

// Margen para que la música al 100 % no tape a los efectos al 100 %
const LEVEL = 0.85;
const FADE = 1.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Music {
  constructor(sound) {
    this.sound = sound;   // lee su canal propio: musicLevel (independiente de los efectos)
    this.blocked = false;
    this.tracks = {};
    for (const [name, url] of Object.entries(URLS)) {
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      const t = { name, audio, want: false, gain: 0, pending: false, failed: false };
      audio.addEventListener('error', () => {
        t.failed = true;
        console.warn(`Música: no se pudo cargar "${name}" (${url}). ¿Está el archivo en proyectos/marea/audio/?`);
      });
      this.tracks[name] = t;
    }
    const unlock = () => {
      if (!this.blocked) return;
      this.blocked = false;
      this.update(0);
    };
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlock, { capture: true });
  }

  set(mode) {
    this.tracks.menu.want = mode === 'menu';
    this.tracks.game.want = mode === 'game';
  }

  whenReady(name, maxMs = 6000) {
    const t = this.tracks[name];
    return new Promise((resolve) => {
      if (!t || t.failed || t.audio.readyState >= 3) return resolve();
      const done = () => {
        clearTimeout(timer);
        t.audio.removeEventListener('canplaythrough', done);
        t.audio.removeEventListener('error', done);
        resolve();
      };
      const timer = setTimeout(done, maxMs);
      t.audio.addEventListener('canplaythrough', done);
      t.audio.addEventListener('error', done);
    });
  }

  update(dt) {
    const base = this.sound.musicLevel * LEVEL;
    for (const t of Object.values(this.tracks)) {
      if (t.failed) continue;
      const { audio } = t;
      const step = dt / FADE;
      t.gain = clamp(t.gain + (t.want ? step : -step), 0, 1);
      audio.volume = clamp(t.gain * base, 0, 1);
      const shouldPlay = t.want && base > 0;
      if (shouldPlay && audio.paused && !t.pending && !this.blocked) {
        t.pending = true;
        audio.play()
          .then(() => { t.pending = false; })
          .catch((err) => {
            t.pending = false;
            if (err.name === 'NotAllowedError') this.blocked = true;
            else if (err.name !== 'AbortError') t.failed = true;
          });
      } else if (!shouldPlay && (t.gain <= 0 || base <= 0) && !audio.paused && !t.pending) {
        // Con el canal de música a cero se pausa de verdad: al subirlo sigue donde iba
        audio.pause();
      }
    }
  }
}
~~~~

## src\particles.js

~~~~js
import * as THREE from 'three';

// ---------- Salpicaduras ----------
// Gotas: una InstancedMesh con reserva fija (nada se crea ni se destruye en caliente).
// Anillos: un pequeño grupo de mallas que se reutilizan en círculo.
const MAX_DROPS = 64;
const MAX_RINGS = 6;

export function createParticles(scene) {
  const drops = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.04, 6, 5),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9 }),
    MAX_DROPS
  );
  drops.frustumCulled = false;
  const pool = [];
  const white = new THREE.Color(0xcfeef2);
  for (let i = 0; i < MAX_DROPS; i++) {
    pool.push({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), life: 0, max: 1 });
    drops.setColorAt(i, white);
  }
  drops.instanceColor.needsUpdate = true;
  scene.add(drops);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // Las gotas nacen aparcadas: sin ninguna viva, el bucle entero se salta.
  dummy.position.set(0, -50, 0);
  dummy.scale.setScalar(0.0001);
  dummy.updateMatrix();
  for (let i = 0; i < MAX_DROPS; i++) drops.setMatrixAt(i, dummy.matrix);
  drops.instanceMatrix.needsUpdate = true;

  let cap = 48;
  let cursor = 0;
  let live = 0;
  const rings = [];
  const ringGeo = new THREE.RingGeometry(0.35, 0.5, 28);
  ringGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < MAX_RINGS; i++) {
    const m = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xcfeef2, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    );
    m.renderOrder = 2;
    m.visible = false;
    m.userData = { life: 0, max: 0.7, strength: 1 };
    scene.add(m);
    rings.push(m);
  }
  let ringCursor = 0;

  return {
    setQuality(q) { cap = q.droplets; },
    splash(pos, count, colorHex = 0xcfeef2, power = 1) {
      tmpColor.set(colorHex);
      const n = Math.min(count, cap);
      for (let i = 0; i < n; i++) {
        const idx = cursor % cap;
        cursor++;
        const d = pool[idx];
        d.pos.copy(pos);
        const a = Math.random() * Math.PI * 2;
        const r = (0.6 + Math.random() * 1.6) * power;
        d.vel.set(Math.cos(a) * r, 2.2 + Math.random() * 2.6 * power, Math.sin(a) * r);
        d.max = 0.5 + Math.random() * 0.35;
        d.life = d.max;
        drops.setColorAt(idx, tmpColor);
      }
      drops.instanceColor.needsUpdate = true;
      live = Math.max(live, n);
    },
    ring(pos, strength = 1) {
      const m = rings[ringCursor % MAX_RINGS];
      ringCursor++;
      m.position.copy(pos);
      m.position.y += 0.04;
      m.userData.life = m.userData.max;
      m.userData.strength = strength;
      m.visible = true;
    },
    update(dt) {
      if (live > 0) {
        let count = 0;
        for (let i = 0; i < MAX_DROPS; i++) {
          const d = pool[i];
          if (d.life > 0) {
            d.life -= dt;
            d.vel.y -= 9.8 * dt;
            d.pos.addScaledVector(d.vel, dt);
          }
          // La gota que acaba de morir se aparca en este mismo frame
          if (d.life > 0) {
            dummy.position.copy(d.pos);
            dummy.scale.setScalar(0.5 + d.life / d.max);
            count++;
          } else {
            dummy.position.set(0, -50, 0);
            dummy.scale.setScalar(0.0001);
          }
          dummy.updateMatrix();
          drops.setMatrixAt(i, dummy.matrix);
        }
        drops.instanceMatrix.needsUpdate = true;
        live = count;
      }
      for (const m of rings) {
        if (!m.visible) continue;
        const u = m.userData;
        u.life -= dt;
        if (u.life <= 0) { m.visible = false; continue; }
        const k = 1 - u.life / u.max;
        m.scale.setScalar(0.5 + k * (2.2 + u.strength * 2));
        m.material.opacity = 0.5 * (1 - k);
      }
    },
  };
}
~~~~

## src\player.js

~~~~js
import * as THREE from 'three';
import { WORLD } from './config.js';

// ---------- Jugador a pie ----------
// Primera persona con pointer lock. El ratón solo mueve la cámara cuando está
// capturado; Esc lo suelta (lo hace el navegador) y el juego avisa con un
// "haz clic para volver". Colisiones: círculos (árboles, postes) y cajas
// (paredes, muebles) resueltas eje a eje, así se desliza por las paredes.
// El suelo sale de la misma función que dibuja la isla: nada de desajustes.

const GRAVITY = 24;
const SENS = 0.0022;
const PITCH_MAX = 1.45;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createPlayer({ camera, canvas, island, audio, onLock }) {
  const pos = new THREE.Vector3(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z);
  const vel = new THREE.Vector2();
  let yaw = WORLD.spawn.yaw, pitch = WORLD.spawn.pitch ?? 0;
  let vy = 0, grounded = true;
  let bob = 0, bobAmp = 0;
  let stepAcc = 0;
  const keys = new Set();
  const isLocked = () => document.pointerLockElement === canvas;

  function collides(x, z) {
    const pr = WORLD.radius;
    for (const c of island.circles) {
      if (Math.hypot(x - c.x, z - c.z) < c.r + pr) return true;
    }
    for (const b of island.boxes) {
      if (x > b.x0 - pr && x < b.x1 + pr && z > b.z0 - pr && z < b.z1 + pr) return true;
    }
    return false;
  }
  function walkable(x, z) {
    return island.groundAt(x, z) >= WORLD.waterMin && !collides(x, z);
  }
  function syncCamera() {
    camera.position.set(pos.x, pos.y + WORLD.eye + Math.sin(bob) * bobAmp, pos.z);
    camera.rotation.set(pitch, yaw, 0);
  }

  // ---------- Eventos ----------
  document.addEventListener('pointerlockchange', () => {
    if (!isLocked()) keys.clear();
    onLock?.(isLocked());
  });
  document.addEventListener('mousemove', (e) => {
    if (!isLocked()) return;
    yaw -= e.movementX * SENS;
    pitch = clamp(pitch - e.movementY * SENS, -PITCH_MAX, PITCH_MAX);
  });
  window.addEventListener('keydown', (e) => {
    if (!isLocked()) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  const down = (...codes) => codes.some((c) => keys.has(c));

  return {
    get locked() { return isLocked(); },
    pose() { return { x: pos.x, y: pos.y, z: pos.z, yaw, pitch }; },
    setPose(x, y, z, newYaw, newPitch) {
      pos.set(x, y, z);
      yaw = newYaw ?? yaw;
      pitch = clamp(newPitch ?? pitch, -PITCH_MAX, PITCH_MAX);
      vy = 0; vel.set(0, 0); bob = 0; bobAmp = 0; stepAcc = 0;
      syncCamera();
    },
    lock(onFail) {
      const p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => onFail?.());
    },
    unlock() {
      if (isLocked()) document.exitPointerLock();
    },
    syncCamera,
    update(dt) {
      // dirección relativa a la mirada (sobre el plano horizontal)
      const f = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
      const r = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
      const run = down('ShiftLeft', 'ShiftRight');
      const speed = run ? WORLD.runSpeed : WORLD.walkSpeed;
      let dx = -Math.sin(yaw) * f + Math.cos(yaw) * r;
      let dz = -Math.cos(yaw) * f - Math.sin(yaw) * r;
      const len = Math.hypot(dx, dz);
      if (len > 0) { dx = (dx / len) * speed; dz = (dz / len) * speed; }
      const k = 1 - Math.exp(-12 * dt);
      vel.x += (dx - vel.x) * k;
      vel.y += (dz - vel.y) * k;

      // mover eje a eje: si uno choca, el otro sigue (deslizar por la pared)
      const beforeX = pos.x, beforeZ = pos.z;
      const nx = pos.x + vel.x * dt;
      if (walkable(nx, pos.z)) pos.x = nx; else vel.x = 0;
      const nz = pos.z + vel.y * dt;
      if (walkable(pos.x, nz)) pos.z = nz; else vel.y = 0;

      // gravedad + suelo (con pegado suave en bajadas para no ir dando saltitos)
      const ground = island.groundAt(pos.x, pos.z);
      vy -= GRAVITY * dt;
      pos.y += vy * dt;
      if (pos.y <= ground || (grounded && pos.y - ground < 0.5)) {
        pos.y = ground; vy = 0; grounded = true;
      } else {
        grounded = false;
      }

      // cabeceo al andar y pasos por distancia recorrida
      const moved = Math.hypot(pos.x - beforeX, pos.z - beforeZ);
      const moving = moved > 0.0005 && grounded;
      bobAmp += ((moving ? 0.032 : 0) - bobAmp) * (1 - Math.exp(-8 * dt));
      if (moving) {
        bob += dt * (run ? 11 : 8);
        stepAcc += moved;
        if (stepAcc >= (run ? 2.5 : 2.1)) {
          stepAcc = 0;
          audio.play('step', island.surfaceAt(pos.x, pos.z));
        }
      } else {
        stepAcc = 0;
      }
      syncCamera();
    },
  };
}
~~~~

## src\save.js

~~~~js
import {
  SPECIES, BAITS, TIME, QUALITY, DEFAULT_QUALITY, TOTAL_SPECIES, WORLD, SAIL, isAvailable,
} from './config.js';

// ---------- Guardado ----------
const KEY = 'marea-save-v1';
const BACKUP_KEY = 'marea-save-v1-danada';
export const SAVE_EVERY = 5;
const MAX_FILE = 256 * 1024;
const MAX_ENTRIES = TOTAL_SPECIES;
const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
const BAIT_IDS = new Set(BAITS.map((b) => b.id));
const SPEED_KEYS = Object.keys(TIME.speeds);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const r3 = (v) => Math.round(v * 1000) / 1000;

// null: todo bien · 'apartada': hay copia · 'intacta': no se pudo copiar y no se pisa
let damaged = null;
export const damagedSave = () => damaged;

export function serialize(game, { hour, speed, quality, seated, spot, sailing, boat, player }) {
  return {
    app: 'marea',
    v: 1,
    savedAt: Date.now(),
    coins: Math.round(game.coins),
    catches: game.catches,
    rod: game.rod,
    reel: game.reel,
    line: game.line,
    bait: game.bait,
    day: game.day,
    hour: r3(hour),
    speed,
    quality,
    playtime: Math.round(game.playtime),
    earned: Math.round(game.earned),
    completed: !!game.completed,
    best: game.best ? { id: game.best.id, cm: game.best.cm } : null,
    rey: game.rey ? { cm: game.rey.cm, kg: r3(game.rey.kg) } : null,
    collection: [...game.collection].map(([id, e]) => [id, e.count, e.bestCm]),
    seated: !!seated,
    spot: spot === 'boat' ? 'boat' : 'chair',
    sailing: !!sailing,
    boatUnlocked: !!game.boatUnlocked,
    shoreDone: !!game.shoreDone,
    seaDone: !!game.seaDone,
    allDone: !!game.allDone,
    boat: { x: r3(boat.x), z: r3(boat.z), heading: r3(boat.heading) },
    player: {
      x: r3(player.x), y: r3(player.y), z: r3(player.z),
      yaw: r3(player.yaw), pitch: r3(player.pitch),
    },
  };
}

export function validate(raw) {
  if (!raw || typeof raw !== 'object' || raw.app !== 'marea' || raw.v !== 1) {
    throw new Error('No es una partida de Marea');
  }
  const num = (x, lo, hi, name) => {
    if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`Dato no válido: ${name}`);
    return clamp(x, lo, hi);
  };
  const int = (x, lo, hi, name) => Math.round(num(x, lo, hi, name));
  // NUEVO tope: el equipo llega ahora a nivel 6
  const rod = int(raw.rod, 1, 6, 'caña');
  const reel = int(raw.reel ?? 1, 1, 6, 'carrete');
  const line = int(raw.line, 1, 6, 'sedal');
  let bait = BAIT_IDS.has(raw.bait) ? raw.bait : 'pan';
  const baitDef = BAITS.find((b) => b.id === bait);
  if (baitDef && baitDef.reqRod > rod) bait = 'pan';
  if (!Array.isArray(raw.collection)) throw new Error('Cuaderno no válido');
  const collection = [];
  const seen = new Set();
  for (const entry of raw.collection.slice(0, MAX_ENTRIES * 2)) {
    if (!Array.isArray(entry) || entry.length !== 3) continue;
    const [id, count, bestCm] = entry;
    const sp = BY_ID.get(id);
    if (!sp || seen.has(id)) continue;
    seen.add(id);
    collection.push([id, int(count, 1, 1e6, 'capturas'), int(bestCm, sp.minCm, sp.maxCm, 'tamaño')]);
    if (collection.length >= MAX_ENTRIES) break;
  }
  let best = null;
  if (raw.best && typeof raw.best === 'object') {
    const sp = BY_ID.get(raw.best.id);
    if (sp) best = { id: sp.id, name: sp.name, cm: int(raw.best.cm, sp.minCm, sp.maxCm, 'mejor pieza') };
  }
  const reySp = SPECIES.find((s) => s.legend);
  let rey = null;
  if (raw.rey && typeof raw.rey === 'object') {
    rey = { cm: int(raw.rey.cm, reySp.minCm, reySp.maxCm, 'tamaño del Rey'), kg: num(raw.rey.kg, 0, 500, 'peso del Rey') };
  }
  const completed = !!raw.completed;
  let boatUnlocked = !!raw.boatUnlocked;
  let shoreDone = !!raw.shoreDone;
  let seaDone = !!raw.seaDone;
  let allDone = !!raw.allDone;
  if (completed) {
    for (const sp of SPECIES) {
      if (!isAvailable(sp) && !sp.legend) continue;
      if (!seen.has(sp.id)) { seen.add(sp.id); collection.push([sp.id, 1, sp.minCm]); }
    }
    if (!rey) rey = { cm: reySp.minCm, kg: 30 };
    if (!best || best.cm < rey.cm) best = { id: reySp.id, name: reySp.name, cm: rey.cm };
    boatUnlocked = true; shoreDone = true; seaDone = true; allDone = true;
  }
  let player = { ...WORLD.spawn };
  if (raw.player && typeof raw.player === 'object') {
    try {
      player = {
        x: num(raw.player.x, -42, 42, 'posición X'),
        y: num(raw.player.y, 0, 12, 'posición Y'),
        z: num(raw.player.z, -8, 74, 'posición Z'),
        yaw: num(raw.player.yaw, -1e4, 1e4, 'giro'),
        pitch: num(raw.player.pitch, -1.45, 1.45, 'inclinación'),
      };
    } catch { player = { ...WORLD.spawn }; }
  }
  let boat = { x: WORLD.mooring.x, z: WORLD.mooring.z, heading: WORLD.mooring.heading };
  if (raw.boat && typeof raw.boat === 'object') {
    try {
      boat = {
        x: num(raw.boat.x, -SAIL.bounds, SAIL.bounds, 'barca X'),
        z: num(raw.boat.z, -160, 40, 'barca Z'),
        heading: num(raw.boat.heading, -1e4, 1e4, 'rumbo'),
      };
    } catch { /* amarre por defecto */ }
  }
  const spot = raw.spot === 'boat' ? 'boat' : 'chair';
  let sailing = !!raw.sailing;
  let seated = !!raw.seated;
  if (!boatUnlocked) { sailing = false; if (spot === 'boat') seated = false; }
  if (sailing && seated) sailing = false;

  return {
    savedAt: typeof raw.savedAt === 'number' ? raw.savedAt : Date.now(),
    coins: int(raw.coins, 0, 1e12, 'monedas'),
    catches: int(raw.catches, 0, 1e6, 'capturas'),
    rod, reel, line, bait,
    day: int(raw.day, 1, 1e6, 'día'),
    hour: num(raw.hour, 0, 24, 'hora') % 24,
    speed: SPEED_KEYS.includes(raw.speed) ? raw.speed : TIME.defaultSpeed,
    quality: Object.prototype.hasOwnProperty.call(QUALITY, raw.quality) ? raw.quality : DEFAULT_QUALITY,
    playtime: num(raw.playtime, 0, 1e7, 'tiempo jugado'),
    earned: int(raw.earned, 0, 1e12, 'monedas ganadas'),
    completed, best, rey, collection,
    seated, spot, sailing, boat,
    boatUnlocked, shoreDone, seaDone, allDone,
    player,
  };
}

export function readLocal() {
  let text = null;
  try { text = localStorage.getItem(KEY); } catch { return null; }
  if (!text) return null;
  try {
    return validate(JSON.parse(text));
  } catch {
    // La partida existe pero no se entiende: se aparta antes de que nada la pise
    try {
      localStorage.setItem(BACKUP_KEY, text);
      damaged = 'apartada';
    } catch {
      damaged = 'intacta';
    }
    return null;
  }
}
export function writeLocal(data) {
  if (damaged === 'intacta') return false;
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; }
  catch { return false; }
}

export function downloadJson(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `marea-dia-${data.day}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function pickFile() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    document.body.appendChild(input);
    const done = (value) => { input.remove(); resolve(value); };
    input.addEventListener('cancel', () => done(null), { once: true });
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      if (!file) return done(null);
      if (file.size > MAX_FILE) { input.remove(); return reject(new Error('El archivo es demasiado grande')); }
      try {
        const text = await file.text();
        const data = validate(JSON.parse(text));
        input.remove();
        resolve(data);
      } catch (e) {
        input.remove();
        reject(e instanceof SyntaxError ? new Error('El archivo no es un JSON válido') : e);
      }
    }, { once: true });
    input.click();
  });
}
~~~~

## src\scene.js

~~~~js
import * as THREE from 'three';
import { QUALITY, DEFAULT_QUALITY, RENDER } from './config.js';
import { createSky } from './scene/sky.js';
import { createWorld } from './scene/world.js';
import { createLights } from './scene/lights.js';
import { createClouds, createBoat } from './scene/ambient.js';
import { applyDetail, wind } from './scene/detail.js';

// Objetivo fijo de 60 FPS, sea cual sea la frecuencia de la pantalla
const FRAME_MS = 1000 / 60;

export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, stencil: false, powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;   // se refresca cada 3 frames

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc97a6a, 70, 160);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.rotation.order = 'YXZ';
  camera.position.set(0.45, 2.0, 9.2);
  camera.rotation.x = -0.05;
  scene.add(camera);

  // ---------- Luces ----------
  const hemi = new THREE.HemisphereLight(0x7a9ac8, 0x16222e, 1.0);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffb070, 2.4);
  sun.position.set(-32, 14, -90);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 180 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  // El área de sombras se centra entre el muelle y el fondo de la isla
  sun.target.position.set(0, 0, 18);
  scene.add(sun, sun.target);

  const skyUniforms = createSky(scene);
  createWorld(scene);
  const { lampMat, lightLampMat, glowPier, glowLight, beam } = createLights(scene);
  const { clouds, cloudMat } = createClouds(scene);
  const boat = createBoat(scene);
  const lampLevel = { value: 1.8 };

  // ---------- Calidad, tamaño y resolución adaptable ----------
  let current = QUALITY[DEFAULT_QUALITY];
  let shadowSize = 1024;
  let fakes = null;
  let frame = 0;
  let scale = 1;
  let cool = 0;
  let accMs = 0;
  let frames = 0;
  let lastNow = performance.now();

  function resize() {
    const pr = Math.min(window.devicePixelRatio || 1, current.pixelRatio) * scale;
    renderer.setPixelRatio(pr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  // Baja: sin sombras. Media: 1024. Alta: 2048.
  function applyShadows() {
    sun.castShadow = shadowSize > 0;
    if (shadowSize && sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.mapSize.set(shadowSize, shadowSize);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    fakes?.forEach((f) => { f.visible = shadowSize === 0; });
  }
  applyShadows();

  function govern(dt) {
    if (cool > 0) cool -= dt;
    const now = performance.now();
    const gap = now - lastNow;
    lastNow = now;
    if (gap > 250) { accMs = 0; frames = 0; return; }
    accMs += gap;
    frames++;
    if (accMs < RENDER.windowMs) return;
    const avgMs = accMs / frames;
    accMs = 0;
    frames = 0;
    if (cool > 0) return;
    if (avgMs > FRAME_MS * 1.18 && scale > RENDER.minScale + 1e-3) {
      scale = Math.max(RENDER.minScale, scale - RENDER.stepDown);
      cool = RENDER.coolDown;
      resize();
    } else if (avgMs < FRAME_MS * 1.06 && scale < 1 - 1e-3) {
      scale = Math.min(1, scale + RENDER.stepUp);
      cool = RENDER.coolUp;
      resize();
    }
  }

  return {
    renderer, scene, camera, boat,
    parts: {
      skyUniforms, sun, hemi, lampMat, lightLampMat, lampLevel,
      glowPierMat: glowPier.material,
      glowLightMat: glowLight.material,
      cloudMat, beam,
    },
    getScale() { return scale; },
    setQuality(name) {
      current = QUALITY[name] ?? QUALITY[DEFAULT_QUALITY];
      shadowSize = { low: 0, high: 2048 }[name] ?? 1024;
      applyShadows();
      scale = 1;
      cool = 1.2;
      accMs = 0;
      frames = 0;
      lastNow = performance.now();
      resize();
      return current;
    },
    update(dt, t) {
      govern(dt);
      // En el primer frame la isla ya está montada
      if (!fakes) { fakes = applyDetail(scene, camera); applyShadows(); }
      wind.value = t;
      if (frame++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
      for (const c of clouds) {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 140) c.position.x = -140;
      }
      glowPier.lookAt(camera.position);
      glowLight.lookAt(camera.position);
      const flicker = 1 + Math.sin(t * 9.3) * 0.07 + Math.sin(t * 23.7) * 0.035;
      lampMat.emissiveIntensity = lampLevel.value * flicker;
      lightLampMat.emissiveIntensity = lampLevel.value * 1.15 * flicker;
    },
  };
}
~~~~

## src\scene\ambient.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { box, cyl, paint } from '../geometry.js';
import { WORLD } from '../config.js';

// Una nube: bolas aplastadas, claras arriba y sombreadas abajo
function cloudGeometry() {
  const puffs = [];
  for (let i = 0; i < 9; i++) {
    const k = i / 8 - 0.5;
    const r = 1.2 + (1 - Math.abs(k) * 1.6) * 2 + Math.random() * 0.7;
    const g = new THREE.IcosahedronGeometry(r, 2);
    g.scale(1.3, 0.55, 0.9);
    g.translate(k * 16, r * 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * 3);
    const p = g.attributes.position;
    const data = new Float32Array(p.count * 3);
    for (let j = 0; j < p.count; j++) {
      data.fill(0.68 + 0.32 * THREE.MathUtils.smoothstep(p.getY(j), -0.5, 2.5), j * 3, j * 3 + 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(data, 3));
    puffs.push(g);
  }
  return mergeGeometries(puffs, false);
}

export function createClouds(scene) {
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xe89a6a, vertexColors: true, transparent: true, opacity: 0.8, fog: false,
  });
  const places = [
    [-90, 34, -150, 1.2], [-40, 30, -120, 1], [5, 44, -180, 1.5], [55, 38, -160, 1.1],
    [70, 26, -110, 0.8], [115, 46, -170, 1.3], [-125, 42, -130, 0.9],
  ];
  for (const [x, y, z, s] of places) {
    const m = new THREE.Mesh(cloudGeometry(), cloudMat);
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    m.userData.speed = 0.4 + Math.random() * 0.5;
    scene.add(m);
    clouds.push(m);
  }
  return { clouds, cloudMat };
}

export function createBoat(scene) {
  // ---------- Barca ----------
  // Eslora a lo largo de Z: la proa mira a -Z. El farol va a popa.
  const bp = [];
  const HULL = 0x7a5a3a, PLANK = 0x8a6a4a, TRIM = 0x5f4a34;
  box(bp, 0.95, 0.12, 2.40, HULL, 0, 0.16, 0);
  box(bp, 0.09, 0.34, 2.40, PLANK, 0.50, 0.36, 0);
  box(bp, 0.09, 0.34, 2.40, PLANK, -0.50, 0.36, 0);
  box(bp, 0.95, 0.34, 0.10, PLANK, 0, 0.36, -1.20);
  box(bp, 0.95, 0.34, 0.10, PLANK, 0, 0.36, 1.20);
  box(bp, 1.02, 0.05, 0.10, TRIM, 0, 0.55, -1.20);
  box(bp, 1.02, 0.05, 0.10, TRIM, 0, 0.55, 1.20);
  box(bp, 0.90, 0.06, 0.30, 0x9a7a52, 0, 0.52, 0.16);     // bancada: aquí te sientas
  box(bp, 0.90, 0.06, 0.26, 0x9a7a52, 0, 0.52, -0.72);
  box(bp, 0.90, 0.05, 0.22, TRIM, 0, 0.30, 0.85);
  for (const s of [-1, 1]) {
    cyl(bp, 0.035, 0.035, 0.14, TRIM, s * 0.52, 0.58, -0.20, 6);
    const oar = new THREE.BoxGeometry(0.06, 0.05, 1.55);
    oar.rotateY(s * 0.34);
    oar.rotateX(-0.10);
    oar.translate(s * 0.78, 0.60, 0.30);
    bp.push(paint(oar, 0xa08050));
    const blade = new THREE.BoxGeometry(0.16, 0.03, 0.34);
    blade.rotateY(s * 0.34);
    blade.translate(s * 1.02, 0.55, 1.00);
    bp.push(paint(blade, 0x8a6a4a));
  }
  // poste y caperuza del farol, en la esquina de popa
  cyl(bp, 0.03, 0.04, 0.46, TRIM, 0.34, 0.78, 1.02, 6);
  box(bp, 0.16, 0.04, 0.16, 0x3a3226, 0.34, 1.03, 1.02);
  const boat = new THREE.Mesh(
    mergeGeometries(bp, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  boat.position.set(WORLD.mooring.x, 0, WORLD.mooring.z);
  boat.rotation.order = 'YXZ';
  scene.add(boat);
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.15, 0.12),
    new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 })
  );
  lamp.position.set(0.34, 0.94, 1.02);
  boat.add(lamp);
  boat.userData.lamp = lamp;
  return boat;
}
~~~~

## src\scene\detail.js

~~~~js
// ---------- Sombras, grano procedural y viento ----------
export const wind = { value: 0 };

const NOISE = `
varying vec3 vDet;
float dh(vec3 p){ return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
float dn(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x), mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x), f.y),
             mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x), mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x), f.y), f.z);
}
`;

function patch(mat, sway) {
  const prev = mat.onBeforeCompile.bind(mat);
  const key = `detail-${sway}-${mat.onBeforeCompile.toString()}`;
  mat.onBeforeCompile = (shader, renderer) => {
    prev(shader, renderer);
    shader.uniforms.uWind = wind;
    const move = sway ? `
      #ifdef USE_COLOR
      if (color.g > color.r * 1.2 && color.g > color.b * 1.2) {
        transformed.x += sin(uWind * 1.7 + position.x * 0.9 + position.z * 0.7) * 0.035;
        transformed.z += cos(uWind * 1.3 + position.z * 1.1) * 0.025;
      }
      #endif` : '';
    shader.vertexShader = 'uniform float uWind;\nvarying vec3 vDet;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vDet = position;${move}`);
    shader.fragmentShader = NOISE + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      {
        float near = 1.0 - smoothstep(8.0, 35.0, length(vViewPosition));
        vec3 c = diffuseColor.rgb;
        float grain = (dn(vDet * 2.2) - 0.5) * 0.24 + (dn(vDet * 14.0) - 0.5) * 0.22 * near;
        if (c.r < 0.35 && c.r > c.g * 1.3 && c.g > c.b * 1.2)
          grain += (dn(vDet * vec3(1.5, 22.0, 22.0)) - 0.5) * 0.45 * near;
        diffuseColor.rgb *= 1.0 + grain;
      }`);
  };
  mat.customProgramCacheKey = () => key;
  mat.needsUpdate = true;
}

// Recorre la escena una vez. Devuelve los discos de sombra falsa.
export function applyDetail(scene, camera) {
  const done = new Set();
  const fakes = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    for (let p = o; p; p = p.parent) if (p === camera) return;
    const m = o.material;
    if (m.transparent) {
      if (m.color?.getHex() === 0x081420) fakes.push(o);
      return;
    }
    if (!m.isMeshLambertMaterial && !m.isMeshPhongMaterial) return;
    o.castShadow = m.emissive.getHex() === 0;
    o.receiveShadow = true;
    if (o.isInstancedMesh || done.has(m)) return;
    done.add(m);
    patch(m, m.isMeshPhongMaterial && m.vertexColors && !m.userData.still);
  });
  return fakes;
}
~~~~

## src\scene\lights.js

~~~~js
import * as THREE from 'three';

// ---------- Halo radial ----------
function makeGlow(colorHex, size) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uStrength: { value: 0.5 },
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uStrength; varying vec2 vUv;
      void main(){
        float d = length(vUv - 0.5) * 2.0;
        float a = (1.0 - smoothstep(0.0, 1.0, d)) * uStrength;
        gl_FragColor = vec4(uColor, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  mesh.renderOrder = 5;
  return mesh;
}

// ---------- Haz del faro ----------
const BEAM_LEN = 72;
function makeBeam() {
  const geo = new THREE.ConeGeometry(5.5, BEAM_LEN, 18, 1, true);
  geo.translate(0, -BEAM_LEN / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffd9a0) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      void main(){
        vAlong = clamp(-position.y / ${BEAM_LEN.toFixed(1)}, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity; varying float vAlong;
      void main(){
        float a = 1.0 - vAlong;
        a *= a;
        a *= uOpacity;
        if (a <= 0.001) discard;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  const group = new THREE.Group();
  group.add(mesh);
  return { group, mat };
}

export function createLights(scene) {
  // ---------- Lámparas y halos ----------
  // OPTIMIZACIÓN: Lambert emisivo en vez de Standard: el farol es una cajita
  // brillante, no necesita PBR.
  const lampMat = new THREE.MeshLambertMaterial({ color: 0xffc46a, emissive: 0xffb347, emissiveIntensity: 1.8 });
  const pierLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), lampMat);
  pierLamp.position.set(-1.15, 2.36, 5.2);
  scene.add(pierLamp);
  const lightLampMat = lampMat.clone();
  const lightLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.8, 12), lightLampMat);
  lightLamp.position.set(-24, 7.65, -30);
  scene.add(lightLamp);
  const glowPier = makeGlow(0xffb347, 1.4);
  glowPier.position.copy(pierLamp.position);
  // OPTIMIZACIÓN iGPU: FrontSide en vez de DoubleSide. El halo del farol nunca
  // se ve por detrás desde la cámara del jugador: la mitad de fragmentos ahorrados.
  const glowLight = makeGlow(0xffc46a, 6.5);
  glowLight.material.side = THREE.FrontSide;
  glowLight.position.copy(lightLamp.position);
  scene.add(glowPier, glowLight);

  // ---------- Haz ----------
  const beam = makeBeam();
  beam.group.position.copy(lightLamp.position);
  scene.add(beam.group);
  return { lampMat, lightLampMat, glowPier, glowLight, beam };
}
~~~~

## src\scene\route.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD, SAIL, LANE, WAVES, waveHeight } from '../config.js';
import { paint } from '../geometry.js';

// ---------- El paso al mar, la ensenada, la zona de pesca y las lámparas ----------
let seed = 7411;
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};

function laneDist(x, z) {
  let best = Infinity;
  for (let i = 0; i < LANE.length - 1; i++) {
    const a = LANE[i], b = LANE[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z;
    const k = THREE.MathUtils.clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    best = Math.min(best, Math.hypot(x - a.x - dx * k, z - a.z - dz * k));
  }
  return best;
}
const free = (x, z, r) =>
  laneDist(x, z) > SAIL.laneHalf + r &&
  Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) > 31 + r &&
  Math.hypot(x + 24, z + 30) > 8 + r;

const WET = new THREE.Color(0x2b3036), STONE = new THREE.Color(0x6e6862);
const BAND = new THREE.Color(0x978672), MOSS = new THREE.Color(0x4d7a40);

function rock(x, y, z, sx, sy, sz) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const s = rnd(0, 20);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1
      + 0.28 * Math.sin(v.x * 2.7 + s) * Math.sin(v.y * 3.9 + s * 2) * Math.sin(v.z * 3.1 + s)
      + 0.13 * Math.sin(v.x * 7 + v.z * 5 + s) * Math.sin(v.y * 9));
    p.setXYZ(i, v.x * sx + x, v.y * sy + y, v.z * sz + z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const data = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    c.copy(STONE).lerp(BAND, Math.max(0, Math.sin(h * 1.9 + s)) * 0.8);
    if (n.getY(i) > 0.7 && h > 2) c.copy(MOSS);
    if (h < 0.5) c.lerp(WET, Math.min(1, (0.5 - h) * 2.5));
    data.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
}

function pine(parts, x, y, z, s) {
  const add = (geo, hex, h) => {
    geo.scale(s, s, s);
    geo.translate(x, y + h * s, z);
    parts.push(paint(geo.toNonIndexed(), hex));
  };
  add(new THREE.CylinderGeometry(0.1, 0.18, 1.2, 6), 0x5f4a34, 0.5);
  for (let i = 0; i < 3; i++) {
    add(new THREE.ConeGeometry(1.1 - i * 0.26, 1.4, 7), i % 2 ? 0x2f5c38 : 0x274f33, 1.5 + i * 0.7);
  }
}

const WAVE = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};\n`
).join('');

// Superficie que sigue las olas: 0 espuma, 1 zona de pesca, 2 luz de lámpara
function surfaceMaterial(uTime, uNight, mode) {
  const body = [
    `float a = smoothstep(-0.2, 0.8, n + sin(vP.x * 7.0 + vP.y * 6.0 - uTime * 3.0) * 0.5) * 0.65;
     vec3 c = vec3(0.82, 0.9, 0.92);`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float rim = smoothstep(0.05, 0.0, abs(d - 0.93));
     float dash = smoothstep(0.03, 0.0, abs(d - 0.8)) * step(0.0, sin(ang * 16.0 + uTime * 1.4));
     float wave = pow(fract(d * 2.5 - uTime * 0.45), 6.0) * (1.0 - smoothstep(0.6, 0.8, d));
     float near = mix(0.3, 1.0, smoothstep(9.0, 18.0, distance(cameraPosition.xz, uCenter)));
     float a = (rim + dash * 0.8 + wave * 0.5 + 0.08 * (1.0 - smoothstep(0.9, 1.0, d))) * near;
     vec3 c = mix(vec3(0.3, 0.95, 0.9), vec3(1.0, 0.82, 0.4), rim);`,
    `float a = pow(max(1.0 - d, 0.0), 1.3) * uNight * (0.75 + 0.25 * n);
     vec3 c = mix(vec3(0.1, 0.55, 0.5), vec3(0.95, 0.85, 0.5), max(1.0 - d * 1.6, 0.0));`,
  ][mode];
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uNight, uCenter: { value: new THREE.Vector2(WORLD.seaSpot.x, WORLD.seaSpot.z) } },
    vertexShader: `
      uniform float uTime; varying vec2 vUv; varying vec2 vP;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz; float h = 0.0;
        ${WAVE}
        w.y = h + ${mode === 2 ? '0.05' : '0.1'};
        vUv = uv; vP = p;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uTime, uNight; uniform vec2 uCenter; varying vec2 vUv; varying vec2 vP;
      void main(){
        float n = sin(vP.x * 3.1 + uTime * 1.7) * sin(vP.y * 2.7 - uTime * 1.3);
        float d = length(vUv - 0.5) * 2.0;
        ${body}
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false,
  });
}

export function createRoute(scene) {
  const rocks = [], trees = [], foam = [];
  const uTime = { value: 0 }, uNight = { value: 0 };
  // Huella de las rocas a ras de agua: ahí no saltan peces. La primera es la del faro.
  const solid = [{ x: -24, z: -30, r: 7 }];

  function place(x, z, r, h) {
    if (!free(x, z, r * 1.25)) return;
    solid.push({ x, z, r: r * 1.45 });
    rocks.push(rock(x, h * 0.2, z, r, h * 0.75, r * rnd(0.8, 1.1)));
    rocks.push(rock(x + rnd(-r, r) * 0.6, 0, z + rnd(-r, r) * 0.6, r * 0.6, h * 0.25, r * 0.6));
    const ring = new THREE.RingGeometry(r * 0.75, r * 1.35, 28, 3);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, 0, z);
    foam.push(ring);
    if (h > 4.5) {
      pine(trees, x, h * 0.85, z, rnd(0.8, 1.3));
      if (r > 3) pine(trees, x + r * 0.3, h * 0.78, z + r * 0.2, rnd(0.6, 0.9));
    }
  }

  for (let s = 0; s < LANE.length - 1; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / len, pz = -(b.x - a.x) / len;
    for (let d = 3; d < len; d += 6) {
      for (const side of [-1, 1]) {
        const r = rnd(1.4, 2.8);
        const off = (SAIL.laneHalf + r * 1.3 + rnd(0.5, 4)) * side;
        place(a.x + ((b.x - a.x) * d) / len + px * off, a.z + ((b.z - a.z) * d) / len + pz * off, r, rnd(1.6, 6));
      }
    }
  }

  const spot = WORLD.seaSpot;
  const len = Math.hypot(spot.x - WORLD.mooring.x, spot.z - WORLD.mooring.z);
  const fx = (spot.x - WORLD.mooring.x) / len, fz = (spot.z - WORLD.mooring.z) / len;
  const at = (ahead, side) => [spot.x + fx * ahead - fz * side, spot.z + fz * ahead + fx * side];

  // Acantilados a los lados y gran arco al frente
  for (const deg of [72, 90, 108, 126, 144]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(deg);
      const d = rnd(37, 45);
      const [x, z] = at(Math.cos(a) * d, Math.sin(a) * d * side);
      place(x, z, rnd(4.5, 6.5), rnd(6, 13));
    }
  }
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI;
    const [x, z] = at(60 + rnd(-0.8, 0.8), Math.cos(a) * 14);
    const r = 2.6 + (1 - Math.sin(a)) * 2.2;
    // Solo las rocas bajas del arco estorban: bajo las altas se pasa
    if (Math.sin(a) * 15 - 0.5 - r * 0.95 < 2.5) solid.push({ x, z, r: r * 1.3 });
    rocks.push(rock(x, Math.sin(a) * 15 - 0.5, z, r, r * 0.95, r * 0.9));
    if (i > 4 && i < 14 && i % 2) pine(trees, x, Math.sin(a) * 15 + r * 0.6, z, rnd(0.8, 1.2));
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const [x, z] = at(62 + rnd(-3, 3), side * (19 + k * 6));
      place(x, z, 5 - k * 0.8, 10 - k * 2.5);
    }
  }

  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.add(new THREE.Mesh(mergeGeometries(rocks, false), lambert()));
  scene.add(new THREE.Mesh(mergeGeometries(trees, false), lambert()));
  const foamMesh = new THREE.Mesh(mergeGeometries(foam, false), surfaceMaterial(uTime, uNight, 0));
  foamMesh.renderOrder = 1;
  scene.add(foamMesh);

  function disc(mode, x, z, radius) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 64, 14).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, mode)
    );
    m.position.set(x, 0, z);
    m.scale.set(radius, 1, radius);
    m.frustumCulled = false;
    m.renderOrder = mode === 2 ? 1 : 2;
    scene.add(m);
    return m;
  }

  // ---------- Zona de pesca: anillo, columna de luz y pez dorado ----------
  disc(1, spot.x, spot.z, spot.r);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 1.6, 12, 24, 1, true),
    new THREE.ShaderMaterial({
      vertexShader: `varying float vY; varying vec3 vW;
        void main(){ vY = uv.y; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying float vY; varying vec3 vW;
        void main(){
          float a = pow(1.0 - vY, 1.5) * 0.4 * smoothstep(8.0, 20.0, distance(cameraPosition.xz, vec2(${spot.x.toFixed(1)}, ${spot.z.toFixed(1)})));
          gl_FragColor = vec4(vec3(0.4, 0.95, 0.9), a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    })
  );
  beam.position.set(spot.x, 6, spot.z);
  scene.add(beam);

  const fishShape = new THREE.Shape([[1.2, 0], [0.5, 0.45], [-0.5, 0.2], [-1.2, 0.55], [-0.95, 0], [-1.2, -0.55], [-0.5, -0.2], [0.5, -0.45]]
    .map(([x, y]) => new THREE.Vector2(x, y)));
  const icon = new THREE.Mesh(
    new THREE.ShapeGeometry(fishShape),
    new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, side: THREE.DoubleSide, fog: false })
  );
  icon.onBeforeRender = (renderer, sc, camera) => {
    const d = Math.hypot(camera.position.x - spot.x, camera.position.z - spot.z);
    icon.material.opacity = THREE.MathUtils.smoothstep(d, 8, 18);
  };
  scene.add(icon);

  // ---------- Linternas del canal ----------
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,200,110,0.9)');
  grad.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const raftGeo = new THREE.CylinderGeometry(0.28, 0.32, 0.1, 8);
  const raftMat = new THREE.MeshLambertMaterial({ color: 0x5f4a34 });
  const lampGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.26, 8);
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xffcf80 });
  const lanterns = [];
  for (let s = 0; s < LANE.length - 1; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / l, pz = -(b.x - a.x) / l;
    for (let d = 6; d < l - 6; d += 10) {
      for (const side of [-1, 1]) {
        const x = a.x + ((b.x - a.x) * d) / l + px * (SAIL.laneHalf - 0.3) * side;
        const z = a.z + ((b.z - a.z) * d) / l + pz * (SAIL.laneHalf - 0.3) * side;
        if (Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) < 31) continue;
        const group = new THREE.Group();
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.y = 0.2;
        const glow = new THREE.Sprite(glowMat);
        glow.position.y = 0.24;
        glow.scale.setScalar(1.5);
        group.add(new THREE.Mesh(raftGeo, raftMat), lamp, glow);
        group.position.set(x, 0, z);
        scene.add(group);
        lanterns.push(group);
      }
    }
  }

  // ---------- Lámparas nocturnas y peces que se ven con ellas ----------
  const [lx, lz] = at(8, 0);
  disc(2, lx, lz, 11);
  disc(2, WORLD.seat.x, -3, 9);
  const lureLight = disc(2, 0, 0, 1);
  lureLight.visible = false;

  const fishGeo = new THREE.ShapeGeometry(fishShape).rotateX(-Math.PI / 2);
  const fishMat = new THREE.MeshBasicMaterial({ color: 0x06121e, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide });
  const shoal = [];
  for (const [cx, cz, count, base] of [[spot.x, spot.z, 9, 2], [lx, lz, 9, 2], [WORLD.seat.x, -3, 6, 1.5]]) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(fishGeo, fishMat);
      m.scale.setScalar(rnd(0.3, 0.6));
      m.renderOrder = 2;
      scene.add(m);
      shoal.push({ m, cx, cz, r: base + rnd(0, 4), a: rnd(0, 6.28), v: rnd(0.18, 0.5) });
    }
  }
  // La vista cenital marca su zona con un anillo: la lámpara se coloca allí
  let lureRing = null;

  return {
    isRock(x, z) {
      return solid.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
    },
    update(t) {
      uTime.value = t;
      const c = scene.fog.color;
      uNight.value = 1 - THREE.MathUtils.smoothstep(c.r * 0.21 + c.g * 0.72 + c.b * 0.07, 0.03, 0.16);
      glowMat.opacity = 0.45 + uNight.value * 0.55;
      icon.position.set(spot.x, 4.4 + Math.sin(t * 1.6) * 0.25, spot.z);
      icon.rotation.y = t * 0.9;
      for (const l of lanterns) l.position.y = waveHeight(l.position.x, l.position.z, t) + 0.04;
      lureRing ??= scene.getObjectByName('lure-area') ?? null;
      lureLight.visible = !!lureRing?.visible;
      if (lureLight.visible) {
        lureLight.position.set(lureRing.position.x, 0, lureRing.position.z);
        lureLight.scale.set(lureRing.scale.x, 1, lureRing.scale.x);
      }
      for (const f of shoal) {
        const a = f.a + t * f.v;
        const x = f.cx + Math.cos(a) * f.r, z = f.cz + Math.sin(a) * f.r;
        f.m.position.set(x, waveHeight(x, z, t) + 0.12, z);
        f.m.rotation.y = -a - Math.PI / 2;
      }
    },
  };
}
~~~~

## src\scene\sky.js

~~~~js
import * as THREE from 'three';

// ---------- Cielo ----------
const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SKY_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uMoonDir;
  uniform vec3 uSunColor;
  uniform vec3 uFogColor;
  uniform vec3 uHorizon;
  uniform vec3 uMid;
  uniform vec3 uZenith;
  uniform float uStars;
  uniform float uNight;
  uniform float uSunDisc;
  varying vec3 vDir;

  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float vnoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i),                  hash13(i + vec3(1, 0, 0)), f.x),
          mix(hash13(i + vec3(0, 1, 0)),  hash13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0, 0, 1)),  hash13(i + vec3(1, 0, 1)), f.x),
          mix(hash13(i + vec3(0, 1, 1)),  hash13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm3(vec3 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 3; i++) {
      s += a * vnoise(p);
      p = p * 2.07 + 9.3;
      a *= 0.5;
    }
    return s / 0.875;
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;
    vec3 col = mix(uFogColor, uHorizon, smoothstep(0.0, 0.06, h));
    col = mix(col, uMid, smoothstep(0.05, 0.22, h));
    col = mix(col, uZenith, smoothstep(0.18, 0.60, h));
    col = mix(col, uFogColor, 1.0 - smoothstep(-0.06, 0.0, h));

    // OPTIMIZACIÓN: el disco solar (pow 900) solo se calcula cerca del sol.
    // Fuera de d > 0.99 su aportación es < 0.0004: matemáticamente despreciable.
    if (uSunDisc > 0.01) {
      float d = max(dot(dir, uSunDir), 0.0);
      col += uSunColor * pow(d, 10.0) * 0.28 * uSunDisc;
      if (d > 0.99) col += uSunColor * pow(d, 900.0) * 3.0 * uSunDisc;
    }

    // OPTIMIZACIÓN: las estrellas (4 hashes por píxel) solo de noche y sobre el
    // horizonte. De día este bloque entero se salta.
    if (uStars > 0.01 && h > 0.05) {
      vec3 p = dir * 140.0;
      vec3 id = floor(p);
      vec3 f = fract(p);
      float e = step(0.996, hash13(id));
      vec3 sp = vec3(hash13(id + 7.0), hash13(id + 13.0), hash13(id + 29.0)) * 0.6 + 0.2;
      float star = e * (1.0 - smoothstep(0.0, 0.12, length(f - sp)));
      col += vec3(0.9, 0.95, 1.0) * star * smoothstep(0.05, 0.45, h) * uStars;
    }

    if (uNight > 0.01) {
      vec3 mdir = normalize(uMoonDir);
      float md = dot(dir, mdir);
      // OPTIMIZACIÓN: halo y disco lunar solo cerca de la luna. En md = 0.7 el
      // halo ancho ya aporta ~0.00002: invisible. El fbm caro queda confinado.
      if (md > 0.7) {
        float halo = exp(-(1.0 - md) * 300.0) * 0.30 + exp(-(1.0 - md) * 26.0) * 0.055;
        col += vec3(0.62, 0.72, 0.95) * halo * uNight;
        float disc = smoothstep(0.99885, 0.99945, md);
        if (disc > 0.0) {
          vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), mdir));
          vec3 my = cross(mdir, mx);
          vec2 mp = vec2(dot(dir, mx), dot(dir, my)) / 0.039989;
          float z = sqrt(max(0.0, 1.0 - dot(mp, mp)));
          vec3 n = vec3(mp, z);
          float maria = smoothstep(0.40, 0.62, fbm3(vec3(mp * 2.3, 4.0)));
          float craters = smoothstep(0.55, 0.78, fbm3(vec3(mp * 6.5, 11.0)));
          float albedo = mix(1.0, 0.52, maria) * mix(1.0, 0.86, craters);
          vec3 ldir = normalize(vec3(-0.62, 0.28, 0.74));
          float lit = smoothstep(-0.12, 0.32, dot(n, ldir));
          float limb = pow(max(z, 0.0), 0.30);
          vec3 moonCol = vec3(1.0, 0.97, 0.90) * albedo * (0.05 + 0.95 * lit) * limb * 1.35;
          col = mix(col, moonCol, disc * uNight);
        }
      }
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createSky(scene) {
  // ---------- Cielo ----------
  const skyUniforms = {
    uSunDir: { value: new THREE.Vector3(-0.9, 0.0, -0.45).normalize() },
    uMoonDir: { value: new THREE.Vector3(0.7, 0.25, -0.62).normalize() },
    uSunColor: { value: new THREE.Color(0xffd9a0) },
    uFogColor: { value: new THREE.Color(0xc97a6a) },
    uHorizon: { value: new THREE.Color(0xff9a5c) },
    uMid: { value: new THREE.Color(0xb06a8a) },
    uZenith: { value: new THREE.Color(0x14213d) },
    uStars: { value: 0.08 },
    uNight: { value: 0.08 },
    uSunDisc: { value: 1 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(320, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      // OPTIMIZACIÓN: el cielo se dibuja DESPUÉS del mundo opaco y con test de
      // profundidad: los píxeles que tapa la isla o el mar se descartan antes de
      // ejecutar este shader. Antes se pintaba la pantalla entera por debajo.
      depthTest: true,
    })
  );
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  scene.add(sky);
  return skyUniforms;
}
~~~~

## src\scene\world.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, box, cyl, cone } from '../geometry.js';

// ---------- Muelle, faro y cordilleras del horizonte ----------
// Lo estático va en dos mallas: la cercana y el horizonte.

// Cordillera: un cono deformado de forma continua, con crestas y barrancos
function ridge(x, z, radius, height, seed, hex) {
  const g = new THREE.ConeGeometry(radius, height, 40, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const a = Math.atan2(pz, px);
    const k = 1 + 0.22 * Math.sin(a * 5 + seed) + 0.12 * Math.sin(a * 11 + py * 0.4 + seed);
    const peak = 1 + 0.18 * Math.sin(a * 3 + seed * 2) * (py / height + 0.5);
    p.setXYZ(i, px * k, (py + height / 2) * peak - height / 2, pz * k);
  }
  g.computeVertexNormals();
  g.scale(1.3, 1, 0.4);
  g.translate(x, height / 2 - 1.5, z);
  return paint(g, hex);
}

export function createWorld(scene) {
  const parts = [];
  const WOOD_A = 0x8a6a4a, WOOD_B = 0x7a5c3e, POST = 0x5f4a34;
  for (let i = 0; i < 10; i++) {
    box(parts, 2.6, 0.12, 0.86, i % 2 ? WOOD_A : WOOD_B, 0, 0.55, 13.1 - i * 0.94);
  }
  for (const z of [5.0, 8.5, 12.0]) {
    cyl(parts, 0.09, 0.11, 2.6, POST, -1.2, -0.6, z, 8);
    cyl(parts, 0.09, 0.11, 2.6, POST, 1.2, -0.6, z, 8);
  }
  cyl(parts, 0.045, 0.055, 1.9, POST, -1.15, 1.5, 5.2, 8);
  box(parts, 0.2, 0.05, 0.2, 0x3a3226, -1.15, 2.5, 5.2);
  cyl(parts, 0.16, 0.13, 0.26, 0x1d6a7a, 0.95, 0.74, 10.8, 12);
  box(parts, 0.5, 0.42, 0.5, 0x9a7a52, -0.85, 0.82, 11.6);
  const rope = new THREE.TorusGeometry(0.14, 0.045, 6, 14);
  rope.rotateX(Math.PI / 2);
  rope.translate(0.7, 0.64, 9.6);
  parts.push(paint(rope, 0xb8a070));

  // Faro y sus rocas (la barca colisiona con ellas en boat.js)
  for (const [x, y, z, s] of [[-24, -0.4, -30, 3], [-21, -0.5, -27, 2.2], [-27, -0.6, -33, 2.6]]) {
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1, 0.55, 1);
    g.translate(x, y, z);
    parts.push(paint(g, 0x3a4254));
  }
  cyl(parts, 1.0, 1.35, 7, 0xe8e4dc, -24, 3.6, -30, 14);
  cyl(parts, 1.18, 1.24, 1.0, 0xc84a3c, -24, 2.1, -30, 14);
  cyl(parts, 1.06, 1.12, 1.0, 0xc84a3c, -24, 5.2, -30, 14);
  cyl(parts, 1.3, 1.3, 0.16, 0x2a3040, -24, 7.15, -30, 14);
  cone(parts, 0.95, 0.85, 0xc84a3c, -24, 8.5, -30, 14);

  const far = [
    ridge(-85, -165, 40, 22, 1.3, 0x2a3450),
    ridge(-30, -185, 46, 30, 4.1, 0x333f5e),
    ridge(60, -180, 55, 27, 2.6, 0x2a3450),
    ridge(120, -150, 34, 16, 5.7, 0x333f5e),
  ];

  const material = () => new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 });
  scene.add(new THREE.Mesh(mergeGeometries(parts, false), material()));

  const farMat = material();
  farMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth) * 0.72);
      #endif
    `);
  };
  scene.add(new THREE.Mesh(mergeGeometries(far, false), farMat));
}
~~~~

## src\shop.js

~~~~js
import { RODS, REELS, LINES, BAITS, ZONES, RIGS, SHORE_SPECIES, SPECIES, speciesZone, MAR_TIER } from './config.js';

// ---------- Tienda del farero ----------
// Se adapta a las zonas: los niveles 1-3 son de la Orilla y los 4-6 del Mar,
// que se bloquean hasta que tienes la barca. Todo sale de las tablas de config.
const fmt = new Intl.NumberFormat('es-ES');
const zoneIcon = (level) => level >= MAR_TIER ? '🌊' : '🏖';
const pips = (level) =>
  Array.from({ length: 6 }, (_, i) =>
    `<i class="${i < level ? 'on' : ''} ${i < MAR_TIER - 1 + 1 && i < 3 ? 'pip-orilla' : 'pip-mar'}"></i>`).join('');

export function createShop({ game, audio, toast, onChange }) {
  const el = document.getElementById('shop');
  const body = document.getElementById('shop-body');
  const coinsEl = document.getElementById('shop-coins');
  document.getElementById('shop-close').addEventListener('click', () => close());
  let open = false;

  function upgradeCard(icon, title, stat, arr, level, act) {
    const cur = arr[level - 1];
    const next = arr[level];
    const marTier = next && next.level >= MAR_TIER;
    const locked = marTier && !game.boatUnlocked;
    const zoneTag = `<span class="up-zone ${marTier ? 'mar' : 'orilla'}">${zoneIcon(next?.level ?? cur.level)} ${marTier ? 'Mar' : 'Orilla'}</span>`;
    return `
      <div class="up-card${locked ? ' locked' : ''}">
        <div class="up-top">
          <span class="up-icon">${icon}</span>
          <div class="up-txt">
            <div class="up-name">${title} ${zoneTag}</div>
            <div class="up-stat">${stat(cur)}</div>
          </div>
          <span class="pips">${pips(level)}</span>
        </div>
        ${next
          ? `<div class="up-next">Siguiente: <b>${next.name}</b> · ${stat(next)}</div>
             <button class="buy" data-act="${act}" ${game.coins < next.price || locked ? 'disabled' : ''}>
               ${locked ? `🔒 Mar Abierto · ${fmt.format(next.price)} 🪙` : `Mejorar · ${fmt.format(next.price)} 🪙`}
             </button>`
          : `<div class="up-next maxed">Equipo al máximo</div>`}
      </div>`;
  }

  function render() {
    coinsEl.textContent = `🪙 ${fmt.format(game.coins)}`;
    const baitRows = BAITS.map((b) => {
      const locked = game.rod < b.reqRod;
      const active = game.bait === b.id;
      const rigIcons = b.rigs.map((id) => RIGS.find((r) => r.id === id)?.icon ?? '').join(' ');
      return `
        <button class="bait-row${active ? ' active' : ''}${locked ? ' locked' : ''}"
                data-bait="${b.id}" ${locked ? 'disabled' : ''}>
          <span class="b-icon">${b.icon}</span>
          <span class="b-txt">
            <span class="b-name">${b.name}${b.legend ? ' <em>· leyenda</em>' : ''}</span>
            <span class="b-desc">${locked ? `🔒 Requiere Caña Nv${b.reqRod}` : b.desc}</span>
          </span>
          <span class="b-rigs">${rigIcons}</span>
          <span class="b-cost">${b.cost === 0 ? 'gratis' : `${b.cost} 🪙`}</span>
        </button>`;
    }).join('');
    const shore = SPECIES.filter((s) => speciesZone(s) === 'orilla' && game.collection.has(s.id)).length;
    const zoneRows = ZONES.map((z) => {
      let status, locked;
      if (z.soon) { status = '🕓 próximamente'; locked = true; }
      else if (z.id === 'orilla') { status = '✓ abierta'; locked = false; }
      else if (game.boatUnlocked) { status = '✓ abierta'; locked = false; }
      else { status = `🔒 orilla ${shore}/${SHORE_SPECIES}`; locked = true; }
      return `
        <div class="zone-row${locked ? ' locked' : ''}">
          <span class="z-dot" style="background:${z.color};box-shadow:0 0 9px ${z.color}"></span>
          <span class="z-name">${z.name}</span>
          <span class="z-range">${z.desc}</span>
          <span class="z-lock">${status}</span>
        </div>`;
    }).join('');
    body.innerHTML = `
      <section class="shop-sec">
        <h3>Equipo <small>niveles 1–3 orilla · 4–6 mar</small></h3>
        ${upgradeCard('🎣', 'Caña', (r) => `Alcance ≈ ${r.maxDist} m${r.maxDist > 18 ? ' · en la Orilla, 18' : ''}${r.level === 2 || r.level === 3 ? ' · desbloquea cebos' : ''}`, RODS, game.rod, 'rod')}
        ${upgradeCard('🌀', 'Carrete', (r) => `🛡 Freno ×${r.freno.toFixed(2).replace('.', ',')} · ⚙️ Recobrado ×${r.recobrado.toFixed(2).replace('.', ',')}`, REELS, game.reel, 'reel')}
        ${upgradeCard('🧵', 'Sedal', (l) => `Aguanta fuerza ${l.capacity.toFixed(2).replace('.', ',')}`, LINES, game.line, 'line')}
      </section>
      <section class="shop-sec">
        <h3>Cebo <small>se paga al lanzar · cada uno vale para ciertos aparejos</small></h3>
        ${baitRows}
      </section>
      <section class="shop-sec">
        <h3>Zonas</h3>
        ${zoneRows}
      </section>
      <p class="shop-foot">«El freno del carrete no deja al pez romper el sedal, chico. Y el equipo del mar no se lo doy a quien no se lo ha ganado.»</p>
    `;
  }

  function buy(arr, key, label, stat) {
    const next = arr[game[key]];
    if (!next) return;
    if (next.level >= MAR_TIER && !game.boatUnlocked) { audio.play('deny'); toast('Ese nivel es del Mar: primero la barca', 'bad'); return; }
    if (game.coins < next.price) { audio.play('deny'); toast(`No tienes monedas para mejorar: ${label}`, 'bad'); return; }
    game.coins -= next.price;
    game[key] = next.level;
    audio.play('buy');
    toast(`${next.name} · ${stat(next)}`, 'warn');
    render();
    onChange();
  }
  function pickBait(id) {
    const b = BAITS.find((x) => x.id === id);
    if (!b || game.rod < b.reqRod) { audio.play('deny'); return; }
    game.bait = id;
    audio.play('ui');
    render();
    onChange();
  }
  body.addEventListener('click', (e) => {
    const buyBtn = e.target.closest('[data-act]');
    if (buyBtn) {
      const act = buyBtn.dataset.act;
      if (act === 'rod') buy(RODS, 'rod', 'caña', (r) => `≈ ${r.maxDist} m`);
      else if (act === 'reel') buy(REELS, 'reel', 'carrete', (r) => `freno ×${r.freno.toFixed(2).replace('.', ',')}`);
      else buy(LINES, 'line', 'sedal', (l) => `fuerza ${l.capacity.toFixed(2).replace('.', ',')}`);
      return;
    }
    const bait = e.target.closest('[data-bait]');
    if (bait) pickBait(bait.dataset.bait);
  });

  function show() { open = true; render(); el.classList.add('on'); }
  function close() { open = false; el.classList.remove('on'); }
  return {
    get isOpen() { return open; },
    show, close,
    toggle() { open ? close() : show(); },
    refresh() { if (open) render(); },
  };
}
~~~~

## src\splash.js

~~~~js
const CSS = `
#splash {
  position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; padding: 24px;
  background:
    radial-gradient(120% 80% at 18% 0%, rgba(255,179,71,.16), transparent 60%),
    radial-gradient(100% 70% at 85% 100%, rgba(62,230,168,.14), transparent 60%),
    rgba(4, 9, 16, .82);
  backdrop-filter: blur(14px) saturate(1.1);
  -webkit-backdrop-filter: blur(14px) saturate(1.1);
  transition: opacity .6s ease;
}
#splash.out { opacity: 0; pointer-events: none; }
#splash.ready { cursor: pointer; }
.sp-card {
  width: min(540px, 100%); text-align: center; overflow: hidden;
  background: linear-gradient(180deg, rgba(14,26,40,.94), rgba(7,14,22,.96));
  border: 1px solid var(--line-strong); border-radius: 20px;
  box-shadow: 0 40px 100px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.06);
  animation: sp-rise .8s cubic-bezier(.2,.8,.2,1) both;
}
@keyframes sp-rise { from { opacity: 0; transform: translateY(22px) scale(.98); } to { opacity: 1; transform: none; } }
.sp-ribbon { height: 4px; background: linear-gradient(90deg, var(--sea), var(--info) 32%, var(--gold) 68%, var(--coral)); }
.sp-body { padding: 30px 28px 26px; }
.sp-word {
  margin: 0; font-size: clamp(40px, 10vw, 64px); line-height: 1; letter-spacing: .24em; text-indent: .24em; font-weight: 800;
  background: linear-gradient(100deg, #eafcff, var(--sea) 28%, var(--info) 58%, var(--gold));
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 26px rgba(62,230,168,.3));
}
.sp-tag { margin: 12px 0 0; font-size: 13px; color: #b9cfd8; letter-spacing: .04em; }
.sp-feats { list-style: none; margin: 22px 0 0; padding: 0; display: grid; gap: 9px; text-align: left; }
.sp-feats li { display: flex; gap: 10px; align-items: flex-start; font-size: 12.5px; color: #c8dde4; line-height: 1.45; }
.sp-feats i { width: 7px; height: 7px; border-radius: 50%; margin-top: 6px; flex: none; background: var(--c); box-shadow: 0 0 10px var(--c); }
.sp-feats b { color: var(--ink); font-weight: 600; }
.sp-bar { width: 220px; height: 4px; margin: 24px auto 12px; border-radius: 2px; background: rgba(255,255,255,.12); overflow: hidden; }
.sp-bar div { width: 40%; height: 100%; border-radius: 2px; background: linear-gradient(90deg, var(--sea), var(--info)); animation: sp-slide 1.1s ease-in-out infinite; }
@keyframes sp-slide { 0% { margin-left: -40%; } 100% { margin-left: 100%; } }
#splash.ready .sp-bar { display: none; }
.sp-msg { margin: 20px 0 0; font-size: 15px; color: #cfe3e8; }
#splash.ready .sp-msg { animation: sp-pulse 1.6s ease-in-out infinite; font-size: 17px; color: var(--sea); font-weight: 700; }
@keyframes sp-pulse { 0%,100% { opacity: .5; } 50% { opacity: 1; } }
.sp-foot { margin: 14px 0 0; font-size: 11px; color: #7d949f; line-height: 1.5; }
@media (prefers-reduced-motion: reduce) {
  .sp-card { animation: none; }
  .sp-bar div, #splash.ready .sp-msg { animation: none; }
}
`;

// ---------- Pantalla de carga ----------
// La cala ya se está renderizando detrás, desenfocada. El clic de entrada es
// también el gesto que exige el audio.
export function showSplash(waitFor) {
  return new Promise((resolve) => {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    const overlay = document.createElement('div');
    overlay.id = 'splash';
    overlay.innerHTML = `
      <div class="sp-card">
        <div class="sp-ribbon"></div>
        <div class="sp-body">
          <h1 class="sp-word">MAREA</h1>
          <p class="sp-tag">Una isla, una choza y un mar que hay que ganarse</p>
          <ul class="sp-feats">
            <li style="--c: var(--sea)"><i></i><span><b>Empieza en la orilla.</b> La silla del muelle es tu primer sitio de pesca: cada pez tiene su hora y su cebo.</span></li>
            <li style="--c: var(--info)"><i></i><span><b>Gánate la barca.</b> Vacía la orilla, vuelve a casa y duerme de noche. Al despertar, el farero te la presta.</span></li>
            <li style="--c: var(--gold)"><i></i><span><b>Sal al mar abierto.</b> Rema hasta la ensenada del arco y pesca lo que nunca se acerca a la costa.</span></li>
          </ul>
          <div class="sp-bar"><div></div></div>
          <div class="sp-msg">Preparando la cala…</div>
          <p class="sp-foot">El sonido arranca al entrar y se silencia desde el botón de arriba a la derecha.</p>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const msg = overlay.querySelector('.sp-msg');
    let ready = false;
    let finished = false;
    const markReady = () => {
      if (ready) return;
      ready = true;
      overlay.classList.add('ready');
      msg.textContent = 'Haz clic para continuar';
    };
    waitFor.then(markReady);
    const failsafe = setTimeout(markReady, 7000);
    function go() {
      if (!ready || finished) return;
      finished = true;
      clearTimeout(failsafe);
      window.removeEventListener('keydown', onKey);
      overlay.classList.add('out');
      setTimeout(() => { overlay.remove(); style.remove(); }, 650);
      resolve();
    }
    function onKey(e) {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(); }
    }
    overlay.addEventListener('click', go);
    window.addEventListener('keydown', onKey);
  });
}
~~~~

## src\ui.js

~~~~js
import { QUALITY, CATCHABLE_SPECIES, SHORE_SPECIES, SEA_SPECIES } from './config.js';
import { $, fmt, pad2 } from './ui/format.js';
import { createCollection } from './ui/collection.js';
import { createAudioPanel } from './ui/audioPanel.js';
import { createFishingHud } from './ui/fishingHud.js';
import { createSailingHud } from './ui/sailingHud.js';
import { createGuide } from './ui/guide.js';

const TOAST_MS = 3400;

// ---------- Interfaz ----------
export function createUI({
  onQuality, onSound, onCollection, onContinue, onShop, onSpeed, onMenu,
  onMusicVolume, onSfxVolume, onRig,
}) {
  const coinsEl = $('coins');
  const statEl = $('stat-line');
  const gearEl = $('gear-line');
  const clockEl = $('clock');
  const speedEl = $('speed');
  const goalEl = $('goal');
  const saveTag = $('saveTag');
  const fpsEl = $('fps');
  const qualityEl = $('quality');
  const hintEl = $('hint');
  const toastEl = $('toast');
  const crosshairEl = $('crosshair');
  const promptEl = $('prompt');
  const promptText = $('prompt-text');
  const resumeEl = $('resume');
  const cineEl = $('cine');
  const fadeEl = $('fade');

  const collection = createCollection({ onCollection });
  const audio = createAudioPanel({ onSound, onMusicVolume, onSfxVolume });
  const fishingHud = createFishingHud({ onContinue });
  const sailingHud = createSailingHud();
  const guide = createGuide();

  // ---------- Selectores ----------
  qualityEl.innerHTML = Object.entries(QUALITY)
    .map(([key, q]) => `<option value="${key}">${q.label}</option>`)
    .join('');
  qualityEl.addEventListener('change', () => { onQuality(qualityEl.value); qualityEl.blur(); });
  speedEl.addEventListener('change', () => { onSpeed(speedEl.value); speedEl.blur(); });

  const guideBtn = $('guide-btn');
  if (guideBtn) {
    guideBtn.addEventListener('click', () => {
      if (guide.isOpen) {
        guide.close();
      } else {
        collection.closeCollection();
        audio.closeAudio();
        guide.toggle();
      }
    });
  }

  // El cuaderno ya abre y cierra su botón (collection.js): aquí solo se
  // apartan los demás paneles. Un segundo "toggle" lo anulaba.
  $('collection-btn').addEventListener('click', () => {
    guide.close();
    audio.closeAudio();
  });

  $('shop-btn').addEventListener('click', () => {
    collection.closeCollection();
    audio.closeAudio();
    guide.close();
    onShop();
  });

  $('menu-btn').addEventListener('click', () => onMenu());

  document.querySelectorAll('#rig-select .rig').forEach((el) => {
    el.addEventListener('click', () => onRig?.(el.dataset.rig));
  });

  // ---------- Estado interno para evitar escrituras redundantes ----------
  let lastHint = '';
  let lastH = -1, lastM = -1, lastIcon = '', lastDay = -1;
  let saveTimer = 0;

  // ---------- Avisos flotantes ----------
  // toast(): respuesta inmediata a lo que haces. notice(): logros, que esperan turno.
  const queue = [];
  let current = null;     // el logro que está en pantalla
  let busy = false;
  let toastTimer = 0;

  function showToast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = `show ${kind}`;
    busy = true;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(endToast, TOAST_MS);
  }
  function endToast() {
    toastEl.classList.remove('show');
    current = null;
    toastTimer = setTimeout(() => { busy = false; nextNotice(); }, 300);
  }
  function nextNotice() {
    if (busy || !queue.length) return;
    current = queue.shift();
    showToast(current.msg, current.kind);
  }

  // ---------- Acciones de modo y visibilidad ----------
  function setMode(mode) {
    document.body.dataset.mode = mode;
    if (mode !== 'walk') {
      setCrosshair(false);
      setResume(false);
      setPrompt(null);
    }
    if (mode !== 'sail') sailingHud.setSail(null);
  }

  function setPrompt(text) {
    promptEl.classList.toggle('on', !!text);
    if (text) promptText.textContent = text;
  }

  function setResume(on) { resumeEl.classList.toggle('on', on); }
  function setCrosshair(on) { crosshairEl.classList.toggle('on', on); }
  function setCine(on) { cineEl.classList.toggle('on', on); }

  function setFade(a) {
    fadeEl.style.opacity = String(a);
    fadeEl.classList.toggle('on', a > 0.01);
  }

  function setObjective(html) {
    goalEl.innerHTML = html;
    goalEl.classList.remove('done');
  }

  function setRig(rigId) {
    document.querySelectorAll('#rig-select .rig').forEach((el) => {
      el.classList.toggle('on', el.dataset.rig === rigId);
    });
  }

  // ---------- API pública ----------
  return {
    get collectionOpen() { return collection.isOpen; },
    get audioOpen() { return audio.isOpen; },
    get guideOpen() { return guide.isOpen; },

    closeCollection: collection.closeCollection,
    toggleCollection: collection.toggleCollection,
    renderCollection: collection.renderCollection,
    updateLegendChecks: collection.updateLegendChecks,

    closeAudio: audio.closeAudio,
    setSound: audio.setSound,
    setVolumes: audio.setVolumes,

    toggleGuide: guide.toggle,
    closeGuide: guide.close,

    ...fishingHud,
    setSail: sailingHud.setSail,

    setMode, setPrompt, setResume, setCrosshair, setCine, setFade,
    setObjective, setRig,

    setQualityValue(q) { qualityEl.value = q; },
    setSpeedValue(s) { speedEl.value = s; },

    setFps(n, scale = 1) {
      fpsEl.textContent = scale < 0.999 ? `${n} FPS · ${Math.round(scale * 100)}%` : `${n} FPS`;
    },

    setCoins(n) { coinsEl.textContent = `🪙 ${fmt.format(n)}`; },

    setStats(catches, species) {
      const hunted = Math.min(species, CATCHABLE_SPECIES);
      statEl.innerHTML = `<b>${catches}</b> capturas · <b>${hunted}/${CATCHABLE_SPECIES}</b> especies`;
    },

    setGear({ rod, reel, line, bait }) {
      gearEl.innerHTML =
        `<span title="${rod.name}">🎣 Nv${rod.level}</span>` +
        `<span title="${reel.name}">🌀 Nv${reel.level}</span>` +
        `<span title="${line.name}">🧵 Nv${line.level}</span>` +
        `<span title="${bait.name}">${bait.icon} ${bait.name}</span>`;
    },

    setTime(hour, day, night) {
      const hh = Math.floor(hour);
      const mm = Math.floor((hour - hh) * 60);
      const icon = night > 0.6 ? '🌙' : night > 0.15 ? '🌅' : '☀️';
      if (hh === lastH && mm === lastM && icon === lastIcon && day === lastDay) return;
      lastH = hh; lastM = mm; lastIcon = icon; lastDay = day;
      clockEl.innerHTML = `${icon} <b>${pad2(hh)}:${pad2(mm)}</b> <span class="day">Día ${day}</span>`;
    },

    setZoneProgress(shore, sea, game) {
      if (game.allDone) {
        goalEl.innerHTML = '🏁 <b>Todo completado.</b> El Abismo y el Rey llegan en la próxima actualización.';
        goalEl.classList.add('done');
        return;
      }
      goalEl.innerHTML = game.boatUnlocked
        ? `🌊 Mar Abierto: <b>${sea}/${SEA_SPECIES}</b> · Orilla ${shore}/${SHORE_SPECIES}`
        : `🏖 La Orilla: <b>${shore}/${SHORE_SPECIES}</b> · ${shore >= SHORE_SPECIES ? 'duerme de noche para conseguir la barca' : 'vacíala para conseguir la barca'}`;
      goalEl.classList.toggle('done', shore >= SHORE_SPECIES && sea >= SEA_SPECIES);
    },

    setSaved() {
      saveTag.classList.add('on');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveTag.classList.remove('on'), 1400);
    },

    setHint(text, kind) {
      const isBite = kind === 'bite';
      if (text === lastHint && hintEl.classList.contains('bite') === isBite) return;
      lastHint = text;
      hintEl.textContent = text;
      hintEl.classList.toggle('bite', isBite);
    },

    toast(msg, kind = '') {
      // Si tapa un logro, este vuelve a salir después
      if (current) { queue.unshift(current); current = null; }
      showToast(msg, kind);
    },

    notice(msg, kind = 'warn') {
      queue.push({ msg, kind });
      nextNotice();
    },

    // Al cambiar de partida, los logros pendientes ya no valen
    clearNotices() {
      queue.length = 0;
      current = null;
    },
  };
}
~~~~

## src\ui\audioPanel.js

~~~~js
import { $, pct } from './format.js';

// ---------- Panel de audio y botón de sonido ----------
export function createAudioPanel({ onSound, onMusicVolume, onSfxVolume }) {
  const soundBtn = $('sound');
  const audioBtn = $('audio-btn');
  const audioPanel = $('audio-panel');
  const musicVol = $('music-vol');
  const sfxVol = $('sfx-vol');
  const musicVal = $('music-val');
  const sfxVal = $('sfx-val');
  const audioMute = $('audio-mute');
  let audioOpen = false;

  soundBtn.addEventListener('click', () => setSound(onSound()));
  audioMute.addEventListener('click', () => setSound(onSound()));

  function setAudioOpen(on) {
    audioOpen = on;
    audioPanel.classList.toggle('on', on);
    audioBtn.classList.toggle('active', on);
    audioBtn.setAttribute('aria-expanded', String(on));
  }
  audioBtn.addEventListener('click', () => setAudioOpen(!audioOpen));
  musicVol.addEventListener('input', () => {
    const v = Number(musicVol.value);
    musicVal.textContent = pct(v);
    onMusicVolume(v);
  });
  sfxVol.addEventListener('input', () => {
    const v = Number(sfxVol.value);
    sfxVal.textContent = pct(v);
    onSfxVolume(v);
  });
  sfxVol.addEventListener('change', () => onSfxVolume(Number(sfxVol.value), true));
  window.addEventListener('pointerdown', (e) => {
    if (!audioOpen) return;
    if (e.target.closest('#audio-panel') || e.target.closest('#audio-btn')) return;
    setAudioOpen(false);
  });

  function setSound(on) {
    soundBtn.classList.toggle('off', !on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.textContent = on ? '🔊 Sonido' : '🔇 Silencio';
    audioMute.textContent = on ? '🔇 Silenciar todo' : '🔊 Reactivar sonido';
    audioPanel.classList.toggle('muted', !on);
  }

  return {
    get isOpen() { return audioOpen; },
    closeAudio() { setAudioOpen(false); },
    setSound,
    setVolumes(sfx, music) {
      sfxVol.value = String(sfx);
      musicVol.value = String(music);
      sfxVal.textContent = pct(sfx);
      musicVal.textContent = pct(music);
    },
  };
}
~~~~

## src\ui\collection.js

~~~~js
import {
  RARITY, RARITY_ORDER, SPECIES, ZONES, BAITS, RODS, LINES, REELS, WINDOWS, RIGS,
  SHORE_SPECIES, SEA_SPECIES, AVAILABLE_SPECIES,
  speciesZone, isAvailable, zoneById, inWindow, rigById,
} from '../config.js';
import { canBite } from '../fish.js';
import { $, hhmm, fmt } from './format.js';

// ---------- Cuaderno de campo ----------
// Cubierta con sello, pestañas, índice con buscador y filtros (zona, estado,
// hora, aparejo), y fichas de espécimen que se abren con nota de campo y
// condiciones en vivo.
const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const TABS = [
  { id: 'peces', label: 'Especies', icon: '🐟' },
  { id: 'zonas', label: 'Zonas', icon: '🗺' },
  { id: 'equipo', label: 'Equipo', icon: '🎣' },
  { id: 'camino', label: 'El camino', icon: '🧭' },
];
const STATUS = [
  { id: 'all', label: 'Todas' },
  { id: 'got', label: '✓ Registradas' },
  { id: 'todo', label: '🔒 Pendientes' },
  { id: 'now', label: '🎯 Ahora' },
];
const WINDOW_CHIPS = [{ id: 'all', label: 'Todas', color: '#9fb6c2' },
  ...Object.entries(WINDOWS).map(([id, w]) => ({ id, label: `${w.icon} ${w.label}`, color: w.color }))];
const RIG_CHIPS = [{ id: 'all', label: 'Todos', color: '#9fb6c2' },
  ...RIGS.map((r) => ({ id: r.id, label: `${r.icon} ${r.name}`, color: '#3ee6a8' }))];

function windowBadge(sp) {
  const w = sp.window ? WINDOWS[sp.window] : null;
  if (!w) return { label: '🌗 Siempre', color: '#9fb6c2', hours: 'cualquier hora' };
  return { label: `${w.icon} ${w.label}`, color: w.color, hours: `${hhmm(w.from)}–${hhmm(w.to)}` };
}
function baitIcons(sp) {
  if (!sp.baits) return '🍞 🪱 🦐 ✨';
  return sp.baits.map((id) => BAITS.find((b) => b.id === id)?.icon ?? id).join(' ');
}
function baitNames(sp) {
  if (!sp.baits) return 'cualquier cebo';
  return sp.baits.map((id) => BAITS.find((b) => b.id === id)?.name ?? id).join(' · ');
}

export function createCollection({ onCollection }) {
  const el = $('collection');
  const grid = $('col-grid');
  const page = $('jr-page');
  const empty = $('col-empty');
  const nowEl = $('col-now');
  const sealEl = $('jr-seal');
  const sealN = $('jr-seal-n');
  const sealT = $('jr-seal-t');
  const subEl = $('jr-sub');
  const zonesEl = $('jr-zones');
  const tabsEl = $('jr-tabs');
  const fZone = $('jr-fzone');
  const fStatus = $('jr-fstatus');
  const fWindow = $('jr-fwindow');
  const fRig = $('jr-frig');
  const searchEl = $('jr-search');
  const sortEl = $('jr-sort');
  const footEl = $('jr-foot');

  let open = false;
  let tab = 'peces';
  let zone = 'all';
  let status = 'all';
  let win = 'all';
  let rig = 'all';
  let sort = 'zona';
  let query = '';
  let expanded = null;
  let game = null;
  let hour = 18;
  let spot = 'chair';

  const zoneCount = (id) => SPECIES.filter((s) => speciesZone(s) === id && game?.collection.has(s.id)).length;
  const total = () => zoneCount('orilla') + zoneCount('medio');
  const currentZoneId = () => (spot === 'boat' ? 'medio' : 'orilla');

  function chip(c, active, attr) {
    return `<button type="button" class="jr-chip${active ? ' on' : ''}" data-${attr}="${c.id}"
      style="--chip:${c.color ?? '#3ee6a8'}">${c.label}</button>`;
  }
  function buildChips() {
    fZone.innerHTML = [{ id: 'all', label: 'Todas', color: '#3ee6a8' },
      ...ZONES.map((z) => ({ id: z.id, label: `${z.icon} ${z.short}${z.soon ? ' ·' : ''}`, color: z.color }))]
      .map((c) => chip(c, c.id === zone, 'zone')).join('');
    fStatus.innerHTML = STATUS.map((c) => chip(c, c.id === status, 'status')).join('');
    fWindow.innerHTML = WINDOW_CHIPS.map((c) => chip(c, c.id === win, 'window')).join('');
    fRig.innerHTML = RIG_CHIPS.map((c) => chip(c, c.id === rig, 'rig')).join('');
  }
  fZone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zone]'); if (!b) return;
    zone = b.dataset.zone; buildChips(); paint();
  });
  fStatus.addEventListener('click', (e) => {
    const b = e.target.closest('[data-status]'); if (!b) return;
    status = b.dataset.status; buildChips(); paint();
  });
  fWindow.addEventListener('click', (e) => {
    const b = e.target.closest('[data-window]'); if (!b) return;
    win = b.dataset.window; buildChips(); paint();
  });
  fRig.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rig]'); if (!b) return;
    rig = b.dataset.rig; buildChips(); paint();
  });
  searchEl.addEventListener('input', () => { query = searchEl.value.trim().toLowerCase(); paint(); });
  sortEl.addEventListener('change', () => { sort = sortEl.value; paint(); });

  tabsEl.innerHTML = TABS.map((t) =>
    `<button type="button" class="jr-tab${t.id === tab ? ' on' : ''}" data-tab="${t.id}">
      <span>${t.icon}</span>${t.label}</button>`).join('');
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab;
    expanded = null;
    for (const n of tabsEl.children) n.classList.toggle('on', n.dataset.tab === tab);
    paint();
  });

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    expanded = expanded === b.dataset.id ? null : b.dataset.id;
    paint();
  });
  $('collection-btn').addEventListener('click', () => toggleCollection());
  $('col-close').addEventListener('click', () => closeCollection());

  function toggleCollection() {
    open = !open;
    el.classList.toggle('on', open);
    if (open) onCollection();
  }
  function closeCollection() {
    open = false;
    el.classList.remove('on');
  }

  function paintCover() {
    const got = total();
    const pct = Math.round((got / AVAILABLE_SPECIES) * 100);
    sealN.textContent = String(got);
    sealT.textContent = `/${AVAILABLE_SPECIES}`;
    sealEl.style.setProperty('--p', String(pct));
    sealEl.title = `${pct} % del cuaderno`;
    const w = game?.collection.has('rey');
    subEl.innerHTML = game?.allDone
      ? '🏁 Cuaderno cerrado · el Abismo abre en la próxima actualización'
      : `${pct} % registrado · ${game?.boatUnlocked ? '🚤 barca tuya' : '🔒 barca del farero bloqueada'}${w ? ' · 👑' : ''}`;
    zonesEl.innerHTML = [
      { z: ZONES[0], n: zoneCount('orilla'), max: SHORE_SPECIES },
      { z: ZONES[1], n: zoneCount('medio'), max: SEA_SPECIES },
    ].map(({ z, n, max }) => `
      <div class="jr-zbar" style="--c:${z.color}">
        <div class="jr-zbar-top"><span>${z.icon} ${z.name}</span><b>${n}/${max}</b></div>
        <div class="jr-zbar-track"><div class="jr-zbar-fill" style="width:${(n / max) * 100}%"></div></div>
      </div>`).join('');
    footEl.textContent = game?.allDone
      ? '«Ya conoces cada pez de esta cala y de su mar. Lo que queda está más abajo, y todavía no tengo barca para llevarte.»'
      : game?.boatUnlocked ? '«La barca ya es tuya. Cada pez tiene su hora, su cebo y su aparejo: ahora conoce el mar.»' : '«Cada pez tiene su hora, su cebo y su aparejo. Conoce tu cala entera y el farero te dejará su barca.»';
  }

  function paintNow() {
    const baitId = game?.bait ?? 'pan';
    const bait = BAITS.find((b) => b.id === baitId) ?? BAITS[0];
    const zid = currentZoneId();
    const list = SPECIES.filter((s) => canBite(s, zid, baitId, hour));
    const fresh = list.filter((s) => !game?.collection.has(s.id));
    const z = zoneById(zid);
    nowEl.innerHTML =
      `<div class="jr-now-head">${hhmm(hour)} · ${bait.icon} ${bait.name}</div>` +
      `<div class="jr-now-body">En <b style="color:${z.color}">${z.name}</b> con este cebo (según el aparejo) pueden picar ` +
      `<b>${list.length}</b> especies${fresh.length ? ` · <b>${fresh.length}</b> sin registrar` : ' · ya las tienes todas'}.</div>`;
  }

  function speciesList() {
    const baitId = game?.bait ?? 'pan';
    const zid = currentZoneId();
    let list = SPECIES.filter((sp) => {
      const sz = sp.legend ? 'abismo' : speciesZone(sp);
      if (zone !== 'all' && sz !== zone) return false;
      if (rig !== 'all' && sp.rig !== rig) return false;
      const got = game?.collection.has(sp.id);
      const avail = isAvailable(sp);
      if (status === 'got' && !got) return false;
      if (status === 'todo' && (got || !avail)) return false;
      if (status === 'now' && !canBite(sp, zid, baitId, hour)) return false;
      if (win !== 'all' && (sp.window ?? 'all') !== win) return false;
      if (query && !sp.name.toLowerCase().includes(query)) return false;
      return true;
    });
    const rank = (s) => RARITY_ORDER.indexOf(s.rarity);
    const zRank = (s) => ['orilla', 'medio', 'abismo'].indexOf(s.legend ? 'abismo' : speciesZone(s));
    list = list.slice().sort((a, b) => {
      if (sort === 'nombre') return a.name.localeCompare(b.name, 'es');
      if (sort === 'rareza') return rank(b) - rank(a) || a.name.localeCompare(b.name, 'es');
      if (sort === 'tam') return b.maxCm - a.maxCm;
      return zRank(a) - zRank(b) || rank(a) - rank(b) || a.name.localeCompare(b.name, 'es');
    });
    return list;
  }

  function plate(sp) {
    const got = game?.collection.get(sp.id);
    const avail = isAvailable(sp);
    const z = zoneById(sp.legend ? 'abismo' : speciesZone(sp));
    const rar = RARITY[sp.rarity];
    const rg = rigById(sp.rig);
    const wb = windowBadge(sp);
    const isOpen = expanded === sp.id;
    const dot = got ? css(sp.color) : avail ? '#4a5a66' : '#33414d';
    const baitId = game?.bait ?? 'pan';
    const zid = currentZoneId();
    const liveZone = speciesZone(sp) === zid && avail;
    const liveHour = !sp.window || inWindow(hour, WINDOWS[sp.window]);
    const liveBait = !sp.baits || sp.baits.includes(baitId);
    const canNow = avail && canBite(sp, zid, baitId, hour);
    const last = game?.lastCatchId === sp.id;
    const rec = !avail
      ? '<span class="jr-soon-tag">🕓 Próximamente</span>'
      : got
        ? `<span class="jr-rec-ok">Mejor ${got.bestCm} cm · ×${got.count}</span>`
        : '<span class="jr-rec-no">🔒 Sin capturar</span>';
    return `<button type="button" class="jr-plate${got ? ' got' : ''}${avail ? '' : ' soon'}${isOpen ? ' open' : ''}"
        data-id="${sp.id}" style="--z:${z.color}">
      <span class="jr-dot" style="color:${dot};background:${dot}"></span>
      <span class="jr-phead">
        <span class="jr-name">${sp.name}${last ? '<em class="jr-last">última</em>' : ''}</span>
        <span class="jr-rar" style="--c:${rar.color}">${rar.label}</span>
      </span>
      <span class="jr-tags">
        <span class="jr-tag" style="--c:${z.color}">${z.icon} ${z.short}</span>
        <span class="jr-tag" style="--c:#3ee6a8">${rg.icon} ${rg.name}</span>
        <span class="jr-tag" style="--c:${wb.color}">${wb.label}</span>
        ${canNow ? '<span class="jr-tag jr-tag-now" style="--c:#3ee6a8">🎯 puede picar con ' + rg.name + '</span>' : ''}
      </span>
      <span class="jr-baits">${baitIcons(sp)}</span>
      <span class="jr-rec">${rec}</span>
      ${isOpen ? `<span class="jr-more">
        <span class="jr-note">«${sp.note}»</span>
        <span class="jr-kv"><i>Aparejo</i><b>${rg.icon} ${rg.name}</b></span>
        <span class="jr-kv"><i>Horario</i><b>${wb.hours}</b></span>
        <span class="jr-kv"><i>Cebos</i><b>${baitNames(sp)}</b></span>
        <span class="jr-kv"><i>Tamaño</i><b>${sp.minCm}–${sp.maxCm} cm</b></span>
        <span class="jr-kv"><i>Valor base</i><b>${fmt.format(sp.value)} 🪙</b></span>
        <span class="jr-kv"><i>Fuerza</i><b>${sp.power.toFixed(2).replace('.', ',')}</b></span>
        ${avail ? `<span class="jr-live">
          <em class="${liveZone ? 'ok' : ''}">${liveZone ? '✓' : '✗'} en tu zona (${zoneById(zid).name})</em>
          <em class="${liveHour ? 'ok' : ''}">${liveHour ? '✓' : '✗'} dentro de su hora</em>
          <em class="${liveBait ? 'ok' : ''}">${liveBait ? '✓' : '✗'} con tu cebo actual</em>
        </span>` : '<span class="jr-live"><em>🕓 Esta especie llegará con el Abismo</em></span>'}
      </span>` : '<span class="jr-hint">pulsa para abrir la ficha</span>'}
    </button>`;
  }

  function zonesPage() {
    return ZONES.map((z) => {
      const id = z.id;
      const max = id === 'orilla' ? SHORE_SPECIES : id === 'medio' ? SEA_SPECIES : SPECIES.filter((s) => speciesZone(s) === 'abismo').length;
      const n = id === 'abismo' ? 0 : zoneCount(id);
      const names = SPECIES.filter((s) => (s.legend ? 'abismo' : speciesZone(s)) === id).map((s) => s.name);
      const access = z.soon ? '🕓 Próximamente'
        : id === 'orilla' ? '✓ Desde la silla del muelle'
          : game?.boatUnlocked ? '✓ Con tu barca, en la zona de pesca' : '🔒 Vacía la orilla y duerme de noche';
      return `<div class="jr-card${z.soon ? ' soon' : ''}" style="--c:${z.color}">
        <div class="jr-card-head">
          <span class="jr-card-icon">${z.icon}</span>
          <div><h3>${z.name}</h3><span>${z.tag} · techo ${z.reach} m</span></div>
          <b class="jr-card-n">${n}/${max}</b>
        </div>
        <div class="jr-card-body">
          <p>${z.mood}</p>
          <div class="jr-kv"><i>Acceso</i><b>${access}</b></div>
          <div class="jr-kv"><i>Límite</i><b>${z.desc}</b></div>
          <div class="jr-zbar-track"><div class="jr-zbar-fill" style="width:${(n / max) * 100}%;background:${z.color}"></div></div>
          <div class="jr-list">${names.map((nm) => `<span>${nm}</span>`).join('')}</div>
        </div>
      </div>`;
    }).join('');
  }

  function gearPage() {
    const rows = (arr, cur, label, stat) => arr.map((it) => `
      <div class="jr-kv${it.level === cur ? ' on' : ''}">
        <i>${label} Nv${it.level}${it.level === cur ? ' · actual' : ''}</i>
        <b>${it.name} · ${stat(it)}${it.price ? ` · ${fmt.format(it.price)} 🪙` : ' · inicial'}</b>
      </div>`).join('');
    const baits = BAITS.map((b) => `
      <div class="jr-kv${game?.bait === b.id ? ' on' : ''}">
        <i>${b.icon} ${b.name}${game?.bait === b.id ? ' · en uso' : ''}</i>
        <b>${b.cost === 0 ? 'gratis' : `${b.cost} 🪙 por lance`}${b.reqRod > 1 ? ` · caña Nv${b.reqRod}` : ''}</b>
      </div>`).join('');
    return `<div class="jr-card" style="--c:#ffb347">
        <div class="jr-card-head"><span class="jr-card-icon">🎣</span><div><h3>Cañas</h3><span>Alcance dentro de tu zona</span></div></div>
        <div class="jr-card-body">${rows(RODS, game?.rod ?? 1, 'Caña', (r) => `≈ ${r.maxDist} m`)}</div>
      </div>
      <div class="jr-card" style="--c:#3ee6a8">
        <div class="jr-card-head"><span class="jr-card-icon">🌀</span><div><h3>Carretes</h3><span>🛡 Freno · ⚙️ Recobrado</span></div></div>
        <div class="jr-card-body">${rows(REELS, game?.reel ?? 1, 'Carrete', (r) => `freno ×${r.freno.toFixed(2).replace('.', ',')} · recobrado ×${r.recobrado.toFixed(2).replace('.', ',')}`)}</div>
      </div>
      <div class="jr-card" style="--c:#5fd0ff">
        <div class="jr-card-head"><span class="jr-card-icon">🧵</span><div><h3>Sedales</h3><span>Fuerza que aguantan</span></div></div>
        <div class="jr-card-body">${rows(LINES, game?.line ?? 1, 'Sedal', (l) => `fuerza ${l.capacity.toFixed(2).replace('.', ',')}`)}</div>
      </div>
      <div class="jr-card" style="--c:#3ee6a8">
        <div class="jr-card-head"><span class="jr-card-icon">🪱</span><div><h3>Cebos</h3><span>Se pagan al lanzar · cada uno vale para ciertos aparejos</span></div></div>
        <div class="jr-card-body">${baits}</div>
      </div>`;
  }

  function roadPage() {
    const shore = zoneCount('orilla');
    const sea = zoneCount('medio');
    const steps = [
      { ok: shore >= SHORE_SPECIES, txt: `Vaciar La Orilla · ${shore}/${SHORE_SPECIES}` },
      { ok: !!game?.boatUnlocked, txt: 'Dormir en la choza de noche para que el farero te preste la barca' },
      { ok: sea >= SEA_SPECIES, txt: `Vaciar Mar Abierto · ${sea}/${SEA_SPECIES}` },
      { ok: false, soon: true, txt: 'El Abismo y el Rey de la Marea · próxima actualización' },
    ];
    const banner = game?.allDone
      ? `<div class="jr-banner">🏁 <b>Enhorabuena.</b> Has registrado las ${AVAILABLE_SPECIES} especies disponibles.
         El Abismo abre en la próxima actualización.</div>`
      : '';
    return banner + `<div class="jr-card" style="--c:#ffd54a">
      <div class="jr-card-head"><span class="jr-card-icon">🧭</span><div><h3>El camino</h3><span>De la choza al fondo del mar</span></div></div>
      <div class="jr-card-body">
        <ul class="jr-road">${steps.map((s) =>
          `<li class="jr-step${s.ok ? ' ok' : s.soon ? ' soon' : ''}"><span>${s.ok ? '✓' : s.soon ? '🕓' : '✗'}</span>${s.txt}</li>`).join('')}</ul>
        <p class="jr-note">«Primero la cala, luego el mar. Al fondo negro no se baja con una barca de remos.»</p>
      </div>
    </div>`;
  }

  function paint() {
    if (!game) return;
    el.dataset.tab = tab;
    paintCover();
    paintNow();
    if (tab === 'peces') {
      const list = speciesList();
      empty.style.display = list.length ? 'none' : 'block';
      grid.innerHTML = list.map(plate).join('');
      page.innerHTML = '';
    } else {
      empty.style.display = 'none';
      grid.innerHTML = '';
      page.innerHTML = tab === 'zonas' ? zonesPage() : tab === 'equipo' ? gearPage() : roadPage();
    }
  }

  function renderCollection(g, h, s = 'chair') {
    game = g;
    hour = h;
    spot = s;
    buildChips();
    sortEl.value = sort;
    paint();
  }
  function updateLegendChecks() { if (tab === 'camino') paint(); }

  buildChips();
  return {
    get isOpen() { return open; },
    closeCollection,
    toggleCollection,
    renderCollection,
    updateLegendChecks,
  };
}
~~~~

## src\ui\fishingHud.js

~~~~js
import { RARITY, LEGEND } from '../config.js';
import { $, fmt } from './format.js';

// ---------- HUD de pesca: potencia, zona, lucha y tarjeta ----------
export function createFishingHud({ onContinue }) {
  const powerEl = $('power');
  const powerFill = $('power-fill');
  const zoneEl = $('zone-chip');
  const flashEl = $('flash');
  const cardEl = $('card');
  const fightEl = $('fight');
  const fightStateEl = $('fight-state');
  const fightWarnEl = $('fight-warn');
  const fightLegendEl = $('fight-legend');
  const tensionFill = $('tension-fill');
  const progressFill = $('progress-fill');

  cardEl.addEventListener('click', () => onContinue());

  return {
    setPower(p) {
      if (p === null) { powerEl.classList.remove('on'); return; }
      powerEl.classList.add('on');
      powerFill.style.width = `${Math.round(p * 100)}%`;
    },
    setZone(zone, dist, note) {
      if (!zone) { zoneEl.classList.remove('on'); return; }
      zoneEl.classList.add('on');
      zoneEl.innerHTML = `${zone.name} · ${Math.round(dist)} m` +
        (note ? `<span class="lock">${note}</span>` : '');
      zoneEl.style.color = zone.color;
      zoneEl.style.borderColor = zone.color;
    },
    bite(on, legend = false) {
      flashEl.classList.toggle('on', on);
      flashEl.classList.toggle('legend', on && legend);
    },
    setFight(on) { fightEl.classList.toggle('on', on); },
    setLegendFight(on, stage = 1) {
      fightEl.classList.toggle('legend', on);
      fightLegendEl.classList.toggle('on', on);
      if (on) fightLegendEl.textContent = `👑 EL REY DE LA MAREA · FASE ${stage}/${LEGEND.stages}`;
    },
    updateFight(tension, progress, phase, overload) {
      tensionFill.style.width = `${Math.round(tension * 100)}%`;
      progressFill.style.width = `${Math.round(progress * 100)}%`;
      tensionFill.style.background = tension < 0.5
        ? 'linear-gradient(90deg,#3ee6a8,#5fd0ff)'
        : tension < 0.8
          ? 'linear-gradient(90deg,#ffb347,#ff8a5c)'
          : 'linear-gradient(90deg,#ff6b5e,#ff2d55)';
      fightEl.classList.toggle('danger', tension >= 0.85);
      fightStateEl.textContent = phase === 'pull' ? '¡TIRA!' : 'CANSADO';
      fightStateEl.className = `fight-state ${phase === 'pull' ? 'pull' : 'rest'}`;
      fightWarnEl.classList.toggle('on', overload > 0.02);
    },
    showCard(data, isNew, bonus) {
      const r = RARITY[data.sp.rarity];
      const rarityEl = $('card-rarity');
      rarityEl.textContent = r.label;
      rarityEl.style.color = r.color;
      $('card-new').classList.toggle('on', isNew);
      $('card-bonus').classList.toggle('on', bonus > 1);
      $('card-bonus').textContent = `×${bonus} especie nueva`;
      $('card-name').textContent = data.sp.legend ? `👑 ${data.sp.name}` : data.sp.name;
      $('card-name').style.color = data.sp.legend ? '#ffd54a' : '#eaf4f6';
      cardEl.classList.toggle('legend', !!data.sp.legend);
      $('card-cm').textContent = `${data.cm} cm`;
      $('card-kg').textContent = `${data.kg.toFixed(2).replace('.', ',')} kg`;
      $('card-value').textContent = `🪙 +${fmt.format(data.value * bonus)}`;
      $('card-continue').textContent = data.sp.legend
        ? 'Clic o Espacio para ver el final'
        : 'Clic o Espacio para seguir pescando';
      cardEl.classList.add('on');
    },
    hideCard() { cardEl.classList.remove('on', 'legend'); },
  };
}
~~~~

## src\ui\format.js

~~~~js
// ---------- Utilidades de la interfaz ----------
export const $ = (id) => document.getElementById(id);
export const fmt = new Intl.NumberFormat('es-ES');
export const pad2 = (n) => String(n).padStart(2, '0');
// CORRECCIÓN: minutos truncados, no redondeados (antes podía salir "21:60")
export const hhmm = (h) => `${pad2(Math.floor(h))}:${pad2(Math.floor((h % 1) * 60))}`;
export const pct = (v) => `${Math.round(v * 100)}%`;
~~~~

## src\ui\guide.js

~~~~js
import { RIGS, BAITS } from '../config.js';

// ---------- Guía de pesca ----------
// El "manual del farero": un libro que explica cada mecánica, el equipo y los
// cebos. Se abre con G o con el botón del HUD.
export function createGuide() {
  const el = document.getElementById('guide');
  const body = document.getElementById('guide-body');
  let open = false;

  // Textos ajustados a lo que hay hoy en el juego
  const EXTRA = {
    fondo: {
      como: 'Lanza y deja que el plomo baje el cebo hasta el lecho. En el agua verás una veleta con la punta naranja: es tu único aviso.',
    },
    senuelo: {
      mas: ' Con clic derecho o Q lo recoges sin esperar.',
      peces: 'Depredadores y cazadores: aguja, espetón, barracuda, pez vela, bonito, lampuga…',
    },
  };

  function build() {
    const rigsHtml = RIGS.map((r) => `
      <div class="gd-rig">
        <div class="gd-rig-head">
          <span class="gd-rig-icon">${r.icon}</span>
          <div><h3>${r.name}</h3><span class="gd-key">Tecla ${r.key}</span></div>
        </div>
        <div class="gd-row"><i>Cómo se pesca</i><p>${EXTRA[r.id]?.como ?? r.guide.como}${EXTRA[r.id]?.mas ?? ''}</p></div>
        <div class="gd-row"><i>La señal</i><p>${r.guide.senal}</p></div>
        <div class="gd-row"><i>Consejo del farero</i><p>${r.guide.consejo}</p></div>
        <div class="gd-row"><i>Qué pica así</i><p>${EXTRA[r.id]?.peces ?? r.guide.peces}</p></div>
      </div>`).join('');

    const gearHtml = `
      <div class="gd-gear">
        <div class="gd-gear-item">
          <h4>🎣 Caña</h4>
          <p>Cada nivel lanza más lejos, hasta el tope de la zona. Cuanto más lejos, más grandes son las piezas.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🌀 Carrete</h4>
          <p><b>🛡 Freno</b>: domina la tensión para que el sedal no reviente con los tirones. <b>⚙️ Recobrado</b>: qué rápido ganas progreso en la lucha.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🧵 Sedal</h4>
          <p>El techo de fuerza que aguanta antes de romperse. Un pez fuerte con mal sedal te parte la línea por muy buen carrete que lleves.</p>
        </div>
      </div>
      <p class="gd-note">El equipo tiene <b>6 niveles</b>: los niveles 1–3 son de la Orilla y los 4–6 del Mar, y el farero no los vende hasta que tienes la barca. Si un pez pide más nivel del que llevas, sale igual… pero pelea mucho más duro.</p>`;

    const baitsHtml = BAITS.map((b) => `
      <div class="gd-bait">
        <span class="gd-bait-icon">${b.icon}</span>
        <span class="gd-bait-name">${b.name}</span>
        <span class="gd-bait-rigs">${b.rigs.map((id) => RIGS.find((r) => r.id === id)?.icon ?? '').join(' ')}</span>
        <span class="gd-bait-cost">${b.cost === 0 ? 'gratis' : `${b.cost} 🪙`}</span>
      </div>`).join('');

    body.innerHTML = `
      <section class="gd-sec">
        <h2>Los tres aparejos</h2>
        ${rigsHtml}
      </section>
      <section class="gd-sec">
        <h2>El equipo</h2>
        ${gearHtml}
      </section>
      <section class="gd-sec">
        <h2>Los cebos</h2>
        <div class="gd-baits">${baitsHtml}</div>
      </section>
      <p class="gd-foot">«Conoce el aparejo antes que el pez, y el pez vendrá solo.» — El farero</p>`;
  }
  build();

  document.getElementById('guide-close').addEventListener('click', () => close());

  function show() { open = true; el.classList.add('on'); }
  function close() { open = false; el.classList.remove('on'); }
  function toggle() { open ? close() : show(); }

  return {
    get isOpen() { return open; },
    show, close, toggle,
  };
}
~~~~

## src\ui\sailingHud.js

~~~~js
import { $ } from './format.js';

// ---------- HUD de navegación ----------
// Solo existe mientras navegas. Velocidad, flecha al círculo de pesca y
// distancia al amarre: con eso nunca te pierdes ni te quedas tirado en el mar.
// Se escribe en el DOM únicamente cuando algún valor cambia de verdad.
export function createSailingHud() {
  const el = $('sail');
  const speedEl = $('sail-speed');
  const fillEl = $('sail-speed-fill');
  const distEl = $('sail-dist');
  const pierEl = $('sail-pier');
  const arrowEl = $('sail-arrow');
  const stateEl = $('sail-state');
  let last = '';

  return {
    setSail(info) {
      if (!info) { el.classList.remove('on'); last = ''; return; }
      el.classList.add('on');
      const spd = Math.abs(info.speed);
      const key = `${spd.toFixed(1).replace('.', ',')}|${Math.round(info.circle)}|${Math.round(info.pier)}|${Math.round(info.bearing * 24)}|${info.hint}`;
      if (key === last) return;
      last = key;
      speedEl.textContent = `${spd.toFixed(1).replace('.', ',')} m/s`;
      fillEl.style.width = `${Math.min(100, (spd / 7.2) * 100)}%`;
      distEl.textContent = `${Math.round(info.circle)} m`;
      pierEl.textContent = `⚓ Muelle a ${Math.round(info.pier)} m`;
      arrowEl.style.transform = `rotate(${(-info.bearing * 180) / Math.PI}deg)`;
      stateEl.textContent = info.hint;
      el.classList.toggle('near', !!info.hint);
    },
  };
}
~~~~

## src\water.js

~~~~js
import * as THREE from 'three';
import { WAVES, waveHeight } from './config.js';
import { groundAt, surfaceAt } from './island/terrain.js';

// ---------- Mar ----------
// Las olas salen de WAVES, igual que en la CPU. Las ondas finas son solo de luz.
const n = (x) => x.toFixed(4);
const wave = (dx, dz, f, s, a) => `
  ph = dot(p, vec2(${n(dx)}, ${n(dz)})) * ${n(f)} + uTime * ${n(s)};
  h += sin(ph) * ${n(a)};
  g += vec2(${n(dx)}, ${n(dz)}) * (${n(f * a)} * cos(ph));`;
const BIG = WAVES.map((w) => wave(w.dir[0], w.dir[1], w.freq, w.speed, w.amp)).join('');
const FINE = [
  wave(0.8, 0.6, 2.7, 2.3, 0.018), wave(-0.9, 0.44, 4.3, 3.1, 0.011),
  wave(0.2, -0.98, 6.9, 3.9, 0.006), wave(-0.45, -0.89, 9.7, 4.6, 0.004),
].join('');

const VERT = `
  uniform float uTime;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vec2 p = world.xz, g = vec2(0.0);
    float h = 0.0, ph;
    ${BIG}
    world.y += h;
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const FRAG = `
  uniform float uTime, uGlint;
  uniform vec3 uDeep, uShallow, uSkyHorizon, uSkyZenith, uSunDir, uSunColor, uFogColor;
  uniform sampler2D uGround;
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz, g = vec2(0.0);
    float h = 0.0, ph;
    ${BIG}
    float swell = h;
    vec2 gBig = g;
    g = vec2(0.0);
    ${FINE}
    float dist = length(p - cameraPosition.xz);
    vec2 slope = gBig + g * (1.0 - smoothstep(10.0, 60.0, dist));
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 V = normalize(cameraPosition - vWorld);

    vec2 uv = (p - vec2(-42.0, -10.0)) / 84.0;
    float bed = -2.0;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) bed = texture2D(uGround, uv).r * 4.0 - 2.0;
    float depth = swell - bed;

    vec3 body = mix(uShallow * 1.5, uDeep, smoothstep(0.1, 1.8, depth));
    body += uShallow * max(swell, 0.0) * 0.9;
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
    vec3 R = reflect(-V, N);
    vec3 sky = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.6));
    vec3 col = mix(body, sky, clamp(fres, 0.0, 0.9));

    float sp = max(dot(N, normalize(uSunDir + V)), 0.0);
    col += uSunColor * (pow(sp, 260.0) * uGlint * 1.4 + pow(sp, 40.0) * uGlint * 0.08);

    float edge = 1.0 - smoothstep(0.02, 0.45, depth);
    float bands = smoothstep(0.1, 0.9, sin(depth * 26.0 - uTime * 2.0 + sin(p.x * 1.7) + cos(p.y * 2.1)));
    float foam = clamp(edge * bands + (1.0 - smoothstep(0.0, 0.1, depth)), 0.0, 1.0);
    col = mix(col, uSkyHorizon * 0.5 + 0.4, foam * 0.75);

    col = mix(col, uFogColor, smoothstep(70.0, 160.0, dist));
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

// Altura del fondo horneada una sola vez, para la profundidad y la espuma
function bakeGround() {
  const S = 256;
  const data = new Uint8Array(S * S);
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const x = -42 + ((i + 0.5) / S) * 84;
      const z = -10 + ((j + 0.5) / S) * 84;
      const y = surfaceAt(x, z) === 'wood' ? -0.8 : groundAt(x, z);
      data[j * S + i] = Math.round(THREE.MathUtils.clamp((y + 2) / 4, 0, 1) * 255);
    }
  }
  const tex = new THREE.DataTexture(data, S, S, THREE.RedFormat);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createWater(scene) {
  const color = (hex) => ({ value: new THREE.Color(hex) });
  const uniforms = {
    uTime: { value: 0 },
    uDeep: color(0x0a2e3e),
    uShallow: color(0x1d6a7a),
    uSkyHorizon: color(0xff9a5c),
    uSkyZenith: color(0x14213d),
    uSunDir: { value: new THREE.Vector3(-0.9, 0.0, -0.45).normalize() },
    uSunColor: color(0xffd9a0),
    uFogColor: color(0xc97a6a),
    uGlint: { value: 1.6 },
    uGround: { value: bakeGround() },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: FRAG });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  // El mar llega de z = -180 a z = 240: por el norte se pierde en la niebla
  mesh.position.set(0, 0, 30);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let seg = 0;
  function setSegments(s) {
    if (s === seg) return;
    seg = s;
    const next = new THREE.PlaneGeometry(260, 420, s, Math.round((s * 420) / 260));
    next.rotateX(-Math.PI / 2);
    mesh.geometry.dispose();
    mesh.geometry = next;
  }
  return {
    mesh,
    uniforms,
    heightAt: waveHeight,
    setQuality(q) { setSegments(Math.round(q.waterSeg * 1.5)); },
    update(t) { uniforms.uTime.value = t; },
  };
}
~~~~

## src\wildlife.js

~~~~js
import * as THREE from 'three';
import { waveHeight } from './config.js';
import { makeFishMesh } from './fish.js';

// ---------- Vida extra de la cala ----------
// Peces que saltan en la distancia y plancton bioluminiscente nocturno.
// Los saltos solo ocurren donde hay AGUA (isWater descarta tierra y rocas).
// Solo especies de la Orilla: es lo que vive en la cala.
const JUMP_IDS = ['sargo', 'lubina', 'caballa', 'sardina', 'mujol'];
const PLANKTON_COUNT = 150;

const PLANKTON_VERT = /* glsl */ `
  attribute float aRand;
  uniform float uTime;
  uniform float uNight;
  uniform float uDensity;
  uniform float uPixelRatio;
  varying float vA;
  void main() {
    if (aRand > uDensity) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vA = 0.0;
      return;
    }
    vec3 p = position;
    p.x += sin(uTime * 0.25 + aRand * 30.0) * 1.7;
    p.z += cos(uTime * 0.21 + aRand * 24.0) * 1.7;
    p.y = 0.05 + aRand * 0.34 + sin(uTime * 0.8 + aRand * 40.0) * 0.12;
    vec4 mv = viewMatrix * vec4(p, 1.0);
    float dist = max(-mv.z, 0.001);
    gl_PointSize = clamp((2.0 + aRand * 2.6) * uPixelRatio * (26.0 / dist), 1.0, 7.0);
    float pulse = 0.30 + 0.70 * (0.5 + 0.5 * sin(uTime * (1.1 + aRand * 2.2) + aRand * 6.2831));
    vA = uNight * pulse * smoothstep(62.0, 12.0, dist) * smoothstep(1.5, 7.0, dist);
    gl_Position = projectionMatrix * mv;
  }
`;

const PLANKTON_FRAG = /* glsl */ `
  varying float vA;
  void main() {
    if (vA <= 0.003) discard;
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.06, d);
    gl_FragColor = vec4(vec3(0.35, 0.95, 0.85) * a * vA * 0.9, 1.0);
  }
`;

export function createWildlife({ scene, camera, renderer, particles, audio, isWater }) {
  // ---------- Plancton ----------
  const geometry = new THREE.BufferGeometry();
  const pos = new Float32Array(PLANKTON_COUNT * 3);
  const rand = new Float32Array(PLANKTON_COUNT);
  let s = 20261222;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < PLANKTON_COUNT; i++) {
    pos[i * 3] = (rnd() - 0.5) * 100;
    pos[i * 3 + 1] = 0;
    pos[i * 3 + 2] = -54 + rnd() * 60;
    rand[i] = rnd();
  }
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDensity: { value: 0.75 },
    uPixelRatio: { value: renderer.getPixelRatio() },
  };

  const plankton = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: PLANKTON_VERT,
    fragmentShader: PLANKTON_FRAG,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  plankton.frustumCulled = false;
  plankton.renderOrder = 3;
  scene.add(plankton);

  // ---------- Peces que saltan ----------
  const pool = JUMP_IDS.map((id) => {
    const m = makeFishMesh(id);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const jumps = [];
  let timer = 5 + Math.random() * 6;
  const _dir = new THREE.Vector3();
  const _p = new THREE.Vector3();

  function launch(t) {
    const free = pool.filter((m) => !m.visible);
    if (!free.length) return;
    const mesh = free[(Math.random() * free.length) | 0];
    camera.getWorldDirection(_dir);
    _dir.y = 0;
    _dir.normalize();
    const a = Math.atan2(_dir.x, _dir.z) + (Math.random() * 2 - 1) * 0.55;
    const d = 13 + Math.random() * 28;
    const fx = camera.position.x + Math.sin(a) * d;
    const fz = camera.position.z + Math.cos(a) * d;
    const travel = Math.random() * Math.PI * 2;
    const span = 2.2 + Math.random() * 2.2;
    const tx = fx + Math.sin(travel) * span;
    const tz = fz + Math.cos(travel) * span;
    // Se comprueban la salida, el centro del salto y la entrada
    if (isWater && (!isWater(fx, fz) || !isWater((fx + tx) / 2, (fz + tz) / 2) || !isWater(tx, tz))) return;
    mesh.scale.setScalar(0.42 + Math.random() * 0.30);
    mesh.visible = true;
    jumps.push({
      mesh, k: 0,
      dur: 0.85 + Math.random() * 0.4,
      h: 1.0 + Math.random() * 1.0,
      fx, fz, tx, tz, span,
      heading: Math.atan2(-(tz - fz), tx - fx),
    });
    _p.set(fx, waveHeight(fx, fz, t) + 0.02, fz);
    particles.splash(_p, 8, 0xcfeef2, 0.7);
    particles.ring(_p, 0.6);
    audio.play('jump');
  }

  return {
    setQuality(q) {
      uniforms.uDensity.value = Math.min(1, q.droplets / 64);
    },
    update(dt, t, night) {
      uniforms.uTime.value = t;
      uniforms.uNight.value = night;
      // Sigue a la resolución adaptable, que cambia sobre la marcha
      uniforms.uPixelRatio.value = renderer.getPixelRatio();
      plankton.visible = night > 0.02;
      timer -= dt;
      if (timer <= 0) {
        launch(t);
        timer = (night > 0.5 ? 11 : 6) + Math.random() * 9;
      }
      for (let i = jumps.length - 1; i >= 0; i--) {
        const j = jumps[i];
        j.k += dt / j.dur;
        if (j.k >= 1) {
          _p.set(j.tx, waveHeight(j.tx, j.tz, t) + 0.02, j.tz);
          particles.splash(_p, 10, 0xcfeef2, 0.8);
          particles.ring(_p, 0.7);
          j.mesh.visible = false;
          jumps.splice(i, 1);
          continue;
        }
        const x = j.fx + (j.tx - j.fx) * j.k;
        const z = j.fz + (j.tz - j.fz) * j.k;
        const arc = Math.sin(j.k * Math.PI);
        j.mesh.position.set(x, waveHeight(x, z, t) + arc * j.h - 0.15, z);
        const vy = (Math.cos(j.k * Math.PI) * Math.PI * j.h) / j.dur;
        j.mesh.rotation.set(0, j.heading, Math.atan2(vy, j.span / j.dur));
      }
    },
  };
}
~~~~

## styles\base.css

~~~~css
/* Variables, reinicio, panel común y deslizadores */
:root {
  --bg: #0a1626;
  --surface: rgba(12, 22, 34, .84);
  --surface-2: rgba(20, 34, 48, .8);
  --line: rgba(94, 200, 220, .22);
  --line-strong: rgba(94, 200, 220, .45);
  --ink: #eaf4f6;
  --muted: #8fa8b5;
  --sea: #3ee6a8;
  --info: #5fd0ff;
  --amber: #ffb347;
  --gold: #ffd54a;
  --coral: #ff6b5e;
  --magenta: #e05fd0;
  --violet: #a878ff;
  --deep: #126b4c;
}
* { box-sizing: border-box; }
html, body {
  margin: 0; height: 100%; overflow: hidden;
  background: var(--bg); color: var(--ink);
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  -webkit-font-smoothing: antialiased;
}
canvas { display: block; touch-action: none; cursor: crosshair; }
body[data-mode="walk"] canvas { cursor: default; }
.panel {
  position: fixed; z-index: 10;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: 13px;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, .4), inset 0 1px 0 rgba(255, 255, 255, .05);
}
/* ---------- Deslizadores ---------- */
input[type=range] {
  -webkit-appearance: none; appearance: none;
  height: 18px; background: transparent; cursor: pointer; margin: 0; display: block;
}
input[type=range]::-webkit-slider-runnable-track {
  height: 5px; border-radius: 4px; border: 1px solid rgba(255,255,255,.07);
  background: linear-gradient(90deg, rgba(62,230,168,.55), rgba(95,208,255,.38) 58%, rgba(255,213,74,.30));
}
input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none; appearance: none;
  width: 15px; height: 15px; margin-top: -6px; border-radius: 50%;
  background: radial-gradient(circle at 35% 32%, #eafff6, var(--sea) 62%, var(--deep));
  border: 1px solid rgba(255,255,255,.5);
  box-shadow: 0 0 10px rgba(62,230,168,.6);
  transition: box-shadow .15s, transform .15s;
}
input[type=range]:hover::-webkit-slider-thumb { transform: scale(1.14); box-shadow: 0 0 16px rgba(62,230,168,.9), 0 0 0 4px rgba(95,208,255,.20); }
input[type=range]::-moz-range-track { height: 5px; border-radius: 4px; background: linear-gradient(90deg, rgba(62,230,168,.55), rgba(255,213,74,.30)); }
input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: var(--sea); border: 1px solid rgba(255,255,255,.5); box-shadow: 0 0 10px rgba(62,230,168,.6); }
input[type=range]:focus-visible { outline: 2px solid var(--info); outline-offset: 4px; border-radius: 6px; }
~~~~

## styles\guide.css

~~~~css
/* Guía de pesca: el "manual del farero" (tecla G) */

#guide {
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  width: min(680px, 94vw); max-height: 90dvh; z-index: 32;
  display: none; flex-direction: column; overflow: hidden;
  border: 1px solid rgba(216, 176, 106, .4); border-radius: 16px;
  background:
    radial-gradient(120% 80% at 12% 0%, rgba(216,176,106,.10), transparent 58%),
    linear-gradient(180deg, #0c1c2c, #071320);
  box-shadow: 0 40px 110px rgba(0,0,0,.72), inset 0 1px 0 rgba(255,255,255,.06);
}
#guide.on { display: flex; }

.gd-cover {
  position: relative; display: flex; align-items: center; justify-content: space-between;
  padding: 16px 54px 14px 20px;
  border-bottom: 1px solid rgba(216, 176, 106, .34);
  background:
    repeating-linear-gradient(135deg, rgba(255,255,255,.014) 0 3px, transparent 3px 7px),
    linear-gradient(100deg, rgba(216,176,106,.14), rgba(95,208,255,.07) 52%, rgba(62,230,168,.10));
}
.gd-eyebrow { display: block; font-size: 9.5px; letter-spacing: .26em; text-transform: uppercase; color: #d8b06a; }
.gd-title {
  margin: 4px 0 0; font-size: clamp(19px, 3.4vw, 26px); font-weight: 800; letter-spacing: .03em;
  background: linear-gradient(100deg, #fff6dd, #d8b06a 42%, #3ee6a8);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
#guide-close { position: absolute; top: 12px; right: 12px; }

.gd-body { overflow-y: auto; padding: 16px 20px 20px; }

.gd-sec { margin-bottom: 20px; }
.gd-sec h2 {
  margin: 0 0 12px; font-size: 11px; letter-spacing: .2em; text-transform: uppercase;
  color: #d8b06a; padding-bottom: 6px; border-bottom: 1px solid rgba(216,176,106,.25);
}

/* ---------- Aparejos ---------- */
.gd-rig {
  background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.09);
  border-radius: 12px; padding: 13px 15px; margin-bottom: 10px;
}
.gd-rig-head { display: flex; align-items: center; gap: 12px; margin-bottom: 9px; }
.gd-rig-icon { font-size: 26px; }
.gd-rig-head h3 { margin: 0; font-size: 15px; letter-spacing: .02em; }
.gd-key {
  display: inline-block; margin-top: 2px; font-size: 10px; color: #04120c; font-weight: 800;
  background: linear-gradient(100deg, #3ee6a8, #5fd0ff); border-radius: 12px; padding: 2px 8px;
}
.gd-row { display: grid; grid-template-columns: 130px 1fr; gap: 10px; padding: 5px 0; font-size: 12.5px; }
.gd-row i { font-style: normal; color: #8fa8b5; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; padding-top: 2px; }
.gd-row p { margin: 0; color: #c8dde4; line-height: 1.5; }

/* ---------- Equipo ---------- */
.gd-gear { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
.gd-gear-item { background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.09); border-radius: 11px; padding: 12px; }
.gd-gear-item h4 { margin: 0 0 6px; font-size: 13.5px; }
.gd-gear-item p { margin: 0; font-size: 11.5px; color: #c8dde4; line-height: 1.5; }
.gd-gear-item b { color: #5fd0ff; }
.gd-note { margin: 12px 0 0; font-size: 11.5px; color: #a9c2cc; line-height: 1.5; }
.gd-note b { color: #ffd54a; }

/* ---------- Cebos ---------- */
.gd-baits { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.gd-bait {
  display: flex; align-items: center; gap: 10px;
  background: rgba(255,255,255,.03); border: 1px solid rgba(255,255,255,.09);
  border-radius: 9px; padding: 8px 11px; font-size: 12px;
}
.gd-bait-icon { font-size: 16px; }
.gd-bait-name { font-weight: 700; flex: 1; }
.gd-bait-rigs { letter-spacing: .1em; font-size: 13px; }
.gd-bait-cost { color: #ffb347; font-weight: 700; font-size: 11px; }

.gd-foot { margin: 8px 0 0; font-size: 11.5px; font-style: italic; color: #8fa8b5; text-align: center; }

/* ---------- Scrollbar ---------- */
.gd-body { scrollbar-width: thin; scrollbar-color: #d8b06a rgba(255,255,255,.05); }
.gd-body::-webkit-scrollbar { width: 10px; }
.gd-body::-webkit-scrollbar-track { background: rgba(255,255,255,.04); border-radius: 10px; }
.gd-body::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, #d8b06a, #3ee6a8 60%, #5fd0ff);
}
.gd-body::-webkit-scrollbar-thumb:hover { background-image: linear-gradient(180deg, #f0cf94, #7dffc4 60%, #9fe8ff); }
~~~~

## styles\hud.css

~~~~css
/* HUD, avisos, cine, audio, aparejos, guía, navegación, lucha y tarjeta */

/* ---------- HUD ---------- */
#hud-left { top: 14px; left: 14px; padding: 12px 16px; min-width: 238px; }
#coins { font-size: 26px; font-weight: 700; color: var(--amber); font-variant-numeric: tabular-nums; }
#stat-line { margin-top: 4px; font-size: 13px; color: var(--muted); }
#stat-line b { color: var(--ink); }
#gear-line { margin-top: 7px; display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 11.5px; color: var(--info); }
#clock-row { margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--line); display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
#clock { font-size: 13px; color: var(--ink); font-variant-numeric: tabular-nums; }
#clock .day { color: var(--muted); font-size: 11.5px; margin-left: 6px; }
#saveTag { font-size: 10px; letter-spacing: .1em; text-transform: uppercase; color: var(--sea); opacity: 0; transition: opacity .5s; flex: none; }
#saveTag.on { opacity: 1; }
#goal { margin-top: 9px; padding-top: 8px; border-top: 1px solid var(--line); font-size: 11.5px; color: var(--gold); line-height: 1.4; }
#goal.done { color: var(--sea); }

#hud-right { top: 14px; right: 14px; padding: 9px 12px; display: flex; align-items: center; gap: 8px; font-size: 12.5px; flex-wrap: wrap; justify-content: flex-end; max-width: 56vw; }
#hud-right select {
  background: var(--surface-2); color: var(--ink);
  border: 1px solid var(--line); border-radius: 7px;
  padding: 4px 7px; font: inherit; font-size: 12px; cursor: pointer;
}
#hud-right select:hover { border-color: var(--line-strong); }
#fps { color: var(--muted); min-width: 52px; text-align: right; font-variant-numeric: tabular-nums; }

.hbtn {
  background: var(--surface-2); color: var(--ink);
  border: 1px solid var(--line); border-radius: 8px;
  padding: 5px 10px; font: inherit; font-size: 12px; cursor: pointer;
  transition: border-color .15s, background .15s, transform .1s;
}
.hbtn:hover { border-color: var(--line-strong); background: rgba(62, 230, 168, .1); }
.hbtn:active { transform: translateY(1px); }
.hbtn:focus-visible, select:focus-visible, button:focus-visible { outline: 2px solid var(--info); outline-offset: 3px; }

#shop-btn { border-color: rgba(255, 179, 71, .45); color: var(--amber); }
#shop-btn:hover { background: rgba(255, 179, 71, .14); }

/* NUEVO: botón de Guía en HUD derecho, estilo consistente con Tienda/Cuaderno */
#guide-btn { border-color: rgba(216, 176, 106, .45); color: #d8b06a; }
#guide-btn:hover { background: rgba(216, 176, 106, .14); border-color: #d8b06a; color: #eaf4f6; }

#menu-btn { font-size: 14px; padding: 4px 11px; }
#audio-btn.active { border-color: var(--sea); background: rgba(62,230,168,.14); }
#sound.off { color: var(--muted); border-color: rgba(255, 107, 94, .4); }

/* ---------- HUD contextual ---------- */
body[data-mode="walk"] #shop-btn,
body[data-mode="walk"] #power,
body[data-mode="walk"] #fight,
body[data-mode="walk"] #zone-chip,
body[data-mode="walk"] #card,
body[data-mode="walk"] #rig-select,
body[data-mode="sail"] #shop-btn,
body[data-mode="sail"] #power,
body[data-mode="sail"] #fight,
body[data-mode="sail"] #zone-chip,
body[data-mode="sail"] #card,
body[data-mode="sail"] #rig-select,
body[data-mode="sail"] #guide-btn { display: none !important; }

body[data-mode="cine"] #hud-left,
body[data-mode="cine"] #hud-right,
body[data-mode="cine"] #hint,
body[data-mode="cine"] #power,
body[data-mode="cine"] #fight,
body[data-mode="cine"] #zone-chip,
body[data-mode="cine"] #card,
body[data-mode="cine"] #sail,
body[data-mode="cine"] #rig-select,
body[data-mode="cine"] #guide-btn,
body[data-mode="cine"] #prompt { display: none !important; }

/* ---------- Punto de mira ---------- */
#crosshair {
  position: fixed; left: 50%; top: 50%; width: 0; height: 0; z-index: 9;
  pointer-events: none; mix-blend-mode: difference; display: none;
}
#crosshair.on { display: block; }
#crosshair::before, #crosshair::after { content: ""; position: absolute; background: #fff; }
#crosshair::before { left: -7px; top: -1px; width: 14px; height: 2px; }
#crosshair::after { left: -1px; top: -7px; width: 2px; height: 14px; }

/* ---------- Aviso de interacción ---------- */
#prompt {
  bottom: 96px; left: 50%; transform: translateX(-50%);
  padding: 8px 16px; z-index: 11; display: none; align-items: center; gap: 10px;
  font-size: 14px; pointer-events: none; white-space: nowrap;
  border-color: rgba(255, 213, 74, .5);
}
#prompt.on { display: flex; }
#prompt kbd {
  font: 700 13px system-ui; color: #04120c; background: linear-gradient(100deg, var(--gold), var(--amber));
  border-radius: 6px; padding: 2px 8px; box-shadow: 0 0 12px rgba(255,213,74,.4);
}

/* ---------- Cursor liberado ---------- */
#resume {
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  padding: 14px 22px; z-index: 12; display: none; text-align: center; pointer-events: none;
}
#resume.on { display: block; }
#resume .r-main { font-size: 15px; font-weight: 700; color: var(--sea); }
#resume .r-sub { margin-top: 5px; font-size: 11.5px; color: var(--muted); }

/* ELIMINADO: #guide-badge (reemplazado por #guide-btn en hud-right) */

/* ---------- Navegación ---------- */
#sail {
  bottom: 62px; left: 50%; transform: translateX(-50%);
  width: min(360px, 84vw); padding: 11px 15px 12px; z-index: 9;
  display: none; pointer-events: none;
  border-color: rgba(95, 208, 255, .45);
}
body[data-mode="sail"] #sail { display: block; }
#sail.near { border-color: rgba(255, 213, 74, .7); box-shadow: 0 0 26px rgba(255,213,74,.22); }
.sail-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.sail-label { font-size: 11px; letter-spacing: .12em; text-transform: uppercase; color: var(--info); }
#sail-dist { font-size: 17px; font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; }
.sail-row { display: flex; align-items: center; gap: 10px; margin-top: 9px; }
#sail-arrow {
  width: 22px; flex: none; text-align: center; font-size: 17px; color: var(--info);
  text-shadow: 0 0 10px rgba(95,208,255,.7); transition: transform .12s linear;
}
.sail-bar { flex: 1; height: 8px; border-radius: 5px; background: rgba(255,255,255,.08); border: 1px solid var(--line); overflow: hidden; }
#sail-speed-fill { height: 100%; width: 0%; border-radius: 5px; background: linear-gradient(90deg, var(--sea), var(--info) 60%, var(--gold)); }
#sail-speed { width: 62px; flex: none; text-align: right; font-size: 11.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.sail-bottom { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-top: 8px; font-size: 11.5px; }
#sail-pier { color: var(--muted); }
#sail-state { color: var(--gold); font-weight: 800; letter-spacing: .04em; }

/* ---------- Selector de aparejo ---------- */
#rig-select {
  left: 14px; bottom: 16px; display: none; flex-direction: column; gap: 6px;
  padding: 8px; z-index: 9;
}
body[data-mode="fish"] #rig-select { display: flex; }
#rig-select .rig {
  display: flex; align-items: center; gap: 8px; cursor: pointer; font: inherit; font-size: 12px;
  color: #bcd2da; background: rgba(255,255,255,.04);
  border: 1px solid rgba(255,255,255,.1); border-radius: 9px; padding: 7px 11px;
  transition: color .15s, border-color .15s, background .15s, transform .1s;
}
#rig-select .rig span { font-size: 15px; }
#rig-select .rig kbd {
  margin-left: auto; font: 700 10px system-ui; color: var(--muted);
  background: rgba(255,255,255,.08); border-radius: 4px; padding: 1px 5px;
}
#rig-select .rig:hover { border-color: var(--line-strong); color: #eaf4f6; transform: translateX(2px); }
#rig-select .rig.on {
  color: #04120c; font-weight: 800; border-color: transparent;
  background: linear-gradient(100deg, var(--sea), var(--info));
  box-shadow: 0 0 16px rgba(62,230,168,.35);
}
#rig-select .rig.on kbd { color: rgba(4,18,12,.7); background: rgba(255,255,255,.35); }
#rig-select .rig:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }

/* ---------- Barras de cine ---------- */
#cine { position: fixed; inset: 0; z-index: 40; pointer-events: none; }
#cine::before, #cine::after {
  content: ""; position: absolute; left: 0; right: 0; height: 0;
  background: #02060c; transition: height .5s cubic-bezier(.4,0,.2,1);
}
#cine::before { top: 0; }
#cine::after { bottom: 0; }
#cine.on::before, #cine.on::after { height: 9vh; }

/* ---------- Fundido de dormir ---------- */
#fade { position: fixed; inset: 0; z-index: 55; background: #02060c; opacity: 0; pointer-events: none; }
#fade.on { pointer-events: auto; }

/* ---------- Panel de audio ---------- */
#audio-panel {
  position: absolute; top: calc(100% + 9px); right: 0; width: 246px;
  padding: 12px 14px 13px; display: none; text-align: left;
  background: linear-gradient(180deg, rgba(16,28,42,.97), rgba(8,15,24,.98));
  border: 1px solid var(--line-strong); border-radius: 12px;
  box-shadow: 0 22px 50px rgba(0,0,0,.6);
}
#audio-panel.on { display: block; }
#audio-panel .ap-title { font-size: 10px; letter-spacing: .18em; text-transform: uppercase; color: var(--sea); margin-bottom: 9px; }
#audio-panel .ap-row { display: flex; align-items: baseline; justify-content: space-between; font-size: 12px; color: #cfe3e8; margin-top: 9px; }
#audio-panel .ap-row b { color: var(--sea); font-size: 11.5px; font-variant-numeric: tabular-nums; }
#audio-panel input[type=range] { width: 100%; margin-top: 3px; }
#audio-mute { width: 100%; margin-top: 13px; }
#audio-panel.muted .ap-row, #audio-panel.muted input[type=range] { opacity: .45; }
#audio-panel .ap-note { margin-top: 9px; font-size: 10.5px; color: var(--muted); line-height: 1.4; }

/* ---------- Pista, potencia, zona ---------- */
#hint {
  bottom: 16px; left: 50%; transform: translateX(-50%);
  padding: 9px 18px; font-size: 13.5px; color: #cfe3e8;
  white-space: nowrap; pointer-events: none; z-index: 9;
}
#hint.bite {
  color: var(--coral); font-weight: 800; font-size: 19px; letter-spacing: .06em;
  border-color: rgba(255, 107, 94, .65);
  animation: bitepulse .35s ease-in-out infinite alternate;
}
@keyframes bitepulse { from { transform: translateX(-50%) scale(1); } to { transform: translateX(-50%) scale(1.07); } }

#power {
  bottom: 62px; left: 50%; transform: translateX(-50%);
  width: min(340px, 72vw); padding: 10px 14px; z-index: 9;
  display: none; pointer-events: none;
}
#power.on { display: block; }
#power .track { height: 10px; border-radius: 6px; background: rgba(255, 255, 255, .08); overflow: hidden; border: 1px solid var(--line); }
#power-fill { height: 100%; width: 0%; background: linear-gradient(90deg, var(--sea), var(--info) 40%, var(--amber) 72%, var(--coral)); border-radius: 6px; }

#zone-chip {
  bottom: 108px; left: 50%; transform: translateX(-50%);
  padding: 5px 14px; font-size: 12.5px; font-weight: 700; z-index: 9;
  display: none; pointer-events: none; letter-spacing: .04em; text-align: center;
}
#zone-chip.on { display: block; }
#zone-chip .lock { display: block; margin-top: 3px; font-size: 11px; font-weight: 600; color: var(--muted); letter-spacing: 0; }

/* ---------- Lucha ---------- */
#fight {
  bottom: 62px; left: 50%; transform: translateX(-50%);
  width: min(380px, 82vw); padding: 11px 16px 13px; z-index: 9;
  display: none; pointer-events: none;
}
#fight.on { display: block; }
#fight.legend { border-color: rgba(255, 213, 74, .7); box-shadow: 0 0 30px rgba(255, 213, 74, .28); }
#fight.danger { border-color: rgba(255, 107, 94, .7); animation: fightpulse .3s ease-in-out infinite alternate; }
@keyframes fightpulse { from { box-shadow: 0 10px 30px rgba(0,0,0,.4); } to { box-shadow: 0 0 26px rgba(255,107,94,.5); } }
#fight-legend { display: none; text-align: center; font-size: 11px; font-weight: 800; letter-spacing: .1em; color: var(--gold); margin-bottom: 7px; }
#fight-legend.on { display: block; }
.fight-state { text-align: center; font-size: 12px; font-weight: 800; letter-spacing: .14em; margin-bottom: 8px; padding: 3px 0; border-radius: 7px; }
.fight-state.pull { color: var(--coral); background: rgba(255, 107, 94, .14); }
.fight-state.rest { color: var(--sea); background: rgba(62, 230, 168, .12); }
.fight-row { display: flex; align-items: center; gap: 9px; margin-top: 6px; font-size: 11px; color: var(--muted); }
.fight-row .lbl { width: 62px; flex: none; letter-spacing: .05em; }
.fight-row .track { flex: 1; height: 9px; border-radius: 5px; background: rgba(255, 255, 255, .08); overflow: hidden; border: 1px solid var(--line); position: relative; }
#tension-track::after {
  content: ""; position: absolute; left: 80%; top: 0; bottom: 0; width: 2px;
  background: rgba(255, 107, 94, .9); box-shadow: 0 0 6px rgba(255, 107, 94, .8);
  pointer-events: none;
}
#tension-fill { height: 100%; width: 0%; border-radius: 5px; background: linear-gradient(90deg, var(--sea), var(--info)); }
#progress-fill { height: 100%; width: 0%; border-radius: 5px; background: linear-gradient(90deg, var(--sea), var(--gold)); }
#fight-warn { display: none; margin-top: 8px; font-size: 11px; color: var(--coral); text-align: center; font-weight: 700; }
#fight-warn.on { display: block; }

#flash {
  position: fixed; inset: 0; z-index: 8; pointer-events: none; opacity: 0;
  background: radial-gradient(ellipse at center, transparent 55%, rgba(255, 107, 94, .35));
  transition: opacity .15s;
}
#flash.on { opacity: 1; }
#flash.legend { background: radial-gradient(ellipse at center, transparent 48%, rgba(255, 213, 74, .42)); }

/* ---------- Tarjeta ---------- */
#card {
  bottom: 20px; left: 50%; transform: translate(-50%, 16px);
  width: min(430px, 92vw); padding: 16px 20px 14px; z-index: 15;
  text-align: center; cursor: pointer;
  opacity: 0; pointer-events: none;
  transition: opacity .25s, transform .25s;
  border-color: var(--line-strong);
}
#card.on { opacity: 1; transform: translate(-50%, 0); pointer-events: auto; }
#card.legend { border-color: rgba(255, 213, 74, .75); box-shadow: 0 0 40px rgba(255, 213, 74, .3); }
#card-top { display: flex; align-items: center; justify-content: center; gap: 8px; flex-wrap: wrap; }
#card-rarity { font-size: 10.5px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; padding: 3px 9px; border-radius: 20px; border: 1px solid currentColor; }
#card-new { font-size: 10.5px; font-weight: 800; letter-spacing: .1em; color: #04120c; background: linear-gradient(90deg, var(--gold), var(--amber)); padding: 3px 9px; border-radius: 20px; display: none; }
#card-new.on { display: inline-block; }
#card-bonus { font-size: 10.5px; font-weight: 800; color: var(--sea); border: 1px solid rgba(62,230,168,.5); padding: 3px 9px; border-radius: 20px; display: none; }
#card-bonus.on { display: inline-block; }
#card-name { margin: 8px 0 2px; font-size: 27px; font-weight: 800; letter-spacing: .02em; }
#card-stats { display: flex; justify-content: center; gap: 18px; margin-top: 8px; font-size: 14.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
#card-stats b { color: var(--ink); }
#card-value { color: var(--amber); font-weight: 800; }
#card-continue { margin-top: 11px; font-size: 11.5px; color: var(--muted); }
~~~~

## styles\journal.css

~~~~css
/* Cuaderno de campo: cubierta, sello, pestañas, índice y fichas de espécimen.
   Paleta propia: tinta marina profunda + latón/oro del farero, con los acentos
   del juego (sea, cian, ámbar, coral) para las zonas y las horas. */

#collection.journal {
  --ink-0: #071320;
  --ink-1: #0c1c2c;
  --ink-2: #12283c;
  --brass: #d8b06a;
  --brass-dim: rgba(216, 176, 106, .34);
  --paper: #e8f2f4;
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  width: min(1000px, 96vw); max-height: 92dvh; z-index: 30;
  display: none; flex-direction: column; overflow: hidden;
  border: 1px solid var(--brass-dim); border-radius: 16px;
  background:
    radial-gradient(120% 80% at 12% 0%, rgba(216,176,106,.10), transparent 58%),
    radial-gradient(100% 70% at 92% 100%, rgba(62,230,168,.09), transparent 60%),
    linear-gradient(180deg, var(--ink-1), var(--ink-0));
  box-shadow: 0 40px 110px rgba(0,0,0,.72), inset 0 1px 0 rgba(255,255,255,.06);
}
#collection.journal.on { display: flex; }

/* ---------- Cubierta ---------- */
.jr-cover {
  position: relative; display: flex; align-items: center; gap: 16px;
  padding: 16px 54px 14px 20px;
  border-bottom: 1px solid var(--brass-dim);
  background:
    repeating-linear-gradient(135deg, rgba(255,255,255,.014) 0 3px, transparent 3px 7px),
    linear-gradient(100deg, rgba(216,176,106,.14), rgba(95,208,255,.07) 52%, rgba(62,230,168,.10));
}
.jr-cover::after {
  content: ""; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px;
  background: linear-gradient(90deg, var(--brass), var(--sea) 34%, var(--info) 66%, var(--gold));
  opacity: .7;
}
.jr-cover-txt { min-width: 0; flex: 1; }
.jr-eyebrow { display: block; font-size: 9.5px; letter-spacing: .26em; text-transform: uppercase; color: var(--brass); }
.jr-title {
  margin: 4px 0 3px; font-size: clamp(19px, 3.4vw, 26px); font-weight: 800; letter-spacing: .03em;
  background: linear-gradient(100deg, #fff6dd, var(--brass) 42%, var(--sea));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.jr-sub { display: block; font-size: 11.5px; color: #a9c2cc; }
.jr-close { position: absolute; top: 12px; right: 12px; }

.jr-seal {
  --p: 0;
  flex: none; width: 74px; height: 74px; border-radius: 50%; display: grid; place-items: center;
  background: conic-gradient(from -90deg, var(--sea) calc(var(--p) * 1%), rgba(255,255,255,.09) 0);
  box-shadow: 0 0 22px rgba(62,230,168,.22), inset 0 0 0 1px rgba(255,255,255,.08);
  transition: background .5s ease;
}
.jr-seal-in {
  width: 60px; height: 60px; border-radius: 50%; display: grid; place-items: center; align-content: center;
  background: radial-gradient(circle at 34% 28%, var(--ink-2), var(--ink-0));
  border: 1px solid var(--brass-dim);
}
.jr-seal-in b { font-size: 21px; font-weight: 800; color: var(--paper); line-height: 1; font-variant-numeric: tabular-nums; }
.jr-seal-in i { font-size: 10px; font-style: normal; color: var(--brass); letter-spacing: .06em; }

/* ---------- Barras por zona ---------- */
.jr-zones { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; padding: 11px 20px; border-bottom: 1px solid rgba(255,255,255,.06); }
.jr-zbar-top { display: flex; align-items: baseline; justify-content: space-between; font-size: 11.5px; color: #bcd2da; }
.jr-zbar-top b { color: var(--c); font-variant-numeric: tabular-nums; }
.jr-zbar-track { margin-top: 5px; height: 6px; border-radius: 4px; background: rgba(255,255,255,.08); overflow: hidden; border: 1px solid rgba(255,255,255,.07); }
.jr-zbar-fill { height: 100%; border-radius: 4px; background: var(--c); box-shadow: 0 0 10px var(--c); transition: width .45s ease; }

/* ---------- Pestañas ---------- */
.jr-tabs { display: flex; gap: 6px; padding: 10px 16px 0; flex-wrap: wrap; }
.jr-tab {
  display: inline-flex; align-items: center; gap: 7px; cursor: pointer; font: inherit; font-size: 12.5px;
  color: #a9c2cc; background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.08);
  border-bottom: 0; border-radius: 10px 10px 0 0; padding: 8px 14px;
  transition: color .16s, background .16s, transform .12s;
}
.jr-tab span { font-size: 14px; }
.jr-tab:hover { color: var(--paper); background: rgba(255,255,255,.08); }
.jr-tab.on {
  color: var(--ink-0); font-weight: 800;
  background: linear-gradient(100deg, var(--brass), var(--gold) 55%, var(--sea));
  box-shadow: 0 -3px 16px rgba(216,176,106,.25);
}
.jr-tab:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }

/* ---------- Cuerpo: índice + hojas ---------- */
.jr-body { display: grid; grid-template-columns: 236px 1fr; min-height: 0; flex: 1; border-top: 1px solid var(--brass-dim); }
.journal[data-tab="peces"] .jr-rail { display: block; }
.jr-rail { display: none; padding: 13px 14px; border-right: 1px solid rgba(255,255,255,.07); background: rgba(4,10,18,.45); overflow-y: auto; }
.jr-main { padding: 13px 16px 16px; overflow-y: auto; min-width: 0; }
.journal:not([data-tab="peces"]) .jr-body { grid-template-columns: 1fr; }

.jr-search { display: flex; align-items: center; gap: 8px; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.1); border-radius: 9px; padding: 7px 10px; }
.jr-search span { font-size: 12px; opacity: .7; }
.jr-search input { flex: 1; min-width: 0; background: none; border: 0; outline: none; color: var(--paper); font: inherit; font-size: 12.5px; }
.jr-search input::placeholder { color: #7d949f; }
.jr-search:focus-within { border-color: var(--sea); box-shadow: 0 0 0 3px rgba(62,230,168,.14); }

.jr-fgroup { margin-top: 13px; }
.jr-flabel { display: block; font-size: 9.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--brass); margin-bottom: 6px; }
.jr-chips { display: flex; flex-wrap: wrap; gap: 5px; }
.jr-chip {
  --chip: var(--sea);
  cursor: pointer; font: inherit; font-size: 11px; color: #bcd2da;
  background: rgba(255,255,255,.04); border: 1px solid rgba(255,255,255,.1);
  border-radius: 20px; padding: 4px 10px; transition: color .15s, border-color .15s, background .15s;
}
.jr-chip:hover { border-color: var(--chip); color: var(--paper); }
.jr-chip.on { color: var(--chip); border-color: var(--chip); background: color-mix(in srgb, var(--chip) 16%, transparent); font-weight: 700; }
.jr-chip:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }
#jr-sort {
  width: 100%; background: rgba(255,255,255,.05); color: var(--paper); font: inherit; font-size: 12px;
  border: 1px solid rgba(255,255,255,.1); border-radius: 8px; padding: 6px 8px; cursor: pointer;
}
#jr-sort:hover { border-color: var(--sea); }

.jr-now { margin-top: 15px; padding: 10px 11px; border-radius: 10px; border: 1px solid rgba(95,208,255,.3); background: rgba(95,208,255,.07); }
.jr-now-head { font-size: 11.5px; font-weight: 800; color: var(--info); font-variant-numeric: tabular-nums; }
.jr-now-body { margin-top: 4px; font-size: 11px; color: #bcd2da; line-height: 1.45; }
.jr-now-body b { color: var(--gold); }

/* ---------- Fichas de espécimen ---------- */
.jr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; align-items: start; }
.jr-plate {
  --z: var(--sea);
  position: relative; display: grid; gap: 5px; text-align: left; cursor: pointer; font: inherit;
  padding: 11px 12px 10px 15px; border-radius: 11px; color: var(--paper);
  background: linear-gradient(180deg, rgba(255,255,255,.045), rgba(255,255,255,.02));
  border: 1px solid rgba(255,255,255,.09);
  transition: border-color .18s, background .18s, transform .12s;
}
.jr-plate::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 3px; border-radius: 3px; background: var(--z); opacity: .55; }
.jr-plate:hover { border-color: var(--z); transform: translateY(-1px); }
.jr-plate:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }
.jr-plate.got { background: linear-gradient(180deg, rgba(62,230,168,.09), rgba(62,230,168,.03)); border-color: rgba(62,230,168,.3); }
.jr-plate.got::before { opacity: 1; box-shadow: 0 0 10px var(--z); }
.jr-plate.soon { opacity: .62; }
.jr-plate.open { border-color: var(--brass); background: linear-gradient(180deg, rgba(216,176,106,.10), rgba(255,255,255,.02)); }
.jr-dot { position: absolute; right: 11px; top: 12px; width: 11px; height: 11px; border-radius: 50%; box-shadow: 0 0 9px currentColor; }
.jr-phead { display: flex; align-items: baseline; gap: 8px; padding-right: 20px; }
.jr-name { font-size: 14px; font-weight: 800; letter-spacing: .01em; }
.jr-last { margin-left: 6px; font-style: normal; font-size: 9px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--ink-0); background: var(--gold); border-radius: 20px; padding: 1px 6px; }
.jr-rar { --c: #9fb6c2; margin-left: auto; flex: none; font-size: 9px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--c); border: 1px solid var(--c); border-radius: 20px; padding: 1px 6px; }
.jr-tags { display: flex; flex-wrap: wrap; gap: 5px; }
.jr-tag { --c: var(--sea); font-size: 10px; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 12%, transparent); border-radius: 6px; padding: 2px 7px; }
.jr-tag-now { font-weight: 800; }
.jr-baits { font-size: 13px; letter-spacing: .12em; }
.jr-rec { font-size: 11px; color: #8fa8b5; }
.jr-rec-ok { color: var(--sea); font-weight: 700; }
.jr-rec-no { color: #8fa8b5; }
.jr-soon-tag { color: var(--violet); font-weight: 700; }
.jr-hint { font-size: 9.5px; letter-spacing: .1em; text-transform: uppercase; color: #6d8391; }
.jr-plate.open .jr-hint { display: none; }

.jr-more { display: grid; gap: 5px; margin-top: 5px; padding-top: 9px; border-top: 1px dashed rgba(216,176,106,.32); }
.jr-note { font-size: 11.5px; font-style: italic; color: #c8dde4; line-height: 1.5; }
.jr-kv { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 11px; }
.jr-kv i { font-style: normal; color: #8fa8b5; flex: none; }
.jr-kv b { color: var(--paper); text-align: right; font-weight: 700; }
.jr-kv.on i, .jr-kv.on b { color: var(--sea); }
.jr-live { display: grid; gap: 3px; margin-top: 4px; }
.jr-live em { font-style: normal; font-size: 10.5px; color: var(--coral); }
.jr-live em.ok { color: var(--sea); }

.jr-empty { display: none; padding: 26px 6px; text-align: center; font-size: 12.5px; color: #8fa8b5; }

/* ---------- Hojas: zonas, equipo, camino ---------- */
#jr-page { display: grid; gap: 11px; }
.jr-card { --c: var(--sea); border: 1px solid color-mix(in srgb, var(--c) 32%, transparent); border-radius: 12px; overflow: hidden; background: rgba(255,255,255,.03); }
.jr-card.soon { opacity: .72; }
.jr-card-head { display: flex; align-items: center; gap: 12px; padding: 11px 14px; background: color-mix(in srgb, var(--c) 12%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--c) 26%, transparent); }
.jr-card-icon { font-size: 21px; flex: none; }
.jr-card-head h3 { margin: 0; font-size: 14.5px; letter-spacing: .02em; }
.jr-card-head span { display: block; font-size: 10.5px; color: #a9c2cc; margin-top: 2px; }
.jr-card-n { margin-left: auto; font-size: 14px; color: var(--c); font-variant-numeric: tabular-nums; }
.jr-card-body { padding: 12px 14px; display: grid; gap: 7px; }
.jr-card-body p { margin: 0; font-size: 12px; color: #c8dde4; line-height: 1.55; }
.jr-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 3px; }
.jr-list span { font-size: 10.5px; color: #a9c2cc; background: rgba(255,255,255,.05); border: 1px solid rgba(255,255,255,.08); border-radius: 20px; padding: 2px 8px; }
.jr-road { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.jr-step { display: flex; gap: 9px; font-size: 12.5px; color: #8fa8b5; }
.jr-step span { width: 16px; flex: none; text-align: center; }
.jr-step.ok { color: var(--sea); font-weight: 700; }
.jr-step.soon { color: var(--violet); }
.jr-banner {
  padding: 13px 15px; border-radius: 12px; font-size: 12.5px; line-height: 1.55; color: #fff6dd;
  border: 1px solid rgba(255,213,74,.5);
  background: linear-gradient(100deg, rgba(255,213,74,.16), rgba(62,230,168,.12));
  box-shadow: 0 0 30px rgba(255,213,74,.18);
}
.jr-banner b { color: var(--gold); }

.jr-foot { padding: 10px 18px 12px; border-top: 1px solid var(--brass-dim); font-size: 11px; font-style: italic; color: #8fa8b5; line-height: 1.5; }

/* ---------- Scrollbars del cuaderno ---------- */
.jr-rail, .jr-main { scrollbar-width: thin; scrollbar-color: var(--brass) rgba(255,255,255,.05); }
.jr-rail::-webkit-scrollbar, .jr-main::-webkit-scrollbar { width: 10px; }
.jr-rail::-webkit-scrollbar-track, .jr-main::-webkit-scrollbar-track { background: rgba(255,255,255,.04); border-radius: 10px; }
.jr-rail::-webkit-scrollbar-thumb, .jr-main::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, var(--brass), var(--sea) 60%, var(--info));
}
.jr-rail::-webkit-scrollbar-thumb:hover, .jr-main::-webkit-scrollbar-thumb:hover { background-image: linear-gradient(180deg, #f0cf94, #7dffc4 60%, #9fe8ff); }
~~~~

## styles\modals.css

~~~~css
/* Tienda, final, scrollbars comunes y aviso flotante */

/* ---------- Modales ---------- */
#shop {
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  width: min(580px, 94vw); max-height: 88dvh; z-index: 30;
  display: none; flex-direction: column; overflow: hidden;
  border-color: var(--line-strong);
}
#shop.on { display: flex; }
.modal-head { padding: 14px 18px 11px; border-bottom: 1px solid var(--line); position: relative; }
#shop-head { background: linear-gradient(100deg, rgba(255,179,71,.12), rgba(255,107,94,.08)); }
.modal-head h2 { margin: 0; font-size: 16px; letter-spacing: .08em; }
#shop-coins { margin-top: 4px; font-size: 15px; font-weight: 800; color: var(--amber); font-variant-numeric: tabular-nums; }
.modal-close { position: absolute; top: 10px; right: 12px; }
.modal-body { overflow-y: auto; padding: 12px 16px; }

/* ---------- Tienda ---------- */
.shop-sec { margin-bottom: 15px; }
.shop-sec h3 { margin: 0 0 8px; font-size: 10.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--muted); }
.shop-sec h3 small { letter-spacing: .04em; text-transform: none; font-size: 10.5px; opacity: .7; }
.up-card { background: var(--surface-2); border: 1px solid var(--line); border-radius: 11px; padding: 11px 13px; margin-bottom: 8px; }
.up-card.locked { opacity: .68; }
.up-top { display: flex; align-items: center; gap: 11px; }
.up-icon { font-size: 22px; flex: none; }
.up-txt { flex: 1; min-width: 0; }
.up-name { font-size: 13.5px; font-weight: 700; display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.up-stat { font-size: 11.5px; color: var(--info); margin-top: 1px; }
.up-zone { font-size: 9.5px; font-weight: 800; letter-spacing: .06em; border-radius: 12px; padding: 2px 7px; }
.up-zone.orilla { color: var(--sea); border: 1px solid rgba(62,230,168,.4); }
.up-zone.mar { color: var(--info); border: 1px solid rgba(95,208,255,.4); }
/* 6 pips: verdes los de orilla (1-3), cian los de mar (4-6) */
.pips { display: flex; gap: 4px; flex: none; }
.pips i { width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,.14); }
.pips i.on.pip-orilla { background: var(--sea); box-shadow: 0 0 8px var(--sea); }
.pips i.on.pip-mar { background: var(--info); box-shadow: 0 0 8px var(--info); }
.up-next { margin-top: 8px; font-size: 11.5px; color: var(--muted); }
.up-next b { color: var(--ink); }
.up-next.maxed { color: var(--gold); font-weight: 700; }
.buy {
  margin-top: 8px; width: 100%; cursor: pointer; font: inherit; font-size: 12.5px; font-weight: 700;
  color: #04120c; border: 0; border-radius: 9px; padding: 8px 10px;
  background: linear-gradient(100deg, var(--sea), var(--info));
  transition: filter .15s, transform .1s;
}
.buy:hover:not(:disabled) { filter: brightness(1.12); }
.buy:active:not(:disabled) { transform: translateY(1px); }
.buy:disabled { background: rgba(255,255,255,.09); color: var(--muted); cursor: not-allowed; }
.bait-row {
  display: flex; align-items: center; gap: 11px; width: 100%; text-align: left;
  background: var(--surface-2); border: 1px solid var(--line); border-radius: 10px;
  padding: 9px 12px; margin-bottom: 6px; cursor: pointer; font: inherit; color: var(--ink);
  transition: border-color .15s, background .15s;
}
.bait-row:hover:not(:disabled) { border-color: var(--line-strong); }
.bait-row.active { border-color: var(--sea); background: rgba(62,230,168,.1); }
.bait-row.locked { opacity: .5; cursor: not-allowed; }
.b-icon { font-size: 19px; flex: none; }
.b-txt { flex: 1; min-width: 0; }
.b-name { display: block; font-size: 13px; font-weight: 700; }
.b-name em { color: var(--gold); font-style: normal; font-size: 11px; }
.b-desc { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; line-height: 1.35; }
.b-rigs { flex: none; font-size: 14px; letter-spacing: .12em; }
.b-cost { flex: none; font-size: 12px; font-weight: 700; color: var(--amber); }
.zone-row { display: flex; align-items: center; gap: 10px; font-size: 12.5px; padding: 6px 4px; border-bottom: 1px solid rgba(255,255,255,.05); }
.zone-row.locked { opacity: .6; }
.z-dot { width: 11px; height: 11px; border-radius: 50%; flex: none; }
.z-name { flex: none; font-weight: 700; }
.z-range { flex: 1; color: var(--muted); font-size: 11.5px; }
.z-lock { flex: none; width: 108px; text-align: right; font-size: 11.5px; color: var(--sea); }
.zone-row.locked .z-lock { color: var(--muted); }
.shop-foot { margin: 4px 0 2px; font-size: 11.5px; color: var(--muted); font-style: italic; line-height: 1.5; }

/* ---------- Final ---------- */
#ending {
  position: fixed; inset: 0; z-index: 50; display: none;
  align-items: center; justify-content: center; padding: 20px;
  background:
    radial-gradient(120% 80% at 50% 0%, rgba(255,213,74,.16), transparent 60%),
    radial-gradient(100% 70% at 20% 100%, rgba(62,230,168,.12), transparent 60%),
    rgba(4, 9, 16, .88);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
#ending.on { display: flex; }
.end-card {
  width: min(620px, 100%); max-height: 92dvh; overflow-y: auto;
  background: linear-gradient(180deg, rgba(14,26,40,.96), rgba(7,14,22,.98));
  border: 1px solid rgba(255,213,74,.5); border-radius: 20px;
  box-shadow: 0 40px 100px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.06);
  text-align: center; animation: endrise .7s cubic-bezier(.2,.8,.2,1) both;
}
@keyframes endrise { from { opacity: 0; transform: translateY(24px) scale(.98); } to { opacity: 1; transform: none; } }
.end-ribbon { height: 4px; background: linear-gradient(90deg, var(--sea), var(--info) 30%, var(--gold) 65%, var(--amber)); }
.end-inner { padding: 26px 26px 22px; }
.end-eyebrow { font-size: 10.5px; letter-spacing: .24em; text-transform: uppercase; color: var(--sea); }
.end-title {
  margin: 8px 0 0; font-size: clamp(28px, 6vw, 42px); font-weight: 800; letter-spacing: .02em;
  background: linear-gradient(100deg, #fff6d8, var(--gold) 45%, var(--amber));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
#ending-body { margin-top: 6px; }
.rey-art { width: min(260px, 70%); height: auto; margin: 10px auto 4px; display: block; filter: drop-shadow(0 0 26px rgba(255,213,74,.4)); }
.end-story { margin: 8px 0 0; font-size: 13px; color: #c6dbe2; line-height: 1.6; }
.end-story b { color: var(--gold); }
.end-rey { margin: 14px 0 0; display: flex; flex-direction: column; gap: 2px; }
.end-rey-name { font-size: 15px; font-weight: 800; color: var(--gold); letter-spacing: .04em; }
.end-rey-size { font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.end-grid { margin: 16px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; text-align: left; }
.end-cell { background: rgba(255,255,255,.05); border: 1px solid var(--line); border-radius: 10px; padding: 9px 12px; }
.end-cell span { display: block; font-size: 11px; color: var(--muted); }
.end-cell b { font-size: 14.5px; font-variant-numeric: tabular-nums; }
.end-btns { margin: 18px 0 0; display: grid; gap: 9px; }
.end-btn {
  font: inherit; font-size: 14px; font-weight: 700; cursor: pointer;
  border-radius: 11px; padding: 12px 16px; border: 1px solid var(--line-strong);
  background: var(--surface-2); color: var(--ink);
  transition: transform .12s, filter .18s, border-color .18s;
}
.end-btn:hover { transform: translateY(-1px); filter: brightness(1.1); }
.end-btn.primary { color: #04120c; border: 0; background: linear-gradient(100deg, var(--sea), var(--info) 60%, var(--gold)); }
.end-btn.warn { border-color: rgba(255,107,94,.7); color: var(--coral); background: rgba(255,107,94,.1); }
.end-foot { margin: 14px 0 0; font-size: 11px; color: #7d949f; line-height: 1.5; }

/* ---------- Scrollbars ---------- */
.modal-body, .end-card { scrollbar-width: thin; scrollbar-color: rgba(62,230,168,.6) rgba(255,255,255,.05); }
.modal-body::-webkit-scrollbar, .end-card::-webkit-scrollbar { width: 10px; }
.modal-body::-webkit-scrollbar-track, .end-card::-webkit-scrollbar-track { background: rgba(255,255,255,.04); border-radius: 10px; }
.modal-body::-webkit-scrollbar-thumb, .end-card::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, var(--sea), var(--info) 55%, var(--violet));
}
.modal-body::-webkit-scrollbar-thumb:hover, .end-card::-webkit-scrollbar-thumb:hover { background-image: linear-gradient(180deg, #7dffc4, #9fe8ff 55%, #c9a6ff); }

/* ---------- Aviso ---------- */
#toast {
  position: fixed; z-index: 60; top: 68px; left: 50%; transform: translate(-50%, -8px);
  background: var(--surface); border: 1px solid var(--line-strong); color: var(--ink);
  padding: 8px 18px; border-radius: 9px; font-size: 13px; max-width: 90vw; text-align: center;
  opacity: 0; pointer-events: none; transition: opacity .2s, transform .2s;
}
#toast.show { opacity: 1; transform: translate(-50%, 0); }
#toast.warn { border-color: rgba(255, 179, 71, .6); }
#toast.bad { border-color: rgba(255, 107, 94, .6); }
~~~~

## styles\responsive.css

~~~~css
/* Pantallas estrechas y movimiento reducido (va la última) */
@media (max-width: 1040px) {
  .jr-grid { grid-template-columns: 1fr; }
}

@media (max-width: 880px) {
  #hud-left { min-width: 0; padding: 9px 12px; max-width: 46vw; }
  #coins { font-size: 20px; }
  #goal, #gear-line { font-size: 10.5px; }
  #hud-right { gap: 6px; padding: 7px 9px; max-width: 48vw; }
  #fps { display: none; }
  #audio-panel { width: min(246px, 84vw); }
  #hint { font-size: 12px; max-width: 92vw; white-space: normal; text-align: center; }
  #prompt { font-size: 12.5px; }
  .end-grid { grid-template-columns: 1fr; }
  .z-range { display: none; }
  .end-inner { padding: 20px 18px 18px; }

  /* Cuaderno: el índice pasa arriba y las hojas ocupan el ancho entero */
  #collection.journal { width: 96vw; max-height: 94dvh; }
  .jr-cover { padding: 13px 48px 12px 15px; gap: 11px; }
  .jr-seal { width: 60px; height: 60px; }
  .jr-seal-in { width: 48px; height: 48px; }
  .jr-seal-in b { font-size: 17px; }
  .jr-zones { grid-template-columns: 1fr; gap: 8px; padding: 9px 15px; }
  .jr-tabs { padding: 8px 12px 0; gap: 5px; }
  .jr-tab { font-size: 11.5px; padding: 7px 11px; }
  .jr-body { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
  .jr-rail { border-right: 0; border-bottom: 1px solid rgba(255,255,255,.07); max-height: 34dvh; }
  .jr-main { padding: 11px 13px 14px; }
  .jr-rar { display: none; }
  #sail { width: min(340px, 92vw); }

  /* NUEVO: botón de Guía más compacto en pantallas estrechas */
  #guide-btn { padding: 4px 8px; font-size: 11px; }
}

@media (prefers-reduced-motion: reduce) {
  #hint.bite, #fight.danger { animation: none; }
  .end-card { animation: none; }
  * { transition-duration: .01ms !important; }
}
~~~~
