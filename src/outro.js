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
  { start: 0,  end: 5,  from: [14, 7.2, 34],    to: [8, 5.2, 26],     lookFrom: [2.5, 2.0, 14],  lookTo: [1.5, 1.8, 8],   fadeIn: 0.9, fadeOut: 0.45 },
  { start: 5,  end: 10, from: [-10, 4.4, 14],   to: [8, 3.6, 5],      lookFrom: [1.5, 0.8, 3],   lookTo: [4, 0.8, -12],   fadeIn: 0.45, fadeOut: 0.45 },
  { start: 10, end: 15, from: [-14, 11.5, 10],  to: [2, 8.8, -14],    lookFrom: [12, 1.5, -42],  lookTo: [12, 1.2, -56],  fadeIn: 0.45, fadeOut: 0.45 },
  { start: 15, end: 20, from: [-4, 10.0, -34],  to: [24, 8.5, -72],   lookFrom: [14, 1.2, -108], lookTo: [22, 1.0, -148], fadeIn: 0.45, fadeOut: 0.55 },
  { start: 20, end: 25, from: [12, 11.0, -142], to: [26, 9.5, -184],  lookFrom: [31, 2.2, -222], lookTo: [31, 2.5, -230], fadeIn: 0.55, fadeOut: 0.65 },
  { start: 25, end: 30, from: [22, 13.0, 32],   to: [36, 26.0, 56],   lookFrom: [4, 2.5, -26],   lookTo: [2, 2.2, -20],   fadeIn: 0.65, fadeOut: 1.15 },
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
      `<div class="ot-eyebrow">La leyenda del farero se ha cumplido</div>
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
      `<div class="ot-kicker">El peso de la marea</div>
       <div class="ot-stats">
         <div><span>Monedas reunidas</span><b>${fmt.format(stats.earned)}</b></div>
         <div><span>Tiempo de pesca</span><b>${fmtTime(stats.playtime)}</b></div>
       </div>`,
      `<div class="ot-eyebrow">La cueva descansa sellada</div>
       <div class="ot-final">Gracias por pescar</div>
       <div class="ot-sign">MAREA · 60/60</div>`,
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
    app.ui.closeAudio();
    app.ui.closeGuide();
    app.shop.close();
    app.ui.setMode('outro');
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