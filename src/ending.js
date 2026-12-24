// ---------- Pantalla de final ----------
// El juego tiene un cierre de verdad: la leyenda se cumple y la historia termina.
// Después se puede seguir pescando (partida libre) o empezar de cero.
const fmt = new Intl.NumberFormat('es-ES');
const mins = (s) => `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;

// Silueta del Rey en SVG: código, no una imagen
const REY_SVG = `
<svg viewBox="0 0 240 100" class="rey-art" aria-hidden="true">
  <defs>
    <linearGradient id="reyGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fff3c4"/>
      <stop offset="45%" stop-color="#ffd54a"/>
      <stop offset="100%" stop-color="#ff9a3c"/>
    </linearGradient>
  </defs>
  <g fill="url(#reyGrad)">
    <ellipse cx="130" cy="52" rx="72" ry="26"/>
    <polygon points="58,52 18,26 26,52 18,78"/>
    <polygon points="120,28 138,6 152,30"/>
    <polygon points="126,76 140,94 156,74"/>
  </g>
  <circle cx="182" cy="45" r="4.5" fill="#0a1626"/>
  <path d="M96 40 q34 -10 66 2" stroke="rgba(10,22,38,.35)" stroke-width="3" fill="none"/>
</svg>`;

export function createEnding({ onContinue, onRestart }) {
  const el = document.getElementById('ending');
  const body = document.getElementById('ending-body');
  let open = false;
  let confirmRestart = false;
  function render(stats) {
    const rows = [
      ['📅 Días en la cala', stats.day],
      ['🐟 Capturas', fmt.format(stats.catches)],
      ['📖 Especies', `${stats.species}/${stats.total}`],
      ['🪙 Monedas ganadas', fmt.format(stats.earned)],
      ['📏 Mejor pieza', stats.best ? `${stats.best.name} · ${stats.best.cm} cm` : '—'],
      ['⏱ Tiempo jugado', mins(stats.playtime)],
    ];
    body.innerHTML = `
      ${REY_SVG}
      <p class="end-story">El farero apagó su luz al amanecer. «Nadie lo había sacado del agua en cuarenta años»,
      dijo, y no quiso cobrarle nada. La cala se quedó en calma: <b>la leyenda ya tiene final</b>.</p>
      <div class="end-rey">
        <span class="end-rey-name">👑 Rey de la Marea</span>
        <span class="end-rey-size">${stats.rey.cm} cm · ${stats.rey.kg.toFixed(2).replace('.', ',')} kg</span>
      </div>
      <div class="end-grid">
        ${rows.map(([k, v]) => `<div class="end-cell"><span>${k}</span><b>${v}</b></div>`).join('')}
      </div>
      <div class="end-btns">
        <button class="end-btn primary" data-act="continue" type="button">Seguir pescando</button>
        <button class="end-btn ${confirmRestart ? 'warn' : ''}" data-act="restart" type="button">
          ${confirmRestart ? '⚠ Pulsa otra vez: se borra la partida' : 'Nueva partida'}
        </button>
      </div>
      <p class="end-foot">Partida libre: el Rey puede volver a picar cuando la noche se cierre otra vez. Tu partida queda guardada.</p>
    `;
  }
  let lastStats = null;
  body.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    if (btn.dataset.act === 'continue') {
      hide();
      onContinue();
      return;
    }
    if (!confirmRestart) {
      confirmRestart = true;
      render(lastStats);
      return;
    }
    confirmRestart = false;
    hide();
    onRestart();
  });
  function show(stats) {
    lastStats = stats;
    confirmRestart = false;
    open = true;
    render(stats);
    el.classList.add('on');
  }
  function hide() {
    open = false;
    el.classList.remove('on');
  }
  return {
    get isOpen() { return open; },
    show,
    hide,
  };
}