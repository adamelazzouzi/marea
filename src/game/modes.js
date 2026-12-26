import { WORLD, WINDOWS, inWindow } from '../config.js';

const WALK_HINT = 'WASD moverte · Shift correr · E interactuar · L lámpara · Esc cursor · M menú';
const sailHint = (abyssUnlocked, caveOpen = false) => caveOpen
  ? 'W/S remar · A/D girar · Tab destino (La Cueva) · L lámpara · E pescar o bajar'
  : abyssUnlocked
    ? 'W/S remar · A/D girar · Tab destino · L lámpara · E pescar o bajar'
    : 'W/S remar · A/D girar · sigue las linternas · L lámpara · E pescar o bajar';

// ---------- Sentarse, levantarse, navegar, mirador y dormir ----------
export function createModes(app) {
  const seagullTimers = [];
  function cancelSeagulls() {
    while (seagullTimers.length) clearTimeout(seagullTimers.pop());
    document.getElementById('seagull-vignette')?.classList.remove('on');
    app.keeper?.setAttackGulls(false);
  }

  function syncCaveState() {
    const unlocked = !!(app.game.caveOpened || app.game.completed || app.game.totemReceived);
    const sealed = !!(app.game.completed && !app.game.readyForOutro && app.spot !== 'cave');
    app.boat.setCaveState?.(unlocked, sealed);
    app.life.setCaveState?.(unlocked, sealed);
  }

  function guardTutorial(action) {
    if (!app.tutorial?.active || app.tutorial.allows(action)) return true;
    app.audio.play('deny');
    app.ui.toast('Completa primero el paso actual del tutorial', 'bad');
    return false;
  }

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
        app.ui.setHint(sailHint(app.game.abyssUnlocked, app.game.caveOpened && !app.game.completed), 'normal');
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
    const caveOpen = app.game.caveOpened && !app.game.completed;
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
        app.ui.setHint(sailHint(app.game.abyssUnlocked, app.game.caveOpened && !app.game.completed), 'normal');
        app.syncHud();
        app.saveNow();
      },
    });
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
        if (app.game.shoreDone && app.game.boatQuest === 'pending_rest_or_mirador') {
          app.game.boatQuest = 'talk';
          app.keeper?.setAtPier(true);
          app.audio.play('unlock');
          app.ui.notice('🏮 ¡Has descansado en la choza! Tomás el farero ha llegado al muelle con su barco');
        }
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
                if (app.game.shoreDone && app.game.boatQuest === 'pending_rest_or_mirador') {
                  app.game.boatQuest = 'talk';
                  app.keeper?.setAtPier(true);
                  app.audio.play('unlock');
                  app.ui.notice('🏮 ¡Has contemplado el atardecer en el mirador! Tomás el farero ha llegado al muelle con su barco');
                }
              },
            });
          },
        });
      },
    });
  }

  function keeperFramePose(isLighthouse) {
    const k = app.keeper?.keeperWorldPos?.() ?? (isLighthouse ? app.keeper?.lighthouseKeeperPos : WORLD.keeperPierPos);
    const baseY = isLighthouse ? 0.66 : 0.66;
    const camY = baseY + 1.24;
    const targetY = baseY + 0.72; // desplaza ligeramente a Tomás arriba para librar el cuadro de diálogo
    let cx, cz;
    if (isLighthouse) {
      // Desde el lado abierto de agua frente al muelle del faro (faro y farol quedan detrás)
      const dir = 0.42 + 0.22;
      const dist = 3.45;
      cx = k.x + Math.sin(dir) * dist;
      cz = k.z + Math.cos(dir) * dist;
    } else {
      // En el muelle principal, centrado delante de la silla (z = 9.2) y libre de barandillas
      cx = 0.52;
      cz = 8.68;
    }
    const dx = k.x - cx;
    const dz = k.z - cz;
    const horiz = Math.hypot(dx, dz) || 1;
    return {
      pos: { x: cx, y: camY, z: cz },
      yaw: Math.atan2(-dx, -dz),
      pitch: Math.atan2(targetY - camY, horiz),
    };
  }

  function finishDialogue(nextMode = 'walk') {
    document.body.classList.remove('in-dialogue');
    app.keeper?.setDialogueFocus?.(null);
    app.mode = nextMode;
    app.ui.setMode(nextMode);
    app.syncHud();
    app.saveNow();
    if (nextMode === 'walk') app.ui.setResume(true);
  }

  function openKeeperDialogue({ isLighthouse = false, lines, nextMode = 'walk', restoreCamera = true, onDone }) {
    if (app.cinema.busy || app.dialogue?.isOpen) return;
    const prevPose = !isLighthouse ? app.player.pose() : null;
    app.mode = 'dialogue';
    app.ui.setMode('cine');
    app.ui.setPrompt(null);
    app.ui.setResume(false);
    document.body.classList.add('in-dialogue');
    if (isLighthouse) app.boat.freeze(true);
    else app.player.unlock();

    const frame = keeperFramePose(isLighthouse);
    app.keeper?.setDialogueFocus?.(frame.pos);

    const exitDialogue = () => {
      if (!restoreCamera) {
        document.body.classList.remove('in-dialogue');
        app.keeper?.setDialogueFocus?.(null);
        onDone?.();
        return;
      }
      document.body.classList.remove('in-dialogue');
      app.keeper?.setDialogueFocus?.(null);
      if (isLighthouse) {
        const bp = app.boat.seatPose();
        app.cinema.move({
          pos: { x: bp.x, y: bp.y, z: bp.z },
          yaw: bp.yaw,
          pitch: bp.pitch,
          dur: 0.75,
          lift: 0.06,
          onDone: () => {
            app.boat.freeze(false);
            onDone?.();
            finishDialogue(nextMode);
          },
        });
      } else {
        const back = prevPose ?? WORLD.stand;
        app.cinema.move({
          pos: { x: back.x, y: back.y + WORLD.eye, z: back.z },
          yaw: back.yaw,
          pitch: back.pitch ?? -0.02,
          dur: 0.72,
          lift: 0.06,
          onDone: () => {
            app.player.setPose(back.x, back.y, back.z, back.yaw, back.pitch ?? -0.02);
            onDone?.();
            finishDialogue(nextMode);
          },
        });
      }
    };

    app.cinema.move({
      pos: frame.pos,
      yaw: frame.yaw,
      pitch: frame.pitch,
      dur: 0.9,
      lift: 0.08,
      onDone: () => {
        app.dialogue.show(lines, exitDialogue);
      },
    });
  }

  // ---------- Diálogo y construcción de la barca con Tomás en el muelle ----------
  function talkKeeperPier() {
    if (app.mode !== 'walk' || app.cinema.busy || app.dialogue?.isOpen) return;
    if (!guardTutorial('pierKeeper')) return;
    const g = app.game;

    if (g.boatQuest === 'talk' || (g.shoreDone && g.boatQuest === 'none')) {
      openKeeperDialogue({
        isLighthouse: false,
        nextMode: 'walk',
        lines: [
          { text: '¡Buenas, muchacho! He visto desde el faro que ya has registrado todos los peces de la orilla.' },
          { text: 'El mar abierto guarda especies mucho mayores, pero necesitarás una barca firme.' },
          { text: 'Te presto mi <b>hacha</b> y mi <b>pico</b>. Tráeme <b>5 troncos</b> y <b>4 piedras</b> de la isla y te construiré tu propia barca aquí mismo.' },
        ],
        onDone: () => {
          g.boatQuest = 'gather';
          app.gathering?.syncFromGame(g);
          app.ui.toast('🪓 Has recibido el hacha y el pico · busca los 5 árboles y 4 piedras marcados', 'warn');
          app.audio.play('unlock');
        },
      });
      return;
    }

    if (g.boatQuest === 'gather') {
      openKeeperDialogue({
        isLighthouse: false,
        nextMode: 'walk',
        lines: [
          { text: `Aún te faltan materiales: llevas <b>${g.treesChopped}/5 árboles</b> y <b>${g.rocksMined}/4 piedras</b>. Busca los anillos dorados en la isla.` },
        ],
      });
      return;
    }

    if (g.boatQuest === 'build') {
      openKeeperDialogue({
        isLighthouse: false,
        restoreCamera: false,
        lines: [
          { text: '¡Menudo trabajo! Tienes todo lo que hace falta. Me quedo el hacha y el pico y te armo la barca en un abrir y cerrar de ojos.' },
        ],
        onDone: () => {
          app.tools?.setTool(null);
          app.mode = 'buildBoat';
          app.ui.setMode('cine');
          app.cinema.fade({
            onBlack: () => {
              g.boatQuest = 'done';
              g.boatUnlocked = true;
              app.boat.setUnlocked(true);
              if (app.stage?.boat) app.stage.boat.visible = true;
              app.boat.moor();
              app.gathering?.syncFromGame(g);
              app.audio.play('unlock');
            },
            onDone: () => {
              // Showcase orbital corto de la barca recién construida
              const m = WORLD.mooring;
              app.cinema.move({
                pos: { x: m.x + 5.2, y: 2.6, z: m.z - 4.4 },
                yaw: Math.atan2(5.2, -4.4),
                pitch: -0.22,
                dur: 2.6,
                lift: 0.25,
                onDone: () => {
                  document.body.classList.add('in-dialogue');
                  app.dialogue.show([
                    { text: 'Ahí la tienes, lista para navegar. Disfruta del <b>Mar Abierto</b>… yo vuelvo al faro. Si necesitas algo, atraca en mi muelle.' },
                  ], () => {
                    app.keeper?.setAtPier(false);
                    const r = WORLD.stand;
                    app.player.setPose(r.x, r.y, r.z, r.yaw, -0.02);
                    app.ui.toast('🚤 ¡Barca desbloqueada! Ya puedes subir con E', 'warn');
                    finishDialogue('walk');
                  });
                },
              });
            },
          });
        },
      });
    }
  }

  // ---------- Diálogo con Tomás en el muelle del faro ----------
  function talkKeeperLighthouse() {
    if (app.mode !== 'sail' || app.cinema.busy || app.dialogue?.isOpen) return;
    if (!guardTutorial('lighthouse')) return;
    const g = app.game;

    if (app.tutorial?.active) {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: '¡Hola, grumete! Qué alegría ver una cara nueva por el faro.' },
          { text: 'Ahora vuelve al <b>muelle principal</b>, deja la barca y ve a dormir a la choza para empezar tu verdadera aventura.' },
        ],
        onDone: () => { app.tutorial?.onKeeperGreet(); },
      });
      return;
    }

    if (g.readyForOutro) {
      openKeeperDialogue({
        isLighthouse: true,
        restoreCamera: false,
        lines: [
          { text: '¿¡Lo conseguiste!? ¡Has pescado al <b>Rey de la Marea</b>!' },
          { text: 'Ven conmigo a la hoguera frente a tu choza… quiero ver ese atardecer contigo y brindar por una vida en el mar.' },
        ],
        onDone: () => {
          g.readyForOutro = false;
          app.boat.freeze(false);
          app.saveNow();
          app.launchOutro?.();
        },
      });
      return;
    }

    if (g.abyssDone && !g.totemReceived) {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: 'No me lo puedo creer… eres el único pescador que ha registrado todas las especies del Abismo.' },
          { text: 'Hace muchos años encontré este <b>tótem dorado con forma de pez</b>. Abre la entrada a <b>La Cueva del Rey</b>.' },
          { text: 'Yo ya era demasiado viejo para enfrentarme a él. Tómalo, acércate a la cueva del norte… y cumple la leyenda.' },
        ],
        onDone: () => {
          g.totemReceived = true;
          syncCaveState();
          app.audio.play('victory');
          app.ui.toast('✨ Has recibido el Tótem Dorado · navega hasta La Cueva del Rey', 'warn');
        },
      });
      return;
    }

    if (g.seaDone && !g.motorUnlocked) {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: '¡Has completado todo el Mar Abierto! Como te prometí, voy a instalarte un <b>motor</b> en la barca.' },
          { text: 'Con esto podrás cruzar sin problema la fuerte corriente que protege <b>El Abismo</b>.' },
        ],
        onDone: () => {
          g.motorUnlocked = true;
          g.abyssUnlocked = true;
          app.boat.setMotorUnlocked?.(true);
          app.boat.setAbyssUnlocked?.(true);
          app.keeper?.setMotorVisible(true);
          app.audio.play('unlock');
          app.ui.toast('🔧 ¡Motor instalado! El Abismo ya es accesible', 'warn');
        },
      });
      return;
    }

    if (!g.seaDone) {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: 'Buenas, marinero. ¿Notas la corriente fuerte al norte del Mar Abierto?' },
          { text: 'Si registras <b>todas las especies de Mar Abierto</b>, volverás aquí y te instalaré un <b>motor</b> para cruzarla.' },
        ],
      });
      return;
    }

    if (!g.abyssDone) {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: 'Ese motor ruge como nuevo. Explora <b>El Abismo</b> y cuando tengas todas sus especies, vuelve a verme.' },
        ],
      });
      return;
    }

    openKeeperDialogue({
      isLighthouse: true,
      nextMode: 'sail',
      lines: [
        { text: 'El mar está en calma esta noche. ¡Buena pesca!' },
      ],
    });
  }

  function harvestNode(node) {
    if (app.mode !== 'walk' || !node) return;
    if (!guardTutorial('gather')) return;
    const g = app.game;
    if (!app.gathering?.harvest(node)) return;
    app.tools?.setTool(node.kind === 'tree' ? 'axe' : 'pick');
    app.tools?.swing();
    app.audio.play(node.kind === 'tree' ? 'sit' : 'ui');
    if (node.kind === 'tree') {
      if (!Array.isArray(g.choppedIdx)) g.choppedIdx = [];
      if (!g.choppedIdx.includes(node.idx)) g.choppedIdx.push(node.idx);
      g.treesChopped = Math.min(5, g.choppedIdx.length);
      app.ui.toast(`🪓 Árbol talado (${g.treesChopped}/5)`);
    } else {
      if (!Array.isArray(g.minedIdx)) g.minedIdx = [];
      if (!g.minedIdx.includes(node.idx)) g.minedIdx.push(node.idx);
      g.rocksMined = Math.min(4, g.minedIdx.length);
      app.ui.toast(`⛏ Piedra picada (${g.rocksMined}/4)`);
    }
    if (g.treesChopped >= 5 && g.rocksMined >= 4) {
      g.boatQuest = 'build';
      app.tools?.stowAfterSwing?.();
      app.gathering?.syncFromGame(g);
      app.audio.play('unlock');
      app.ui.toast('🔨 ¡Materiales completos! Vuelve al muelle con Tomás', 'warn');
    }
    app.syncHud();
    app.saveNow();
  }

  // ---------- Ataque de gaviotas al alejarse demasiado ----------
  function triggerSeagullReturn() {
    if (app.mode !== 'sail') return;
    app.mode = 'seagulls';
    app.boat.freeze(true);
    app.ui.setMode('cine');
    cancelSeagulls();
    app.keeper?.setAttackGulls(true);
    const vig = document.getElementById('seagull-vignette');
    vig?.classList.add('on');
    app.audio.gull();
    seagullTimers.push(
      setTimeout(() => app.audio.gull(), 380),
      setTimeout(() => app.audio.gull(), 760),
      setTimeout(() => {
        seagullTimers.length = 0;
        app.cinema.fade({
          onBlack: () => {
            vig?.classList.remove('on');
            app.keeper?.setAttackGulls(false);
            app.boat.setUnlocked(!!app.game.boatUnlocked);
            if (app.stage?.boat) app.stage.boat.visible = !!app.game.boatUnlocked;
            app.boat.moor();
            app.boat.freeze(false);
          },
          onDone: () => {
            app.mode = 'walk';
            app.spot = 'chair';
            const r = WORLD.pierReturn;
            app.player.setPose(r.x, r.y, r.z, r.yaw, -0.02);
            app.ui.setMode('walk');
            app.ui.setHint(WALK_HINT, 'walk');
            app.ui.setResume(true);
            app.syncHud();
            app.ui.toast('🦅 Te has alejado demasiado · las gaviotas te devolvieron al muelle', 'bad');
            app.saveNow();
          },
        });
      }, 1550),
    );
  }

  // ---------- Cinemática de apertura de La Cueva del Rey con el tótem ----------
  function triggerCaveOpening() {
    const g = app.game;
    if (g.caveOpened || !g.totemReceived || app.mode !== 'sail') return;
    app.mode = 'openCave';
    app.boat.freeze(true);
    app.ui.setMode('cine');
    const c = WORLD.caveSpot;
    app.keeper?.showTotemAt(c.x, 3.6, c.z + 6.5, true);
    app.audio.play('bell');
    const camX = c.x - 4, camZ = c.z + 18;
    app.cinema.move({
      pos: { x: camX, y: 5.5, z: camZ },
      yaw: Math.atan2(-(c.x - camX), -((c.z + 6.5) - camZ)),
      pitch: -0.14,
      dur: 2.2,
      lift: 0.4,
      onDone: () => {
        app.cinema.fade({
          onBlack: () => {
            g.caveOpened = true;
            g.allDone = true;
            app.keeper?.showTotemAt(0, 0, 0, false);
            syncCaveState();
            app.audio.play('victory');
          },
          onDone: () => {
            app.boat.freeze(false);
            app.mode = 'sail';
            app.ui.setMode('sail');
            app.ui.toast('👑 ¡El tótem dorado ha abierto La Cueva del Rey!', 'warn');
            app.syncHud();
            app.saveNow();
          },
        });
      },
    });
  }

  return {
    sitDown, standUp, boardBoat, disembarkBoat, sitBoat, standBoat,
    sleepBed, sitMirador, syncCaveState,
    talkKeeperPier, talkKeeperLighthouse, harvestNode,
    triggerSeagullReturn, cancelSeagulls, triggerCaveOpening,
  };
}