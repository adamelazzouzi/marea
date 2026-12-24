import {
  RODS, REELS, LINES, SPECIES, SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES, AVAILABLE_SPECIES,
  NEW_SPECIES_BONUS, MAR_TIER, ABYSS_TIER, speciesZone, isAvailable,
} from '../config.js';

// ---------- Monedas, capturas y HUD ----------
export function createProgress(app) {
  const zoneCount = (zone) => SPECIES.filter(
    (s) => !s.legend && speciesZone(s) === zone && app.game.collection.has(s.id)
  ).length;
  const registered = () => SPECIES.filter((s) => isAvailable(s) && app.game.collection.has(s.id)).length;

  function walkObjective() {
    const g = app.game;
    if (g.allDone) return '🏁 <b>59/59 completado.</b> El Rey de la Marea despertará en la próxima actualización.';
    if (g.abyssUnlocked) {
      return `🕳 Sube a la barca con <b>E</b> y sigue más allá del arco hasta <b>El Abismo</b> (${zoneCount('abismo')}/${ABYSS_SPECIES}).`;
    }
    if (g.seaDone) return '🌙 Has vaciado el Mar Abierto. <b>Duerme en la choza de noche</b>: el farero conoce la fosa negra.';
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
    if (app.game.abyssUnlocked) {
      return '🚤 <b>Tab</b> cambia el destino de la brújula · llega a la zona y pulsa <b>E</b> para pescar.';
    }
    return '🚤 Sigue las <b>linternas</b>. Llega a la zona de pesca, en la ensenada del arco, y pulsa <b>E</b>.';
  }

  function syncHud() {
    app.ui.setCoins(app.game.coins);
    app.ui.setStats(app.game.catches, registered());
    app.ui.setGear(app.getGear());
    if (app.mode === 'fish') {
      app.ui.setZoneProgress(zoneCount('orilla'), zoneCount('medio'), zoneCount('abismo'), app.game, app.spot);
    } else if (app.mode === 'sail') {
      app.ui.setObjective(sailObjective());
    } else {
      app.ui.setObjective(walkObjective());
    }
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

  // Un aviso por mejora, y solo si la tienda ya la vende
  function checkAfford() {
    for (const [key, list, art] of [['rod', RODS, 'la'], ['reel', REELS, 'el'], ['line', LINES, 'el']]) {
      const next = list[app.game[key]];
      if (!next || app.game.coins < next.price || app.affordSeen[key] >= next.level) continue;
      if (next.level >= ABYSS_TIER && !app.game.abyssUnlocked) continue;
      if (next.level >= MAR_TIER && !app.game.boatUnlocked) continue;
      app.affordSeen[key] = next.level;
      app.ui.notice(`Ya te llega para ${art} ${next.name} · abre la tienda (T)`);
      return;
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

    // ---------- Avisos: todos hacen cola ----------
    if (!had) app.ui.notice(`📖 Nueva especie: ${data.sp.name} · ${registered()}/${AVAILABLE_SPECIES}`);
    if (isRecord) app.ui.notice(`🏆 Nuevo récord: ${data.sp.name} de ${data.cm} cm`);

    // ---------- Hitos ----------
    if (!app.game.shoreDone && zoneCount('orilla') >= SHORE_SPECIES) {
      app.game.shoreDone = true;
      app.audio.play('unlock');
      app.ui.notice('📖 ¡Orilla completada! Vuelve a la choza y duerme de noche: el farero quiere hablar contigo');
    }
    if (!app.game.seaDone && zoneCount('medio') >= SEA_SPECIES) {
      app.game.seaDone = true;
      app.audio.play('unlock');
      app.ui.notice('🌊 ¡Mar Abierto completado! Vuelve a la choza y duerme de noche: se abrirá El Abismo');
    }
    if (!app.game.abyssDone && zoneCount('abismo') >= ABYSS_SPECIES) {
      app.game.abyssDone = true;
      app.audio.play('unlock');
      app.ui.notice('🕳 ¡El Abismo completado! El fondo negro ya guarda muy pocos secretos');
    }
    if (!app.game.allDone && registered() >= AVAILABLE_SPECIES) {
      app.game.allDone = true;
      app.audio.play('victory');
      app.ui.notice('🏁 ¡59/59 especies! El Rey de la Marea despertará en la próxima actualización');
    }
    app.checkAfford();
    app.syncHud();
    app.saveNow();
  }

  return { syncHud, spend, onCast, checkAfford, onCatch, walkObjective, sailObjective, zoneCount, registered };
}