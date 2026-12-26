import * as THREE from 'three';

// ---------- Ajustes rápidos ----------
const INTRO_DURATION = 38.4;   // Duración total de la intro (segundos)
const INTRO_START_SEC = 0;     // Segundo inicial de audio/musica-intro.ogg
const MUSIC_FADE_IN = 2.4;     // Fade-in de musica-intro.ogg
const MUSIC_FADE_OUT = 3.5;    // Fade-out hacia el ambiente costero procedural antes de acabar
const SKIP_SHOW_AT = 1.4;      // Cuándo aparece el botón discreto "Saltar"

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
    linear-gradient(180deg, rgba(4,9,16,.60) 0%, rgba(4,9,16,0) 24%, rgba(4,9,16,0) 64%, rgba(4,9,16,.74) 100%),
    radial-gradient(115% 88% at 50% 45%, rgba(0,0,0,0) 46%, rgba(4,9,16,.58) 100%);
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
.in-credit {
  margin: 0;
  font-family: system-ui, -apple-system, sans-serif;
  font-size: clamp(13px, 1.5vw, 17px);
  font-weight: 500;
  letter-spacing: .34em;
  text-indent: .34em;
  text-transform: uppercase;
  color: rgba(250, 244, 230, .92);
  text-shadow: 0 3px 22px rgba(0,0,0,.85);
}
.in-credit b {
  color: #ffd54a;
  font-weight: 700;
}
.in-eyebrow {
  font-family: system-ui, -apple-system, sans-serif;
  font-size: 11px; letter-spacing: .38em; text-transform: uppercase;
  color: rgba(255, 213, 74, .92);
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
body.in-intro #notices,
body.in-intro #tutorial-hud {
  opacity: 0 !important;
  pointer-events: none !important;
}
`;

// Showcase de toda la isla y todas sus zonas: solo crédito inicial y 2 textos finales
const SHOTS = [
  // 1. Crédito inicial sobre vista aérea completa de la isla y la cala
  {
    t0: 0.0, t1: 4.6,
    p0: [28.0, 17.5, 42.0], p1: [16.0, 13.5, 36.0],
    l0: [-4.0, 2.0, 6.0],   l1: [-2.0, 1.8, 4.0],
    credit: 'Desarrollado por <b>Adam</b>',
    center: true,
  },
  // 2. La Orilla: el muelle, la silla y la barca amarrada (sin texto)
  {
    t0: 4.6, t1: 9.0,
    p0: [-9.5, 4.4, 2.0],   p1: [7.5, 3.8, -1.2],
    l0: [1.0, 1.0, 9.2],    l1: [2.2, 0.8, 7.6],
  },
  // 3. El faro y el muelle del farero (sin texto)
  {
    t0: 9.0, t1: 13.5,
    p0: [-10.0, 10.2, -41.0], p1: [-36.0, 12.2, -21.0],
    l0: [-24.0, 5.8, -30.0],  l1: [-20.0, 3.6, -24.0],
  },
  // 4. La hoguera y la choza (sin texto)
  {
    t0: 13.5, t1: 17.5,
    p0: [-10.8, 4.6, 11.2], p1: [-1.2, 3.5, 13.0],
    l0: [-4.8, 1.4, 18.2],  l1: [3.2, 2.4, 22.8],
  },
  // 5. El mirador en la loma oeste (sin texto)
  {
    t0: 17.5, t1: 21.5,
    p0: [-18.2, 6.2, 29.8], p1: [-9.2, 4.8, 22.2],
    l0: [-12.2, 2.8, 24.5], l1: [-19.0, 3.4, -14.0],
  },
  // 6. Mar Abierto y el canal de linternas (sin texto)
  {
    t0: 21.5, t1: 26.0,
    p0: [20.0, 7.8, -16.0], p1: [16.5, 7.0, -56.0],
    l0: [10.0, 1.0, -52.0], l1: [16.0, 1.2, -96.0],
  },
  // 7. El Abismo y el Gran Arco (sin texto)
  {
    t0: 26.0, t1: 30.2,
    p0: [11.0, 9.8, -96.0], p1: [27.0, 8.6, -138.0],
    l0: [22.0, 1.8, -148.0], l1: [29.0, 2.8, -196.0],
    abyss: 0.72,
  },
  // 8. Penúltimo texto: título principal
  {
    t0: 30.2, t1: 34.4,
    p0: [7.5, 6.2, -6.5], p1: [4.0, 5.0, 3.5],
    l0: [1.8, 2.6, 18.0], l1: [2.8, 2.8, 21.5],
    title: 'MAREA',
    sub: 'Tu viaje comienza ahora',
    center: true,
  },
  // 9. Último texto: el despertar
  {
    t0: 34.4, t1: 38.4,
    p0: [2.6, 3.05, 15.6], p1: [3.2, 2.86, 19.3],
    l0: [3.2, 2.45, 22.8], l1: [3.2, 2.45, 22.8],
    eyebrow: 'Al atardecer',
    line: 'Despiertas en la choza',
    center: false,
  },
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);

function lerpV(out, a, b, k) {
  out.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k);
}

export function createIntro({ camera, music }) {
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

  let active = false;
  let elapsed = 0;
  let currentShot = -1;
  let musicHandedOff = false;
  let skipping = false;
  let skipT = 0;
  let skipFromFade = 0;
  let onDoneCb = null;
  let revealRaf = 0;
  let abyssFactor = 0;

  function renderShotText(shot) {
    stageEl.classList.toggle('center', !!shot.center);
    if (shot.credit) {
      stageEl.innerHTML = `
        <p class="in-credit">${shot.credit}</p>
        <div class="in-rule"></div>
      `;
    } else if (shot.title) {
      stageEl.innerHTML = `
        <div class="in-title">${shot.title}</div>
        <div class="in-rule"></div>
        <p class="in-sub">${shot.sub}</p>
      `;
    } else if (shot.line) {
      stageEl.innerHTML = `
        <div class="in-eyebrow">${shot.eyebrow}</div>
        <p class="in-line">${shot.line}</p>
      `;
    } else {
      stageEl.innerHTML = '';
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
      const dt = Math.min((now - last) / 1000, 0.12);
      last = now;
      alpha -= dt / 0.7;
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
    abyssFactor = 0;
    window.removeEventListener('keydown', onKeyCapture, true);
    document.body.classList.remove('in-intro');
    stageEl.style.opacity = '0';
    skipBtn.classList.remove('show');
    fadeEl.style.opacity = '1';
    if (!musicHandedOff) {
      musicHandedOff = true;
      music?.set('none', 0, 2.2);
    }
    const cb = onDoneCb;
    onDoneCb = null;
    cb?.();
    revealAfterFinish();
  }

  function skip() {
    if (!active) return;
    if (skipping) { finish(); return; }
    skipping = true;
    skipT = 0;
    skipFromFade = parseFloat(fadeEl.style.opacity) || 0;
    skipBtn.classList.remove('show');
    if (!musicHandedOff) {
      musicHandedOff = true;
      music?.set('none', 0, 1.4);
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
    currentShot = -1;
    musicHandedOff = false;
    skipping = false;
    skipT = 0;
    abyssFactor = 0;
    onDoneCb = onDone ?? null;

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

    if (skipping) {
      skipT += dt;
      const k = clamp01(skipT / 0.25);
      fadeEl.style.opacity = String(skipFromFade + (1 - skipFromFade) * smoother(k));
      stageEl.style.opacity = String(1 - k);
      abyssFactor *= (1 - k);
      if (k >= 1) finish();
      return;
    }

    elapsed += dt;
    if (elapsed >= SKIP_SHOW_AT) skipBtn.classList.add('show');

    if (!musicHandedOff && elapsed >= INTRO_DURATION - MUSIC_FADE_OUT) {
      musicHandedOff = true;
      music?.set?.('none', 0, MUSIC_FADE_OUT);
    }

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

    lerpV(pos, shot.p0, shot.p1, k);
    lerpV(look, shot.l0, shot.l1, k);
    camera.position.copy(pos);
    camera.lookAt(look);

    const targetAbyss = shot.abyss ?? 0;
    abyssFactor += (targetAbyss - abyssFactor) * (1 - Math.exp(-3.2 * Math.max(dt, 0.016)));

    const hasText = !!(shot.credit || shot.title || shot.line);
    if (hasText) {
      const fadeTextIn = clamp01((elapsed - shot.t0 - 0.35) / 0.85);
      const fadeTextOut = clamp01((shot.t1 - elapsed - 0.35) / 0.75);
      stageEl.style.opacity = String(Math.min(fadeTextIn, fadeTextOut));
      stageEl.style.transform = shot.center
        ? `scale(${1 + localT * 0.035})`
        : `translateY(${(1 - localT) * 6 - 3}px)`;
    } else {
      stageEl.style.opacity = '0';
    }

    let curtain = 0;
    if (elapsed < 1.4) curtain = 1 - smoother(elapsed / 1.4);
    else if (elapsed > INTRO_DURATION - 1.6) {
      curtain = smoother(clamp01((elapsed - (INTRO_DURATION - 1.6)) / 1.6));
    } else if (localT < 0.065 && idx > 0) {
      curtain = (idx === 7 ? 0.55 : 0.28) * (1 - localT / 0.065);
    } else if (localT > 0.935 && idx < SHOTS.length - 1) {
      curtain = (idx === 6 ? 0.55 : 0.28) * ((localT - 0.935) / 0.065);
    }
    fadeEl.style.opacity = String(curtain);

    if (elapsed >= INTRO_DURATION) finish();
  }

  return {
    get active() { return active; },
    get abyssMix() { return abyssFactor; },
    start,
    update,
    skip,
  };
}