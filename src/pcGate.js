// ---------- Bloqueo para móviles y tablets (solo PC) ----------
const CSS = `
#pc-gate {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; align-items: center; justify-content: center; padding: 24px;
  background:
    radial-gradient(120% 80% at 50% 0%, rgba(62, 230, 168, .12), transparent 60%),
    radial-gradient(90% 70% at 85% 100%, rgba(216, 176, 106, .12), transparent 60%),
    #07111d;
  color: #eaf4f6;
  font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
  text-align: center;
}
.pc-gate-card {
  width: min(440px, 100%);
  padding: 32px 26px 26px;
  border-radius: 18px;
  border: 1px solid rgba(216, 176, 106, .42);
  background: linear-gradient(180deg, rgba(16, 28, 42, .96), rgba(8, 15, 24, .98));
  box-shadow: 0 32px 84px rgba(0, 0, 0, .7), inset 0 1px 0 rgba(255, 245, 214, .1);
}
.pc-gate-icon { font-size: 46px; line-height: 1; margin-bottom: 14px; }
.pc-gate-card h1 {
  margin: 0; font-size: 26px; letter-spacing: .04em;
  background: linear-gradient(100deg, #fff6dd, #d8b06a 52%, #3ee6a8);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.pc-gate-card p {
  margin: 12px 0 0; font-size: 14px; line-height: 1.6; color: #c4d8e0;
}
.pc-gate-req {
  display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;
  margin-top: 20px; padding-top: 16px;
  border-top: 1px solid rgba(216, 176, 106, .2);
  font-size: 12px; color: #f0d28b; font-weight: 600;
}
.pc-gate-req span {
  padding: 6px 12px; border-radius: 8px;
  background: rgba(255, 255, 255, .04);
  border: 1px solid rgba(216, 176, 106, .25);
}
`;

export function isUnsupportedDevice() {
  const ua = navigator.userAgent || '';
  const mobileUA = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const touchOnly = typeof window.matchMedia === 'function'
    && window.matchMedia('(pointer: coarse)').matches
    && !window.matchMedia('(any-pointer: fine)').matches;
  return mobileUA || iPadOS || touchOnly;
}

export function showPcGate() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const wrap = document.createElement('div');
  wrap.id = 'pc-gate';
  wrap.setAttribute('role', 'alertdialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.innerHTML = `
    <div class="pc-gate-card">
      <div class="pc-gate-icon" aria-hidden="true">🖥️</div>
      <h1>Marea es solo para PC</h1>
      <p>
        Este juego está diseñado exclusivamente para ordenador, ya que necesita
        teclado y ratón para caminar por la isla, gobernar la barca y pescar con precisión.
      </p>
      <p>Ábrelo desde un PC o portátil para disfrutar de la experiencia completa.</p>
      <div class="pc-gate-req">
        <span>⌨️ Teclado (WASD)</span>
        <span>🖱️ Ratón</span>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
}
