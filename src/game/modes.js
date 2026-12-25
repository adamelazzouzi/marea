import { WORLD, WINDOWS, inWindow } from '../config.js';

const WALK_HINT = 'WASD moverte · Shift correr · E interactuar · G guía · L lámpara · Esc cursor · M menú';
const sailHint = (abyssUnlocked, caveOpen = false) => caveOpen
  ? 'W/S remar · A/D girar · Tab destino (La Cueva) · L lámpara · E pescar o bajar'
  : abyssUnlocked
    ? 'W/S remar · A/D girar · Tab destino · L lámpara · E pescar o bajar'
    : 'W/S remar · A/D girar · sigue las linternas · L lámpara · E pescar o bajar';

// ---------- Sentarse, levantarse, navegar y dormir ----------
export function createModes(app) {
  function syncCaveState() {
    app.boat.setCaveState?.(app.game.allDone, app.game.completed);
    app.life.setCaveState?.(app.game.allDone, app.game.completed);
  }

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
    syncCaveState();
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
        app.ui.setHint(sailHint(app.game.abyssUnlocked, app.game.allDone && !app.game.completed), 'normal');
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

  // Fondear: detecta si estás en La Cueva ('cave'), El Abismo ('abyss') o Mar Abierto ('boat')
  function sitBoat() {
    const caveOpen = app.game.allDone && !app.game.completed;
    const inCave = caveOpen && !!app.boat.nearCave?.();
    const inAbyss = app.game.abyssUnlocked && !!app.boat.nearAbyss?.();
    const inSea = app.boat.nearCircle();
    if (app.mode !== 'sail' || (!inCave && !inAbyss && !inSea)) return;
    const target = inCave ? 'cave' : inAbyss ? 'abyss' : 'boat';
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
          target === 'cave'
            ? 'La Cueva del Rey · Aquí solo aguarda un pez (prepara tu señuelo)'
            : target === 'abyss'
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
        app.ui.setHint(sailHint(app.game.abyssUnlocked, app.game.allDone && !app.game.completed), 'normal');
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

  return { sitDown, standUp, boardBoat, disembarkBoat, sitBoat, standBoat, sleepBed, syncCaveState };
}