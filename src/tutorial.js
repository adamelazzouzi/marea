import { TIME, WORLD } from './config.js';

// ---------- Tutorial interactivo (antes de empezar desde cero en la choza) ----------
const STEPS = [
  {
    id: 'move_lamp',
    title: 'Moverte y lámpara',
    desc: 'Sal de la choza caminando con <b>WASD</b> y prueba la lámpara con <b>L</b>.',
    chips: [
      { key: 'moved', label: 'Caminar (WASD)' },
      { key: 'lamp', label: 'Lámpara (L)' },
    ],
  },
  {
    id: 'sit',
    title: 'El muelle y la silla',
    desc: 'Sigue el sendero hasta el <b>muelle</b> al sur y pulsa <b>E</b> para sentarte.',
    chips: [
      { key: 'sat', label: 'Sentarse (E)' },
    ],
  },
  {
    id: 'shop',
    title: 'La tienda del farero',
    desc: 'Solo funciona pescando. Pulsa <b>T</b> para abrirla, echa un vistazo y ciérrala.',
    chips: [
      { key: 'shopOpen', label: 'Abrir tienda (T)' },
      { key: 'shopClose', label: 'Cerrar tienda' },
    ],
  },
  {
    id: 'rigs',
    title: 'Los 3 métodos de pesca',
    desc: 'Prueba los tres aparejos con <b>1</b>, <b>2</b> y <b>3</b> (o clic en la barra inferior).',
    chips: [
      { key: 'rig_fondo', label: '1 Fondo' },
      { key: 'rig_bolla', label: '2 Bolla' },
      { key: 'rig_senuelo', label: '3 Señuelo' },
    ],
  },
  {
    id: 'fish',
    title: 'Lanzar y capturar',
    desc: 'Mantén <b>clic</b> o <b>Espacio</b> para cargar y suelta. Cuando pique, clava y recoge.',
    chips: [
      { key: 'cast', label: 'Lanzar' },
      { key: 'catch', label: 'Capturar 1 pez' },
    ],
  },
  {
    id: 'journal',
    title: 'El cuaderno de especies',
    desc: 'Abre tu cuaderno con <b>C</b> para ver tu captura registrada y ciérralo.',
    chips: [
      { key: 'colOpen', label: 'Abrir cuaderno (C)' },
      { key: 'colClose', label: 'Cerrar cuaderno' },
    ],
  },
  {
    id: 'mirador',
    title: 'El mirador del atardecer',
    desc: 'Levántate con <b>E</b>, sube al <b>mirador</b> (loma oeste) y pulsa <b>E</b> para esperar al atardecer.',
    chips: [
      { key: 'stood', label: 'Levantarse (E)' },
      { key: 'mirador', label: 'Usar mirador (E)' },
    ],
  },
  {
    id: 'boat',
    title: 'La barca y el mar',
    desc: 'Vuelve al muelle, sube a la barca con <b>E</b> y rema unos metros con <b>W</b>.',
    chips: [
      { key: 'boarded', label: 'Subir a barca (E)' },
      { key: 'sailed', label: 'Navegar (W)' },
    ],
  },
  {
    id: 'lighthouse',
    title: 'Saludar al farero',
    desc: 'Sigue la brújula hasta el <b>muelle del farero</b> y pulsa <b>E</b> para saludar a Tomás.',
    chips: [
      { key: 'greeted', label: 'Saludar a Tomás (E)' },
    ],
  },
  {
    id: 'return_dock',
    title: 'Volver al muelle',
    desc: 'Navega de vuelta al <b>muelle principal</b> y pulsa <b>E</b> para dejar la barca.',
    chips: [
      { key: 'disembarked', label: 'Dejar la barca (E)' },
    ],
  },
  {
    id: 'sleep',
    title: 'Hora de descansar',
    desc: 'Entra en tu choza y pulsa <b>E</b> en la <b>cama</b> para empezar tu aventura desde cero.',
    chips: [
      { key: 'slept', label: 'Dormir (E)' },
    ],
  },
];

// Únicas acciones permitidas en cada paso del tutorial
const STEP_ALLOWS = {
  move_lamp: new Set(['lamp']),
  sit: new Set(['chair']),
  shop: new Set(['shop']),
  rigs: new Set(['rigs']),
  fish: new Set(['fish']),
  journal: new Set(['journal']),
  mirador: new Set(['stand', 'mirador']),
  boat: new Set(['board']),
  lighthouse: new Set(['lighthouse']),
  return_dock: new Set(['disembark']),
  sleep: new Set(['sleep']),
};

export function createTutorial(app) {
  const hud = document.getElementById('tutorial-hud');
  const stepEl = document.getElementById('tut-step');
  const titleEl = document.getElementById('tut-title');
  const descEl = document.getElementById('tut-desc');
  const checksEl = document.getElementById('tut-checks');
  const fillEl = document.getElementById('tut-fill');
  const skipBtn = document.getElementById('tut-skip');

  let active = false;
  let finishing = false;
  let idx = 0;
  let walkStart = { x: WORLD.spawn.x, z: WORLD.spawn.z };
  let boatStart = { x: WORLD.mooring.x, z: WORLD.mooring.z };
  const flags = new Set();

  function render() {
    if (!active || !hud) return;
    const step = STEPS[idx];
    if (!step) return;
    stepEl.textContent = `Tutorial · ${idx + 1}/${STEPS.length}`;
    titleEl.textContent = step.title;
    descEl.innerHTML = step.desc;
    checksEl.innerHTML = step.chips
      .map((c) => `<span class="tut-chip${flags.has(c.key) ? ' done' : ''}">${flags.has(c.key) ? '✓ ' : ''}${c.label}</span>`)
      .join('');
    const pct = Math.round(((idx) / STEPS.length) * 100);
    fillEl.style.width = `${pct}%`;
  }

  function advanceIfReady() {
    if (!active || finishing) return;
    const step = STEPS[idx];
    if (!step) return;
    const done = step.chips.every((c) => flags.has(c.key));
    if (!done) { render(); return; }
    app.audio?.play('ok');
    idx++;
    if (idx >= STEPS.length) {
      fillEl.style.width = '100%';
      finish(false);
      return;
    }
    const next = STEPS[idx];
    if (next.id === 'rigs') {
      // Marca el aparejo actualmente activo solo si ya estaba en 1/2/3 al pulsar; aquí empezamos limpio
      app.ui.toast('Prueba los tres aparejos: 1 Fondo · 2 Bolla · 3 Señuelo', 'warn');
    } else if (next.id === 'fish') {
      app.fishing?.setRig?.('bolla', true);
      app.game.bait = 'pan';
      app.syncHud();
      app.ui.toast('Lanza con clic o Espacio y pesca un pez rápido', 'warn');
    } else if (next.id === 'mirador') {
      if (app.daynight.hour < 6 || app.daynight.hour >= 16.8) {
        app.daynight.setHour(13.0);
      }
      app.ui.toast('Levántate (E) y ve al mirador al oeste de la isla', 'warn');
    } else if (next.id === 'boat') {
      boatStart = { x: app.boat.pose().x, z: app.boat.pose().z };
      app.ui.toast('Vuelve al muelle, sube a la barca (E) y navega un poco (W)', 'warn');
    } else if (next.id === 'lighthouse') {
      app.boat.setTarget?.('lighthouse');
      app.ui.toast('Sigue la brújula hasta el muelle del farero para saludar a Tomás', 'warn');
    } else if (next.id === 'return_dock') {
      app.boat.setTarget?.('pier');
      app.ui.toast('Ahora vuelve al muelle principal y pulsa E para dejar la barca', 'warn');
    } else if (next.id === 'sleep') {
      app.daynight.setHour(21.5);
      app.ui.toast('Ya es de noche: entra en la choza y duerme en la cama (E)', 'warn');
    }
    render();
  }

  function mark(key) {
    if (!active || finishing || flags.has(key)) return;
    flags.add(key);
    advanceIfReady();
  }

  function start() {
    if (active) return;
    active = true;
    finishing = false;
    idx = 0;
    flags.clear();

    // Sandbox temporal para probar todo (pesca, 3 métodos, tienda, mirador de día y barca)
    const g = app.game;
    g.coins = 120;
    g.catches = 0;
    g.rod = 2;
    g.reel = 2;
    g.line = 2;
    g.bait = 'pan';
    g.collection.clear();
    g.day = 1;
    g.playtime = 0;
    g.earned = 0;
    g.best = null;
    g.completed = false;
    g.rey = null;
    g.boatUnlocked = true;
    g.boatQuest = 'none';
    g.treesChopped = 0;
    g.rocksMined = 0;
    g.shoreDone = false;
    g.seaDone = false;
    g.abyssUnlocked = false;
    g.motorUnlocked = false;
    g.abyssDone = false;
    g.allDone = false;
    g.totemReceived = false;
    g.caveOpened = false;
    g.readyForOutro = false;

    app.mode = 'walk';
    app.spot = 'chair';
    app.lampOn = false;
    app.fishing?.exit();
    app.boat.setUnlocked(true);
    if (app.stage?.boat) app.stage.boat.visible = true;
    app.boat.setMotorUnlocked?.(false);
    app.boat.setAbyssUnlocked?.(false);
    app.boat.moor();
    app.keeper?.setMotorVisible(false);
    app.keeper?.setAtPier(false);
    app.tools?.setTool(null);
    app.gathering?.syncFromGame(g);
    app.daynight.setHour(11.5); // De día para poder probar el mirador hacia el atardecer
    app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
    walkStart = { x: WORLD.spawn.x, z: WORLD.spawn.z };
    app.ui.setMode('walk');
    app.ui.setHint('WASD moverte · L lámpara · E interactuar · K saltar tutorial', 'walk');
    app.syncHud();

    document.body.classList.add('in-tutorial');
    hud?.classList.add('on');
    render();
    app.audio?.play('unlock');
    app.ui.toast('Tutorial interactivo · pulsa K para saltar', 'warn');
    app.player.lock(() => app.ui.setResume(true));
  }

  function finish(skipped = false) {
    if (!active || finishing) return;
    finishing = true;
    active = false;
    document.body.classList.remove('in-tutorial');
    hud?.classList.remove('on');
    app.player.unlock();
    app.shop?.close();
    app.ui.closeCollection(true);
    app.dialogue?.close?.();

    const doReset = () => {
      const g = app.game;
      g.coins = 0;
      g.catches = 0;
      g.rod = 1;
      g.reel = 1;
      g.line = 1;
      g.bait = 'pan';
      g.collection.clear();
      g.lastCatchId = null;
      g.day = 1;
      g.playtime = 0;
      g.earned = 0;
      g.best = null;
      g.completed = false;
      g.rey = null;
      g.boatUnlocked = false;
      g.boatQuest = 'none';
      g.treesChopped = 0;
      g.rocksMined = 0;
      g.choppedIdx = [];
      g.minedIdx = [];
      g.shoreDone = false;
      g.seaDone = false;
      g.abyssUnlocked = false;
      g.motorUnlocked = false;
      g.abyssDone = false;
      g.allDone = false;
      g.totemReceived = false;
      g.caveOpened = false;
      g.readyForOutro = false;

      app.affordSeen.rod = 1;
      app.affordSeen.reel = 1;
      app.affordSeen.line = 1;
      app.firstSitDone = false;
      app.firstSailDone = false;
      app.lampOn = false;
      app.mode = 'walk';
      app.spot = 'chair';
      app.fishing?.exit();
      app.boat.freeze(false);
      app.boat.setUnlocked(false);
      if (app.stage?.boat) app.stage.boat.visible = false;
      app.boat.setMotorUnlocked?.(false);
      app.boat.setAbyssUnlocked?.(false);
      app.boat.moor();
      app.keeper?.setMotorVisible(false);
      app.keeper?.setAtPier(false);
      app.tools?.setTool(null);
      app.keeper?.setOutroSeated(false);
      app.gathering?.syncFromGame(g);
      app.daynight.setHour(TIME.startHour);
      app.player.setPose(WORLD.spawn.x, WORLD.spawn.y, WORLD.spawn.z, WORLD.spawn.yaw, WORLD.spawn.pitch);
      app.ui.clearNotices();
      app.ui.resetMissionTracker?.();
      app.ui.setMode('walk');
      app.ui.setHint('WASD moverte · Shift correr · E interactuar · L lámpara · Esc cursor · M menú', 'walk');
      app.syncHud();
    };

    app.cinema.fade({
      onBlack: () => {
        doReset();
        app.audio?.play('unlock');
      },
      onDone: () => {
        finishing = false;
        app.saveNow();
        app.ui.toast(
          skipped
            ? 'Tutorial saltado · Empiezas desde cero en la choza'
            : '¡Tutorial completado! Empiezas tu aventura en la choza',
          'warn'
        );
        app.player.lock(() => app.ui.setResume(true));
      },
    });
  }

  function update() {
    if (!active || finishing) return;
    const step = STEPS[idx];
    if (!step) return;
    if (step.id === 'move_lamp' && app.mode === 'walk') {
      const p = app.player.pose();
      if (Math.hypot(p.x - walkStart.x, p.z - walkStart.z) >= 3.2) mark('moved');
    } else if (step.id === 'boat' && app.mode === 'sail') {
      const bp = app.boat.pose();
      if (Math.hypot(bp.x - boatStart.x, bp.z - boatStart.z) >= 3.5) mark('sailed');
    }
  }

  skipBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    finish(true);
  });

  function cancel() {
    active = false;
    finishing = false;
    app.dialogue?.close?.();
    document.body.classList.remove('in-tutorial');
    hud?.classList.remove('on');
  }

  function allows(action) {
    if (!active) return true;
    if (finishing) return false;
    if (action === 'lamp') return true;
    if (action === 'shop' && idx >= 2) return true;
    if (action === 'rigs' && idx >= 3) return true;
    if (action === 'journal' && idx >= 5) return true;
    const id = STEPS[idx]?.id;
    return !!STEP_ALLOWS[id]?.has(action);
  }

  return {
    get active() { return active; },
    get currentStepId() { return STEPS[idx]?.id ?? null; },
    allows,
    start,
    cancel,
    skip: () => finish(true),
    update,
    onLamp: () => mark('lamp'),
    onSit: () => mark('sat'),
    onStand: () => mark('stood'),
    onShopOpen: () => mark('shopOpen'),
    onShopClose: () => { if (flags.has('shopOpen')) mark('shopClose'); },
    onRig: (rigId) => {
      if (!active) return;
      if (rigId === 'fondo') mark('rig_fondo');
      else if (rigId === 'bolla') mark('rig_bolla');
      else if (rigId === 'senuelo') mark('rig_senuelo');
    },
    onCast: () => mark('cast'),
    onCatch: () => mark('catch'),
    onCollectionOpen: () => mark('colOpen'),
    onCollectionClose: () => { if (flags.has('colOpen')) mark('colClose'); },
    onMirador: () => mark('mirador'),
    onBoard: () => {
      boatStart = { x: app.boat.pose().x, z: app.boat.pose().z };
      mark('boarded');
    },
    onKeeperGreet: () => mark('greeted'),
    onDisembark: () => mark('disembarked'),
    onSleep: () => { if (STEPS[idx]?.id === 'sleep') finish(false); },
  };
}
