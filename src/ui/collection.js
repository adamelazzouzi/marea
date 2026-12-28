import {
  RARITY, RARITY_ORDER, SPECIES, ZONES, CAVE_ZONE, BAITS, RODS, LINES, REELS, WINDOWS, RIGS,
  SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES, AVAILABLE_SPECIES, TOTAL_SPECIES,
  speciesZone, isAvailable, zoneById, inWindow, rigById,
} from '../config.js';
import { canBite } from '../fish.js';
import { getFishPortrait } from './fishPortrait.js';
import { $, hhmm, fmt, escapeHtml } from './format.js';

// ---------- Cuaderno de campo ----------
const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
const LAM = new Map(SPECIES.map((s, i) => [s.id, i + 1]));

function fishSVG(sp, got) {
  const maxL = 2.15;
  const Lpx = 34 + (Math.min(sp.len, maxL) / maxL) * 58;
  const ratio = sp.height / Math.max(sp.len, 0.4);
  const Hpx = Math.max(10, Math.min(50, Lpx * ratio * 1.15));
  const cx = 66, cy = 30;
  const rx = Lpx / 2, ry = Hpx / 2;
  const x0 = cx - rx;
  const tw = Math.max(7, Lpx * 0.16);
  const th = Math.max(7, ry * 1.0);
  const dorsal = Math.max(5, ry * 0.55);
  const cBody = got ? css(sp.color) : '#26343f';
  const cFin = got ? css(sp.fin) : '#1d2a33';
  const cBelly = got ? css(sp.belly) : '#26343f';
  const eye = got
    ? `<circle cx="${cx + rx * 0.6}" cy="${cy - ry * 0.2}" r="2.3" fill="#0d141a"/><circle cx="${cx + rx * 0.64}" cy="${cy - ry * 0.24}" r="0.8" fill="#f4f8fa"/>`
    : `<text x="${cx}" y="${cy + 5}" text-anchor="middle" class="jr-q">?</text>`;
  return `<svg viewBox="0 0 124 62" class="jr-fish" aria-hidden="true">
    <polygon points="${x0 + 4},${cy} ${x0 - tw},${cy - th} ${x0 - tw * 0.4},${cy} ${x0 - tw},${cy + th}" fill="${cFin}"/>
    <polygon points="${cx + rx * 0.05},${cy - ry * 0.75} ${cx - rx * 0.22},${cy - ry - dorsal} ${cx - rx * 0.45},${cy - ry * 0.55}" fill="${cFin}"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${cBody}"/>
    <ellipse cx="${cx}" cy="${cy + ry * 0.35}" rx="${rx * 0.72}" ry="${ry * 0.5}" fill="${cBelly}" opacity="${got ? 0.5 : 0}"/>
    <polygon points="${cx - rx * 0.05},${cy + ry * 0.5} ${cx - rx * 0.32},${cy + ry + Math.max(4, ry * 0.35)} ${cx - rx * 0.42},${cy + ry * 0.35}" fill="${cFin}" opacity="0.95"/>
    <polygon points="${cx + rx * 0.2},${cy + ry * 0.15} ${cx - rx * 0.05},${cy + ry * 0.75} ${cx + rx * 0.05},${cy - ry * 0.05}" fill="${cFin}" opacity="0.8"/>
    ${eye}
  </svg>`;
}

const TABS = [
  { id: 'peces', label: 'Especies', icon: '🐟' },
  { id: 'zonas', label: 'Zonas', icon: '🗺' },
  { id: 'equipo', label: 'Equipo', icon: '🎣' },
  { id: 'camino', label: 'El camino', icon: '🧭' },
];
const STATUS = [
  { id: 'all', label: 'Todas' },
  { id: 'got', label: '✓ Registradas' },
  { id: 'todo', label: '🔒 Pendientes' },
  { id: 'now', label: '🎯 Ahora' },
];
const WINDOW_CHIPS = [{ id: 'all', label: 'Todas', color: '#9fb6c2' },
  ...Object.entries(WINDOWS).map(([id, w]) => ({ id, label: `${w.icon} ${w.label}`, color: w.color }))];
const RIG_CHIPS = [{ id: 'all', label: 'Todos', color: '#9fb6c2' },
  ...RIGS.map((r) => ({ id: r.id, label: `${r.icon} ${r.name}`, color: '#3ee6a8' }))];

function windowBadge(sp) {
  const w = sp.window ? WINDOWS[sp.window] : null;
  if (!w) return { label: '🌗 Siempre', color: '#9fb6c2', hours: 'cualquier hora' };
  return { label: `${w.icon} ${w.label}`, color: w.color, hours: `${hhmm(w.from)}–${hhmm(w.to)}` };
}
function baitIcons(sp) {
  if (!sp.baits) return sp.legend ? '🥄 🪝 🐦 💡 💠' : '🍞 🪱 🦐 ✨';
  return sp.baits.map((id) => BAITS.find((b) => b.id === id)?.icon ?? id).join(' ');
}
function baitNames(sp) {
  if (!sp.baits) return sp.legend ? 'cualquier señuelo' : 'cualquier cebo';
  return sp.baits.map((id) => BAITS.find((b) => b.id === id)?.name ?? id).join(' · ');
}

export function createCollection({ canOpen, onCollection, onCollectionClose }) {
  const el = $('collection');
  const grid = $('col-grid');
  const page = $('jr-page');
  const empty = $('col-empty');
  const nowEl = $('col-now');
  const sealEl = $('jr-seal');
  const sealN = $('jr-seal-n');
  const sealT = $('jr-seal-t');
  const subEl = $('jr-sub');
  const zonesEl = $('jr-zones');
  const tabsEl = $('jr-tabs');
  const fZone = $('jr-fzone');
  const fStatus = $('jr-fstatus');
  const fWindow = $('jr-fwindow');
  const fRig = $('jr-frig');
  const searchEl = $('jr-search');
  const sortEl = $('jr-sort');
  const footEl = $('jr-foot');

  let open = false;
  let tab = 'peces';
  let zone = 'all';
  let status = 'all';
  let win = 'all';
  let rig = 'all';
  let sort = 'zona';
  let query = '';
  let expanded = null;
  let game = null;
  let hour = 18;
  let spot = 'chair';

  const zoneCount = (id) => SPECIES.filter((s) => !s.legend && speciesZone(s) === id && game?.collection.has(s.id)).length;
  const total = () => zoneCount('orilla') + zoneCount('medio') + zoneCount('abismo');
  const hasRey = () => !!game?.collection.has('rey');
  const currentZoneId = () => (spot === 'cave' ? 'cueva' : spot === 'abyss' ? 'abismo' : spot === 'boat' ? 'medio' : 'orilla');
  const legendOpen = () => !!(game?.allDone || game?.completed || hasRey());

  function chip(c, active, attr) {
    return `<button type="button" class="jr-chip${active ? ' on' : ''}" data-${escapeHtml(attr)}="${escapeHtml(c.id)}"
      style="--chip:${escapeHtml(c.color ?? '#3ee6a8')}">${escapeHtml(c.label)}</button>`;
  }
  function buildChips() {
    fZone.innerHTML = [{ id: 'all', label: 'Todas', color: '#3ee6a8' },
      ...[...ZONES, CAVE_ZONE].map((z) => ({ id: z.id, label: `${z.icon} ${z.short}`, color: z.color }))]
      .map((c) => chip(c, c.id === zone, 'zone')).join('');
    fStatus.innerHTML = STATUS.map((c) => chip(c, c.id === status, 'status')).join('');
    fWindow.innerHTML = WINDOW_CHIPS.map((c) => chip(c, c.id === win, 'window')).join('');
    fRig.innerHTML = RIG_CHIPS.map((c) => chip(c, c.id === rig, 'rig')).join('');
  }

  fZone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-zone]'); if (!b) return;
    zone = b.dataset.zone; buildChips(); paint();
  });
  fStatus.addEventListener('click', (e) => {
    const b = e.target.closest('[data-status]'); if (!b) return;
    status = b.dataset.status; buildChips(); paint();
  });
  fWindow.addEventListener('click', (e) => {
    const b = e.target.closest('[data-window]'); if (!b) return;
    win = b.dataset.window; buildChips(); paint();
  });
  fRig.addEventListener('click', (e) => {
    const b = e.target.closest('[data-rig]'); if (!b) return;
    rig = b.dataset.rig; buildChips(); paint();
  });
  searchEl.addEventListener('input', () => { query = searchEl.value.trim().toLowerCase(); paint(); });
  sortEl.addEventListener('change', () => { sort = sortEl.value; paint(); });

  tabsEl.innerHTML = TABS.map((t) =>
    `<button type="button" class="jr-tab${t.id === tab ? ' on' : ''}" data-tab="${escapeHtml(t.id)}">
      <span>${escapeHtml(t.icon)}</span>${escapeHtml(t.label)}</button>`).join('');
  tabsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    tab = b.dataset.tab;
    expanded = null;
    for (const n of tabsEl.children) n.classList.toggle('on', n.dataset.tab === tab);
    paint();
  });

  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]'); if (!b) return;
    expanded = expanded === b.dataset.id ? null : b.dataset.id;
    paint();
  });
  $('collection-btn').addEventListener('click', () => toggleCollection());
  $('col-close').addEventListener('click', () => closeCollection());

  function toggleCollection() {
    if (open) {
      closeCollection();
    } else {
      if (canOpen && !canOpen()) return;
      open = true;
      el.classList.add('on');
      onCollection?.();
    }
  }
  function closeCollection(silent = false) {
    if (!open) return;
    open = false;
    el.classList.remove('on');
    if (!silent) onCollectionClose?.();
  }

  function paintCover() {
    const w = hasRey();
    const got = total() + (w ? 1 : 0);
    const denom = legendOpen() ? TOTAL_SPECIES : AVAILABLE_SPECIES;
    const pct = Math.round((got / denom) * 100);
    sealN.textContent = String(got);
    sealT.textContent = `/${denom}`;
    sealEl.style.setProperty('--p', String(pct));
    sealEl.title = `${pct} % del cuaderno`;
    subEl.innerHTML = w
      ? `👑 ${TOTAL_SPECIES}/${TOTAL_SPECIES} registrado · La leyenda se ha cumplido`
      : game?.allDone
        ? `👑 ${AVAILABLE_SPECIES}/${TOTAL_SPECIES} registrado · La Cueva del Rey está abierta al norte`
        : `${pct} % registrado · ${game?.abyssUnlocked ? '🕳 Abismo abierto' : game?.boatUnlocked ? '🚤 barca tuya' : '🔒 barca bloqueada'}`;
    zonesEl.innerHTML = [
      { z: ZONES[0], n: zoneCount('orilla'), max: SHORE_SPECIES },
      { z: ZONES[1], n: zoneCount('medio'), max: SEA_SPECIES },
      { z: ZONES[2], n: zoneCount('abismo'), max: ABYSS_SPECIES },
    ].map(({ z, n, max }) => `
      <div class="jr-zbar" style="--c:${escapeHtml(z.color)}">
        <div class="jr-zbar-top"><span>${escapeHtml(z.icon)} ${escapeHtml(z.name)}</span><b>${n}/${max}</b></div>
        <div class="jr-zbar-track"><div class="jr-zbar-fill" style="width:${(n / max) * 100}%"></div></div>
      </div>`).join('');
    footEl.textContent = w
      ? '«El Rey de la Marea ya descansa en estas páginas. La cueva se ha cerrado para siempre; la cala sigue siendo tuya.»'
      : game?.allDone
        ? '«Más allá del Abismo se abre la cueva del tragaluz dorado. Solo un señuelo podrá sacar al Rey.»'
        : game?.abyssUnlocked
          ? '«En la fosa negra mandan el calamar abisal, el jig y tu lámpara. Refuerza tu equipo al nivel 7 y 8.»'
          : game?.boatUnlocked
            ? '«La barca ya es tuya. Vacía el mar abierto y habla con Tomás en el faro para conseguir el motor.»'
            : '«Cada pez tiene su hora, su cebo y su aparejo. Completa la orilla y Tomás vendrá al muelle.»';
  }

  function paintNow() {
    const baitId = game?.bait ?? 'pan';
    const bait = BAITS.find((b) => b.id === baitId) ?? BAITS[0];
    const zid = currentZoneId();
    if (zid === 'cueva') {
      nowEl.innerHTML =
        `<div class="jr-now-head">${escapeHtml(hhmm(hour))} · ${escapeHtml(bait.icon)} ${escapeHtml(bait.name)}</div>` +
        `<div class="jr-now-body">En <b style="color:#ffd54a">La Cueva del Rey</b> solo habita ` +
        `<b>El Rey de la Marea</b> · usa cualquier <b>señuelo</b>.</div>`;
      return;
    }
    const list = SPECIES.filter((s) => canBite(s, zid, baitId, hour));
    const fresh = list.filter((s) => !game?.collection.has(s.id));
    const z = zoneById(zid);
    nowEl.innerHTML =
      `<div class="jr-now-head">${escapeHtml(hhmm(hour))} · ${escapeHtml(bait.icon)} ${escapeHtml(bait.name)}</div>` +
      `<div class="jr-now-body">En <b style="color:${escapeHtml(z.color)}">${escapeHtml(z.name)}</b> con este cebo (según el aparejo) pueden picar ` +
      `<b>${list.length}</b> especies${fresh.length ? ` · <b>${fresh.length}</b> sin registrar` : ' · ya las tienes todas'}.</div>`;
  }

  function speciesList() {
    const baitId = game?.bait ?? 'pan';
    const zid = currentZoneId();
    let list = SPECIES.filter((sp) => {
      const sz = sp.legend ? 'cueva' : speciesZone(sp);
      if (zone !== 'all' && sz !== zone) return false;
      if (rig !== 'all' && sp.rig !== rig) return false;
      const got = game?.collection.has(sp.id);
      const avail = isAvailable(sp) || (sp.legend && legendOpen());
      if (status === 'got' && !got) return false;
      if (status === 'todo' && (got || !avail)) return false;
      if (status === 'now') {
        if (zid === 'cueva') return !!sp.legend && !game?.completed;
        if (!canBite(sp, zid, baitId, hour)) return false;
      }
      if (win !== 'all' && (sp.window ?? 'all') !== win) return false;
      if (query && !sp.name.toLowerCase().includes(query)) return false;
      return true;
    });
    const rank = (s) => RARITY_ORDER.indexOf(s.rarity);
    const zRank = (s) => ['orilla', 'medio', 'abismo', 'cueva'].indexOf(s.legend ? 'cueva' : speciesZone(s));
    list = list.slice().sort((a, b) => {
      if (sort === 'nombre') return a.name.localeCompare(b.name, 'es');
      if (sort === 'rareza') return rank(b) - rank(a) || a.name.localeCompare(b.name, 'es');
      if (sort === 'tam') return b.maxCm - a.maxCm;
      return zRank(a) - zRank(b) || rank(a) - rank(b) || a.name.localeCompare(b.name, 'es');
    });
    return list;
  }

  function plate(sp) {
    const got = game?.collection.get(sp.id);
    const avail = isAvailable(sp) || (sp.legend && legendOpen());
    const z = sp.legend
      ? { color: '#ffd54a', icon: '👑', short: 'Cueva' }
      : zoneById(speciesZone(sp));
    const rar = RARITY[sp.rarity];
    const rg = rigById(sp.rig);
    const wb = windowBadge(sp);
    const isOpen = expanded === sp.id;
    const baitId = game?.bait ?? 'pan';
    const zid = currentZoneId();
    const liveZone = sp.legend ? zid === 'cueva' : (speciesZone(sp) === zid && avail);
    const liveHour = !sp.window || inWindow(hour, WINDOWS[sp.window]);
    const liveBait = sp.legend
      ? !!BAITS.find((b) => b.id === baitId)?.rigs?.includes('senuelo')
      : (!sp.baits || sp.baits.includes(baitId));
    const canNow = sp.legend
      ? (zid === 'cueva' && !game?.completed)
      : (avail && zid !== 'cueva' && canBite(sp, zid, baitId, hour));
    const last = game?.lastCatchId === sp.id;
    const lam = String(LAM.get(sp.id)).padStart(2, '0');
    const rec = sp.legend
      ? got
        ? `<span class="jr-rec-ok">👑 Mejor ${got.bestCm} cm · ×${got.count}</span>`
        : game?.allDone
          ? '<span class="jr-rec-no">👑 Te espera en La Cueva del Rey</span>'
          : `<span class="jr-soon-tag">🔒 Requiere ${AVAILABLE_SPECIES}/${AVAILABLE_SPECIES}</span>`
      : !avail
        ? '<span class="jr-soon-tag">🔒 Bloqueado</span>'
        : got
          ? `<span class="jr-rec-ok">Mejor ${got.bestCm} cm · ×${got.count}</span>`
          : '<span class="jr-rec-no">🔒 Sin capturar</span>';
    const portrait = getFishPortrait(sp.id, !!got);
    const fishArt = portrait
      ? `<img src="${portrait}" alt="" class="jr-fish jr-portrait${got ? '' : ' sil'}" decoding="async" />${got ? '' : '<span class="jr-q-badge" aria-hidden="true">?</span>'}`
      : fishSVG(sp, !!got);
    return `<button type="button" class="jr-plate${got ? ' got' : ''}${avail ? '' : ' soon'}${isOpen ? ' open' : ''}"
        data-id="${escapeHtml(sp.id)}" style="--z:${escapeHtml(z.color)}">
      <span class="jr-vit">
        ${fishArt}
        <span class="jr-lam">Lám. ${lam}</span>
        ${last ? '<em class="jr-last">última</em>' : ''}
      </span>
      <span class="jr-pinfo">
        <span class="jr-phead">
          <span class="jr-name">${escapeHtml(sp.name)}</span>
          <span class="jr-rar" style="--c:${escapeHtml(rar.color)}">${escapeHtml(rar.label)}</span>
        </span>
        <span class="jr-tags">
          <span class="jr-tag" style="--c:${escapeHtml(z.color)}">${escapeHtml(z.icon)} ${escapeHtml(z.short)}</span>
          <span class="jr-tag" style="--c:#3ee6a8">${escapeHtml(rg.icon)} ${escapeHtml(rg.name)}</span>
          <span class="jr-tag" style="--c:${escapeHtml(wb.color)}">${escapeHtml(wb.label)}</span>
          ${canNow ? '<span class="jr-tag jr-tag-now" style="--c:#3ee6a8">🎯 puede picar</span>' : ''}
        </span>
        <span class="jr-baits">${escapeHtml(baitIcons(sp))}</span>
        <span class="jr-rec">${rec}</span>
        ${isOpen ? '' : '<span class="jr-hint">pulsa para abrir la lámina</span>'}
      </span>
      ${isOpen ? `<span class="jr-more">
        <span class="jr-note">«${escapeHtml(sp.note)}»</span>
        <span class="jr-kv"><i>Aparejo</i><b>${escapeHtml(rg.icon)} ${escapeHtml(rg.name)}${sp.legend ? ' (obligatorio)' : ''}</b></span>
        <span class="jr-kv"><i>Horario</i><b>${escapeHtml(wb.hours)}</b></span>
        <span class="jr-kv"><i>Cebos</i><b>${escapeHtml(baitNames(sp))}</b></span>
        <span class="jr-kv"><i>Tamaño</i><b>${sp.minCm}–${sp.maxCm} cm</b></span>
        <span class="jr-kv"><i>Valor base</i><b>${fmt.format(sp.value)} 🪙</b></span>
        <span class="jr-kv"><i>Fuerza</i><b>${sp.power.toFixed(2).replace('.', ',')}</b></span>
        ${sp.legend
          ? `<span class="jr-live">${got
            ? `<em class="ok">✓ Rey de la Marea capturado · ${TOTAL_SPECIES}/${TOTAL_SPECIES}</em>`
            : game?.allDone
              ? `<em class="${liveZone ? 'ok' : ''}">${liveZone ? '✓' : '✗'} en La Cueva del Rey</em><em class="ok">✓ cualquier hora</em><em class="${liveBait ? 'ok' : ''}">${liveBait ? '✓' : '✗'} señuelo equipado</em>`
              : `<em>🔒 Completa las ${AVAILABLE_SPECIES} especies para abrir La Cueva del Rey</em>`}</span>`
          : `<span class="jr-live">
            <em class="${liveZone ? 'ok' : ''}">${liveZone ? '✓' : '✗'} en tu zona (${escapeHtml(zid === 'cueva' ? 'La Cueva' : zoneById(zid).name)})</em>
            <em class="${liveHour ? 'ok' : ''}">${liveHour ? '✓' : '✗'} dentro de su hora</em>
            <em class="${liveBait ? 'ok' : ''}">${liveBait ? '✓' : '✗'} con tu cebo actual</em>
          </span>`}
      </span>` : ''}
    </button>`;
  }

  function zonesPage() {
    const baseCards = ZONES.map((z) => {
      const id = z.id;
      const max = id === 'orilla' ? SHORE_SPECIES : id === 'medio' ? SEA_SPECIES : ABYSS_SPECIES;
      const n = zoneCount(id);
      const names = SPECIES.filter((s) => !s.legend && speciesZone(s) === id).map((s) => s.name);
      const access = id === 'orilla'
        ? '✓ Desde la silla del muelle'
        : id === 'medio'
          ? (game?.boatUnlocked ? '✓ Con tu barca, en la zona de pesca' : '🔒 Vacía la orilla y construye la barca con Tomás')
          : (game?.abyssUnlocked ? '✓ Con tu barca, más allá del arco (Tab destino)' : '🔒 Vacía Mar Abierto y pide el motor a Tomás en el faro');
      const locked = (id === 'medio' && !game?.boatUnlocked) || (id === 'abismo' && !game?.abyssUnlocked);
      return `<div class="jr-card${locked ? ' soon' : ''}" style="--c:${escapeHtml(z.color)}">
        <div class="jr-card-head">
          <span class="jr-card-icon">${escapeHtml(z.icon)}</span>
          <div><h3>${escapeHtml(z.name)}</h3><span>${escapeHtml(z.tag)} · techo ${escapeHtml(z.reach)} m</span></div>
          <b class="jr-card-n">${n}/${max}</b>
        </div>
        <div class="jr-card-body">
          <p>${escapeHtml(z.mood)}</p>
          <div class="jr-kv"><i>Acceso</i><b>${escapeHtml(access)}</b></div>
          <div class="jr-kv"><i>Límite</i><b>${escapeHtml(z.desc)}</b></div>
          <div class="jr-zbar-track"><div class="jr-zbar-fill" style="width:${(n / max) * 100}%;background:${escapeHtml(z.color)}"></div></div>
          <div class="jr-list">${names.map((nm) => `<span>${escapeHtml(nm)}</span>`).join('')}</div>
        </div>
      </div>`;
    });
    const reyGot = hasRey();
    const caveLocked = !game?.caveOpened && !game?.completed && !reyGot;
    const caveAccess = game?.completed || reyGot
      ? '✓ Completada · la cueva descansa sellada'
      : game?.caveOpened
        ? '✓ Abierta al norte del Abismo (solo señuelo)'
        : `🔒 Completa ${AVAILABLE_SPECIES}/${AVAILABLE_SPECIES} y consigue el tótem`;
    baseCards.push(`<div class="jr-card${caveLocked ? ' soon' : ''}" style="--c:${escapeHtml(CAVE_ZONE.color)}">
      <div class="jr-card-head">
        <span class="jr-card-icon">${escapeHtml(CAVE_ZONE.icon)}</span>
        <div><h3>${escapeHtml(CAVE_ZONE.name)}</h3><span>${escapeHtml(CAVE_ZONE.tag)} · techo ${escapeHtml(CAVE_ZONE.reach)} m</span></div>
        <b class="jr-card-n">${reyGot ? 1 : 0}/1</b>
      </div>
      <div class="jr-card-body">
        <p>${escapeHtml(CAVE_ZONE.mood)}</p>
        <div class="jr-kv"><i>Acceso</i><b>${escapeHtml(caveAccess)}</b></div>
        <div class="jr-kv"><i>Límite</i><b>${escapeHtml(CAVE_ZONE.desc)}</b></div>
        <div class="jr-zbar-track"><div class="jr-zbar-fill" style="width:${reyGot ? 100 : 0}%;background:${escapeHtml(CAVE_ZONE.color)}"></div></div>
        <div class="jr-list"><span>Rey de la Marea</span></div>
      </div>
    </div>`);
    return baseCards.join('');
  }

  function gearPage() {
    const rows = (arr, cur, label, stat) => arr.map((it) => `
      <div class="jr-kv${it.level === cur ? ' on' : ''}">
        <i>${escapeHtml(label)} Nv${escapeHtml(it.level)}${it.level === cur ? ' · actual' : it.level >= 7 ? ' · abismo' : it.level >= 4 ? ' · mar' : ''}</i>
        <b>${escapeHtml(it.name)} · ${escapeHtml(stat(it))}${it.price ? ` · ${escapeHtml(fmt.format(it.price))} 🪙` : ' · inicial'}</b>
      </div>`).join('');
    const baits = BAITS.map((b) => `
      <div class="jr-kv${game?.bait === b.id ? ' on' : ''}">
        <i>${escapeHtml(b.icon)} ${escapeHtml(b.name)}${game?.bait === b.id ? ' · en uso' : ''}${b.reqZone === 'abismo' ? ' · abismo' : ''}</i>
        <b>${b.cost === 0 ? 'gratis' : `${escapeHtml(b.cost)} 🪙 por lance`}${b.reqRod > 1 ? ` · caña Nv${escapeHtml(b.reqRod)}` : ''}</b>
      </div>`).join('');
    return `<div class="jr-card" style="--c:#ffb347">
        <div class="jr-card-head"><span class="jr-card-icon">🎣</span><div><h3>Cañas</h3><span>Niveles 7–8 exclusivos del Abismo</span></div></div>
        <div class="jr-card-body">${rows(RODS, game?.rod ?? 1, 'Caña', (r) => `≈ ${r.maxDist} m`)}</div>
      </div>
      <div class="jr-card" style="--c:#3ee6a8">
        <div class="jr-card-head"><span class="jr-card-icon">🌀</span><div><h3>Carretes</h3><span>🛡 Freno · ⚙️ Recobrado</span></div></div>
        <div class="jr-card-body">${rows(REELS, game?.reel ?? 1, 'Carrete', (r) => `freno ×${r.freno.toFixed(2).replace('.', ',')} · recobrado ×${r.recobrado.toFixed(2).replace('.', ',')}`)}</div>
      </div>
      <div class="jr-card" style="--c:#5fd0ff">
        <div class="jr-card-head"><span class="jr-card-icon">🧵</span><div><h3>Sedales</h3><span>Fuerza que aguantan</span></div></div>
        <div class="jr-card-body">${rows(LINES, game?.line ?? 1, 'Sedal', (l) => `fuerza ${l.capacity.toFixed(2).replace('.', ',')}`)}</div>
      </div>
      <div class="jr-card" style="--c:#e05fd0">
        <div class="jr-card-head"><span class="jr-card-icon">🦑</span><div><h3>Cebos</h3><span>Se pagan al lanzar · 2 exclusivos del Abismo</span></div></div>
        <div class="jr-card-body">${baits}</div>
      </div>`;
  }

  function roadPage() {
    const shore = zoneCount('orilla');
    const sea = zoneCount('medio');
    const abyss = zoneCount('abismo');
    const reyGot = hasRey();
    const steps = [
      { ok: shore >= SHORE_SPECIES, txt: `Vaciar La Orilla · ${shore}/${SHORE_SPECIES}` },
      { ok: !!game?.boatUnlocked || ['talk', 'gather', 'build', 'done'].includes(game?.boatQuest), txt: 'Descansar en la choza o contemplar el atardecer en el mirador' },
      { ok: !!game?.boatUnlocked, txt: 'Reunir materiales y construir la barca con Tomás' },
      { ok: sea >= SEA_SPECIES, txt: `Vaciar Mar Abierto · ${sea}/${SEA_SPECIES}` },
      { ok: !!game?.motorUnlocked || !!game?.abyssUnlocked, txt: 'Hablar con Tomás en el faro para instalar el motor' },
      { ok: abyss >= ABYSS_SPECIES, txt: `Vaciar El Abismo · ${abyss}/${ABYSS_SPECIES}` },
      {
        ok: reyGot,
        txt: reyGot
          ? `El Rey de la Marea · ${TOTAL_SPECIES}/${TOTAL_SPECIES} registrado`
          : game?.totemReceived
            ? 'Abrir La Cueva del Rey con el tótem y pescarlo con señuelo'
            : `La Cueva del Rey · completa ${AVAILABLE_SPECIES}/${AVAILABLE_SPECIES} para recibir el tótem`,
      },
    ];
    const banner = reyGot
      ? `<div class="jr-banner">👑 <b>Has completado Marea (${TOTAL_SPECIES}/${TOTAL_SPECIES}).</b> El Rey de la Marea ya forma parte del cuaderno.</div>`
      : game?.allDone
        ? `<div class="jr-banner">👑 <b>${AVAILABLE_SPECIES}/${AVAILABLE_SPECIES} registrado.</b> Consigue el tótem dorado de Tomás y entra en La Cueva del Rey.</div>`
        : '';
    return banner + `<div class="jr-card" style="--c:#ffd54a">
      <div class="jr-card-head"><span class="jr-card-icon">🧭</span><div><h3>El camino</h3><span>De la choza a La Cueva del Rey</span></div></div>
      <div class="jr-card-body">
        <ul class="jr-road">${steps.map((s) =>
          `<li class="jr-step${s.ok ? ' ok' : ''}"><span>${s.ok ? '✓' : '✗'}</span>${escapeHtml(s.txt)}</li>`).join('')}</ul>
        <p class="jr-note">«Primero la cala, luego el mar, después la fosa negra y al final el tragaluz dorado.»</p>
      </div>
    </div>`;
  }

  function paint() {
    if (!game) return;
    el.dataset.tab = tab;
    paintCover();
    paintNow();
    if (tab === 'peces') {
      const list = speciesList();
      empty.style.display = list.length ? 'none' : 'block';
      grid.innerHTML = list.map(plate).join('');
      page.innerHTML = '';
    } else {
      empty.style.display = 'none';
      grid.innerHTML = '';
      page.innerHTML = tab === 'zonas' ? zonesPage() : tab === 'equipo' ? gearPage() : roadPage();
    }
  }

  function renderCollection(g, h, s = 'chair') {
    game = g;
    hour = h;
    spot = s;
    buildChips();
    sortEl.value = sort;
    paint();
  }
  function updateLegendChecks() { if (tab === 'camino') paint(); }

  buildChips();
  return {
    get isOpen() { return open; },
    closeCollection,
    toggleCollection,
    renderCollection,
    updateLegendChecks,
  };
}