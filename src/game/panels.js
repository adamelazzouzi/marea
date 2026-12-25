import { QUALITY, DEFAULT_QUALITY } from '../config.js';

// ---------- Menú, final, calidad y audio ----------
export function createPanels(app) {
  const overlaysOpen = () =>
    app.ui.collectionOpen || app.ui.audioOpen || app.ui.guideOpen ||
    app.shop.isOpen || app.menu.isOpen || app.ending.isOpen || !!app.intro?.active;

  function applyQuality(name) {
    app.quality = QUALITY[name] ? name : DEFAULT_QUALITY;
    const cfg = app.stage.setQuality(app.quality);
    app.water.setQuality(cfg);
    app.particles.setQuality(cfg);
    app.wildlife.setQuality(cfg);
    app.ui.setQualityValue(app.quality);
  }

  function syncAudioUI() {
    app.ui.setSound(!app.audio.muted);
    app.ui.setVolumes(app.audio.sfxVolume, app.audio.musicVolume);
  }

  function showEnding() {
    app.saveNow();
    app.launchOutro?.();
  }

  const menuInfo = () => ({
    day: app.game.day,
    coins: app.game.coins,
    species: app.registered() + (app.game.collection.has('rey') ? 1 : 0),
    allDone: app.game.allDone,
    completed: app.game.completed,
    rey: app.game.rey,
    savedAt: Date.now(),
  });

  function toggleMenu() {
    if (app.cinema.busy || app.outro?.active || app.intro?.active) return;
    if (app.menu.isOpen) {
      app.menu.close();
      if (app.mode === 'walk') app.ui.setResume(true);
      return;
    }
    app.player.unlock();
    app.ui.closeCollection(true);
    app.ui.closeAudio();
    app.ui.closeGuide();
    app.shop.close();
    app.saveNow();
    app.menu.showPause(app.menuInfo());
  }

  return { overlaysOpen, applyQuality, syncAudioUI, showEnding, menuInfo, toggleMenu };
}