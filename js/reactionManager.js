/**
 * reactionManager.js
 * Executes the 5 elemental reactions (Freeze, Melt, Swirl, Overload, Electro-Charged)
 * with visual effects, audio, mastery scaling, and discovery tracking.
 */
window.EF = window.EF || {};

window.EF.ReactionManager = class ReactionManager {
  constructor(game) {
    this.game = game;
  }

  execute(reactionId, target, baseDamage, masteryBonus = 0, meta = {}, depth = 0) {
    const cfg = window.EF.CONFIG.REACTIONS[reactionId];
    if (!cfg || !target || !target.alive) return;

    // Boss Elemental Disruption check (Malekith phase 3)
    const disruptionMult = this.game.bossManager.getElementalDisruptionMultiplier();
    const masteryMult = (1 + masteryBonus) * disruptionMult;

    // Track discovery for Explorer Bartle system
    const newlyDiscovered = this.game.save.discoverReaction(reactionId);
    if (newlyDiscovered) {
      this.game.ui.showToast(`New reaction discovered: ${cfg.name.charAt(0) + cfg.name.slice(1).toLowerCase()}`);
      this.game.achievements.onReactionDiscovered(reactionId);
    }

    this.game.stats.reactionsTriggered++;
    this.game.onReactionTriggered(reactionId);

    switch (reactionId) {
      case 'freeze': {
        const dur = cfg.duration * (1 + masteryBonus * 0.5);
        target.applyFreeze(dur);
        const dmg = Math.round(cfg.damageBonus * masteryMult);
        this.game.enemyManager.damageEnemy(target, dmg, 'freeze', true);
        this.game.addFloatingText(target.x, target.y - 16, 'FREEZE!', cfg.color);
        this.game.spawnParticles(target.x, target.y, '#9bf6ff', 12, 55);
        this.game.audio.playSfx('freeze');
        break;
      }

      case 'melt': {
        const burst = Math.round((baseDamage * cfg.damageMultiplier + cfg.damageBonus) * masteryMult);
        this.game.enemyManager.damageEnemy(target, burst, 'melt', true);
        this.game.addFloatingText(target.x, target.y - 18, `MELT! -${burst}`, cfg.color);
        this.game.spawnParticles(target.x, target.y, '#ff9f1c', 16, 75);
        this.game.spawnParticles(target.x, target.y, '#7ee8fa', 8, 55);
        this.game.addShake(3, 0.14);
        this.game.audio.playSfx('melt');
        break;
      }

      case 'swirl': {
        const spreadEl = (meta.sourceElement && meta.sourceElement !== 'wind')
          ? meta.sourceElement
          : (meta.incomingElement !== 'wind' ? meta.incomingElement : 'fire');
        const dmg = Math.round(cfg.damageBonus * masteryMult);
        const swirlRadius = cfg.radius + (meta.swirlRadiusBonus || 0);
        this.game.enemyManager.damageEnemy(target, dmg, 'swirl', true);
        this.game.addFloatingText(target.x, target.y - 16, `SWIRL (${spreadEl.toUpperCase()})!`, cfg.color);
        this.game.spawnParticles(target.x, target.y, '#6ef3a5', 14, 70);
        this.game.addRingEffect(target.x, target.y, swirlRadius, cfg.color);
        this.game.audio.playSfx('swirl');

        // Spread element to nearby enemies (recursion depth capped at 1)
        const nearby = this.game.enemyManager.getEnemiesInRadius(target.x, target.y, swirlRadius, target);
        let spreadCount = 0;
        for (const other of nearby) {
          if (spreadCount >= cfg.maxTargets) break;
          spreadCount++;
          if (!this.game.elementalSystem.isImmune(other, 'wind')) {
            this.game.enemyManager.damageEnemy(other, Math.round(dmg * 0.75), 'wind', false);
          }
          if (depth < 1 && other.alive) {
            const res = this.game.elementalSystem.applyElement(other, spreadEl, baseDamage);
            if (res.reactionId) {
              this.execute(res.reactionId, other, baseDamage * 0.85, masteryBonus, res, depth + 1);
            }
          }
        }
        break;
      }

      case 'overload': {
        const boomDmg = Math.round((cfg.damageBonus + baseDamage * 0.9) * masteryMult);
        this.game.addFloatingText(target.x, target.y - 18, `OVERLOAD! -${boomDmg}`, cfg.color);
        this.game.spawnParticles(target.x, target.y, '#ff595e', 18, 95);
        this.game.spawnParticles(target.x, target.y, '#fde047', 10, 80);
        this.game.addRingEffect(target.x, target.y, cfg.radius, '#ff7b00');
        this.game.addShake(4, 0.2);
        this.game.audio.playSfx('overload');

        const hitTargets = this.game.enemyManager.getEnemiesInRadius(target.x, target.y, cfg.radius);
        for (const e of hitTargets) {
          this.game.enemyManager.damageEnemy(e, boomDmg, 'overload', e === target);
          this.game.enemyManager.pushbackEnemy(e, cfg.pushback);
        }
        break;
      }

      case 'electroCharged': {
        const tickDmg = Math.round(cfg.tickDamage * masteryMult);
        target.applyElectroCharged(cfg.duration, cfg.tickInterval, tickDmg);
        this.game.enemyManager.damageEnemy(target, tickDmg, 'electroCharged', true);
        this.game.addFloatingText(target.x, target.y - 16, 'ELECTRO-CHARGED!', cfg.color);
        this.game.spawnParticles(target.x, target.y, '#c084fc', 12, 65);
        this.game.audio.playSfx('electroCharged');

        // Arc immediate lightning to nearby enemies (prioritizing water-afflicted ones)
        const nearby = this.game.enemyManager.getEnemiesInRadius(target.x, target.y, cfg.chainRadius, target);
        nearby.sort((a, b) => ((b.statusElement === 'water' || b.element === 'water') ? 1 : 0) - ((a.statusElement === 'water' || a.element === 'water') ? 1 : 0));
        const arcs = nearby.slice(0, cfg.maxChains);
        for (const other of arcs) {
          this.game.enemyManager.damageEnemy(other, Math.round(tickDmg * 1.1), 'electroCharged', false);
          this.game.addLightningArc(target.x, target.y, other.x, other.y, '#c084fc');
          if (other.statusElement === 'water' || other.element === 'water') {
            other.applyElectroCharged(cfg.duration * 0.7, cfg.tickInterval, Math.round(tickDmg * 0.8));
          }
        }
        break;
      }
    }
  }
};
