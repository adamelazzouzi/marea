import { CATCHABLE_SPECIES, TOTAL_SPECIES, QUALITY } from './config.js';

const fmt = new Intl.NumberFormat('es-ES');
const pct = (v) => `${Math.round(v * 100)} %`;
const dex = (n, i) => {
  const showTotal = i?.completed || i?.allDone || n > CATCHABLE_SPECIES;
  const max = showTotal ? TOTAL_SPECIES : CATCHABLE_SPECIES;
  return `${Math.min(n, max)}/${max}`;
};

const CSS = `
#menu-overlay {
  position: fixed; inset: 0; z-index: 45; display: none; align-items: center; justify-content: center; padding: 20px;
  background:
    radial-gradient(110% 70% at 50% 0%, rgba(62,230,168,.10), transparent 60%),
    rgba(4, 9, 16, .70);
  backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
}
#menu-overlay.postgame {
  background:
    radial-gradient(115% 75% at 50% 0%, rgba(255,213,74,.18), transparent 60%),
    radial-gradient(90% 60% at 50% 100%, rgba(216,176,106,.12), transparent 65%),
    rgba(8, 10, 14, .66);
}
#menu-overlay.open { display: flex; }

.menu-card {
  width: min(500px, 100%); max-height: 92dvh; overflow-y: auto; text-align: center;
  background: linear-gradient(180deg, rgba(16,28,42,.97), rgba(8,15,24,.98));
  border: 1px solid rgba(216,176,106,.32); border-radius: 18px; padding: 22px 22px 18px;
  box-shadow: 0 30px 80px rgba(0,0,0,.68), inset 0 1px 0 rgba(255,255,255,.06);
  animation: menu-rise .32s cubic-bezier(.2,.8,.2,1) both;
}
.menu-card.postgame {
  background:
    radial-gradient(120% 65% at 50% 0%, rgba(255,213,74,.12), transparent 62%),
    linear-gradient(180deg, rgba(24,24,20,.96), rgba(10,13,18,.98));
  border-color: rgba(255,213,74,.52);
  box-shadow: 0 34px 90px rgba(0,0,0,.72), 0 0 60px rgba(255,213,74,.10), inset 0 1px 0 rgba(255,240,196,.18);
}
@keyframes menu-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

.menu-card h1 { margin: 0; font-size: 31px; letter-spacing: .12em; }
.menu-card.postgame h1 {
  font-family: Georgia, "Times New Roman", serif;
  font-weight: 400; letter-spacing: .18em;
  background: linear-gradient(100deg, #fff8e4, #ffd54a 52%, #e6aa42);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.menu-card .sub { margin: 5px 0 14px; font-size: 12.5px; color: var(--muted); line-height: 1.45; }
.menu-card.postgame .sub { color: #dfd4b8; }

.menu-crown {
  margin: 0 0 12px; font-size: 11px; font-weight: 800; letter-spacing: .09em; color: var(--gold);
  border: 1px solid rgba(255,213,74,.45); background: rgba(255,213,74,.08);
  border-radius: 20px; padding: 5px 13px; display: inline-block;
}
.menu-rey { margin: -4px 0 12px; font-size: 11.5px; color: rgba(255,232,170,.85); font-variant-numeric: tabular-nums; }

/* ---------- Pestañas ---------- */
.menu-tabs {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px;
  padding: 5px; margin: 4px 0 16px;
  border-radius: 12px;
  background: rgba(0,0,0,.28);
  border: 1px solid rgba(255,255,255,.08);
}
.menu-tab {
  appearance: none; border: 1px solid transparent; border-radius: 8px;
  background: transparent; color: var(--muted);
  padding: 8px 10px; font: inherit; font-size: 12.5px; font-weight: 700;
  cursor: pointer; transition: color .15s, background .15s, border-color .15s;
}
.menu-tab:hover { color: var(--ink); background: rgba(255,255,255,.04); }
.menu-tab.on {
  color: #04120c;
  background: linear-gradient(100deg, var(--sea), var(--info));
  box-shadow: 0 4px 14px rgba(62,230,168,.24);
}
.menu-card.postgame .menu-tab.on {
  color: #161004;
  background: linear-gradient(100deg, #ffe58c, #ffd54a 60%, #e6a93f);
  box-shadow: 0 4px 14px rgba(255,213,74,.25);
}

/* ---------- Botones de Juego ---------- */
.menu-btn {
  display: block; width: 100%; margin: 8px 0; padding: 11px 14px; cursor: pointer; text-align: center;
  font: inherit; font-size: 14px; color: var(--ink);
  background: var(--surface-2); border: 1px solid var(--line); border-radius: 11px;
  transition: transform .12s, border-color .18s, background .18s, filter .18s;
}
.menu-btn small { display: block; margin-top: 3px; font-size: 11.5px; color: var(--muted); }
.menu-btn:hover { border-color: var(--line-strong); background: rgba(62,230,168,.10); transform: translateY(-1px); }
.menu-btn:active { transform: translateY(1px); }
.menu-btn:focus-visible { outline: 2px solid var(--info); outline-offset: 3px; }
.menu-btn.primary {
  color: #04120c; border-color: transparent; font-weight: 700;
  background: linear-gradient(100deg, var(--sea), var(--info) 62%, var(--gold));
}
.menu-card.postgame .menu-btn.primary {
  color: #161004;
  background: linear-gradient(100deg, #ffe58c, #ffd54a 52%, #e6a93f);
}
.menu-btn.primary small { color: rgba(4,18,12,.72); }
.menu-card.postgame .menu-btn.primary small { color: rgba(22,16,4,.72); }
.menu-btn.primary:hover { filter: brightness(1.08); }
.menu-btn.gold { border-color: rgba(255,213,74,.48); color: var(--gold); background: rgba(255,213,74,.08); }
.menu-btn.gold:hover { border-color: rgba(255,213,74,.78); background: rgba(255,213,74,.14); }
.menu-btn.warn { border-color: rgba(255,107,94,.7); color: var(--coral); background: rgba(255,107,94,.10); }
.menu-btn.warn small { color: rgba(255,107,94,.8); }

/* ---------- Página Ajustes ---------- */
.menu-sec {
  text-align: left;
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.08);
  border-radius: 12px;
  padding: 14px 15px;
  margin-bottom: 12px;
}
.menu-sec-title {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 10px; font-weight: 800; letter-spacing: .18em; text-transform: uppercase;
  color: #d8b06a; margin-bottom: 11px; padding-bottom: 6px;
  border-bottom: 1px solid rgba(216,176,106,.2);
}
.menu-toggle {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 13px; color: var(--ink); cursor: pointer; margin-bottom: 10px;
}
.menu-toggle input[type=checkbox] { accent-color: var(--sea); width: 16px; height: 16px; cursor: pointer; }
.ma-slider { display: flex; align-items: center; gap: 10px; margin-top: 9px; font-size: 12.5px; color: #cfe3e8; }
.ma-slider span { width: 92px; flex: none; }
.ma-slider input[type=range] { flex: 1; min-width: 0; }
.ma-slider b { width: 46px; flex: none; text-align: right; color: var(--sea); font-variant-numeric: tabular-nums; font-size: 11.5px; }
.menu-sec.muted .ma-slider { opacity: .42; }

.menu-qgroup { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.menu-qbtn {
  padding: 9px 10px; border-radius: 9px; font: inherit; font-size: 12.5px; font-weight: 700;
  color: #bcd2da; background: rgba(255,255,255,.04);
  border: 1px solid rgba(255,255,255,.1); cursor: pointer;
  transition: border-color .15s, background .15s, color .15s;
}
.menu-qbtn:hover { border-color: rgba(95,208,255,.45); color: var(--ink); }
.menu-qbtn.on {
  color: #04120c; border-color: transparent;
  background: linear-gradient(100deg, var(--sea), var(--info));
  box-shadow: 0 4px 12px rgba(62,230,168,.22);
}
.menu-note { margin: 9px 0 0; font-size: 11px; color: var(--muted); line-height: 1.45; }

/* ---------- Página Controles ---------- */
.ctrl-grid { display: grid; gap: 10px; text-align: left; }
.ctrl-group {
  background: rgba(255,255,255,.03);
  border: 1px solid rgba(255,255,255,.08);
  border-radius: 12px;
  padding: 11px 13px;
}
.ctrl-head {
  font-size: 10px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase;
  color: var(--info); margin-bottom: 8px; padding-bottom: 5px;
  border-bottom: 1px solid rgba(95,208,255,.18);
}
.ctrl-row {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 4.5px 0; font-size: 12.5px; color: #d4e4ea;
}
.ctrl-row + .ctrl-row { border-top: 1px solid rgba(255,255,255,.04); }
.ctrl-keys { display: flex; align-items: center; gap: 4px; flex: none; }
.ctrl-keys kbd {
  font: 700 10.5px system-ui, sans-serif; color: #0b141d;
  background: linear-gradient(180deg, #f8e2ad, #d8b06a);
  border-radius: 5px; padding: 2px 7px;
  box-shadow: 0 2px 0 rgba(120,90,40,.65);
  white-space: nowrap;
}
.ctrl-keys i { font-style: normal; font-size: 10.5px; color: var(--muted); }

.menu-hint { margin-top: 12px; font-size: 11.5px; color: var(--muted); }

.menu-card { scrollbar-width: thin; scrollbar-color: rgba(62,230,168,.6) rgba(255,255,255,.05); }
.menu-card.postgame { scrollbar-color: rgba(255,213,74,.6) rgba(255,255,255,.05); }
.menu-card::-webkit-scrollbar { width: 10px; }
.menu-card::-webkit-scrollbar-track { background: rgba(255,255,255,.04); border-radius: 10px; }
.menu-card::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, var(--sea), var(--info));
}
.menu-card.postgame::-webkit-scrollbar-thumb {
  background-image: linear-gradient(180deg, #ffe58c, #d8a23a);
}
@media (prefers-reduced-motion: reduce) { .menu-card { animation: none; } }
`;

const keycap = (label) => `<kbd>${label}</kbd>`;
const ctrlRow = (keys, desc) =>
  `<div class="ctrl-row"><span>${desc}</span><span class="ctrl-keys">${keys}</span></div>`;

const CONTROLS_HTML = `
<div class="ctrl-grid">
  <div class="ctrl-group">
    <div class="ctrl-head">🏝 En la isla</div>
    ${ctrlRow(`${keycap('W')} ${keycap('A')} ${keycap('S')} ${keycap('D')}`, 'Caminar')}
    ${ctrlRow(keycap('Shift'), 'Correr')}
    ${ctrlRow(keycap('Ratón'), 'Mirar alrededor')}
    ${ctrlRow(keycap('E'), 'Interactuar · silla, mirador, cama, barca')}
    ${ctrlRow(keycap('Esc'), 'Soltar cursor · cerrar paneles')}
  </div>
  <div class="ctrl-group">
    <div class="ctrl-head">🚤 En la barca</div>
    ${ctrlRow(`${keycap('W')} <i>/</i> ${keycap('S')}`, 'Remar adelante / atrás')}
    ${ctrlRow(`${keycap('A')} <i>/</i> ${keycap('D')}`, 'Girar el timón')}
    ${ctrlRow(keycap('Tab'), 'Cambiar destino en la brújula')}
    ${ctrlRow(keycap('E'), 'Pescar en la zona · bajar al muelle')}
  </div>
  <div class="ctrl-group">
    <div class="ctrl-head">🎣 Pescando</div>
    ${ctrlRow(`${keycap('1')} ${keycap('2')} ${keycap('3')}`, 'Fondo · Bolla · Señuelo')}
    ${ctrlRow(keycap('Mantener clic'), 'Cargar y lanzar')}
    ${ctrlRow(`${keycap('Clic')} <i>/</i> ${keycap('Espacio')}`, 'Enganchar · recobrar sedal')}
    ${ctrlRow(`${keycap('Clic der.')} <i>/</i> ${keycap('Q')}`, 'Recoger señuelo')}
    ${ctrlRow(keycap('T'), 'Tienda del farero')}
    ${ctrlRow(keycap('E'), 'Dejar de pescar')}
  </div>
  <div class="ctrl-group">
    <div class="ctrl-head">🧭 Siempre</div>
    ${ctrlRow(keycap('L'), 'Encender / apagar lámpara')}
    ${ctrlRow(keycap('C'), 'Abrir cuaderno de especies')}
    ${ctrlRow(keycap('M'), 'Abrir / cerrar este menú')}
  </div>
</div>`;

const ago = (t) => {
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'hace unos segundos';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return `hace ${Math.round(s / 86400)} d`;
};
const btn = (act, label, sub = '', cls = '') =>
  `<button class="menu-btn ${cls}" data-act="${act}" type="button">${label}${sub ? `<small>${sub}</small>` : ''}</button>`;

export function createMenu(h) {
  const { sound } = h;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const overlay = document.createElement('div');
  overlay.id = 'menu-overlay';
  const card = document.createElement('div');
  card.className = 'menu-card';
  overlay.appendChild(card);
  document.body.appendChild(overlay);

  let mode = 'pause';
  let tab = 'juego';
  let info = null;
  let confirmAct = null;

  const isOpen = () => overlay.classList.contains('open');
  const needsConfirm = () => mode === 'pause' || !!info;

  function renderJuego() {
    const start = mode === 'start';
    const postgame = !!info?.completed;
    const ask = (act, label, warn) =>
      confirmAct === act ? btn(act, `⚠ ${warn}`, 'Pulsa otra vez para confirmar', 'warn') : btn(act, label);

    let html = '';
    if (start) {
      if (info) {
        html += btn(
          'continue',
          postgame ? '▶ Continuar en Post-Game' : '▶ Continuar',
          `Día ${info.day} · 🪙 ${fmt.format(info.coins)} · 📖 ${dex(info.species, info)} · ${ago(info.savedAt)}`,
          'primary',
        );
      }
      if (postgame) {
        html += btn('ending', '🎬 Ver créditos', 'Revive la outro por toda la isla', 'gold');
      }
      html += needsConfirm()
        ? ask('new', '✨ Nueva partida', 'Se borrará tu partida guardada')
        : btn('new', '✨ Nueva partida', 'Despiertas en tu choza, con la isla por delante', 'primary');
      html += needsConfirm()
        ? ask('import', '📂 Importar partida', 'Reemplazará tu partida guardada')
        : btn('import', '📂 Importar partida', 'Carga un archivo .json exportado');
    } else {
      const i = info ?? { day: 1, coins: 0, species: 0 };
      html += btn('continue', '▶ Seguir jugando', `Día ${i.day} · 🪙 ${fmt.format(i.coins)} · 📖 ${dex(i.species, i)}`, 'primary');
      if (postgame) {
        html += btn('ending', '🎬 Ver créditos', 'Revive la outro por toda la isla', 'gold');
      }
      html += btn('save', '💾 Guardar ahora', 'También se guarda solo cada 5 segundos');
      html += btn('export', '⬇ Exportar partida', 'Descarga un archivo .json');
      html += ask('import', '📂 Importar partida', 'Reemplazará la partida actual');
      html += ask('new', '✨ Nueva partida', 'Empezarás de cero en la choza');
    }
    return html;
  }

  function renderAjustes() {
    const q = h.getQuality?.() ?? 'medium';
    const qBtns = Object.entries(QUALITY)
      .map(([key, cfg]) => `<button class="menu-qbtn ${key === q ? 'on' : ''}" data-quality="${key}" type="button">${cfg.label}</button>`)
      .join('');
    return `
      <div class="menu-sec ${sound.muted ? 'muted' : ''}">
        <div class="menu-sec-title"><span>Audio</span><span>canales separados</span></div>
        <label class="menu-toggle">
          <span>${sound.muted ? '🔇 Sonido silenciado' : '🔊 Sonido activado'}</span>
          <input type="checkbox" id="m-sound" ${sound.muted ? '' : 'checked'} />
        </label>
        <div class="ma-slider"><span>🎵 Música</span>
          <input type="range" id="m-music" min="0" max="1" step="0.05" value="${sound.musicVolume}" aria-label="Volumen de la música" />
          <b id="m-music-v">${pct(sound.musicVolume)}</b></div>
        <div class="ma-slider"><span>🔊 Efectos</span>
          <input type="range" id="m-sfx" min="0" max="1" step="0.05" value="${sound.sfxVolume}" aria-label="Volumen de los efectos" />
          <b id="m-sfx-v">${pct(sound.sfxVolume)}</b></div>
        <p class="menu-note">Los efectos incluyen el mar, las gaviotas, tus pasos y la campana del faro.</p>
      </div>
      <div class="menu-sec">
        <div class="menu-sec-title"><span>Gráficos</span><span>calidad visual</span></div>
        <div class="menu-qgroup">${qBtns}</div>
        <p class="menu-note">Ajusta la resolución y el detalle del agua si notas tirones en tu equipo.</p>
      </div>
    `;
  }

  function render() {
    const start = mode === 'start';
    const postgame = !!info?.completed;
    overlay.classList.toggle('postgame', postgame);
    card.classList.toggle('postgame', postgame);

    const title = postgame ? '👑 MAREA' : '🎣 Marea';
    const sub = postgame
      ? (start
        ? 'Post-Game · La isla, el mar y el abismo siguen siendo tuyos'
        : 'Post-Game · partida en pausa')
      : (start
        ? 'Una isla, una choza y un mar que hay que ganarse'
        : 'Pausa · el reloj, la pesca y la barca están detenidos');

    let html = `<h1>${title}</h1><div class="sub">${sub}</div>`;
    if (postgame) {
      html += `<div class="menu-crown">👑 ${TOTAL_SPECIES}/${TOTAL_SPECIES} · Leyenda completada</div>`;
      if (info?.rey?.cm) {
        html += `<div class="menu-rey">Rey de la Marea · ${info.rey.cm} cm · ${String(info.rey.kg.toFixed(2)).replace('.', ',')} kg</div>`;
      }
    } else if (info?.allDone) {
      html += `<div class="menu-crown">👑 ${CATCHABLE_SPECIES}/${TOTAL_SPECIES} · La Cueva del Rey te espera al norte</div>`;
    }

    html += `<div class="menu-tabs" role="tablist">
      <button class="menu-tab ${tab === 'juego' ? 'on' : ''}" data-tab="juego" role="tab" aria-selected="${tab === 'juego'}" type="button">🎮 Juego</button>
      <button class="menu-tab ${tab === 'ajustes' ? 'on' : ''}" data-tab="ajustes" role="tab" aria-selected="${tab === 'ajustes'}" type="button">⚙️ Ajustes</button>
      <button class="menu-tab ${tab === 'controles' ? 'on' : ''}" data-tab="controles" role="tab" aria-selected="${tab === 'controles'}" type="button">⌨️ Controles</button>
    </div>`;

    if (tab === 'ajustes') html += renderAjustes();
    else if (tab === 'controles') html += CONTROLS_HTML;
    else html += renderJuego();

    html += `<div class="menu-hint">${start
      ? 'Dentro: WASD para moverte · E para interactuar'
      : 'M para volver · Esc también cierra'}</div>`;
    card.innerHTML = html;
  }

  function open() {
    render();
    document.body.classList.toggle('menu-start', mode === 'start');
    overlay.classList.add('open');
    h.onOpen?.();
  }
  function close() {
    if (!isOpen()) return;
    document.body.classList.remove('menu-start');
    overlay.classList.remove('open');
    h.onClose?.();
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) { if (mode === 'pause') close(); return; }

    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      const next = tabBtn.dataset.tab;
      if (next !== tab) {
        tab = next;
        confirmAct = null;
        sound.play('ui');
        render();
      }
      return;
    }

    const qBtn = e.target.closest('[data-quality]');
    if (qBtn) {
      sound.play('ui');
      h.onQuality?.(qBtn.dataset.quality);
      render();
      return;
    }

    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if ((act === 'new' || act === 'import') && needsConfirm() && confirmAct !== act) {
      confirmAct = act;
      sound.play('ui');
      render();
      return;
    }
    confirmAct = null;
    sound.play('ui');
    const handlers = {
      continue: h.onContinue, save: h.onSave, export: h.onExport,
      import: h.onImport, new: h.onNew, ending: h.onEnding,
    };
    handlers[act]?.();
    if (isOpen()) render();
  });

  card.addEventListener('input', (e) => {
    const id = e.target.id;
    if (id === 'm-music') {
      sound.setMusicVolume(Number(e.target.value));
      card.querySelector('#m-music-v').textContent = pct(sound.musicVolume);
      h.onSoundChange?.();
    } else if (id === 'm-sfx') {
      sound.setSfxVolume(Number(e.target.value));
      card.querySelector('#m-sfx-v').textContent = pct(sound.sfxVolume);
      h.onSoundChange?.();
    }
  });

  card.addEventListener('change', (e) => {
    const id = e.target.id;
    if (id === 'm-sound') {
      sound.setMuted(!e.target.checked);
      h.onSoundChange?.();
      render();
    }
    if (id === 'm-sfx') { sound.unlock(); sound.play('ui'); }
    if (id === 'm-music') sound.unlock();
  });

  return {
    get isOpen() { return isOpen(); },
    showStart(i) { mode = 'start'; tab = 'juego'; info = i; confirmAct = null; open(); },
    showPause(i) { mode = 'pause'; tab = 'juego'; info = i; confirmAct = null; open(); },
    close,
  };
}