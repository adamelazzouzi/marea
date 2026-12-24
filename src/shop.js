import { RODS, REELS, LINES, BAITS, ZONES, RIGS, SHORE_SPECIES, SPECIES, speciesZone, MAR_TIER } from './config.js';

// ---------- Tienda del farero ----------
// Se adapta a las zonas: los niveles 1-3 son de la Orilla y los 4-6 del Mar,
// que se bloquean hasta que tienes la barca. Todo sale de las tablas de config.
const fmt = new Intl.NumberFormat('es-ES');
const zoneIcon = (level) => level >= MAR_TIER ? '🌊' : '🏖';
const pips = (level) =>
  Array.from({ length: 6 }, (_, i) =>
    `<i class="${i < level ? 'on' : ''} ${i < MAR_TIER - 1 ? 'pip-orilla' : 'pip-mar'}"></i>`).join('');

export function createShop({ game, audio, toast, onChange }) {
  const el = document.getElementById('shop');
  const body = document.getElementById('shop-body');
  const coinsEl = document.getElementById('shop-coins');
  document.getElementById('shop-close').addEventListener('click', () => close());
  let open = false;

  function upgradeCard(icon, title, stat, arr, level, act) {
    const cur = arr[level - 1];
    const next = arr[level];
    const marTier = !!next && next.level >= MAR_TIER;
    const locked = marTier && !game.boatUnlocked;
    const zoneState = !next ? 'max' : (marTier ? 'mar' : 'orilla');
    const zoneLabel = !next ? '★ Máximo' : `${zoneIcon(next.level)} ${marTier ? 'Mar' : 'Orilla'}`;
    return `
      <div class="up-card${locked ? ' locked' : ''}${!next ? ' maxed' : ''}" data-zone="${zoneState}">
        <div class="up-top">
          <span class="up-icon">${icon}</span>
          <div class="up-txt">
            <div class="up-name">
              <span>${title}</span>
              <span class="up-lvl">Nv ${level}/6</span>
              <span class="up-zone ${zoneState}">${zoneLabel}</span>
            </div>
            <div class="up-stat">${stat(cur)}</div>
          </div>
          <span class="pips" aria-label="Nivel ${level} de 6">${pips(level)}</span>
        </div>
        ${next
          ? `<div class="up-next">Siguiente: <b>${next.name}</b> · ${stat(next)}</div>
             <button class="buy" data-act="${act}" ${game.coins < next.price || locked ? 'disabled' : ''}>
               ${locked ? `🔒 Mar Abierto · ${fmt.format(next.price)} 🪙` : `Mejorar · ${fmt.format(next.price)} 🪙`}
             </button>`
          : `<div class="up-next maxed">Equipo al máximo</div>`}
      </div>`;
  }

  function render() {
    coinsEl.textContent = `🪙 ${fmt.format(game.coins)}`;
    const unlockedBaits = BAITS.filter((b) => game.rod >= b.reqRod).length;
    const baitRows = BAITS.map((b) => {
      const locked = game.rod < b.reqRod;
      const active = game.bait === b.id;
      const rigIcons = b.rigs.map((id) => RIGS.find((r) => r.id === id)?.icon ?? '').join(' ');
      return `
        <button class="bait-row${active ? ' active' : ''}${locked ? ' locked' : ''}"
                data-bait="${b.id}" ${locked ? 'disabled' : ''}>
          <span class="b-icon">${b.icon}</span>
          <span class="b-txt">
            <span class="b-name">${b.name}${b.legend ? ' <em>· leyenda</em>' : ''}${active ? ' <strong class="b-use">En uso</strong>' : ''}</span>
            <span class="b-desc">${locked ? `🔒 Requiere Caña Nv${b.reqRod}` : b.desc}</span>
          </span>
          <span class="b-rigs" aria-hidden="true">${rigIcons}</span>
          <span class="b-cost">${b.cost === 0 ? 'gratis' : `${b.cost} 🪙`}</span>
        </button>`;
    }).join('');

    const shore = SPECIES.filter((s) => speciesZone(s) === 'orilla' && game.collection.has(s.id)).length;
    const openZones = ZONES.filter((z) => !z.soon && (z.id === 'orilla' || game.boatUnlocked)).length;
    const zoneRows = ZONES.map((z) => {
      let status, locked;
      if (z.soon) { status = '🕓 próximamente'; locked = true; }
      else if (z.id === 'orilla') { status = '✓ abierta'; locked = false; }
      else if (game.boatUnlocked) { status = '✓ abierta'; locked = false; }
      else { status = `🔒 orilla ${shore}/${SHORE_SPECIES}`; locked = true; }
      return `
        <div class="zone-row${locked ? ' locked' : ''}">
          <span class="z-dot" style="background:${z.color};box-shadow:0 0 9px ${z.color}"></span>
          <span class="z-name">${z.name}</span>
          <span class="z-range">${z.desc}</span>
          <span class="z-lock">${status}</span>
        </div>`;
    }).join('');

    body.innerHTML = `
      <section class="shop-sec">
        <h3><span>Equipo</span><small>1–3 Orilla · 4–6 Mar</small></h3>
        ${upgradeCard('🎣', 'Caña', (r) => `Alcance ≈ ${r.maxDist} m${r.maxDist > 18 ? ' · en la Orilla, 18' : ''}${r.level === 2 || r.level === 3 ? ' · desbloquea cebos' : ''}`, RODS, game.rod, 'rod')}
        ${upgradeCard('🌀', 'Carrete', (r) => `🛡 Freno ×${r.freno.toFixed(2).replace('.', ',')} · ⚙️ Recobrado ×${r.recobrado.toFixed(2).replace('.', ',')}`, REELS, game.reel, 'reel')}
        ${upgradeCard('🧵', 'Sedal', (l) => `Aguanta fuerza ${l.capacity.toFixed(2).replace('.', ',')}`, LINES, game.line, 'line')}
      </section>
      <section class="shop-sec">
        <h3><span>Cebos</span><small>${unlockedBaits}/${BAITS.length} disponibles · se pagan al lanzar</small></h3>
        <div class="bait-list">${baitRows}</div>
      </section>
      <section class="shop-sec">
        <h3><span>Zonas</span><small>${openZones}/${ZONES.length} abiertas</small></h3>
        <div class="zone-list">${zoneRows}</div>
      </section>
      <p class="shop-foot">«El freno del carrete no deja al pez romper el sedal, chico. Y el equipo del mar no se lo doy a quien no se lo ha ganado.»</p>
    `;
  }

  function buy(arr, key, label, stat) {
    const next = arr[game[key]];
    if (!next) return;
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
    if (!b || game.rod < b.reqRod) { audio.play('deny'); return; }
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

  function show() { open = true; render(); el.classList.add('on'); }
  function close() { open = false; el.classList.remove('on'); }
  return {
    get isOpen() { return open; },
    show, close,
    toggle() { open ? close() : show(); },
    refresh() { if (open) render(); },
  };
}