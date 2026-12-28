// ---------- Primitivas de síntesis, ruido, reverb y capas ambientales ----------
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const rand = (a, b) => a + Math.random() * (b - a);

// Respuesta impulsional procedural de espacio abierto/cueva (suave y ligera en CPU)
export function createReverbImpulse(ctx, seconds = 1.65, decay = 2.6) {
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
      const alpha = 0.34 * (1 - k * 0.72) + 0.05;
      lp += (white - lp) * alpha;
      d[i] = lp * env * 1.4;
    }
  }
  return buf;
}

export function createNoiseBuffers(ctx) {
  const len = ctx.sampleRate * 4;
  const noiseBuf = ctx.createBuffer(2, len, ctx.sampleRate);
  const whiteBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = noiseBuf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, brown = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      brown = brown * 0.965 + w * 0.035;
      d[i] = (b0 + b1 + b2 + brown * 2.1) * 1.15;
    }
  }
  const wd = whiteBuf.getChannelData(0);
  for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
  return { noiseBuf, whiteBuf };
}

export function buildAmbientLayers(sound) {
  const { ctx, master, reverb, noiseBuf } = sound;

  // Capa 1: oleaje profundo de fondo (estéreo)
  const swellSrc = ctx.createBufferSource();
  swellSrc.buffer = noiseBuf;
  swellSrc.loop = true;
  sound.swellFilter = ctx.createBiquadFilter();
  sound.swellFilter.type = 'lowpass';
  sound.swellFilter.frequency.value = 240;
  sound.swellFilter.Q.value = 0.5;
  sound.swellGain = ctx.createGain();
  sound.swellGain.gain.value = 0.08;
  swellSrc.connect(sound.swellFilter).connect(sound.swellGain).connect(master);
  swellSrc.start();

  // Capa 2: rompiente y espuma rítmica (más presente en la orilla)
  const surfSrc = ctx.createBufferSource();
  surfSrc.buffer = noiseBuf;
  surfSrc.loop = true;
  sound.surfFilter = ctx.createBiquadFilter();
  sound.surfFilter.type = 'bandpass';
  sound.surfFilter.frequency.value = 680;
  sound.surfFilter.Q.value = 0.7;
  sound.surfGain = ctx.createGain();
  sound.surfGain.gain.value = 0.03;
  surfSrc.connect(sound.surfFilter).connect(sound.surfGain).connect(master);
  sound.surfGain.connect(reverb);
  surfSrc.start(0, 1.3);

  // Capa 3: brisa costera / viento abierto
  const windSrc = ctx.createBufferSource();
  windSrc.buffer = noiseBuf;
  windSrc.loop = true;
  sound.windFilter = ctx.createBiquadFilter();
  sound.windFilter.type = 'bandpass';
  sound.windFilter.frequency.value = 920;
  sound.windFilter.Q.value = 1.6;
  sound.windGain = ctx.createGain();
  sound.windGain.gain.value = 0.012;
  windSrc.connect(sound.windFilter).connect(sound.windGain).connect(master);
  windSrc.start(0, 2.7);

  // Capa 4: calma nocturna (drone cálido muy sutil)
  sound.nightGain = ctx.createGain();
  sound.nightGain.gain.value = 0;
  const nf = ctx.createBiquadFilter();
  nf.type = 'lowpass';
  nf.frequency.value = 180;
  sound.nightGain.connect(nf).connect(master);
  for (const [f, type, lv] of [[55, 'sine', 0.28], [82.4, 'sine', 0.14]]) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = lv;
    o.connect(g).connect(sound.nightGain);
    o.start();
  }

  // Capa 5: presión abisal (fosa negra)
  sound.abyssGain = ctx.createGain();
  sound.abyssGain.gain.value = 0;
  const af = ctx.createBiquadFilter();
  af.type = 'lowpass';
  af.frequency.value = 118;
  sound.abyssGain.connect(af).connect(master);
  for (const [f, type, lv] of [[38.9, 'sine', 0.55], [58.3, 'triangle', 0.20]]) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = lv;
    o.connect(g).connect(sound.abyssGain);
    o.start();
  }

  // Capa 6: resonancia húmeda de cámara en La Cueva del Rey
  const caveSrc = ctx.createBufferSource();
  caveSrc.buffer = noiseBuf;
  caveSrc.loop = true;
  const cf = ctx.createBiquadFilter();
  cf.type = 'bandpass';
  cf.frequency.value = 210;
  cf.Q.value = 2.6;
  sound.caveGain = ctx.createGain();
  sound.caveGain.gain.value = 0;
  caveSrc.connect(cf).connect(sound.caveGain).connect(master);
  sound.caveGain.connect(reverb);
  caveSrc.start(0, 0.7);
}
