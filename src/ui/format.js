// ---------- Utilidades de la interfaz ----------
export const $ = (id) => document.getElementById(id);
export const fmt = new Intl.NumberFormat('es-ES');
export const pad2 = (n) => String(n).padStart(2, '0');
// CORRECCIÓN: minutos truncados, no redondeados (antes podía salir "21:60")
export const hhmm = (h) => `${pad2(Math.floor(h))}:${pad2(Math.floor((h % 1) * 60))}`;
export const pct = (v) => `${Math.round(v * 100)}%`;
const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESC[ch]);