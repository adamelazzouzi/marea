import { CATCHABLE_SPECIES } from './config.js';

const fmt = new Intl.NumberFormat('es-ES');
const pct = (v) => `${Math.round(v * 100)} %`;
const dex = (n) => `${Math.min(n, CATCHABLE_SPECIES)}/${CATCHABLE_SPECIES}`;

const CSS = `
#menu-overlay {
  position: fixed; inset: 0; z-index: 45; display: none; align-items: center; justify-content: center; padding: 20px;
  background:
    radial-gradient(110% 70% at 50% 0%, rgba(62,230,168,.10), transparent 60%),
    rgba(4, 9, 16, .68);
  backdrop-filter: blur(7px); -webkit-backdrop-filter: blur(7px);
}
#menu-overlay.open { display: flex; }
.menu-card {
  width: min(430px, 100%); max-height: 92dvh; overflow-y: auto; text-align: center;
  background: linear-gradient(180deg, rgba(16,28,42,.97), rgba(8,15,24,.98));
  border: 1px solid var(--line-strong); border-radius: 18px; padding: 24px 22px 18px;
  box-shadow: 0 30px 80px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.06);
  animation: menu-rise .35s cubic-bezier(.2,.8,.2,1) both;
}
@keyframes menu-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
.menu-card h1 { margin: 0; font-size: 32px; letter-spacing: .12em; }
.menu-card .sub { margin: 5px 0 18px; font-size: 12.5px; color: var(--muted); }
.menu-crown { margin: 0 0 14px; font-size: 11.5px; font-weight: 800; letter-spacing: .1em; color: var(--gold);
  border: 1px solid rgba(255,213,74,.45); background: rgba(255,213,74,.08); border-radius: 20px; padding: 5px 12px; display: inline-block; }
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
.menu-btn.primary small { color: rgba(4,18,12,.72); }
.menu-btn.primary:hover { filter: brightness(1.1); background: linear-gradient(100deg, var(--sea), var(--info) 62%, var(--gold)); }
.menu-btn.gold { border-color: rgba(255,213,74,.55); color: var(--gold); background: rgba(255,213,74,.09); }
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
.menu-card::-webkit-scrollbar { width: 10px; }
.menu-card::-webkit-scrollbar-track { background: rgba(255,255,255,.04); border-radius: 10px; }
.menu-card::-webkit-scrollbar-thumb {
  border-radius: 10px; border: 2px solid transparent; background-clip: padding-box;
  background-image: linear-gradient(180deg, var(--sea), var(--info));
}
.menu-card::-webkit-scrollbar-thumb:hover { background-image: linear-gradient(180deg, #7dffc4, #9fe8ff); }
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
<tr><td>Tab</td><td>cambiar destino (Mar Abierto / El Abismo)</td></tr>
<tr><td>E</td><td>pescar en la zona de pesca · bajar al muelle</td></tr>
<tr class="sep"><td colspan="2">Pescando</td></tr>
<tr><td>1 · 2 · 3</td><td>fondo · bolla · señuelo</td></tr>
<tr><td>Mantener clic</td><td>cargar y lanzar</td></tr>
<tr><td>Clic</td><td>enganchar · recobrar el sedal</td></tr>
<tr><td>Clic derecho / Q</td><td>recoger el señuelo</td></tr>
<tr><td>Espacio</td><td>igual que el clic</td></tr>
<tr><td>E</td><td>dejar de pescar</td></tr>
<tr><td>T</td><td>tienda del farero</td></tr>
<tr class="sep"><td colspan="2">Siempre</td></tr>
<tr><td>L</td><td>encender / apagar lámpara (4 modos)</td></tr>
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
    const ask = (act, label, warn) =>
      confirmAct === act ? btn(act, `⚠ ${warn}`, 'Pulsa otra vez para confirmar', 'warn') : btn(act, label);
    let html = `<h1>🎣 Marea</h1><div class="sub">${start ? 'Una isla, una choza y un mar que hay que ganarse' : 'Pausa · el reloj, la pesca y la barca están detenidos'}</div>`;
    if (info?.completed) html += `<div class="menu-crown">🏁 Todo lo disponible, completado</div>`;
    if (start) {
      if (info) {
        html += btn('continue', '▶ Continuar',
          `Día ${info.day} · 🪙 ${fmt.format(info.coins)} · 📖 ${dex(info.species)} · ${ago(info.savedAt)}`, 'primary');
      }
      html += needsConfirm()
        ? ask('new', '✨ Nueva partida', 'Se borrará tu partida guardada')
        : btn('new', '✨ Nueva partida', 'Despiertas en tu choza, con la isla por delante', 'primary');
      html += needsConfirm()
        ? ask('import', '📂 Importar partida', 'Reemplazará tu partida guardada')
        : btn('import', '📂 Importar partida', 'Carga un archivo .json exportado');
    } else {
      const i = info ?? { day: 1, coins: 0, species: 0 };
      html += btn('continue', '▶ Seguir jugando', `Día ${i.day} · 🪙 ${fmt.format(i.coins)} · 📖 ${dex(i.species)}`, 'primary');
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
      `<div class="menu-hint">${start ? 'Dentro: WASD para moverte · E en la silla del muelle para pescar' : 'M para volver · Esc también cierra'}</div>`;
    card.innerHTML = html;
  }

  function open() {
    render();
    overlay.classList.add('open');
    h.onOpen?.();
  }
  function close() {
    if (!isOpen()) return;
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