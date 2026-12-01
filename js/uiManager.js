/**
 * uiManager.js
 * Controls all screens, HUD updates, modals, encyclopedia, achievements,
 * challenge selection, troop shop, inspector, and animated menu backdrop.
 */
window.EF = window.EF || {};

window.EF.UIManager = class UIManager {
  constructor(game) {
    this.game = game;
    this.selectedChapterId = 1;
    this.activeEncycTab = 'elements';
    this.activeAchFilter = 'all';
    this.menuAnimPhase = 0;

    this.screens = {
      menu: document.getElementById('screen-menu'),
      chapters: document.getElementById('screen-chapters'),
      challenges: document.getElementById('screen-challenges'),
      game: document.getElementById('screen-game')
    };

    this.modalBackdrop = document.getElementById('modal-backdrop');
    this.modals = {
      upgrades: document.getElementById('modal-upgrades'),
      pause: document.getElementById('modal-pause'),
      victory: document.getElementById('modal-victory'),
      defeat: document.getElementById('modal-defeat'),
      encyclopedia: document.getElementById('modal-encyclopedia'),
      achievements: document.getElementById('modal-achievements'),
      settings: document.getElementById('modal-settings'),
      credits: document.getElementById('modal-credits')
    };

    this.bindStaticUI();
    this.drawHudIcons();
    this.buildElementSelector();
    this.buildTroopShop();
    this.drawMenuLogoEmblem();
    this.startMenuBgAnimation();
    window.addEventListener('resize', () => this.updateCanvasIntegerScale());
  }

  updateCanvasIntegerScale() {
    const stage = document.querySelector('.battlefield-stage');
    const wrapper = document.getElementById('canvas-wrapper');
    if (!stage || !wrapper) return;

    const availW = Math.max(0, (stage.clientWidth || 0) - 8);
    const availH = Math.max(0, (stage.clientHeight || 0) - 8);
    if (!availW || !availH) return;

    const baseW = window.EF.CONFIG.CANVAS_WIDTH;
    const baseH = window.EF.CONFIG.CANVAS_HEIGHT;

    let targetW;
    let targetH;
    if (availW >= baseW && availH >= baseH) {
      const intScale = Math.max(1, Math.floor(Math.min(availW / baseW, availH / baseH)));
      targetW = baseW * intScale;
      targetH = baseH * intScale;
    } else {
      const fitScale = Math.min(availW / baseW, availH / baseH);
      targetW = Math.max(160, Math.floor(baseW * fitScale));
      targetH = Math.max(90, Math.floor(baseH * fitScale));
    }

    wrapper.style.width = `${targetW}px`;
    wrapper.style.height = `${targetH}px`;
  }

  drawHudIcons() {
    const hCtx = document.getElementById('hud-icon-heart').getContext('2d');
    hCtx.imageSmoothingEnabled = false;
    const heart = this.game.assets.getSprite('icon_heart');
    if (heart) hCtx.drawImage(heart, 0, 0, 16, 16);

    const gCtx = document.getElementById('hud-icon-gold').getContext('2d');
    gCtx.imageSmoothingEnabled = false;
    const gold = this.game.assets.getSprite('icon_gold');
    if (gold) gCtx.drawImage(gold, 0, 0, 16, 16);
  }

  showScreen(name) {
    Object.values(this.screens).forEach((s) => s.classList.remove('active'));
    if (this.screens[name]) this.screens[name].classList.add('active');
    if (name === 'menu') {
      this.refreshMenuSummary();
      this.game.audio.playBgm('menu');
    } else if (name === 'chapters') {
      this.renderChapterScreen();
    } else if (name === 'challenges') {
      this.renderChallengeScreen();
    } else if (name === 'game') {
      requestAnimationFrame(() => this.updateCanvasIntegerScale());
    }
  }

  openModal(name) {
    this.modalBackdrop.classList.remove('hidden');
    Object.values(this.modals).forEach((m) => m.classList.add('hidden'));
    if (this.modals[name]) this.modals[name].classList.remove('hidden');
    if (name === 'upgrades') this.renderLauncherUpgrades();
    if (name === 'encyclopedia') this.renderEncyclopedia();
    if (name === 'achievements') this.renderAchievements();
    if (name === 'settings') this.syncSettingsUI();
  }

  closeModals() {
    this.modalBackdrop.classList.add('hidden');
    Object.values(this.modals).forEach((m) => m.classList.add('hidden'));
  }

  showToast(msg) {
    const container = document.getElementById('toast-container');
    const div = document.createElement('div');
    div.className = 'toast-item';
    div.textContent = msg;
    container.appendChild(div);
    setTimeout(() => div.remove(), 3100);
  }

  bindStaticUI() {
    // Menu buttons
    document.getElementById('btn-menu-continue').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.game.startCampaignStage(this.game.save.data.lastPlayedStage || '1-1');
    });
    document.getElementById('btn-menu-play').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      if (!this.game.save.data.prologueSeen) {
        this.game.playPrologueThen(() => this.showScreen('chapters'));
      } else {
        this.showScreen('chapters');
      }
    });
    document.getElementById('btn-menu-endless').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.game.startEndlessMode();
    });
    document.getElementById('btn-menu-challenge').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.showScreen('challenges');
    });
    document.getElementById('btn-menu-prologue').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.game.playPrologueThen(() => this.showScreen('menu'));
    });
    document.getElementById('btn-menu-encyclopedia').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.openModal('encyclopedia');
    });
    document.getElementById('btn-menu-achievements').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.openModal('achievements');
    });
    document.getElementById('btn-menu-settings').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.openModal('settings');
    });
    document.getElementById('btn-menu-credits').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.openModal('credits');
    });

    document.getElementById('btn-chapters-back').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.showScreen('menu');
    });
    document.getElementById('btn-challenges-back').addEventListener('click', () => {
      this.game.audio.playSfx('click');
      this.showScreen('menu');
    });

    // Modal close buttons
    document.querySelectorAll('.modal-close-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.game.audio.playSfx('click');
        this.closeModals();
        if (this.game.state === 'paused') {
          this.game.resumeFromPause();
        }
      });
    });

    // In-game HUD controls
    document.getElementById('btn-call-wave').addEventListener('click', () => {
      this.game.waveManager.startNextWave(true);
    });
    document.getElementById('btn-speed').addEventListener('click', () => {
      this.game.toggleSpeed();
    });
    document.getElementById('btn-mute').addEventListener('click', () => {
      const muted = this.game.audio.toggleMute();
      document.getElementById('btn-mute').textContent = muted ? 'SFX OFF' : 'SFX ON';
    });
    document.getElementById('btn-help-ingame').addEventListener('click', () => {
      this.game.pauseForModal();
      this.openModal('encyclopedia');
    });
    document.getElementById('btn-pause').addEventListener('click', () => {
      this.game.togglePause();
    });
    document.getElementById('btn-swap-orb').addEventListener('click', () => {
      this.game.launcher.swapCurrentNext();
    });
    document.getElementById('btn-launcher-upgrades').addEventListener('click', () => {
      this.game.pauseForModal();
      this.openModal('upgrades');
    });
    document.getElementById('btn-primal-skill').addEventListener('click', () => {
      this.game.launcher.triggerPrimalNova();
    });

    // Troop inspector
    document.getElementById('btn-inspector-close').addEventListener('click', () => {
      this.game.troopManager.clearSelection();
    });
    document.getElementById('btn-troop-merge').addEventListener('click', () => {
      const t = this.game.troopManager.selectedTroop;
      if (t) this.game.troopManager.startMergeMode(t);
    });
    document.getElementById('btn-troop-sell').addEventListener('click', () => {
      const t = this.game.troopManager.selectedTroop;
      if (t) this.game.troopManager.sellTroop(t);
    });

    // Pause Modal
    document.getElementById('btn-resume-game').addEventListener('click', () => {
      this.closeModals();
      this.game.resumeFromPause();
    });
    document.getElementById('btn-restart-stage').addEventListener('click', () => {
      this.closeModals();
      this.game.restartCurrentSession();
    });
    document.getElementById('btn-pause-encyclopedia').addEventListener('click', () => {
      this.openModal('encyclopedia');
    });
    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.openModal('settings');
    });
    document.getElementById('btn-quit-to-menu').addEventListener('click', () => {
      this.closeModals();
      this.game.exitBattleTo(this.game.mode === 'challenge' ? 'challenges' : 'chapters');
    });

    // Victory & Defeat Modals
    document.getElementById('btn-victory-replay').addEventListener('click', () => {
      this.closeModals();
      this.game.restartCurrentSession();
    });
    document.getElementById('btn-victory-next').addEventListener('click', () => {
      this.closeModals();
      const nextId = this.game.stageManager.getNextStageId(this.game.currentStageId);
      if (nextId) this.game.startCampaignStage(nextId);
      else this.game.exitBattleTo('chapters');
    });
    document.getElementById('btn-victory-map').addEventListener('click', () => {
      this.closeModals();
      this.game.exitBattleTo('chapters');
    });
    document.getElementById('btn-copy-share').addEventListener('click', () => {
      const txt = document.getElementById('share-build-text');
      txt.select();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt.value).catch(() => {});
      }
      this.game.achievements.onShareCopied();
      this.showToast('Battle Report copied to clipboard!');
    });

    document.getElementById('btn-defeat-retry').addEventListener('click', () => {
      this.closeModals();
      this.game.restartCurrentSession();
    });
    document.getElementById('btn-defeat-map').addEventListener('click', () => {
      this.closeModals();
      this.game.exitBattleTo(this.game.mode === 'challenge' ? 'challenges' : (this.game.mode === 'endless' ? 'menu' : 'chapters'));
    });

    // Encyclopedia Tabs
    document.querySelectorAll('#encyclopedia-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#encyclopedia-tabs button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeEncycTab = btn.dataset.tab;
        this.renderEncyclopedia();
      });
    });

    // Achievement Filter Tabs
    document.querySelectorAll('#achievement-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#achievement-tabs button').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.activeAchFilter = btn.dataset.filter;
        this.renderAchievements();
      });
    });

    // Settings Controls
    document.getElementById('setting-bgm').addEventListener('input', (e) => {
      this.game.save.data.settings.bgmVolume = Number(e.target.value) / 100;
      this.game.save.save();
    });
    document.getElementById('setting-sfx').addEventListener('input', (e) => {
      this.game.save.data.settings.sfxVolume = Number(e.target.value) / 100;
      this.game.save.save();
    });
    document.getElementById('setting-shake').addEventListener('change', (e) => {
      this.game.save.data.settings.screenShake = e.target.checked;
      this.game.save.save();
    });
    document.getElementById('setting-dmg-nums').addEventListener('change', (e) => {
      this.game.save.data.settings.showDamageNumbers = e.target.checked;
      this.game.save.save();
    });
    document.getElementById('setting-tutorial').addEventListener('change', (e) => {
      this.game.save.data.settings.showTutorialHints = e.target.checked;
      this.game.save.save();
    });
    document.getElementById('btn-export-save').addEventListener('click', () => {
      const json = JSON.stringify(this.game.save.data);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(json).catch(() => {});
      }
      this.showToast('Save JSON copied to clipboard!');
    });
    document.getElementById('btn-reset-save').addEventListener('click', () => {
      if (confirm('Reset all Campaign stars, achievements, and discoveries?')) {
        this.game.save.reset();
        this.refreshMenuSummary();
        this.closeModals();
        this.showToast('Progress reset.');
      }
    });
  }

  refreshMenuSummary() {
    const d = this.game.save.data;
    const totalStars = this.game.save.getTotalStars();
    document.getElementById('menu-commander-rank').textContent = `Commander Lv.${this.game.save.getCommanderLevel()}`;
    document.getElementById('menu-stars-total').textContent = `★ ${totalStars} / 45`;
    document.getElementById('menu-endless-best').textContent = `Endless Best: W${d.endlessBestWave}`;

    const btnCont = document.getElementById('btn-menu-continue');
    if (d.unlockedStages.length > 1 || d.prologueSeen) {
      btnCont.classList.remove('hidden');
      btnCont.textContent = `CONTINUE (${d.lastPlayedStage || '1-1'})`;
    } else {
      btnCont.classList.add('hidden');
    }
  }

  drawMenuLogoEmblem() {
    const wrap = document.getElementById('logo-emblem');
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const orbs = ['ice', 'water', 'fire', 'wind', 'lightning'];
    orbs.forEach((el, i) => {
      const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const spr = this.game.assets.getSprite(`orb_${el}`);
      if (spr) ctx.drawImage(spr, Math.round(24 + Math.cos(ang) * 15 - 8), Math.round(24 + Math.sin(ang) * 15 - 8));
    });
    const center = this.game.assets.getSprite('orb_neutral');
    if (center) ctx.drawImage(center, 16, 16);
    wrap.innerHTML = '';
    wrap.appendChild(c);
  }

  startMenuBgAnimation() {
    const canvas = document.getElementById('menu-bg-canvas');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const drawFrame = () => {
      if (this.screens.menu.classList.contains('active')) {
        this.menuAnimPhase += 0.02;
        ctx.fillStyle = '#120c21';
        ctx.fillRect(0, 0, 320, 180);

        // Starry pixel sky
        for (let i = 0; i < 36; i++) {
          const sx = (i * 53 + Math.floor(this.menuAnimPhase * 4)) % 320;
          const sy = (i * 31) % 105;
          ctx.fillStyle = i % 3 === 0 ? '#ffd866' : '#8b7ec7';
          ctx.fillRect(sx, sy, 2, 2);
        }

        // Distant pixel mountains & citadel silhouette
        ctx.fillStyle = '#1d1536';
        ctx.beginPath();
        ctx.moveTo(0, 140);
        ctx.lineTo(55, 85);
        ctx.lineTo(120, 125);
        ctx.lineTo(185, 72);
        ctx.lineTo(250, 120);
        ctx.lineTo(320, 88);
        ctx.lineTo(320, 180);
        ctx.lineTo(0, 180);
        ctx.fill();

        ctx.fillStyle = '#0d0817';
        ctx.fillRect(0, 138, 320, 42);

        // Floating elemental sparks
        const cols = ['#7ee8fa', '#3b82f6', '#ff6b35', '#52d681', '#c084fc'];
        for (let i = 0; i < 15; i++) {
          const px = (i * 29 + this.menuAnimPhase * 18) % 320;
          const py = 130 - ((this.menuAnimPhase * 14 + i * 19) % 100);
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(Math.round(px), Math.round(py), 3, 3);
        }
      }
      requestAnimationFrame(drawFrame);
    };
    requestAnimationFrame(drawFrame);
  }

  buildElementSelector() {
    const wrap = document.getElementById('element-selector');
    wrap.innerHTML = '';
    for (const el of Object.values(window.EF.CONFIG.ELEMENTS)) {
      const btn = document.createElement('button');
      btn.className = 'elem-btn';
      btn.dataset.element = el.id;
      btn.title = `${el.name} [${el.key}] — ${el.desc}`;

      const keySpan = document.createElement('span');
      keySpan.className = 'elem-key';
      keySpan.textContent = el.key;

      const orbCanvas = document.createElement('canvas');
      orbCanvas.width = 16;
      orbCanvas.height = 16;
      const octx = orbCanvas.getContext('2d');
      octx.imageSmoothingEnabled = false;
      const orbSpr = this.game.assets.getSprite(`orb_${el.id}`);
      if (orbSpr) octx.drawImage(orbSpr, 0, 0, 16, 16);

      const labelSpan = document.createElement('span');
      labelSpan.textContent = el.short;

      btn.appendChild(keySpan);
      btn.appendChild(orbCanvas);
      btn.appendChild(labelSpan);
      btn.addEventListener('click', () => {
        this.game.launcher.selectElement(el.id);
      });
      wrap.appendChild(btn);
    }
  }

  buildTroopShop() {
    const wrap = document.getElementById('troop-shop');
    wrap.innerHTML = '';
    for (const cfg of Object.values(window.EF.CONFIG.TROOPS)) {
      const btn = document.createElement('button');
      btn.className = 'shop-troop-btn';
      btn.dataset.troop = cfg.id;
      btn.title = `${cfg.tiers[0].name} (${cfg.role}) — ${cfg.tiers[0].ability}`;

      const icon = document.createElement('canvas');
      icon.width = 32;
      icon.height = 32;
      const ictx = icon.getContext('2d');
      ictx.imageSmoothingEnabled = false;
      const spr = this.game.assets.getSprite(`troop_${cfg.id}_lv1_f0`);
      if (spr) ictx.drawImage(spr, 0, 0, 32, 32);

      const info = document.createElement('div');
      info.className = 'shop-troop-info';
      info.innerHTML = `
        <span class="shop-troop-name">${cfg.tiers[0].name}</span>
        <span class="shop-troop-cost">${cfg.cost}g</span>
      `;

      btn.appendChild(icon);
      btn.appendChild(info);
      btn.addEventListener('click', () => {
        this.game.audio.playSfx('click');
        this.game.troopManager.setPendingShopType(cfg.id);
      });
      wrap.appendChild(btn);
    }
  }

  refreshShopSelection() {
    const pending = this.game.troopManager.pendingShopType;
    const gold = this.game.economy.gold;
    document.querySelectorAll('.shop-troop-btn').forEach((btn) => {
      const cfg = window.EF.CONFIG.TROOPS[btn.dataset.troop];
      btn.classList.toggle('selected', btn.dataset.troop === pending);
      btn.disabled = gold < cfg.cost;
    });
  }

  updateLauncherOrbs() {
    const l = this.game.launcher;
    document.querySelectorAll('.elem-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.element === l.currentElement);
    });

    const c1 = document.getElementById('canvas-current-orb').getContext('2d');
    c1.imageSmoothingEnabled = false;
    c1.clearRect(0, 0, 32, 32);
    const s1 = this.game.assets.getSprite(`orb_${l.currentElement}`);
    if (s1) c1.drawImage(s1, 0, 0, 32, 32);

    const c2 = document.getElementById('canvas-next-orb').getContext('2d');
    c2.imageSmoothingEnabled = false;
    c2.clearRect(0, 0, 16, 16);
    const s2 = this.game.assets.getSprite(`orb_${l.nextElement}`);
    if (s2) c2.drawImage(s2, 0, 0, 16, 16);
  }

  updateHUD() {
    const g = this.game;
    document.getElementById('hud-hp').textContent = `${g.lives}/${g.maxLives}`;
    document.getElementById('hud-gold').textContent = `${g.economy.gold}`;
    document.getElementById('hud-score').textContent = `${g.score}`;
    document.getElementById('hud-stage-name').textContent = g.stageLabel;
    document.getElementById('hud-wave').textContent = `WAVE ${g.waveManager.getCurrentWaveNumber()} / ${g.waveManager.getTotalWavesLabel()}`;
    document.getElementById('hud-enemies').textContent = `ENEMIES: ${g.enemyManager.enemies.length}`;

    const callBtn = document.getElementById('btn-call-wave');
    if (g.waveManager.waitingForNextWave && !g.waveManager.allWavesCompleted && g.waveManager.currentWaveIdx >= 0) {
      callBtn.classList.remove('hidden');
    } else {
      callBtn.classList.add('hidden');
    }

    const skillBtn = document.getElementById('btn-primal-skill');
    const cd = g.launcher.skillCooldown;
    document.getElementById('skill-cooldown-label').textContent = cd > 0 ? `${Math.ceil(cd)}s` : 'READY';
    skillBtn.disabled = cd > 0;

    document.getElementById('btn-speed').textContent = `${g.gameLoop.speedMultiplier}× SPD`;
    document.getElementById('btn-mute').textContent = g.audio.isMuted() ? 'SFX OFF' : 'SFX ON';
    this.refreshShopSelection();
  }

  updateTroopInspector(troop) {
    if (!troop) {
      this.hideTroopInspector();
      return;
    }
    const panel = document.getElementById('troop-inspector');
    panel.classList.remove('hidden');

    const cfg = troop.getConfig();
    const tier = troop.getTierInfo();
    const stats = troop.getStats();

    const pCtx = document.getElementById('inspector-portrait').getContext('2d');
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, 32, 32);
    const spr = this.game.assets.getSprite(`troop_${troop.typeId}_lv${troop.level}_f0`);
    if (spr) pCtx.drawImage(spr, 0, 0, 32, 32);

    document.getElementById('inspector-name').textContent = `${tier.name} (Lv.${troop.level})`;
    document.getElementById('inspector-element').textContent = `${cfg.element.toUpperCase()} • ${cfg.role}`;
    document.getElementById('inspector-stats').innerHTML = `
      <div>DMG: ${stats.damage}</div>
      <div>SPD: ${stats.attackSpeed}/s</div>
      <div>RNG: ${stats.range}</div>
      <div>TIER: ${troop.level}/${window.EF.CONFIG.MAX_TROOP_LEVEL}</div>
    `;
    document.getElementById('inspector-ability').textContent = tier.ability;

    const candidates = this.game.troopManager.getMergeCandidates(troop);
    const mergeBtn = document.getElementById('btn-troop-merge');
    const hintEl = document.getElementById('inspector-merge-hint');

    if (troop.level >= window.EF.CONFIG.MAX_TROOP_LEVEL) {
      mergeBtn.disabled = true;
      mergeBtn.textContent = 'MAX LV';
      hintEl.classList.add('hidden');
    } else if (candidates.length > 0) {
      mergeBtn.disabled = false;
      mergeBtn.textContent = this.game.troopManager.mergeSourceTroop === troop ? 'MERGE NOW!' : `MERGE (${candidates.length})`;
      hintEl.classList.toggle('hidden', this.game.troopManager.mergeSourceTroop !== troop);
    } else {
      mergeBtn.disabled = true;
      mergeBtn.textContent = 'NO TWIN';
      hintEl.classList.add('hidden');
    }

    document.getElementById('btn-troop-sell').textContent = `SELL (+${troop.getSellValue()}g)`;
  }

  hideTroopInspector() {
    document.getElementById('troop-inspector').classList.add('hidden');
  }

  showBossHud(boss, phase, callout) {
    const hud = document.getElementById('boss-hud');
    const wasHidden = hud.classList.contains('hidden');
    hud.classList.remove('hidden');
    if (wasHidden) this.updateCanvasIntegerScale();
    document.getElementById('boss-name-label').textContent = boss.name.toUpperCase();
    document.getElementById('boss-phase-label').textContent = `PHASE ${phase}`;
    const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
    document.getElementById('boss-hp-fill').style.width = `${pct}%`;
    document.getElementById('boss-hp-text').textContent = `${Math.max(0, Math.round(boss.hp))} / ${boss.maxHp}`;
    document.getElementById('boss-ability-callout').textContent = callout || '';
  }

  hideBossHud() {
    const hud = document.getElementById('boss-hud');
    const wasVisible = !hud.classList.contains('hidden');
    hud.classList.add('hidden');
    if (wasVisible) this.updateCanvasIntegerScale();
  }

  renderLauncherUpgrades() {
    document.getElementById('upgrade-modal-gold').textContent = this.game.economy.gold;
    const list = document.getElementById('launcher-upgrade-list');
    list.innerHTML = '';

    for (const cfg of Object.values(window.EF.CONFIG.LAUNCHER_UPGRADES)) {
      const lv = this.game.upgradeManager.getLevel(cfg.id);
      const isMax = lv >= cfg.maxLevel;
      const cost = this.game.upgradeManager.getCost(cfg.id);
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <h4>${cfg.name} (Lv.${lv}/${cfg.maxLevel})</h4>
          <p>${cfg.desc}</p>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'pixel-btn pixel-btn-sm pixel-btn-gold';
      btn.textContent = isMax ? 'MAXED' : `${cost}g`;
      btn.disabled = isMax || !this.game.economy.canAfford(cost);
      btn.addEventListener('click', () => {
        if (this.game.upgradeManager.purchase(cfg.id)) {
          this.renderLauncherUpgrades();
          this.updateHUD();
        }
      });
      card.appendChild(btn);
      list.appendChild(card);
    }
  }

  renderChapterScreen() {
    const save = this.game.save;
    document.getElementById('chapters-stars-badge').textContent = `★ ${save.getTotalStars()} / 45`;
    document.getElementById('chapters-essence-badge').textContent = `Essence: ${save.data.essence}`;

    const chList = document.getElementById('chapter-list');
    chList.innerHTML = '';

    for (const ch of window.EF.CONFIG.CHAPTERS) {
      const anyUnlocked = ch.stages.some((st) => save.isStageUnlocked(st.id));
      const chStars = ch.stages.reduce((acc, st) => acc + (save.data.stageStars[st.id] || 0), 0);
      const card = document.createElement('div');
      card.className = `chapter-card ${this.selectedChapterId === ch.id ? 'active' : ''} ${anyUnlocked ? '' : 'locked'}`;
      card.innerHTML = `
        <div class="chapter-card-top">
          <span>${ch.isSecret ? 'SECRET' : `CHAPTER ${ch.id}`}</span>
          <span>★ ${chStars}/${ch.stages.length * 3}</span>
        </div>
        <div class="chapter-card-title">${ch.title.replace(/^Chapter \d+:\s*/, '')}</div>
        <div class="chapter-card-meta">${ch.subtitle}</div>
      `;
      card.addEventListener('click', () => {
        if (!anyUnlocked) {
          this.showToast(ch.isSecret ? 'Unlock via 12 Stars or 4 Reactions!' : 'Clear the previous chapter first!');
          return;
        }
        this.game.audio.playSfx('click');
        this.selectedChapterId = ch.id;
        this.renderChapterScreen();
      });
      chList.appendChild(card);
    }

    const ch = window.EF.CONFIG.CHAPTERS.find((c) => c.id === this.selectedChapterId) || window.EF.CONFIG.CHAPTERS[0];
    const container = document.getElementById('stage-list-container');
    container.innerHTML = `
      <div class="chapter-banner">
        <h3>${ch.title}</h3>
        <p>${ch.desc}</p>
        <div><span class="pixel-badge badge-gold">Core Reward: ${ch.coreReward}</span></div>
      </div>
      <div class="stage-cards-grid" id="stage-cards-grid"></div>
    `;
    const grid = container.querySelector('#stage-cards-grid');
    for (const st of ch.stages) {
      const unlocked = save.isStageUnlocked(st.id);
      const stars = save.data.stageStars[st.id] || 0;
      const best = save.data.stageBestScores[st.id] || 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      const sc = document.createElement('div');
      sc.className = `stage-card ${unlocked ? '' : 'locked'}`;
      sc.innerHTML = `
        <div>
          <div class="stage-card-head">
            <span>STAGE ${st.id}</span>
            <span class="stage-stars">${starStr}</span>
          </div>
          <h4>${st.name}</h4>
          <p>Waves: ${st.waves.length} • Start Gold: ${st.startGold}g</p>
          <div class="stage-tags">
            <span class="stage-tag">${st.paths.length} Spawn Lane${st.paths.length > 1 ? 's' : ''}</span>
            ${best > 0 ? `<span class="stage-tag">Best: ${best}</span>` : ''}
          </div>
        </div>
      `;
      const playBtn = document.createElement('button');
      playBtn.className = 'pixel-btn pixel-btn-sm pixel-btn-primary';
      playBtn.textContent = unlocked ? 'DEPLOY' : 'LOCKED';
      playBtn.disabled = !unlocked;
      playBtn.addEventListener('click', () => {
        this.game.audio.playSfx('click');
        this.game.startCampaignStage(st.id);
      });
      sc.appendChild(playBtn);
      grid.appendChild(sc);
    }
  }

  renderChallengeScreen() {
    const cleared = this.game.save.data.clearedChallenges;
    document.getElementById('challenges-cleared-badge').textContent = `Cleared: ${cleared.length} / ${window.EF.CONFIG.CHALLENGES.length}`;
    const grid = document.getElementById('challenge-grid');
    grid.innerHTML = '';

    for (const ch of window.EF.CONFIG.CHALLENGES) {
      const isCleared = cleared.includes(ch.id);
      const card = document.createElement('div');
      card.className = `challenge-card ${isCleared ? 'cleared' : ''}`;
      card.innerHTML = `
        <div>
          <div class="stage-card-head">
            <span class="pixel-badge badge-red">${ch.badge}</span>
            <span>${isCleared ? '✓ CLEARED' : 'OPEN'}</span>
          </div>
          <h3>${ch.name}</h3>
          <p>${ch.desc}</p>
          <div class="challenge-rules">${ch.rulesText}</div>
        </div>
      `;
      const btn = document.createElement('button');
      btn.className = 'pixel-btn pixel-btn-sm pixel-btn-gold';
      btn.textContent = 'START TRIAL';
      btn.addEventListener('click', () => {
        this.game.audio.playSfx('click');
        this.game.startChallenge(ch.id);
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
  }

  renderEncyclopedia() {
    const body = document.getElementById('encyclopedia-body');
    body.innerHTML = '';
    const save = this.game.save.data;

    if (this.activeEncycTab === 'elements') {
      for (const el of Object.values(window.EF.CONFIG.ELEMENTS)) {
        const card = document.createElement('div');
        card.className = 'encyc-card';
        const head = document.createElement('div');
        head.className = 'encyc-card-head';
        const oc = document.createElement('canvas');
        oc.width = 16;
        oc.height = 16;
        const octx = oc.getContext('2d');
        octx.imageSmoothingEnabled = false;
        const orbSpr = this.game.assets.getSprite(`orb_${el.id}`);
        if (orbSpr) octx.drawImage(orbSpr, 0, 0, 16, 16);
        const h4 = document.createElement('h4');
        h4.textContent = `${el.name} [${el.key}]`;
        head.appendChild(oc);
        head.appendChild(h4);
        const p = document.createElement('p');
        p.textContent = el.desc;
        card.appendChild(head);
        card.appendChild(p);
        body.appendChild(card);
      }
      for (const rx of Object.values(window.EF.CONFIG.REACTIONS)) {
        const found = save.discoveredReactions.includes(rx.id);
        const card = document.createElement('div');
        card.className = `encyc-card ${found ? '' : 'undiscovered'}`;
        card.innerHTML = `
          <div class="encyc-card-head">
            <h4>${rx.name} (${rx.elements.join(' + ').toUpperCase()})</h4>
          </div>
          <p>${found ? rx.desc : 'Trigger this Elemental Reaction in battle to record its full details!'}</p>
        `;
        body.appendChild(card);
      }
    } else if (this.activeEncycTab === 'troops') {
      for (const tr of Object.values(window.EF.CONFIG.TROOPS)) {
        const card = document.createElement('div');
        card.className = 'encyc-card';
        const c = document.createElement('canvas');
        c.width = 32;
        c.height = 32;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const spr = this.game.assets.getSprite(`troop_${tr.id}_lv1_f0`);
        if (spr) ctx.drawImage(spr, 0, 0, 32, 32);

        const head = document.createElement('div');
        head.className = 'encyc-card-head';
        head.appendChild(c);
        const h4 = document.createElement('h4');
        h4.textContent = `${tr.tiers[0].name} (${tr.cost}g)`;
        head.appendChild(h4);

        const p = document.createElement('p');
        p.innerHTML = `<strong>${tr.role}</strong> • Element: ${tr.element.toUpperCase()}<br>Evolutions: ${tr.tiers.map((t) => t.name).join(' → ')}<br>${tr.tiers[0].ability}`;
        card.appendChild(head);
        card.appendChild(p);
        body.appendChild(card);
      }
    } else if (this.activeEncycTab === 'enemies') {
      for (const en of Object.values(window.EF.CONFIG.ENEMIES)) {
        const found = save.discoveredEnemies.includes(en.id) || en.isBoss;
        const card = document.createElement('div');
        card.className = `encyc-card ${found ? '' : 'undiscovered'}`;
        const spr = this.game.assets.getSprite(en.isBoss ? `boss_${en.id}` : `enemy_${en.id}_f0`);
        const c = document.createElement('canvas');
        c.width = spr ? spr.width : 32;
        c.height = spr ? spr.height : 32;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        if (spr) ctx.drawImage(spr, 0, 0);

        const head = document.createElement('div');
        head.className = 'encyc-card-head';
        head.appendChild(c);
        const h4 = document.createElement('h4');
        h4.textContent = found ? en.name : '???';
        head.appendChild(h4);

        const p = document.createElement('p');
        p.innerHTML = found
          ? `HP: ${en.hp} | Speed: ${en.speed} | Gold: ${en.gold}g<br>${en.ability}<br><em>${en.desc}</em>`
          : 'Encounter this enemy in Aetheria to unlock its dossier.';
        card.appendChild(head);
        card.appendChild(p);
        body.appendChild(card);
      }
    } else {
      for (const l of window.EF.CONFIG.LORE_ENTRIES) {
        const card = document.createElement('div');
        card.className = 'encyc-card';
        card.innerHTML = `<h4>${l.title}</h4><p>${l.text}</p>`;
        body.appendChild(card);
      }
    }
  }

  renderAchievements() {
    const unlocked = this.game.save.data.achievements;
    const all = window.EF.CONFIG.ACHIEVEMENTS;
    document.getElementById('achievement-count-badge').textContent = `${unlocked.length} / ${all.length}`;

    const body = document.getElementById('achievements-body');
    body.innerHTML = '';

    for (const ach of all) {
      if (this.activeAchFilter !== 'all' && ach.bartle !== this.activeAchFilter) continue;
      const isUnlocked = unlocked.includes(ach.id);
      const card = document.createElement('div');
      card.className = `achievement-card ${isUnlocked ? 'unlocked' : ''}`;
      card.innerHTML = `
        <div class="ach-top">
          <span class="ach-title">${isUnlocked ? '★ ' : '○ '}${ach.title}</span>
          <span class="ach-bartle">${ach.bartle.toUpperCase()}</span>
        </div>
        <p>${ach.desc}</p>
        <small style="color:${isUnlocked ? '#8ce99a' : '#9a8eb8'};">${isUnlocked ? 'UNLOCKED' : `Reward: +${ach.reward} Essence`}</small>
      `;
      body.appendChild(card);
    }
  }

  syncSettingsUI() {
    const s = this.game.save.data.settings;
    document.getElementById('setting-bgm').value = Math.round(s.bgmVolume * 100);
    document.getElementById('setting-sfx').value = Math.round(s.sfxVolume * 100);
    document.getElementById('setting-shake').checked = s.screenShake;
    document.getElementById('setting-dmg-nums').checked = s.showDamageNumbers;
    document.getElementById('setting-tutorial').checked = s.showTutorialHints;
  }

  showVictoryModal(stars, isNewClear, shareText) {
    document.getElementById('victory-title').textContent = this.game.mode === 'challenge' ? 'TRIAL CONQUERED!' : 'VICTORY!';
    document.getElementById('victory-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    document.getElementById('victory-stats').innerHTML = `
      <div>Stage: ${this.game.stageLabel}</div>
      <div>Score: ${this.game.score}</div>
      <div>Enemies Slain: ${this.game.stats.kills}</div>
      <div>Reactions: ${this.game.stats.reactionsTriggered}</div>
      <div>Troop Merges: ${this.game.stats.merges}</div>
      <div>HP Left: ${this.game.lives}/${this.game.maxLives}</div>
    `;
    document.getElementById('victory-rewards').textContent = isNewClear
      ? 'Progress & Stars Saved! +25 Commander Essence Earned'
      : 'Progress Saved!';
    document.getElementById('share-build-text').value = shareText;

    const nextBtn = document.getElementById('btn-victory-next');
    const hasNext = this.game.mode === 'campaign' && !!this.game.stageManager.getNextStageId(this.game.currentStageId);
    nextBtn.classList.toggle('hidden', !hasNext);
    this.openModal('victory');
  }

  showDefeatModal() {
    const g = this.game;
    document.getElementById('defeat-stats').innerHTML = `
      <div>Stage: ${g.stageLabel}</div>
      <div>Wave Reached: ${g.waveManager.getCurrentWaveNumber()}</div>
      <div>Score: ${g.score}</div>
      <div>Kills: ${g.stats.kills}</div>
    `;
    this.openModal('defeat');
  }
};
