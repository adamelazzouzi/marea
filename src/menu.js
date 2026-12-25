import { CATCHABLE_SPECIES, TOTAL_SPECIES } from './config.js';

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
    rgba(4, 9, 16, .68);
  backdrop-filter: blur(7px); -webkit-backdrop-filter: blur(7px);
}
#menu-overlay.postgame {
  background:
    radial-gradient(115% 75% at 50% 0%, rgba(255,213,74,.18), transparent 60%),
    radial-gradient(90% 60% at 50% 100%, rgba(216,176,106,.12), transparent 65%),
    rgba(8, 10, 14, .64);
}
#menu-overlay.open { display: flex; }
.menu-card {
  width: min(430px, 100%); max-height: 92dvh; overflow-y: auto; text-align: center;
  background: linear-gradient(180deg, rgba(16,28,42,.97), rgba(8,15,24,.98));
  border: 1px solid var(--line-strong); border-radius: 18px; padding: 24px 22px 18px;
  box-shadow: 0 30px 80px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.06);
  animation: menu-rise .35s cubic-bezier(.2,.8,.2,1) both;
}
.menu-card.postgame {
  background:
    radial-gradient(120% 65% at 50% 0%, rgba(255,213,74,.12), transparent 62%),
    linear-gradient(180deg, rgba(24,24,20,.96), rgba(10,13,18,.98));
  border-color: rgba(255,213,74,.52);
  box-shadow: 0 34px 90px rgba(0,0,0,.72), 0 0 60px rgba(255,213,74,.10), inset 0 1px 0 rgba(255,240,196,.18);
}
@keyframes menu-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.menu-card h1 { margin: 0; font-size: 32px; letter-spacing: .12em; }
.menu-card.postgame h1 {
  font-family: Georgia, "Times New Roman", serif;
  font-weight: 400;
  letter-spacing: .18em;
  background: linear-gradient(100deg, #fff8e4, #ffd54a 52%, #e6aa42);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.menu-card .sub { margin: 6px 0 16px; font-size: 12.5px; color: var(--muted); line-height: 1.45; }
.menu-card.postgame .sub { color: #dfd4b8; }
.menu-crown { margin: 0 0 14px; font-size: 11.5px; font-weight: 800; letter-spacing: .09em; color: var(--gold);
  border: 1px solid rgba(255,213,74,.45); background: rgba(255,213,74,.08); border-radius: 20px; padding: 5px 13px; display: inline-block; }
.menu-rey { margin: -4px 0 12px; font-size: 11.5px; color: rgba(255,232,170,.85); font-variant-numeric: tabular-nums; }
.menu-btn {
  display: block; width: 100%; margin: 8px 0; padding: 11px 14px; cursor: pointer; text-align: center;
  font: inherit; font-size: 14.5px; color: var(--ink);
  background: var(--surface-2); border: 1px solid var(--line); border-radius: 11px;
  transition: transform .12s, border-color .18s, background .18s, filter .18s;
}
.menu-btn small { display: block; margin-top: 3px; font-size: 11.5px; color: var(--muted); }
.menu-btn:hover { border-color: var(--line-strong); background: rgba(62,230,168,.10); transform: translateY(-1px); }
.menu-btn:active { transform: translateY(1px); }
.menu-btn:focus-visible { outline: 2px solid var(--info); outline-offset: 3px; }
.menu-btn.primary { color: #04120c; border-color: transparent; font-weight: 700;
  background: linear-gradient(100deg, var(--sea), var(--info) 62%, var(--gold)); }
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
.menu-audio { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--line); text-align: left; }
.menu-audio .ma-head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; margin-bottom: 10px; }
.menu-audio .ma-head label { display: flex; align-items: center; gap: 7px; cursor: pointer; }
.menu-audio .ma-head input[type=checkbox] { accent-color: var(--sea); cursor: pointer; }
.ma-slider { display: flex; align-items: center; gap: 10px; margin-top: 8px; font-size: 12.5px; color: #cfe3e8; }
.ma-slider span { width: 84px; flex: none; }
.ma-slider input[type=range] { flex: 1; min-width: 0; }
.ma-slider b { width: 46px; flex: none; text-align: right; color: var(--sea); font-variant-numeric: tabular-nums; font-size: 11.5px; }
.menu-hint { margin-top: 12px; font-size: 11.5px; color: var(--muted); }
.menu-help { margin-top: 14px; text-align: left; font-size: 12.5px; }
.menu-help summary { cursor: pointer; text-align: center; color: var(--muted); }
.menu-help summary:hover { color: var(--ink); }
.menu-help table { margin: 10px auto 0; border-collapse: collapse; }
.menu-help td { padding: 2px 8px; }
.menu-help td:first-child { color: var(--gold); font-weight: 700; text-align: right; white-space: nowrap; }
.menu-help tr.sep td { padding-top: 9px; color: var(--info); font-weight: 700; letter-spacing: .1em; font-size: 10.5px; text-transform: uppercase; }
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

const CONTROLS = `
<details class="menu-help"><summary>Controles</summary><table>
<tr class="sep"><td colspan="2">En la isla</td></tr>
<tr><td>W A S D</td><td>caminar</td></tr>
<tr><td>Shift</td><td>correr</td></tr>
<tr><td>Ratón</td><td>mirar (clic para capturarlo)</td></tr>
<tr><td>Esc</td><td>soltar el ratón · cerrar paneles</td></tr>
<tr><td>E</td><td>sentarte en la silla · subir a la barca · dormir</td></tr>
<tr class="sep"><td colspan="2">En la barca</td></tr>
<tr><td>W / S</td><td>remar adelante / atrás</td></tr>
<tr><td>A / D</td><td>girar el timón</td></tr>
<tr><td>Tab</td><td>cambiar destino (Mar / Abismo / Cueva)</td></tr>
<tr><td>E</td><td>pescar en la zona · bajar al muelle</td></tr>
<tr class="sep"><td colspan="2">Pescando</td></tr>
<tr><td>1 · 2 · 3</td><td>fondo · bolla · señuelo (cueva: solo señuelo)</td></tr>
<tr><td>Mantener clic</td><td>cargar y lanzar</td></tr>
<tr><td>Clic</td><td>enganchar · recobrar el sedal</td></tr>
<tr><td>Clic derecho / Q</td><td>recoger el señuelo</td></tr>
<tr><td>Espacio</td><td>igual que el clic</td></tr>
<tr><td>E</td><td>dejar de pescar</td></tr>
<tr><td>T</td><td>tienda del farero</td></tr>
<tr class="sep"><td colspan="2">Siempre</td></tr>
<tr><td>L</td><td>encender / apagar lámpara (6 modos)</td></tr>
<tr><td>C</td><td>cuaderno de especies</td></tr>
<tr><td>G</td><td>guía de pesca</td></tr>
<tr><td>M</td><td>este menú</td></tr>
</table></details>`;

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
  let info = null;
  let confirmAct = null;
  const isOpen = () => overlay.classList.contains('open');
  const needsConfirm = () => mode === 'pause' || !!info;

  function render() {
    const start = mode === 'start';
    const postgame = !!info?.completed;
    overlay.classList.toggle('postgame', postgame);
    card.classList.toggle('postgame', postgame);

    const ask = (act, label, warn) =>
      confirmAct === act ? btn(act, `⚠ ${warn}`, 'Pulsa otra vez para confirmar', 'warn') : btn(act, label);

    const title = postgame ? '👑 MAREA' : '🎣 Marea';
    const sub = postgame
      ? (start
        ? 'Post-Game · La cueva descansa sellada; la cala, el mar y el abismo siguen siendo tuyos'
        : 'Post-Game · el reloj, la pesca y la barca están detenidos')
      : (start
        ? 'Una isla, una choza y un mar que hay que ganarse'
        : 'Pausa · el reloj, la pesca y la barca están detenidos');

    let html = `<h1>${title}</h1><div class="sub">${sub}</div>`;
    if (postgame) {
      html += `<div class="menu-crown">👑 60/60 · Leyenda completada</div>`;
      if (info?.rey?.cm) {
        html += `<div class="menu-rey">Rey de la Marea · ${info.rey.cm} cm · ${String(info.rey.kg.toFixed(2)).replace('.', ',')} kg</div>`;
      }
    } else if (info?.allDone) {
      html += `<div class="menu-crown">👑 59/60 · La Cueva del Rey te espera al norte</div>`;
    }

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
    html +=
      `<div class="menu-audio">` +
      `<div class="ma-head"><label><input type="checkbox" id="m-sound" ${sound.muted ? '' : 'checked'} /> 🔊 Sonido</label>` +
      `<span style="color:var(--muted);font-size:11.5px">canales independientes</span></div>` +
      `<div class="ma-slider"><span>🎵 Música</span>` +
      `<input type="range" id="m-music" min="0" max="1" step="0.05" value="${sound.musicVolume}" aria-label="Volumen de la música" />` +
      `<b id="m-music-v">${pct(sound.musicVolume)}</b></div>` +
      `<div class="ma-slider"><span>🔊 Efectos</span>` +
      `<input type="range" id="m-sfx" min="0" max="1" step="0.05" value="${sound.sfxVolume}" aria-label="Volumen de los efectos" />` +
      `<b id="m-sfx-v">${pct(sound.sfxVolume)}</b></div>` +
      `</div>` +
      CONTROLS +
      `<div class="menu-hint">${start
        ? (postgame ? 'Pesca libre en Orilla, Mar Abierto y El Abismo' : 'Dentro: WASD para moverte · E en la silla del muelle para pescar')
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
    if (id === 'm-sound') { sound.setMuted(!e.target.checked); h.onSoundChange?.(); }
    if (id === 'm-sfx') { sound.unlock(); sound.play('ui'); }
    if (id === 'm-music') sound.unlock();
  });

  return {
    get isOpen() { return isOpen(); },
    showStart(i) { mode = 'start'; info = i; confirmAct = null; open(); },
    showPause(i) { mode = 'pause'; info = i; confirmAct = null; open(); },
    close,
  };
}