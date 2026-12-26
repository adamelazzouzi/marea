const PREF_KEY = 'marea-sound';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);

// ---------- Sonido y paisaje sonoro ----------
// Tres niveles independientes:
//   muted        → silencio global (manda sobre todo)
//   sfxVolume    → efectos y ambiente (mar, rompiente, viento, gaviotas, pasos, campana…)
//   musicVolume  → solo la música (menú e intro, la lee music.js)
// Cada canal usa curva cuadrática para una percepción natural del volumen.
// Sin música de fondo durante el juego: el ambiente multicapa y la reverb
// procedural cargan toda la atmósfera costera.

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.comp = null;
    this.muffleFilter = null;
    this.tinnitusGain = null;
    this.tinnitusNodes = [];
    this.reverb = null;
    this.reverbGain = null;
    this.noiseBuf = null;     // ruido suave (marrón/rosa) para oleaje, viento y espuma
    this.whiteBuf = null;     // ruido blanco limpio para salpicaduras, carraca y grava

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
    if (this.tinnitusGain && this.muted) {
      this.stopTinnitus();
    }
  }

  setMuted(m) { this.muted = m; this._savePrefs(); this._apply(); }
  setSfxVolume(v) { this.sfxVolume = clamp(v, 0, 1); this._savePrefs(); this._apply(); }
  setMusicVolume(v) { this.musicVolume = clamp(v, 0, 1); this._savePrefs(); }

  // Respuesta impulsional procedural de espacio abierto/cueva (suave y ligera en CPU)
  _createReverbImpulse(ctx, seconds = 1.65, decay = 2.6) {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        const env = Math.pow(1 - k, decay) * Math.min(1, i / (rate * 0.012));
        const white = Math.random() * 2 - 1;
        // Amortiguación progresiva de agudos para que suene cálida y natural
        const alpha = 0.34 * (1 - k * 0.72) + 0.05;
        lp += (white - lp) * alpha;
        d[i] = lp * env * 1.4;
      }
    }
    return buf;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      this.ctx = ctx;

      // Compresor suave antes de salida para evitar picos al coincidir olas y efectos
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
      this.muffleFilter.frequency.value = 18000;
      this.muffleFilter.Q.value = 0.7;
      this.master.connect(this.muffleFilter);
      this.muffleFilter.connect(this.comp);
      this.comp.connect(ctx.destination);

      // Bus directo para el pitido de despertar (evita el filtro sordo submarino)
      this.tinnitusGain = ctx.createGain();
      this.tinnitusGain.gain.value = 0;
      this.tinnitusGain.connect(this.comp);

      // Bus compartido de reverb para profundidad espacial
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this._createReverbImpulse(ctx, 1.65, 2.5);
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.24;
      const revTone = ctx.createBiquadFilter();
      revTone.type = 'lowpass';
      revTone.frequency.value = 2800;
      this.reverb.connect(revTone).connect(this.reverbGain).connect(this.master);

      // Ruido suave (marrón/rosa) de 4 s para oleaje y viento
      const len = ctx.sampleRate * 4;
      this.noiseBuf = ctx.createBuffer(2, len, ctx.sampleRate);
      this.whiteBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = this.noiseBuf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, brown = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          // Mezcla equilibrada de rosa + marrón para un mar con cuerpo y sin silbido
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          brown = brown * 0.965 + w * 0.035;
          d[i] = (b0 + b1 + b2 + brown * 2.1) * 1.15;
        }
      }
      const wd = this.whiteBuf.getChannelData(0);
      for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;

      // Capa 1: oleaje profundo de fondo (estéreo)
      const swellSrc = ctx.createBufferSource();
      swellSrc.buffer = this.noiseBuf;
      swellSrc.loop = true;
      this.swellFilter = ctx.createBiquadFilter();
      this.swellFilter.type = 'lowpass';
      this.swellFilter.frequency.value = 240;
      this.swellFilter.Q.value = 0.5;
      this.swellGain = ctx.createGain();
      this.swellGain.gain.value = 0.08;
      swellSrc.connect(this.swellFilter).connect(this.swellGain).connect(this.master);
      swellSrc.start();

      // Capa 2: rompiente y espuma rítmica (más presente en la orilla)
      const surfSrc = ctx.createBufferSource();
      surfSrc.buffer = this.noiseBuf;
      surfSrc.loop = true;
      this.surfFilter = ctx.createBiquadFilter();
      this.surfFilter.type = 'bandpass';
      this.surfFilter.frequency.value = 680;
      this.surfFilter.Q.value = 0.7;
      this.surfGain = ctx.createGain();
      this.surfGain.gain.value = 0.03;
      surfSrc.connect(this.surfFilter).connect(this.surfGain).connect(this.master);
      this.surfGain.connect(this.reverb);
      surfSrc.start(0, 1.3);

      // Capa 3: brisa costera / viento abierto
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.noiseBuf;
      windSrc.loop = true;
      this.windFilter = ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 920;
      this.windFilter.Q.value = 1.6;
      this.windGain = ctx.createGain();
      this.windGain.gain.value = 0.012;
      windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
      windSrc.start(0, 2.7);

      // Capa 4: calma nocturna (drone cálido muy sutil)
      this.nightGain = ctx.createGain();
      this.nightGain.gain.value = 0;
      const nf = ctx.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.value = 180;
      this.nightGain.connect(nf).connect(this.master);
      for (const [f, type, lv] of [[55, 'sine', 0.28], [82.4, 'sine', 0.14]]) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = lv;
        o.connect(g).connect(this.nightGain);
        o.start();
      }

      // Capa 5: presión abisal (fosa negra)
      this.abyssGain = ctx.createGain();
      this.abyssGain.gain.value = 0;
      const af = ctx.createBiquadFilter();
      af.type = 'lowpass';
      af.frequency.value = 118;
      this.abyssGain.connect(af).connect(this.master);
      for (const [f, type, lv] of [[38.9, 'sine', 0.55], [58.3, 'triangle', 0.20]]) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.value = f;
        const g = ctx.createGain();
        g.gain.value = lv;
        o.connect(g).connect(this.abyssGain);
        o.start();
      }

      // Capa 6: resonancia húmeda de cámara en La Cueva del Rey
      const caveSrc = ctx.createBufferSource();
      caveSrc.buffer = this.noiseBuf;
      caveSrc.loop = true;
      const cf = ctx.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.value = 210;
      cf.Q.value = 2.6;
      this.caveGain = ctx.createGain();
      this.caveGain.gain.value = 0;
      caveSrc.connect(cf).connect(this.caveGain).connect(this.master);
      this.caveGain.connect(this.reverb);
      caveSrc.start(0, 0.7);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  setNight(n) { this.nightLevel = clamp(n, 0, 1); }
  setAbyss(a) { this.abyssLevel = clamp(a, 0, 1); }
  setZone(z) {
    if (z === 'orilla' || z === 'medio' || z === 'abismo' || z === 'cueva') this.zone = z;
  }

  // Amortigua todo el ambiente marino (0 = normal, 1 = sordo bajo el agua / aturdido)
  muffle(amount = 0, ramp = 0.25) {
    if (!this.ctx || !this.muffleFilter) return;
    const k = clamp(amount, 0, 1);
    const freq = 18000 * Math.pow(300 / 18000, k);
    this.muffleFilter.frequency.setTargetAtTime(freq, this.ctx.currentTime, Math.max(0.03, ramp));
  }

  stopTinnitus() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.tinnitusGain) {
      this.tinnitusGain.gain.cancelScheduledValues(now);
      this.tinnitusGain.gain.setTargetAtTime(0, now, 0.08);
    }
    while (this.tinnitusNodes.length) {
      const node = this.tinnitusNodes.pop();
      try { node.stop(now + 0.35); } catch {}
    }
  }

  _startTinnitusWake() {
    if (!this.ctx || this.sfxLevel <= 0 || !this.tinnitusGain) return;
    this.stopTinnitus();
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const lv = this.sfxLevel;

    // Jadeo sobresaltado al abrir los ojos en la cama
    this._noise(0.55, 0.22, 680, 0.08, 'bandpass', { freq1: 1420, q: 1.5, white: true, attack: 0.09, wet: 0.28 });
    this._noise(0.45, 0.10, 420, 0.42, 'lowpass', { freq1: 240, attack: 0.08 });

    // Latido pesado que se va calmando poco a poco
    [0.05, 0.27, 0.95, 1.18, 1.98, 2.22, 3.12].forEach((delay, i) => {
      const f = i % 2 === 0 ? 58 : 48;
      const v = Math.max(0.04, 0.28 - i * 0.034);
      this._tone('sine', f, 32, 0.18, v, delay, 0.08, 0.012);
    });

    // Pitido agudo en los oídos que entra de golpe y se desvanece suavemente (~5.6 s)
    const dur = 5.6;
    const main = ctx.createOscillator();
    main.type = 'sine';
    main.frequency.setValueAtTime(3480, now);
    main.frequency.exponentialRampToValueAtTime(3360, now + dur);

    const harm = ctx.createOscillator();
    harm.type = 'sine';
    harm.frequency.setValueAtTime(5220, now);
    const harmG = ctx.createGain();
    harmG.gain.value = 0.22;

    main.connect(this.tinnitusGain);
    harm.connect(harmG).connect(this.tinnitusGain);

    this.tinnitusGain.gain.cancelScheduledValues(now);
    this.tinnitusGain.gain.setValueAtTime(0.0001, now);
    this.tinnitusGain.gain.exponentialRampToValueAtTime(Math.max(0.0005, 0.075 * Math.sqrt(lv)), now + 0.18);
    this.tinnitusGain.gain.exponentialRampToValueAtTime(Math.max(0.0004, 0.048 * Math.sqrt(lv)), now + 2.0);
    this.tinnitusGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    main.start(now);
    harm.start(now);
    main.stop(now + dur + 0.12);
    harm.stop(now + dur + 0.12);
    this.tinnitusNodes.push(main, harm);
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

    // Ciclo orgánico de ola (dos periodos lentos que nunca se repiten idénticos)
    const wave = 0.5 + 0.34 * Math.sin(t * 0.48) + 0.16 * Math.sin(t * 0.21 + 1.1);
    const surfCrest = Math.pow(clamp(0.5 + 0.5 * Math.sin(t * 0.58 - 0.5), 0, 1), 2.1);

    // Oleaje profundo: más pleno en mar abierto, más contenido en la cueva
    const swellBase = openSea ? 0.145 : inCave ? 0.068 : 0.105;
    this.swellGain.gain.setTargetAtTime(
      swellBase * (0.76 + 0.42 * wave) * (1 - n * 0.22) * (1 - a * 0.20),
      now, 0.42
    );
    this.swellFilter.frequency.setTargetAtTime(
      Math.max(85, (openSea ? 290 : inCave ? 150 : 225) + 95 * wave - n * 55 - a * 95),
      now, 0.48
    );

    // Rompiente de orilla: desaparece mar adentro y bajo la fosa
    const surfAmt = this.zone === 'orilla' ? 1 : inCave ? 0.18 : 0.08;
    this.surfGain.gain.setTargetAtTime(
      surfAmt * (0.012 + 0.068 * surfCrest) * (1 - n * 0.35),
      now, 0.28
    );
    this.surfFilter.frequency.setTargetAtTime(
      460 + 520 * surfCrest - n * 140,
      now, 0.32
    );

    // Brisa costera: más amplia en mar abierto, casi nula en la cueva
    const windAmt = inCave ? 0.08 : openSea ? 1.25 : 0.72;
    const gust = 0.5 + 0.5 * Math.sin(t * 0.19 + 0.7) * Math.cos(t * 0.07);
    this.windGain.gain.setTargetAtTime(
      windAmt * (0.010 + 0.022 * gust) * (1 - a * 0.55),
      now, 0.65
    );
    this.windFilter.frequency.setTargetAtTime(
      620 + 540 * gust + (openSea ? 140 : 0) - n * 160,
      now, 0.7
    );

    // Reverb global más amplia dentro de La Cueva del Rey
    this.reverbGain.gain.setTargetAtTime(inCave ? 0.52 : a > 0.4 ? 0.32 : 0.24, now, 0.6);

    // Camas graves nocturna, abisal y de cueva
    this.nightGain.gain.setTargetAtTime((inCave ? 0.012 : 0.026) * n, now, 0.8);
    this.abyssGain.gain.setTargetAtTime(0.048 * a * (0.86 + 0.14 * Math.sin(t * 0.33)), now, 0.7);
    this.caveGain.gain.setTargetAtTime(inCave ? 0.055 : 0, now, 0.7);

    // Detalles ambientales aleatorios según zona y hora
    if (inCave) {
      this.dripTimer -= stepDt;
      if (this.dripTimer <= 0) {
        this.dripTimer = rand(2.4, 6.2);
        this._drip();
      }
    } else if (this.zone === 'orilla' && n > 0.55) {
      this.creakTimer -= stepDt;
      if (this.creakTimer <= 0) {
        this.creakTimer = rand(11, 24);
        this._creak(0.032);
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

  // Gota de agua cayendo dentro de La Cueva del Rey
  _drip() {
    if (!this.ctx || this.sfxLevel <= 0) return;
    const f = rand(980, 1650);
    this._tone('sine', f, f * rand(1.45, 1.8), rand(0.07, 0.11), rand(0.032, 0.055), 0, 0.95, 0.003);
  }

  // Crujido lejano y suave de la madera del muelle o el escálamo
  _creak(vol = 0.045) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    const base = rand(110, 170);
    this._tone('triangle', base, base * rand(0.76, 1.24), rand(0.22, 0.36), vol * 0.45, 0, 0.35, 0.04);
    this._noise(0.16, vol * 0.8, rand(360, 560), 0.02, 'bandpass', { q: 4.5, white: true, wet: 0.25 });
  }

  // Gaviota más orgánica: glissando con ligero temblor y eco lejano
  gull() {
    if (!this.ctx || this.sfxLevel <= 0) return;
    if (this.zone === 'cueva' || this.zone === 'abismo') return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const calls = Math.random() < 0.65 ? 2 : 1;
    const distScale = rand(0.45, 0.9);
    const pitchBase = rand(0.88, 1.14);

    for (let i = 0; i < calls; i++) {
      const start = t + i * rand(0.24, 0.36);
      const dur = rand(0.22, 0.34);
      const o = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();

      o.type = 'triangle';
      const fStart = 1580 * pitchBase * (i === 0 ? 1 : 0.94);
      o.frequency.setValueAtTime(fStart * 0.92, start);
      o.frequency.exponentialRampToValueAtTime(fStart * 1.18, start + dur * 0.22);
      o.frequency.exponentialRampToValueAtTime(fStart * 0.62, start + dur);

      lfo.frequency.value = rand(14, 21);
      lfoG.gain.value = 18;
      lfo.connect(lfoG).connect(o.frequency);

      filt.type = 'bandpass';
      filt.frequency.value = 1800 * pitchBase;
      filt.Q.value = 1.8;

      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.036 * distScale, start + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      o.connect(filt).connect(g);
      this._connect(g, 0.72);
      o.start(start);
      lfo.start(start);
      o.stop(start + dur + 0.04);
      lfo.stop(start + dur + 0.04);
    }
  }

  // ---------- Pasos según el suelo (con variación orgánica) ----------
  _step(surface) {
    const j = rand(0.88, 1.12);
    switch (surface) {
      case 'wood':
        this._tone('triangle', 148 * j, 78 * j, 0.085, rand(0.08, 0.11), 0, 0.16, 0.004);
        this._noise(0.065, rand(0.055, 0.08), 520 * j, 0, 'bandpass', { q: 1.4, wet: 0.12 });
        if (Math.random() < 0.18) this._creak(0.025);
        break;
      case 'sand':
      case 'dirt':
        this._noise(0.11, rand(0.06, 0.09), 1150 * j, 0, 'bandpass', { q: 0.85, freq1: 680 * j, white: true, attack: 0.02 });
        this._noise(0.07, 0.03, 380 * j, 0.015, 'lowpass');
        break;
      case 'stone':
        this._noise(0.042, rand(0.06, 0.09), 2100 * j, 0, 'bandpass', { q: 2.2, white: true, wet: 0.18 });
        this._tone('triangle', 260 * j, 150 * j, 0.035, 0.035, 0, 0.1);
        break;
      default:
        this._noise(0.09, rand(0.05, 0.08), 720 * j, 0, 'bandpass', { q: 0.8, freq1: 420 * j, attack: 0.018 });
    }
  }

  // Palada suave de remo en la barca
  _oar() {
    const j = rand(0.9, 1.1);
    this._creak(0.028);
    this._noise(0.36, 0.11, 340 * j, 0.04, 'bandpass', { freq1: 180 * j, q: 0.9, attack: 0.09, wet: 0.25 });
    this._noise(0.24, 0.07, 980 * j, 0.08, 'bandpass', { freq1: 1450 * j, q: 1.2, white: true, attack: 0.05, wet: 0.28 });
    // Pequeño goteo al sacar la pala
    if (Math.random() < 0.7) {
      const f = rand(720, 1180);
      this._tone('sine', f, f * 1.38, 0.055, 0.022, rand(0.30, 0.42), 0.35, 0.003);
    }
  }

  // Chapoteo con cuerpo grave, spray y burbujas
  _splash(intensity = 1) {
    const j = rand(0.9, 1.12);
    const k = clamp(intensity, 0.5, 1.8);
    this._tone('sine', 165 * j, 58 * j, 0.16 * k, 0.12 * k, 0, 0.22, 0.005);
    this._noise(0.26 * k, 0.19 * k, 740 * j, 0, 'lowpass', { freq1: 240, attack: 0.012, wet: 0.32 });
    this._noise(0.34 * k, 0.11 * k, 1850 * j, 0.02, 'bandpass', { q: 1.1, freq1: 920, white: true, attack: 0.018, wet: 0.35 });
    // Burbujas secundarias
    const bubbles = k > 1.2 ? 3 : 2;
    for (let i = 0; i < bubbles; i++) {
      const f = rand(380, 860);
      this._tone('sine', f, f * rand(1.3, 1.7), rand(0.05, 0.085), 0.032 * k, rand(0.08, 0.24), 0.28, 0.004);
    }
  }

  // Clic mecánico de carraca de carrete (no ruido continuo)
  _reelClick() {
    const j = rand(0.94, 1.07);
    this._noise(0.018, 0.085, 2900 * j, 0, 'bandpass', { q: 4.0, white: true, attack: 0.002, wet: 0.06 });
    this._tone('triangle', 1280 * j, 760 * j, 0.016, 0.038, 0, 0.04, 0.002);
  }

  // Campana real del faro con parciales metálicos inarmónicos y cola larga
  _bell() {
    const f = 523.25;
    const partials = [
      [1.0,  0.075, 2.2],
      [2.0,  0.042, 1.7],
      [2.76, 0.026, 1.25],
      [4.07, 0.014, 0.85],
    ];
    for (const [ratio, vol, dur] of partials) {
      this._tone('sine', f * ratio, f * ratio * 0.996, dur, vol, 0, 0.78, 0.006);
    }
    this._noise(0.06, 0.03, 2200, 0, 'bandpass', { q: 3.0, white: true, wet: 0.45 });
  }

  play(name, arg) {
    if (!this.ctx || this.sfxLevel <= 0) return;
    const gaps = {
      cast: 140, splash: 110, nibble: 160, bite: 320, catch: 420, coin: 120,
      escape: 320, ui: 55, reel: 115, hook: 200, pull: 340, warn: 260, snap: 420,
      buy: 220, deny: 250, unlock: 500, bell: 4000, legendBite: 800, surge: 600,
      victory: 2000, ok: 160, jump: 850, step: 95, oar: 350, sit: 400, stand: 400, sleep: 1500,
      sharkApproach: 1500, sharkBreach: 900, sharkBite: 900, tinnitusWake: 1500,
    };
    const now = performance.now();
    if (now - (this.last[name] ?? 0) < (gaps[name] ?? 100)) return;
    this.last[name] = now;

    switch (name) {
      case 'step': this._step(arg); break;
      case 'oar': this._oar(); break;
      case 'sit':
        this._creak(0.045);
        this._tone('triangle', 140, 82, 0.24, 0.09, 0.02, 0.16, 0.02);
        this._noise(0.28, 0.075, 580, 0.04, 'lowpass', { attack: 0.04 });
        break;
      case 'stand':
        this._creak(0.038);
        this._tone('triangle', 92, 148, 0.20, 0.08, 0.02, 0.16, 0.02);
        this._noise(0.22, 0.06, 680, 0.04, 'lowpass', { attack: 0.03 });
        break;
      case 'sleep':
        this._tone('sine', 392, 390, 0.9, 0.08, 0, 0.55, 0.06);
        this._tone('sine', 329.6, 328, 1.0, 0.075, 0.28, 0.55, 0.06);
        this._tone('sine', 261.6, 260, 1.4, 0.08, 0.58, 0.65, 0.08);
        break;
      case 'cast':
        this._noise(0.24, 0.14, 720, 0, 'bandpass', { freq1: 2400, q: 1.4, white: true, attack: 0.03, wet: 0.14 });
        this._tone('sine', 420, 980, 0.14, 0.024, 0.02, 0.1, 0.02);
        break;
      case 'splash': this._splash(typeof arg === 'number' ? arg : 1); break;
      case 'jump':
        this._splash(1.35);
        this._noise(0.28, 0.10, 1300, 0.05, 'bandpass', { freq1: 520, q: 1.1, white: true, wet: 0.35 });
        break;
      case 'nibble': {
        const f = rand(210, 275);
        this._tone('sine', f, f * 0.68, 0.075, 0.065, 0, 0.24, 0.005);
        this._tone('sine', f * 1.4, f * 1.9, 0.05, 0.025, 0.035, 0.22, 0.004);
        break;
      }
      case 'bite':
        // Plop profundo de corcho hundiéndose + aviso claro y cálido (cero alarma square)
        this._tone('sine', 195, 72, 0.20, 0.16, 0, 0.3, 0.004);
        this._splash(0.85);
        this._tone('triangle', 659.25, 659.25, 0.22, 0.09, 0.02, 0.45, 0.006);
        this._tone('sine', 987.77, 987.77, 0.32, 0.08, 0.085, 0.55, 0.006);
        break;
      case 'legendBite':
        // Resonancia oceánica grave + campana de bronce + gran zambullida
        this._splash(1.55);
        this._tone('sine', 98, 49, 0.78, 0.20, 0, 0.65, 0.02);
        this._tone('triangle', 146.8, 110, 0.65, 0.12, 0.04, 0.6, 0.02);
        this._tone('sine', 523.25, 520, 0.9, 0.10, 0.08, 0.78, 0.01);
        this._tone('sine', 784.0, 780, 1.0, 0.08, 0.18, 0.80, 0.01);
        break;
      case 'surge':
        this._splash(1.15);
        this._tone('sine', 130, 52, 0.48, 0.15, 0, 0.45, 0.02);
        this._noise(0.42, 0.16, 620, 0, 'lowpass', { freq1: 180, wet: 0.35 });
        break;
      case 'hook':
        this._tone('triangle', 220, 480, 0.11, 0.13, 0, 0.24, 0.004);
        this._noise(0.14, 0.12, 1150, 0, 'bandpass', { q: 1.3, white: true, wet: 0.2 });
        break;
      case 'pull':
        this._noise(0.26, 0.14, 520, 0, 'lowpass', { freq1: 210, wet: 0.26 });
        this._tone('triangle', 155, 112, 0.22, 0.09, 0.01, 0.22, 0.02);
        break;
      case 'warn': {
        // Zumbido tenso de sedal estirado (reemplaza el pitido square de 880 Hz)
        const f = rand(520, 620);
        this._tone('triangle', f, f * 1.14, 0.11, 0.058, 0, 0.18, 0.01);
        this._noise(0.09, 0.032, 2400, 0, 'bandpass', { q: 5.5, white: true, wet: 0.1 });
        break;
      }
      case 'snap':
        this._noise(0.09, 0.28, 3600, 0, 'highpass', { white: true, attack: 0.001, wet: 0.32 });
        this._tone('triangle', 540, 88, 0.22, 0.18, 0, 0.26, 0.002);
        break;
      case 'catch':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this._tone('sine', f, f, 0.42 + i * 0.06, 0.12, i * 0.085, 0.55, 0.01);
          this._tone('triangle', f * 2, f * 2, 0.18, 0.028, i * 0.085, 0.45, 0.006);
        });
        break;
      case 'victory':
        [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone('sine', f, f, 0.72, 0.13, i * 0.14, 0.72, 0.015);
          this._tone('triangle', f * 2, f * 2, 0.38, 0.032, i * 0.14 + 0.02, 0.6, 0.01);
        });
        this._tone('sine', 1568.0, 1562.0, 1.35, 0.09, 0.84, 0.85, 0.03);
        this._noise(0.9, 0.08, 1800, 0.78, 'lowpass', { attack: 0.12, wet: 0.6 });
        break;
      case 'bell': this._bell(); break;
      case 'coin': {
        const j = rand(0.97, 1.04);
        this._tone('sine', 1318.5 * j, 1318.5 * j, 0.22, 0.065, 0, 0.38, 0.004);
        this._tone('sine', 1975.5 * j, 1975.5 * j, 0.16, 0.032, 0.015, 0.35, 0.004);
        break;
      }
      case 'escape':
        this._tone('sine', 294, 175, 0.34, 0.10, 0, 0.34, 0.012);
        this._noise(0.22, 0.06, 480, 0.02, 'lowpass', { wet: 0.25 });
        break;
      case 'reel': this._reelClick(); break;
      case 'ui': {
        const j = rand(0.95, 1.06);
        this._tone('triangle', 480 * j, 340 * j, 0.035, 0.042, 0, 0.06, 0.003);
        this._noise(0.022, 0.028, 1700 * j, 0, 'bandpass', { q: 2.2, white: true });
        break;
      }
      case 'ok':
        this._tone('sine', 587.33, 587.33, 0.18, 0.085, 0, 0.32, 0.006);
        this._tone('sine', 880.0, 880.0, 0.24, 0.07, 0.06, 0.36, 0.006);
        break;
      case 'buy':
        this._tone('sine', 880, 880, 0.22, 0.09, 0, 0.35, 0.004);
        this._tone('sine', 1174.66, 1174.66, 0.26, 0.08, 0.065, 0.4, 0.004);
        this._noise(0.06, 0.045, 2200, 0, 'bandpass', { q: 2.5, white: true, wet: 0.15 });
        break;
      case 'deny':
        this._tone('triangle', 175, 132, 0.11, 0.095, 0, 0.08, 0.006);
        this._tone('triangle', 142, 108, 0.14, 0.085, 0.095, 0.08, 0.006);
        break;
      case 'unlock':
        [440, 554.37, 659.25, 880].forEach((f, i) => {
          this._tone('sine', f, f, 0.48, 0.095, i * 0.085, 0.58, 0.01);
        });
        break;
      case 'sharkApproach':
        // Rugido abisal ascendente + estela cortando el agua + doble latido de alarma
        this._tone('sawtooth', 52, 40, 1.35, 0.095, 0, 0.42, 0.25);
        this._tone('sine', 74, 46, 1.4, 0.22, 0, 0.5, 0.18);
        this._noise(1.15, 0.16, 420, 0.1, 'bandpass', { freq1: 1280, q: 1.0, white: true, attack: 0.22, wet: 0.35 });
        this._tone('sine', 64, 34, 0.2, 0.26, 0.35, 0.15, 0.01);
        this._tone('sine', 56, 32, 0.2, 0.22, 0.58, 0.15, 0.01);
        this._tone('sine', 68, 34, 0.22, 0.30, 0.96, 0.18, 0.01);
        break;
      case 'sharkBreach':
        // Explosión brutal del salto fuera del agua
        this._splash(1.8);
        this._tone('sine', 120, 34, 0.65, 0.34, 0, 0.55, 0.01);
        this._tone('sawtooth', 86, 36, 0.52, 0.13, 0, 0.38, 0.01);
        this._noise(0.68, 0.34, 980, 0, 'lowpass', { freq1: 220, attack: 0.01, wet: 0.5 });
        this._noise(0.75, 0.24, 2400, 0.02, 'bandpass', { freq1: 720, q: 0.85, white: true, attack: 0.015, wet: 0.55 });
        break;
      case 'sharkBite':
        // Crujido seco violento de mandíbula + golpe subgrave + inmersión súbita
        this._noise(0.11, 0.42, 3200, 0, 'highpass', { white: true, attack: 0.002, wet: 0.22 });
        this._noise(0.24, 0.38, 860, 0.01, 'bandpass', { q: 1.6, white: true, attack: 0.004, wet: 0.32 });
        this._tone('triangle', 260, 44, 0.26, 0.32, 0, 0.28, 0.003);
        this._tone('sine', 110, 26, 0.62, 0.42, 0, 0.4, 0.004);
        this._noise(0.65, 0.22, 320, 0.08, 'lowpass', { freq1: 90, attack: 0.04, wet: 0.4 });
        break;
      case 'tinnitusWake':
        this._startTinnitusWake();
        break;
    }
  }
}