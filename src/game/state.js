import { RODS, REELS, LINES, BAITS, DEFAULT_QUALITY, TIME, zoneById, CAVE_ZONE } from '../config.js';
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
    boatQuest: 'none',
    treesChopped: 0,
    rocksMined: 0,
    shoreDone: false,
    seaDone: false,
    abyssUnlocked: false,
    motorUnlocked: false,
    abyssDone: false,
    allDone: false,
    totemReceived: false,
    caveOpened: false,
    readyForOutro: false,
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
    pendingJournalOutro: false,
    saveWarned: false,
    firstSitDone: false,
    firstSailDone: false,
    affordSeen: { rod: 1, reel: 1, line: 1 },
  };
  app.getGear = () => {
    dressRod(game.rod, game.reel, game.line);
    return {
      rod: RODS[game.rod - 1],
      reel: REELS[game.reel - 1],
      line: LINES[game.line - 1],
      bait: BAITS.find((b) => b.id === game.bait) ?? BAITS[0],
      coins: game.coins,
    };
  };
  app.currentZone = () => {
    if (app.spot === 'cave') return CAVE_ZONE;
    if (app.spot === 'abyss') return zoneById('abismo');
    if (app.spot === 'boat') return zoneById('medio');
    return zoneById('orilla');
  };
  return app;
}