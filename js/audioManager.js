/**
 * audioManager.js
 * 16-bit Chiptune Web Audio synthesizer for SFX and Background Music.
 */
window.EF = window.EF || {};

window.EF.AudioManager = class AudioManager {
  constructor(saveManager) {
    this.save = saveManager;
    this.ctx = null;
    this.bgmTimer = null;
    this.currentTheme = null;
    this.stepIndex = 0;
    this.audioDir = 'assets/audio';
    this.missingFiles = {};
    this.fileBgm = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  isMuted() {
    return !!this.save.data.settings.muted;
  }

  toggleMute() {
    this.save.data.settings.muted = !this.save.data.settings.muted;
    this.save.save();
    if (this.isMuted()) {
      this.stopBgm();
    } else if (this.currentTheme) {
      const theme = this.currentTheme;
      this.currentTheme = null;
      this.playBgm(theme);
    }
    return this.isMuted();
  }

  playTone(freq, duration, type = 'square', volume = 0.14, slideTo = null) {
    if (this.isMuted()) return;
    this.ensureContext();
    if (!this.ctx) return;

    const sfxVol = this.save.data.settings.sfxVolume;
    if (sfxVol <= 0.01) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
    }

    const peak = Math.max(0.001, volume * sfxVol);
    gain.gain.setValueAtTime(peak, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  // ---------- Override file audio (opsional): taruh file di assets/audio/ ----------
  //   BGM : bgm-menu.mp3, bgm-battle.mp3, bgm-boss.mp3
  //   SFX : sfx-<nama>.mp3  (mis. sfx-shoot.mp3, sfx-hit.mp3, sfx-victory.mp3)
  // Kalau file tidak ada, game otomatis memakai synth chiptune bawaan.
  playSfx(name, extra = null) {
    if (this.isMuted()) return;
    const key = 'sfx-' + name;
    if (this.missingFiles[key]) return this.playSynthSfx(name, extra);
    const sfxVol = this.save.data.settings.sfxVolume;
    if (sfxVol <= 0.01) return;
    const a = new Audio(`${this.audioDir}/${key}.mp3`);
    a.volume = Math.min(1, sfxVol);
    a.addEventListener('error', () => {
      if (!this.missingFiles[key]) {
        this.missingFiles[key] = true;
        this.playSynthSfx(name, extra);
      }
    }, { once: true });
    a.play().catch(() => {});
  }

  playSynthSfx(name, extra = null) {
    if (this.isMuted()) return;
    switch (name) {
      case 'shoot': {
        const pitchMap = { neutral: 480, ice: 720, water: 560, fire: 380, wind: 660, lightning: 880 };
        const f = pitchMap[extra] || 500;
        this.playTone(f, 0.09, 'square', 0.12, f * 0.45);
        break;
      }
      case 'hit':
        this.playTone(220, 0.05, 'triangle', 0.09, 110);
        break;
      case 'crit':
        this.playTone(740, 0.08, 'sawtooth', 0.14, 1120);
        break;
      case 'immune':
        this.playTone(180, 0.08, 'sine', 0.08, 150);
        break;
      case 'freeze':
        this.playTone(980, 0.16, 'triangle', 0.14, 1480);
        setTimeout(() => this.playTone(1320, 0.14, 'square', 0.1, 880), 45);
        break;
      case 'melt':
        this.playTone(340, 0.18, 'sawtooth', 0.16, 95);
        setTimeout(() => this.playTone(620, 0.12, 'triangle', 0.12, 220), 40);
        break;
      case 'swirl':
        this.playTone(520, 0.14, 'sine', 0.13, 980);
        setTimeout(() => this.playTone(760, 0.12, 'triangle', 0.1, 1180), 50);
        break;
      case 'overload':
        this.playTone(190, 0.24, 'sawtooth', 0.18, 48);
        setTimeout(() => this.playTone(840, 0.12, 'square', 0.11, 210), 30);
        break;
      case 'electroCharged':
        this.playTone(920, 0.09, 'square', 0.12, 540);
        setTimeout(() => this.playTone(1160, 0.09, 'square', 0.11, 660), 55);
        break;
      case 'place':
        this.playTone(392, 0.08, 'square', 0.13);
        setTimeout(() => this.playTone(523, 0.1, 'square', 0.13), 55);
        break;
      case 'merge':
        [523, 659, 784, 1046].forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.11, 'square', 0.14), i * 65);
        });
        break;
      case 'upgrade':
        [440, 554, 659].forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.1, 'triangle', 0.14), i * 60);
        });
        break;
      case 'gold':
        this.playTone(987, 0.06, 'square', 0.08);
        setTimeout(() => this.playTone(1318, 0.09, 'square', 0.08), 50);
        break;
      case 'wave':
        [330, 440, 554].forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.14, 'sawtooth', 0.12), i * 90);
        });
        break;
      case 'boss':
        [146, 138, 130, 110].forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.22, 'sawtooth', 0.16), i * 120);
        });
        break;
      case 'victory':
        [523, 659, 784, 659, 1046].forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.16, 'square', 0.14), i * 110);
        });
        break;
      case 'defeat':
        [392, 349, 311, 261].forEach((n, i) => {
          setTimeout(() => this.playTone(n, 0.22, 'triangle', 0.15), i * 150);
        });
        break;
      case 'blip':
        this.playTone(620 + Math.random() * 80, 0.03, 'square', 0.05);
        break;
      case 'click':
        this.playTone(540, 0.04, 'square', 0.08);
        break;
    }
  }

  playBgm(theme) {
    if (this.currentTheme === theme && (this.bgmTimer || this.fileBgm)) return;
    this.stopBgm();
    this.currentTheme = theme;
    if (this.isMuted()) return;

    const key = 'bgm-' + theme;
    if (!this.missingFiles[key]) {
      const el = new Audio(`${this.audioDir}/${key}.mp3`);
      el.loop = true;
      el.volume = Math.min(1, this.save.data.settings.bgmVolume);
      this.fileBgm = el;
      el.addEventListener('error', () => {
        this.missingFiles[key] = true;
        if (this.fileBgm === el) {
          this.fileBgm = null;
          if (this.currentTheme === theme) this.startSynthBgm(theme);
        }
      }, { once: true });
      el.play().catch(() => {});
      return;
    }
    this.startSynthBgm(theme);
  }

  startSynthBgm(theme) {
    if (this.bgmTimer) return;
    const melodies = {
      menu: {
        tempo: 260,
        notes: [261.6, 329.6, 392, 523.2, 493.9, 392, 329.6, 293.7, 261.6, 329.6, 392, 440, 392, 349.2, 329.6, 293.7]
      },
      battle: {
        tempo: 195,
        notes: [220, 220, 261.6, 293.7, 329.6, 293.7, 261.6, 196, 220, 261.6, 329.6, 392, 349.2, 329.6, 293.7, 246.9]
      },
      boss: {
        tempo: 155,
        notes: [146.8, 146.8, 174.6, 164.8, 146.8, 220, 207.7, 196, 146.8, 174.6, 220, 233.1, 220, 174.6, 164.8, 138.6]
      }
    };

    const song = melodies[theme] || melodies.battle;
    this.stepIndex = 0;

    this.bgmTimer = setInterval(() => {
      if (this.isMuted()) return;
      const bgmVol = this.save.data.settings.bgmVolume;
      if (bgmVol <= 0.01) return;
      if (!this.ctx || this.ctx.state !== 'running') return;

      const freq = song.notes[this.stepIndex % song.notes.length];
      this.stepIndex++;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = theme === 'boss' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      const vol = 0.045 * bgmVol;
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + song.tempo / 1000 * 0.88);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + song.tempo / 1000);
    }, song.tempo);
  }

  setBgmVolume(vol) {
    if (this.fileBgm) {
      this.fileBgm.volume = Math.max(0, Math.min(1, vol));
    }
  }

  stopBgm() {
    if (this.fileBgm) {
      this.fileBgm.pause();
      this.fileBgm = null;
    }
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
};
