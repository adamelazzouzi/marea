import * as THREE from 'three';
import { WORLD, waveHeight } from './config.js';

// ---------- Ajustes rápidos ----------
const INTRO_DURATION = 36.0;   // Duración total de la intro (segundos)
const INTRO_START_SEC = 0;     // Segundo inicial de audio/musica-intro.ogg
const MUSIC_FADE_IN = 2.4;     // Fade-in de musica-intro.ogg
const MUSIC_FADE_OUT = 3.5;    // Fade-out hacia musica-juego.ogg antes de acabar
const BOAT_ARRIVE_END = 16.5;  // Cuándo termina de atracar la barca en el muelle
const SKIP_SHOW_AT = 1.4;      // Cuándo aparece el botón discreto "Saltar"

// Ruta curva garantizada por el centro del canal libre de rocas (Mar Abierto -> canal -> muelle)
const BOAT_P0 = { x: 10.0, z: -52.0 };
const BOAT_P1 = { x: 16.5, z: -21.0 };
const BOAT_P2 = { x: WORLD.mooring.x, z: WORLD.mooring.z };

const CSS = `
#intro-overlay {
  position: fixed; inset: 0; z-index: 60;
  display: none; pointer-events: auto;
  overflow: hidden;
  font-family: Georgia, 'Times New Roman', serif;
  color: #f4efe4;
}
#intro-overlay.open { display: block; }
#intro-vignette {
  position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(4,9,16,.58) 0%, rgba(4,9,16,0) 24%, rgba(4,9,16,0) 64%, rgba(4,9,16,.72) 100%),
    radial-gradient(115% 88% at 50% 45%, rgba(0,0,0,0) 48%, rgba(4,9,16,.56) 100%);
}
#intro-bars::before, #intro-bars::after {
  content: ''; position: absolute; left: 0; right: 0; height: clamp(26px, 6.5vh, 66px);
  background: #04080f; pointer-events: none; opacity: .96;
}
#intro-bars::before { top: 0; }
#intro-bars::after  { bottom: 0; }
#intro-fade {
  position: absolute; inset: 0; pointer-events: none;
  background: #04080f; opacity: 1;
}
#intro-stage {
  position: absolute; inset: 0; pointer-events: none;
  display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
  padding: 0 28px clamp(56px, 11.5vh, 112px);
  text-align: center;
  opacity: 0;
  will-change: opacity, transform;
}
#intro-stage.center { justify-content: center; padding-bottom: 0; }
.in-eyebrow {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 11px; letter-spacing: .38em; text-transform: uppercase;
  color: rgba(255, 213, 74, .9);
  text-shadow: 0 2px 16px rgba(0,0,0,.85);
  margin-bottom: 10px;
}
.in-title {
  margin: 0;
  font-size: clamp(48px, 10vw, 108px);
  font-weight: 400;
  letter-spacing: .30em;
  text-indent: .30em;
  color: #faf4e6;
  text-shadow: 0 8px 42px rgba(0,0,0,.78), 0 0 36px rgba(255,213,74,.22);
}
.in-line {
  margin: 0;
  max-width: 760px;
  font-size: clamp(20px, 3vw, 33px);
  font-weight: 400;
  font-style: italic;
  letter-spacing: .04em;
  line-height: 1.3;
  color: #f6f0e3;
  text-shadow: 0 3px 24px rgba(0,0,0,.88);
}
.in-rule {
  width: clamp(64px, 9vw, 128px); height: 1px;
  margin: 16px auto;
  background: linear-gradient(90deg, transparent, rgba(255,213,74,.86), transparent);
}
.in-sub {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 12.5px; letter-spacing: .24em; text-transform: uppercase;
  color: rgba(244,239,228,.82);
  text-shadow: 0 2px 16px rgba(0,0,0,.88);
}
#intro-skip {
  position: absolute; right: 26px; bottom: clamp(14px, 2.2vh, 22px); z-index: 3;
  background: transparent; border: none; padding: 6px 10px; cursor: pointer;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 11px; letter-spacing: .22em; text-transform: uppercase;
  color: rgba(244,239,228,.52);
  opacity: 0; pointer-events: none;
  transition: opacity .5s ease, color .2s ease;
}
#intro-skip.show { opacity: 1; pointer-events: auto; }
#intro-skip:hover { color: rgba(255,213,74,.95); }
#intro-skip:focus-visible { outline: 1px solid rgba(255,213,74,.7); outline-offset: 4px; }

/* Oculta el HUD mientras corre la intro */
body.in-intro #hud-left,
body.in-intro #hud-right,
body.in-intro #crosshair,
body.in-intro #prompt,
body.in-intro #resume,
body.in-intro #sail,
body.in-intro #rig-select,
body.in-intro #zone-chip,
body.in-intro #power,
body.in-intro #fight,
body.in-intro #hint,
body.in-intro #toasts,
body.in-intro #notices {
  opacity: 0 !important;
  pointer-events: none !important;
}
`;

// 7 planos cinematográficos (3 en la travesía en barca + 4 estilo outro sobre la isla)
const SHOTS = [
  // ---- ACTO I: La travesía en barca (0.0 – 16.5 s) ----
  {
    t0: 0.0, t1: 5.5, mode: 'boatChase',
    eyebrow: 'Mar Abierto',
    line: 'Cuarenta años sin volver a esta isla',
    center: false,
  },
  {
    t0: 5.5, t1: 11.2, mode: 'boatPov',
    eyebrow: 'La travesía',
    line: 'El farero dejó una nota… y un mar lleno de secretos',
    center: false,
  },
  {
    t0: 11.2, t1: 16.5, mode: 'boatSide',
    eyebrow: 'La cala',
    line: 'El muelle sigue esperando',
    center: false,
  },
  // ---- ACTO II: La isla (estilo outro, 16.5 – 31.2 s) ----
  {
    t0: 16.5, t1: 21.5, mode: 'cam',
    p0: [-14.0, 11.5, -42.0], p1: [-35.0, 13.5, -24.0],
    l0: [-24.0, 6.2, -30.0],  l1: [-18.0, 5.2, -16.0],
    eyebrow: 'El faro',
    line: 'La luz no se apaga para quien sabe mirar',
    center: false,
  },
  {
    t0: 21.5, t1: 26.0, mode: 'cam',
    p0: [-10.5, 5.2, 8.5],  p1: [-2.8, 3.8, 12.8],
    l0: [-4.5, 1.4, 17.8],  l1: [2.8, 2.3, 21.8],
    eyebrow: 'La orilla',
    line: 'Cada especie guarda su hora y su profundidad',
    center: false,
  },
  {
    t0: 26.0, t1: 31.2, mode: 'cam',
    p0: [7.5, 6.2, -6.5], p1: [4.0, 5.0, 3.5],
    l0: [1.8, 2.6, 18.0], l1: [2.8, 2.8, 21.5],
    title: 'MAREA',
    sub: 'Tu historia comienza ahora',
    center: true,
  },
  // ---- ACTO III: El despertar (31.2 – 36.0 s) ----
  {
    t0: 31.2, t1: 36.0, mode: 'cam',
    p0: [2.6, 3.05, 15.6], p1: [3.2, 2.86, 19.3],
    l0: [3.2, 2.45, 22.8], l1: [3.2, 2.45, 22.8],
    eyebrow: 'Al atardecer',
    line: 'Despiertas en la choza',
    center: false,
  },
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function lerpV(out, a, b, k) {
  out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
}

// Bezier cuadrática con velocidad suavizada al llegar al muelle (u en [0..1])
function sampleBoat(u, out) {
  const s = clamp01(u);
  // Ease-out suave al final para que atraque sin golpe
  const k = s * (1.28 - 0.28 * s) * (1 / 1.0);
  const t = clamp01(k);
  const inv = 1 - t;
  const x = inv * inv * BOAT_P0.x + 2 * inv * t * BOAT_P1.x + t * t * BOAT_P2.x;
  const z = inv * inv * BOAT_P0.z + 2 * inv * t * BOAT_P1.z + t * t * BOAT_P2.z;
  const dx = 2 * inv * (BOAT_P1.x - BOAT_P0.x) + 2 * t * (BOAT_P2.x - BOAT_P1.x);
  const dz = 2 * inv * (BOAT_P1.z - BOAT_P0.z) + 2 * t * (BOAT_P2.z - BOAT_P1.z);
  out.x = x;
  out.z = z;
  out.heading = Math.atan2(-dx, -dz);
  out.fx = -Math.sin(out.heading);
  out.fz = -Math.cos(out.heading);
  out.rx = Math.cos(out.heading);
  out.rz = -Math.sin(out.heading);
}

export function createIntro({ camera, music, boat = null, boatMesh = null }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const root = document.createElement('div');
  root.id = 'intro-overlay';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div id="intro-vignette"></div>
    <div id="intro-bars"></div>
    <div id="intro-stage"></div>
    <button id="intro-skip" type="button">Saltar</button>
    <div id="intro-fade"></div>
  `;
  document.body.appendChild(root);

  const stageEl = root.querySelector('#intro-stage');
  const fadeEl = root.querySelector('#intro-fade');
  const skipBtn = root.querySelector('#intro-skip');

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();
  const boatState = { x: 0, z: 0, heading: 0, fx: 0, fz: 1, rx: 1, rz: 0, y: 0, pitch: 0, roll: 0 };

  const oars = boatMesh?.userData?.oars ?? null;
  const lamp = boatMesh?.userData?.lamp ?? null;

  let active = false;
  let elapsed = 0;
  let waveT = 0;
  let oarPhase = 0;
  let currentShot = -1;
  let musicHandedOff = false;
  let skipping = false;
  let skipT = 0;
  let skipFromFade = 0;
  let onDoneCb = null;
  let revealRaf = 0;
  let boatLockedByIntro = false;

  function applyBoatPose(u, dt, rowing) {
    sampleBoat(u, boatState);
    const { x, z, heading, fx, fz, rx, rz } = boatState;
    const h = waveHeight(x, z, waveT) * 0.9 + 0.02;
    const hF = waveHeight(x + fx * 1.1, z + fz * 1.1, waveT);
    const hB = waveHeight(x - fx * 1.1, z - fz * 1.1, waveT);
    const hR = waveHeight(x + rx * 0.6, z + rz * 0.6, waveT);
    const hL = waveHeight(x - rx * 0.6, z - rz * 0.6, waveT);
    const pitch = clamp((hB - hF) * 0.26, -0.12, 0.12);
    const roll = clamp((hR - hL) * 0.30, -0.14, 0.14);

    boatState.y = h;
    boatState.pitch = pitch;
    boatState.roll = roll;

    if (boatMesh) {
      boatMesh.position.set(x, h, z);
      boatMesh.rotation.set(pitch, heading, roll);
      if (oars) {
        const amp = rowing ? 1 : 0;
        if (rowing) oarPhase += dt * 4.2;
        const sweep = Math.sin(oarPhase) * 0.34 * amp;
        const lift = Math.cos(oarPhase) * 0.14 * amp;
        oars.left.rotation.y = -0.24 + sweep;
        oars.left.rotation.z = 0.06 - lift;
        oars.right.rotation.y = 0.24 - sweep;
        oars.right.rotation.z = -0.06 + lift;
      }
      if (lamp) lamp.material.emissiveIntensity = rowing ? 1.15 : 0.35;
    }
  }

  function restoreBoat() {
    if (!boatLockedByIntro) return;
    boatLockedByIntro = false;
    if (oars) {
      oars.left.rotation.y = -0.24;
      oars.left.rotation.z = 0.06;
      oars.right.rotation.y = 0.24;
      oars.right.rotation.z = -0.06;
    }
    if (lamp) lamp.material.emissiveIntensity = 0;
    boat?.moor?.();
    boat?.freeze?.(false);
  }

  function renderShotText(shot) {
    stageEl.classList.toggle('center', !!shot.center);
    if (shot.title) {
      stageEl.innerHTML = `
        <div class="in-title">${shot.title}</div>
        <div class="in-rule"></div>
        <p class="in-sub">${shot.sub}</p>
      `;
    } else {
      stageEl.innerHTML = `
        <div class="in-eyebrow">${shot.eyebrow}</div>
        <p class="in-line">${shot.line}</p>
      `;
    }
  }

  function onKeyCapture(e) {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopImmediatePropagation();
      skip();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
  }

  function revealAfterFinish() {
    cancelAnimationFrame(revealRaf);
    let last = performance.now();
    let alpha = 1;
    const step = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      alpha -= dt / 0.85;
      if (alpha <= 0) {
        fadeEl.style.opacity = '0';
        root.classList.remove('open');
        root.setAttribute('aria-hidden', 'true');
        return;
      }
      fadeEl.style.opacity = String(smoother(alpha));
      revealRaf = requestAnimationFrame(step);
    };
    revealRaf = requestAnimationFrame(step);
  }

  function finish() {
    if (!active) return;
    active = false;
    skipping = false;
    window.removeEventListener('keydown', onKeyCapture, true);
    document.body.classList.remove('in-intro');
    stageEl.style.opacity = '0';
    skipBtn.classList.remove('show');
    fadeEl.style.opacity = '1';
    restoreBoat();
    if (!musicHandedOff) {
      musicHandedOff = true;
      music?.set('game', 2.4, 2.2);
    }
    const cb = onDoneCb;
    onDoneCb = null;
    cb?.();
    revealAfterFinish();
  }

  function skip() {
    if (!active || skipping) return;
    skipping = true;
    skipT = 0;
    skipFromFade = parseFloat(fadeEl.style.opacity) || 0;
    skipBtn.classList.remove('show');
    if (!musicHandedOff) {
      musicHandedOff = true;
      music?.set('game', 2.2, 1.4);
    }
  }

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    skip();
  });

  function start({ onDone } = {}) {
    cancelAnimationFrame(revealRaf);
    active = true;
    elapsed = 0;
    waveT = 0;
    oarPhase = 0;
    currentShot = -1;
    musicHandedOff = false;
    skipping = false;
    skipT = 0;
    onDoneCb = onDone ?? null;

    if (boat && boatMesh) {
      boat.freeze?.(true);
      boatLockedByIntro = true;
    }

    document.body.classList.add('in-intro');
    root.classList.add('open');
    root.setAttribute('aria-hidden', 'false');
    stageEl.style.opacity = '0';
    skipBtn.classList.remove('show');
    fadeEl.style.opacity = '1';

    window.addEventListener('keydown', onKeyCapture, true);

    music?.restart?.('intro', INTRO_START_SEC);
    music?.set?.('intro', MUSIC_FADE_IN);
    update(0);
  }

  function update(dt) {
    if (!active) return;

    waveT += dt;

    if (skipping) {
      skipT += dt;
      const k = clamp01(skipT / 0.45);
      fadeEl.style.opacity = String(skipFromFade + (1 - skipFromFade) * smoother(k));
      stageEl.style.opacity = String(1 - k);
      if (k >= 1) finish();
      return;
    }

    elapsed += dt;

    if (elapsed >= SKIP_SHOW_AT) skipBtn.classList.add('show');

    // Crossfade automático hacia musica-juego.ogg (sin recortar el audio)
    if (!musicHandedOff && elapsed >= INTRO_DURATION - MUSIC_FADE_OUT) {
      musicHandedOff = true;
      music?.set?.('game', 3.0, MUSIC_FADE_OUT);
    }

    // Buscar plano actual
    let idx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      if (elapsed < SHOTS[i].t1) { idx = i; break; }
    }
    const shot = SHOTS[idx];
    if (idx !== currentShot) {
      currentShot = idx;
      renderShotText(shot);
    }

    const dur = shot.t1 - shot.t0;
    const localT = clamp01((elapsed - shot.t0) / dur);
    const k = smoother(localT);

    // Actualizar barca real: llegando durante Acto I, suavemente amarrada desde Acto II
    const arriving = elapsed < BOAT_ARRIVE_END;
    if (arriving) {
      applyBoatPose(elapsed / BOAT_ARRIVE_END, dt, elapsed < BOAT_ARRIVE_END - 1.2);
    } else if (boatLockedByIntro) {
      restoreBoat();
    }

    // Colocar cámara según el tipo de plano
    if (shot.mode === 'boatChase') {
      const { x, y, z, fx, fz, rx, rz } = boatState;
      const dist = 12.5 - 3.0 * k;
      const height = 7.4 - 2.6 * k;
      const side = -2.4 + 4.2 * k;
      pos.set(x - fx * dist + rx * side, y + height, z - fz * dist + rz * side);
      look.set(x + fx * 10.0, y + 1.4, z + fz * 10.0);
      camera.position.copy(pos);
      camera.lookAt(look);
    } else if (shot.mode === 'boatPov') {
      const { x, y, z, fx, fz, rx, rz, roll } = boatState;
      const sway = Math.sin(localT * Math.PI * 2) * 0.14;
      pos.set(x - fx * 0.15, y + 1.22, z - fz * 0.15);
      look.set(x + fx * 20.0 + rx * (-2.2 * (1 - k) + sway), y + 1.45, z + fz * 20.0 + rz * (-2.2 * (1 - k) + sway));
      camera.position.copy(pos);
      camera.lookAt(look);
      camera.rotateZ(roll * 0.35);
    } else if (shot.mode === 'boatSide') {
      const { x, y, z, fx, fz, rx, rz } = boatState;
      const side = 7.6 - 1.6 * k;
      const height = 2.65 + 0.55 * k;
      const ahead = 2.0 + 3.2 * k;
      pos.set(x + rx * side - fx * 2.0, y + height, z + rz * side - fz * 2.0);
      look.set(x + fx * ahead, y + 1.15, z + fz * ahead);
      camera.position.copy(pos);
      camera.lookAt(look);
    } else {
      lerpV(pos, shot.p0, shot.p1, k);
      lerpV(look, shot.l0, shot.l1, k);
      camera.position.copy(pos);
      camera.lookAt(look);
    }

    // Visibilidad y sutil flotación del texto (estilo créditos de cine)
    const fadeTextIn = clamp01((elapsed - shot.t0 - 0.4) / 0.9);
    const fadeTextOut = clamp01((shot.t1 - elapsed - 0.35) / 0.8);
    stageEl.style.opacity = String(Math.min(fadeTextIn, fadeTextOut));
    stageEl.style.transform = shot.center
      ? `scale(${1 + localT * 0.035})`
      : `translateY(${(1 - localT) * 6 - 3}px)`;

    // Fundido de entrada, respiro suave entre cortes y fundido final a negro
    let curtain = 0;
    if (elapsed < 1.5) curtain = 1 - smoother(elapsed / 1.5);
    else if (elapsed > INTRO_DURATION - 1.6) {
      curtain = smoother(clamp01((elapsed - (INTRO_DURATION - 1.6)) / 1.6));
    } else if (localT < 0.065 && idx > 0) {
      curtain = 0.32 * (1 - localT / 0.065);
    } else if (localT > 0.935 && idx < SHOTS.length - 1) {
      curtain = 0.32 * ((localT - 0.935) / 0.065);
    }
    fadeEl.style.opacity = String(curtain);

    if (elapsed >= INTRO_DURATION) finish();
  }

  return {
    get active() { return active; },
    start,
    update,
    skip,
  };
}