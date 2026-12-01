/**
 * saveManager.js
 * Handles persistent progression, discoveries, achievements, endless scores,
 * and user settings via LocalStorage.
 */
window.EF = window.EF || {};

window.EF.SaveManager = class SaveManager {
  constructor() {
    this.storageKey = 'elemental_frontier_save_v1';
    this.data = this.getDefaultData();
    this.load();
  }

  getDefaultData() {
    return {
      version: 1,
      unlockedStages: ['1-1'],
      stageStars: {},
      stageBestScores: {},
      essence: 0,
      totalKills: 0,
      totalMerges: 0,
      achievements: [],
      discoveredReactions: [],
      discoveredEnemies: ['goblin', 'goblinArcher', 'orc'],
      endlessBestWave: 0,
      endlessBestScore: 0,
      clearedChallenges: [],
      prologueSeen: false,
      tutorialCompleted: false,
      lastPlayedStage: '1-1',
      settings: {
        bgmVolume: 0.45,
        sfxVolume: 0.7,
        screenShake: true,
        showDamageNumbers: true,
        showTutorialHints: true,
        muted: false
      }
    };
  }

  load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      const def = this.getDefaultData();
      this.data = {
        ...def,
        ...parsed,
        settings: { ...def.settings, ...(parsed.settings || {}) }
      };
    } catch (e) {
      console.warn('SaveManager load failed, using defaults:', e);
    }
  }

  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.data));
    } catch (e) {
      console.warn('SaveManager save failed:', e);
    }
  }

  reset() {
    this.data = this.getDefaultData();
    this.save();
  }

  unlockStage(stageId) {
    if (!this.data.unlockedStages.includes(stageId)) {
      this.data.unlockedStages.push(stageId);
      this.save();
    }
  }

  isStageUnlocked(stageId) {
    if (stageId === 'S-1') {
      return this.getTotalStars() >= 12 || this.data.discoveredReactions.length >= 4;
    }
    return this.data.unlockedStages.includes(stageId);
  }

  recordStageVictory(stageId, stars, score) {
    const prevStars = this.data.stageStars[stageId] || 0;
    if (stars > prevStars) this.data.stageStars[stageId] = stars;
    const prevScore = this.data.stageBestScores[stageId] || 0;
    if (score > prevScore) this.data.stageBestScores[stageId] = score;
    this.data.lastPlayedStage = stageId;
    this.save();
  }

  getTotalStars() {
    return Object.values(this.data.stageStars).reduce((a, b) => a + b, 0);
  }

  getCommanderLevel() {
    return 1 + Math.floor(this.data.essence / 100);
  }

  discoverReaction(reactionId) {
    if (!this.data.discoveredReactions.includes(reactionId)) {
      this.data.discoveredReactions.push(reactionId);
      this.save();
      return true;
    }
    return false;
  }

  discoverEnemy(enemyId) {
    if (!this.data.discoveredEnemies.includes(enemyId)) {
      this.data.discoveredEnemies.push(enemyId);
      this.save();
    }
  }

  recordEndless(wave, score) {
    let improved = false;
    if (wave > this.data.endlessBestWave) {
      this.data.endlessBestWave = wave;
      improved = true;
    }
    if (score > this.data.endlessBestScore) {
      this.data.endlessBestScore = score;
      improved = true;
    }
    this.save();
    return improved;
  }

  recordChallengeClear(challengeId) {
    if (!this.data.clearedChallenges.includes(challengeId)) {
      this.data.clearedChallenges.push(challengeId);
      this.save();
    }
  }
};
