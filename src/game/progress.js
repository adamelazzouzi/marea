import {
  RODS, REELS, LINES, SPECIES, SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES,
  AVAILABLE_SPECIES, TOTAL_SPECIES, NEW_SPECIES_BONUS, MAR_TIER, ABYSS_TIER,
  speciesZone, isAvailable,
} from '../config.js';

// ---------- Monedas, capturas y HUD ----------
export function createProgress(app) {
  const zoneCount = (zone) => SPECIES.filter(
    (s) => !s.legend && speciesZone(s) === zone && app.game.collection.has(s.id)
  ).length;
  const registered = () => SPECIES.filter((s) => isAvailable(s) && app.game.collection.has(s.id)).length;
  const displayTotal = () => (app.game.allDone || app.game.collection.has('rey') ? TOTAL_SPECIES : AVAILABLE_SPECIES);

  function walkObjective() {
    const g = app.game;
    if (g.readyForOutro) {
      return '👑 <b>¡Rey de la Marea capturado!</b> Vuelve al muelle del farero y habla con <b>Tomás</b>.';
    }
    if (g.completed) {
      return `👑 <b>${TOTAL_SPECIES}/${TOTAL_SPECIES} completado.</b> La cueva descansa sellada; el resto del mar sigue siendo tuyo.`;
    }
    if (g.caveOpened) {
      return '👑 Sube a la barca (<b>E</b>) y entra en <b>La Cueva del Rey</b> al norte del Abismo.';
    }
    if (g.totemReceived) {
      return '✨ Llevas el <b>tótem dorado</b>. Sube a la barca (<b>E</b>) y acércate a <b>La Cueva del Rey</b>.';
    }
    if (g.abyssDone) {
      return '🏮 ¡Abismo completado! Navega al <b>muelle del farero</b> y habla con <b>Tomás</b>.';
    }
    if (g.motorUnlocked) {
      return `🕳 Motor instalado: sube a la barca (<b>E</b>) y cruza la corriente hacia <b>El Abismo</b> (${zoneCount('abismo')}/${ABYSS_SPECIES}).`;
    }
    if (g.seaDone) {
      return '🔧 ¡Mar Abierto completado! Ve al <b>muelle del farero</b> para instalar el motor.';
    }
    if (g.boatUnlocked) {
      return `🚤 Barca lista: <b>E</b> para subir y pesca el <b>Mar Abierto</b> (${zoneCount('medio')}/${SEA_SPECIES}).`;
    }
    if (g.boatQuest === 'pending_rest_or_mirador') {
      return '🏖 ¡La Orilla completada! Visita el <b>mirador</b> (loma oeste) o duerme en la <b>cama</b> para asimilarlo.';
    }
    if (g.boatQuest === 'build') {
      return '🔨 ¡Materiales reunidos! Habla con <b>Tomás</b> en el muelle para construir tu barca.';
    }
    if (g.boatQuest === 'gather') {
      return `🪓 Reúne materiales para la barca: árboles <b>${g.treesChopped}/5</b> · piedras <b>${g.rocksMined}/4</b>.`;
    }
    if (g.boatQuest === 'talk' || g.shoreDone) {
      return '🏮 <b>Tomás el farero</b> ha llegado al muelle. Habla con él (<b>E</b>).';
    }
    if (g.catches > 0) {
      return `🎣 Orilla: <b>${zoneCount('orilla')}/${SHORE_SPECIES}</b> especies · techo 18 m. Vuelve a la silla con <b>E</b>.`;
    }
    return '🚶 Sal de la choza: el <b>muelle</b> y su silla te esperan al sur. Sigue el sendero.';
  }

  function sailObjective() {
    const g = app.game;
    if (g.readyForOutro) {
      return '👑 Navega al <b>muelle del farero</b> (<b>Tab</b>) y habla con <b>Tomás</b> para el final.';
    }
    if (g.completed) {
      return `👑 <b>${TOTAL_SPECIES}/${TOTAL_SPECIES} completado.</b> La cueva descansa sellada; el resto del mar sigue siendo tuyo.`;
    }
    if (g.caveOpened) {
      return '👑 <b>La Cueva del Rey</b> está abierta al norte del Abismo (<b>Tab</b> destino). Solo sirve el señuelo.';
    }
    if (g.totemReceived) {
      return '✨ Acércate a la entrada de <b>La Cueva del Rey</b> (al norte del Abismo) con el tótem.';
    }
    if (g.abyssDone) {
      return '🏮 Navega al <b>muelle del farero</b> (<b>Tab</b>) y habla con <b>Tomás</b> sobre el tótem.';
    }
    if (g.motorUnlocked) {
      return '🚤 <b>Tab</b> cambia el destino · cruza la corriente al <b>Abismo</b> o vuelve al farero.';
    }
    if (g.seaDone) {
      return '🔧 Navega al <b>muelle del farero</b> (<b>Tab</b>) y habla con <b>Tomás</b> para el motor.';
    }
    return '🚤 Sigue las <b>linternas</b> hacia Mar Abierto o visita el <b>muelle del farero</b> (<b>Tab</b>).';
  }

  function syncHud() {
    app.ui.setCoins(app.game.coins);
    if (app.mode === 'fish') {
      app.ui.setZoneProgress(zoneCount('orilla'), zoneCount('medio'), zoneCount('abismo'), app.game, app.spot);
    } else if (app.mode === 'sail') {
      const g = app.game;
      const sKey = g.readyForOutro ? 'readyOutro'
        : g.completed ? 'completed'
        : g.caveOpened ? 'sail:cave'
        : g.totemReceived ? 'sail:totem'
        : g.abyssDone ? 'sail:abyssDone'
        : g.motorUnlocked ? 'sail:abyss'
        : g.seaDone ? 'sail:seaDone'
        : 'sail:sea';
      app.ui.setObjective(sailObjective(), sKey);
    } else {
      const g = app.game;
      const wKey = g.readyForOutro ? 'readyOutro'
        : g.completed ? 'completed'
        : g.caveOpened ? 'walk:cave'
        : g.totemReceived ? 'walk:totem'
        : g.abyssDone ? 'walk:abyssDone'
        : g.motorUnlocked ? 'walk:abyss'
        : g.seaDone ? 'walk:seaDone'
        : g.boatUnlocked ? 'walk:boat'
        : g.boatQuest === 'build' ? 'walk:build'
        : g.boatQuest === 'gather' ? `walk:gather:${g.treesChopped}:${g.rocksMined}`
        : g.boatQuest === 'pending_rest_or_mirador' ? 'walk:pendingRest'
        : (g.boatQuest === 'talk' || g.shoreDone) ? 'walk:shoreDone'
        : g.catches > 0 ? 'walk:fishing'
        : 'walk:start';
      app.ui.setObjective(walkObjective(), wKey);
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
    if (app.spot === 'cave' && bait.cost > app.game.coins) {
      app.tutorial?.onCast();
      return true;
    }
    const ok = bait.cost > 0 ? app.spend(bait.cost) : true;
    if (ok) app.tutorial?.onCast();
    return ok;
  }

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
      const firstLegend = !app.game.completed;
      app.game.completed = true;
      app.boat.setCaveState?.(true, false);
      app.life.setCaveState?.(true, false);
      if (firstLegend) {
        app.game.readyForOutro = true;
      }
    }
    app.syncHud();
    app.ui.showCard(data, !had, bonus);
    app.audio.play('coin');
    if (app.tutorial?.active) {
      app.tutorial.onCatch();
      return;
    }
    app.saveNow();
    if (data.sp.legend) return;

    if (!had) app.ui.notice(`📖 Nueva especie: ${data.sp.name} · ${registered()}/${AVAILABLE_SPECIES}`);
    if (isRecord) app.ui.notice(`🏆 Nuevo récord: ${data.sp.name} de ${data.cm} cm`);

    if (!app.game.shoreDone && zoneCount('orilla') >= SHORE_SPECIES) {
      app.game.shoreDone = true;
      if (app.game.boatQuest === 'none') app.game.boatQuest = 'pending_rest_or_mirador';
      app.audio.play('unlock');
      app.ui.notice('🏖 ¡Orilla completada! Visita el mirador (loma oeste) o duerme en la choza para asimilarlo');
    }
    if (!app.game.seaDone && zoneCount('medio') >= SEA_SPECIES) {
      app.game.seaDone = true;
      app.audio.play('unlock');
      app.ui.notice('🔧 ¡Mar Abierto completado! Ve al muelle del farero para instalar un motor en la barca');
    }
    if (!app.game.abyssDone && zoneCount('abismo') >= ABYSS_SPECIES) {
      app.game.abyssDone = true;
      app.audio.play('unlock');
      app.ui.notice('🏮 ¡El Abismo completado! Habla con Tomás en el muelle del farero');
    }
    if (!app.game.allDone && registered() >= AVAILABLE_SPECIES) {
      app.game.allDone = true;
      app.audio.play('victory');
      if (!app.game.totemReceived) {
        app.ui.notice(`👑 ¡${AVAILABLE_SPECIES}/${AVAILABLE_SPECIES} especies! Habla con Tomás el farero para recibir el tótem dorado`);
      }
    }
    app.checkAfford();
    app.syncHud();
    app.saveNow();
  }

  return {
    syncHud, spend, onCast, checkAfford, onCatch,
    walkObjective, sailObjective, zoneCount, registered,
  };
}