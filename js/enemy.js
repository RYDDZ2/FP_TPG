/**
 * enemy.js
 * Enemy entity with path distance tracking, elemental status, Freeze/Slow/Electro-Charged
 * states, armor/damage reduction, and special abilities.
 */
window.EF = window.EF || {};

window.EF.Enemy = class Enemy {
  constructor(id, typeId, pathIndex, hpMult = 1, speedMult = 1) {
    const cfg = window.EF.CONFIG.ENEMIES[typeId];
    this.id = id;
    this.typeId = typeId;
    this.name = cfg.name;
    this.isBoss = !!cfg.isBoss;
    this.bossType = cfg.bossType || null;
    this.element = cfg.element || null;
    this.radius = cfg.radius || 8;
    this.armor = cfg.armor || 0;
    this.dmgReduction = cfg.dmgReduction || 0;
    this.reviveChance = cfg.reviveChance || 0;
    this.revivedOnce = false;

    this.maxHp = Math.round(cfg.hp * hpMult);
    this.hp = this.maxHp;
    this.baseSpeed = cfg.speed * speedMult;
    this.gold = cfg.gold;
    this.livesCost = cfg.livesCost || 1;

    this.pathIndex = pathIndex;
    this.distance = 0;
    this.progress = 0;
    this.x = 0;
    this.y = 0;
    this.angle = 0;
    this.alive = true;

    // Status & crowd control
    this.statusElement = null;
    this.statusTimer = 0;
    this.statusPower = 0;
    this.frozenTimer = 0;
    this.slowFactor = 1;
    this.slowTimer = 0;
    this.reactionCooldowns = {};
    this.hitFlashTimer = 0;

    // Electro-Charged DoT
    this.electroTimer = 0;
    this.electroTickInterval = 0.7;
    this.electroTickAccum = 0;
    this.electroDamage = 0;

    // Ignite Burn DoT (Flame Archmage Lv.3+)
    this.burnTimer = 0;
    this.burnTickAccum = 0;
    this.burnDamage = 0;

    // Special abilities
    this.abilityTimer = 3.5 + Math.random() * 2;
    this.voidShieldHp = 0;
    this.animTimer = Math.random() * 2;
  }

  applyFreeze(duration) {
    this.frozenTimer = Math.max(this.frozenTimer, duration);
  }

  applySlow(factor, duration) {
    if (factor < this.slowFactor || this.slowTimer <= 0) {
      this.slowFactor = factor;
    }
    this.slowTimer = Math.max(this.slowTimer, duration);
  }

  applyElectroCharged(duration, tickInterval, tickDmg) {
    this.electroTimer = Math.max(this.electroTimer, duration);
    this.electroTickInterval = tickInterval;
    this.electroDamage = Math.max(this.electroDamage, tickDmg);
  }

  applyBurn(duration, tickDmg) {
    this.burnTimer = Math.max(this.burnTimer, duration);
    this.burnDamage = Math.max(this.burnDamage, tickDmg);
  }

  getEffectiveSpeed(corruptionSpeedBoost = 1) {
    if (this.frozenTimer > 0) return 0;
    const slow = this.slowTimer > 0 ? this.slowFactor : 1;
    return this.baseSpeed * slow * corruptionSpeedBoost;
  }

  updateTimers(dt, game) {
    this.animTimer += dt;
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.frozenTimer > 0) this.frozenTimer = Math.max(0, this.frozenTimer - dt);
    if (this.slowTimer > 0) {
      this.slowTimer = Math.max(0, this.slowTimer - dt);
      if (this.slowTimer <= 0) this.slowFactor = 1;
    }
    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      if (this.statusTimer <= 0) {
        this.statusElement = null;
        this.statusTimer = 0;
      }
    }

    for (const k of Object.keys(this.reactionCooldowns)) {
      if (this.reactionCooldowns[k] > 0) {
        this.reactionCooldowns[k] = Math.max(0, this.reactionCooldowns[k] - dt);
      }
    }

    // Electro-Charged periodic shock
    if (this.electroTimer > 0) {
      this.electroTimer -= dt;
      this.electroTickAccum += dt;
      if (this.electroTickAccum >= this.electroTickInterval) {
        this.electroTickAccum -= this.electroTickInterval;
        game.enemyManager.damageEnemy(this, this.electroDamage, 'electroCharged', false);
        game.spawnParticles(this.x, this.y, '#c084fc', 4, 35);
      }
    }

    // Ignite burn DoT
    if (this.burnTimer > 0 && this.alive) {
      this.burnTimer -= dt;
      this.burnTickAccum += dt;
      if (this.burnTickAccum >= 0.5) {
        this.burnTickAccum -= 0.5;
        game.enemyManager.damageEnemy(this, this.burnDamage, 'fire', false);
        game.spawnParticles(this.x, this.y, '#ff6b35', 3, 25);
      }
    }

    // Lava Beast slow regen if not chilled
    if (this.typeId === 'lavaBeast' && this.slowTimer <= 0 && this.frozenTimer <= 0 && this.hp < this.maxHp) {
      this.hp = Math.min(this.maxHp, this.hp + 6 * dt);
    }

    // Goblin Archer / Void Knight special abilities
    if (!this.isBoss && this.frozenTimer <= 0) {
      this.abilityTimer -= dt;
      if (this.abilityTimer <= 0) {
        if (this.typeId === 'goblinArcher') {
          this.abilityTimer = 5.5;
          const nearbyTroop = game.troopManager.troops.find((t) => Math.hypot(t.x - this.x, t.y - this.y) < 115);
          if (nearbyTroop) {
            nearbyTroop.disruptTimer = 1.6;
            game.addLightningArc(this.x, this.y, nearbyTroop.x, nearbyTroop.y, '#ff6b6b');
          }
        } else if (this.typeId === 'voidKnight') {
          this.abilityTimer = 6.0;
          this.distance += 14;
          game.spawnParticles(this.x, this.y, '#a855f7', 6, 40);
        }
      }
    }
  }
};
