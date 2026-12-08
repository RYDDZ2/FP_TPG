/**
 * troopManager.js
 * Manages designated placement slots, troop deployment, selection,
 * troop merging (Lv.1+Lv.1 -> Lv.2 etc.), and selling.
 */
window.EF = window.EF || {};

window.EF.TroopManager = class TroopManager {
  constructor(game) {
    this.game = game;
    this.slots = [];
    this.troops = [];
    this.nextTroopId = 1;
    this.pendingShopType = null;
    this.selectedTroop = null;
    this.mergeSourceTroop = null;
    this.maxTroopsLimit = null; // Challenge mode override
  }

  reset(rawSlots, maxTroopsLimit = null) {
    this.slots = (rawSlots || []).map(([x, y], index) => ({
      index,
      x,
      y,
      troop: null
    }));
    this.troops = [];
    this.nextTroopId = 1;
    this.pendingShopType = null;
    this.selectedTroop = null;
    this.mergeSourceTroop = null;
    this.maxTroopsLimit = maxTroopsLimit;
  }

  setPendingShopType(typeId) {
    if (this.pendingShopType === typeId) {
      this.pendingShopType = null;
    } else {
      this.pendingShopType = typeId;
      this.selectedTroop = null;
      this.mergeSourceTroop = null;
    }
    this.game.ui.refreshShopSelection();
    this.game.ui.hideTroopInspector();
  }

  clearSelection() {
    this.pendingShopType = null;
    this.selectedTroop = null;
    this.mergeSourceTroop = null;
    this.game.ui.refreshShopSelection();
    this.game.ui.hideTroopInspector();
  }

  findSlotAt(x, y, radius = 26) {
    let best = null;
    let bestDist = radius;
    for (const slot of this.slots) {
      const d = Math.hypot(slot.x - x, slot.y - y);
      if (d <= bestDist) {
        bestDist = d;
        best = slot;
      }
    }
    return best;
  }

  handleCanvasClick(x, y) {
    const slot = this.findSlotAt(x, y, 28);
    if (!slot) {
      // Clicked open battlefield: if inspector/merge was open, keep or close inspector; let launcher fire
      if (this.mergeSourceTroop) {
        this.mergeSourceTroop = null;
        this.game.ui.updateTroopInspector(this.selectedTroop);
        return true;
      }
      return false;
    }

    // 1. If in Merge Mode and clicked another slot with a valid matching troop -> MERGE!
    if (this.mergeSourceTroop && slot.troop && slot.troop !== this.mergeSourceTroop) {
      if (this.canMerge(this.mergeSourceTroop, slot.troop)) {
        this.mergeTroops(this.mergeSourceTroop, slot.troop);
        return true;
      }
    }

    // 2. If buying/placing a troop from shop on an empty slot
    if (this.pendingShopType && !slot.troop) {
      this.placeTroop(this.pendingShopType, slot);
      return true;
    }

    // 3. Clicking an occupied slot selects that troop
    if (slot.troop) {
      this.pendingShopType = null;
      this.mergeSourceTroop = null;
      this.selectedTroop = slot.troop;
      this.game.ui.refreshShopSelection();
      this.game.ui.updateTroopInspector(slot.troop);
      this.game.audio.playSfx('click');
      return true;
    }

    return false;
  }

  placeTroop(typeId, slot) {
    const cfg = window.EF.CONFIG.TROOPS[typeId];
    if (!cfg || slot.troop) return false;

    if (this.maxTroopsLimit !== null && this.troops.length >= this.maxTroopsLimit) {
      this.game.ui.showToast(`Challenge Limit: Max ${this.maxTroopsLimit} active troops!`);
      return false;
    }

    if (!this.game.economy.spendGold(cfg.cost)) {
      this.game.ui.showToast(`Need ${cfg.cost} Gold to summon ${cfg.tiers[0].name}!`);
      return false;
    }

    const troop = new window.EF.Troop(this.nextTroopId++, typeId, slot.index, slot.x, slot.y, 1);
    slot.troop = troop;
    this.troops.push(troop);

    this.game.spawnParticles(slot.x, slot.y, '#ffd866', 12, 48);
    this.game.audio.playSfx('place');
    this.pendingShopType = null;
    this.selectedTroop = troop;
    this.game.ui.refreshShopSelection();
    this.game.ui.updateTroopInspector(troop);

    this.game.onTroopPlaced(troop);
    return true;
  }

  canMerge(troopA, troopB) {
    if (!troopA || !troopB || troopA === troopB) return false;
    return (
      troopA.typeId === troopB.typeId &&
      troopA.level === troopB.level &&
      troopA.level < window.EF.CONFIG.MAX_TROOP_LEVEL
    );
  }

  getMergeCandidates(troop) {
    if (!troop || troop.level >= window.EF.CONFIG.MAX_TROOP_LEVEL) return [];
    return this.troops.filter((t) => this.canMerge(troop, t));
  }

  startMergeMode(troop) {
    const candidates = this.getMergeCandidates(troop);
    if (candidates.length === 0) {
      this.game.ui.showToast('No matching same-level troop available to merge!');
      return;
    }
    // If exactly 1 partner or user clicks Merge directly, either highlight or if only 1 partner merge?
    // Let's enter merge mode so user sees the glowing partner, OR if already in merge mode auto-merge!
    if (this.mergeSourceTroop === troop && candidates.length > 0) {
      this.mergeTroops(troop, candidates[0]);
      return;
    }
    this.mergeSourceTroop = troop;
    this.game.ui.updateTroopInspector(troop);
  }

  mergeTroops(keeper, consumed) {
    if (!this.canMerge(keeper, consumed)) return false;

    keeper.level += 1;
    keeper.totalSpent += consumed.totalSpent;
    keeper.mergeFlashTimer = 0.6;

    // Remove consumed troop from slot and list
    const consumedSlot = this.slots[consumed.slotIndex];
    if (consumedSlot) consumedSlot.troop = null;
    this.troops = this.troops.filter((t) => t !== consumed);

    const tier = keeper.getTierInfo();
    this.game.addFloatingText(keeper.x, keeper.y - 18, `EVOLVED: ${tier.name}!`, '#ffd866');
    this.game.spawnParticles(keeper.x, keeper.y, '#ffd866', 20, 72);
    this.game.addRingEffect(keeper.x, keeper.y, 26, '#ffd866');
    this.game.audio.playSfx('merge');

    this.mergeSourceTroop = null;
    this.selectedTroop = keeper;
    this.game.ui.updateTroopInspector(keeper);
    this.game.onTroopMerged(keeper);
    return true;
  }

  sellTroop(troop) {
    if (!troop) return;
    const refund = troop.getSellValue();
    this.game.economy.addGold(refund);
    const slot = this.slots[troop.slotIndex];
    if (slot) slot.troop = null;
    this.troops = this.troops.filter((t) => t !== troop);
    this.selectedTroop = null;
    this.mergeSourceTroop = null;
    this.game.addFloatingText(troop.x, troop.y - 12, `+${refund}g`, '#ffd866');
    this.game.audio.playSfx('gold');
    this.game.ui.hideTroopInspector();
  }

  update(dt) {
    for (const troop of this.troops) {
      troop.update(dt, this.game);
    }
  }
};
