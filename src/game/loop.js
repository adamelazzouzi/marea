import * as THREE from 'three';
import { TIME, WORLD, CINE_MODES } from '../config.js';
import { SAVE_EVERY } from '../save.js';

// ---------- Bucle principal ----------
export function startLoop(app) {
  const timer = new THREE.Timer();
  let t = 0;
  let gullTimer = 6 + Math.random() * 8;
  let ambTimer = 0;
  let saveTimer = 0;
  const vistaTarget = new THREE.Vector3();

  function scheduleNext() {
    if (app.stage.isSoftwareGl) app.stage.afterDraw(loop);
    else requestAnimationFrame(loop);
  }

  function loop() {
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    t += dt;
    const introActive = !!app.intro?.active;
    const outroActive = !!app.outro?.active;
    const sharkActive = !!app.shark?.active;
    const cineActive = introActive || outroActive || sharkActive;
    const cineMode = CINE_MODES.has(app.mode) || cineActive;
    const frozen = !app.started || app.overlaysOpen() || cineMode;
    app.daynight.speed = frozen ? 0 : TIME.speeds.normal;
    app.daynight.update(dt);
    if (outroActive) app.outro.update(dt);
    else if (!introActive && !sharkActive && app.cinema.busy) app.cinema.update(dt);

    if (!frozen) {
      app.game.playtime += dt;
      if (app.mode === 'walk') app.player.update(dt);
      else if (app.mode === 'fish') app.fishing.update(dt, t);
      saveTimer += dt;
      if (saveTimer >= SAVE_EVERY) { saveTimer = 0; app.saveNow(); }
    }

    app.boat.update(dt, t, frozen ? 'idle' : app.mode, app.daynight.night, app.stage.parts.lampLevel.value);

    // La vista cenital del señuelo mueve la cámara: no la pisamos
    if (!cineActive && !app.cinema.busy && (app.mode === 'sail' || (app.mode === 'fish' && (app.spot === 'boat' || app.spot === 'abyss' || app.spot === 'cave')))) {
      if (!app.fishing.cameraOverride) {
        const p = app.boat.seatPose();
        app.stage.camera.position.set(p.x, p.y, p.z);
        if (app.mode === 'sail') {
          app.stage.camera.rotation.set(p.pitch, p.yaw, app.boat.roll * 0.35);
        }
      }
    }

    if (!app.started && !cineActive) {
      if (app.game.completed) {
        // Panorámica elevada serena para la pantalla de inicio Post-Game
        app.stage.camera.position.set(12 + Math.sin(t * 0.08) * 1.4, 7.6 + Math.sin(t * 0.05) * 0.25, 22);
        vistaTarget.set(0, 1.5, -24);
      } else {
        app.stage.camera.position.set(6 + Math.sin(t * 0.1) * 0.6, 3.2, 15.5);
        vistaTarget.set(0, 1.2, -20);
      }
      app.stage.camera.lookAt(vistaTarget);
    }

    // La intro y la pesadilla del tiburón actualizan después de boat.update para mandar sobre cámara
    if (introActive) app.intro.update(dt);
    if (sharkActive) app.shark.update(dt, t);
    else if (app.shark?.updateProwl) {
      const canProwl = app.started && app.mode === 'sail' && !frozen && !cineActive;
      app.shark.updateProwl(
        dt, t,
        canProwl ? (app.boat.sharkDanger ?? 0) : 0,
        app.boat.sharkDir,
        app.boat.pose()
      );
    }

    // Transición suave de atmósfera y sonido al cruzar el Gran Arco hacia El Abismo
    const camZ = app.stage.camera.position.z;
    const abyssMix = introActive
      ? (app.intro.abyssMix ?? 0)
      : ((app.started || outroActive) ? 1 - THREE.MathUtils.smoothstep(camZ, -128, -88) : 0);
    app.daynight.setAbyss(outroActive ? abyssMix * 0.72 : abyssMix);

    const tutAllow = app.tutAllow;

    // ---------- Avisos de interacción ----------
    if (app.started && !app.overlaysOpen() && !app.cinema.busy && !cineActive) {
      if (app.mode === 'walk') {
        const p = app.player.pose();
        const node = app.gathering?.nearest(p.x, p.z);
        if (app.game.boatQuest === 'gather' && !app.cinema.busy) {
          if (node) app.tools?.setTool(node.kind === 'tree' ? 'axe' : 'pick');
          else app.tools?.stowAfterSwing?.();
        }
        if (node && tutAllow('gather')) {
          app.ui.setPrompt(node.kind === 'tree'
            ? `Talar árbol (${app.game.treesChopped}/5)`
            : `Picar piedra (${app.game.rocksMined}/4)`);
        } else if (app.keeper?.nearKeeperPier(p) && tutAllow('pierKeeper')) {
          app.ui.setPrompt('Hablar con Tomás el farero');
        } else if (Math.hypot(p.x - WORLD.chair.x, p.z - WORLD.chair.z) < WORLD.chair.r && tutAllow('chair')) {
          app.ui.setPrompt('Sentarte a pescar · La Orilla');
        } else if (Math.hypot(p.x - WORLD.bed.x, p.z - WORLD.bed.z) < WORLD.bed.r && tutAllow('sleep')) {
          app.ui.setPrompt('Dormir hasta el amanecer');
        } else if (Math.hypot(p.x - WORLD.mirador.x, p.z - WORLD.mirador.z) < WORLD.mirador.r && tutAllow('mirador')) {
          const isDay = app.daynight.hour >= WORLD.dawn - 0.5 && app.daynight.hour < 17.5;
          app.ui.setPrompt(isDay ? 'Mirador · esperar al atardecer' : 'Mirador · ya está atardeciendo');
        } else if (app.boat.nearMooringFrom(p) && tutAllow('board')) {
          app.ui.setPrompt(app.game.boatUnlocked ? 'Subir a la barca' : 'Barca · habla con el farero');
        } else app.ui.setPrompt(null);
      } else if (app.mode === 'sail') {
        if (app.game.stage === 'totem' && app.boat.nearCavePool?.()) {
          app.ui.setPrompt('Tirar el tótem al agua · La Cueva del Rey');
        } else if (app.boat.nearCave?.() && tutAllow('sitBoat')) {
          app.ui.setPrompt('Pescar aquí · La Cueva del Rey');
        } else if ((app.game.stage === 'abyss' || app.game.stage === 'abyss_done') && app.boat.nearCavePool?.()) {
          app.ui.setPrompt('Aguas quietas · La Cueva del Rey');
        } else if (app.boat.nearAbyss?.() && tutAllow('sitBoat')) {
          app.ui.setPrompt('Pescar aquí · El Abismo');
        } else if (app.boat.nearCircle() && tutAllow('sitBoat')) {
          app.ui.setPrompt('Pescar aquí · Mar Abierto');
        } else if (app.boat.nearLighthouse?.() && tutAllow('lighthouse')) {
          app.ui.setPrompt('Hablar con Tomás el farero');
        } else if (app.boat.nearMooring() && tutAllow('disembark')) {
          app.ui.setPrompt('Bajar al muelle');
        } else app.ui.setPrompt(null);
      } else if (app.mode === 'fish') {
        const standKey = (app.spot === 'boat' || app.spot === 'abyss' || app.spot === 'cave') ? 'standBoat' : 'stand';
        app.ui.setPrompt(app.fishing.state === 'idle' && tutAllow(standKey)
          ? (standKey === 'standBoat' ? 'Dejar de pescar · volver al timón' : 'Levantarte de la silla')
          : null);
      }
    } else if (!app.cinema.busy) {
      app.ui.setPrompt(null);
    }

    app.ui.setResume(app.started && app.mode === 'walk' && !app.player.locked
      && !app.overlaysOpen() && !app.cinema.busy && !cineActive);

    // ---------- HUD de navegación ----------
    if (app.mode === 'sail' && app.started && !app.overlaysOpen() && !cineActive) {
      const nav = app.boat.navInfo?.() ?? {
        target: 'sea',
        label: '🌊 Mar Abierto',
        dist: app.boat.distToCircle(),
        bearing: app.boat.bearingToCircle(),
      };
      const totemAtPool = app.game.stage === 'totem' && app.boat.nearCavePool?.();
      const quietAtPool = (app.game.stage === 'abyss' || app.game.stage === 'abyss_done') && app.boat.nearCavePool?.();
      const curHint = app.boat.inCurrent
        ? (app.boat.currentAlign > 0.25
          ? '💨 A favor de la corriente · avanzas más rápido'
          : app.boat.currentAlign < -0.2
            ? (app.game.motorUnlocked
              ? '🌊 En contra de la corriente · el motor tira fuerte'
              : '⚠ ¡En contra de la corriente! Habla con el farero')
            : '🌊 Corriente lateral fuerte')
        : null;
      const finHint = (app.boat.sharkDanger ?? 0) > 0.28 ? '⚠ Aleta merodeando · da la vuelta' : null;
      app.ui.setSail({
        target: nav.target,
        label: nav.label,
        canSwitch: !!(app.game.abyssUnlocked || app.game.motorUnlocked || app.game.allDone) && tutAllow('tabTarget'),
        speed: app.boat.speed,
        circle: nav.dist,
        pier: app.boat.distToPier(),
        bearing: nav.bearing,
        hint: totemAtPool ? 'E · Tirar el tótem al agua'
          : app.boat.nearCave?.() && tutAllow('sitBoat') ? 'E · Pescar · La Cueva del Rey'
            : quietAtPool ? 'Aguas quietas · nada pica aún'
              : app.boat.nearAbyss?.() && tutAllow('sitBoat') ? 'E · Pescar · El Abismo'
                : app.boat.nearCircle() && tutAllow('sitBoat') ? 'E · Pescar · Mar Abierto'
                  : app.boat.nearLighthouse?.() && tutAllow('lighthouse') ? 'E · Hablar con Tomás'
                    : app.boat.nearMooring() && tutAllow('disembark') ? 'E · Bajar al muelle'
                      : finHint
                        ?? curHint
                        ?? (app.boat.bumped ? '⚠ Cuidado con las rocas'
                          : app.tutorial?.active ? 'W/S remar · A/D girar' : 'Tab destino · L foco'),
      });
    } else {
      app.ui.setSail(null);
    }

    app.island.setRodTaken(app.mode === 'fish');
    app.island.setBeacon(app.mode === 'walk' && app.started && !cineActive && tutAllow('chair'));
    app.stage.update(dt, t);
    app.water.update(t, app.boat.x, app.boat.z, app.boat.heading, app.boat.speed);
    app.life.update(dt, t, app.fishing.lure);
    app.wildlife.update(dt, t, app.daynight.night);
    app.particles.update(dt);
    app.island.update(t, app.daynight.night, app.stage.parts.lampLevel.value);
    app.keeper?.update(dt, t, app.daynight.night, app.mode === 'sail', app.game.motorUnlocked, app.boat.speed);
    app.tools?.update(dt, t);
    app.gathering?.update(dt, t);
    app.tutorial?.update();
    app.lamp?.update(dt, t, app.daynight.night);
    app.audio.update(dt, t);
    app.music.update(dt);
    app.ui.setTime(app.daynight.hour, app.game.day, app.daynight.night);
    ambTimer += dt;
    if (ambTimer >= 0.5) {
      ambTimer = 0;
      app.audio.setNight(app.daynight.night);
      app.audio.setAbyss(outroActive ? abyssMix * 0.72 : abyssMix);
      const inCave = app.boat.caveEnterable && (app.spot === 'cave' || camZ < -225);
      app.audio.setZone?.(inCave ? 'cueva' : abyssMix > 0.45 ? 'abismo' : camZ < -22 ? 'medio' : 'orilla');
    }
    gullTimer -= dt;
    if (gullTimer <= 0) {
      gullTimer = 8 + Math.random() * 10;
      if ((app.started || cineActive) && app.daynight.night < 0.4 && abyssMix < 0.35) app.audio.gull();
    }
    app.stage.render();
    scheduleNext();
  }
  requestAnimationFrame(loop);
}