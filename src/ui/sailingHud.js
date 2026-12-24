import { $ } from './format.js';

// ---------- HUD de navegación ----------
// Solo existe mientras navegas. Velocidad, flecha al círculo de pesca y
// distancia al amarre: con eso nunca te pierdes ni te quedas tirado en el mar.
// Se escribe en el DOM únicamente cuando algún valor cambia de verdad.
export function createSailingHud() {
  const el = $('sail');
  const speedEl = $('sail-speed');
  const fillEl = $('sail-speed-fill');
  const distEl = $('sail-dist');
  const pierEl = $('sail-pier');
  const arrowEl = $('sail-arrow');
  const stateEl = $('sail-state');
  let last = '';

  return {
    setSail(info) {
      if (!info) { el.classList.remove('on'); last = ''; return; }
      el.classList.add('on');
      const spd = Math.abs(info.speed);
      const key = `${spd.toFixed(1).replace('.', ',')}|${Math.round(info.circle)}|${Math.round(info.pier)}|${Math.round(info.bearing * 24)}|${info.hint}`;
      if (key === last) return;
      last = key;
      speedEl.textContent = `${spd.toFixed(1).replace('.', ',')} m/s`;
      fillEl.style.width = `${Math.min(100, (spd / 7.2) * 100)}%`;
      distEl.textContent = `${Math.round(info.circle)} m`;
      pierEl.textContent = `⚓ Muelle a ${Math.round(info.pier)} m`;
      arrowEl.style.transform = `rotate(${(-info.bearing * 180) / Math.PI}deg)`;
      stateEl.textContent = info.hint;
      el.classList.toggle('near', !!info.hint);
    },
  };
}