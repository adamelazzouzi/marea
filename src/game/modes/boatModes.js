import { WORLD, WINDOWS, inWindow } from '../../config.js';
import { WALK_HINT, isCaveOpen, setStage } from '../story.js';

export const sailHint = (abyssUnlocked, caveOpen = false) => caveOpen
  ? 'W/S remar · A/D girar · Tab destino (La Cueva) · L lámpara · E pescar o bajar'
  : abyssUnlocked
    ? 'W/S remar · A/D girar · Tab destino · L lámpara · E pescar o bajar'
    : 'W/S remar · A/D girar · sigue las linternas · L lámpara · E pescar o bajar';

// ---------- Sentarse, levantarse, navegar, mirador y dormir ----------
export function createBoatAndRestModes(app, { guardTutorial, syncCaveState }) {
  function sitDown() {
    if (!guardTutorial('chair')) return;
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
        if (!app.firstSitDone && !app.tutorial?.active) {
          app.firstSitDone = true;
          app.ui.toast('Coges la caña al sentarte. E para levantarte.', 'warn');
        }
        app.tutorial?.onSit();
      },
    });
  }

  function standUp() {
    if (app.mode !== 'fish' || app.fishing.state !== 'idle') return;
    if (!guardTutorial('stand')) return;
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
        app.tutorial?.onStand();
      },
    });
  }

  function boardBoat() {
    if (app.mode !== 'walk' || !app.game.boatUnlocked) return;
    if (!guardTutorial('board')) return;
    app.mode = 'board';
    app.player.unlock();
    app.ui.setMode('cine');
    app.audio.play('sit');
    app.boat.setAbyssUnlocked?.(app.game.abyssUnlocked);
    app.boat.setMotorUnlocked?.(app.game.motorUnlocked);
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
        app.ui.setHint(sailHint(app.game.abyssUnlocked, isCaveOpen(app.game)), 'normal');
        app.syncHud();
        app.saveNow();
        if (!app.firstSailDone && !app.tutorial?.active) {
          app.firstSailDone = true;
          app.ui.toast('Puedes explorar el mar abierto o visitar el muelle del farero (Tab).', 'warn');
        }
        app.tutorial?.onBoard();
      },
    });
  }

  function disembarkBoat() {
    if (app.mode !== 'sail' || !app.boat.nearMooring()) return;
    if (!guardTutorial('disembark')) return;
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
        app.tutorial?.onDisembark();
      },
    });
  }

  function sitBoat() {
    const caveOpen = isCaveOpen(app.game);
    const inCave = caveOpen && !!app.boat.nearCave?.();
    const inAbyss = app.game.abyssUnlocked && !!app.boat.nearAbyss?.();
    const inSea = app.boat.nearCircle();
    if (app.mode !== 'sail' || (!inCave && !inAbyss && !inSea)) return;
    if (!guardTutorial('sitBoat')) return;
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
    if (!guardTutorial('standBoat')) return;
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
        app.ui.setHint(sailHint(app.game.abyssUnlocked, isCaveOpen(app.game)), 'normal');
        app.syncHud();
        app.saveNow();
      },
    });
  }

  function unlockKeeperAfterRest(msg) {
    if (app.game.stage !== 'pending_rest') return;
    setStage(app.game, 'keeper_talk');
    app.keeper?.setAtPier(true);
    app.audio.play('unlock');
    app.ui.notice(msg);
  }

  function sleepBed() {
    if (app.mode !== 'walk') return;
    if (app.tutorial?.active) {
      if (app.tutorial.currentStepId !== 'sleep') {
        app.audio.play('deny');
        app.ui.toast('Completa primero el paso actual del tutorial', 'bad');
        return;
      }
      app.audio.play('sleep');
      app.tutorial.onSleep();
      return;
    }
    if (!inWindow(app.daynight.hour, WINDOWS.noche)) {
      app.audio.play('deny');
      app.ui.toast('Solo se duerme de noche · de 20:30 a 05:00', 'bad');
      return;
    }
    app.mode = 'sleep';
    app.player.unlock();
    app.ui.setMode('cine');
    app.cinema.fade({
      onBlack: () => {
        app.game.day++;
        app.daynight.setHour(WORLD.dawn);
        app.audio.play('sleep');
      },
      onDone: () => {
        app.mode = 'walk';
        app.ui.setMode('walk');
        app.ui.setResume(true);
        app.syncHud();
        app.saveNow();
        app.ui.toast(`Has dormido hasta el amanecer · Día ${app.game.day}`, 'warn');
        unlockKeeperAfterRest('🏮 ¡Has descansado en la choza! Tomás el farero ha llegado al muelle con su barco');
      },
    });
  }

  function sitMirador() {
    if (app.mode !== 'walk') return;
    if (!guardTutorial('mirador')) return;
    const h = app.daynight.hour;
    const isDay = h >= WORLD.dawn - 0.5 && h < 17.5;
    if (!isDay) {
      app.audio.play('deny');
      app.ui.toast('Vuelve durante el día para esperar al atardecer en el mirador', 'warn');
      return;
    }
    const m = WORLD.mirador;
    app.mode = 'mirador';
    app.player.unlock();
    app.ui.setMode('cine');
    app.audio.play('sit');
    app.cinema.move({
      pos: { x: m.x, y: m.seatY, z: m.z },
      yaw: m.yaw,
      pitch: -0.04,
      dur: 1.7,
      lift: 0.16,
      onDone: () => {
        app.cinema.fade({
          onBlack: () => {
            app.daynight.setHour(m.sunset);
            app.audio.play('bell');
          },
          onDone: () => {
            app.ui.toast('🌇 Esperas en el mirador hasta el atardecer', 'warn');
            const standY = app.island.groundAt(m.standX, m.standZ) + WORLD.eye;
            app.cinema.move({
              pos: { x: m.standX, y: standY, z: m.standZ },
              yaw: m.yaw,
              pitch: -0.03,
              dur: 2.2,
              lift: 0.12,
              onDone: () => {
                app.mode = 'walk';
                app.player.setPose(m.standX, app.island.groundAt(m.standX, m.standZ), m.standZ, m.yaw, -0.03);
                app.ui.setMode('walk');
                app.ui.setHint(WALK_HINT, 'walk');
                app.syncHud();
                app.ui.setResume(true);
                app.saveNow();
                app.tutorial?.onMirador();
                unlockKeeperAfterRest('🏮 ¡Has contemplado el atardecer en el mirador! Tomás el farero ha llegado al muelle con su barco');
              },
            });
          },
        });
      },
    });
  }

  return { sitDown, standUp, boardBoat, disembarkBoat, sitBoat, standBoat, sleepBed, sitMirador };
}
