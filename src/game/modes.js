import { syncCaveVisuals } from './story.js';
import { createBoatAndRestModes } from './modes/boatModes.js';
import { createKeeperAndEventModes } from './modes/keeperModes.js';

// ---------- Compositor de modos (silla, barca, mirador, dormir, Tomás y eventos) ----------
export function createModes(app) {
  const syncCaveState = () => syncCaveVisuals(app, app.game);
  const guardTutorial = (action) => (app.guardTutorial ? app.guardTutorial(action) : true);
  const ctx = { guardTutorial, syncCaveState };

  const boatAndRest = createBoatAndRestModes(app, ctx);
  const keeperAndEvents = createKeeperAndEventModes(app, ctx);

  return {
    ...boatAndRest,
    syncCaveState,
    ...keeperAndEvents,
  };
}