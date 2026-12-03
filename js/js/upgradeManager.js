/**
 * upgradeManager.js
 * Handles Primal Launcher upgrades purchased with Gold.
 */
window.EF = window.EF || {};

window.EF.UpgradeManager = class UpgradeManager {
  constructor(game) {
    this.game = game;
    this.levels = {};
    this.totalUpgradesBought = 0;
    this.reset();
  }

  reset() {
    this.levels = {
      damage: 0,
      fireRate: 0,
      projectileSpeed: 0,
      elementalMastery: 0,
      multiShot: 0,
      critChance: 0
    };
    this.totalUpgradesBought = 0;
  }

  getLevel(id) {
    return this.levels[id] || 0;
  }

  getCost(id) {
    const cfg = window.EF.CONFIG.LAUNCHER_UPGRADES[id];
    const lv = this.getLevel(id);
    if (!cfg || lv >= cfg.maxLevel) return Infinity;
    return Math.round(cfg.baseCost * Math.pow(cfg.costMult, lv));
  }

  purchase(id) {
    const cfg = window.EF.CONFIG.LAUNCHER_UPGRADES[id];
    const lv = this.getLevel(id);
    if (!cfg || lv >= cfg.maxLevel) return false;

    const cost = this.getCost(id);
    if (!this.game.economy.spendGold(cost)) {
      this.game.ui.showToast(`Need ${cost} Gold to upgrade ${cfg.name}!`);
      return false;
    }

    this.levels[id] = lv + 1;
    this.totalUpgradesBought++;
    this.game.audio.playSfx('upgrade');
    this.game.ui.showToast(`${cfg.name} upgraded to Lv.${this.levels[id]}!`);
    this.game.achievements.onLauncherUpgraded(this.totalUpgradesBought);
    return true;
  }
};
