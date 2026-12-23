import { QUALITY, DEFAULT_QUALITY, CATCHABLE_SPECIES } from '../config.js';

// ---------- Menú, final, calidad y audio ----------
export function createPanels(app) {
  const overlaysOpen = () =>
    app.ui.collectionOpen || app.ui.audioOpen || app.ui.guideOpen ||
    app.shop.isOpen || app.menu.isOpen || app.ending.isOpen;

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
    app.music.set('none');
    app.audio.play('victory');
    app.saveNow();
    app.ending.show({
      day: app.game.day,
      catches: app.game.catches,
      species: Math.min(app.registered(), CATCHABLE_SPECIES),
      total: CATCHABLE_SPECIES,
      earned: app.game.earned,
      best: app.game.best,
      playtime: app.game.playtime,
      rey: app.game.rey ?? { cm: 0, kg: 0 },
    });
  }

  const menuInfo = () => ({
    day: app.game.day,
    coins: app.game.coins,
    species: app.registered(),
    completed: app.game.allDone || app.game.completed,
    savedAt: Date.now(),
  });

  function toggleMenu() {
    if (app.cinema.busy) return;
    if (app.menu.isOpen) {
      app.menu.close();
      if (app.mode === 'walk') app.ui.setResume(true);
      return;
    }
    app.player.unlock();
    app.ui.closeCollection();
    app.ui.closeAudio();
    app.ui.closeGuide();
    app.shop.close();
    app.saveNow();
    app.menu.showPause(app.menuInfo());
  }

  return { overlaysOpen, applyQuality, syncAudioUI, showEnding, menuInfo, toggleMenu };
}