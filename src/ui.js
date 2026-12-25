import { QUALITY, CATCHABLE_SPECIES, SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES } from './config.js';
import { $, fmt, pad2 } from './ui/format.js';
import { createCollection } from './ui/collection.js';
import { createAudioPanel } from './ui/audioPanel.js';
import { createFishingHud } from './ui/fishingHud.js';
import { createSailingHud } from './ui/sailingHud.js';
import { createGuide } from './ui/guide.js';

const TOAST_MS = 3400;

// ---------- Interfaz ----------
export function createUI({
  onQuality, onSound, onCollection, onCollectionClose, onContinue, onShop, onSpeed, onMenu,
  onMusicVolume, onSfxVolume, onRig,
}) {
  const coinsEl = $('coins');
  const statEl = $('stat-line');
  const gearEl = $('gear-line');
  const clockEl = $('clock');
  const speedEl = $('speed');
  const goalEl = $('goal');
  const saveTag = $('saveTag');
  const fpsEl = $('fps');
  const qualityEl = $('quality');
  const hintEl = $('hint');
  const toastEl = $('toast');
  const crosshairEl = $('crosshair');
  const promptEl = $('prompt');
  const promptText = $('prompt-text');
  const resumeEl = $('resume');
  const cineEl = $('cine');
  const fadeEl = $('fade');

  const collection = createCollection({ onCollection, onCollectionClose });
  const audio = createAudioPanel({ onSound, onMusicVolume, onSfxVolume });
  const fishingHud = createFishingHud({ onContinue });
  const sailingHud = createSailingHud();
  const guide = createGuide();

  qualityEl.innerHTML = Object.entries(QUALITY)
    .map(([key, q]) => `<option value="${key}">${q.label}</option>`)
    .join('');
  qualityEl.addEventListener('change', () => { onQuality(qualityEl.value); qualityEl.blur(); });
  speedEl.addEventListener('change', () => { onSpeed(speedEl.value); speedEl.blur(); });

  const guideBtn = $('guide-btn');
  if (guideBtn) {
    guideBtn.addEventListener('click', () => {
      if (guide.isOpen) {
        guide.close();
      } else {
        collection.closeCollection(true);
        audio.closeAudio();
        guide.toggle();
      }
    });
  }

  $('collection-btn').addEventListener('click', () => {
    guide.close();
    audio.closeAudio();
  });

  $('shop-btn').addEventListener('click', () => {
    collection.closeCollection(true);
    audio.closeAudio();
    guide.close();
    onShop();
  });

  $('menu-btn').addEventListener('click', () => onMenu());

  document.querySelectorAll('#rig-select .rig').forEach((el) => {
    el.addEventListener('click', () => onRig?.(el.dataset.rig));
  });

  let lastHint = '';
  let lastH = -1, lastM = -1, lastIcon = '', lastDay = -1;
  let saveTimer = 0;

  const queue = [];
  let current = null;
  let busy = false;
  let toastTimer = 0;

  function showToast(msg, kind) {
    toastEl.textContent = msg;
    toastEl.className = `show ${kind}`;
    busy = true;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(endToast, TOAST_MS);
  }
  function endToast() {
    toastEl.classList.remove('show');
    current = null;
    toastTimer = setTimeout(() => { busy = false; nextNotice(); }, 300);
  }
  function nextNotice() {
    if (busy || !queue.length) return;
    current = queue.shift();
    showToast(current.msg, current.kind);
  }

  function setMode(mode) {
    document.body.dataset.mode = mode;
    if (mode !== 'walk') {
      setCrosshair(false);
      setResume(false);
      setPrompt(null);
    }
    if (mode !== 'sail') sailingHud.setSail(null);
  }

  function setPrompt(text) {
    promptEl.classList.toggle('on', !!text);
    if (text) promptText.textContent = text;
  }

  function setResume(on) { resumeEl.classList.toggle('on', on); }
  function setCrosshair(on) { crosshairEl.classList.toggle('on', on); }
  function setCine(on) { cineEl.classList.toggle('on', on); }

  function setFade(a) {
    fadeEl.style.opacity = String(a);
    fadeEl.classList.toggle('on', a > 0.01);
  }

  function setObjective(html) {
    goalEl.innerHTML = html;
    goalEl.classList.remove('done');
  }

  function setRig(rigId) {
    document.querySelectorAll('#rig-select .rig').forEach((el) => {
      el.classList.toggle('on', el.dataset.rig === rigId);
    });
  }

  return {
    get collectionOpen() { return collection.isOpen; },
    get audioOpen() { return audio.isOpen; },
    get guideOpen() { return guide.isOpen; },

    closeCollection: collection.closeCollection,
    toggleCollection: collection.toggleCollection,
    renderCollection: collection.renderCollection,
    updateLegendChecks: collection.updateLegendChecks,

    closeAudio: audio.closeAudio,
    setSound: audio.setSound,
    setVolumes: audio.setVolumes,

    toggleGuide: guide.toggle,
    closeGuide: guide.close,

    ...fishingHud,
    setSail: sailingHud.setSail,

    setMode, setPrompt, setResume, setCrosshair, setCine, setFade,
    setObjective, setRig,

    setQualityValue(q) { qualityEl.value = q; },
    setSpeedValue(s) { speedEl.value = s; },

    setFps(n, scale = 1) {
      fpsEl.textContent = scale < 0.999 ? `${n} FPS · ${Math.round(scale * 100)}%` : `${n} FPS`;
    },

    setCoins(n) { coinsEl.textContent = `🪙 ${fmt.format(n)}`; },

    setStats(catches, species, total = CATCHABLE_SPECIES) {
      const hunted = Math.min(species, total);
      statEl.innerHTML = `<b>${catches}</b> capturas · <b>${hunted}/${total}</b> especies`;
    },

    setGear({ rod, reel, line, bait }) {
      gearEl.innerHTML =
        `<span title="${rod.name}">🎣 Nv${rod.level}</span>` +
        `<span title="${reel.name}">🌀 Nv${reel.level}</span>` +
        `<span title="${line.name}">🧵 Nv${line.level}</span>` +
        `<span title="${bait.name}">${bait.icon} ${bait.name}</span>`;
    },

    setTime(hour, day, night) {
      const hh = Math.floor(hour);
      const mm = Math.floor((hour - hh) * 60);
      const icon = night > 0.6 ? '🌙' : night > 0.15 ? '🌅' : '☀️';
      if (hh === lastH && mm === lastM && icon === lastIcon && day === lastDay) return;
      lastH = hh; lastM = mm; lastIcon = icon; lastDay = day;
      clockEl.innerHTML = `${icon} <b>${pad2(hh)}:${pad2(mm)}</b> <span class="day">Día ${day}</span>`;
    },

    setZoneProgress(shore, sea, abyss, game, spot = 'chair') {
      if (game.completed) {
        goalEl.innerHTML = '👑 <b>60/60 completado.</b> La cueva descansa sellada; el resto del mar sigue siendo tuyo.';
        goalEl.classList.add('done');
        return;
      }
      if (spot === 'cave') {
        goalEl.innerHTML = '👑 <b>La Cueva del Rey</b> · solo señuelo';
        goalEl.classList.remove('done');
        return;
      }
      if (game.allDone) {
        goalEl.innerHTML = '👑 <b>59/59 completado.</b> La Cueva del Rey está abierta al norte del Abismo.';
        goalEl.classList.add('done');
        return;
      }
      if (spot === 'abyss' || game.abyssUnlocked) {
        goalEl.innerHTML = `🕳 El Abismo: <b>${abyss}/${ABYSS_SPECIES}</b> · Mar ${sea}/${SEA_SPECIES}`;
        goalEl.classList.toggle('done', abyss >= ABYSS_SPECIES);
        return;
      }
      if (game.seaDone) {
        goalEl.innerHTML = `🌙 Mar Abierto completo (${sea}/${SEA_SPECIES}) · duerme de noche para abrir El Abismo`;
        goalEl.classList.add('done');
        return;
      }
      goalEl.innerHTML = game.boatUnlocked
        ? `🌊 Mar Abierto: <b>${sea}/${SEA_SPECIES}</b> · Orilla ${shore}/${SHORE_SPECIES}`
        : `🏖 La Orilla: <b>${shore}/${SHORE_SPECIES}</b> · ${shore >= SHORE_SPECIES ? 'duerme de noche para conseguir la barca' : 'vacíala para conseguir la barca'}`;
      goalEl.classList.toggle('done', shore >= SHORE_SPECIES && sea >= SEA_SPECIES);
    },

    setSaved() {
      saveTag.classList.add('on');
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => saveTag.classList.remove('on'), 1400);
    },

    setHint(text, kind) {
      const isBite = kind === 'bite';
      if (text === lastHint && hintEl.classList.contains('bite') === isBite) return;
      lastHint = text;
      hintEl.textContent = text;
      hintEl.classList.toggle('bite', isBite);
    },

    toast(msg, kind = '') {
      if (current) { queue.unshift(current); current = null; }
      showToast(msg, kind);
    },

    notice(msg, kind = 'warn') {
      queue.push({ msg, kind });
      nextNotice();
    },

    clearNotices() {
      queue.length = 0;
      current = null;
    },
  };
}