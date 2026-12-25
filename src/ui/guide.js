import { RIGS, BAITS } from '../config.js';

// ---------- Guía de pesca ----------
// El "manual del farero": un libro que explica cada mecánica, la lámpara,
// el equipo y los cebos. Se abre con G o con el botón del HUD.
export function createGuide() {
  const el = document.getElementById('guide');
  const body = document.getElementById('guide-body');
  let open = false;

  // Textos ajustados a lo que hay hoy en el juego
  const EXTRA = {
    fondo: {
      como: 'Lanza y deja que el plomo baje el cebo hasta el lecho. En el agua verás una veleta con la punta naranja: es tu único aviso.',
      peces: 'Especies de lecho y fosa: platija, herrera, congrio, raya, calamar, rape, quimera, pez dragón…',
    },
    senuelo: {
      mas: ' Con clic derecho o Q lo recoges sin esperar.',
      peces: 'Depredadores y cazadores: aguja, espetón, barracuda, pez vela, marlín, tiburón azul…',
    },
  };

  function build() {
    const rigsHtml = RIGS.map((r) => `
      <div class="gd-rig">
        <div class="gd-rig-head">
          <span class="gd-rig-icon">${r.icon}</span>
          <div><h3>${r.name}</h3><span class="gd-key">Tecla ${r.key}</span></div>
        </div>
        <div class="gd-row"><i>Cómo se pesca</i><p>${EXTRA[r.id]?.como ?? r.guide.como}${EXTRA[r.id]?.mas ?? ''}</p></div>
        <div class="gd-row"><i>La señal</i><p>${r.guide.senal}</p></div>
        <div class="gd-row"><i>Consejo del farero</i><p>${r.guide.consejo}</p></div>
        <div class="gd-row"><i>Qué pica así</i><p>${EXTRA[r.id]?.peces ?? r.guide.peces}</p></div>
      </div>`).join('');

    const lampHtml = `
      <div class="gd-gear">
        <div class="gd-gear-item">
          <h4>🏮 En la isla</h4>
          <p>Enciende el <b>farol de mano</b> para explorar el bosque, la hoguera, el mirador y la choza de noche.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🔦 En la barca</h4>
          <p>Activa el <b>foco de proa</b>: proyecta un haz largo sobre las olas para distinguir las rocas, el canal y el Gran Arco.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🪔 Pescando</h4>
          <p>En el muelle ilumina tu boya (<b>+12% picada de noche</b>). En Mar Abierto enciende el <b>candil turquesa</b> (<b>+22% picada de noche</b>) y en El Abismo el <b>candil abisal</b> violeta-cian (<b>+28% picada de noche</b>).</p>
        </div>
      </div>`;

    const gearHtml = `
      <div class="gd-gear">
        <div class="gd-gear-item">
          <h4>🎣 Caña</h4>
          <p>Cada nivel lanza más lejos, hasta el tope de la zona. Cuanto más lejos, más grandes son las piezas.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🌀 Carrete</h4>
          <p><b>🛡 Freno</b>: domina la tensión para que el sedal no reviente con los tirones. <b>⚙️ Recobrado</b>: qué rápido ganas progreso en la lucha.</p>
        </div>
        <div class="gd-gear-item">
          <h4>🧵 Sedal</h4>
          <p>El techo de fuerza que aguanta antes de romperse. Un pez fuerte con mal sedal te parte la línea por muy buen carrete que lleves.</p>
        </div>
      </div>
      <p class="gd-note">El equipo tiene <b>8 niveles</b>: 1–3 para la Orilla, 4–6 para Mar Abierto (al desbloquear la barca) y 7–8 exclusivos de El Abismo (al dormir de noche tras completar Mar Abierto). Si un pez pide más nivel del que llevas, sale igual… pero pelea mucho más duro.</p>`;

    const baitsHtml = BAITS.map((b) => `
      <div class="gd-bait">
        <span class="gd-bait-icon">${b.icon}</span>
        <span class="gd-bait-name">${b.name}</span>
        <span class="gd-bait-rigs">${b.rigs.map((id) => RIGS.find((r) => r.id === id)?.icon ?? '').join(' ')}</span>
        <span class="gd-bait-cost">${b.cost === 0 ? 'gratis' : `${b.cost} 🪙`}</span>
      </div>`).join('');

    body.innerHTML = `
      <section class="gd-sec">
        <h2>Los tres aparejos</h2>
        ${rigsHtml}
      </section>
      <section class="gd-sec">
        <h2>La lámpara · tecla L</h2>
        ${lampHtml}
      </section>
      <section class="gd-sec">
        <h2>El equipo</h2>
        ${gearHtml}
      </section>
      <section class="gd-sec">
        <h2>Los cebos</h2>
        <div class="gd-baits">${baitsHtml}</div>
        <p class="gd-note">El <b>Calamar biolum.</b> (fondo, caña Nv 6+) y el <b>Jig abisal</b> (señuelo, caña Nv 7+) solo pueden equiparse tras abrir <b>El Abismo</b>.</p>
      </section>
      <p class="gd-foot">«Conoce el aparejo antes que el pez, y el pez vendrá solo.» — El farero</p>`;
  }
  build();

  document.getElementById('guide-close').addEventListener('click', () => close());

  function show() { open = true; el.classList.add('on'); }
  function close() { open = false; el.classList.remove('on'); }
  function toggle() { open ? close() : show(); }

  return {
    get isOpen() { return open; },
    show, close, toggle,
  };
}