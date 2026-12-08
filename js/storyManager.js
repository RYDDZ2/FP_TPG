/**
 * storyManager.js
 * Visual Novel Dialogue System (Prologue, Stage Opening & Victory Dialogues)
 * and Interactive Guided Tutorial for new Commanders.
 */
window.EF = window.EF || {};

window.EF.StoryManager = class StoryManager {
  constructor(game) {
    this.game = game;
    this.isOpen = false;
    this.queue = [];
    this.index = 0;
    this.onComplete = null;
    this.fullText = '';
    this.shownChars = 0;
    this.typeTimer = 0;

    // Interactive Tutorial State
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this.tutorialData = { shots: 0, switchedElement: false, reactionCount: 0, placedTroop: false, mergedTroop: false };

    this.elOverlay = document.getElementById('vn-overlay');
    this.elSceneWrap = document.getElementById('vn-scene-art');
    this.elSceneCanvas = document.getElementById('vn-scene-canvas');
    this.elLeftWrap = document.getElementById('vn-left-wrap');
    this.elRightWrap = document.getElementById('vn-right-wrap');
    this.elLeftCanvas = document.getElementById('vn-portrait-left');
    this.elRightCanvas = document.getElementById('vn-portrait-right');
    this.elLeftPlate = document.getElementById('vn-nameplate-left');
    this.elRightPlate = document.getElementById('vn-nameplate-right');
    this.elLeftName = document.getElementById('vn-name-left');
    this.elLeftRole = document.getElementById('vn-role-left');
    this.elRightName = document.getElementById('vn-name-right');
    this.elRightRole = document.getElementById('vn-role-right');
    this.elText = document.getElementById('vn-text');
    this.leftChar = null;
    this.rightChar = null;

    this.elTutBanner = document.getElementById('tutorial-banner');
    this.elTutBadge = document.getElementById('tutorial-step-badge');
    this.elTutTitle = document.getElementById('tutorial-title');
    this.elTutDesc = document.getElementById('tutorial-desc');
    this.elTutProg = document.getElementById('tutorial-progress');
    this.elTutNext = document.getElementById('btn-tutorial-next');

    document.getElementById('btn-vn-next').addEventListener('click', () => this.next());
    document.getElementById('btn-vn-skip').addEventListener('click', () => this.skip());
    document.getElementById('btn-tutorial-skip').addEventListener('click', () => this.stopTutorial(true));
    this.elTutNext.addEventListener('click', () => this.advanceTutorialStep());
  }

  assignDialogueSides(lines) {
    const villainIds = new Set(['warlord', 'malekith']);
    const unique = [];
    for (const ln of lines) {
      const id = ln.portrait || ln.speaker;
      if (!unique.some((u) => u.id === id)) {
        unique.push({
          id,
          speaker: ln.speaker,
          role: ln.role || '',
          portrait: ln.portrait || 'commander'
        });
      }
    }

    this.leftChar = null;
    this.rightChar = null;
    for (const c of unique) {
      if (villainIds.has(c.portrait) && !this.rightChar) {
        this.rightChar = c;
      } else if (!this.leftChar) {
        this.leftChar = c;
      } else if (!this.rightChar) {
        this.rightChar = c;
      }
    }
    if (!this.leftChar && this.rightChar) {
      this.leftChar = this.rightChar;
      this.rightChar = null;
    }
  }

  drawPortraitSide(canvas, charObj) {
    if (!canvas) return;
    const pCtx = canvas.getContext('2d');
    pCtx.imageSmoothingEnabled = false;
    pCtx.clearRect(0, 0, canvas.width, canvas.height);
    if (!charObj) return;
    const portrait = this.game.assets.getSprite(`portrait_${charObj.portrait || 'commander'}`);
    if (portrait) {
      pCtx.drawImage(portrait, 0, 0, canvas.width, canvas.height);
    }
  }

  startDialogue(lines, onComplete = null) {
    if (!lines || lines.length === 0) {
      if (onComplete) onComplete();
      return;
    }
    if (this.game.input) this.game.input.isPointerDown = false;
    this.queue = lines;
    this.index = 0;
    this.onComplete = onComplete;
    this.assignDialogueSides(lines);
    this.isOpen = true;
    this.elOverlay.classList.remove('hidden');
    this.renderCurrentLine();
    this.ensureTicker();
  }

  /**
   * Prolog dimainkan dari menu sebelum game loop berjalan, sehingga efek ketik
   * tidak pernah maju (teks dialog kosong). Ticker kecil ini menjalankan update()
   * selama dialog terbuka dan game loop belum aktif.
   */
  ensureTicker() {
    if (this.tickerId || this.game.gameLoop.running) return;
    let last = performance.now();
    const step = (now) => {
      this.tickerId = null;
      if (!this.isOpen || this.game.gameLoop.running) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      this.update(dt);
      this.tickerId = requestAnimationFrame(step);
    };
    this.tickerId = requestAnimationFrame(step);
  }

  renderCurrentLine() {
    const line = this.queue[this.index];
    if (!line) {
      this.finish();
      return;
    }

    const lineId = line.portrait || line.speaker;
    let activeSide = 'left';
    if (this.rightChar && (this.rightChar.id === lineId || line.side === 'right')) {
      activeSide = 'right';
      this.rightChar = { id: lineId, speaker: line.speaker, role: line.role || '', portrait: line.portrait || this.rightChar.portrait };
    } else {
      this.leftChar = { id: lineId, speaker: line.speaker, role: line.role || '', portrait: line.portrait || 'commander' };
    }

    // Update left portrait & nameplate
    if (this.leftChar) {
      this.elLeftName.textContent = this.leftChar.speaker;
      this.elLeftRole.textContent = this.leftChar.role;
      this.drawPortraitSide(this.elLeftCanvas, this.leftChar);
      this.elLeftWrap.classList.remove('is-hidden', 'is-active', 'is-inactive');
      this.elLeftPlate.classList.remove('is-hidden', 'is-inactive');
      this.elLeftWrap.classList.add(activeSide === 'left' ? 'is-active' : 'is-inactive');
      if (activeSide !== 'left') this.elLeftPlate.classList.add('is-inactive');
    } else {
      this.elLeftWrap.classList.add('is-hidden');
      this.elLeftPlate.classList.add('is-hidden');
    }

    // Update right portrait & nameplate
    if (this.rightChar) {
      this.elRightName.textContent = this.rightChar.speaker;
      this.elRightRole.textContent = this.rightChar.role;
      this.drawPortraitSide(this.elRightCanvas, this.rightChar);
      this.elRightWrap.classList.remove('is-hidden', 'is-active', 'is-inactive');
      this.elRightPlate.classList.remove('is-hidden', 'is-inactive');
      this.elRightWrap.classList.add(activeSide === 'right' ? 'is-active' : 'is-inactive');
      if (activeSide !== 'right') this.elRightPlate.classList.add('is-inactive');
    } else {
      this.elRightWrap.classList.add('is-hidden');
      this.elRightPlate.classList.add('is-hidden');
    }

    this.fullText = line.text;
    this.shownChars = 0;
    this.typeTimer = 0;
    this.elText.textContent = '';

    // Optional prologue pixel-art scene banner
    if (line.scene) {
      this.elSceneWrap.classList.remove('hidden');
      this.drawPrologueScene(line.scene);
    } else {
      this.elSceneWrap.classList.add('hidden');
    }
  }

  drawPrologueScene(sceneName) {
    const ctx = this.elSceneCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const w = this.elSceneCanvas.width;
    const h = this.elSceneCanvas.height;

    if (sceneName === 'harmony') {
      ctx.fillStyle = '#182447';
      ctx.fillRect(0, 0, w, h);
      // Hills & stars
      ctx.fillStyle = '#fef08a';
      for (let i = 0; i < 20; i++) ctx.fillRect((i * 47) % w, (i * 29) % 60, 2, 2);
      ctx.fillStyle = '#245233';
      ctx.fillRect(0, 95, w, 45);
      // 5 glowing Elemental Cores in arc
      const cols = ['#7ee8fa', '#3b82f6', '#ff6b35', '#52d681', '#c084fc'];
      cols.forEach((c, idx) => {
        const cx = 60 + idx * 50;
        const cy = 58 + Math.abs(idx - 2) * 8;
        ctx.fillStyle = c;
        ctx.fillRect(cx - 6, cy - 6, 12, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 2, cy - 2, 4, 4);
      });
    } else if (sceneName === 'corruption') {
      ctx.fillStyle = '#160824';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(0, 90, w, 50);
      // Dark citadel & Void rift
      ctx.fillStyle = '#090312';
      ctx.fillRect(130, 32, 60, 75);
      ctx.fillRect(142, 16, 12, 20);
      ctx.fillRect(166, 16, 12, 20);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(150, 48, 20, 26);
      ctx.fillStyle = '#ff2e93';
      ctx.fillRect(156, 56, 8, 8);
    } else {
      // Artifact Primal Launcher
      ctx.fillStyle = '#192238';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#2b2042';
      ctx.fillRect(0, 100, w, 40);
      ctx.fillStyle = '#ffd866';
      ctx.fillRect(146, 56, 28, 28);
      ctx.fillStyle = '#62cf93';
      ctx.fillRect(152, 62, 16, 16);
      ctx.fillStyle = '#fff8d6';
      ctx.fillRect(156, 66, 8, 8);
    }
  }

  update(dt) {
    if (!this.isOpen) return;
    if (this.shownChars < this.fullText.length) {
      this.typeTimer += dt;
      while (this.typeTimer >= 0.022 && this.shownChars < this.fullText.length) {
        this.typeTimer -= 0.022;
        this.shownChars++;
        if (this.shownChars % 4 === 0) this.game.audio.playSfx('blip');
      }
      this.elText.textContent = this.fullText.slice(0, this.shownChars);
    }
  }

  next() {
    if (!this.isOpen) return;
    if (this.shownChars < this.fullText.length) {
      this.shownChars = this.fullText.length;
      this.elText.textContent = this.fullText;
      return;
    }
    this.index++;
    if (this.index >= this.queue.length) {
      this.finish();
    } else {
      this.renderCurrentLine();
    }
  }

  skip() {
    this.finish();
  }

  finish() {
    this.isOpen = false;
    this.elOverlay.classList.add('hidden');
    const cb = this.onComplete;
    this.onComplete = null;
    if (cb) cb();
  }

  // ==================== INTERACTIVE GUIDED TUTORIAL ====================
  startTutorial() {
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.tutorialData = { shots: 0, switchedElement: false, reactionCount: 0, placedTroop: false, mergedTroop: false };
    this.elTutBanner.classList.remove('hidden');
    this.refreshTutorialUI();
  }

  stopTutorial(markComplete = true) {
    this.tutorialActive = false;
    this.elTutBanner.classList.add('hidden');
    if (markComplete) {
      this.game.save.data.tutorialCompleted = true;
      this.game.save.save();
    }
  }

  refreshTutorialUI() {
    if (!this.tutorialActive) return;
    const steps = [
      {
        title: '1. Aim & Fire Primal Launcher',
        desc: 'Move your cursor over the battlefield and Left-Click to fire orbs at the Goblin chain.',
        prog: `Shots fired: ${Math.min(3, this.tutorialData.shots)} / 3`,
        ready: this.tutorialData.shots >= 3
      },
      {
        title: '2. Switch Elements & Trigger Reaction',
        desc: 'Select Ice [2] and Water [3] (or Fire [4]) to trigger FREEZE or MELT on an enemy!',
        prog: `Reactions triggered: ${Math.min(1, this.tutorialData.reactionCount)} / 1`,
        ready: this.tutorialData.reactionCount >= 1
      },
      {
        title: '3. Summon a Troop Defender',
        desc: 'Click Archer (50g) in the Troop Shop below, then click any golden slot pad near the path.',
        prog: this.tutorialData.placedTroop ? 'Troop deployed!' : 'Deploy 1 Troop on a slot',
        ready: this.tutorialData.placedTroop
      },
      {
        title: '4. Merge Identical Troops',
        desc: 'Deploy a 2nd Archer, click one Archer, click MERGE, then click the highlighted twin to evolve to Lv.2!',
        prog: this.tutorialData.mergedTroop ? 'Troop merged!' : 'Merge 2 identical troops (or click Next)',
        ready: this.tutorialData.mergedTroop,
        allowManualNext: true
      }
    ];

    const s = steps[this.tutorialStep];
    if (!s) {
      this.stopTutorial(true);
      this.game.ui.showToast('Tutorial Complete! Good luck, Commander!');
      return;
    }
    this.elTutBadge.textContent = `TUTORIAL ${this.tutorialStep + 1}/${steps.length}`;
    this.elTutTitle.textContent = s.title;
    this.elTutDesc.textContent = s.desc;
    this.elTutProg.textContent = s.prog;
    if (s.ready || s.allowManualNext) {
      this.elTutNext.classList.remove('hidden');
    } else {
      this.elTutNext.classList.add('hidden');
    }
  }

  advanceTutorialStep() {
    this.tutorialStep++;
    this.refreshTutorialUI();
  }

  notifyShot() {
    if (!this.tutorialActive) return;
    this.tutorialData.shots++;
    if (this.tutorialStep === 0 && this.tutorialData.shots >= 3) {
      this.advanceTutorialStep();
    } else {
      this.refreshTutorialUI();
    }
  }

  notifyReaction() {
    if (!this.tutorialActive) return;
    this.tutorialData.reactionCount++;
    if (this.tutorialStep === 1 && this.tutorialData.reactionCount >= 1) {
      this.advanceTutorialStep();
    } else {
      this.refreshTutorialUI();
    }
  }

  notifyTroopPlaced() {
    if (!this.tutorialActive) return;
    this.tutorialData.placedTroop = true;
    if (this.tutorialStep === 2) {
      this.advanceTutorialStep();
    } else {
      this.refreshTutorialUI();
    }
  }

  notifyTroopMerged() {
    if (!this.tutorialActive) return;
    this.tutorialData.mergedTroop = true;
    if (this.tutorialStep === 3) {
      this.advanceTutorialStep();
    } else {
      this.refreshTutorialUI();
    }
  }
};
