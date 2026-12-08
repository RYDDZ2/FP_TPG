/**
 * projectile.js
 * Represents launcher & troop projectiles with trails, piercing, AoE, and elemental payloads.
 */
window.EF = window.EF || {};

window.EF.Projectile = class Projectile {
  constructor() {
    this.active = false;
    this.reset({});
  }

  reset(opts) {
    this.active = !!opts.active;
    this.x = opts.x || 0;
    this.y = opts.y || 0;
    this.vx = opts.vx || 0;
    this.vy = opts.vy || 0;
    this.speed = opts.speed || 500;
    this.damage = opts.damage || 15;
    this.element = opts.element || 'neutral';
    this.radius = opts.radius || 5;
    this.source = opts.source || 'launcher'; // 'launcher' | 'troop'
    this.isCrit = !!opts.isCrit;
    this.pierceLeft = opts.pierce || 0;
    this.aoeRadius = opts.aoeRadius || 0;
    this.slowFactor = opts.slowFactor || 0;
    this.slowDuration = opts.slowDuration || 0;
    this.pushback = opts.pushback || 0;
    this.chainCount = opts.chainCount || 0;
    this.masteryBonus = opts.masteryBonus || 0;
    this.burnDamage = opts.burnDamage || 0;
    this.burnDuration = opts.burnDuration || 0;
    this.armorBreak = opts.armorBreak || 0;
    this.swirlRadiusBonus = opts.swirlRadiusBonus || 0;
    this.targetEnemy = opts.targetEnemy || null; // Optional homing for troop shots
    this.hitIds = new Set();
    this.life = opts.life || 3.5;
    this.trail = [];
  }

  update(dt) {
    if (!this.active) return;

    this.life -= dt;
    if (this.life <= 0) {
      this.active = false;
      return;
    }

    // Store short pixel trail
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 5) this.trail.shift();

    // Gentle homing if troop projectile targets a specific living enemy
    if (this.targetEnemy && this.targetEnemy.alive) {
      const dx = this.targetEnemy.x - this.x;
      const dy = this.targetEnemy.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
        this.vx = (dx / dist) * this.speed;
        this.vy = (dy / dist) * this.speed;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    const w = (window.EF && window.EF.CONFIG && window.EF.CONFIG.WORLD_WIDTH) || 1280;
    const h = (window.EF && window.EF.CONFIG && window.EF.CONFIG.WORLD_HEIGHT) || 720;
    if (this.x < -30 || this.x > w + 30 || this.y < -30 || this.y > h + 30) {
      this.active = false;
    }
  }
};
