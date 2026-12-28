import { WORLD } from '../../config.js';
import { WALK_HINT, advanceStage, setStage } from '../story.js';

// ---------- Diálogos con Tomás, recolección, cueva del Rey y pesadilla ----------
export function createKeeperAndEventModes(app, { guardTutorial, syncCaveState }) {
  function cancelNightmare() {
    app.shark?.cancel?.();
  }

  function keeperFramePose(isLighthouse) {
    const k = app.keeper?.keeperWorldPos?.() ?? (isLighthouse ? app.keeper?.lighthouseKeeperPos : WORLD.keeperPierPos);
    const baseY = 0.66;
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

    if (g.stage === 'keeper_talk' || g.stage === 'pending_rest') {
      openKeeperDialogue({
        isLighthouse: false,
        nextMode: 'walk',
        lines: [
          { text: '¡Buenas, muchacho! He visto desde el faro que ya has registrado todos los peces de la orilla.' },
          { text: 'El mar abierto guarda especies mucho mayores, pero necesitarás una barca firme.' },
          { text: 'Te presto mi <b>hacha</b> y mi <b>pico</b>. Tráeme <b>5 troncos</b> y <b>4 piedras</b> de la isla y te construiré tu propia barca aquí mismo.' },
        ],
        onDone: () => {
          setStage(g, 'gather');
          app.gathering?.syncFromGame(g);
          app.ui.toast('🪓 Has recibido el hacha y el pico · busca los 5 árboles y 4 piedras marcados', 'warn');
          app.audio.play('unlock');
        },
      });
      return;
    }

    if (g.stage === 'gather') {
      openKeeperDialogue({
        isLighthouse: false,
        nextMode: 'walk',
        lines: [
          { text: `Aún te faltan materiales: llevas <b>${g.treesChopped}/5 árboles</b> y <b>${g.rocksMined}/4 piedras</b>. Busca los anillos dorados en la isla.` },
        ],
      });
      return;
    }

    if (g.stage === 'build') {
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
              setStage(g, 'sea');
              app.boat.setUnlocked(true);
              if (app.stage?.boat) app.stage.boat.visible = true;
              app.boat.moor();
              app.gathering?.syncFromGame(g);
              app.audio.play('unlock');
            },
            onDone: () => {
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

    if (g.stage === 'outro_ready') {
      openKeeperDialogue({
        isLighthouse: true,
        restoreCamera: false,
        lines: [
          { text: '¿¡Lo conseguiste!? ¡Has pescado al <b>Rey de la Marea</b>!' },
          { text: 'Ven conmigo a la hoguera frente a tu choza… quiero ver ese atardecer contigo y brindar por una vida en el mar.' },
        ],
        onDone: () => {
          app.boat.freeze(false);
          app.launchOutro?.();
        },
      });
      return;
    }

    if (g.stage === 'abyss_done') {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: 'No me lo puedo creer… eres el único pescador que ha registrado todas las especies del Abismo.' },
          { text: 'Hace muchos años encontré este <b>tótem dorado con forma de pez</b>. Dicen que despierta las aguas de <b>La Cueva del Rey</b>.' },
          { text: 'Yo ya era demasiado viejo para enfrentarme a él. Entra en la cueva del norte y <b>arrójalo al agua</b>… y cumple la leyenda.' },
        ],
        onDone: () => {
          advanceStage(g, 'totem');
          syncCaveState();
          app.audio.play('victory');
          app.ui.toast('✨ Has recibido el Tótem Dorado · entra en la cueva y tíralo al agua', 'warn');
        },
      });
      return;
    }

    if (g.stage === 'sea_done') {
      openKeeperDialogue({
        isLighthouse: true,
        nextMode: 'sail',
        lines: [
          { text: '¡Has completado todo el Mar Abierto! Como te prometí, voy a instalarte un <b>motor</b> en la barca.' },
          { text: 'Con esto podrás cruzar sin problema la fuerte corriente que protege <b>El Abismo</b>.' },
        ],
        onDone: () => {
          advanceStage(g, 'abyss');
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
      advanceStage(g, 'build');
      app.tools?.stowAfterSwing?.();
      app.gathering?.syncFromGame(g);
      app.audio.play('unlock');
      app.ui.toast('🔨 ¡Materiales completos! Vuelve al muelle con Tomás', 'warn');
    }
    app.syncHud();
    app.saveNow();
  }

  // ---------- Pesadilla del tiburón al alejarse demasiado (conservando todo el progreso) ----------
  function triggerSharkNightmare() {
    if (app.mode !== 'sail' || app.shark?.active || !app.shark) return;
    app.mode = 'shark';
    app.player.unlock();
    app.boat.freeze(true);
    app.ui.setMode('cine');
    app.shark.start({
      onBlackout: () => {
        app.boat.setUnlocked(!!app.game.boatUnlocked);
        if (app.stage?.boat) app.stage.boat.visible = !!app.game.boatUnlocked;
        app.boat.moor();
        app.boat.freeze(false);
        app.fishing.exit();
        app.spot = 'chair';
        app.player.setPose(WORLD.bed.x, 1.2, 22.9, 1.2, -0.04);
      },
      onDone: (wakePose) => {
        app.mode = 'walk';
        app.spot = 'chair';
        if (wakePose) app.player.setPose(wakePose.x, wakePose.y, wakePose.z, wakePose.yaw, wakePose.pitch);
        app.ui.setMode('walk');
        app.ui.setHint(WALK_HINT, 'walk');
        app.ui.setResume(true);
        app.syncHud();
        app.ui.toast('🦈 Qué pesadilla… despertaste sobresaltado en tu choza (todo tu progreso está a salvo)', 'bad');
        app.saveNow();
      },
    });
  }

  // ---------- Ritual interactivo: lanzar el tótem dorado al agua de La Cueva ----------
  function throwTotemInCave() {
    const g = app.game;
    if (g.stage !== 'totem' || app.mode !== 'sail' || app.cinema.busy) return;
    app.mode = 'openCave';
    app.boat.freeze(true);
    app.ui.setMode('cine');
    app.ui.setPrompt(null);

    const bp = app.boat.seatPose();
    const pool = WORLD.cavePool;
    const startX = bp.x;
    const startY = bp.y + 0.15;
    const startZ = bp.z;
    const dx = pool.x - startX;
    const dz = pool.z - startZ;
    const yaw = Math.atan2(-dx, -dz);
    const camX = bp.x + Math.sin(yaw) * 2.2;
    const camZ = bp.z + Math.cos(yaw) * 2.2;

    app.cinema.move({
      pos: { x: camX, y: Math.max(2.9, bp.y + 1.4), z: camZ },
      yaw,
      pitch: -0.18,
      dur: 0.95,
      lift: 0.12,
      onDone: () => {
        const durMs = 1150;
        const t0 = performance.now();
        app.keeper?.showTotemAt(startX, startY, startZ, true);
        app.audio.play('cast');

        const stepThrow = (now) => {
          const u = Math.min(1, (now - t0) / durMs);
          const ease = 1 - Math.pow(1 - u, 2);
          const tx = startX + (pool.x - startX) * ease;
          const tz = startZ + (pool.z - startZ) * ease;
          const ty = startY * (1 - u) + Math.sin(u * Math.PI) * 5.2 + 0.15;
          app.keeper?.showTotemAt(tx, ty, tz, true);

          if (u < 1) {
            requestAnimationFrame(stepThrow);
            return;
          }

          // Impacto del tótem en el agua: onda dorada + despertar progresivo de la cueva
          app.keeper?.showTotemAt(0, 0, 0, false);
          app.audio.play('splash');
          app.audio.play('bell');
          app.audio.play('victory');
          advanceStage(g, 'cave');
          app.boat.setCaveState?.(true, true, false);
          app.life.setCaveState?.(true, true, false, false);
          app.life.triggerCaveShockwave?.();

          window.setTimeout(() => {
            app.cinema.move({
              pos: { x: bp.x, y: bp.y, z: bp.z },
              yaw: bp.yaw,
              pitch: bp.pitch,
              dur: 1.0,
              lift: 0.08,
              onDone: () => {
                app.boat.freeze(false);
                app.mode = 'sail';
                app.ui.setMode('sail');
                app.ui.toast('El agua despierta dorada · El Rey de la Marea aguarda (solo señuelo)', 'warn');
                app.syncHud();
                app.saveNow();
              },
            });
          }, 1450);
        };
        requestAnimationFrame(stepThrow);
      },
    });
  }

  return {
    talkKeeperPier, talkKeeperLighthouse, harvestNode,
    triggerSharkNightmare, cancelNightmare, throwTotemInCave,
  };
}
