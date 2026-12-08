/**
 * bossManager.js
 * Controls Chapter Bosses and Malekith (3 phases, Void Blast, Dark Corruption,
 * Summon Minions, Void Shield, Elemental Disruption).
 */
window.EF = window.EF || {};

window.EF.BossManager = class BossManager {
  constructor(game) {
    this.game = game;
    this.activeBosses = []; // [{ enemy, phase, abilityTimer }]
    this.activeBoss = null;
    this.phase = 1;
    this.abilityTimer = 4.0;
    this.disruptionTimer = 0;
    this.corruptionZones = []; // { x, y, radius, timer }
    this.calloutText = '';
    this.calloutTimer = 0;
  }

  reset() {
    this.activeBosses = [];
    this.activeBoss = null;
    this.phase = 1;
    this.abilityTimer = 4.0;
    this.disruptionTimer = 0;
    this.corruptionZones = [];
    this.calloutText = '';
    this.calloutTimer = 0;
    this.game.ui.hideBossHud();
  }

  registerBoss(enemy) {
    if (!this.activeBosses.some((b) => b.enemy === enemy)) {
      this.activeBosses.push({ enemy, phase: 1, abilityTimer: 4.2 });
    }
    this.syncPrimaryBoss();
    this.game.audio.playSfx('boss');
    this.game.audio.playBgm('boss');
    this.setCallout(`${enemy.name} enters the battlefield!`);
    this.updateBossHud();
  }

  syncPrimaryBoss() {
    this.activeBosses = this.activeBosses.filter((b) => b.enemy && b.enemy.alive);
    if (this.activeBosses.length === 0) {
      this.activeBoss = null;
      this.phase = 1;
      return null;
    }
    // Display the boss furthest along the path on the Boss HUD
    let primary = this.activeBosses[0];
    for (const entry of this.activeBosses) {
      if (entry.enemy.progress > primary.enemy.progress) primary = entry;
    }
    this.activeBoss = primary.enemy;
    this.phase = primary.phase;
    return primary;
  }

  updateBossHud() {
    const primary = this.syncPrimaryBoss();
    if (!primary) return;
    const countSuffix = this.activeBosses.length > 1 ? ` (${this.activeBosses.length} Bosses)` : '';
    const phaseLabel = `${primary.phase}${countSuffix}`;
    this.game.ui.showBossHud(primary.enemy, phaseLabel, this.calloutText);
  }

  onBossDefeated(enemy) {
    this.activeBosses = this.activeBosses.filter((b) => b.enemy !== enemy && b.enemy && b.enemy.alive);
    if (this.activeBosses.length === 0) {
      this.activeBoss = null;
      this.disruptionTimer = 0;
      this.corruptionZones = [];
      this.game.ui.hideBossHud();
      this.game.audio.playBgm('battle');
    } else {
      this.updateBossHud();
    }
  }

  onBossEscaped(enemy) {
    this.activeBosses = this.activeBosses.filter((b) => b.enemy !== enemy && b.enemy && b.enemy.alive);
    if (this.activeBosses.length === 0) {
      this.activeBoss = null;
      this.disruptionTimer = 0;
      this.corruptionZones = [];
      this.game.ui.hideBossHud();
      this.game.audio.playBgm('battle');
    } else {
      this.updateBossHud();
    }
  }

  setCallout(text) {
    this.calloutText = text;
    this.calloutTimer = 3.5;
  }

  getElementalDisruptionMultiplier() {
    return this.disruptionTimer > 0 ? 0.68 : 1.0;
  }

  isPointCorrupted(x, y) {
    for (const z of this.corruptionZones) {
      if (Math.hypot(z.x - x, z.y - y) <= z.radius) return true;
    }
    return false;
  }

  update(dt) {
    // Update Dark Corruption ground zones
    for (const z of this.corruptionZones) {
      z.timer -= dt;
    }
    this.corruptionZones = this.corruptionZones.filter((z) => z.timer > 0);

    if (this.disruptionTimer > 0) {
      this.disruptionTimer = Math.max(0, this.disruptionTimer - dt);
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer <= 0) this.calloutText = '';
    }

    if (this.activeBosses.length === 0) return;

    for (const entry of this.activeBosses) {
      const boss = entry.enemy;
      if (!boss || !boss.alive) continue;

      const hpRatio = boss.hp / boss.maxHp;
      const newPhase = hpRatio > 0.66 ? 1 : (hpRatio > 0.33 ? 2 : 3);
      if (newPhase > entry.phase) {
        entry.phase = newPhase;
        this.setCallout(`${boss.name} enters PHASE ${entry.phase}!`);
        this.game.addShake(4, 0.25);
        this.game.spawnParticles(boss.x, boss.y, '#c084fc', 20, 80);
      }

      if (boss.frozenTimer <= 0) {
        entry.abilityTimer -= dt;
        if (entry.abilityTimer <= 0) {
          this.phase = entry.phase;
          this.triggerBossAbility(boss, entry);
        }
      }
    }

    this.updateBossHud();
  }

  triggerBossAbility(boss, entry = null) {
    const activePhase = entry ? entry.phase : this.phase;
    if (boss.bossType === 'malekith') {
      this.triggerMalekithAbility(boss, activePhase);
      const nextCd = activePhase === 1 ? 5.0 : (activePhase === 2 ? 4.2 : 3.6);
      if (entry) entry.abilityTimer = nextCd;
      else this.abilityTimer = nextCd;
      return;
    }

    // Chapter Bosses
    if (entry) entry.abilityTimer = 5.5;
    else this.abilityTimer = 5.5;
    const troops = this.game.troopManager.troops;
    if (boss.bossType === 'chapter1') {
      if (Math.random() < 0.5 && troops.length > 0) {
        const t = troops[Math.floor(Math.random() * troops.length)];
        t.disruptTimer = 2.4;
        this.game.addLightningArc(boss.x, boss.y, t.x, t.y, '#ff6b35');
        this.setCallout('IRON SLAM! A defender is staggered!');
      } else {
        this.game.enemyManager.spawnEnemy('goblin', boss.pathIndex, 1, 1.15, Math.max(0, boss.distance - 42));
        this.game.enemyManager.spawnEnemy('goblin', boss.pathIndex, 1, 1.15, Math.max(0, boss.distance - 74));
        this.setCallout('WAR CRY! Goblin raiders summoned!');
      }
    } else if (boss.bossType === 'chapter2') {
      for (const t of troops) t.disruptTimer = 1.8;
      this.game.enemyManager.spawnEnemy('frostWolf', boss.pathIndex, 1, 1, Math.max(0, boss.distance - 42));
      this.setCallout('BLIZZARD CHILL! Defenders slowed & Frost Wolf summoned!');
    } else if (boss.bossType === 'chapter3') {
      boss.voidShieldHp = 220;
      this.game.enemyManager.spawnEnemy('fireElemental', boss.pathIndex, 1, 1, Math.max(0, boss.distance - 42));
      this.setCallout('MOLTEN SHIELD! Break it with Elemental Reactions!');
    } else if (boss.bossType === 'chapter4') {
      this.game.enemyManager.spawnEnemy('windHarpy', 0, 1, 1.1, Math.max(0, boss.distance - 38));
      this.game.enemyManager.spawnEnemy('electricElemental', boss.pathIndex, 1, 1.1, Math.max(0, boss.distance - 72));
      this.setCallout('TEMPEST SURGE! Sky minions descend!');
    }
  }

  triggerMalekithAbility(boss, activePhase = this.phase) {
    const troops = this.game.troopManager.troops;
    const roll = Math.random();

    if (activePhase === 1) {
      // Phase 1: Void Blast
      if (troops.length > 0) {
        const t = troops[Math.floor(Math.random() * troops.length)];
        t.disruptTimer = 2.6;
        this.game.addLightningArc(boss.x, boss.y, t.x, t.y, '#a855f7');
        this.setCallout('VOID BLAST! Malekith disrupts a defender!');
      } else {
        this.corruptionZones.push({ x: boss.x, y: boss.y, radius: 72, timer: 6 });
        this.setCallout('DARK CORRUPTION! Path tainted by Void Essence!');
      }
    } else if (activePhase === 2) {
      // Phase 2: Summon Minions + Dark Corruption + Void Blast
      if (roll < 0.45) {
        this.game.enemyManager.spawnEnemy('corruptedElemental', boss.pathIndex, 1, 1, Math.max(0, boss.distance - 42));
        this.game.enemyManager.spawnEnemy('voidKnight', 0, 0.85, 1, 0);
        this.setCallout('SUMMON MINIONS! Void Knights emerge!');
      } else if (roll < 0.8) {
        this.corruptionZones.push({ x: boss.x, y: boss.y, radius: 84, timer: 7 });
        this.setCallout('DARK CORRUPTION! Enemies surge across tainted ground!');
      } else if (troops.length > 0) {
        const t = troops[Math.floor(Math.random() * troops.length)];
        t.disruptTimer = 3.0;
        this.game.addLightningArc(boss.x, boss.y, t.x, t.y, '#f472b6');
        this.setCallout('VOID BLAST! Defender slowed!');
      }
    } else {
      // Phase 3: Void Shield + Elemental Disruption + Summons
      if (roll < 0.35 && boss.voidShieldHp <= 0) {
        boss.voidShieldHp = 380;
        this.setCallout('VOID SHIELD! Shatter Malekith’s barrier with Reactions!');
      } else if (roll < 0.68) {
        this.disruptionTimer = 4.2;
        this.setCallout('ELEMENTAL DISRUPTION! Reaction power briefly weakened!');
      } else {
        this.game.enemyManager.spawnEnemy('corruptedElemental', boss.pathIndex, 1, 1.1, Math.max(0, boss.distance - 42));
        if (troops.length > 0) {
          const t = troops[Math.floor(Math.random() * troops.length)];
          t.disruptTimer = 2.8;
          this.game.addLightningArc(boss.x, boss.y, t.x, t.y, '#f472b6');
        }
        this.setCallout('ABYSSAL CONVERGENCE! Void Blast & Minions!');
      }
    }
  }
};
