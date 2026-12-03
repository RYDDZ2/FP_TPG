/**
 * stageManager.js
 * Resolves chapters, stages, stage unlocking order, and star ratings.
 */
window.EF = window.EF || {};

window.EF.StageManager = class StageManager {
  constructor(saveManager) {
    this.save = saveManager;
    this.flatStages = [];
    for (const ch of window.EF.CONFIG.CHAPTERS) {
      for (const st of ch.stages) {
        this.flatStages.push({ chapter: ch, stage: st });
      }
    }
  }

  getStageEntry(stageId) {
    return this.flatStages.find((entry) => entry.stage.id === stageId) || this.flatStages[0];
  }

  getNextStageId(currentStageId) {
    const idx = this.flatStages.findIndex((e) => e.stage.id === currentStageId);
    if (idx === -1 || idx + 1 >= this.flatStages.length) return null;
    const next = this.flatStages[idx + 1];
    if (next.chapter.isSecret) return null;
    return next.stage.id;
  }

  calculateStars(hp, maxHp) {
    const ratio = maxHp > 0 ? hp / maxHp : 0;
    if (ratio >= 0.9) return 3;
    if (ratio >= 0.5) return 2;
    return 1;
  }

  unlockNextAfterVictory(stageId) {
    const nextId = this.getNextStageId(stageId);
    if (nextId) {
      this.save.unlockStage(nextId);
    }
  }
};
