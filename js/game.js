/**
 * game.js
 * Core Game Controller integrating Tower Defense, Primal Launcher (Zuma),
 * Elemental Reactions, Campaign/Endless/Challenge modes, and Visual Novel story.
 */
window.EF = window.EF || {};

window.EF.Game = class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.save = new window.EF.SaveManager();
    this.audio = new window.EF.AudioManager(this.save);
    this.assets = new window.EF.AssetManager();

    this.pathManager = new window.EF.PathManager();
    this.elementalSystem = new window.EF.ElementalSystem();
    this.reactionManager = new window.EF.ReactionManager(this);
    this.enemyManager = new window.EF.EnemyManager(this);
    this.bossManager = new window.EF.BossManager(this);
    this.troopManager = new window.EF.TroopManager(this);
    this.economy = new window.EF.EconomyManager(this);
    this.upgradeManager = new window.EF.UpgradeManager(this);
    this.launcher = new window.EF.Launcher(this);
    this.waveManager = new window.EF.WaveManager(this);
    this.stageManager = new window.EF.StageManager(this.save);

    this.ui = new window.EF.UIManager(this);
    this.achievements = new window.EF.AchievementManager(this.save, this.ui, this.audio);
    this.storyManager = new window.EF.StoryManager(this);
    this.input = new window.EF.InputManager(this.canvas, this);
    this.renderer = new window.EF.Renderer(this.canvas, this);
    this.gameLoop = new window.EF.GameLoop(
      (dt, rawDt) => this.update(dt, rawDt),
      () => this.render()
    );

    // State
    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'ended'
    this.mode = 'campaign'; // 'campaign' | 'endless' | 'challenge'
    this.currentStageId = '1-1';
    this.currentChallengeId = null;
    this.currentBiome = 'forest';
    this.stageLabel = '1-1: Whispering Woods';
    this.lives = 20;
    this.maxLives = 20;
    this.score = 0;
    this.timeLimitRemaining = null;
    this.stats = { kills: 0, reactionsTriggered: 0, merges: 0, bestCombo: 0 };
    this.comboCount = 0;
    this.comboTimer = 0;

    // Pools & Effects
    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.ringEffects = [];
    this.lightningArcs = [];
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.victoryDialoguePending = null;
  }

  init() {
    this.ui.showScreen('menu');
    this.ui.updateLauncherOrbs();
  }

  playPrologueThen(cb) {
    this.ui.showScreen('game');
    this.state = 'paused';
    this.storyManager.startDialogue(window.EF.CONFIG.PROLOGUE_DIALOGUE, () => {
      this.save.data.prologueSeen = true;
      this.save.save();
      this.achievements.onPrologueRead();
      if (cb) cb();
    });
  }

  startCampaignStage(stageId) {
    const entry = this.stageManager.getStageEntry(stageId);
    this.mode = 'campaign';
    this.currentStageId = entry.stage.id;
    this.currentChallengeId = null;
    this.victoryDialoguePending = entry.stage.victoryDialogue || null;

    // Kurva kesulitan: makin jauh stage, musuh makin tebal & cepat, gold awal makin ketat.
    const idx = Math.max(0, this.stageManager.flatStages.findIndex((e) => e.stage.id === entry.stage.id));
    const D = window.EF.CONFIG.DIFFICULTY;
    this.beginBattleSession({
      biome: entry.chapter.biome,
      label: `${entry.stage.id}: ${entry.stage.name}`,
      stage: { ...entry.stage, startGold: Math.round((entry.stage.startGold || 180) * D.goldFactor) },
      mode: 'campaign',
      hpMult: D.baseHp + idx * D.hpPerStage,
      speedMult: D.baseSpeed + idx * D.speedPerStage
    });
  }

  startEndlessMode() {
    const entry = this.stageManager.getStageEntry('2-2'); // Dual-lane balanced arena
    this.mode = 'endless';
    this.currentStageId = 'ENDLESS';
    this.currentChallengeId = null;
    this.victoryDialoguePending = null;

    this.beginBattleSession({
      biome: 'void',
      label: 'ENDLESS SURVIVAL',
      stage: {
        ...entry.stage,
        startGold: 320,
        lives: 25,
        waves: [],
        introDialogue: [
          { speaker: 'Commander', role: 'Primal Wielder', portrait: 'commander', text: 'Void legions surge endlessly! Hold Aetheria as many waves as possible!' }
        ]
      },
      mode: 'endless'
    });
  }

  startChallenge(challengeId) {
    const ch = window.EF.CONFIG.CHALLENGES.find((c) => c.id === challengeId);
    if (!ch) return;
    const entry = this.stageManager.getStageEntry(ch.stageRef);
    const ov = ch.overrides || {};

    this.mode = 'challenge';
    this.currentStageId = entry.stage.id;
    this.currentChallengeId = challengeId;
    this.victoryDialoguePending = null;

    const mergedStage = {
      ...entry.stage,
      startGold: ov.startGold ?? entry.stage.startGold,
      lives: ov.lives ?? entry.stage.lives,
      waves: ov.customWaves ?? entry.stage.waves,
      introDialogue: [
        { speaker: 'Lyra', role: 'Trial Arbiter', portrait: 'lyra', text: `CHALLENGE: ${ch.name} — ${ch.rulesText}` }
      ]
    };

    this.beginBattleSession({
      biome: entry.chapter.biome,
      label: `TRIAL: ${ch.name}`,
      stage: mergedStage,
      mode: 'challenge',
      maxTroopsLimit: ov.maxTroops || null,
      timeLimit: ov.timeLimit || null,
      hpMult: ov.hpMult || 1
    });
  }

  beginBattleSession({ biome, label, stage, mode, maxTroopsLimit = null, timeLimit = null, hpMult = 1, speedMult = 1 }) {
    this.ui.closeModals();
    this.ui.showScreen('game');
    this.currentBiome = biome;
    this.stageLabel = label;
    this.maxLives = stage.lives || 20;
    this.lives = this.maxLives;
    this.score = 0;
    this.timeLimitRemaining = timeLimit;
    this.stats = { kills: 0, reactionsTriggered: 0, merges: 0, bestCombo: 0 };
    this.comboCount = 0;
    this.comboTimer = 0;

    this.projectiles = [];
    this.particles = [];
    this.floatingTexts = [];
    this.ringEffects = [];
    this.lightningArcs = [];
    this.shakeTimer = 0;

    this.pathManager.setPaths(stage.paths);
    this.troopManager.reset(stage.slots, maxTroopsLimit);
    this.economy.reset(stage.startGold || 180);
    this.upgradeManager.reset();
    this.launcher.reset(stage.launcherPos);
    this.enemyManager.reset();
    this.bossManager.reset();
    this.waveManager.setup(stage.waves, mode, hpMult, speedMult);

    this.state = 'playing';
    this.audio.playBgm('battle');
    this.ui.hideTroopInspector();
    this.ui.updateLauncherOrbs();
    this.ui.updateHUD();
    this.gameLoop.start();

    const startTutorialIfNeeded = () => {
      if (stage.tutorial && !this.save.data.tutorialCompleted && this.save.data.settings.showTutorialHints) {
        this.storyManager.startTutorial();
      }
    };

    if (stage.introDialogue && stage.introDialogue.length > 0) {
      this.storyManager.startDialogue(stage.introDialogue, startTutorialIfNeeded);
    } else {
      startTutorialIfNeeded();
    }
  }

  restartCurrentSession() {
    if (this.mode === 'endless') this.startEndlessMode();
    else if (this.mode === 'challenge') this.startChallenge(this.currentChallengeId);
    else this.startCampaignStage(this.currentStageId);
  }

  exitBattleTo(screenName) {
    this.input.isPointerDown = false;
    this.gameLoop.stop();
    this.storyManager.stopTutorial(false);
    this.state = 'menu';
    this.ui.showScreen(screenName);
  }

  togglePause() {
    if (this.state === 'playing') {
      this.input.isPointerDown = false;
      this.state = 'paused';
      this.ui.openModal('pause');
    } else if (this.state === 'paused') {
      this.ui.closeModals();
      this.resumeFromPause();
    }
  }

  pauseForModal() {
    this.input.isPointerDown = false;
    if (this.state === 'playing') {
      this.state = 'paused';
    }
  }

  resumeFromPause() {
    if (this.state === 'paused') {
      this.state = 'playing';
    }
  }

  toggleSpeed() {
    const next = this.gameLoop.speedMultiplier === 1 ? 2 : 1;
    this.gameLoop.setSpeed(next);
    this.ui.updateHUD();
  }

  // ==================== INPUT HANDLERS ====================
  handleCanvasClick(x, y) {
    if (this.state !== 'playing') return;
    if (this.storyManager.isOpen) {
      this.storyManager.next();
      return;
    }

    // Check troop placement / selection / merge first
    if (this.troopManager.handleCanvasClick(x, y)) {
      this.ui.updateHUD();
      return;
    }

    // Close troop inspector if open and fire launcher toward cursor
    if (this.troopManager.selectedTroop) {
      this.troopManager.clearSelection();
    }
    this.launcher.fire(x, y);
  }

  handleCanvasRightClick() {
    if (this.state !== 'playing' || this.storyManager.isOpen) return;
    if (this.troopManager.pendingShopType || this.troopManager.mergeSourceTroop) {
      this.troopManager.clearSelection();
      return;
    }
    this.launcher.swapCurrentNext();
  }

  handleKeyDown(e) {
    if (e.key === 'Escape' && this.ui.modalBackdrop && !this.ui.modalBackdrop.classList.contains('hidden')) {
      // Allow Escape to close open modals (except victory/defeat result screens)
      const isResultOpen = !this.ui.modals.victory.classList.contains('hidden') || !this.ui.modals.defeat.classList.contains('hidden');
      if (!isResultOpen) {
        this.ui.closeModals();
        if (this.state === 'paused') this.resumeFromPause();
      }
      return;
    }

    if (this.state !== 'playing' && this.state !== 'paused') return;

    if (this.storyManager.isOpen && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.storyManager.next();
      return;
    }

    if (e.key === 'Escape') {
      if (this.troopManager.pendingShopType || this.troopManager.selectedTroop) {
        this.troopManager.clearSelection();
      } else {
        this.togglePause();
      }
      return;
    }

    if (this.state !== 'playing') return;

    const keyMap = { '1': 'neutral', '2': 'ice', '3': 'water', '4': 'fire', '5': 'wind', '6': 'lightning' };
    if (e.key === '0') {
      this.launcher.selectElement('random');
    } else if (keyMap[e.key]) {
      this.launcher.selectElement(keyMap[e.key]);
    } else if (e.key === 'q' || e.key === 'Q') {
      this.launcher.swapCurrentNext();
    } else if (e.key === 'f' || e.key === 'F') {
      this.launcher.triggerPrimalNova();
    } else if (e.key === ' ' || e.key === 'Tab') {
      e.preventDefault();
      this.toggleSpeed();
    }
  }

  // ==================== GAMEPLAY UPDATE ====================
  update(dt, rawDt) {
    if (this.storyManager.isOpen) {
      this.storyManager.update(rawDt);
      return;
    }
    if (this.state !== 'playing') return;

    // Challenge Time Attack countdown
    if (this.timeLimitRemaining !== null) {
      this.timeLimitRemaining -= dt;
      if (this.timeLimitRemaining <= 0) {
        this.timeLimitRemaining = 0;
        this.triggerDefeat('Time ran out in the Blitzkrieg Trial!');
        return;
      }
    }

    this.launcher.update(dt, this.input.mouseX, this.input.mouseY);

    // Hold left mouse button to fire Primal Launcher continuously
    if (this.input.isPointerDown && !this.troopManager.pendingShopType && !this.troopManager.findSlotAt(this.input.mouseX, this.input.mouseY, 28)) {
      this.launcher.fire(this.input.mouseX, this.input.mouseY);
    }

    this.waveManager.update(dt);
    this.enemyManager.update(dt);
    this.bossManager.update(dt);
    this.troopManager.update(dt);
    this.updateProjectiles(dt);
    this.updateEffects(dt);

    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - rawDt);

    this.ui.updateHUD();
  }

  render() {
    this.renderer.render();
  }

  // ==================== PROJECTILES & COLLISION ====================
  spawnProjectile(opts) {
    let proj = this.projectiles.find((p) => !p.active);
    if (!proj) {
      proj = new window.EF.Projectile();
      this.projectiles.push(proj);
    }
    proj.reset(opts);
    return proj;
  }

  updateProjectiles(dt) {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.update(dt);
      if (!p.active) continue;

      for (const enemy of this.enemyManager.enemies) {
        if (!enemy.alive || enemy.distance < 0 || p.hitIds.has(enemy.id)) continue;
        const d = Math.hypot(enemy.x - p.x, enemy.y - p.y);
        if (d <= enemy.radius + p.radius) {
          p.hitIds.add(enemy.id);
          this.resolveProjectileImpact(p, enemy);

          if (p.pierceLeft > 0) {
            p.pierceLeft--;
          } else {
            p.active = false;
            break;
          }
        }
      }
    }
  }

  resolveProjectileImpact(proj, enemy) {
    const applySpecialEffects = (target) => {
      if (!target || !target.alive) return;
      if (proj.burnDamage > 0 && !this.elementalSystem.isImmune(target, proj.element)) {
        target.applyBurn(proj.burnDuration || 2.0, proj.burnDamage);
      }
      if (proj.armorBreak > 0 && (target.armor > 0 || target.dmgReduction > 0)) {
        target.armor = Math.max(0, target.armor - proj.armorBreak);
        target.dmgReduction = Math.max(0, +(target.dmgReduction - 0.1).toFixed(2));
        this.addFloatingText(target.x, target.y - 16, 'ARMOR BREAK!', '#fde047');
      }
    };

    // AoE Splash (Cannon Knight / Pyromancer Lv2+ / Water Mage)
    if (proj.aoeRadius > 0) {
      const ringCol = proj.element === 'fire' ? '#ff6b35' : (proj.element === 'water' ? '#38bdf8' : '#ffd866');
      const partCol = proj.element === 'fire' ? '#ff6b35' : (proj.element === 'water' ? '#7dd3fc' : '#cbd5e1');
      this.addRingEffect(proj.x, proj.y, proj.aoeRadius, ringCol);
      this.spawnParticles(proj.x, proj.y, partCol, 12, 85);
      const targets = this.enemyManager.getEnemiesInRadius(proj.x, proj.y, proj.aoeRadius);
      for (const t of targets) {
        const ratio = t === enemy ? 1 : 0.65;
        if (proj.slowFactor > 0 && !this.elementalSystem.isImmune(t, proj.element)) {
          t.applySlow(proj.slowFactor, proj.slowDuration);
        }
        applySpecialEffects(t);
        this.applyHitToEnemy(t, Math.round(proj.damage * ratio), proj.element, proj.isCrit, proj.masteryBonus, proj.swirlRadiusBonus);
        if (proj.pushback > 0) this.enemyManager.pushbackEnemy(t, proj.pushback);
      }
      return;
    }

    if (proj.slowFactor > 0 && !this.elementalSystem.isImmune(enemy, proj.element)) {
      enemy.applySlow(proj.slowFactor, proj.slowDuration);
    }

    applySpecialEffects(enemy);
    this.applyHitToEnemy(enemy, proj.damage, proj.element, proj.isCrit, proj.masteryBonus, proj.swirlRadiusBonus);
  }

  applyHitToEnemy(enemy, damage, element, isCrit = false, masteryBonus = 0, swirlRadiusBonus = 0) {
    if (!enemy || !enemy.alive) return;

    // Elemental Immunity check
    if (this.elementalSystem.isImmune(enemy, element)) {
      this.addFloatingText(enemy.x, enemy.y - 14, 'IMMUNE!', '#cbd5e1');
      this.audio.playSfx('immune');
      return;
    }

    this.enemyManager.damageEnemy(enemy, damage, element, true);
    if (isCrit) {
      this.audio.playSfx('crit');
      this.spawnParticles(enemy.x, enemy.y, '#ffd866', 6, 45);
    } else {
      this.audio.playSfx('hit');
    }

    if (!enemy.alive) return;

    // Apply Elemental Status & check Reactions
    const res = this.elementalSystem.applyElement(enemy, element, damage);
    if (res.reactionId) {
      if (swirlRadiusBonus > 0) res.swirlRadiusBonus = swirlRadiusBonus;
      this.reactionManager.execute(res.reactionId, enemy, damage, masteryBonus, res, 0);
    } else if (res.appliedElement) {
      const elCfg = window.EF.CONFIG.ELEMENTS[res.appliedElement];
      this.spawnParticles(enemy.x, enemy.y, elCfg.color, 4, 30);
    }
  }

  // ==================== VISUAL EFFECTS ====================
  spawnParticles(x, y, color, count = 8, speed = 50) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.25 + Math.random() * 0.25,
        color,
        size: Math.random() < 0.4 ? 3 : 2
      });
    }
  }

  addFloatingText(x, y, text, color = '#ffffff', life = 0.75, size = 13) {
    this.floatingTexts.push({ x, y, text, color, life, size });
  }

  addRingEffect(x, y, radius, color) {
    this.ringEffects.push({ x, y, radius, color, timer: 0.28, maxTimer: 0.28 });
  }

  addLightningArc(x1, y1, x2, y2, color) {
    this.lightningArcs.push({ x1, y1, x2, y2, color, timer: 0.14 });
  }

  addShake(intensity, duration) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  updateEffects(dt) {
    for (const pt of this.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);

    for (const ft of this.floatingTexts) {
      ft.y -= 18 * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((f) => f.life > 0);
    if (this.comboTimer > 0) this.comboTimer -= dt;

    for (const r of this.ringEffects) r.timer -= dt;
    this.ringEffects = this.ringEffects.filter((r) => r.timer > 0);

    for (const a of this.lightningArcs) a.timer -= dt;
    this.lightningArcs = this.lightningArcs.filter((a) => a.timer > 0);
  }

  // ==================== EVENTS & PROGRESSION ====================
  addScore(pts) {
    this.score += pts;
  }

  onLauncherShot() {
    this.storyManager.notifyShot();
  }

  onReactionTriggered() {
    this.storyManager.notifyReaction();
    // Combo: reaksi beruntun dalam 2.5 detik menambah skor bonus
    this.comboCount = (this.comboTimer > 0 ? this.comboCount : 0) + 1;
    this.comboTimer = 2.5;
    if (this.comboCount >= 2) {
      const bonus = 15 * Math.min(this.comboCount, 6);
      this.addScore(bonus);
      this.addFloatingText(window.EF.CONFIG.WORLD_WIDTH / 2, 60, `COMBO x${this.comboCount}  +${bonus}`, '#ffd866', 1.3, 20);
      if (this.comboCount >= 4) this.addShake(3, 0.15);
      if (this.comboCount > (this.stats.bestCombo || 0)) this.stats.bestCombo = this.comboCount;
    }
  }

  onTroopPlaced(troop) {
    this.storyManager.notifyTroopPlaced();
    this.achievements.onTroopPlaced(this.troopManager.troops);
  }

  onTroopMerged(troop) {
    this.stats.merges++;
    this.save.data.totalMerges++;
    this.save.save();
    this.storyManager.notifyTroopMerged();
    this.achievements.onTroopMerged(troop, this.troopManager.troops);
  }

  damageKingdom(amount) {
    if (this.state !== 'playing') return;
    this.lives = Math.max(0, this.lives - amount);
    this.addShake(5, 0.25);
    this.audio.playSfx('hit');
    if (this.lives <= 0) {
      this.triggerDefeat();
    }
  }

  onAllWavesCleared() {
    if (this.state !== 'playing') return;
    this.input.isPointerDown = false;
    this.state = 'ended';
    this.storyManager.stopTutorial(true);
    this.audio.playSfx('victory');

    const stars = this.stageManager.calculateStars(this.lives, this.maxLives);
    let isNewClear = false;
    let essenceEarned = 0;

    if (this.mode === 'campaign') {
      isNewClear = !this.save.data.stageStars[this.currentStageId];
      this.save.recordStageVictory(this.currentStageId, stars, this.score);
      this.stageManager.unlockNextAfterVictory(this.currentStageId);
      if (isNewClear) {
        essenceEarned = 25;
        this.save.data.essence += essenceEarned;
        this.save.save();
      }
      this.achievements.onStageVictory(this.currentStageId);
    } else if (this.mode === 'challenge') {
      isNewClear = !this.save.data.clearedChallenges.includes(this.currentChallengeId);
      this.save.recordChallengeClear(this.currentChallengeId);
      if (isNewClear) {
        essenceEarned = 40;
        this.save.data.essence += essenceEarned;
        this.save.save();
      }
      this.achievements.onChallengeCleared();
    }

    const troopComp = this.troopManager.troops.length > 0
      ? this.troopManager.troops.map((t) => `${t.getTierInfo().name}(Lv.${t.level})`).join(', ')
      : 'Pure Primal Launcher Run';

    const shareText = `[Elemental Frontier] ${this.stageLabel} CLEARED! ${'★'.repeat(stars)} | Score: ${this.score} | Reactions: ${this.stats.reactionsTriggered} | Squad: ${troopComp}`;

    const showModal = () => this.ui.showVictoryModal(stars, isNewClear, shareText, essenceEarned);

    if (this.victoryDialoguePending) {
      const dlg = this.victoryDialoguePending;
      this.victoryDialoguePending = null;
      this.storyManager.startDialogue(dlg, showModal);
    } else {
      showModal();
    }
  }

  triggerDefeat(customTip = null) {
    if (this.state === 'ended') return;
    this.input.isPointerDown = false;
    this.state = 'ended';
    this.storyManager.stopTutorial(false);
    this.audio.playSfx('defeat');

    if (this.mode === 'endless') {
      this.save.recordEndless(this.waveManager.getCurrentWaveNumber(), this.score);
    }

    if (customTip) {
      document.getElementById('defeat-tip').textContent = customTip;
    }
    this.ui.showDefeatModal();
  }
};
