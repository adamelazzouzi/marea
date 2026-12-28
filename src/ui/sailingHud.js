import { $ } from './format.js';

// ---------- HUD de navegación ----------
// Muestra velocidad, flecha al destino activo (La Cueva, El Abismo, Mar Abierto o Muelle)
// y distancia al amarre. Solo toca el DOM cuando cambia algún valor.
function stripLeadingEmoji(str) {
  return String(str ?? '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
}

export function createSailingHud() {
  const el = $('sail');
  const labelEl = el.querySelector('.sail-label');
  const speedEl = $('sail-speed');
  const fillEl = $('sail-speed-fill');
  const distEl = $('sail-dist');
  const pierEl = $('sail-pier');
  const arrowEl = $('sail-arrow');
  const stateEl = $('sail-state');
  let last = '';

  return {
    setSail(info) {
      if (!info) { el.classList.remove('on', 'abyss', 'cave'); last = ''; return; }
      el.classList.add('on');
      const spd = Math.abs(info.speed);
      const label = stripLeadingEmoji(info.label ?? 'Zona de pesca');
      const targetId = info.target ?? 'sea';
      const hint = stripLeadingEmoji(info.hint ?? '');
      const key = `${targetId}|${label}|${spd.toFixed(1).replace('.', ',')}|${Math.round(info.circle)}|${Math.round(info.pier)}|${Math.round(info.bearing * 24)}|${hint}`;
      if (key === last) return;
      last = key;
      if (labelEl) labelEl.textContent = label;
      el.classList.toggle('abyss', targetId === 'abyss');
      el.classList.toggle('cave', targetId === 'cave');
      speedEl.textContent = `${spd.toFixed(1).replace('.', ',')} m/s`;
      fillEl.style.width = `${Math.min(100, (spd / 7.6) * 100)}%`;
      distEl.textContent = `${Math.round(info.circle)} m`;
      pierEl.textContent = info.canSwitch
        ? `Tab destino · Muelle ${Math.round(info.pier)} m`
        : `Muelle · ${Math.round(info.pier)} m`;
      arrowEl.style.transform = `rotate(${(-info.bearing * 180) / Math.PI}deg)`;
      stateEl.textContent = hint;
      el.classList.toggle('near', !!hint && !info.inCurrent && hint.startsWith('E ·'));
    },
  };
}