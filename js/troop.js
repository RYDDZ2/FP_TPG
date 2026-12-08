/**
 * troop.js
 * Individual defender unit with level progression (Lv.1-4), auto-targeting,
 * elemental attacks, and tier-unlocked special abilities.
 */
window.EF = window.EF || {};

window.EF.Troop = class Troop {
  constructor(id, typeId, slotIndex, x, y, level = 1) {
    this.id = id;
    this.typeId = typeId;
    this.slotIndex = slotIndex;
    this.x = x;
    this.y = y;
    this.level = level;
    this.cooldown = 0;
    this.animTimer = 0;
    this.attackAnimTimer = 0;
    this.facing = 1; // 1 right, -1 left
    this.totalSpent = window.EF.CONFIG.TROOPS[typeId].cost;
    this.disruptTimer = 0; // Brief slow from Goblin Archer / Boss Void Blast
    this.mergeFlashTimer = 0;
  }

  getConfig() {
    return window.EF.CONFIG.TROOPS[this.typeId];
  }

  getTierInfo() {
    const cfg = this.getConfig();
    return cfg.tiers[Math.min(cfg.tiers.length - 1, this.level - 1)];
  }

  getStats() {
    const cfg = this.getConfig();
    const lvScale = this.level - 1;
    const mageAoe = this.typeId === 'mage' && this.level >= 2 ? (this.level >= 4 ? 72 : 46) : 0;
    const waterSlow = this.typeId === 'waterMage' && this.level >= 2 ? 0.82 : 0;
    const waterSlowDur = this.typeId === 'waterMage' && this.level >= 2 ? 1.5 : 0;
    return {
      damage: Math.round(cfg.damage * (1 + lvScale * 0.58)),
      attackSpeed: +(cfg.attackSpeed * (1 + lvScale * 0.14)).toFixed(2),
      range: Math.round(cfg.range + lvScale * 22),
      projSpeed: cfg.projSpeed + (this.typeId === 'windRanger' && this.level >= 2 ? 75 : 0),
      element: cfg.element,
      aoeRadius: cfg.aoeRadius ? cfg.aoeRadius + (this.level >= 2 ? 22 : 0) + (this.level >= 4 ? 18 : 0) : mageAoe,
      slowFactor: cfg.slowFactor ? Math.max(0.35, cfg.slowFactor - lvScale * 0.07) : waterSlow,
      slowDuration: cfg.slowDuration ? cfg.slowDuration + lvScale * 0.45 : waterSlowDur,
      chainCount: cfg.chainCount ? cfg.chainCount + lvScale : 0,
      critChance: (this.typeId === 'archer' && this.level >= 3) || (this.typeId === 'thunderMage' && this.level >= 3) ? 0.28 : 0.05
    };
  }

  getSellValue() {
    return Math.round(this.totalSpent * window.EF.CONFIG.SELL_REFUND_RATE);
  }

  update(dt, game) {
    this.animTimer += dt;
    if (this.attackAnimTimer > 0) this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    if (this.disruptTimer > 0) this.disruptTimer = Math.max(0, this.disruptTimer - dt);
    if (this.mergeFlashTimer > 0) this.mergeFlashTimer = Math.max(0, this.mergeFlashTimer - dt);

    const rateMult = this.disruptTimer > 0 ? 0.55 : 1;
    if (this.cooldown > 0) {
      this.cooldown -= dt * rateMult;
    }

    if (this.cooldown <= 0) {
      const stats = this.getStats();
      const targets = this.findTargets(game, stats.range);
      if (targets.length > 0) {
        this.attack(targets, stats, game);
        this.cooldown = 1 / stats.attackSpeed;
        this.attackAnimTimer = 0.22;
      }
    }
  }

  findTargets(game, range) {
    const candidates = game.enemyManager.getEnemiesInRadius(this.x, this.y, range);
    if (candidates.length === 0) return [];
    // Prioritize enemy furthest along path (closest to Kingdom Gate)
    candidates.sort((a, b) => b.progress - a.progress);

    let maxTargets = 1;
    if (this.typeId === 'iceMage' && this.level >= 3) maxTargets = this.level === 4 ? 3 : 2;
    if (this.typeId === 'waterMage' && this.level >= 3) maxTargets = this.level === 4 ? 3 : 2;
    if (this.typeId === 'windRanger' && this.level >= 3) maxTargets = this.level === 4 ? 3 : 2;

    return candidates.slice(0, maxTargets);
  }

  attack(targets, stats, game) {
    const primary = targets[0];
    this.facing = primary.x >= this.x ? 1 : -1;

    // Thunder Mage fires instant chain lightning arc!
    if (this.typeId === 'thunderMage') {
      this.fireChainLightning(primary, stats, game);
      return;
    }

    // Archer multi-arrow at Lv2+ / Lv4
    if (this.typeId === 'archer') {
      const arrowCount = this.level >= 4 ? 3 : (this.level >= 2 ? 2 : 1);
      for (let i = 0; i < arrowCount; i++) {
        const target = targets[0];
        const spreadAngle = (i - (arrowCount - 1) / 2) * 0.14;
        const baseAng = Math.atan2(target.y - this.y, target.x - this.x) + spreadAngle;
        const isCrit = Math.random() < stats.critChance;
        game.spawnProjectile({
          active: true,
          x: this.x,
          y: this.y - 4,
          vx: Math.cos(baseAng) * stats.projSpeed,
          vy: Math.sin(baseAng) * stats.projSpeed,
          speed: stats.projSpeed,
          damage: Math.round(stats.damage * (isCrit ? 1.75 : 1) * (arrowCount > 1 ? 0.8 : 1)),
          element: 'neutral',
          radius: 4,
          source: 'troop',
          isCrit,
          pierce: this.level >= 3 ? 1 : 0,
          targetEnemy: arrowCount === 1 ? target : null
        });
      }
      return;
    }

    // Standard / Multi-target elemental projectile troops
    for (const target of targets) {
      const ang = Math.atan2(target.y - this.y, target.x - this.x);
      const isCrit = Math.random() < stats.critChance;
      game.spawnProjectile({
        active: true,
        x: this.x,
        y: this.y - 4,
        vx: Math.cos(ang) * stats.projSpeed,
        vy: Math.sin(ang) * stats.projSpeed,
        speed: stats.projSpeed,
        damage: Math.round(stats.damage * (isCrit ? 1.65 : 1)),
        element: stats.element,
        radius: (this.typeId === 'cannonKnight' || this.typeId === 'waterMage') ? 8 : 6,
        source: 'troop',
        isCrit,
        aoeRadius: stats.aoeRadius,
        slowFactor: stats.slowFactor,
        slowDuration: stats.slowDuration,
        pushback: (this.typeId === 'cannonKnight' && this.level >= 3) ? 18 : 0,
        burnDamage: (this.typeId === 'mage' && this.level >= 3) ? Math.round(stats.damage * 0.25) : 0,
        burnDuration: (this.typeId === 'mage' && this.level >= 3) ? 2.0 : 0,
        armorBreak: (this.typeId === 'cannonKnight' && this.level >= 4) ? 4 : 0,
        swirlRadiusBonus: (this.typeId === 'windRanger' && this.level >= 2) ? (this.level - 1) * 24 : 0,
        targetEnemy: target,
        masteryBonus: (this.level - 1) * (this.typeId === 'mage' && this.level >= 4 ? 0.22 : (this.typeId === 'windRanger' ? 0.18 : 0.12))
      });
    }
  }

  fireChainLightning(primary, stats, game) {
    const hitSet = new Set();
    let curr = primary;
    let prevX = this.x;
    let prevY = this.y - 6;

    for (let i = 0; i < stats.chainCount && curr; i++) {
      hitSet.add(curr.id);
      game.addLightningArc(prevX, prevY, curr.x, curr.y, '#c084fc');

      const isCrit = Math.random() < stats.critChance;
      const dmg = Math.round(stats.damage * Math.pow(0.82, i) * (isCrit ? 1.7 : 1));
      game.applyHitToEnemy(curr, dmg, 'lightning', isCrit, (this.level - 1) * 0.15);

      prevX = curr.x;
      prevY = curr.y;

      // Find next nearest enemy not yet hit
      const nearby = game.enemyManager.getEnemiesInRadius(curr.x, curr.y, 130);
      curr = nearby.find((e) => !hitSet.has(e.id)) || null;
    }
    game.audio.playSfx('hit');
  }
};
