import * as THREE from 'three';
import { fmt } from './ui/format.js';

// ---------- Outro cinematográfica (~30 s) ----------
// Recorrido suave por toda la isla al atardecer dorado, con tipografía limpia
// sin recuadros: «Desarrollado por Adam» + estadísticas reales de la partida.
const DURATION = 30;
const GOLDEN_HOUR = 18.35;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (t) => t * t * (3 - 2 * t);

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h} h ${String(m).padStart(2, '0')} min`;
  return `${Math.max(1, m)} min`;
}

const SHOTS = [
  // 1. La choza, el muelle y la barca amarrada bajo el sol dorado
  { start: 0,  end: 6,  from: [14.5, 5.2, 22.0],  to: [6.0, 3.6, 15.5],    lookFrom: [0.0, 1.6, 4.0],    lookTo: [-2.0, 1.2, -3.0],   fadeIn: 1.0, fadeOut: 0.5 },
  // 2. El faro de Tomás y su pesquero junto al muelle de piedra
  { start: 6,  end: 12, from: [-10.5, 5.6, -11.5], to: [-20.0, 4.2, -14.5], lookFrom: [-24.0, 4.4, -30.0], lookTo: [-22.5, 2.2, -25.0], fadeIn: 0.5, fadeOut: 0.5 },
  // 3. El canal de farolillos hacia el Gran Arco y mar abierto
  { start: 12, end: 18, from: [-4.0, 8.2, -46.0], to: [0.0, 9.8, -88.0],   lookFrom: [0.0, 2.6, -108.0], lookTo: [0.0, 2.8, -142.0],  fadeIn: 0.5, fadeOut: 0.5 },
  // 4. Panorámica sobre la cuenca abisal regresando hacia la silueta de la isla
  { start: 18, end: 24, from: [-19.0, 13.5, -118.0], to: [17.0, 15.5, -72.0], lookFrom: [0.0, 2.0, -10.0], lookTo: [-4.0, 2.0, 12.0],   fadeIn: 0.5, fadeOut: 0.55 },
  // 5. Final íntimo junto a la hoguera con Tomás mirando al atardecer
  { start: 24, end: 30, from: [-5.1, 2.45, 22.6], to: [-4.8, 3.4, 25.6],   lookFrom: [-5.2, 1.35, 16.8], lookTo: [-5.2, 1.45, 12.0],  fadeIn: 0.55, fadeOut: 1.2 },
];

export function createOutro({ app, camera, onDone }) {
  const root = document.getElementById('outro');
  const stageEl = document.getElementById('outro-stage');
  const fadeEl = document.getElementById('outro-fade');
  const skipBtn = document.getElementById('outro-skip');

  let active = false;
  let elapsed = 0;
  let lastCard = -1;
  let savedHour = GOLDEN_HOUR;
  let cards = [];
  let doneCb = onDone;

  const _pos = new THREE.Vector3();
  const _look = new THREE.Vector3();

  function buildCards(stats) {
    const rey = stats.rey?.cm
      ? `${stats.rey.cm} cm · ${String(stats.rey.kg.toFixed(2)).replace('.', ',')} kg`
      : 'Registrado';
    const best = stats.best?.name
      ? `${stats.best.name} · ${stats.best.cm} cm`
      : '—';
    return [
      `<div class="ot-eyebrow">Junto al fuego y al farero</div>
       <h1 class="ot-title">MAREA</h1>`,
      `<div class="ot-rule"></div>
       <div class="ot-role">Un juego de pesca</div>
       <div class="ot-author">Desarrollado por Adam</div>`,
      `<div class="ot-kicker">Tu viaje</div>
       <div class="ot-stats">
         <div><span>Días en la cala</span><b>${stats.day}</b></div>
         <div><span>Capturas totales</span><b>${fmt.format(stats.catches)}</b></div>
         <div><span>Especies registradas</span><b>${stats.species}/${stats.total}</b></div>
       </div>`,
      `<div class="ot-kicker">Récords del cuaderno</div>
       <div class="ot-stats">
         <div><span>Rey de la Marea</span><b>${rey}</b></div>
         <div><span>Mayor captura</span><b>${best}</b></div>
       </div>`,
      `<div class="ot-eyebrow">El sol cae sobre la cala</div>
       <div class="ot-final">Gracias por pescar</div>
       <div class="ot-sign">MAREA · ${stats.total}/${stats.total} · ${fmt.format(stats.earned)} monedas · ${fmtTime(stats.playtime)}</div>`,
    ];
  }

  function applyCard(index, alpha) {
    if (index !== lastCard) {
      lastCard = index;
      stageEl.innerHTML = cards[index] ?? '';
    }
    stageEl.style.opacity = alpha.toFixed(3);
    stageEl.style.transform = `translateY(${((1 - alpha) * 14).toFixed(1)}px)`;
  }

  function finish() {
    if (!active) return;
    active = false;
    root?.classList.remove('on');
    stageEl.style.opacity = '0';
    fadeEl.style.opacity = '0';
    skipBtn?.classList.remove('on');
    app.keeper?.setOutroSeated(false);
    app.daynight.setHour(savedHour);
    window.removeEventListener('keydown', onKey);
    doneCb?.();
  }

  function onKey(e) {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      finish();
    }
  }

  skipBtn?.addEventListener('click', () => finish());

  function start(stats, cb) {
    if (!root || active) return;
    doneCb = cb ?? onDone;
    cards = buildCards(stats);
    elapsed = 0;
    lastCard = -1;
    savedHour = app.daynight.hour;
    active = true;

    app.player.unlock();
    app.fishing.exit();
    app.ui.closeCollection(true);
    app.shop.close();
    app.ui.setMode('outro');
    app.keeper?.setOutroSeated(true);
    app.music.restart('intro', 0);
    app.music.set('intro');
    app.daynight.setHour(GOLDEN_HOUR);

    root.classList.add('on');
    fadeEl.style.opacity = '1';
    stageEl.style.opacity = '0';
    skipBtn?.classList.remove('on');
    window.addEventListener('keydown', onKey);
  }

  function update(dt) {
    if (!active) return;
    elapsed += dt;
    if (elapsed >= DURATION) {
      finish();
      return;
    }
    if (elapsed > 2.2) skipBtn?.classList.add('on');

    let idx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      if (elapsed < SHOTS[i].end) { idx = i; break; }
    }
    const sh = SHOTS[idx];
    const localT = elapsed - sh.start;
    const dur = sh.end - sh.start;
    const k = smooth(clamp01(localT / dur));

    _pos.set(
      sh.from[0] + (sh.to[0] - sh.from[0]) * k,
      sh.from[1] + (sh.to[1] - sh.from[1]) * k,
      sh.from[2] + (sh.to[2] - sh.from[2]) * k,
    );
    _look.set(
      sh.lookFrom[0] + (sh.lookTo[0] - sh.lookFrom[0]) * k,
      sh.lookFrom[1] + (sh.lookTo[1] - sh.lookFrom[1]) * k,
      sh.lookFrom[2] + (sh.lookTo[2] - sh.lookFrom[2]) * k,
    );
    camera.position.copy(_pos);
    camera.lookAt(_look);

    // Transición suave de velo entre planos
    let fade = 0;
    if (localT < sh.fadeIn) fade = 1 - smooth(clamp01(localT / sh.fadeIn));
    else if (dur - localT < sh.fadeOut) fade = 1 - smooth(clamp01((dur - localT) / sh.fadeOut));
    fadeEl.style.opacity = fade.toFixed(3);

    // Tipografía con entrada y salida limpias
    const textIn = smooth(clamp01((localT - 0.55) / 0.75));
    const textOut = smooth(clamp01((dur - localT - 0.45) / 0.7));
    applyCard(idx, Math.min(textIn, textOut));
  }

  return {
    get active() { return active; },
    start,
    update,
    stop: finish,
  };
}