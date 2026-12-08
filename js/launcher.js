/**
 * launcher.js
 * Primal Launcher (Zuma Mechanic): Mouse aiming, Current/Next orb queue,
 * 6-element selector, launcher stats from upgrades, and Primal Nova skill.
 */
window.EF = window.EF || {};

window.EF.Launcher = class Launcher {
  constructor(game) {
    this.game = game;
    this.x = 640;
    this.y = 648;
    this.angle = -Math.PI / 2;

    this.baseDamage = 18;
    this.baseFireRate = 2.1; // shots per sec
    this.baseProjSpeed = 520;

    this.cooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilOffset = 0;

    this.manualMode = false; // Default: free random orbs ('neutral' + 5 elements)
    this.autoCycleOrder = ['ice', 'water', 'fire', 'wind', 'lightning'];
    this.cycleIdx = 0;
    this.queuedSwapActive = false;
    this.currentElement = this.rollRandomElement();
    this.nextElement = this.rollRandomElement(this.currentElement);

    this.skillCooldown = 0;
  }

  reset(pos) {
    this.x = pos ? pos[0] : 640;
    this.y = pos ? pos[1] : 648;
    this.angle = -Math.PI / 2;
    this.cooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilOffset = 0;
    this.manualMode = false;
    this.cycleIdx = 0;
    this.queuedSwapActive = false;
    this.currentElement = this.rollRandomElement();
    this.nextElement = this.rollRandomElement(this.currentElement);
    this.skillCooldown = 0;
  }

  rollRandomElement(avoidEl = null) {
    const pool = window.EF.CONFIG.LAUNCHER_RANDOM_POOL || ['neutral', 'ice', 'water', 'fire', 'wind', 'lightning'];
    const filtered = avoidEl && pool.length > 1 ? pool.filter((e) => e !== avoidEl) : pool;
    return filtered[Math.floor(Math.random() * filtered.length)];
  }

  getShotCost(elId = this.currentElement) {
    if (!this.manualMode) return 0;
    if (elId === 'neutral') return 0;
    return window.EF.CONFIG.MANUAL_ELEMENT_SHOT_COST ?? 5;
  }

  getStats() {
    const upg = this.game.upgradeManager;
    const cfg = window.EF.CONFIG.LAUNCHER_UPGRADES;
    const dmgLv = upg.getLevel('damage');
    const rateLv = upg.getLevel('fireRate');
    const spdLv = upg.getLevel('projectileSpeed');
    const mastLv = upg.getLevel('elementalMastery');
    const multiLv = upg.getLevel('multiShot');
    const critLv = upg.getLevel('critChance');

    return {
      damage: this.baseDamage + dmgLv * cfg.damage.perLevel,
      fireRate: this.baseFireRate * (1 + rateLv * cfg.fireRate.perLevel),
      projSpeed: this.baseProjSpeed + spdLv * cfg.projectileSpeed.perLevel,
      masteryBonus: mastLv * cfg.elementalMastery.perLevel,
      multiShot: 1 + multiLv * cfg.multiShot.perLevel,
      critChance: critLv * cfg.critChance.perLevel
    };
  }

  selectElement(elId) {
    if (elId === 'random') {
      this.manualMode = false;
      this.queuedSwapActive = false;
      this.currentElement = this.rollRandomElement();
      this.nextElement = this.rollRandomElement(this.currentElement);
      this.game.audio.playSfx('click');
      this.game.ui.updateLauncherOrbs();
      return true;
    }
    if (!window.EF.CONFIG.ELEMENTS[elId]) return false;
    const cost = elId === 'neutral' ? 0 : (window.EF.CONFIG.MANUAL_ELEMENT_SHOT_COST ?? 5);
    if (cost > 0 && !this.game.economy.canAfford(cost)) {
      this.game.ui.showToast(`Need ${cost}g for manual ${window.EF.CONFIG.ELEMENTS[elId].name} orbs!`);
      return false;
    }
    this.manualMode = true;
    this.currentElement = elId;
    this.queuedSwapActive = false;
    this.game.audio.playSfx('click');
    this.game.ui.updateLauncherOrbs();
    return true;
  }

  swapCurrentNext() {
    const temp = this.currentElement;
    this.currentElement = this.nextElement;
    this.nextElement = temp;
    this.queuedSwapActive = this.manualMode;
    this.game.audio.playSfx('click');
    this.game.ui.updateLauncherOrbs();
  }

  advanceQueue() {
    if (!this.manualMode) {
      this.currentElement = this.nextElement;
      this.nextElement = this.rollRandomElement(this.currentElement);
    } else {
      for (let i = 0; i < this.autoCycleOrder.length; i++) {
        this.cycleIdx = (this.cycleIdx + 1) % this.autoCycleOrder.length;
        const candidate = this.autoCycleOrder[this.cycleIdx];
        if (candidate !== this.currentElement) {
          this.nextElement = candidate;
          break;
        }
      }
    }
    this.game.ui.updateLauncherOrbs();
  }

  update(dt, mouseX, mouseY) {
    const dx = mouseX - this.x;
    const dy = mouseY - this.y;
    this.angle = Math.atan2(dy, dx);

    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.recoilOffset > 0) this.recoilOffset = Math.max(0, this.recoilOffset - dt * 28);
    if (this.skillCooldown > 0) this.skillCooldown = Math.max(0, this.skillCooldown - dt);
  }

  canFire() {
    return this.cooldown <= 0;
  }

  fire(targetX, targetY) {
    if (!this.canFire()) return false;

    const shotElement = this.currentElement;
    const shotCost = this.getShotCost(shotElement);
    if (shotCost > 0) {
      if (!this.game.economy.spendGold(shotCost)) {
        this.manualMode = false;
        this.queuedSwapActive = false;
        this.currentElement = this.rollRandomElement();
        this.nextElement = this.rollRandomElement(this.currentElement);
        this.game.ui.showToast(`Not enough Gold (${shotCost}g) — switched to Free Random orbs.`);
        this.game.ui.updateLauncherOrbs();
        return false;
      }
      this.game.addFloatingText(this.x, this.y - 34, `-${shotCost}g`, '#ffd866', 0.55, 13);
    }

    const stats = this.getStats();
    this.cooldown = 1 / stats.fireRate;
    this.muzzleFlashTimer = 0.09;
    this.recoilOffset = 6;

    const baseAngle = Math.atan2(targetY - this.y, targetX - this.x);
    this.angle = baseAngle;
    const count = stats.multiShot;
    const spread = 0.14; // radians between parallel/fan shots

    for (let i = 0; i < count; i++) {
      const offsetIdx = i - (count - 1) / 2;
      const angle = baseAngle + offsetIdx * spread;
      const isCrit = Math.random() < stats.critChance;
      const dmg = Math.round(stats.damage * (isCrit ? 1.75 : 1));
      const muzzleDist = 28;
      const sx = this.x + Math.cos(angle) * muzzleDist;
      const sy = this.y + Math.sin(angle) * muzzleDist;

      this.game.spawnProjectile({
        active: true,
        x: sx,
        y: sy,
        vx: Math.cos(angle) * stats.projSpeed,
        vy: Math.sin(angle) * stats.projSpeed,
        speed: stats.projSpeed,
        damage: dmg,
        element: shotElement,
        radius: 10,
        source: 'launcher',
        isCrit,
        pierce: shotElement === 'wind' ? 1 : 0,
        masteryBonus: stats.masteryBonus
      });
    }

    this.game.audio.playSfx('shoot', shotElement);
    this.game.onLauncherShot(shotElement);
    if (!this.manualMode) {
      this.advanceQueue();
    } else if (this.queuedSwapActive) {
      this.queuedSwapActive = false;
      this.advanceQueue();
    }
    return true;
  }

  triggerPrimalNova() {
    if (this.skillCooldown > 0) return false;
    const cfg = window.EF.CONFIG;
    this.skillCooldown = cfg.PRIMAL_SKILL_COOLDOWN;

    // Fire a radial burst of 10 elemental orbs covering all 5 elements!
    const elems = ['ice', 'water', 'fire', 'wind', 'lightning'];
    const stats = this.getStats();
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10;
      const el = elems[i % elems.length];
      this.game.spawnProjectile({
        active: true,
        x: this.x,
        y: this.y,
        vx: Math.cos(ang) * (stats.projSpeed * 0.9),
        vy: Math.sin(ang) * (stats.projSpeed * 0.9),
        speed: stats.projSpeed * 0.9,
        damage: cfg.PRIMAL_SKILL_DAMAGE + stats.damage,
        element: el,
        radius: 12,
        source: 'launcher',
        isCrit: true,
        pierce: 2,
        masteryBonus: stats.masteryBonus + 0.3
      });
    }
    this.game.addShake(5, 0.25);
    this.game.addFloatingText(this.x, this.y - 36, 'PRIMAL NOVA!', '#ffd866');
    this.game.audio.playSfx('overload');
    return true;
  }
};
