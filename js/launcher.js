/**
 * launcher.js
 * Primal Launcher (Zuma Mechanic): Mouse aiming, Current/Next orb queue,
 * 6-element selector, launcher stats from upgrades, and Primal Nova skill.
 */
window.EF = window.EF || {};

window.EF.Launcher = class Launcher {
  constructor(game) {
    this.game = game;
    this.x = 320;
    this.y = 315;
    this.angle = -Math.PI / 2;

    this.baseDamage = 18;
    this.baseFireRate = 2.1; // shots per sec
    this.baseProjSpeed = 300;

    this.cooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilOffset = 0;

    this.currentElement = 'neutral';
    this.nextElement = 'ice';
    this.autoCycleOrder = ['ice', 'water', 'fire', 'wind', 'lightning'];
    this.cycleIdx = 1;

    this.skillCooldown = 0;
  }

  reset(pos) {
    this.x = pos ? pos[0] : 320;
    this.y = pos ? pos[1] : 315;
    this.angle = -Math.PI / 2;
    this.cooldown = 0;
    this.muzzleFlashTimer = 0;
    this.recoilOffset = 0;
    this.currentElement = 'neutral';
    this.nextElement = 'ice';
    this.cycleIdx = 1;
    this.skillCooldown = 0;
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
    if (!window.EF.CONFIG.ELEMENTS[elId]) return;
    this.currentElement = elId;
    this.game.audio.playSfx('click');
    this.game.ui.updateLauncherOrbs();
  }

  swapCurrentNext() {
    const temp = this.currentElement;
    this.currentElement = this.nextElement;
    this.nextElement = temp;
    this.game.audio.playSfx('click');
    this.game.ui.updateLauncherOrbs();
  }

  advanceQueue() {
    // Advance nextElement smoothly so players can chain Zuma combos or keep manual choice
    // Note: if player explicitly selected Neutral/an element, keep currentElement if they didn't swap,
    // OR let nextElement cycle through useful combo elements:
    // Actually Zuma-style: firing consumes currentElement, promotes nextElement -> currentElement,
    // and generates a new nextElement—EXCEPT if the player clicks 1-6, currentElement immediately switches!
    // Wait: players often expect clicking "Fire (4)" to keep firing Fire or alternate cleanly.
    // Let's make a smart hybrid: if player clicks 1-6, it locks their chosen element OR we only promote nextElement when using Space/Swap?
    // Better: keep currentElement sticky when selected via 1-6 so players aren't surprised, while Next Orb holds a ready combo orb they can swap in anytime with Right-Click / Q!
    // And after swapping & firing that swapped orb, cycle nextElement to the next element in the wheel!
    this.cycleIdx = (this.cycleIdx + 1) % this.autoCycleOrder.length;
    this.nextElement = this.autoCycleOrder[this.cycleIdx];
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
    const stats = this.getStats();
    this.cooldown = 1 / stats.fireRate;
    this.muzzleFlashTimer = 0.09;
    this.recoilOffset = 4;

    const baseAngle = Math.atan2(targetY - this.y, targetX - this.x);
    this.angle = baseAngle;
    const count = stats.multiShot;
    const spread = 0.14; // radians between parallel/fan shots

    for (let i = 0; i < count; i++) {
      const offsetIdx = i - (count - 1) / 2;
      const angle = baseAngle + offsetIdx * spread;
      const isCrit = Math.random() < stats.critChance;
      const dmg = Math.round(stats.damage * (isCrit ? 1.75 : 1));
      const muzzleDist = 16;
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
        element: this.currentElement,
        radius: 6,
        source: 'launcher',
        isCrit,
        pierce: this.currentElement === 'wind' ? 1 : 0,
        masteryBonus: stats.masteryBonus
      });
    }

    this.game.audio.playSfx('shoot', this.currentElement);
    this.game.onLauncherShot(this.currentElement);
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
        radius: 7,
        source: 'launcher',
        isCrit: true,
        pierce: 2,
        masteryBonus: stats.masteryBonus + 0.3
      });
    }
    this.game.addShake(5, 0.25);
    this.game.addFloatingText(this.x, this.y - 20, 'PRIMAL NOVA!', '#ffd866');
    this.game.audio.playSfx('overload');
    return true;
  }
};
