import {
  RODS, REELS, LINES, SPECIES, SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES,
  AVAILABLE_SPECIES, TOTAL_SPECIES, NEW_SPECIES_BONUS, MAR_TIER, ABYSS_TIER,
  speciesZone, isAvailable,
} from '../config.js';
import { advanceStage, setStage, syncCaveVisuals } from './story.js';

// ---------- Monedas, capturas y HUD ----------
export function createProgress(app) {
  const zoneCount = (zone) => SPECIES.filter(
    (s) => !s.legend && speciesZone(s) === zone && app.game.collection.has(s.id)
  ).length;
  const registered = () => SPECIES.filter((s) => isAvailable(s) && app.game.collection.has(s.id)).length;

  function walkObjective() {
    const g = app.game;
    switch (g.stage) {
      case 'outro_ready':
        return '👑 <b>¡Rey de la Marea capturado!</b> Vuelve al muelle del farero y habla con <b>Tomás</b>.';
      case 'completed':
        return `👑 <b>${TOTAL_SPECIES}/${TOTAL_SPECIES} completado.</b> La cueva descansa sellada; el resto del mar sigue siendo tuyo.`;
      case 'cave':
        return '👑 Sube a la barca (<b>E</b>) y entra en <b>La Cueva del Rey</b> al norte del Abismo.';
      case 'totem':
        return '✨ Llevas el <b>tótem dorado</b>. Sube a la barca (<b>E</b>), entra en <b>La Cueva del Rey</b> y tíralo al agua.';
      case 'abyss_done':
        return '🏮 ¡Abismo completado! Navega al <b>muelle del farero</b> y habla con <b>Tomás</b>.';
      case 'abyss':
        return `🕳 Motor instalado: sube a la barca (<b>E</b>) y cruza la corriente hacia <b>El Abismo</b> (${zoneCount('abismo')}/${ABYSS_SPECIES}).`;
      case 'sea_done':
        return '🔧 ¡Mar Abierto completado! Ve al <b>muelle del farero</b> para instalar el motor.';
      case 'sea':
        return `🚤 Barca lista: <b>E</b> para subir y pesca el <b>Mar Abierto</b> (${zoneCount('medio')}/${SEA_SPECIES}).`;
      case 'pending_rest':
        return '🏖 ¡La Orilla completada! Visita el <b>mirador</b> (loma oeste) o duerme en la <b>cama</b> para asimilarlo.';
      case 'build':
        return '🔨 ¡Materiales reunidos! Habla con <b>Tomás</b> en el muelle para construir tu barca.';
      case 'gather':
        return `🪓 Reúne materiales para la barca: árboles <b>${g.treesChopped}/5</b> · piedras <b>${g.rocksMined}/4</b>.`;
      case 'keeper_talk':
        return '🏮 <b>Tomás el farero</b> ha llegado al muelle. Habla con él (<b>E</b>).';
      default:
        return g.catches > 0
          ? `🎣 Orilla: <b>${zoneCount('orilla')}/${SHORE_SPECIES}</b> especies · techo 18 m. Vuelve a la silla con <b>E</b>.`
          : '🚶 Sal de la choza: el <b>muelle</b> y su silla te esperan al sur. Sigue el sendero.';
    }
  }

  function sailObjective() {
    switch (app.game.stage) {
      case 'outro_ready':
        return '👑 Navega al <b>muelle del farero</b> (<b>Tab</b>) y habla con <b>Tomás</b> para el final.';
      case 'completed':
        return `👑 <b>${TOTAL_SPECIES}/${TOTAL_SPECIES} completado.</b> La cueva descansa sellada; el resto del mar sigue siendo tuyo.`;
      case 'cave':
        return '👑 <b>La Cueva del Rey</b> está despierta al norte del Abismo (<b>Tab</b> destino). Solo sirve el señuelo.';
      case 'totem':
        return '✨ Entra en <b>La Cueva del Rey</b> y tira el <b>tótem dorado</b> al agua (<b>E</b>).';
      case 'abyss_done':
        return '🏮 Navega al <b>muelle del farero</b> (<b>Tab</b>) y habla con <b>Tomás</b> sobre el tótem.';
      case 'abyss':
        return '🚤 <b>Tab</b> cambia el destino · cruza la corriente al <b>Abismo</b> o vuelve al farero.';
      case 'sea_done':
        return '🔧 Navega al <b>muelle del farero</b> (<b>Tab</b>) y habla con <b>Tomás</b> para el motor.';
      default:
        return '🚤 Sigue las <b>linternas</b> hacia Mar Abierto o visita el <b>muelle del farero</b> (<b>Tab</b>).';
    }
  }

  function syncHud() {
    app.ui.setCoins(app.game.coins);
    if (app.mode === 'fish') {
      app.ui.setZoneProgress(zoneCount('orilla'), zoneCount('medio'), zoneCount('abismo'), app.game, app.spot);
    } else if (app.mode === 'sail') {
      app.ui.setObjective(sailObjective(), `sail:${app.game.stage}`);
    } else {
      const g = app.game;
      const wKey = g.stage === 'gather'
        ? `walk:gather:${g.treesChopped}:${g.rocksMined}`
        : g.stage === 'shore'
          ? (g.catches > 0 ? 'walk:fishing' : 'walk:start')
          : `walk:${g.stage}`;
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
    const prevEntry = app.game.collection.get(data.sp.id);
    const had = !!prevEntry;
    const prevSpeciesBest = prevEntry?.bestCm ?? 0;
    const bonus = had ? 1 : NEW_SPECIES_BONUS;
    const entry = prevEntry ?? { count: 0, bestCm: 0 };
    entry.count++;
    entry.bestCm = Math.max(entry.bestCm, data.cm);
    app.game.collection.set(data.sp.id, entry);
    app.game.lastCatchId = data.sp.id;

    const gain = data.value * bonus;
    app.game.coins += gain;
    app.game.earned += gain;
    app.game.catches++;

    const isGlobalRecord = !!(app.game.best && data.cm > app.game.best.cm);
    const isSpeciesRecord = had && data.cm > prevSpeciesBest;
    if (!app.game.best || data.cm > app.game.best.cm) {
      app.game.best = { id: data.sp.id, name: data.sp.name, cm: data.cm };
    }

    if (data.sp.legend) {
      app.game.rey = { cm: data.cm, kg: data.kg };
      const firstLegend = app.game.stage !== 'completed';
      if (firstLegend) setStage(app.game, 'outro_ready');
      syncCaveVisuals(app, app.game);
    }

    app.syncHud();
    app.ui.showCard(data, !had, bonus, { isSpeciesRecord, isGlobalRecord });
    app.audio.play('coin');
    if (app.tutorial?.active) {
      app.tutorial.onCatch();
      return;
    }
    app.saveNow();
    if (data.sp.legend) return;

    if (!had) app.ui.notice(`📖 Nueva especie: ${data.sp.name} · ${registered()}/${AVAILABLE_SPECIES}`);
    if (isGlobalRecord) {
      app.ui.notice(`🏆 Nuevo récord absoluto: ${data.sp.name} de ${data.cm} cm`);
    } else if (isSpeciesRecord) {
      app.ui.notice(`🥇 Récord de ${data.sp.name}: ${data.cm} cm (antes ${prevSpeciesBest} cm)`);
    }

    if (app.game.stage === 'shore' && zoneCount('orilla') >= SHORE_SPECIES) {
      advanceStage(app.game, 'pending_rest');
      app.audio.play('unlock');
      app.ui.notice('🏖 ¡Orilla completada! Visita el mirador (loma oeste) o duerme en la choza para asimilarlo');
    }
    if (app.game.stage === 'sea' && zoneCount('medio') >= SEA_SPECIES) {
      advanceStage(app.game, 'sea_done');
      app.audio.play('unlock');
      app.ui.notice('🔧 ¡Mar Abierto completado! Ve al muelle del farero para instalar un motor en la barca');
    }
    if (app.game.stage === 'abyss' && zoneCount('abismo') >= ABYSS_SPECIES) {
      advanceStage(app.game, 'abyss_done');
      app.audio.play('victory');
      app.ui.notice(`👑 ¡${AVAILABLE_SPECIES}/${AVAILABLE_SPECIES} especies! Habla con Tomás el farero para recibir el tótem dorado`);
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