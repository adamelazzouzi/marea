// ---------- Cuadro de diálogo con Tomás el farero ----------
// Soporta efecto máquina de escribir que respeta etiquetas inline (<b>...</b>)
// y puntos de progreso. Pulsar Espacio/E/Enter/Clic mientras escribe completa
// la línea al instante; volver a pulsar avanza a la siguiente.

const TYPE_CPS = 52; // caracteres por segundo

function tokenizeHtml(html) {
  const tokens = [];
  const re = /(<\/?[^>]+>)/g;
  let last = 0;
  let m;
  while ((m = re.exec(html)) !== null) {
    if (m.index > last) tokens.push({ tag: false, text: html.slice(last, m.index) });
    tokens.push({ tag: true, text: m[1] });
    last = re.lastIndex;
  }
  if (last < html.length) tokens.push({ tag: false, text: html.slice(last) });
  return tokens;
}

function sliceHtml(tokens, maxChars) {
  let out = '';
  let left = maxChars;
  const openTags = [];
  for (const tok of tokens) {
    if (tok.tag) {
      if (tok.text.startsWith('</')) {
        openTags.pop();
        out += tok.text;
      } else {
        const nameMatch = /^<([a-z0-9]+)/i.exec(tok.text);
        if (nameMatch && !tok.text.endsWith('/>')) openTags.push(nameMatch[1]);
        out += tok.text;
      }
    } else if (left > 0) {
      const part = tok.text.slice(0, left);
      out += part;
      left -= part.length;
    }
  }
  for (let i = openTags.length - 1; i >= 0; i--) {
    out += `</${openTags[i]}>`;
  }
  return out;
}

export function createDialogue({ audio }) {
  const root = document.getElementById('dialogue');
  const speakerEl = document.getElementById('dlg-speaker');
  const textEl = document.getElementById('dlg-text');
  const dotsEl = document.getElementById('dlg-dots');
  const btn = document.getElementById('dlg-btn');

  let open = false;
  let queue = [];
  let idx = 0;
  let doneCb = null;
  let typing = false;
  let tokens = [];
  let totalChars = 0;
  let shownChars = 0;
  let rafId = null;
  let lastTs = 0;
  let currentHtml = '';

  function stopTyping() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    typing = false;
    textEl?.classList.remove('typing');
  }

  function finishLine() {
    stopTyping();
    shownChars = totalChars;
    if (textEl) textEl.innerHTML = currentHtml;
  }

  function tick(ts) {
    if (!typing) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.08);
    lastTs = ts;
    shownChars += TYPE_CPS * dt;
    const count = Math.floor(shownChars);
    if (count >= totalChars) {
      finishLine();
      return;
    }
    textEl.innerHTML = sliceHtml(tokens, count);
    rafId = requestAnimationFrame(tick);
  }

  function renderDots() {
    if (!dotsEl) return;
    if (queue.length <= 1) {
      dotsEl.innerHTML = '';
      return;
    }
    dotsEl.innerHTML = queue
      .map((_, i) => `<i class="${i === idx ? 'on' : i < idx ? 'done' : ''}"></i>`)
      .join('');
  }

  function render() {
    const line = queue[idx];
    if (!line) return close();
    stopTyping();
    speakerEl.textContent = line.speaker ?? 'Tomás · el farero';
    btn.textContent = idx < queue.length - 1 ? 'Siguiente ▸' : (line.button ?? 'Entendido');
    renderDots();

    currentHtml = line.text;
    tokens = tokenizeHtml(currentHtml);
    totalChars = tokens.reduce((sum, t) => sum + (t.tag ? 0 : t.text.length), 0);
    shownChars = 0;
    lastTs = 0;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || totalChars <= 2) {
      textEl.innerHTML = currentHtml;
      return;
    }
    typing = true;
    textEl.innerHTML = '';
    textEl.classList.add('typing');
    rafId = requestAnimationFrame(tick);
  }

  function close() {
    if (!open) return;
    stopTyping();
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
    if (typing) {
      finishLine();
      return;
    }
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

  root?.addEventListener('click', (e) => {
    if (e.target === btn) return;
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
