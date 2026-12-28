import { clamp, rand } from './synth.js';

// ---------- Efectos de sonido y fauna procedural ----------
const GAPS = {
  cast: 140, splash: 110, nibble: 160, bite: 320, catch: 420, coin: 120,
  escape: 320, ui: 55, reel: 115, hook: 200, pull: 340, warn: 260, snap: 420,
  buy: 220, deny: 250, unlock: 500, bell: 4000, legendBite: 800, surge: 600,
  victory: 2000, ok: 160, jump: 850, step: 95, oar: 350, sit: 400, stand: 400, sleep: 1500,
  sharkApproach: 1500, sharkBreach: 900, sharkBite: 900, tinnitusWake: 1500,
};

export function playDrip(s) {
  if (!s.ctx || s.sfxLevel <= 0) return;
  const f = rand(980, 1650);
  s._tone('sine', f, f * rand(1.45, 1.8), rand(0.07, 0.11), rand(0.032, 0.055), 0, 0.95, 0.003);
}

export function playCreak(s, vol = 0.045) {
  if (!s.ctx || s.sfxLevel <= 0) return;
  const base = rand(110, 170);
  s._tone('triangle', base, base * rand(0.76, 1.24), rand(0.22, 0.36), vol * 0.45, 0, 0.35, 0.04);
  s._noise(0.16, vol * 0.8, rand(360, 560), 0.02, 'bandpass', { q: 4.5, white: true, wet: 0.25 });
}

export function playGull(s) {
  if (!s.ctx || s.sfxLevel <= 0) return;
  if (s.zone === 'cueva' || s.zone === 'abismo') return;
  const ctx = s.ctx;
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
    s._connect(g, 0.72);
    o.start(start);
    lfo.start(start);
    o.stop(start + dur + 0.04);
    lfo.stop(start + dur + 0.04);
  }
}

function playStep(s, surface) {
  const j = rand(0.88, 1.12);
  switch (surface) {
    case 'wood':
      s._tone('triangle', 148 * j, 78 * j, 0.085, rand(0.08, 0.11), 0, 0.16, 0.004);
      s._noise(0.065, rand(0.055, 0.08), 520 * j, 0, 'bandpass', { q: 1.4, wet: 0.12 });
      if (Math.random() < 0.18) playCreak(s, 0.025);
      break;
    case 'sand':
    case 'dirt':
      s._noise(0.11, rand(0.06, 0.09), 1150 * j, 0, 'bandpass', { q: 0.85, freq1: 680 * j, white: true, attack: 0.02 });
      s._noise(0.07, 0.03, 380 * j, 0.015, 'lowpass');
      break;
    case 'stone':
      s._noise(0.042, rand(0.06, 0.09), 2100 * j, 0, 'bandpass', { q: 2.2, white: true, wet: 0.18 });
      s._tone('triangle', 260 * j, 150 * j, 0.035, 0.035, 0, 0.1);
      break;
    default:
      s._noise(0.09, rand(0.05, 0.08), 720 * j, 0, 'bandpass', { q: 0.8, freq1: 420 * j, attack: 0.018 });
  }
}

function playOar(s) {
  const j = rand(0.9, 1.1);
  playCreak(s, 0.028);
  s._noise(0.36, 0.11, 340 * j, 0.04, 'bandpass', { freq1: 180 * j, q: 0.9, attack: 0.09, wet: 0.25 });
  s._noise(0.24, 0.07, 980 * j, 0.08, 'bandpass', { freq1: 1450 * j, q: 1.2, white: true, attack: 0.05, wet: 0.28 });
  if (Math.random() < 0.7) {
    const f = rand(720, 1180);
    s._tone('sine', f, f * 1.38, 0.055, 0.022, rand(0.30, 0.42), 0.35, 0.003);
  }
}

function playSplash(s, intensity = 1) {
  const j = rand(0.9, 1.12);
  const k = clamp(intensity, 0.5, 1.8);
  s._tone('sine', 165 * j, 58 * j, 0.16 * k, 0.12 * k, 0, 0.22, 0.005);
  s._noise(0.26 * k, 0.19 * k, 740 * j, 0, 'lowpass', { freq1: 240, attack: 0.012, wet: 0.32 });
  s._noise(0.34 * k, 0.11 * k, 1850 * j, 0.02, 'bandpass', { q: 1.1, freq1: 920, white: true, attack: 0.018, wet: 0.35 });
  const bubbles = k > 1.2 ? 3 : 2;
  for (let i = 0; i < bubbles; i++) {
    const f = rand(380, 860);
    s._tone('sine', f, f * rand(1.3, 1.7), rand(0.05, 0.085), 0.032 * k, rand(0.08, 0.24), 0.28, 0.004);
  }
}

function playReelClick(s) {
  const j = rand(0.94, 1.07);
  s._noise(0.018, 0.085, 2900 * j, 0, 'bandpass', { q: 4.0, white: true, attack: 0.002, wet: 0.06 });
  s._tone('triangle', 1280 * j, 760 * j, 0.016, 0.038, 0, 0.04, 0.002);
}

function playBell(s) {
  const f = 523.25;
  const partials = [
    [1.0,  0.075, 2.2],
    [2.0,  0.042, 1.7],
    [2.76, 0.026, 1.25],
    [4.07, 0.014, 0.85],
  ];
  for (const [ratio, vol, dur] of partials) {
    s._tone('sine', f * ratio, f * ratio * 0.996, dur, vol, 0, 0.78, 0.006);
  }
  s._noise(0.06, 0.03, 2200, 0, 'bandpass', { q: 3.0, white: true, wet: 0.45 });
}

export function playTinnitusWake(s) {
  if (!s.ctx || !s.tinnitusGain || s.sfxLevel <= 0) return;
  s.stopTinnitus();
  const ctx = s.ctx;
  const t = ctx.currentTime;

  s._noise(0.55, 0.22, 850, 0.0, 'bandpass', { freq1: 2100, q: 1.4, white: true, attack: 0.025, wet: 0.28 });
  s._noise(0.42, 0.14, 420, 0.08, 'lowpass', { freq1: 220, attack: 0.05, wet: 0.22 });

  [0.08, 0.42, 0.84, 1.34, 1.92, 2.58].forEach((d, idx) => {
    const v = Math.max(0.06, 0.24 - idx * 0.032);
    s._tone('sine', 64, 34, 0.16, v, d, 0.12, 0.008);
  });

  const dur = 5.6;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, t);
  bus.gain.exponentialRampToValueAtTime(0.085, t + 0.09);
  bus.gain.exponentialRampToValueAtTime(0.048, t + 1.6);
  bus.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  s.tinnitusGain.gain.cancelScheduledValues(t);
  s.tinnitusGain.gain.setValueAtTime(s.sfxLevel, t);
  bus.connect(s.tinnitusGain);

  for (const [freq, ratio] of [[3480, 0.72], [5160, 0.26]]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.linearRampToValueAtTime(freq * 0.992, t + dur);
    g.gain.value = ratio;
    osc.connect(g).connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    s.tinnitusNodes.push(osc, g);
  }
  s.tinnitusNodes.push(bus);
}

export function playSfx(s, name, arg) {
  if (!s.ctx || s.sfxLevel <= 0) return;
  const now = performance.now();
  if (now - (s.last[name] ?? 0) < (GAPS[name] ?? 100)) return;
  s.last[name] = now;

  switch (name) {
    case 'step': playStep(s, arg); break;
    case 'oar': playOar(s); break;
    case 'sit':
      playCreak(s, 0.045);
      s._tone('triangle', 140, 82, 0.24, 0.09, 0.02, 0.16, 0.02);
      s._noise(0.28, 0.075, 580, 0.04, 'lowpass', { attack: 0.04 });
      break;
    case 'stand':
      playCreak(s, 0.038);
      s._tone('triangle', 92, 148, 0.20, 0.08, 0.02, 0.16, 0.02);
      s._noise(0.22, 0.06, 680, 0.04, 'lowpass', { attack: 0.03 });
      break;
    case 'sleep':
      s._tone('sine', 392, 390, 0.9, 0.08, 0, 0.55, 0.06);
      s._tone('sine', 329.6, 328, 1.0, 0.075, 0.28, 0.55, 0.06);
      s._tone('sine', 261.6, 260, 1.4, 0.08, 0.58, 0.65, 0.08);
      break;
    case 'cast':
      s._noise(0.24, 0.14, 720, 0, 'bandpass', { freq1: 2400, q: 1.4, white: true, attack: 0.03, wet: 0.14 });
      s._tone('sine', 420, 980, 0.14, 0.024, 0.02, 0.1, 0.02);
      break;
    case 'splash': playSplash(s, typeof arg === 'number' ? arg : 1); break;
    case 'jump':
      playSplash(s, 1.35);
      s._noise(0.28, 0.10, 1300, 0.05, 'bandpass', { freq1: 520, q: 1.1, white: true, wet: 0.35 });
      break;
    case 'nibble': {
      const f = rand(210, 275);
      s._tone('sine', f, f * 0.68, 0.075, 0.065, 0, 0.24, 0.005);
      s._tone('sine', f * 1.4, f * 1.9, 0.05, 0.025, 0.035, 0.22, 0.004);
      break;
    }
    case 'bite':
      s._tone('sine', 195, 72, 0.20, 0.16, 0, 0.3, 0.004);
      playSplash(s, 0.85);
      s._tone('triangle', 659.25, 659.25, 0.22, 0.09, 0.02, 0.45, 0.006);
      s._tone('sine', 987.77, 987.77, 0.32, 0.08, 0.085, 0.55, 0.006);
      break;
    case 'legendBite':
      playSplash(s, 1.55);
      s._tone('sine', 98, 49, 0.78, 0.20, 0, 0.65, 0.02);
      s._tone('triangle', 146.8, 110, 0.65, 0.12, 0.04, 0.6, 0.02);
      s._tone('sine', 523.25, 520, 0.9, 0.10, 0.08, 0.78, 0.01);
      s._tone('sine', 784.0, 780, 1.0, 0.08, 0.18, 0.80, 0.01);
      break;
    case 'surge':
      playSplash(s, 1.15);
      s._tone('sine', 130, 52, 0.48, 0.15, 0, 0.45, 0.02);
      s._noise(0.42, 0.16, 620, 0, 'lowpass', { freq1: 180, wet: 0.35 });
      break;
    case 'hook':
      s._tone('triangle', 220, 480, 0.11, 0.13, 0, 0.24, 0.004);
      s._noise(0.14, 0.12, 1150, 0, 'bandpass', { q: 1.3, white: true, wet: 0.2 });
      break;
    case 'pull':
      s._noise(0.26, 0.14, 520, 0, 'lowpass', { freq1: 210, wet: 0.26 });
      s._tone('triangle', 155, 112, 0.22, 0.09, 0.01, 0.22, 0.02);
      break;
    case 'warn': {
      const f = rand(520, 620);
      s._tone('triangle', f, f * 1.14, 0.11, 0.058, 0, 0.18, 0.01);
      s._noise(0.09, 0.032, 2400, 0, 'bandpass', { q: 5.5, white: true, wet: 0.1 });
      break;
    }
    case 'snap':
      s._noise(0.09, 0.28, 3600, 0, 'highpass', { white: true, attack: 0.001, wet: 0.32 });
      s._tone('triangle', 540, 88, 0.22, 0.18, 0, 0.26, 0.002);
      break;
    case 'catch':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        s._tone('sine', f, f, 0.42 + i * 0.06, 0.12, i * 0.085, 0.55, 0.01);
        s._tone('triangle', f * 2, f * 2, 0.18, 0.028, i * 0.085, 0.45, 0.006);
      });
      break;
    case 'victory':
      [392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
        s._tone('sine', f, f, 0.72, 0.13, i * 0.14, 0.72, 0.015);
        s._tone('triangle', f * 2, f * 2, 0.38, 0.032, i * 0.14 + 0.02, 0.6, 0.01);
      });
      s._tone('sine', 1568.0, 1562.0, 1.35, 0.09, 0.84, 0.85, 0.03);
      s._noise(0.9, 0.08, 1800, 0.78, 'lowpass', { attack: 0.12, wet: 0.6 });
      break;
    case 'bell': playBell(s); break;
    case 'coin': {
      const j = rand(0.97, 1.04);
      s._tone('sine', 1318.5 * j, 1318.5 * j, 0.22, 0.065, 0, 0.38, 0.004);
      s._tone('sine', 1975.5 * j, 1975.5 * j, 0.16, 0.032, 0.015, 0.35, 0.004);
      break;
    }
    case 'escape':
      s._tone('sine', 294, 175, 0.34, 0.10, 0, 0.34, 0.012);
      s._noise(0.22, 0.06, 480, 0.02, 'lowpass', { wet: 0.25 });
      break;
    case 'reel': playReelClick(s); break;
    case 'ui': {
      const j = rand(0.95, 1.06);
      s._tone('triangle', 480 * j, 340 * j, 0.035, 0.042, 0, 0.06, 0.003);
      s._noise(0.022, 0.028, 1700 * j, 0, 'bandpass', { q: 2.2, white: true });
      break;
    }
    case 'ok':
      s._tone('sine', 587.33, 587.33, 0.18, 0.085, 0, 0.32, 0.006);
      s._tone('sine', 880.0, 880.0, 0.24, 0.07, 0.06, 0.36, 0.006);
      break;
    case 'buy':
      s._tone('sine', 880, 880, 0.22, 0.09, 0, 0.35, 0.004);
      s._tone('sine', 1174.66, 1174.66, 0.26, 0.08, 0.065, 0.4, 0.004);
      s._noise(0.06, 0.045, 2200, 0, 'bandpass', { q: 2.5, white: true, wet: 0.15 });
      break;
    case 'deny':
      s._tone('triangle', 175, 132, 0.11, 0.095, 0, 0.08, 0.006);
      s._tone('triangle', 142, 108, 0.14, 0.085, 0.095, 0.08, 0.006);
      break;
    case 'unlock':
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        s._tone('sine', f, f, 0.48, 0.095, i * 0.085, 0.58, 0.01);
      });
      break;
    case 'sharkApproach':
      s._tone('sine', 48, 34, 0.92, 0.24, 0, 0.35, 0.08);
      s._tone('triangle', 74, 52, 0.85, 0.11, 0.05, 0.3, 0.08);
      s._noise(0.85, 0.15, 360, 0.02, 'bandpass', { freq1: 1150, q: 1.5, attack: 0.16, wet: 0.28 });
      [0.12, 0.38, 0.62].forEach((d, idx) => {
        s._tone('sine', 58 + idx * 6, 32, 0.13, 0.22, d, 0.1, 0.008);
      });
      break;
    case 'sharkBreach':
      playSplash(s, 1.75);
      s._noise(0.55, 0.26, 2200, 0, 'bandpass', { freq1: 520, q: 0.9, white: true, attack: 0.01, wet: 0.42 });
      s._tone('sawtooth', 148, 46, 0.48, 0.14, 0.02, 0.24, 0.01);
      s._tone('sine', 110, 38, 0.56, 0.25, 0, 0.32, 0.01);
      break;
    case 'sharkBite':
      s._noise(0.11, 0.34, 3400, 0, 'highpass', { white: true, attack: 0.001, wet: 0.24 });
      s._noise(0.22, 0.28, 920, 0.01, 'bandpass', { freq1: 220, q: 1.8, white: true, attack: 0.003, wet: 0.28 });
      s._tone('sawtooth', 190, 52, 0.19, 0.22, 0, 0.15, 0.002);
      s._tone('sine', 96, 28, 0.45, 0.32, 0, 0.35, 0.004);
      break;
    case 'tinnitusWake':
      playTinnitusWake(s);
      break;
  }
}
