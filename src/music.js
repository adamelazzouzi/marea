// Las rutas se resuelven respecto a este archivo: proyectos/marea/audio/
const URLS = {
  menu: new URL('../audio/musica-menu.mp3', import.meta.url).href,
  game: new URL('../audio/musica-juego.mp3', import.meta.url).href,
};

// Margen para que la música al 100 % no tape a los efectos al 100 %
const LEVEL = 0.85;
const FADE = 1.2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Music {
  constructor(sound) {
    this.sound = sound;   // lee su canal propio: musicLevel (independiente de los efectos)
    this.blocked = false;
    this.tracks = {};
    for (const [name, url] of Object.entries(URLS)) {
      const audio = new Audio(url);
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = 0;
      const t = { name, audio, want: false, gain: 0, pending: false, failed: false };
      audio.addEventListener('error', () => {
        t.failed = true;
        console.warn(`Música: no se pudo cargar "${name}" (${url}). ¿Está el archivo en proyectos/marea/audio/?`);
      });
      this.tracks[name] = t;
    }
    const unlock = () => {
      if (!this.blocked) return;
      this.blocked = false;
      this.update(0);
    };
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlock, { capture: true });
  }

  set(mode) {
    this.tracks.menu.want = mode === 'menu';
    this.tracks.game.want = mode === 'game';
  }

  whenReady(name, maxMs = 6000) {
    const t = this.tracks[name];
    return new Promise((resolve) => {
      if (!t || t.failed || t.audio.readyState >= 3) return resolve();
      const done = () => {
        clearTimeout(timer);
        t.audio.removeEventListener('canplaythrough', done);
        t.audio.removeEventListener('error', done);
        resolve();
      };
      const timer = setTimeout(done, maxMs);
      t.audio.addEventListener('canplaythrough', done);
      t.audio.addEventListener('error', done);
    });
  }

  update(dt) {
    const base = this.sound.musicLevel * LEVEL;
    for (const t of Object.values(this.tracks)) {
      if (t.failed) continue;
      const { audio } = t;
      const step = dt / FADE;
      t.gain = clamp(t.gain + (t.want ? step : -step), 0, 1);
      audio.volume = clamp(t.gain * base, 0, 1);
      const shouldPlay = t.want && base > 0;
      if (shouldPlay && audio.paused && !t.pending && !this.blocked) {
        t.pending = true;
        audio.play()
          .then(() => { t.pending = false; })
          .catch((err) => {
            t.pending = false;
            if (err.name === 'NotAllowedError') this.blocked = true;
            else if (err.name !== 'AbortError') t.failed = true;
          });
      } else if (!shouldPlay && (t.gain <= 0 || base <= 0) && !audio.paused && !t.pending) {
        // Con el canal de música a cero se pausa de verdad: al subirlo sigue donde iba
        audio.pause();
      }
    }
  }
}