// ---------- Máquina de estados de la historia (fuente única de verdad) ----------
// Sustituye los 12 booleanos sueltos de progreso por una única etapa lineal,
// manteniendo getters derivados y compatibilidad total con guardados v1.

export const WALK_HINT = 'WASD moverte · Shift correr · E interactuar · L lámpara · Esc cursor · M menú';

export const STORY_STAGES = [
  'shore',        // 0: pescando en La Orilla
  'pending_rest', // 1: 12/12 Orilla, falta mirador o dormir
  'keeper_talk',  // 2: Tomás llegó al muelle principal
  'gather',       // 3: reuniendo 5 árboles y 4 piedras
  'build',        // 4: materiales listos, volver con Tomás
  'sea',          // 5: barca construida, pescando Mar Abierto
  'sea_done',     // 6: 12/12 Mar Abierto, volver al faro por el motor
  'abyss',        // 7: motor instalado, El Abismo abierto
  'abyss_done',   // 8: 11/11 Abismo, volver al faro por el tótem
  'totem',        // 9: tótem recibido, acercarse a La Cueva del Rey
  'cave',         // 10: cueva abierta, capturar al Rey de la Marea
  'outro_ready',  // 11: Rey capturado, volver con Tomás para la outro
  'completed',    // 12: Post-Game (cueva sellada)
];

const STAGE_INDEX = new Map(STORY_STAGES.map((id, i) => [id, i]));

export function isValidStage(stage) {
  return STAGE_INDEX.has(stage);
}

export function stageRank(stage) {
  return STAGE_INDEX.get(stage) ?? 0;
}

export function stageAtLeast(gameOrStage, target) {
  const cur = typeof gameOrStage === 'string' ? gameOrStage : gameOrStage?.stage;
  return stageRank(cur) >= stageRank(target);
}

export function setStage(game, next) {
  if (!isValidStage(next)) return;
  game.stage = next;
}

export function advanceStage(game, next) {
  if (stageRank(next) > stageRank(game.stage)) {
    game.stage = next;
  }
}

export function isCaveOpen(game) {
  return game?.stage === 'cave';
}

export function isCaveEnterable(game) {
  return stageAtLeast(game, 'abyss') && game?.stage !== 'completed';
}

export function isCaveAwakened(game) {
  return game?.stage === 'cave' || game?.stage === 'outro_ready';
}

export function isCaveUnlocked(game) {
  return stageAtLeast(game, 'totem');
}

export function isCaveSealed(game, spot = 'chair') {
  return game?.stage === 'completed' && spot !== 'cave';
}

export function deriveStageFromFlags(raw = {}) {
  if (isValidStage(raw.stage)) return raw.stage;
  if (raw.readyForOutro) return 'outro_ready';
  if (raw.completed) return 'completed';
  if (raw.caveOpened) return 'cave';
  if (raw.totemReceived) return 'totem';
  if (raw.abyssDone || raw.allDone) return 'abyss_done';
  if (raw.abyssUnlocked || raw.motorUnlocked) return 'abyss';
  if (raw.seaDone) return 'sea_done';
  if (raw.boatUnlocked || raw.boatQuest === 'done') return 'sea';
  if (raw.boatQuest === 'build') return 'build';
  if (raw.boatQuest === 'gather') return 'gather';
  if (raw.boatQuest === 'talk') return 'keeper_talk';
  if (raw.boatQuest === 'pending_rest_or_mirador' || raw.shoreDone) return 'pending_rest';
  return 'shore';
}

export function flagsFromStage(stage) {
  const r = stageRank(stage);
  const boatQuest = stage === 'pending_rest' ? 'pending_rest_or_mirador'
    : stage === 'keeper_talk' ? 'talk'
    : stage === 'gather' ? 'gather'
    : stage === 'build' ? 'build'
    : r >= stageRank('sea') ? 'done'
    : 'none';
  return {
    boatUnlocked: r >= stageRank('sea'),
    boatQuest,
    shoreDone: r >= stageRank('pending_rest'),
    seaDone: r >= stageRank('sea_done'),
    abyssUnlocked: r >= stageRank('abyss'),
    motorUnlocked: r >= stageRank('abyss'),
    abyssDone: r >= stageRank('abyss_done'),
    allDone: r >= stageRank('abyss_done'),
    totemReceived: r >= stageRank('totem'),
    caveOpened: r >= stageRank('cave'),
    readyForOutro: stage === 'outro_ready',
    completed: stage === 'completed',
  };
}

export function attachLegacyFlagGetters(game) {
  const define = (key, getter) => {
    Object.defineProperty(game, key, {
      get: getter,
      enumerable: false,
      configurable: true,
    });
  };
  define('boatUnlocked', () => stageAtLeast(game, 'sea'));
  define('boatQuest', () => {
    if (game.stage === 'pending_rest') return 'pending_rest_or_mirador';
    if (game.stage === 'keeper_talk') return 'talk';
    if (game.stage === 'gather') return 'gather';
    if (game.stage === 'build') return 'build';
    return stageAtLeast(game, 'sea') ? 'done' : 'none';
  });
  define('shoreDone', () => stageAtLeast(game, 'pending_rest'));
  define('seaDone', () => stageAtLeast(game, 'sea_done'));
  define('abyssUnlocked', () => stageAtLeast(game, 'abyss'));
  define('motorUnlocked', () => stageAtLeast(game, 'abyss'));
  define('abyssDone', () => stageAtLeast(game, 'abyss_done'));
  define('allDone', () => stageAtLeast(game, 'abyss_done'));
  define('totemReceived', () => stageAtLeast(game, 'totem'));
  define('caveOpened', () => stageAtLeast(game, 'cave'));
  define('readyForOutro', () => game.stage === 'outro_ready');
  define('completed', () => game.stage === 'completed');
  return game;
}

export function createDefaultGameFields() {
  return {
    coins: 0,
    catches: 0,
    rod: 1,
    reel: 1,
    line: 1,
    bait: 'pan',
    day: 1,
    playtime: 0,
    earned: 0,
    best: null,
    rey: null,
    stage: 'shore',
    treesChopped: 0,
    rocksMined: 0,
    choppedIdx: [],
    minedIdx: [],
    lastCatchId: null,
  };
}

export function createDefaultGame() {
  const game = {
    ...createDefaultGameFields(),
    collection: new Map(),
  };
  return attachLegacyFlagGetters(game);
}

export function resetGameState(game, overrides = {}) {
  Object.assign(game, createDefaultGameFields(), overrides);
  game.choppedIdx = Array.isArray(overrides.choppedIdx) ? [...overrides.choppedIdx] : [];
  game.minedIdx = Array.isArray(overrides.minedIdx) ? [...overrides.minedIdx] : [];
  game.collection.clear();
  return game;
}

export function syncCaveVisuals(app, g = app.game) {
  const sealed = isCaveSealed(g, app.spot);
  const enterable = isCaveEnterable(g) && !sealed;
  const awakened = isCaveAwakened(g) && !sealed;
  app.boat.setCaveState?.(enterable, awakened, sealed);
  app.life.setCaveState?.(enterable, awakened, sealed);
}

export function syncWorldFromGame(app, g = app.game) {
  app.boat.setUnlocked(g.boatUnlocked);
  if (app.stage?.boat) app.stage.boat.visible = g.boatUnlocked;
  app.boat.setMotorUnlocked?.(g.motorUnlocked);
  app.boat.setAbyssUnlocked?.(g.abyssUnlocked);
  app.keeper?.setMotorVisible(g.motorUnlocked);
  app.keeper?.setAtPier(g.stage === 'keeper_talk' || g.stage === 'gather' || g.stage === 'build');
  app.tools?.setTool(null);
  app.gathering?.syncFromGame(g);
  syncCaveVisuals(app, g);
}
