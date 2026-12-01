/**
 * elementalSystem.js
 * Modular elemental status management, immunity checks, and reaction lookup.
 */
window.EF = window.EF || {};

window.EF.ElementalSystem = class ElementalSystem {
  constructor() {
    this.reactionTable = new Map();
    this.registerReaction('ice', 'water', 'freeze');
    this.registerReaction('ice', 'fire', 'melt');
    this.registerReaction('fire', 'lightning', 'overload');
    this.registerReaction('water', 'lightning', 'electroCharged');
  }

  registerReaction(elA, elB, reactionId) {
    const key = this.pairKey(elA, elB);
    this.reactionTable.set(key, reactionId);
  }

  pairKey(a, b) {
    return a < b ? `${a}+${b}` : `${b}+${a}`;
  }

  isImmune(enemy, element) {
    if (!element || element === 'neutral') return false;
    return enemy.element === element;
  }

  getReaction(existingEl, incomingEl) {
    if (!existingEl || !incomingEl) return null;
    if (existingEl === 'neutral' || incomingEl === 'neutral') return null;
    if (existingEl === incomingEl) return null;

    if (incomingEl === 'wind' && existingEl !== 'wind') {
      return 'swirl';
    }
    if (existingEl === 'wind' && incomingEl !== 'wind') {
      return 'swirl';
    }
    return this.reactionTable.get(this.pairKey(existingEl, incomingEl)) || null;
  }

  /**
   * Applies incoming element to enemy, returning { reactionId, consumedStatus, appliedElement }.
   */
  applyElement(enemy, incomingEl, sourcePower = 20) {
    if (!incomingEl || incomingEl === 'neutral') {
      return { reactionId: null, appliedElement: null };
    }

    // Check against innate enemy element OR currently attached status
    const activeEl = enemy.statusElement || enemy.element;
    const reactionId = this.getReaction(activeEl, incomingEl);

    if (reactionId) {
      // Avoid immediate re-trigger loops on the exact same reaction within 0.25s
      if (enemy.reactionCooldowns[reactionId] && enemy.reactionCooldowns[reactionId] > 0) {
        return { reactionId: null, appliedElement: null };
      }
      enemy.reactionCooldowns[reactionId] = 0.28;

      // Consume attached status (except Electro-Charged keeps a water/lightning aura briefly)
      const prevEl = enemy.statusElement || enemy.element;
      if (reactionId !== 'electroCharged') {
        enemy.statusElement = null;
        enemy.statusTimer = 0;
      } else {
        enemy.statusElement = 'water';
        enemy.statusTimer = 2.5;
      }

      return { reactionId, sourceElement: prevEl, incomingElement: incomingEl };
    }

    // Wind alone doesn't linger as a status if enemy has no element
    if (incomingEl === 'wind') {
      return { reactionId: null, appliedElement: null };
    }

    // Apply/refresh elemental status on enemy
    const elCfg = window.EF.CONFIG.ELEMENTS[incomingEl];
    enemy.statusElement = incomingEl;
    enemy.statusTimer = elCfg ? elCfg.statusDuration : 5.0;
    enemy.statusPower = sourcePower;
    return { reactionId: null, appliedElement: incomingEl };
  }
};
