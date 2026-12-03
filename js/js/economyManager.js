/**
 * economyManager.js
 * Tracks Gold during battle and handles purchases/rewards.
 */
window.EF = window.EF || {};

window.EF.EconomyManager = class EconomyManager {
  constructor(game) {
    this.game = game;
    this.gold = 0;
    this.totalEarned = 0;
  }

  reset(startGold = 180) {
    this.gold = startGold;
    this.totalEarned = startGold;
  }

  addGold(amount) {
    if (amount <= 0) return;
    this.gold += amount;
    this.totalEarned += amount;
  }

  canAfford(cost) {
    return this.gold >= cost;
  }

  spendGold(cost) {
    if (this.gold < cost) return false;
    this.gold -= cost;
    return true;
  }
};
