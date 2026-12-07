/**
 * enemyManager.js
 * Spawns enemies onto multiple paths, maintains Zuma chain spacing per lane,
 * processes damage, armor, Void Shield, revives, and kingdom breaches.
 */
window.EF = window.EF || {};

window.EF.EnemyManager = class EnemyManager {
  constructor(game) {
    this.game = game;
    this.enemies = [];
    this.nextId = 1;
  }

  reset() {
    this.enemies = [];
    this.nextId = 1;
  }

  spawnEnemy(typeId, pathIndex = 0, hpMult = 1, speedMult = 1, startDist = 0) {
    const safePath = pathIndex % Math.max(1, this.game.pathManager.getPathCount());
    const enemy = new window.EF.Enemy(this.nextId++, typeId, safePath, hpMult, speedMult);
    enemy.distance = startDist;

    // Ensure newly spawned portal enemies don't overlap the tail of their lane chain.
    // Mid-lane summons (startDist > 0, e.g. boss summons) stay near startDist.
    if (startDist <= 0) {
      const laneEnemies = this.enemies.filter((e) => e.alive && e.pathIndex === safePath);
      if (laneEnemies.length > 0) {
        let minDist = Infinity;
        for (const other of laneEnemies) {
          if (other.distance < minDist) minDist = other.distance;
        }
        const spacing = window.EF.CONFIG.ENEMY_CHAIN_SPACING;
        if (enemy.distance > minDist - spacing) {
          enemy.distance = minDist - spacing;
        }
      }
    }

    const pos = this.game.pathManager.sampleAtDistance(safePath, Math.max(0, enemy.distance));
    enemy.x = pos.x;
    enemy.y = pos.y;
    enemy.angle = pos.angle;
    enemy.progress = pos.progress;

    this.enemies.push(enemy);
    this.game.save.discoverEnemy(typeId);

    if (enemy.isBoss) {
      this.game.bossManager.registerBoss(enemy);
    }
    return enemy;
  }

  damageEnemy(enemy, rawDamage, sourceType = 'neutral', showNumber = true) {
    if (!enemy || !enemy.alive) return 0;

    let dmg = rawDamage;
    const isReaction = ['freeze', 'melt', 'swirl', 'overload', 'electroCharged'].includes(sourceType);

    // Flat armor applies to non-reaction hits
    if (!isReaction && enemy.armor > 0) {
      dmg = Math.max(2, dmg - enemy.armor);
    }

    // Percentage damage reduction (Void Beast / Corrupted Elemental)
    if (!isReaction && enemy.dmgReduction > 0) {
      dmg = Math.max(2, Math.round(dmg * (1 - enemy.dmgReduction)));
    }

    // Boss Void Shield absorbs raw damage first (reactions deal 2x shield break!)
    if (enemy.voidShieldHp > 0) {
      const shieldDmg = isReaction ? dmg * 2 : dmg;
      if (enemy.voidShieldHp >= shieldDmg) {
        enemy.voidShieldHp -= shieldDmg;
        if (showNumber) this.game.addFloatingText(enemy.x, enemy.y - 14, `SHIELD`, '#d8b4fe');
        return 0;
      } else {
        const overflow = shieldDmg - enemy.voidShieldHp;
        enemy.voidShieldHp = 0;
        dmg = Math.max(1, Math.round(isReaction ? overflow / 2 : overflow));
        this.game.addFloatingText(enemy.x, enemy.y - 16, 'SHIELD BROKEN!', '#f472b6');
      }
    }

    dmg = Math.max(1, Math.round(dmg));
    enemy.hp -= dmg;
    enemy.hitFlashTimer = 0.1;

    if (showNumber && this.game.save.data.settings.showDamageNumbers) {
      const color = isReaction ? '#ffd866' : '#ffffff';
      this.game.addFloatingText(enemy.x + (Math.random() * 10 - 5), enemy.y - 10, `-${dmg}`, color);
    }

    if (enemy.hp <= 0) {
      // Skeleton Warrior revive check (prevented if slain by Melt or Overload)
      if (enemy.reviveChance > 0 && !enemy.revivedOnce && sourceType !== 'melt' && sourceType !== 'overload') {
        if (Math.random() < enemy.reviveChance) {
          enemy.revivedOnce = true;
          enemy.hp = Math.round(enemy.maxHp * 0.45);
          this.game.addFloatingText(enemy.x, enemy.y - 16, 'REVIVED!', '#72efdd');
          this.game.spawnParticles(enemy.x, enemy.y, '#e5e0d5', 10, 45);
          return dmg;
        }
      }
      this.killEnemy(enemy);
    }
    return dmg;
  }

  killEnemy(enemy) {
    if (!enemy.alive) return;
    enemy.alive = false;
    this.game.economy.addGold(enemy.gold);
    this.game.addScore(enemy.gold * 10);
    this.game.save.data.totalKills++;
    this.game.stats.kills++;

    this.game.addFloatingText(enemy.x, enemy.y - 14, `+${enemy.gold}g`, '#ffd866');
    this.game.spawnParticles(enemy.x, enemy.y, enemy.isBoss ? '#f472b6' : '#e05a6d', enemy.isBoss ? 28 : 10, 65);
    this.game.audio.playSfx('gold');

    if (enemy.isBoss) {
      this.game.bossManager.onBossDefeated(enemy);
    }
    this.game.achievements.onEnemyKilled(enemy);
  }

  pushbackEnemy(enemy, amount) {
    if (!enemy || !enemy.alive) return;
    enemy.distance = Math.max(0, enemy.distance - amount);
  }

  getEnemiesInRadius(x, y, radius, excludeEnemy = null) {
    const res = [];
    for (const e of this.enemies) {
      if (!e.alive || e.distance < 0 || e === excludeEnemy) continue;
      if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
        res.push(e);
      }
    }
    return res;
  }

  update(dt) {
    const pathCount = Math.max(1, this.game.pathManager.getPathCount());
    const lanes = Array.from({ length: pathCount }, () => []);

    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.updateTimers(dt, this.game);
      if (!enemy.alive) continue;

      const corrBoost = this.game.bossManager.isPointCorrupted(enemy.x, enemy.y) ? 1.3 : 1.0;
      const spd = enemy.getEffectiveSpeed(corrBoost);
      enemy.distance += spd * dt;
      lanes[enemy.pathIndex % pathCount].push(enemy);
    }

    // Enforce Zuma chain spacing per lane (front-to-back)
    const minSpacing = window.EF.CONFIG.ENEMY_CHAIN_SPACING;
    for (let p = 0; p < lanes.length; p++) {
      const lane = lanes[p];
      lane.sort((a, b) => b.distance - a.distance);
      for (let i = 1; i < lane.length; i++) {
        const ahead = lane[i - 1];
        const behind = lane[i];
        const reqGap = Math.max(minSpacing, ahead.radius + behind.radius - 1);
        if (ahead.distance - behind.distance < reqGap) {
          behind.distance = behind.distance > 0
            ? Math.max(0, ahead.distance - reqGap)
            : ahead.distance - reqGap;
        }
      }

      const pathLen = this.game.pathManager.getPathLength(p);
      for (const e of lane) {
        if (e.distance >= pathLen) {
          e.alive = false;
          if (e.isBoss) this.game.bossManager.onBossEscaped(e);
          this.game.damageKingdom(e.livesCost);
          continue;
        }
        if (e.distance >= 0) {
          const sample = this.game.pathManager.sampleAtDistance(p, e.distance);
          e.x = sample.x;
          e.y = sample.y;
          e.angle = sample.angle;
          e.progress = sample.progress;
        }
      }
    }

    // Prune dead enemies
    this.enemies = this.enemies.filter((e) => e.alive);
  }
};
