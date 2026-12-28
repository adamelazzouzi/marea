const CSS = `
#splash {
  position: fixed; inset: 0; z-index: 70;
  display: flex; flex-direction: column; align-items: center; justify-content: space-between;
  padding: clamp(28px, 6vh, 64px) 24px clamp(28px, 5vh, 52px);
  color: var(--ink, #eaf4f6);
  background:
    radial-gradient(62% 52% at 50% 44%, rgba(6, 15, 25, .14) 0%, rgba(5, 13, 22, .56) 68%, rgba(3, 8, 15, .88) 100%),
    linear-gradient(180deg, rgba(4, 10, 18, .70) 0%, rgba(4, 10, 18, .18) 40%, rgba(4, 10, 18, .22) 62%, rgba(3, 8, 15, .84) 100%);
  transition: opacity .65s cubic-bezier(.4, 0, .2, 1);
  user-select: none;
}
#splash.ready {
  cursor: pointer;
}
#splash.out {
  opacity: 0;
  pointer-events: none;
}

.sp-top {
  display: flex; align-items: center; gap: 10px;
  font-size: 10px; letter-spacing: .32em; text-transform: uppercase;
  color: rgba(216, 176, 106, .85);
  text-shadow: 0 2px 12px rgba(0, 0, 0, .65);
  opacity: 0; animation: sp-fade .9s ease .08s forwards;
}
.sp-top i {
  width: 24px; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(216, 176, 106, .75));
}
.sp-top i.r {
  background: linear-gradient(90deg, rgba(216, 176, 106, .75), transparent);
}

.sp-hero {
  display: flex; flex-direction: column; align-items: center; text-align: center;
  margin-top: -2vh;
  animation: sp-hero-in 1s cubic-bezier(.2, .8, .2, 1) both;
}
@keyframes sp-hero-in {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes sp-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}

.sp-emblem {
  width: 56px; height: 56px; margin-bottom: 18px;
  filter: drop-shadow(0 6px 18px rgba(0, 0, 0, .55)) drop-shadow(0 0 18px rgba(216, 176, 106, .22));
}
.sp-compass-needle {
  transform-origin: 28px 28px;
  animation: sp-needle 4.8s ease-in-out infinite;
}
#splash.ready .sp-compass-needle {
  animation: sp-needle-settle 1.1s cubic-bezier(.2, .9, .3, 1) forwards;
}
@keyframes sp-needle {
  0%, 100% { transform: rotate(-16deg); }
  50% { transform: rotate(22deg); }
}
@keyframes sp-needle-settle {
  from { transform: rotate(12deg); }
  to { transform: rotate(0deg); }
}

.sp-word {
  margin: 0;
  font-size: clamp(50px, 11.5vw, 96px);
  font-weight: 800; line-height: .94;
  letter-spacing: .34em; text-indent: .34em;
  background: linear-gradient(180deg, #fffdf6 0%, #f1e2c0 48%, #d8b06a 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 10px 30px rgba(0, 0, 0, .72));
}
.sp-rule {
  width: min(280px, 56vw); height: 1px; margin: 18px auto 14px;
  background: linear-gradient(90deg, transparent, rgba(216, 176, 106, .75) 28%, rgba(62, 230, 168, .65) 72%, transparent);
}
.sp-sub {
  margin: 0;
  font-size: clamp(11.5px, 1.8vw, 13.5px);
  letter-spacing: .24em; text-transform: uppercase;
  color: rgba(234, 244, 246, .84);
  text-shadow: 0 2px 14px rgba(0, 0, 0, .75);
}

.sp-bottom {
  width: min(360px, 88vw);
  display: flex; flex-direction: column; align-items: center; gap: 12px;
  min-height: 82px; justify-content: flex-end;
}

.sp-load {
  width: 100%; display: flex; flex-direction: column; gap: 9px;
  transition: opacity .35s ease, transform .35s ease;
}
#splash.ready .sp-load {
  opacity: 0; transform: translateY(6px); pointer-events: none; position: absolute; visibility: hidden;
}
.sp-meta {
  display: flex; align-items: baseline; justify-content: space-between;
  font-size: 11px; letter-spacing: .14em; text-transform: uppercase;
  color: rgba(216, 232, 238, .82);
  text-shadow: 0 2px 10px rgba(0, 0, 0, .7);
}
.sp-pct {
  color: #d8b06a; font-weight: 700; font-variant-numeric: tabular-nums;
}
.sp-track {
  position: relative; width: 100%; height: 2px;
  background: rgba(255, 255, 255, .18);
  border-radius: 2px; overflow: hidden;
}
.sp-fill {
  height: 100%; width: 4%;
  background: linear-gradient(90deg, #d8b06a 0%, #3ee6a8 65%, #5fd0ff 100%);
  box-shadow: 0 0 12px rgba(62, 230, 168, .55);
  transition: width .18s linear;
}

.sp-cta {
  display: none; align-items: center; justify-content: center; gap: 12px;
  width: min(230px, 72vw); padding: 13px 28px;
  border-radius: 999px;
  border: 1px solid rgba(216, 176, 106, .72);
  background:
    linear-gradient(180deg, rgba(22, 38, 54, .78), rgba(8, 17, 28, .88));
  color: #fff5df;
  font: 700 13px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
  letter-spacing: .28em; text-indent: .28em; text-transform: uppercase;
  cursor: pointer;
  box-shadow:
    0 14px 36px rgba(0, 0, 0, .55),
    inset 0 1px 0 rgba(255, 245, 223, .22),
    0 0 28px rgba(216, 176, 106, .18);
  transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease, background .18s ease;
  animation: sp-cta-in .55s cubic-bezier(.2, .8, .2, 1) both;
}
#splash.ready .sp-cta { display: inline-flex; }
.sp-cta:hover {
  transform: translateY(-2px);
  border-color: #f0cf94;
  background: linear-gradient(180deg, rgba(216, 176, 106, .24), rgba(14, 28, 42, .9));
  box-shadow:
    0 18px 42px rgba(0, 0, 0, .62),
    inset 0 1px 0 rgba(255, 245, 223, .36),
    0 0 36px rgba(216, 176, 106, .34);
}
.sp-cta:active { transform: translateY(0); }
.sp-cta:focus-visible { outline: 2px solid #5fd0ff; outline-offset: 4px; }
@keyframes sp-cta-in {
  from { opacity: 0; transform: translateY(10px) scale(.97); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.sp-whisper {
  margin: 0; font-size: 11px; letter-spacing: .08em;
  color: rgba(206, 224, 232, .62);
  text-shadow: 0 2px 10px rgba(0, 0, 0, .7);
}
#splash.ready .sp-whisper { color: rgba(218, 234, 240, .74); }

@media (max-width: 560px) {
  .sp-word { letter-spacing: .24em; text-indent: .24em; }
  .sp-sub { letter-spacing: .16em; }
}
@media (prefers-reduced-motion: reduce) {
  .sp-top, .sp-hero, .sp-cta, .sp-compass-needle, #splash.ready .sp-compass-needle { animation: none !important; opacity: 1; }
  #splash, .sp-fill, .sp-load { transition: none !important; }
}
`;

const STAGES = [
  [0, 'Trazando la costa…'],
  [36, 'Templando la marea…'],
  [70, 'Encendiendo el faro…'],
  [94, 'Últimos reflejos…'],
];

// ---------- Pantalla de carga cinematográfica ----------
// Deja ver la cala viva en 3D detrás. El clic o Enter desbloquea el audio.
export function showSplash(waitFor, { cta: ctaLabel = 'Entrar', instant = false } = {}) {
  return new Promise((resolve) => {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'splash';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Marea');
    if (instant) {
      overlay.style.opacity = '0';
    }
    overlay.innerHTML = `
      <div class="sp-top"><i></i><span>Cala del farero</span><i class="r"></i></div>
      <div class="sp-hero">
        <svg class="sp-emblem" viewBox="0 0 56 56" fill="none" aria-hidden="true">
          <circle cx="28" cy="28" r="24" stroke="rgba(216,176,106,.62)" stroke-width="1.2"/>
          <circle cx="28" cy="28" r="19" stroke="rgba(95,208,255,.28)" stroke-width="1" stroke-dasharray="2 4"/>
          <path d="M28 4v6M28 46v6M4 28h6M46 28h6" stroke="rgba(216,176,106,.8)" stroke-width="1.3" stroke-linecap="round"/>
          <g class="sp-compass-needle">
            <path d="M28 11l4.4 17L28 24.6 23.6 28 28 11z" fill="#d8b06a"/>
            <path d="M28 45l-4.4-17L28 31.4 32.4 28 28 45z" fill="rgba(234,244,246,.62)"/>
          </g>
          <circle cx="28" cy="28" r="2.6" fill="#fff5df" stroke="#0c1c2c" stroke-width="1"/>
        </svg>
        <h1 class="sp-word">MAREA</h1>
        <div class="sp-rule"></div>
        <p class="sp-sub">La isla · el faro · la marea</p>
      </div>
      <div class="sp-bottom">
        <div class="sp-load" aria-live="polite">
          <div class="sp-meta">
            <span class="sp-stage">Trazando la costa…</span>
            <span class="sp-pct">0%</span>
          </div>
          <div class="sp-track"><div class="sp-fill"></div></div>
        </div>
        <button class="sp-cta" type="button"></button>
        <p class="sp-whisper">🔊 El audio se activa al entrar</p>
      </div>
    `;
    document.body.appendChild(overlay);

    const fill = overlay.querySelector('.sp-fill');
    const stageEl = overlay.querySelector('.sp-stage');
    const pctEl = overlay.querySelector('.sp-pct');
    const whisper = overlay.querySelector('.sp-whisper');
    const cta = overlay.querySelector('.sp-cta');
    cta.textContent = ctaLabel;

    let ready = false;
    let canDismiss = !instant;
    let finished = false;
    let pct = 4;
    let lastStage = '';
    let tick = null;
    let failsafe = null;

    const setProgress = (value) => {
      pct = Math.max(pct, Math.min(100, value));
      const rounded = Math.round(pct);
      fill.style.width = `${rounded}%`;
      pctEl.textContent = `${rounded}%`;
      let label = STAGES[0][1];
      for (let i = 0; i < STAGES.length; i++) {
        if (rounded >= STAGES[i][0]) label = STAGES[i][1];
      }
      if (label !== lastStage) {
        lastStage = label;
        stageEl.textContent = label;
      }
    };

    const markReady = () => {
      if (ready) return;
      ready = true;
      if (tick) clearInterval(tick);
      setProgress(100);
      stageEl.textContent = 'Listo';
      if (instant) {
        if (finished) return;
        overlay.classList.add('ready');
        whisper.textContent = 'Haz clic o pulsa Enter para volver al menú';
        requestAnimationFrame(() => { overlay.style.opacity = '1'; });
        setTimeout(() => { canDismiss = true; }, 650);
        return;
      }
      setTimeout(() => {
        if (finished) return;
        overlay.classList.add('ready');
        whisper.textContent = 'Haz clic o pulsa Enter · el audio se activa al entrar';
      }, 160);
    };

    if (instant) {
      markReady();
    } else {
      // Progreso fluido mientras cargan los recursos del menú / audio
      const t0 = performance.now();
      tick = setInterval(() => {
        if (ready) { clearInterval(tick); return; }
        const elapsed = (performance.now() - t0) / 1000;
        const eased = 92 * (1 - Math.exp(-elapsed * 0.95));
        setProgress(eased);
      }, 80);

      Promise.resolve(waitFor).then(markReady, markReady);
      failsafe = setTimeout(markReady, 7000);
    }

    function go() {
      if (!ready || !canDismiss || finished) return;
      finished = true;
      if (failsafe) clearTimeout(failsafe);
      if (tick) clearInterval(tick);
      window.removeEventListener('keydown', onKey);
      overlay.classList.add('out');
      if (instant) overlay.style.opacity = '0';
      setTimeout(() => { overlay.remove(); style.remove(); }, 680);
      resolve();
    }

    function onKey(e) {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(); }
    }

    overlay.addEventListener('click', go);
    window.addEventListener('keydown', onKey);
  });
}