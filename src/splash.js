const CSS = `
#splash {
  position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; padding: 24px;
  background:
    radial-gradient(120% 80% at 18% 0%, rgba(255,179,71,.16), transparent 60%),
    radial-gradient(100% 70% at 85% 100%, rgba(62,230,168,.14), transparent 60%),
    rgba(4, 9, 16, .82);
  backdrop-filter: blur(14px) saturate(1.1);
  -webkit-backdrop-filter: blur(14px) saturate(1.1);
  transition: opacity .6s ease;
}
#splash.out { opacity: 0; pointer-events: none; }
#splash.ready { cursor: pointer; }
.sp-card {
  width: min(540px, 100%); text-align: center; overflow: hidden;
  background: linear-gradient(180deg, rgba(14,26,40,.94), rgba(7,14,22,.96));
  border: 1px solid var(--line-strong); border-radius: 20px;
  box-shadow: 0 40px 100px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.06);
  animation: sp-rise .8s cubic-bezier(.2,.8,.2,1) both;
}
@keyframes sp-rise { from { opacity: 0; transform: translateY(22px) scale(.98); } to { opacity: 1; transform: none; } }
.sp-ribbon { height: 4px; background: linear-gradient(90deg, var(--sea), var(--info) 32%, var(--gold) 68%, var(--coral)); }
.sp-body { padding: 30px 28px 26px; }
.sp-word {
  margin: 0; font-size: clamp(40px, 10vw, 64px); line-height: 1; letter-spacing: .24em; text-indent: .24em; font-weight: 800;
  background: linear-gradient(100deg, #eafcff, var(--sea) 28%, var(--info) 58%, var(--gold));
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 26px rgba(62,230,168,.3));
}
.sp-tag { margin: 12px 0 0; font-size: 13px; color: #b9cfd8; letter-spacing: .04em; }
.sp-feats { list-style: none; margin: 22px 0 0; padding: 0; display: grid; gap: 9px; text-align: left; }
.sp-feats li { display: flex; gap: 10px; align-items: flex-start; font-size: 12.5px; color: #c8dde4; line-height: 1.45; }
.sp-feats i { width: 7px; height: 7px; border-radius: 50%; margin-top: 6px; flex: none; background: var(--c); box-shadow: 0 0 10px var(--c); }
.sp-feats b { color: var(--ink); font-weight: 600; }
.sp-bar { width: 220px; height: 4px; margin: 24px auto 12px; border-radius: 2px; background: rgba(255,255,255,.12); overflow: hidden; }
.sp-bar div { width: 40%; height: 100%; border-radius: 2px; background: linear-gradient(90deg, var(--sea), var(--info)); animation: sp-slide 1.1s ease-in-out infinite; }
@keyframes sp-slide { 0% { margin-left: -40%; } 100% { margin-left: 100%; } }
#splash.ready .sp-bar { display: none; }
.sp-msg { margin: 20px 0 0; font-size: 15px; color: #cfe3e8; }
#splash.ready .sp-msg { animation: sp-pulse 1.6s ease-in-out infinite; font-size: 17px; color: var(--sea); font-weight: 700; }
@keyframes sp-pulse { 0%,100% { opacity: .5; } 50% { opacity: 1; } }
.sp-foot { margin: 14px 0 0; font-size: 11px; color: #7d949f; line-height: 1.5; }
@media (prefers-reduced-motion: reduce) {
  .sp-card { animation: none; }
  .sp-bar div, #splash.ready .sp-msg { animation: none; }
}
`;

// ---------- Pantalla de carga ----------
// La cala ya se está renderizando detrás, desenfocada. El clic de entrada es
// también el gesto que exige el audio.
export function showSplash(waitFor) {
  return new Promise((resolve) => {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    const overlay = document.createElement('div');
    overlay.id = 'splash';
    overlay.innerHTML = `
      <div class="sp-card">
        <div class="sp-ribbon"></div>
        <div class="sp-body">
          <h1 class="sp-word">MAREA</h1>
          <p class="sp-tag">Una isla, una choza y un mar que hay que ganarse</p>
          <ul class="sp-feats">
            <li style="--c: var(--sea)"><i></i><span><b>Empieza en la orilla.</b> La silla del muelle es tu primer sitio de pesca: cada pez tiene su hora y su cebo.</span></li>
            <li style="--c: var(--info)"><i></i><span><b>Gánate la barca.</b> Vacía la orilla, vuelve a casa y duerme de noche. Al despertar, el farero te la presta.</span></li>
            <li style="--c: var(--gold)"><i></i><span><b>Sal al mar abierto.</b> Rema hasta la ensenada del arco y pesca lo que nunca se acerca a la costa.</span></li>
          </ul>
          <div class="sp-bar"><div></div></div>
          <div class="sp-msg">Preparando la cala…</div>
          <p class="sp-foot">El sonido arranca al entrar y se silencia desde el botón de arriba a la derecha.</p>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const msg = overlay.querySelector('.sp-msg');
    let ready = false;
    let finished = false;
    const markReady = () => {
      if (ready) return;
      ready = true;
      overlay.classList.add('ready');
      msg.textContent = 'Haz clic para continuar';
    };
    waitFor.then(markReady);
    const failsafe = setTimeout(markReady, 7000);
    function go() {
      if (!ready || finished) return;
      finished = true;
      clearTimeout(failsafe);
      window.removeEventListener('keydown', onKey);
      overlay.classList.add('out');
      setTimeout(() => { overlay.remove(); style.remove(); }, 650);
      resolve();
    }
    function onKey(e) {
      if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); go(); }
    }
    overlay.addEventListener('click', go);
    window.addEventListener('keydown', onKey);
  });
}