import { RARITY } from '../config.js';
import { $, fmt } from './format.js';

// ---------- HUD de pesca: potencia, zona, lucha y tarjeta ----------
export function createFishingHud({ onContinue }) {
  const powerEl = $('power');
  const powerFill = $('power-fill');
  const powerPct = $('power-pct');
  const zoneEl = $('zone-chip');
  const flashEl = $('flash');
  const cardEl = $('card');
  const fightEl = $('fight');
  const fightStateEl = $('fight-state');
  const fightWarnEl = $('fight-warn');
  const fightLegendEl = $('fight-legend');
  const tensionFill = $('tension-fill');
  const progressFill = $('progress-fill');

  cardEl.addEventListener('click', () => onContinue());

  return {
    setPower(p) {
      if (p === null) { powerEl.classList.remove('on'); return; }
      const pct = Math.round(p * 100);
      powerEl.classList.add('on');
      powerFill.style.width = `${pct}%`;
      if (powerPct) powerPct.textContent = `${pct}%`;
    },
    setZone(zone, dist, note) {
      if (!zone) { zoneEl.classList.remove('on'); return; }
      zoneEl.classList.add('on');
      zoneEl.textContent = `${zone.name} · ${Math.round(dist)} m`;
      if (note) {
        const lock = document.createElement('span');
        lock.className = 'lock';
        lock.textContent = note;
        zoneEl.appendChild(lock);
      }
      zoneEl.style.color = zone.color;
      zoneEl.style.borderColor = zone.color;
    },
    bite(on, legend = false) {
      flashEl.classList.toggle('on', on);
      flashEl.classList.toggle('legend', on && legend);
    },
    setFight(on) {
      fightEl.classList.toggle('on', on);
      if (!on) delete fightEl.dataset.phase;
    },
    setLegendFight(on) {
      fightEl.classList.toggle('legend', on);
      fightLegendEl.classList.toggle('on', on);
      if (on) fightLegendEl.textContent = 'El Rey de la Marea';
    },
    updateFight(tension, progress, phase, overload) {
      tensionFill.style.width = `${Math.round(tension * 100)}%`;
      progressFill.style.width = `${Math.round(progress * 100)}%`;
      tensionFill.style.background = tension < 0.5
        ? 'linear-gradient(90deg,#3ee6a8,#5fd0ff)'
        : tension < 0.8
          ? 'linear-gradient(90deg,#ffb347,#ff8a5c)'
          : 'linear-gradient(90deg,#ff6b5e,#ff2d55)';
      fightEl.classList.toggle('danger', tension >= 0.85);
      fightEl.dataset.phase = phase === 'pull' ? 'pull' : 'rest';
      fightStateEl.textContent = phase === 'pull' ? 'Tira ahora · mantén' : 'Cansado · recoge';
      fightStateEl.className = `fight-state ${phase === 'pull' ? 'pull' : 'rest'}`;
      fightWarnEl.classList.toggle('on', overload > 0.02);
    },
    showCard(data, isNew, bonus, recordInfo = null) {
      const r = RARITY[data.sp.rarity] ?? RARITY.comun;
      const rarityEl = $('card-rarity');
      rarityEl.textContent = r.label;
      rarityEl.style.color = r.color;

      cardEl.dataset.rarity = data.sp.rarity;
      cardEl.style.setProperty('--rarity', r.color);

      const newEl = $('card-new');
      const newSep = $('card-new-sep');
      const bonusEl = $('card-bonus');
      const bonusSep = $('card-bonus-sep');
      const showNew = isNew || !!recordInfo?.isGlobalRecord || !!recordInfo?.isSpeciesRecord;
      const showBonus = bonus > 1;
      newEl.classList.toggle('on', showNew);
      newSep?.classList.toggle('on', showNew);
      newEl.textContent = isNew
        ? 'Nueva especie'
        : recordInfo?.isGlobalRecord
          ? 'Récord absoluto'
          : recordInfo?.isSpeciesRecord
            ? 'Récord personal'
            : 'Nueva especie';
      bonusEl.classList.toggle('on', showBonus);
      bonusSep?.classList.toggle('on', showBonus);
      bonusEl.textContent = `×${bonus} bonificación`;
      $('card-name').textContent = data.sp.name;
      $('card-name').style.color = data.sp.legend ? '#ffd54a' : '#f2ede1';
      cardEl.classList.toggle('legend', !!data.sp.legend);

      $('card-cm').textContent = `${data.cm} cm`;
      $('card-kg').textContent = `${data.kg.toFixed(2).replace('.', ',')} kg`;
      $('card-value').textContent = `+${fmt.format(data.value * bonus)}`;
      $('card-continue').textContent = data.sp.legend
        ? 'Clic o Espacio · vuelve con Tomás al muelle del farero'
        : 'Clic o Espacio para seguir pescando';
      cardEl.classList.add('on');
    },
    hideCard() {
      cardEl.classList.remove('on', 'legend');
      delete cardEl.dataset.rarity;
      cardEl.style.removeProperty('--rarity');
    },
  };
}