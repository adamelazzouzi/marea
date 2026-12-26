// ---------- Cuadro de diálogo con Tomás el farero ----------
export function createDialogue({ audio }) {
  const root = document.getElementById('dialogue');
  const speakerEl = document.getElementById('dlg-speaker');
  const textEl = document.getElementById('dlg-text');
  const btn = document.getElementById('dlg-btn');

  let open = false;
  let queue = [];
  let idx = 0;
  let doneCb = null;

  function render() {
    const line = queue[idx];
    if (!line) return close();
    speakerEl.textContent = line.speaker ?? 'Tomás · el farero';
    textEl.innerHTML = line.text;
    btn.textContent = idx < queue.length - 1 ? 'Siguiente ▸' : (line.button ?? 'Entendido');
  }

  function close() {
    if (!open) return;
    open = false;
    root?.classList.remove('open');
    window.removeEventListener('keydown', onKey, true);
    const cb = doneCb;
    doneCb = null;
    queue = [];
    idx = 0;
    cb?.();
  }

  function advance() {
    if (!open) return;
    audio?.play('ui');
    if (idx < queue.length - 1) {
      idx++;
      render();
    } else {
      close();
    }
  }

  function onKey(e) {
    if (!open) return;
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
      e.preventDefault();
      e.stopPropagation();
      advance();
    }
  }

  btn?.addEventListener('click', (e) => {
    e.stopPropagation();
    advance();
  });

  function show(lines, onDone) {
    if (!root || !lines?.length) { onDone?.(); return; }
    queue = lines;
    idx = 0;
    doneCb = onDone ?? null;
    open = true;
    render();
    root.classList.add('open');
    audio?.play('ui');
    window.addEventListener('keydown', onKey, true);
  }

  return {
    get isOpen() { return open; },
    show,
    close,
  };
}
