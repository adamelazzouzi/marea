import {
  RODS, REELS, LINES, BAITS, ZONES, CAVE_ZONE, RIGS,
  SHORE_SPECIES, SEA_SPECIES, SPECIES, speciesZone, MAR_TIER, ABYSS_TIER,
} from './config.js';
import { escapeHtml } from './ui/format.js';

// ---------- Tienda del farero ----------
// Niveles 1–3 Orilla · 4–6 Mar Abierto (barca) · 7–8 El Abismo (abismo abierto)
const fmt = new Intl.NumberFormat('es-ES');
const MAX_LVL = 8;

const zoneOfLevel = (level) => level >= ABYSS_TIER ? 'abismo' : level >= MAR_TIER ? 'mar' : 'orilla';
const zoneIcon = (z) => z === 'abismo' ? '🕳' : z === 'mar' ? '🌊' : '🏖';
const zoneLabelOf = (z) => z === 'abismo' ? 'Abismo' : z === 'mar' ? 'Mar' : 'Orilla';
const pips = (level) =>
  Array.from({ length: MAX_LVL }, (_, i) => {
    const cls = i < MAR_TIER - 1 ? 'pip-orilla' : i < ABYSS_TIER - 1 ? 'pip-mar' : 'pip-abismo';
    return `<i class="${i < level ? 'on' : ''} ${cls}"></i>`;
  }).join('');

export function createShop({ game, audio, toast, onChange, onOpen, onClose }) {
  const el = document.getElementById('shop');
  const body = document.getElementById('shop-body');
  const coinsEl = document.getElementById('shop-coins');
  document.getElementById('shop-close').addEventListener('click', () => close());
  let open = false;

  function upgradeCard(icon, title, stat, arr, level, act) {
    const cur = arr[level - 1];
    const next = arr[level];
    const nextZone = next ? zoneOfLevel(next.level) : null;
    const locked = (nextZone === 'mar' && !game.boatUnlocked) || (nextZone === 'abismo' && !game.abyssUnlocked);
    const zoneState = !next ? 'max' : nextZone;
    const zoneLabel = !next ? '★ Máximo' : `${zoneIcon(nextZone)} ${zoneLabelOf(nextZone)}`;
    const lockText = nextZone === 'abismo' ? '🔒 El Abismo' : '🔒 Mar Abierto';
    return `
      <div class="up-card${locked ? ' locked' : ''}${!next ? ' maxed' : ''}" data-zone="${zoneState}">
        <div class="up-top">
          <span class="up-icon">${icon}</span>
          <div class="up-txt">
            <div class="up-name">
              <span>${title}</span>
              <span class="up-lvl">Nv ${level}/${MAX_LVL}</span>
              <span class="up-zone ${zoneState}">${zoneLabel}</span>
            </div>
            <div class="up-stat">${stat(cur)}</div>
          </div>
          <span class="pips" aria-label="Nivel ${level} de ${MAX_LVL}">${pips(level)}</span>
        </div>
        ${next
          ? `<div class="up-next">Siguiente: <b>${next.name}</b> · ${stat(next)}</div>
             <button class="buy" data-act="${act}" ${game.coins < next.price || locked ? 'disabled' : ''}>
               ${locked ? `${lockText} · ${fmt.format(next.price)} 🪙` : `Mejorar · ${fmt.format(next.price)} 🪙`}
             </button>`
          : `<div class="up-next maxed">Equipo al máximo</div>`}
      </div>`;
  }

  function render() {
    coinsEl.textContent = `🪙 ${fmt.format(game.coins)}`;
    const baitUnlocked = (b) => game.rod >= b.reqRod && (b.reqZone !== 'abismo' || game.abyssUnlocked);
    const unlockedBaits = BAITS.filter(baitUnlocked).length;
    const baitRows = BAITS.map((b) => {
      const abyssLock = b.reqZone === 'abismo' && !game.abyssUnlocked;
      const rodLock = game.rod < b.reqRod;
      const locked = abyssLock || rodLock;
      const active = game.bait === b.id;
      const rigIcons = b.rigs.map((id) => RIGS.find((r) => r.id === id)?.icon ?? '').join(' ');
      const lockMsg = abyssLock
        ? '🔒 Requiere abrir El Abismo'
        : `🔒 Requiere Caña Nv${b.reqRod}`;
      return `
        <button class="bait-row${active ? ' active' : ''}${locked ? ' locked' : ''}"
                data-bait="${b.id}" ${locked ? 'disabled' : ''}>
          <span class="b-icon">${b.icon}</span>
          <span class="b-txt">
            <span class="b-name">${b.name}${b.reqZone === 'abismo' ? ' <em class="b-abyss">· abismo</em>' : b.legend ? ' <em>· leyenda</em>' : ''}${active ? ' <strong class="b-use">En uso</strong>' : ''}</span>
            <span class="b-desc">${locked ? lockMsg : b.desc}</span>
          </span>
          <span class="b-rigs" aria-hidden="true">${rigIcons}</span>
          <span class="b-cost">${b.cost === 0 ? 'gratis' : `${b.cost} 🪙`}</span>
        </button>`;
    }).join('');

    const shore = SPECIES.filter((s) => speciesZone(s) === 'orilla' && game.collection.has(s.id)).length;
    const sea = SPECIES.filter((s) => speciesZone(s) === 'medio' && game.collection.has(s.id)).length;
    const allZones = [...ZONES, CAVE_ZONE];
    const openZones = allZones.filter((z) =>
      z.id === 'orilla'
      || (z.id === 'medio' && game.boatUnlocked)
      || (z.id === 'abismo' && game.abyssUnlocked)
      || (z.id === 'cueva' && (game.abyssUnlocked || game.caveOpened || game.readyForOutro || game.completed))
    ).length;

    const zoneRows = allZones.map((z) => {
      let status, locked;
      if (z.id === 'orilla') { status = '✓ abierta'; locked = false; }
      else if (z.id === 'medio') {
        if (game.boatUnlocked) { status = '✓ abierta'; locked = false; }
        else { status = `🔒 orilla ${shore}/${SHORE_SPECIES}`; locked = true; }
      } else if (z.id === 'abismo') {
        if (game.abyssUnlocked) { status = '✓ abierta'; locked = false; }
        else { status = `🔒 mar ${sea}/${SEA_SPECIES}`; locked = true; }
      } else {
        if (game.completed || game.readyForOutro) { status = '✓ completada'; locked = false; }
        else if (game.caveOpened) { status = '✓ abierta'; locked = false; }
        else if (game.totemReceived) { status = '✨ tira el tótem al agua'; locked = true; }
        else if (game.abyssUnlocked) { status = '○ abierta (sin despertar)'; locked = true; }
        else { status = '🔒 Instala el motor y consigue el tótem'; locked = true; }
      }
      return `
        <div class="zone-row${locked ? ' locked' : ''}">
          <span class="z-dot" style="background:${escapeHtml(z.color)};box-shadow:0 0 9px ${escapeHtml(z.color)}"></span>
          <span class="z-name">${escapeHtml(z.name)}</span>
          <span class="z-range">${escapeHtml(z.desc)}</span>
          <span class="z-lock">${escapeHtml(status)}</span>
        </div>`;
    }).join('');

    body.innerHTML = `
      <section class="shop-sec">
        <h3><span>Equipo</span><small>1–3 Orilla · 4–6 Mar · 7–8 Abismo</small></h3>
        ${upgradeCard('🎣', 'Caña', (r) => `Alcance ≈ ${r.maxDist} m${r.maxDist > 18 ? ' · en la Orilla, 18' : ''}${r.level === 2 || r.level === 3 || r.level === 6 || r.level === 7 ? ' · desbloquea cebos' : ''}`, RODS, game.rod, 'rod')}
        ${upgradeCard('🌀', 'Carrete', (r) => `🛡 Freno ×${r.freno.toFixed(2).replace('.', ',')} · ⚙️ Recobrado ×${r.recobrado.toFixed(2).replace('.', ',')}`, REELS, game.reel, 'reel')}
        ${upgradeCard('🧵', 'Sedal', (l) => `Aguanta fuerza ${l.capacity.toFixed(2).replace('.', ',')}`, LINES, game.line, 'line')}
      </section>
      <section class="shop-sec">
        <h3><span>Cebos</span><small>${unlockedBaits}/${BAITS.length} disponibles · se pagan al lanzar</small></h3>
        <div class="bait-list">${baitRows}</div>
      </section>
      <section class="shop-sec">
        <h3><span>Zonas</span><small>${openZones}/${allZones.length} abiertas</small></h3>
        <div class="zone-list">${zoneRows}</div>
      </section>
      <p class="shop-foot">«El equipo del mar te lleva lejos, pero al Abismo solo se baja con acero negro y calamar frío.»</p>
    `;
  }

  function buy(arr, key, label, stat) {
    const next = arr[game[key]];
    if (!next) return;
    if (next.level >= ABYSS_TIER && !game.abyssUnlocked) { audio.play('deny'); toast('Ese nivel es del Abismo: habla con Tomás en el faro tras completar Mar Abierto', 'bad'); return; }
    if (next.level >= MAR_TIER && !game.boatUnlocked) { audio.play('deny'); toast('Ese nivel es del Mar: primero la barca', 'bad'); return; }
    if (game.coins < next.price) { audio.play('deny'); toast(`No tienes monedas para mejorar: ${label}`, 'bad'); return; }
    game.coins -= next.price;
    game[key] = next.level;
    audio.play('buy');
    toast(`${next.name} · ${stat(next)}`, 'warn');
    render();
    onChange();
  }

  function pickBait(id) {
    const b = BAITS.find((x) => x.id === id);
    if (!b || game.rod < b.reqRod || (b.reqZone === 'abismo' && !game.abyssUnlocked)) {
      audio.play('deny');
      return;
    }
    game.bait = id;
    audio.play('ui');
    render();
    onChange();
  }

  body.addEventListener('click', (e) => {
    const buyBtn = e.target.closest('[data-act]');
    if (buyBtn) {
      const act = buyBtn.dataset.act;
      if (act === 'rod') buy(RODS, 'rod', 'caña', (r) => `≈ ${r.maxDist} m`);
      else if (act === 'reel') buy(REELS, 'reel', 'carrete', (r) => `freno ×${r.freno.toFixed(2).replace('.', ',')}`);
      else buy(LINES, 'line', 'sedal', (l) => `fuerza ${l.capacity.toFixed(2).replace('.', ',')}`);
      return;
    }
    const bait = e.target.closest('[data-bait]');
    if (bait) pickBait(bait.dataset.bait);
  });

  function show() { open = true; render(); el.classList.add('on'); onOpen?.(); }
  function close() { if (!open) return; open = false; el.classList.remove('on'); onClose?.(); }
  return {
    get isOpen() { return open; },
    show, close,
    toggle() { open ? close() : show(); },
    refresh() { if (open) render(); },
  };
}