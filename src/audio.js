import { buildAmbientLayers, clamp, createNoiseBuffers, createReverbImpulse, rand } from './audio/synth.js';
import { playCreak, playDrip, playGull, playSfx } from './audio/sfx.js';

const PREF_KEY = 'marea-sound';

// ---------- Sonido y paisaje sonoro ----------
// Tres niveles independientes:
//   muted        → silencio global (manda sobre todo)
//   sfxVolume    → efectos y ambiente (mar, rompiente, viento, gaviotas, pasos, campana…)
//   musicVolume  → solo la música (menú e intro, la lee music.js)
export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muffleFilter = null;
    this.tinnitusGain = null;
    this.tinnitusNodes = [];
    this.comp = null;
    this.reverb = null;
    this.reverbGain = null;
    this.noiseBuf = null;
    this.whiteBuf = null;

    this.swellGain = null;
    this.swellFilter = null;
    this.surfGain = null;
    this.surfFilter = null;
    this.windGain = null;
    this.windFilter = null;
    this.nightGain = null;
    this.abyssGain = null;
    this.caveGain = null;

    this.nightLevel = 0;
    this.abyssLevel = 0;
    this.zone = 'orilla';
    this.last = {};
    this.muted = false;
    this.sfxVolume = 0.70;
    this.musicVolume = 0.55;
    this.ambTimer = 0;
    this.dripTimer = rand(3.5, 7);
    this.creakTimer = rand(10, 18);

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
    this.master.gain.setTargetAtTime(this.sfxLevel, this.ctx.currentTime, 0.04);
    if (this.muted) this.stopTinnitus();
    else if (this.tinnitusGain && this.tinnitusNodes.length) {
      this.tinnitusGain.gain.setTargetAtTime(this.sfxLevel, this.ctx.currentTime, 0.04);
    }
  }

  setMuted(m) { this.muted = m; this._savePrefs(); this._apply(); }
  setSfxVolume(v) { this.sfxVolume = clamp(v, 0, 1); this._savePrefs(); this._apply(); }
  setMusicVolume(v) { this.musicVolume = clamp(v, 0, 1); this._savePrefs(); }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.knee.value = 18;
      this.comp.ratio.value = 4;
      this.comp.attack.value = 0.008;
      this.comp.release.value = 0.16;

      this.master = ctx.createGain();
      this.master.gain.value = this.sfxLevel;
      this.muffleFilter = ctx.createBiquadFilter();
      this.muffleFilter.type = 'lowpass';
      this.muffleFilter.frequency.value = Math.min(18000, ctx.sampleRate * 0.45);
      this.muffleFilter.Q.value = 0.7;
      this.master.connect(this.muffleFilter);
      this.muffleFilter.connect(this.comp);

      this.tinnitusGain = ctx.createGain();
      this.tinnitusGain.gain.value = 0;
      this.tinnitusGain.connect(this.comp);
      this.comp.connect(ctx.destination);

      this.reverb = ctx.createConvolver();
      this.reverb.buffer = createReverbImpulse(ctx, 1.65, 2.5);
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.24;
      const revTone = ctx.createBiquadFilter();
      revTone.type = 'lowpass';
      revTone.frequency.value = 2800;
      this.reverb.connect(revTone).connect(this.reverbGain).connect(this.master);

      const { noiseBuf, whiteBuf } = createNoiseBuffers(ctx);
      this.noiseBuf = noiseBuf;
      this.whiteBuf = whiteBuf;
      buildAmbientLayers(this);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setNight(n) { this.nightLevel = clamp(n, 0, 1); }
  setAbyss(a) { this.abyssLevel = clamp(a, 0, 1); }
  setZone(z) {
    if (z === 'orilla' || z === 'medio' || z === 'abismo' || z === 'cueva') this.zone = z;
  }

  update(dt, t) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    this.ambTimer += dt;
    if (this.ambTimer < 0.25) return;
    const stepDt = this.ambTimer;
    this.ambTimer = 0;

    const now = this.ctx.currentTime;
    const n = this.nightLevel;
    const a = this.abyssLevel;
    const openSea = this.zone === 'medio';
    const inCave = this.zone === 'cueva';

    const wave = 0.5 + 0.34 * Math.sin(t * 0.48) + 0.16 * Math.sin(t * 0.21 + 1.1);
    const surfCrest = Math.pow(clamp(0.5 + 0.5 * Math.sin(t * 0.58 - 0.5), 0, 1), 2.1);

    const swellBase = openSea ? 0.145 : inCave ? 0.068 : 0.105;
    this.swellGain.gain.setTargetAtTime(
      swellBase * (0.76 + 0.42 * wave) * (1 - n * 0.22) * (1 - a * 0.20), now, 0.42
    );
    this.swellFilter.frequency.setTargetAtTime(
      Math.max(85, (openSea ? 290 : inCave ? 150 : 225) + 95 * wave - n * 55 - a * 95), now, 0.48
    );

    const surfAmt = this.zone === 'orilla' ? 1 : inCave ? 0.18 : 0.08;
    this.surfGain.gain.setTargetAtTime(
      surfAmt * (0.012 + 0.068 * surfCrest) * (1 - n * 0.35), now, 0.28
    );
    this.surfFilter.frequency.setTargetAtTime(460 + 520 * surfCrest - n * 140, now, 0.32);

    const windAmt = inCave ? 0.08 : openSea ? 1.25 : 0.72;
    const gust = 0.5 + 0.5 * Math.sin(t * 0.19 + 0.7) * Math.cos(t * 0.07);
    this.windGain.gain.setTargetAtTime(
      windAmt * (0.010 + 0.022 * gust) * (1 - a * 0.55), now, 0.65
    );
    this.windFilter.frequency.setTargetAtTime(620 + 540 * gust + (openSea ? 140 : 0) - n * 160, now, 0.7);

    this.reverbGain.gain.setTargetAtTime(inCave ? 0.52 : a > 0.4 ? 0.32 : 0.24, now, 0.6);
    this.nightGain.gain.setTargetAtTime((inCave ? 0.012 : 0.026) * n, now, 0.8);
    this.abyssGain.gain.setTargetAtTime(0.048 * a * (0.86 + 0.14 * Math.sin(t * 0.33)), now, 0.7);
    this.caveGain.gain.setTargetAtTime(inCave ? 0.055 : 0, now, 0.7);

    if (inCave) {
      this.dripTimer -= stepDt;
      if (this.dripTimer <= 0) {
        this.dripTimer = rand(2.4, 6.2);
        playDrip(this);
      }
    } else if (this.zone === 'orilla' && n > 0.55) {
      this.creakTimer -= stepDt;
      if (this.creakTimer <= 0) {
        this.creakTimer = rand(11, 24);
        playCreak(this, 0.032);
      }
    }
  }

  _connect(node, wet = 0) {
    node.connect(this.master);
    if (wet > 0 && this.reverb) {
      const send = this.ctx.createGain();
      send.gain.value = wet;
      node.connect(send).connect(this.reverb);
    }
  }

  _tone(type, f0, f1, dur, vol, delay = 0, wet = 0, attack = 0.008) {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    this._connect(g, wet);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  _noise(dur, vol, freq0, delay = 0, type = 'lowpass', opts = {}) {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = opts.white ? this.whiteBuf : this.noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(Math.max(40, freq0), t);
    if (opts.freq1) f.frequency.exponentialRampToValueAtTime(Math.max(40, opts.freq1), t + dur);
    if (opts.q) f.Q.value = opts.q;
    const g = ctx.createGain();
    const attack = opts.attack ?? 0.006;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g);
    this._connect(g, opts.wet ?? 0);
    const maxOff = Math.max(0.1, src.buffer.duration - Math.min(dur, src.buffer.duration - 0.1));
    src.start(t, Math.random() * maxOff);
    src.stop(t + dur + 0.04);
  }

  gull() { playGull(this); }

  muffle(amount = 0, ramp = 0.25) {
    if (!this.ctx || !this.muffleFilter) return;
    const now = this.ctx.currentTime;
    const maxFreq = Math.min(18000, this.ctx.sampleRate * 0.45);
    const k = clamp(amount, 0, 1);
    const target = k <= 0.001 ? maxFreq : Math.max(190, maxFreq * Math.pow(210 / maxFreq, k));
    const f = this.muffleFilter.frequency;
    f.cancelScheduledValues(now);
    f.setValueAtTime(Math.max(120, f.value), now);
    f.exponentialRampToValueAtTime(clamp(target, 120, maxFreq), now + Math.max(0.02, ramp));
  }

  stopTinnitus() {
    if (!this.ctx) return;
    while (this.tinnitusNodes.length) {
      const n = this.tinnitusNodes.pop();
      try { n.stop?.(); } catch {}
      try { n.disconnect?.(); } catch {}
    }
    if (this.tinnitusGain) {
      const now = this.ctx.currentTime;
      this.tinnitusGain.gain.cancelScheduledValues(now);
      this.tinnitusGain.gain.setTargetAtTime(0, now, 0.03);
    }
  }

  play(name, arg) { playSfx(this, name, arg); }
}