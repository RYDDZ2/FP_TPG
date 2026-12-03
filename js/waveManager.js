/**
 * waveManager.js
 * Schedules waves for Campaign, Challenge, and Endless Modes.
 * Distributes spawns cleanly across single or multiple spawn paths.
 */
window.EF = window.EF || {};

window.EF.WaveManager = class WaveManager {
  constructor(game) {
    this.game = game;
    this.waves = [];
    this.mode = 'campaign'; // 'campaign' | 'endless' | 'challenge'
    this.currentWaveIdx = -1;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.spawnInterval = 0.9;
    this.betweenWaveTimer = 0;
    this.waitingForNextWave = false;
    this.allWavesCompleted = false;
    this.laneCursor = 0;
    this.hpMult = 1;
  }

  setup(waves, mode = 'campaign', hpMult = 1, speedMult = 1) {
    this.speedMult = speedMult;
    this.waves = waves || [];
    this.mode = mode;
    this.hpMult = hpMult;
    this.currentWaveIdx = -1;
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.betweenWaveTimer = 2.5;
    this.waitingForNextWave = true;
    this.allWavesCompleted = false;
    this.laneCursor = 0;
  }

  getCurrentWaveNumber() {
    return Math.max(1, this.currentWaveIdx + 1);
  }

  getTotalWavesLabel() {
    return this.mode === 'endless' ? '∞' : `${this.waves.length}`;
  }

  startNextWave(earlyCall = false) {
    if (this.allWavesCompleted) return;
    if (earlyCall && this.waitingForNextWave && this.currentWaveIdx >= 0) {
      const bonus = window.EF.CONFIG.EARLY_WAVE_BONUS_GOLD;
      this.game.economy.addGold(bonus);
      this.game.ui.showToast(`Early Wave Call! +${bonus} Gold`);
    }

    this.currentWaveIdx++;
    this.waitingForNextWave = false;

    let waveDef;
    if (this.mode === 'endless') {
      waveDef = this.generateEndlessWave(this.currentWaveIdx + 1);
    } else {
      if (this.currentWaveIdx >= this.waves.length) {
        this.allWavesCompleted = true;
        return;
      }
      waveDef = this.waves[this.currentWaveIdx];
    }

    this.spawnInterval = waveDef.interval || 0.85;
    this.spawnTimer = 0.25;
    this.spawnQueue = [];

    for (const grp of waveDef.groups) {
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push(grp.enemy);
      }
    }

    this.game.audio.playSfx('wave');
    this.game.ui.showToast(`Wave ${this.getCurrentWaveNumber()}: ${waveDef.type}`);

    if (this.mode === 'endless') {
      this.game.save.recordEndless(this.getCurrentWaveNumber(), this.game.score);
      this.game.achievements.onEndlessWave(this.getCurrentWaveNumber());
    }
  }

  generateEndlessWave(waveNum) {
    const pools = [
      ['goblin', 'goblinArcher'],
      ['orc', 'skeletonWarrior', 'iceGoblin'],
      ['waterElemental', 'frostWolf', 'fireOrc', 'fireElemental'],
      ['iceGolem', 'flameKnight', 'windHarpy', 'electricElemental'],
      ['thunderKnight', 'lavaBeast', 'corruptedElemental', 'voidKnight', 'voidBeast']
    ];
    const maxTier = Math.min(pools.length - 1, Math.floor((waveNum - 1) / 2));
    const groups = [];
    const totalCount = 7 + Math.min(26, waveNum * 2);

    const primaryPool = pools[maxTier];
    const pickA = primaryPool[waveNum % primaryPool.length];
    const pickB = pools[Math.max(0, maxTier - 1)][(waveNum + 1) % pools[Math.max(0, maxTier - 1)].length];
    groups.push({ enemy: pickA, count: Math.ceil(totalCount * 0.6) });
    groups.push({ enemy: pickB, count: Math.floor(totalCount * 0.4) });

    if (waveNum % 5 === 0) {
      const bosses = ['bossWarlord', 'bossFrostMonarch', 'bossMagmaColossus', 'bossTempestArchon', 'malekith'];
      const bossId = bosses[Math.min(bosses.length - 1, Math.floor(waveNum / 5) - 1)];
      groups.push({ enemy: bossId, count: 1 });
    }

    return {
      type: waveNum % 5 === 0 ? 'Endless Boss Wave' : 'Endless Assault',
      interval: Math.max(0.45, 0.92 - waveNum * 0.02),
      groups
    };
  }

  update(dt) {
    if (this.allWavesCompleted) return;

    // Pause wave timer if Visual Novel dialogue is open
    if (this.game.storyManager.isOpen) return;

    if (this.waitingForNextWave) {
      this.betweenWaveTimer -= dt;
      if (this.betweenWaveTimer <= 0) {
        this.startNextWave(false);
      }
      return;
    }

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const enemyId = this.spawnQueue.shift();
        const pathCount = Math.max(1, this.game.pathManager.getPathCount());
        const lane = this.laneCursor % pathCount;
        this.laneCursor++;

        const endlessScale = this.mode === 'endless'
          ? (1 + this.currentWaveIdx * 0.16)
          : 1 + this.currentWaveIdx * window.EF.CONFIG.DIFFICULTY.hpPerWave;

        this.game.enemyManager.spawnEnemy(
          enemyId,
          lane,
          this.hpMult * endlessScale,
          (this.mode === 'endless' ? (1 + Math.min(0.45, this.currentWaveIdx * 0.02)) : 1) * (this.speedMult || 1)
        );
        this.spawnTimer = this.spawnInterval;
      }
    } else if (this.game.enemyManager.enemies.length === 0) {
      // Wave cleared!
      const waveGold = 25 + this.getCurrentWaveNumber() * 8;
      this.game.economy.addGold(waveGold);
      this.game.addScore(100 * this.getCurrentWaveNumber());

      if (this.mode !== 'endless' && this.currentWaveIdx >= this.waves.length - 1) {
        this.allWavesCompleted = true;
        this.game.onAllWavesCleared();
      } else {
        this.waitingForNextWave = true;
        this.betweenWaveTimer = 5.5;
        this.game.ui.showToast(`Wave Cleared! +${waveGold} Gold`);
      }
    }
  }
};
