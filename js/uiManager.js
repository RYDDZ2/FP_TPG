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

    const availW = Math.max(0, (stage.clientWidth || 0) - 6);
    const availH = Math.max(0, (stage.clientHeight || 0) - 6);
    if (!availW || !availH) return;

    const baseW = window.EF.CONFIG.CANVAS_WIDTH;
    const baseH = window.EF.CONFIG.CANVAS_HEIGHT;

    let targetW;
    let targetH;
    const intScale = Math.floor(Math.min(availW / baseW, availH / baseH));

    // Snap to exact integer scale (1x = 960x540, 2x = 1920x1080) if it fills >= 82% of stage height,
    // otherwise scale proportionally 16:9 with nearest-neighbor rendering so the map fills the stage cleanly.
    if (intScale >= 1 && (baseH * intScale) >= availH * 0.82 && (baseW * intScale) <= availW) {
      targetW = baseW * intScale;
      targetH = baseH * intScale;
    } else {
      const fitScale = Math.min(availW / baseW, availH / baseH);
      targetW = Math.max(240, Math.floor(baseW * fitScale));
      targetH = Math.max(135, Math.floor(baseH * fitScale));
    }

    wrapper.style.width = `${targetW}px`;
    wrapper.style.height = `${targetH}px`;
  }

  drawHudIcons() {
    const hCtx = document.getElementById('hud-icon-heart').getContext('2d');
    hCtx.imageSmoothingEnabled = false;
    const heart = this.game.assets.getSprite('icon_heart');
    if (heart) hCtx.drawImage(heart, 0, 0, 24, 24);

    const gCtx = document.getElementById('hud-icon-gold').getContext('2d');
    gCtx.imageSmoothingEnabled = false;
    const gold = this.game.assets.getSprite('icon_gold');
    if (gold) gCtx.drawImage(gold, 0, 0, 24, 24);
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
    c.width = 56;
    c.height = 56;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const orbs = ['ice', 'water', 'fire', 'wind', 'lightning'];
    orbs.forEach((el, i) => {
      const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
      const spr = this.game.assets.getSprite(`orb_${el}`);
      if (spr) ctx.drawImage(spr, Math.round(28 + Math.cos(ang) * 17 - 10), Math.round(28 + Math.sin(ang) * 17 - 10), 20, 20);
    });
    const center = this.game.assets.getSprite('orb_neutral');
    if (center) ctx.drawImage(center, 18, 18, 20, 20);
    wrap.innerHTML = '';
    wrap.appendChild(c);
  }

  drawPixelLandscapeWallpaper(ctx, W, H, phase, biome = 'menu') {
    const palettes = {
      menu: { sky: ['#0d091f', '#171136', '#241a4d', '#332461'], m1: '#1c153b', m2: '#15102e', ground: '#142b22', hill: '#1c3d2e', tree: '#0f241b', glow: '#ffd866' },
      forest: { sky: ['#0b161c', '#13242e', '#1c353d', '#284a48'], m1: '#18332b', m2: '#122621', ground: '#16301f', hill: '#1e422b', tree: '#0e2115', glow: '#6ef3a5' },
      snow: { sky: ['#0c1729', '#142642', '#1f395e', '#2e517d'], m1: '#233b5c', m2: '#182b45', ground: '#4a6b8a', hill: '#668cad', tree: '#1d3752', glow: '#7ee8fa' },
      volcano: { sky: ['#17080a', '#290d10', '#401414', '#5c1f16'], m1: '#361314', m2: '#240c0d', ground: '#261312', hill: '#3b1c19', tree: '#1a0a0a', glow: '#ff6b35' },
      storm: { sky: ['#0b0e1f', '#131836', '#1e254f', '#2c356b'], m1: '#20264a', m2: '#151a36', ground: '#1a1f3b', hill: '#252c52', tree: '#11152b', glow: '#c084fc' },
      void: { sky: ['#090412', '#140826', '#220c3d', '#341259'], m1: '#210c3b', m2: '#150726', ground: '#180929', hill: '#260f42', tree: '#0e041a', glow: '#f472b6' }
    };
    const p = palettes[biome] || palettes.menu;

    // 1. Stepped Pixel Sky Gradient (no black cutoffs!)
    const bandH = Math.ceil(H * 0.65 / p.sky.length);
    p.sky.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * bandH, W, bandH + 2);
    });

    // 2. Twinkling Stars & Crescent Moon
    for (let i = 0; i < 48; i++) {
      const sx = (i * 71 + 13) % W;
      const sy = (i * 37 + 7) % Math.round(H * 0.56);
      const twinkle = Math.sin(phase * 2.5 + i) > 0.3;
      ctx.fillStyle = i % 5 === 0 ? '#ffd866' : (twinkle ? '#ffffff' : '#9b8ec9');
      ctx.fillRect(sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
    }
    // Smooth Pixel Crescent Moon
    const mx = W - 66;
    const my = 32;
    for (let dy = -9; dy <= 9; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        if (dx * dx + dy * dy <= 81 && (dx - 4) * (dx - 4) + (dy + 2) * (dy + 2) > 56) {
          ctx.fillStyle = '#fff5cc';
          ctx.fillRect(mx + dx, my + dy, 1, 1);
        }
      }
    }

    // 3. Five-Element Aurora Ribbon (Menu & Void/Storm)
    if (biome === 'menu' || biome === 'storm' || biome === 'void') {
      const aurCols = ['#7ee8fa', '#3b82f6', '#ff6b35', '#52d681', '#c084fc'];
      for (let x = 0; x < W; x += 4) {
        const wave = Math.sin(x * 0.02 + phase * 0.9) * 10 + Math.cos(x * 0.01 - phase * 0.5) * 6;
        const c = aurCols[Math.floor((x / 40 + phase * 0.5) % aurCols.length)];
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(x, Math.round(52 + wave), 4, 6);
      }
      ctx.globalAlpha = 1;
    }

    // 4. Distant Jagged Mountain Peaks
    ctx.fillStyle = p.m1;
    ctx.beginPath();
    ctx.moveTo(0, H);
    const peaks1 = [[0, 165], [55, 118], [115, 152], [180, 96], [245, 144], [315, 102], [385, 146], [440, 112], [480, 150]];
    for (const [px, py] of peaks1) ctx.lineTo(px, py);
    ctx.lineTo(W, H);
    ctx.fill();

    // 5. Royal Citadel Silhouette on Central Peak
    const cx = 212;
    const cy = 94;
    ctx.fillStyle = p.m2;
    ctx.fillRect(cx, cy, 56, 52);
    ctx.fillRect(cx - 10, cy + 16, 12, 36);
    ctx.fillRect(cx + 54, cy + 16, 12, 36);
    ctx.fillRect(cx + 22, cy - 18, 12, 22);
    ctx.fillRect(cx + 6, cy - 8, 8, 12);
    ctx.fillRect(cx + 42, cy - 8, 8, 12);
    // Warm lit castle windows
    ctx.fillStyle = p.glow;
    ctx.fillRect(cx + 26, cy - 10, 4, 6);
    ctx.fillRect(cx + 12, cy + 10, 4, 6);
    ctx.fillRect(cx + 40, cy + 10, 4, 6);
    ctx.fillRect(cx + 24, cy + 20, 8, 12);

    // 6. Mid-ground Rolling Hills + Full-Bottom Fantasy Meadow (extends all the way to y = H!)
    ctx.fillStyle = p.hill;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      const hy = 178 + Math.sin(x * 0.025) * 14 + Math.cos(x * 0.05) * 5;
      ctx.lineTo(x, Math.round(hy));
    }
    ctx.lineTo(W, H);
    ctx.fill();

    ctx.fillStyle = p.ground;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      const gy = 212 + Math.cos(x * 0.03) * 10;
      ctx.lineTo(x, Math.round(gy));
    }
    ctx.lineTo(W, H);
    ctx.fill();

    // 7. Foreground Pixel Pine Silhouettes along bottom hills (connected tiers)
    ctx.fillStyle = p.tree;
    for (let tx = 10; tx < W; tx += 26) {
      const baseY = 232 + ((tx * 7) % 16);
      ctx.fillRect(tx - 2, baseY - 2, 4, H - baseY + 2);
      ctx.fillRect(tx - 8, baseY - 8, 16, 7);
      ctx.fillRect(tx - 6, baseY - 15, 12, 8);
      ctx.fillRect(tx - 4, baseY - 21, 8, 7);
      ctx.fillRect(tx - 2, baseY - 26, 4, 6);
    }

    // 8. Drifting Elemental Wisps
    const orbCols = ['#7ee8fa', '#3b82f6', '#ff6b35', '#52d681', '#c084fc'];
    for (let i = 0; i < 20; i++) {
      const px = (i * 37 + phase * 14) % W;
      const py = (H - 12) - ((phase * 11 + i * 23) % (H - 30));
      ctx.fillStyle = biome === 'menu' ? orbCols[i % orbCols.length] : p.glow;
      ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }

  startMenuBgAnimation() {
    const menuCanvas = document.getElementById('menu-bg-canvas');
    const menuCtx = menuCanvas.getContext('2d');
    menuCtx.imageSmoothingEnabled = false;

    const gameBgCanvas = document.getElementById('game-bg-canvas');
    const gameBgCtx = gameBgCanvas ? gameBgCanvas.getContext('2d') : null;
    if (gameBgCtx) gameBgCtx.imageSmoothingEnabled = false;

    const drawFrame = () => {
      this.menuAnimPhase += 0.025;
      if (this.screens.menu.classList.contains('active')) {
        this.drawPixelLandscapeWallpaper(menuCtx, menuCanvas.width, menuCanvas.height, this.menuAnimPhase, 'menu');
      } else if (this.screens.game.classList.contains('active') && gameBgCtx) {
        this.drawPixelLandscapeWallpaper(
          gameBgCtx,
          gameBgCanvas.width,
          gameBgCanvas.height,
          this.menuAnimPhase,
          this.game.currentBiome || 'forest'
        );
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
      orbCanvas.width = 24;
      orbCanvas.height = 24;
      orbCanvas.style.width = '18px';
      orbCanvas.style.height = '18px';
      const octx = orbCanvas.getContext('2d');
      octx.imageSmoothingEnabled = false;
      const orbSpr = this.game.assets.getSprite(`orb_${el.id}`);
      if (orbSpr) octx.drawImage(orbSpr, 0, 0, 24, 24);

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
      icon.width = 48;
      icon.height = 48;
      const ictx = icon.getContext('2d');
      ictx.imageSmoothingEnabled = false;
      const spr = this.game.assets.getSprite(`troop_${cfg.id}_lv1_f0`);
      if (spr) ictx.drawImage(spr, 0, 0, 48, 48);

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
    c1.clearRect(0, 0, 24, 24);
    const s1 = this.game.assets.getSprite(`orb_${l.currentElement}`);
    if (s1) c1.drawImage(s1, 0, 0, 24, 24);

    const c2 = document.getElementById('canvas-next-orb').getContext('2d');
    c2.imageSmoothingEnabled = false;
    c2.clearRect(0, 0, 24, 24);
    const s2 = this.game.assets.getSprite(`orb_${l.nextElement}`);
    if (s2) c2.drawImage(s2, 0, 0, 24, 24);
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
    if (troop.x > 380 && troop.y > 210) {
      panel.style.left = '10px';
      panel.style.right = 'auto';
    } else {
      panel.style.right = '10px';
      panel.style.left = 'auto';
    }

    const cfg = troop.getConfig();
    const tier = troop.getTierInfo();
    const stats = troop.getStats();

    const pCtx = document.getElementById('inspector-portrait').getContext('2d');
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, 48, 48);
    const spr = this.game.assets.getSprite(`troop_${troop.typeId}_lv${troop.level}_f0`);
    if (spr) pCtx.drawImage(spr, 0, 0, 48, 48);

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
        oc.width = 24;
        oc.height = 24;
        const octx = oc.getContext('2d');
        octx.imageSmoothingEnabled = false;
        const orbSpr = this.game.assets.getSprite(`orb_${el.id}`);
        if (orbSpr) octx.drawImage(orbSpr, 0, 0, 24, 24);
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
        c.width = 48;
        c.height = 48;
        const ctx = c.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        const spr = this.game.assets.getSprite(`troop_${tr.id}_lv1_f0`);
        if (spr) ctx.drawImage(spr, 0, 0, 48, 48);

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
