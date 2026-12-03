/**
 * achievementManager.js
 * Tracks and awards Bartle-aligned achievements (Achiever, Explorer, Socializer, Killer).
 */
window.EF = window.EF || {};

window.EF.AchievementManager = class AchievementManager {
  constructor(saveManager, uiManager, audioManager) {
    this.save = saveManager;
    this.ui = uiManager;
    this.audio = audioManager;
  }

  unlock(id) {
    if (this.save.data.achievements.includes(id)) return false;
    const def = window.EF.CONFIG.ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return false;

    this.save.data.achievements.push(id);
    this.save.data.essence += def.reward;
    this.save.save();

    this.audio.playSfx('merge');
    this.ui.showToast(`Achievement unlocked: ${def.title} (+${def.reward} Essence)`);
    return true;
  }

  onStageVictory(stageId) {
    this.unlock('first_blood');
    if (this.save.getTotalStars() >= 15) {
      this.unlock('star_collector');
    }
    if (this.save.isStageUnlocked('S-1')) {
      this.unlock('secret_sanctum');
    }
    if (stageId === '5-3') {
      this.unlock('slay_malekith');
    }
  }

  onTroopMerged(troop, troops) {
    this.unlock('first_merge');
    if (troop.level >= 4) {
      this.unlock('max_troop');
    }
    this.checkSquadSynergy(troops);
  }

  onTroopPlaced(troops) {
    this.checkSquadSynergy(troops);
  }

  checkSquadSynergy(troops) {
    const uniqueTypes = new Set(troops.map((t) => t.typeId));
    if (uniqueTypes.size >= 4) {
      this.unlock('squad_synergy');
    }
  }

  onLauncherUpgraded(totalUpgradesBought) {
    if (totalUpgradesBought >= 5) {
      this.unlock('forge_master');
    }
  }

  onReactionDiscovered(reactionId) {
    const map = {
      freeze: 'reaction_freeze',
      melt: 'reaction_melt',
      swirl: 'reaction_swirl',
      overload: 'reaction_overload',
      electroCharged: 'reaction_electro'
    };
    if (map[reactionId]) this.unlock(map[reactionId]);
    if (this.save.data.discoveredReactions.length >= 5) {
      this.unlock('all_reactions');
    }
    if (this.save.isStageUnlocked('S-1')) {
      this.unlock('secret_sanctum');
    }
  }

  onEnemyKilled(enemy) {
    if (this.save.data.totalKills >= 100) {
      this.unlock('slay_100');
    }
    if (enemy.id && enemy.typeId === 'malekith') {
      this.unlock('slay_malekith');
    }
  }

  onEndlessWave(wave) {
    if (wave >= 10) {
      this.unlock('endless_wave_10');
    }
  }

  onChallengeCleared() {
    this.unlock('challenge_one');
  }

  onPrologueRead() {
    this.unlock('prologue_reader');
  }

  onShareCopied() {
    this.unlock('share_commander');
  }
};
