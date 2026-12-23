// ---------- Entrada de pesca: ratón, Espacio y teclas de aparejo ----------
const AIM_LIMIT = 0.55;
export function bindInput(canvas, { S, pressDown, pressUp, toIdle, setRig, cancelLure }) {
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) { cancelLure(); return; }
    if (e.button !== 0) return;
    pressDown();
  });
  window.addEventListener('pointerup', (e) => { if (e.button === 0) pressUp(); });
  canvas.addEventListener('pointermove', (e) => {
    if (!S.active) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    if (S.state === 'lureView') {
      // En la vista cenital el puntero mueve el señuelo, no la cámara
      S.lurePointer.x = nx;
      S.lurePointer.y = ny;
      return;
    }
    S.yawTarget = -nx * AIM_LIMIT;
    S.pitchTarget = ny * 0.04;
  });
  // Un botón pulsado con el ratón suelta el foco: así Espacio vuelve a lanzar.
  // Con teclado (detail 0) el foco se conserva.
  document.addEventListener('click', (e) => {
    if (e.detail > 0) e.target.closest?.('button')?.blur();
  });
  window.addEventListener('keydown', (e) => {
    if (S.active && (e.code === 'Digit1' || e.code === 'Numpad1')) { setRig('fondo'); return; }
    if (S.active && (e.code === 'Digit2' || e.code === 'Numpad2')) { setRig('bolla'); return; }
    if (S.active && (e.code === 'Digit3' || e.code === 'Numpad3')) { setRig('senuelo'); return; }
    if (S.active && e.code === 'KeyQ') { cancelLure(); return; }
    if (e.code !== 'Space') return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON') return;
    e.preventDefault();
    if (e.repeat) return;
    pressDown();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') pressUp();
  });
  window.addEventListener('blur', () => {
    S.reeling = false;
    if (S.state === 'charge') toIdle();
  });
}