// Las rutas se resuelven respecto a este archivo: proyectos/marea/audio/
const TRACKS = {
  menu:  { url: new URL('../audio/musica-menu.ogg', import.meta.url).href,  loop: true,  fadeIn: 1.2, fadeOut: 1.2 },
  game:  { url: new URL('../audio/musica-juego.ogg', import.meta.url).href, loop: true,  fadeIn: 1.2, fadeOut: 1.2 },
  intro: { url: new URL('../audio/musica-intro.ogg', import.meta.url).href, loop: false, fadeIn: 2.2, fadeOut: 3.0 },
};

// Margen para que la música al 100 % no tape a los efectos al 100 %
const LEVEL = 0.85;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class Music {
  constructor(sound) {
    this.sound = sound;   // lee su canal propio: musicLevel (independiente de los efectos)
    this.blocked = false;
    this.tracks = {};
    for (const [name, cfg] of Object.entries(TRACKS)) {
      const audio = new Audio(cfg.url);
      audio.loop = cfg.loop;
      audio.preload = 'auto';
      audio.volume = 0;
      const t = {
        name,
        audio,
        want: false,
        gain: 0,
        pending: false,
        failed: false,
        fadeIn: cfg.fadeIn,
        fadeOut: cfg.fadeOut,
        curFadeIn: cfg.fadeIn,
        curFadeOut: cfg.fadeOut,
      };
      audio.addEventListener('error', () => {
        t.failed = true;
        console.warn(`Música: no se pudo cargar "${name}" (${cfg.url}). ¿Está el archivo en proyectos/marea/audio/?`);
      });
      this.tracks[name] = t;
    }
    this.list = Object.values(this.tracks);
    const unlock = () => {
      if (!this.blocked) return;
      this.blocked = false;
      this.update(0);
    };
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlock, { capture: true });
  }

  set(mode, fadeInOverride = null, fadeOutOverride = null) {
    for (let i = 0; i < this.list.length; i++) {
      const t = this.list[i];
      const want = t.name === mode;
      if (want) t.curFadeIn = fadeInOverride ?? t.fadeIn;
      else if (t.want && fadeOutOverride !== null) t.curFadeOut = fadeOutOverride;
      else if (!want && !t.want) t.curFadeOut = t.fadeOut;
      t.want = want;
    }
  }

  restart(name, startSec = 0) {
    const t = this.tracks[name];
    if (!t || t.failed) return;
    t.gain = 0;
    t.curFadeIn = t.fadeIn;
    t.curFadeOut = t.fadeOut;
    t.audio.volume = 0;
    try {
      t.audio.currentTime = startSec;
    } catch {
      // Si el audio aún no tiene metadatos cargados, reproducirá desde el inicio
    }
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
    for (let i = 0; i < this.list.length; i++) {
      const t = this.list[i];
      if (t.failed) continue;
      const { audio } = t;
      const dur = t.want ? t.curFadeIn : t.curFadeOut;
      const step = dur > 0 ? dt / dur : 1;
      t.gain = clamp(t.gain + (t.want ? step : -step), 0, 1);
      audio.volume = clamp(t.gain * base, 0, 1);
      const shouldPlay = t.want && base > 0 && !audio.ended;
      if (shouldPlay && audio.paused && !t.pending && !this.blocked) {
        t.pending = true;
        audio.play()
          .then(() => { t.pending = false; })
          .catch((err) => {
            t.pending = false;
            if (err.name === 'NotAllowedError') this.blocked = true;
            else if (err.name !== 'AbortError') t.failed = true;
          });
      } else if ((!t.want || base <= 0) && (t.gain <= 0 || base <= 0) && !audio.paused && !t.pending) {
        // Con el canal de música a cero se pausa de verdad: al subirlo sigue donde iba
        audio.pause();
      }
    }
  }
}