import { $, pct } from './format.js';

// ---------- Panel de audio y botón de sonido ----------
export function createAudioPanel({ onSound, onMusicVolume, onSfxVolume }) {
  const soundBtn = $('sound');
  const audioBtn = $('audio-btn');
  const audioPanel = $('audio-panel');
  const musicVol = $('music-vol');
  const sfxVol = $('sfx-vol');
  const musicVal = $('music-val');
  const sfxVal = $('sfx-val');
  const audioMute = $('audio-mute');
  let audioOpen = false;

  soundBtn.addEventListener('click', () => setSound(onSound()));
  audioMute.addEventListener('click', () => setSound(onSound()));

  function setAudioOpen(on) {
    audioOpen = on;
    audioPanel.classList.toggle('on', on);
    audioBtn.classList.toggle('active', on);
    audioBtn.setAttribute('aria-expanded', String(on));
  }
  audioBtn.addEventListener('click', () => setAudioOpen(!audioOpen));
  musicVol.addEventListener('input', () => {
    const v = Number(musicVol.value);
    musicVal.textContent = pct(v);
    onMusicVolume(v);
  });
  sfxVol.addEventListener('input', () => {
    const v = Number(sfxVol.value);
    sfxVal.textContent = pct(v);
    onSfxVolume(v);
  });
  sfxVol.addEventListener('change', () => onSfxVolume(Number(sfxVol.value), true));
  window.addEventListener('pointerdown', (e) => {
    if (!audioOpen) return;
    if (e.target.closest('#audio-panel') || e.target.closest('#audio-btn')) return;
    setAudioOpen(false);
  });

  function setSound(on) {
    soundBtn.classList.toggle('off', !on);
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.textContent = on ? '🔊 Sonido' : '🔇 Silencio';
    audioMute.textContent = on ? '🔇 Silenciar todo' : '🔊 Reactivar sonido';
    audioPanel.classList.toggle('muted', !on);
  }

  return {
    get isOpen() { return audioOpen; },
    closeAudio() { setAudioOpen(false); },
    setSound,
    setVolumes(sfx, music) {
      sfxVol.value = String(sfx);
      musicVol.value = String(music);
      sfxVal.textContent = pct(sfx);
      musicVal.textContent = pct(music);
    },
  };
}