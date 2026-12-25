const PREF_KEY = 'marea-sound';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- Sonido ----------
// Tres niveles independientes:
//   muted        → silencio global (manda sobre todo)
//   sfxVolume    → efectos y ambiente (mar, gaviotas, pasos, campana, presión abisal…)
//   musicVolume  → solo la música (la lee music.js)
// Cada canal tiene su propia curva cuadrática: el oído percibe mejor el volumen así.

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.seaGain = null;
    this.seaFilter = null;
    this.nightGain = null;
    this.abyssGain = null;
    this.nightLevel = 0;
    this.abyssLevel = 0;
    this.last = {};
    this.muted = false;
    this.sfxVolume = 0.70;
    this.musicVolume = 0.55;
    this.ambTimer = 0;
    try {
      const p = JSON.parse(localStorage.getItem(PREF_KEY));
      if (p) {
        this.muted = !!p.muted;
        const legacy = Number.isFinite(p.volume) ? clamp(p.volume, 0, 1) : null;
        if (Number.isFinite(p.sfx)) this.sfxVolume = clamp(p.sfx, 0, 1);
        else if (legacy !== null) this.sfxVolume = legacy;
        if (Number.isFinite(p.music)) this.musicVolume = clamp(p.music, 0, 1);
        else if (legacy !== null) this.musicVolume = legacy;
      }
    } catch {}
  }
  get sfxLevel() { return this.muted ? 0 : this.sfxVolume ** 2; }
  get musicLevel() { return this.muted ? 0 : this.musicVolume ** 2; }
  _savePrefs() {
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify({
        muted: this.muted, sfx: this.sfxVolume, music: this.musicVolume,
      }));
    } catch {}
  }
  _apply() {
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(this.sfxLevel, this.ctx.currentTime, 0.03);
  }
  setMuted(m) { this.muted = m; this._savePrefs(); this._apply(); }
  setSfxVolume(v) { this.sfxVolume = clamp(v, 0, 1); this._savePrefs(); this._apply(); }
  setMusicVolume(v) { this.musicVolume = clamp(v, 0, 1); this._savePrefs(); }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.sfxLevel;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 3;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.96 + white * 0.04;
        d[i] = last * 3.2;
      }
      // Mar de fondo
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      this.seaFilter = this.ctx.createBiquadFilter();
      this.seaFilter.type = 'lowpass';
      this.seaFilter.frequency.value = 380;
      this.seaGain = this.ctx.createGain();
      this.seaGain.gain.value = 0.1;
      src.connect(this.seaFilter).connect(this.seaGain).connect(this.master);
      src.start();
      // Fondo nocturno: dos graves apenas desafinados, muy flojo
      this.nightGain = this.ctx.createGain();
      this.nightGain.gain.value = 0;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.value = 220;
      this.nightGain.connect(nf).connect(this.master);
      for (const [f, type] of [[55, 'sine'], [82.4, 'triangle']]) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.value = 0.3;
        o.connect(g).connect(this.nightGain);
        o.start();
      }
      // Drone grave de presión abisal (fosa negra)
      this.abyssGain = this.ctx.createGain();
      this.abyssGain.gain.value = 0;
      const af = this.ctx.createBiquadFilter();
      af.type = 'lowpass';
      af.frequency.value = 135;
      this.abyssGain.connect(af).connect(this.master);
      for (const [f, type, lv] of [[41.2, 'sine', 0.55], [61.7, 'triangle', 0.24]]) {
        const o = this.ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = this.ctx.createGain();
        g.gain.value = lv;
        o.connect(g).connect(this.abyssGain);
        o.start();
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setNight(n) { this.nightLevel = clamp(n, 0, 1); }
  setAbyss(a) { this.abyssLevel = clamp(a, 0, 1); }
  update(dt, t) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    this.ambTimer += dt;
    if (this.ambTimer < 0.35) return;
    this.ambTimer = 0;
    const now = this.ctx.currentTime;
    const n = this.nightLevel;
    const a = this.abyssLevel;
    const swell = 0.07 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.21)) + 0.02 * Math.sin(t * 0.53);
    this.seaGain.gain.setTargetAtTime(swell * (1 - n * 0.35) * (1 - a * 0.30), now, 0.4);
    this.seaFilter.frequency.setTargetAtTime(
      Math.max(95, 300 + 120 * Math.sin(t * 0.13) - n * 90 - a * 125),
      now,
      0.5
    );
    this.nightGain.gain.setTargetAtTime(0.035 * n, now, 0.8);
    if (this.abyssGain) {
      const pulse = 0.88 + 0.12 * Math.sin(t * 0.35);
      this.abyssGain.gain.setTargetAtTime(0.044 * a * pulse, now, 0.7);
    }
  }
  _tone(type, f0, f1, dur, vol, delay = 0) {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  _noise(dur, vol, freq, delay = 0, type = 'lowpass') {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
  }
  gull() {
    if (!this.ctx || this.sfxLevel <= 0) return;
    this._tone('sine', 1250, 900, 0.18, 0.045);
    this._tone('sine', 1400, 1000, 0.15, 0.035, 0.22);
  }
  // ---------- Pasos según el suelo ----------
  _step(surface) {
    switch (surface) {
      case 'wood':
        this._tone('triangle', 190, 110, 0.06, 0.09);
        this._noise(0.05, 0.09, 900);
        break;
      case 'sand':
      case 'dirt':
        this._noise(0.09, 0.1, 1500, 0, 'bandpass');
        break;
      case 'stone':
        this._noise(0.05, 0.1, 1900, 0, 'bandpass');
        break;
      default:
        this._noise(0.07, 0.11, 600);
    }
  }
  play(name, arg) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    const gaps = {
      cast: 120, splash: 100, nibble: 150, bite: 300, catch: 400, coin: 120,
      escape: 300, ui: 50, reel: 170, hook: 200, pull: 300, warn: 300, snap: 400,
      buy: 200, deny: 250, unlock: 500, bell: 4000, legendBite: 800, surge: 600,
      victory: 2000, ok: 150, jump: 900, step: 90, sit: 400, stand: 400, sleep: 1500,
    };
    const now = performance.now();
    if (now - (this.last[name] ?? 0) < (gaps[name] ?? 100)) return;
    this.last[name] = now;
    switch (name) {
      case 'step': this._step(arg); break;
      case 'sit':
        this._tone('triangle', 170, 95, 0.22, 0.12);
        this._noise(0.3, 0.1, 700, 0.05);
        break;
      case 'stand':
        this._tone('triangle', 110, 180, 0.2, 0.11);
        this._noise(0.25, 0.09, 800, 0.04);
        break;
      case 'sleep':
        this._tone('sine', 392, 392, 0.5, 0.1);
        this._tone('sine', 330, 330, 0.6, 0.09, 0.25);
        this._tone('sine', 262, 262, 0.9, 0.08, 0.5);
        break;
      case 'cast': this._noise(0.25, 0.16, 1600); break;
      case 'splash': this._noise(0.3, 0.3, 900); this._tone('sine', 220, 90, 0.12, 0.1); break;
      case 'jump': this._noise(0.22, 0.11, 1200); this._tone('sine', 300, 160, 0.1, 0.05); break;
      case 'nibble': this._tone('sine', 300, 260, 0.05, 0.07); break;
      case 'bite':
        this._tone('square', 660, 660, 0.07, 0.12);
        this._tone('square', 880, 880, 0.09, 0.12, 0.09);
        this._noise(0.25, 0.24, 1100);
        break;
      case 'legendBite':
        this._tone('sawtooth', 110, 62, 0.6, 0.22);
        this._tone('square', 440, 440, 0.1, 0.14, 0.05);
        this._tone('square', 330, 330, 0.14, 0.14, 0.2);
        this._noise(0.5, 0.32, 1400);
        break;
      case 'surge': this._tone('sawtooth', 170, 70, 0.45, 0.2); this._noise(0.35, 0.26, 800); break;
      case 'hook': this._tone('sine', 320, 620, 0.1, 0.16); this._noise(0.15, 0.16, 1200); break;
      case 'pull': this._noise(0.2, 0.18, 700); this._tone('sine', 200, 120, 0.18, 0.12); break;
      case 'warn': this._tone('square', 880, 880, 0.05, 0.07); break;
      case 'snap': this._noise(0.12, 0.3, 3200); this._tone('sawtooth', 420, 80, 0.2, 0.2); break;
      case 'catch':
        this._tone('sine', 523, 523, 0.12, 0.16);
        this._tone('sine', 659, 659, 0.12, 0.16, 0.09);
        this._tone('sine', 784, 784, 0.16, 0.16, 0.18);
        this._tone('triangle', 1046, 1046, 0.22, 0.08, 0.27);
        break;
      case 'victory':
        [523, 659, 784, 1046, 1318].forEach((f, i) => {
          this._tone('sine', f, f, 0.3, 0.17, i * 0.14);
          this._tone('triangle', f * 2, f * 2, 0.22, 0.05, i * 0.14 + 0.02);
        });
        this._tone('sine', 1568, 1568, 0.9, 0.12, 0.72);
        this._noise(0.7, 0.14, 2600, 0.7);
        break;
      case 'bell':
        this._tone('triangle', 660, 645, 0.9, 0.05);
        this._tone('sine', 990, 975, 0.7, 0.028, 0.02);
        break;
      case 'coin': this._tone('sine', 1318, 1318, 0.07, 0.1); break;
      case 'escape': this._tone('triangle', 330, 180, 0.3, 0.14); break;
      case 'reel': this._noise(0.06, 0.08, 1600); break;
      case 'ui': this._tone('square', 900, 900, 0.025, 0.04); break;
      case 'ok': this._tone('sine', 700, 1000, 0.12, 0.15); break;
      case 'buy':
        this._tone('sine', 880, 880, 0.07, 0.13);
        this._tone('sine', 1174, 1174, 0.09, 0.12, 0.07);
        this._noise(0.1, 0.08, 2400);
        break;
      case 'deny': this._tone('square', 180, 120, 0.16, 0.11); break;
      case 'unlock':
        this._tone('triangle', 523, 523, 0.12, 0.14);
        this._tone('triangle', 784, 784, 0.12, 0.14, 0.1);
        this._tone('triangle', 1046, 1046, 0.26, 0.13, 0.2);
        break;
    }
  }
}