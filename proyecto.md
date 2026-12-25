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
    ├── lamp.js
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
    <div id="stat-line"><b>0</b> capturas · <b>0/59</b> especies</div>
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

  <div id="hint" class="panel">WASD moverte · Shift correr · E interactuar · L lámpara · G guía · Esc cursor · M menú</div>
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
      <div class="jr-seal" id="jr-seal"><span class="jr-seal-in"><b id="jr-seal-n">0</b><i id="jr-seal-t">/59</i></span></div>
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
~~~~

## README.md

~~~~md
# 🎣 Marea

Juego de pesca en primera persona en el navegador. Despiertas en tu choza, en una isla fija, pescas desde el muelle, consigues la barca para salir a mar abierto y terminas adentrándote más allá del Gran Arco. Hay **59 especies capturables**: 24 en la Orilla, 24 en Mar Abierto y **11 en El Abismo** (el *Rey de la Marea* queda reservado para una futura actualización).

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
3. Rema por el canal entre las rocas hasta los destellos de **Mar Abierto**, pulsa `E` y registra sus 24 especies.
4. Vuelve a dormir de noche tras completar Mar Abierto: desbloqueas **El Abismo**.
5. Usa `Tab` en la barca para fijar rumbo al Abismo, cruza bajo el **Gran Arco** y registra las 11 especies abisales hasta completar las **59**.

## Controles

| Acción | Control |
|---|---|
| Caminar y correr | `W A S D` o flechas, `Shift` |
| Interactuar | `E` |
| Remar y girar | `W S`, `A D` |
| Cambiar destino (barca) | `Tab` |
| Lámpara (4 modos) | `L` |
| Aparejo | `1` Fondo, `2` Bolla, `3` Señuelo |
| Lanzar, clavar y recobrar | Clic o `Espacio` |
| Recoger el señuelo | Clic derecho o `Q` |
| Tienda (pescando) | `T` |
| Cuaderno, guía y menú | `C`, `G`, `M` |

## Pesca

- **Fondo:** una veleta flota baja. No claves en los temblores; espera el hundimiento.
- **Bolla:** clava cuando el corcho se hunda.
- **Señuelo:** vista cenital. Mueve el señuelo cerca de las sombras, sacude con clic (*Stop & Go*) y clava cuando ataquen.

Cada especie pide aparejo, cebo y, a veces, una hora. Si nada puede picar, el juego avisa y no cobra el cebo. De noche, encender la lámpara (`L`) acelera las picadas (`+12%` Orilla, `+22%` Mar Abierto, `+28%` El Abismo). En la lucha, recobrar sube la tensión y soltar cede terreno. Lanzar más lejos da piezas más grandes.

## Equipo

| Nv | Alcance de caña | Carrete (freno / recobrado) | Sedal (aguante) | Zona |
|---|---|---|---|---|
| 1 | 15 m | 1,00 / 1,00 | 0,85 | Orilla |
| 2 | 24 m | 1,25 / 1,20 | 1,20 | Orilla |
| 3 | 27 m | 1,55 / 1,45 | 1,60 | Orilla |
| 4 | 29 m | 1,90 / 1,75 | 2,10 | Mar Abierto |
| 5 | 32 m | 2,25 / 2,05 | 2,55 | Mar Abierto |
| 6 | 34 m | 2,65 / 2,40 | 3,10 | Mar Abierto |
| 7 | 36 m | 3,10 / 2,80 | 3,70 | El Abismo |
| 8 | 38 m | 3,60 / 3,25 | 4,40 | El Abismo |

El tope es de 18 m en la Orilla, 34 m en Mar Abierto y 38 m en El Abismo. Los niveles 4–6 se venden con la barca y los 7–8 tras abrir El Abismo.

## Horas

Alba 05:00 a 08:00, día 08:00 a 17:00, atardecer 17:00 a 20:30, noche 20:30 a 05:00 y madrugada 23:00 a 03:30.

## Especies

**Orilla (24)**
- Bolla: anchoa, sargo, lubina, caballa, sardina, boga, mújol, chopa, doncella.
- Fondo: salmonete, platija, faneca, corvina, pez escorpión, pez araña, raya de clavos, herrera.
- Señuelo: aguja, pejerrey, ballesta, palometa, anjova, espetón, dentón.

**Mar Abierto (24)**
- Bolla: jurel, dorada, pámpano, breca, besugo, chicharro, pargo, samá.
- Fondo: congrio, calamar, bacalao, pez remo, gallineta, alfonsino, morena, gatuzo.
- Señuelo: melva, lampuga, pez volador, bonito, pez sierra, barracuda, serviola, pez vela.

**El Abismo (11)**
- Fondo: abadejo, granadero, mero, rape, quimera, pez dragón, pez luna.
- Señuelo: atún, pez sable, marlín, tiburón azul.

## Gráficos

| Calidad | pixelRatio máx. | Divisiones del mar | Sombras |
|---|---|---|---|
| Baja | 1 | 72 | No |
| Media | 1,25 | 96 | 1024 |
| Alta | 1,5 | 128 | 2048 |

Sombras del sol y la luna, mar con espuma, niebla y color según la profundidad y el Abismo, grano en superficies, vegetación con viento, nubes con volumen. La resolución se adapta y puede bajar al 60 %.

## Guardado y audio

Autoguardado en `marea-save-v1`, con exportación e importación en `.json`. Si la partida no se puede leer, se aparta una copia en `marea-save-v1-danada`. Sonido, música y efectos se ajustan en el menú. La música está en `audio/`, en formato `.ogg`.

## Estructura

- `main.js` conecta las piezas; `src/config.js` reúne los datos.
- `src/fishing/` pesca; `src/game/` modos, bucle y guardado; `src/ui/` paneles.
- `src/island/` isla; `src/scene/` cielo, mundo, luces, ruta, nubes, barca y `detail.js` (sombras, grano y viento).
- `src/water.js`, `daynight.js`, `lamp.js`, `life.js`, `wildlife.js` y `fish.js`: mar, ciclo del día, iluminación, fauna y capturas.
~~~~

## src\audio.js

~~~~js
const PREF_KEY = 'marea-sound';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Sonido ----------
// Tres niveles independientes:
//   muted        → silencio global (manda sobre todo)
//   sfxVolume    → efectos y ambiente (mar, gaviotas, pasos, campana, presión abisal…)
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
    this.abyssGain = null;
    this.nightLevel = 0;
    this.abyssLevel = 0;
    this.last = {};
    this.muted = false;
    this.sfxVolume = 0.70;
    this.musicVolume = 0.55;
    this.ambTimer = 0;
    try {
      const p = JSON.parse(localStorage.getItem(PREF_KEY));
      if (p) {
        this.muted = !!p.muted;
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
      // Drone grave de presión abisal (fosa negra)
      this.abyssGain = this.ctx.createGain();
      this.abyssGain.gain.value = 0;
      const af = this.ctx.createBiquadFilter();
      af.type = 'lowpass';
      af.frequency.value = 135;
      this.abyssGain.connect(af).connect(this.master);
      for (const [f, type, lv] of [[41.2, 'sine', 0.55], [61.7, 'triangle', 0.24]]) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.value = lv;
        o.connect(g).connect(this.abyssGain);
        o.start();
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setNight(n) { this.nightLevel = clamp(n, 0, 1); }
  setAbyss(a) { this.abyssLevel = clamp(a, 0, 1); }
  update(dt, t) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    this.ambTimer += dt;
    if (this.ambTimer < 0.35) return;
    this.ambTimer = 0;
    const now = this.ctx.currentTime;
    const n = this.nightLevel;
    const a = this.abyssLevel;
    const swell = 0.07 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.21)) + 0.02 * Math.sin(t * 0.53);
    this.seaGain.gain.setTargetAtTime(swell * (1 - n * 0.35) * (1 - a * 0.30), now, 0.4);
    this.seaFilter.frequency.setTargetAtTime(
      Math.max(95, 300 + 120 * Math.sin(t * 0.13) - n * 90 - a * 125),
      now,
      0.5
    );
    this.nightGain.gain.setTargetAtTime(0.035 * n, now, 0.8);
    if (this.abyssGain) {
      const pulse = 0.88 + 0.12 * Math.sin(t * 0.35);
      this.abyssGain.gain.setTargetAtTime(0.044 * a * pulse, now, 0.7);
    }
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
      default:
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
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, waveHeight } from './config.js';

// ---------- La barca del farero ----------
// Tres estados: amarrada, navegando y fondeada. La barca es la DUEÑA de su
// transform; cuando vas dentro, la cámara se cuelga de su pose cada frame.
// El casco vive dentro de un CANAL (distancia a la polilínea LANE).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Las rocas del faro son malla decorativa sin terreno: colisión explícita.
const ROCKS = [
  { x: -24, z: -30, r: 3.6 },
  { x: -21, z: -27, r: 2.8 },
  { x: -27, z: -33, r: 3.2 },
];

function laneDistance(x, z, count = LANE.length) {
  let best = Infinity;
  const n = Math.min(count, LANE.length) - 1;
  for (let i = 0; i < n; i++) {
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
  let abyssUnlocked = false;
  let target = 'sea';
  let frozen = false;
  let resumed = false;
  let settle = 0;
  let oarT = 0;
  let oarPhase = 0;
  let oarAmp = 0;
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
  const oars = boat.userData.oars ?? null;
  boat.rotation.order = 'YXZ';

  function floatable(x, z) {
    if (laneDistance(x, z, abyssUnlocked ? LANE.length : LANE_SEA_COUNT) > SAIL.laneHalf) return false;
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

  function bearingTo(tx, tz) {
    const dx = tx - pos.x, dz = tz - pos.y;
    const want = Math.atan2(-dx, -dz);
    let d = want - heading;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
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
    get abyssUnlocked() { return abyssUnlocked; },
    get target() { return target; },
    get sailing() { return state === 'sailing'; },
    get anchored() { return state === 'anchored'; },
    get speed() { return speed; },
    get roll() { return tiltRoll; },
    get bumped() { return bumpT > 0; },
    seatPose,
    setUnlocked(v) { unlocked = !!v; },
    setAbyssUnlocked(v) {
      const next = !!v;
      if (next && !abyssUnlocked) target = 'abyss';
      else if (!next && target === 'abyss') target = 'sea';
      abyssUnlocked = next;
    },
    cycleTarget() {
      const order = abyssUnlocked ? ['abyss', 'sea', 'pier'] : ['sea', 'pier'];
      const i = order.indexOf(target);
      target = order[(i + 1) % order.length];
      return target;
    },
    navInfo() {
      if (target === 'abyss' && abyssUnlocked) {
        return {
          target: 'abyss',
          label: '🕳 El Abismo',
          dist: Math.hypot(WORLD.abyssSpot.x - pos.x, WORLD.abyssSpot.z - pos.y),
          bearing: bearingTo(WORLD.abyssSpot.x, WORLD.abyssSpot.z),
        };
      }
      if (target === 'pier') {
        return {
          target: 'pier',
          label: '⚓ Muelle',
          dist: Math.hypot(WORLD.mooring.x - pos.x, WORLD.mooring.z - pos.y),
          bearing: bearingTo(WORLD.mooring.x, WORLD.mooring.z),
        };
      }
      return {
        target: 'sea',
        label: '🌊 Mar Abierto',
        dist: Math.hypot(WORLD.seaSpot.x - pos.x, WORLD.seaSpot.z - pos.y),
        bearing: bearingTo(WORLD.seaSpot.x, WORLD.seaSpot.z),
      };
    },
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
    anchor(spot = 'boat') {
      state = 'anchored';
      if (spot === 'abyss' && abyssUnlocked) {
        pos.set(WORLD.abyssSpot.x, WORLD.abyssSpot.z);
        heading = Math.atan2(
          -(WORLD.abyssSpot.x - WORLD.seaSpot.x),
          -(WORLD.abyssSpot.z - WORLD.seaSpot.z)
        );
      } else {
        pos.set(WORLD.seaSpot.x, WORLD.seaSpot.z);
        heading = Math.atan2(
          -(WORLD.seaSpot.x - WORLD.mooring.x),
          -(WORLD.seaSpot.z - WORLD.mooring.z)
        );
      }
      speed = 0;
      keys.clear();
    },
    nearCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z) <= WORLD.seaSpot.r; },
    nearAbyss() { return abyssUnlocked && Math.hypot(pos.x - WORLD.abyssSpot.x, pos.y - WORLD.abyssSpot.z) <= WORLD.abyssSpot.r; },
    nearMooring() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z) <= WORLD.mooring.sailR; },
    nearMooringFrom(p) { return Math.hypot(p.x - WORLD.mooring.x, p.z - WORLD.mooring.z) <= WORLD.mooring.r; },
    distToCircle() { return Math.hypot(pos.x - WORLD.seaSpot.x, pos.y - WORLD.seaSpot.z); },
    distToAbyss() { return Math.hypot(pos.x - WORLD.abyssSpot.x, pos.y - WORLD.abyssSpot.z); },
    distToPier() { return Math.hypot(pos.x - WORLD.mooring.x, pos.y - WORLD.mooring.z); },
    bearingToCircle() { return bearingTo(WORLD.seaSpot.x, WORLD.seaSpot.z); },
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
      let rowing = 0;
      if (bumpT > 0) bumpT -= dt;
      if (active) {
        const throttle = (down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0);
        const steer = (down('KeyD', 'ArrowRight') ? 1 : 0) - (down('KeyA', 'ArrowLeft') ? 1 : 0);
        rowing = throttle;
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

      // Animación suave de los remos al impulsar la barca
      if (oars) {
        const wantAmp = rowing !== 0 ? 1 : 0;
        oarAmp += (wantAmp - oarAmp) * (1 - Math.exp(-6 * dt));
        if (rowing !== 0) oarPhase += dt * (rowing > 0 ? 4.4 : -3.6);
        const sweep = Math.sin(oarPhase) * 0.32 * oarAmp;
        const lift = Math.cos(oarPhase) * 0.13 * oarAmp;
        oars.left.rotation.y = -0.24 + sweep;
        oars.left.rotation.z = 0.06 - lift;
        oars.right.rotation.y = 0.24 - sweep;
        oars.right.rotation.z = -0.06 + lift;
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
      if (lamp) lamp.material.emissiveIntensity = unlocked ? lampLevel * 0.9 : 0;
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
  abyssSpot: { x: 22, z: -148, r: 8 },
  caveSpot: { x: 31, z: -219 },
  boatSeat: { dx: 0, dy: 1.02, dz: 0.16, pitch: -0.07 },
};
export const LANE = [
  { x: WORLD.mooring.x, z: WORLD.mooring.z },
  { x: 15, z: -20 },
  { x: WORLD.seaSpot.x, z: WORLD.seaSpot.z },
  { x: 16, z: -100 },
  { x: WORLD.abyssSpot.x, z: WORLD.abyssSpot.z },
];
export const LANE_SEA_COUNT = 3;
export const SAIL = {
  accel: 3.6, reverse: 1.8, drag: 0.8,
  maxSpeed: 7.6, maxReverse: 2.6,
  turn: 1.7, gripMin: 0.6,
  hull: 0.85, minDepth: -0.05,
  laneHalf: 9, bounds: 185, oarEvery: 0.9,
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
    color: '#e05fd0', accent: '#a878ff', spot: 'abyss', reach: 38,
    tag: 'Fosa negra', desc: 'Con la barca, al fondo del canal · techo 38 m',
    mood: 'El fondo negro, donde el agua ya no devuelve la luz. Aquí mandan el equipo abisal y los cebos bioluminiscentes.' },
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
  { level: 7, name: 'Caña abisal',        maxDist: 36, price: 4200 },
  { level: 8, name: 'Caña de la fosa',    maxDist: 38, price: 6800 },
];
export const REELS = [
  { level: 1, name: 'Carrete de madera',  freno: 1.00, recobrado: 1.00, price: 0 },
  { level: 2, name: 'Carrete de latón',   freno: 1.25, recobrado: 1.20, price: 90 },
  { level: 3, name: 'Carrete sellado',    freno: 1.55, recobrado: 1.45, price: 300 },
  { level: 4, name: 'Carrete de bronce',  freno: 1.90, recobrado: 1.75, price: 650 },
  { level: 5, name: 'Carrete blindado',   freno: 2.25, recobrado: 2.05, price: 1350 },
  { level: 6, name: 'Carrete del farero', freno: 2.65, recobrado: 2.40, price: 2600 },
  { level: 7, name: 'Carrete abisal',     freno: 3.10, recobrado: 2.80, price: 4000 },
  { level: 8, name: 'Carrete de la fosa', freno: 3.60, recobrado: 3.25, price: 6600 },
];
export const LINES = [
  { level: 1, name: 'Sedal viejo',          capacity: 0.85, price: 0 },
  { level: 2, name: 'Sedal trenzado',       capacity: 1.20, price: 80 },
  { level: 3, name: 'Sedal reforzado',      capacity: 1.60, price: 260 },
  { level: 4, name: 'Sedal de nailon',      capacity: 2.10, price: 600 },
  { level: 5, name: 'Sedal de acero',       capacity: 2.55, price: 1250 },
  { level: 6, name: 'Sedal del abismo',     capacity: 3.10, price: 2400 },
  { level: 7, name: 'Sedal trenzado negro', capacity: 3.70, price: 3800 },
  { level: 8, name: 'Sedal de la fosa',     capacity: 4.40, price: 6200 },
];
export const MAR_TIER = 4;
export const ABYSS_TIER = 7;

// ---------- Cebos ----------
export const BAITS = [
  { id: 'pan',         name: 'Pan',              icon: '🍞', cost: 0,  reqRod: 1, biteMul: 1.00, rareMul: 1.0, rigs: ['bolla'],
    favours: ['anchoa', 'sargo', 'sardina', 'caballa', 'mujol', 'chopa'],
    desc: 'Gratis y siempre disponible. Lo básico de la orilla.' },
  { id: 'lombriz',     name: 'Lombriz',          icon: '🪱', cost: 3,  reqRod: 1, biteMul: 0.82, rareMul: 1.4, rigs: ['bolla', 'fondo'],
    favours: ['lubina', 'platija', 'escorpion', 'faneca', 'boga', 'herrera', 'doncella'],
    desc: 'El clásico de la cala. Con ella se cierra casi toda la orilla.' },
  { id: 'mejillon',    name: 'Mejillón',         icon: '🐚', cost: 4,  reqRod: 1, biteMul: 0.90, rareMul: 1.2, rigs: ['fondo'],
    favours: ['salmonete', 'faneca', 'herrera'],
    desc: 'Carne de roca para los que hozcan en el lecho.' },
  { id: 'cangrejo',    name: 'Cangrejo',         icon: '🦀', cost: 7,  reqRod: 2, biteMul: 0.85, rareMul: 1.5, rigs: ['fondo'],
    favours: ['platija', 'corvina', 'escorpion', 'raya'],
    desc: 'Caparazón duro: los planos y las rayas no se resisten.' },
  { id: 'gamba',       name: 'Gamba',            icon: '🦐', cost: 10, reqRod: 2, biteMul: 0.75, rareMul: 1.9, rigs: ['bolla', 'fondo'],
    favours: ['congrio', 'jurel', 'dorada', 'pampano', 'breca', 'besugo', 'chicharro', 'pargo', 'sama', 'gallineta'],
    desc: 'La llave de los medianos del mar abierto.' },
  { id: 'sardina',     name: 'Trozo de sardina', icon: '🐟', cost: 8,  reqRod: 2, biteMul: 0.80, rareMul: 1.7, rigs: ['fondo'],
    favours: ['congrio', 'corvina', 'pezarana', 'raya', 'bacalao', 'alfonsino', 'morena', 'gatuzo'],
    desc: 'Sangre y escama: lo que huele en el fondo atrae a los grandes.' },
  { id: 'cucharilla',  name: 'Cucharilla',       icon: '🥄', cost: 9,  reqRod: 2, biteMul: 0.70, rareMul: 1.8, rigs: ['senuelo'],
    favours: ['melva', 'lampuga', 'aguja', 'sierra', 'pejerrey', 'ballesta', 'palometa', 'anjova', 'espoton'],
    desc: 'Brilla y vibra al moverla. Los cazadores la confunden con presa.' },
  { id: 'vinilo',      name: 'Pez vinilo',       icon: '🪝', cost: 14, reqRod: 3, biteMul: 0.65, rareMul: 2.2, rigs: ['senuelo'],
    favours: ['barracuda', 'serviola', 'bonito', 'atun', 'espoton', 'denton'],
    desc: 'Imita un pez herido. Irresistible para los depredadores.' },
  { id: 'popper',      name: 'Popper',           icon: '🐦', cost: 16, reqRod: 3, biteMul: 0.60, rareMul: 2.4, rigs: ['senuelo'],
    favours: ['pezvuelo', 'pezvela', 'lampuga'],
    desc: 'Golpea la superficie y escupe agua. Solo lo atacan los que cazan arriba.' },
  { id: 'luminoso',    name: 'Señuelo luminoso', icon: '💡', cost: 20, reqRod: 3, biteMul: 0.60, rareMul: 2.6, rigs: ['senuelo', 'fondo'],
    favours: ['calamar', 'emperador', 'rape', 'granadero', 'quimera', 'gatuzo', 'abadejo', 'mero'],
    legend: true,
    desc: 'Brilla en la oscuridad. Abre paso a las especies del fondo… y al Abismo.' },
  { id: 'calamar_lum', name: 'Calamar biolum.',  icon: '🦑', cost: 30, reqRod: 6, reqZone: 'abismo', biteMul: 0.56, rareMul: 2.9, rigs: ['fondo'],
    favours: ['pezdragon', 'pezluna', 'quimera', 'rape', 'mero'],
    desc: 'Pulsa violeta en el fondo negro. Exclusivo de El Abismo.' },
  { id: 'jig_abisal',  name: 'Jig abisal',       icon: '💠', cost: 35, reqRod: 7, reqZone: 'abismo', biteMul: 0.54, rareMul: 3.2, rigs: ['senuelo'],
    favours: ['marlin', 'tiburon', 'sable', 'atun'],
    legend: true,
    desc: 'Acero frío con pulso abisal. Solo los cazadores de la fosa se atreven.' },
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
  // ===== EL ABISMO (11) =====
  { id: 'abadejo', name: 'Abadejo', rarity: 'comun', window: null, baits: ['sardina', 'luminoso'], rig: 'fondo', reqRod: 6, reqReel: 5, reqLine: 5,
    color: 0x7a8a7a, belly: 0xd8e0d0, fin: 0x4a5a4a, len: 1.20, height: 0.42, width: 0.28, minCm: 50, maxCm: 90, value: 65, density: 12, power: 1.35, zones: { abismo: 30 },
    note: 'El pan del fondo: nunca falta donde no llega la luz.' },
  { id: 'granadero', name: 'Granadero', rarity: 'poco', window: null, baits: ['luminoso'], rig: 'fondo', reqRod: 6, reqReel: 6, reqLine: 5,
    color: 0x6a6a8a, belly: 0xc8c8e0, fin: 0x3a3a5a, len: 1.40, height: 0.34, width: 0.24, minCm: 30, maxCm: 60, value: 78, density: 10, power: 1.40, zones: { abismo: 22 },
    note: 'Cola de rata y ojos enormes para poca luz.' },
  { id: 'atun', name: 'Atún', rarity: 'poco', window: 'dia', baits: ['vinilo', 'luminoso', 'jig_abisal'], rig: 'senuelo', reqRod: 6, reqReel: 6, reqLine: 6,
    color: 0x2a4a7a, belly: 0xc8d4e0, fin: 0xf2c14e, len: 1.30, height: 0.45, width: 0.30, minCm: 80, maxCm: 160, value: 95, density: 14, power: 1.52, zones: { abismo: 26 },
    note: 'Sangre caliente en un pez. No para de nadar ni cuando duerme.' },
  { id: 'mero', name: 'Mero', rarity: 'raro', window: 'noche', baits: ['sardina', 'luminoso', 'calamar_lum'], rig: 'fondo', reqRod: 6, reqReel: 6, reqLine: 6,
    color: 0x6a4a3a, belly: 0xb89a7a, fin: 0x4a3226, len: 1.10, height: 0.55, width: 0.34, minCm: 60, maxCm: 125, value: 105, density: 16, power: 1.58, zones: { abismo: 18 },
    note: 'Dueño de la cueva. Se traga el anzuelo y se mete dentro a la fuerza.' },
  { id: 'rape', name: 'Rape', rarity: 'raro', window: 'noche', baits: ['luminoso', 'calamar_lum'], rig: 'fondo', reqRod: 6, reqReel: 6, reqLine: 6,
    color: 0x5a4a5a, belly: 0xa89a9a, fin: 0x3a2e3a, len: 0.95, height: 0.50, width: 0.40, minCm: 40, maxCm: 85, value: 110, density: 12, power: 1.55, zones: { abismo: 16 },
    note: 'Boca más ancha que el cuerpo, y una caña propia con cebo luminoso.' },
  { id: 'sable', name: 'Pez Sable', rarity: 'raro', window: 'noche', baits: ['luminoso', 'jig_abisal'], rig: 'senuelo', reqRod: 7, reqReel: 6, reqLine: 6,
    color: 0x2a3a5a, belly: 0xb8c8d8, fin: 0x1a2a44, len: 1.75, height: 0.26, width: 0.20, minCm: 90, maxCm: 170, value: 135, density: 9, power: 1.68, zones: { abismo: 16 },
    note: 'Una hoja de acero vertical que sube del negro a media agua.' },
  { id: 'quimera', name: 'Quimera', rarity: 'raro', window: 'madrugada', baits: ['luminoso', 'calamar_lum'], rig: 'fondo', reqRod: 7, reqReel: 6, reqLine: 6,
    color: 0x8a8aa0, belly: 0xd8d8e8, fin: 0x5a5a70, len: 1.30, height: 0.40, width: 0.28, minCm: 60, maxCm: 110, value: 145, density: 11, power: 1.64, zones: { abismo: 12 },
    note: 'Cartílago antiguo, ojos de cristal y una costura cosida en el hocico.' },
  { id: 'pezdragon', name: 'Pez Dragón', rarity: 'muyraro', window: 'noche', baits: ['calamar_lum'], rig: 'fondo', reqRod: 7, reqReel: 7, reqLine: 6,
    color: 0x2a1a3a, belly: 0x8a6a9a, fin: 0xf2c14e, len: 0.90, height: 0.34, width: 0.26, minCm: 20, maxCm: 45, value: 185, density: 12, power: 1.88, zones: { abismo: 8 },
    note: 'Negro absoluto con un farolillo propio. Solo se acerca al calamar bioluminiscente.' },
  { id: 'pezluna', name: 'Pez Luna', rarity: 'muyraro', window: null, baits: ['calamar_lum'], rig: 'fondo', reqRod: 7, reqReel: 7, reqLine: 7,
    color: 0x8aa8b8, belly: 0xd8e8ee, fin: 0x6a8898, len: 0.85, height: 0.80, width: 0.30, minCm: 100, maxCm: 190, value: 210, density: 20, power: 2.05, zones: { abismo: 9 },
    note: 'Un disco sin cola que sube de la fosa a dejarse ver junto a la barca.' },
  { id: 'marlin', name: 'Marlín', rarity: 'muyraro', window: 'dia', baits: ['jig_abisal'], rig: 'senuelo', reqRod: 7, reqReel: 7, reqLine: 7,
    color: 0x2a5a9a, belly: 0xc8dce8, fin: 0x1a3a6a, len: 2.00, height: 0.34, width: 0.24, minCm: 150, maxCm: 280, value: 260, density: 12, power: 2.25, zones: { abismo: 7 },
    note: 'Pica de lanza y dorsal azul. No se lanza a nada menos vivo que un jig abisal.' },
  { id: 'tiburon', name: 'Tiburón Azul', rarity: 'muyraro', window: 'madrugada', baits: ['jig_abisal'], rig: 'senuelo', reqRod: 8, reqReel: 8, reqLine: 8,
    color: 0x4a6a8a, belly: 0xd0dce4, fin: 0x2a4a6a, len: 2.10, height: 0.44, width: 0.32, minCm: 180, maxCm: 320, value: 320, density: 14, power: 2.55, zones: { abismo: 6 },
    note: 'Índigo por arriba, blanco por abajo. La prueba definitiva de la fosa.' },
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
export const ABYSS_SPECIES = SPECIES.filter((s) => speciesZone(s) === 'abismo' && !s.legend).length;
export const AVAILABLE_SPECIES = SPECIES.filter(isAvailable).length;
export const TOTAL_SPECIES = SPECIES.length;
export const CATCHABLE_SPECIES = AVAILABLE_SPECIES;
~~~~

## src\daynight.js

~~~~js
import * as THREE from 'three';
import { TIME, WORLD } from './config.js';

// ---------- Ciclo de día y noche ----------
// De la hora y la profundidad abisal sale TODO: cielo, niebla, color del mar,
// luces, nubes, faroles, estrellas, luna y el haz del faro.
const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;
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

const ABYSS = {
  zenith: c(0x02040c),
  mid: c(0x09081a),
  horizon: c(0x12152b),
  fog: c(0x0b0f1f),
  deep: c(0x020612),
  shallow: c(0x0b2136),
  hemiSky: c(0x282952),
  hemiGround: c(0x070a14),
  dir: c(0x6d74b0),
  cloud: c(0x1a1d30),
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
    this.abyss = 0;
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
  setAbyss(v) {
    const next = clamp(v, 0, 1);
    if (Math.abs(next - this.abyss) < 0.002) return;
    this.abyss = next;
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
    const { parts, scene } = this.stage;
    const sky = parts.skyUniforms;
    const w = this.water.uniforms;
    const a = ((this.hour - 6) / 24) * Math.PI * 2;
    const e = Math.sin(a);
    const dayF = smooth(e, -0.12, 0.3);
    const duskF = Math.exp(-((e / 0.16) ** 2)) * 0.85;
    const night = 1 - smooth(e, -0.25, 0.05);
    const ab = this.abyss;
    const abTint = ab * (0.76 + night * 0.14);

    this.dayF = dayF;
    this.night = night;

    blendColor(sky.uZenith.value, 'zenith', dayF, duskF);
    blendColor(sky.uMid.value, 'mid', dayF, duskF);
    blendColor(sky.uHorizon.value, 'horizon', dayF, duskF);
    blendColor(sky.uFogColor.value, 'fog', dayF, duskF);
    blendColor(sky.uSunColor.value, 'sun', dayF, duskF);

    if (ab > 0.001) {
      sky.uZenith.value.lerp(ABYSS.zenith, abTint);
      sky.uMid.value.lerp(ABYSS.mid, abTint);
      sky.uHorizon.value.lerp(ABYSS.horizon, abTint);
      sky.uFogColor.value.lerp(ABYSS.fog, abTint);
    }

    sky.uStars.value = night;
    sky.uNight.value = night;
    sky.uSunDisc.value = smooth(e, -0.06, 0.04);
    sky.uAbyss.value = ab;

    sunDir.set(Math.cos(a) * 0.9, e, -0.45).normalize();
    sky.uSunDir.value.copy(sunDir);
    const mh = this.hour < 12 ? this.hour + 24 : this.hour;
    const ma = ((mh - 19) / 12) * Math.PI;
    moonDir.set(Math.cos(ma) * 0.85, 0.10 + Math.sin(ma) * 0.22, -0.62).normalize();
    sky.uMoonDir.value.copy(moonDir);

    scene.fog.color.copy(sky.uFogColor.value);
    scene.fog.near = 95 - ab * 37;
    scene.fog.far = 250 - ab * 65;

    blendColor(w.uDeep.value, 'deep', dayF, duskF);
    blendColor(w.uShallow.value, 'shallow', dayF, duskF);
    if (ab > 0.001) {
      w.uDeep.value.lerp(ABYSS.deep, abTint);
      w.uShallow.value.lerp(ABYSS.shallow, ab * 0.82);
    }
    w.uAbyss.value = ab;
    w.uSkyHorizon.value.copy(sky.uHorizon.value);
    w.uSkyZenith.value.copy(sky.uZenith.value);
    w.uFogColor.value.copy(sky.uFogColor.value);
    w.uGlint.value = blendNum('glint', dayF, duskF) * (1 - ab * 0.55);

    if (e < 0) lightDir.copy(moonDir);
    else lightDir.copy(sunDir);
    lightDir.y = Math.max(lightDir.y, 0.18);
    lightDir.normalize();
    w.uSunDir.value.copy(lightDir);
    w.uSunColor.value.copy(e < 0 ? PAL.night.sun : sky.uSunColor.value);
    if (ab > 0.001) w.uSunColor.value.lerp(ABYSS.dir, ab * 0.5);

    parts.hemi.intensity = blendNum('hemiI', dayF, duskF) * (1 - ab * 0.36);
    blendColor(parts.hemi.color, 'hemiSky', dayF, duskF);
    blendColor(parts.hemi.groundColor, 'hemiGround', dayF, duskF);
    if (ab > 0.001) {
      parts.hemi.color.lerp(ABYSS.hemiSky, ab * 0.78);
      parts.hemi.groundColor.lerp(ABYSS.hemiGround, ab * 0.82);
    }

    parts.sun.position.copy(lightDir).multiplyScalar(90).add(parts.sun.target.position);
    parts.sun.intensity = blendNum('dirI', dayF, duskF) * (1 - ab * 0.52);
    parts.sun.color.copy(e < 0 ? PAL.night.dir : sky.uSunColor.value);
    if (ab > 0.001) parts.sun.color.lerp(ABYSS.dir, ab * 0.6);

    blendColor(parts.cloudMat.color, 'cloud', dayF, duskF);
    if (ab > 0.001) parts.cloudMat.color.lerp(ABYSS.cloud, abTint);
    parts.cloudMat.opacity = blendNum('cloudA', dayF, duskF) * (1 - ab * 0.45);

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
// Geometría anatómica en una sola malla fusionada con colores de vértice por especie.
// Orientación fija para catch.js y wildlife.js: morro +X, cola -X, lomo +Y, vientre -Y, ancho ±Z.
const cache = new Map();
const bodyMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 88, specular: 0x8fb0c4, side: THREE.DoubleSide,
});
const legendMat = new THREE.MeshPhongMaterial({
  vertexColors: true, shininess: 78, specular: 0xffe49e,
  emissive: 0xffc83b, emissiveIntensity: 0.42, side: THREE.DoubleSide,
});
// Un pez verde no es una planta: que el viento no lo deforme (ver scene/detail.js)
bodyMat.userData.still = true;
legendMat.userData.still = true;

const ss = (v, a, b) => THREE.MathUtils.smoothstep(v, a, b);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const _cTmp = new THREE.Color();
const _cTmp2 = new THREE.Color();
const _cTmp3 = new THREE.Color();

// Garantiza atributos completos antes de fusionar con mergeGeometries
function finalizeGeo(geo, hex = null) {
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (hex !== null) {
    const c = _cTmp.set(hex);
    const data = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      data[i * 3] = c.r;
      data[i * 3 + 1] = c.g;
      data[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  } else if (!geo.attributes.color) {
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  if (!geo.index) {
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

// Aleta esculpida con relieve de radios y degradado raíz → punta → borde
function sculptFin({
  uSegs = 4, vSegs = 6,
  curveFn,
  rootColor, tipColor, edgeColor = null,
  rays = 7, rayAmp = 0.008, rayContrast = 0.14,
}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;
  const pos = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const col = new Float32Array(count * 3);
  const cRoot = new THREE.Color(rootColor);
  const cTip = new THREE.Color(tipColor);
  const cEdge = edgeColor !== null ? new THREE.Color(edgeColor) : null;

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const idx = iv * cols + iu;
      const pt = curveFn(u, v);
      const wave = Math.sin(v * rays * Math.PI * 2);
      const zOff = wave * rayAmp * (0.25 + 0.75 * u);
      pos[idx * 3] = pt[0];
      pos[idx * 3 + 1] = pt[1];
      pos[idx * 3 + 2] = pt[2] + zOff;
      uv[idx * 2] = u;
      uv[idx * 2 + 1] = v;

      _cTmp.copy(cRoot).lerp(cTip, Math.pow(u, 0.85));
      if (cEdge && u > 0.76) {
        _cTmp.lerp(cEdge, ss(u, 0.76, 1));
      }
      const rayShade = 1 + wave * rayContrast * (0.3 + 0.7 * u);
      col[idx * 3] = clamp(_cTmp.r * rayShade, 0, 1);
      col[idx * 3 + 1] = clamp(_cTmp.g * rayShade, 0, 1);
      col[idx * 3 + 2] = clamp(_cTmp.b * rayShade, 0, 1);
    }
  }

  const indices = [];
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * cols + iu;
      const b = a + 1;
      const c = (iv + 1) * cols + iu;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Aleta plana auxiliar (para aletillas pequeñas o detalles menores)
function flat(points, color) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return finalizeGeo(paint(new THREE.ShapeGeometry(shape), color));
}

// ---------- Perfiles de las 60 especies ----------
const PROFILE = {
  // Orilla (24)
  anchoa:    { silverBand: true, eyeTone: 'silver' },
  sargo:     { deep: true, bars: 6, tailBand: true },
  lubina:    { doubleDorsal: true, eyeTone: 'gold', blueBack: 0.14 },
  caballa:   { stripes: true, finlets: true, tail: 'luna', blueBack: 0.25 },
  salmonete: { barbels: 2, blunt: true, doubleDorsal: true, redFlush: 0.22 },
  sardina:   { silverBand: true, blueBack: 0.2, eyeTone: 'silver' },
  boga:      { silverBand: true, sideStripes: true },
  platija:   { flatfish: true },
  faneca:    { barbels: 3, shoulderSpot: true, tailBand: true, deep: true },
  aguja:     { bill: 0.92, silverBand: true, blueBack: 0.22 },
  corvina:   { hump: 0.36, doubleDorsal: true, eyeTone: 'gold' },
  escorpion: { tail: 'fan', spines: true, bigPec: true, spots: true, redFlush: 0.2 },
  pezarana:  { tail: 'fan', spines: true, jaw: true, eyeTone: 'gold' },
  raya:      { ray: true },
  mujol:     { blunt: true, doubleDorsal: true, sideStripes: true },
  chopa:     { sideStripes: true, deep: true, goldStripes: true },
  doncella:  { tail: 'fan', ribbonDorsal: true, redFlush: 0.2, blueBack: 0.24 },
  herrera:   { bars: 7, tailSpot: 0xf2c84b },
  pejerrey:  { silverBand: true, doubleDorsal: true, blueBack: 0.18 },
  ballesta:  { tail: 'fan', trigger: true, deep: true, eyeTone: 'gold' },
  palometa:  { deep: true, tail: 'luna', silverBand: true },
  anjova:    { jaw: true, doubleDorsal: true, eyeTone: 'gold' },
  espoton:   { jaw: true, silverBand: true, doubleDorsal: true, eyeTone: 'gold' },
  denton:    { hump: 0.34, jaw: true, deep: true, eyeTone: 'gold', blueBack: 0.16 },
  // Mar Abierto (24)
  melva:     { tail: 'luna', finlets: true, stripes: true, blueBack: 0.24 },
  lampuga:   { crest: true, ribbonDorsal: true, ribbonAnal: true, blueBack: 0.32, eyeTone: 'gold' },
  jurel:     { doubleDorsal: true, finlets: true, shoulderSpot: true, scutes: true },
  pezvuelo:  { wings: true, blueBack: 0.26 },
  dorada:    { deep: true, goldBrow: true, shoulderSpot: true, tailBand: true },
  bonito:    { tail: 'luna', finlets: true, stripes: true, blueBack: 0.24 },
  congrio:   { eel: true },
  calamar:   { squid: true },
  bacalao:   { barbels: 1, blunt: true, doubleDorsal: true, spots: true },
  sierra:    { shark: true, saw: true },
  barracuda: { jaw: true, bars: 7, doubleDorsal: true, eyeTone: 'gold' },
  serviola:  { hump: 0.32, eyeStripe: true, yellowTail: true, tail: 'luna' },
  emperador: { eel: true, crestFin: true, silverBand: true },
  pezvela:   { tail: 'luna', sail: 1.75, spear: true, blueBack: 0.38, finlets: true },
  pampano:   { deep: true, tail: 'luna', silverBand: true },
  breca:     { deep: true, redFlush: 0.22, bigEye: true },
  besugo:    { deep: true, shoulderSpot: true, redFlush: 0.18, bigEye: true },
  chicharro: { doubleDorsal: true, finlets: true, shoulderSpot: true, scutes: true },
  pargo:     { deep: true, hump: 0.3, redFlush: 0.26, eyeTone: 'gold' },
  sama:      { deep: true, hump: 0.28, redFlush: 0.2 },
  gallineta: { tail: 'round', spines: true, bigPec: true, spots: true, redFlush: 0.25 },
  alfonsino: { bigEye: true, deep: true, redFlush: 0.3, eyeTone: 'crystal' },
  morena:    { eel: true, spots: true, noPecs: true, fangs: true, eyeTone: 'gold' },
  gatuzo:    { shark: true, spots: true },
  // Abismo (11)
  abadejo:   { doubleDorsal: true, blunt: true, jaw: true },
  granadero: { rattail: true, bigEye: true, blunt: true, noTail: true, eyeTone: 'crystal' },
  atun:      { tail: 'luna', finlets: true, blueBack: 0.32, yellowTail: true, scutes: true },
  mero:      { tail: 'round', jaw: true, spots: true, deep: true, eyeTone: 'gold' },
  rape:      { angler: true, blunt: true, spots: true, bigPec: true, tail: 'fan', eyeTone: 'crystal' },
  sable:     { eel: true, jaw: true, fangs: true, silverBand: true, eyeTone: 'crystal' },
  quimera:   { chimera: true },
  pezdragon: { dragon: true, jaw: true, bigEye: true, eyeTone: 'crystal' },
  pezluna:   { mola: true },
  marlin:    { tail: 'luna', sail: 1.05, spear: true, blueBack: 0.34, bars: 8, finlets: true },
  tiburon:   { shark: true },
  // Leyenda (1)
  rey:       { tail: 'luna', crown: true, finlets: true, deep: true, goldenKing: true, eyeTone: 'gold', scutes: true },
};

// ---------- Funciones anatómicas compartidas ----------
// Garantiza que cuerpo, ojos, agallas y pectorales compartan exactamente la misma superficie.
function eelWaveZ(ux, L, o) {
  if (!o.eel) return 0;
  const amp = o.crestFin ? L * 0.055 : L * 0.068;
  const env = ss(0.75 - ux, 0, 1.35);
  return Math.sin((ux - 0.15) * 4.4) * amp * env;
}

function profileAt(ux, o = {}) {
  let ty, tz;
  if (o.eel) {
    // Cuerpo cintiforme/anguiliforme que adelgaza progresivamente hacia la cola
    const t = ux < -0.1 ? clamp(1 + 0.88 * (ux + 0.1), 0.08, 1) : 1 - 0.18 * Math.pow(Math.max(0, ux), 2.2);
    ty = t;
    tz = o.crestFin ? t * 0.62 : t * (ux > 0.35 ? 1.02 : 0.86);
  } else if (o.mola) {
    const t = Math.max(0.24, 1 - 0.24 * ux * ux);
    ty = t * (ux < -0.35 ? 0.92 + 0.12 * Math.sin(ux * 10) : 1);
    tz = t * 0.9;
  } else if (o.rattail) {
    const head = ux > 0 ? 1 - 0.12 * ux * ux : Math.max(0.05, Math.pow(1 + ux, 1.65));
    ty = head;
    tz = head;
  } else if (o.angler) {
    // Cabeza ancha, chata y pesada; cuerpo posterior corto y estrecho
    const wBoost = ux > -0.15 ? 1 + 0.56 * ss(ux, -0.15, 0.72) : Math.max(0.16, 1 + 0.8 * (ux + 0.15));
    const hShape = ux > 0.15 ? 0.92 - 0.22 * (ux - 0.15) : Math.max(0.18, 1 + 0.68 * (ux - 0.15));
    ty = hShape;
    tz = wBoost;
  } else {
    // Fusiforme hidrodinámico con pedúnculo caudal estrecho y hombros firmes
    const backCurve = ux < 0
      ? Math.max(0.17, 1 - Math.pow(-ux, 1.55) * 0.83)
      : 1 - Math.pow(ux, o.blunt ? 2.5 : 2.05) * (o.blunt ? 0.14 : 0.24);
    const pedunclePinch = 1 - 0.12 * Math.exp(-Math.pow((ux + 0.78) / 0.18, 2));
    const tailFlare = 1 + 0.18 * ss(-ux, 0.86, 1.0);
    ty = backCurve * (o.deep ? 1.06 : 1) * (ux < -0.5 ? pedunclePinch * tailFlare : 1);
    const widthCurve = ux < 0
      ? Math.max(0.12, 1 - Math.pow(-ux, 1.4) * 0.88)
      : 1 - Math.pow(ux, o.blunt ? 2.3 : 1.9) * (o.blunt ? 0.16 : 0.28);
    tz = widthCurve * (1 + 0.1 * Math.exp(-Math.pow((ux - 0.28) / 0.34, 2)));
  }

  // Morro fino integrado (pez aguja)
  if (o.bill && ux > 0.12) {
    const b = (ux - 0.12) / 0.88;
    const shrink = 1 - b * 0.89;
    ty *= shrink;
    tz *= shrink;
  }

  // Relieve dorsal / frente de lampuga
  let dy = 0;
  if (o.hump) dy += o.hump * 0.14 * Math.max(0, 1 - Math.abs(ux - 0.08) * 1.15);
  if (o.crest && ux > -0.05) dy += 0.24 * ss(ux, -0.05, 0.72) * (1 - 0.2 * ss(ux, 0.88, 1));
  // Leve estrechamiento dorsal por detrás de la cabeza en tiburones/depredadores
  if (o.shark && ux > 0.5) ty *= 0.92 - 0.18 * (ux - 0.5);

  return { ty: Math.max(0.05, ty), tz: Math.max(0.05, tz), dy };
}

// Coordenada Z de la piel exacta en (ux, uy) para pegar ojos y pectorales sin que floten
function surfaceZ(ux, uy, L, H, W, o) {
  const { tz } = profileAt(ux, o);
  const r2 = Math.max(0, 1 - ux * ux - uy * uy);
  const uz = Math.sqrt(r2);
  return uz * 0.5 * W * tz + eelWaveZ(ux, L, o);
}

function finalize(sp, parts) {
  const clean = parts.map((p) => finalizeGeo(p));
  return {
    geometry: mergeGeometries(clean, false),
    material: sp.legend ? legendMat : bodyMat,
  };
}

// ---------- Cuerpo esculpido con agallas, línea lateral, escamas y marcas ----------
function bodyGeometry(sp, o = {}) {
  const L = sp.len, H = sp.height, W = sp.width;
  const segU = o.eel ? 36 : 32;
  const segV = o.eel ? 16 : 22;
  const geo = new THREE.SphereGeometry(0.5, segU, segV);
  const p = geo.attributes.position;

  const cBody = new THREE.Color(sp.color);
  const cBack = cBody.clone().multiplyScalar(0.46);
  if (o.blueBack) cBack.lerp(_cTmp2.set(0x164488), o.blueBack);
  if (o.redFlush) cBack.lerp(_cTmp2.set(0x9a2a24), o.redFlush);
  if (o.goldenKing) cBack.set(0x9a5c0e);

  const cBelly = new THREE.Color(sp.belly);
  if (o.goldenKing) cBelly.set(0xfff1c4);

  const cGill = cBack.clone().multiplyScalar(0.42);
  const cSilver = new THREE.Color(0xeef6fb);
  const cGold = new THREE.Color(0xf6cf55);
  const cDark = new THREE.Color(0x181c22);
  const tmp = new THREE.Color();
  const data = new Float32Array(p.count * 3);

  for (let i = 0; i < p.count; i++) {
    const ux = clamp(p.getX(i) * 2, -1, 1);  // -1 cola, +1 morro
    const uy = clamp(p.getY(i) * 2, -1, 1);  // -1 vientre, +1 lomo
    const uz = clamp(p.getZ(i) * 2, -1, 1);

    const { ty, tz, dy } = profileAt(ux, o);
    let x = ux * 0.5 * L;
    if (o.bill && ux > 0.12) x += (ux - 0.12) * 0.48 * L * o.bill;

    let y = uy * 0.5 * H * ty;
    if (uy > 0) y += uy * dy * H;
    // Mandíbula inferior saliente en depredadores
    if (o.jaw && ux > 0.52 && uy < 0.05) {
      x += (ux - 0.52) * 0.15 * L * (1 - Math.abs(uy + 0.25));
    }
    // Pequeña hendidura de labios en el morro
    const mouthCut = !o.bill && ux > 0.85 && Math.abs(uy + 0.08) < 0.12 ? 0.012 * L : 0;
    x -= mouthCut;

    // Quilla lateral / escudetes junto a la cola (jurel, chicharro, atún, rey)
    let scuteOut = 0;
    if (o.scutes && ux < -0.35 && ux > -0.88 && Math.abs(uy) < 0.2) {
      scuteOut = Math.sign(uz) * W * 0.055 * (1 - Math.abs(uy) / 0.2) * Math.sin(((ux + 0.88) / 0.53) * Math.PI);
    }

    const z = uz * 0.5 * W * tz + eelWaveZ(ux, L, o) + scuteOut;
    p.setXYZ(i, x, y, z);

    // ----- Pintado anatómico -----
    // Contrasombreado natural: lomo oscuro, flanco de color, vientre nacarado
    tmp.copy(cBody)
      .lerp(cBelly, 1 - ss(uy, -0.46, 0.08))
      .lerp(cBack, ss(uy, 0.18, 0.78));

    // Brillo microscópico de escamas en diamante sobre los flancos
    if (!o.eel && !o.shark && Math.abs(uz) > 0.18 && uy > -0.5 && uy < 0.65 && ux > -0.8 && ux < 0.45) {
      const s1 = Math.sin((ux * 26 + uy * 10) * Math.PI * 0.5);
      const s2 = Math.sin((ux * 26 - uy * 10) * Math.PI * 0.5);
      const scaleRim = Math.max(0, s1 * s2);
      tmp.multiplyScalar(0.95 + scaleRim * 0.09);
    }

    // Banda plateada lateral (anchoa, sardina, pejerrey, aguja, remo, sable...)
    if (o.silverBand && Math.abs(uy - 0.02) < 0.22) {
      const k = 1 - Math.abs(uy - 0.02) / 0.22;
      tmp.lerp(cSilver, k * (o.eel ? 0.55 : 0.44));
    }

    // Línea lateral suave desde la agalla hasta el pedúnculo caudal
    if (!o.mola && !o.bill && ux > -0.9 && ux < 0.36) {
      const latY = 0.12 * Math.sin((ux + 0.2) * 1.9) + 0.06;
      const dist = Math.abs(uy - latY);
      if (dist < 0.042) {
        tmp.lerp(o.scutes ? cGold : cBack, (1 - dist / 0.042) * (o.scutes ? 0.42 : 0.24));
      }
    }

    // Opérculo / hendidura branquial (o 5 agallas en tiburón)
    if (o.shark) {
      for (let g = 0; g < 5; g++) {
        const gx = 0.38 - g * 0.055;
        const dx = ux - gx + 0.06 * uy * uy;
        if (Math.abs(dx) < 0.011 && uy > -0.34 && uy < 0.22 && Math.abs(uz) > 0.35) {
          tmp.lerp(cDark, 0.72);
        }
      }
    } else if (!o.mola && !o.bill && ux > 0.1 && ux < 0.56) {
      const arcX = 0.36 - 0.14 * uy * uy;
      const dg = ux - arcX;
      if (uy > -0.48 && uy < 0.42 && Math.abs(uz) > 0.3) {
        if (Math.abs(dg) < 0.024) {
          tmp.lerp(cGill, (1 - Math.abs(dg) / 0.024) * 0.62);
        } else if (dg > 0.024 && dg < 0.058) {
          tmp.lerp(cBelly, (1 - (dg - 0.024) / 0.034) * 0.16);
        }
      }
    }

    // Boca / labios oscurecidos para dar expresión a la cara
    if (!o.bill && ux > 0.84 && Math.abs(uy + 0.08) < 0.11 && Math.abs(uz) < 0.55) {
      tmp.lerp(cDark, ss(ux, 0.84, 0.96) * 0.65);
    }

    // Marcas características por especie
    if (o.goldBrow && ux > 0.48 && ux < 0.74 && uy > 0.14 && uy < 0.46) {
      tmp.lerp(cGold, 0.72 * (1 - Math.abs(ux - 0.61) / 0.14));
    }
    if (o.eyeStripe && Math.abs((ux - 0.42) + (uy - 0.16) * 1.15) < 0.085 && uy > -0.1 && uy < 0.75) {
      tmp.lerp(cDark, 0.48);
    }
    if (o.stripes && uy > 0.04 && Math.sin(ux * 18 + Math.sin(uy * 4.5) * 1.4) > 0.35) {
      tmp.multiplyScalar(0.62);
    }
    if (o.sideStripes && Math.abs(uy) < 0.52 && Math.sin(uy * 21) > 0.68) {
      tmp.lerp(o.goldStripes ? cGold : cBack, 0.34);
    }
    if (o.bars && ux > -0.7 && ux < 0.32 && uy > -0.35 && Math.sin(ux * o.bars * 3.1) > 0.42) {
      tmp.multiplyScalar(0.66);
    }
    if (o.tailBand && ux < -0.66 && ux > -0.88) {
      const k = 1 - Math.abs(ux + 0.77) / 0.11;
      tmp.lerp(cDark, k * 0.58);
    }
    if (o.tailSpot && ux < -0.58 && ux > -0.84 && Math.abs(uy) < 0.36) {
      tmp.lerp(_cTmp3.set(o.tailSpot), 0.7);
    }
    if (o.shoulderSpot) {
      const dSpot = Math.hypot((ux - 0.17) / 0.1, (uy - 0.14) / 0.16);
      if (dSpot < 1 && Math.abs(uz) > 0.28) {
        tmp.lerp(cDark, (1 - dSpot) * 0.76);
      }
    }
    if (o.spots && Math.sin(ux * 9.8 + uz * 5.2) * Math.sin(uy * 7.2 + ux * 3.1) > 0.56) {
      tmp.multiplyScalar(0.52);
    }
    if (o.suture && ux > 0.35 && ux < 0.92 && Math.abs(uy - 0.14 * Math.sin(ux * 6)) < 0.038 && Math.abs(uz) > 0.25) {
      tmp.lerp(cDark, 0.55);
    }
    if (o.goldenKing) {
      const sheen = 0.5 + 0.5 * Math.sin(ux * 10 + uy * 4);
      tmp.lerp(cGold, 0.25 + sheen * 0.2);
    }

    data[i * 3] = clamp(tmp.r, 0, 1);
    data[i * 3 + 1] = clamp(tmp.g, 0, 1);
    data[i * 3 + 2] = clamp(tmp.b, 0, 1);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(data, 3));
  geo.computeVertexNormals();
  return finalizeGeo(geo);
}

// ---------- Aletas esculpidas ----------
function finColors(sp, o) {
  const cFin = new THREE.Color(sp.fin);
  const cRoot = cFin.clone().lerp(new THREE.Color(sp.color), 0.45).multiplyScalar(0.8);
  const cTip = cFin.clone().lerp(new THREE.Color(0xffffff), 0.22);
  let cEdge = cFin.clone().multiplyScalar(0.58);
  if (o.yellowTail) {
    cTip.set(0xf5cf52);
    cEdge.set(0xd99b26);
  }
  if (o.goldenKing) {
    cRoot.set(0xc97b18);
    cTip.set(0xff6b2e);
    cEdge.set(0xffe066);
  }
  return { cRoot, cTip, cEdge };
}

function tailFin(o, sp, L, H) {
  const xBase = -L * 0.45;
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.tail === 'luna') {
    const span = H * 0.86;
    const reach = L * 0.28;
    return sculptFin({
      uSegs: 4, vSegs: 10,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 9, rayAmp: H * 0.018,
      curveFn: (u, v) => {
        const s = v * 2 - 1; // -1 abajo, +1 arriba
        const absS = Math.abs(s);
        const y0 = s * H * 0.09;
        const y1 = s * span * (0.94 + 0.06 * Math.sin(absS * Math.PI));
        const x1 = xBase - reach * (0.34 + 0.72 * Math.pow(absS, 1.35));
        const x = THREE.MathUtils.lerp(xBase, x1, u);
        const y = THREE.MathUtils.lerp(y0, y1, u * (0.92 + 0.08 * u));
        return [x, y, 0];
      },
    });
  }

  if (o.tail === 'fan') {
    return sculptFin({
      uSegs: 4, vSegs: 8,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 8, rayAmp: H * 0.016,
      curveFn: (u, v) => {
        const s = v * 2 - 1;
        const curveOut = Math.sqrt(Math.max(0, 1 - s * s * 0.42));
        const x1 = xBase - L * 0.25 * curveOut;
        const y0 = s * H * 0.14;
        const y1 = s * H * 0.58;
        return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
      },
    });
  }

  if (o.tail === 'round') {
    return sculptFin({
      uSegs: 4, vSegs: 8,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 7, rayAmp: H * 0.016,
      curveFn: (u, v) => {
        const s = v * 2 - 1;
        const curveOut = Math.cos(s * 1.15);
        const x1 = xBase - L * 0.2 * (0.62 + 0.38 * curveOut);
        const y0 = s * H * 0.17;
        const y1 = s * H * 0.48 * (0.88 + 0.12 * curveOut);
        return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
      },
    });
  }

  // Ahorquillada elegante por defecto
  return sculptFin({
    uSegs: 4, vSegs: 10,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 8, rayAmp: H * 0.016,
    curveFn: (u, v) => {
      const s = v * 2 - 1;
      const absS = Math.abs(s);
      const x1 = xBase - L * (0.14 + 0.2 * Math.pow(absS, 0.9));
      const y0 = s * H * 0.11;
      const y1 = s * H * 0.68;
      return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
    },
  });
}

function dorsalFins(o, sp, L, H) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.sail) {
    // Vela alta y plisada del pez vela y del marlín
    const isSailfish = o.sail > 1.3;
    const tipCol = isSailfish ? 0x3b86e8 : cTip;
    const rootCol = isSailfish ? 0x163970 : cRoot;
    return [sculptFin({
      uSegs: 5, vSegs: 14,
      rootColor: rootCol, tipColor: tipCol, edgeColor: 0x0e2144,
      rays: 13, rayAmp: H * 0.022, rayContrast: 0.22,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.28, -L * 0.34, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.04;
        const arch = isSailfish
          ? Math.sin(Math.pow(v, 0.68) * Math.PI) * (0.85 + 0.22 * Math.sin(v * 14 * Math.PI))
          : Math.pow(1 - v, 1.3) * Math.sin(Math.min(1, v * 5) * Math.PI * 0.5) * 1.15;
        const h = H * o.sail * Math.max(0.08, arch);
        const rakeX = -u * v * L * 0.08;
        return [x + rakeX, yBase + u * h, 0];
      },
    })];
  }

  if (o.ribbonDorsal) {
    // Dorsal continua de la lampuga / doncella
    return [sculptFin({
      uSegs: 3, vSegs: 16,
      rootColor: cRoot, tipColor: o.crest ? 0xf5cf4c : cTip, edgeColor: cEdge,
      rays: 16, rayAmp: H * 0.012,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.36, -L * 0.43, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.03;
        const h = H * (o.crest ? 0.38 : 0.26) * (0.78 + 0.22 * Math.sin(v * Math.PI));
        return [x - u * L * 0.04, yBase + u * h, 0];
      },
    })];
  }

  if (o.spines) {
    // Dorsal espinosa con membrana festoneada
    return [sculptFin({
      uSegs: 3, vSegs: 14,
      rootColor: cRoot, tipColor: cTip, edgeColor: 0x241612,
      rays: 6, rayAmp: H * 0.02, rayContrast: 0.25,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.24, -L * 0.32, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.04;
        const spike = Math.abs(Math.sin(v * 5 * Math.PI));
        const env = Math.sin(v * Math.PI);
        const h = H * (0.28 + 0.26 * Math.pow(spike, 2.2)) * (0.55 + 0.45 * env);
        return [x - u * L * 0.05, yBase + u * h, 0];
      },
    })];
  }

  if (o.trigger) {
    // Ballesta: espina gatillo + dorsal trasera suave
    return [
      sculptFin({
        uSegs: 3, vSegs: 4,
        rootColor: cRoot, tipColor: cTip, edgeColor: 0x1c2028,
        rays: 3, rayAmp: H * 0.015,
        curveFn: (u, v) => {
          const x0 = THREE.MathUtils.lerp(L * 0.19, L * 0.04, v);
          const x1 = THREE.MathUtils.lerp(L * 0.09, -L * 0.02, v);
          const y0 = H * 0.34;
          const y1 = H * (0.98 - v * 0.48);
          return [THREE.MathUtils.lerp(x0, x1, u), THREE.MathUtils.lerp(y0, y1, u), 0];
        },
      }),
      sculptFin({
        uSegs: 3, vSegs: 6,
        rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
        rays: 5, rayAmp: H * 0.012,
        curveFn: (u, v) => {
          const x = THREE.MathUtils.lerp(-L * 0.12, -L * 0.36, v);
          const ux = clamp(x / (0.5 * L), -1, 1);
          const { ty } = profileAt(ux, o);
          const h = H * 0.3 * Math.sin(Math.pow(v, 0.7) * Math.PI);
          return [x - u * L * 0.05, 0.5 * H * ty - H * 0.03 + u * h, 0];
        },
      }),
    ];
  }

  if (o.crown) {
    // Corona majestuosa del Rey de la Marea (6 puntas flameantes con membrana)
    return [sculptFin({
      uSegs: 4, vSegs: 18,
      rootColor: 0xb8680e, tipColor: 0xff6229, edgeColor: 0xffea75,
      rays: 6, rayAmp: H * 0.024, rayContrast: 0.24,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.3, -L * 0.34, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty, dy } = profileAt(ux, o);
        const yBase = 0.5 * H * ty + dy * H - H * 0.03;
        const crestWave = Math.abs(Math.sin(v * 6 * Math.PI));
        const crownEnv = 1 - Math.abs(v - 0.44) * 0.65;
        const h = H * (0.28 + 0.46 * Math.pow(crestWave, 2.0)) * crownEnv;
        return [x - u * L * 0.07, yBase + u * h, 0];
      },
    })];
  }

  if (o.doubleDorsal) {
    // Primera dorsal espinosa + segunda dorsal blanda
    return [
      sculptFin({
        uSegs: 3, vSegs: 6,
        rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
        rays: 5, rayAmp: H * 0.015,
        curveFn: (u, v) => {
          const x = THREE.MathUtils.lerp(L * 0.2, -L * 0.02, v);
          const ux = clamp(x / (0.5 * L), -1, 1);
          const { ty, dy } = profileAt(ux, o);
          const h = H * 0.4 * Math.pow(1 - v * 0.55, 0.8) * Math.sin(Math.pow(v, 0.6) * Math.PI);
          return [x - u * L * 0.06, 0.5 * H * ty + dy * H - H * 0.03 + u * h, 0];
        },
      }),
      sculptFin({
        uSegs: 3, vSegs: 6,
        rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
        rays: 5, rayAmp: H * 0.013,
        curveFn: (u, v) => {
          const x = THREE.MathUtils.lerp(-L * 0.08, -L * 0.34, v);
          const ux = clamp(x / (0.5 * L), -1, 1);
          const { ty, dy } = profileAt(ux, o);
          const h = H * 0.32 * Math.sin(Math.pow(v, 0.72) * Math.PI);
          return [x - u * L * 0.05, 0.5 * H * ty + dy * H - H * 0.03 + u * h, 0];
        },
      }),
    ];
  }

  // Dorsal única falcada y elegante
  return [sculptFin({
    uSegs: 3, vSegs: 8,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 6, rayAmp: H * 0.015,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(L * 0.18, -L * 0.28, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty, dy } = profileAt(ux, o);
      const yBase = 0.5 * H * ty + dy * H - H * 0.03;
      const h = H * 0.44 * Math.sin(Math.pow(v, 0.62) * Math.PI);
      return [x - u * L * 0.08, yBase + u * h, 0];
    },
  })];
}

function analFin(o, sp, L, H) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);
  const xStart = o.ribbonAnal ? L * 0.08 : -L * 0.06;
  const xEnd = o.ribbonAnal ? -L * 0.42 : -L * 0.33;
  const amp = o.ribbonAnal ? 0.26 : 0.32;
  return sculptFin({
    uSegs: 3, vSegs: o.ribbonAnal ? 12 : 6,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: o.ribbonAnal ? 10 : 5, rayAmp: H * 0.012,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(xStart, xEnd, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, o);
      const yBase = -0.5 * H * ty + H * 0.03;
      const h = H * amp * (o.ribbonAnal ? (0.72 + 0.28 * Math.sin(v * Math.PI)) : Math.sin(Math.pow(v, 0.65) * Math.PI));
      return [x - u * L * 0.05, yBase - u * h, 0];
    },
  });
}

function pelvicFins(o, sp, L, H, W) {
  if (o.eel || o.bill) return [];
  const { cRoot, cTip, cEdge } = finColors(sp, o);
  const out = [];
  const xA = o.angler ? L * 0.02 : L * 0.08;
  const ux = clamp(xA / (0.5 * L), -1, 1);
  const { ty } = profileAt(ux, o);
  const yA = -0.5 * H * ty + H * 0.02;
  for (const side of [-1, 1]) {
    const fin = sculptFin({
      uSegs: 2, vSegs: 4,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 4, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const len = L * 0.14;
        const drop = H * 0.24 * (1 - v * 0.35);
        return [
          xA - u * len * (0.45 + 0.55 * v) - v * L * 0.05,
          yA - u * drop,
          side * (W * 0.14 + u * W * 0.18),
        ];
      },
    });
    out.push(fin);
  }
  return out;
}

function pectorals(o, sp, L, H, W) {
  const { cRoot, cTip, cEdge } = finColors(sp, o);
  const pecs = [];
  const xAnchor = o.eel ? L * 0.28 : (o.bill ? L * 0.02 : L * 0.18);
  const yAnchor = -H * 0.1;
  const ux = clamp(xAnchor / (0.5 * L), -1, 1);
  const uy = clamp(yAnchor / (0.5 * H), -0.9, 0.9);
  const baseZ = Math.abs(surfaceZ(ux, uy, L, H, W, o) - eelWaveZ(ux, L, o));
  const eWave = eelWaveZ(ux, L, o);

  for (const side of [-1, 1]) {
    if (o.wings) {
      // Grandes alas planeadoras (pez volador / quimera)
      const wSpan = L * 0.48;
      const wing = sculptFin({
        uSegs: 4, vSegs: 10,
        rootColor: cRoot, tipColor: 0xc2e6fa, edgeColor: cEdge,
        rays: 9, rayAmp: H * 0.015,
        curveFn: (u, v) => {
          const x = xAnchor - v * L * 0.14 - u * L * (0.28 + 0.14 * v);
          const span = u * wSpan * (1 - v * 0.35);
          const camber = Math.sin(u * Math.PI) * H * 0.08 - u * H * 0.03;
          return [x, yAnchor + camber, eWave + side * (baseZ * 0.8 + span)];
        },
      });
      pecs.push(wing);
      continue;
    }

    const s = o.bigPec ? 1.55 : 1;
    const pec = sculptFin({
      uSegs: 3, vSegs: 6,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 6, rayAmp: H * 0.012,
      curveFn: (u, v) => {
        const sweep = u * L * 0.23 * s * (0.72 + 0.45 * v);
        const fanY = (v - 0.35) * u * H * 0.36 * s - u * H * 0.12 * s;
        const flareZ = u * W * 0.42 * s * (1 - Math.pow(v - 0.3, 2) * 0.5);
        return [xAnchor - sweep - v * L * 0.03, yAnchor + fanY, eWave + side * (baseZ * 0.84 + flareZ)];
      },
    });
    pecs.push(pec);
  }
  return pecs;
}

// ---------- Ojos pegados exactamente a la piel ----------
function eyes(o, L, H, W) {
  const parts = [];
  const ex = o.bill ? L * 0.12 : (o.angler ? L * 0.26 : (o.eel ? L * 0.36 : L * 0.33));
  const ey = o.angler ? H * 0.22 : H * 0.11;
  const ux = clamp(ex / (0.5 * L), -0.92, 0.92);
  const uy = clamp(ey / (0.5 * H), -0.85, 0.85);
  const er = (o.bigEye ? 1.45 : 1) * clamp(Math.min(H * 0.135, L * 0.056), 0.022, 0.075);

  const irisHex = o.eyeTone === 'gold'
    ? 0xf0c954
    : (o.eyeTone === 'crystal' ? 0x9cf0e8 : 0xe4e8ea);

  const zSkin = Math.abs(surfaceZ(ux, uy, L, H, W, o) - eelWaveZ(ux, L, o));
  const eWave = eelWaveZ(ux, L, o);

  for (const side of [-1, 1]) {
    const zPos = eWave + side * Math.max(W * 0.06, zSkin * 0.94);

    // Órbita oscura sutil que une el ojo al cráneo
    const socket = new THREE.SphereGeometry(er * 1.15, 10, 8);
    socket.scale(1, 1, 0.45);
    socket.translate(ex, ey, zPos);
    parts.push(finalizeGeo(socket, 0x1a2026));

    // Iris metálico / cristalino
    const iris = new THREE.SphereGeometry(er * 0.92, 10, 8);
    iris.scale(1, 1, 0.48);
    iris.translate(ex, ey, zPos + side * er * 0.14);
    parts.push(finalizeGeo(iris, irisHex));

    // Pupila brillante
    const pupil = new THREE.SphereGeometry(er * 0.56, 8, 6);
    pupil.scale(1, 1, 0.5);
    pupil.translate(ex + er * 0.05, ey, zPos + side * er * 0.34);
    parts.push(finalizeGeo(pupil, 0x090c10));

    // Reflejo blanco (catchlight) para dar vida
    const glint = new THREE.SphereGeometry(er * 0.21, 6, 5);
    glint.translate(ex + er * 0.28, ey + er * 0.26, zPos + side * er * 0.52);
    parts.push(finalizeGeo(glint, 0xffffff));
  }
  return parts;
}

// ---------- Detalles especiales por especie ----------
function extras(o, sp, L, H, W) {
  const parts = [];
  const c = sp.fin;

  if (o.barbels) {
    for (let k = 0; k < o.barbels; k++) {
      const b = new THREE.CylinderGeometry(0.004, 0.011, H * 0.54, 6);
      b.rotateZ(0.42 - k * 0.16);
      const offZ = (k - (o.barbels - 1) / 2) * W * 0.14;
      b.translate(L * (0.4 - k * 0.045), -H * 0.28, offZ);
      parts.push(finalizeGeo(b, c));
    }
  }

  if (o.finlets) {
    const fCol = (o.yellowTail || o.goldenKing || sp.id === 'caballa' || sp.id === 'atun' || sp.id === 'bonito')
      ? 0xf4c842
      : c;
    for (const side of [1, -1]) {
      for (let k = 0; k < 4; k++) {
        const fx = -L * (0.14 + k * 0.085);
        const ux = clamp(fx / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const fy = side * (0.5 * H * ty - H * 0.015);
        parts.push(flat([[fx + L * 0.02, fy], [fx - L * 0.028, fy + side * H * 0.11], [fx - L * 0.042, fy]], fCol));
      }
    }
  }

  if (o.spear) {
    const s = new THREE.ConeGeometry(H * 0.068, L * 0.48, 10);
    s.rotateZ(-Math.PI / 2);
    s.translate(L * 0.5 + L * 0.22, H * 0.04, 0);
    parts.push(finalizeGeo(s, 0x2a3b4e));
  }

  if (o.saw) {
    // Rostrum plano y afinado con 16 dientes cónicos (8 por lado)
    const sawLen = L * 0.48;
    const blade = new THREE.BoxGeometry(sawLen, H * 0.048, W * 0.18, 6, 1, 1);
    const bp = blade.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const bx = bp.getX(i) / (sawLen * 0.5); // -1 base, +1 punta
      const shrink = 1 - Math.max(0, bx) * 0.36;
      bp.setZ(i, bp.getZ(i) * shrink);
    }
    blade.computeVertexNormals();
    blade.translate(L * 0.47 + sawLen * 0.5, -H * 0.02, 0);
    parts.push(finalizeGeo(blade, sp.color));

    for (const side of [-1, 1]) {
      for (let k = 0; k < 8; k++) {
        const frac = k / 7;
        const tx = L * 0.52 + frac * sawLen * 0.86;
        const toothLen = W * (0.16 - frac * 0.055);
        const t = new THREE.ConeGeometry(L * 0.012, toothLen, 5);
        t.rotateX(side * Math.PI / 2);
        t.translate(tx, -H * 0.02, side * (W * 0.075 + toothLen * 0.42));
        parts.push(finalizeGeo(t, 0xeae4d4));
      }
    }
  }

  if (o.angler) {
    // Boca cavernosa con colmillos + caña arqueada con farolillo bioluminiscente
    const mouth = new THREE.SphereGeometry(1, 12, 10);
    mouth.scale(L * 0.16, H * 0.22, W * 0.38);
    mouth.translate(L * 0.4, -H * 0.06, 0);
    parts.push(finalizeGeo(mouth, 0x160e16));

    for (let k = -3; k <= 3; k++) {
      const f = new THREE.ConeGeometry(0.008, 0.055, 5);
      f.rotateZ(-0.25);
      f.translate(L * 0.48 - Math.abs(k) * 0.018, -H * 0.16, k * W * 0.078);
      parts.push(finalizeGeo(f, 0xf2eee4));
    }

    // Caña esca en arco
    for (let s = 0; s < 5; s++) {
      const t0 = s / 5;
      const t1 = (s + 1) / 5;
      const p0 = [L * (0.28 + t0 * 0.28), H * (0.34 + Math.sin(t0 * Math.PI * 0.78) * 0.52)];
      const p1 = [L * (0.28 + t1 * 0.28), H * (0.34 + Math.sin(t1 * Math.PI * 0.78) * 0.52)];
      const segLen = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const rod = new THREE.CylinderGeometry(0.005, 0.009, segLen * 1.08, 5);
      rod.rotateZ(Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) - Math.PI / 2);
      rod.translate((p0[0] + p1[0]) * 0.5, (p0[1] + p1[1]) * 0.5, 0);
      parts.push(finalizeGeo(rod, 0x3b303a));
    }
    const bulb = new THREE.SphereGeometry(0.044, 10, 8);
    bulb.translate(L * 0.56, H * 0.67, 0);
    parts.push(finalizeGeo(bulb, 0xb8ffea));
  }

  if (o.dragon) {
    // Colmillos largos + barbilla farolillo + doble hilera de fotóforos
    for (let k = -2; k <= 2; k++) {
      const f = new THREE.ConeGeometry(0.008, 0.068, 5);
      f.rotateX(k % 2 ? Math.PI : 0);
      f.translate(L * (0.43 - Math.abs(k) * 0.03), k % 2 ? -H * 0.16 : -H * 0.05, k * W * 0.075);
      parts.push(finalizeGeo(f, 0xf2f7fa));
    }
    const barbel = new THREE.CylinderGeometry(0.004, 0.009, H * 0.62, 5);
    barbel.rotateZ(0.45);
    barbel.translate(L * 0.42, -H * 0.44, 0);
    parts.push(finalizeGeo(barbel, 0x2c2038));
    const lure = new THREE.SphereGeometry(0.028, 8, 6);
    lure.translate(L * 0.52, -H * 0.68, 0);
    parts.push(finalizeGeo(lure, 0xffe07d));

    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const px = L * (0.28 - k * 0.115);
        const py = -H * 0.22;
        const ux = clamp(px / (0.5 * L), -0.9, 0.9);
        const uy = clamp(py / (0.5 * H), -0.85, 0.85);
        const pz = Math.abs(surfaceZ(ux, uy, L, H, W, o));
        const dot = new THREE.SphereGeometry(0.015, 6, 5);
        dot.translate(px, py, side * (pz + 0.004));
        parts.push(finalizeGeo(dot, 0x7effd8));
      }
    }
  }

  return parts;
}

// ---------- Constructores especiales ----------
// Anguilas, morena, pez remo y sable: cuerpo sinuoso + aleta continua siguiendo la onda
function buildEel(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  if (o.crestFin) {
    // Pez remo: cresta frontal carmesí alta + cinta dorsal continua
    parts.push(sculptFin({
      uSegs: 4, vSegs: 6,
      rootColor: 0x9b1d2e, tipColor: 0xf24658, edgeColor: 0xff9ea4,
      rays: 6, rayAmp: H * 0.015,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.44, L * 0.26, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * (1.45 - v * 0.45);
        return [x - u * L * 0.07, 0.5 * H * ty - H * 0.03 + u * h, eelWaveZ(ux, L, o)];
      },
    }));
    parts.push(sculptFin({
      uSegs: 3, vSegs: 24,
      rootColor: 0x8e1f30, tipColor: 0xd93c4e, edgeColor: 0xff7b88,
      rays: 22, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.26, -L * 0.48, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * (0.65 - v * 0.35);
        return [x, 0.5 * H * ty - H * 0.02 + u * h, eelWaveZ(ux, L, o)];
      },
    }));
  } else {
    // Cinta dorsal y ventral ondulando en torno a la cola
    parts.push(sculptFin({
      uSegs: 3, vSegs: 26,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 20, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.2, -L * 0.54, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * 0.36 * (0.6 + 0.4 * Math.sin(v * Math.PI));
        return [x, 0.5 * H * ty - H * 0.03 + u * h, eelWaveZ(ux, L, o)];
      },
    }));
    parts.push(sculptFin({
      uSegs: 3, vSegs: 22,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 18, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(L * 0.02, -L * 0.54, v);
        const ux = clamp(x / (0.5 * L), -1, 1);
        const { ty } = profileAt(ux, o);
        const h = H * 0.28 * (0.6 + 0.4 * Math.sin(v * Math.PI));
        return [x, -0.5 * H * ty + H * 0.03 - u * h, eelWaveZ(ux, L, o)];
      },
    }));
  }

  if (o.fangs) {
    for (let k = -2; k <= 2; k++) {
      const f = new THREE.ConeGeometry(0.008, 0.048, 4);
      f.rotateZ(-0.35);
      f.translate(L * 0.44 - Math.abs(k) * 0.015, -H * 0.14, eelWaveZ(0.88, L, o) + k * W * 0.08);
      parts.push(finalizeGeo(f, 0xf2f0e6));
    }
  }

  if (!o.noPecs) parts.push(...pectorals({}, sp, L, H, W));
  parts.push(...eyes(o, L, H, W));
  return finalize(sp, parts);
}

// Tiburones y pez sierra: 5 agallas, dorsal falcada, pélvicas y cola heterocerca real
function buildShark(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const sharkO = { ...o, shark: true, blunt: false };
  const parts = [bodyGeometry(sp, sharkO)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  // Primera dorsal alta y curvada
  parts.push(sculptFin({
    uSegs: 4, vSegs: 8,
    rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
    rays: 6, rayAmp: H * 0.012,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(L * 0.09, -L * 0.14, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, sharkO);
      const yB = 0.5 * H * ty - H * 0.04;
      const h = H * 0.88 * Math.pow(1 - v * 0.72, 0.7) * Math.sin(Math.pow(v, 0.45) * Math.PI);
      return [x - u * L * 0.12, yB + u * h, 0];
    },
  }));

  // Segunda dorsal pequeña
  parts.push(sculptFin({
    uSegs: 3, vSegs: 5,
    rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
    rays: 4, rayAmp: H * 0.008,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(-L * 0.25, -L * 0.37, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, sharkO);
      const h = H * 0.3 * Math.sin(Math.pow(v, 0.55) * Math.PI);
      return [x - u * L * 0.06, 0.5 * H * ty - H * 0.03 + u * h, 0];
    },
  }));

  // Cola heterocerca con muesca subterminal en el lóbulo superior
  const xBase = -L * 0.45;
  parts.push(sculptFin({
    uSegs: 4, vSegs: 12,
    rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
    rays: 8, rayAmp: H * 0.012,
    curveFn: (u, v) => {
      const s = v * 2 - 1;
      const y1 = s >= 0 ? H * (0.04 + s * 0.72) : H * (s * 0.42);
      const notch = s > 0.6 && s < 0.85 ? -L * 0.025 : 0;
      const x1 = s >= 0
        ? xBase - L * (0.1 + Math.pow(s, 1.05) * 0.24) + notch
        : xBase - L * (0.1 + Math.pow(-s, 1.1) * 0.14);
      return [THREE.MathUtils.lerp(xBase, x1, u), THREE.MathUtils.lerp(s * H * 0.1, y1, u), 0];
    },
  }));

  // Pectorales en ala de hidroplano + pélvicas + anal
  const pZ = Math.abs(surfaceZ(0.28, -0.3, L, H, W, sharkO));
  for (const side of [-1, 1]) {
    parts.push(sculptFin({
      uSegs: 4, vSegs: 6,
      rootColor: cRoot, tipColor: cTip, edgeColor: 0x16222e,
      rays: 6, rayAmp: H * 0.012,
      curveFn: (u, v) => {
        const x = L * 0.18 - u * L * (0.24 + v * 0.08) - v * L * 0.08;
        const y = -H * 0.18 - u * H * (0.18 + (1 - v) * 0.14);
        const z = side * (pZ * 0.85 + u * W * 0.68 * (1 - v * 0.35));
        return [x, y, z];
      },
    }));
  }
  parts.push(...pelvicFins(sharkO, sp, L, H, W));
  parts.push(analFin(sharkO, sp, L, H));
  parts.push(...extras(o, sp, L, H, W)); // sierra si corresponde
  parts.push(...eyes({ eyeTone: 'silver' }, L, H, W));
  return finalize(sp, parts);
}

// Planos: raya y platija con disco orgánico ondulado y ojos superiores
function buildFlatfish(sp, o) {
  const L = sp.len, H = sp.height, W = sp.width;
  const ray = !!o.ray;
  const parts = [];

  // Disco esculpido orgánico con lomo manchado y vientre claro
  const disc = new THREE.SphereGeometry(0.5, 32, 18);
  const dp = disc.attributes.position;
  const cTop = new THREE.Color(sp.color);
  const cBot = new THREE.Color(sp.belly);
  const cSpot = cTop.clone().multiplyScalar(0.55);
  const dCol = new Float32Array(dp.count * 3);
  for (let i = 0; i < dp.count; i++) {
    const ux = dp.getX(i) * 2;
    const uy = dp.getY(i) * 2;
    const uz = dp.getZ(i) * 2;
    const r = Math.hypot(ux, uz);
    const wingShape = ray
      ? 1 - 0.15 * Math.pow(ux, 2) + 0.14 * Math.exp(-Math.pow(ux + 0.05, 2) * 8)
      : 1 - 0.08 * Math.pow(ux, 2);
    const edgeThin = Math.max(0.14, 1 - Math.pow(r, 1.8) * 0.86);
    const ripple = r > 0.72 ? Math.sin(Math.atan2(uz, ux) * (ray ? 10 : 14)) * H * 0.06 * (r - 0.72) : 0;
    const x = ux * 0.5 * L * (ray ? 0.92 : 1.0);
    const z = uz * 0.5 * W * 1.15 * wingShape;
    const y = uy * 0.5 * H * edgeThin + ripple;
    dp.setXYZ(i, x, y, z);

    _cTmp.copy(uy > 0 ? cTop : cBot);
    if (uy > 0.05 && Math.sin(ux * 10 + uz * 9) * Math.sin(uz * 11 - ux * 6) > 0.42) {
      _cTmp.lerp(cSpot, 0.58);
    }
    if (uy > 0 && r > 0.84) _cTmp.lerp(cBot, (r - 0.84) * 1.2);
    dCol[i * 3] = _cTmp.r;
    dCol[i * 3 + 1] = _cTmp.g;
    dCol[i * 3 + 2] = _cTmp.b;
  }
  disc.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  disc.computeVertexNormals();
  parts.push(finalizeGeo(disc));

  if (ray) {
    // Látigo caudal largo + aguijón + fila de clavos dorsales
    const whip = new THREE.CylinderGeometry(0.008, 0.036, L * 1.05, 8);
    whip.rotateZ(Math.PI / 2);
    whip.translate(-L * 0.9, -H * 0.02, 0);
    parts.push(finalizeGeo(whip, sp.fin));

    const barb = new THREE.ConeGeometry(0.018, 0.14, 6);
    barb.rotateZ(Math.PI / 2 + 0.5);
    barb.translate(-L * 0.68, H * 0.14, 0);
    parts.push(finalizeGeo(barb, 0x3b2c20));

    for (let k = 0; k < 5; k++) {
      const thorn = new THREE.ConeGeometry(0.018, 0.075, 5);
      thorn.translate(L * (0.14 - k * 0.13), H * 0.36 * (1 - k * 0.06), 0);
      parts.push(finalizeGeo(thorn, 0xd8cdb8));
    }
  } else {
    parts.push(tailFin({ tail: 'fan' }, sp, L, H * 1.65));
  }

  // Ojos superiores con iris (ligeramente asimétricos en la platija)
  const offZ = ray ? W * 0.15 : W * 0.095;
  for (const s of [-1, 1]) {
    const ex = ray ? L * 0.2 : L * (0.2 + (s > 0 ? 0.035 : -0.02));
    const ez = s * offZ;
    const ey = H * 0.44;
    const mound = new THREE.SphereGeometry(0.042, 8, 6);
    mound.scale(1.1, 0.65, 1);
    mound.translate(ex, ey - 0.01, ez);
    parts.push(finalizeGeo(mound, sp.color));

    const iris = new THREE.SphereGeometry(0.032, 8, 6);
    iris.translate(ex, ey + 0.018, ez);
    parts.push(finalizeGeo(iris, 0xf2ecd8));

    const pupil = new THREE.SphereGeometry(0.018, 8, 6);
    pupil.translate(ex + 0.005, ey + 0.036, ez);
    parts.push(finalizeGeo(pupil, 0x0b0f14));

    const glint = new THREE.SphereGeometry(0.007, 5, 4);
    glint.translate(ex + 0.012, ey + 0.048, ez + 0.006);
    parts.push(finalizeGeo(glint, 0xffffff));
  }
  return finalize(sp, parts);
}

// Calamar: manto con cromatóforos, collar, aletas en diamante, 8 brazos + 2 tentáculos
function buildSquid(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [];
  const cTop = new THREE.Color(sp.color);
  const cLight = new THREE.Color(sp.belly);
  const cFin = new THREE.Color(sp.fin);

  const mantle = new THREE.SphereGeometry(0.5, 22, 16);
  const mp = mantle.attributes.position;
  const mCol = new Float32Array(mp.count * 3);
  for (let i = 0; i < mp.count; i++) {
    const ux = mp.getX(i) * 2; // -1 punta trasera, +1 collar
    const uy = mp.getY(i) * 2;
    const uz = mp.getZ(i) * 2;
    const taper = ux < 0.25 ? Math.max(0.08, Math.pow(clamp((ux + 1) / 1.25, 0, 1), 0.7)) : 1.02;
    const collar = ux > 0.85 ? 1.08 : 1;
    mp.setXYZ(i, (ux * 0.34 - 0.14) * L, uy * 0.44 * H * taper * collar, uz * 0.46 * W * taper * collar);

    _cTmp.copy(cTop).lerp(cLight, 1 - ss(uy, -0.5, 0.35));
    if (uy > 0 && Math.sin(ux * 16 + uz * 11) > 0.45) _cTmp.lerp(cFin, 0.45);
    mCol[i * 3] = _cTmp.r;
    mCol[i * 3 + 1] = _cTmp.g;
    mCol[i * 3 + 2] = _cTmp.b;
  }
  mantle.setAttribute('color', new THREE.BufferAttribute(mCol, 3));
  mantle.computeVertexNormals();
  parts.push(finalizeGeo(mantle));

  // Aletas en diamante curvadas hacia el vértice posterior
  for (const side of [-1, 1]) {
    parts.push(sculptFin({
      uSegs: 4, vSegs: 10,
      rootColor: sp.color, tipColor: sp.fin, edgeColor: sp.belly,
      rays: 7, rayAmp: H * 0.008,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(-L * 0.14, -L * 0.48, v);
        const span = u * W * 0.62 * Math.sin(Math.pow(v, 0.7) * Math.PI);
        return [x - u * L * 0.04, 0, side * (W * 0.14 + span)];
      },
    }));
  }

  // Cabeza + ojos grandes
  const head = new THREE.SphereGeometry(W * 0.38, 12, 10);
  head.scale(1.05, 0.85, 1.0);
  head.translate(L * 0.23, 0, 0);
  parts.push(finalizeGeo(head, sp.color));

  for (const side of [-1, 1]) {
    const zE = side * W * 0.31;
    const w = new THREE.SphereGeometry(0.046, 8, 6);
    w.translate(L * 0.25, H * 0.06, zE);
    const p = new THREE.SphereGeometry(0.032, 8, 6);
    p.translate(L * 0.26, H * 0.06, zE + side * 0.022);
    const g = new THREE.SphereGeometry(0.011, 5, 4);
    g.translate(L * 0.275, H * 0.08, zE + side * 0.045);
    parts.push(finalizeGeo(w, 0xf5f2e6), finalizeGeo(p, 0x0b0f14), finalizeGeo(g, 0xffffff));
  }

  // 8 brazos curvados + 2 tentáculos prensiles más largos con maza
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const segs = 3;
    let px = L * 0.33, py = Math.sin(a) * W * 0.18, pz = Math.cos(a) * W * 0.18;
    for (let s = 0; s < segs; s++) {
      const f = (s + 1) / segs;
      const nx = L * (0.33 + f * 0.29);
      const wave = Math.sin(f * Math.PI + k * 0.8) * W * 0.09;
      const ny = Math.sin(a) * W * (0.18 + f * 0.1) + wave;
      const nz = Math.cos(a) * W * (0.18 + f * 0.1);
      const dx = nx - px, dy = ny - py, dz = nz - pz;
      const segLen = Math.hypot(dx, dy, dz);
      const t = new THREE.CylinderGeometry(W * (0.045 - f * 0.026), W * (0.052 - s * 0.012), segLen * 1.12, 6);
      t.rotateZ(-Math.PI / 2 + Math.atan2(dy, dx));
      t.translate((px + nx) * 0.5, (py + ny) * 0.5, (pz + nz) * 0.5);
      parts.push(finalizeGeo(t, sp.fin));
      px = nx; py = ny; pz = nz;
    }
  }
  for (const side of [-1, 1]) {
    const tent = new THREE.CylinderGeometry(W * 0.018, W * 0.032, L * 0.44, 5);
    tent.rotateZ(-Math.PI / 2);
    tent.translate(L * 0.56, -H * 0.08, side * W * 0.12);
    const club = new THREE.SphereGeometry(W * 0.048, 7, 5);
    club.scale(1.6, 0.7, 0.9);
    club.translate(L * 0.78, -H * 0.08, side * W * 0.14);
    parts.push(finalizeGeo(tent, sp.belly), finalizeGeo(club, sp.fin));
  }
  return finalize(sp, parts);
}

// Pez luna: disco alto con clavus festoneado y altas aletas en pala
function buildMola(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const o = { mola: true };
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  // Clavus festoneado en el borde posterior
  parts.push(sculptFin({
    uSegs: 3, vSegs: 16,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 8, rayAmp: H * 0.015,
    curveFn: (u, v) => {
      const s = v * 2 - 1;
      const scallop = 0.72 + 0.28 * Math.abs(Math.sin(v * 7 * Math.PI));
      const x = -L * 0.36 - u * L * 0.12 * scallop * Math.cos(s * 0.9);
      const y = s * H * 0.34;
      return [x, y, 0];
    },
  }));

  // Altas palas dorsal y anal
  for (const dir of [1, -1]) {
    parts.push(sculptFin({
      uSegs: 4, vSegs: 8,
      rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
      rays: 6, rayAmp: H * 0.016,
      curveFn: (u, v) => {
        const x = THREE.MathUtils.lerp(-L * 0.06, -L * 0.36, v);
        const h = H * 0.56 * Math.sin(Math.pow(v, 0.55) * Math.PI);
        return [x - u * L * 0.07, dir * (H * 0.3 + u * h), 0];
      },
    }));
  }

  parts.push(...pectorals({}, sp, L * 0.7, H * 0.7, W));
  parts.push(...eyes({ bigEye: true, eyeTone: 'silver' }, L, H, W));
  const beak = new THREE.SphereGeometry(H * 0.048, 8, 6);
  beak.scale(0.8, 0.8, 1.1);
  beak.translate(L * 0.45, 0, 0);
  parts.push(finalizeGeo(beak, 0x2a3b46));
  return finalize(sp, parts);
}

// Quimera: cabeza blindada con costura, espina dorsal, alas planeadoras y látigo caudal
function buildChimera(sp) {
  const L = sp.len, H = sp.height, W = sp.width;
  const o = { blunt: true, rattail: true, wings: true, bigEye: true, suture: true, eyeTone: 'crystal' };
  const parts = [bodyGeometry(sp, o)];
  const { cRoot, cTip, cEdge } = finColors(sp, o);

  // Dorsal alta con espina venenosa frontal
  parts.push(sculptFin({
    uSegs: 3, vSegs: 8,
    rootColor: cRoot, tipColor: cTip, edgeColor: cEdge,
    rays: 6, rayAmp: H * 0.014,
    curveFn: (u, v) => {
      const x = THREE.MathUtils.lerp(L * 0.19, -L * 0.18, v);
      const ux = clamp(x / (0.5 * L), -1, 1);
      const { ty } = profileAt(ux, o);
      const h = H * 0.62 * (1 - v * 0.48) * Math.sin(Math.pow(v, 0.4) * Math.PI);
      return [x - u * L * 0.06, 0.5 * H * ty - H * 0.03 + u * h, 0];
    },
  }));
  const spine = new THREE.ConeGeometry(0.015, H * 0.72, 6);
  spine.rotateZ(0.28);
  spine.translate(L * 0.14, H * 0.56, 0);
  parts.push(finalizeGeo(spine, 0xe8e4d4));

  parts.push(...pectorals({ wings: true }, sp, L, H, W));
  parts.push(...pelvicFins(o, sp, L, H, W));

  const whip = new THREE.CylinderGeometry(0.008, 0.028, L * 0.76, 6);
  whip.rotateZ(Math.PI / 2);
  whip.translate(-L * 0.84, 0, 0);
  parts.push(finalizeGeo(whip, sp.fin));

  parts.push(...eyes({ bigEye: true, eyeTone: 'crystal' }, L, H, W));
  return finalize(sp, parts);
}

// ---------- Ensamblaje ----------
function buildSpecies(sp) {
  const o = PROFILE[sp.id] ?? {};
  if (o.flatfish || o.ray) return buildFlatfish(sp, o);
  if (o.squid) return buildSquid(sp);
  if (o.mola) return buildMola(sp);
  if (o.eel) return buildEel(sp, o);
  if (o.shark) return buildShark(sp, o);
  if (o.chimera) return buildChimera(sp);

  const L = sp.len, H = sp.height, W = sp.width;
  const parts = [bodyGeometry(sp, o)];
  if (!o.noTail) parts.push(tailFin(o, sp, L, H));
  parts.push(...dorsalFins(o, sp, L, H));
  parts.push(analFin(o, sp, L, H));
  parts.push(...pelvicFins(o, sp, L, H, W));
  if (!o.noPecs) parts.push(...pectorals(o, sp, L, H, W));
  parts.push(...eyes(o, L, H, W));
  parts.push(...extras(o, sp, L, H, W));
  return finalize(sp, parts);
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
  stage, ui, audio, particles, onCatch, onDismiss, isBlocked, getGear, onCast, getHour, getCaught, getZone, isLampOn, getNight,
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
    getHour, getCaught, getZone, isLampOn, getNight, onCatch, onDismiss, toIdle,
  };
  const { predict, distFromCamera, updateCharge, castSpeed } = createAim(env);
  const { land, startBite, startBiteFromLure, missed, scareFondo, updateWait } = createBite({ ...env, distFromCamera });
  const { beginCatch, dismissCatch, updateCatch } = createCatch(env);
  const { hook, updateFight } = createFight({ ...env, distFromCamera, beginCatch });
  const lureView = createLureView({ scene, camera, ui, audio, particles, tackle, S });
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
    if (S.rig === 'senuelo' && g.rod.level < 2) {
      audio.play('deny');
      ui.toast('Necesitas caña nivel 2 para usar el señuelo: mejórala en la tienda (T)', 'bad');
      return;
    }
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
    get cameraOverride() { return S.state === 'lureView'; },
    enter(pose) {
      S.active = true;
      this.reset();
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
export function createBite({ S, ui, audio, particles, tackle, getHour, getCaught, getZone, isLampOn, getNight, distFromCamera, toIdle }) {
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
    const zone = S.landedZone ?? getZone();
    const mul = (S.activeGear.bait.biteMul ?? 1) * nightLampMul(zone);
    const zoneWait = zone.id === 'abismo' ? 1.6 : zone.id === 'medio' ? 0.8 : 0;
    S.biteAt = (3.5 + Math.random() * 4 + zoneWait) * mul;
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
import { RARITY } from '../config.js';
import { makeFishMesh } from '../fish.js';

// ---------- Captura: salto hacia la cámara y vitrina iluminada ----------
// Las dos luces del trofeo permanecen siempre montadas con intensity = 0 cuando
// no hay captura para evitar recompilaciones de shaders en GPUs modestas.
export function createCatch({ S, scene, camera, ui, audio, particles, tackle, onCatch, onDismiss, toIdle }) {
  const { bobber, line, ring } = tackle;
  const { bPos } = S;

  const keyLight = new THREE.PointLight(0xfff1d6, 0, 6.5, 1.8);
  const rimLight = new THREE.PointLight(0x7be0ff, 0, 6.5, 1.6);
  keyLight.visible = true;
  rimLight.visible = true;
  scene.add(keyLight);
  scene.add(rimLight);

  const catchFrom = new THREE.Vector3();
  const _target = new THREE.Vector3();
  const _ctrl = new THREE.Vector3();
  const _a = new THREE.Vector3();
  const _b = new THREE.Vector3();
  const _lightPos = new THREE.Vector3();
  const _camQuat = new THREE.Quaternion();
  const _poseQuat = new THREE.Quaternion();
  const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const _accentColor = new THREE.Color(0x7be0ff);

  let sparkleDone = false;
  let trophyScale = 0.8;
  let trophyDur = 0.85;
  let rarityRank = 0;

  function rankOf(sp) {
    if (sp.legend) return 4;
    if (sp.rarity === 'muyraro') return 3;
    if (sp.rarity === 'raro') return 2;
    if (sp.rarity === 'poco') return 1;
    return 0;
  }

  function resetLights() {
    keyLight.intensity = 0;
    rimLight.intensity = 0;
  }

  function beginCatch() {
    S.catchData = S.pendingCatch;
    const sp = S.catchData.sp;
    S.catchMesh = makeFishMesh(sp.id);
    scene.add(S.catchMesh);

    catchFrom.copy(bPos);
    S.catchT = 0;
    S.cardShown = false;
    sparkleDone = false;
    S.state = 'catch';

    rarityRank = rankOf(sp);
    trophyDur = sp.legend ? 1.25 : rarityRank >= 2 ? 0.96 : 0.82;
    trophyScale = Math.min(1.18, Math.max(0.56, 0.56 + S.catchData.cm / 285));

    const hex = RARITY[sp.rarity]?.color ?? '#7be0ff';
    _accentColor.set(hex);
    rimLight.color.copy(_accentColor);

    bobber.visible = false;
    line.visible = false;
    ring.visible = false;
    ui.setFight(false);
    ui.setLegendFight(false);

    audio.play(sp.legend ? 'victory' : 'catch');

    // Salpicadura graduada según rareza
    const drops = sp.legend ? 44 : 18 + rarityRank * 6;
    const splashColor = sp.legend ? 0xffd54a : rarityRank >= 2 ? _accentColor.getHex() : 0xdbf4f8;
    const power = sp.legend ? 2.1 : 1.15 + rarityRank * 0.18;
    particles.splash(catchFrom, drops, splashColor, power);
    particles.ring(catchFrom, sp.legend ? 2.8 : 1.25 + rarityRank * 0.25);
  }

  function dismissCatch() {
    if (S.state !== 'catch' || !S.cardShown) return;
    if (S.catchMesh) scene.remove(S.catchMesh);
    S.catchMesh = null;
    S.cardShown = false;
    resetLights();
    ui.hideCard();
    toIdle();
    onDismiss?.();
  }

  function updateCatch(dt, t) {
    if (!S.catchMesh || !S.catchData) return;
    S.catchT += dt / trophyDur;

    // El pez queda ligeramente por encima del centro para no quedar tapado por la tarjeta
    const aspect = camera.aspect || 1.6;
    const dist = aspect < 1 ? -2.05 : -1.78;
    const lift = aspect < 1 ? 0.26 : 0.18;
    _target.set(0, lift, dist).applyMatrix4(camera.matrixWorld);
    camera.getWorldQuaternion(_camQuat);

    // En src/fish.js el hocico apunta a +X y el flanco hacia +Z.
    // Lo mostramos de perfil con la cabeza ligeramente orientada hacia el jugador.
    const isLegend = !!S.catchData.sp.legend;

    if (S.catchT < 1) {
      const k = S.catchT;
      const ease = 1 - Math.pow(1 - k, 3);
      const hop = Math.sin(k * Math.PI);

      // Trayectoria curva desde el agua hacia la vitrina
      _ctrl.copy(catchFrom);
      _ctrl.y += isLegend ? 3.1 : 2.3;
      _a.lerpVectors(catchFrom, _ctrl, ease);
      _b.lerpVectors(_ctrl, _target, ease);
      S.catchMesh.position.lerpVectors(_a, _b, ease);
      S.catchMesh.position.y += hop * 0.18;

      // Vuelta enérgica al saltar que se asienta suavemente en perfil (sin corte al llegar)
      const spinLeft = (1 - ease) * Math.PI * 2;
      _euler.set(
        Math.sin(k * Math.PI) * 0.18,
        -0.28 + spinLeft,
        Math.sin(k * Math.PI * 2) * 0.22 * (1 - ease)
      );
      _poseQuat.setFromEuler(_euler);
      S.catchMesh.quaternion.copy(_camQuat).multiply(_poseQuat);

      const sCurve = 0.42 + 0.64 * ease - Math.pow(Math.max(0, ease - 0.85) / 0.15, 2) * 0.06;
      S.catchMesh.scale.setScalar(trophyScale * sCurve);

      // Las luces se encienden progresivamente durante el salto
      const lightFade = ease * ease;
      keyLight.intensity = (isLegend ? 2.4 : 1.9) * lightFade;
      rimLight.intensity = (isLegend ? 2.2 : rarityRank >= 2 ? 1.85 : 1.25) * lightFade;
    } else {
      const age = (S.catchT - 1) * trophyDur;
      const bob = Math.sin(t * (isLegend ? 1.4 : 1.8)) * 0.032;
      S.catchMesh.position.copy(_target);
      S.catchMesh.position.y += bob;

      // Mecida pausada para apreciar flanco, ojos y aletas sin marear
      const sway = isLegend ? 0.28 : 0.34;
      _euler.set(
        Math.sin(t * 1.15) * 0.05,
        -0.26 + Math.sin(age * (isLegend ? 0.85 : 1.05)) * sway,
        Math.sin(t * 1.4) * 0.055
      );
      _poseQuat.setFromEuler(_euler);
      S.catchMesh.quaternion.copy(_camQuat).multiply(_poseQuat);
      S.catchMesh.scale.setScalar(trophyScale);

      const pulse = 1 + Math.sin(t * 2.4) * (isLegend ? 0.14 : 0.06);
      keyLight.intensity = (isLegend ? 2.5 : 1.95) * pulse;
      rimLight.intensity = (isLegend ? 2.3 : rarityRank >= 2 ? 1.9 : 1.25) * pulse;

      if (!S.cardShown) {
        S.cardShown = true;
        onCatch(S.catchData);
      }
      if (!sparkleDone && rarityRank >= 2) {
        sparkleDone = true;
        particles.splash(
          S.catchMesh.position,
          isLegend ? 20 : 10,
          isLegend ? 0xffd54a : _accentColor.getHex(),
          isLegend ? 0.85 : 0.55
        );
      }
    }

    // Colocar luces de vitrina relativas a la cámara para que noche y abismo siempre brillen
    _lightPos.set(0.85, lift + 0.72, dist + 0.95).applyMatrix4(camera.matrixWorld);
    keyLight.position.copy(_lightPos);
    _lightPos.set(-0.95, lift + 0.35, dist - 0.55).applyMatrix4(camera.matrixWorld);
    rimLight.position.copy(_lightPos);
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
    const tensionRiseScale = (1 / (1 + (freno - 1) * FIGHT.frenoTension)) * (rig.tensionMul ?? 1);
    const relaxScale = 1 + (freno - 1) * FIGHT.frenoRelax;
    // El recobrado acelera el progreso (el déficit de equipo ya pesa en fightStrength)
    const progressScale = 1 + (recobrado - 1) * FIGHT.recobradoProgress;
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
// Minijuego cenital: la cámara sube sobre la zona, el puntero mueve el señuelo
// y las siluetas articuladas de los peces se interesan al acercarte y al sacudir.
// Pausar un instante y hacer clic dispara una sacudida de precisión ("Stop & Go").
// Todo se pre-asigna y se recicla en pools para mantener cero basura en el bucle.
const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const blend = (k, dt) => 1 - Math.pow(1 - k, dt * 60);

// Hay agua si el fondo queda por debajo del seno de la ola (muelle y orilla, no).
const EDGE = 0.25;
const wet = (x, z) =>
  groundAt(x, z) < -0.2 &&
  groundAt(x + EDGE, z) < -0.2 && groundAt(x - EDGE, z) < -0.2 &&
  groundAt(x, z + EDGE) < -0.2 && groundAt(x, z - EDGE) < -0.2;

// Color distintivo de onda/destello por tipo de señuelo
const LURE_FX = {
  cucharilla:  0xffdf7a,
  vinilo:      0x70eaff,
  popper:      0xf0fbff,
  luminoso:    0x7dffc4,
  calamar_lum: 0xd06bff,
  jig_abisal:  0xc86bff,
};

// Silueta cenital del cuerpo del pez (morro +X, cola -X)
function makeFishBodyGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.36, 0.14),
    new THREE.Vector2(0.06, 0.19),
    new THREE.Vector2(-0.24, 0.13),
    new THREE.Vector2(-0.46, 0.055),
    new THREE.Vector2(-0.46, -0.055),
    new THREE.Vector2(-0.24, -0.13),
    new THREE.Vector2(0.06, -0.19),
    new THREE.Vector2(0.36, -0.14),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Aletas pectorales cenitales integradas en el cuerpo
function makePecGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.18, 0.16),
    new THREE.Vector2(0.01, 0.34),
    new THREE.Vector2(-0.08, 0.14),
  ]);
  const g1 = new THREE.ShapeGeometry(s);
  g1.rotateX(-Math.PI / 2);
  return g1;
}

// Cola ahorquillada que pivota alrededor del pedúnculo (origen en X = 0)
function makeTailGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0, 0.052),
    new THREE.Vector2(-0.34, 0.19),
    new THREE.Vector2(-0.21, 0),
    new THREE.Vector2(-0.34, -0.19),
    new THREE.Vector2(0, -0.052),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Estrella de 4 puntas para el destello metálico de la cucharilla y el jig abisal
function makeGlintGeo() {
  const pts = [];
  const inner = 0.14, outer = 0.85;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts));
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Textura radial oscura para el velo de fosa negra en El Abismo
function makeTrenchTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 63);
  g.addColorStop(0.0, 'rgba(5, 2, 13, 0.84)');
  g.addColorStop(0.55, 'rgba(9, 4, 24, 0.70)');
  g.addColorStop(0.84, 'rgba(14, 6, 34, 0.36)');
  g.addColorStop(1.0, 'rgba(14, 6, 34, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLureView({ scene, camera, ui, audio, particles, tackle, S }) {
  const lure = tackle.lure;
  const INTRO = 0.8, OUTRO = 0.55, STRIKE_HOLD = 0.34, MAX_PLAY = 32;
  const TWITCH_WAIT = 1.05;

  let phase = 'idle';      // idle | intro | play | strike | outro
  let tPhase = 0;
  let struck = false;
  let onArrive = null;
  let playT = 0;
  let twitchCd = 0;
  let shakeT = 0;
  let wakeDist = 0;
  let isAbyss = false;

  // Estado del señuelo activo
  let lureType = 'cucharilla';
  let activeLure = null;
  let heading = 0;
  let spinBoost = 0, glowBoost = 0, kickT = 0, glintT = 0;

  // Geometrías y vectores reutilizables (cero asignaciones dentro de update)
  const center = new THREE.Vector3();
  let areaRadius = 12;
  let baseCamH = 16;
  const camStart = new THREE.Vector3();
  const quatStart = new THREE.Quaternion();
  const camTop = new THREE.Vector3();
  const camGoal = new THREE.Vector3();
  const quatTop = new THREE.Quaternion();
  const lookTarget = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const _q = new THREE.Quaternion();
  const lurePos = new THREE.Vector3();
  const lureTarget = new THREE.Vector3();
  const lastPos = new THREE.Vector3();
  const lastWakePos = new THREE.Vector3();
  const lureVel = new THREE.Vector3();
  let lureSpeed = 0;
  const pointer = { x: 0, y: 0 };
  const raycaster = new THREE.Raycaster();
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const _to = new THREE.Vector3();
  const _back = new THREE.Vector3();
  const _prev = new THREE.Vector3();
  const _cCool = new THREE.Color(0x5be4ff);
  const _cHot = new THREE.Color(0xffbe4a);
  const _cDart = new THREE.Color(0xfff3c4);
  const _cAbyssCool = new THREE.Color(0x768cff);
  const _cAbyssHot = new THREE.Color(0xe05fd0);
  const _cAbyssDart = new THREE.Color(0xf6dcff);

  // Velo oscuro de fosa bajo el círculo de juego (solo visible en El Abismo)
  const trenchMat = new THREE.MeshBasicMaterial({
    map: makeTrenchTexture(), transparent: true, opacity: 0.74, depthWrite: false, side: THREE.DoubleSide,
  });
  const trenchVeil = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), trenchMat);
  trenchVeil.renderOrder = 0;
  trenchVeil.visible = false;
  scene.add(trenchVeil);

  // Área de juego: anillo en el color de la zona
  const areaRing = new THREE.Mesh(
    new THREE.RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x3ee6a8, transparent: true, opacity: 0.48, depthWrite: false, side: THREE.DoubleSide })
  );
  areaRing.name = 'lure-area';   // scene/route.js lo busca para poner la luz
  areaRing.renderOrder = 2;
  areaRing.visible = false;
  scene.add(areaRing);

  // Halo principal bajo el señuelo
  const wakeMat = new THREE.MeshBasicMaterial({
    color: 0x9fe8ff, transparent: true, opacity: 0.3, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const wake = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24).rotateX(-Math.PI / 2), wakeMat);
  wake.renderOrder = 2;
  wake.visible = false;
  scene.add(wake);

  // Anillo fino de enfriamiento de sacudida alrededor del señuelo
  const cdRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const cdRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.78, 32).rotateX(-Math.PI / 2), cdRingMat);
  cdRing.renderOrder = 3;
  cdRing.visible = false;
  scene.add(cdRing);

  // Destello estelar metálico (cucharilla, jig abisal y golpes de precisión)
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xfff1a8, transparent: true, opacity: 0, depthWrite: false,
    side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  const glint = new THREE.Mesh(makeGlintGeo(), glintMat);
  glint.renderOrder = 4;
  glint.visible = false;
  scene.add(glint);

  // Pool de 10 ondas de estela en V dejadas al nadar el señuelo
  const WAKE_POOL = 10;
  const wakeGeo = new THREE.RingGeometry(0.84, 1.0, 24).rotateX(-Math.PI / 2);
  const wakeRipples = [];
  let wakeIdx = 0;
  for (let i = 0; i < WAKE_POOL; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xbceeff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(wakeGeo, mat);
    m.renderOrder = 2;
    m.visible = false;
    scene.add(m);
    wakeRipples.push({ mesh: m, mat, pos: new THREE.Vector3(), age: 1, maxAge: 0.9, maxScale: 1.4 });
  }

  // Pool de 3 ondas expansivas de choque al sacudir el señuelo
  const SHOCK_POOL = 3;
  const shockGeo = new THREE.RingGeometry(0.93, 1.0, 48).rotateX(-Math.PI / 2);
  const shocks = [];
  let shockIdx = 0;
  for (let i = 0; i < SHOCK_POOL; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(shockGeo, mat);
    m.renderOrder = 3;
    m.visible = false;
    scene.add(m);
    shocks.push({ mesh: m, mat, pos: new THREE.Vector3(), age: 1, maxAge: 0.65, maxScale: 6 });
  }

  function spawnRipple(x, z, maxScale, maxAge, color) {
    const r = wakeRipples[wakeIdx];
    wakeIdx = (wakeIdx + 1) % WAKE_POOL;
    r.pos.set(x, 0, z);
    r.age = 0;
    r.maxAge = maxAge;
    r.maxScale = maxScale;
    r.mat.color.set(color);
    r.mesh.visible = true;
  }

  function spawnShock(x, z, maxScale, color) {
    const s = shocks[shockIdx];
    shockIdx = (shockIdx + 1) % SHOCK_POOL;
    s.pos.set(x, 0, z);
    s.age = 0;
    s.maxAge = 0.68;
    s.maxScale = maxScale;
    s.mat.color.set(color);
    s.mesh.visible = true;
  }

  // 6 siluetas articuladas de peces (cuerpo + pectorales + cola oscilante + anillo de interés)
  const FISH_COUNT = 6;
  const bodyGeo = makeFishBodyGeo();
  const pecGeo = makePecGeo();
  const tailGeo = makeTailGeo();
  const telGeo = new THREE.RingGeometry(0.76, 0.9, 28).rotateX(-Math.PI / 2);
  const FISH_TINTS = [0x071a26, 0x0a212e, 0x0b1f22, 0x101c28, 0x082330, 0x13201e];
  const ABYSS_FISH_TINTS = [0x2a1545, 0x1d294a, 0x351748, 0x1c344d, 0x2f1b4e, 0x221f46];
  const fish = [];

  for (let i = 0; i < FISH_COUNT; i++) {
    const root = new THREE.Group();
    const bodyMat = new THREE.MeshBasicMaterial({
      color: FISH_TINTS[i % FISH_TINTS.length],
      transparent: true, opacity: 0.66, depthWrite: false, side: THREE.DoubleSide,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const pecL = new THREE.Mesh(pecGeo, bodyMat);
    const pecR = new THREE.Mesh(pecGeo, bodyMat);
    pecR.scale.z = -1;
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.43, 0, 0);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tailPivot.add(tail);

    const telMat = new THREE.MeshBasicMaterial({
      color: 0x5be4ff, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    const telRing = new THREE.Mesh(telGeo, telMat);
    telRing.position.y = -0.01;
    telRing.renderOrder = 1;

    body.renderOrder = 2;
    pecL.renderOrder = 2;
    pecR.renderOrder = 2;
    tail.renderOrder = 2;
    root.add(telRing, body, pecL, pecR, tailPivot);

    const lenScale = 1.0 + Math.random() * 0.68;
    root.scale.set(lenScale, 1, lenScale * (0.94 + Math.random() * 0.16));
    root.visible = false;
    scene.add(root);

    fish.push({
      mesh: root,
      tailPivot,
      telRing,
      telMat,
      bodyMat,
      size: lenScale,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      swimPhase: Math.random() * Math.PI * 2,
      interest: 0,
      dart: false,
      dartT: 0,
      wanderT: Math.random() * 2,
      curYaw: 0,
    });
  }

  function scatter() {
    const palette = isAbyss ? ABYSS_FISH_TINTS : FISH_TINTS;
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i];
      f.bodyMat.color.setHex(palette[i % palette.length]);
      f.pos.copy(center);
      for (let tries = 0; tries < 14; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = (0.28 + Math.random() * 0.66) * areaRadius;
        const x = center.x + Math.cos(a) * r, z = center.z + Math.sin(a) * r;
        if (wet(x, z)) { f.pos.set(x, 0, z); break; }
      }
      const wa = Math.random() * Math.PI * 2;
      f.vel.set(Math.cos(wa), 0, Math.sin(wa)).multiplyScalar(0.75 + Math.random() * 1.15);
      f.curYaw = Math.atan2(-f.vel.z, f.vel.x);
      f.interest = 0;
      f.dart = false;
      f.dartT = 0;
      f.wanderT = 0.8 + Math.random() * 2.2;
      f.telMat.opacity = 0;
      f.mesh.visible = true;
    }
  }

  function start(reach, zoneColor, cb) {
    center.copy(S.bPos); center.y = 0;
    isAbyss = S.landedZone?.id === 'abismo';
    areaRadius = reach >= 34 ? 16 : 11;
    baseCamH = areaRadius * 1.32;
    onArrive = cb;
    struck = false;
    playT = 0;
    twitchCd = 0;
    shakeT = 0;
    wakeDist = 0;
    lureSpeed = 0;
    heading = 0; spinBoost = 0; glowBoost = 0; kickT = 0; glintT = 0;

    lureType = tackle.setLure(S.activeGear?.bait?.id ?? 'cucharilla');
    activeLure = tackle.lures[lureType];
    const fxCol = LURE_FX[lureType] ?? 0x9fe8ff;
    wakeMat.color.set(fxCol);
    cdRingMat.color.set(fxCol);
    glintMat.color.setHex(lureType === 'jig_abisal' ? 0xd8b8ff : 0xfff1a8);
    wake.visible = true;
    cdRing.visible = true;
    glint.visible = true;

    for (const r of wakeRipples) { r.age = 1; r.mesh.visible = false; }
    for (const s of shocks) { s.age = 1; s.mesh.visible = false; }

    camStart.copy(camera.position);
    quatStart.copy(camera.quaternion);
    camTop.set(center.x, center.y + baseCamH, center.z + baseCamH * 0.28);
    lookTarget.copy(center);
    _m.lookAt(camTop, lookTarget, camera.up);
    quatTop.setFromRotationMatrix(_m);

    trenchVeil.position.set(center.x, 0.33, center.z);
    trenchVeil.scale.setScalar(areaRadius * 1.04);
    trenchVeil.visible = isAbyss;
    trenchMat.opacity = 0;

    areaRing.position.set(center.x, 0.34, center.z);
    areaRing.scale.setScalar(areaRadius);
    areaRing.material.color.set(zoneColor);
    areaRing.visible = true;

    lurePos.copy(center);
    lureTarget.copy(center);
    lastPos.copy(center);
    lastWakePos.copy(center);
    lure.visible = true;

    scatter();
    phase = 'intro'; tPhase = 0;
    ui.setHint('Ratón guía el señuelo · clic sacude (pausa breve + clic = más tirón) · Q recoge', 'normal');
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

    // Bonus "Stop & Go": pausar un momento y dar el toque provoca una atracción más fuerte
    const stopGoBonus = lureSpeed < 0.72;
    const reachMul = stopGoBonus ? 1.18 : 1.0;
    const attractRange = areaRadius * 0.54 * reachMul;
    const fxCol = LURE_FX[lureType] ?? 0x9fe8ff;

    // Onda expansiva que muestra visualmente el alcance de la sacudida
    spawnShock(lurePos.x, lurePos.z, attractRange, fxCol);
    spawnRipple(lurePos.x, lurePos.z, stopGoBonus ? 2.8 : 2.1, 0.95, fxCol);

    if (lureType === 'popper') {
      kickT = stopGoBonus ? 1.25 : 1;
      audio.play('splash');
      particles.splash(lurePos, stopGoBonus ? 20 : 14, 0xd8f4f8, stopGoBonus ? 1.3 : 1.1);
      particles.ring(lurePos, stopGoBonus ? 1.6 : 1.2);
    } else if (lureType === 'cucharilla') {
      spinBoost = stopGoBonus ? 1.35 : 1;
      glintT = stopGoBonus ? 1.25 : 1;
      audio.play(stopGoBonus ? 'splash' : 'reel');
      particles.ring(lurePos, stopGoBonus ? 0.95 : 0.65);
    } else if (lureType === 'vinilo') {
      spinBoost = stopGoBonus ? 1.3 : 1;
      kickT = 0.8;
      audio.play('reel');
      particles.ring(lurePos, stopGoBonus ? 0.85 : 0.55);
    } else if (lureType === 'jig_abisal') {
      kickT = stopGoBonus ? 1.3 : 1;
      glowBoost = stopGoBonus ? 1.45 : 1.05;
      glintT = stopGoBonus ? 1.15 : 0.85;
      audio.play(stopGoBonus ? 'splash' : 'reel');
      particles.ring(lurePos, stopGoBonus ? 1.25 : 0.9);
    } else if (lureType === 'calamar_lum') {
      kickT = 0.9;
      glowBoost = stopGoBonus ? 1.4 : 1;
      audio.play('reel');
      particles.ring(lurePos, stopGoBonus ? 1.1 : 0.85);
    } else {
      glowBoost = stopGoBonus ? 1.35 : 1;
      glintT = 0.75;
      audio.play('reel');
      particles.ring(lurePos, stopGoBonus ? 1.1 : 0.85);
    }

    const impulse = stopGoBonus ? 0.42 : 0.28;
    for (const f of fish) {
      if (f.dart) continue;
      const d = f.pos.distanceTo(lurePos);
      if (d >= attractRange) continue;
      const falloff = 1 - (d / attractRange) * 0.45;
      const cap = d < areaRadius * 0.31 ? 1.25 : 0.88;
      f.interest = Math.max(f.interest, Math.min(cap, f.interest + impulse * falloff));
      // Giro de curiosidad hacia la sacudida
      _to.subVectors(lurePos, f.pos); _to.y = 0;
      if (_to.lengthSq() > 0.04) {
        f.vel.lerp(_to.normalize().multiplyScalar(1.55 + f.interest * 0.9), 0.45);
      }
    }
  }

  function cancel() {
    if (phase !== 'play') return;
    struck = false;
    camGoal.copy(camera.position);
    quatTop.copy(camera.quaternion);
    phase = 'outro'; tPhase = 0;
    ui.setPower(null);
    audio.play('reel');
  }

  function end() {
    phase = 'idle';
    trenchVeil.visible = false;
    areaRing.visible = false;
    wake.visible = false;
    cdRing.visible = false;
    glint.visible = false;
    lure.visible = false;
    for (const f of fish) f.mesh.visible = false;
    for (const r of wakeRipples) r.mesh.visible = false;
    for (const s of shocks) s.mesh.visible = false;
  }

  function doStrike() {
    if (struck) return;
    struck = true;
    shakeT = 0.32;
    phase = 'strike'; tPhase = 0;
    audio.play('bite');
    particles.splash(lurePos, 24, isAbyss ? 0xd8a6ff : 0xd8f5fa, 1.35);
    particles.ring(lurePos, 2.2);
    spawnShock(lurePos.x, lurePos.z, areaRadius * 0.42, isAbyss ? 0xf6dcff : 0xfff3c4);
    ui.bite(true, false);
  }

  // ---------- Animación del señuelo, estelas y anillos ----------
  function updateLureVisual(dt, t) {
    const surf = waveHeight(lurePos.x, lurePos.z, t);
    spinBoost = Math.max(0, spinBoost - dt * 2.6);
    glowBoost = Math.max(0, glowBoost - dt * 1.9);
    kickT = Math.max(0, kickT - dt * 2.1);
    glintT = Math.max(0, glintT - dt * 2.5);

    if (lureSpeed > 0.35) {
      const target = Math.atan2(lureVel.x, lureVel.z);
      let d = target - heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      heading += d * Math.min(1, dt * 10);
    }

    let y = surf + 0.05;
    let pitch = 0, yaw = heading, roll = 0;
    const parts = activeLure?.userData ?? {};

    if (lureType === 'cucharilla') {
      if (parts.blade) parts.blade.rotation.z += (5 + lureSpeed * 3.4 + spinBoost * 16) * dt;
      roll = Math.sin(t * 9.5) * 0.18;
    } else if (lureType === 'vinilo') {
      const f = 5.5 + lureSpeed * 4.2 + spinBoost * 9;
      if (parts.tail) parts.tail.rotation.y = Math.sin(t * f) * (0.52 + kickT * 0.48);
      yaw = heading + Math.sin(t * f) * 0.17;
      roll = Math.sin(t * f + 1.2) * 0.11;
    } else if (lureType === 'popper') {
      y = surf + 0.13 + Math.sin(t * 2.3) * 0.03 + kickT * 0.12;
      pitch = -kickT * 0.58;
      if (kickT > 0.45) roll = Math.sin(t * 32) * 0.09;
    } else if (lureType === 'jig_abisal') {
      y = surf + 0.05 + Math.sin(t * 2.1) * 0.025 + kickT * 0.14;
      pitch = -kickT * 0.42 + Math.sin(t * 7.5) * 0.08;
      roll = Math.sin(t * 11) * (0.14 + kickT * 0.18);
      if (parts.skirt) {
        parts.skirt.rotation.y = Math.sin(t * (7 + lureSpeed * 4 + kickT * 10)) * (0.35 + kickT * 0.35);
      }
      const cm = parts.core?.material;
      if (cm) cm.emissiveIntensity = 0.85 + 0.55 * Math.sin(t * 3.8) + glowBoost * 1.7;
    } else if (lureType === 'calamar_lum') {
      y = surf + 0.06 + Math.sin(t * 2.2) * 0.03;
      yaw = heading + Math.sin(t * 2.0) * 0.18;
      if (parts.tentacles) {
        parts.tentacles.rotation.y = Math.sin(t * (5 + lureSpeed * 3.5 + kickT * 8)) * 0.32;
      }
      const sm = parts.body?.material;
      if (sm) sm.emissiveIntensity = 0.82 + 0.5 * Math.sin(t * 3.4) + glowBoost * 1.6;
    } else {
      y = surf + 0.07 + Math.sin(t * 1.9) * 0.03;
      yaw = heading + Math.sin(t * 1.2) * 0.28;
      const m = parts.body?.material;
      if (m) m.emissiveIntensity = 0.78 + 0.52 * Math.sin(t * 3.2) + glowBoost * 1.5;
    }

    lure.position.set(lurePos.x, y, lurePos.z);
    lure.rotation.set(pitch, yaw, roll);

    // Halo principal bajo el señuelo
    const bigHalo = lureType === 'luminoso' || lureType === 'jig_abisal' || lureType === 'calamar_lum';
    wake.position.set(lurePos.x, surf + 0.03, lurePos.z);
    const wp = 1 + Math.sin(t * 4.2) * 0.1 + (lureType === 'popper' || lureType === 'jig_abisal' ? kickT * 1.1 : 0);
    wake.scale.setScalar((bigHalo ? 1.65 : 1.05) * wp);
    wakeMat.opacity = 0.2 + (bigHalo ? 0.24 : 0.08) + glowBoost * 0.34;

    // Indicador sutil de recarga de sacudida
    const ready = clamp(1 - twitchCd / TWITCH_WAIT, 0, 1);
    cdRing.position.set(lurePos.x, surf + 0.04, lurePos.z);
    cdRing.scale.setScalar(0.82 + ready * 0.42 + (ready >= 1 ? Math.sin(t * 5) * 0.05 : 0));
    cdRingMat.opacity = ready >= 1 ? 0.42 + 0.14 * Math.sin(t * 5) : 0.12 + ready * 0.14;

    // Destello estelar metálico (visible al girar cucharilla, mover jig abisal o al sacudir)
    const passiveGlint =
      (lureType === 'cucharilla' && lureSpeed > 0.8) ? Math.max(0, Math.sin(t * 14)) * 0.45
      : (lureType === 'jig_abisal' && lureSpeed > 1.8) ? Math.max(0, Math.sin(t * 11)) * 0.32
      : 0;
    const gAmp = Math.max(glintT, passiveGlint);
    glint.position.set(lurePos.x, surf + 0.14, lurePos.z);
    glint.rotation.y = t * 2.4;
    glint.scale.setScalar(0.35 + gAmp * 1.35);
    glintMat.opacity = gAmp * 0.88;

    // Ondas de estela recicladas según distancia recorrida
    if (phase === 'play') {
      wakeDist += lurePos.distanceTo(lastWakePos);
      lastWakePos.copy(lurePos);
      if (wakeDist > 0.65 && lureSpeed > 0.4) {
        wakeDist = 0;
        spawnRipple(lurePos.x, lurePos.z, 1.55 + Math.min(0.8, lureSpeed * 0.1), 0.92, LURE_FX[lureType] ?? 0xbceeff);
      }
    }

    for (const r of wakeRipples) {
      if (r.age >= r.maxAge) { r.mesh.visible = false; continue; }
      r.age += dt;
      const k = clamp(r.age / r.maxAge, 0, 1);
      r.mesh.position.set(r.pos.x, waveHeight(r.pos.x, r.pos.z, t) + 0.028, r.pos.z);
      r.mesh.scale.setScalar(0.28 + r.maxScale * Math.pow(k, 0.72));
      r.mat.opacity = (1 - k) * (1 - k) * 0.44;
    }

    for (const s of shocks) {
      if (s.age >= s.maxAge) { s.mesh.visible = false; continue; }
      s.age += dt;
      const k = clamp(s.age / s.maxAge, 0, 1);
      s.mesh.position.set(s.pos.x, waveHeight(s.pos.x, s.pos.z, t) + 0.045, s.pos.z);
      s.mesh.scale.setScalar(0.45 + s.maxScale * (1 - Math.pow(1 - k, 2.6)));
      s.mat.opacity = (1 - k) * 0.56;
    }
  }

  function updateCameraFollow(dt, zoom = 0) {
    // Parallax suave (15%) siguiendo al señuelo para leer mejor toda la zona
    const offX = (lurePos.x - center.x) * 0.15;
    const offZ = (lurePos.z - center.z) * 0.15;
    const h = baseCamH - zoom;
    camGoal.set(center.x + offX, center.y + h, center.z + offZ + h * 0.28);
    camera.position.lerp(camGoal, blend(0.08, dt));

    if (shakeT > 0) {
      shakeT = Math.max(0, shakeT - dt);
      const mag = shakeT * 0.55;
      camera.position.x += (Math.random() - 0.5) * mag;
      camera.position.z += (Math.random() - 0.5) * mag;
    }
    lookTarget.set(center.x + offX * 0.9, 0, center.z + offZ * 0.9);
    _m.lookAt(camera.position, lookTarget, camera.up);
    quatTop.setFromRotationMatrix(_m);
    camera.quaternion.slerp(quatTop, blend(0.14, dt));
  }

  // Mueve el señuelo sin salir del agua: si topa, resbala por el borde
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
      if (isAbyss) trenchMat.opacity = 0.74 * k;
      camera.position.lerpVectors(camStart, camTop, k);
      _m.lookAt(camera.position, lookTarget, camera.up);
      _q.setFromRotationMatrix(_m);
      camera.quaternion.slerpQuaternions(quatStart, _q, k);
      updateLureVisual(dt, t);
      if (tPhase >= INTRO) { phase = 'play'; tPhase = 0; }
      return true;
    }

    if (phase === 'play') {
      if (isAbyss) trenchMat.opacity = 0.74;
      playT += dt;
      twitchCd = Math.max(0, twitchCd - dt);
      if (pointerToWorld()) lureTarget.set(hit.x, 0, hit.z);

      _to.subVectors(lureTarget, lurePos); _to.y = 0;
      const dist = _to.length();
      if (dist > 0.001) {
        const step = Math.min(dist, 7.6 * dt);
        _to.normalize();
        moveLure(_to.x * step, _to.z * step);
      }
      lureVel.subVectors(lurePos, lastPos).divideScalar(Math.max(dt, 1e-4));
      lureSpeed = lureVel.length();
      lastPos.copy(lurePos);
      S.bPos.copy(lurePos);

      const cCool = isAbyss ? _cAbyssCool : _cCool;
      const cHot = isAbyss ? _cAbyssHot : _cHot;
      const cDart = isAbyss ? _cAbyssDart : _cDart;
      const baseOp = isAbyss ? 0.78 : 0.62;

      let maxInterest = 0;
      let struckNow = false;
      for (const f of fish) {
        _prev.copy(f.pos);
        if (f.dart) {
          f.dartT += dt;
          _to.subVectors(lurePos, f.pos); _to.y = 0;
          const d = _to.length();
          if (d > 0.05) {
            _to.normalize();
            f.vel.copy(_to).multiplyScalar(8.4);
            f.pos.addScaledVector(_to, 8.4 * dt);
          }
          if (d < 0.65 || f.dartT > 0.65) struckNow = true;
        } else {
          f.wanderT -= dt;
          if (f.wanderT <= 0) {
            f.wanderT = 1.2 + Math.random() * 2.2;
            const a = Math.random() * Math.PI * 2;
            f.vel.set(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.65 + Math.random() * 1.25);
          }
          const d = f.pos.distanceTo(lurePos);
          const moving = lureSpeed > 0.55;
          if (d < areaRadius * 0.52 && moving) {
            f.interest += dt * (0.24 + (1 - d / (areaRadius * 0.52)) * 0.52);
          } else {
            f.interest -= dt * 0.16;
          }
          f.interest = clamp(f.interest, 0, 1.25);

          if (f.interest > 0.42) {
            _to.subVectors(lurePos, f.pos); _to.y = 0;
            const dd = _to.length();
            if (dd > 0.45) {
              const chaseSpeed = 1.55 + f.interest * 1.25;
              f.vel.lerp(_to.normalize().multiplyScalar(chaseSpeed), blend(0.075, dt));
            }
          }
          if (f.interest >= 1.0) { f.dart = true; f.dartT = 0; }
          f.pos.addScaledVector(f.vel, dt);
        }

        // Las siluetas nunca se meten bajo el muelle ni en la tierra
        if (!wet(f.pos.x, f.pos.z)) {
          f.pos.copy(_prev);
          f.vel.multiplyScalar(-1);
          f.wanderT = 1;
        }
        const dc = Math.hypot(f.pos.x - center.x, f.pos.z - center.z);
        if (dc > areaRadius * 0.95) {
          _back.set(center.x - f.pos.x, 0, center.z - f.pos.z).normalize();
          f.vel.lerp(_back.multiplyScalar(1.7), blend(0.12, dt));
        }

        // Orientación suavizada y coleo articulado según velocidad e interés
        const speed = f.vel.length();
        const targetYaw = Math.atan2(-f.vel.z, f.vel.x);
        let dyaw = targetYaw - f.curYaw;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        f.curYaw += dyaw * blend(0.16, dt);

        f.swimPhase += dt * (4.2 + speed * 3.6 + (f.dart ? 10 : 0));
        const wagAmp = f.dart ? 0.56 : 0.18 + Math.min(0.28, speed * 0.08 + f.interest * 0.12);
        f.tailPivot.rotation.y = Math.sin(f.swimPhase) * wagAmp;

        // Telegrafiado visual sobre el agua: frío (curioso) → ámbar/magenta (acechando) → claro (embestida)
        if (f.dart) {
          f.telMat.color.copy(cDart);
          f.telMat.opacity = 0.88;
          f.telRing.scale.setScalar(1.0 + Math.sin(t * 28) * 0.16);
          f.bodyMat.opacity = isAbyss ? 0.94 : 0.86;
        } else if (f.interest > 0.22) {
          const hot = clamp((f.interest - 0.22) / 0.78, 0, 1);
          f.telMat.color.copy(cCool).lerp(cHot, ssSmooth(hot));
          f.telMat.opacity = 0.14 + hot * 0.54;
          f.telRing.scale.setScalar(0.82 + hot * 0.3 + Math.sin(t * (3 + hot * 8)) * 0.05);
          f.bodyMat.opacity = baseOp + hot * 0.16;
        } else {
          f.telMat.opacity = 0;
          f.bodyMat.opacity = baseOp;
        }

        f.mesh.position.set(f.pos.x, waveHeight(f.pos.x, f.pos.z, t) + 0.03, f.pos.z);
        f.mesh.rotation.y = f.curYaw;
        if (!f.dart) maxInterest = Math.max(maxInterest, f.interest);
      }

      ui.setPower(maxInterest);
      if (struckNow) doStrike();
      updateLureVisual(dt, t);
      updateCameraFollow(dt, 0);
      if (playT > MAX_PLAY && phase === 'play') cancel();
      return true;
    }

    if (phase === 'strike') {
      updateLureVisual(dt, t);
      updateCameraFollow(dt, 1.8);
      if (tPhase >= STRIKE_HOLD) {
        camGoal.copy(camera.position);
        quatTop.copy(camera.quaternion);
        phase = 'outro'; tPhase = 0;
        ui.bite(false);
        ui.setPower(null);
      }
      return true;
    }

    if (phase === 'outro') {
      const k = smooth(clamp(tPhase / OUTRO, 0, 1));
      if (isAbyss) trenchMat.opacity = 0.74 * (1 - k);
      camera.position.lerpVectors(camGoal, camStart, k);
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

function ssSmooth(t) { return t * t * (3 - 2 * t); }
~~~~

## src\fishing\tackle.js

~~~~js
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint } from '../geometry.js';

// ---------- Aparejo: caña, figuras de cada mecánica, sedal, anillo y trayectoria ----------
// Cada mecánica tiene su objeto visible: la bolla roja (bolla), la veleta de punta
// naranja (fondo) y los señuelos (señuelo): uno distinto por cebo, con forma y
// animación propias para que se lean bien en la vista cenital.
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
  [0x2a1a40, 0xe05fd0, 0x140e20, 0xa878ff],
  [0x0f1622, 0x5fd0ff, 0x1b0e28, 0xe05fd0],
];
// Carrete [cuerpo, detalle]
const REEL_STYLE = [
  [0x8a5a34, 0x5a3a22], [0xc8a040, 0x8a6a28], [0x2e343c, 0x101214],
  [0xa86a38, 0xe0a060], [0x9aa4ae, 0x4a525c], [0xffd54a, 0xc8382c],
  [0x3d2a5a, 0xe05fd0], [0x1b2840, 0x5fd0ff],
];
const LINE_COLOR = [0xd8d0a0, 0x6fd06a, 0xf4f8ff, 0x8fe8ff, 0xc0c8d0, 0xc090ff, 0x9b6ae8, 0xe05fd0];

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

// ---------- Señuelos: un modelo por cebo ----------
// Materiales propios para que cada uno se lea a su manera desde arriba.
const lureMetal = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 130, specular: 0xf0f8fc, side: THREE.DoubleSide });
const lureSoft = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x1e332c, side: THREE.DoubleSide });
const lureHard = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 85, specular: 0x8fa0ac, side: THREE.DoubleSide });
const lureGlowM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x2f5548, emissive: 0x6fe8b8, emissiveIntensity: 1.0, side: THREE.DoubleSide });
const lureSquidM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 65, specular: 0x6280a8, emissive: 0xa855ff, emissiveIntensity: 0.9, side: THREE.DoubleSide });
const lureAbyssCoreM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0xd8ecff, emissive: 0xe05fd0, emissiveIntensity: 1.15, side: THREE.DoubleSide });

// Cucharilla: hoja metálica alargada que gira sobre su eje y destella.
function buildSpoon() {
  const grp = new THREE.Group();
  const blade = new THREE.SphereGeometry(1, 20, 14);
  const bp = blade.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const cup = 0.12 * Math.cos(z * 1.5);
    bp.setXYZ(i, x * 0.44, y * 0.13 + cup * 0.5, z * 0.88);
  }
  blade.computeVertexNormals();
  const col = new Float32Array(bp.count * 3);
  const top = new THREE.Color(0xaeb9c4), belly = new THREE.Color(0xf4f8fb), flash = new THREE.Color(0xd8f4ff), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const k = THREE.MathUtils.smoothstep(bp.getY(i), -0.13, 0.16);
    tmp.copy(belly).lerp(top, k);
    if (Math.abs(bp.getX(i)) < 0.10) tmp.lerp(flash, 0.5);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  blade.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const bladeMesh = new THREE.Mesh(blade, lureMetal);
  grp.add(bladeMesh);
  // Bola roja y anzuelo trasero: no giran con la hoja
  const bead = paint(new THREE.SphereGeometry(0.07, 8, 6), 0xe84a3c);
  bead.translate(0, 0, -0.62);
  const hook = new THREE.TorusGeometry(0.10, 0.015, 6, 12, Math.PI * 1.4);
  hook.rotateX(Math.PI / 2);
  hook.translate(0, -0.05, -0.80);
  const acc = new THREE.Mesh(mergeGeometries([bead, paint(hook, 0x9aa4ac)], false), lureHard);
  grp.add(acc);
  grp.userData = { blade: bladeMesh };
  grp.scale.setScalar(0.72);
  return grp;
}

// Vinilo: pez blando con cola de pala que ondea al nadar.
function buildVinyl() {
  const grp = new THREE.Group();
  const body = new THREE.SphereGeometry(1, 18, 12);
  const bp = body.attributes.position;
  const col = new Float32Array(bp.count * 3);
  const back = new THREE.Color(0x2f7a5a), belly = new THREE.Color(0xd8f0e0), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i);
    const taper = z < 0 ? 1 + 0.5 * z : 1 - 0.25 * z * z;
    bp.setXYZ(i, x * 0.30 * taper, y * 0.24 * taper, z * 0.95);
    const k = THREE.MathUtils.smoothstep(y, -0.24, 0.24);
    tmp.copy(belly).lerp(back, k);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.computeVertexNormals();
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const e1 = paint(new THREE.SphereGeometry(0.045, 8, 6), 0x101418); e1.translate(0.20, 0.05, 0.70);
  const e2 = paint(new THREE.SphereGeometry(0.045, 8, 6), 0x101418); e2.translate(-0.20, 0.05, 0.70);
  const bodyMesh = new THREE.Mesh(mergeGeometries([body, e1, e2], false), lureSoft);
  grp.add(bodyMesh);
  // Cola de pala: pivota en su punto de unión para ondularse
  const tailGeo = new THREE.SphereGeometry(1, 10, 8);
  tailGeo.scale(0.05, 0.34, 0.30);
  tailGeo.translate(0, 0, -0.22);
  const tailMesh = new THREE.Mesh(paint(tailGeo, 0x2a6a4f), lureSoft);
  tailMesh.position.set(0, 0, -0.92);
  grp.add(tailMesh);
  grp.userData = { body: bodyMesh, tail: tailMesh };
  grp.scale.setScalar(0.70);
  return grp;
}

// Popper: cuerpo rechoncho de superficie con cara cóncava que escupe agua.
function buildPopper() {
  const grp = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.34, 0.20, 0.95, 18, 1);
  body.rotateX(Math.PI / 2);   // la cara ancha mira a +Z (morro)
  const bp = body.attributes.position;
  const col = new Float32Array(bp.count * 3);
  const head = new THREE.Color(0xe84a3c), tailc = new THREE.Color(0xf2c14e), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const k = THREE.MathUtils.smoothstep(bp.getZ(i), -0.3, 0.3);
    tmp.copy(tailc).lerp(head, k);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.computeVertexNormals();
  const face = new THREE.CircleGeometry(0.30, 18);
  face.translate(0, 0, 0.478);
  const hook = new THREE.TorusGeometry(0.09, 0.014, 6, 12, Math.PI * 1.3);
  hook.rotateX(Math.PI / 2);
  hook.translate(0, -0.04, -0.60);
  const mesh = new THREE.Mesh(mergeGeometries([body, paint(face, 0x7a1f18), paint(hook, 0x8a949c)], false), lureHard);
  grp.add(mesh);
  grp.userData = { body: mesh };
  grp.scale.setScalar(0.82);
  return grp;
}

// Luminoso: cápsula emisiva que pulsa en la oscuridad.
function buildGlow() {
  const grp = new THREE.Group();
  const body = new THREE.SphereGeometry(1, 18, 12);
  body.scale(0.30, 0.30, 0.72);
  const bp = body.attributes.position;
  const col = new Float32Array(bp.count * 3);
  const c1 = new THREE.Color(0x9fffe0), c2 = new THREE.Color(0x3ecfa0), tmp = new THREE.Color();
  for (let i = 0; i < bp.count; i++) {
    const k = THREE.MathUtils.smoothstep(bp.getZ(i), -0.72, 0.72);
    tmp.copy(c2).lerp(c1, k);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  body.setAttribute('color', new THREE.BufferAttribute(col, 3));
  body.computeVertexNormals();
  const mesh = new THREE.Mesh(body, lureGlowM);
  grp.add(mesh);
  grp.userData = { body: mesh };
  grp.scale.setScalar(0.78);
  return grp;
}

// Calamar bioluminiscente (El Abismo): manto afilado con aletas delta y tentáculos móviles.
function buildBioSquid() {
  const grp = new THREE.Group();
  const mantle = new THREE.SphereGeometry(1, 18, 12);
  const mp = mantle.attributes.position;
  const col = new Float32Array(mp.count * 3);
  const tipCol = new THREE.Color(0x6bf2ff), midCol = new THREE.Color(0xd864ff), tmp = new THREE.Color();
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), y = mp.getY(i), z = mp.getZ(i);
    const taper = z > 0 ? 1 - 0.54 * z * z : 1 - 0.14 * z * z;
    mp.setXYZ(i, x * 0.28 * taper, y * 0.21 * taper, z * 0.84);
    const k = THREE.MathUtils.smoothstep(z, -0.45, 0.85);
    tmp.copy(midCol).lerp(tipCol, k * 0.72);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  mantle.computeVertexNormals();
  mantle.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const fins = [-1, 1].map((side) => {
    const fin = new THREE.CylinderGeometry(0.01, 0.24, 0.44, 4);
    fin.rotateX(Math.PI / 2);
    fin.scale(1.25, 0.14, 1.0);
    fin.rotateY(side * 0.24);
    fin.translate(side * 0.18, 0.02, 0.42);
    return paint(fin, 0xb854ff);
  });
  const head = paint(new THREE.SphereGeometry(0.20, 12, 8), 0x8d45d8);
  head.translate(0, 0, -0.32);
  const eyeL = paint(new THREE.SphereGeometry(0.055, 8, 6), 0x8af8ff); eyeL.translate(0.16, 0.10, -0.26);
  const eyeR = paint(new THREE.SphereGeometry(0.055, 8, 6), 0x8af8ff); eyeR.translate(-0.16, 0.10, -0.26);

  const bodyMesh = new THREE.Mesh(mergeGeometries([mantle, ...fins, head, eyeL, eyeR], false), lureSquidM);
  grp.add(bodyMesh);

  // Corona de 6 tentáculos que ondean detrás de la cabeza
  const tParts = [];
  const specs = [
    [-0.14, 0.02, 0.66, -0.22, 0xb85cff],
    [-0.07, 0.04, 0.56, -0.10, 0x68f4ff],
    [0.0,   0.05, 0.62,  0.00, 0xd864ff],
    [0.07,  0.04, 0.56,  0.10, 0x68f4ff],
    [0.14,  0.02, 0.66,  0.22, 0xb85cff],
    [0.0,  -0.05, 0.52,  0.03, 0x9b52e8],
  ];
  for (const [tx, ty, len, ang, hex] of specs) {
    const t = new THREE.CylinderGeometry(0.034, 0.008, len, 6);
    t.rotateX(Math.PI / 2);
    t.translate(0, 0, -len * 0.5);
    t.rotateY(ang);
    t.translate(tx, ty, 0);
    tParts.push(paint(t, hex));
  }
  const tentMesh = new THREE.Mesh(mergeGeometries(tParts, false), lureSquidM);
  tentMesh.position.set(0, 0, -0.40);
  grp.add(tentMesh);

  grp.userData = { body: bodyMesh, tentacles: tentMesh };
  grp.scale.setScalar(0.76);
  return grp;
}

// Jig abisal (El Abismo): rombo metálico biselado con cristal superior luminiscente y faldón en abanico.
function buildAbyssalJig() {
  const grp = new THREE.Group();

  // Chasis metálico facetado en rombo/punta de lanza (cero silueta de pez)
  const headCone = new THREE.CylinderGeometry(0.02, 0.34, 0.52, 4);
  headCone.rotateX(Math.PI / 2);
  headCone.scale(1.15, 0.34, 1.0);
  headCone.translate(0, 0, 0.36);

  const tailCone = new THREE.CylinderGeometry(0.34, 0.05, 0.42, 4);
  tailCone.rotateX(Math.PI / 2);
  tailCone.scale(1.15, 0.34, 1.0);
  tailCone.translate(0, 0, -0.11);

  const wings = [-1, 1].map((side) => {
    const w = new THREE.CylinderGeometry(0.01, 0.16, 0.32, 4);
    w.rotateX(Math.PI / 2);
    w.scale(1.25, 0.16, 1.0);
    w.rotateY(side * 0.48);
    w.translate(side * 0.24, 0.01, 0.02);
    return paint(w, 0x6f98c4);
  });

  const noseRing = new THREE.TorusGeometry(0.06, 0.016, 6, 12);
  noseRing.rotateX(Math.PI / 2);
  noseRing.translate(0, 0, 0.64);

  const hook = new THREE.TorusGeometry(0.11, 0.016, 6, 12, Math.PI * 1.4);
  hook.rotateX(Math.PI / 2);
  hook.translate(0, -0.04, -0.46);

  const bodyMesh = new THREE.Mesh(
    mergeGeometries([
      paint(headCone, 0x8cb8e4),
      paint(tailCone, 0x4d739e),
      ...wings,
      paint(noseRing, 0xb8d8f4),
      paint(hook, 0xb4c2d0),
    ], false),
    lureMetal
  );
  grp.add(bodyMesh);

  // Cristal romboidal superior y collar luminoso (siempre visibles desde arriba)
  const gemF = new THREE.CylinderGeometry(0.01, 0.21, 0.34, 4);
  gemF.rotateX(Math.PI / 2);
  gemF.scale(1.0, 0.48, 1.0);
  gemF.translate(0, 0.12, 0.26);

  const gemB = new THREE.CylinderGeometry(0.21, 0.01, 0.28, 4);
  gemB.rotateX(Math.PI / 2);
  gemB.scale(1.0, 0.48, 1.0);
  gemB.translate(0, 0.12, -0.05);

  const collar = new THREE.TorusGeometry(0.13, 0.024, 6, 16);
  collar.translate(0, 0.04, -0.32);

  const coreMesh = new THREE.Mesh(
    mergeGeometries([
      paint(gemF, 0x68f4ff),
      paint(gemB, 0xf274ff),
      paint(collar, 0x6bf2ff),
    ], false),
    lureAbyssCoreM
  );
  grp.add(coreMesh);

  // Faldón luminoso en abanico que ondula detrás del collar
  const sParts = [];
  const streamers = [
    [-0.09, 0.02, -0.36, 0xd864ff],
    [-0.04, 0.04, -0.18, 0x68f4ff],
    [0.0,   0.05,  0.00, 0xf274ff],
    [0.04,  0.04,  0.18, 0x68f4ff],
    [0.09,  0.02,  0.36, 0xd864ff],
  ];
  for (const [sx, sy, ang, hex] of streamers) {
    const st = new THREE.CylinderGeometry(0.028, 0.007, 0.54, 6);
    st.rotateX(Math.PI / 2);
    st.translate(0, 0, -0.27);
    st.rotateY(ang);
    st.translate(sx, sy, 0);
    sParts.push(paint(st, hex));
  }
  const skirtMesh = new THREE.Mesh(mergeGeometries(sParts, false), lureSquidM);
  skirtMesh.position.set(0, 0, -0.34);
  grp.add(skirtMesh);

  grp.userData = { body: bodyMesh, core: coreMesh, skirt: skirtMesh };
  grp.scale.setScalar(0.92);
  return grp;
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
    const lv = THREE.MathUtils.clamp(gear.rod, 1, ROD_STYLE.length);
    const rv = THREE.MathUtils.clamp(gear.reel, 1, REEL_STYLE.length);
    const lineIdx = THREE.MathUtils.clamp(gear.line, 1, LINE_COLOR.length) - 1;
    const [blank, wrap, grip, metal] = ROD_STYLE[lv - 1];
    const [main, detail] = REEL_STYLE[rv - 1];
    const lineHex = LINE_COLOR[lineIdx];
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
    if (rv === 3 || rv === 5 || rv >= 7) torus(f, R, 0.008, detail, 0.02, 0, 0, 0, Math.PI / 2);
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
    lantern.visible = lv >= 6;
    lantern.material.color.setHex(lv >= 8 ? 0x5fd0ff : lv === 7 ? 0xe05fd0 : 0xffe08a);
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

  // ---------- Señuelos (mecánica señuelo): uno por cebo ----------
  // Grupo contenedor: la vista cenital elige cuál mostrar según el cebo activo.
  const lure = new THREE.Group();
  lure.rotation.order = 'YXZ';
  const lures = {
    cucharilla: buildSpoon(),
    vinilo: buildVinyl(),
    popper: buildPopper(),
    luminoso: buildGlow(),
    calamar_lum: buildBioSquid(),
    jig_abisal: buildAbyssalJig(),
  };
  for (const k of Object.keys(lures)) {
    lures[k].visible = false;
    lure.add(lures[k]);
  }
  lure.visible = false;
  scene.add(lure);

  function setLure(baitId) {
    const key = lures[baitId] ? baitId : 'cucharilla';
    for (const [k, g] of Object.entries(lures)) g.visible = (k === key);
    return key;
  }
  setLure('cucharilla');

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
    lineMat.color.set(LINE_COLOR[THREE.MathUtils.clamp(gear.line, 1, LINE_COLOR.length) - 1]);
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

  return { rod, tip, bobber, quill, lure, lures, setLure, line, ring, dots, dotArr, dotGeo, updateLine };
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
        if (app.spot === 'boat' || app.spot === 'abyss') app.standBoat(); else app.standUp();
        return;
      }
      if (app.mode === 'sail') {
        if (app.boat.nearAbyss?.() || app.boat.nearCircle()) app.sitBoat();
        else if (app.boat.nearMooring()) app.disembarkBoat();
        else {
          app.audio.play('deny');
          app.ui.toast(
            app.game.abyssUnlocked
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
    if (!app.cinema.busy && (app.mode === 'sail' || (app.mode === 'fish' && (app.spot === 'boat' || app.spot === 'abyss')))) {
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

    // Transición suave de atmósfera y sonido al cruzar el Gran Arco hacia El Abismo
    const camZ = app.stage.camera.position.z;
    const abyssMix = app.started ? 1 - THREE.MathUtils.smoothstep(camZ, -128, -88) : 0;
    app.daynight.setAbyss(abyssMix);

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
        if (app.boat.nearAbyss?.()) app.ui.setPrompt('Pescar aquí · El Abismo');
        else if (app.boat.nearCircle()) app.ui.setPrompt('Pescar aquí · Mar Abierto');
        else if (app.boat.nearMooring()) app.ui.setPrompt('Bajar al muelle');
        else app.ui.setPrompt(null);
      } else if (app.mode === 'fish') {
        app.ui.setPrompt(app.fishing.state === 'idle'
          ? ((app.spot === 'boat' || app.spot === 'abyss') ? 'Dejar de pescar · volver al timón' : 'Levantarte de la silla')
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
      const nav = app.boat.navInfo?.() ?? {
        target: 'sea',
        label: '🌊 Mar Abierto',
        dist: app.boat.distToCircle(),
        bearing: app.boat.bearingToCircle(),
      };
      app.ui.setSail({
        target: nav.target,
        label: nav.label,
        canSwitch: !!app.game.abyssUnlocked,
        speed: app.boat.speed,
        circle: nav.dist,
        pier: app.boat.distToPier(),
        bearing: nav.bearing,
        hint: app.boat.nearAbyss?.() ? 'E · Pescar · El Abismo'
          : app.boat.nearCircle() ? 'E · Pescar · Mar Abierto'
            : app.boat.nearMooring() ? 'E · Bajar al muelle'
              : app.boat.bumped ? '⚠ No te salgas del canal' : 'L · Foco de proa',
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
    app.lamp?.update(dt, t, app.daynight.night);
    app.audio.update(dt, t);
    app.music.update(dt);
    app.ui.setTime(app.daynight.hour, app.game.day, app.daynight.night);
    ambTimer += dt;
    if (ambTimer >= 0.5) {
      ambTimer = 0;
      app.audio.setNight(app.daynight.night);
      app.audio.setAbyss(abyssMix);
    }
    gullTimer -= dt;
    if (gullTimer <= 0) {
      gullTimer = 8 + Math.random() * 10;
      if (app.started && app.daynight.night < 0.4 && abyssMix < 0.35) app.audio.gull();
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

const WALK_HINT = 'WASD moverte · Shift correr · E interactuar · G guía · L lámpara · Esc cursor · M menú';
const sailHint = (abyssUnlocked) => abyssUnlocked
  ? 'W/S remar · A/D girar · Tab destino · L lámpara · E pescar o bajar'
  : 'W/S remar · A/D girar · sigue las linternas · L lámpara · E pescar o bajar';

// ---------- Sentarse, levantarse, navegar y dormir ----------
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
    app.boat.setAbyssUnlocked?.(app.game.abyssUnlocked);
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
        app.ui.setHint(sailHint(app.game.abyssUnlocked), 'normal');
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

  // Fondear: detecta si estás en Mar Abierto ('boat') o en El Abismo ('abyss')
  function sitBoat() {
    const inAbyss = app.game.abyssUnlocked && !!app.boat.nearAbyss?.();
    const inSea = app.boat.nearCircle();
    if (app.mode !== 'sail' || (!inAbyss && !inSea)) return;
    const target = inAbyss ? 'abyss' : 'boat';
    app.mode = 'sitBoat';
    app.spot = target;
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
        app.boat.anchor(target);
        app.boat.freeze(false);
        app.audio.play('splash');
        seatCamera();
      },
      onDone: () => {
        app.mode = 'fish';
        const q = seatCamera();
        app.fishing.enter({ yaw: q.yaw, pitch: q.pitch });
        app.ui.setMode('fish');
        app.ui.toast(
          target === 'abyss'
            ? 'El Abismo: hasta 38 m · equipo Nv 7–8 y cebos abisales en la tienda (T)'
            : 'Mar Abierto: hasta 34 m de lance y peces que no se acercan a la orilla',
          'warn'
        );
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
      pos: { x: p.x, y: p.y, z: p.z }, pitch: p.pitch, yaw: p.yaw,
      dur: 1.5, lift: 0.22,
      onDone: () => {
        app.boat.freeze(false);
        app.boat.board();
        app.mode = 'sail';
        app.ui.setMode('sail');
        app.ui.setHint(sailHint(app.game.abyssUnlocked), 'normal');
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
    let boatNow = false;
    let abyssNow = false;
    app.cinema.fade({
      onBlack: () => {
        app.game.day++;
        app.daynight.setHour(WORLD.dawn);
        app.audio.play('sleep');
        if (app.game.shoreDone && !app.game.boatUnlocked) {
          app.game.boatUnlocked = true;
          app.boat.setUnlocked(true);
          app.boat.moor();
          boatNow = true;
        } else if (app.game.boatUnlocked && app.game.seaDone && !app.game.abyssUnlocked) {
          app.game.abyssUnlocked = true;
          app.boat.setAbyssUnlocked?.(true);
          abyssNow = true;
        }
      },
      onDone: () => {
        app.mode = 'walk';
        app.ui.setMode('walk');
        app.ui.setResume(true);
        app.syncHud();
        app.saveNow();
        if (boatNow) {
          app.audio.play('unlock');
          app.ui.toast('🚤 ¡La barca del farero es tuya! Está amarrada al muelle: súbete con E', 'warn');
        } else if (abyssNow) {
          app.audio.play('unlock');
          app.ui.toast('🕳 ¡El Abismo se ha abierto! Más allá del arco esperan equipo Nv 7–8 y cebos abisales (Tab en la barca)', 'warn');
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
  RODS, REELS, LINES, SPECIES, SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES, AVAILABLE_SPECIES,
  NEW_SPECIES_BONUS, MAR_TIER, ABYSS_TIER, speciesZone, isAvailable,
} from '../config.js';

// ---------- Monedas, capturas y HUD ----------
export function createProgress(app) {
  const zoneCount = (zone) => SPECIES.filter(
    (s) => !s.legend && speciesZone(s) === zone && app.game.collection.has(s.id)
  ).length;
  const registered = () => SPECIES.filter((s) => isAvailable(s) && app.game.collection.has(s.id)).length;

  function walkObjective() {
    const g = app.game;
    if (g.allDone) return '🏁 <b>59/59 completado.</b> El Rey de la Marea despertará en la próxima actualización.';
    if (g.abyssUnlocked) {
      return `🕳 Sube a la barca con <b>E</b> y sigue más allá del arco hasta <b>El Abismo</b> (${zoneCount('abismo')}/${ABYSS_SPECIES}).`;
    }
    if (g.seaDone) return '🌙 Has vaciado el Mar Abierto. <b>Duerme en la choza de noche</b>: el farero conoce la fosa negra.';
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
    if (app.game.abyssUnlocked) {
      return '🚤 <b>Tab</b> cambia el destino de la brújula · llega a la zona y pulsa <b>E</b> para pescar.';
    }
    return '🚤 Sigue las <b>linternas</b>. Llega a la zona de pesca, en la ensenada del arco, y pulsa <b>E</b>.';
  }

  function syncHud() {
    app.ui.setCoins(app.game.coins);
    app.ui.setStats(app.game.catches, registered());
    app.ui.setGear(app.getGear());
    if (app.mode === 'fish') {
      app.ui.setZoneProgress(zoneCount('orilla'), zoneCount('medio'), zoneCount('abismo'), app.game, app.spot);
    } else if (app.mode === 'sail') {
      app.ui.setObjective(sailObjective());
    } else {
      app.ui.setObjective(walkObjective());
    }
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
      if (next.level >= ABYSS_TIER && !app.game.abyssUnlocked) continue;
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
      app.ui.notice('🌊 ¡Mar Abierto completado! Vuelve a la choza y duerme de noche: se abrirá El Abismo');
    }
    if (!app.game.abyssDone && zoneCount('abismo') >= ABYSS_SPECIES) {
      app.game.abyssDone = true;
      app.audio.play('unlock');
      app.ui.notice('🕳 ¡El Abismo completado! El fondo negro ya guarda muy pocos secretos');
    }
    if (!app.game.allDone && registered() >= AVAILABLE_SPECIES) {
      app.game.allDone = true;
      app.audio.play('victory');
      app.ui.notice('🏁 ¡59/59 especies! El Rey de la Marea despertará en la próxima actualización');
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
    app.loading = true;
    const g = app.game;
    g.coins = d.coins; g.catches = d.catches;
    g.rod = d.rod; g.reel = d.reel; g.line = d.line; g.bait = d.bait;
    g.day = d.day; g.playtime = d.playtime; g.earned = d.earned;
    g.best = d.best; g.completed = d.completed; g.rey = d.rey;
    g.boatUnlocked = d.boatUnlocked; g.shoreDone = d.shoreDone;
    g.seaDone = d.seaDone; g.abyssUnlocked = d.abyssUnlocked;
    g.abyssDone = d.abyssDone; g.allDone = d.allDone;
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
    app.boat.setAbyssUnlocked?.(g.abyssUnlocked);
    app.boat.moor();
    if (d.seated && d.spot === 'abyss' && g.abyssUnlocked) enterBoatSeat('abyss');
    else if (d.seated && d.spot === 'boat' && g.boatUnlocked) enterBoatSeat('boat');
    else if (d.seated) enterChair();
    else if (d.sailing && g.boatUnlocked) enterSail(d);
    else {
      app.mode = 'walk';
      app.spot = 'chair';
      app.fishing.exit();
      app.player.setPose(d.player.x, d.player.y, d.player.z, d.player.yaw, d.player.pitch);
      app.ui.setMode('walk');
      app.ui.setHint('WASD moverte · Shift correr · E interactuar · G guía · L lámpara · Esc cursor · M menú', 'walk');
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
    g.boatUnlocked = false; g.shoreDone = false; g.seaDone = false;
    g.abyssUnlocked = false; g.abyssDone = false; g.allDone = false;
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
    app.boat.setAbyssUnlocked?.(false);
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
    app.ui.setHint('WASD moverte · Shift correr · E interactuar · G guía · L lámpara · Esc cursor · M menú', 'walk');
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
    reel: 1,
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
    abyssUnlocked: false,
    abyssDone: false,
    allDone: false,
    lastCatchId: null,
  };
  const app = {
    game,
    mode: 'walk',
    spot: 'chair',
    started: false,
    loading: false,
    lampOn: false,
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
  app.currentZone = () => zoneById(
    app.spot === 'abyss' ? 'abismo' : app.spot === 'boat' ? 'medio' : 'orilla'
  );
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
import { createTerrain, groundAt, surfaceAt, CAMPFIRE } from './island/terrain.js';
import { createHut } from './island/hut.js';
import { createProps } from './island/props.js';
import { createVegetation } from './island/vegetation.js';

// ---------- La isla ----------
// Un mapa ÚNICO: nada de semillas variables. La altura del terreno sale de constantes,
// así que es idéntica para todo el mundo y en toda partida. La misma función
// analítica que dibuja el terreno sirve de colisión: los pies pisan lo que se ve.
// Todo lo estático se fusiona en UNA malla con colores en los vértices.

// Chispas de la hoguera y luciérnagas nocturnas en un solo draw call
function createAtmospherePoints(scene) {
  const SPARKS = 14;
  const FIREFLIES = 24;
  const total = SPARKS + FIREFLIES;
  const pos = new Float32Array(total * 3);
  const kind = new Float32Array(total);
  const phase = new Float32Array(total);
  const speed = new Float32Array(total);
  const radius = new Float32Array(total);

  let s = 918273;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };

  const fireY = groundAt(CAMPFIRE.x, CAMPFIRE.z) + 0.35;
  for (let i = 0; i < SPARKS; i++) {
    pos[i * 3] = CAMPFIRE.x;
    pos[i * 3 + 1] = fireY;
    pos[i * 3 + 2] = CAMPFIRE.z;
    kind[i] = 0;
    phase[i] = rnd();
    speed[i] = 0.28 + rnd() * 0.24;
    radius[i] = 0.14 + rnd() * 0.26;
  }

  for (let i = SPARKS; i < total; i++) {
    const x = -16 + rnd() * 30;
    const z = 16 + rnd() * 20;
    const g = groundAt(x, z);
    pos[i * 3] = x;
    pos[i * 3 + 1] = Math.max(g, 0.7) + 0.8 + rnd() * 1.4;
    pos[i * 3 + 2] = z;
    kind[i] = 1;
    phase[i] = rnd() * 6.283;
    speed[i] = 0.35 + rnd() * 0.55;
    radius[i] = 0.65 + rnd() * 1.1;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geo.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1));

  const uniforms = { uTime: { value: 0 }, uNight: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute float aKind, aPhase, aSpeed, aRadius;
      uniform float uTime, uNight;
      varying float vAlpha;
      varying float vKind;
      void main() {
        vec3 p = position;
        vKind = aKind;
        if (aKind < 0.5) {
          float life = fract(uTime * aSpeed + aPhase);
          float ang = aPhase * 6.283 + life * 7.0 + uTime * 0.8;
          p.x += cos(ang) * aRadius * (0.4 + life * 1.4) + life * 0.35;
          p.z += sin(ang) * aRadius * (0.4 + life * 1.4);
          p.y += life * 2.25;
          vAlpha = sin(life * 3.14159) * (0.55 + 0.45 * uNight);
        } else {
          p.x += sin(uTime * aSpeed * 0.6 + aPhase) * aRadius;
          p.z += cos(uTime * aSpeed * 0.5 + aPhase * 1.3) * aRadius;
          p.y += sin(uTime * aSpeed * 0.9 + aPhase * 0.7) * 0.35;
          float blink = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.2 + aSpeed) + aPhase * 2.0), 2.0);
          vAlpha = smoothstep(0.08, 0.55, uNight) * blink;
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        float dist = max(-mv.z, 0.1);
        float baseSize = aKind < 0.5 ? 28.0 : 34.0;
        gl_PointSize = clamp(baseSize / dist, 1.6, 9.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying float vAlpha;
      varying float vKind;
      void main() {
        if (vAlpha <= 0.004) discard;
        float d = length(gl_PointCoord - 0.5);
        float soft = smoothstep(0.5, 0.05, d);
        vec3 col = vKind < 0.5 ? vec3(1.0, 0.58, 0.16) : vec3(0.88, 1.0, 0.45);
        gl_FragColor = vec4(col * soft * vAlpha, soft * vAlpha);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  scene.add(points);
  return uniforms;
}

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

  createTerrain(scene);
  const { windowMat, lanternMat, hutLight } = createHut(scene, ctx);
  const { chairRod, pathLampMat, campfireLight, flameGroup, emberMat, smokeOrigins } = createProps(scene, ctx);
  createVegetation(ctx);

  // OPTIMIZACIÓN: Phong mate en vez de Standard para toda la isla fusionada.
  const staticMesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  scene.add(staticMesh);

  // Color 0x081420 requerido por scene/detail.js para ocultar sombras falsas cuando hay sombra real
  const shadowMesh = new THREE.Mesh(
    mergeGeometries(shadows, false),
    new THREE.MeshBasicMaterial({ color: 0x081420, transparent: true, opacity: 0.24, depthWrite: false })
  );
  shadowMesh.renderOrder = 1;
  scene.add(shadowMesh);

  // ---------- Humo suave de la chimenea y la hoguera ----------
  const smokeGeo = new THREE.CircleGeometry(0.32, 8);
  const smokePuffs = [];
  for (const origin of smokeOrigins) {
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xd8dde4,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.renderOrder = 3;
      scene.add(mesh);
      smokePuffs.push({ mesh, mat, origin, offset: i / 3 });
    }
  }

  const atmosUniforms = createAtmospherePoints(scene);

  // ---------- Baliza de la silla ----------
  // Un halo dorado que flota sobre la silla SOLO mientras caminas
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
      const fireFlick = 1 + Math.sin(t * 11.7) * 0.14 + Math.sin(t * 23.1) * 0.06;

      windowMat.emissiveIntensity = lamp * 0.55 * flicker;
      lanternMat.emissiveIntensity = lamp * 0.9 * flicker;
      pathLampMat.emissiveIntensity = lamp * 0.85 * flicker;
      hutLight.intensity = (0.12 + night * 1.5) * flicker;

      // animación de la hoguera
      emberMat.emissiveIntensity = (0.95 + night * 1.1) * fireFlick;
      campfireLight.intensity = (0.45 + night * 2.4) * fireFlick;
      flameGroup.scale.set(
        0.92 + Math.sin(t * 10.3) * 0.08,
        0.88 + Math.sin(t * 13.7) * 0.18 + Math.sin(t * 29.0) * 0.06,
        0.92 + Math.cos(t * 9.4) * 0.08
      );
      flameGroup.rotation.y = Math.sin(t * 2.1) * 0.25;

      // humo ascendente con deriva de brisa
      for (const s of smokePuffs) {
        const life = (t * 0.18 + s.origin.phase + s.offset) % 1;
        const sc = s.origin.scale * (0.55 + life * 1.9);
        s.mesh.position.set(
          s.origin.x + life * 1.35 + Math.sin(t * 0.9 + s.offset * 6.0) * 0.18,
          s.origin.y + life * 2.8,
          s.origin.z + life * 0.45 + Math.cos(t * 0.7 + s.offset * 5.0) * 0.12
        );
        s.mesh.scale.set(sc, sc, sc);
        s.mesh.lookAt(camera.position);
        s.mat.opacity = Math.sin(life * Math.PI) * (0.18 - night * 0.05);
      }

      atmosUniforms.uTime.value = t;
      atmosUniforms.uNight.value = night;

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
  // estantería, cofre y alfombra (sin verde puro para que no se meza con el viento)
  for (const h of [1.45, 1.95]) box(parts, 0.26, 0.05, 1.3, WOOD, 0.28, floor + h, 24.0);
  [0xa05038, 0x3a6a8a, 0xd8b84a, 0x4a6b6a, 0x8a4a6a].forEach((hex, i) => {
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
import { PIER, CAMPFIRE, MIRADOR, WOOD, WOOD_D, POST, groundAt } from './terrain.js';

const IRON = 0x34383d;
const STONE = 0x6e6862;
const STONE_D = 0x525052;
const ROPE = 0xb9a072;
const NET = 0x4b6a6c;    // azul-verdoso apagado: no se mueve con el viento
const CORK = 0xc2935c;
const GOLD = 0xd8b84a;
const POT = 0x9e5238;
const BUOY_W = 0xe8e0cf;
const BUOY_R = 0xb84634;
const TACKLE = 0x3f6478;
const ASH = 0x383532;
const CHAR = 0x2d2825;

// Caja rotada sobre el eje Y y posicionada en el mundo
function rBox(parts, w, h, d, hex, x, y, z, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

// Cilindro inclinado/orientado en el mundo
function rCyl(parts, rT, rB, h, hex, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rT, rB, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

// Cuerda combada entre dos puntos con TubeGeometry
function saggingRope(parts, a, b, sag, radius = 0.022) {
  const mid = new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2);
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(a[0], a[1], a[2]),
    mid,
    new THREE.Vector3(b[0], b[1], b[2])
  );
  const g = new THREE.TubeGeometry(curve, 10, radius, 5, false);
  parts.push(paint(g, ROPE));
}

// Farol de poste con brazo de madera, caperuza y cristal emisivo compartido
function hangingLantern(parts, lampParts, circles, addShadow, x, z, armDirYaw, addCircle = true) {
  const g = groundAt(x, z);
  const dx = Math.cos(armDirYaw), dz = -Math.sin(armDirYaw);
  const postH = 2.08;
  cyl(parts, 0.04, 0.055, postH + 0.14, POST, x, g + postH / 2 - 0.07, z, 6);
  // pequeña base de piedra
  cyl(parts, 0.11, 0.14, 0.12, STONE, x, g + 0.04, z, 6);
  // brazo horizontal y escuadra
  rBox(parts, 0.48, 0.055, 0.055, WOOD_D, x + dx * 0.2, g + postH - 0.1, z + dz * 0.2, armDirYaw);
  rBox(parts, 0.34, 0.04, 0.04, POST, x + dx * 0.13, g + postH - 0.24, z + dz * 0.13, armDirYaw, 0, Math.PI / 4);
  // punto de colgado
  const hx = x + dx * 0.38, hz = z + dz * 0.38;
  const hy = g + postH - 0.30;
  cyl(parts, 0.012, 0.012, 0.18, IRON, hx, hy + 0.09, hz, 4);
  // caperuza y base metálica
  const cap = new THREE.ConeGeometry(0.14, 0.1, 4);
  cap.rotateY(Math.PI / 4);
  cap.translate(hx, hy + 0.04, hz);
  parts.push(paint(cap, IRON));
  box(parts, 0.17, 0.03, 0.17, IRON, hx, hy - 0.16, hz);
  // cristal emisivo (se fusiona aparte con pathLampMat)
  const glass = new THREE.BoxGeometry(0.12, 0.16, 0.12);
  glass.translate(hx, hy - 0.065, hz);
  lampParts.push(paint(glass, 0xffd28a));

  if (addCircle) circles.push({ x, z, r: 0.14 });
  addShadow(x, z, 0.32);
}

// Banco de madera con listones y respaldo orientado hacia (lookX, lookZ)
function woodenBench(parts, circles, addShadow, x, z, lookX, lookZ, width = 1.45) {
  const g = groundAt(x, z);
  const yaw = Math.atan2(x - lookX, z - lookZ);
  const cos = Math.cos(yaw), sin = Math.sin(yaw);
  const at = (lx, ly, lz) => [x + cos * lx + sin * lz, g + ly, z - sin * lx + cos * lz];

  // asiento de tres listones
  for (const lz of [-0.14, 0.0, 0.14]) {
    const p = at(0, 0.44, lz);
    rBox(parts, width, 0.055, 0.11, lz === 0 ? WOOD_D : WOOD, p[0], p[1], p[2], yaw);
  }
  // patas y traviesas laterales
  for (const sx of [-width * 0.38, width * 0.38]) {
    for (const sz of [-0.17, 0.17]) {
      const p = at(sx, 0.21, sz);
      rBox(parts, 0.075, 0.46, 0.075, POST, p[0], p[1], p[2], yaw);
    }
    const postB = at(sx, 0.62, 0.2);
    rBox(parts, 0.07, 0.56, 0.065, POST, postB[0], postB[1], postB[2], yaw, -0.14);
  }
  // listones del respaldo
  for (const ly of [0.68, 0.84]) {
    const p = at(0, ly, 0.23);
    rBox(parts, width, 0.085, 0.045, ly > 0.75 ? WOOD : WOOD_D, p[0], p[1], p[2], yaw, -0.14);
  }
  circles.push({ x, z, r: width * 0.45 });
  addShadow(x, z, width * 0.52);
}

// ---------- Silla, muelle, senderos, hoguera, zona de trabajo y mirador ----------
export function createProps(scene, { parts, circles, boxes, addShadow }) {
  const lampParts = [];

  // ---------- 1. El muelle: silla, cubo, aparejos, salvavidas y barandillas ----------
  const seat = WORLD.seat;
  box(parts, 0.52, 0.06, 0.48, WOOD, seat.x, 1.06, seat.z);
  for (const [dx, dz] of [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]]) {
    box(parts, 0.055, 0.46, 0.055, POST, seat.x + dx, 0.83, seat.z + dz);
  }
  // respaldo de listones y reposabrazos
  for (const dx of [-0.21, 0.21]) {
    box(parts, 0.05, 0.56, 0.05, POST, seat.x + dx, 1.35, seat.z + 0.23);
    box(parts, 0.055, 0.045, 0.42, WOOD_D, seat.x + dx, 1.24, seat.z + 0.02);
    box(parts, 0.04, 0.20, 0.04, POST, seat.x + dx, 1.15, seat.z - 0.16);
  }
  box(parts, 0.50, 0.12, 0.045, WOOD, seat.x, 1.26, seat.z + 0.25);
  box(parts, 0.50, 0.12, 0.045, WOOD_D, seat.x, 1.42, seat.z + 0.25);
  box(parts, 0.50, 0.10, 0.045, WOOD, seat.x, 1.56, seat.z + 0.25);
  circles.push({ x: seat.x, z: seat.z, r: 0.36 });
  addShadow(seat.x, seat.z, 0.45);

  // cubo con aros metálicos
  cyl(parts, 0.145, 0.11, 0.22, 0x3a6a7a, 1.02, PIER.deck + 0.11, 9.85, 10);
  cyl(parts, 0.148, 0.148, 0.022, IRON, 1.02, PIER.deck + 0.18, 9.85, 10);
  cyl(parts, 0.125, 0.125, 0.02, IRON, 1.02, PIER.deck + 0.05, 9.85, 10);
  circles.push({ x: 1.02, z: 9.85, r: 0.16 });

  // caja de aparejos en el lado opuesto del muelle (sin solapar los bultos de world.js)
  box(parts, 0.38, 0.20, 0.24, TACKLE, -0.84, PIER.deck + 0.10, 9.55);
  box(parts, 0.40, 0.055, 0.26, WOOD_D, -0.84, PIER.deck + 0.22, 9.55);
  box(parts, 0.12, 0.04, 0.04, IRON, -0.84, PIER.deck + 0.27, 9.55);

  // bolardo de amarre con cuerda enrollada junto al borde este (altura de la barandilla)
  cyl(parts, 0.095, 0.105, 0.56, POST, 1.24, PIER.deck + 0.28, 6.85, 8);
  const coil = new THREE.TorusGeometry(0.11, 0.026, 6, 12);
  coil.rotateX(Math.PI / 2);
  coil.translate(1.24, PIER.deck + 0.40, 6.85);
  parts.push(paint(coil, ROPE));
  const coil2 = new THREE.TorusGeometry(0.11, 0.026, 6, 12);
  coil2.rotateX(Math.PI / 2);
  coil2.translate(1.24, PIER.deck + 0.45, 6.85);
  parts.push(paint(coil2, ROPE));

  // salvavidas decorativo en el exterior del muelle (no estorba al caminar)
  const buoy = new THREE.TorusGeometry(0.24, 0.068, 8, 16);
  buoy.rotateY(Math.PI / 2);
  buoy.translate(-1.37, 0.90, 5.45);
  parts.push(paint(buoy, BUOY_W));
  for (let b = 0; b < 4; b++) {
    const ang = b * Math.PI / 2;
    const band = new THREE.BoxGeometry(0.15, 0.08, 0.09);
    band.rotateX(ang);
    band.translate(-1.37, 0.90 + Math.sin(ang) * 0.24, 5.45 + Math.cos(ang) * 0.24);
    parts.push(paint(band, BUOY_R));
  }

  // escalón de transición entre el muelle y el sendero de tierra
  box(parts, 1.85, 0.08, 0.46, WOOD_D, 0, PIER.deck - 0.03, 13.78);

  // barandillas con colisión exacta (mismas cajas que antes)
  for (const s of [-1, 1]) {
    box(parts, 0.07, 0.055, 9.25, WOOD_D, s * 1.27, 1.04, 8.9);
    for (const z of [4.5, 6.7, 8.9, 11.1, 13.3]) {
      box(parts, 0.06, 0.46, 0.06, POST, s * 1.27, 0.83, z);
      box(parts, 0.085, 0.04, 0.085, WOOD, s * 1.27, 1.08, z);
    }
    boxes.push({ x0: s * 1.27 - 0.05, z0: 4.3, x1: s * 1.27 + 0.05, z1: 13.55 });
  }
  box(parts, 2.62, 0.055, 0.07, WOOD_D, 0, 1.04, 4.24);
  boxes.push({ x0: -1.32, z0: 4.16, x1: 1.32, z1: 4.3 });

  // caña apoyada en la silla: desaparece cuando te sientas (la has cogido)
  const rodParts = [];
  const shaft = new THREE.CylinderGeometry(0.012, 0.026, 1.45, 6);
  shaft.rotateZ(0.32); shaft.rotateX(-0.18);
  shaft.translate(seat.x + 0.33, 1.42, seat.z + 0.3);
  rodParts.push(paint(shaft, 0x8a5a3a));
  const grip = new THREE.CylinderGeometry(0.032, 0.032, 0.3, 6);
  grip.rotateZ(0.32); grip.rotateX(-0.18);
  grip.translate(seat.x + 0.11, 0.78, seat.z + 0.24);
  rodParts.push(paint(grip, 0x2a2018));
  const chairRod = new THREE.Mesh(mergeGeometries(rodParts, false), new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(chairRod);

  // ---------- 2. Losas del sendero y borde de postes con cuerda ----------
  const mainStones = [
    [3.05, 19.3, 0.34, 0.24, 0.1], [2.65, 18.6, 0.28, 0.22, -0.25],
    [2.15, 17.85, 0.33, 0.25, 0.35], [1.62, 17.0, 0.29, 0.21, -0.15],
    [1.12, 16.25, 0.36, 0.25, 0.22], [0.72, 15.4, 0.27, 0.22, -0.4],
    [0.34, 14.65, 0.32, 0.24, 0.15], [0.12, 14.08, 0.30, 0.22, 0.05],
  ];
  for (const [sx, sz, rx, rz, rot] of mainStones) {
    const sy = groundAt(sx, sz);
    const st = new THREE.CylinderGeometry(rx, rx * 1.08, 0.075, 7);
    st.scale(1, 1, rz / rx);
    st.rotateY(rot);
    st.translate(sx, sy + 0.012, sz);
    parts.push(paint(st, rot > 0 ? STONE : 0x807970));
  }

  // losas sueltas marcando el camino hacia la hoguera y el mirador
  const sideStones = [
    [0.6, 17.65], [-0.45, 17.6], [-1.55, 17.65], [-2.75, 17.72],
    [-6.6, 19.1], [-7.9, 20.1], [-9.2, 21.3], [-10.35, 22.6], [-11.3, 23.6],
  ];
  sideStones.forEach(([sx, sz], i) => {
    const sy = groundAt(sx, sz);
    const st = new THREE.CylinderGeometry(0.24 + (i % 2) * 0.04, 0.27, 0.07, 6);
    st.rotateY(i * 0.9);
    st.translate(sx, sy + 0.01, sz);
    parts.push(paint(st, i % 2 ? 0x7b756c : STONE));
  });

  // borde de postes bajos con cuerda combada (deja libre el paso hacia la hoguera)
  const ropeRun = (pts) => {
    const tops = [];
    for (const [px, pz] of pts) {
      const py = groundAt(px, pz);
      cyl(parts, 0.05, 0.062, 0.72, POST, px, py + 0.3, pz, 6);
      cyl(parts, 0.06, 0.055, 0.06, WOOD_D, px, py + 0.67, pz, 6);
      tops.push([px, py + 0.54, pz]);
      circles.push({ x: px, z: pz, r: 0.10 });
    }
    for (let i = 0; i < tops.length - 1; i++) {
      saggingRope(parts, tops[i], tops[i + 1], 0.14);
    }
  };
  ropeRun([[4.15, 19.6], [3.1, 17.6], [2.05, 15.7], [1.35, 14.0]]);
  ropeRun([[-0.7, 15.9], [-1.15, 14.1]]);

  // ---------- 3. Cartel doble y 4 faroles cálidos ----------
  const sx = 1.85, sz = 15.6;
  const signG = groundAt(sx, sz);
  cyl(parts, 0.045, 0.058, 1.32, POST, sx, signG + 0.64, sz, 6);
  cyl(parts, 0.12, 0.15, 0.12, STONE, sx, signG + 0.04, sz, 6);
  // tablilla principal apuntando al muelle y al mar
  rBox(parts, 0.56, 0.19, 0.045, WOOD, sx, signG + 1.12, sz, 0.08);
  const arrow1 = new THREE.ConeGeometry(0.095, 0.24, 4);
  arrow1.rotateX(-Math.PI / 2);
  arrow1.translate(sx, signG + 1.12, sz - 0.18);
  parts.push(paint(arrow1, GOLD));
  // tablilla secundaria apuntando hacia la hoguera / mirador
  rBox(parts, 0.48, 0.16, 0.045, WOOD_D, sx - 0.14, signG + 0.88, sz, 0.18);
  const arrow2 = new THREE.ConeGeometry(0.075, 0.2, 4);
  arrow2.rotateZ(Math.PI / 2);
  arrow2.translate(sx - 0.46, signG + 0.88, sz + 0.06);
  parts.push(paint(arrow2, GOLD));
  circles.push({ x: sx, z: sz, r: 0.14 });
  addShadow(sx, sz, 0.3);

  hangingLantern(parts, lampParts, circles, addShadow, 2.9, 18.1, Math.PI * 0.92);
  hangingLantern(parts, lampParts, circles, addShadow, -0.85, 14.9, 0.2);
  hangingLantern(parts, lampParts, circles, addShadow, -2.2, 17.3, -Math.PI * 0.5);
  hangingLantern(parts, lampParts, circles, addShadow, -13.4, 25.4, Math.PI * 0.28);

  const pathLampMat = new THREE.MeshLambertMaterial({ color: 0x3a2e1a, emissive: 0xffc46a, emissiveIntensity: 0 });
  const pathLampMesh = new THREE.Mesh(mergeGeometries(lampParts, false), pathLampMat);
  scene.add(pathLampMesh);

  // ---------- 4. Hoguera de la playa oeste ----------
  const fx = CAMPFIRE.x, fz = CAMPFIRE.z;
  const fg = groundAt(fx, fz);
  // ceniza oscura en la base
  cyl(parts, 0.62, 0.72, 0.07, ASH, fx, fg + 0.02, fz, 12);
  // círculo de 10 piedras costeras
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.15;
    const rad = 0.72 + (i % 2) * 0.04;
    const st = new THREE.IcosahedronGeometry(0.16 + (i % 3) * 0.025, 0);
    st.scale(1.15, 0.68, 0.95);
    st.rotateY(a);
    st.translate(fx + Math.cos(a) * rad, fg + 0.07, fz + Math.sin(a) * rad);
    parts.push(paint(st, i % 2 ? STONE : STONE_D));
  }
  // leños cruzados medio carbonizados
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    rCyl(parts, 0.045, 0.06, 0.78, i % 2 ? CHAR : WOOD_D,
      fx + Math.cos(a) * 0.16, fg + 0.14, fz + Math.sin(a) * 0.16, 6, 0.35, a, 0.9);
  }
  // trípode de hierro y pequeño caldero colgado
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const baseR = 0.86;
    const leg = new THREE.CylinderGeometry(0.018, 0.024, 1.55, 5);
    leg.rotateZ(0.46);
    leg.rotateY(-a);
    leg.translate(fx + Math.cos(a) * baseR * 0.55, fg + 0.66, fz + Math.sin(a) * baseR * 0.55);
    parts.push(paint(leg, IRON));
  }
  cyl(parts, 0.012, 0.012, 0.55, IRON, fx, fg + 0.98, fz, 4);
  const kettle = new THREE.SphereGeometry(0.16, 8, 6);
  kettle.scale(1, 0.82, 1);
  kettle.translate(fx, fg + 0.64, fz);
  parts.push(paint(kettle, IRON));

  // ascuas y llamas animadas (island.update las hace palpitar)
  const emberMat = new THREE.MeshLambertMaterial({ color: 0x3b1c10, emissive: 0xff5a1f, emissiveIntensity: 1.4 });
  const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.06, 9), emberMat);
  embers.position.set(fx, fg + 0.075, fz);
  scene.add(embers);

  const flameGroup = new THREE.Group();
  flameGroup.position.set(fx, fg + 0.12, fz);
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 6), new THREE.MeshBasicMaterial({ color: 0xff6b22 }));
  f1.position.set(0, 0.28, 0);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.44, 5), new THREE.MeshBasicMaterial({ color: 0xffa630 }));
  f2.position.set(0.05, 0.22, -0.04);
  f2.rotation.z = -0.18;
  const f3 = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.30, 5), new THREE.MeshBasicMaterial({ color: 0xffe885 }));
  f3.position.set(-0.04, 0.16, 0.03);
  f3.rotation.z = 0.14;
  flameGroup.add(f1, f2, f3);
  scene.add(flameGroup);

  const campfireLight = new THREE.PointLight(0xff8e3c, 0, 12, 2);
  campfireLight.position.set(fx, fg + 0.85, fz);
  scene.add(campfireLight);

  circles.push({ x: fx, z: fz, r: 0.92 });
  addShadow(fx, fz, 0.95);

  // dos bancos de madera alrededor de la hoguera mirando hacia el fuego y el mar
  woodenBench(parts, circles, addShadow, -6.65, 19.05, fx, fz, 1.35);
  woodenBench(parts, circles, addShadow, -3.85, 19.35, fx, fz, 1.35);

  // pequeña pila de leña junto al banco oeste
  const wg = groundAt(-7.35, 18.2);
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 3 - row; k++) {
      rCyl(parts, 0.075, 0.08, 0.62, k % 2 ? WOOD : WOOD_D,
        -7.35 + (k - (2 - row) / 2) * 0.17, wg + 0.08 + row * 0.13, 18.2, 6, Math.PI / 2, 0.35);
    }
  }
  circles.push({ x: -7.35, z: 18.2, r: 0.4 });

  // ---------- 5. Zona de trabajo junto a la casa ----------
  // tendedero de red de pesca
  const rx = -2.4, rz = 22.0, rg = groundAt(rx, rz);
  for (const dz of [-0.95, 0.95]) {
    rCyl(parts, 0.055, 0.07, 1.95, POST, rx - 0.18, rg + 0.88, rz + dz, 6, 0, 0, -0.2);
    rCyl(parts, 0.055, 0.07, 1.95, POST, rx + 0.18, rg + 0.88, rz + dz, 6, 0, 0, 0.2);
    circles.push({ x: rx, z: rz + dz, r: 0.28 });
  }
  rCyl(parts, 0.05, 0.05, 2.25, WOOD_D, rx, rg + 1.72, rz, 6, Math.PI / 2);
  // paño de red colgando con leve caída y flotadores de corcho
  rBox(parts, 0.05, 1.15, 1.65, NET, rx + 0.04, rg + 1.14, rz, 0, 0, 0.08);
  rBox(parts, 0.05, 0.95, 1.48, 0x435e61, rx - 0.06, rg + 1.24, rz, 0, 0, -0.06);
  for (let i = -3; i <= 3; i++) {
    cyl(parts, 0.05, 0.05, 0.07, CORK, rx, rg + 1.72, rz + i * 0.24, 6);
  }
  addShadow(rx, rz, 1.15);

  // cajas apiladas y remo apoyado al oeste del porche
  const crx = -1.05, crz = 20.1, crg = groundAt(crx, crz);
  rBox(parts, 0.56, 0.44, 0.48, WOOD, crx, crg + 0.22, crz, 0.22);
  rBox(parts, 0.40, 0.34, 0.36, WOOD_D, crx + 0.08, crg + 0.61, crz - 0.04, -0.18);
  rBox(parts, 0.42, 0.34, 0.40, WOOD_D, crx - 0.46, crg + 0.17, crz + 0.18, 0.45);
  // remo apoyado
  rCyl(parts, 0.024, 0.028, 1.55, WOOD, crx + 0.32, crg + 0.72, crz + 0.16, 6, 0.24, 0, 0.34);
  rBox(parts, 0.14, 0.46, 0.03, 0x9b7955, crx + 0.05, crg + 1.38, crz - 0.02, 0.1, 0.24, 0.34);
  circles.push({ x: crx, z: crz, r: 0.56 });
  addShadow(crx, crz, 0.72);

  // leña apilada tras la chimenea de piedra
  const hwg = groundAt(0.55, 26.35);
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 4 - Math.floor(row / 2); k++) {
      rCyl(parts, 0.072, 0.078, 0.58, (k + row) % 2 ? WOOD_D : WOOD,
        0.22 + k * 0.17, hwg + 0.08 + row * 0.125, 26.35, 6, Math.PI / 2, 0.06);
    }
  }
  circles.push({ x: 0.55, z: 26.35, r: 0.44 });

  // ancla de hierro parcialmente hundida en la arena de la cala
  const ax = -3.2, az = 15.4, ag = groundAt(ax, az);
  rCyl(parts, 0.038, 0.048, 0.92, IRON, ax, ag + 0.32, az, 6, 0.55, 0.4);
  rCyl(parts, 0.026, 0.026, 0.46, IRON, ax + 0.05, ag + 0.62, az + 0.18, 6, Math.PI / 2 + 0.55, 0.4, Math.PI / 2);
  const fluke = new THREE.TorusGeometry(0.24, 0.035, 5, 10, Math.PI);
  fluke.rotateZ(Math.PI);
  fluke.rotateX(0.55);
  fluke.rotateY(0.4);
  fluke.translate(ax - 0.08, ag + 0.16, az - 0.18);
  parts.push(paint(fluke, IRON));
  circles.push({ x: ax, z: az, r: 0.28 });

  // dos macetas de terracota junto al escalón del porche de la casa
  for (const [px, pz] of [[1.5, 18.9], [4.9, 18.9]]) {
    const pg = groundAt(px, pz);
    cyl(parts, 0.19, 0.13, 0.28, POT, px, pg + 0.14, pz, 8);
    cyl(parts, 0.21, 0.19, 0.05, 0x8a452e, px, pg + 0.29, pz, 8);
    // hojitas verdes (oscilan levemente con la brisa)
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const lf = new THREE.ConeGeometry(0.065, 0.28, 4);
      lf.rotateZ(0.32);
      lf.rotateY(a);
      lf.translate(px + Math.cos(a) * 0.05, pg + 0.42, pz + Math.sin(a) * 0.05);
      parts.push(paint(lf, k % 2 ? 0x3b8646 : 0x4a954f));
    }
    circles.push({ x: px, z: pz, r: 0.22 });
  }

  // ---------- 6. El Mirador: banco orientado al faro e hito de piedras ----------
  woodenBench(parts, circles, addShadow, MIRADOR.x, MIRADOR.z, -24, -30, 1.75);
  // hito de piedras apiladas (cairn) al oeste del mirador
  const cx = -13.7, cz = 24.0, cg = groundAt(cx, cz);
  [0.26, 0.20, 0.15, 0.10, 0.065].forEach((r, idx) => {
    const st = new THREE.IcosahedronGeometry(r, 0);
    st.scale(1.2, 0.58, 1.1);
    st.rotateY(idx * 1.1);
    st.translate(cx, cg + idx * 0.145 + r * 0.35, cz);
    parts.push(paint(st, idx % 2 ? STONE : 0x867d70));
  });
  circles.push({ x: cx, z: cz, r: 0.28 });

  // puntos desde los que sube humo en island.js (chimenea de hut.js y hoguera)
  const smokeOrigins = [
    { x: 1.6, y: 5.62, z: 25.35, scale: 1.0, phase: 0.0 },
    { x: fx, y: fg + 0.92, z: fz, scale: 0.72, phase: 0.45 },
  ];

  return { chairRod, pathLampMat, campfireLight, flameGroup, emberMat, smokeOrigins };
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
export const CAMPFIRE = { x: -5.2, z: 17.8, r: 0.72 };
export const MIRADOR = { x: -12.2, z: 24.5, yaw: Math.atan2(-12.2 - -24, 24.5 - -30) };

// Sendero principal de la puerta de la choza al muelle: puntos fijos con su altura
const PATH = [
  [3.2, 20.6, 1.14], [2.2, 18.2, 0.98], [0.9, 16.0, 0.80], [0.2, 14.4, 0.66], [0.0, 13.2, 0.60],
];

// Sendero secundario hacia la hoguera de la playa y el mirador oeste
const SIDE_PATH = [
  [1.7, 17.8, 0.94], [-1.2, 17.6, 0.88], [-3.8, 17.8, 0.76], [-5.2, 17.8, 0.74],
  [-8.2, 20.4, 1.32], [-10.4, 22.8, 1.82], [-12.2, 24.5, 2.05],
];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

// smoothstep que también funciona con los bordes invertidos (a > b)
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const gauss = (x, z, cx, cz, rx, rz = rx) => Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));

function polyInfo(pts, x, z) {
  let best = Infinity, h = 0.8;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    // t = posición proyectada sobre el tramo (0 = inicio, 1 = final)
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const d = Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
    if (d < best) { best = d; h = lerp(a[2], b[2], t); }
  }
  return { d: best, h };
}

export function pathInfo(x, z) {
  return polyInfo(PATH, x, z);
}

export function sidePathInfo(x, z) {
  return polyInfo(SIDE_PATH, x, z);
}

// ---------- Función de altura (la verdad del mundo) ----------
export function heightAt(x, z) {
  const nx = x / 31, nz = (z - 36) / 26;
  const ang = Math.atan2(nz, nx);
  const wob = 1
    + 0.08 * Math.sin(ang * 2 + 0.7)
    + 0.055 * Math.sin(ang * 3 - 0.6)
    + 0.04 * Math.sin(ang * 5 + 2.1);
  const r = Math.hypot(nx, nz) * wob;
  const land = ss(1.03, 0.68, r);
  let h = -1.25 + land * 2.55;

  // cala arenosa suave abrazando el muelle (deja calado sobrado al amarre y al canal)
  h -= 0.56 * gauss(x, z, 0.8, 10.2, 6.2, 3.8);

  // relieves de la isla: pico NO, loma este, espolón oeste, saliente SE y morro SO
  h += land * (
    3.6 * gauss(x, z, -14.5, 48.5, 9.5, 8.5)
    + 2.25 * gauss(x, z, 16.0, 44.5, 8.5, 7.5)
    + 1.85 * gauss(x, z, -18.0, 29.0, 7.5, 8.5)
    + 1.10 * gauss(x, z, 19.5, 25.0, 7.0, 6.5)
    + 0.72 * gauss(x, z, -13.5, 19.0, 4.8, 4.2)
    + 0.11 * Math.sin(x * 0.24 + 0.4) * Math.cos(z * 0.21 - 0.3)
  );

  // terraza del mirador oeste mirando hacia el faro (-24, -30)
  h = lerp(h, 2.05, ss(3.8, 1.8, Math.hypot(x - MIRADOR.x, z - MIRADOR.z)));
  // rincón llano de la hoguera en la playa oeste
  h = lerp(h, 0.74, ss(4.2, 1.9, Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z)));
  // explanada de la choza y zona de secado de redes
  h = lerp(h, HUT.floor - 0.06, ss(8.4, 4.9, Math.hypot(x - HUT.cx, z - HUT.cz)));
  h = lerp(h, HUT.floor - 0.08, ss(3.6, 1.6, Math.hypot(x + 2.4, z - 22.0)));

  // sendero secundario suavemente marcado
  const sp = sidePathInfo(x, z);
  h = lerp(h, sp.h, ss(1.3, 0.4, sp.d) * 0.42);
  // sendero principal de la puerta al muelle
  const p = pathInfo(x, z);
  h = lerp(h, p.h, ss(1.85, 0.55, p.d));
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
  if (sidePathInfo(x, z).d < 0.65 && heightAt(x, z) > 0.62) return 'dirt';
  return heightAt(x, z) < 0.62 ? 'sand' : 'grass';
}

// Ruido continuo determinista para transiciones suaves en el color del terreno
function hash2(ix, iz) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}
function fbm(x, z) {
  return valueNoise(x * 0.22, z * 0.22) * 0.65 + valueNoise(x * 0.65 + 11.3, z * 0.65 - 7.1) * 0.35;
}

export function createTerrain(scene) {
  // ---------- Terreno ----------
  // SIZE=84 y CZ=32 coinciden exactamente con el horneado del agua (water.js)
  const SIZE = 84, SEG = 120, CZ = 32;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cBedDeep = new THREE.Color(0x465b57), cBedShallow = new THREE.Color(0x948763);
  const cWet = new THREE.Color(0x9c865b), cSand = new THREE.Color(0xe0ca92), cSandHi = new THREE.Color(0xe7d6a4);
  const cDune = new THREE.Color(0x7a9656), cGrass = new THREE.Color(0x5b944f), cGrassD = new THREE.Color(0x44773e);
  const cRidge = new THREE.Color(0x6b7d49), cDirt = new THREE.Color(0xab9062), cDirtEdge = new THREE.Color(0x886f49);
  const cRock = new THREE.Color(0x6e6862), cRockBand = new THREE.Color(0x94836f), cRockDark = new THREE.Color(0x4e4e52);
  const tmp = new THREE.Color();
  const rockTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) + CZ;
    const h = heightAt(x, z);
    pos.setY(i, h);
    pos.setZ(i, z);

    const n = fbm(x, z);
    const fine = valueNoise(x * 1.4, z * 1.4);

    if (h < 0) {
      tmp.copy(cBedDeep).lerp(cBedShallow, ss(-1.25, -0.05, h));
    } else if (h < 0.26) {
      tmp.copy(cWet).lerp(cSand, ss(0.0, 0.26, h));
    } else if (h < 0.68) {
      tmp.copy(cSand).lerp(cSandHi, n * 0.55).lerp(cDune, ss(0.42, 0.68, h) * 0.52);
    } else if (h < 1.9) {
      tmp.copy(cGrass).lerp(cGrassD, n * 0.72);
      // toque cálido de duna junto al borde inferior del césped
      tmp.lerp(cDune, ss(1.05, 0.68, h) * 0.35);
    } else {
      tmp.copy(cGrassD).lerp(cRidge, ss(1.85, 3.8, h) * 0.65 + (n - 0.5) * 0.3);
    }

    // sendero principal: centro desgastado y borde más oscuro
    const p = pathInfo(x, z);
    if (h > 0.18) {
      const edge = ss(1.38, 0.78, p.d);
      const core = ss(0.75, 0.32, p.d);
      tmp.lerp(cDirtEdge, edge * 0.78).lerp(cDirt, core * 0.85);
    }

    // sendero secundario más discreto hacia la hoguera y el mirador
    const sp = sidePathInfo(x, z);
    if (h > 0.55 && p.d > 0.7) {
      tmp.lerp(cDirtEdge, ss(0.95, 0.32, sp.d) * 0.55);
    }

    // círculo de arena pisada bajo la hoguera
    const fireD = Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z);
    if (fireD < 2.9) {
      tmp.lerp(cSand, ss(2.9, 1.35, fireD) * 0.68);
      if (fireD < 1.15) tmp.lerp(cRockDark, ss(1.15, 0.35, fireD) * 0.5);
    }

    tmp.multiplyScalar(0.91 + fine * 0.14);
    colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  // roca estratificada donde la pendiente es pronunciada
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const ny = nrm.getY(i);
    const y = pos.getY(i);
    if (ny < 0.80 && y > 0.24) {
      const x = pos.getX(i), z = pos.getZ(i);
      const band = 0.5 + 0.5 * Math.sin(y * 3.4 + x * 0.24 + z * 0.18);
      rockTmp.copy(cRock).lerp(cRockBand, band * 0.65);
      if (ny < 0.60) rockTmp.lerp(cRockDark, ss(0.60, 0.42, ny) * 0.45);
      tmp.fromArray(colors, i * 3).lerp(rockTmp, ss(0.80, 0.56, ny));
      colors[i * 3] = tmp.r; colors[i * 3 + 1] = tmp.g; colors[i * 3 + 2] = tmp.b;
    }
  }
  geo.attributes.color.needsUpdate = true;

  // OPTIMIZACIÓN: Lambert en vez de Standard. El terreno es mate y sin texturas:
  // mismo aspecto, una fracción del coste por píxel.
  const terrain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(terrain);
}
~~~~

## src\island\vegetation.js

~~~~js
import * as THREE from 'three';
import { paint, cyl, cone } from '../geometry.js';
import { HUT, CAMPFIRE, MIRADOR, heightAt, pathInfo, sidePathInfo } from './terrain.js';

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

// Garantiza mismos atributos e indexado que paint() para mergeGeometries
function finalizeGeo(g) {
  const count = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  if (!g.index) {
    const idx = [];
    for (let i = 0; i < count; i++) idx.push(i);
    g.setIndex(idx);
  }
  return g;
}

// Colores de roca idénticos a la cala (route.js); liquen elegido para NO oscilar con el viento
const C_WET = new THREE.Color(0x2b3036);
const C_STONE = new THREE.Color(0x6e6862);
const C_BAND = new THREE.Color(0x94836f);
const C_DARK = new THREE.Color(0x525052);
const C_LICHEN = new THREE.Color(0x696e52);

function sculptedRock(parts, x, y, z, sx, sy, sz, seed, detail = 1, mossOnTop = true) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1
      + 0.25 * Math.sin(v.x * 2.6 + seed) * Math.sin(v.y * 3.7 + seed * 1.7) * Math.sin(v.z * 2.9 + seed)
      + 0.11 * Math.sin(v.x * 6.3 + v.z * 4.8 + seed) * Math.sin(v.y * 7.5);
    let vy = v.y * sy * k;
    // base ligeramente achatada para que asiente firme en la arena o ladera
    if (vy < -sy * 0.45) vy = -sy * 0.45 + (vy + sy * 0.45) * 0.35;
    p.setXYZ(i, v.x * sx * k + x, vy + y, v.z * sz * k + z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const data = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const py = p.getY(i);
    c.copy(C_STONE).lerp(C_BAND, Math.max(0, Math.sin(py * 2.5 + seed)) * 0.72);
    if (n.getY(i) < -0.1) c.lerp(C_DARK, 0.35);
    if (mossOnTop && n.getY(i) > 0.66 && py > y + sy * 0.15) c.lerp(C_LICHEN, 0.68);
    if (py < 0.38) c.lerp(C_WET, Math.min(1, (0.38 - py) * 1.8));
    data.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  parts.push(finalizeGeo(g));
}

// Pino costero con tronco curvado y 4 copas asimétricas
function coastalPine(parts, x, y, z, s, lean, yaw, tone) {
  const greens = [
    [0x254f2d, 0x2b5d34, 0x35703e, 0x428149],
    [0x2b5d34, 0x35703e, 0x428149, 0x4e8e50],
  ][tone % 2];
  const lx = Math.cos(yaw), lz = Math.sin(yaw);

  // raíz enterrada bajo el terreno para que nunca flote en pendientes
  const t1 = new THREE.CylinderGeometry(0.11 * s, 0.19 * s, 0.95 * s, 7);
  t1.rotateZ(lean * 0.6);
  t1.rotateY(yaw);
  t1.translate(x, y + 0.32 * s, z);
  parts.push(paint(t1, 0x6a4a30));

  const tx1 = x + lx * Math.sin(lean * 0.6) * 0.45 * s;
  const tz1 = z + lz * Math.sin(lean * 0.6) * 0.45 * s;
  const t2 = new THREE.CylinderGeometry(0.065 * s, 0.11 * s, 1.3 * s, 7);
  t2.rotateZ(lean);
  t2.rotateY(yaw);
  t2.translate(tx1 + lx * 0.08 * s, y + 1.25 * s, tz1 + lz * 0.08 * s);
  parts.push(paint(t2, 0x5f4a34));

  const tiers = [
    [1.22, 1.35, 1.55, 0.0],
    [0.98, 1.22, 2.28, 0.08],
    [0.72, 1.10, 2.96, 0.14],
    [0.44, 0.92, 3.55, 0.19],
  ];
  tiers.forEach(([r, h, oy, off], idx) => {
    const cg = new THREE.ConeGeometry(r * s, h * s, 8);
    cg.rotateZ(lean * 0.45 + (idx % 2 === 0 ? 0.04 : -0.04));
    cg.rotateY(yaw + idx * 0.65);
    cg.translate(x + lx * off * s, y + oy * s, z + lz * off * s);
    parts.push(paint(cg, greens[idx]));
  });
}

// Ciprés mediterráneo esbelto para dar silueta al fondo y junto a la choza
function cypress(parts, x, y, z, s, lean, yaw) {
  const greens = [0x254f2d, 0x2b5d34, 0x35703e, 0x2b5d34, 0x428149];
  const trunk = new THREE.CylinderGeometry(0.06 * s, 0.12 * s, 1.1 * s, 6);
  trunk.translate(x, y + 0.42 * s, z);
  parts.push(paint(trunk, 0x5f4a34));
  const tiers = [
    [0.54, 1.35, 1.45], [0.58, 1.45, 2.20], [0.46, 1.40, 3.00], [0.34, 1.25, 3.78], [0.21, 1.10, 4.45],
  ];
  tiers.forEach(([r, h, oy], idx) => {
    const cg = new THREE.ConeGeometry(r * s, h * s, 7);
    cg.rotateZ(lean * 0.35);
    cg.rotateY(yaw + idx * 0.5);
    cg.translate(x + Math.cos(yaw) * lean * oy * 0.25, y + oy * s, z + Math.sin(yaw) * lean * oy * 0.25);
    parts.push(paint(cg, greens[idx]));
  });
}

// Palmera curva con tronco anillado, cocos y pencas arqueadas de dos tramos
function palm(parts, x, y, z, leanAngle, leanDir, hScale = 1, rand) {
  const dx = Math.cos(leanDir), dz = Math.sin(leanDir);
  let tx = x, ty = y - 0.14, tz = z;
  const segs = 6;
  for (let k = 0; k < segs; k++) {
    const t = k / (segs - 1);
    const tilt = leanAngle * (0.45 + 1.05 * t);
    const segLen = 0.62 * hScale;
    const rB = (0.17 - k * 0.015) * hScale;
    const rT = (0.155 - k * 0.015) * hScale;
    const sg = new THREE.CylinderGeometry(rT, rB, segLen * 1.12, 7);
    // inclinar hacia (dx, dz)
    sg.rotateZ(-tilt);
    sg.rotateY(-leanDir);
    const stepX = Math.sin(tilt) * segLen;
    const stepY = Math.cos(tilt) * segLen;
    sg.translate(tx + dx * stepX * 0.5, ty + stepY * 0.5, tz + dz * stepX * 0.5);
    parts.push(paint(sg, k % 2 ? 0x8a6a4a : 0x76573b));
    tx += dx * stepX;
    ty += stepY;
    tz += dz * stepX;
  }

  // pequeños cocos bajo la corona
  for (let c = 0; c < 3; c++) {
    const ca = (c / 3) * Math.PI * 2 + rand() * 0.5;
    const coco = new THREE.IcosahedronGeometry(0.11 * hScale, 0);
    coco.translate(tx + Math.cos(ca) * 0.16 * hScale, ty - 0.08 * hScale, tz + Math.sin(ca) * 0.16 * hScale);
    parts.push(paint(coco, 0x5c3e26));
  }

  // 8 pencas arqueadas: tramo interior ascendente + punta colgante
  const fronds = 8;
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const len = (1.1 + rand() * 0.25) * hScale;
    const colA = f % 2 ? 0x3b8646 : 0x4a954f;
    const pitchA = 0.22 + (f % 2) * 0.2;

    const inner = new THREE.BoxGeometry(len, 0.045 * hScale, 0.34 * hScale);
    inner.translate(len * 0.5, 0, 0);
    inner.rotateZ(pitchA);
    inner.rotateY(a);
    inner.translate(tx, ty + 0.05 * hScale, tz);
    parts.push(paint(inner, colA));

    const tipX = Math.cos(a) * Math.cos(pitchA) * len * 0.96;
    const tipY = Math.sin(pitchA) * len * 0.96;
    const tipZ = -Math.sin(a) * Math.cos(pitchA) * len * 0.96;
    const tipLen = 1.05 * hScale;
    const outer = new THREE.ConeGeometry(0.22 * hScale, tipLen, 4);
    outer.scale(1, 1, 0.22);
    outer.rotateZ(-Math.PI / 2 - 0.42);
    outer.translate(tipLen * 0.48, -0.18 * hScale, 0);
    outer.rotateY(a);
    outer.translate(tx + tipX, ty + 0.05 * hScale + tipY, tz + tipZ);
    parts.push(paint(outer, f % 2 ? 0x4a954f : 0x35703e));
  }
}

function bushCluster(parts, x, y, z, s, rand, flowering) {
  const lobes = 3 + Math.floor(rand() * 2);
  const palettes = [0x3a7a42, 0x4a7b3f, 0x35703e, 0x4e8e50];
  const flowerCols = [0xf2ead6, 0xe8c44a, 0xc97b84, 0x9a88c4];
  for (let i = 0; i < lobes; i++) {
    const r = s * (0.55 + rand() * 0.42);
    const ox = (i === 0 ? 0 : (rand() - 0.5) * s * 1.15);
    const oz = (i === 0 ? 0 : (rand() - 0.5) * s * 1.15);
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1 + rand() * 0.2, 0.62 + rand() * 0.2, 1 + rand() * 0.2);
    g.rotateY(rand() * 6);
    g.translate(x + ox, y + r * 0.34, z + oz);
    parts.push(paint(g, palettes[Math.floor(rand() * palettes.length)]));
  }
  if (flowering) {
    const fc = flowerCols[Math.floor(rand() * flowerCols.length)];
    for (let i = 0; i < 4; i++) {
      const fa = rand() * Math.PI * 2;
      const fr = s * (0.2 + rand() * 0.65);
      const fl = new THREE.IcosahedronGeometry(0.065 + rand() * 0.03, 0);
      fl.translate(x + Math.cos(fa) * fr, y + s * (0.48 + rand() * 0.24), z + Math.sin(fa) * fr);
      parts.push(paint(fl, fc));
    }
  }
}

function flowerPatch(parts, x, y, z, rand) {
  const cols = [0xf2ead6, 0xe8c44a, 0xc97b84, 0x9a88c4];
  const fc = cols[Math.floor(rand() * cols.length)];
  const count = 3 + Math.floor(rand() * 3);
  for (let i = 0; i < count; i++) {
    const ox = (rand() - 0.5) * 0.7;
    const oz = (rand() - 0.5) * 0.7;
    const h = 0.22 + rand() * 0.14;
    const st = new THREE.ConeGeometry(0.025, h, 4);
    st.rotateZ((rand() - 0.5) * 0.25);
    st.translate(x + ox, y + h * 0.45, z + oz);
    parts.push(paint(st, 0x5d994e));
    const bl = new THREE.IcosahedronGeometry(0.055 + rand() * 0.02, 0);
    bl.scale(1, 0.7, 1);
    bl.translate(x + ox, y + h * 0.92, z + oz);
    parts.push(paint(bl, fc));
  }
}

function grassClump(parts, x, y, z, s, rand) {
  const blades = 4;
  for (let k = 0; k < blades; k++) {
    const h = (0.34 + rand() * 0.22) * s;
    const t = new THREE.ConeGeometry(0.048 * s, h, 4);
    t.rotateZ((rand() - 0.5) * 0.55);
    t.rotateY(rand() * Math.PI * 2);
    t.translate(x + (rand() - 0.5) * 0.28, y + h * 0.42, z + (rand() - 0.5) * 0.28);
    parts.push(paint(t, rand() > 0.45 ? 0x5d994e : 0x6faa58));
  }
}

// Tronco blanqueado por la sal y el sol reposando sobre la arena
function driftwood(parts, x, y, z, len, yaw, rand) {
  const g = new THREE.CylinderGeometry(0.085, 0.125, len, 7);
  g.rotateZ(Math.PI / 2);
  g.rotateY(yaw);
  g.translate(x, y + 0.06, z);
  parts.push(paint(g, rand() > 0.5 ? 0x9d9180 : 0x8a7e6e));
  const br = new THREE.CylinderGeometry(0.032, 0.055, len * 0.42, 6);
  br.rotateZ(Math.PI / 2 + 0.45);
  br.rotateY(yaw + 0.45);
  br.translate(x + Math.cos(yaw) * len * 0.16, y + 0.14, z - Math.sin(yaw) * len * 0.16);
  parts.push(paint(br, 0x7d7263));
}

// Zona despejada de la cámara de inicio: (6, 3.2, 15.5) mirando a (0, 1.2, -20)
function blocksTitleView(x, z) {
  return x > 2.6 && x < 9.5 && z > 8.0 && z < 18.2;
}

// Zona de visión del mirador hacia el faro (-24, -30)
function blocksMiradorView(x, z) {
  if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 3.4) return true;
  if (z < MIRADOR.z && z > 10 && x < -9.5 && x > -21.0) {
    const t = (MIRADOR.z - z) / (MIRADOR.z + 30);
    const lineX = MIRADOR.x + (-24 - MIRADOR.x) * t;
    if (Math.abs(x - lineX) < 3.0) return true;
  }
  return false;
}

// Todo sale del mismo generador fijo para que el mapa sea idéntico para todos
export function createVegetation({ parts, circles, addShadow }) {
  const rand = rng(20261223);
  const treeSpots = [];

  const clearOfTrees = (x, z) => {
    if (heightAt(x, z) < 0.72) return false;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 6.4) return false;
    if (Math.hypot(x + 2.4, z - 22.0) < 2.8) return false;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 3.6) return false;
    if (blocksMiradorView(x, z) || blocksTitleView(x, z)) return false;
    if (pathInfo(x, z).d < 2.15) return false;
    if (sidePathInfo(x, z).d < 1.65) return false;
    if (Math.abs(x) < 3.0 && z < 16.0) return false;
    return treeSpots.every((t) => Math.hypot(t.x - x, t.z - z) > 2.75);
  };

  // ---------- 1. Grandes rocas de cabecera flanqueando la cala y los acantilados ----------
  const heroRocks = [
    // espolón oeste que protege la cala
    [-11.8, 13.8, 2.3, 1.35, 1.9, 2], [-14.2, 16.0, 2.8, 1.9, 2.2, 2],
    [-15.8, 19.6, 2.5, 1.75, 2.1, 2], [-9.2, 13.1, 1.25, 0.7, 1.05, 1],
    // saliente rocoso este
    [12.5, 14.0, 2.0, 1.1, 1.7, 2], [15.4, 16.2, 2.7, 1.65, 2.1, 2],
    [19.2, 20.4, 2.4, 1.5, 1.9, 1], [10.4, 13.6, 1.1, 0.6, 0.95, 1],
    // peñascos altos del acantilado oeste detrás del mirador y pico NO
    [-19.8, 28.0, 2.9, 2.0, 2.3, 2], [-21.5, 31.8, 2.2, 1.45, 1.8, 1],
    [-15.5, 50.8, 2.8, 1.9, 2.2, 1], [-12.2, 47.0, 1.9, 1.2, 1.7, 1],
    // acento rocoso junto a la loma este
    [17.5, 45.8, 2.2, 1.4, 1.8, 1],
  ];
  heroRocks.forEach(([x, z, sx, sy, sz, det], idx) => {
    const g = heightAt(x, z);
    sculptedRock(parts, x, g + sy * 0.22, z, sx, sy, sz, 3.1 + idx * 1.9, det, true);
    if (sx > 1.35) {
      circles.push({ x, z, r: Math.max(sx, sz) * 0.68 });
      addShadow(x, z, Math.max(sx, sz) * 0.9);
    }
  });

  // ---------- 2. Cinco palmeras curvas enmarcando la playa ----------
  const palms = [
    [-7.4, 15.6, 0.24, -Math.PI * 0.62, 1.05],
    [-10.4, 16.7, 0.20, -Math.PI * 0.45, 0.92],
    [-4.2, 14.3, 0.28, -Math.PI * 0.68, 0.78],
    [10.2, 18.6, 0.22, -Math.PI * 0.32, 1.08],
    [13.0, 17.2, 0.26, -Math.PI * 0.24, 0.94],
  ];
  for (const [px, pz, lean, dir, hs] of palms) {
    const g = heightAt(px, pz);
    palm(parts, px, g, pz, lean, dir, hs, rand);
    circles.push({ x: px, z: pz, r: 0.26 });
    addShadow(px, pz, 0.95 * hs);
    treeSpots.push({ x: px, z: pz });
  }

  // ---------- 3. Cipreses guía junto a la casa y la loma ----------
  const heroCypresses = [
    [8.2, 24.5, 1.15, 0.04, 0.5],
    [9.4, 26.2, 0.95, -0.05, 1.2],
    [-0.8, 28.0, 1.12, 0.03, 2.4],
    [-15.8, 26.5, 1.05, -0.05, 0.9],
    [13.6, 38.0, 1.18, 0.04, 1.8],
  ];
  for (const [cx, cz, s, lean, yaw] of heroCypresses) {
    const g = heightAt(cx, cz);
    if (g < 0.7) continue;
    cypress(parts, cx, g, cz, s, lean, yaw);
    circles.push({ x: cx, z: cz, r: 0.30 * s });
    addShadow(cx, cz, 0.75 * s);
    treeSpots.push({ x: cx, z: cz });
  }

  // ---------- 4. Bosque de pinos costeros sobre las lomas ----------
  for (let i = 0; i < 520 && treeSpots.length < 36; i++) {
    const x = -28 + rand() * 56, z = 18 + rand() * 40;
    if (!clearOfTrees(x, z)) continue;
    const g = heightAt(x, z);
    const s = 0.85 + rand() * 0.65;
    const lean = (rand() - 0.5) * 0.16;
    const yaw = rand() * Math.PI * 2;
    treeSpots.push({ x, z });
    if (rand() < 0.18) {
      cypress(parts, x, g, z, s * 0.98, lean, yaw);
    } else {
      coastalPine(parts, x, g, z, s, lean, yaw, i);
    }
    circles.push({ x, z, r: 0.34 * s });
    addShadow(x, czSafe(z), 0.95 * s);
  }

  // ---------- 5. Arbustos orgánicos y flores silvestres ----------
  for (let i = 0; i < 24; i++) {
    const x = -26 + rand() * 52, z = 16 + rand() * 40;
    const g = heightAt(x, z);
    if (g < 0.72 || Math.hypot(x - HUT.cx, z - HUT.cz) < 5.3) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 2.9) continue;
    if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 2.5) continue;
    if (Math.hypot(x + 2.4, z - 22.0) < 2.2) continue;
    if (pathInfo(x, z).d < 1.85 || sidePathInfo(x, z).d < 1.35) continue;
    if (blocksTitleView(x, z)) continue;
    const s = 0.42 + rand() * 0.45;
    bushCluster(parts, x, g, z, s, rand, rand() < 0.48);
    addShadow(x, z, s * 0.95);
  }

  // flores silvestres alrededor de la casa, el sendero y el mirador
  const flowerHints = [
    [5.8, 19.2], [6.6, 20.0], [7.2, 22.8], [0.4, 18.8], [-1.6, 20.0],
    [-9.6, 23.6], [-11.0, 26.2], [-14.2, 23.0], [2.4, 16.5], [-3.2, 19.8],
  ];
  for (const [fx, fz] of flowerHints) {
    const g = heightAt(fx, fz);
    if (g > 0.7) flowerPatch(parts, fx, g, fz, rand);
  }
  for (let i = 0; i < 12; i++) {
    const x = -22 + rand() * 44, z = 17 + rand() * 34;
    const g = heightAt(x, z);
    if (g < 0.75 || pathInfo(x, z).d < 1.4 || sidePathInfo(x, z).d < 1.0) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.9) continue;
    flowerPatch(parts, x, g, z, rand);
  }

  // ---------- 6. Rocas pequeñas, guijarros y troncos a la deriva ----------
  for (let i = 0; i < 14; i++) {
    const x = -26 + rand() * 52, z = 14 + rand() * 42;
    const g = heightAt(x, z);
    if (g < 0.28 || Math.hypot(x - HUT.cx, z - HUT.cz) < 6.0) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 3.2) continue;
    if (Math.hypot(x - MIRADOR.x, z - MIRADOR.z) < 2.8) continue;
    if (pathInfo(x, z).d < 1.9 || sidePathInfo(x, z).d < 1.4) continue;
    if (blocksTitleView(x, z)) continue;
    const s = 0.35 + rand() * 0.55;
    sculptedRock(parts, x, g + s * 0.18, z, s, s * (0.52 + rand() * 0.25), s * (0.85 + rand() * 0.3), rand() * 20, 1, g > 0.65);
    if (s > 0.6) { circles.push({ x, z, r: s * 0.72 }); addShadow(x, z, s); }
  }

  // troncos a la deriva en las curvas de la playa
  const logs = [
    [-8.6, 15.2, 2.2, 0.35],
    [-2.8, 13.9, 1.5, -0.25],
    [8.4, 16.5, 2.0, 0.62],
    [11.4, 15.4, 1.7, -0.4],
  ];
  for (const [lx, lz, len, yaw] of logs) {
    const g = heightAt(lx, lz);
    if (g > 0.15) driftwood(parts, lx, g, lz, len, yaw, rand);
  }

  // ---------- 7. Matas de hierba costera y de pradera ----------
  for (let i = 0; i < 115; i++) {
    const x = -28 + rand() * 56, z = 15 + rand() * 44;
    const g = heightAt(x, z);
    if (g < 0.66 || pathInfo(x, z).d < 1.15 || sidePathInfo(x, z).d < 0.85) continue;
    if (Math.hypot(x - HUT.cx, z - HUT.cz) < 4.5) continue;
    if (Math.hypot(x - CAMPFIRE.x, z - CAMPFIRE.z) < 2.2) continue;
    grassClump(parts, x, g, z, 0.85 + rand() * 0.55, rand);
  }
}

function czSafe(z) {
  return z;
}
~~~~

## src\lamp.js

~~~~js
import * as THREE from 'three';
import { WORLD, WAVES } from './config.js';

// ---------- Lámpara del farero (tecla L) ----------
// Un solo sistema con 5 comportamientos según dónde estés:
// - walk:        farol de mano visible junto a la cámara (luz cálida portátil)
// - sail:        foco de proa náutico (haz largo + estela sobre las olas)
// - fishChair:   farol del muelle enfocado a la boya (+12% picada nocturna)
// - fishBoat:    lámpara de candil turquesa (+22% picada nocturna en mar abierto)
// - fishAbyss:   candil abisal violeta-cian (+28% picada nocturna en El Abismo)
//
// OPTIMIZACIÓN: comparte UN PointLight, UN SpotLight y UNA malla de brillo sobre
// el agua (que sigue WAVES exactamente) para no añadir coste extra por modo.

const WAVE_GLSL = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};`
).join('\n');

function createHandLantern(camera) {
  const group = new THREE.Group();
  const iron = new THREE.MeshBasicMaterial({ color: 0x26292e });
  const brass = new THREE.MeshBasicMaterial({ color: 0xb99447 });
  const glassMat = new THREE.MeshBasicMaterial({ color: 0xffd185 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.03, 6), brass);
  base.position.y = -0.09;
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.02, 6), iron);
  pan.position.y = -0.068;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.06, 6), iron);
  cap.position.y = 0.09;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.018, 6), brass);
  rim.position.y = 0.06;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 5, 10, Math.PI), brass);
  handle.position.y = 0.12;

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.14, 4), iron);
    bar.position.set(Math.cos(a) * 0.054, -0.005, Math.sin(a) * 0.054);
    group.add(bar);
  }

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.12, 6), glassMat);
  glass.position.y = -0.005;

  group.add(base, pan, cap, rim, handle, glass);
  group.position.set(0.36, -0.26, -0.56);
  group.rotation.y = -0.2;
  group.visible = false;
  camera.add(group);
  return { group, glassMat };
}

function createWaterPool(scene) {
  const geo = new THREE.PlaneGeometry(1, 1, 16, 16);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xffdfa0) },
    uStrength: { value: 0 },
    uShape: { value: 0 }, // 0 = halo redondo, 1 = haz cónico de proa
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vP;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz;
        float h = 0.0;
        ${WAVE_GLSL}
        w.y = h + 0.09;
        vUv = uv;
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uShape;
      uniform float uTime;
      varying vec2 vUv;
      varying vec2 vP;
      void main() {
        if (uStrength <= 0.003) discard;
        float shimmer = 0.86 + 0.14 * sin(vP.x * 2.4 + uTime * 2.1) * cos(vP.y * 2.2 - uTime * 1.6);
        float a = 0.0;
        if (uShape > 0.5) {
          float along = vUv.y;
          float width = mix(0.14, 0.48, along);
          float side = abs(vUv.x - 0.5) / width;
          float mask = (1.0 - smoothstep(0.35, 1.0, side))
            * smoothstep(0.0, 0.10, along)
            * pow(1.0 - along, 1.2);
          a = mask * uStrength * shimmer;
        } else {
          float d = length(vUv - 0.5) * 2.0;
          a = pow(max(1.0 - d, 0.0), 1.65) * uStrength * shimmer;
        }
        if (a <= 0.003) discard;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, uniforms };
}

export function createLampSystem(app) {
  const { scene, camera, boat } = app.stage;
  const hand = createHandLantern(camera);
  const pool = createWaterPool(scene);

  const fillLight = new THREE.PointLight(0xffbe68, 0, 18, 2);
  const beamLight = new THREE.SpotLight(0xffe0a8, 0, 32, 0.55, 0.6, 1.05);
  scene.add(fillLight, beamLight, beamLight.target);

  const bowLamp = boat.userData.bowLamp ?? null;
  const bowBeam = boat.userData.bowBeam ?? null;
  const candilLamp = boat.userData.candilLamp ?? null;
  const sternLamp = boat.userData.lamp ?? null;

  const _dir = new THREE.Vector3();
  const _bowWorld = new THREE.Vector3();
  const _bowLocal = new THREE.Vector3(0, 0.72, -1.52);
  const _candilWorld = new THREE.Vector3();
  const _candilLocal = new THREE.Vector3(-0.60, 0.49, -0.72);
  const _prevCam = new THREE.Vector3();
  const _poolColor = new THREE.Color();
  let bobPhase = 0;
  let bobAmp = 0;

  const modeLabel = () => {
    if (app.mode === 'walk') return 'walk';
    if (app.mode === 'sail') return 'sail';
    if (app.mode === 'fish') {
      if (app.spot === 'abyss') return 'fishAbyss';
      if (app.spot === 'boat') return 'fishBoat';
      return 'fishChair';
    }
    return 'off';
  };

  function toggle() {
    if (!app.started || app.overlaysOpen() || app.cinema.busy) return;
    if (app.mode !== 'walk' && app.mode !== 'sail' && app.mode !== 'fish') return;
    app.lampOn = !app.lampOn;
    app.audio.play(app.lampOn ? 'ok' : 'ui');
    const on = app.lampOn;
    const m = modeLabel();
    const msg = {
      walk: on ? '🏮 Farol de mano encendido' : 'Farol de mano apagado',
      sail: on ? '🔦 Foco de proa encendido' : 'Foco de proa apagado',
      fishChair: on ? '🪔 Farol del muelle encendido · atrae picadas (+12% de noche)' : 'Farol del muelle apagado',
      fishBoat: on ? '💡 Lámpara de candil encendida · atrae peces (+22% de noche)' : 'Lámpara de candil apagada',
      fishAbyss: on ? '🔮 Candil abisal encendido · atrae especies de la fosa (+28% de noche)' : 'Candil abisal apagado',
    }[m];
    if (msg) app.ui.toast(msg, on ? 'normal' : 'warn');
  }

  function clearLights() {
    hand.group.visible = false;
    pool.mesh.visible = false;
    fillLight.intensity = 0;
    beamLight.intensity = 0;
    if (bowBeam) bowBeam.visible = false;
    if (bowLamp) bowLamp.material.emissiveIntensity = 0;
    if (candilLamp) candilLamp.material.emissiveIntensity = 0;
  }

  function update(dt, t, night) {
    if (!app.started || !app.lampOn) {
      clearLights();
      _prevCam.copy(camera.position);
      return;
    }

    const m = modeLabel();
    const flicker = 1 + Math.sin(t * 9.8) * 0.05 + Math.sin(t * 21.7) * 0.025;
    // En la penumbra abisal la lámpara luce fuerte incluso durante horas de día
    const gloom = Math.max(night, (app.daynight?.abyss ?? 0) * 0.82);
    const power = 0.28 + gloom * 0.72;

    if (m === 'walk') {
      const moved = Math.hypot(camera.position.x - _prevCam.x, camera.position.z - _prevCam.z);
      _prevCam.copy(camera.position);
      const wantBob = moved > 0.002 ? 1 : 0;
      bobAmp += (wantBob - bobAmp) * (1 - Math.exp(-8 * dt));
      bobPhase += dt * (moved > 0.05 ? 9.5 : 6.0);
      hand.group.visible = true;
      hand.group.position.set(
        0.36 + Math.sin(bobPhase * 0.5) * 0.012 * bobAmp,
        -0.26 + Math.abs(Math.sin(bobPhase)) * 0.016 * bobAmp + Math.sin(t * 1.8) * 0.004,
        -0.56
      );
      hand.group.rotation.z = Math.sin(bobPhase * 0.5) * 0.05 * bobAmp;

      camera.getWorldDirection(_dir);
      fillLight.color.setHex(0xffbe68);
      fillLight.distance = 16;
      fillLight.position.set(
        camera.position.x + _dir.x * 0.5,
        camera.position.y - 0.15,
        camera.position.z + _dir.z * 0.5
      );
      fillLight.intensity = 2.6 * power * flicker;

      beamLight.color.setHex(0xffd28c);
      beamLight.distance = 22;
      beamLight.angle = 0.62;
      beamLight.penumbra = 0.68;
      beamLight.position.copy(fillLight.position);
      beamLight.target.position.set(
        camera.position.x + _dir.x * 8,
        camera.position.y - 1.2 + _dir.y * 5,
        camera.position.z + _dir.z * 8
      );
      beamLight.intensity = 2.2 * power * flicker;

      pool.mesh.visible = false;
      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;
      return;
    }

    hand.group.visible = false;

    if (m === 'sail') {
      const pose = app.boat.pose();
      const fx = -Math.sin(pose.heading), fz = -Math.cos(pose.heading);
      boat.updateMatrixWorld();
      _bowWorld.copy(_bowLocal).applyMatrix4(boat.matrixWorld);

      fillLight.color.setHex(0xffcc82);
      fillLight.distance = 8;
      fillLight.position.set(pose.x, boat.position.y + 0.95, pose.z);
      fillLight.intensity = 0.95 * power * flicker;

      beamLight.color.setHex(0xffe0a3);
      beamLight.distance = 38;
      beamLight.angle = 0.58;
      beamLight.penumbra = 0.62;
      beamLight.position.copy(_bowWorld);
      beamLight.target.position.set(_bowWorld.x + fx * 18, -0.4, _bowWorld.z + fz * 18);
      beamLight.intensity = 4.6 * power;

      if (bowLamp) bowLamp.material.emissiveIntensity = 1.6 + gloom * 1.4;
      if (bowBeam) {
        bowBeam.visible = true;
        bowBeam.material.uniforms.uOpacity.value = 0.04 + gloom * 0.14;
      }
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;
      if (sternLamp) sternLamp.material.emissiveIntensity = Math.max(sternLamp.material.emissiveIntensity, 1.4 + gloom * 1.6);

      pool.mesh.visible = true;
      pool.mesh.position.set(_bowWorld.x + fx * 11.5, 0, _bowWorld.z + fz * 11.5);
      pool.mesh.rotation.y = pose.heading;
      pool.mesh.scale.set(12.5, 1, 23.0);
      pool.uniforms.uTime.value = t;
      pool.uniforms.uShape.value = 1;
      pool.uniforms.uColor.value.copy(_poolColor.setHex(0xffdfa0));
      pool.uniforms.uStrength.value = (0.14 + gloom * 0.42);
      return;
    }

    if (m === 'fishChair') {
      const lure = app.fishing.lure;
      const tx = lure ? THREE.MathUtils.clamp(lure.x, WORLD.seat.x - 10, WORLD.seat.x + 10) : WORLD.seat.x;
      const tz = lure ? THREE.MathUtils.clamp(lure.z, WORLD.seat.z - 18, WORLD.seat.z - 2.5) : WORLD.seat.z - 6.0;

      fillLight.color.setHex(0xffbe68);
      fillLight.distance = 12;
      fillLight.position.set(WORLD.seat.x - 0.85, WORLD.seat.y + 0.15, WORLD.seat.z - 0.9);
      fillLight.intensity = 2.0 * power * flicker;

      beamLight.color.setHex(0xffc978);
      beamLight.distance = 28;
      beamLight.angle = 0.62;
      beamLight.penumbra = 0.72;
      beamLight.position.set(WORLD.seat.x - 0.9, WORLD.seat.y + 0.55, WORLD.seat.z - 1.1);
      beamLight.target.position.set(tx, 0, tz);
      beamLight.intensity = 2.4 * power * flicker;

      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) candilLamp.material.emissiveIntensity = 0;

      pool.mesh.visible = true;
      pool.mesh.position.set(tx, 0, tz);
      pool.mesh.rotation.y = 0;
      const size = lure ? 9.5 : 11.5;
      pool.mesh.scale.set(size, 1, size);
      pool.uniforms.uTime.value = t;
      pool.uniforms.uShape.value = 0;
      pool.uniforms.uColor.value.copy(_poolColor.setHex(0xffb85c));
      pool.uniforms.uStrength.value = (0.14 + night * 0.44) * flicker;
      return;
    }

    if (m === 'fishBoat' || m === 'fishAbyss') {
      const abyss = m === 'fishAbyss';
      const pose = app.boat.pose();
      const fx = -Math.sin(pose.heading), fz = -Math.cos(pose.heading);
      boat.updateMatrixWorld();
      _candilWorld.copy(_candilLocal).applyMatrix4(boat.matrixWorld);

      const lure = app.fishing.lure;
      const tx = lure ? THREE.MathUtils.lerp(pose.x + fx * 3.0, lure.x, 0.55) : pose.x + fx * 3.8;
      const tz = lure ? THREE.MathUtils.lerp(pose.z + fz * 3.0, lure.z, 0.55) : pose.z + fz * 3.8;

      fillLight.color.setHex(abyss ? 0xb46aff : 0x52e6d6);
      fillLight.distance = abyss ? 16 : 13;
      fillLight.position.set(_candilWorld.x, _candilWorld.y + 0.28, _candilWorld.z);
      fillLight.intensity = (abyss ? 2.6 : 2.2) * power * flicker;

      beamLight.color.setHex(abyss ? 0x9078ff : 0x46e6d4);
      beamLight.distance = abyss ? 34 : 30;
      beamLight.angle = abyss ? 0.84 : 0.78;
      beamLight.penumbra = 0.75;
      beamLight.position.set(_candilWorld.x, _candilWorld.y + 0.55, _candilWorld.z);
      beamLight.target.position.set(tx, -0.2, tz);
      beamLight.intensity = (abyss ? 3.3 : 2.8) * power * flicker;

      if (bowBeam) bowBeam.visible = false;
      if (bowLamp) bowLamp.material.emissiveIntensity = 0;
      if (candilLamp) {
        candilLamp.material.emissive.setHex(abyss ? 0xc468ff : 0x46e6d4);
        candilLamp.material.emissiveIntensity = 1.9 + gloom * 1.5;
      }

      pool.mesh.visible = true;
      pool.mesh.position.set(tx, 0, tz);
      pool.mesh.rotation.y = 0;
      const size = lure ? (abyss ? 15.0 : 13.5) : (abyss ? 17.0 : 15.0);
      pool.mesh.scale.set(size, 1, size);
      pool.uniforms.uTime.value = t;
      pool.uniforms.uShape.value = 0;
      pool.uniforms.uColor.value.copy(_poolColor.setHex(abyss ? 0xb46aff : 0x46e6d4));
      pool.uniforms.uStrength.value = ((abyss ? 0.20 : 0.16) + gloom * (abyss ? 0.54 : 0.50)) * flicker;
    }
  }

  return { toggle, update };
}
~~~~

## src\life.js

~~~~js
import * as THREE from 'three';
import { waveHeight } from './config.js';
import { createRoute } from './scene/route.js';

// ---------- Vida del mar: paso al mar abierto, gaviotas esculpidas y sombras de peces ----------
function makeGullWing(tipColor, mantleColor) {
  // Ala interior (hombro -> codo)
  const innerShape = new THREE.Shape([
    new THREE.Vector2(0, 0.13),
    new THREE.Vector2(0.46, 0.08),
    new THREE.Vector2(0.44, -0.09),
    new THREE.Vector2(0, -0.14),
  ]);
  const innerGeo = new THREE.ShapeGeometry(innerShape);
  innerGeo.rotateX(Math.PI / 2);
  const innerMat = new THREE.MeshBasicMaterial({ color: mantleColor, side: THREE.DoubleSide });

  // Ala exterior afinada con punta oscura (codo -> punta)
  const outerShape = new THREE.Shape([
    new THREE.Vector2(0, 0.08),
    new THREE.Vector2(0.52, -0.04),
    new THREE.Vector2(0.32, -0.14),
    new THREE.Vector2(0, -0.09),
  ]);
  const outerGeo = new THREE.ShapeGeometry(outerShape);
  outerGeo.rotateX(Math.PI / 2);
  const outerMat = new THREE.MeshBasicMaterial({ color: tipColor, side: THREE.DoubleSide });

  return { innerGeo, innerMat, outerGeo, outerMat };
}

function makeFishSilhouetteGeo() {
  const s = new THREE.Shape([
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.32, 0.15),
    new THREE.Vector2(0.0, 0.19),
    new THREE.Vector2(-0.34, 0.08),
    new THREE.Vector2(-0.56, 0.21),
    new THREE.Vector2(-0.42, 0),
    new THREE.Vector2(-0.56, -0.21),
    new THREE.Vector2(-0.34, -0.08),
    new THREE.Vector2(0.0, -0.19),
    new THREE.Vector2(0.32, -0.15),
  ]);
  const geo = new THREE.ShapeGeometry(s);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export function createLife(scene) {
  const route = createRoute(scene);

  // ---------- Gaviotas articuladas con planeo y banqueo ----------
  const gulls = [];
  const wingAssets = makeGullWing(0x2d3846, 0xd8e0e6);
  const bodyGeo = new THREE.SphereGeometry(0.11, 8, 6);
  bodyGeo.scale(0.9, 0.65, 2.5);
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0xf4f7fa });
  const tailGeo = new THREE.ShapeGeometry(new THREE.Shape([
    new THREE.Vector2(-0.11, 0),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.18, -0.24),
    new THREE.Vector2(-0.18, -0.24),
  ])).rotateX(Math.PI / 2);
  const beakGeo = new THREE.ConeGeometry(0.025, 0.14, 5);
  beakGeo.rotateX(Math.PI / 2);
  const beakMat = new THREE.MeshBasicMaterial({ color: 0xe6a83a });

  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tail.position.set(0, 0.01, -0.22);
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.position.set(0, -0.01, 0.31);

    const rightInner = new THREE.Group();
    const rInMesh = new THREE.Mesh(wingAssets.innerGeo, wingAssets.innerMat);
    const rightOuter = new THREE.Group();
    rightOuter.position.set(0.44, 0, 0);
    rightOuter.add(new THREE.Mesh(wingAssets.outerGeo, wingAssets.outerMat));
    rightInner.add(rInMesh, rightOuter);

    const leftInner = new THREE.Group();
    leftInner.scale.x = -1;
    const lInMesh = new THREE.Mesh(wingAssets.innerGeo, wingAssets.innerMat);
    const leftOuter = new THREE.Group();
    leftOuter.position.set(0.44, 0, 0);
    leftOuter.add(new THREE.Mesh(wingAssets.outerGeo, wingAssets.outerMat));
    leftInner.add(lInMesh, leftOuter);

    g.add(body, tail, beak, leftInner, rightInner);
    const scale = 0.85 + (i % 3) * 0.2;
    g.scale.setScalar(scale);

    g.userData = {
      radius: 14 + i * 4.2,
      zCenter: -26 - (i % 2) * 8,
      zRatio: 0.56 + (i % 3) * 0.08,
      alt: 11.5 + (i % 4) * 2.2,
      speed: (i % 2 ? 1 : -1) * (0.095 + i * 0.022),
      phase: i * 1.65,
      flap: 5.4 + i * 0.55,
      leftInner, rightInner, leftOuter, rightOuter,
    };
    scene.add(g);
    gulls.push(g);
  }
  const gullNext = new THREE.Vector3();

  // ---------- Sombras de peces bajo el agua (silueta real) ----------
  const shadowGeo = makeFishSilhouetteGeo();
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x05141f, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide,
  });
  const shadows = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(shadowGeo, shadowMat);
    m.renderOrder = 1;
    const s = 0.95 + Math.random() * 0.95;
    m.scale.set(s, 1, s * (0.9 + Math.random() * 0.18));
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
        const da = u.speed > 0 ? 0.12 : -0.12;
        const y = u.alt + Math.sin(t * 0.55 + u.phase) * 1.5;
        g.position.set(Math.cos(a) * u.radius, y, u.zCenter + Math.sin(a) * u.radius * u.zRatio);
        gullNext.set(Math.cos(a + da) * u.radius, y, u.zCenter + Math.sin(a + da) * u.radius * u.zRatio);
        g.lookAt(gullNext);
        // Alabeo suave al girar en círculos
        g.rotateZ(u.speed > 0 ? -0.22 : 0.22);

        // Alterna ráfagas de aleteo con planeos serenos
        const glideCycle = Math.sin(t * 0.42 + u.phase * 1.3);
        const flapMix = THREE.MathUtils.smoothstep(glideCycle, -0.15, 0.35);
        const inner = Math.sin(t * u.flap + u.phase) * 0.46 * flapMix + 0.12;
        const outer = Math.sin(t * u.flap + u.phase - 0.85) * 0.52 * flapMix - 0.22;
        u.rightInner.rotation.z = inner;
        u.leftInner.rotation.z = inner;
        u.rightOuter.rotation.z = outer;
        u.leftOuter.rotation.z = outer;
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
          u.pos.addScaledVector(tmp, u.speed * (chasing ? 1.45 : 1) * dt);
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
<tr><td>Tab</td><td>cambiar destino (Mar Abierto / El Abismo)</td></tr>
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
<tr><td>L</td><td>encender / apagar lámpara (4 modos)</td></tr>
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
const MAX_GEAR = 8;
const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
const BAIT_IDS = new Set(BAITS.map((b) => b.id));
const SPEED_KEYS = Object.keys(TIME.speeds);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const r3 = (v) => Math.round(v * 1000) / 1000;

// null: todo bien · 'apartada': hay copia · 'intacta': no se pudo copiar y no se pisa
let damaged = null;
export const damagedSave = () => damaged;

export function serialize(game, { hour, speed, quality, seated, spot, sailing, boat, player }) {
  const safeSpot = spot === 'abyss' ? 'abyss' : spot === 'boat' ? 'boat' : 'chair';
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
    spot: safeSpot,
    sailing: !!sailing,
    boatUnlocked: !!game.boatUnlocked,
    shoreDone: !!game.shoreDone,
    seaDone: !!game.seaDone,
    abyssUnlocked: !!game.abyssUnlocked,
    abyssDone: !!game.abyssDone,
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

  const rod = int(raw.rod, 1, MAX_GEAR, 'caña');
  const reel = int(raw.reel ?? 1, 1, MAX_GEAR, 'carrete');
  const line = int(raw.line, 1, MAX_GEAR, 'sedal');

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
  let abyssUnlocked = !!raw.abyssUnlocked;
  let abyssDone = !!raw.abyssDone;
  let allDone = !!raw.allDone;

  // Compatibilidad con partidas antiguas de 48 especies: al añadir El Abismo,
  // allDone se reevalúa hasta cerrar las 59 (seaDone sigue siendo true).
  if (!completed && !abyssDone && !abyssUnlocked) allDone = false;

  if (completed) {
    for (const sp of SPECIES) {
      if (!isAvailable(sp) && !sp.legend) continue;
      if (!seen.has(sp.id)) { seen.add(sp.id); collection.push([sp.id, 1, sp.minCm]); }
    }
    if (!rey) rey = { cm: reySp.minCm, kg: 30 };
    if (!best || best.cm < rey.cm) best = { id: reySp.id, name: reySp.name, cm: rey.cm };
    boatUnlocked = true; shoreDone = true; seaDone = true;
    abyssUnlocked = true; abyssDone = true; allDone = true;
  }

  let bait = BAIT_IDS.has(raw.bait) ? raw.bait : 'pan';
  const baitDef = BAITS.find((b) => b.id === bait);
  if (baitDef && (baitDef.reqRod > rod || (baitDef.reqZone === 'abismo' && !abyssUnlocked))) {
    bait = 'pan';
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
        z: num(raw.boat.z, -210, 40, 'barca Z'),
        heading: num(raw.boat.heading, -1e4, 1e4, 'rumbo'),
      };
    } catch { /* amarre por defecto */ }
  }

  let spot = raw.spot === 'abyss' ? 'abyss' : raw.spot === 'boat' ? 'boat' : 'chair';
  let sailing = !!raw.sailing;
  let seated = !!raw.seated;
  if (!boatUnlocked) { sailing = false; if (spot !== 'chair') { spot = 'chair'; seated = false; } }
  if (!abyssUnlocked && spot === 'abyss') { spot = 'boat'; seated = false; }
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
    boatUnlocked, shoreDone, seaDone, abyssUnlocked, abyssDone, allDone,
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
  scene.fog = new THREE.Fog(0xc97a6a, 95, 250);

  const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 750);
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
        if (c.position.x > 175) c.position.x = -175;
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
    [-95, 34, -155, 1.2], [-45, 30, -125, 1], [5, 44, -205, 1.5], [65, 38, -165, 1.1],
    [82, 28, -115, 0.85], [125, 46, -230, 1.3], [-135, 42, -210, 1.0], [-30, 40, -265, 1.35],
    [70, 44, -275, 1.25],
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

// Garantiza uv, color e index para mergeGeometries
function finalizeGeo(g) {
  const count = g.attributes.position.count;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  if (!g.index) {
    const idx = [];
    for (let i = 0; i < count; i++) idx.push(i);
    g.setIndex(idx);
  }
  return g;
}

function rBox(parts, w, h, d, hex, x, y, z, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

function rCyl(parts, rT, rB, h, hex, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) {
  const g = new THREE.CylinderGeometry(rT, rB, h, seg);
  if (rx) g.rotateX(rx);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  parts.push(paint(g, hex));
}

const lerp = (a, b, t) => a + (b - a) * t;

// Estaciones del casco desde proa (-Z) hasta popa (+Z)
const STATIONS = [
  { z: -1.64, halfB: 0.02, keelY: 0.22, chineB: 0.015, chineY: 0.34, sheerY: 0.68 },
  { z: -1.32, halfB: 0.30, keelY: 0.07, chineB: 0.16,  chineY: 0.20, sheerY: 0.62 },
  { z: -0.92, halfB: 0.50, keelY: 0.01, chineB: 0.32,  chineY: 0.14, sheerY: 0.57 },
  { z: -0.42, halfB: 0.60, keelY: 0.00, chineB: 0.41,  chineY: 0.12, sheerY: 0.54 },
  { z:  0.14, halfB: 0.62, keelY: 0.00, chineB: 0.43,  chineY: 0.12, sheerY: 0.54 },
  { z:  0.66, halfB: 0.56, keelY: 0.02, chineB: 0.39,  chineY: 0.14, sheerY: 0.55 },
  { z:  1.06, halfB: 0.45, keelY: 0.07, chineB: 0.31,  chineY: 0.19, sheerY: 0.58 },
  { z:  1.32, halfB: 0.35, keelY: 0.14, chineB: 0.24,  chineY: 0.24, sheerY: 0.60 },
];

function stationProfile(s, side, inset = 0) {
  const bScale = inset ? Math.max(0, 1 - inset / Math.max(s.halfB, 0.05)) : 1;
  const kY = s.keelY + inset * 0.8;
  const cY = s.chineY + inset * 0.65;
  const shY = s.sheerY;
  const cB = s.chineB * bScale * side;
  const hB = s.halfB * bScale * side;
  return [
    [0, kY, s.z],
    [cB, cY, s.z],
    [lerp(cB, hB, 0.32), lerp(cY, shY, 0.28), s.z],
    [lerp(cB, hB, 0.54), lerp(cY, shY, 0.44), s.z],
    [hB, shY, s.z],
  ];
}

// Construye un cuadrilátero plano (2 triángulos) con color de vértice
function makeQuadCollector() {
  const pos = [];
  const col = [];
  const tmp = new THREE.Color();
  const pushV = (p, c) => {
    pos.push(p[0], p[1], p[2]);
    col.push(c.r, c.g, c.b);
  };
  const quad = (p0, p1, p2, p3, hex, flip = false) => {
    tmp.setHex(hex);
    if (!flip) {
      pushV(p0, tmp); pushV(p1, tmp); pushV(p3, tmp);
      pushV(p1, tmp); pushV(p2, tmp); pushV(p3, tmp);
    } else {
      pushV(p0, tmp); pushV(p3, tmp); pushV(p1, tmp);
      pushV(p1, tmp); pushV(p3, tmp); pushV(p2, tmp);
    }
  };
  const toGeo = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return finalizeGeo(g);
  };
  return { quad, toGeo };
}

function buildHull() {
  const HULL_BOT = 0x62372c;
  const HULL_NAVY_D = 0x263b4d;
  const STRIPE = 0xe6dcc4;
  const HULL_NAVY = 0x314a60;
  const INNER_BOT = 0x6e5135;
  const INNER_SIDE = 0x8a6a4a;
  const RAIL = 0x5f4228;

  const { quad, toGeo } = makeQuadCollector();
  const outerCols = [HULL_BOT, HULL_NAVY_D, STRIPE, HULL_NAVY];
  const innerCols = [INNER_BOT, INNER_SIDE, INNER_SIDE, 0x9c7b56];

  for (let i = 0; i < STATIONS.length - 1; i++) {
    const a = STATIONS[i], b = STATIONS[i + 1];
    for (const side of [1, -1]) {
      const aO = stationProfile(a, side, 0);
      const bO = stationProfile(b, side, 0);
      const aI = stationProfile(a, side, 0.055);
      const bI = stationProfile(b, side, 0.055);
      const flipOuter = side === -1;
      for (let j = 0; j < 4; j++) {
        quad(aO[j], aO[j + 1], bO[j + 1], bO[j], outerCols[j], flipOuter);
        quad(aI[j], aI[j + 1], bI[j + 1], bI[j], innerCols[j], !flipOuter);
      }
      // tapa de la regala (une casco exterior e interior con grosor real, normal +Y)
      quad(aO[4], aI[4], bI[4], bO[4], RAIL, flipOuter);
    }
  }

  // espejo de popa (cierra la barca atrás con grosor)
  const st = STATIONS[STATIONS.length - 1];
  const pR = stationProfile(st, 1, 0);
  const pL = stationProfile(st, -1, 0);
  const iR = stationProfile(st, 1, 0.055);
  const iL = stationProfile(st, -1, 0.055);
  for (let j = 0; j < 4; j++) {
    quad(pL[j], pR[j], pR[j + 1], pL[j + 1], j === 0 ? HULL_BOT : j === 2 ? STRIPE : HULL_NAVY_D, false);
    quad(iL[j], iR[j], iR[j + 1], iL[j + 1], INNER_SIDE, true);
  }
  quad(pL[4], pR[4], iR[4], iL[4], RAIL, true);

  // cubierta de proa elevada (triángulo proa-estación 1)
  const s0 = STATIONS[0], s1 = STATIONS[1], s2 = STATIONS[2];
  const f1L = [-s1.halfB * 0.88, s1.sheerY - 0.05, s1.z];
  const f1R = [s1.halfB * 0.88, s1.sheerY - 0.05, s1.z];
  const f2L = [-s2.halfB * 0.90, s2.sheerY - 0.05, s2.z];
  const f2R = [s2.halfB * 0.90, s2.sheerY - 0.05, s2.z];
  quad([0, s0.sheerY - 0.04, s0.z + 0.04], f1L, f1R, [0, s0.sheerY - 0.04, s0.z + 0.04], 0x8a6a4a, false);
  quad(f1L, f2L, f2R, f1R, 0x947350, false);

  return toGeo();
}

// Remo articulado: pivota exactamente en la chumacera
function makeOar(side) {
  const g = new THREE.Group();
  const parts = [];
  const OAR = 0xa68558, GRIP = 0x563c26, BLADE = 0x7d5d3b, LEATHER = 0x3b2a1e;
  // caña del remo (hacia -Z es la empuñadura interior; hacia +Z la pala)
  rCyl(parts, 0.022, 0.026, 1.48, OAR, 0, 0, 0.30, 6, Math.PI / 2);
  rCyl(parts, 0.028, 0.028, 0.22, GRIP, 0, 0, -0.40, 6, Math.PI / 2);
  // collar de cuero en el apoyo
  rCyl(parts, 0.032, 0.032, 0.14, LEATHER, 0, 0, 0.0, 6, Math.PI / 2);
  // pala ahusada
  const blade = new THREE.BoxGeometry(0.16, 0.024, 0.44);
  blade.translate(0, 0, 1.18);
  parts.push(paint(blade, BLADE));
  const tip = new THREE.BoxGeometry(0.13, 0.022, 0.06);
  tip.translate(0, 0, 1.42);
  parts.push(paint(tip, OAR));

  const mesh = new THREE.Mesh(
    mergeGeometries(parts, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  g.add(mesh);
  g.position.set(side * 0.57, 0.57, -0.18);
  g.rotation.y = side * 0.24;
  g.rotation.z = side * -0.06;
  return g;
}

// Haz cónico volumétrico del foco de proa (controlado desde src/lamp.js)
function makeBowBeam() {
  const LEN = 20;
  const geo = new THREE.ConeGeometry(4.0, LEN, 16, 1, true);
  geo.translate(0, -LEN / 2, 0);
  geo.rotateX(Math.PI / 2); // abre hacia -Z (adelante)
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffe0a3) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      void main() {
        vAlong = clamp(-position.z / ${LEN.toFixed(1)}, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlong;
      void main() {
        float fade = pow(1.0 - vAlong, 1.65) * smoothstep(0.0, 0.06, vAlong);
        float a = fade * uOpacity;
        if (a <= 0.002) discard;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0.72, -1.52);
  mesh.rotation.x = -0.11;
  mesh.renderOrder = 4;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

export function createBoat(scene) {
  // ---------- Barca del farero (llaüt / bote clásico) ----------
  // Eslora a lo largo de Z: la proa mira a -Z. El banco del timón está en z=0.16.
  const bp = [];
  const WOOD = 0x8a6a4a, WOOD_L = 0x9c7b56, WOOD_D = 0x63462c, TRIM = 0x563c26, KEEL = 0x4b3422;
  const BRASS = 0xc29c4a, IRON = 0x34383d, ROPE = 0xb9a072, TACKLE = 0x3f6478;
  const BUOY_W = 0xe8e0cf, BUOY_R = 0xb84634, BUCKET = 0x355c6e;

  // casco esculpido de doble capa
  bp.push(buildHull());

  // quilla exterior y roda de proa
  box(bp, 0.07, 0.08, 2.75, KEEL, 0, -0.02, -0.14);
  rBox(bp, 0.075, 0.56, 0.09, TRIM, 0, 0.44, -1.62, 0, -0.32);

  // cuadernas interiores (costillas de madera)
  for (let i = 1; i < STATIONS.length - 1; i++) {
    const s = STATIONS[i];
    if (Math.abs(s.z) > 1.15) continue;
    const w = s.halfB * 1.62;
    box(bp, s.chineB * 1.75, 0.055, 0.045, WOOD_D, 0, s.chineY + 0.06, s.z);
    for (const side of [-1, 1]) {
      rBox(bp, 0.04, s.sheerY - s.chineY - 0.04, 0.045, WOOD_D,
        side * lerp(s.chineB, s.halfB, 0.46) * 0.90,
        lerp(s.chineY, s.sheerY, 0.50),
        s.z, 0, 0, side * -0.40);
    }
    if (w > 0.7) {
      // pequeños refuerzos laterales bajo la regala
      for (const side of [-1, 1]) {
        box(bp, 0.05, 0.035, 0.09, TRIM, side * (s.halfB - 0.07), s.sheerY - 0.07, s.z);
      }
    }
  }

  // tablillas del piso interior (pana)
  for (const dx of [-0.24, -0.08, 0.08, 0.24]) {
    box(bp, 0.13, 0.032, 1.98, Math.abs(dx) < 0.15 ? WOOD_L : WOOD, dx, 0.19, 0.08);
  }

  // bancadas (la central en z=0.16 coincide con WORLD.boatSeat)
  box(bp, 1.10, 0.055, 0.30, WOOD_L, 0, 0.46, 0.16);
  box(bp, 1.10, 0.035, 0.06, TRIM, 0, 0.43, 0.02);
  box(bp, 0.92, 0.055, 0.25, WOOD_L, 0, 0.46, -0.68);
  box(bp, 0.72, 0.055, 0.26, WOOD, 0, 0.45, 0.92);

  // cornamusa de latón y cabo enrollado en la cubierta de proa
  cyl(bp, 0.028, 0.034, 0.06, BRASS, 0, 0.63, -1.26, 6);
  box(bp, 0.18, 0.028, 0.04, BRASS, 0, 0.66, -1.26);
  const bowCoil = new THREE.TorusGeometry(0.11, 0.022, 6, 12);
  bowCoil.rotateX(Math.PI / 2);
  bowCoil.translate(0.12, 0.56, -1.04);
  bp.push(paint(bowCoil, ROPE));

  // chumaceras de latón en ambas bandas
  for (const side of [-1, 1]) {
    cyl(bp, 0.032, 0.036, 0.08, BRASS, side * 0.57, 0.56, -0.18, 7);
    // cañeros decorativos a popa
    rCyl(bp, 0.024, 0.024, 0.16, BRASS, side * 0.46, 0.58, 0.78, 6, 0.35, 0, side * -0.25);
  }

  // timón exterior y caña en la popa
  box(bp, 0.045, 0.44, 0.24, WOOD_D, 0, 0.30, 1.44);
  box(bp, 0.06, 0.05, 0.08, BRASS, 0, 0.46, 1.33);
  box(bp, 0.06, 0.05, 0.08, BRASS, 0, 0.22, 1.33);
  rBox(bp, 0.045, 0.045, 0.54, TRIM, 0, 0.60, 1.18, 0, -0.12);

  // argollas de latón en el espejo de popa
  for (const side of [-1, 1]) {
    const ring = new THREE.TorusGeometry(0.045, 0.012, 5, 10);
    ring.translate(side * 0.22, 0.48, 1.34);
    bp.push(paint(ring, BRASS));
  }

  // detalles de pesca en el interior: caja de aparejos y cubo achicador
  box(bp, 0.32, 0.17, 0.22, TACKLE, -0.26, 0.29, -0.26);
  box(bp, 0.34, 0.04, 0.24, WOOD_D, -0.26, 0.38, -0.26);
  box(bp, 0.10, 0.03, 0.03, BRASS, -0.26, 0.41, -0.26);
  cyl(bp, 0.125, 0.10, 0.19, BUCKET, 0.27, 0.30, 0.62, 9);
  cyl(bp, 0.128, 0.128, 0.018, IRON, 0.27, 0.37, 0.62, 9);

  // defensa (boyín) colgada a estribor
  cyl(bp, 0.075, 0.075, 0.24, BUOY_W, 0.64, 0.34, -0.45, 8);
  cyl(bp, 0.078, 0.078, 0.055, BUOY_R, 0.64, 0.42, -0.45, 8);
  cyl(bp, 0.078, 0.078, 0.055, BUOY_R, 0.64, 0.26, -0.45, 8);

  // poste y caperuza del farol de popa
  cyl(bp, 0.028, 0.038, 0.50, IRON, 0.36, 0.78, 1.08, 6);
  box(bp, 0.16, 0.035, 0.16, IRON, 0.36, 1.04, 1.08);
  box(bp, 0.14, 0.03, 0.14, IRON, 0.36, 0.85, 1.08);

  // carcasa del foco de proa (soporte + cilindro de latón/hierro)
  cyl(bp, 0.032, 0.04, 0.18, IRON, 0, 0.66, -1.44, 6);
  rCyl(bp, 0.095, 0.078, 0.18, BRASS, 0, 0.72, -1.46, 10, Math.PI / 2);
  rCyl(bp, 0.105, 0.105, 0.03, IRON, 0, 0.72, -1.55, 10, Math.PI / 2);

  // soporte lateral de la lámpara de candil (babor proa)
  rCyl(bp, 0.018, 0.022, 0.22, IRON, -0.52, 0.52, -0.72, 6, 0, 0, 0.62);
  box(bp, 0.11, 0.04, 0.11, IRON, -0.60, 0.56, -0.72);

  const boat = new THREE.Mesh(
    mergeGeometries(bp, false),
    new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 0, specular: 0x000000 })
  );
  boat.position.set(WORLD.mooring.x, 0, WORLD.mooring.z);
  boat.rotation.order = 'YXZ';
  scene.add(boat);

  // Farol de popa (mantenido en boat.userData.lamp para boat.js)
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.16, 0.11),
    new THREE.MeshLambertMaterial({ color: 0x2a2416, emissive: 0xffc46a, emissiveIntensity: 0 })
  );
  lamp.position.set(0.36, 0.945, 1.08);
  boat.add(lamp);

  // Lente del foco de proa
  const bowLamp = new THREE.Mesh(
    new THREE.CircleGeometry(0.082, 10),
    new THREE.MeshLambertMaterial({ color: 0x2c2a24, emissive: 0xffe0a3, emissiveIntensity: 0, side: THREE.DoubleSide })
  );
  bowLamp.position.set(0, 0.72, -1.568);
  bowLamp.rotation.y = Math.PI;
  boat.add(bowLamp);

  // Haz volumétrico del foco de proa (lo enciende src/lamp.js en modo sail)
  const bowBeam = makeBowBeam();
  boat.add(bowBeam);

  // Lámpara turquesa de candil para pesca nocturna en mar abierto
  const candilLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.065, 8, 6),
    new THREE.MeshLambertMaterial({ color: 0x1e3838, emissive: 0x46e6d4, emissiveIntensity: 0 })
  );
  candilLamp.position.set(-0.60, 0.49, -0.72);
  boat.add(candilLamp);

  // Remos animados
  const leftOar = makeOar(-1);
  const rightOar = makeOar(1);
  boat.add(leftOar, rightOar);

  boat.userData.lamp = lamp;
  boat.userData.bowLamp = bowLamp;
  boat.userData.bowBeam = bowBeam;
  boat.userData.candilLamp = candilLamp;
  boat.userData.oars = { left: leftOar, right: rightOar };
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
        if (d >= 1.0) discard;
        // Núcleo cálido con corona suave (evita sensación de círculo plano)
        float core = exp(-d * d * 9.0) * 0.65;
        float halo = pow(max(1.0 - d, 0.0), 2.3) * 0.65;
        float a = (core + halo) * uStrength;
        gl_FragColor = vec4(uColor * (1.0 + core * 0.5), a);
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

// ---------- Haz del faro volumétrico (sin bordes duros) ----------
const BEAM_LEN = 76;
function makeBeam() {
  const geo = new THREE.ConeGeometry(6.8, BEAM_LEN, 22, 1, true);
  geo.translate(0, -BEAM_LEN / 2, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xffdfa6) },
      uOpacity: { value: 0 },
    },
    vertexShader: `
      varying float vAlong;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main(){
        vAlong = clamp(-position.y / ${BEAM_LEN.toFixed(1)}, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlong; varying vec3 vNormalV; varying vec3 vViewPos;
      void main(){
        // Atenuación longitudinal + borde suave Fresnel para ocultar la silueta del cono
        float along = pow(max(1.0 - vAlong, 0.0), 1.75) * smoothstep(0.0, 0.06, vAlong);
        float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.85);
        float a = along * edge * uOpacity * 2.25;
        if (a <= 0.001) discard;
        vec3 col = mix(vec3(0.95, 0.78, 0.50), vec3(1.0, 0.94, 0.80), pow(1.0 - vAlong, 2.5));
        gl_FragColor = vec4(col * uColor * a, a);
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

  // Haz opuesto más tenue para dar equilibrio clásico de faro costero
  const backMesh = new THREE.Mesh(geo, mat);
  backMesh.rotation.x = -Math.PI / 2;
  backMesh.scale.set(0.72, 0.65, 0.72);
  backMesh.frustumCulled = false;
  backMesh.renderOrder = 4;

  const group = new THREE.Group();
  group.add(mesh, backMesh);
  return { group, mat };
}

export function createLights(scene) {
  // ---------- Lámparas y halos ----------
  const lampMat = new THREE.MeshLambertMaterial({ color: 0xffc86e, emissive: 0xffb347, emissiveIntensity: 1.9 });
  const pierLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), lampMat);
  pierLamp.position.set(-1.15, 2.36, 5.2);
  scene.add(pierLamp);

  const lightLampMat = lampMat.clone();
  const lightLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.82, 12), lightLampMat);
  lightLamp.position.set(-24, 7.65, -30);
  scene.add(lightLamp);

  const glowPier = makeGlow(0xffb858, 1.8);
  glowPier.position.copy(pierLamp.position);

  // OPTIMIZACIÓN iGPU: FrontSide en vez de DoubleSide.
  const glowLight = makeGlow(0xffcf7a, 8.2);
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
import { WORLD, SAIL, LANE, LANE_SEA_COUNT, WAVES, waveHeight } from '../config.js';
import { paint } from '../geometry.js';

// ---------- El paso al mar, la ensenada, El Abismo y La Cueva del Rey ----------
let seed = 7411;
const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};

// Garantiza atributos completos antes de fusionar con mergeGeometries
function finalizeGeo(geo, hex = null) {
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (hex !== null) {
    paint(geo, hex);
  } else if (!geo.attributes.color) {
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  if (!geo.index) {
    const idx = new Uint32Array(count);
    for (let i = 0; i < count; i++) idx[i] = i;
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
  }
  if (!geo.attributes.normal) geo.computeVertexNormals();
  return geo;
}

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
  Math.hypot(x + 24, z + 30) > 8 + r &&
  Math.hypot(x - WORLD.abyssSpot.x, z - WORLD.abyssSpot.z) > WORLD.abyssSpot.r + r + 3.5 &&
  Math.hypot(x - WORLD.caveSpot.x, z - WORLD.caveSpot.z) > 28 + r;

const WET = new THREE.Color(0x232a30);
const ALGAE = new THREE.Color(0x2f4638);
const STONE = new THREE.Color(0x6c665f);
const BAND = new THREE.Color(0x9a8b78);
const CREST = new THREE.Color(0xaea393);
const MOSS = new THREE.Color(0x4d763e);

const BASALT_WET = new THREE.Color(0x0b0e15);
const BASALT_DARK = new THREE.Color(0x131823);
const BASALT_MID = new THREE.Color(0x1e2536);
const BASALT_VEIN = new THREE.Color(0x2f4968);
const BASALT_SHARP = new THREE.Color(0x3a324f);

// Roca estratificada costera o basalto abisal según la zona
function rock(x, y, z, sx, sy, sz, abyssal = false) {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const p = g.attributes.position;
  const s = rnd(0, 20);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const strata = (abyssal ? 0.11 : 0.08) * Math.sin(v.y * 10.0 + s);
    const ridge = (abyssal ? 0.30 : 0.25) * Math.sin(v.x * 2.6 + s) * Math.sin(v.y * 3.8 + s * 1.7) * Math.sin(v.z * 3.0 + s);
    const detail = 0.11 * Math.sin(v.x * 7.2 + v.z * 5.4 + s) * Math.sin(v.y * 8.5);
    const flatBase = v.y < -0.55 ? 0.72 : 1.0;
    v.multiplyScalar(1 + ridge + detail + strata);
    p.setXYZ(i, v.x * sx + x, v.y * sy * flatBase + y, v.z * sz + z);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const data = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i);
    const ny = n.getY(i);
    if (abyssal) {
      c.copy(BASALT_DARK).lerp(BASALT_MID, Math.max(0, Math.sin(h * 1.6 + s)) * 0.85);
      if (ny > 0.62 && h > 2.4) c.lerp(BASALT_SHARP, 0.5);
      if (h > 0.5 && h < 2.2) c.lerp(BASALT_VEIN, 0.34 * Math.max(0, Math.cos(h * 2.9 + s)));
      if (h < 0.6) c.lerp(BASALT_WET, Math.min(1, (0.6 - h) * 1.8));
    } else {
      c.copy(STONE).lerp(BAND, Math.max(0, Math.sin(h * 1.85 + s)) * 0.72);
      if (ny > 0.65 && h > 1.8) c.lerp(MOSS, THREE.MathUtils.smoothstep(ny, 0.65, 0.92));
      else if (ny > 0.5 && h > 3.2) c.lerp(CREST, 0.45);
      if (h < 1.15) {
        const alg = (1 - Math.abs(h - 0.65) / 0.55);
        if (alg > 0) c.lerp(ALGAE, alg * 0.48);
      }
      if (h < 0.55) c.lerp(WET, Math.min(1, (0.55 - h) * 1.9));
    }
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return finalizeGeo(g);
}

// Aguja de basalto tallada para los monolitos centinela de La Cueva del Rey
function basaltSpire(x, y, z, r, h, leanX, leanZ) {
  const g = new THREE.CylinderGeometry(r * 0.16, r, h, 7, 4);
  const p = g.attributes.position;
  const s = rnd(0, 15);
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
    const k = 1 + 0.18 * Math.sin(py * 1.7 + px * 2.1 + s);
    p.setXYZ(i, px * k, py, pz * k);
  }
  g.computeVertexNormals();
  g.rotateZ(leanZ);
  g.rotateX(leanX);
  g.translate(x, y + h * 0.42, z);
  const pos = g.attributes.position;
  const data = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    c.copy(BASALT_DARK).lerp(BASALT_MID, THREE.MathUtils.clamp((py - y) / Math.max(h, 1), 0, 1));
    if (py < 1.2) c.lerp(BASALT_WET, 0.7);
    else if (py > h * 0.7) c.lerp(BASALT_SHARP, 0.4);
    data[i * 3] = c.r;
    data[i * 3 + 1] = c.g;
    data[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return finalizeGeo(g);
}

// Pino marítimo mediterráneo orgánico
const CANOPY_DARK = new THREE.Color(0x21412b);
const CANOPY_MID = new THREE.Color(0x325e3b);
const CANOPY_LIGHT = new THREE.Color(0x4c7a48);

function canopyPuff(cx, cy, cz, rx, ry, rz, sSeed) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const bump = 1 + 0.22 * Math.sin(vx * 3.8 + sSeed) * Math.cos(vz * 3.5 - sSeed);
    const flatY = vy < 0 ? 0.58 : 0.92;
    p.setXYZ(i, vx * rx * bump + cx, vy * ry * flatY * bump + cy, vz * rz * bump + cz);
    c.copy(CANOPY_DARK)
      .lerp(CANOPY_MID, THREE.MathUtils.smoothstep(vy, -0.5, 0.25))
      .lerp(CANOPY_LIGHT, THREE.MathUtils.smoothstep(vy, 0.2, 0.9));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return finalizeGeo(g);
}

function pine(parts, x, y, z, s) {
  const leanX = rnd(-0.22, 0.22) * s;
  const leanZ = rnd(-0.22, 0.22) * s;
  const hTrunk = rnd(1.8, 2.5) * s;

  const t1 = new THREE.CylinderGeometry(0.11 * s, 0.19 * s, hTrunk * 0.62, 6);
  t1.rotateZ(-leanX * 0.18);
  t1.rotateX(leanZ * 0.18);
  t1.translate(x + leanX * 0.28, y + hTrunk * 0.3, z + leanZ * 0.28);
  parts.push(finalizeGeo(t1, 0x5c4632));

  const t2 = new THREE.CylinderGeometry(0.065 * s, 0.11 * s, hTrunk * 0.52, 6);
  t2.rotateZ(-leanX * 0.34);
  t2.rotateX(leanZ * 0.34);
  t2.translate(x + leanX * 0.72, y + hTrunk * 0.76, z + leanZ * 0.72);
  parts.push(finalizeGeo(t2, 0x674e38));

  const topX = x + leanX;
  const topY = y + hTrunk;
  const topZ = z + leanZ;
  parts.push(canopyPuff(topX, topY + 0.18 * s, topZ, 1.15 * s, 0.58 * s, 1.05 * s, rnd(0, 12)));
  parts.push(canopyPuff(topX + rnd(0.42, 0.68) * s, topY - 0.12 * s, topZ + rnd(-0.35, 0.35) * s, 0.72 * s, 0.44 * s, 0.68 * s, rnd(0, 12)));
  parts.push(canopyPuff(topX - rnd(0.38, 0.62) * s, topY + 0.04 * s, topZ + rnd(-0.38, 0.38) * s, 0.68 * s, 0.42 * s, 0.72 * s, rnd(0, 12)));
  parts.push(canopyPuff(topX + rnd(-0.25, 0.25) * s, topY + 0.42 * s, topZ + rnd(-0.25, 0.25) * s, 0.62 * s, 0.38 * s, 0.58 * s, rnd(0, 12)));
}

function crystalShard(x, y, z, r, h, rx, rz, hex) {
  const g = new THREE.CylinderGeometry(0.02, r, h, 5, 1);
  g.translate(0, h * 0.45, 0);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return finalizeGeo(g, hex);
}

const WAVE = WAVES.map((w) =>
  `h += sin(dot(p, vec2(${w.dir[0].toFixed(4)}, ${w.dir[1].toFixed(4)})) * ${w.freq.toFixed(4)} + uTime * ${w.speed.toFixed(4)}) * ${w.amp.toFixed(4)};\n`
).join('');

// Superficie que sigue las olas: 0 espuma, 1 zona de pesca, 2 luz lámpara, 3 fosa abisal
function surfaceMaterial(uTime, uNight, mode, center = WORLD.seaSpot, abyss = 0) {
  const body = [
    `float f1 = sin(vP.x * 2.6 + vP.y * 2.1 - uTime * 2.2);
     float f2 = cos(vP.x * 4.3 - vP.y * 3.7 + uTime * 1.9);
     float a = smoothstep(-0.08, 0.92, n * 0.75 + f1 * 0.55 + f2 * 0.4) * 0.68;
     vec3 c = vec3(0.84, 0.92, 0.95);`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float rim = smoothstep(0.055, 0.0, abs(d - 0.93));
     float innerRim = smoothstep(0.032, 0.0, abs(d - 0.81)) * step(-0.15, sin(ang * 14.0 + uTime * 1.5));
     float pulse = pow(fract(d * 2.2 - uTime * 0.42), 5.5) * (1.0 - smoothstep(0.56, 0.82, d));
     float near = mix(0.28, 1.0, smoothstep(9.0, 18.0, distance(cameraPosition.xz, uCenter)));
     float a = (rim * 0.95 + innerRim * 0.72 + pulse * 0.52 + 0.09 * (1.0 - smoothstep(0.86, 1.0, d))) * near;
     vec3 c0 = mix(vec3(0.28, 0.95, 0.92), vec3(0.32, 0.88, 1.00), uAbyss);
     vec3 c1 = mix(vec3(1.00, 0.85, 0.45), vec3(0.88, 0.37, 0.92), uAbyss);
     vec3 c = mix(c0, c1, rim * 0.9 + pulse * 0.35);`,
    `float core = pow(max(1.0 - d, 0.0), 1.65);
     float a = core * uNight * (0.78 + 0.22 * n);
     vec3 c = mix(vec3(0.10, 0.58, 0.56), vec3(1.0, 0.86, 0.52), max(1.0 - d * 1.45, 0.0));`,
    `float ang = atan(vUv.y - 0.5, vUv.x - 0.5);
     float swirl = 0.5 + 0.5 * sin(ang * 3.0 + d * 7.5 - uTime * 0.65);
     float hole = pow(max(1.0 - d, 0.0), 1.35);
     float ringGlow = smoothstep(0.06, 0.0, abs(d - 0.68)) * swirl;
     float a = clamp(hole * 0.62 + ringGlow * 0.28, 0.0, 0.78);
     vec3 c = mix(vec3(0.02, 0.03, 0.07), vec3(0.45, 0.18, 0.62), ringGlow * 0.8 + (1.0 - d) * 0.18);`,
  ][mode];
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime,
      uNight,
      uCenter: { value: new THREE.Vector2(center.x, center.z) },
      uAbyss: { value: abyss },
    },
    vertexShader: `
      uniform float uTime; varying vec2 vUv; varying vec2 vP;
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vec2 p = w.xz; float h = 0.0;
        ${WAVE}
        w.y = h + ${mode === 2 ? '0.05' : mode === 3 ? '0.03' : '0.1'};
        vUv = uv; vP = p;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uTime, uNight, uAbyss; uniform vec2 uCenter; varying vec2 vUv; varying vec2 vP;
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

function makeGlowSpriteMat(r, g, b) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, `rgba(${r},${g},${b},0.95)`);
  grad.addColorStop(0.45, `rgba(${Math.round(r * 0.85)},${Math.round(g * 0.82)},${b},0.45)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.SpriteMaterial({
    map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

const fishShapePts = [
  [1.15, 0], [0.55, 0.42], [0.05, 0.36], [-0.52, 0.16],
  [-1.18, 0.54], [-0.90, 0], [-1.18, -0.54], [-0.52, -0.16],
  [0.05, -0.36], [0.55, -0.42],
];

export function createRoute(scene) {
  const rocks = [], trees = [], foam = [], crystals = [];
  const uTime = { value: 0 }, uNight = { value: 0 };
  const solid = [{ x: -24, z: -30, r: 7 }];

  const glowGold = makeGlowSpriteMat(255, 220, 145);
  const glowCyan = makeGlowSpriteMat(98, 244, 232);
  const glowViolet = makeGlowSpriteMat(216, 120, 255);
  const crystalSprites = [];

  function addCrystalCluster(x, y, z, scale = 1, colorMode = 0) {
    const pal = colorMode === 2
      ? [0xffc966, 0xd878ff, 0xf2a83b]
      : colorMode === 1
        ? [0x54f0e8, 0x9b6eff, 0xc864ff]
        : [0xc464ff, 0x54f0e8, 0xe05fd0];
    for (let i = 0; i < 3; i++) {
      const hex = pal[(i + (colorMode | 0)) % pal.length];
      crystals.push(crystalShard(
        x + rnd(-0.35, 0.35) * scale,
        y,
        z + rnd(-0.35, 0.35) * scale,
        rnd(0.14, 0.24) * scale,
        rnd(0.95, 1.85) * scale,
        rnd(-0.36, 0.36),
        rnd(-0.36, 0.36),
        hex
      ));
    }
    const sp = new THREE.Sprite(colorMode === 2 ? glowGold : colorMode === 1 ? glowCyan : glowViolet);
    sp.position.set(x, y + 0.7 * scale, z);
    sp.scale.setScalar(2.6 * scale);
    scene.add(sp);
    crystalSprites.push(sp);
  }

  function place(x, z, r, h, forceAbyss = false) {
    if (!free(x, z, r * 1.25)) return;
    const abyssal = forceAbyss || z < -114;
    solid.push({ x, z, r: r * 1.45 });
    rocks.push(rock(x, h * 0.2, z, r, h * 0.78, r * rnd(0.8, 1.12), abyssal));
    rocks.push(rock(x + rnd(-r, r) * 0.58, 0.02, z + rnd(-r, r) * 0.58, r * 0.62, h * 0.28, r * 0.6, abyssal));
    if (r > 2.4) {
      rocks.push(rock(x - rnd(-r, r) * 0.52, -0.04, z - rnd(-r, r) * 0.52, r * 0.45, h * 0.18, r * 0.42, abyssal));
    }
    const ring = new THREE.RingGeometry(r * 0.72, r * 1.48, 30, 3);
    ring.rotateX(-Math.PI / 2);
    ring.translate(x, 0, z);
    foam.push(finalizeGeo(ring));
    if (abyssal) {
      if (r > 2.3 && rnd(0, 1) > 0.35) {
        addCrystalCluster(x + rnd(-r, r) * 0.25, h * 0.48, z + rnd(-r, r) * 0.25, rnd(0.85, 1.35), rnd(0, 1) > 0.55 ? 1 : 0);
      }
    } else if (h > 4.4) {
      pine(trees, x, h * 0.84, z, rnd(0.8, 1.22));
      if (r > 3.1) pine(trees, x + r * 0.28, h * 0.76, z + r * 0.22, rnd(0.58, 0.86));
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
  const abyss = WORLD.abyssSpot;
  const cave = WORLD.caveSpot;
  const len = Math.hypot(spot.x - WORLD.mooring.x, spot.z - WORLD.mooring.z);
  const fx = (spot.x - WORLD.mooring.x) / len, fz = (spot.z - WORLD.mooring.z) / len;
  const at = (ahead, side) => [spot.x + fx * ahead - fz * side, spot.z + fz * ahead + fx * side];
  const atAbyss = (ahead, side) => [abyss.x + fx * ahead - fz * side, abyss.z + fz * ahead + fx * side];
  const atCave = (ahead, side) => [cave.x + fx * ahead - fz * side, cave.z + fz * ahead + fx * side];

  // Acantilados de Mar Abierto y Gran Arco
  for (const deg of [72, 90, 108, 126]) {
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
    if (Math.sin(a) * 15 - 0.5 - r * 0.95 < 2.5) solid.push({ x, z, r: r * 1.3 });
    rocks.push(rock(x, Math.sin(a) * 15 - 0.5, z, r, r * 0.95, r * 0.9));
    if (i > 4 && i < 14 && i % 2) pine(trees, x, Math.sin(a) * 15 + r * 0.58, z, rnd(0.75, 1.15));
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const [x, z] = at(62 + rnd(-3, 3), side * (19 + k * 6));
      place(x, z, 5 - k * 0.8, 10 - k * 2.5);
    }
  }

  // ---------- Cuenca de El Abismo: pilares de basalto y vetas de cristal ----------
  for (const deg of [52, 74, 96, 118, 140]) {
    for (const side of [-1, 1]) {
      const a = THREE.MathUtils.degToRad(deg);
      const d = rnd(22, 31);
      const [x, z] = atAbyss(Math.cos(a) * d, Math.sin(a) * d * side);
      place(x, z, rnd(3.6, 5.8), rnd(7.5, 14.5), true);
    }
  }
  for (const side of [-1, 1]) {
    const [cx, cz] = atAbyss(rnd(-3, 5), side * 15.0);
    rocks.push(rock(cx, 0.8, cz, 2.5, 2.4, 2.3, true));
    solid.push({ x: cx, z: cz, r: 3.2 });
    addCrystalCluster(cx, 2.0, cz, 1.35, side > 0 ? 0 : 1);
  }

  // ---------- La Cueva del Rey (lejos al norte, diseño monumental — sin boss todavía) ----------
  // Agujas centinela que enmarcan la aproximación desde El Abismo
  for (const [ahead, side, rad, h, lean] of [
    [-20, -19, 3.8, 16.5, 0.14],
    [-20,  19, 3.8, 17.5, -0.14],
    [-9,  -22, 4.4, 21.0, 0.10],
    [-9,   22, 4.4, 20.0, -0.10],
  ]) {
    const [sx, sz] = atCave(ahead, side);
    solid.push({ x: sx, z: sz, r: rad * 1.4 });
    rocks.push(basaltSpire(sx, -0.8, sz, rad, h, rnd(-0.08, 0.08), lean));
    rocks.push(rock(sx, 0.4, sz, rad * 1.35, 2.2, rad * 1.25, true));
    const ring = new THREE.RingGeometry(rad * 0.9, rad * 1.9, 24, 2).rotateX(-Math.PI / 2);
    ring.translate(sx, 0, sz);
    foam.push(finalizeGeo(ring));
    addCrystalCluster(sx - Math.sign(side) * rad * 0.45, 2.4, sz, 1.5, side > 0 ? 0 : 1);
  }

  // Doble arco exterior + pórtico interior para dar silueta imponente a ~72 m
  for (const [aOff, span, archTop, baseR] of [
    [0, 17.5, 16.2, 4.0],
    [8.5, 13.8, 12.6, 3.4],
  ]) {
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI;
      const archY = Math.sin(a) * archTop - 0.8;
      const side = Math.cos(a) * span;
      const r = baseR + (1 - Math.sin(a)) * 2.8;
      const [x, z] = atCave(aOff + rnd(-0.9, 1.1), side);
      if (archY - r < 3.0) solid.push({ x, z, r: r * 1.25 });
      rocks.push(rock(x, archY, z, r, r * 1.05, r * 1.05, true));
      // Colmillos basálticos colgando del labio superior
      if (aOff === 0 && i >= 4 && i <= 14 && i % 2 === 0) {
        const fangH = rnd(3.2, 5.2);
        const fang = new THREE.ConeGeometry(0.85, fangH, 5);
        fang.rotateX(Math.PI);
        fang.translate(x, archY - r * 0.72 - fangH * 0.25, z);
        rocks.push(finalizeGeo(fang, 0x0b0e16));
      }
    }
  }
  // Cuernos/crestas coronando la entrada de la caverna
  for (const [side, h] of [[-12, 11], [-5, 9.5], [5, 10], [12, 11.5]]) {
    const [cx, cz] = atCave(3, side);
    rocks.push(basaltSpire(cx, 12.5, cz, 2.6, h, -0.18, -Math.sign(side) * 0.16));
  }

  // Macizo rocoso de paredes, bóveda y fondo de la caverna
  for (let depth = 5; depth <= 28; depth += 5.6) {
    const w = 16.5 - depth * 0.22;
    const archH = 14.8 - depth * 0.22;
    for (const side of [-1, 1]) {
      const [wx, wz] = atCave(depth, side * w);
      solid.push({ x: wx, z: wz, r: 6.2 });
      rocks.push(rock(wx, 3.8, wz, 6.2, archH * 0.76, 5.6, true));
      const [bx, bz] = atCave(depth, side * (w + 9.5));
      rocks.push(rock(bx, 6.2, bz, 8.2, 16.5, 7.6, true));
    }
    const [tx, tz] = atCave(depth, 0);
    rocks.push(rock(tx, archH + 1.2, tz, w * 0.92, 4.8, 5.6, true));
  }
  {
    const [bx, bz] = atCave(30, 0);
    solid.push({ x: bx, z: bz, r: 13 });
    rocks.push(rock(bx, 6.5, bz, 16.0, 14.5, 8.5, true));
  }

  // Cristales dorados y violeta flanqueando los pilares de la boca
  for (const side of [-1, 1]) {
    const [kx, kz] = atCave(-2.5, side * 14.8);
    addCrystalCluster(kx, 2.2, kz, 1.9, 2);
  }
  // Vacío negro interior + mancha oscura bajo la boca + leve aura ámbar del Rey
  {
    const [vx, vz] = atCave(16, 0);
    const voidGeo = new THREE.SphereGeometry(16.0, 16, 12);
    voidGeo.scale(1.12, 0.95, 1.45);
    const voidMesh = new THREE.Mesh(voidGeo, new THREE.MeshBasicMaterial({ color: 0x020307, side: THREE.BackSide }));
    voidMesh.position.set(vx, 4.2, vz);
    voidMesh.rotation.y = Math.atan2(-fx, -fz);
    scene.add(voidMesh);

    const [mx, mz] = atCave(5, 0);
    const mouthPool = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 48, 10).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, 3, { x: mx, z: mz }, 1)
    );
    mouthPool.position.set(mx, 0, mz);
    mouthPool.scale.set(17, 1, 17);
    mouthPool.frustumCulled = false;
    mouthPool.renderOrder = 1;
    scene.add(mouthPool);

    const [ex, ez] = atCave(21, 0);
    const caveBeacon = new THREE.Sprite(glowGold);
    caveBeacon.position.set(ex, 2.8, ez);
    caveBeacon.scale.set(7.5, 3.6, 1);
    scene.add(caveBeacon);
    crystalSprites.push(caveBeacon);

    for (const eyeSide of [-0.72, 0.72]) {
      const [ox, oz] = atCave(22.5, eyeSide);
      const eye = new THREE.Sprite(glowGold);
      eye.position.set(ox, 2.75, oz);
      eye.scale.set(1.15, 0.62, 1);
      scene.add(eye);
      crystalSprites.push(eye);
    }
  }

  const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
  scene.add(new THREE.Mesh(mergeGeometries(rocks, false), lambert()));
  scene.add(new THREE.Mesh(mergeGeometries(trees, false), lambert()));
  if (crystals.length) {
    scene.add(new THREE.Mesh(mergeGeometries(crystals, false), new THREE.MeshBasicMaterial({ vertexColors: true })));
  }
  const foamMesh = new THREE.Mesh(mergeGeometries(foam, false), surfaceMaterial(uTime, uNight, 0));
  foamMesh.renderOrder = 1;
  scene.add(foamMesh);

  function disc(mode, x, z, radius, abyssFlag = 0) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.001, 1, 64, 14).rotateX(-Math.PI / 2),
      surfaceMaterial(uTime, uNight, mode, { x, z }, abyssFlag)
    );
    m.position.set(x, 0, z);
    m.scale.set(radius, 1, radius);
    m.frustumCulled = false;
    m.renderOrder = mode === 2 || mode === 3 ? 1 : 2;
    scene.add(m);
    return m;
  }

  function makeBeamAndIcon({ cx, cz, colorA, colorB, matColor, emissiveColor, beamH = 14 }) {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 2.1, beamH, 24, 1, true),
      new THREE.ShaderMaterial({
        vertexShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            vY = uv.y;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalV = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `varying float vY; varying vec3 vNormalV; varying vec3 vViewPos;
          void main(){
            float fade = pow(1.0 - vY, 1.7);
            float edge = pow(abs(dot(normalize(vNormalV), normalize(vViewPos))), 1.35);
            float near = smoothstep(8.0, 20.0, distance(cameraPosition.xz, vec2(${cx.toFixed(1)}, ${cz.toFixed(1)})));
            float a = fade * edge * 0.46 * near;
            gl_FragColor = vec4(mix(vec3(${colorA}), vec3(${colorB}), vY * 0.45), a);
            #include <colorspace_fragment>
          }`,
        transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      })
    );
    beam.position.set(cx, beamH * 0.5, cz);
    scene.add(beam);

    const fishShape = new THREE.Shape(fishShapePts.map(([px, py]) => new THREE.Vector2(px, py)));
    const iconGeo = new THREE.ExtrudeGeometry(fishShape, {
      depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2,
    });
    iconGeo.translate(0, 0, -0.07);
    const iconMat = new THREE.MeshPhongMaterial({
      color: matColor, emissive: emissiveColor, emissiveIntensity: 0.5,
      shininess: 95, specular: 0xfff5cc, transparent: true, fog: false,
    });
    iconMat.userData.still = true;
    const icon = new THREE.Mesh(iconGeo, iconMat);
    icon.onBeforeRender = (renderer, sc, camera) => {
      const d = Math.hypot(camera.position.x - cx, camera.position.z - cz);
      icon.material.opacity = THREE.MathUtils.smoothstep(d, 8, 18);
    };
    scene.add(icon);
    return { fishShape, icon };
  }

  disc(1, spot.x, spot.z, spot.r, 0);
  const { fishShape, icon } = makeBeamAndIcon({
    cx: spot.x, cz: spot.z,
    colorA: '0.32, 0.95, 0.90', colorB: '0.95, 0.92, 0.62',
    matColor: 0xffd05c, emissiveColor: 0xd9901c, beamH: 14,
  });

  disc(3, abyss.x, abyss.z, abyss.r * 1.45, 1);
  disc(1, abyss.x, abyss.z, abyss.r, 1);
  const { icon: abyssIcon } = makeBeamAndIcon({
    cx: abyss.x, cz: abyss.z,
    colorA: '0.32, 0.88, 0.98', colorB: '0.88, 0.37, 0.92',
    matColor: 0xd88cff, emissiveColor: 0x7b2cbf, beamH: 16,
  });
  abyssIcon.scale.setScalar(1.15);

  // ---------- Farolillos flotantes del canal (oro -> cian -> violeta) ----------
  const raftParts = [];
  const baseDisc = new THREE.CylinderGeometry(0.32, 0.36, 0.09, 8);
  baseDisc.translate(0, 0.02, 0);
  raftParts.push(finalizeGeo(baseDisc, 0x5c432c));
  const rimRing = new THREE.CylinderGeometry(0.28, 0.28, 0.05, 8);
  rimRing.translate(0, 0.075, 0);
  raftParts.push(finalizeGeo(rimRing, 0x3b2c1f));
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
    const post = new THREE.CylinderGeometry(0.018, 0.022, 0.34, 5);
    post.translate(Math.cos(a) * 0.145, 0.24, Math.sin(a) * 0.145);
    raftParts.push(finalizeGeo(post, 0x2b211a));
  }
  const roof = new THREE.ConeGeometry(0.22, 0.14, 8);
  roof.translate(0, 0.45, 0);
  raftParts.push(finalizeGeo(roof, 0x2b2e33));
  const frameGeo = mergeGeometries(raftParts, false);
  const frameMat = new THREE.MeshLambertMaterial({ vertexColors: true });

  const lampGeo = new THREE.CylinderGeometry(0.095, 0.11, 0.25, 8);
  const lampGold = new THREE.MeshBasicMaterial({ color: 0xffd58e });
  const lampCyan = new THREE.MeshBasicMaterial({ color: 0x62f4ea });
  const lampViolet = new THREE.MeshBasicMaterial({ color: 0xd878ff });

  const lanterns = [];
  for (let s = 0; s < LANE.length - 1; s++) {
    const a = LANE[s], b = LANE[s + 1];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const px = (b.z - a.z) / l, pz = -(b.x - a.x) / l;
    const lMat = s < LANE_SEA_COUNT - 1 ? lampGold : s === LANE_SEA_COUNT - 1 ? lampCyan : lampViolet;
    const gMat = s < LANE_SEA_COUNT - 1 ? glowGold : s === LANE_SEA_COUNT - 1 ? glowCyan : glowViolet;
    for (let d = 6; d < l - 6; d += 10) {
      for (const side of [-1, 1]) {
        const x = a.x + ((b.x - a.x) * d) / l + px * (SAIL.laneHalf - 0.3) * side;
        const z = a.z + ((b.z - a.z) * d) / l + pz * (SAIL.laneHalf - 0.3) * side;
        if (Math.hypot(x - WORLD.seat.x, z - WORLD.seat.z) < 31) continue;
        const group = new THREE.Group();
        const lamp = new THREE.Mesh(lampGeo, lMat);
        lamp.position.y = 0.22;
        const glow = new THREE.Sprite(gMat);
        glow.position.y = 0.24;
        glow.scale.setScalar(1.9);
        group.add(new THREE.Mesh(frameGeo, frameMat), lamp, glow);
        group.position.set(x, 0, z);
        group.userData = { phase: rnd(0, 6.28) };
        scene.add(group);
        lanterns.push(group);
      }
    }
  }

  // ---------- Lámparas nocturnas y bancos de peces ----------
  const [lx, lz] = at(8, 0);
  disc(2, lx, lz, 11);
  disc(2, WORLD.seat.x, -3, 9);
  const lureLight = disc(2, 0, 0, 1);
  lureLight.visible = false;

  const fishGeo = new THREE.ShapeGeometry(fishShape).rotateX(-Math.PI / 2);
  const fishMat = new THREE.MeshBasicMaterial({ color: 0x061522, transparent: true, opacity: 0.56, depthWrite: false, side: THREE.DoubleSide });
  const shoal = [];
  for (const [cx, cz, count, base, minS, maxS] of [
    [spot.x, spot.z, 10, 2, 0.32, 0.62],
    [lx, lz, 9, 2, 0.32, 0.62],
    [WORLD.seat.x, -3, 6, 1.5, 0.32, 0.62],
    [abyss.x, abyss.z, 11, 2.6, 0.52, 0.92],
  ]) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(fishGeo, fishMat);
      m.scale.setScalar(rnd(minS, maxS));
      m.renderOrder = 2;
      scene.add(m);
      shoal.push({ m, cx, cz, r: base + rnd(0, 4.6), a: rnd(0, 6.28), v: rnd(0.16, 0.44) });
    }
  }

  let lureRing = null;

  return {
    isRock(x, z) {
      return solid.some((s) => Math.hypot(x - s.x, z - s.z) < s.r);
    },
    update(t) {
      uTime.value = t;
      const c = scene.fog.color;
      uNight.value = 1 - THREE.MathUtils.smoothstep(c.r * 0.21 + c.g * 0.72 + c.b * 0.07, 0.03, 0.16);
      const gOp = 0.42 + uNight.value * 0.58;
      glowGold.opacity = gOp;
      glowCyan.opacity = gOp;
      glowViolet.opacity = gOp;
      for (const sp of crystalSprites) {
        sp.material.opacity = Math.max(sp.material.opacity, 0.65);
      }

      icon.position.set(spot.x, 4.4 + Math.sin(t * 1.6) * 0.25, spot.z);
      icon.rotation.y = t * 0.9;
      abyssIcon.position.set(abyss.x, 4.8 + Math.sin(t * 1.3 + 1.4) * 0.28, abyss.z);
      abyssIcon.rotation.y = -t * 0.75;

      for (const l of lanterns) {
        const ph = l.userData.phase;
        l.position.y = waveHeight(l.position.x, l.position.z, t) + 0.04;
        l.rotation.z = Math.sin(t * 1.5 + ph) * 0.075;
        l.rotation.x = Math.cos(t * 1.2 + ph * 1.3) * 0.06;
      }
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
// Incluye dispersión atmosférica al alba/ocaso, nubes altas (cirros) que se
// deslizan suavemente detrás de las nubes 3D, estrellas con parpadeo, una tenue
// Vía Láctea de noche y transición atmosférica al adentrarse en El Abismo.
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
  uniform float uAbyss;
  uniform float uTime;
  varying vec3 vDir;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash12(i);
    float b = hash12(i + vec2(1.0, 0.0));
    float c = hash12(i + vec2(0.0, 1.0));
    float d = hash12(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm2(vec2 p) {
    float s = 0.0, a = 0.55;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      s += a * noise2(p);
      p = rot * p * 2.04 + vec2(13.7, 7.3);
      a *= 0.45;
    }
    return s;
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
    float abyssF = clamp(uAbyss, 0.0, 1.0);
    vec3 col = mix(uFogColor, uHorizon, smoothstep(0.0, 0.065, h));
    col = mix(col, uMid, smoothstep(0.045, 0.24, h));
    col = mix(col, uZenith, smoothstep(0.18, 0.65, h));
    col = mix(col, uFogColor, 1.0 - smoothstep(-0.07, 0.0, h));

    // Dispersión direccional Mie cerca del horizonte (atenuada en El Abismo)
    if (h > -0.02) {
      float sunDot = max(dot(dir, uSunDir), 0.0);
      float band = exp(-max(h, 0.0) * 6.5);
      float lowSun = smoothstep(-0.18, 0.05, uSunDir.y) * (1.0 - smoothstep(0.28, 0.65, uSunDir.y));
      col += uSunColor * pow(sunDot, 3.2) * band * (0.14 + 0.34 * lowSun) * (1.0 - abyssF * 0.72);
      float anti = max(dot(dir, -uSunDir), 0.0);
      col = mix(col, col * vec3(0.84, 0.86, 1.05), pow(anti, 2.5) * band * 0.28 * lowSun);
    }

    // Estrellas y tenue Vía Láctea (también asoman levemente en la penumbra abisal)
    float starAmt = clamp(max(uStars, abyssF * 0.42), 0.0, 1.0);
    if (starAmt > 0.01 && h > 0.02) {
      float horizonFade = smoothstep(0.02, 0.36, h);
      float mwCoord = dir.x * 0.65 + dir.z * 0.48 - dir.y * 0.58;
      float mwBand = exp(-mwCoord * mwCoord * 14.0);
      float mwDust = fbm2(dir.xz * 3.8 + vec2(dir.y * 2.1, -dir.x * 1.4));
      vec3 mwCol = mix(vec3(0.14, 0.19, 0.32), vec3(0.22, 0.12, 0.34), abyssF);
      col += mwCol * mwBand * smoothstep(0.32, 0.82, mwDust) * 0.42 * horizonFade * starAmt;

      vec3 p1 = dir * 180.0;
      vec3 id1 = floor(p1);
      vec3 f1 = fract(p1);
      float e1 = step(0.9945, hash13(id1));
      vec3 sp1 = vec3(hash13(id1 + 3.0), hash13(id1 + 11.0), hash13(id1 + 19.0)) * 0.55 + 0.22;
      float tw1 = 0.72 + 0.28 * sin(uTime * (1.8 + hash13(id1 + 41.0) * 3.2) + hash13(id1 + 53.0) * 6.28);
      float s1 = e1 * (1.0 - smoothstep(0.0, 0.14, length(f1 - sp1))) * tw1;

      vec3 p2 = dir * 92.0;
      vec3 id2 = floor(p2);
      vec3 f2 = fract(p2);
      float e2 = step(0.9978, hash13(id2 + 71.0));
      vec3 sp2 = vec3(hash13(id2 + 7.0), hash13(id2 + 13.0), hash13(id2 + 29.0)) * 0.5 + 0.25;
      float temp = hash13(id2 + 97.0);
      vec3 starCol = mix(vec3(1.0, 0.88, 0.74), vec3(0.76, 0.88, 1.0), temp);
      float tw2 = 0.80 + 0.20 * sin(uTime * (1.2 + temp * 2.4) + temp * 12.0);
      float s2 = e2 * (1.0 - smoothstep(0.0, 0.16, length(f2 - sp2))) * tw2 * 1.45;

      col += (vec3(0.86, 0.92, 1.0) * s1 + starCol * s2) * horizonFade * starAmt;
    }

    // Nubes altas (cirros) detrás de las nubes 3D de ambient.js
    if (h > 0.03) {
      vec2 cuv = dir.xz / (h + 0.24) * 1.45;
      cuv += vec2(uTime * 0.0085, uTime * 0.0032);
      float cBase = fbm2(cuv);
      float cWisp = fbm2(cuv * 2.15 - vec2(uTime * 0.005, -2.4));
      float cloud = smoothstep(0.46, 0.84, cBase * 0.72 + cWisp * 0.34);
      cloud *= smoothstep(0.03, 0.24, h) * (1.0 - smoothstep(0.82, 1.0, h) * 0.35);

      float sunLit = pow(max(dot(dir, uSunDir), 0.0), 4.0);
      vec3 cDay = mix(uHorizon * 0.65 + 0.32, uSunColor * 1.05, 0.22 + sunLit * 0.55);
      vec3 cNight = mix(vec3(0.07, 0.11, 0.19), vec3(0.24, 0.32, 0.48), pow(max(dot(dir, normalize(uMoonDir)), 0.0), 5.0));
      vec3 cColor = mix(mix(cDay, cNight, uNight), vec3(0.08, 0.09, 0.16), abyssF * 0.65);
      col = mix(col, cColor, cloud * mix(0.42, 0.28, max(uNight, abyssF * 0.6)));
    }

    // Disco solar con corona suave (muy apagado tras la niebla abisal)
    if (uSunDisc > 0.01) {
      float d = max(dot(dir, uSunDir), 0.0);
      float sunFade = uSunDisc * (1.0 - abyssF * 0.72);
      col += uSunColor * pow(d, 10.0) * 0.30 * sunFade;
      if (d > 0.99) col += uSunColor * pow(d, 850.0) * 3.1 * sunFade;
    }

    // Luna con cráteres, corona plateada y ligera luz cenicienta
    if (uNight > 0.01) {
      vec3 mdir = normalize(uMoonDir);
      float md = dot(dir, mdir);
      if (md > 0.68) {
        float halo = exp(-(1.0 - md) * 320.0) * 0.34 + exp(-(1.0 - md) * 24.0) * 0.068;
        col += vec3(0.64, 0.76, 0.98) * halo * uNight * (1.0 - abyssF * 0.35);
        float disc = smoothstep(0.99882, 0.99945, md);
        if (disc > 0.0) {
          vec3 mx = normalize(cross(vec3(0.0, 1.0, 0.0), mdir));
          vec3 my = cross(mdir, mx);
          vec2 mp = vec2(dot(dir, mx), dot(dir, my)) / 0.0405;
          float z = sqrt(max(0.0, 1.0 - dot(mp, mp)));
          vec3 n = vec3(mp, z);
          float maria = smoothstep(0.40, 0.62, fbm3(vec3(mp * 2.3, 4.0)));
          float craters = smoothstep(0.55, 0.78, fbm3(vec3(mp * 6.5, 11.0)));
          float albedo = mix(1.0, 0.50, maria) * mix(1.0, 0.85, craters);
          vec3 ldir = normalize(vec3(-0.62, 0.28, 0.74));
          float lit = smoothstep(-0.12, 0.32, dot(n, ldir));
          float limb = pow(max(z, 0.0), 0.28);
          vec3 earthshine = vec3(0.09, 0.13, 0.22);
          vec3 moonCol = (vec3(1.0, 0.97, 0.90) * albedo * lit * 1.4 + earthshine) * limb;
          col = mix(col, moonCol, disc * uNight * (1.0 - abyssF * 0.25));
        }
      }
    }

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createSky(scene) {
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
    uAbyss: { value: 0 },
  };
  const uTime = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...skyUniforms, uTime },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: true,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 16), mat);
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  sky.onBeforeRender = () => {
    uTime.value = performance.now() * 0.001;
  };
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

  // Cordilleras de horizonte alejadas para despejar el corredor de La Cueva del Rey
  const far = [
    ridge(-120, -265, 44, 24, 1.3, 0x2a3450),
    ridge(-68,  -310, 52, 34, 4.1, 0x333f5e),
    ridge(118,  -305, 58, 30, 2.6, 0x2a3450),
    ridge(162,  -255, 38, 20, 5.7, 0x333f5e),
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
import {
  RODS, REELS, LINES, BAITS, ZONES, RIGS,
  SHORE_SPECIES, SEA_SPECIES, SPECIES, speciesZone, MAR_TIER, ABYSS_TIER,
} from './config.js';

// ---------- Tienda del farero ----------
// Niveles 1–3 Orilla · 4–6 Mar Abierto (barca) · 7–8 El Abismo (abismo abierto)
const fmt = new Intl.NumberFormat('es-ES');
const MAX_LVL = 8;

const zoneOfLevel = (level) => level >= ABYSS_TIER ? 'abismo' : level >= MAR_TIER ? 'mar' : 'orilla';
const zoneIcon = (z) => z === 'abismo' ? '🕳' : z === 'mar' ? '🌊' : '🏖';
const zoneLabelOf = (z) => z === 'abismo' ? 'Abismo' : z === 'mar' ? 'Mar' : 'Orilla';
const pips = (level) =>
  Array.from({ length: MAX_LVL }, (_, i) => {
    const cls = i < MAR_TIER - 1 ? 'pip-orilla' : i < ABYSS_TIER - 1 ? 'pip-mar' : 'pip-abismo';
    return `<i class="${i < level ? 'on' : ''} ${cls}"></i>`;
  }).join('');

export function createShop({ game, audio, toast, onChange }) {
  const el = document.getElementById('shop');
  const body = document.getElementById('shop-body');
  const coinsEl = document.getElementById('shop-coins');
  document.getElementById('shop-close').addEventListener('click', () => close());
  let open = false;

  function upgradeCard(icon, title, stat, arr, level, act) {
    const cur = arr[level - 1];
    const next = arr[level];
    const nextZone = next ? zoneOfLevel(next.level) : null;
    const locked = (nextZone === 'mar' && !game.boatUnlocked) || (nextZone === 'abismo' && !game.abyssUnlocked);
    const zoneState = !next ? 'max' : nextZone;
    const zoneLabel = !next ? '★ Máximo' : `${zoneIcon(nextZone)} ${zoneLabelOf(nextZone)}`;
    const lockText = nextZone === 'abismo' ? '🔒 El Abismo' : '🔒 Mar Abierto';
    return `
      <div class="up-card${locked ? ' locked' : ''}${!next ? ' maxed' : ''}" data-zone="${zoneState}">
        <div class="up-top">
          <span class="up-icon">${icon}</span>
          <div class="up-txt">
            <div class="up-name">
              <span>${title}</span>
              <span class="up-lvl">Nv ${level}/${MAX_LVL}</span>
              <span class="up-zone ${zoneState}">${zoneLabel}</span>
            </div>
            <div class="up-stat">${stat(cur)}</div>
          </div>
          <span class="pips" aria-label="Nivel ${level} de ${MAX_LVL}">${pips(level)}</span>
        </div>
        ${next
          ? `<div class="up-next">Siguiente: <b>${next.name}</b> · ${stat(next)}</div>
             <button class="buy" data-act="${act}" ${game.coins < next.price || locked ? 'disabled' : ''}>
               ${locked ? `${lockText} · ${fmt.format(next.price)} 🪙` : `Mejorar · ${fmt.format(next.price)} 🪙`}
             </button>`
          : `<div class="up-next maxed">Equipo al máximo</div>`}
      </div>`;
  }

  function render() {
    coinsEl.textContent = `🪙 ${fmt.format(game.coins)}`;
    const baitUnlocked = (b) => game.rod >= b.reqRod && (b.reqZone !== 'abismo' || game.abyssUnlocked);
    const unlockedBaits = BAITS.filter(baitUnlocked).length;
    const baitRows = BAITS.map((b) => {
      const abyssLock = b.reqZone === 'abismo' && !game.abyssUnlocked;
      const rodLock = game.rod < b.reqRod;
      const locked = abyssLock || rodLock;
      const active = game.bait === b.id;
      const rigIcons = b.rigs.map((id) => RIGS.find((r) => r.id === id)?.icon ?? '').join(' ');
      const lockMsg = abyssLock
        ? '🔒 Requiere abrir El Abismo'
        : `🔒 Requiere Caña Nv${b.reqRod}`;
      return `
        <button class="bait-row${active ? ' active' : ''}${locked ? ' locked' : ''}"
                data-bait="${b.id}" ${locked ? 'disabled' : ''}>
          <span class="b-icon">${b.icon}</span>
          <span class="b-txt">
            <span class="b-name">${b.name}${b.reqZone === 'abismo' ? ' <em class="b-abyss">· abismo</em>' : b.legend ? ' <em>· leyenda</em>' : ''}${active ? ' <strong class="b-use">En uso</strong>' : ''}</span>
            <span class="b-desc">${locked ? lockMsg : b.desc}</span>
          </span>
          <span class="b-rigs" aria-hidden="true">${rigIcons}</span>
          <span class="b-cost">${b.cost === 0 ? 'gratis' : `${b.cost} 🪙`}</span>
        </button>`;
    }).join('');

    const shore = SPECIES.filter((s) => speciesZone(s) === 'orilla' && game.collection.has(s.id)).length;
    const sea = SPECIES.filter((s) => speciesZone(s) === 'medio' && game.collection.has(s.id)).length;
    const openZones = ZONES.filter((z) =>
      z.id === 'orilla' || (z.id === 'medio' && game.boatUnlocked) || (z.id === 'abismo' && game.abyssUnlocked)
    ).length;

    const zoneRows = ZONES.map((z) => {
      let status, locked;
      if (z.id === 'orilla') { status = '✓ abierta'; locked = false; }
      else if (z.id === 'medio') {
        if (game.boatUnlocked) { status = '✓ abierta'; locked = false; }
        else { status = `🔒 orilla ${shore}/${SHORE_SPECIES}`; locked = true; }
      } else {
        if (game.abyssUnlocked) { status = '✓ abierta'; locked = false; }
        else { status = `🔒 mar ${sea}/${SEA_SPECIES}`; locked = true; }
      }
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
        <h3><span>Equipo</span><small>1–3 Orilla · 4–6 Mar · 7–8 Abismo</small></h3>
        ${upgradeCard('🎣', 'Caña', (r) => `Alcance ≈ ${r.maxDist} m${r.maxDist > 18 ? ' · en la Orilla, 18' : ''}${r.level === 2 || r.level === 3 || r.level === 6 || r.level === 7 ? ' · desbloquea cebos' : ''}`, RODS, game.rod, 'rod')}
        ${upgradeCard('🌀', 'Carrete', (r) => `🛡 Freno ×${r.freno.toFixed(2).replace('.', ',')} · ⚙️ Recobrado ×${r.recobrado.toFixed(2).replace('.', ',')}`, REELS, game.reel, 'reel')}
        ${upgradeCard('🧵', 'Sedal', (l) => `Aguanta fuerza ${l.capacity.toFixed(2).replace('.', ',')}`, LINES, game.line, 'line')}
      </section>
      <section class="shop-sec">
        <h3><span>Cebos</span><small>${unlockedBaits}/${BAITS.length} disponibles · se pagan al lanzar</small></h3>
        <div class="bait-list">${baitRows}</div>
      </section>
      <section class="shop-sec">
        <h3><span>Zonas</span><small>${openZones}/${ZONES.length} abiertas</small></h3>
        <div class="zone-list">${zoneRows}</div>
      </section>
      <p class="shop-foot">«El equipo del mar te lleva lejos, pero al Abismo solo se baja con acero negro y calamar frío.»</p>
    `;
  }

  function buy(arr, key, label, stat) {
    const next = arr[game[key]];
    if (!next) return;
    if (next.level >= ABYSS_TIER && !game.abyssUnlocked) { audio.play('deny'); toast('Ese nivel es del Abismo: duerme tras completar Mar Abierto', 'bad'); return; }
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
    if (!b || game.rod < b.reqRod || (b.reqZone === 'abismo' && !game.abyssUnlocked)) {
      audio.play('deny');
      return;
    }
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
  position: fixed; inset: 0; z-index: 70;
  display: flex; flex-direction: column; align-items: center; justify-content: space-between;
  padding: clamp(28px, 6vh, 64px) 24px clamp(28px, 5vh, 52px);
  color: var(--ink, #eaf4f6);
  background:
    radial-gradient(62% 52% at 50% 44%, rgba(6, 15, 25, .06) 0%, rgba(5, 13, 22, .48) 68%, rgba(3, 8, 15, .86) 100%),
    linear-gradient(180deg, rgba(4, 10, 18, .66) 0%, rgba(4, 10, 18, .12) 40%, rgba(4, 10, 18, .18) 62%, rgba(3, 8, 15, .82) 100%);
  backdrop-filter: blur(5px) saturate(1.08);
  -webkit-backdrop-filter: blur(5px) saturate(1.08);
  transition: opacity .65s cubic-bezier(.4, 0, .2, 1), backdrop-filter .9s ease, -webkit-backdrop-filter .9s ease;
  user-select: none;
}
#splash.ready {
  cursor: pointer;
  backdrop-filter: blur(0px) saturate(1.12);
  -webkit-backdrop-filter: blur(0px) saturate(1.12);
}
#splash.out {
  opacity: 0;
  pointer-events: none;
}

.sp-top {
  display: flex; align-items: center; gap: 10px;
  font-size: 10px; letter-spacing: .32em; text-transform: uppercase;
  color: rgba(216, 176, 106, .85);
  text-shadow: 0 2px 12px rgba(0, 0, 0, .65);
  opacity: 0; animation: sp-fade .9s ease .08s forwards;
}
.sp-top i {
  width: 24px; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(216, 176, 106, .75));
}
.sp-top i.r {
  background: linear-gradient(90deg, rgba(216, 176, 106, .75), transparent);
}

.sp-hero {
  display: flex; flex-direction: column; align-items: center; text-align: center;
  margin-top: -2vh;
  animation: sp-hero-in 1s cubic-bezier(.2, .8, .2, 1) both;
}
@keyframes sp-hero-in {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes sp-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

.sp-emblem {
  width: 56px; height: 56px; margin-bottom: 18px;
  filter: drop-shadow(0 6px 18px rgba(0, 0, 0, .55)) drop-shadow(0 0 18px rgba(216, 176, 106, .22));
}
.sp-compass-needle {
  transform-origin: 28px 28px;
  animation: sp-needle 4.8s ease-in-out infinite;
}
#splash.ready .sp-compass-needle {
  animation: sp-needle-settle 1.1s cubic-bezier(.2, .9, .3, 1) forwards;
}
@keyframes sp-needle {
  0%, 100% { transform: rotate(-16deg); }
  50% { transform: rotate(22deg); }
}
@keyframes sp-needle-settle {
  from { transform: rotate(12deg); }
  to { transform: rotate(0deg); }
}

.sp-word {
  margin: 0;
  font-size: clamp(50px, 11.5vw, 96px);
  font-weight: 800; line-height: .94;
  letter-spacing: .34em; text-indent: .34em;
  background: linear-gradient(180deg, #fffdf6 0%, #f1e2c0 48%, #d8b06a 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 10px 30px rgba(0, 0, 0, .72));
}
.sp-rule {
  width: min(280px, 56vw); height: 1px; margin: 18px auto 14px;
  background: linear-gradient(90deg, transparent, rgba(216, 176, 106, .75) 28%, rgba(62, 230, 168, .65) 72%, transparent);
}
.sp-sub {
  margin: 0;
  font-size: clamp(11.5px, 1.8vw, 13.5px);
  letter-spacing: .24em; text-transform: uppercase;
  color: rgba(234, 244, 246, .84);
  text-shadow: 0 2px 14px rgba(0, 0, 0, .75);
}

.sp-bottom {
  width: min(360px, 88vw);
  display: flex; flex-direction: column; align-items: center; gap: 12px;
  min-height: 82px; justify-content: flex-end;
}

.sp-load {
  width: 100%; display: flex; flex-direction: column; gap: 9px;
  transition: opacity .35s ease, transform .35s ease;
}
#splash.ready .sp-load {
  opacity: 0; transform: translateY(6px); pointer-events: none; position: absolute; visibility: hidden;
}
.sp-meta {
  display: flex; align-items: baseline; justify-content: space-between;
  font-size: 11px; letter-spacing: .14em; text-transform: uppercase;
  color: rgba(216, 232, 238, .82);
  text-shadow: 0 2px 10px rgba(0, 0, 0, .7);
}
.sp-pct {
  color: #d8b06a; font-weight: 700; font-variant-numeric: tabular-nums;
}
.sp-track {
  position: relative; width: 100%; height: 2px;
  background: rgba(255, 255, 255, .18);
  border-radius: 2px; overflow: hidden;
}
.sp-fill {
  height: 100%; width: 4%;
  background: linear-gradient(90deg, #d8b06a 0%, #3ee6a8 65%, #5fd0ff 100%);
  box-shadow: 0 0 12px rgba(62, 230, 168, .55);
  transition: width .18s linear;
}

.sp-cta {
  display: none; align-items: center; justify-content: center; gap: 12px;
  width: min(230px, 72vw); padding: 13px 28px;
  border-radius: 999px;
  border: 1px solid rgba(216, 176, 106, .72);
  background:
    linear-gradient(180deg, rgba(22, 38, 54, .78), rgba(8, 17, 28, .88));
  color: #fff5df;
  font: 700 13px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: .28em; text-indent: .28em; text-transform: uppercase;
  cursor: pointer;
  box-shadow:
    0 14px 36px rgba(0, 0, 0, .55),
    inset 0 1px 0 rgba(255, 245, 223, .22),
    0 0 28px rgba(216, 176, 106, .18);
  transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background .18s ease;
  animation: sp-cta-in .55s cubic-bezier(.2, .8, .2, 1) both;
}
#splash.ready .sp-cta { display: inline-flex; }
.sp-cta:hover {
  transform: translateY(-2px);
  border-color: #f0cf94;
  background: linear-gradient(180deg, rgba(216, 176, 106, .24), rgba(14, 28, 42, .9));
  box-shadow:
    0 18px 42px rgba(0, 0, 0, .62),
    inset 0 1px 0 rgba(255, 245, 223, .36),
    0 0 36px rgba(216, 176, 106, .34);
}
.sp-cta:active { transform: translateY(0); }
.sp-cta:focus-visible { outline: 2px solid #5fd0ff; outline-offset: 4px; }
@keyframes sp-cta-in {
  from { opacity: 0; transform: translateY(10px) scale(.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.sp-whisper {
  margin: 0; font-size: 11px; letter-spacing: .08em;
  color: rgba(206, 224, 232, .62);
  text-shadow: 0 2px 10px rgba(0, 0, 0, .7);
}
#splash.ready .sp-whisper { color: rgba(218, 234, 240, .74); }

@media (max-width: 560px) {
  .sp-word { letter-spacing: .24em; text-indent: .24em; }
  .sp-sub { letter-spacing: .16em; }
}
@media (prefers-reduced-motion: reduce) {
  .sp-top, .sp-hero, .sp-cta, .sp-compass-needle, #splash.ready .sp-compass-needle { animation: none !important; opacity: 1; }
  #splash, .sp-fill, .sp-load { transition: none !important; }
}
`;

const STAGES = [
  [0, 'Trazando la costa…'],
  [36, 'Templando la marea…'],
  [70, 'Encendiendo el faro…'],
  [94, 'Últimos reflejos…'],
];

// ---------- Pantalla de carga cinematográfica ----------
// Deja ver la cala viva en 3D detrás. El clic o Enter desbloquea el audio.
export function showSplash(waitFor) {
  return new Promise((resolve) => {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'splash';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Marea');
    overlay.innerHTML = `
      <div class="sp-top"><i></i><span>Cala del farero</span><i class="r"></i></div>
      <div class="sp-hero">
        <svg class="sp-emblem" viewBox="0 0 56 56" fill="none" aria-hidden="true">
          <circle cx="28" cy="28" r="24" stroke="rgba(216,176,106,.62)" stroke-width="1.2"/>
          <circle cx="28" cy="28" r="19" stroke="rgba(95,208,255,.28)" stroke-width="1" stroke-dasharray="2 4"/>
          <path d="M28 4v6M28 46v6M4 28h6M46 28h6" stroke="rgba(216,176,106,.8)" stroke-width="1.3" stroke-linecap="round"/>
          <g class="sp-compass-needle">
            <path d="M28 11l4.4 17L28 24.6 23.6 28 28 11z" fill="#d8b06a"/>
            <path d="M28 45l-4.4-17L28 31.4 32.4 28 28 45z" fill="rgba(234,244,246,.62)"/>
          </g>
          <circle cx="28" cy="28" r="2.6" fill="#fff5df" stroke="#0c1c2c" stroke-width="1"/>
        </svg>
        <h1 class="sp-word">MAREA</h1>
        <div class="sp-rule"></div>
        <p class="sp-sub">La isla · el faro · la marea</p>
      </div>
      <div class="sp-bottom">
        <div class="sp-load" aria-live="polite">
          <div class="sp-meta">
            <span class="sp-stage">Trazando la costa…</span>
            <span class="sp-pct">0%</span>
          </div>
          <div class="sp-track"><div class="sp-fill"></div></div>
        </div>
        <button class="sp-cta" type="button">Entrar</button>
        <p class="sp-whisper">🔊 El audio se activa al entrar</p>
      </div>
    `;
    document.body.appendChild(overlay);

    const fill = overlay.querySelector('.sp-fill');
    const stageEl = overlay.querySelector('.sp-stage');
    const pctEl = overlay.querySelector('.sp-pct');
    const whisper = overlay.querySelector('.sp-whisper');
    const cta = overlay.querySelector('.sp-cta');

    let ready = false;
    let finished = false;
    let pct = 4;
    let lastStage = '';

    const setProgress = (value) => {
      pct = Math.max(pct, Math.min(100, value));
      const rounded = Math.round(pct);
      fill.style.width = `${rounded}%`;
      pctEl.textContent = `${rounded}%`;
      let label = STAGES[0][1];
      for (let i = 0; i < STAGES.length; i++) {
        if (rounded >= STAGES[i][0]) label = STAGES[i][1];
      }
      if (label !== lastStage) {
        lastStage = label;
        stageEl.textContent = label;
      }
    };

    // Progreso fluido mientras cargan los recursos del menú / audio
    const t0 = performance.now();
    const tick = setInterval(() => {
      if (ready) { clearInterval(tick); return; }
      const elapsed = (performance.now() - t0) / 1000;
      const eased = 92 * (1 - Math.exp(-elapsed * 0.95));
      setProgress(eased);
    }, 80);

    const markReady = () => {
      if (ready) return;
      ready = true;
      clearInterval(tick);
      setProgress(100);
      stageEl.textContent = 'Listo';
      setTimeout(() => {
        if (finished) return;
        overlay.classList.add('ready');
        whisper.textContent = 'Haz clic o pulsa Enter · el audio se activa al entrar';
        cta.focus?.({ preventScroll: true });
      }, 160);
    };

    Promise.resolve(waitFor).then(markReady, markReady);
    const failsafe = setTimeout(markReady, 7000);

    function go() {
      if (!ready || finished) return;
      finished = true;
      clearTimeout(failsafe);
      clearInterval(tick);
      window.removeEventListener('keydown', onKey);
      overlay.classList.add('out');
      setTimeout(() => { overlay.remove(); style.remove(); }, 680);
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
import { QUALITY, CATCHABLE_SPECIES, SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES } from './config.js';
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
  const queue = [];
  let current = null;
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

    setZoneProgress(shore, sea, abyss, game, spot = 'chair') {
      if (game.allDone) {
        goalEl.innerHTML = '🏁 <b>59/59 completado.</b> El Rey de la Marea despertará en la próxima actualización.';
        goalEl.classList.add('done');
        return;
      }
      if (spot === 'abyss' || game.abyssUnlocked) {
        goalEl.innerHTML = `🕳 El Abismo: <b>${abyss}/${ABYSS_SPECIES}</b> · Mar ${sea}/${SEA_SPECIES}`;
        goalEl.classList.toggle('done', abyss >= ABYSS_SPECIES);
        return;
      }
      if (game.seaDone) {
        goalEl.innerHTML = `🌙 Mar Abierto completo (${sea}/${SEA_SPECIES}) · duerme de noche para abrir El Abismo`;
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
      if (current) { queue.unshift(current); current = null; }
      showToast(msg, kind);
    },

    notice(msg, kind = 'warn') {
      queue.push({ msg, kind });
      nextNotice();
    },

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
  SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES, AVAILABLE_SPECIES,
  speciesZone, isAvailable, zoneById, inWindow, rigById,
} from '../config.js';
import { canBite } from '../fish.js';
import { $, hhmm, fmt } from './format.js';

// ---------- Cuaderno de campo ----------
const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const LAM = new Map(SPECIES.map((s, i) => [s.id, i + 1]));

function fishSVG(sp, got) {
  const maxL = 2.15;
  const Lpx = 34 + (Math.min(sp.len, maxL) / maxL) * 58;
  const ratio = sp.height / Math.max(sp.len, 0.4);
  const Hpx = Math.max(10, Math.min(50, Lpx * ratio * 1.15));
  const cx = 66, cy = 30;
  const rx = Lpx / 2, ry = Hpx / 2;
  const x0 = cx - rx;
  const tw = Math.max(7, Lpx * 0.16);
  const th = Math.max(7, ry * 1.0);
  const dorsal = Math.max(5, ry * 0.55);
  const cBody = got ? css(sp.color) : '#26343f';
  const cFin = got ? css(sp.fin) : '#1d2a33';
  const cBelly = got ? css(sp.belly) : '#26343f';
  const eye = got
    ? `<circle cx="${cx + rx * 0.6}" cy="${cy - ry * 0.2}" r="2.3" fill="#0d141a"/><circle cx="${cx + rx * 0.64}" cy="${cy - ry * 0.24}" r="0.8" fill="#f4f8fa"/>`
    : `<text x="${cx}" y="${cy + 5}" text-anchor="middle" class="jr-q">?</text>`;
  return `<svg viewBox="0 0 124 62" class="jr-fish" aria-hidden="true">
    <polygon points="${x0 + 4},${cy} ${x0 - tw},${cy - th} ${x0 - tw * 0.4},${cy} ${x0 - tw},${cy + th}" fill="${cFin}"/>
    <polygon points="${cx + rx * 0.05},${cy - ry * 0.75} ${cx - rx * 0.22},${cy - ry - dorsal} ${cx - rx * 0.45},${cy - ry * 0.55}" fill="${cFin}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${cBody}"/>
    <ellipse cx="${cx}" cy="${cy + ry * 0.35}" rx="${rx * 0.72}" ry="${ry * 0.5}" fill="${cBelly}" opacity="${got ? 0.5 : 0}"/>
    <polygon points="${cx - rx * 0.05},${cy + ry * 0.5} ${cx - rx * 0.32},${cy + ry + Math.max(4, ry * 0.35)} ${cx - rx * 0.42},${cy + ry * 0.35}" fill="${cFin}" opacity="0.95"/>
    <polygon points="${cx + rx * 0.2},${cy + ry * 0.15} ${cx - rx * 0.05},${cy + ry * 0.75} ${cx + rx * 0.05},${cy - ry * 0.05}" fill="${cFin}" opacity="0.8"/>
    ${eye}
  </svg>`;
}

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

  const zoneCount = (id) => SPECIES.filter((s) => !s.legend && speciesZone(s) === id && game?.collection.has(s.id)).length;
  const total = () => zoneCount('orilla') + zoneCount('medio') + zoneCount('abismo');
  const currentZoneId = () => (spot === 'abyss' ? 'abismo' : spot === 'boat' ? 'medio' : 'orilla');

  function chip(c, active, attr) {
    return `<button type="button" class="jr-chip${active ? ' on' : ''}" data-${attr}="${c.id}"
      style="--chip:${c.color ?? '#3ee6a8'}">${c.label}</button>`;
  }
  function buildChips() {
    fZone.innerHTML = [{ id: 'all', label: 'Todas', color: '#3ee6a8' },
      ...ZONES.map((z) => ({ id: z.id, label: `${z.icon} ${z.short}`, color: z.color }))]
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
      ? '🏁 59/59 registrado · el Rey de la Marea despertará pronto'
      : `${pct} % registrado · ${game?.abyssUnlocked ? '🕳 Abismo abierto' : game?.boatUnlocked ? '🚤 barca tuya' : '🔒 barca bloqueada'}${w ? ' · 👑' : ''}`;
    zonesEl.innerHTML = [
      { z: ZONES[0], n: zoneCount('orilla'), max: SHORE_SPECIES },
      { z: ZONES[1], n: zoneCount('medio'), max: SEA_SPECIES },
      { z: ZONES[2], n: zoneCount('abismo'), max: ABYSS_SPECIES },
    ].map(({ z, n, max }) => `
      <div class="jr-zbar" style="--c:${z.color}">
        <div class="jr-zbar-top"><span>${z.icon} ${z.name}</span><b>${n}/${max}</b></div>
        <div class="jr-zbar-track"><div class="jr-zbar-fill" style="width:${(n / max) * 100}%"></div></div>
      </div>`).join('');
    footEl.textContent = game?.allDone
      ? '«Has llegado hasta el último silencio del agua. Lo único que queda ahí abajo es el Rey.»'
      : game?.abyssUnlocked
        ? '«En la fosa negra mandan el calamar abisal, el jig y tu lámpara. Refuerza tu equipo al nivel 7 y 8.»'
        : game?.boatUnlocked
          ? '«La barca ya es tuya. Vacía el mar abierto y duerme de noche para que el farero te marque la fosa.»'
          : '«Cada pez tiene su hora, su cebo y su aparejo. Conoce tu cala entera y el farero te dejará su barca.»';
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
    const baitId = game?.bait ?? 'pan';
    const zid = currentZoneId();
    const liveZone = speciesZone(sp) === zid && avail;
    const liveHour = !sp.window || inWindow(hour, WINDOWS[sp.window]);
    const liveBait = !sp.baits || sp.baits.includes(baitId);
    const canNow = avail && canBite(sp, zid, baitId, hour);
    const last = game?.lastCatchId === sp.id;
    const lam = String(LAM.get(sp.id)).padStart(2, '0');
    const rec = !avail
      ? '<span class="jr-soon-tag">🕓 Próximamente</span>'
      : got
        ? `<span class="jr-rec-ok">Mejor ${got.bestCm} cm · ×${got.count}</span>`
        : '<span class="jr-rec-no">🔒 Sin capturar</span>';
    return `<button type="button" class="jr-plate${got ? ' got' : ''}${avail ? '' : ' soon'}${isOpen ? ' open' : ''}"
        data-id="${sp.id}" style="--z:${z.color}">
      <span class="jr-vit">
        ${fishSVG(sp, !!got)}
        <span class="jr-lam">Lám. ${lam}</span>
        ${last ? '<em class="jr-last">última</em>' : ''}
      </span>
      <span class="jr-pinfo">
        <span class="jr-phead">
          <span class="jr-name">${sp.name}</span>
          <span class="jr-rar" style="--c:${rar.color}">${rar.label}</span>
        </span>
        <span class="jr-tags">
          <span class="jr-tag" style="--c:${z.color}">${z.icon} ${z.short}</span>
          <span class="jr-tag" style="--c:#3ee6a8">${rg.icon} ${rg.name}</span>
          <span class="jr-tag" style="--c:${wb.color}">${wb.label}</span>
          ${canNow ? '<span class="jr-tag jr-tag-now" style="--c:#3ee6a8">🎯 puede picar</span>' : ''}
        </span>
        <span class="jr-baits">${baitIcons(sp)}</span>
        <span class="jr-rec">${rec}</span>
        ${isOpen ? '' : '<span class="jr-hint">pulsa para abrir la lámina</span>'}
      </span>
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
        </span>` : '<span class="jr-live"><em>🕓 El Rey de la Marea llegará en la próxima actualización</em></span>'}
      </span>` : ''}
    </button>`;
  }

  function zonesPage() {
    return ZONES.map((z) => {
      const id = z.id;
      const max = id === 'orilla' ? SHORE_SPECIES : id === 'medio' ? SEA_SPECIES : ABYSS_SPECIES;
      const n = zoneCount(id);
      const names = SPECIES.filter((s) => !s.legend && speciesZone(s) === id).map((s) => s.name);
      const access = id === 'orilla'
        ? '✓ Desde la silla del muelle'
        : id === 'medio'
          ? (game?.boatUnlocked ? '✓ Con tu barca, en la zona de pesca' : '🔒 Vacía la orilla y duerme de noche')
          : (game?.abyssUnlocked ? '✓ Con tu barca, más allá del arco (Tab destino)' : '🔒 Vacía Mar Abierto y duerme de noche');
      const locked = (id === 'medio' && !game?.boatUnlocked) || (id === 'abismo' && !game?.abyssUnlocked);
      return `<div class="jr-card${locked ? ' soon' : ''}" style="--c:${z.color}">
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
        <i>${label} Nv${it.level}${it.level === cur ? ' · actual' : it.level >= 7 ? ' · abismo' : it.level >= 4 ? ' · mar' : ''}</i>
        <b>${it.name} · ${stat(it)}${it.price ? ` · ${fmt.format(it.price)} 🪙` : ' · inicial'}</b>
      </div>`).join('');
    const baits = BAITS.map((b) => `
      <div class="jr-kv${game?.bait === b.id ? ' on' : ''}">
        <i>${b.icon} ${b.name}${game?.bait === b.id ? ' · en uso' : ''}${b.reqZone === 'abismo' ? ' · abismo' : ''}</i>
        <b>${b.cost === 0 ? 'gratis' : `${b.cost} 🪙 por lance`}${b.reqRod > 1 ? ` · caña Nv${b.reqRod}` : ''}</b>
      </div>`).join('');
    return `<div class="jr-card" style="--c:#ffb347">
        <div class="jr-card-head"><span class="jr-card-icon">🎣</span><div><h3>Cañas</h3><span>Niveles 7–8 exclusivos del Abismo</span></div></div>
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
      <div class="jr-card" style="--c:#e05fd0">
        <div class="jr-card-head"><span class="jr-card-icon">🦑</span><div><h3>Cebos</h3><span>Se pagan al lanzar · 2 exclusivos del Abismo</span></div></div>
        <div class="jr-card-body">${baits}</div>
      </div>`;
  }

  function roadPage() {
    const shore = zoneCount('orilla');
    const sea = zoneCount('medio');
    const abyss = zoneCount('abismo');
    const steps = [
      { ok: shore >= SHORE_SPECIES, txt: `Vaciar La Orilla · ${shore}/${SHORE_SPECIES}` },
      { ok: !!game?.boatUnlocked, txt: 'Dormir en la choza de noche para conseguir la barca' },
      { ok: sea >= SEA_SPECIES, txt: `Vaciar Mar Abierto · ${sea}/${SEA_SPECIES}` },
      { ok: !!game?.abyssUnlocked, txt: 'Dormir de noche para que el farero abra El Abismo' },
      { ok: abyss >= ABYSS_SPECIES, txt: `Vaciar El Abismo · ${abyss}/${ABYSS_SPECIES}` },
      { ok: false, soon: true, txt: 'El Rey de la Marea · próxima actualización' },
    ];
    const banner = game?.allDone
      ? `<div class="jr-banner">🏁 <b>Enhorabuena.</b> Has registrado las ${AVAILABLE_SPECIES} especies disponibles.
         El Rey de la Marea despertará en la próxima actualización.</div>`
      : '';
    return banner + `<div class="jr-card" style="--c:#ffd54a">
      <div class="jr-card-head"><span class="jr-card-icon">🧭</span><div><h3>El camino</h3><span>De la choza al fondo del mar</span></div></div>
      <div class="jr-card-body">
        <ul class="jr-road">${steps.map((s) =>
          `<li class="jr-step${s.ok ? ' ok' : s.soon ? ' soon' : ''}"><span>${s.ok ? '✓' : s.soon ? '🕓' : '✗'}</span>${s.txt}</li>`).join('')}</ul>
        <p class="jr-note">«Primero la cala, luego el mar, y por fin la fosa negra. Ahí abajo no basta con valor: hace falta equipo.»</p>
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
    setFight(on) {
      fightEl.classList.toggle('on', on);
      if (!on) delete fightEl.dataset.phase;
    },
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
      fightEl.dataset.phase = phase === 'pull' ? 'pull' : 'rest';
      fightStateEl.textContent = phase === 'pull' ? '¡TIRA!' : 'CANSADO';
      fightStateEl.className = `fight-state ${phase === 'pull' ? 'pull' : 'rest'}`;
      fightWarnEl.classList.toggle('on', overload > 0.02);
    },
    showCard(data, isNew, bonus) {
      const r = RARITY[data.sp.rarity] ?? RARITY.comun;
      const rarityEl = $('card-rarity');
      rarityEl.textContent = r.label;
      rarityEl.style.color = r.color;

      cardEl.dataset.rarity = data.sp.rarity;
      cardEl.style.setProperty('--rarity', r.color);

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
    hideCard() {
      cardEl.classList.remove('on', 'legend');
      delete cardEl.dataset.rarity;
      cardEl.style.removeProperty('--rarity');
    },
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
// El "manual del farero": un libro que explica cada mecánica, la lámpara,
// el equipo y los cebos. Se abre con G o con el botón del HUD.
export function createGuide() {
  const el = document.getElementById('guide');
  const body = document.getElementById('guide-body');
  let open = false;

  // Textos ajustados a lo que hay hoy en el juego
  const EXTRA = {
    fondo: {
      como: 'Lanza y deja que el plomo baje el cebo hasta el lecho. En el agua verás una veleta con la punta naranja: es tu único aviso.',
      peces: 'Especies de lecho y fosa: platija, herrera, congrio, raya, calamar, rape, quimera, pez dragón…',
    },
    senuelo: {
      mas: ' Con clic derecho o Q lo recoges sin esperar.',
      peces: 'Depredadores y cazadores: aguja, espetón, barracuda, pez vela, marlín, tiburón azul…',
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

    const lampHtml = `
      <div class="gd-gear">
        <div class="gd-gear-item">
          <h4>🏮 En la isla</h4>
          <p>Enciende el <b>farol de mano</b> para explorar el bosque, la hoguera, el mirador y la choza de noche.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🔦 En la barca</h4>
          <p>Activa el <b>foco de proa</b>: proyecta un haz largo sobre las olas para distinguir las rocas, el canal y el Gran Arco.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🪔 Pescando</h4>
          <p>En el muelle ilumina tu boya (<b>+12% picada de noche</b>). En Mar Abierto enciende el <b>candil turquesa</b> (<b>+22% picada de noche</b>) y en El Abismo el <b>candil abisal</b> violeta-cian (<b>+28% picada de noche</b>).</p>
        </div>
      </div>`;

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
      <p class="gd-note">El equipo tiene <b>8 niveles</b>: 1–3 para la Orilla, 4–6 para Mar Abierto (al desbloquear la barca) y 7–8 exclusivos de El Abismo (al dormir de noche tras completar Mar Abierto). Si un pez pide más nivel del que llevas, sale igual… pero pelea mucho más duro.</p>`;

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
        <h2>La lámpara · tecla L</h2>
        ${lampHtml}
      </section>
      <section class="gd-sec">
        <h2>El equipo</h2>
        ${gearHtml}
      </section>
      <section class="gd-sec">
        <h2>Los cebos</h2>
        <div class="gd-baits">${baitsHtml}</div>
        <p class="gd-note">El <b>Calamar biolum.</b> (fondo, caña Nv 6+) y el <b>Jig abisal</b> (señuelo, caña Nv 7+) solo pueden equiparse tras abrir <b>El Abismo</b>.</p>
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
// Muestra velocidad, flecha al destino activo (Mar Abierto, El Abismo o Muelle)
// y distancia al amarre. Solo toca el DOM cuando cambia algún valor.
export function createSailingHud() {
  const el = $('sail');
  const labelEl = el.querySelector('.sail-label');
  const speedEl = $('sail-speed');
  const fillEl = $('sail-speed-fill');
  const distEl = $('sail-dist');
  const pierEl = $('sail-pier');
  const arrowEl = $('sail-arrow');
  const stateEl = $('sail-state');
  let last = '';

  return {
    setSail(info) {
      if (!info) { el.classList.remove('on', 'abyss'); last = ''; return; }
      el.classList.add('on');
      const spd = Math.abs(info.speed);
      const label = info.label ?? '🎯 Zona de pesca';
      const targetId = info.target ?? 'sea';
      const key = `${targetId}|${label}|${spd.toFixed(1).replace('.', ',')}|${Math.round(info.circle)}|${Math.round(info.pier)}|${Math.round(info.bearing * 24)}|${info.hint}`;
      if (key === last) return;
      last = key;
      if (labelEl) labelEl.textContent = label;
      el.classList.toggle('abyss', targetId === 'abyss');
      speedEl.textContent = `${spd.toFixed(1).replace('.', ',')} m/s`;
      fillEl.style.width = `${Math.min(100, (spd / 7.6) * 100)}%`;
      distEl.textContent = `${Math.round(info.circle)} m`;
      pierEl.textContent = info.canSwitch ? `Tab destino · ⚓ ${Math.round(info.pier)} m` : `⚓ Muelle a ${Math.round(info.pier)} m`;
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
// Incluye dispersión turquesa en crestas, camino de sol/luna, espuma orgánica
// costera y transición progresiva hacia El Abismo (ligero para R5 430).
const n = (x) => x.toFixed(4);
const wave = (dx, dz, f, s, a) => `
  ph = dot(p, vec2(${n(dx)}, ${n(dz)})) * ${n(f)} + uTime * ${n(s)};
  h += sin(ph) * ${n(a)};
  g += vec2(${n(dx)}, ${n(dz)}) * (${n(f * a)} * cos(ph));`;
const BIG = WAVES.map((w) => wave(w.dir[0], w.dir[1], w.freq, w.speed, w.amp)).join('');
const FINE = [
  wave(0.80, 0.60, 2.7, 2.3, 0.019),
  wave(-0.90, 0.44, 4.3, 3.1, 0.012),
  wave(0.20, -0.98, 6.9, 3.9, 0.007),
  wave(-0.45, -0.89, 9.7, 4.6, 0.0045),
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
  uniform float uTime, uGlint, uAbyss;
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
    float abyssF = clamp(uAbyss, 0.0, 1.0);
    float fineFade = 1.0 - smoothstep(10.0, 68.0, dist);
    vec2 slope = gBig + g * fineFade;
    vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
    vec3 V = normalize(cameraPosition - vWorld);

    // Profundidad desde la altura del fondo horneada alrededor de la isla
    vec2 uv = (p - vec2(-42.0, -10.0)) / 84.0;
    float bed = -2.2;
    if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) {
      bed = texture2D(uGround, uv).r * 4.0 - 2.0;
    }
    float depth = swell - bed;

    // Transición gradual hacia aguas más hondas y oscuras en mar abierto y la fosa
    float openSea = smoothstep(18.0, 68.0, dist) * 0.65 + smoothstep(-8.0, -56.0, p.y) * 0.35;
    float trench = smoothstep(-105.0, -150.0, p.y);
    vec3 deepCol = mix(uDeep, uDeep * vec3(0.72, 0.80, 0.94), clamp(openSea, 0.0, 1.0));
    deepCol = mix(deepCol, vec3(0.008, 0.015, 0.038), max(abyssF * 0.55, trench * 0.72));
    float shallowMask = 1.0 - smoothstep(0.12, 2.2, depth);
    vec3 body = mix(deepCol, uShallow * 1.48, shallowMask);

    // Dispersión subsuperficial turquesa en crestas (apagada hacia violeta frío en El Abismo)
    float sss = pow(clamp(dot(V, -uSunDir + vec3(0.0, 0.25, 0.0)), 0.0, 1.0), 3.0);
    float crest = smoothstep(-0.02, 0.26, swell);
    vec3 sssTint = mix(uShallow, vec3(0.09, 0.14, 0.28), max(abyssF * 0.75, trench * 0.8));
    body += sssTint * crest * (0.42 + sss * 0.75 * clamp(uGlint * 0.6, 0.25, 1.0)) * (1.0 - abyssF * 0.45);

    // Reflejo del cielo con Fresnel Schlick y calidez hacia el sol/luna en el horizonte
    float fres = 0.035 + 0.965 * pow(max(1.0 - max(dot(N, V), 0.0), 0.0), 4.2);
    vec3 R = reflect(-V, N);
    vec3 skyRef = mix(uSkyHorizon, uSkyZenith, pow(clamp(R.y, 0.0, 1.0), 0.56));
    float sunWrap = pow(max(dot(normalize(vec3(R.x, max(R.y, 0.02), R.z)), uSunDir), 0.0), 5.0);
    skyRef += uSunColor * sunWrap * 0.16 * (1.0 - smoothstep(0.0, 0.45, R.y)) * (1.0 - abyssF * 0.72);
    vec3 col = mix(body, skyRef, clamp(fres, 0.0, mix(0.92, 0.72, abyssF)));

    // Camino de sol / luna con doble especular (destello nítido + halo danzante)
    vec3 H = normalize(uSunDir + V);
    float sp = max(dot(N, H), 0.0);
    float spark = 0.78 + 0.22 * sin(p.x * 7.3 + uTime * 3.1) * cos(p.y * 6.7 - uTime * 2.6);
    float specTight = pow(sp, 380.0) * 1.9 * spark;
    float specRoad = pow(sp, 42.0) * 0.13;
    col += uSunColor * (specTight + specRoad) * uGlint;

    // Espuma orgánica costera + leves crestas
    float edge = 1.0 - smoothstep(0.0, 0.68, depth);
    float n1 = sin(p.x * 2.1 + uTime * 1.2 + sin(p.y * 1.7 - uTime * 0.7) * 1.4);
    float n2 = cos(p.y * 3.4 - uTime * 1.5 + sin(p.x * 2.6 + uTime * 0.9) * 1.1);
    float lace = smoothstep(0.18, 0.88, sin(depth * 20.0 - uTime * 2.1 + n1 * 1.35 + n2 * 0.85));
    float shoreLip = (1.0 - smoothstep(-0.02, 0.14, depth)) * (0.72 + 0.28 * n2);
    float whitecap = smoothstep(0.22, 0.36, swell) * smoothstep(0.2, 0.82, n1 * 0.55 + n2 * 0.55) * 0.36;
    float foam = clamp(edge * lace * 0.95 + shoreLip + whitecap * smoothstep(10.0, 26.0, dist), 0.0, 1.0);
    vec3 foamCol = mix(vec3(0.76, 0.86, 0.90), uSkyHorizon * 0.45 + 0.52, 0.55);
    foamCol = mix(foamCol, vec3(0.30, 0.36, 0.52), abyssF * 0.68);
    col = mix(col, foamCol, foam * mix(0.78, 0.48, abyssF));

    // Niebla atmosférica sincronizada con scene.fog en modo normal y abisal
    float fogN = mix(95.0, 58.0, abyssF);
    float fogF = mix(248.0, 185.0, abyssF);
    col = mix(col, uFogColor, smoothstep(fogN, fogF, dist));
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
    uAbyss: { value: 0 },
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
  // El mar llega de z = -375 a z = 245: cubre El Abismo, La Cueva y el horizonte norte
  mesh.position.set(0, 0, -65);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let seg = 0;
  function setSegments(s) {
    if (s === seg) return;
    seg = s;
    const next = new THREE.PlaneGeometry(380, 620, s, Math.round((s * 620) / 380));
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

/* ---------- Superficie náutica compartida ---------- */
#hud-left,
#hud-right,
#prompt,
#resume,
#sail,
#rig-select,
#hint,
#power,
#zone-chip,
#fight,
#card {
  background:
    linear-gradient(180deg, rgba(14, 27, 42, .86), rgba(7, 15, 25, .9));
  border-color: rgba(216, 176, 106, .24);
  box-shadow:
    0 12px 32px rgba(0, 0, 0, .46),
    inset 0 1px 0 rgba(255, 244, 214, .08);
}

/* ---------- HUD izquierdo ---------- */
#hud-left {
  top: 14px; left: 14px; padding: 12px 15px; min-width: 242px;
  border-left: 2px solid rgba(216, 176, 106, .58);
}
#coins {
  font-size: 25px; font-weight: 800; line-height: 1.05;
  color: #f3c874; font-variant-numeric: tabular-nums;
  text-shadow: 0 2px 10px rgba(243, 200, 116, .18);
}
#stat-line { margin-top: 5px; font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
#stat-line b { color: var(--ink); font-weight: 700; }
#gear-line {
  margin-top: 7px; display: flex; flex-wrap: wrap; gap: 4px 10px;
  font-size: 11px; letter-spacing: .01em; color: var(--info);
}
#clock-row {
  margin-top: 9px; padding-top: 8px;
  border-top: 1px solid rgba(216, 176, 106, .18);
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
}
#clock { font-size: 13px; color: var(--ink); font-variant-numeric: tabular-nums; }
#clock .day { color: #c7b48d; font-size: 11px; margin-left: 6px; letter-spacing: .03em; }
#saveTag {
  font-size: 9.5px; letter-spacing: .14em; text-transform: uppercase;
  color: var(--sea); opacity: 0; transition: opacity .5s; flex: none;
}
#saveTag.on { opacity: 1; }
#goal {
  margin-top: 9px; padding-top: 8px;
  border-top: 1px solid rgba(216, 176, 106, .16);
  font-size: 11.5px; color: #f0d28b; line-height: 1.42;
}
#goal.done { color: var(--sea); }

/* ---------- HUD derecho ---------- */
#hud-right {
  top: 14px; right: 14px; padding: 8px 11px;
  display: flex; align-items: center; gap: 7px;
  font-size: 12px; flex-wrap: wrap; justify-content: flex-end; max-width: 58vw;
}
#hud-right label {
  display: inline-flex; align-items: center; gap: 5px;
  color: var(--muted); font-size: 11.5px;
}
#hud-right select {
  background: rgba(16, 30, 46, .9); color: var(--ink);
  border: 1px solid rgba(216, 176, 106, .24); border-radius: 7px;
  padding: 4px 7px; font: inherit; font-size: 11.5px; cursor: pointer;
  transition: border-color .15s, background .15s;
}
#hud-right select:hover { border-color: rgba(216, 176, 106, .5); background: rgba(24, 42, 62, .95); }
#fps {
  color: var(--muted); min-width: 50px; text-align: right;
  font-size: 11.5px; font-variant-numeric: tabular-nums;
}

.hbtn {
  background: rgba(16, 30, 46, .88); color: var(--ink);
  border: 1px solid rgba(94, 200, 220, .24); border-radius: 8px;
  padding: 5px 10px; font: inherit; font-size: 11.5px; font-weight: 600;
  cursor: pointer; white-space: nowrap;
  transition: border-color .15s, background .15s, color .15s, transform .1s;
}
.hbtn:hover { border-color: var(--line-strong); background: rgba(62, 230, 168, .12); }
.hbtn:active { transform: translateY(1px); }
.hbtn:focus-visible, select:focus-visible, button:focus-visible { outline: 2px solid var(--info); outline-offset: 3px; }

#shop-btn { border-color: rgba(255, 179, 71, .48); color: #f6c473; background: rgba(255, 179, 71, .08); }
#shop-btn:hover { background: rgba(255, 179, 71, .16); border-color: rgba(255, 179, 71, .8); color: #fff6df; }

#collection-btn { border-color: rgba(95, 208, 255, .36); }
#collection-btn:hover { border-color: rgba(95, 208, 255, .65); background: rgba(95, 208, 255, .12); }

#guide-btn { border-color: rgba(216, 176, 106, .48); color: #d8b06a; background: rgba(216, 176, 106, .08); }
#guide-btn:hover { background: rgba(216, 176, 106, .18); border-color: #f0cf94; color: #fff6df; }

#menu-btn { font-size: 14px; padding: 4px 10px; border-color: rgba(216, 176, 106, .28); }
#audio-btn.active { border-color: var(--sea); background: rgba(62, 230, 168, .16); }
#sound.off { color: var(--muted); border-color: rgba(255, 107, 94, .45); background: rgba(255, 107, 94, .08); }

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
#crosshair::before, #crosshair::after { content: ""; position: absolute; background: #fff; border-radius: 1px; }
#crosshair::before { left: -7px; top: -1px; width: 14px; height: 2px; }
#crosshair::after { left: -1px; top: -7px; width: 2px; height: 14px; }

/* ---------- Aviso de interacción ---------- */
#prompt {
  bottom: 96px; left: 50%; transform: translateX(-50%);
  padding: 8px 16px 8px 10px; z-index: 11; display: none; align-items: center; gap: 10px;
  font-size: 13.5px; font-weight: 500; pointer-events: none; white-space: nowrap;
  border-color: rgba(216, 176, 106, .58);
  box-shadow: 0 12px 32px rgba(0, 0, 0, .52), 0 0 22px rgba(216, 176, 106, .14), inset 0 1px 0 rgba(255, 245, 214, .12);
}
#prompt.on { display: flex; }
#prompt kbd {
  font: 800 12px system-ui; color: #0b141d;
  background: linear-gradient(135deg, #f8e2ad, #d8b06a);
  border-radius: 6px; padding: 3px 9px;
  box-shadow: 0 2px 10px rgba(216, 176, 106, .42);
}

/* ---------- Cursor liberado ---------- */
#resume {
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  padding: 15px 24px; z-index: 12; display: none; text-align: center; pointer-events: none;
  border-color: rgba(62, 230, 168, .42);
}
#resume.on { display: block; }
#resume .r-main { font-size: 15px; font-weight: 700; color: var(--sea); }
#resume .r-sub { margin-top: 5px; font-size: 11.5px; color: var(--muted); }

/* ---------- Navegación ---------- */
#sail {
  bottom: 62px; left: 50%; transform: translateX(-50%);
  width: min(372px, 86vw); padding: 12px 16px 12px; z-index: 9;
  display: none; pointer-events: none;
  border-color: rgba(95, 208, 255, .42);
  border-top: 2px solid rgba(95, 208, 255, .65);
}
body[data-mode="sail"] #sail { display: block; }
#sail.near {
  border-color: rgba(216, 176, 106, .78);
  border-top-color: #ffd54a;
  box-shadow: 0 12px 32px rgba(0, 0, 0, .5), 0 0 28px rgba(255, 213, 74, .22);
}
.sail-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.sail-label { font-size: 10.5px; letter-spacing: .16em; text-transform: uppercase; color: #d8b06a; font-weight: 700; }
#sail-dist { font-size: 18px; font-weight: 800; color: var(--ink); font-variant-numeric: tabular-nums; }
.sail-row { display: flex; align-items: center; gap: 10px; margin-top: 9px; }
#sail-arrow {
  width: 24px; flex: none; text-align: center; font-size: 17px; color: var(--info);
  text-shadow: 0 0 12px rgba(95, 208, 255, .75); transition: transform .12s linear;
}
#sail.near #sail-arrow { color: var(--gold); text-shadow: 0 0 12px rgba(255, 213, 74, .75); }
.sail-bar {
  flex: 1; height: 7px; border-radius: 5px;
  background: rgba(255, 255, 255, .07); border: 1px solid rgba(95, 208, 255, .24); overflow: hidden;
}
#sail-speed-fill {
  height: 100%; width: 0%; border-radius: 5px;
  background: linear-gradient(90deg, var(--sea), var(--info) 60%, var(--gold));
}
#sail-speed {
  width: 64px; flex: none; text-align: right;
  font-size: 11.5px; color: #b8ced8; font-variant-numeric: tabular-nums;
}
.sail-bottom {
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
  margin-top: 9px; padding-top: 7px; border-top: 1px solid rgba(255, 255, 255, .07);
  font-size: 11.5px;
}
#sail-pier { color: var(--muted); font-variant-numeric: tabular-nums; }
#sail-state { color: var(--gold); font-weight: 800; letter-spacing: .04em; }

/* ---------- Selector de aparejo ---------- */
#rig-select {
  left: 14px; bottom: 16px; display: none; flex-direction: column; gap: 6px;
  padding: 8px; z-index: 9;
  min-width: 152px;
}
body[data-mode="fish"] #rig-select { display: flex; }
#rig-select .rig {
  display: flex; align-items: center; gap: 9px; cursor: pointer;
  font: inherit; font-size: 12px; font-weight: 600;
  color: #bcd2da; background: rgba(255, 255, 255, .035);
  border: 1px solid rgba(255, 255, 255, .08); border-radius: 9px; padding: 7px 10px;
  transition: color .15s, border-color .15s, background .15s, transform .1s;
}
#rig-select .rig span { font-size: 15px; }
#rig-select .rig kbd {
  margin-left: auto; font: 700 10px system-ui; color: var(--muted);
  background: rgba(255, 255, 255, .08); border-radius: 4px; padding: 2px 5px;
}
#rig-select .rig:hover { border-color: rgba(216, 176, 106, .45); color: #eaf4f6; transform: translateX(2px); }
#rig-select .rig.on {
  color: #04120c; font-weight: 800; border-color: transparent;
  background: linear-gradient(100deg, var(--sea), var(--info));
  box-shadow: 0 0 18px rgba(62, 230, 168, .32);
}
#rig-select .rig.on kbd { color: rgba(4, 18, 12, .72); background: rgba(255, 255, 255, .36); }
#rig-select .rig:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }

/* ---------- Barras de cine ---------- */
#cine { position: fixed; inset: 0; z-index: 40; pointer-events: none; }
#cine::before, #cine::after {
  content: ""; position: absolute; left: 0; right: 0; height: 0;
  background: #02060c; transition: height .5s cubic-bezier(.4, 0, .2, 1);
}
#cine::before { top: 0; }
#cine::after { bottom: 0; }
#cine.on::before, #cine.on::after { height: 9vh; }

/* ---------- Fundido de dormir ---------- */
#fade { position: fixed; inset: 0; z-index: 55; background: #02060c; opacity: 0; pointer-events: none; }
#fade.on { pointer-events: auto; }

/* ---------- Panel de audio ---------- */
#audio-panel {
  position: absolute; top: calc(100% + 9px); right: 0; width: 254px;
  padding: 13px 15px 14px; display: none; text-align: left;
  background:
    radial-gradient(120% 80% at 12% 0%, rgba(216, 176, 106, .08), transparent 60%),
    linear-gradient(180deg, rgba(14, 28, 44, .98), rgba(7, 15, 25, .98));
  border: 1px solid rgba(216, 176, 106, .36); border-radius: 13px;
  box-shadow: 0 24px 56px rgba(0, 0, 0, .64), inset 0 1px 0 rgba(255, 245, 214, .08);
}
#audio-panel.on { display: block; }
#audio-panel .ap-title {
  font-size: 9.5px; letter-spacing: .2em; text-transform: uppercase;
  color: #d8b06a; margin-bottom: 9px; padding-bottom: 6px;
  border-bottom: 1px solid rgba(216, 176, 106, .2);
}
#audio-panel .ap-row { display: flex; align-items: baseline; justify-content: space-between; font-size: 12px; color: #cfe3e8; margin-top: 9px; }
#audio-panel .ap-row b { color: var(--sea); font-size: 11.5px; font-variant-numeric: tabular-nums; }
#audio-panel input[type=range] { width: 100%; margin-top: 3px; }
#audio-mute { width: 100%; margin-top: 13px; }
#audio-panel.muted .ap-row, #audio-panel.muted input[type=range] { opacity: .45; }
#audio-panel .ap-note { margin-top: 9px; font-size: 10.5px; color: var(--muted); line-height: 1.42; }

/* ---------- Pista, potencia, zona ---------- */
#hint {
  bottom: 16px; left: 50%; transform: translateX(-50%);
  padding: 8px 18px; font-size: 13px; color: #cfe3e8;
  white-space: nowrap; pointer-events: none; z-index: 9;
  letter-spacing: .01em;
}
#hint.bite {
  color: #ff8074; font-weight: 800; font-size: 18px; letter-spacing: .08em;
  border-color: rgba(255, 107, 94, .75);
  box-shadow: 0 12px 32px rgba(0, 0, 0, .5), 0 0 26px rgba(255, 107, 94, .32);
  animation: bitepulse .35s ease-in-out infinite alternate;
}
@keyframes bitepulse { from { transform: translateX(-50%) scale(1); } to { transform: translateX(-50%) scale(1.06); } }

#power {
  bottom: 62px; left: 50%; transform: translateX(-50%);
  width: min(340px, 74vw); padding: 10px 14px; z-index: 9;
  display: none; pointer-events: none;
}
#power.on { display: block; }
#power .track {
  height: 10px; border-radius: 6px;
  background: rgba(255, 255, 255, .07); overflow: hidden;
  border: 1px solid rgba(216, 176, 106, .24);
}
#power-fill {
  height: 100%; width: 0%;
  background: linear-gradient(90deg, var(--sea), var(--info) 40%, var(--amber) 72%, var(--coral));
  border-radius: 6px;
}

#zone-chip {
  bottom: 108px; left: 50%; transform: translateX(-50%);
  padding: 6px 15px; font-size: 12px; font-weight: 700; z-index: 9;
  display: none; pointer-events: none; letter-spacing: .05em; text-align: center;
}
#zone-chip.on { display: block; }
#zone-chip .lock { display: block; margin-top: 3px; font-size: 11px; font-weight: 600; color: var(--muted); letter-spacing: 0; }

/* ---------- Lucha ---------- */
#fight {
  bottom: 62px; left: 50%; transform: translateX(-50%);
  width: min(388px, 84vw); padding: 12px 16px 13px; z-index: 9;
  display: none; pointer-events: none;
}
#fight.on { display: block; }
#fight[data-phase="pull"] { border-color: rgba(255, 107, 94, .46); }
#fight[data-phase="rest"] { border-color: rgba(62, 230, 168, .42); }
#fight.legend {
  border-color: rgba(255, 213, 74, .78);
  box-shadow: 0 12px 34px rgba(0, 0, 0, .55), 0 0 34px rgba(255, 213, 74, .28);
}
#fight.danger {
  border-color: rgba(255, 107, 94, .85);
  animation: fightpulse .3s ease-in-out infinite alternate;
}
@keyframes fightpulse {
  from { box-shadow: 0 12px 30px rgba(0, 0, 0, .48); }
  to { box-shadow: 0 0 28px rgba(255, 107, 94, .56); }
}
#fight-legend {
  display: none; text-align: center; font-size: 10.5px; font-weight: 800;
  letter-spacing: .14em; color: var(--gold); margin-bottom: 8px;
}
#fight-legend.on { display: block; }
.fight-state {
  text-align: center; font-size: 11.5px; font-weight: 800;
  letter-spacing: .18em; margin-bottom: 9px; padding: 4px 0; border-radius: 7px;
  border: 1px solid transparent;
}
.fight-state.pull { color: #ff8c80; background: rgba(255, 107, 94, .14); border-color: rgba(255, 107, 94, .28); }
.fight-state.rest { color: var(--sea); background: rgba(62, 230, 168, .12); border-color: rgba(62, 230, 168, .25); }
.fight-row { display: flex; align-items: center; gap: 10px; margin-top: 7px; font-size: 10.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; }
.fight-row .lbl { width: 68px; flex: none; }
.fight-row .track {
  flex: 1; height: 9px; border-radius: 5px;
  background: rgba(255, 255, 255, .07); overflow: hidden;
  border: 1px solid rgba(255, 255, 255, .12); position: relative;
}
#tension-track::after {
  content: ""; position: absolute; left: 80%; top: 0; bottom: 0; width: 2px;
  background: rgba(255, 107, 94, .92); box-shadow: 0 0 8px rgba(255, 107, 94, .85);
  pointer-events: none;
}
#tension-fill { height: 100%; width: 0%; border-radius: 5px; background: linear-gradient(90deg, var(--sea), var(--info)); }
#progress-fill { height: 100%; width: 0%; border-radius: 5px; background: linear-gradient(90deg, #d8b06a, var(--sea) 58%, var(--gold)); }
#fight-warn { display: none; margin-top: 8px; font-size: 11px; color: #ff8c80; text-align: center; font-weight: 700; }
#fight-warn.on { display: block; }

#flash {
  position: fixed; inset: 0; z-index: 8; pointer-events: none; opacity: 0;
  background: radial-gradient(ellipse at center, transparent 54%, rgba(255, 107, 94, .36));
  transition: opacity .15s;
}
#flash.on { opacity: 1; }
#flash.legend { background: radial-gradient(ellipse at center, transparent 46%, rgba(255, 213, 74, .44)); }

/* ---------- Tarjeta de captura ---------- */
#card {
  --rarity: #d8b06a;
  bottom: 20px; left: 50%; transform: translate(-50%, 18px) scale(.985);
  width: min(444px, 92vw); padding: 17px 22px 15px; z-index: 15;
  text-align: center; cursor: pointer; overflow: hidden;
  opacity: 0; pointer-events: none;
  border: 1px solid color-mix(in srgb, var(--rarity) 48%, rgba(216, 176, 106, .35));
  background:
    radial-gradient(90% 90% at 50% 0%, color-mix(in srgb, var(--rarity) 16%, transparent), transparent 68%),
    linear-gradient(180deg, rgba(13, 25, 40, .94), rgba(6, 14, 23, .96));
  box-shadow:
    0 24px 60px rgba(0, 0, 0, .62),
    0 0 34px color-mix(in srgb, var(--rarity) 18%, transparent),
    inset 0 1px 0 rgba(255, 246, 224, .12);
  transition: opacity .28s ease, transform .3s cubic-bezier(.2, .8, .2, 1);
}
#card::before {
  content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px;
  background: linear-gradient(90deg, transparent, var(--rarity) 24%, var(--rarity) 76%, transparent);
}
#card.on { opacity: 1; transform: translate(-50%, 0) scale(1); pointer-events: auto; }
#card[data-rarity="raro"],
#card[data-rarity="muyraro"] {
  box-shadow:
    0 26px 68px rgba(0, 0, 0, .68),
    0 0 46px color-mix(in srgb, var(--rarity) 28%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, .16);
}
#card.legend {
  --rarity: #ffd54a;
  border-color: rgba(255, 213, 74, .82);
  box-shadow:
    0 28px 74px rgba(0, 0, 0, .72),
    0 0 58px rgba(255, 213, 74, .34),
    inset 0 1px 0 rgba(255, 248, 220, .25);
}
#card-top { display: flex; align-items: center; justify-content: center; gap: 7px; flex-wrap: wrap; }
#card-rarity {
  font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase;
  padding: 3px 10px; border-radius: 20px; border: 1px solid currentColor;
  background: rgba(255, 255, 255, .04);
}
#card-new {
  font-size: 10px; font-weight: 800; letter-spacing: .12em; color: #0c1610;
  background: linear-gradient(100deg, #f8e2ad, #d8b06a);
  padding: 3px 10px; border-radius: 20px; display: none;
}
#card-new.on { display: inline-block; }
#card-bonus {
  font-size: 10px; font-weight: 800; color: var(--sea);
  border: 1px solid rgba(62, 230, 168, .5); background: rgba(62, 230, 168, .08);
  padding: 3px 10px; border-radius: 20px; display: none;
}
#card-bonus.on { display: inline-block; }
#card-name {
  margin: 10px 0 3px; font-size: clamp(24px, 5vw, 29px);
  font-weight: 800; letter-spacing: .02em; line-height: 1.12;
  text-shadow: 0 4px 16px rgba(0, 0, 0, .45);
}
#card-stats {
  display: inline-flex; justify-content: center; align-items: center; flex-wrap: wrap;
  gap: 8px 18px; margin-top: 9px; padding: 7px 14px;
  border-radius: 10px; background: rgba(255, 255, 255, .04);
  border: 1px solid rgba(255, 255, 255, .07);
  font-size: 13.5px; color: var(--muted); font-variant-numeric: tabular-nums;
}
#card-stats b { color: var(--ink); font-weight: 700; }
#card-value { color: #f3c874; font-weight: 800; }
#card-continue {
  margin-top: 12px; font-size: 11px; letter-spacing: .08em;
  text-transform: uppercase; color: rgba(200, 218, 226, .72);
}

/* El Abismo — Tanda A */
#sail.abyss { border-color: rgba(224,95,208,.45); }
#sail.abyss #sail-arrow { color: var(--magenta); }
~~~~

## styles\journal.css

~~~~css
/* Cuaderno de campo: cubierta, sello, pestañas, índice y láminas de espécimen.
   Paleta propia: tinta marina profunda + latón/oro del farero, con los acentos
   del juego (sea, cian, ámbar, coral) para las zonas y las horas. */

#collection.journal {
  --ink-0: #071320;
  --ink-1: #0c1c2c;
  --ink-2: #12283c;
  --brass: #d8b06a;
  --brass-dim: rgba(216, 176, 106, .34);
  --paper: #e8f2f4;
  --serif: Georgia, 'Times New Roman', 'Palatino Linotype', serif;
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
  margin: 4px 0 3px; font-family: var(--serif);
  font-size: clamp(20px, 3.4vw, 27px); font-weight: 800; letter-spacing: .04em;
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
.jr-zones { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 11px 20px; border-bottom: 1px solid rgba(255,255,255,.06); }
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

/* ---------- Láminas de espécimen ---------- */
.jr-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: start; }
.jr-plate {
  --z: var(--sea);
  position: relative; display: grid; grid-template-columns: 104px 1fr; gap: 12px; align-items: stretch;
  text-align: left; cursor: pointer; font: inherit; color: var(--paper);
  padding: 12px; border-radius: 12px;
  background: linear-gradient(180deg, rgba(255,255,255,.045), rgba(255,255,255,.02));
  border: 1px solid rgba(255,255,255,.09);
  transition: border-color .18s, background .18s, transform .12s, box-shadow .18s;
}
.jr-plate:hover { border-color: var(--z); transform: translateY(-1px); }
.jr-plate:focus-visible { outline: 2px solid var(--info); outline-offset: 2px; }
.jr-plate.got { background: linear-gradient(180deg, rgba(62,230,168,.09), rgba(62,230,168,.03)); border-color: rgba(62,230,168,.3); }
.jr-plate.soon { opacity: .62; }
.jr-plate.open { grid-template-columns: 1fr; border-color: var(--brass); background: linear-gradient(180deg, rgba(216,176,106,.10), rgba(255,255,255,.02)); }

/* Vitrina: el hueco del pez */
.jr-vit {
  position: relative; display: grid; place-items: center; align-content: center; min-height: 74px; padding: 10px 10px 16px;
  border-radius: 9px; overflow: hidden; align-self: center;
  background:
    radial-gradient(130% 100% at 50% 0%, rgba(95,208,255,.12), rgba(255,255,255,.02) 62%),
    rgba(4,12,20,.55);
  border: 1px solid rgba(255,255,255,.08);
  box-shadow: inset 0 0 20px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.05);
}
.jr-plate.got .jr-vit { border-color: color-mix(in srgb, var(--z) 40%, transparent); box-shadow: inset 0 0 22px rgba(0,0,0,.5), 0 0 14px color-mix(in srgb, var(--z) 16%, transparent); }
.jr-fish { width: 100%; max-width: 104px; height: auto; display: block; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
.jr-lam { position: absolute; left: 7px; bottom: 4px; font-size: 8.5px; letter-spacing: .14em; color: #6d8391; text-transform: uppercase; }
.jr-q { font-family: var(--serif); font-size: 17px; font-weight: 700; fill: #7d949f; }
.jr-plate .jr-last { position: absolute; right: 6px; top: 6px; font-style: normal; font-size: 8.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--ink-0); background: var(--gold); border-radius: 20px; padding: 1px 6px; }

/* Columna de información */
.jr-pinfo { display: grid; gap: 6px; align-content: start; min-width: 0; }
.jr-phead { display: flex; align-items: baseline; gap: 8px; }
.jr-name { font-family: var(--serif); font-size: 15.5px; font-weight: 800; letter-spacing: .01em; }
.jr-plate.open .jr-name { font-size: 19px; }
.jr-rar { --c: #9fb6c2; margin-left: auto; flex: none; font-size: 9px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--c); border: 1px solid var(--c); border-radius: 20px; padding: 1px 6px; }
.jr-tags { display: flex; flex-wrap: wrap; gap: 5px; }
.jr-tag { --c: var(--sea); font-size: 10px; color: var(--c); border: 1px solid color-mix(in srgb, var(--c) 45%, transparent); background: color-mix(in srgb, var(--c) 12%, transparent); border-radius: 6px; padding: 2px 7px; }
.jr-tag-now { font-weight: 800; }
.jr-baits { font-size: 13px; letter-spacing: .12em; }
.jr-rec { font-size: 11px; color: #8fa8b5; }
.jr-rec-ok { color: var(--sea); font-weight: 700; }
.jr-rec-no { color: #8fa8b5; }
.jr-soon-tag { color: var(--violet); font-weight: 700; }
.jr-hint { font-size: 9px; letter-spacing: .12em; text-transform: uppercase; color: #6d8391; }
.jr-plate.open .jr-hint { display: none; }

/* Ficha abierta */
.jr-more { display: grid; gap: 6px; margin-top: 8px; padding-top: 10px; border-top: 1px dashed rgba(216,176,106,.32); }
.jr-note { font-family: var(--serif); font-size: 12.5px; font-style: italic; color: #c8dde4; line-height: 1.55; }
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
.jr-card-head h3 { margin: 0; font-family: var(--serif); font-size: 15px; letter-spacing: .02em; }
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

/* ---------- Tienda del farero (mismo lenguaje de latón y mar que la Guía y el Cuaderno) ---------- */
#shop {
  top: 50%; left: 50%; transform: translate(-50%, -50%);
  width: min(610px, 94vw); max-height: 89dvh; z-index: 30;
  display: none; flex-direction: column; overflow: hidden;
  border: 1px solid rgba(216, 176, 106, .42); border-radius: 16px;
  background:
    radial-gradient(120% 75% at 10% 0%, rgba(216, 176, 106, .11), transparent 56%),
    radial-gradient(100% 70% at 92% 100%, rgba(62, 230, 168, .08), transparent 58%),
    linear-gradient(180deg, #0c1c2c, #071320);
  box-shadow: 0 42px 115px rgba(0, 0, 0, .74), inset 0 1px 0 rgba(255, 245, 214, .07);
}
#shop.on { display: flex; }

.modal-head { padding: 16px 56px 14px 20px; border-bottom: 1px solid rgba(216, 176, 106, .34); position: relative; }
#shop-head {
  background:
    repeating-linear-gradient(135deg, rgba(255, 255, 255, .014) 0 3px, transparent 3px 7px),
    linear-gradient(100deg, rgba(216, 176, 106, .16), rgba(95, 208, 255, .07) 54%, rgba(62, 230, 168, .1));
}
.modal-head h2 {
  margin: 0; font-size: clamp(17px, 2.8vw, 22px); font-weight: 800; letter-spacing: .04em;
  background: linear-gradient(100deg, #fff6dd, #d8b06a 46%, #f3c874);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
#shop-coins {
  display: inline-flex; align-items: center; gap: 6px;
  margin-top: 7px; padding: 3px 10px; border-radius: 999px;
  font-size: 13.5px; font-weight: 800; color: #f6cb78;
  background: rgba(216, 176, 106, .12); border: 1px solid rgba(216, 176, 106, .34);
  font-variant-numeric: tabular-nums;
}
.modal-close { position: absolute; top: 13px; right: 13px; border-color: rgba(216, 176, 106, .36); }
.modal-body { overflow-y: auto; padding: 16px 20px 20px; }

/* ---------- Secciones de tienda ---------- */
.shop-sec { margin-bottom: 18px; }
.shop-sec h3 {
  display: flex; align-items: baseline; justify-content: space-between; gap: 10px;
  margin: 0 0 10px; padding-bottom: 6px;
  border-bottom: 1px solid rgba(216, 176, 106, .24);
  font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: #d8b06a;
}
.shop-sec h3 small {
  letter-spacing: .04em; text-transform: none; font-size: 11px;
  color: var(--muted); font-weight: 500;
}

.up-card {
  background: rgba(255, 255, 255, .03);
  border: 1px solid rgba(255, 255, 255, .09);
  border-radius: 12px; padding: 12px 14px; margin-bottom: 9px;
  transition: border-color .16s ease, background .16s ease;
}
.up-card[data-zone="orilla"]:not(.locked):hover { border-color: rgba(62, 230, 168, .38); }
.up-card[data-zone="mar"]:not(.locked):hover { border-color: rgba(95, 208, 255, .42); }
.up-card[data-zone="abismo"]:not(.locked):hover { border-color: rgba(224, 95, 208, .46); }
.up-card.maxed { border-color: rgba(216, 176, 106, .34); background: rgba(216, 176, 106, .045); }
.up-card.locked { opacity: .66; }

.up-top { display: flex; align-items: center; gap: 12px; }
.up-icon {
  width: 40px; height: 40px; flex: none; display: grid; place-items: center;
  font-size: 21px; border-radius: 10px;
  background: rgba(255, 255, 255, .045); border: 1px solid rgba(216, 176, 106, .2);
}
.up-txt { flex: 1; min-width: 0; }
.up-name { font-size: 14px; font-weight: 700; display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.up-lvl {
  font-size: 10px; font-weight: 700; color: #c7b48d;
  font-variant-numeric: tabular-nums; letter-spacing: .04em;
}
.up-stat { font-size: 11.5px; color: #9ad8f0; margin-top: 2px; }
.up-zone { font-size: 9.5px; font-weight: 800; letter-spacing: .06em; border-radius: 12px; padding: 2px 8px; }
.up-zone.orilla { color: var(--sea); border: 1px solid rgba(62, 230, 168, .42); background: rgba(62, 230, 168, .08); }
.up-zone.mar { color: var(--info); border: 1px solid rgba(95, 208, 255, .42); background: rgba(95, 208, 255, .08); }
.up-zone.abismo { color: var(--magenta); border: 1px solid rgba(224, 95, 208, .45); background: rgba(224, 95, 208, .10); }
.up-zone.max { color: #f6cb78; border: 1px solid rgba(216, 176, 106, .48); background: rgba(216, 176, 106, .12); }

/* 8 pips: verdes los de orilla (1-3), cian los de mar (4-6), magenta los del abismo (7-8) */
.pips { display: flex; gap: 4px; flex: none; padding: 4px 7px; border-radius: 999px; background: rgba(0, 0, 0, .24); }
.pips i { width: 8px; height: 8px; border-radius: 50%; background: rgba(255, 255, 255, .13); }
.pips i.on.pip-orilla { background: var(--sea); box-shadow: 0 0 8px var(--sea); }
.pips i.on.pip-mar { background: var(--info); box-shadow: 0 0 8px var(--info); }
.pips i.on.pip-abismo { background: var(--magenta); box-shadow: 0 0 8px var(--magenta); }

.up-next { margin-top: 9px; font-size: 11.5px; color: var(--muted); }
.up-next b { color: var(--ink); }
.up-next.maxed { color: #f6cb78; font-weight: 700; letter-spacing: .04em; }

.buy {
  margin-top: 9px; width: 100%; cursor: pointer; font: inherit; font-size: 12.5px; font-weight: 800;
  letter-spacing: .02em; color: #05130f; border: 0; border-radius: 9px; padding: 9px 12px;
  background: linear-gradient(100deg, #3ee6a8, #5fd0ff 72%, #d8b06a);
  box-shadow: 0 4px 16px rgba(62, 230, 168, .18);
  transition: filter .15s, transform .1s, box-shadow .15s;
}
.buy:hover:not(:disabled) { filter: brightness(1.08); box-shadow: 0 6px 20px rgba(62, 230, 168, .3); }
.buy:active:not(:disabled) { transform: translateY(1px); }
.buy:disabled {
  background: rgba(255, 255, 255, .07); color: var(--muted);
  box-shadow: none; cursor: not-allowed;
}

.bait-list { display: grid; gap: 7px; }
.bait-row {
  display: flex; align-items: center; gap: 11px; width: 100%; text-align: left;
  background: rgba(255, 255, 255, .03); border: 1px solid rgba(255, 255, 255, .09);
  border-radius: 10px; padding: 9px 12px; cursor: pointer; font: inherit; color: var(--ink);
  transition: border-color .15s, background .15s, transform .1s;
}
.bait-row:hover:not(:disabled) { border-color: rgba(216, 176, 106, .45); background: rgba(255, 255, 255, .055); }
.bait-row:active:not(:disabled) { transform: translateY(1px); }
.bait-row.active {
  border-color: rgba(62, 230, 168, .72);
  background: linear-gradient(95deg, rgba(62, 230, 168, .14), rgba(95, 208, 255, .06));
  box-shadow: 0 0 18px rgba(62, 230, 168, .12);
}
.bait-row.locked { opacity: .48; cursor: not-allowed; }
.b-icon { font-size: 20px; flex: none; }
.b-txt { flex: 1; min-width: 0; }
.b-name { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13px; font-weight: 700; }
.b-name em { color: var(--gold); font-style: normal; font-size: 11px; }
.b-name em.b-abyss { color: var(--magenta); }
.b-use {
  font-size: 9.5px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase;
  color: #04120c; background: var(--sea); border-radius: 999px; padding: 2px 7px;
}
.b-desc { display: block; font-size: 11px; color: var(--muted); margin-top: 2px; line-height: 1.38; }
.b-rigs { flex: none; font-size: 14px; letter-spacing: .12em; }
.b-cost { flex: none; min-width: 48px; text-align: right; font-size: 12px; font-weight: 700; color: #f3c874; font-variant-numeric: tabular-nums; }

.zone-list {
  background: rgba(255, 255, 255, .025);
  border: 1px solid rgba(255, 255, 255, .08); border-radius: 11px; overflow: hidden;
}
.zone-row {
  display: flex; align-items: center; gap: 10px; font-size: 12.5px;
  padding: 9px 12px; border-bottom: 1px solid rgba(255, 255, 255, .05);
}
.zone-row:last-child { border-bottom: 0; }
.zone-row.locked { opacity: .62; }
.z-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; }
.z-name { flex: none; font-weight: 700; }
.z-range { flex: 1; color: var(--muted); font-size: 11.5px; }
.z-lock { flex: none; min-width: 112px; text-align: right; font-size: 11.5px; font-weight: 600; color: var(--sea); font-variant-numeric: tabular-nums; }
.zone-row.locked .z-lock { color: var(--muted); }
.shop-foot {
  margin: 6px 0 2px; padding-top: 10px;
  border-top: 1px solid rgba(216, 176, 106, .16);
  font-size: 11.5px; color: var(--muted); font-style: italic;
  text-align: center; line-height: 1.5;
}

/* ---------- Final ---------- */
#ending {
  position: fixed; inset: 0; z-index: 50; display: none;
  align-items: center; justify-content: center; padding: 20px;
  background:
    radial-gradient(120% 80% at 50% 0%, rgba(216, 176, 106, .18), transparent 60%),
    radial-gradient(100% 70% at 20% 100%, rgba(62, 230, 168, .12), transparent 60%),
    rgba(4, 9, 16, .88);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}
#ending.on { display: flex; }
.end-card {
  width: min(620px, 100%); max-height: 92dvh; overflow-y: auto;
  background:
    radial-gradient(120% 70% at 50% 0%, rgba(216, 176, 106, .12), transparent 55%),
    linear-gradient(180deg, #0e1e30, #07121e);
  border: 1px solid rgba(216, 176, 106, .58); border-radius: 20px;
  box-shadow: 0 42px 110px rgba(0, 0, 0, .76), inset 0 1px 0 rgba(255, 245, 214, .12);
  text-align: center; animation: endrise .7s cubic-bezier(.2, .8, .2, 1) both;
}
@keyframes endrise { from { opacity: 0; transform: translateY(24px) scale(.98); } to { opacity: 1; transform: none; } }
.end-ribbon { height: 4px; background: linear-gradient(90deg, var(--sea), var(--info) 30%, #d8b06a 65%, var(--gold)); }
.end-inner { padding: 26px 26px 22px; }
.end-eyebrow { font-size: 10px; letter-spacing: .28em; text-transform: uppercase; color: #d8b06a; }
.end-title {
  margin: 8px 0 0; font-size: clamp(28px, 6vw, 42px); font-weight: 800; letter-spacing: .02em;
  background: linear-gradient(100deg, #fff6dd, #d8b06a 44%, var(--gold));
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
#ending-body { margin-top: 6px; }
.rey-art { width: min(260px, 70%); height: auto; margin: 10px auto 4px; display: block; filter: drop-shadow(0 0 26px rgba(255, 213, 74, .4)); }
.end-story { margin: 8px 0 0; font-size: 13px; color: #c6dbe2; line-height: 1.6; }
.end-story b { color: var(--gold); }
.end-rey { margin: 14px 0 0; display: flex; flex-direction: column; gap: 2px; }
.end-rey-name { font-size: 15px; font-weight: 800; color: var(--gold); letter-spacing: .04em; }
.end-rey-size { font-size: 12.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
.end-grid { margin: 16px 0 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; text-align: left; }
.end-cell { background: rgba(255, 255, 255, .04); border: 1px solid rgba(216, 176, 106, .22); border-radius: 10px; padding: 10px 12px; }
.end-cell span { display: block; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; color: var(--muted); }
.end-cell b { display: block; margin-top: 2px; font-size: 15px; font-variant-numeric: tabular-nums; }
.end-btns { margin: 18px 0 0; display: grid; gap: 9px; }
.end-btn {
  font: inherit; font-size: 13.5px; font-weight: 700; cursor: pointer;
  border-radius: 11px; padding: 12px 16px; border: 1px solid rgba(216, 176, 106, .34);
  background: rgba(16, 30, 46, .88); color: var(--ink);
  transition: transform .12s, filter .18s, border-color .18s;
}
.end-btn:hover { transform: translateY(-1px); filter: brightness(1.1); border-color: rgba(216, 176, 106, .6); }
.end-btn.primary { color: #05130f; border: 0; background: linear-gradient(100deg, var(--sea), var(--info) 58%, #d8b06a); }
.end-btn.warn { border-color: rgba(255, 107, 94, .7); color: #ff8c80; background: rgba(255, 107, 94, .1); }
.end-foot { margin: 14px 0 0; font-size: 11px; color: #7d949f; line-height: 1.5; }

/* ---------- Scrollbars (armonizados con la Guía) ---------- */
.modal-body, .end-card { scrollbar-width: thin; scrollbar-color: #d8b06a rgba(255, 255, 255, .05); }
.modal-body::-webkit-scrollbar, .end-card::-webkit-scrollbar { width: 10px; }
.modal-body::-webkit-scrollbar-track, .end-card::-webkit-scrollbar-track { background: rgba(255, 255, 255, .04); border-radius: 10px; }
.modal-body::-webkit-scrollbar-thumb, .end-card::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, #d8b06a, #3ee6a8 60%, #5fd0ff);
}
.modal-body::-webkit-scrollbar-thumb:hover, .end-card::-webkit-scrollbar-thumb:hover {
  background-image: linear-gradient(180deg, #f0cf94, #7dffc4 60%, #9fe8ff);
}

/* ---------- Aviso flotante ---------- */
#toast {
  position: fixed; z-index: 60; top: 68px; left: 50%; transform: translate(-50%, -10px);
  background: linear-gradient(180deg, rgba(14, 28, 44, .95), rgba(7, 15, 25, .96));
  border: 1px solid rgba(216, 176, 106, .42);
  border-left: 3px solid var(--sea);
  color: var(--ink);
  padding: 9px 18px; border-radius: 10px; font-size: 13px; font-weight: 500;
  max-width: 90vw; text-align: center;
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: 0 14px 38px rgba(0, 0, 0, .52), inset 0 1px 0 rgba(255, 245, 214, .08);
  opacity: 0; pointer-events: none; transition: opacity .22s ease, transform .22s cubic-bezier(.2, .8, .2, 1);
}
#toast.show { opacity: 1; transform: translate(-50%, 0); }
#toast.warn { border-color: rgba(255, 179, 71, .52); border-left-color: var(--amber); }
#toast.bad { border-color: rgba(255, 107, 94, .55); border-left-color: var(--coral); }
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
