import { SHORE_SPECIES, SEA_SPECIES, ABYSS_SPECIES, TOTAL_SPECIES } from './config.js';
import { $, fmt, pad2, escapeHtml } from './ui/format.js';
import { createCollection } from './ui/collection.js';
import { createFishingHud } from './ui/fishingHud.js';
import { createSailingHud } from './ui/sailingHud.js';

const TOAST_MS = 3400;

// ---------- Interfaz ----------
export function createUI({
  onCollection, onCollectionClose, canCollection, onContinue, onShop, onMenu, onRig,
}) {
  const coinsVal = $('coins-val');
  const clockIcon = $('clock-icon');
  const clockTime = $('clock-time');
  const clockDay = $('clock-day');
  const goalEl = $('goal');
  const missionsBox = $('missions-box');
  const missionDot = $('mission-dot');
  const hintEl = $('hint');
  const toastEl = $('toast');
  const crosshairEl = $('crosshair');
  const promptEl = $('prompt');
  const promptText = $('prompt-text');
  const resumeEl = $('resume');
  const cineEl = $('cine');
  const fadeEl = $('fade');

  const collection = createCollection({ canOpen: canCollection, onCollection, onCollectionClose });
  const fishingHud = createFishingHud({ onContinue });
  const sailingHud = createSailingHud();

  let lastMissionText = '';
  let missionInitialized = false;
  let missionUnread = false;

  function setMissionDot(on) {
    missionUnread = on;
    missionDot?.classList.toggle('on', on);
    missionsBox?.classList.toggle('has-new', on);
  }

  function sanitizeBoldHtml(html) {
    return escapeHtml(html)
      .replace(/&lt;b&gt;/gi, '<b>')
      .replace(/&lt;\/b&gt;/gi, '</b>');
  }

  function stripLeadingEmoji(str) {
    return String(str ?? '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
  }

  function applyMission(html, done = false, notifyKey = null) {
    const cleaned = stripLeadingEmoji(html);
    const plain = notifyKey ?? cleaned.replace(/<[^>]+>/g, '').trim();
    if (missionInitialized && plain !== lastMissionText) {
      setMissionDot(true);
    }
    lastMissionText = plain;
    missionInitialized = true;
    goalEl.innerHTML = sanitizeBoldHtml(cleaned);
    goalEl.classList.toggle('done', done);
  }

  missionsBox?.addEventListener('click', () => {
    if (missionUnread) setMissionDot(false);
  });

  $('shop-btn').addEventListener('click', () => onShop());

  $('menu-btn').addEventListener('click', () => onMenu());

  document.querySelectorAll('#rig-select .rig').forEach((el) => {
    el.addEventListener('click', () => onRig?.(el.dataset.rig));
  });

  let lastHint = '';
  let lastH = -1, lastM = -1, lastIcon = '', lastDay = -1;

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

  function setObjective(html, notifyKey = null) {
    applyMission(html, false, notifyKey);
  }

  function setRig(rigId) {
    document.querySelectorAll('#rig-select .rig').forEach((el) => {
      el.classList.toggle('on', el.dataset.rig === rigId);
    });
  }

  return {
    get collectionOpen() { return collection.isOpen; },

    closeCollection: collection.closeCollection,
    toggleCollection: collection.toggleCollection,
    renderCollection: collection.renderCollection,
    updateLegendChecks: collection.updateLegendChecks,

    ...fishingHud,
    setSail: sailingHud.setSail,

    setMode, setPrompt, setResume, setCrosshair, setCine, setFade,
    setObjective, setRig,
    flagMissionNew() { setMissionDot(true); },
    clearMissionNew() { setMissionDot(false); },
    resetMissionTracker() { missionInitialized = false; lastMissionText = ''; setMissionDot(false); },

    setCoins(n) { coinsVal.textContent = fmt.format(n); },

    setTime(hour, day, night) {
      const hh = Math.floor(hour);
      const mm = Math.floor((hour - hh) * 60);
      const icon = night > 0.6 ? '🌙' : night > 0.15 ? '🌅' : '☀️';
      if (hh === lastH && mm === lastM && icon === lastIcon && day === lastDay) return;
      if (icon !== lastIcon) {
        clockIcon.textContent = icon;
        lastIcon = icon;
      }
      if (hh !== lastH || mm !== lastM) {
        lastH = hh; lastM = mm;
        clockTime.textContent = `${pad2(hh)}:${pad2(mm)}`;
      }
      if (day !== lastDay) {
        lastDay = day;
        clockDay.textContent = `Día ${day}`;
      }
    },

    setZoneProgress(shore, sea, abyss, game, spot = 'chair') {
      if (game.readyForOutro) {
        applyMission(
          '👑 <b>¡Rey de la Marea capturado!</b> Vuelve al muelle del farero y habla con <b>Tomás</b>.',
          true,
          'readyOutro'
        );
        return;
      }
      if (game.completed) {
        applyMission(
          `👑 <b>${TOTAL_SPECIES}/${TOTAL_SPECIES} completado.</b> La cueva descansa sellada; el resto del mar sigue siendo tuyo.`,
          true,
          'completed'
        );
        return;
      }
      if (spot === 'cave') {
        applyMission('👑 <b>La Cueva del Rey</b> · solo señuelo', false, 'zone:cave');
        return;
      }
      if (game.caveOpened) {
        applyMission('👑 <b>La Cueva del Rey</b> está abierta al norte del Abismo.', true, 'caveOpened');
        return;
      }
      if (game.totemReceived) {
        applyMission('✨ Llevas el <b>tótem dorado</b> · entra en La Cueva del Rey y tíralo al agua.', true, 'totemReceived');
        return;
      }
      if (game.abyssDone) {
        applyMission(`🏮 Abismo completo (${abyss}/${ABYSS_SPECIES}) · habla con <b>Tomás</b> en el faro`, true, 'abyssDone');
        return;
      }
      if (spot === 'abyss' || game.motorUnlocked || game.abyssUnlocked) {
        applyMission(`🕳 El Abismo: <b>${abyss}/${ABYSS_SPECIES}</b> · Mar ${sea}/${SEA_SPECIES}`, abyss >= ABYSS_SPECIES, `zone:abyss:${abyss >= ABYSS_SPECIES}`);
        return;
      }
      if (game.seaDone) {
        applyMission(`🔧 Mar Abierto completo (${sea}/${SEA_SPECIES}) · ve al farero para el <b>motor</b>`, true, 'seaDone');
        return;
      }
      if (game.boatUnlocked) {
        applyMission(`🌊 Mar Abierto: <b>${sea}/${SEA_SPECIES}</b> · Orilla ${shore}/${SHORE_SPECIES}`, sea >= SEA_SPECIES, `zone:sea:${sea >= SEA_SPECIES}`);
        return;
      }
      if (game.boatQuest === 'build') {
        applyMission('🔨 ¡Materiales completos! Habla con <b>Tomás</b> en el muelle', true, 'boatBuild');
        return;
      }
      if (game.boatQuest === 'gather') {
        applyMission(`🪓 Materiales: árboles <b>${game.treesChopped}/5</b> · piedras <b>${game.rocksMined}/4</b>`, false, `boatGather:${game.treesChopped}:${game.rocksMined}`);
        return;
      }
      if (game.boatQuest === 'pending_rest_or_mirador') {
        applyMission(
          `🏖 La Orilla: <b>${shore}/${SHORE_SPECIES}</b> · visita el mirador o duerme en la choza`,
          true,
          'shorePendingRest'
        );
        return;
      }
      applyMission(
        `🏖 La Orilla: <b>${shore}/${SHORE_SPECIES}</b> · ${shore >= SHORE_SPECIES ? 'habla con Tomás en el muelle' : 'vacíala para conocer al farero'}`,
        shore >= SHORE_SPECIES,
        `zone:shore:${shore >= SHORE_SPECIES}`
      );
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