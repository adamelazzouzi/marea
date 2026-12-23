import {
  RODS, LINES, SPECIES, SHORE_SPECIES, SEA_SPECIES, AVAILABLE_SPECIES,
  NEW_SPECIES_BONUS, speciesZone, isAvailable,
} from '../config.js';

// ---------- Monedas, capturas y HUD ----------
export function createProgress(app) {
  const zoneCount = (zone) => SPECIES.filter(
    (s) => speciesZone(s) === zone && app.game.collection.has(s.id)
  ).length;
  const registered = () => SPECIES.filter((s) => isAvailable(s) && app.game.collection.has(s.id)).length;

  function walkObjective() {
    const g = app.game;
    if (g.allDone) return '🏁 <b>Todo lo disponible, completado.</b> El Abismo y el Rey llegan en la próxima actualización.';
    if (g.boatUnlocked) {
      return `🚤 Barca en el muelle: <b>E</b> para subir, sigue el canal y pesca el <b>Mar Abierto</b> (${zoneCount('medio')}/${SEA_SPECIES}).`;
    }
    if (g.shoreDone) return '🌙 Has vaciado la orilla. <b>Duerme en la choza de noche</b>: el farero tiene algo para ti.';
    if (g.catches > 0) {
      return `🎣 Orilla: <b>${zoneCount('orilla')}/${SHORE_SPECIES}</b> especies · techo 18 m. Vuelve a la silla con <b>E</b>.`;
    }
    return '🚶 Sal de la choza: el <b>muelle</b> y su silla te esperan al sur. Sigue el sendero.';
  }

  function sailObjective() {
    return '🚤 Canal de boyas: <b>roja a babor, verde a estribor</b>. Llega al círculo azul y pulsa <b>E</b>.';
  }

  function syncHud() {
    app.ui.setCoins(app.game.coins);
    app.ui.setStats(app.game.catches, registered());
    app.ui.setGear(app.getGear());
    if (app.mode === 'fish') app.ui.setZoneProgress(zoneCount('orilla'), zoneCount('medio'), app.game);
    else if (app.mode === 'sail') app.ui.setObjective(sailObjective());
    else app.ui.setObjective(walkObjective());
    app.shop.refresh();
    if (app.ui.collectionOpen) app.ui.renderCollection(app.game, app.daynight.hour, app.spot);
  }

  function spend(n) {
    if (app.game.coins < n) {
      app.audio.play('deny');
      app.ui.toast('No tienes monedas para ese cebo', 'bad');
      return false;
    }
    app.game.coins -= n;
    app.syncHud();
    return true;
  }

  function onCast(bait) {
    return bait.cost > 0 ? app.spend(bait.cost) : true;
  }

  function checkAfford() {
    const nextRod = RODS[app.game.rod];
    if (nextRod && app.game.coins >= nextRod.price && app.affordSeen.rod < nextRod.level) {
      app.affordSeen.rod = nextRod.level;
      app.ui.toast(`Ya te llega para la ${nextRod.name} · abre la tienda (T)`, 'warn');
      return;
    }
    const nextLine = LINES[app.game.line];
    if (nextLine && app.game.coins >= nextLine.price && app.affordSeen.line < nextLine.level) {
      app.affordSeen.line = nextLine.level;
      app.ui.toast(`Ya te llega para el ${nextLine.name} · abre la tienda (T)`, 'warn');
    }
  }

  function onCatch(data) {
    const had = app.game.collection.has(data.sp.id);
    const bonus = had ? 1 : NEW_SPECIES_BONUS;
    const entry = app.game.collection.get(data.sp.id) ?? { count: 0, bestCm: 0 };
    entry.count++;
    entry.bestCm = Math.max(entry.bestCm, data.cm);
    app.game.collection.set(data.sp.id, entry);
    app.game.lastCatchId = data.sp.id;
    const gain = data.value * bonus;
    app.game.coins += gain;
    app.game.earned += gain;
    app.game.catches++;
    const isRecord = app.game.best && data.cm > app.game.best.cm;
    if (!app.game.best || data.cm > app.game.best.cm) {
      app.game.best = { id: data.sp.id, name: data.sp.name, cm: data.cm };
    }
    if (data.sp.legend) {
      app.game.rey = { cm: data.cm, kg: data.kg };
      if (!app.game.completed) { app.game.completed = true; app.pendingEnding = true; }
    }
    app.syncHud();
    app.ui.showCard(data, !had, bonus);
    app.audio.play('coin');
    app.saveNow();
    if (data.sp.legend) return;

    // ---------- Hitos ----------
    if (!app.game.shoreDone && zoneCount('orilla') >= SHORE_SPECIES) {
      app.game.shoreDone = true;
      app.audio.play('unlock');
      app.ui.toast('📖 ¡Orilla completada! Vuelve a la choza y duerme de noche: el farero quiere hablar contigo', 'warn');
      app.syncHud();
      app.saveNow();
      return;
    }
    if (!app.game.seaDone && zoneCount('medio') >= SEA_SPECIES) {
      app.game.seaDone = true;
      app.audio.play('unlock');
      app.ui.toast('🌊 ¡Mar Abierto completado! El farero se queda mirando el horizonte', 'warn');
      app.syncHud();
      app.saveNow();
    }
    if (!app.game.allDone && registered() >= AVAILABLE_SPECIES) {
      app.game.allDone = true;
      app.audio.play('victory');
      app.ui.toast('🏁 ¡Enhorabuena! Has completado todo lo disponible. El Abismo y el Rey llegan en la próxima actualización', 'warn');
      app.syncHud();
      app.saveNow();
      return;
    }
    if (isRecord) app.ui.toast(`🏆 Nuevo récord: ${data.sp.name} de ${data.cm} cm`, 'warn');
    else if (!had) app.ui.toast(`📖 Nueva especie: ${data.sp.name} · ${registered()}/${AVAILABLE_SPECIES}`, 'warn');
    else app.checkAfford();
  }

  return { syncHud, spend, onCast, checkAfford, onCatch, walkObjective, sailObjective, zoneCount, registered };
}