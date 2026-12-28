import { RODS, REELS, LINES, BAITS, DEFAULT_QUALITY, TIME, zoneById, CAVE_ZONE } from '../config.js';
import { dressRod } from '../fishing/tackle.js';
import { createDefaultGame } from './story.js';

// ---------- Estado de la partida y de la sesión ----------
export function createState() {
  const game = createDefaultGame();
  const app = {
    game,
    mode: 'walk',
    spot: 'chair',
    started: false,
    loading: false,
    lampOn: false,
    quality: DEFAULT_QUALITY,
    speedKey: TIME.defaultSpeed,
    saveWarned: false,
    firstSitDone: false,
    firstSailDone: false,
    affordSeen: { rod: 1, reel: 1, line: 1 },
  };
  app.tutAllow = (action) => !app.tutorial?.active || app.tutorial.allows(action);
  app.guardTutorial = (action) => {
    if (app.tutAllow(action)) return true;
    app.audio.play('deny');
    app.ui.toast('Completa primero el paso actual del tutorial', 'bad');
    return false;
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